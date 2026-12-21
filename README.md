# 4Ruy GeoProfile — Radiografía de Hectáreas por Rango NDVI (8 Tramos) × Edad a Costo $0

> **Aplicación web geoespacial estática (`WebGL 60 FPS`, licencia MIT) que descompone más de `142,000 ha` agrícolas (`1,389` parcelas catastrales reales) en 8 rangos espectrales exactos de NDVI —separando agua/inundación (`< 0.00`) de suelo desnudo (`0.00–0.29`)— y cruza la distribución con la edad fenológica en 4 etapas (`1–2 m`, `3–4 m`, `6–8 m`, `11–12 m`).**
>
> **Demo en vivo:** https://www.4ruy.com/apps/GeoProfile/

---

## 1. Qué Resuelve (Nivel 2: Más Allá del Promedio y la Desviación Estándar)

Saber que un tablón de `250 ha` tiene variabilidad alta (`CV ≥ 20 %`) es solo el primer aviso. Para emitir una orden de trabajo real el gerente necesita responder:
1. **¿Cuántas hectáreas exactas tengo en cada rango?** (`<0.00` agua/inundación, `0.00–0.29` suelo/fallas, `0.30–0.49` emergencia/estrés, `0.50–0.69` desarrollo, `≥0.70` vigor óptimo).
2. **¿Qué significa esa distribución según la edad del cultivo?**
   - En un lote recién sembrado o cortado (**`1–2 meses`**), un NDVI de `0.38` es completamente normal; pero encontrar **`≥ 15 %` del área en `NDVI ≥ 0.50`** dispara alerta de **🟣 Maleza / Corte Incompleto** porque la caña de 1–2 meses aún no cierra dosel.
   - En **`6–12 meses`**, coexistir `≥ 40 %` en `≥ 0.60` y `≥ 15 %` en `< 0.50` revela un **🟠 Perfil Bimodal** (foco localizado oculto tras un promedio aparentemente aceptable).

## 2. Capacidades Principales (0 Backend · Webhosting Compartido $0)
- **3 Gráficos Nativos SVG:** Pastel / Dona por macro-estado, Barras horizontales de los 8 rangos (clicables como **filtro inverso**) y Barras apiladas de hectáreas críticas por zona.
- **Viaje Bidireccional (2 Vías Mapa ↔ Tabla):** clic en cualquier fila de la Tabla vuela al polígono en el Mapa; desde el Inspector del polígono en el Mapa, **`📋 Ver registro en Tabla`** salta directo a su fila y la resalta.
- **Capas Sentinel-2 L2A Reales (`2026-08-17`, `0.48 %` nubes, incluye agua `SCL=6`):** `📷 RGB S2`, `🟢 NDVI 8-Rangos (20m)` (azul para agua `<0.00`), y apagadores independientes `⬡ Relleno Lotes` / `◻ Bordes`.
- **Conciliación Exacta (`0.00 ha`):** método del resto mayor en centésimos enteros por parcela y global (`142,052.08 ha`, `0.00 ha` de deriva).
- **Doble Auditoría Determinista (`100/100` Datos + `100/100` UX/UI):**
  ```bash
  python audit_geoprofile.py
  node audit_ux_geoprofile.js
  ```

## Licencia
[MIT License](LICENSE) — © 2026 Rodrigo Ernesto Hernandez Buitrago ([4Ruy.com](https://www.4ruy.com)).
