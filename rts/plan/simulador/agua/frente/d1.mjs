import { cruce, costa, precio, n } from './duelos.mjs';
const B = ['esc', 'sub', 'cru'], V = 1600; console.log('precio', B.map((k) => `${k} ${precio(k)} (${n(k, V)})`).join(', '));
for (const a of B) console.log(a, B.map((b) => cruce(a, b, V).join('/')).join('   '));
console.log('nave contra', B.map((b) => `${b} ${cruce('nav', b, V).join('/')}`).join('  '));
console.log('uno a uno, segundos', B.map((a) => `${a} ${cruce({ [a]: 1 }, { [a]: 1 }, V)[1]}`).join('  '));
