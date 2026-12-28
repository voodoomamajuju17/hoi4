// El nucleo de verdad (arenero, campo llano): 8 robots de la Comuna contra N soldados iguales. A mitad de la pelea sobrecarga: 20 s con +50 % de paso y de golpe.
// El otro: se queda / recula hasta que pasan los 20 s y vuelve. B es 'at' vestido de fusilero, para poder tocar el paso y el golpe de A solo.
const R=new URL('../../../', import.meta.url).href;
const { Partida } = await import(R+'src/nucleo/partida.js'); const { F, T } = await import(R+'src/nucleo/datos.js'); const { llano } = await import(R+'pruebas/campo.mjs');
const f=T.fus,a=T.at; for (const k in F) if (F[k] && F[k].length && k!=='contra' && k!=='arma') F[k][a]=F[k][f]; F.arma[a]=F.arma[f]; F.contra[a]=F.contra[f].slice(); for(const C of F.contra) C[a]=C[f];
const V=F.v[f],D=F.dmg[f],M=llano();
function una(na,nb,s,{sobre=1,paso=1.5,golpe=1.5,recula=0,media=0,dur=20,ap=25}={}){
  F.v[f]=V;F.dmg[f]=D; const P=new Partida({mapa:M,semilla:s}); const A=[],B=[];
  for(let j=0;j<na;j++)A.push(P.crea(0,'fus',-20+P.azar.entre(-2,2),(j-na/2)*3,1.57)); for(let j=0;j<nb;j++)B.push(P.crea(1,'at',20+P.azar.entre(-2,2),(j-nb/2)*3,-1.57));
  const viv=(L)=>L.filter((i)=>P.vivo[i]), med=(L)=>{const v=viv(L);let x=0,z=0;for(const i of v){x+=P.x[i]/v.length;z+=P.z[i]/v.length;}return{x,z};};
  const van=(b,L,o)=>{const ids=viv(L).filter((i)=>!P.ord[i]&&P.blanco[i]<0);if(ids.length&&viv(o).length)P.orden(b,{q:'avanzar',ids,...med(o)});};
  van(0,A,B);van(1,B,A); let t0=0,fase=0,huye=0;
  while(P.t<200&&viv(A).length&&viv(B).length){ P.paso(); if(!t0&&P.eventos.some((e)=>e.q==='tiro'))t0=P.t; P.eventos.length=0;
    if(t0&&sobre){ const q=P.t-t0;
      if(!fase&&q>=2){fase=1;F.v[f]=V*paso;F.dmg[f]=D*golpe;}
      if(fase===1&&recula&&q>=2+recula&&!huye){huye=1;const m=med(B);P.orden(1,{q:'mover',ids:viv(B),x:Math.min(280,m.x+110),z:m.z});}
      if(fase===1&&q>=2+dur){fase=2;F.v[f]=V;F.dmg[f]=media?D*media:D;if(huye){huye=2;P.orden(1,{q:'avanzar',ids:viv(B),...med(A)});}}
      if(fase===2&&q>=2+dur+ap){fase=3;F.dmg[f]=D;} }
    if(P.n%40===0){van(0,A,B);if(huye!==1)van(1,B,A);} }
  return viv(A).length&&!viv(B).length?1:0; }
const N=16, g=(na,nb,o)=>{let w=0;for(let s=1;s<=N;s++)w+=una(na,nb,s*7+3,o);return Math.round(100*w/N);};
const fila=(n,o)=>console.log(n.padEnd(66),[8,9,10,11,12].map((k)=>`contra ${k}: ${String(g(8,k,o)).padStart(3)}%`).join('  '));
fila('cierre: no apura, se duerme la mitad, el otro se queda',{paso:1,media:.5});
fila('cierre: no apura, se duerme la mitad, el otro recula',{recula:1,paso:1,media:.5});
