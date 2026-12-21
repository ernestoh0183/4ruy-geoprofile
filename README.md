# 4Ruy GeoProfile — Hectáreas Exactas por Rango NDVI (8 Tramos) × Edad de Cultivo ($0)

> 🌐 **Idioma / Language:** **Español** | [English (`README.en.md`)](README.en.md)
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
├── README.md                         # Documentación completa (Español)
├── README.en.md                      # Full documentation (English)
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
