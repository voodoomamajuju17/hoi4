// Qué trae cada uno. A es el que se mira (el que ataca, cuando son distintos). `viv: 'justas'`: las Viviendas que hagan falta para que quede el mismo aire de siempre (6 lugares libres).
const CHICO = { fus: 4, at: 2 }, MEDIANO = { fus: 7, at: 3, exp: 2 }, GRANDE = { fus: 8, at: 4, exp: 2, tan: 3 }, viv = 'justas';
const GUAR = { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2 } }, VILLA = { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2, canon: 1 }, et: 2, obreros: 4 };
export const CASOS = {
  testigo: { A: {}, B: {} },
  chico: { A: { tropa: CHICO, viv }, B: { tropa: CHICO, viv } },
  mediano: { A: { tropa: MEDIANO, viv }, B: { tropa: MEDIANO, viv } },
  med_guar: { A: { tropa: MEDIANO, viv }, B: GUAR },
  gra_guar: { A: { tropa: GRANDE, viv }, B: GUAR },
  med_villa: { A: { tropa: MEDIANO, viv }, B: VILLA },
  // de a una cosa, contra el que arranca como hoy
  u_vivienda: { A: { edis: { vivienda: 1 } }, B: {} },
  u_cuartel: { A: { edis: { cuartel: 1 } }, B: {} },
  u_nidos: { A: { edis: { nido: 2 } }, B: {} },
  u_canon: { A: { edis: { canon: 1 } }, B: {} },
  u_deposito: { A: { edis: { deposito: 1 } }, B: {} },
  u_villa: { A: { et: 2 }, B: {} },
  u_ciudad: { A: { et: 3 }, B: {} },
  u_obreros: { A: { obreros: 4, viv }, B: {} },
  u_chico: { A: { tropa: CHICO, viv }, B: {} },
  u_mediano: { A: { tropa: MEDIANO, viv }, B: {} },
  u_grande: { A: { tropa: GRANDE, viv }, B: {} },
  // otras
  grande: { A: { tropa: GRANDE, viv }, B: { tropa: GRANDE, viv } },
  med_sinviv: { A: { tropa: MEDIANO }, B: { tropa: MEDIANO, viv } },
  med_chico: { A: { tropa: MEDIANO, viv }, B: { tropa: CHICO, viv } },
  gra_villa: { A: { tropa: GRANDE, viv }, B: VILLA },
  gra_fuerte: { A: { tropa: GRANDE, viv }, B: { tropa: MEDIANO, viv, edis: { cuartel: 1, nido: 2, canon: 2 }, et: 2, obreros: 4 } },
  med_guarC: { A: { tropa: MEDIANO, viv }, B: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2, canon: 1 } } },
  med_guarV: { A: { tropa: MEDIANO, viv }, B: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2 }, et: 2 } },
  med_guarO: { A: { tropa: MEDIANO, viv }, B: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2 }, obreros: 4 } },
};
// asaltos: lo que ataca contra lo que está puesto, de menos a más. Nombre: a_<ejército>_<defensa>
const DEF = { nada: {}, chica: { tropa: CHICO, viv }, chicaN: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 1 } }, chicaNN: GUAR, chicaNNC: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2, canon: 1 } }, chicaN4: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 4 } }, chicaNNCC: { tropa: CHICO, viv, edis: { cuartel: 1, nido: 2, canon: 2 } }, media: { tropa: MEDIANO, viv, edis: { cuartel: 1 } }, mediaNN: { tropa: MEDIANO, viv, edis: { cuartel: 1, nido: 2 } }, solaNN: { edis: { nido: 2 } } };
for (const [a, X] of Object.entries({ ch: CHICO, me: MEDIANO, gr: GRANDE })) for (const d in DEF) CASOS[`a_${a}_${d}`] = { A: { tropa: X, viv }, B: DEF[d] };
export const ASALTOS = Object.keys(CASOS).filter((k) => k.startsWith('a_'));
