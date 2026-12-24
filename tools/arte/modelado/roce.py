"""Un misil en vuelo no puede atravesar el propio barco: distancia de cada misil a los vértices fijos de su camino."""
import pathlib, sys; sys.path.insert(0, str(pathlib.Path(__file__).parent))
import importlib, numpy as np
for n in sys.argv[1:]:
    m=importlib.import_module(n)
    if not hasattr(m,'SAL'): continue
    o=m.construir(); P=[]
    for p in o.partes:
        if p['juego'] in ('misil','llama'): continue
        v=np.c_[p['v'],np.ones(len(p['v']))]
        T=np.array([[q[0],q[i],q[i+1]] for q in p['f'] for i in range(1,len(q)-1)]); w=np.r_[v,v[T].mean(1),(v[T[:,0]]+v[T[:,1]])/2,(v[T[:,1]]+v[T[:,2]])/2]
        for M,_ in o.copias[p['juego']]: P.append((w@M.T)[:,:3])
    P=np.concatenate(P)
    for it in m.SAL.lista:
        c=np.array(it[1],float); mal=[]
        for f in range(it[4]+7,it[4]+m.SAL.vuelo-2):
            d=np.array(m.pose('attack',f)['misil_'+it[0]][1])+c
            k=np.linalg.norm(P-d,axis=1).min()
            if k<.45: mal.append((f-it[4],np.round(d,1).tolist(),round(k,2)))
        if mal: print(n,it[0],mal[:3],len(mal))
print('fin')
