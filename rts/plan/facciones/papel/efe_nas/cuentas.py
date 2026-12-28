# Cuentas de papel para EFE (cubas que se comen el monte) y NAS (luz guardada). NO es el juego. Base: ../cierre/crecer.py
M=(3,5,8,10,15,20)
def et(s): return 1 if s<331 else 2 if s<801 else 3 if s<1263 else 4
def com(tope=24,ob=6,caja=660,cupo=12,r0=24,r1=31,td=161,dep=120,fuera=lambda s:0,ex=None,compras=(),montes=None,herr=False,techo=None):
    cash=caja;o=ob;H=0;dep_ok=False;tb=0;ve=0;out=[];j=0;metal=0;compras=list(compras);mt=montes
    est=dict(pie=4.,crece=[],comido=0.,plantados=0,ac=0.)
    for s in range(1,1201):
        r=r1 if dep_ok else r0
        if herr: r*=1+.15*((s>612)+(s>1050))
        f=fuera(s);w=max(0,min(o-f,24+H));ing=w*r/60+(.5 if s>240 else 0)+(.5 if s>360 else 0)+(ex(s,w,r) if ex else 0)
        if mt:
            g=mt(s); n=f                                   # gente plantando
            est['ac']+=g['rit'](n)/60*(1 if est['pie']+len(est['crece'])<30 else 0)
            while est['ac']>=1: est['ac']-=1;est['crece'].append(s+45);est['plantados']+=1;cash-=g['c'];
            q=len([t for t in est['crece'] if t<=s]);est['crece']=[t for t in est['crece'] if t>s];est['pie']+=q
            hm=w*g['parte'](s)*r/60;metal+=hm;est['comido']+=hm/g['da'];est['pie']-=hm/g['da']
            if est['pie']<0: ing-=hm;est['pie']=0
        cash+=ing;j+=ing
        if not dep_ok and s>=td and cash>=dep: cash-=dep;dep_ok=True
        for c in list(compras):
            if s>=c[0] and cash>=c[1]: cash-=c[1];compras.remove(c)
        if o<tope and o+3>cupo and ve==0 and cash>=80: cash-=80;ve=22
        if ve:
            ve-=1
            if ve==0: cupo+=8
        if w>=24+H and cash>=50: cash-=50;H+=3
        if o<min(cupo,tope) and cash>=50: tb+=1
        if tb>=25 and cash>=50 and o<min(cupo,tope): cash-=50;o+=1;tb-=25
        if s//60 in M and s%60==0: out.append((o,round(cash),round(j),round(est['pie'],1),round(est['comido'],1),est['plantados']))
    return out
def pr(n,L,m=False): print(n.ljust(46),' | '.join(f'{t:2d}:00 {a[0]:2d} {a[1]:5d} ({a[2]})'+(f' pie {a[3]} com {a[4]}' if m else '') for t,a in zip(M,L)))
pr('comun',com());pr('comun con Herramientas (sin pagarlas)',com(herr=True))
parte=lambda s:.45 if s<600 else .5
T=((300,120),(600,120),(840,120))
for t,tr in ((12,25),(20,25),(25,25)):
  for c in (20,30):
    for da in (200,250,300,400):
      rit=lambda n,t=t:0 if n==0 else 60/(t/(1+.5*(n-1))+5)
      pr(f'EFE planta en {t}s {c}c, monte {da}',com(td=10,fuera=lambda s:1 if s<360 else 2,montes=lambda s:dict(rit=rit,c=c,da=da,parte=parte),compras=T),True)
  print()
