# Lo que cambio al cerrar la segunda version (parte 5). Papel, NO es el juego. Usa los modelos de crecer2.py.
import io,contextlib,os,sys
A=os.path.dirname(os.path.abspath(__file__)); t=open(os.path.join(A,'crecer2.py'),encoding='utf8').read()
with contextlib.redirect_stdout(io.StringIO()): exec(compile(t,os.path.join(A,'crecer2.py'),'exec'))
pr('comun',com(24))
pr('EFE dos cubas (segunda a las 5:00)',E['com'](td=10,fuera=lambda s:1 if s<360 else 2,montes=lambda s:dict(rit=rit,c=20,da=250,parte=lambda s:.45 if s<600 else .5),compras=((300,120),)))
pr('EFE tres cubas (5:00 y 9:00)',E['com'](td=10,fuera=lambda s:1 if s<360 else 2,montes=lambda s:dict(rit=rit,c=20,da=250,parte=lambda s:.45 if s<600 else .5),compras=((300,120),(540,120))))
for p in (.65,.75,.85): pr(f'SHD 27 a 33, Armonia {p} desde 4:15',S['shd'](27,33,255,parte=p)(24))
pr('SHD sin Armonia nunca',S['shd'](27,27,0)(24))
G={5:(436,293),10:(1591,990),15:(2781,1473),20:(5383,2491),30:(12188,3217)}; P=[(0,0)]+[(m,a-b) for m,(a,b) in G.items()]
def cuando(v):
    for (m0,a),(m1,b) in zip(P,P[1:]):
        if b>=v: q=m0+(m1-m0)*(v-a)/(b-a); return f'{int(q)}:{int(q%1*60):02d}'
for v in (500,1200): print('fama',v,'toda a una',cuando(v),'· repartida en tres',cuando(3*v))
print('FCU: comprar por valvula (vacio+300)',[200+150*n+300 for n in (0,1,2)],'contra contratar, rendir y comprar',[round(300*.6+300*.1*3+200+150*n) for n in (0,1,2)],'· los cinco, tres vacios y dos ajenos',sum(200+150*n for n in range(5))+600)
for h,c,tr in (('5:00',19,5),('10:00',34,12),('15:00',40,16)): print('ASC apagon',h,'obreros prendidos',c-tr,'se duerme la mitad',(c-tr)/2,'cuesta',round((c-tr)/2*28*25/60),'· tropa dormida',tr/2)
