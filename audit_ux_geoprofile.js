/**
 * Matriz de Auditoría Determinista UX/UI — 4Ruy GeoProfile (100/100)
 * Valida 3 gráficos SVG, filtro inverso por rango, viaje 2 vías (Mapa <-> Tabla),
 * filtros inline de tabla, apagadores BASE/CAPAS y metodología 1-2m / agua <0.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const ROOT = path.resolve(__dirname);
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".geojson": "application/geo+json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = (req.url || "/").split("?")[0];
      const rel = clean === "/" ? "index.html" : clean.replace(/^\/+/, "");
      const fp = path.join(ROOT, rel);
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

(async () => {
  const { server, port } = await startServer();
  const baseUrl = `http://127.0.0.1:${port}/`;
  const checks = [];
  const add = (id, weight, title, ok, detail) => checks.push({ id, weight, title, status: ok ? "PASS" : "FAIL", detail });

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
    });
    const page = await browser.newPage();
    const errs = [];
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("pageerror", (e) => errs.push(e.message));

    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(baseUrl, { waitUntil: "networkidle2", timeout: 45000 });
    await page.waitForFunction(() => document.getElementById("kpiTotalLots")?.textContent?.trim() !== "—", { timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));

    // U1: 0 errors + 0 horizontal overflow (1440, 1280, 390)
    const ov = {};
    for (const [lbl, w, h] of [["desktop1440", 1440, 900], ["laptop1280", 1280, 800], ["mobile390", 390, 844]]) {
      await page.setViewport({ width: w, height: h });
      await new Promise((r) => setTimeout(r, 200));
      ov[lbl] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    }
    await page.setViewport({ width: 1440, height: 900 });
    await new Promise((r) => setTimeout(r, 250));
    add("U1", 15, "Cero errores runtime y cero overflow horizontal (1440/1280/390)", errs.length === 0 && Object.values(ov).every((v) => v <= 2), `errs=${errs.length}, ov=${JSON.stringify(ov)}`);

    // U2: 3 Native Charts rendered (Donut SVG + 8 Horizontal Bars + 4 Zone Stacked Bars)
    const charts = await page.evaluate(() => ({
      donutSvg: !!document.querySelector("#globalDonutWrap svg"),
      barsCount: document.querySelectorAll("#globalBarsWrap button[data-bin]").length,
      zonesCount: document.querySelectorAll("#zoneChartWrap .zone-bar-item").length,
    }));
    add("U2", 15, "3 gráficos nativos renderizados (Pastel SVG + 8 Barras + Zonas apiladas)", charts.donutSvg && charts.barsCount === 8 && charts.zonesCount === 4, JSON.stringify(charts));

    // U3: Inverse Range Filter (click Agua <0 bar)
    await page.click('#globalBarsWrap button[data-bin="b0"]');
    await new Promise((r) => setTimeout(r, 300));
    const binCheck = await page.evaluate(() => ({
      bannerVis: document.getElementById("activeBinBanner").style.display !== "none",
      lotsFiltered: Number(document.getElementById("kpiTotalLots").textContent.trim()),
    }));
    await page.click("#btnClearBin");
    await new Promise((r) => setTimeout(r, 250));
    const lotsRestored = await page.evaluate(() => Number(document.getElementById("kpiTotalLots").textContent.trim()));
    add("U3", 15, "Filtro inverso por rango (clic en Agua <0 filtra y restaura limpio)", binCheck.bannerVis && binCheck.lotsFiltered > 0 && binCheck.lotsFiltered < lotsRestored && lotsRestored === 1389, JSON.stringify({ ...binCheck, lotsRestored }));

    // U4: Bidirectional 2-Way Travel (Table -> Map -> Table with row-highlight!)
    await page.click("#btnViewTable");
    await new Promise((r) => setTimeout(r, 400));
    const firstLotId = await page.evaluate(() => document.querySelector("#dataTableBody tr")?.getAttribute("data-jump-lot"));
    await page.click(`#dataTableBody tr[data-jump-lot="${firstLotId}"]`);
    await new Promise((r) => setTimeout(r, 500));
    const onMap = await page.evaluate(() => ({
      tableHidden: document.getElementById("tableView").style.display === "none",
      hasInspDonut: !!document.querySelector("#inspDonut svg"),
      hasJumpBtn: !!document.getElementById("btnJumpToTable"),
      hasSubzonesBtn: !!document.getElementById("btnExportSubzones"),
    }));
    await page.click("#btnJumpToTable");
    await new Promise((r) => setTimeout(r, 400));
    const backInTable = await page.evaluate((lid) => ({
      tableVisible: document.getElementById("tableView").style.display !== "none",
      rowHighlighted: !!document.querySelector(`#dataTableBody tr[data-jump-lot="${lid}"].row-highlight`),
    }), firstLotId);
    add("U4", 15, "Viaje bidireccional 2 vías + botón Sub-zonas GeoJSON en Inspector", onMap.tableHidden && onMap.hasInspDonut && onMap.hasJumpBtn && onMap.hasSubzonesBtn && backInTable.tableVisible && backInTable.rowHighlighted, JSON.stringify({ firstLotId, onMap, backInTable }));

    // U5: Table View 11 cols, 0 clipping + Inline Diagnosis & Age Filters synced 2-way
    const tblStats = await page.evaluate(() => {
      const scroll = document.querySelector(".table-scroll");
      const table = document.querySelector(".data-table");
      return {
        cols: document.querySelectorAll("#dataTableHead th").length,
        overflowPx: Math.round(table.scrollWidth - scroll.clientWidth),
      };
    });
    await page.click("#t-dp-weed"); // Maleza 1-2m
    await new Promise((r) => setTimeout(r, 300));
    const weedCount = await page.evaluate(() => ({
      rows: document.querySelectorAll("#dataTableBody tr").length,
      sidebarDiag: document.getElementById("filterDiag").value,
    }));
    await page.click("#btnTblReset");
    await new Promise((r) => setTimeout(r, 300));
    const resetRows = await page.evaluate(() => document.querySelectorAll("#dataTableBody tr").length);
    add("U5", 15, "Tabla 11 columnas sin recorte + filtros inline (Maleza 1–2m) en 2 vías", tblStats.cols === 11 && tblStats.overflowPx <= 2 && weedCount.rows > 0 && weedCount.sidebarDiag === "maleza_joven" && resetRows === 1389, JSON.stringify({ ...tblStats, ...weedCount, resetRows }));

    // U6: Smart BASE/CAPAS layer toggles
    await page.click("#btnViewMap");
    await new Promise((r) => setTimeout(r, 300));
    await page.click("#btnToggleRgb");
    await new Promise((r) => setTimeout(r, 200));
    const tRgb = await page.evaluate(() => ({ rgb: document.getElementById("btnToggleRgb").getAttribute("aria-pressed"), fill: document.getElementById("btnToggleFill").getAttribute("aria-pressed") }));
    await page.click("#btnToggleRaster");
    await new Promise((r) => setTimeout(r, 200));
    const tRas = await page.evaluate(() => ({ ras: document.getElementById("btnToggleRaster").getAttribute("aria-pressed"), fill: document.getElementById("btnToggleFill").getAttribute("aria-pressed") }));
    await page.click("#btnModeDiag");
    add("U6", 10, "Apagadores inteligentes BASE/CAPAS con aria-pressed", tRgb.rgb === "true" && tRgb.fill === "false" && tRas.ras === "true" && tRas.fill === "false", JSON.stringify({ tRgb, tRas }));

    // U7: Methodology (SCL=6, <0.00 agua, 1-2m 0.38 vs >=0.50 maleza) + PDF Report + 0.00 ha
    await page.click("#btnOpenMethod");
    await new Promise((r) => setTimeout(r, 200));
    const mTxt = await page.evaluate(() => document.getElementById("methBody").textContent);
    await page.click("#btnCloseMethod");
    await page.click("#btnOpenReport");
    await new Promise((r) => setTimeout(r, 200));
    const rep = await page.evaluate(() => ({ rows: document.querySelectorAll("#repTableBody tr").length, pill: document.getElementById("auditPill").textContent.trim() }));
    await page.click("#btnCloseReport");
    add("U7", 10, "Metodología (doble compuerta, MNDWI/SAVI, 1–2m) + Informe PDF + 0.00 ha", mTxt.includes("SCL = 6") && mTxt.includes("MNDWI") && mTxt.includes("SAVI") && mTxt.includes("0.38") && rep.rows === 15 && rep.pill.includes("0.00 ha"), JSON.stringify(rep));

    // U8: Bilingual ES -> EN parity
    await page.click("#btnLang");
    await new Promise((r) => setTimeout(r, 300));
    const enTitle = await page.evaluate(() => ({ title: document.getElementById("t-app-title").textContent, grp: document.getElementById("t-grp-layers").textContent }));
    add("U8", 5, "Paridad bilingüe ES/EN", enTitle.title.includes("Hectares by NDVI Range") && enTitle.grp === "LAYERS", JSON.stringify(enTitle));

    const score = checks.filter((c) => c.status === "PASS").reduce((s, c) => s + c.weight, 0);
    console.log(`=== MATRIZ DE AUDITORIA UX/UI 4RUY GEOPROFILE: ${score}/100 ===`);
    for (const c of checks) console.log(`  [${c.status}] ${c.id} (${c.weight} pts) ${c.title} -> ${c.detail}`);
    process.exitCode = score === 100 ? 0 : 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})();
