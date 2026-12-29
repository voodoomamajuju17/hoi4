/**
 * ¿Se juega con los dedos? Entonces ningún texto habla de teclas ni del botón derecho, y la botonera es la de tocar (estilo.css, `.tactil`).
 * Se pregunta cada vez y no se guarda: al que le enchufa un mouse a la tableta le vuelve lo de siempre.
 */
export const conDedos = () => { const m = globalThis.matchMedia; return !!m && m('(pointer: coarse)').matches && !m('(any-pointer: fine)').matches; };
/** Lo mismo, dicho para cada uno. */
export const di = (mouse, dedos) => (conDedos() ? dedos : mouse);
