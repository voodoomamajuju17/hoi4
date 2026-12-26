/**
 * Una ficha que usa los modelos de otra facción, pintados de nuevo (ver `tinte` en Modelos.material). No baja nada extra.
 * La que trae sus propias `piezas` tiene modelos propios: de la otra sólo hereda los datos sueltos que no define.
 */
const FAMILIA = ['Fusil', 'Fusil', 'Carabina', 'Subfusil', 'Escopeta', 'Ametralladora', 'Ametralladora', 'Ametralladora', 'Rifle', 'Rifle', 'Rifle', 'Lanzacohetes', 'Lanzacohetes', 'Lanzamisiles', 'Pistola', 'Pistola', 'Pistola'];
const IDS = ['rifle', 'rifle_pesado', 'rifle_corto', 'smg', 'smg_escopeta', 'lmg', 'lmg_ligera', 'lmg_pesada', 'sniper', 'sniper_semi', 'sniper_pesado', 'launcher', 'launcher_ligero', 'launcher_guiado', 'pistol', 'pistol_pesada', 'pistol_auto'];
const VEH = ['tanque', 'explorador', 'nave', 'avion', 'mg', 'aa', 'obus'];

/** El escudo hexagonal con un dibujo adentro. */
export const escudo = (lleno, linea, dibujo) => `<svg viewBox="0 0 42 42" aria-hidden="true"><path fill="${lleno}" d="M21 3 36 12v18L21 39 6 30V12z" opacity=".25"/><g fill="none" stroke="${linea}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${dibujo}</g></svg>`;

export function derivar(base, F) {
  const { luz, armas, vehiculos, nombres, trato, dibujo, tinte, radio, ...resto } = F, hex = parseInt(F.color.slice(1), 16);
  const piezas = Object.fromEntries(Object.entries(base.piezas).map(([k, P]) => [k, { ...P, luz }]));
  return {
    ...base, hex, rgb: [hex >> 16, (hex >> 8) & 255, hex & 255], prefiere: null,
    piezas, luzArmas: luz, soldado: { ...base.soldado, luz, tono: [1, 1, 1] }, aire: { luz },
    ...(resto.piezas ? {} : { piel: base.id, tinte }),
    icono: escudo(F.hud, F.claro, dibujo),
    nombre: (i) => trato + (nombres ? nombres[i % nombres.length] : String(1040 + i * 37).slice(-4)),
    armas: Object.fromEntries(IDS.map((k, i) => [k, FAMILIA[i] + ' ' + armas[i]])),
    vehiculos: Object.fromEntries(VEH.map((k, i) => [k, vehiculos[i]])),
    radio: { ...base.radio, ...radio }, ...resto,
  };
}

/** Suma refuerzos en plena batalla. Dentro de la fortaleza no hay a quién llamar. */
export const refuerza = (war, t, n) => { if (!war.sab && !war.over && war.tickets[t] > 0) war.tickets[t] = Math.max(1, war.tickets[t] + n); };
export const mio = (war, t) => (war.me.team === t ? 'Nuestra' : 'Su');
