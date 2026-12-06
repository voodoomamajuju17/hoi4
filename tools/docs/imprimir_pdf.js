// Imprime un html a PDF con el Chromium de Playwright (2026-12-06, la Enciclopedia Universal del 2100).
// node tools/docs/imprimir_pdf.js <html> <pdf> [--medir]  -> escribe el PDF (salvo con --medir) y lista las páginas que desbordan
const { chromium } = require('playwright');
(async () => {
  const [html, pdf, modo] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + require('path').resolve(html), { waitUntil: 'networkidle' });
  const malos = await p.evaluate(() => [...document.querySelectorAll('section.pagina')].map((s, i) =>
    s.scrollHeight > s.clientHeight + 2 ? (i + 1) + ':' + (s.scrollHeight - s.clientHeight) : null).filter(Boolean));
  if (modo !== '--medir') await p.pdf({ path: pdf, format: 'A4', printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  await b.close();
  console.log(JSON.stringify(malos));
})();
