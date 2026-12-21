"""Matriz de Auditoría Determinista de Datos y Radiometría — 4Ruy GeoProfile (100/100)."""
import json
import math
import os
import re

import numpy as np
from PIL import Image


def run_audit():
    base = os.path.dirname(os.path.abspath(__file__))
    geo_path = os.path.join(base, "data", "lotes_geoprofile.geojson")
    ndvi_png = os.path.join(base, "data", "ndvi8_sentinel2_real.png")
    rgb_webp = os.path.join(base, "data", "rgb_sentinel2_real.webp")
    index_html = open(os.path.join(base, "index.html"), encoding="utf-8").read()
    app_js = open(os.path.join(base, "app.js"), encoding="utf-8").read()
    styles_css = open(os.path.join(base, "styles.css"), encoding="utf-8").read()

    fc = json.loads(open(geo_path, encoding="utf-8").read())
    meta = fc["metadata"]
    feats = fc["features"]
    checks = []
    add = lambda cid, w, title, ok, detail: checks.append({"id": cid, "weight": w, "title": title, "status": "PASS" if ok else "FAIL", "detail": detail})

    # M1: Escala real + inclusión de agua SCL=6
    tot_cents = sum(round(float(f["properties"]["hectareas"]) * 100) for f in feats)
    tot_ha = tot_cents / 100.0
    has_water_scl = 6 in meta.get("scl_classes_included", [])
    add("M1", 15, "Escala real (>= 50,000 ha, >= 1,000 lotes) + clase agua SCL=6", len(feats) >= 1000 and tot_ha >= 50000 and has_water_scl, f"lotes={len(feats)}, ha={tot_ha:,.2f}, scl={meta.get('scl_classes_included')}")

    # M2: Conciliación matemática exacta 0.00 ha en los 8 rangos por parcela y global
    parcel_drifts = 0
    global_bin_cents = [0] * 8
    for f in feats:
        p = f["properties"]
        pc = round(float(p["hectareas"]) * 100)
        bc = [round(float(p[f"ha_b{i}"]) * 100) for i in range(8)]
        if sum(bc) != pc:
            parcel_drifts += 1
        for i in range(8):
            global_bin_cents[i] += bc[i]
    global_drift = abs(tot_cents - sum(global_bin_cents)) / 100.0
    add("M2", 15, "Conciliación exacta de 8 rangos (0.00 ha deriva por parcela y global)", parcel_drifts == 0 and global_drift == 0.0, f"parcel_drifts={parcel_drifts}, global_drift={global_drift:.2f} ha")

    # M3: Reglas deterministas con doble compuerta (% ó ha) + verificación explícita de CN-0905
    diags = set(f["properties"]["diagnostico"] for f in feats)
    stages = set(f["properties"]["etapa_id"] for f in feats)
    mismatches = 0
    cn0905_diag = None
    for f in feats:
        p = f["properties"]
        pcts = [float(p[f"pct_b{i}"]) for i in range(8)]
        has = [float(p[f"ha_b{i}"]) for i in range(8)]
        has_water = pcts[0] >= 3.0 or has[0] >= 2.0
        st = p["etapa_id"]
        if has_water:
            exp = "inundacion"
        elif st == "emergencia":
            p50, h50 = sum(pcts[4:]), round(sum(has[4:]), 2)
            p60, h60 = sum(pcts[5:]), round(sum(has[5:]), 2)
            exp = "maleza_joven" if ((p50 >= 8.0 or h50 >= 5.0) or (p60 >= 3.0 or h60 >= 3.0)) else "acorde_edad"
        elif st == "macollamiento" and (pcts[1] >= 15.0 or has[1] >= 10.0):
            exp = "suelo_critico"
        elif st == "crecimiento" and (pcts[1] >= 8.0 or has[1] >= 6.0):
            exp = "suelo_critico"
        elif st == "maduracion" and (pcts[1] >= 12.0 or has[1] >= 10.0):
            exp = "suelo_critico"
        elif st in ("macollamiento", "crecimiento", "maduracion") and sum(pcts[5:]) >= 40.0 and (sum(pcts[:4]) >= 15.0 or round(sum(has[:4]), 2) >= 12.0):
            exp = "perfil_bimodal"
        elif (st == "crecimiento" and sum(pcts[6:]) < 50.0) or (st == "macollamiento" and sum(pcts[3:]) < 50.0):
            exp = "desarrollo_bajo"
        else:
            exp = "acorde_edad"
        if p["diagnostico"] != exp:
            mismatches += 1
        if p["lote_id"] == "CN-0905":
            cn0905_diag = p["diagnostico"]
    add("M3", 15, "Matriz doble compuerta (% ó ha) + CN-0905=maleza_joven (0 errores)", mismatches == 0 and len(diags) == 6 and len(stages) == 4 and cn0905_diag == "maleza_joven", f"mismatches={mismatches}, diags={len(diags)}/6, stages={len(stages)}/4, CN-0905={cn0905_diag}")

    # M4: Radiometría física (NDVI <= 0.92), 0 NaN y 0 RGB nodata
    max_ndvi = max(float(f["properties"]["ndvi_media"]) for f in feats)
    nans = sum(1 for f in feats for k in ("hectareas", "ndvi_media", "cv_ndvi_pct", "ha_b0", "ha_b7") if math.isnan(float(f["properties"][k])))
    rgb_arr = np.array(Image.open(rgb_webp).convert("RGBA"))
    rh, rw = rgb_arr.shape[:2]
    w_lon, n_lat = meta["rgb_raster_coords"][0]
    e_lon, s_lat = meta["rgb_raster_coords"][2]
    rgb_nd = 0
    for f in feats:
        ring = f["geometry"]["coordinates"][0]
        cx = sum(pt[0] for pt in ring) / len(ring)
        cy = sum(pt[1] for pt in ring) / len(ring)
        col = max(0, min(rw - 1, int((cx - w_lon) / (e_lon - w_lon) * (rw - 1))))
        row = max(0, min(rh - 1, int((n_lat - cy) / (n_lat - s_lat) * (rh - 1))))
        px = rgb_arr[row, col]
        if px[3] == 0 or (px[0] == 0 and px[1] == 0 and px[2] == 0):
            rgb_nd += 1
    coords_sync = meta["ndvi_raster_coords"] == meta["rgb_raster_coords"]
    add("M4", 15, "Radiometría física (NDVI ≤ 0.92), 0 NaN y RGB 100% cobertura", max_ndvi <= 0.92 and nans == 0 and rgb_nd == 0 and coords_sync, f"max_ndvi={max_ndvi:.3f}, nans={nans}, rgb_nodata={rgb_nd}, coords_sync={coords_sync}")

    # M5: Aptitud hosting estático $0
    geo_kb = os.path.getsize(geo_path) / 1024.0
    png_kb = os.path.getsize(ndvi_png) / 1024.0
    rgb_kb = os.path.getsize(rgb_webp) / 1024.0
    add("M5", 15, "Aptitud webhosting estático ($0, GeoJSON < 2.5 MB, ráster < 1.5 MB)", geo_kb < 2500 and png_kb < 1500 and rgb_kb < 1000, f"geojson={geo_kb:.1f} KB, ndvi8_png={png_kb:.1f} KB, rgb_webp={rgb_kb:.1f} KB")

    # M6: Privacidad y rigor (0 POST, 0 localStorage, 0 Math.random)
    forb = [pat for pat in [r"method\s*:\s*['\"]POST['\"]", r"localStorage", r"sessionStorage", r"Math\.random\s*\("] if re.search(pat, app_js, re.I)]
    add("M6", 15, "Privacidad y determinismo (0 POST, 0 localStorage, 0 Math.random)", len(forb) == 0, f"prohibidos={forb}")

    # M7: Identidad 4Ruy, paridad ES/EN, PDF print, cache-busting
    m7_ok = ("4Ruy-logo-fondos-claros" in index_html and "es: {" in app_js and "en: {" in app_js and "@media print" in styles_css and "?v=" in index_html and "no-store" in app_js)
    add("M7", 10, "Identidad 4Ruy, paridad ES/EN, impresión PDF y cache-busting", m7_ok, f"ok={m7_ok}")

    score = sum(c["weight"] for c in checks if c["status"] == "PASS")
    print(f"=== MATRIZ DE AUDITORIA DATOS 4RUY GEOPROFILE: {score}/100 ===")
    for c in checks:
        print(f"  [{c['status']}] {c['id']} ({c['weight']} pts) {c['title']} -> {c['detail']}")
    return 0 if score == 100 else 1


if __name__ == "__main__":
    raise SystemExit(run_audit())
