// SVG -> PNG con el Chromium de Playwright (2026-12-09, los rasgos de mando).
// Uso: node tools/arte/svg_png.js lista.json
//   lista.json = [{"svg": "<svg ...>", "out": "ruta.png", "w": 92, "h": 132}, ...]
// Cada SVG se dibuja a w x h con fondo transparente.
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const lista = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const item of lista) {
    await page.setViewportSize({ width: item.w, height: item.h });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${item.svg}</body></html>`);
    await page.screenshot({ path: item.out, omitBackground: true,
                            clip: { x: 0, y: 0, width: item.w, height: item.h } });
  }
  await browser.close();
})();
