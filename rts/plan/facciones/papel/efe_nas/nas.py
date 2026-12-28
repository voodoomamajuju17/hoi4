import io,contextlib,sys;sys.path.insert(0,'.')
with contextlib.redirect_stdout(io.StringIO()):
    from cuentas import *
# luz: templos n(t), cada uno guarda 20; prendido gasta 1/s; apagado se llena entero en LL s; en el campo se apaga en 10
def duty(n,LL,piso=10): cap=20*n;on=cap-piso;off=on/(cap/LL);return on/(on+off),on,off
print('templos: parte del tiempo prendido, segundos prendido y juntando');
for LL in (30,40): print(LL,[(n,)+tuple(round(v,2) for v in duty(n,LL)) for n in (1,2,3,4,5)])
def templos(s,hs): return 1+sum(s>h for h in hs)
def nas(mult,LL,hs,tope,herr=False,desc=.9):
    return com(tope=tope,ob=5,ex=lambda s,w,r:min(w,10)*r*(mult-1)/60*duty(templos(s,hs),LL)[0]*desc,compras=[(h,90) for h in hs])
H1=(60,240,480,780)
for tope in (24,34):
  pr(f'comun {tope}, Herramientas pagadas aparte',com(tope=tope,herr=True))
  for LL in (30,40):
    for m in (1.5,1.6,1.7,1.8): pr(f'NAS x{m}, se llena en {LL} s, tope {tope}',nas(m,LL,H1,tope))
