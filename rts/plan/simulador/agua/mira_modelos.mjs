import fs from 'node:fs';
const R=new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { leer, MODELOS } = await import(R+'/tools/modelos/leer.mjs');
console.log('MODELOS', MODELOS);
for (const n of process.argv.slice(2)) { try {
  const M = leer(n), lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9];
  for (let i=0;i<M.P.length;i++){ const k=i%3; if(M.P[i]<lo[k])lo[k]=M.P[i]; if(M.P[i]>hi[k])hi[k]=M.P[i]; }
  console.log(n, 'tris', M.I.map(a=>a.length/3).join('/'), 'v', M.P.length/3, 'caja', lo.map(v=>v.toFixed(1)).join(','), hi.map(v=>v.toFixed(1)).join(','), 'tex', M.tex, 'clips', Object.keys(M.clips).join(','), 'huesos', M.huesos.length, M.huesos.map(h=>h.n).join(' ').slice(0,600));
} catch(e){ console.log(n, 'ERR', e.message); } }
