"""Busca superficies con la cara hacia adentro: por material y juego, compara la normal con el centro de cada parte."""
import pathlib, sys; sys.path.insert(0, str(pathlib.Path(__file__).parent))
import importlib, numpy as np, traceback, base
L=[]
v0=base.Obra.loft
def loft(self,S,m,**k):
    n=len(self.partes); r=v0(self,S,m,**k); f=sys._getframe(1); L.append((n,f.f_code.co_name,f.f_lineno)); return r
base.Obra.loft=loft
for n in sys.argv[1:]:
    L.clear(); o=importlib.import_module(n).construir(); vis={}
    for i,fn,ln in L:
        if i>=len(o.partes): continue
        p=o.partes[i]; v=np.array(p['v'],float); s=a=0
        c=v.mean(0)
        for q in p['f']:
            w=v[q]; N=sum(np.cross(w[j]-w[0],w[j+1]-w[0]) for j in range(1,len(w)-1)); s+=N@(w.mean(0)-c); a+=np.linalg.norm(N)*np.linalg.norm(w.mean(0)-c)
        k=(fn,ln,p['m']); vis.setdefault(k,[]).append(round(s/max(a,1e-9),2))
    print(n,{k:(len(x),min(x)) for k,x in vis.items() if min(x)<.05})
