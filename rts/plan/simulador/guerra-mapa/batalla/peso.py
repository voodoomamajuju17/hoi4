# cuánto pesa cada cosa: regresión logística de quién gana sobre la diferencia de arranque (A menos B). Sin término propio: los lados dan lo mismo.
import json,math,sys
import numpy as np
C=json.load(open('casos.json')); P={'fus':60,'at':100,'exp':140,'tan':600}
def v(L):
    e=L.get('edis',{}); return [sum(P.get(k,0)*n for k,n in L.get('tropa',{}).items())/440, e.get('cuartel',0), e.get('nido',0)/2, e.get('canon',0), e.get('deposito',0), L.get('obreros',0)/4, 1 if L.get('et',1)==2 else 0, 1 if L.get('et',1)==3 else 0]
N=['440 de tropa (chico)','Cuartel','2 Nidos','Cañón','Depósito','4 obreros','Villa','Ciudad']
R=[]
for f in ('r1.txt','u1.txt','x1.txt'):
    R+=[json.loads(l) for l in open(f) if l[0]=='{']
if len(sys.argv)>1: R=[r for r in R if r['tregua']==int(sys.argv[1])]
R=[r for r in R if json.dumps(C[r['caso']]['A'])!=json.dumps(C[r['caso']]['B']) and r['gana']!='-']
def ajusta(R,lam=.3):
    X=np.array([np.subtract(v(C[r['caso']]['A']),v(C[r['caso']]['B'])) for r in R],float); X[:,0]=np.sign(X[:,0])*np.abs(X[:,0])**.5; y=np.array([1. if r['gana']=='A' else 0. for r in R]); w=np.zeros(X.shape[1])
    for _ in range(60):
        p=1/(1+np.exp(-X@w)); g=X.T@(y-p)-lam*w; H=(X*(p*(1-p))[:,None]).T@X+lam*np.eye(len(w)); d=np.linalg.solve(H,g); w+=d
        if abs(d).max()<1e-8: break
    return w
w=ajusta(R); rng=np.random.default_rng(1); B=np.array([ajusta([R[i] for i in rng.integers(0,len(R),len(R))]) for _ in range(400)])
print(len(R),'partidas desparejas')
for n,a,lo,hi in zip(N,w,np.percentile(B,5,0),np.percentile(B,95,0)): print(f'  {n:22s} {a:5.2f}  (de {lo:.2f} a {hi:.2f})  solo, gana {100/(1+math.exp(-a)):.0f} %   vale {a/w[0]:.2f} chicos')
print('  tropa: el efecto va con la raíz: 1.000 =',round(w[0]*(1000/440)**.5,2),' 2.960 =',round(w[0]*(2960/440)**.5,2))
