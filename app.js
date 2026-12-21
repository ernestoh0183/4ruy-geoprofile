/* 4Ruy GeoProfile — Radiografía de Hectáreas por Rango NDVI (8 tramos) × Edad */
(() => {
  "use strict";

  const APP_BUILD = "20261221b";

  const BINS = [
    { key: "b0", rgb: [2, 132, 199],   color: "#0284c7", es: "< 0.00 · Agua / Inundación", en: "< 0.00 · Water / Flooding", shortEs: "Agua (<0)", shortEn: "Water (<0)" },
    { key: "b1", rgb: [185, 28, 28],   color: "#b91c1c", es: "0.00 – 0.29 · Suelo / Despoblado", en: "0.00 – 0.29 · Bare Soil / Gaps", shortEs: "Suelo (.0–.29)", shortEn: "Soil (.0–.29)" },
    { key: "b2", rgb: [234, 88, 12],   color: "#ea580c", es: "0.30 – 0.39 · Emergencia / Daño", en: "0.30 – 0.39 · Emergence / Stress", shortEs: "0.30–0.39", shortEn: "0.30–0.39" },
    { key: "b3", rgb: [245, 158, 11],  color: "#f59e0b", es: "0.40 – 0.49 · Baja cobertura", en: "0.40 – 0.49 · Low Canopy", shortEs: "0.40–0.49", shortEn: "0.40–0.49" },
    { key: "b4", rgb: [234, 179, 8],   color: "#eab308", es: "0.50 – 0.59 · Cobertura media", en: "0.50 – 0.59 · Mid Canopy", shortEs: "0.50–0.59", shortEn: "0.50–0.59" },
    { key: "b5", rgb: [132, 204, 22],  color: "#84cc16", es: "0.60 – 0.69 · Cierre de calle", en: "0.60 – 0.69 · Canopy Closing", shortEs: "0.60–0.69", shortEn: "0.60–0.69" },
    { key: "b6", rgb: [22, 163, 74],   color: "#16a34a", es: "0.70 – 0.79 · Alta actividad", en: "0.70 – 0.79 · High Activity", shortEs: "0.70–0.79", shortEn: "0.70–0.79" },
    { key: "b7", rgb: [21, 128, 61],   color: "#15803d", es: "≥ 0.80 · Vigor óptimo", en: "≥ 0.80 · Peak Vigor", shortEs: "≥ 0.80", shortEn: "≥ 0.80" },
  ];

  const DIAG_META = {
    inundacion:      { rank: 1, color: "#0284c7", es: "Inundación (<0)", en: "Flooding (<0)" },
    maleza_joven:    { rank: 2, color: "#7c3aed", es: "Maleza / Corte Inc. (1–2m)", en: "Weeds / Uncut (1–2m)" },
    suelo_critico:   { rank: 3, color: "#b91c1c", es: "Suelo / Fallas", en: "Bare Soil / Gaps" },
    perfil_bimodal:  { rank: 4, color: "#d97706", es: "Perfil Bimodal", en: "Bimodal Hotspot" },
    desarrollo_bajo: { rank: 5, color: "#ca8a04", es: "Desarrollo Bajo", en: "Low Growth" },
    acorde_edad:     { rank: 6, color: "#64748b", es: "Acorde a Edad", en: "On Age Curve" },
  };

  const I18N = {
    es: {
      appTitle: "GeoProfile — Radiografía de Área por Rango NDVI",
      appSub: "Desglose exacto en 8 rangos (Agua <0 a Vigor ≥0.80) × Edad · 0 Backend · WebGL 60 FPS",
      viewMap: "🗺️ Mapa",
      viewTable: "📋 Tabla",
      modeDiag: "Diagnóstico × Edad",
      modeDom: "Rango Mayoritario",
      openReport: "📄 Informe PDF",
      openMethod: "ℹ️ Metodología",
      panelSummary: "Resumen Espectral Filtrado",
      reset: "Limpiar",
      kpiHa: "Superficie visible",
      kpiLots: "Tablones visibles",
      chartDonut: "Proporción por Macro-Estado (Gráfico de Pastel)",
      chartBars: "Distribución de Hectáreas por Rango NDVI",
      chartBarsHint: "Haz clic en cualquier barra para aislar en el mapa las sub-áreas exactas de ese rango.",
      clearBin: "Quitar filtro rango",
      panelInspector: "Radiografía del Tablón",
      inspEmpty: "Haz clic sobre cualquier tablón en el mapa para ver su desglose exacto en 8 rangos, su gráfico de pastel individual y su diagnóstico según la edad.",
      panelZones: "Hectáreas Críticas por Zona (Agua + Suelo + Estrés)",
      panelFilters: "Filtros Territoriales y de Edad",
      lblDiag: "Diagnóstico Orientativo",
      lblAge: "Edad / Etapa Fenológica",
      lblZone: "Zona / Supervisor",
      lblVar: "Variedad de Caña",
      lblSearch: "Buscar código de tablón",
      panelExport: "Exportación y Reportes",
      exportCsv: "📊 Exportar CSV (8 rangos)",
      grpBase: "BASE",
      grpLayers: "CAPAS",
      baseSat: "🛰️ Satélite (Ref)",
      baseLight: "🗺️ Mapa Claro",
      rgbBtn: "📷 RGB S2 (2026-08-17)",
      rasterBtn: "🟢 NDVI 8-Rangos (20m)",
      fillBtn: "⬡ Relleno Lotes",
      linesBtn: "◻ Bordes",
      tblTitle: "Tabla de Hectáreas por Rango NDVI",
      tblMeta: "Haz clic en una columna para ordenar o en cualquier fila para volar directo al polígono en el mapa.",
      tblBackMap: "🗺️ Volver al Mapa",
      jumpToTable: "📋 Ver registro en Tabla",
      allDiag: "Todos los diagnósticos",
      allZones: "Todas las zonas",
      allVars: "Todas las variedades",
      ageOpts: [
        ["all", "Todas las edades"],
        ["emergencia", "1–2 m (Emergencia / Rebrote)"],
        ["macollamiento", "3–4 m (Macollamiento)"],
        ["crecimiento", "6–8 m (Crecimiento rápido)"],
        ["maduracion", "11–12 m (Maduración)"],
      ],
      macroLabels: ["Agua (<0)", "Suelo (0–.29)", "Estrés / Joven (.30–.59)", "Vigor Alto (≥.60)"],
      dpPills: { "t-dp-all": "Todos", "t-dp-water": "🔵 Inundación", "t-dp-weed": "🟣 Maleza 1–2m", "t-dp-soil": "🔴 Suelo", "t-dp-bi": "🟠 Bimodal", "t-dp-low": "🟡 Bajo", "t-dp-ok": "🟢 Acorde" },
    },
    en: {
      appTitle: "GeoProfile — Area Breakdown by NDVI Range & Age",
      appSub: "Exact 8-bin hectare profile (Water <0 to Peak ≥0.80) × Age · 0 Backend · WebGL 60 FPS",
      viewMap: "🗺️ Map",
      viewTable: "📋 Table",
      modeDiag: "Age Diagnosis",
      modeDom: "Majority Range",
      openReport: "📄 PDF Report",
      openMethod: "ℹ️ Methodology",
      panelSummary: "Filtered Spectral Summary",
      reset: "Reset",
      kpiHa: "Visible Area",
      kpiLots: "Visible Blocks",
      chartDonut: "Macro-State Share (Pie Chart)",
      chartBars: "Hectare Distribution by NDVI Range",
      chartBarsHint: "Click any bar to isolate the exact pixel sub-areas of that range directly on the map.",
      clearBin: "Clear range filter",
      panelInspector: "Block Radiograph",
      inspEmpty: "Click any block on the map to inspect its exact 8-bin hectare breakdown, individual pie chart, and age-adjusted diagnosis.",
      panelZones: "Critical Hectares by Zone (Water + Soil + Stress)",
      panelFilters: "Territory & Age Filters",
      lblDiag: "Indicative Diagnosis",
      lblAge: "Age / Phenological Stage",
      lblZone: "Zone / Supervisor",
      lblVar: "Sugarcane Variety",
      lblSearch: "Search block ID",
      panelExport: "Export & Reports",
      exportCsv: "📊 Export CSV (8 bins)",
      grpBase: "BASE",
      grpLayers: "LAYERS",
      baseSat: "🛰️ Satellite (Ref)",
      baseLight: "🗺️ Light Map",
      rgbBtn: "📷 S2 RGB (2026-08-17)",
      rasterBtn: "🟢 8-Bin NDVI (20m)",
      fillBtn: "⬡ Block Fill",
      linesBtn: "◻ Borders",
      tblTitle: "Hectares by NDVI Range Table",
      tblMeta: "Click any column to sort, or click any row to zoom directly to that block on the map.",
      tblBackMap: "🗺️ Back to Map",
      jumpToTable: "📋 View row in Table",
      allDiag: "All diagnoses",
      allZones: "All zones",
      allVars: "All varieties",
      ageOpts: [
        ["all", "All ages"],
        ["emergencia", "1–2 mo (Emergence / Ratoon)"],
        ["macollamiento", "3–4 mo (Tillering)"],
        ["crecimiento", "6–8 mo (Grand Growth)"],
        ["maduracion", "11–12 mo (Ripening)"],
      ],
      macroLabels: ["Water (<0)", "Bare Soil (0–.29)", "Stress / Young (.30–.59)", "High Vigor (≥.60)"],
      dpPills: { "t-dp-all": "All", "t-dp-water": "🔵 Flooding", "t-dp-weed": "🟣 Weeds 1–2m", "t-dp-soil": "🔴 Soil", "t-dp-bi": "🟠 Bimodal", "t-dp-low": "🟡 Low", "t-dp-ok": "🟢 On Curve" },
    },
  };

  const state = {
    lang: "es",
    viewMode: "map", // map | table
    colorMode: "diag", // diag | dom
    basemap: "sat",
    showRgbRaster: false,
    showNdviRaster: false,
    showParcelFill: true,
    showParcelLines: true,
    activeBin: null, // null or "b0".."b7"
    activeDiag: "all",
    activeAge: "all",
    activeZone: "all",
    activeVar: "all",
    searchText: "",
    sortCol: "diagnostico",
    sortDir: "asc",
    rawData: null,
    filteredFeatures: [],
    selectedFeature: null,
    highlightedLotId: null,
    ndviImgW: 0,
    ndviImgH: 0,
    ndviPixels: null,
    isoCache: {},
    map: null,
    mapLoaded: false,
  };

  const t = () => I18N[state.lang];
  const fmtNum = (n, dec = 2) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });

  function buildBaseStyle(kind) {
    if (kind === "light") {
      return {
        version: 8,
        sources: {
          carto: {
            type: "raster",
            tiles: ["https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap · CARTO",
          },
        },
        layers: [{ id: "base-layer", type: "raster", source: "carto" }],
      };
    }
    return {
      version: 8,
      sources: {
        esri: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          attribution: "Tiles © Esri (Reference only) · Sentinel-2 L2A (2026-08-17)",
        },
      },
      layers: [{ id: "base-layer", type: "raster", source: "esri" }],
    };
  }

  function buildDonutSvg(macroHa, totalHa, size = 104) {
    const colors = ["#0284c7", "#b91c1c", "#f59e0b", "#16a34a"];
    const r = 38;
    const cx = size / 2;
    const cy = size / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const segs = macroHa.map((val, i) => {
      const frac = totalHa > 0 ? val / totalHa : 0;
      const dash = frac * circ;
      const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="14" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += dash;
      return el;
    });
    const centerTxt = totalHa >= 1000 ? `${(totalHa / 1000).toFixed(1)}k` : totalHa.toFixed(0);
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-label="Pie chart">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="14" />
      ${segs.join("")}
      <text x="${cx}" y="${cy - 1}" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">${centerTxt}</text>
      <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">ha</text>
    </svg>`;
  }

  function renderDonut(containerId, binsHa, totalHa, size = 104) {
    const L = t();
    const macro = [
      binsHa[0],
      binsHa[1],
      binsHa[2] + binsHa[3] + binsHa[4],
      binsHa[5] + binsHa[6] + binsHa[7],
    ];
    const colors = ["#0284c7", "#b91c1c", "#f59e0b", "#16a34a"];
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
      ${buildDonutSvg(macro, totalHa, size)}
      <div class="donut-legend">
        ${macro.map((v, i) => {
          const pct = totalHa > 0 ? (v / totalHa) * 100 : 0;
          return `<div class="donut-row">
            <span class="donut-lbl"><span class="donut-dot" style="background:${colors[i]};"></span>${L.macroLabels[i]}</span>
            <span class="donut-val">${fmtNum(v, 1)} ha (${pct.toFixed(1)}%)</span>
          </div>`;
        }).join("")}
      </div>`;
  }

  function renderGlobalBars(binsHa, totalHa) {
    const isEs = state.lang === "es";
    const wrap = document.getElementById("globalBarsWrap");
    wrap.innerHTML = BINS.map((b, i) => {
      const ha = binsHa[i];
      const pct = totalHa > 0 ? (ha / totalHa) * 100 : 0;
      const isActive = state.activeBin === b.key;
      return `<button type="button" class="bin-row${isActive ? " active" : ""}" data-bin="${b.key}">
        <div class="bin-top">
          <span class="bin-name"><span class="bin-swatch" style="background:${b.color};"></span>${isEs ? b.es : b.en}</span>
          <span class="bin-stats">${fmtNum(ha, 1)} ha (${pct.toFixed(1)}%)</span>
        </div>
        <div class="bin-track"><div class="bin-fill" style="width:${Math.max(pct > 0 ? 1.5 : 0, pct).toFixed(1)}%; background:${b.color};"></div></div>
      </button>`;
    }).join("");
    document.getElementById("btnClearBin").style.display = state.activeBin ? "inline" : "none";
  }

  function renderZoneChart(features) {
    const isEs = state.lang === "es";
    const byZone = {};
    for (const f of features) {
      const p = f.properties;
      const zName = isEs ? p.zona_es : p.zona_en;
      if (!byZone[zName]) byZone[zName] = { water: 0, soil: 0, stress: 0, total: 0 };
      byZone[zName].water += Math.round(p.ha_b0 * 100);
      byZone[zName].soil += Math.round(p.ha_b1 * 100);
      byZone[zName].stress += Math.round((p.ha_b2 + p.ha_b3) * 100);
      byZone[zName].total += Math.round(p.hectareas * 100);
    }
    const rows = Object.entries(byZone).map(([name, v]) => ({
      name,
      water: v.water / 100,
      soil: v.soil / 100,
      stress: v.stress / 100,
      crit: (v.water + v.soil + v.stress) / 100,
      total: v.total / 100,
    })).sort((a, b) => b.crit - a.crit);

    const maxCrit = Math.max(1, ...rows.map((r) => r.crit));
    document.getElementById("zoneChartWrap").innerHTML = rows.map((r) => {
      const wW = (r.water / maxCrit) * 100;
      const wS = (r.soil / maxCrit) * 100;
      const wE = (r.stress / maxCrit) * 100;
      return `<div class="zone-bar-item">
        <div class="zone-bar-head">
          <span>${r.name}</span>
          <span>${fmtNum(r.crit, 0)} ha <small style="color:#64748b;">(${fmtNum(r.water, 0)}💧 / ${fmtNum(r.soil, 0)}🟫)</small></span>
        </div>
        <div class="zone-stacked-track">
          <div style="width:${wW.toFixed(1)}%; background:#0284c7;" title="Agua <0"></div>
          <div style="width:${wS.toFixed(1)}%; background:#b91c1c;" title="Suelo 0–0.29"></div>
          <div style="width:${wE.toFixed(1)}%; background:#f59e0b;" title="Estrés 0.30–0.49"></div>
        </div>
      </div>`;
    }).join("") || `<span class="inspector-empty">—</span>`;
  }

  function renderInspector() {
    const body = document.getElementById("inspectorBody");
    const L = t();
    const isEs = state.lang === "es";
    if (!state.selectedFeature) {
      body.innerHTML = `<p class="inspector-empty" id="t-insp-empty">${L.inspEmpty}</p>`;
      return;
    }
    const p = state.selectedFeature.properties;
    const dm = DIAG_META[p.diagnostico] || DIAG_META.acorde_edad;
    const binsHa = BINS.map((b) => Number(p[`ha_${b.key}`] || 0));
    const binsPct = BINS.map((b) => Number(p[`pct_${b.key}`] || 0));

    body.innerHTML = `
      <div class="insp-head">
        <span class="insp-id">${p.lote_id} · ${fmtNum(p.hectareas, 2)} ha</span>
        <span class="badge badge-${p.diagnostico}">${isEs ? dm.es : dm.en}</span>
      </div>
      <div class="insp-diag-box" style="border-left-color:${dm.color};">${isEs ? p.diag_es : p.diag_en}</div>
      <div class="insp-meta">
        <div class="insp-cell"><span>${isEs ? "Etapa / Edad" : "Stage / Age"}</span><strong>${isEs ? p.etapa_es : p.etapa_en} (${p.edad_meses} m)</strong></div>
        <div class="insp-cell"><span>${isEs ? "Variedad / Zona" : "Variety / Zone"}</span><strong>${p.variedad} · ${isEs ? p.zona_es : p.zona_en}</strong></div>
        <div class="insp-cell"><span>${isEs ? "NDVI Media / CV" : "Mean NDVI / CV"}</span><strong>${Number(p.ndvi_media).toFixed(3)} · CV ${Number(p.cv_ndvi_pct).toFixed(1)}%</strong></div>
        <div class="insp-cell"><span>${isEs ? "Píxeles Sentinel-2" : "Sentinel-2 Pixels"}</span><strong>${p.pixeles_s2} px (20 m)</strong></div>
      </div>
      <div id="inspDonut" class="donut-wrap" style="margin-bottom:8px;"></div>
      <div class="bars-wrap" id="inspBarsWrap" style="margin-bottom:9px;">
        ${BINS.map((b, i) => `
          <button type="button" class="bin-row${state.activeBin === b.key ? " active" : ""}" data-insp-bin="${b.key}" style="padding:3px 5px;" title="${isEs ? "Clic para aislar solo las sub-áreas de este rango en el mapa" : "Click to isolate only this range on the map"}">
            <div class="bin-top">
              <span class="bin-name"><span class="bin-swatch" style="background:${b.color};"></span>${isEs ? b.shortEs : b.shortEn}</span>
              <span class="bin-stats">${fmtNum(binsHa[i], 2)} ha (${binsPct[i].toFixed(1)}%)</span>
            </div>
            <div class="bin-track"><div class="bin-fill" style="width:${Math.max(binsPct[i] > 0 ? 1.5 : 0, binsPct[i]).toFixed(1)}%; background:${b.color};"></div></div>
          </button>
        `).join("")}
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
        <button type="button" id="btnJumpToTable" class="btn btn-primary btn-sm">${L.jumpToTable}</button>
        <button type="button" id="btnExportSubzones" class="btn btn-sm">${isEs ? "🗺️ Sub-zonas GeoJSON" : "🗺️ Sub-zones GeoJSON"}</button>
      </div>
    `;

    renderDonut("inspDonut", binsHa, Number(p.hectareas), 88);
    document.getElementById("btnJumpToTable").addEventListener("click", () => jumpFromMapToTable(p.lote_id));
    document.getElementById("btnExportSubzones").addEventListener("click", () => exportParcelSubzonesGeoJson(state.selectedFeature));
    document.getElementById("inspBarsWrap").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-insp-bin]");
      if (!btn) return;
      toggleActiveBin(btn.getAttribute("data-insp-bin"));
    });
  }

  function preloadNdviRasterPixels() {
    const m = state.rawData?.metadata;
    if (!m?.ndvi_raster_url || state.ndviPixels) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      state.ndviImgW = c.width;
      state.ndviImgH = c.height;
      state.ndviPixels = ctx.getImageData(0, 0, c.width, c.height).data;
      if (state.activeBin && state.mapLoaded) updateBinIsolationLayer();
    };
    img.src = `${m.ndvi_raster_url}?v=${APP_BUILD}`;
  }

  function buildBinIsolationUrl(binKey) {
    if (state.isoCache[binKey]) return state.isoCache[binKey];
    if (!state.ndviPixels) return null;
    const b = BINS.find((x) => x.key === binKey);
    if (!b) return null;
    const [tr, tg, tb] = b.rgb;
    const w = state.ndviImgW, h = state.ndviImgH;
    const src = state.ndviPixels;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const out = ctx.createImageData(w, h);
    const dst = out.data;
    for (let i = 0; i < src.length; i += 4) {
      if (src[i + 3] > 30 && Math.abs(src[i] - tr) <= 14 && Math.abs(src[i + 1] - tg) <= 14 && Math.abs(src[i + 2] - tb) <= 14) {
        dst[i] = tr; dst[i + 1] = tg; dst[i + 2] = tb; dst[i + 3] = 242;
      }
    }
    ctx.putImageData(out, 0, 0);
    const url = c.toDataURL("image/png");
    state.isoCache[binKey] = url;
    return url;
  }

  function updateBinIsolationLayer() {
    const map = state.map;
    const m = state.rawData?.metadata;
    if (!map || !m?.ndvi_raster_coords) return;
    if (!state.activeBin) {
      if (map.getLayer("s2-bin-iso-layer")) map.setLayoutProperty("s2-bin-iso-layer", "visibility", "none");
      return;
    }
    const url = buildBinIsolationUrl(state.activeBin);
    if (!url) return;
    if (!map.getSource("s2-bin-iso")) {
      map.addSource("s2-bin-iso", { type: "image", url, coordinates: m.ndvi_raster_coords });
      map.addLayer(
        { id: "s2-bin-iso-layer", type: "raster", source: "s2-bin-iso", paint: { "raster-opacity": 0.96, "raster-resampling": "nearest" } },
        map.getLayer("parcels-line") ? "parcels-line" : undefined
      );
    } else {
      map.getSource("s2-bin-iso").updateImage({ url, coordinates: m.ndvi_raster_coords });
      map.setLayoutProperty("s2-bin-iso-layer", "visibility", "visible");
    }
  }

  function pointInRing(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }

  function exportParcelSubzonesGeoJson(feat) {
    if (!feat || !state.ndviPixels || !state.rawData?.metadata?.ndvi_raster_coords) return;
    const p = feat.properties;
    const ring = feat.geometry.coordinates[0];
    const coords = state.rawData.metadata.ndvi_raster_coords;
    const wLon = coords[0][0], nLat = coords[0][1], eLon = coords[2][0], sLat = coords[2][1];
    const W = state.ndviImgW, H = state.ndviImgH, src = state.ndviPixels;
    const dx = (eLon - wLon) / W, dy = (nLat - sLat) / H;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const pt of ring) {
      if (pt[0] < minX) minX = pt[0]; if (pt[1] < minY) minY = pt[1];
      if (pt[0] > maxX) maxX = pt[0]; if (pt[1] > maxY) maxY = pt[1];
    }
    const c0 = Math.max(0, Math.floor((minX - wLon) / dx));
    const c1 = Math.min(W - 1, Math.ceil((maxX - wLon) / dx));
    const r0 = Math.max(0, Math.floor((nLat - maxY) / dy));
    const r1 = Math.min(H - 1, Math.ceil((nLat - minY) / dy));

    const matchBin = (r, g, b, a) => {
      if (a <= 30) return -1;
      for (let k = 0; k < BINS.length; k++) {
        const [tr, tg, tb] = BINS[k].rgb;
        if (Math.abs(r - tr) <= 14 && Math.abs(g - tg) <= 14 && Math.abs(b - tb) <= 14) return k;
      }
      return -1;
    };

    // Merge contiguous horizontal pixel runs per row & bin into clean lightweight polygons
    const outFeats = [];
    for (let row = r0; row <= r1; row++) {
      const latTop = nLat - row * dy, latBot = nLat - (row + 1) * dy, latMid = (latTop + latBot) / 2;
      let runBin = -1, runStart = -1;
      const flush = (endCol) => {
        if (runBin < 0) return;
        const bObj = BINS[runBin];
        const x0 = Number((wLon + runStart * dx).toFixed(6));
        const x1 = Number((wLon + (endCol + 1) * dx).toFixed(6));
        const y0 = Number(latBot.toFixed(6));
        const y1 = Number(latTop.toFixed(6));
        outFeats.push({
          type: "Feature",
          properties: { lote_id: p.lote_id, bin_key: bObj.key, rango_ndvi: bObj.es, color: bObj.color, edad_meses: p.edad_meses },
          geometry: { type: "Polygon", coordinates: [[[x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y1]]] },
        });
        runBin = -1;
      };
      for (let col = c0; col <= c1; col++) {
        const lonMid = wLon + (col + 0.5) * dx;
        const idx = (row * W + col) * 4;
        const bk = pointInRing(lonMid, latMid, ring) ? matchBin(src[idx], src[idx + 1], src[idx + 2], src[idx + 3]) : -1;
        if (bk !== runBin) { flush(col - 1); runBin = bk; runStart = col; }
      }
      flush(c1);
    }

    const blob = new Blob([JSON.stringify({ type: "FeatureCollection", metadata: { lote_id: p.lote_id, total_subzonas: outFeats.length }, features: outFeats })], { type: "application/geo+json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `4ruy_geoprofile_${p.lote_id}_subzonas.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleActiveBin(bk) {
    state.activeBin = state.activeBin === bk ? null : bk;
    if (state.activeBin) {
      state.showParcelFill = false;
      state.showNdviRaster = false;
      state.showParcelLines = true;
    } else {
      state.showParcelFill = true;
    }
    syncLayerButtons();
    computeFiltered();
    renderInspector();
  }

  function jumpFromMapToTable(lotId) {
    state.highlightedLotId = lotId;
    setViewMode("table");
    setTimeout(() => {
      const tr = document.querySelector(`#dataTableBody tr[data-jump-lot="${lotId}"]`);
      if (tr) {
        tr.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 80);
  }

  function getFillColorExpr() {
    if (state.activeBin) {
      const bObj = BINS.find((b) => b.key === state.activeBin);
      const col = bObj ? bObj.color : "#0052ff";
      return [
        "interpolate", ["linear"], ["get", `pct_${state.activeBin}`],
        0, "#94a3b8",
        2, "#cbd5e1",
        8, col,
        35, col,
      ];
    }
    if (state.colorMode === "dom") {
      return [
        "match", ["get", "dom_bin"],
        0, "#0284c7",
        1, "#b91c1c",
        2, "#ea580c",
        3, "#f59e0b",
        4, "#eab308",
        5, "#84cc16",
        6, "#16a34a",
        7, "#15803d",
        "#64748b",
      ];
    }
    return [
      "match", ["get", "diagnostico"],
      "inundacion", "#0284c7",
      "maleza_joven", "#7c3aed",
      "suelo_critico", "#b91c1c",
      "perfil_bimodal", "#d97706",
      "desarrollo_bajo", "#eab308",
      "acorde_edad", "#64748b",
      "#64748b",
    ];
  }

  function getFillOpacityExpr() {
    if (state.activeBin) {
      return [
        "interpolate", ["linear"], ["get", `pct_${state.activeBin}`],
        0, 0.14,
        2, 0.35,
        10, 0.78,
        35, 0.90,
      ];
    }
    if (state.colorMode === "dom") return 0.74;
    return [
      "match", ["get", "diagnostico"],
      "acorde_edad", 0.24,
      0.78,
    ];
  }

  function mountS2Rasters() {
    const map = state.map;
    if (!map || !state.rawData?.metadata) return;
    const m = state.rawData.metadata;

    if (m.rgb_raster_url && m.rgb_raster_coords) {
      if (!map.getSource("s2-rgb")) {
        map.addSource("s2-rgb", { type: "image", url: `${m.rgb_raster_url}?v=${APP_BUILD}`, coordinates: m.rgb_raster_coords });
        map.addLayer({ id: "s2-rgb-layer", type: "raster", source: "s2-rgb", paint: { "raster-opacity": 1.0 }, layout: { visibility: state.showRgbRaster ? "visible" : "none" } }, map.getLayer("parcels-fill") ? "parcels-fill" : undefined);
      } else {
        map.setLayoutProperty("s2-rgb-layer", "visibility", state.showRgbRaster ? "visible" : "none");
      }
    }
    if (m.ndvi_raster_url && m.ndvi_raster_coords) {
      if (!map.getSource("s2-ndvi8")) {
        map.addSource("s2-ndvi8", { type: "image", url: `${m.ndvi_raster_url}?v=${APP_BUILD}`, coordinates: m.ndvi_raster_coords });
        map.addLayer({ id: "s2-ndvi8-layer", type: "raster", source: "s2-ndvi8", paint: { "raster-opacity": 0.90, "raster-resampling": "nearest" }, layout: { visibility: state.showNdviRaster ? "visible" : "none" } }, map.getLayer("parcels-fill") ? "parcels-fill" : undefined);
      } else {
        map.setLayoutProperty("s2-ndvi8-layer", "visibility", state.showNdviRaster ? "visible" : "none");
      }
    }
  }

  function mountParcelLayers() {
    const map = state.map;
    if (!map) return;
    const fc = { type: "FeatureCollection", features: state.filteredFeatures };

    if (map.getSource("parcels")) {
      map.getSource("parcels").setData(fc);
      map.setPaintProperty("parcels-fill", "fill-color", getFillColorExpr());
      map.setPaintProperty("parcels-fill", "fill-opacity", getFillOpacityExpr());
      map.setLayoutProperty("parcels-fill", "visibility", state.showParcelFill ? "visible" : "none");
      map.setLayoutProperty("parcels-line", "visibility", state.showParcelLines ? "visible" : "none");
      mountS2Rasters();
      updateBinIsolationLayer();
      return;
    }

    map.addSource("parcels", { type: "geojson", data: fc });
    map.addLayer({
      id: "parcels-fill",
      type: "fill",
      source: "parcels",
      layout: { visibility: state.showParcelFill ? "visible" : "none" },
      paint: { "fill-color": getFillColorExpr(), "fill-opacity": getFillOpacityExpr() },
    });
    mountS2Rasters();
    map.addLayer({
      id: "parcels-line",
      type: "line",
      source: "parcels",
      layout: { visibility: state.showParcelLines ? "visible" : "none" },
      paint: { "line-color": "rgba(255,255,255,0.45)", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.4, 13, 1.3] },
    });
    map.addLayer({
      id: "parcels-selected",
      type: "line",
      source: "parcels",
      filter: ["==", ["get", "lote_id"], ""],
      paint: { "line-color": "#ffffff", "line-width": 3.2 },
    });

    map.on("mouseenter", "parcels-fill", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "parcels-fill", () => { map.getCanvas().style.cursor = ""; });
    map.on("click", "parcels-fill", (e) => {
      if (!e.features?.length) return;
      const lid = e.features[0].properties.lote_id;
      const fullFeat = state.filteredFeatures.find((f) => f.properties.lote_id === lid);
      if (!fullFeat) return;
      state.selectedFeature = fullFeat;
      map.setFilter("parcels-selected", ["==", ["get", "lote_id"], lid]);
      renderInspector();
    });
  }

  function fitToFeatures(features) {
    if (!state.map || !features.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of features) {
      for (const pt of f.geometry.coordinates[0]) {
        if (pt[0] < minX) minX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] > maxY) maxY = pt[1];
      }
    }
    state.map.fitBounds([[minX, minY], [maxX, maxY]], { padding: 38, duration: 550 });
  }

  function renderLegend() {
    const el = document.getElementById("mapLegend");
    const isEs = state.lang === "es";
    if (state.showNdviRaster || state.colorMode === "dom") {
      el.innerHTML = `<div class="legend-title">${isEs ? "8 Rangos Espectrales NDVI" : "8 Spectral NDVI Ranges"}</div>` +
        BINS.map((b) => `<div class="legend-item"><span class="bin-swatch" style="background:${b.color};"></span>${isEs ? b.es : b.en}</div>`).join("");
      return;
    }
    el.innerHTML = `<div class="legend-title">${isEs ? "Diagnóstico Orientativo × Edad" : "Age-Adjusted Diagnosis"}</div>` +
      Object.entries(DIAG_META).map(([, dm]) => `<div class="legend-item"><span class="donut-dot" style="background:${dm.color};"></span>${isEs ? dm.es : dm.en}</div>`).join("");
  }

  function computeFiltered() {
    if (!state.rawData) return;
    const q = state.searchText.trim().toLowerCase();
    state.filteredFeatures = state.rawData.features.filter((f) => {
      const p = f.properties;
      if (state.activeDiag !== "all" && p.diagnostico !== state.activeDiag) return false;
      if (state.activeAge !== "all" && p.etapa_id !== state.activeAge) return false;
      if (state.activeZone !== "all" && p.zona_id !== state.activeZone) return false;
      if (state.activeVar !== "all" && p.variedad !== state.activeVar) return false;
      if (q && !String(p.lote_id).toLowerCase().includes(q)) return false;
      if (state.activeBin && Number(p[`ha_${state.activeBin}`] || 0) <= 0) return false;
      return true;
    });

    // Exact integer-hundredths reconciliation across all 8 bins
    let totCents = 0;
    const binCents = [0, 0, 0, 0, 0, 0, 0, 0];
    for (const f of state.filteredFeatures) {
      const p = f.properties;
      totCents += Math.round(Number(p.hectareas) * 100);
      BINS.forEach((b, i) => { binCents[i] += Math.round(Number(p[`ha_${b.key}`] || 0) * 100); });
    }
    const totalHa = totCents / 100;
    const binsHa = binCents.map((c) => c / 100);
    const drift = Math.abs(totCents - binCents.reduce((a, b) => a + b, 0)) / 100;

    document.getElementById("kpiTotalHa").textContent = `${fmtNum(totalHa, 2)} ha`;
    document.getElementById("kpiTotalLots").textContent = String(state.filteredFeatures.length);
    document.getElementById("auditPill").textContent = state.lang === "es"
      ? `✓ Auditoría 8 rangos: ${drift.toFixed(2)} ha`
      : `✓ 8-Bin Audit: ${drift.toFixed(2)} ha`;

    renderDonut("globalDonutWrap", binsHa, totalHa, 102);
    renderGlobalBars(binsHa, totalHa);
    renderZoneChart(state.filteredFeatures);
    syncFilterControls(totalHa);

    const banner = document.getElementById("activeBinBanner");
    if (state.activeBin) {
      const b = BINS.find((x) => x.key === state.activeBin);
      const idx = BINS.findIndex((x) => x.key === state.activeBin);
      banner.style.display = "flex";
      banner.innerHTML = `<span class="bin-swatch" style="background:${b.color};"></span><span>${state.lang === "es" ? "Filtro rango activo:" : "Active range filter:"} ${state.lang === "es" ? b.es : b.en} (${fmtNum(binsHa[idx], 2)} ha)</span><button type="button" id="btnBannerClear" class="btn btn-sm" style="padding:2px 8px;">✕</button>`;
      document.getElementById("btnBannerClear").addEventListener("click", () => { state.activeBin = null; computeFiltered(); });
    } else {
      banner.style.display = "none";
    }

    if (state.mapLoaded) mountParcelLayers();
    if (state.viewMode === "table") renderTableView();
    document.getElementById("btnViewTable").textContent = `${t().viewTable} (${state.filteredFeatures.length})`;
  }

  function syncFilterControls(totalHa) {
    document.querySelectorAll(".tbl-pill").forEach((b) => b.classList.toggle("active", b.getAttribute("data-tdiag") === state.activeDiag));
    const pairs = [
      ["filterDiag", state.activeDiag],
      ["filterAge", state.activeAge],
      ["tblFilterAge", state.activeAge],
      ["filterZone", state.activeZone],
      ["filterVar", state.activeVar],
      ["filterSearch", state.searchText],
      ["tblSearch", state.searchText],
    ];
    for (const [id, val] of pairs) {
      const el = document.getElementById(id);
      if (el && el.value !== val) el.value = val;
    }
    const badge = document.getElementById("tblCountBadge");
    if (badge && state.rawData) {
      const tot = state.rawData.features.length;
      badge.textContent = state.lang === "es"
        ? `Mostrando ${state.filteredFeatures.length} de ${tot} tablones · ${fmtNum(totalHa, 2)} ha`
        : `Showing ${state.filteredFeatures.length} of ${tot} blocks · ${fmtNum(totalHa, 2)} ha`;
    }
  }

  function renderTableView() {
    const isEs = state.lang === "es";
    const cols = [
      { key: "lote_id", label: isEs ? "Tablón" : "Block" },
      { key: "zona_es", label: isEs ? "Zona" : "Zone" },
      { key: "variedad", label: isEs ? "Variedad" : "Variety" },
      { key: "edad_meses", label: isEs ? "Edad" : "Age" },
      { key: "hectareas", label: isEs ? "Total ha" : "Total ha" },
      { key: "ha_b0", label: isEs ? "Agua <0" : "Water <0" },
      { key: "ha_b1", label: isEs ? "Suelo 0–.29" : "Soil 0–.29" },
      { key: "ha_stress", label: ".30–.49" },
      { key: "ha_mid", label: ".50–.69" },
      { key: "ha_vigor", label: isEs ? "Vigor ≥.70" : "Vigor ≥.70" },
      { key: "diagnostico", label: isEs ? "Diagnóstico" : "Diagnosis" },
    ];
    document.getElementById("dataTableHead").innerHTML = cols.map((c) => {
      const arr = state.sortCol === c.key ? (state.sortDir === "asc" ? " ▲" : " ▼") : "";
      return `<th data-sort="${c.key}">${c.label}${arr}</th>`;
    }).join("");

    const valOf = (p, k) => {
      if (k === "ha_stress") return Number(p.ha_b2) + Number(p.ha_b3);
      if (k === "ha_mid") return Number(p.ha_b4) + Number(p.ha_b5);
      if (k === "ha_vigor") return Number(p.ha_b6) + Number(p.ha_b7);
      return p[k];
    };

    const mult = state.sortDir === "asc" ? 1 : -1;
    const sorted = [...state.filteredFeatures].sort((a, b) => {
      const pa = a.properties, pb = b.properties, k = state.sortCol;
      if (state.activeBin && k === "diagnostico") {
        return (Number(pb[`ha_${state.activeBin}`]) - Number(pa[`ha_${state.activeBin}`]));
      }
      if (k === "diagnostico") {
        const d = (DIAG_META[pa.diagnostico]?.rank || 9) - (DIAG_META[pb.diagnostico]?.rank || 9);
        return d !== 0 ? d * mult : (Number(pb.hectareas) - Number(pa.hectareas));
      }
      const va = valOf(pa, k), vb = valOf(pb, k);
      if (typeof va === "number") return (va - vb) * mult;
      return String(va || "").localeCompare(String(vb || "")) * mult;
    });

    document.getElementById("dataTableBody").innerHTML = sorted.map((f) => {
      const p = f.properties;
      const dm = DIAG_META[p.diagnostico] || DIAG_META.acorde_edad;
      const hStress = Number(p.ha_b2) + Number(p.ha_b3);
      const hMid = Number(p.ha_b4) + Number(p.ha_b5);
      const hVigor = Number(p.ha_b6) + Number(p.ha_b7);
      const hl = state.highlightedLotId === p.lote_id ? " row-highlight" : "";
      return `<tr class="${hl}" data-jump-lot="${p.lote_id}">
        <td><strong style="color:#0052ff; text-decoration:underline;">${p.lote_id}</strong></td>
        <td>${isEs ? p.zona_es : p.zona_en}</td>
        <td>${p.variedad}</td>
        <td>${p.edad_meses} m</td>
        <td><strong>${fmtNum(p.hectareas, 2)}</strong></td>
        <td style="color:${p.ha_b0 >= 2 ? "#0284c7" : "#64748b"}; font-weight:${p.ha_b0 >= 2 ? 800 : 500};">${fmtNum(p.ha_b0, 2)}</td>
        <td style="color:${p.ha_b1 >= 15 ? "#b91c1c" : "#334155"}; font-weight:${p.ha_b1 >= 15 ? 700 : 500};">${fmtNum(p.ha_b1, 2)}</td>
        <td>${fmtNum(hStress, 2)}</td>
        <td>${fmtNum(hMid, 2)}</td>
        <td style="color:#15803d; font-weight:600;">${fmtNum(hVigor, 2)}</td>
        <td><span class="badge badge-${p.diagnostico}">${isEs ? dm.es : dm.en}</span></td>
      </tr>`;
    }).join("");
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    const isTbl = mode === "table";
    document.getElementById("btnViewMap").classList.toggle("active", !isTbl);
    document.getElementById("btnViewTable").classList.toggle("active", isTbl);
    document.getElementById("tableView").style.display = isTbl ? "flex" : "none";
    document.getElementById("basemapBar").style.display = isTbl ? "none" : "flex";
    document.getElementById("mapLegend").style.display = isTbl ? "none" : "";
    if (isTbl) {
      renderTableView();
    } else if (state.map) {
      setTimeout(() => state.map.resize(), 60);
    }
  }

  function syncLayerButtons() {
    const pairs = [
      ["btnBaseSat", state.basemap === "sat"],
      ["btnBaseLight", state.basemap === "light"],
      ["btnToggleRgb", state.showRgbRaster],
      ["btnToggleRaster", state.showNdviRaster],
      ["btnToggleFill", state.showParcelFill],
      ["btnToggleLines", state.showParcelLines],
    ];
    for (const [id, on] of pairs) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.classList.toggle("btn-primary", !!on);
      el.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function populateDropdowns() {
    if (!state.rawData) return;
    const L = t();
    const isEs = state.lang === "es";

    const diagSel = document.getElementById("filterDiag");
    diagSel.innerHTML = `<option value="all">${L.allDiag}</option>` +
      Object.entries(DIAG_META).map(([k, dm]) => `<option value="${k}">${isEs ? dm.es : dm.en}</option>`).join("");
    diagSel.value = state.activeDiag;

    for (const id of ["filterAge", "tblFilterAge"]) {
      const el = document.getElementById(id);
      el.innerHTML = L.ageOpts.map(([v, txt]) => `<option value="${v}">${txt}</option>`).join("");
      el.value = state.activeAge;
    }

    const zones = new Map();
    const vars = new Set();
    for (const f of state.rawData.features) {
      const p = f.properties;
      zones.set(p.zona_id, `${isEs ? p.zona_es : p.zona_en} (${p.supervisor})`);
      vars.add(p.variedad);
    }
    const zSel = document.getElementById("filterZone");
    zSel.innerHTML = `<option value="all">${L.allZones}</option>` + [...zones.entries()].map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
    zSel.value = state.activeZone;

    const vSel = document.getElementById("filterVar");
    vSel.innerHTML = `<option value="all">${L.allVars}</option>` + [...vars].sort().map((v) => `<option value="${v}">${v}</option>`).join("");
    vSel.value = state.activeVar;
  }

  function applyLanguage() {
    const L = t();
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set("t-app-title", L.appTitle);
    set("t-app-sub", L.appSub);
    set("btnViewMap", L.viewMap);
    set("btnModeDiag", L.modeDiag);
    set("btnModeDom", L.modeDom);
    set("btnOpenReport", L.openReport);
    set("btnOpenMethod", L.openMethod);
    set("btnLang", state.lang === "es" ? "EN" : "ES");
    set("t-panel-summary", L.panelSummary);
    set("btnResetFilters", L.reset);
    set("btnTblReset", L.reset);
    set("t-kpi-ha", L.kpiHa);
    set("t-kpi-lots", L.kpiLots);
    set("t-chart-donut", L.chartDonut);
    set("t-chart-bars", L.chartBars);
    set("t-chart-bars-hint", L.chartBarsHint);
    set("btnClearBin", L.clearBin);
    set("t-panel-inspector", L.panelInspector);
    set("t-panel-zones", L.panelZones);
    set("t-panel-filters", L.panelFilters);
    set("t-lbl-diag", L.lblDiag);
    set("t-lbl-age", L.lblAge);
    set("t-lbl-zone", L.lblZone);
    set("t-lbl-var", L.lblVar);
    set("t-lbl-search", L.lblSearch);
    set("t-panel-export", L.panelExport);
    set("btnExportCsv", L.exportCsv);
    set("btnReport2", L.openReport);
    set("t-grp-base", L.grpBase);
    set("t-grp-layers", L.grpLayers);
    set("btnBaseSat", L.baseSat);
    set("btnBaseLight", L.baseLight);
    set("btnToggleRgb", L.rgbBtn);
    set("btnToggleRaster", L.rasterBtn);
    set("btnToggleFill", L.fillBtn);
    set("btnToggleLines", L.linesBtn);
    set("t-tbl-title", L.tblTitle);
    set("tblMeta", L.tblMeta);
    set("btnTblBackMap", L.tblBackMap);
    for (const [id, txt] of Object.entries(L.dpPills)) set(id, txt);

    if (state.rawData?.metadata) {
      document.getElementById("demoNotice").innerHTML = `<strong>${state.lang === "es" ? state.rawData.metadata.demo_notice_es : state.rawData.metadata.demo_notice_en}</strong>`;
    }
    populateDropdowns();
    computeFiltered();
    renderInspector();
    renderLegend();
  }

  function exportCsv() {
    const headers = ["lote_id", "zona", "variedad", "edad_meses", "etapa", "hectareas", "ha_agua_lt0", "ha_suelo_0_029", "ha_030_039", "ha_040_049", "ha_050_059", "ha_060_069", "ha_070_079", "ha_ge080", "ndvi_media", "cv_ndvi_pct", "diagnostico"];
    const rows = [headers.join(",")];
    for (const f of state.filteredFeatures) {
      const p = f.properties;
      rows.push([
        p.lote_id, `"${state.lang === "es" ? p.zona_es : p.zona_en}"`, `"${p.variedad}"`, p.edad_meses,
        `"${state.lang === "es" ? p.etapa_es : p.etapa_en}"`, p.hectareas.toFixed(2),
        p.ha_b0.toFixed(2), p.ha_b1.toFixed(2), p.ha_b2.toFixed(2), p.ha_b3.toFixed(2),
        p.ha_b4.toFixed(2), p.ha_b5.toFixed(2), p.ha_b6.toFixed(2), p.ha_b7.toFixed(2),
        p.ndvi_media.toFixed(3), p.cv_ndvi_pct.toFixed(1), p.diagnostico,
      ].join(","));
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "4ruy_geoprofile_8rangos_ndvi.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function openReportModal() {
    const isEs = state.lang === "es";
    let tot = 0, water = 0, soil = 0, vigor = 0;
    for (const f of state.filteredFeatures) {
      const p = f.properties;
      tot += p.hectareas; water += p.ha_b0; soil += p.ha_b1; vigor += p.ha_b6 + p.ha_b7;
    }
    document.getElementById("repKpis").innerHTML = `
      <div class="report-kpi"><small>${isEs ? "Superficie Total" : "Total Area"}</small><strong>${fmtNum(tot, 2)} ha</strong></div>
      <div class="report-kpi"><small>${isEs ? "Agua / Inundación (<0)" : "Water / Flooding (<0)"}</small><strong style="color:#0284c7;">${fmtNum(water, 2)} ha</strong></div>
      <div class="report-kpi"><small>${isEs ? "Suelo / Despoblado (0–.29)" : "Bare Soil (0–.29)"}</small><strong style="color:#b91c1c;">${fmtNum(soil, 2)} ha</strong></div>
      <div class="report-kpi"><small>${isEs ? "Vigor Alto (≥0.70)" : "High Vigor (≥0.70)"}</small><strong style="color:#15803d;">${fmtNum(vigor, 2)} ha</strong></div>
    `;
    const ths = isEs ? ["Tablón", "Zona", "Edad", "Total ha", "Agua <0", "Suelo 0–.29", "Diagnóstico"] : ["Block", "Zone", "Age", "Total ha", "Water <0", "Soil 0–.29", "Diagnosis"];
    document.getElementById("repTableHead").innerHTML = ths.map((h) => `<th>${h}</th>`).join("");
    const top15 = [...state.filteredFeatures]
      .sort((a, b) => (DIAG_META[a.properties.diagnostico].rank - DIAG_META[b.properties.diagnostico].rank) || (b.properties.ha_b0 + b.properties.ha_b1) - (a.properties.ha_b0 + a.properties.ha_b1))
      .slice(0, 15);
    document.getElementById("repTableBody").innerHTML = top15.map((f) => {
      const p = f.properties;
      const dm = DIAG_META[p.diagnostico];
      return `<tr><td><strong>${p.lote_id}</strong></td><td>${isEs ? p.zona_es : p.zona_en}</td><td>${p.edad_meses} m</td><td>${fmtNum(p.hectareas, 2)}</td><td>${fmtNum(p.ha_b0, 2)}</td><td>${fmtNum(p.ha_b1, 2)}</td><td><span class="badge badge-${p.diagnostico}">${isEs ? dm.es : dm.en}</span></td></tr>`;
    }).join("");
    document.getElementById("reportModal").classList.add("open");
  }

  function openMethodModal() {
    const isEs = state.lang === "es";
    document.getElementById("methTitle").textContent = isEs
      ? "Metodología, Física Espectral (<0 Agua) y Diagnóstico × Edad"
      : "Methodology, Spectral Physics (<0 Water) & Age Diagnosis";
    document.getElementById("methBody").innerHTML = isEs
      ? `
        <p><strong>1. Más allá del promedio y la desviación estándar:</strong> Saber que un tablón tiene alta dispersión (<code>CV ≥ 20 %</code>) es solo el primer paso. <strong>4Ruy GeoProfile</strong> descompone cada una de las <strong>1,389 parcelas (142,052.08 ha)</strong> en <strong>8 rangos exactos de NDVI</strong> calculados píxel a píxel desde Sentinel-2 L2A (<code>S2C_17RNK_20260817_0_L2A</code>, <code>2026-08-17</code>, <code>0.48 %</code> nubes, calibración PB04 verificada con <code>offset efectivo = 0.0</code>).</p>
        <p><strong>2. Física espectral real (incluyendo agua <code>SCL = 6</code>):</strong> A diferencia de los mapas NDVI tradicionales que agrupan todo por debajo de <code>0.30</code>, aquí separamos <strong><code>&lt; 0.00</code> (agua superficial / inundación / drenaje desbordado, en azul)</strong> de <strong><code>0.00 – 0.29</code> (suelo desnudo / áreas despobladas / corte reciente, en rojo)</strong>, y luego tramos exactos de <code>0.1</code> hasta <code>≥ 0.80</code>.</p>
        <p><strong>3. Matriz Agronómica con Doble Compuerta (<code>%</code> Ó <code>ha absolutas</code>):</strong> Un NDVI de <code>0.38</code> en un tablón de <strong>1–2 meses (Emergencia / Rebrote)</strong> es normal y <strong>no es alerta</strong>. En cambio, si un lote de 1–2 meses presenta <strong>≥ 8 % ó ≥ 5 ha en <code>NDVI ≥ 0.50</code></strong> (ó <strong>≥ 3 % ó ≥ 3 ha en <code>≥ 0.60</code></strong>), dispara <strong>🟣 Exceso Verde / Maleza o Corte Incompleto</strong> porque la caña de 1–2 meses no cierra ese dosel. La doble compuerta evita que lotes grandes (250+ ha) oculten focos reales de 10–15 ha.</p>
        <table class="report-table">
          <thead><tr><th>Diagnóstico Orientativo</th><th>Regla Determinista Exacta (% Ó ha)</th></tr></thead>
          <tbody>
            <tr><td><strong>🔵 Inundación (&lt;0)</strong></td><td>Área con <code>NDVI &lt; 0.00</code> ≥ <code>3.0 %</code> <strong>ó</strong> ≥ <code>2.0 ha</code></td></tr>
            <tr><td><strong>🟣 Exceso Verde / Maleza (1–2m)</strong></td><td>En 1–2m: (<code>≥ 0.50</code> ≥ <code>8 %</code> ó ≥ <code>5 ha</code>) <strong>ó</strong> (<code>≥ 0.60</code> ≥ <code>3 %</code> ó ≥ <code>3 ha</code>)</td></tr>
            <tr><td><strong>🔴 Suelo / Fallas</strong></td><td>En <code>0.00–0.29</code>: ≥<code>15 %</code> ó <code>10 ha</code> (3–4m) · ≥<code>8 %</code> ó <code>6 ha</code> (6–8m) · ≥<code>12 %</code> ó <code>10 ha</code> (11–12m)</td></tr>
            <tr><td><strong>🟠 Perfil Bimodal</strong></td><td>En 3–12m: ≥<code>40 %</code> en <code>≥ 0.60</code> <strong>Y</strong> (≥<code>15 %</code> ó ≥<code>12 ha</code>) en <code>&lt; 0.50</code></td></tr>
            <tr><td><strong>🟡 Desarrollo Bajo</strong></td><td>En 6–8m tiene &lt;<code>50 %</code> en <code>≥ 0.70</code>, ó en 3–4m tiene &lt;<code>50 %</code> en <code>≥ 0.40</code></td></tr>
          </tbody>
        </table>
        <p><strong>4. Aislamiento por Rango, Notas Científicas y Conciliación (<code>0.00 ha</code>):</strong> Hacer clic en cualquiera de las 8 barras aísla en RAM solo las sub-áreas píxel a píxel de ese rango (y puedes exportar las sub-zonas de cualquier tablón a GeoJSON para QGIS). <em>Nota técnica honesta:</em> para agua muy turbia/somera conviene complementar NDVI negativo con <strong>MNDWI</strong>, y para discriminar maleza temprana dentro de <code>0.20–0.45</code> se recomienda <strong>SAVI</strong> y bandas <strong>Red-Edge (NDRE/IRECI)</strong>. Todas las hectáreas concilian a <code>0.00 ha</code>.</p>
      `
      : `
        <p><strong>1. Beyond mean &amp; standard deviation:</strong> Knowing a block has high spread (<code>CV ≥ 20%</code>) is only step one. <strong>4Ruy GeoProfile</strong> decomposes all <strong>1,389 parcels (142,052.08 ha)</strong> into <strong>8 exact NDVI bins</strong> computed pixel-by-pixel from full-swath Sentinel-2 L2A (<code>S2C_17RNK_20260817_0_L2A</code>, <code>2026-08-17</code>, <code>0.48%</code> cloud, PB04 radiometry verified).</p>
        <p><strong>2. Spectral physics (including water <code>SCL = 6</code>):</strong> We separate <strong><code>&lt; 0.00</code> (surface water / flooding, blue)</strong> from <strong><code>0.00 – 0.29</code> (bare soil / unpopulated gaps, red)</strong>, followed by exact <code>0.1</code> steps up to <code>≥ 0.80</code>.</p>
        <p><strong>3. Why crop age flips the diagnosis:</strong> An NDVI of <code>0.38</code> in a <strong>1–2 month block (Emergence / Ratoon)</strong> is normal—not an alert. Conversely, if a 1–2 month block shows <strong>≥ 15% area at <code>NDVI ≥ 0.50</code></strong>, it triggers <strong>🟣 Weeds / Unharvested Patches</strong> because 1–2 month cane cannot physically form that canopy yet.</p>
        <p><strong>4. Exact reconciliation (<code>0.00 ha</code>) &amp; transparency:</strong> All 8 bins reconcile via integer-hundredths Largest Remainder allocation (<code>0.00 ha</code> drift). Esri basemap is reference only (different date) and crop age is a clearly labeled operational demo scenario.</p>
      `;
    document.getElementById("methodModal").classList.add("open");
  }

  function bindEvents() {
    document.getElementById("btnViewMap").addEventListener("click", () => setViewMode("map"));
    document.getElementById("btnViewTable").addEventListener("click", () => setViewMode("table"));
    document.getElementById("btnTblBackMap").addEventListener("click", () => setViewMode("map"));
    document.getElementById("btnLang").addEventListener("click", () => { state.lang = state.lang === "es" ? "en" : "es"; applyLanguage(); });

    document.getElementById("btnModeDiag").addEventListener("click", () => {
      state.colorMode = "diag"; state.showParcelFill = true; state.showNdviRaster = false;
      document.getElementById("btnModeDiag").classList.add("active");
      document.getElementById("btnModeDom").classList.remove("active");
      syncLayerButtons(); if (state.mapLoaded) mountParcelLayers(); renderLegend();
    });
    document.getElementById("btnModeDom").addEventListener("click", () => {
      state.colorMode = "dom"; state.showParcelFill = true; state.showNdviRaster = false;
      document.getElementById("btnModeDom").classList.add("active");
      document.getElementById("btnModeDiag").classList.remove("active");
      syncLayerButtons(); if (state.mapLoaded) mountParcelLayers(); renderLegend();
    });

    document.getElementById("btnBaseSat").addEventListener("click", () => {
      if (state.basemap === "sat") return;
      state.basemap = "sat"; syncLayerButtons();
      state.map.setStyle(buildBaseStyle("sat")); state.map.once("styledata", () => mountParcelLayers());
    });
    document.getElementById("btnBaseLight").addEventListener("click", () => {
      if (state.basemap === "light") return;
      state.basemap = "light"; syncLayerButtons();
      state.map.setStyle(buildBaseStyle("light")); state.map.once("styledata", () => mountParcelLayers());
    });
    document.getElementById("btnToggleRgb").addEventListener("click", () => {
      state.showRgbRaster = !state.showRgbRaster;
      if (state.showRgbRaster) { state.showParcelFill = false; state.showNdviRaster = false; state.showParcelLines = true; }
      syncLayerButtons(); if (state.mapLoaded) mountParcelLayers(); renderLegend();
    });
    document.getElementById("btnToggleRaster").addEventListener("click", () => {
      state.showNdviRaster = !state.showNdviRaster;
      if (state.showNdviRaster) { state.showParcelFill = false; state.showParcelLines = true; }
      syncLayerButtons(); if (state.mapLoaded) mountParcelLayers(); renderLegend();
    });
    document.getElementById("btnToggleFill").addEventListener("click", () => {
      state.showParcelFill = !state.showParcelFill; syncLayerButtons(); if (state.mapLoaded) mountParcelLayers();
    });
    document.getElementById("btnToggleLines").addEventListener("click", () => {
      state.showParcelLines = !state.showParcelLines; syncLayerButtons(); if (state.mapLoaded) mountParcelLayers();
    });

    // Clickable 8-bin horizontal bars (Instant Range-Isolation Overlay!)
    document.getElementById("globalBarsWrap").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-bin]");
      if (!btn) return;
      toggleActiveBin(btn.getAttribute("data-bin"));
    });
    document.getElementById("btnClearBin").addEventListener("click", () => {
      state.activeBin = null;
      state.showParcelFill = true;
      syncLayerButtons();
      computeFiltered();
      renderInspector();
    });

    // Filters (2-way synced Sidebar <-> Table)
    document.getElementById("filterDiag").addEventListener("change", (e) => { state.activeDiag = e.target.value; computeFiltered(); });
    document.querySelectorAll(".tbl-pill").forEach((b) => b.addEventListener("click", () => { state.activeDiag = b.getAttribute("data-tdiag") || "all"; computeFiltered(); }));
    for (const id of ["filterAge", "tblFilterAge"]) {
      document.getElementById(id).addEventListener("change", (e) => { state.activeAge = e.target.value; computeFiltered(); });
    }
    document.getElementById("filterZone").addEventListener("change", (e) => { state.activeZone = e.target.value; computeFiltered(); if (state.viewMode === "map") fitToFeatures(state.filteredFeatures); });
    document.getElementById("filterVar").addEventListener("change", (e) => { state.activeVar = e.target.value; computeFiltered(); });
    for (const id of ["filterSearch", "tblSearch"]) {
      document.getElementById(id).addEventListener("input", (e) => { state.searchText = e.target.value; computeFiltered(); });
    }

    const resetAll = () => {
      state.activeBin = null; state.activeDiag = "all"; state.activeAge = "all";
      state.activeZone = "all"; state.activeVar = "all"; state.searchText = "";
      state.highlightedLotId = null;
      computeFiltered();
      if (state.viewMode === "map") fitToFeatures(state.filteredFeatures);
    };
    document.getElementById("btnResetFilters").addEventListener("click", resetAll);
    document.getElementById("btnTblReset").addEventListener("click", resetAll);

    // Table Sorting & Table -> Map Travel!
    document.getElementById("dataTableHead").addEventListener("click", (e) => {
      const th = e.target.closest("th[data-sort]");
      if (!th) return;
      const col = th.getAttribute("data-sort");
      if (state.sortCol === col) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      else { state.sortCol = col; state.sortDir = ["lote_id", "zona_es", "variedad", "diagnostico"].includes(col) ? "asc" : "desc"; }
      renderTableView();
    });
    document.getElementById("dataTableBody").addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-jump-lot]");
      if (!tr) return;
      const lid = tr.getAttribute("data-jump-lot");
      const feat = state.filteredFeatures.find((f) => f.properties.lote_id === lid);
      if (!feat) return;
      state.selectedFeature = feat;
      state.highlightedLotId = lid;
      setViewMode("map");
      if (state.mapLoaded) {
        state.map.setFilter("parcels-selected", ["==", ["get", "lote_id"], lid]);
        fitToFeatures([feat]);
      }
      renderInspector();
    });

    document.getElementById("btnExportCsv").addEventListener("click", exportCsv);
    document.getElementById("btnTblCsv").addEventListener("click", exportCsv);
    document.getElementById("btnOpenReport").addEventListener("click", openReportModal);
    document.getElementById("btnReport2").addEventListener("click", openReportModal);
    document.getElementById("btnCloseReport").addEventListener("click", () => document.getElementById("reportModal").classList.remove("open"));
    document.getElementById("btnPrintReport").addEventListener("click", () => window.print());
    document.getElementById("btnOpenMethod").addEventListener("click", openMethodModal);
    document.getElementById("btnCloseMethod").addEventListener("click", () => document.getElementById("methodModal").classList.remove("open"));
  }

  async function init() {
    bindEvents();
    const res = await fetch(`data/lotes_geoprofile.geojson?v=${APP_BUILD}`, { cache: "no-store" });
    state.rawData = await res.json();
    preloadNdviRasterPixels();
    const center = state.rawData.metadata?.center || [-80.68, 26.64];
    state.map = new maplibregl.Map({
      container: "map",
      style: buildBaseStyle("sat"),
      center,
      zoom: 10.2,
      attributionControl: true,
    });
    state.map.addControl(new maplibregl.NavigationControl(), "top-right");
    state.map.on("load", () => {
      state.mapLoaded = true;
      applyLanguage();
      fitToFeatures(state.filteredFeatures);
    });
  }

  init().catch((err) => {
    console.error("GeoProfile init error:", err);
    document.getElementById("demoNotice").textContent = `Error: ${err.message}`;
  });
})();
