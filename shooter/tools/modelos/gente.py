"""Ropa, cabezas, bultos y armas de los pueblos sin gobierno. No hay uniforme: hay sobretodos heredados, turbantes, ponchos, chapa y remiendos.
Cada pueblo (zwe_atamanes.py, zwi_raj.py, zwm_neyed.py, zwb_amazonia.py, zan_sinley.py) elige de acá, con sus colores, y le suma lo suyo.
Las cuatro armas de los soldados son las mismas para todos: el mismo fierro viejo con el paño de cada uno (`pano`, `cinta`).
"""
import math
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto
from efe_infantes import interp, punto, suave, trapo, ribete, bolsillo, mira, TRONCO, CRANEO
from armas import octo, prisma
from nas_yanakuna import caja, torno, disco, lienzo, flecos, en_plano
import cuerpo as C
from cuerpo import ESC, corte, tramo, normal, FALDA, MUSLO, RODILLA, CANILLA, HOMBRO, CODO, BRAZO

tela = lambda c, c2=None, fi=None, **k: dict(c=c, c2=c2 or tuple(int(x * .82) for x in c), cm=k.pop("cm", .4), cu=.5, cb=k.pop("cb", .15), r=.93, me=0., g=.22, s=.92, ba=k.pop("ba", .1), fi=fi or tuple(min(255, int(x * 1.25 + 26)) for x in c), **k)
pinta = lambda c, r=.88, **k: dict(c=c, r=r, g=0., s=.7, ba=0., pin=True, **k)
MATS = {
    "cuero": dict(c=(96, 62, 40), c2=(76, 48, 31), cm=1., cu=.5, cb=.15, r=.62, me=0., g=.5, s=.95, ba=.2, fi=(158, 114, 78)),
    "cuero2": dict(c=(58, 40, 29), c2=(47, 32, 24), cm=.8, cu=.5, cb=.15, r=.6, me=0., g=.5, s=.95, ba=.15, fi=(118, 86, 62)),
    "correa": dict(c=(62, 42, 30), r=.7, me=0., g=.4, s=.8, ba=.05, fi=(126, 92, 66)),
    "hierro": dict(c=(62, 62, 61), c2=(48, 48, 49), cm=.6, cu=.5, cb=.15, r=.48, me=.6, g=.7, s=.9, ba=.05, fi=(146, 142, 134)),
    "oxido": dict(c=(112, 66, 42), c2=(78, 48, 36), cm=.35, cu=.5, cb=.12, r=.8, me=.25, g=.6, s=.95, ba=.05, fi=(168, 118, 84)),
    "acero": dict(c=(128, 128, 123), r=.34, me=.85, g=.5, s=.6, ba=0.),
    "grafito": dict(c=(44, 44, 44), r=.52, me=.45, g=.6, s=.7, ba=0., fi=(124, 121, 114)),
    "laton": dict(c=(186, 142, 66), c2=(160, 118, 52), cm=.6, cu=.5, cb=.2, r=.32, me=.9, g=.4, s=.7, ba=0., fi=(230, 194, 120)),
    "cobre": dict(c=(156, 88, 56), r=.36, me=.85, g=.5, s=.8, ba=0., fi=(212, 146, 108)),
    "madera": dict(c=(122, 74, 42), c2=(92, 53, 30), cm=.3, cu=.5, cb=.08, r=.5, me=0., g=.5, s=.95, ba=.05, fi=(180, 126, 82)),
    "goma": dict(c=(30, 29, 28), r=.86, me=0., g=.25, s=.8, ba=.3, fi=(66, 63, 59)),
    "lona": tela((108, 100, 74)), "venda": tela((146, 130, 100), ba=.2), "guante": dict(c=(82, 56, 38), c2=(66, 45, 31), cm=.8, cu=.5, cb=.15, r=.7, me=0., g=.4, s=.9, ba=.05, fi=(142, 104, 74)),
    "pano": tela((140, 40, 34)), "cinta": dict(c=(150, 146, 134), r=.6, me=0., g=.2, s=.7, ba=.04),
    "tez": dict(c=(176, 126, 98), r=.52, me=0., g=0., s=.35, ba=0.), "pelo": dict(c=(46, 34, 27), r=.94, me=0., g=.15, s=.7, ba=0., fi=(84, 64, 50)), "cano": dict(c=(132, 126, 118), r=.94, me=0., g=.15, s=.7, ba=0.),
    "vidrio": dict(c=(20, 28, 32), r=.07, me=.4, g=0., s=0., ba=0.), "celeste": dict(c=(52, 142, 158), r=.07, me=.45, g=0., s=0., ba=0.), "ambar": dict(c=(206, 118, 28), r=.08, me=.5, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 206, 128), r=.2, g=0., s=0., ba=0., em=1.), "brasa": dict(c=(255, 128, 44), r=.4, g=0., s=0., ba=0., em=.7),
    "k_blanco": pinta((222, 214, 194)), "k_rojo": pinta((158, 34, 30)), "k_negro": pinta((24, 22, 21)), "k_oro": pinta((206, 156, 62)), "k_amarillo": pinta((214, 164, 40)),
    "negro": dict(c=(12, 12, 12), r=.85, g=0., s=0., ba=0.),
}
MATS["bronce"] = dict(MATS["laton"], c=(128, 98, 58), c2=(104, 78, 46)); MATS["marca"] = dict(MATS["k_negro"]); MATS["insignia"] = dict(MATS["k_blanco"])


# -- formas ----------------------------------------------------------------------------------------------------
def faja(o, f, n, w, e, m, k=8):
    """Tela enrollada: tira de sección ovalada (2w de ancho, 2e de alto) que da una vuelta cerrada. f(t) -> (punto, normal), t de 0 a 1."""
    P = [tuple(V(q, float) for q in f(i / n)) for i in range(n)]; v = []
    for i in range(n):
        p, N = P[i]; T = P[(i + 1) % n][0] - P[i - 1][0]; T /= np.linalg.norm(T); N = N - T * np.dot(N, T); N /= np.linalg.norm(N); B = np.cross(T, N)
        for j in range(k): a = 2 * math.pi * j / k; v.append(p + B * w * math.cos(a) + N * e * math.sin(a))
    cerrar(o, v, [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)], m)


def vueltas(o, S, L, m, w=.015, e=.006, n=30, ex=2.1):
    """Vueltas de tela alrededor de una piel: L = (altura, desnivel, hacia qué ángulo cae, cuánto sobresale)."""
    for z, dz, g0, d in L:
        def f(t, z=z, dz=dz, g0=g0, d=d): g = 360 * t; h = z + dz * math.cos(math.radians(g - g0)); p = V(punto(S, h, g, d, ex)); q = V(punto(S, h, g, d + .01, ex)); return p, q - p + V([0, 0, .002])
        faja(o, f, n, w, e, m)


def parche(o, F, u, v, w, h, m, hilo="k_blanco", n=4):
    """Remiendo cosido sobre una superficie F(u, v, d)."""
    H = lienzo(o, lambda a, b, d: F(u + (a - .5) * w, v + (b - .5) * h, .0016 + d), m, 2, 2, .002)
    if hilo:
        for i in range(n):
            t = (i + .5) / n
            for A, B in (((t, -.06), (t, .08)), ((t, .92), (t, 1.06)), ((-.06, t), (.08, t)), ((.92, t), (1.06, t))): o.tubo([H(*A, .0004), H(*B, .0004)], .0011, hilo, 4)


def remaches(o, S, P, m="hierro", d=.006, r=.0044, h=.003, e=2.4): [o.bulon(punto(S, z, g, d, e), normal(g), m, r, h) for z, g in P]
def pua(o, p, d, L=.07, r=.013, m="acero"): p, d = V(p, float), V(d, float); d /= np.linalg.norm(d); t = np.cross(d, (.3, .2, 1)); t /= np.linalg.norm(t); b = np.cross(d, t); v = [p + r * (t * math.cos(a) + b * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]] + [p + d * L]; cerrar(o, v, [(i, (i + 1) % 8, 8) for i in range(8)] + [tuple(range(7, -1, -1))], m)


def traje(o, m, manga, pantalon):
    """Tronco, mangas y pantalón, cada uno de su tela."""
    o.en("tronco", "torso~"); trapo(o, TRONCO, m, 34, 2.5, .016, [(1.1, .003, .05), (1.4, .0015, .06)])
    o.en("cadera", "hips"); piel(o, [(.86, 0, 0, .05, .06), (.89, 0, 0, .1, .088), (.94, 0, 0, .142, .104), (1.0, 0, 0, .143, .105), (1.04, 0, 0, .134, .1)], pantalon, 30, 2.4)
    o.en("pernera", "pierna~R"); trapo(o, C.PIERNA, pantalon, 24, 2.2, .015, [(.21, .002, .04), (.5, .0034, .06), (.88, .0028, .07), (.6, .002, .05)])
    o.en("manga", "brazo~R"); trapo(o, BRAZO, manga, 22, 2.2, .014, [(1.14, .0034, .055), (.94, .002, .04), (1.3, .0024, .06)], fase=1.)


# -- ropa --------------------------------------------------------------------------------------------------------
PETO = [(z, x, y + .002, a + .003, b + .005) for z, x, y, a, b in (corte(TRONCO, z) for z in (1.06, 1.1, 1.15, 1.2, 1.25, 1.31, 1.37, 1.415, 1.448))]
SOBRE = [(z, x, y, a + .008, b + .01) for z, x, y, a, b in PETO]


def abrigo(o, m, borde, botones="laton", abre=0, solapa=None, g=.0095):
    """Cuerpo del sobretodo: espalda y dos hojas; cruzado con dos filas de botones, o abierto `abre` grados a cada lado del frente."""
    o.en("pecho", "chest"); cascara(o, PETO, m, 90 + max(abre, 2), 450 - max(abre, 2), g, 46, 2.5, labio=.003); F = lambda u, v, d: punto(PETO, 1.066 + .36 * v, 450 - 360 * u, g + d, 2.5)
    if not abre:
        H = lienzo(o, lambda u, v, d: punto(PETO, 1.062 + .368 * v, 90 - (34 + 10 * v) * (.5 - u) - 6, g + .003 + d, 2.5), m, 6, 12, .005)
        for i in range(5): [o.bulon(H(a, .06 + i * .19, 0), (0, 1, 0), botones, .0072, .0036) for a in (.12, .88)]
    else:
        for s in (1, -1): o.tubo([punto(PETO, z, 90 - s * abre, g * .8, 2.5) for z in np.linspace(1.06, 1.44, 9)], .004, borde, 6)
    if solapa:
        for s in (1, -1): lienzo(o, lambda u, v, d, s=s: punto(PETO, 1.27 + .17 * v, 90 - s * (max(abre, 5) + (4 + 22 * v ** .8) * (u if s > 0 else 1 - u)), g + .005 + d, 2.5), solapa, 3, 7, .005)
    ribete(o, PETO, 1.064, 92 + abre, 448 - abre, .0038, borde, g * .7, 2.5, 40); return F


def cuello(o, m, alto=.05, g=.012):
    """Cuello levantado."""
    o.en("cuello", "chest"); S = [(1.44, 0, .0, .118, .098), (1.47, 0, .002, .1, .092), (1.47 + alto, 0, .0, .088, .088)]; cascara(o, S, m, 118, 422, g, 28, 2.2, labio=.004)


def faldones(o, m, borde, z0=.62, a=(4, 87), p=(273, 362), roto=0., g=.006, dibujo=None):
    """Los cuatro faldones de un sobretodo, túnica o poncho: van sobre los huesos del capote. roto: cuánto sube y baja el ruedo."""
    F = [(z, x, y, c + .009, b + .013) for z, x, y, c, b in FALDA]
    for juego, hueso, (g0, g1), k in (("faldon_a", "faR~", a, 1), ("faldon_p", "fpR~", p, 2)):
        o.en(juego, hueso); ru = lambda u, k=k: z0 + roto * (.5 + .5 * math.sin(u * 23 + k * 2)) * (.4 + .6 * abs(math.sin(u * 9 + k)))
        G = lambda u, v, d, g0=g0, g1=g1, k=k: punto(F, ru(u) + (1.03 - ru(u)) * v, g0 + (g1 - g0) * u, .003 * math.sin(v * 6 + u * 3 + k) + .004 * math.sin(u * 17 + k) * (1 - v) + d, 2.5); H = lienzo(o, G, m, 14, 9, g)
        if borde: o.tubo([G(u, 0, 0) for u in np.linspace(0, 1, 19)], .0036, borde, 5)
        if borde: q = 1 if k == 1 else 0; o.tubo([G(q, v, 0) for v in np.linspace(0, 1, 10)], .0036, borde, 5)
        if dibujo: dibujo(o, H, k)


def chaleco(o, m, borde, z0=1.09, z1=1.4, g=.013, frente=True, sisa=26):
    """Chaleco de lona acolchada sobre la ropa; devuelve su superficie."""
    o.en("chaleco", "chest"); T = [(z, x, y, a, b) for z, x, y, a, b in SOBRE if z0 <= z <= z1 + .02]; T = [corte(SOBRE, z0)] + [t for t in T if t[0] > z0 + .01 and t[0] < z1 - .01] + [corte(SOBRE, z1)]
    for a0, a1 in ((sisa, 180 - sisa), (180 + sisa, 360 - sisa)): cascara(o, T, m, a0, a1, g, 20, 2.5, labio=.004); [ribete(o, T, z, a0 + 1, a1 - 1, .003, borde, g * .9, 2.5, 18) for z in (z0 + .003, z1 - .003)]
    for a0, a1 in ((-sisa, sisa), (180 - sisa, 180 + sisa)): [cascara(o, tramo(SOBRE, z - .012, z + .012), "correa", a0 - 4, a1 + 4, g * .6, 6, 2.5, labio=.002) for z in (z0 + .05, z0 + .14)]
    for s in (1, -1): o.tubo(suave([punto(SOBRE, z1 - .01, 90 - s * 34, g, 2.5), (s * .108, .07, 1.478), (s * .112, .0, 1.496), (s * .108, -.066, 1.476), punto(SOBRE, z1 - .01, 270 + s * 34, g, 2.5)], 4), .013, borde, 6)
    return lambda u, v, d: punto(SOBRE, z0 + (z1 - z0) * v, 180 - sisa - (180 - 2 * sisa) * u, g + d, 2.5)


def lamelar(o, m, hilo, filas=8, z0=1.09, z1=1.38, a=(20, 160), n=13, atras=True, g=.012):
    """Peto de escamas cosidas en hileras, cada una montada sobre la de abajo."""
    o.en("lamelar", "chest")
    for a0, a1 in (a, (a[0] + 180, a[1] + 180))[:2 if atras else 1]:
        for j in range(filas):
            z = z0 + (z1 - z0) * j / filas; h = (z1 - z0) / filas; q = (a1 - a0) / n
            for i in range(n):
                b = a0 + q * (i + (j % 2) * .25); S = [corte(SOBRE, z - h * .18), corte(SOBRE, z + h * .5), corte(SOBRE, z + h)]; S = [(t[0], t[1], t[2], t[3] + e, t[4] + e) for t, e in zip(S, (.007, .005, .0))]; cascara(o, S, m, b + q * .04, b + q * .96, g * .45, 2, 2.5, labio=.0018)
        for j in range(filas): ribete(o, SOBRE, z0 + (z1 - z0) * (j + .86) / filas, a0, a1, .0016, hilo, g * .8, 2.5, 22)


def bandolera(o, m, bala="laton", punta="cobre", lado=1, z=(1.43, 1.13), n=12, d=.022):
    """Correa cruzada con cartuchos, del hombro a la cadera."""
    o.en("bandolera", "chest"); N = V([.66, .75]); w = .046; s = 1 if lado > 0 else -1; A = lambda g: g if s > 0 else 180 - g
    def banda(z0, z1, g0, g1, k):
        f = lambda u, v, e: punto(SOBRE, z0 + (z1 - z0) * u + N[1] * w * (v - .5), A(g0 + (g1 - g0) * u + k * math.degrees(N[0] * w * (v - .5) / .155)), d - .004 * abs(2 * u - 1) ** 2 + e, 2.5); H = lienzo(o, lambda u, v, e: f(v if s > 0 else v, u if s > 0 else 1 - u, e), m, 2, 16, .005); return f
    F = banda(z[0], z[1], 48, 150, 1); banda(z[1], z[0], 208, 312, -1); o.tubo(suave([punto(SOBRE, 1.43, A(46), d - .004, 2.5), (s * .118, .088, 1.49), (s * .12, .02, 1.508), (s * .112, -.06, 1.492), punto(SOBRE, 1.43, A(314), d - .004, 2.5)], 5), .0125, m, 6)
    if bala:
        for i in range(n): u = .08 + i * .86 / n; a, b = V(F(u, .12, .0072)), V(F(u, .82, .0072)); o.tubo([a, a + (b - a) * .72], .0062, bala, 8); o.tubo([a + (b - a) * .72, b, b + (b - a) * .1], .0042, punta, 7); o.tubo([F(u - .031, .5, .0045), a + (b - a) * .5 + V([0, .0068, 0]), F(u + .031, .5, .0045)], .0024, "correa", 4)
    return F


def panuelo(o, m, punta=True, atras=False):
    """Pañuelo al cuello con nudo y puntas."""
    o.en("panuelo", "chest"); trapo(o, [(1.44, 0, .0, .128, .11), (1.464, 0, .002, .124, .112), (1.49, 0, .004, .104, .1), (1.516, 0, .006, .084, .087), (1.546, 0, .004, .068, .071)], m, 30, 2.2, .009, [(1.47, .007, .03), (1.515, .006, .025)])
    if punta:
        piel(o, [(1.444, .0, .112, .008, .008), (1.458, 0, .117, .017, .014), (1.472, 0, .112, .008, .008)], m, 14, 2.2)
        for s in (1, -1): lienzo(o, lambda u, v, d, s=s: V([s * (.004 + (.03 + .014 * (u if s > 0 else 1 - u)) * (1 - v) * 1.1) + (u - .5) * .028 * (1.2 - v), .13 - .01 * (1 - v) + .004 * math.sin(v * 6) + d, 1.455 - .085 * (1 - v)]), m, 3, 5, .004)
    if atras: lienzo(o, lambda u, v, d: punto(SOBRE, 1.462 - .15 * (1 - v), 270 + (u - .5) * 92 * (.12 + .88 * v), .0135 + .006 * v + d, 2.5), m, 8, 6, .004)


def hombrera(o, m, borde="laton", capas=3, w=88, rem="laton", tapa=True, g=.006):
    """Hombro de chapas montadas, remachadas o con nervio."""
    H = HOMBRO; o.en("hombro", "uaR"); Z = ((1.352, 1.388, .009), (1.38, 1.42, .0125), (1.412, 1.462, .0155))[3 - capas:]
    for z0, z1, d in Z:
        L = [(z, a, b, c + d, e + d) for z, a, b, c, e in tramo(H, z0, (z0 + z1) / 2, z1)]; cascara(o, L, m, -w, w, g, 20, 2.4, labio=.0025)
        if borde: ribete(o, L, z0 + .002, -w, w, .003, borde, .005, 2.4, 18)
        if rem: [o.bulon(punto(L, z0 + .014, a, .006, 2.4), normal(a), rem, .0044, .003) for a in (-66, -22, 22, 66)]
    if tapa: piel(o, [(z, a, b, c + .017, d + .017) for z, a, b, c, d in tramo(H, 1.45, 1.476, 1.494)] + [(1.512, .15, 0, .014, .02)], m, 26, 2.4)
    cascara(o, tramo(H, 1.4, 1.42), "correa", 98, 262, .005, 14, 2.4)


def cintura(o, m="cuero2", hebilla="laton", bolsas=((146, "cuero"), (164, "cuero"), (32, "cuero")), faja_=None):
    """Cinto con portacargadores; `faja_`: una faja de tela enrollada abajo."""
    o.en("cinto", "hips"); B = C.cinto(o, m, .009)
    if faja_: S = [(1.0, 0, 0, .152, .114), (1.09, 0, 0, .146, .11)]; vueltas(o, S, [(1.062, .004, 30, .006), (1.078, .006, 150, .008), (1.094, .005, 260, .006)], faja_, .013, .008, 34, 2.5)
    if hebilla: o.caja((0, .1255, 1.031), (.058, .012, .046), hebilla, b=.006); o.caja((0, .132, 1.031), (.034, .004, .026), "hierro", b=.002)
    for g, q in bolsas: p = punto(B, 1.018, g, .007, 2.5); bolsillo(o, (p[0], p[1], .992), (.046, .034, .076), q, g - 90, "laton")
    return B


def cantimplora(o, x=-.075, m="hierro", funda="lona"): o.en("cinto", "hips"); o.cil((x, -.135, .985), .038, .1, funda, "z", 20, b=.012); tor(o, (x, -.135, 1.012), .0385, .003, "correa", "z", 20, 6); o.cil((x, -.135, 1.044), .013, .022, m, "z", 12, b=.003)
def riñonera(o, m="lona", x=.036): o.en("cinto", "hips"); bolsillo(o, (x, -.112, .99), (.1, .05, .09), m, 180, "laton")


def vendas(o, S, m, z0, z1, n, d=.005, lado=1):
    """Vendas en espiral sobre un tramo de brazo o pierna."""
    cascara(o, tramo(S, z0, (z0 + z1) / 2, z1), m, 0, 359.9, d, 24, 2.4, labio=.002); h = (z1 - z0) / n
    for i in range(n): z = z0 + h * (i + .5); A = np.linspace(0, 360, 23); o.malla([p for a in A for p in (punto(S, z - h * .5 + h * .4 * math.sin(math.radians(a) * lado + .7), a, d + .0045, 2.4), punto(S, z + h * .56 + h * .4 * math.sin(math.radians(a) * lado + .7), a, d + .0006, 2.4))], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(22)], m)


def rodillera(o, m="hierro", base="cuero2", rem="laton", canto=None):
    """Rodillera de tres chapas sobre cuero."""
    o.en("rodilla", "shR"); R = RODILLA; cascara(o, R, base, 18, 162, .009, 16, 2.4, labio=.003); L = [(z, a, b, c + .008, d + .009) for z, a, b, c, d in R]
    for z0, z1, w in ((.462, .5, 46), (.496, .55, 58), (.546, .584, 46)): cascara(o, [corte(L, z0), corte(L, (z0 + z1) / 2), corte(L, z1)], m, 90 - w, 90 + w, .006 if w < 50 else .009, 12, 2.4, labio=.002)
    if canto: [ribete(o, L, z, 33, 147, .0028, canto, .0085, 2.4, 14) for z in (.498, .548)]
    if rem: [o.bulon(punto(L, z, g, .0088 if z == .523 else .006, 2.4), normal(g), rem, .0046, .003) for z, G in ((.523, (40, 90, 140)), (.476, (52, 128)), (.57, (52, 128))) for g in G]
    for z in (.47, .572): cascara(o, tramo(R, z - .007, z + .007), "correa", 150, 390, .004, 18, 2.3)


def musleras(o, m="pantalon", tira=True):
    o.en("muslo", "thR"); bolsillo(o, (.184, .0, .735), (.1, .026, .115), m, -90, "laton")
    if tira: cascara(o, tramo(MUSLO, .638, .652), "correa", 0, 359.9, .0045, 26, 2.4)


def punos(o, m, z=(1.1, 1.14)): o.en("codo", "laR"); cascara(o, [(z[0], .2, 0, .047, .051), (z[1], .2, 0, .049, .053)], m, 0, 359.9, .008, 24, 2.3, labio=.003)


def guantelete(o, m="cuero", chapa=None, rem="laton"):
    """Manga de cuero con hebillas y, si hay, una chapa encima."""
    o.en("codo", "laR"); A = CODO; k = lambda z: .001 + .016 * max(0, z - .98); cascara(o, [(z, a, b, c + k(z), d + k(z)) for z, a, b, c, d in tramo(A, .915, .96, 1.0, 1.04, 1.08)], m, 0, 359.9, .0068, 26, 2.4, labio=.003)
    if chapa: L = [(z, a, b, c + .007, d + .007) for z, a, b, c, d in tramo(A, .94, .98, 1.02, 1.055)]; cascara(o, L, chapa, -48, 48, .005, 14, 2.4, labio=.002); [o.bulon(punto(L, z, g, .005, 2.4), normal(g), rem, .0042, .003) for z in (.95, 1.045) for g in (-36, 0, 36)]
    for z in (.952, 1.04): cascara(o, tramo(A, z - .006, z + .006), "correa", 50, 310, .0098, 20, 2.4); p = V(punto(A, z, 90, .0115, 2.4)); o.caja(p, (.018, .004, .017), rem, b=.0015)


def polaina(o, m, correas="correa", z1=.43):
    """Caña alta de cuero o lona, de la bota a la rodilla."""
    o.en("cana", "shR"); S = [(.13, .1, -.004, .054, .063), (.17, .1, -.002, .059, .069)] + CANILLA; cascara(o, tramo(S, .14, .2, .28, .36, z1), m, 0, 359.9, .007, 26, 2.4, labio=.003); [cascara(o, tramo(S, z - .008, z + .008), correas, 0, 359.9, .0105, 24, 2.4) for z in (.2, .3, z1 - .03)] if correas else None


def codera(o, m="cuero2"): o.en("codo", "laR"); torno(o, (.2, -.045, 1.135), [(.034, .014), (.037, .0), (.03, -.014), (.0005, -.024)], m, "y", 18)


def sable(o, lado="thL", L=.62, curva=.11, vaina="cuero2", puno="laton", x=-.21, incl=-24):
    """Sable envainado al costado."""
    s = np.sign(x); o.en("sable", lado); o.mover(mat(rot("x", incl), (x, .02, .93))); P = [V([0, curva * (t ** 2), -L * t]) for t in np.linspace(0, 1, 12)]
    for i in range(11): a, b = P[i], P[i + 1]; w = .019 - .0006 * i; cerrar(o, [(X, p[1] + y, p[2]) for p in (a, b + (b - a) * .04) for X, y in ((-.008, -w), (.008, -w), (.008, w), (-.008, w))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], vaina)
    for t in (0, 4, 10): o.caja(P[t] + V([0, 0, -.012]), (.021, .046, .02), puno, b=.004)
    o.tubo([(0, -.004, .01), (0, -.012, .07), (0, -.03, .118)], .0115, "cuero", 8); o.tubo([(0, .024, .008), (0, .046, .05), (0, .012, .112), (0, -.03, .12)], .0044, puno, 6); o.torno((0, -.032, .122), [(.0005, -.012), (.013, -.006), (.014, .004), (.0005, .012)], puno, "z", 12, tapas=False); o.caja((0, .006, .006), (.022, .07, .008), puno, b=.003); o.volver()


def machete(o, lado="thL", x=-.206, L=.42, vaina="cuero", mango_="madera"):
    o.en("machete", lado); o.mover(mat(rot("x", -9), (x, -.01, .9))); prisma(o, [(-.03, 0), (.03, 0), (.036, -L * .7), (.03, -L * .92), (-.012, -L), (-.03, -L * .8)], .018, vaina, .004); [o.caja((0, .002, -L * k), (.022, .074, .014), "correa", b=.002) for k in (.08, .5)]; prisma(o, [(-.02, 0), (.022, 0), (.02, .07), (.028, .12), (.0, .128), (-.022, .1)], .022, mango_, .004); [o.bulon((.011 * s, .0, z), (s, 0, 0), "laton", .004, .002) for z in (.03, .08) for s in (1, -1)]; o.volver()


# -- cabezas (origen en la nuca, z = 1,54) -----------------------------------------------------------------------
PELO = [(-.01, 0, -.03, .064, .072), (.03, 0, -.026, .07, .08), (.075, 0, -.018, .083, .096), (.112, 0, -.006, .087, .105)]
BOCHA = [(.09, 0, -.006, .09, .108), (.12, 0, -.008, .092, .111), (.155, 0, -.012, .084, .102), (.186, 0, -.016, .064, .078), (.204, 0, -.018, .038, .046), (.211, 0, -.018, .012, .015)]
def pelo(o, m="pelo"): piel(o, PELO, m, 26, 2.1); piel(o, BOCHA, m, 28, 2.1)
def barbijo(o, y=.012, m="correa"): [o.tubo(suave([(s * .092, y, .1), (s * .084, .034, .02), (s * .046, .07, -.032), (0, .08, -.038)], 4), .0048, m, 6) for s in (1, -1)]


def barba(o, m="pelo", larga=.0, bigote=True, w=.03):
    J = [corte(CRANEO, z) for z in (-.036, -.018, .004, .024, .044)]; cascara(o, [(z, x, y + .004, a, b) for z, x, y, a, b in J[:4]], m, 18, 162, .0075, 26, 2.2, labio=.004); [cascara(o, J[2:], m, *sorted((90 - s * 36, 90 - s * 82)), .005, 10, 2.2, labio=.003) for s in (1, -1)]
    if larga: piel(o, [(-.04 - larga, 0, .086, .008, .007), (-.03 - larga * .7, 0, .084, .026, .018), (-.03, 0, .074, .044, .032), (-.008, 0, .066, .032, .026)], m, 18, 2.2)
    if bigote: bigotes(o, m, w)


def bigotes(o, m="pelo", w=.03, r=.0052, cae=0.):
    for s in (1, -1): o.tubo(suave([(0, .1115, .052), (s * w * .5, .1105, .05), (s * w, .101, .044 - cae * .4), (s * w * 1.3, .094, .047 - cae)], 4), r, m, 7)


def turbante(o, m, m2=None, alto=0., cola=False, broche=None):
    """Turbante: cofia y vueltas de tela cruzadas; m2, la vuelta de otro color."""
    S = [(.084, 0, -.004, .092, .11), (.12, 0, -.006, .1, .118), (.165, 0, -.012, .098, .115), (.205 + alto, 0, -.018, .076, .09), (.23 + alto, 0, -.02, .044, .054), (.238 + alto, 0, -.02, .012, .015)]; piel(o, S, m, 34, 2.1)
    L = [(.1, .012, 90, .004), (.118, .02, 60, .008), (.118, .02, 120, .009), (.14, .026, 50, .009), (.142, .026, 130, .01), (.164, .03, 40, .008), (.166, .03, 140, .009), (.19, .026, 62, .006), (.194, .024, 118, .006)]
    vueltas(o, S, L, m, .0155, .0075)
    if m2: vueltas(o, S, [(.108, .016, 90, .013), (.152, .034, 128, .014)], m2, .008, .005)
    o.torno((0, -.02, .236 + alto), [(.0005, .012), (.016, .006), (.02, -.004), (.018, -.012)][::-1], m2 or m, "z", 16)
    if broche: p = punto(S, .142, 90, .014, 2.1); torno(o, (0, p[1], .142), [(.017, -.004), (.018, .002), (.01, .006), (.0005, .007)], broche, "y", 20); torno(o, (0, p[1] + .004, .142), [(.009, 0), (.006, .005), (.0005, .006)], "brasa" if broche == "laton" else "k_rojo", "y", 14)
    if cola: lienzo(o, lambda u, v, d: V([.05 + (u - .5) * (.05 + .03 * (1 - v)) + .012 * math.sin(v * 5), -.108 - .03 * (1 - v) - .008 * math.sin(u * 6 + v * 4) - d, .1 - .26 * (1 - v)]), m, 4, 8, .005)


def panuelo_cara(o, m, m2=None):
    """Pañuelo atado sobre la nariz, con la punta en el pecho."""
    S = [(-.07, 0, .03, .05, .066), (-.04, 0, .022, .068, .084), (-.01, 0, .014, .074, .092), (.03, 0, .01, .08, .102), (.066, 0, .006, .088, .111), (.076, 0, .004, .089, .109)]
    cascara(o, S, m, 4, 176, .006, 28, 2.15, labio=.003); q = lambda u, v, d: punto(S, .066 - .12 * v, 150 - 120 * u, .0062 + d, 2.15)
    for i in range(4): o.tubo([punto(S, .05 - i * .024, g, .0062 + .002 * math.sin(g * .2), 2.15) for g in range(20, 161, 10)], .0034, m, 5)
    cascara(o, [(.05, 0, -.004, .092, .108), (.078, 0, -.004, .094, .111)], m, 172, 368, .005, 20, 2.1); piel(o, [(.05, 0, -.118, .01, .008), (.064, 0, -.122, .018, .012), (.078, 0, -.118, .01, .008)], m, 12, 2.2); [o.tubo(suave([(s * .008, -.122, .062), (s * .03, -.132, .04), (s * .034, -.128, -.01)], 4), .008, m, 6) for s in (1, -1)]
    if m2:
        for i in range(7): [o.malla([q((i + .5) / 7 + a, .3 + j * .32 + b, .0006) for a, b in ((-.028, 0), (0, -.05), (.028, 0), (0, .05))], [(0, 1, 2, 3)], m2) for j in range(2)]


def antiojos(o, m="celeste", aro="laton", z=.09, r=.028, arriba=False, S=None):
    """Antiparras redondas; `arriba`: subidas a la frente, sobre lo que lleve puesto."""
    y, zz, tilt, c = (.128, .158, 14, .116) if arriba else (.1, z, 0, .098); d = .012 if arriba else 0
    cascara(o, [(zz - .012, 0, -.004, c - .016 + d, .115 + d), (zz + .012, 0, -.004, c - .016 + d, .116 + d)], "correa", 146, 394, .005, 28, 2.15)
    for s in (1, -1): o.mover(mat(rot("z", -s * 17) @ rot("x", tilt), (s * .036, y, zz))); o.torno((0, 0, 0), [(r * 1.18, -.026), (r * 1.22, .01), (r * 1.1, .02), (r, .02), (r * .98, .012)], "cuero2", "y", 24); torno(o, (0, .013, 0), [(r, 0), (r * .7, .006), (.0005, .0085)], m, "y", 22); tor(o, (0, .02, 0), r * 1.05, .003, aro, "y", 24, 6); o.volver()
    o.caja((0, y + .016, zz), (.018, .012, .012), aro, b=.003)


def mascara_gas(o, m="goma", filtro=1, lente_="ambar"):
    """Máscara de goma con dos lentes y filtro de lata."""
    M = [(-.046, 0, .026, .036, .052), (-.03, 0, .026, .058, .08), (.0, 0, .022, .072, .1), (.04, 0, .016, .083, .116), (.08, 0, .004, .09, .121), (.112, 0, -.004, .09, .115)]; cascara(o, M, m, 10, 170, .008, 30, 2.2, labio=.004)
    for s in (1, -1): o.mover(mat(rot("z", -s * 20), (s * .038, .103, .084))); torno(o, (0, 0, 0), [(.029, -.012), (.031, .006), (.027, .013), (.0245, .013)], "hierro", "y", 22); torno(o, (0, .008, 0), [(.0245, 0), (.016, .003), (.0005, .004)], lente_, "y", 18); o.volver()
    x = .052 * filtro; o.mover(mat(rot("z", -filtro * 34) @ rot("x", -14), (x, .088, -.002))); torno(o, (0, 0, 0), [(.018, -.014), (.02, .004), (.02, .014), (.031, .016), (.032, .056), (.028, .06), (.0005, .06)], "hierro", "y", 24); [tor(o, (0, y, 0), .0322, .002, "oxido", "y", 24, 5) for y in (.026, .036, .046)]; o.volver()
    torno(o, (0, .114, .012), [(.018, -.006), (.02, .006), (.014, .012), (.0005, .013)], "grafito", "y", 18); [o.tubo(suave([(s * .078, .05, z), (s * .094, .0, z + .012), (s * .07, -.08, z + .02), (0, -.112, z + .02)], 4), .005, "correa", 6) for s in (1, -1) for z in (.02, .09)]


def gorro_piel(o, m, copa=None, alto=.13, ancho=.0, orejas=False, base=.004, z0=.1):
    """Papaja o ushanka: cuero de oveja con la lana para afuera."""
    T = z0 + alto; trapo(o, [(z0 - .004, 0, -.004, .092, .112), (z0 + .006, 0, -.004, .104, .125), (z0 + .035, 0, -.006, .107 + ancho * .4, .128 + ancho * .4), (z0 + alto * .75, 0, -.012, .102 + ancho, .12 + ancho), (T, 0, -.016, .088 + ancho, .104 + ancho)], m, 44, 2.1, .0085, [(z0 + .02, .003, .02), (T, .004, .03)], base)
    piel(o, [(T - .006, 0, -.016, .082 + ancho, .098 + ancho), (T + .006, 0, -.016, .07 + ancho, .085 + ancho), (T + .014, 0, -.016, .04 + ancho, .05 + ancho), (T + .017, 0, -.016, .012, .016)], copa or m, 28, 2.1)
    if copa: [o.tubo([(math.cos(a) * r * (.08 + ancho), -.016 + math.sin(a) * r * (.096 + ancho), T + .0185 - .02 * abs(r) ** 2.6) for r in np.linspace(-1, 1, 13)], .0028, "k_oro", 5) for a in (.785, 2.356)]
    if orejas:
        for s in (1, -1): trapo(o, [(-.036, s * .078, .004, .014, .022), (-.02, s * .086, .002, .016, .036), (.03, s * .092, -.002, .016, .046), (.105, s * .099, -.004, .016, .05)], m, 18, 2.2, .009, [(.0, .003, .05)], base * .8)


def casco_obra(o, m, luz=True, franja=None):
    """Casco de obrero con nervios, ala y linterna de minero."""
    S = [(.096, 0, -.006, .098, .117), (.13, 0, -.007, .1, .119), (.165, 0, -.01, .093, .111), (.198, 0, -.014, .074, .089), (.219, 0, -.016, .046, .056), (.228, 0, -.016, .014, .018)]; piel(o, S, m, 38, 2.1); ribete(o, S, .1, 0, 360, .0055, m, .001, 2.1, 38)
    vis = lambda u, v, d: (lambda a: V([math.cos(a) * (.098 + .008 * v), -.004 + math.sin(a) * (.116 + .046 * v * math.sin(a)), .102 - .016 * v * math.sin(a) - d]))(math.radians(18 + 144 * u)); lienzo(o, vis, m, 20, 4, .005)
    for g in (62, 90, 118): o.tubo([punto(S, z, g, .0012, 2.1) for z in (.125, .15, .175, .198, .215)] + [punto(S, z, g + 180, .0012, 2.1) for z in (.215, .198, .175, .15, .125)], .0048, m, 6)
    if franja: cascara(o, tramo(S, .112, .13), franja, 24, 156, .0016, 20, 2.1, labio=.0004)
    if luz: torno(o, (0, .114, .15), [(.014, -.012), (.023, .0), (.026, .016), (.0265, .022), (.022, .022), (.012, .01)], "hierro", "y", 22); torno(o, (0, .114, .15), [(.0215, .019), (.012, .0225), (.0005, .0235)], "luz", "y", 20); o.tubo([punto(S, .15, g, .005, 2.1) for g in range(108, 256, 12)], .0034, "goma", 6)
    barbijo(o); return S


def kefia(o, m, m2, aro="k_negro", cara_=False, hombros=True):
    """Pañuelo de cabeza con el cordón doble, las caídas a los hombros y, si `cara_`, la vuelta que tapa la boca."""
    S = [(.09, 0, -.006, .097, .116), (.125, 0, -.008, .1, .119), (.165, 0, -.012, .094, .112), (.2, 0, -.016, .07, .085), (.217, 0, -.018, .04, .05), (.223, 0, -.018, .012, .015)]; piel(o, S, m, 34, 2.1)
    K = [(-.12, 0, -.026, .14, .11), (-.07, 0, -.022, .112, .1), (-.02, 0, -.016, .1, .1), (.04, 0, -.01, .098, .112), (.1, 0, -.006, .1, .119)]
    F = lambda u, v, d: punto(K, -.11 - .03 * math.cos((u - .5) * 6) * (1 - v) + (.21 + .03 * math.cos((u - .5) * 6) * (1 - v)) * v, 128 + 284 * u, .004 * math.sin(u * 34) * (1 - v) + .003 * math.sin(v * 9 + u * 12) + d, 2.1); H = lienzo(o, F, m, 40, 9, .0055)
    for i in range(18): u = (i + .5) / 18; o.tubo([H(u, v, .0004) for v in np.linspace(.03, .97, 7)], .0014, m2, 4)
    for v in (.1, .26, .42, .58, .74): o.tubo([H(u, v, .0004) for u in np.linspace(.01, .99, 36)], .0014, m2, 4)
    flecos(o, F, 34, .014, m2)
    if aro: [o.tubo([punto(S, z + .004 * math.sin(math.radians(g)), g, .004, 2.1) for g in range(0, 361, 10)], .0068, aro, 7) for z in (.128, .142)]
    if cara_: T = [(-.05, 0, .02, .066, .08), (-.02, 0, .014, .08, .096), (.02, 0, .008, .088, .108), (.05, 0, .004, .092, .113), (.066, 0, .0, .092, .112)]; trapo(o, T, m, 32, 2.15, .01, [(-.01, .005, .04), (.04, .004, .03)]); [o.tubo([punto(T, z, g, .0025, 2.15) for g in range(10, 171, 10)], .0013, m2, 4) for z in (-.03, -.005, .02, .045)]


def careta_chapa(o, m="hierro", canto="oxido", rayas=True, puas=0):
    """Careta de chapa soldada: ranura para los ojos, remaches y rejilla."""
    M = [(-.05, 0, .02, .05, .068), (-.02, 0, .014, .07, .092), (.03, 0, .006, .085, .111), (.074, 0, .0, .092, .119)]; N = [(.098, 0, -.002, .095, .121), (.13, 0, -.004, .098, .122), (.16, 0, -.008, .094, .116)]
    for S in (M, N): cascara(o, S, m, 22, 158, .008, 22, 2.3, labio=.002); ribete(o, S, S[0][0] + .002, 24, 156, .0036, canto, .006, 2.3, 18); ribete(o, S, S[-1][0] - .002, 24, 156, .0036, canto, .006, 2.3, 18)
    cascara(o, [(.072, 0, .0, .088, .113), (.1, 0, -.002, .09, .115)], "vidrio", 24, 156, .003, 22, 2.3); remaches(o, M, [(-.036, 56), (-.036, 124), (.055, 32), (.055, 148)], "laton", .009); remaches(o, N, [(.146, g) for g in (34, 62, 90, 118, 146)], "laton", .009)
    [o.caja((x, .124 - abs(x) * .3, z), (.008, .006, .012), "negro", b=.002) for x in (-.026, -.013, 0, .013, .026) for z in (-.004, .016)]
    if rayas: [cascara(o, [corte(N, .134), corte(N, .154)], "k_amarillo", g, g + 9, .0092, 3, 2.3, labio=.0003) for g in range(32, 146, 20)]
    for i in range(puas): g = 90 + (i - (puas - 1) / 2) * 24; p = punto(N, .156, g, .006, 2.3); pua(o, p, (p[0] * 1.2, p[1] * 1.0, .1), .055, .0105)
    [o.tubo(suave([(s * .09, .03, z), (s * .098, -.02, z), (s * .07, -.09, z), (0, -.116, z)], 4), .006, "correa", 6) for s in (1, -1) for z in (.04, .13)]


def sombrero(o, m, cinta="cuero2", ala=.085, copa=.1, dobla=.03, hundido=True):
    """Sombrero de ala: `dobla`, cuánto levantan los costados."""
    S = [(.1, 0, -.006, .094, .113), (.13, 0, -.008, .094, .113), (.1 + copa * .8, 0, -.012, .082, .1), (.1 + copa, 0, -.014, .064, .082), (.106 + copa, 0, -.014, .03, .044)]; piel(o, S, m, 34, 2.15); cascara(o, tramo(S, .104, .126), cinta, 0, 359.9, .0034, 34, 2.15, labio=.001)
    F = lambda u, v, d: (lambda a: V([math.cos(a) * (.092 + ala * v), -.006 + math.sin(a) * (.111 + ala * 1.05 * v), .106 + dobla * v * v * abs(math.cos(a)) ** 1.5 - .014 * v * v * abs(math.sin(a)) - d]))(2 * math.pi * u); lienzo(o, F, m, 44, 5, .0055); o.tubo([F(u, 1, 0) for u in np.linspace(0, 1, 45)], .0036, m, 6)
    if hundido: [piel(o, [(-.075, s * .03, .098 + copa, .016, .008), (0, s * .036, .106 + copa, .02, .012), (.055, s * .03, .1 + copa, .014, .008)], m, 12, 2.2, "y") for s in (1, -1)]


def capucha(o, m, piel_="lana", forro=None):
    """Capucha puesta, con el borde de piel."""
    S = [(-.09, 0, -.03, .11, .1), (-.03, 0, -.03, .104, .108), (.05, 0, -.022, .108, .118), (.13, 0, -.016, .106, .122), (.19, 0, -.02, .082, .104), (.222, 0, -.026, .046, .066)]; cascara(o, S, m, 132, 408, .008, 32, 2.1, labio=.003); piel(o, [(.186, 0, -.02, .088, .108), (.216, 0, -.024, .056, .076), (.232, 0, -.028, .02, .03)], m, 28, 2.1)
    P = [punto(S, z, 131, .01, 2.1) for z in np.linspace(-.085, .18, 10)]; Q = P + [(-.05, .066, .212), (0, .076, .222), (.05, .066, .212)] + [(-p[0], p[1], p[2]) for p in P[::-1]]; K = suave(Q, 3); [o.tubo([V(p) + V([.004 * math.sin(i * 2.1 + k), .008 * math.cos(i * 1.7 + k), .004 * math.sin(i * 1.3 + k * 2)]) for i, p in enumerate(K)], .011, piel_, 6) for k in (0, 2.4)]


def orejeras(o, m="k_amarillo"):
    for s in (1, -1): torno(o, (s * .094, -.004, .07), [(.0005, s * .03), (.026, s * .028), (.034, s * .018), (.035, s * .004), (.03, 0)], m, "x", 22); tor(o, (s * .098, -.004, .07), .031, .007, "goma", "x", 20, 8); o.tubo([(s * .112, -.004, .1), (s * .112, -.004, .15)], .004, "acero", 6)


# -- espaldas (origen: y = -0,15, z = 1,36) ------------------------------------------------------------------------
def mochila(o, W=.115, h0=-.17, h1=.1, p=.055, m="lona", tapa=True):
    S = [(h0, 0, -p - .006, W * .9, p * .82), (h0 + .02, 0, -p - .006, W, p), (h1 - .03, 0, -p - .006, W, p), (h1, 0, -p - .006, W * .86, p * .78)]; piel(o, S, m, 26, 3.8)
    if tapa: cascara(o, tramo(S, h1 - .1, h1 - .05, h1 - .004), "cuero", 188, 352, .007, 20, 3.8); [(o.caja((s * W * .45, -2 * p - .01, h1 - .11), (.02, .008, .14), "correa", b=.002), o.caja((s * W * .45, -2 * p - .015, h1 - .1), (.026, .006, .02), "laton", b=.002)) for s in (1, -1)]
    return S


def rollo(o, c, L, r, m, m2=None, eje="x"):
    """Manta enrollada con dos correas."""
    x, y, z = c; o.cil(c, r, L, m, "x", 24, b=.012)
    for s in (1, -1): tor(o, (x + s * L * .3, y, z), r + .002, .0055, "correa", "x", 24, 6); [tor(o, (x + s * L * .5, y, z), r * k, .0034, m2 or m, "x", 18, 6) for k in (.76, .46, .2)]
    if m2: [tor(o, (x + L * k, y, z), r + .0004, .0032, m2, "x", 24, 5) for k in (-.14, -.08, .08, .14)]


def cohetes(o, L, m="lona", cono="hierro", h=.36):
    """Granadas de lanzacohetes en su bolsa. L: (x, y, z)."""
    for x, y, z in L: o.cil((x, y, z - .05), .018, h, "madera", "z", 14, b=.003); torno(o, (x, y, z + .1), [(.018, -.02), (.03, .02), (.041, .06), (.041, .085), (.026, .14), (.009, .185), (.0005, .19)], cono, "z", 22); tor(o, (x, y, z + .173), .0415, .0028, "k_amarillo", "z", 22, 6); [caja(o, (x, y, z - .21), (.06, .003, .05), "hierro", r=rot("z", 45 + 90 * k)) for k in (0, 1)]


def caja_balas(o, c, d=(.2, .09, .15), m="hierro", txt="k_amarillo"): x, y, z = c; o.caja(c, d, m, b=.008); [o.caja((x, y, z + s * d[2] * .32), (d[0] + .006, d[1] + .006, .012), "oxido", b=.002) for s in (1, -1)]; o.caja((x, y - d[1] / 2 - .001, z), (d[0] * .56, .002, d[2] * .24), txt)


def radio(o, c, m="hierro", antena=.62):
    x, y, z = c; o.caja(c, (.19, .08, .24), m, b=.01); [o.torno((x + a, y - .04, z + b), [(.016, .002), (.016, -.008), (.011, -.012), (.0005, -.012)], "grafito", "y", 16) for a, b in ((-.05, .07), (.0, .07), (.05, .07))]; torno(o, (x, y - .038, z - .03), [(.045, .004), (.045, -.004), (.0005, -.004)], "negro", "y", 22); [o.caja((x, y - .044, z - .03 + i * .014), (.074 - abs(i) * .012, .003, .004), "acero") for i in range(-2, 3)]; o.tubo([(x + .08, y, z + .1), (x + .082, y - .004, z + .3), (x + .09, y - .02, z + antena)], .0036, "grafito", 6); o.caja((x + .07, y - .043, z + .106), (.012, .004, .008), "brasa")


def bidon(o, c, m="oxido", r=.062, L=.26, aro="hierro"): x, y, z = c; o.cil(c, r, L, m, "z", 24, b=.012); [tor(o, (x, y, z + k * L), r + .001, .0045, aro, "z", 24, 6) for k in (-.3, 0, .3)]; o.cil((x + r * .4, y, z + L / 2 + .012), .014, .024, "laton", "z", 14, b=.003)
def antorcha(o, x, y, z0, z1, m="madera"): o.cil((x, y, (z0 + z1) / 2), .0105, z1 - z0, m, "z", 10)


def bandera(o, x, y, z0, z1, m, w=.2, h=.26, dibujo=None):
    """Banderín en su caña, para que se lo vea de lejos."""
    antorcha(o, x, y, z0, z1); pua(o, (x, y, z1 - .004), (0, 0, 1), .05, .009, "laton"); F = lambda u, v, d: V([x - .008 - w * u * (1 - .28 * (1 - v) * u), y - .02 * math.sin(u * 5 + v * 2) - d, z1 - .03 - h * (1 - v) - .05 * u]); H = lienzo(o, F, m, 9, 9, .004); o.tubo([F(0, v, 0) for v in np.linspace(0, 1, 6)], .005, "correa", 5)
    if dibujo: dibujo(o, H); dibujo(o, lambda u, v, d: F(u, v, -.002 - d))


def neumatico(o, c, R=.14, r=.042, llanta="oxido", eje="y"):
    """Cubierta con dibujo y llanta."""
    c = V(c, float); tor(o, c, R, r, "goma", eje, 34, 10)
    for i in range(24): a = 2 * math.pi * i / 24; o.caja((0, 0, 0), (.014, r * 1.5, .02), "goma", r=rot("y", -math.degrees(a) + 90) if eje == "y" else None, t=c + V([math.cos(a) * (R + r * .94), 0, math.sin(a) * (R + r * .94)]))
    if llanta: torno(o, c, [(R - r * .7, -r * .5), (R * .4, -r * .2), (.02, -r * .5), (.0005, -r * .52)], llanta, eje, 24); [o.bulon(c + V([math.cos(a) * R * .3, -r * .42, math.sin(a) * R * .3]), (0, -1, 0), "acero", .008, .006) for a in np.linspace(0, 2 * math.pi, 6)[:-1]]


def panel(o, c, w, h, inc=0., marco_="hierro", nu=3, nv=3):
    """Panel solar que mira hacia atrás y arriba."""
    o.mover(mat(rot("x", inc), c)); o.caja((0, 0, 0), (w, .014, h), marco_, b=.003); q = en_plano((0, -.0078, 0), (1, 0, 0), (0, 0, 1), w * .94, h * .94)
    for i in range(nu):
        for j in range(nv): u, v = (i + .05) / nu, (j + .05) / nv; a, b = .9 / nu, .9 / nv; o.malla([q(u, v, 0), q(u + a, v, 0), q(u + a, v + b, 0), q(u, v + b, 0)], [(0, 1, 2, 3)], "solar"); [o.malla([q(u + a * k - .004, v, .0004), q(u + a * k + .004, v, .0004), q(u + a * k + .004, v + b, .0004), q(u + a * k - .004, v + b, .0004)], [(0, 1, 2, 3)], "celda") for k in (.33, .66)]
    o.volver()


def poncho(o, m, borde, z0=1.12, punta=.2, vuelo=.05, dibujo=None):
    """Poncho encerado: dos paños del cuello para abajo, abiertos a los costados para sacar los brazos."""
    o.en("poncho", "chest"); T = [(z0, 0, .004, .178 + vuelo, .13 + vuelo), (1.24, 0, .008, .186 + vuelo * .7, .136 + vuelo * .6), (1.35, 0, .008, .19 + vuelo * .3, .134 + vuelo * .3), (1.42, 0, .0, .176, .118), (1.465, 0, -.004, .134, .1), (1.485, 0, -.006, .1, .084)]
    ola = lambda u, v, k: .016 + (.013 * math.sin(u * 17 + k * 2 + v * 1.4) + .007 * math.sin(u * 37 + k + v * 3)) * (1 - v) ** 1.2 + .004 * math.sin(v * 15 + 9 * abs(u - .5))
    for k, (a0, a1) in enumerate(((22, 158), (202, 338))):
        F = lambda u, v, d, a0=a0, a1=a1, k=k: (lambda z: punto(T, z, a0 + (a1 - a0) * u, ola(u, v, k) + d, 2.3) if z >= z0 else tuple(V(punto(T, z0, a0 + (a1 - a0) * u, ola(u, v, k) + d, 2.3)) - V([0, (.02 if k == 0 else -.01) * (z0 - z) / punta, z0 - z])))(1.485 - (1.485 - z0 + (punta * (1 - abs(2 * u - 1) ** 1.3) + .012 * math.sin(u * 29 + k))) * (1 - v))
        H = lienzo(o, F, m, 38, 16, .006); o.tubo([F(u, 0, 0) for u in np.linspace(0, 1, 39)], .0045, borde, 6); [o.tubo([F(u, v, 0) for v in np.linspace(0, 1, 14)], .0042, borde, 6) for u in (0, 1)]
        if dibujo: dibujo(o, H, k)
    trapo(o, [(1.462, 0, -.002, .118, .1), (1.49, 0, .0, .1, .094), (1.525, 0, .002, .086, .088)], m, 28, 2.2, .01, [(1.49, .006, .03)])
    o.en("hombro", "uaR"); H = [(z, a, b, c + .012, d + .012) for z, a, b, c, d in tramo(HOMBRO, 1.31, 1.36, 1.4, 1.44, 1.47, 1.492)]; trapo(o, [(1.27, .212, 0, .088, .104)] + H, m, 26, 2.3, .013, [(1.3, .006, .05), (1.42, .003, .04)]); ribete(o, [(1.27, .212, 0, .088, .104), (1.3, .211, 0, .084, .1)], 1.272, 0, 360, .0045, borde, .001, 2.3, 26)


def hojas(o, F, L, ms=("hoja", "hoja2")):
    """Hojas anchas sobre una superficie: L = (u, v, giro, largo)."""
    for i, (u, v, a, h) in enumerate(L):
        p = V(F(u, v, .006)); nn = V(F(u, v, .02)) - p; nn /= np.linalg.norm(nn); U = V([0, 0, -1.]) - nn * np.dot(V([0, 0, -1.]), nn); U /= np.linalg.norm(U); W = np.cross(nn, U); d = U * math.cos(a) + W * math.sin(a); t = np.cross(nn, d); w = h * .3
        G = lambda x, y, e: p + d * h * y + t * w * x * (math.sin(math.pi * min(1, y * .92 + .08)) ** .7) + nn * (.012 + .03 * math.sin(y * 2.6) - .012 * abs(x) + e); lienzo(o, lambda q, r, e: G(2 * q - 1, r, e), ms[i % len(ms)], 4, 6, .0024); o.tubo([G(0, y, .0018) for y in np.linspace(0, 1, 6)], .0016, "hoja3", 4)


# -- armas (origen en el hueso del arma, caño hacia +Y) ------------------------------------------------------------
def mango(o, y=-.03, m="madera", z=-.012):
    o.mover(mat(None, (0, 0, z + .03))); o.mover(mat(rot("x", 15), (0, y, -.03))); piel(o, [(-.105, 0, 0, .0165, .024), (-.09, 0, 0, .0175, .0235), (-.04, 0, 0, .0155, .0205), (0, 0, 0, .0145, .021)], m, 14, 2.8); o.volver(); o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .078, -.075), (0, y + .083, -.035)], .004, "hierro", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero"); o.volver()
def atado(o, y0, y1, z, a, b, m="pano", n=5, punta=True):
    """Tira de paño enrollada, con las puntas sueltas."""
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; piel(o, [(y - (y1 - y0) / n * .55, 0, z, a, b), (y, 0, z, a + .003, b + .003), (y + (y1 - y0) / n * .55, 0, z, a, b)], m, 14, 2.4, "y")
    if punta: [o.tubo(suave([(a * .7, (y0 + y1) / 2, z - b * .6), (a + .012 + k * .01, (y0 + y1) / 2 - .02, z - b - .03), (a * .8 + k * .012, (y0 + y1) / 2 - .012 + k * .02, z - b - .085 + k * .02)], 4), .005, m, 5) for k in (0, 1)]
def boca(o, y, r, z=.012): o.torno((0, y, z), [(r, -.05), (r * 1.6, -.045), (r * 1.6, .02), (r * 1.4, .028), (r * 1.1, .028), (r * .8, .01)], "hierro", "y", 16); [o.caja((s * r * 1.5, y - .034 + i * .016, z), (.004, .007, r * 1.5), "negro") for i in range(3) for s in (1, -1)]


def arma_asalto(o):
    """El fusil de siempre, tantas veces arreglado que ya no le queda una pieza original."""
    octo(o, [(-.16, .012, .0165, .028), (-.12, .014, .0195, .034), (.1, .014, .0195, .034), (.13, .014, .016, .028)], "hierro", .22); octo(o, [(-.15, .044, .014, .008), (.1, .046, .0165, .012)], "grafito", .4); prisma(o, [(-.15, .036), (-.15, -.012), (-.3, -.058), (-.42, -.076), (-.42, .034), (-.3, .036)], .034, "madera", .006); o.caja((0, -.425, -.02), (.036, .012, .112), "goma", b=.004)
    mango(o); octo(o, [(.13, .008, .02, .027), (.2, .006, .024, .031), (.3, .008, .021, .027)], "madera", .3); o.cil((0, .23, .05), .012, .2, "madera", "y", 14, b=.004); o.cil((0, .43, .012), .0092, .28, "acero", "y", 14); o.cil((0, .39, .042), .006, .14, "hierro", "y", 10); o.caja((0, .47, .034), (.018, .03, .044), "hierro", b=.003); prisma(o, [(.5, .02), (.53, .02), (.522, .075), (.508, .075)], .007, "hierro", .001); boca(o, .59, .0092)
    o.mover(mat(None, (0, .07, -.004))); av = lambda i: .0024 * i * i
    suelto(o, lambda: ([octo(o, [(av(i) - .034, -.03 - i * .034, .0125, .021), (av(i) + .034, -.027 - i * .034, .0125, .021)], "oxido" if i % 2 else "hierro", .16) for i in range(5)], [octo(o, [(av(i) - .036, -.03 - i * .034, .0145, .008), (av(i) + .036, -.027 - i * .034, .0145, .008)], "cinta", .2) for i in (1.6, 2.2, 2.8)])); o.volver()
    atado(o, -.36, -.24, -.012, .019, .05, "pano", 5); o.caja((0, .02, .064), (.012, .04, .02), "hierro", b=.003); atado(o, .32, .36, .02, .014, .03, "cinta", 2, False); [o.bulon((s * .0195, y, .0), (s, 0, 0), "acero", .0036, .002) for y in (-.1, -.03, .09) for s in (1, -1)]; o.cil((.024, .02, .03), .005, .024, "acero", "x", 10)


def arma_antitanque(o):
    """Tubo con guarda de madera, embudo atrás y la granada asomando."""
    R = .024; o.cil((0, .04, .06), R, .84, "hierro", "y", 24, b=.003); o.cil((0, .02, .06), .036, .34, "madera", "y", 24, b=.012); [tor(o, (0, y, .06), .0365, .004, "hierro", "y", 24, 6) for y in (-.12, .0, .16)]; o.torno((0, -.38, .06), [(R, .04), (R + .004, .0), (.05, -.07), (.054, -.075), (.046, -.075), (R - .004, -.01)], "hierro", "y", 26, cerrado=True)
    suelto(o, lambda: (torno(o, (0, .46, .06), [(R, -.02), (.027, .03), (.05, .1), (.053, .14), (.044, .2), (.022, .275), (.009, .3), (.0005, .305)], "lona", "y", 26), tor(o, (0, .595, .06), .053, .004, "k_amarillo", "y", 26, 6), torno(o, (0, .765, .06), [(.012, -.03), (.0085, .0), (.0005, .004)], "laton", "y", 12)))
    mango(o, z=.008); mango(o, -.17, z=.008); octo(o, [(-.21, .024, .013, .016), (-.19, .024, .015, .022), (.09, .024, .015, .022), (.11, .024, .013, .016)], "hierro", .3); o.mover(mat(None, (-.06, .05, .0))); mira(o, .0, .1, .017, .1); o.caja((.02, 0, .082), (.05, .03, .014), "hierro", b=.004); o.volver(); prisma(o, [(.3, .08), (.32, .08), (.318, .15), (.306, .15)], .006, "hierro", .001); atado(o, -.3, -.2, .06, .026, .026, "pano", 5); atado(o, .22, .28, .06, .026, .026, "cinta", 3, False)


def arma_apoyo(o):
    """Ametralladora de cinta con la caja colgada y el bípode de caño."""
    octo(o, [(-.2, .006, .018, .032), (-.15, .01, .025, .042), (.12, .01, .026, .042), (.16, .012, .02, .032)], "hierro", .24); o.caja((0, -.02, .055), (.046, .24, .014), "grafito", b=.004); prisma(o, [(-.19, .03), (-.19, -.004), (-.3, -.06), (-.44, -.078), (-.44, .03), (-.32, .034)], .034, "madera", .006); prisma(o, [(-.24, .012), (-.26, -.022), (-.36, -.052), (-.38, .008)], .036, "negro", .001); o.caja((0, -.445, -.022), (.038, .012, .114), "goma", b=.004)
    mango(o, -.06); o.cil((0, .4, .014), .0125, .5, "acero", "y", 14); [o.torno((0, .2 + i * .022, .014), [(.0125, -.007), (.021, -.004), (.021, .004), (.0125, .007)], "grafito", "y", 16) for i in range(9)]; boca(o, .66, .0125, .014); o.cil((0, .32, -.018), .008, .3, "hierro", "y", 10); prisma(o, [(.55, .026), (.58, .026), (.572, .08), (.558, .08)], .007, "hierro", .001)
    suelto(o, lambda: (o.caja((0, .03, -.1), (.1, .12, .11), "lona", b=.01), o.caja((0, .03, -.06), (.106, .126, .014), "correa", b=.002), o.caja((-.0505, .03, -.105), (.002, .06, .05), "k_amarillo")))
    for i in range(8): w = i / 7; p = V([-.05 + .014 * math.sin(w * 3.1), .03, -.045 + .085 * w]); o.cil(p, .0052, .046, "laton", "y", 8, b=.001); o.torno(p + V([0, .023, 0]), [(.004, 0), (.0028, .009), (.0006, .013)], "cobre", "y", 8)
    C.pie_de_mago(o, .32, -.022, .0058, "hierro"); o.tubo(suave([(0, .1, .058), (0, .11, .1), (0, .2, .1), (0, .21, .04)], 4), .008, "madera", 8); atado(o, -.4, -.3, -.02, .02, .05, "pano", 5); atado(o, .43, .5, .014, .0135, .0135, "cinta", 3, False)


def arma_tirador(o):
    """El fusil largo del abuelo: madera hasta la boca, cerrojo y una lente de otra cosa."""
    prisma(o, [(-.4, .034), (-.4, -.078), (-.38, -.08), (-.2, -.028), (-.08, -.026), (.5, -.01), (.5, .016), (.1, .02), (-.1, .022), (-.2, .024)], .034, "madera", .007); o.caja((0, -.405, -.022), (.036, .012, .114), "hierro", b=.003); octo(o, [(-.14, .03, .012, .014), (.08, .03, .0155, .017), (.12, .03, .012, .013)], "hierro", .3); o.cil((0, .46, .028), .0098, .72, "acero", "y", 14, r2=.0084); o.cil((0, .28, .034), .0135, .3, "madera", "y", 14, b=.004); [o.cil((0, y, .016), .0215, .014, "hierro", "y", 18, b=.003) for y in (.2, .36, .49)]
    o.tubo([(.012, -.06, .03), (.034, -.062, .024), (.042, -.064, .004)], .0052, "acero", 8); torno(o, (.043, -.064, -.002), [(.0005, -.009), (.009, -.004), (.009, .004), (.0005, .009)], "acero", "z", 12); o.tubo([(0, -.02, -.028), (0, -.016, -.062), (0, .04, -.062), (0, .05, -.026)], .004, "hierro", 6); o.caja((0, .01, -.045), (.006, .006, .024), "acero")
    suelto(o, lambda: (o.caja((0, .09, -.042), (.024, .07, .05), "hierro", b=.004), o.caja((0, .09, -.069), (.026, .074, .008), "oxido", b=.002)))
    mira(o, .02, .084, .019, .2); [o.caja((0, y, .058), (.018, .02, .026), "laton", b=.003) for y in (-.03, .07)]; torno(o, (0, .84, .028), [(.0085, -.09), (.024, -.084), (.026, .02), (.022, .03), (.0085, .03)], "oxido", "y", 20); [tor(o, (0, .775 + i * .03, .028), .0255, .0024, "hierro", "y", 20, 5) for i in range(3)]
    atado(o, .42, .56, .024, .017, .02, "pano", 7); atado(o, -.33, -.22, -.018, .019, .042, "venda", 5, False); prisma(o, [(-.36, .034), (-.2, .034), (-.21, .05), (-.35, .052)], .026, "cuero", .004)


LIBRES = ("faldon_a", "faldon_p"); ESPEJO = ("faldon_a", "faldon_p", "pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo")
def armar(mod, comunes): return C.armar({**{k: v for k, v in globals().items() if k.startswith("arma_")}, **mod}, comunes, ESPEJO, LIBRES)
