# Cuentas de papel para el cierre: la plata LIBRE (para etapas y guerra) segun hasta cuantos obreros se crece. NO es el juego. Base: ../tramposo/libre.py, con las reglas corregidas.
M=(3,5,8,10,15,20)
ET=lambda s:1 if s<331 else 2 if s<801 else 3 if s<1263 else 4   # horas de etapa de la comun, para lo que depende de la etapa
def carg(d,v=6.,c=4.,k=6): p=k*(d/100)**2; return p/(d/v+c)*60
def com(tope,ob=6,caja=660,cob=50,cupo=12,viv=(80,8),r0=24,r1=31,td=161,dep=120,ex=None,fuera=0,cada=25,techo=None,bocas=1,costo=None,etcup=None):
    cash=caja;o=ob;H=0;dep_ok=False;tb=0;ve=0;out=[];gasto=0;j=0
    for s in range(1,1201):
        r=r1 if dep_ok else r0;w=max(0,o-fuera);ing=min(w,24+H)*r/60+(.5 if s>240 else 0)+(.5 if s>360 else 0)+(ex(s,w,r) if ex else 0);cash+=ing;j+=ing
        if not dep_ok and s>=td and cash>=dep: cash-=dep;dep_ok=True
        tp=min(tope,techo(s)) if techo else tope
        if o<tp and o+3>cupo and ve==0 and cash>=viv[0]: cash-=viv[0];ve=22
        if ve:
            ve-=1
            if ve==0: cupo+=viv[1]
        if w>=24+H and cash>=50: cash-=50;H+=3
        if o<min(cupo,tp) and cash>=cob: tb+=bocas
        if tb>=cada and cash>=cob and o<min(cupo,tp): cash-=cob;o+=1;tb-=cada
        if s//60 in M and s%60==0: out.append((o,round(cash),round(j)))
    return out
def hsn(tope,d,caja=600,c0=2,c1=90,porp=5,puertos=1):
    cash=caja;o=4;c=c0;cupo=12;tb=0;ve=0;out=[];g=carg(d);j=0
    for s in range(1,1201):
        ob=min(8,o);ing=(ob*(24 if s<170 else 31)+(min(c,porp*puertos)*g if s>d/6 else 0))/60;cash+=ing;j+=ing;n=ob+c
        if n<tope and n+3>cupo and ve==0 and cash>=80: cash-=80;ve=22
        if ve:
            ve-=1
            if ve==0: cupo+=8
        if n<min(cupo,tope): tb+=1
        if tb>=30 and n<min(cupo,tope):
            if c<porp*puertos and cash>=c1: cash-=c1;c+=1;tb=0
            elif o<8 and cash>=50: cash-=50;o+=1;tb=0
        if s//60 in M and s%60==0: out.append((o+c,round(cash),round(j)))
    return out
def zjp(tope,paga=320,sube=40,cierra=560,manual=8):
    cash=130.;o=6;cupo=12;H=0;dep_ok=False;debe=0;n=0;ve=0;out=[];j=0;esp=0;hist=[]
    for s in range(1,1201):
        r=31 if dep_ok else 24;ing=min(o,24+H)*r/60+(.5 if s>240 else 0)+(.5 if s>360 else 0);cash+=ing;j+=ing;esp=max(0,esp-1)
        if debe and cash>=debe: cash-=debe;debe=0;esp=manual
        if not debe and not esp and s>=5 and o+4<=min(cupo,tope): o+=4;debe=min(cierra,paga+sube*n);n+=1;hist.append(f'{s//60}:{s%60:02d}')
        if o<tope and o+4>cupo and ve==0 and cash>=80: cash-=80;ve=22
        if ve:
            ve-=1
            if ve==0: cupo+=8
        if not dep_ok and s>=161 and not debe and cash>=120: cash-=120;dep_ok=True
        if o>24+H and cash>=50: cash-=50;H+=3
        if s//60 in M and s%60==0: out.append((o,round(cash),round(j)))
    if tope==26: print('   pedidos',hist)
    return out
def apf(tope,caja=500,base=180,sube=50,n0=3):
    cash=caja;o=6;cupo=6*n0;tb=0;n=n0;out=[];hist=[];ob=0;j=0;pu=0
    for s in range(1,1201):
        ing=max(0,o-(2 if ob else 0)-(1 if s>150 and pu<4 else 0))*(24 if s<100 else 30)/60+pu*.5;cash+=ing;j+=ing
        if s in (185,235,290,350): pu+=1;o+=2
        if ob:
            ob-=1
            if ob==0: n+=1;cupo+=6;hist.append((f'{s//60}:{s%60:02d}',n))
        if not ob and s>60 and n<12 and cash>=base+sube*(n-n0): cash-=base+sube*(n-n0);ob=35
        if o<min(cupo,tope) and cash>=50: tb+=1.6
        if tb>=25 and cash>=50 and o<min(cupo,tope): cash-=50;o+=1;tb-=25
        if s//60 in M and s%60==0: out.append((o,round(cash),round(j)))
    if tope==24: print('   aldeas:',hist)
    return out
def pr(n,f,L):
    for t in L: print(n.ljust(34),f'tope {t:2d}',' | '.join(f'{m:2d}:00 {a:2d} {b:5d} ({c})' for m,(a,b,c) in zip(M,f(t))))
print('                                            hora  gente  libre (juntado)')
pr('comun',com,(20,24,30))
# EFE: dos en la cuadrilla, plantin de 30 cada 60 s hasta 14, y desde el 4o crecido el talador rinde como el trigal pero repone 30 cada 400
pr('EFE 2 en la cuadrilla, repone 30',lambda t:com(t,fuera=2,ex=lambda s,o,r:-(30/60 if s<900 else 0)-.5*o*r/60*.075),(24,28))
pr('EFE 1 en la cuadrilla, brota gratis',lambda t:com(t,fuera=1,ex=lambda s,o,r:-(30/60 if s<900 else 0)),(24,28))
pr('EFE 2 en la cuadrilla, brota gratis',lambda t:com(t,fuera=2,ex=lambda s,o,r:-(30/60 if s<900 else 0)),(24,28))
pr('EFE idem hasta 7:00, despues 0',lambda t:com(t,fuera=1,ex=lambda s,o,r:-(30/60 if s<420 else 10/60)),(26,))
# ASC: el limite por etapa. Centro 10, Datacenter 6 (tope 1/3/4/6), dos pueblos de 3
T=(1,3,4,6)
def asc(t,mil=0): return com(t,caja=560,cob=43,cupo=10,viv=(120,6),techo=lambda s:10+6*T[ET(s)-1]+(3 if s>240 else 0)+(3 if s>360 else 0)-(5 if 300<s<600 else 9 if s>=600 else 0))
pr('ASC 5 y 9 prendidos en tropa',asc,(24,40))
print('   prendidos en total:',{m:10+6*T[ET(m*60)-1]+(3 if m>4 else 0)+(3 if m>6 else 0) for m in (3,5,8,10,15,20,24)})
pr('FCU 4 ob, 800, +25 %',lambda t:com(t,ob=4,caja=800,cob=50,viv=(100,8),dep=150),(20,24))
pr('ZJP 320 +40 hasta 560',zjp,(22,26,30))
pr('NRE una legion acampada',lambda t:com(t,ob=5,caja=480,ex=lambda s,o,r:80/60 if s>50 else 0),(20,24))
pr('ZAL sin herramientas de mas',lambda t:com(t),(26,30))
for E1 in ((1.5,1.6,1.8,2.0),(1.4,1.4,1.5,1.6),(1.5,1.5,1.5,1.5),(1.4,1.5,1.6,1.7)): pr(f'NAS paseado {E1}',lambda t:com(t,ob=5,ex=lambda s,o,r:min(o,10)*r*(E1[ET(s)-1]-1)/60*.85),(20,24))
for r,c in ((36,48),(32,80),(31,80)): pr(f'SHD rinde {r}, arranque {c} h',lambda t:com(t,caja=660-c,r0=r,r1=r,td=9999),(24,))
pr('SHD 31, y 20 h por tramo cada 25 s',lambda t:com(t,caja=580,r0=31,r1=31,td=9999,ex=lambda s,o,r:-20/25 if s>120 else 0),(24,28))
pr('APF 60c 120h, +50',apf,(24,))
pr('APF 60c 150h, +70',lambda t:apf(t,base=210,sube=70),(24,))
for d in (149,240,272,404): pr(f'HSN {d} m, 5 por pueblo, 1 puerto',lambda t:hsn(t,d),(24,))
for p in (2,3): pr(f'HSN 272 m, {p} puertos',lambda t:hsn(t,272,puertos=p),(24,))
print('carguero por viaje y por minuto',{d:(round(6*(d/100)**2),round(carg(d))) for d in (149,240,272,404)})
