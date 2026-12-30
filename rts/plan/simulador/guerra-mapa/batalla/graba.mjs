// ¿Se guarda y se repite una partida que arranca con cosas puestas? El arranque viaja en cab.bandos[b].trae, que Partida ya guarda en P.bandos. Se cuelga de arranca(), sin tocar el núcleo.
const R = '../../../../src/nucleo/';
const { Partida } = await import(R + 'partida.js'), { estepa } = await import(R + 'mapa.js'), { nace, Cinta, Repite, lee } = await import(R + 'repeticion.js'); await import(R + 'estratega.js'); const { viste } = await import('./mide.mjs'), { CASOS } = await import('./casos.mjs');
const arranca = Partida.prototype.arranca; Partida.prototype.arranca = function (o) { const r = arranca.call(this, o); for (const b of [0, 1]) if (this.bandos[b].trae) viste(this, b, this.bandos[b].trae); return r; };
const mapa = estepa(1), C = CASOS.med_villa, cab = { semilla: 77, bandos: [{ fac: 'EFE', trae: C.A }, { fac: 'ASC', trae: C.B }], nivel: 2, modo: 'base', mapa: 1, marca: 'x', cuando: 5, propio: 1 };
const P = nace(cab, { mapa }), K = new Cinta(P, cab), tan = [...P.lista[0].subarray(0, P.cuantas[0])].filter((i) => P.tipo[i] !== 6);
for (let n = 0; n < 6000; n++) { if (n === 100) P.orden(0, { q: 'avanzar', ids: tan, x: 0, z: 0 }); if (n === 3200) P.orden(0, { q: 'avanzar', ids: tan, x: 150, z: 0 }); P.paso(); P.eventos.length = 0; }
const t = K.texto(), d = lee(t); console.log('texto', t.length, 'letras; con el arranque de siempre', (() => { const c = { ...cab, bandos: [{ fac: 'EFE' }, { fac: 'ASC' }] }, Q = nace(c, { mapa }), k = new Cinta(Q, c); for (let n = 0; n < 6000; n++) Q.paso(); return k.texto().length; })()); console.log('lo que trae, leído del texto:', JSON.stringify(d.cab.bandos));
const V = new Repite(d, { mapa }); V.avanza(d.n); console.log('desvío:', V.desvio, 'huella igual:', V.P.huella() === P.huella(), 'pasos', V.P.n);
// y sin que nace sepa del arranque se tiene que dar cuenta
Partida.prototype.arranca = arranca; const W = new Repite(d, { mapa }); console.log('si el que repite no lo pone:', W.desvio);
