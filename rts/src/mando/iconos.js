/** Íconos de 24 × 24 de trazo parejo, del color del texto que los rodea, y los escudos de los dos bandos. */
const D = {
  avanzar: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/><path d="M21 5v14"/>',
  mover: '<path d="M12 3v11M7 9.500l5 5 5-5"/><path d="M4 16.500c0 2.500 3.600 4 8 4s8-1.500 8-4"/>',
  parar: '<path d="M8.300 3.500h7.400l4.800 4.800v7.400l-4.800 4.800H8.300l-4.800-4.800V8.300z"/><path d="M9 9h6v6H9z"/>',
  guardia: '<path d="M12 3l7.500 2.800v5.400c0 4.600-3 7.900-7.500 9.800-4.500-1.900-7.500-5.200-7.500-9.800V5.800z"/><path d="M12 8v8M8.500 12h7"/>',
  dispersar: '<path d="M10 10L4 4M4 8V4h4M14 10l6-6M16 4h4v4M10 14l-6 6M4 16v4h4M14 14l6 6M20 16v4h-4"/>',
  todas: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="9" cy="10" r="1.700"/><circle cx="15" cy="10" r="1.700"/><circle cx="12" cy="15" r="1.700"/>',
  aviso: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17v.500"/>',
  ejercito: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  atacar: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>', sigue: '<path d="M7 4.500l12 7.500-12 7.500z"/>',
  sonido: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mudo: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  teclas: '<path d="M3 6.500h18v11H3z"/><path d="M6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14h8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  completa: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  perdida: '<path d="M5 5l14 14M19 5L5 19"/>',
  llega: '<path d="M4 12.500l5 5L20 6.500"/>', nohaypaso: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', galon: '<path d="M5 13l7-5 7 5M5 18l7-5 7 5"/>',
};
export const icono = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">${D[k] ?? ''}</svg>`;

const HEX = 'M21 3 36 12v18L21 39 6 30V12z';
export const ESCUDO = {
  EFE: `<svg class="escudo" viewBox="0 0 42 42" aria-hidden="true"><path fill="#24401c" stroke="#8fd05c" stroke-width="1.500" d="${HEX}"/><path fill="none" stroke="#a4dc72" stroke-width="2.600" stroke-linecap="round" d="M21 33V15M21 24l-7-6M21 28l8-7M21 17l-4-5M21 18l5-6M15 33h12"/></svg>`,
  ASC: `<svg class="escudo" viewBox="0 0 42 42" aria-hidden="true"><path fill="#4e1a18" stroke="#ff6a5f" stroke-width="1.500" d="${HEX}"/><circle cx="21" cy="21" r="7.500" fill="none" stroke="#fff" stroke-width="2.600"/><circle cx="21" cy="21" r="2.600" fill="#fff"/><path stroke="#fff" stroke-width="2.600" stroke-linecap="round" d="M21 13.500V8.500M21 33.500v-5M28.500 21h5M8.500 21h5"/></svg>`,
};
