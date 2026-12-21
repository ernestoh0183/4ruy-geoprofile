<a id="espanol"></a>

# 4Ruy GeoProfile — Hectáreas Exactas por Rango NDVI (8 Tramos) × Edad de Cultivo ($0)

> 🌐 **Idioma / Language:** [🇪🇸 Español](#espanol) · [🇺🇸 English](#english)
>
> **Demo en producción:** https://www.4ruy.com/apps/GeoProfile/  
> **Ecosistema 4Ruy Labs:** https://www.4ruy.com/es/4ruy-labs/ · Companion Level-1 app: [4Ruy GeoAudit](https://github.com/ernestoh0183/4ruy-geoaudit)

[![License: MIT](https://img.shields.io/badge/License-MIT-0052FF.svg)](LICENSE)
[![Data Audit](https://img.shields.io/badge/Auditoria_Datos-100%2F100-16A34A.svg)](audit_geoprofile.py)
[![UX Audit](https://img.shields.io/badge/Auditoria_UX%2FUI-100%2F100-16A34A.svg)](audit_ux_geoprofile.js)
[![Hosting Cost](https://img.shields.io/badge/Hosting-$0_Static-0F172A.svg)](#6-despliegue-en-webhosting-compartido-0)

---

## 1. El Problema Operativo (Nivel 2: Más Allá del Promedio y la Desviación)

Un promedio de NDVI por tablón oculta problemas internos, y saber que un lote de `250 ha` está disparejo (`CV ≥ 20 %`) todavía no alcanza para presupuestar una orden de trabajo el lunes a las 6:00 a. m.  
**4Ruy GeoProfile** responde directamente dos preguntas clave sobre **`1,389` parcelas catastrales reales (`142,052.08 ha`)**:

1. **¿Cuántas hectáreas exactas tengo en cada rango de NDVI?** — separando **agua superficial / inundación (`< 0.00`)** de **suelo desnudo (`0.00–0.29`)** y tramos de `0.1` hasta vigor óptimo (`≥ 0.80`), con conciliación exacta **`0.00 ha`**.
2. **¿Qué indica esa distribución según la edad de la caña?** — por ejemplo, en un lote recién sembrado o cortado (**`1–2 meses`**), un NDVI de `0.38` es completamente normal, pero tener **`≥ 8 %` ó `≥ 5 ha` en `NDVI ≥ 0.50`** dispara alerta de **🟣 Verde Alto en Lote Joven** (probable maleza agresiva o sectores sin cortar).

---

## 2. Arquitectura Técnica (Costo $0 · Sin Servidores GIS ni Bases de Datos)

```mermaid
flowchart LR
    A["Catastro Público<br/>Palm Beach County GIS<br/>(1,389 parcelas · 142,052 ha)"] --> C["Pipeline Python<br/>build_geoprofile_data.py"]
    B["AWS Earth Search STAC<br/>Sentinel-2 L2A (2026-08-17)<br/>B04, B08, SCL=[4,5,6,7], Visual"] --> C
    C --> D["Verificación PB04<br/>+ 8 Rangos Exactos<br/>(Largest Remainder 0.00 ha)"]
    D --> E["3 Archivos Estáticos<br/>lotes_geoprofile.geojson (1.5 MB)<br/>ndvi8_sentinel2_real.png (364 KB)<br/>rgb_sentinel2_real.webp (248 KB)"]
    E --> F["Webhosting Compartido ($0)<br/>HTML / CSS / JS Vanilla"]
    F --> G["MapLibre GL JS (WebGL 60 FPS)<br/>+ 3 Gráficos SVG Nativos<br/>+ Máscara Canvas RAM (<40 ms)<br/>+ Exportación Sub-zonas QGIS"]
```

### Decisiones Clave de Ingeniería
- **Aislamiento visual por rango con `0 KB` extra en servidor:** en vez de vectorizar `150,000+` micropolígonos (`40–60 MB` de GeoJSON que trabarían el navegador), el cliente carga `ndvi8_sentinel2_real.png` (`364 KB`) en un `<canvas>` en memoria RAM y aísla en `< 40 ms` únicamente los píxeles del rango elegido sobre el satélite / RGB S2.
- **Exportación de sub-zonas GeoJSON bajo demanda:** dentro del detalle de cualquier tablón, **`🗺️ Sub-zonas GeoJSON`** vectoriza en RAM solo las celdas reclasificadas de ese lote (`< 60 KB`) listas para abrir en QGIS.
- **Viaje en 2 vías (`Mapa ↔ Tabla`):** clic en cualquier fila de la Tabla vuela al polígono en el Mapa; desde el detalle del polígono, **`📋 Ver fila en Tabla`** salta a su registro con *scroll* y resaltado visual.
- **Privacidad y determinismo:** `0` peticiones `POST`, `0` `localStorage`, `0` `Math.random()`.

---

## 3. Física Espectral (8 Rangos) y Matriz Agronómica de Doble Compuerta (`%` ó `ha`)

### A. Los 8 Rangos Espectrales (Incluyendo Agua `SCL = 6`)
| Rango NDVI | Color | Interpretación Agronómica | Hectáreas Reales (Demo `2026-08-17`) |
| :--- | :--- | :--- | ---: |
| **`< 0.00`** | 🔵 Azul (`#0284C7`) | Agua superficial / inundación / drenaje desbordado (`SCL = 6` incluido) | `1,251.08 ha` (`0.9 %`) |
| **`0.00 – 0.29`** | 🔴 Rojo (`#B91C1C`) | Suelo desnudo / áreas despobladas / corte reciente | `10,832.22 ha` (`7.6 %`) |
| **`0.30 – 0.39`** | 🟠 Naranja oscuro (`#EA580C`) | Emergencia / daño severo | `3,877.33 ha` (`2.7 %`) |
| **`0.40 – 0.49`** | 🟠 Naranja (`#F59E0B`) | Macollamiento temprano / baja cobertura | `4,608.16 ha` (`3.2 %`) |
| **`0.50 – 0.59`** | 🟡 Amarillo (`#EAB308`) | Macollamiento activo / cobertura media | `6,100.99 ha` (`4.3 %`) |
| **`0.60 – 0.69`** | 🟢 Verde lima (`#84CC16`) | Desarrollo / cierre de calle | `9,050.73 ha` (`6.4 %`) |
| **`0.70 – 0.79`** | 🟢 Verde (`#16A34A`) | Alta actividad foliar | `27,507.30 ha` (`19.4 %`) |
| **`≥ 0.80`** | 🟢 Esmeralda (`#15803D`) | Vigor excelente / dosel cerrado óptimo | `78,824.27 ha` (`55.5 %`) |
| **Total conciliado** | — | **Conciliación exacta (centésimos enteros)** | **`142,052.08 ha` (`0.00 ha` deriva)** |

### B. Matriz de Alertas por Edad (Doble Compuerta `%` Ó `ha absolutas`)
Usar **doble compuerta (`%` ó `hectáreas absolutas`)** evita que tablones agroindustriales grandes (`250+ ha`) oculten focos reales de `10–15 ha`:

| Prioridad | Tipo de Alerta | Regla Exacta (Medible) | Qué Revisar en Campo |
| :---: | :--- | :--- | :--- |
| **1** | 🔵 **Inundación (`<0`)** | Agua (`< 0.00`) ≥ `3.0 %` **ó** ≥ `2.0 ha` (todas las edades) | Drenajes tapados, compuertas o lámina de agua. |
| **2** | 🟣 **Verde Alto en Lote Joven (`1–2m`)** | En `1–2 m`: (`≥ 0.50` ≥ `8 %` ó ≥ `5 ha`) **ó** (`≥ 0.60` ≥ `3 %` ó ≥ `3 ha`) | Posible maleza agresiva o sectores sin cortar. |
| **3** | 🔴 **Suelo / Áreas Despobladas** | En `0.00–0.29`: ≥`15 %` ó `10 ha` (`3–4m`) · ≥`8 %` ó `6 ha` (`6–8m`) · ≥`12 %` ó `10 ha` (`11–12m`) | Resiembra (`3–4m`), pérdida de cepa (`6–8m`) o corte/volcamiento (`11–12m`). |
| **4** | 🟠 **Lote Desparejo (Foco Interno)** | En `3–12 m`: ≥ `40 %` en `≥ 0.60` **Y** (≥ `15 %` ó ≥ `12 ha`) en `< 0.50` | Foco interno oculto tras el promedio (riego, suelo o plaga). |
| **5** | 🟡 **Retraso General** | En `6–8 m`: `< 50 %` en `≥ 0.70` · En `3–4 m`: `< 50 %` en `≥ 0.40` | Retraso uniforme (nutrición, humedad o variedad). |
| **6** | 🟢 **Normal para su Edad** | No dispara ninguna condición anterior | Distribución coherente con los meses del cultivo. |

> **Nota de calibración («tropicalización») y límites técnicos honestos:**  
> La escena Sentinel-2 (`S2C_17RNK_20260817_0_L2A`, `2026-08-17`, `0.48 %` nubes), las `1,389` parcelas y los cálculos de hectáreas en los 8 rangos son **100 % reales**. Los umbrales de la tabla son un punto de partida basado en bibliografía técnica de caña de azúcar y ensayos generales: en campo suelen estar muy cerca del comportamiento real, pero **siempre pueden y deben recalibrarse** a tu variedad, suelo, clima y manejo local. Asimismo, el agua muy turbia/somera se afina con **MNDWI** y la maleza temprana en `0.20–0.45` con **SAVI** y bandas **Red-Edge (NDRE/IRECI)**. El mapa base Esri es solo de referencia (otra fecha) y las edades son un escenario demostrativo.

---

## 4. Estructura del Repositorio

```text
4ruy-geoprofile/
├── index.html                        # Interfaz WebGL + Tabla 2 vías + Modales PDF/Metodología
├── styles.css                        # Diseño responsive, cápsula BASE/CAPAS WCAG AAA y @media print
├── app.js                            # MapLibre GL JS, 3 gráficos SVG, máscara Canvas RAM y exportadores
├── audit_geoprofile.py               # Auditoría determinista de datos, radiometría y reglas (100/100)
├── audit_ux_geoprofile.js            # Auditoría determinista UX/UI en Chromium headless (100/100)
├── scripts/
│   └── build_geoprofile_data.py      # Pipeline Sentinel-2 L2A COG (STAC, PB04, SCL=6, 8 rangos)
├── data/
│   ├── lotes_geoprofile.geojson      # 1,389 parcelas reales + 8 rangos exactos (1.50 MB)
│   ├── ndvi8_sentinel2_real.png      # Ráster NDVI real 8 colores 1600×1454 px (364 KB)
│   └── rgb_sentinel2_real.webp       # Ráster RGB True-Color real 2026-08-17 (248 KB)
├── README.md                         # Documentación bilingüe completa (ES / EN)
└── LICENSE                           # Licencia MIT
```

---

## 5. Reproducción y Doble Auditoría Determinista (`100/100`)

```bash
# 1. Regenerar datos reales desde AWS Earth Search STAC (Sentinel-2 L2A)
python scripts/build_geoprofile_data.py

# 2. Auditoría determinista de datos, radiometría y conciliación 0.00 ha (100/100)
python audit_geoprofile.py

# 3. Auditoría determinista UX/UI en Chromium (desktop, laptop, móvil, viaje 2 vías) (100/100)
node audit_ux_geoprofile.js
```

---

## 6. Despliegue en Webhosting Compartido ($0)

Sube únicamente estos **6 archivos estáticos** a cualquier carpeta pública (ej. `public_html/apps/GeoProfile/`):
- `index.html`, `styles.css`, `app.js`
- `data/lotes_geoprofile.geojson`, `data/ndvi8_sentinel2_real.png`, `data/rgb_sentinel2_real.webp`

## Licencia
[MIT License](LICENSE) — © 2026 Rodrigo Ernesto Hernandez Buitrago ([4Ruy.com](https://www.4ruy.com)).

---

<a id="english"></a>

# 4Ruy GeoProfile — Exact Hectares by NDVI Range (8 Bins) × Crop Age ($0 Hosting)

> 🌐 **Language / Idioma:** [🇪🇸 Español](#espanol) · [🇺🇸 English](#english)
>
> **Live Production App:** https://www.4ruy.com/apps/GeoProfile/  
> **4Ruy Labs Ecosystem:** https://www.4ruy.com/labs/ · Companion Level-1 app: [4Ruy GeoAudit](https://github.com/ernestoh0183/4ruy-geoaudit)

[![License: MIT](https://img.shields.io/badge/License-MIT-0052FF.svg)](LICENSE)
[![Data Audit](https://img.shields.io/badge/Data_Audit-100%2F100-16A34A.svg)](audit_geoprofile.py)
[![UX Audit](https://img.shields.io/badge/UX%2FUI_Audit-100%2F100-16A34A.svg)](audit_ux_geoprofile.js)
[![Hosting Cost](https://img.shields.io/badge/Hosting-$0_Static-0F172A.svg)](#6-zero-cost-deployment-on-shared-webhosting-0)

---

## 1. The Operational Problem (Level 2: Beyond Block Mean & Standard Deviation)

A single block NDVI mean hides localized hotspots, and knowing that a `250 ha` parcel has high spread (`CV ≥ 20%`) still doesn't tell an agronomy manager how many hectares need action on Monday at 6:00 a.m.  
**4Ruy GeoProfile** answers two operational questions directly across **`1,389` authentic cadastral parcels (`142,052.08 ha`)**:

1. **How many exact hectares fall in each NDVI range?** — separating **surface water / flooding (`< 0.00`)** from **bare soil (`0.00–0.29`)** and discrete `0.1` vigor steps up to `≥ 0.80`, reconciled to **`0.00 ha` drift**.
2. **What does that breakdown indicate for the crop's age?** — for instance, in a newly planted or harvested **`1–2 month`** block, an NDVI of `0.38` is completely normal, whereas **`≥ 8%` or `≥ 5 ha` at `NDVI ≥ 0.50`** triggers a **🟣 High Green in Young Block** alert (likely aggressive weeds or uncut cane patches).

---

## 2. System Architecture ($0 Static Hosting · Zero GIS Servers)

```mermaid
flowchart LR
    A["Public Cadastre<br/>Palm Beach County GIS<br/>(1,389 parcels · 142,052 ha)"] --> C["Python Pipeline<br/>build_geoprofile_data.py"]
    B["AWS Earth Search STAC<br/>Sentinel-2 L2A (2026-08-17)<br/>B04, B08, SCL=[4,5,6,7], Visual"] --> C
    C --> D["PB04 Radiometry Guard<br/>+ Exact 8-Range Allocation<br/>(Largest Remainder 0.00 ha)"]
    D --> E["3 Static Data Assets<br/>lotes_geoprofile.geojson (1.5 MB)<br/>ndvi8_sentinel2_real.png (364 KB)<br/>rgb_sentinel2_real.webp (248 KB)"]
    E --> F["Shared Webhosting ($0)<br/>Vanilla HTML / CSS / JS"]
    F --> G["MapLibre GL JS (WebGL 60 FPS)<br/>+ 3 Native SVG Charts<br/>+ In-RAM Canvas Isolation (<40 ms)<br/>+ On-Demand QGIS Sub-zones"]
```

### Key Engineering Decisions
- **Instant pixel range isolation at `0 KB` extra server weight:** instead of shipping `150,000+` jagged vector sub-polygons (`40–60 MB` of GeoJSON), the browser loads `ndvi8_sentinel2_real.png` (`364 KB`) into an offscreen `<canvas>` and masks out all other ranges in `< 40 ms`, isolating only the selected range's exact pixels over the satellite / S2 RGB map.
- **On-demand QGIS sub-zone export:** clicking **`🗺️ Sub-zones GeoJSON`** inside any block's detail card vectorizes only that parcel's reclassified cells in browser RAM (`< 60 KB`) ready for QGIS.
- **Bidirectional Map ↔ Table navigation:** clicking any Table row zooms to and highlights that polygon on the Map; clicking **`📋 View row in Table`** in the Map inspector jumps straight to that row with smooth scrolling and blue row highlight.
- **Zero-telemetry determinism:** `0` `POST` requests, `0` `localStorage`, `0` `Math.random()`.

---

## 3. Spectral Physics (8 Ranges) & Dual-Gate Agronomic Matrix (`%` OR `ha`)

### A. The 8 Spectral NDVI Ranges (Including Water `SCL = 6`)
| NDVI Range | Color | Agronomic Meaning | Real Hectares (`2026-08-17` Demo) |
| :--- | :--- | :--- | ---: |
| **`< 0.00`** | 🔵 Blue (`#0284C7`) | Surface water / flooding / blocked drainage (`SCL = 6` included) | `1,251.08 ha` (`0.9%`) |
| **`0.00 – 0.29`** | 🔴 Red (`#B91C1C`) | Bare soil / unpopulated gaps / recent harvest | `10,832.22 ha` (`7.6%`) |
| **`0.30 – 0.39`** | 🟠 Dark Orange (`#EA580C`) | Emergence / severe stress | `3,877.33 ha` (`2.7%`) |
| **`0.40 – 0.49`** | 🟠 Orange (`#F59E0B`) | Early tillering / low canopy cover | `4,608.16 ha` (`3.2%`) |
| **`0.50 – 0.59`** | 🟡 Yellow (`#EAB308`) | Active tillering / medium canopy | `6,100.99 ha` (`4.3%`) |
| **`0.60 – 0.69`** | 🟢 Lime (`#84CC16`) | Growth / canopy closing | `9,050.73 ha` (`6.4%`) |
| **`0.70 – 0.79`** | 🟢 Green (`#16A34A`) | High canopy activity | `27,507.30 ha` (`19.4%`) |
| **`≥ 0.80`** | 🟢 Emerald (`#15803D`) | Peak vigor / closed canopy | `78,824.27 ha` (`55.5%`) |
| **Reconciled Total** | — | **Exact integer-hundredths reconciliation** | **`142,052.08 ha` (`0.00 ha` drift)** |

### B. Age-Adjusted Alert Matrix (Dual Gate: `%` OR `absolute ha`)
Using a **dual gate (`%` OR `absolute hectares`)** ensures large `250+ ha` agro-industrial blocks never hide real `10–15 ha` hotspots:

| Priority | Alert Type | Exact Trigger Rule (`%` OR `ha`) | Field Check |
| :---: | :--- | :--- | :--- |
| **1** | 🔵 **Flooding (`<0`)** | Water (`< 0.00`) ≥ `3.0%` **or** ≥ `2.0 ha` (all ages) | Blocked drainage, gates, or standing water. |
| **2** | 🟣 **High Green in Young Block (`1–2m`)** | In `1–2 mo`: (`≥ 0.50` ≥ `8%` or ≥ `5 ha`) **or** (`≥ 0.60` ≥ `3%` or ≥ `3 ha`) | Likely aggressive weeds or unharvested cane. |
| **3** | 🔴 **Bare Soil / Stand Gaps** | In `0.00–0.29`: ≥`15%` or `10 ha` (`3–4m`) · ≥`8%` or `6 ha` (`6–8m`) · ≥`12%` or `10 ha` (`11–12m`) | Replanting (`3–4m`), stand loss (`6–8m`), or partial cut/lodging (`11–12m`). |
| **4** | 🟠 **Patchy Block (Internal Hotspot)** | In `3–12 mo`: ≥ `40%` at `≥ 0.60` **AND** (≥ `15%` or ≥ `12 ha`) at `< 0.50` | Localized hotspot hidden by block mean (irrigation, soil, pest). |
| **5** | 🟡 **General Lag** | In `6–8 mo`: `< 50%` at `≥ 0.70` · In `3–4 mo`: `< 50%` at `≥ 0.40` | Uniform canopy lag (nutrition, moisture, variety). |
| **6** | 🟢 **Normal for Age** | None of the above rules fire | Spectral distribution aligns with crop age. |

> **Local Calibration Note & Honest Technical Boundaries:**  
> The Sentinel-2 scene (`S2C_17RNK_20260817_0_L2A`, `2026-08-17`, `0.48%` cloud), the `1,389` cadastral parcels, and all 8-range hectare calculations are **100% real**. The alert thresholds are a reference baseline grounded in published sugarcane remote-sensing literature and general field trials: they land close to field reality, yet **can and should be locally recalibrated** for your specific variety, soil, climate, and historical mill records. For shallow turbid floodwater, pair negative NDVI with **MNDWI**; for early weeds within `0.20–0.45`, complement with **SAVI** and **Red-Edge bands (NDRE/IRECI)**. The Esri satellite basemap is reference imagery only (different date) and crop ages represent a clearly labeled operational demo scenario.

---

## 4. Repository Structure

```text
4ruy-geoprofile/
├── index.html                        # WebGL UI + 2-way Table + PDF/Methodology modals
├── styles.css                        # Responsive layout, WCAG AAA BASE/LAYERS pill & print CSS
├── app.js                            # MapLibre GL JS, 3 SVG charts, RAM Canvas mask & exporters
├── audit_geoprofile.py               # Deterministic data, radiometry & rules audit (100/100)
├── audit_ux_geoprofile.js            # Deterministic Chromium UX/UI audit (100/100)
├── scripts/
│   └── build_geoprofile_data.py      # Sentinel-2 L2A COG pipeline (STAC, PB04, SCL=6, 8 bins)
├── data/
│   ├── lotes_geoprofile.geojson      # 1,389 real parcels + exact 8-bin stats (1.50 MB)
│   ├── ndvi8_sentinel2_real.png      # Real 8-color pixel NDVI raster 1600×1454 px (364 KB)
│   └── rgb_sentinel2_real.webp       # Real True-Color RGB raster 2026-08-17 (248 KB)
├── README.md                         # Full bilingual documentation (ES / EN)
└── LICENSE                           # MIT License
```

---

## 5. Reproducing Data & Double Deterministic Audit (`100/100`)

```bash
# 1. Rebuild real Sentinel-2 L2A dataset from AWS Earth Search STAC
python scripts/build_geoprofile_data.py

# 2. Deterministic data, radiometry & 0.00 ha reconciliation audit (100/100)
python audit_geoprofile.py

# 3. Deterministic headless Chromium UX/UI audit (100/100)
node audit_ux_geoprofile.js
```

---

## 6. Zero-Cost Deployment on Shared Webhosting ($0)

Upload just these **6 static files** to any public directory (e.g., `public_html/apps/GeoProfile/`):
- `index.html`, `styles.css`, `app.js`
- `data/lotes_geoprofile.geojson`, `data/ndvi8_sentinel2_real.png`, `data/rgb_sentinel2_real.webp`

## License
[MIT License](LICENSE) — © 2026 Rodrigo Ernesto Hernandez Buitrago ([4Ruy.com](https://www.4ruy.com)).
