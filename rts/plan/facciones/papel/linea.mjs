// Cuenta de papel: por dónde se cruza el mapa y cuánto cuesta esquivar una aduana. Lee el mapa de verdad (grilla de paso), camina por la grilla. NO es el juego.
const D=new URL('../../../', import.meta.url).href + 'src/nucleo/';
const { estepa } = await import(D+'mapa.js');
const M=estepa(3); const n=210, C=3, MED=315; const c=(i)=>-MED+(i+.5)*C, ce=(v)=>Math.min(n-1,Math.max(0,Math.floor((v+MED)/C)));
const paso=M.paso; console.log(Object.keys(M).join(' '));
// anchos libres para vehiculos en la linea del medio
for (const X of [0,-40,40]) { let run=null,o=[]; for (let j=0;j<=n;j++){ const ok=j<n&&paso[j*n+ce(X)]===0; if(ok&&run===null)run=j; if(!ok&&run!==null){ if((j-run)*C>=9)o.push(`${c(run)|0}..${c(j-1)|0}`); run=null; } } console.log('x',X,'libre para vehiculos en z:',o.join('  ')); }
const PASOS={vado:[8,-240],salar:[0,-123],ruinas:[0,0],estacion:[0,129],nivel:[12,240]};
function dist(max,cerr,R,a,b){ const d=new Float64Array(n*n).fill(1e9); const cl=(x,z)=>Math.abs(x)<4&&cerr.some((p)=>{const q=PASOS[p][1];return (z>q-R||(p==='vado'))&&(z<q+R||(p==='nivel'));});
  const s=ce(a[1])*n+ce(a[0]), t=ce(b[1])*n+ce(b[0]); d[s]=0; const B=[[0,s]]; const push=(k,v)=>{B.push([k,v]);let i=B.length-1;while(i){const p=(i-1)>>1;if(B[p][0]<=B[i][0])break;[B[p],B[i]]=[B[i],B[p]];i=p;}}; const pop=()=>{const r=B[0],l=B.pop();if(B.length){B[0]=l;let i=0;for(;;){let m=i,a=2*i+1,b=a+1;if(a<B.length&&B[a][0]<B[m][0])m=a;if(b<B.length&&B[b][0]<B[m][0])m=b;if(m===i)break;[B[m],B[i]]=[B[i],B[m]];i=m;}}return r;};
  while(B.length){const [k,v]=pop(); if(k>d[v])continue; if(v===t)return k*C; const i=v%n,j=(v/n)|0; for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const I=i+di,J=j+dj; if(I<0||J<0||I>=n||J>=n)continue; const w=J*n+I; if(paso[w]>max||cl(c(I),c(J)))continue; const q=k+(di&&dj?1.414:1); if(q<d[w]){d[w]=q;push(q,w);}}} return 1e9;}
const A=[-215,0],B=[215,0];
for (const R of [65]) { console.log('--- radio',R); for (const cerr of [[],['salar'],['estacion'],['vado'],['ruinas'],['ruinas','salar'],['ruinas','estacion'],['salar','ruinas','estacion'],['salar','ruinas','estacion','nivel'],Object.keys(PASOS)]) console.log((cerr.join('+')||'nada').padEnd(40),'vehiculos',dist(0,cerr,R,A,B).toFixed(0),' a pie',dist(1,cerr,R,A,B).toFixed(0)); }
