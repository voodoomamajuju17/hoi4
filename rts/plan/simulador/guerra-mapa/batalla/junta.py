import json,sys,glob
R=[]
for f in ['r1.txt','u1.txt','x1.txt']:
    try: R+=[json.loads(l) for l in open(f) if l[0]=='{']
    except FileNotFoundError: pass
print(len(R),'partidas')
def tabla(nom,f,cortes):
    print(nom)
    for lo,hi in zip(cortes,cortes[1:]):
        n=w=0
        for r in R:
            for i in (0,1):
                v=f(r,i)
                if v is None or not(lo<=v<hi): continue
                n+=1; w+= r['gana']=='AB'[i]
        if n: print(f'   de {lo:.2f} a {hi:.2f}: gana {100*w/n:.0f} %  ({n})')
def ratio(m,j):
    def g(r,i):
        a=r['alos'].get(str(m)); 
        if not a: return None
        x,y=a[i][j],a[1-i][j]
        return x/(x+y) if x+y else None
    return g
for m in (0,5,10,15,20): tabla(f'parte de la tropa que tiene a los {m}:00',ratio(m,0),[0,.2,.35,.45,.55,.65,.8,1.01])
for m in (10,15,20): tabla(f'parte de lo juntado a los {m}:00',ratio(m,5),[0,.4,.45,.475,.5,.525,.55,.6,1.01])
tabla('pueblos a los 10:00',lambda r,i:r['alos']['10'][i][1] if '10' in r['alos'] else None,[0,1,2,3,4,5,6])
# duración según desventaja
import statistics as S
for lo,hi in ((.5,.55),(.55,.65),(.65,.8),(.8,1.01)):
    T=[r['t']/60 for r in R if (a:=r['alos'].get('10')) and lo<=max(a[0][0],a[1][0])/max(1,a[0][0]+a[1][0])<hi]
    if T: print(f'el de más tropa a los 10:00 tiene {lo:.2f}-{hi:.2f}: dura mediana {S.median(T):.1f} min, de {min(T):.1f} a {max(T):.1f} ({len(T)})')
