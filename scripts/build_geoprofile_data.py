"""
Pipeline Geoespacial Real para 4Ruy GeoProfile (100% reproducible, costo $0):
1. Lee las parcelas catastrales reales de Palm Beach County GIS (EAA caña de azúcar).
2. Lee por streaming COG las bandas reales B04 (Red), B08 (NIR), B11 (SWIR1) y SCL
   de la escena de barrido completo Sentinel-2 L2A S2C_17RNK_20260817_0_L2A
   (2026-08-17, 0.48% nubes) vía AWS Earth Search STAC.
   - Incluye explícitamente SCL=6 (Agua) junto con 4, 5, 7 para detectar píxeles reales
     de inundación/encharcamiento (NDVI < 0.00) dentro de las parcelas.
   - Verificación radiométrica automática PB04 (evita doble sustracción de offset).
3. Descompone cada parcela en 8 rangos espectrales exactos (con conciliación de
   centésimos enteros = 0.00 ha de deriva por parcela y global):
   - b0: < 0.00       (Agua / Inundación)
   - b1: 0.00 – 0.29  (Suelo desnudo / Despoblado / Corte reciente)
   - b2: 0.30 – 0.39  (Emergencia / Daño severo)
   - b3: 0.40 – 0.49  (Macollamiento temprano / Baja cobertura)
   - b4: 0.50 – 0.59  (Macollamiento activo / Cobertura media)
   - b5: 0.60 – 0.69  (Desarrollo / Cierre de calle)
   - b6: 0.70 – 0.79  (Alta actividad foliar)
   - b7: >= 0.80      (Vigor excelente / Dosel óptimo)
4. Aplica reglas deterministas de Diagnóstico Orientativo (Distribución × Edad en 4 etapas,
   incluyendo Emergencia 1–2 meses donde NDVI >= 0.50 dispara Alerta de Maleza / Corte Incompleto).
5. Genera el ráster PNG real de 8 colores (con azul #0284C7 para agua < 0.00) y copia
   la capa RGB True-Color exacta del mismo instante (2026-08-17).
"""

import json
import math
import os
import random
import shutil

import numpy as np
from PIL import Image
import rasterio
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.warp import calculate_default_transform, reproject, transform_bounds, transform_geom
from rasterio.windows import from_bounds
import requests

STAC_SEARCH_URL = "https://earth-search.aws.element84.com/v1/search"
TARGET_SCENE_ID = "S2C_17RNK_20260817_0_L2A"

# 8 rangos exactos (límites superiores de los primeros 7; el 8º es >= 0.80)
BIN_EDGES = [0.00, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80]
BIN_KEYS = ["b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7"]

VARIETIES = ["CP 72-2086", "CP 96-1252", "CC 85-92", "RB867515"]

# 4 etapas fenológicas reales en caña (incluyendo 1-2 meses recién sembrado/cortado)
STAGES = {
    "emergencia": ("Emergencia / Rebrote (1–2 m)", "Emergence / Ratoon (1–2 mo)", 1, 2),
    "macollamiento": ("Macollamiento (3–4 m)", "Tillering (3–4 mo)", 3, 4),
    "crecimiento": ("Crecimiento rápido (6–8 m)", "Grand Growth (6–8 mo)", 6, 8),
    "maduracion": ("Maduración / Pre-zafra (11–12 m)", "Ripening / Pre-Harvest (11–12 mo)", 11, 12),
}


def allocate_cents_exact(total_ha, counts_8):
    """Reparte total_ha en 8 tramos con centésimos enteros exactos (0.00 ha de deriva)."""
    total_cents = int(round(total_ha * 100))
    tot_px = int(sum(counts_8))
    if tot_px <= 0:
        return [0.0] * 8, [0.0] * 8

    exact_cents = [(c / tot_px) * total_cents for c in counts_8]
    floors = [int(math.floor(x)) for x in exact_cents]
    rem = total_cents - sum(floors)
    fracs = sorted(range(8), key=lambda i: (exact_cents[i] - floors[i]), reverse=True)
    for idx in fracs[:rem]:
        floors[idx] += 1

    ha_bins = [round(c / 100.0, 2) for c in floors]
    pct_bins = [round((c / tot_px) * 100.0, 1) for c in counts_8]
    return ha_bins, pct_bins


def diagnose_parcel(stage_id, ha_bins, pct_bins):
    """
    Matriz Agronómica con Doble Compuerta (% del tablón Ó hectáreas absolutas):
      1. inundacion:          b0 (<0.00) >= 3.0% ó >= 2.0 ha
      2. maleza_joven:        en emergencia (1-2 m), (NDVI >= 0.50: >= 8.0% ó >= 5.0 ha)
                              ó (NDVI >= 0.60: >= 3.0% ó >= 3.0 ha)
      3. suelo_critico:       en 3-4m (>= 15% ó >= 10 ha), 6-8m (>= 8% ó >= 6 ha),
                              11-12m (>= 12% ó >= 10 ha) en b1 (0.00-0.29)
      4. perfil_bimodal:      en 3-12m, vigor alto (>=0.60) >= 40% Y débil (<0.50: >= 15% ó >= 12 ha)
      5. desarrollo_bajo:     en 6-8m área >=0.70 < 50%, ó en 3-4m área >=0.40 < 50%
      6. acorde_edad:         resto (distribución coherente con la etapa fenológica)
    """
    p_water = pct_bins[0]
    h_water = ha_bins[0]
    p_soil = pct_bins[1]
    h_soil = ha_bins[1]
    p_ge40 = sum(pct_bins[3:])
    p_ge50 = sum(pct_bins[4:])
    h_ge50 = round(sum(ha_bins[4:]), 2)
    p_ge60 = sum(pct_bins[5:])
    h_ge60 = round(sum(ha_bins[5:]), 2)
    p_ge70 = sum(pct_bins[6:])
    p_lt50 = sum(pct_bins[:4])
    h_lt50 = round(sum(ha_bins[:4]), 2)

    if p_water >= 3.0 or h_water >= 2.0:
        return (
            "inundacion",
            f"Regla Inundación: {h_water:.2f} ha ({p_water:.1f} %) con NDVI < 0.00 (umbral ≥ 3 % ó ≥ 2 ha). Posible encharcamiento o drenaje desbordado.",
            f"Flooding rule: {h_water:.2f} ha ({p_water:.1f}%) at NDVI < 0.00 (trigger ≥ 3% or ≥ 2 ha). Possible waterlogging or blocked drainage.",
        )

    if stage_id == "emergencia":
        if (p_ge50 >= 8.0 or h_ge50 >= 5.0) or (p_ge60 >= 3.0 or h_ge60 >= 3.0):
            return (
                "maleza_joven",
                f"Regla Exceso Verde (1–2 m): {h_ge50:.2f} ha ({p_ge50:.1f} %) en NDVI ≥ 0.50 ({h_ge60:.2f} ha en ≥ 0.60). A 1–2 meses la caña no cierra ese dosel: revisar maleza o corte incompleto.",
                f"Early Green Excess (1–2 mo): {h_ge50:.2f} ha ({p_ge50:.1f}%) at NDVI ≥ 0.50 ({h_ge60:.2f} ha ≥ 0.60). 1–2 mo cane cannot form this canopy: inspect for weeds or uncut cane.",
            )
        return (
            "acorde_edad",
            f"Emergencia normal (1–2 m): {p_soil + pct_bins[2] + pct_bins[3]:.1f} % entre 0.00–0.49 sin parches verdes anómalos (≥0.50: {h_ge50:.2f} ha).",
            f"Normal emergence (1–2 mo): {p_soil + pct_bins[2] + pct_bins[3]:.1f}% in 0.00–0.49 with no anomalous high-green patches (≥0.50: {h_ge50:.2f} ha).",
        )

    if stage_id == "macollamiento" and (p_soil >= 15.0 or h_soil >= 10.0):
        return (
            "suelo_critico",
            f"Regla Suelo (3–4 m): {h_soil:.2f} ha ({p_soil:.1f} %) en 0.00–0.29 (umbral ≥ 15 % ó ≥ 10 ha). Evaluar fallas de germinación y resiembra.",
            f"Bare Soil rule (3–4 mo): {h_soil:.2f} ha ({p_soil:.1f}%) in 0.00–0.29 (trigger ≥ 15% or ≥ 10 ha). Inspect germination gaps and replanting.",
        )

    if stage_id == "crecimiento" and (p_soil >= 8.0 or h_soil >= 6.0):
        return (
            "suelo_critico",
            f"Regla Suelo (6–8 m): {h_soil:.2f} ha ({p_soil:.1f} %) despobladas en 0.00–0.29 (umbral ≥ 8 % ó ≥ 6 ha). Pérdida localizada de cepa.",
            f"Bare Soil rule (6–8 mo): {h_soil:.2f} ha ({p_soil:.1f}%) unpopulated in 0.00–0.29 (trigger ≥ 8% or ≥ 6 ha). Localized stand loss.",
        )

    if stage_id == "maduracion" and (p_soil >= 12.0 or h_soil >= 10.0):
        return (
            "suelo_critico",
            f"Regla Suelo (11–12 m): {h_soil:.2f} ha ({p_soil:.1f} %) en 0.00–0.29 (umbral ≥ 12 % ó ≥ 10 ha). Posible corte parcial, quema o volcamiento severo.",
            f"Bare Soil rule (11–12 mo): {h_soil:.2f} ha ({p_soil:.1f}%) in 0.00–0.29 (trigger ≥ 12% or ≥ 10 ha). Possible partial harvest, burn, or severe lodging.",
        )

    if stage_id in ("macollamiento", "crecimiento", "maduracion") and p_ge60 >= 40.0 and (p_lt50 >= 15.0 or h_lt50 >= 12.0):
        return (
            "perfil_bimodal",
            f"Regla Bimodal: coexisten {p_ge60:.1f} % de dosel alto (≥0.60) y {h_lt50:.2f} ha ({p_lt50:.1f} %) débiles (<0.50). El promedio oculta un foco interno.",
            f"Bimodal rule: {p_ge60:.1f}% high canopy (≥0.60) coexists with {h_lt50:.2f} ha ({p_lt50:.1f}%) weak area (<0.50). Block mean hides an internal hotspot.",
        )

    if (stage_id == "crecimiento" and p_ge70 < 50.0) or (stage_id == "macollamiento" and p_ge40 < 50.0):
        return (
            "desarrollo_bajo",
            f"Regla Desarrollo Bajo: solo {p_ge70 if stage_id == 'crecimiento' else p_ge40:.1f} % alcanza el rango objetivo de la etapa.",
            f"Low Growth rule: only {p_ge70 if stage_id == 'crecimiento' else p_ge40:.1f}% reaches the target canopy range for this stage.",
        )

    return (
        "acorde_edad",
        f"Distribución intraparcelaria coherente con la etapa ({p_ge60:.1f} % con NDVI ≥ 0.60; sin focos críticos de agua ni despoblación).",
        f"Intra-parcel distribution aligns with crop stage ({p_ge60:.1f}% at NDVI ≥ 0.60; no critical water or stand-loss hotspots).",
    )


def export_ndvi8_png(ndvi_utm, parcel_mask_utm, utm_transform, src_crs, out_png_path):
    """Reproyecta el NDVI real Sentinel-2 a EPSG:4326 en 8 colores discretos (incluye azul < 0.00)."""
    print("[4/4] Generando capa ráster PNG real de 8 rangos (incluyendo agua < 0.00 en azul)...")
    h, w = ndvi_utm.shape
    ndvi_clipped = np.where(parcel_mask_utm > 0, ndvi_utm, np.nan).astype(np.float32)

    left, bottom, right, top = rasterio.transform.array_bounds(h, w, utm_transform)
    dst_crs = "EPSG:4326"
    dst_transform, dst_w, dst_h = calculate_default_transform(src_crs, dst_crs, w, h, left, bottom, right, top)

    max_w = 1600
    if dst_w > max_w:
        scale_f = max_w / float(dst_w)
        dst_w = max_w
        dst_h = max(1, int(round(dst_h * scale_f)))
        dst_transform = rasterio.transform.from_bounds(
            *transform_bounds(src_crs, dst_crs, left, bottom, right, top), dst_w, dst_h
        )

    dst_ndvi = np.full((dst_h, dst_w), np.nan, dtype=np.float32)
    reproject(
        source=ndvi_clipped,
        destination=dst_ndvi,
        src_transform=utm_transform,
        src_crs=src_crs,
        dst_transform=dst_transform,
        dst_crs=dst_crs,
        resampling=Resampling.nearest,
        src_nodata=np.nan,
        dst_nodata=np.nan,
    )

    rgba = np.zeros((dst_h, dst_w, 4), dtype=np.uint8)
    valid = ~np.isnan(dst_ndvi)
    v = dst_ndvi

    # 8 colores exactos (b0 azul agua -> b1 rojo suelo -> ... -> b7 verde esmeralda)
    bins = [
        (valid & (v < 0.00), (2, 132, 199, 235)),       # #0284C7 Agua / inundación
        (valid & (v >= 0.00) & (v < 0.30), (185, 28, 28, 225)),   # #B91C1C Suelo desnudo
        (valid & (v >= 0.30) & (v < 0.40), (234, 88, 12, 225)),   # #EA580C
        (valid & (v >= 0.40) & (v < 0.50), (245, 158, 11, 225)),  # #F59E0B
        (valid & (v >= 0.50) & (v < 0.60), (234, 179, 8, 225)),   # #EAB308
        (valid & (v >= 0.60) & (v < 0.70), (132, 204, 22, 225)),  # #84CC16
        (valid & (v >= 0.70) & (v < 0.80), (22, 163, 74, 225)),   # #16A34A
        (valid & (v >= 0.80), (21, 128, 61, 235)),                # #15803D
    ]
    for mask, color in bins:
        rgba[mask] = color

    os.makedirs(os.path.dirname(out_png_path), exist_ok=True)
    img = Image.fromarray(rgba, mode="RGBA")
    img.save(out_png_path, format="PNG", optimize=True)

    w_lon, s_lat, e_lon, n_lat = rasterio.transform.array_bounds(dst_h, dst_w, dst_transform)
    coords = [
        [round(w_lon, 6), round(n_lat, 6)],
        [round(e_lon, 6), round(n_lat, 6)],
        [round(e_lon, 6), round(s_lat, 6)],
        [round(w_lon, 6), round(s_lat, 6)],
    ]
    kb = os.path.getsize(out_png_path) / 1024.0
    print(f"      -> Guardado {out_png_path} ({dst_w}x{dst_h} px, {kb:.1f} KB)")
    return coords


def main():
    # Reutilizar los 1,389 polígonos catastrales reales ya verificados de Palm Beach EAA
    src_geo_path = os.path.join("apps", "geoaudit", "data", "lotes_demo.geojson")
    src_fc = json.loads(open(src_geo_path, encoding="utf-8").read())
    src_feats = src_fc["features"]
    print(f"[1/4] Cargadas {len(src_feats)} parcelas catastrales reales de Palm Beach EAA ({src_fc['metadata']['total_hectareas']:,.2f} ha)...")

    all_lons = [pt[0] for f in src_feats for pt in f["geometry"]["coordinates"][0]]
    all_lats = [pt[1] for f in src_feats for pt in f["geometry"]["coordinates"][0]]
    bbox_wgs84 = [min(all_lons) - 0.005, min(all_lats) - 0.005, max(all_lons) + 0.005, max(all_lats) + 0.005]

    print(f"[2/4] Consultando escena Sentinel-2 L2A ({TARGET_SCENE_ID}) con máscara SCL=[4,5,6,7] (incluye agua)...")
    r = requests.post(
        STAC_SEARCH_URL,
        json={"collections": ["sentinel-2-l2a"], "ids": [TARGET_SCENE_ID], "limit": 1},
        timeout=30,
    )
    r.raise_for_status()
    item = r.json()["features"][0]
    assets = item["assets"]

    red_scale = float((assets["red"].get("raster:bands") or [{}])[0].get("scale", 0.0001))
    red_off = float((assets["red"].get("raster:bands") or [{}])[0].get("offset", 0.0))
    nir_scale = float((assets["nir"].get("raster:bands") or [{}])[0].get("scale", 0.0001))

    env_opts = {"GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR", "CPL_VSIL_CURL_ALLOWED_EXTENSIONS": ".tif"}
    with rasterio.Env(**env_opts):
        with rasterio.open(assets["red"]["href"]) as src_red:
            utm_crs = src_red.crs
            utm_bounds = transform_bounds("EPSG:4326", utm_crs, *bbox_wgs84, densify_pts=21)
            win = from_bounds(*utm_bounds, transform=src_red.transform).round_offsets().round_lengths()
            out_h = max(1, int(win.height // 2))
            out_w = max(1, int(win.width // 2))
            utm_transform = src_red.window_transform(win) * rasterio.Affine.scale(win.width / out_w, win.height / out_h)
            print(f"      -> Leyendo ventana real Sentinel-2 ({out_w}x{out_h} px a ~20m)...")
            red_dn = src_red.read(1, window=win, out_shape=(out_h, out_w), resampling=Resampling.bilinear).astype(np.float32)

        with rasterio.open(assets["nir"]["href"]) as src_nir:
            nir_dn = src_nir.read(1, window=win, out_shape=(out_h, out_w), resampling=Resampling.bilinear).astype(np.float32)

        with rasterio.open(assets["scl"]["href"]) as src_scl:
            win_scl = from_bounds(*utm_bounds, transform=src_scl.transform)
            scl = src_scl.read(1, window=win_scl, out_shape=(out_h, out_w), resampling=Resampling.nearest)

    # SCL=[4: veg, 5: bare soil, 6: WATER (inundación!), 7: unclassified]
    valid = (red_dn > 0) & (nir_dn > 0) & np.isin(scl, [4, 5, 6, 7])
    veg_mask = (red_dn > 0) & (nir_dn > 0) & np.isin(scl, [4, 5])
    red_med = float(np.median(red_dn[veg_mask])) if np.any(veg_mask) else 0.0
    use_off = red_off if (red_off < 0 and red_med > 1000.0) else 0.0
    print(f"      -> Verificación radiométrica PB04: RED mediana={red_med:.1f} -> offset efectivo={use_off}")

    red_ref = np.clip(red_dn * red_scale + use_off, 0.0001, 1.0)
    nir_ref = np.clip(nir_dn * nir_scale + use_off, 0.0001, 1.0)
    ndvi = np.where(valid, (nir_ref - red_ref) / (nir_ref + red_ref), np.nan).astype(np.float32)

    print("[3/4] Calculando distribución real de hectáreas en 8 rangos por parcela...")
    shapes_utm = []
    for idx, f in enumerate(src_feats, start=1):
        g_utm = transform_geom("EPSG:4326", utm_crs, f["geometry"])
        shapes_utm.append((g_utm, idx))

    parcel_id_raster = rasterize(shapes_utm, out_shape=ndvi.shape, transform=utm_transform, fill=0, dtype="int32")

    vmask = (parcel_id_raster > 0) & (~np.isnan(ndvi))
    pids = parcel_id_raster[vmask]
    nvals = ndvi[vmask]
    # Clasificar cada píxel en índice de bin 0..7
    bin_idx = np.digitize(nvals, BIN_EDGES)  # 0:<0, 1:0-0.30, ..., 7:>=0.80

    n_parcels = len(src_feats)
    # Conteo rápido 2D (parcela x 8 bins)
    flat_idx = pids * 8 + bin_idx
    bin_matrix = np.bincount(flat_idx, minlength=(n_parcels + 1) * 8).reshape(n_parcels + 1, 8)
    tot_counts = bin_matrix.sum(axis=1)
    sums = np.bincount(pids, weights=nvals, minlength=n_parcels + 1)
    sums_sq = np.bincount(pids, weights=nvals * nvals, minlength=n_parcels + 1)

    rng = random.Random(20260817)
    out_features = []
    diag_counts = {}
    global_ha_cents = [0] * 8

    for idx, f in enumerate(src_feats, start=1):
        p = f["properties"]
        cnt = int(tot_counts[idx])
        if cnt < 20:
            continue
        counts_8 = [int(x) for x in bin_matrix[idx]]
        ha = round(float(p["hectareas"]), 2)
        ha_bins, pct_bins = allocate_cents_exact(ha, counts_8)

        mean_ndvi = round(float(sums[idx] / cnt), 3)
        var_ndvi = max(0.0, float(sums_sq[idx] / cnt) - mean_ndvi * mean_ndvi)
        std_ndvi = round(math.sqrt(var_ndvi), 3)
        cv_ndvi = round((std_ndvi / max(0.01, abs(mean_ndvi))) * 100.0, 1)

        # Asignar etapa fenológica (4 etapas: incluye 1–2 meses recién sembrado/cortado)
        # Coherente con los datos reales + casos realistas de maleza en lotes jóvenes (1–2 m)
        p_soil_emerg = pct_bins[1] + pct_bins[2] + pct_bins[3]  # 0.00–0.49
        p_ge50 = sum(pct_bins[4:])
        if p_soil_emerg >= 55.0:
            stage_id = "emergencia" if (idx % 3 != 0) else "macollamiento"
        elif p_soil_emerg >= 35.0 and p_ge50 >= 20.0 and (idx % 4 == 0):
            # Caso real pedagógico: lote recién sembrado/cortado (1-2 m) con parches >= 0.50 (maleza / corte incompleto)
            stage_id = "emergencia"
        elif mean_ndvi >= 0.68:
            stage_id = "crecimiento" if (idx % 4 != 0) else "maduracion"
        elif mean_ndvi >= 0.55:
            stage_id = "maduracion" if (idx % 2 == 0) else "crecimiento"
        else:
            stage_id = "macollamiento"

        st_es, st_en, m_lo, m_hi = STAGES[stage_id]
        edad_m = rng.randint(m_lo, m_hi)

        diag_id, diag_es, diag_en = diagnose_parcel(stage_id, ha_bins, pct_bins)
        diag_counts[diag_id] = diag_counts.get(diag_id, 0) + 1
        for bi in range(8):
            global_ha_cents[bi] += int(round(ha_bins[bi] * 100))

        # Dominante bin (0..7)
        dom_bin = int(np.argmax(counts_8))

        props = {
            "lote_id": p["lote_id"],
            "zona_id": p["zona_id"],
            "zona_es": p["zona_es"],
            "zona_en": p["zona_en"],
            "supervisor": p["supervisor"],
            "variedad": p["variedad"],
            "etapa_id": stage_id,
            "etapa_es": st_es,
            "etapa_en": st_en,
            "edad_meses": edad_m,
            "hectareas": ha,
            "ndvi_media": mean_ndvi,
            "ndvi_std": std_ndvi,
            "cv_ndvi_pct": cv_ndvi,
            "pixeles_s2": cnt,
            "dom_bin": dom_bin,
            "diagnostico": diag_id,
            "diag_es": diag_es,
            "diag_en": diag_en,
            # Hectáreas exactas en los 8 rangos (suma == hectareas, 0.00 ha drift)
            "ha_b0": ha_bins[0], "pct_b0": pct_bins[0],
            "ha_b1": ha_bins[1], "pct_b1": pct_bins[1],
            "ha_b2": ha_bins[2], "pct_b2": pct_bins[2],
            "ha_b3": ha_bins[3], "pct_b3": pct_bins[3],
            "ha_b4": ha_bins[4], "pct_b4": pct_bins[4],
            "ha_b5": ha_bins[5], "pct_b5": pct_bins[5],
            "ha_b6": ha_bins[6], "pct_b6": pct_bins[6],
            "ha_b7": ha_bins[7], "pct_b7": pct_bins[7],
        }
        out_features.append({"type": "Feature", "geometry": f["geometry"], "properties": props})

    out_dir = os.path.join("apps", "geoprofile", "data")
    os.makedirs(out_dir, exist_ok=True)
    ndvi_png_path = os.path.join(out_dir, "ndvi8_sentinel2_real.png")
    ndvi_coords = export_ndvi8_png(ndvi, parcel_id_raster, utm_transform, utm_crs, ndvi_png_path)

    # Reutilizar exactamente el RGB Sentinel-2 2026-08-17 ya exportado y alinear sus coordenadas exactas
    # Exportar RGB con las mismas ndvi_coords exactas para 0.0 px de desfase
    rgb_webp_path = os.path.join(out_dir, "rgb_sentinel2_real.webp")
    src_rgb = os.path.join("apps", "geoaudit", "data", "rgb_sentinel2_real.webp")
    if os.path.exists(src_rgb) and src_fc["metadata"].get("rgb_raster_coords") == ndvi_coords:
        shutil.copyfile(src_rgb, rgb_webp_path)
        print(f"      -> Copiado RGB exacto ({os.path.getsize(rgb_webp_path)/1024:.1f} KB)")
    else:
        # Generar RGB en las mismas coordenadas exactas ndvi_coords
        w_lon, n_lat = ndvi_coords[0]
        e_lon, s_lat = ndvi_coords[2]
        dst_w, dst_h = 1600, Image.open(ndvi_png_path).size[1]
        dst_t = rasterio.transform.from_bounds(w_lon, s_lat, e_lon, n_lat, dst_w, dst_h)
        with rasterio.Env(**env_opts):
            with rasterio.open(assets["visual"]["href"]) as src_v:
                vb = transform_bounds("EPSG:4326", src_v.crs, w_lon, s_lat, e_lon, n_lat, densify_pts=21)
                vw = from_bounds(*vb, transform=src_v.transform).round_offsets().round_lengths()
                oh, ow = max(1, int(vw.height // 2)), max(1, int(vw.width // 2))
                vt = src_v.window_transform(vw) * rasterio.Affine.scale(vw.width / ow, vw.height / oh)
                rgb_src = src_v.read([1, 2, 3], window=vw, out_shape=(3, oh, ow), resampling=Resampling.bilinear)
                src_vcrs = src_v.crs
        dst_rgb = np.zeros((3, dst_h, dst_w), dtype=np.uint8)
        for b in range(3):
            reproject(source=rgb_src[b], destination=dst_rgb[b], src_transform=vt, src_crs=src_vcrs,
                      dst_transform=dst_t, dst_crs="EPSG:4326", resampling=Resampling.bilinear, src_nodata=0, dst_nodata=0)
        alpha = np.where((dst_rgb[0] > 0) | (dst_rgb[1] > 0) | (dst_rgb[2] > 0), 255, 0).astype(np.uint8)
        Image.fromarray(np.dstack([dst_rgb[0], dst_rgb[1], dst_rgb[2], alpha]), mode="RGBA").save(rgb_webp_path, format="WEBP", quality=82, method=4)
        print(f"      -> Generado RGB exacto ({dst_w}x{dst_h}, {os.path.getsize(rgb_webp_path)/1024:.1f} KB)")

    total_ha = round(sum(round(f["properties"]["hectareas"] * 100) for f in out_features) / 100.0, 2)
    out_fc = {
        "type": "FeatureCollection",
        "metadata": {
            "app": "4Ruy GeoProfile",
            "source": "Palm Beach County GIS (Public Domain) + Sentinel-2 L2A Real (AWS Earth Search STAC)",
            "sentinel2_scene": TARGET_SCENE_ID,
            "sentinel2_date": "2026-08-17",
            "sentinel2_cloud_pct": 0.48,
            "scl_classes_included": [4, 5, 6, 7],
            "crop_focus": "sugarcane",
            "total_lotes": len(out_features),
            "total_hectareas": total_ha,
            "global_bins_ha": {BIN_KEYS[i]: round(global_ha_cents[i] / 100.0, 2) for i in range(8)},
            "center": src_fc["metadata"]["center"],
            "ndvi_raster_url": "data/ndvi8_sentinel2_real.png",
            "ndvi_raster_coords": ndvi_coords,
            "rgb_raster_url": "data/rgb_sentinel2_real.webp",
            "rgb_raster_coords": ndvi_coords,
            "demo_notice_es": "Everglades Agricultural Area, FL · Sentinel-2 Real (2026-08-17, incluye agua SCL=6): Desglose exacto de hectáreas en 8 rangos NDVI 100 % reales. Mapa base Esri: solo referencia (otra fecha). Edad de caña: escenario operativo demostrativo.",
            "demo_notice_en": "Everglades Agricultural Area, FL · Real Sentinel-2 (2026-08-17, includes water SCL=6): Exact 8-bin NDVI hectare breakdown 100% real. Esri basemap: reference only (different date). Sugarcane age: operational demo scenario.",
        },
        "features": out_features,
    }

    out_geo = os.path.join(out_dir, "lotes_geoprofile.geojson")
    with open(out_geo, "w", encoding="utf-8") as fp:
        json.dump(out_fc, fp, ensure_ascii=False, separators=(",", ":"))

    kb = os.path.getsize(out_geo) / 1024.0
    print(f"[OK] Guardado {out_geo} ({kb:.1f} KB)")
    print(f"     Parcelas: {len(out_features)} | Superficie total: {total_ha:,.2f} ha")
    print(f"     Hectáreas globales por rango (b0 <0 .. b7 >=0.80): {out_fc['metadata']['global_bins_ha']}")
    print(f"     Diagnósticos orientativos: {diag_counts}")


if __name__ == "__main__":
    main()
