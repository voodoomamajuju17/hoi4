/** Arma una ficha a partir de otra: hereda los datos sueltos que no define. */
const FAMILIA = ['Fusil', 'Fusil', 'Carabina', 'Subfusil', 'Escopeta', 'Ametralladora', 'Ametralladora', 'Ametralladora', 'Rifle', 'Rifle', 'Rifle', 'Lanzacohetes', 'Lanzacohetes', 'Lanzamisiles', 'Pistola', 'Pistola', 'Pistola'];
const IDS = ['rifle', 'rifle_pesado', 'rifle_corto', 'smg', 'smg_escopeta', 'lmg', 'lmg_ligera', 'lmg_pesada', 'sniper', 'sniper_semi', 'sniper_pesado', 'launcher', 'launcher_ligero', 'launcher_guiado', 'pistol', 'pistol_pesada', 'pistol_auto'];
const VEH = ['tanque', 'explorador', 'nave', 'avion', 'mg', 'aa', 'obus'];

/** El escudo hexagonal con un dibujo adentro. */
export const escudo = (lleno, linea, dibujo) => `<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="${lleno}" d="M21 3 36 12v18L21 39 6 30V12z" opacity=".25"/><g fill="none" stroke="${linea}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${dibujo}</g></svg>`;

export function derivar(base, F) {
  const { luz, armas, vehiculos, nombres, trato, dibujo, radio, ...resto } = F, hex = parseInt(F.color.slice(1), 16);
  const { piezas: propias, ...suelto } = resto, piezas = Object.fromEntries(Object.entries(propias ?? base.piezas).map(([k, P]) => [k, propias ? { luz, ...P } : { ...P, luz }]));
  return {
    ...base, hex, rgb: [hex >> 16, (hex >> 8) & 255, hex & 255], prefiere: null,
    piezas, luzArmas: luz, soldado: { ...base.soldado, luz, tono: [1, 1, 1] }, aire: { luz },
    icono: escudo(F.hud, F.claro, dibujo),
    nombre: (i) => trato + (nombres ? nombres[i % nombres.length] : String(1040 + i * 37).slice(-4)),
    armas: Object.fromEntries(IDS.map((k, i) => [k, FAMILIA[i] + ' ' + armas[i]])),
    vehiculos: Object.fromEntries(VEH.map((k, i) => [k, vehiculos[i]])),
    radio: { ...base.radio, ...radio }, ...suelto,
  };
}

/** Suma refuerzos en plena batalla. Dentro de la fortaleza no hay a quién llamar. */
export const refuerza = (war, t, n) => { if (!war.sab && !war.over && war.tickets[t] > 0) war.tickets[t] = Math.max(1, war.tickets[t] + n); };
export const mio = (war, t) => (war.me.team === t ? 'Nuestra' : 'Su');
/** El punto propio en el que está parado `p`, si está en alguno. */
export const enCasa = (war, t, p, r = 20) => war.flags.find((f) => f.owner === t && Math.hypot(f.x - p.x, f.z - p.z) < r);

/** Las armas fijas y las de mano son las mismas para los cinco pueblos: chapa soldada, llantas y trapos del color de cada uno. */
const FIJA = { torre: 'torre', canon: 'canon', culata: 'culata' };
export const REMENDADAS = {
  mg: { ...FIJA, retro: 0.05, boca: [['culata', 0, 0, -1.2]], mira: ['canon', 0, 0.74, 0.7], expulsa: [['canon', 0.12, 0, 0]], asiento: [0, 0, 0.88], manos: [['canon', 0.085, 0, 0.48], ['canon', -0.085, 0, 0.48]] },
  aa: { ...FIJA, retro: 0.14, boca: [['culata', 0.24, 0, -2.08], ['culata', -0.24, 0, -2.08]], mira: ['canon', 0, 0.63, 0.45], expulsa: [['canon', 0.4, 0, 0.1], ['canon', -0.4, 0, 0.1]], asiento: [0, 0, 0.86], sentado: [0.98, 0.5, 0.4], manos: [['torre', 0.2, 1.1, 0.5], ['torre', -0.2, 1.1, 0.5]] },
  obus: { ...FIJA, retro: 0.68, boca: [['culata', 0, 0, -2.92]], mira: ['torre', -0.84, 2.05, -0.1], expulsa: [['canon', 0, 0, 0.7]], asiento: [-0.74, 0.1, 0.6], manos: [['torre', -0.46, 1.1, 0.16], ['torre', -0.56, 1.24, 0.16]] },
};
/** La nave y el avión que cualquiera puede comprar en un remate. */
const RUEDINES = ['gear0', 'gear1', 'gear2'];
export const DE_REMATE = {
  nave: { mira: ['body', 0, 0.85, -2.9], boca: [['canon_rotativo', 0, 0, -0.5]], pods: ['Carga_D0', 'Carga_I0', 'Carga_D1', 'Carga_I1', 'Carga_D2', 'Carga_I2'], misiles: ['Carga_D0', 'Carga_I0', 'Carga_D1', 'Carga_I1', 'Carga_D2', 'Carga_I2'], aspas: ['Motor_D_fan', 'Motor_I_fan'], turbinas: [[0.8, 0.56, 1.1, 0.24], [-0.8, 0.56, 1.1, 0.24]], ruedines: RUEDINES, vientre: 0.42 },
  avion: { mira: ['body', 0, 1.0, -2.6], boca: [['body', 0.3, -0.15, -4.4], ['body', -0.3, -0.15, -4.4]], pods: [['body', 1.9, -0.25, 1.6], ['body', -1.9, -0.25, 1.6], ['body', 2.6, -0.25, 2], ['body', -2.6, -0.25, 2]], misiles: [], ruedines: RUEDINES, alto: 0.76, punta: [3.5, 0.02, 2.9] },
};
const COMPARTE = { armas: 'GEN', mg: 'GEN', aa: 'GEN', obus: 'GEN' };
/** Lo que tienen en común los pueblos libres. `tela`: color de sus trapos; `chapa`: cómo quedan pintadas las aeronaves compradas (si las usan). */
export const pueblo = (F, { tela, chapa = null }) => ({
  libre: true, base: 'cabanas', caja: ['rust', 'glowW'], marca: 'rust', helipuerto: 'glowW', vivo: true, helice: false, prefiere: null, panza: true,
  presta: chapa == null ? COMPARTE : { ...COMPARTE, nave: 'COM', avion: 'COM' }, tinte: { GEN: { tela }, COMUN: { todo: chapa ?? 0xffffff } }, brillo: { soldado: 1.2, vehiculo: 1, armas: 1.4 }, ...F,
  piezas: { ...REMENDADAS, ...(chapa == null ? {} : DE_REMATE), ...F.piezas },
});
