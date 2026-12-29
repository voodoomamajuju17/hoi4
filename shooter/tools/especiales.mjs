// Arma los índices de las armas especiales con lo que haya en src/especiales/{formas,armas}. Uso: node tools/especiales.mjs
import { readdirSync, writeFileSync } from 'node:fs';
const D = new URL('../src/especiales/', import.meta.url).pathname, ids = (d) => readdirSync(D + d).filter((f) => /^[A-Z]{3}\.js$/.test(f)).map((f) => f.slice(0, 3)).sort();
const F = ids('formas'), A = ids('armas');
writeFileSync(D + 'formas/index.js', `// Generado por tools/especiales.mjs\n${F.map((k) => `import ${k} from './${k}.js';`).join('\n')}\n/** Dónde va cada pieza de cada arma especial y de cada dron. */\nexport const FORMAS = { ${F.join(', ')} };\n`);
writeFileSync(D + 'armas/index.js', `// Generado por tools/especiales.mjs\n${A.map((k) => `import ${k} from './${k}.js';`).join('\n')}\nimport { registra } from '../../audio/especiales.js';\n/** Las armas especiales, por facción. */\nexport const ESPECIAL = { ${A.join(', ')} };\nfor (const k in ESPECIAL) if (ESPECIAL[k].sonidos) registra(ESPECIAL[k].sonidos);\n`);
console.log('formas', F.join(' '), '| armas', A.join(' '));
