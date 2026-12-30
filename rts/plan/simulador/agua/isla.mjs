// ¿qué le pasa al juego de hoy si el agua corta el campo al medio? Estepa con una franja cerrada (paso 2) de x -30 a 30. Sólo lee el núcleo; no toca nada.
const R=new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { estepa } = await import(R+'/src/nucleo/mapa.js'); const { Partida } = await import(R+'/src/nucleo/partida.js'); await import(R+'/src/nucleo/estratega.js'); const { TIPOS, F } = await import(R+'/src/nucleo/datos.js');
const m0=estepa(1); const corte=process.argv[2]!=='no'; const m={...m0,paso:m0.paso.slice()};
if(corte) for(let k=0;k<m.paso.length;k++){const x=-m.medio+((k%m.n)+.5)*m.celda; if(Math.abs(x)<30)m.paso[k]=2;}
const P=new Partida({mapa:m,semilla:3,bandos:[{fac:'EFE'},{fac:'ASC'}],modo:'base'}); P.arranca(); P.computadora(0,{nivel:2}); P.computadora(1,{nivel:2});
const N=P.nav; console.log('zona mayor a pie/vehiculo',[...N.mayor],'tam',N.tam.map(t=>[...(t??[])].slice(0,6)).join(' | '),'zona de cada base',m.bases.map(b=>[0,1].map(c=>N.zona[c][N.celdaDe(b.x,b.z)])).join(' / '));
const av={}; const t0=performance.now(); const hasta=+(process.argv[3]??600);
while(P.t<hasta&&!P.fin&&performance.now()-t0<90000){P.paso(); for(const e of P.eventos) if(e.q==='aviso'||e.q==='sale'){const k=e.q+(e.clase??'')+(e.bando??''); av[k]=(av[k]??0)+1;} P.eventos.length=0;}
const cu=(b)=>{const q={};for(let a=0;a<P.cuantas[b];a++){const k=TIPOS[P.tipo[P.lista[b][a]]];q[k]=(q[k]??0)+1;}for(const e of P.edis[b]){const k=TIPOS[P.tipo[e]];q[k]=(q[k]??0)+1;}return JSON.stringify(q);};
console.log('t',P.t.toFixed(0),'fin',P.fin,'ms/paso',((performance.now()-t0)/(P.t*20)).toFixed(3)); for(const b of [0,1]){console.log('bando',b,cu(b),'recursos',JSON.stringify(P.eco[b].r,(k,v)=>typeof v==='number'?Math.round(v):v),'etapa',P.eco[b].et); let lado=0;for(let a=0;a<P.cuantas[b];a++){const i=P.lista[b][a];if(Math.sign(P.x[i])!==Math.sign(m.bases[b].x))lado++;}console.log('  del otro lado del agua:',lado);}
console.log(JSON.stringify(av));
