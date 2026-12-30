const R=new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { estepa } = await import(R+'/src/nucleo/mapa.js'); const { Nav } = await import(R+'/src/nucleo/nav.js');
const med=(f,n)=>{const L=[];for(let i=0;i<n;i++){const t=performance.now();f();L.push(performance.now()-t);}L.sort((a,b)=>a-b);return L[n>>1].toFixed(1)+' ms (mediana de '+n+', min '+L[0].toFixed(1)+')';};
let m; console.log('estepa(1)',med(()=>{m=estepa(1);},7)); let N; console.log('new Nav',med(()=>{N=new Nav(m);},7));
const c=[0,0,0]; for(const v of m.paso)c[v]++; console.log('celdas paso 0/1/2',c, 'n',m.n,'celda',m.celda);
let lo=1e9,hi=-1e9; for(let x=-310;x<=310;x+=5)for(let z=-310;z<=310;z+=5){const y=m.alto(x,z);lo=Math.min(lo,y);hi=Math.max(hi,y);} console.log('alturas del campo',lo.toFixed(1),hi.toFixed(1),'base0',m.alto(m.bases[0].x,m.bases[0].z).toFixed(2));
const k0=N.celdaDe(m.bases[0].x,m.bases[0].z),k1=N.celdaDe(m.bases[1].x,m.bases[1].z);
console.log('mide base a base',med(()=>N.mide(1,k0,2000),9), N.medido(k1));
console.log('nav claves',Object.keys(N).map(k=>{const v=N[k];const b=v?.byteLength??(Array.isArray(v)?v.reduce((s,q)=>s+(q?.byteLength??0),0):0);return k+(b?':'+b:'');}).join(' '));
