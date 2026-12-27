/** node pruebas/todas.mjs [nombre...] — corre todas (o las nombradas) de a una y termina con error si alguna falla. La de pantalla va aparte, porque necesita dist/ y tarda: ver pantalla.cjs. */
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { existsSync } from 'node:fs';
const quiero = process.argv.slice(2), L = ['repite', 'ordenes', 'cruce', 'contras', 'ritmo', 'ia', 'niveles', 'mapa', 'seleccion'].filter((k) => !quiero.length || quiero.includes(k)); let mal = 0;
for (const k of L) { const f = fileURLToPath(new URL(`./${k}.mjs`, import.meta.url)); if (!existsSync(f)) continue; const t = Date.now(); console.log(`\n${k}`); const r = spawnSync(process.execPath, ['--expose-gc', f], { stdio: 'inherit' }); if (r.status) mal++; console.log(`  (${((Date.now() - t) / 1000).toFixed(0)} s)`); }
console.log(mal ? `\n${mal} de ${L.length} con problemas` : '\nTodas bien'); process.exitCode = mal ? 1 : 0;
