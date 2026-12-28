# Cuentas de papel para ASC y SHD con las correcciones. NO es el juego.
import sys; sys.argv=['x']; exec(open('../crecer.py').read().split("def pr(")[0])
# --- SHD: sin armonia ra, con armonia rb desde ta; red creciendo 20 h cada 25 s desde 2:00
def shd(ra,rb,ta,arr=80,desde=120,moja=0,parte=1.0,ob=6):
    def f(t):
        cash=660-arr;o=ob;H=0;tb=0;ve=0;cupo=12;out=[];j=0
        for s in range(1,1201):
            arm = s>=ta and (s%100)<parte*100
            r=rb if arm else ra
            ing=min(o,24+H)*r/60+(.5 if s>240 else 0)+(.5 if s>360 else 0);j+=ing;cash+=ing-(20/25 if s>desde else 0)
            if moja and s>300 and s%240==0: cash-=moja
            if o<t and o+3>cupo and ve==0 and cash>=80: cash-=80;ve=22
            if ve:
                ve-=1
                if ve==0: cupo+=8
            if o>=24+H and cash>=50: cash-=50;H+=3
            if o<min(cupo,t) and cash>=50: tb+=1
            if tb>=25 and cash>=50 and o<min(cupo,t): cash-=50;o+=1;tb-=25
            if s//60 in M and s%60==0: out.append((o,round(cash),round(j)))
        return out
    return f
def sh(n,f): print(n.ljust(52),' | '.join(f'{m:2d}:00 {a:2d} {b:5d} ({c})' for m,(a,b,c) in zip(M,f(24))))
sh('comun',com)
sh('hoja de hoy: 31 fijo',shd(31,31,0))
for ra,rb in ((26,34),(27,34),(28,34),(28,33),(26,32)):
  for p in (1,.8,.6): sh(f'SHD {ra}->{rb} armonia desde 2:00, {int(p*100)} % del tiempo',shd(ra,rb,120,parte=p))
sh('SHD 27->34 80%, compuerta cada 4 min que cuesta 300',shd(27,34,120,parte=.8,moja=300))
