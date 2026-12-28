# Parte 5 de FACCIONES_2.md: cuanto junta cada una con las reglas nuevas, creciendo sin pelear. Papel, NO es el juego.
# Usa los modelos de crecer.py (cierre), efe_nas/cuentas.py y nas.py, asc_shd/cuentas.py, con los numeros de la segunda version.
import io, contextlib, os, sys
A = os.path.dirname(os.path.abspath(__file__))
def carga(ruta, corta=None):
    os.chdir(os.path.dirname(os.path.join(A, ruta))); g = {'__name__': 'x'}; t = open(os.path.join(A, ruta), encoding='utf8').read()
    if corta: t = t.split(corta)[0]
    sys.path.insert(0, os.getcwd())
    with contextlib.redirect_stdout(io.StringIO()): exec(t, g)
    return g
C = carga('crecer.py'); E = carga('efe_nas/cuentas.py'); N = carga('efe_nas/nas.py'); S = carga('asc_shd/cuentas.py', "sh('comun',com)")
M = (3, 5, 8, 10, 15, 20)
def pr(n, L): print(n.ljust(50), ' | '.join(f'{m:2d}:00 {a[0]:2d} {a[1]:5d} ({a[2]})' + (f' pie {a[3]:.0f}' if len(a) > 3 and 'EFE' in n else '') for m, a in zip(M, L)))
com = C['com']
pr('comun', com(24))
T = ((300, 120), (600, 120), (840, 120)); rit = lambda n: 0 if n == 0 else 60 / (25 / (1 + .5 * (n - 1)) + 5)
pr('EFE uno planta, dos desde 6:00, monte 250', E['com'](td=10, fuera=lambda s: 1 if s < 360 else 2, montes=lambda s: dict(rit=rit, c=20, da=250, parte=lambda s: .45 if s < 600 else .5), compras=T))
pr('EFE con 2 plantadores del pueblo desde 6:00', E['com'](td=10, fuera=lambda s: 1, montes=lambda s: dict(rit=(lambda n: rit(3)) if s >= 360 else rit, c=20, da=250, parte=lambda s: .45 if s < 600 else .5), compras=T))
pr('ASC', C['asc'](24)); pr('FCU', com(24, ob=4, caja=800, viv=(100, 8), dep=150))
with contextlib.redirect_stdout(io.StringIO()): z = C['zjp'](26); a = C['apf'](24, base=210, sube=70)
pr('ZJP', z); pr('NRE una legion acampada', com(24, ob=5, caja=480, ex=lambda s, o, r: 80 / 60 if s > 50 else 0))
pr('NRE y una Colonia desde 11:00', com(24, ob=5, caja=480, ex=lambda s, o, r: (80 / 60 if s > 50 else 0) + (1 if s > 660 else 0)))
pr('ZAL sin maquinas', com(24))
class Fu:  # com() pide un numero: aca los que se suben van por hora, y se descuentan de los que juntan
    pass
def zal(sube, tope=24):
    return com(tope, ex=lambda s, w, r: -(min(w, 99) - max(0, w - sube(s))) * r / 60)
pr('ZAL un Terrier 1:35 (2 adentro)', zal(lambda s: 2 if s > 95 else 0))
pr('ZAL y tanques 7:00 y 9:00 (3 y 3), tope 30', zal(lambda s: (2 if s > 95 else 0) + (3 if s > 420 else 0) + (3 if s > 540 else 0), 30))
pr('comun tope 30', com(30))
pr('NAS x1,6, se llena en 40 s, templos 1 4 8 13', N['nas'](1.6, 40, (60, 240, 480, 780), 24))
pr('NAS solo el Centro', N['nas'](1.6, 40, (), 24))
pr('SHD 27 a 33, Armonia 75 % desde 2:15', S['shd'](27, 33, 135, parte=.75)(24)); pr('SHD sin Armonia nunca', S['shd'](27, 27, 0)(24))
pr('APF', a)
def carg(d, v=6., c=4., k=5.5): p = k * (d / 100) ** 2; return p / (d / v + c) * 60
def hsn(ds, tope=24, caja=600, c0=2, c1=90, porp=5):
    cash = caja; o = 4; c = c0; cupo = 12; tb = 0; ve = 0; out = []; j = 0
    for s in range(1, 1201):
        ob = min(8, o); fl = 0; q = c
        for d in ds: n = min(q, porp); q -= n; fl += n * (carg(d) if s > d / 6 else 0)
        ing = (ob * (24 if s < 170 else 31) + fl) / 60; cash += ing; j += ing; n = ob + c
        if n < tope and n + 3 > cupo and ve == 0 and cash >= 80: cash -= 80; ve = 22
        if ve:
            ve -= 1
            if ve == 0: cupo += 8
        if n < min(cupo, tope): tb += 1
        if tb >= 30 and n < min(cupo, tope):
            if c < porp * len(ds) and cash >= c1: cash -= c1; c += 1; tb = 0
            elif o < 8 and cash >= 50: cash -= 50; o += 1; tb = 0
        if s // 60 in M and s % 60 == 0: out.append((o + c, round(cash), round(j)))
    return out
for ds in ((272,), (240, 272), (272, 272), (272, 272, 240)): pr(f'HSN 5,5 rutas {ds}', hsn(ds))
print('flete 5,5 por punta y por minuto', {d: (round(5.5 * (d / 100) ** 2), round(carg(d))) for d in (149, 240, 272, 404)}, 'dos rutas llenas 240 y 272:', round(5 * (carg(240) + carg(272))), 'con 6:', round(5 * (carg(240, k=6) + carg(272, k=6))), 'las cinco:', round(5 * (2 * 0 + carg(149) + carg(240) + 2 * carg(272) + carg(404))))
print('peaje por minuto: tropa comprada (ECONOMIA.md) x 1,5 cruces x 10 %', {k: round((b - a) * .15 / m) for k, a, b, m in (('5 a 10', 452, 1663, 5), ('10 a 15', 1663, 2900, 5), ('15 a 20', 2900, 5207, 5), ('20 a 30', 5207, 11984, 10))})
