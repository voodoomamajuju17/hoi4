/** Lo que se mira siempre: 400 unidades (dibujos, triángulos y milisegundos de Unidades) y una muestra de cada tipo de cerca y de lejos. FACS=EFE,ASC elige facciones, de a pares. */
module.exports = async (page, foto) => {
  const { LISTA } = await import('../../src/facciones/index.js'), F = process.env.FACS?.split(',') ?? LISTA.slice(0, 2), solo = process.env.SOLO ?? 'batalla,muestra';
  const saca = async (n, x, z, dist, seg, giro = Math.PI) => { const r = await page.evaluate(([x, z, d, s, g]) => { banco.mira(x, z, d, g); return banco.avanza(s); }, [x, z, dist, seg, giro]); console.log(n, JSON.stringify(r)); await foto(n); };
  if (solo.includes('muestra')) for (let i = 0; i < F.length; i += 2) {
    const par = [F[i], F[i + 1] ?? F[i]]; await page.evaluate((f) => banco.arma({ escena: 'muestra', llano: 1, facs: f }), par.join());
    for (const [k, f] of par.entries()) { const s = k ? 1 : -1; await saca(`${f}-pie-cerca`, s * 11, -8, 22, 0.3); await saca(`${f}-ruedas-cerca`, s * 13, 10, 36, 0.1); await saca(`${f}-aire-cerca`, s * 13, 28, 44, 0.1); }
    await saca(`${par.join('-')}-lejos`, 0, 8, 120, 0.1);
  }
  if (solo.includes('batalla')) {
    await page.evaluate((f) => banco.arma({ escena: 'real', campo: 1, facs: f }), F.slice(0, 2).join());
    await saca('batalla-120', 0, 0, 120, 1); await saca('batalla-160', 0, 0, 160, 9); await saca('batalla-40', 0, 6, 40, 1.5); await saca('batalla-95', 0, 0, 95, 4);
  }
};
