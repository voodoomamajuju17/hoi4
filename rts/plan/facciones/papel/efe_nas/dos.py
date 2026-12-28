import sys;sys.path.insert(0,'.')
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from cuentas import *
print('--- EFE: con la gente de la partida de verdad (36 obreros, Herramientas)')
T=((300,120),(600,120),(840,120))
def cub(s): return 1+(s>300)+(s>600)+(s>840)
for da in (200,250,300,400):
  for nom,f in (('uno solo planta',lambda s:1),('uno, dos desde 6:00',lambda s:1 if s<360 else 2),('uno, tres desde 12:00',lambda s:1 if s<360 else 2 if s<720 else 3),('nadie planta',lambda s:0)):
    rit=lambda n:0 if n==0 else 60/(25/(1+.5*(n-1))+5)
    pr(f'monte {da}, {nom}',com(tope=36,herr=True,td=10,fuera=f,montes=lambda s:dict(rit=rit,c=20,da=da,parte=parte),compras=T),True)
print('--- comun misma gente');pr('comun 36',com(tope=36,herr=True))
