// Nucleo de verdad: N en guardia (como se planta Roma, regla de la hoja) contra 6 iguales que avanzan. Sin fama ni escudo. Y con el escudo de dos tercios para los plantados.
const R=new URL('../../../', import.meta.url).href;
const { Partida } = await import(R+'src/nucleo/partida.js'); const { F, T } = await import(R+'src/nucleo/datos.js'); const { llano } = await import(R+'pruebas/campo.mjs');
const f=T.fus,a=T.at; for (const k in F) if (F[k] && F[k].length && k!=='contra' && k!=='arma') F[k][a]=F[k][f]; F.arma[a]=F.arma[f]; F.contra[a]=F.contra[f].slice(); for(const C of F.contra) C[a]=C[f];
const D0=F.dmg[f],M=llano(); let v0=0,G=[1,1];
const una=(na,nb,s,modo,esc=1,sep=2.3,g=G)=>{F.dmg[f]=D0;F.dmg[a]=D0*g[0];const P=new Partida({mapa:M,semilla:s}),A=[],B=[];for(let j=0;j<na;j++){A.push(P.crea(0,'fus',-40+P.azar.entre(-2,2),(j-na/2)*3,1.57));}for(let j=0;j<nb;j++){const i=P.crea(1,'at',20,(j-(nb-1)/2)*sep,-1.57);P.hp[i]=P.hpMax[i]=165/esc*g[1];B.push(i);}
 if(modo==='guardia')P.orden(1,{q:'guardia',ids:B});P.orden(0,{q:'avanzar',ids:A,x:20,z:0});let tb=0,ta=0;const v=(L)=>L.filter((i)=>P.vivo[i]).length;while(P.t<150&&v(A)&&v(B)){P.paso();for(const e of P.eventos)if(e.q==='tiro'){P.bando[e.de]?tb++:ta++;}P.eventos.length=0;if(P.n%60===0){const q=A.filter((i)=>P.vivo[i]&&!P.ord[i]&&P.blanco[i]<0);if(q.length)P.orden(0,{q:'avanzar',ids:q,x:20,z:0});}}return [v(A)&&!v(B)?1:0,ta,tb];};
const fila=(n,nb,modo,esc,L)=>console.log(n.padEnd(52),L.map((na)=>{let w=0,x=0,y=0;for(let s=1;s<=16;s++){const r=una(na,nb,s*5+1,modo,esc);w+=r[0];x+=r[1]/16;y+=r[2]/16;}return `atacan ${na}: ganan ${String(Math.round(w*100/16)).padStart(3)}% (tiros ${x.toFixed(0)}/${y.toFixed(0)})`;}).join('  '));
G=[1.2,1.15]; fila('Veterana 1,2 y 1,15 con escudo',6,'guardia',2/3,[8,9,10]);
G=[1.4,1.3]; fila('Famosa 1,4 y 1,3 con escudo',6,'guardia',2/3,[9,10,11,12]);
G=[1.3,1.25]; fila('Famosa 1,3 y 1,25 con escudo',6,'guardia',2/3,[9,10,11]);
