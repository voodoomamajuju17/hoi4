import buenosaires from './buenosaires.js';
import cusco from './cusco.js';
import nuevayork from './nuevayork.js';
import singapur from './singapur.js';
import tokio from './tokio.js';
import pekin from './pekin.js';
import lagos from './lagos.js';
import roma from './roma.js';
import berlin from './berlin.js';
import londres from './londres.js';
import losangeles from './losangeles.js';

/** Las capitales, una por facción, y Los Ángeles, que es de la Unión y cierra el modo carrera. Se pelean con el modo Toma de la capital (ver ../capital.js). */
export const CAPITALES = [buenosaires, cusco, nuevayork, singapur, tokio, pekin, lagos, roma, berlin, londres, losangeles];
/** Los modelos que hacen falta además de los de los dos bandos. */
export const modelosCapital = (id) => { const M = CAPITALES.find((m) => m.id === id); return M ? [...(M.capital === 'LAX' ? [] : [M.capital + '_monumento']), 'manzana_' + (M.horizonte ?? 'francesa')] : []; };
