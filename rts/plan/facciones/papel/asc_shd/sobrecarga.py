# Papel: tropa a pie de la Comuna (A) contra la comun (B). Fuego concentrado, sin mapa. ef = parte del dano que llega (para que 8 contra 8 dure 30 a 60 s)
def pelea(A,B,cap,bono=.25,dur=20,ap=30,media=.5,usa=True,ef=.45,obr=0,t0=0,retira=0):
    a=A*165.;b=B*165.;t=0;dt=.1;d=9.5*ef
    while a>0 and b>0 and t<240:
        na=a/165;nb=b/165
        lit=min(na,cap)
        k=1.
        if usa and t0<=t<t0+dur: k=1+bono
        elif usa and t0+dur<=t<t0+dur+ap: lit=min(na,cap*media)
        tb=nb
        if retira and usa and t0<=t<t0+dur*retira: tb=0; lit=0   # B recula fuera de tiro parte de la sobrecarga
        b-=lit*d*k*dt; a-=tb*d*dt; t+=dt
    return (round(a/165,1),round(b/165,1),round(t))
def empata(A,cap,**k):
    lo=A*.3;hi=A*3
    for _ in range(40):
        m=(lo+hi)/2;r=pelea(A,m,cap,**k)
        if r[0]>r[1]: lo=m
        else: hi=m
    return round(m,2)
print('8 contra 8 sin nada', pelea(8,7.9,20,usa=False))
for A,cap in ((8,20),(12,28),(16,34),(20,34),(24,40)):
    print(f'{A} robots, lugar {cap}: sin sobrecarga empata con {empata(A,cap,usa=False)}', {f'+{int(b*100)}%':empata(A,cap,bono=b) for b in (0,.15,.25,.35,.5)}, 'si el otro recula toda la sobrecarga', empata(A,cap,bono=.25,retira=1.),'media', empata(A,cap,bono=.25,retira=.5))
print('duracion 24 vs 24 con sobrecarga', pelea(24,24,40), 'sin', pelea(24,23.9,40,usa=False))
for dur,ap in ((15,25),(20,30),(25,30),(20,20)): print(dur,ap,[empata(A,c,bono=.25,dur=dur,ap=ap) for A,c in ((8,20),(16,34),(24,40))])
print('--- +50 %, 20 s y apagon de 25 s')
for A,cap in ((8,20),(12,28),(16,34),(24,40),(34,52)):
    print(A,cap,'empata con',empata(A,cap,bono=.5,ap=25),'si el otro recula los 20 s',empata(A,cap,bono=.5,ap=25,retira=1.),'si recula la mitad',empata(A,cap,bono=.5,ap=25,retira=.5),'| le vuelan un Datacenter a los 5 s',empata(A,cap-6,usa=True,dur=0,ap=25,t0=5,bono=0),'dos',empata(A,cap-12,usa=True,dur=0,ap=25,t0=5,bono=0))
print('--- lo que cuesta el apagon en cosecha: lugares que faltan x 25 s')
for hora,cap,trop,r in (('5:00',19,5,31),('10:00',34,12,31),('15:00',40,16,38),('20:00',46,24,44)):
    ob=min(cap*1.5-trop,30); pren=min(ob,cap-trop); ap=min(ob,max(0,cap/2-trop)); print(hora,'obreros',ob,'prendidos en guerra',pren,'en apagon',ap,'pierde',round((pren-ap)*25*r/60),'gana mientras sobrecarga',round((ob-pren)*20*r/60))
