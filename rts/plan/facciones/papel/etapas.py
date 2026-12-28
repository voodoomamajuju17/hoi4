# Con la mitad de lo que entra puesto en tropa desde 2:00: a que hora llega cada una a cada etapa. Papel, no juego.
def comun(parte=.5,tope=30,herr=True):
    cash=660.;o=6;cupo=12;H=0;ok=False;tb=0;ve=0;et=1;sube=0;L=[];ej=0
    for s in range(1,1801):
        r=31 if ok else 24;ing=min(o,24+H)*r/60+(.5 if s>240 else 0)+(.5 if s>360 else 0);a=ing*parte if s>120 else 0;cash+=ing-a;ej+=a
        if not ok and s>=161 and cash>=120: cash-=120;ok=True
        if o+3>cupo and o<tope and not ve and cash>=80: cash-=80;ve=22
        if ve:
            ve-=1
            if not ve: cupo+=8
        if o>=24+H and cash>=50: cash-=50;H+=3
        if o<min(tope,cupo) and cash>=50 and not sube: tb+=1
        if tb>=25: tb=0;cash-=50;o+=1
        if sube:
            sube-=1
            if not sube: et+=1;L.append(f'{s//60}:{s%60:02d}')
        elif et<4 and o>=(16,24,26)[et-1] and cash>=(350,1000,1600)[et-1]+100: cash-=(350,1000,1600)[et-1];sube=(40,60,90)[et-1]
    return L,round(ej)
def apf(parte=.5,tope=30,base=180,sube=50,bocas=1.6):
    cash=500.;o=6;n=3;tb=0;ob=0;L=[];ej=0;pu=0
    for s in range(1,1801):
        ing=max(0,o-(2 if ob else 0)-(1 if s>150 and pu<4 else 0))*(24 if s<100 else 30)/60+pu*.5;a=ing*parte if s>120 else 0;cash+=ing-a;ej+=a
        if s in (185,235,290,350): pu+=1;o+=2
        if ob:
            ob-=1
            if not ob:
                n+=1
                if n in (6,9,12): L.append(f'{s//60}:{s%60:02d}')
        elif n<12 and o>=(10,16,22)[(n-3)//3] and cash>=base+sube*(n-3): cash-=base+sube*(n-3);ob=35
        if o<min(6*n,tope) and cash>=50: tb+=bocas
        if tb>=25 and cash>=50: tb=0;cash-=50;o+=1
    return L,round(ej)
for p in (.4,.5,.6): print('comun',p,*comun(p))
for b,q in ((180,50),(180,60),(180,70),(210,60),(210,70),(210,80)):
    for p in (.4,.5,.6): print('APF',b,q,p,*apf(p,base=b,sube=q))
