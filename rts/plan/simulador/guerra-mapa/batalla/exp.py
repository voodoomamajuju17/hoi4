import json,math,re
import numpy as np
src=open('peso.py').read().split("w=ajusta(R); rng")[0]
for e in (.4,.5,.6,.7,.85,1.0):
    ns={}; import sys; sys.argv=['x']; exec(src.replace('**.7','**%s'%e),ns)
    R,v,C=ns['R'],ns['v'],ns['C']; w=ns['ajusta'](R)
    X=np.array([np.subtract(v(C[r['caso']]['A']),v(C[r['caso']]['B'])) for r in R],float); X[:,0]=np.sign(X[:,0])*np.abs(X[:,0])**e; y=np.array([1. if r['gana']=='A' else 0. for r in R]); p=1/(1+np.exp(-X@w)); print(e,'pérdida',round(-np.mean(y*np.log(p)+(1-y)*np.log(1-p)),4))
    if e in(.5,.7):
        G={}
        for r,q in zip(R,p): G.setdefault(r['caso'],[[],q])[0].append(r['gana']=='A')
        print('   '+' · '.join(f"{k} {100*sum(a)/len(a):.0f}/{100*q:.0f}" for k,(a,q) in G.items()))
