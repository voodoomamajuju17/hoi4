"""Los generales: un oficial por facción. Es el mismo cuerpo de su infantería (de ahí salen torso, piernas, brazos y arma) con lo que lo distingue
de lejos: gorra o yelmo de gala, charreteras, capa o levita larga, banda y medallas. La cara va tapada entera, media careta de gala y visor: con el
mismo modelo salen a pelear los seis generales de cada facción, que no se parecen entre ellos.

La capa va sobre un hueso de tela propio, «capa~»: arriba la lleva el pecho y abajo los dos faldones de atrás, repartidos según el lado.
hornear_shooter.py lo llama como «generales:EFE»; de(facción) devuelve algo con la forma de un módulo (MATS, ESC, construir).
"""
import importlib, math, types
import numpy as np
from base import V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, lente
from efe_infantes import punto, suave, trapo, ribete, TRONCO, CRANEO
from nas_yanakuna import caja, torno, disco, lienzo, en_tela, pluma
from mascaras import tapada, visor_corrido, oculares, mirilla, ROSTRO
from cuerpo import ESC, corte, tramo, normal, HOMBRO, FALDA
import cuerpo as C

CLASE = "general"
PELO = [(-.01, 0, -.03, .064, .072), (.03, 0, -.026, .07, .08), (.075, 0, -.018, .083, .096), (.112, 0, -.006, .087, .105)]
PECHO = [(z, x, y + .004, a + .006, b + .03) for z, x, y, a, b in (corte(TRONCO, z) for z in (1.1, 1.16, 1.22, 1.28, 1.34, 1.4, 1.44))]
ORO, PLATA = (206, 158, 70), (176, 182, 190)


def telas(capa, forro, gorra, banda, metal=ORO, filo=None, cinta=(120, 24, 30), cinta2=(216, 204, 176), pelo=(38, 30, 28), piel_=(120, 104, 88)):
    """Los colores de gala de una facción."""
    f = lambda c, k: tuple(min(255, int(x * k)) for x in c); t = lambda c, r=.92: dict(c=c, c2=f(c, .82), cm=.6, cu=.5, cb=.25, r=r, me=0., g=.2, s=.8, ba=.06, fi=f(c, 1.5))
    return dict(g_capa=t(capa), g_forro=t(forro, .8), g_gorra=t(gorra), g_banda=t(banda), g_metal=dict(c=metal, r=.3, me=.85, g=.3, s=.6, ba=0., fi=f(metal, 1.25)), g_hilo=dict(c=f(metal, .96), r=.62, me=.35, g=.1, s=.8, ba=0.),
                g_filo=dict(c=filo or f(metal, .9), r=.5, me=.5 if not filo else 0., g=.1, s=.6, ba=0.), g_cinta=dict(c=cinta, r=.8, g=0., s=.6, ba=0., pin=True), g_cinta2=dict(c=cinta2, r=.8, g=0., s=.6, ba=0., pin=True),
                g_visera=dict(c=(18, 17, 19), r=.16, me=.1, g=.2, s=.4, ba=0.), g_pelo=t(pelo, .9), g_piel=dict(c=piel_, c2=f(piel_, .7), cm=.25, cu=.5, cb=.2, r=.95, g=0., s=1., ba=0.))


# -- ropa de gala ------------------------------------------------------------------------------------------------------------------------
def capa(o, z0=.36, W=(.31, .6), y0=.19, vuelo=.1, borde="g_metal", dibujo=None, broche=True, cadena=True, un_lado=0):
    """Cuelga de los hombros por atrás, con pliegues que se abren hacia abajo. un_lado: terciada sobre un hombro (1 el derecho, -1 el izquierdo)."""
    o.en("capa", "capa~"); Z1 = 1.452
    def F(u, v, d):
        q, t = 1 - v, 2 * u - 1; w = (W[0] + (W[1] - W[0]) * q ** .75) / 2; k = (.003 + .024 * q ** .8); a = t * 9.5 + .5 * math.sin(q * 3.2)
        return V([t * w + un_lado * .06 * q, -(y0 + vuelo * q ** 1.15) + .075 * abs(t) ** 2.8 + k * math.sin(a) - d, z0 + (Z1 - z0) * v - .03 * q * (1 - t * t) + .012 * abs(t) ** 3 * v])
    H = lienzo(o, lambda u, v, d: F(u, v, d + .0035), "g_capa", 34, 26, .005); lienzo(o, lambda u, v, d: F(u, v, d - .0025), "g_forro", 34, 26, .004)
    for k, r in ((.0, .0052), (.026, .0026)): o.tubo([F(k + .004, v, .003) for v in np.linspace(1, .006 + k * .4, 22)] + [F(u, .006 + k * .4, .003) for u in np.linspace(.004 + k, .996 - k, 34)] + [F(.996 - k, v, .003) for v in np.linspace(.006 + k * .4, 1, 22)], r, borde, 6)
    if dibujo: dibujo(o, H)
    o.en("capa_h", "chest"); lados = (un_lado,) if un_lado else (1, -1)
    for s in lados:            # el paño pasa por encima del hombro y cierra adelante
        P = suave([V(p) for p in ((s * .098, .148, 1.4), (s * .104, .12, 1.462), (s * .112, .05, 1.505), (s * .118, -.03, 1.505), (s * .122, -.12, 1.468), (s * .115, -.19, 1.4))], 5); n = len(P) - 1
        def G(u, v, d, P=P, s=s): i = min(n - 1, int(v * n)); f = v * n - i; p = P[i] * (1 - f) + P[i + 1] * f; t = P[i + 1] - P[i]; h = V([0, -t[2], t[1]]); h = h / np.linalg.norm(h) * (-1 if h[2] < 0 or v < .15 and h[1] < 0 else 1); e = .028 + .046 * min(1, v * 1.7); return p + V([s * (u - .5) * 2 * e, 0, -.02 * (u - .5) ** 2 * (4 if u > .5 else 1)]) + h * (d + .006 * math.sin(u * 9) * v)
        lienzo(o, G, "g_capa", 8, n, .007); [o.tubo([G(u, v, .002) for v in np.linspace(0, 1, 22)], .0042, borde, 6) for u in (.0, 1.)]
        if broche: torno(o, (s * .1, .158, 1.405), [(.0005, .011), (.012, .01), (.02, .006), (.023, 0), (.022, -.008)], "g_metal", "y", 22); torno(o, (s * .1, .164, 1.405), [(.0005, .009), (.007, .007), (.0095, .002)], "g_cinta", "y", 14)
    if not un_lado:            # la vuelta de la nuca, que tapa la unión con los hombros
        Q = suave([V(p) for p in ((-.052, 1.52), (-.1, 1.51), (-.16, 1.468), (-.207, 1.4), (-.219, 1.345))], 5); n = len(Q) - 1
        def K(u, v, d): i = min(n - 1, int(v * n)); f = v * n - i; p = Q[i] * (1 - f) + Q[i + 1] * f; t = 2 * u - 1; g = Q[i + 1] - Q[i]; h = V([g[1], -g[0]]) / np.linalg.norm(g); e = d + .005 * math.sin(t * 9) * v; return V([t * (.075 + .095 * v ** .6), p[0] + h[0] * e + .05 * abs(t) ** 2.4 * (1 - v * .6), p[1] + h[1] * e - .012 * t * t * v])
        lienzo(o, K, "g_capa", 20, n, .006); o.tubo([K(u, 1., .001) for u in np.linspace(0, 1, 26)], .0044, borde, 6); [o.tubo([K(u, v, .001) for v in np.linspace(0, 1, 14)], .0038, borde, 6) for u in (0., 1.)]
    if cadena and not un_lado:
        for c in (.014, .034): o.tubo([(.094 * t, .166 - .004 * t * t, 1.402 - c * (1 - t * t) - .004) for t in np.linspace(-1, 1, 15)], .0036, "g_hilo", 6)
    return H


ANCHO, LARGO = .46, 1.09


def sobre(o, H, dibujo, lado=.016, d=.0016):
    """Borda en la capa: `dibujo(q, plano)` se hace sobre un paño estirado y después se dobla con los pliegues. q(u, v, d) va de 0 a 1;
    plano(u, v) da el centro y los ejes para los emblemas que se dibujan con centro y radio."""
    n = len(o.partes); M = o.pila[-1]; o.pila.append(np.eye(4))
    dibujo(lambda u, v, e: V([u * ANCHO, -e, v * LARGO]), lambda u, v: ((u * ANCHO, 0., v * LARGO), (1, 0, 0), (0, 0, 1))); o.pila.pop()
    for p in o.partes[n:]:
        v = [V(x, float) for x in p["v"]]; pend = [(c[0], c[i], c[i + 1]) for c in p["f"] for i in range(1, len(c) - 1)]; ya, f = {}, []
        while pend:            # parte los lados largos por la mitad, siempre en el mismo punto para los dos que lo comparten
            t = pend.pop(); L = [np.linalg.norm(v[t[i]] - v[t[(i + 1) % 3]]) for i in range(3)]; i = int(np.argmax(L))
            if L[i] <= lado: f.append(list(t)); continue
            a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; k = (min(a, b), max(a, b))
            if k not in ya: ya[k] = len(v); v.append((v[a] + v[b]) / 2)
            pend += [(a, ya[k], c), (ya[k], b, c)]
        q = V([H(x[0] / ANCHO, x[2] / LARGO, d - x[1]) for x in v]); p["v"] = q @ M[:3, :3].T + M[:3, 3]; p["f"] = f


def charreteras(o, flecos=True, d=.03, placa="g_metal", largo=.03):
    """Pala bordada y flecos de canutillo sobre la hombrera."""
    o.en("charretera", "uaR"); S = [(z, a, b, c + d, e + d) for z, a, b, c, e in tramo(HOMBRO, 1.425, 1.45, 1.47, 1.488)]; piel(o, S + [(S[-1][0] + .012, .165, 0, .05, .062), (S[-1][0] + .018, .16, 0, .016, .02)], placa, 28, 2.5)
    tor_ = [punto(S, 1.428, a, .001, 2.5) for a in np.linspace(-105, 105, 26)]; o.tubo(tor_, .0062, "g_hilo", 7); o.tubo([punto(S, 1.452, a, .001, 2.5) for a in np.linspace(-105, 105, 26)], .0036, "g_filo", 6)
    if flecos: [o.tubo([punto(S, 1.426, a, .001, 2.5), punto(S, 1.41, a, .006, 2.5), V(punto(S, 1.41, a, .0075, 2.5)) - V([0, 0, largo])], .0046, "g_hilo", 5) for a in np.linspace(-98, 98, 27)]
    for i, y in enumerate((-.03, 0, .03)): estrella(o, disco((.2, y, S[-1][0] + .0115), (0, 1, 0), (-1, 0, 0), .0125), "g_cinta2")


def estrella(o, q, m="g_metal", n=5, d=.0):
    P = [q((1. if i % 2 == 0 else .42) * math.cos(math.pi * i / n + math.pi / 2), (1. if i % 2 == 0 else .42) * math.sin(math.pi * i / n + math.pi / 2), d) for i in range(2 * n)]; c = q(0, 0, d + .003)
    o.malla([c] + P, [(0, 1 + i, 1 + (i + 1) % (2 * n)) for i in range(2 * n)], m)


def banda(o, m="g_banda", filo="g_filo", d=.012, lado=1):
    """La banda cruzada: del hombro izquierdo a la cadera derecha, y la roseta donde cierra."""
    o.en("banda", "chest"); A = lambda v: 90 + lado * (-54 + 100 * v)
    F = lambda u, v, e: punto(PECHO, 1.112 + .33 * v + (.5 - u) * .062, A(v) + lado * (u - .5) * -7, d + e, 2.5); H = lienzo(o, F, m, 4, 22, .005)
    for u in (.0, .5, 1.): o.tubo([H(u, v, .0005) for v in np.linspace(0, 1, 24)], .0022 if u == .5 else .003, filo, 5)
    return H


def medallas(o, x=.082, z=1.33, n=3, d=.036):
    """Pasadores y medallas en el pecho izquierdo del que las lleva."""
    o.en("medallas", "chest"); y = lambda q, h: punto(PECHO, h, math.degrees(math.atan2(.13, q)), d - .024, 2.5)[1]
    for f in range(2): [caja(o, (-x + (i - (n - 1) / 2) * .021, y(-x, z + .028) + .002, z + .03 + f * .0105), (.0195, .005, .009), ("g_cinta", "g_cinta2", "g_banda")[(i + f) % 3], b=.001) for i in range(n)]
    for i in range(n):
        c = (-x + (i - (n - 1) / 2) * .023, y(-x, z) + .006, z - .008 - .004 * (i % 2)); caja(o, (c[0], c[1] - .001, c[2] + .021), (.0135, .0035, .024), ("g_cinta", "g_banda", "g_cinta2")[i % 3], b=.0008)
        torno(o, c, [(.0005, .004), (.009, .0035), (.0112, .001), (.011, -.002)], "g_metal", "y", 16); estrella(o, disco((c[0], c[1] + .0042, c[2]), (-1, 0, 0), (0, 0, 1), .0075), "g_hilo")


def cordones(o, lado=1, d=.02):
    """Los cordones de mando: del hombro al medio del pecho, con dos herretes."""
    o.en("cordones", "chest")
    for k, (cae, r) in enumerate(((.05, .0048), (.085, .0048), (.115, .004))): o.tubo(suave([(lado * .15, .085, 1.462)] + [punto(PECHO, 1.42 - cae * math.sin(math.pi * t ** .8) - .05 * t, 90 - lado * (50 - 46 * t), d + .004 * k, 2.5) for t in (.18, .4, .62, .82, 1.)], 5), r, "g_hilo", 7)
    for k in (0, 1): p = V(punto(PECHO, 1.368, 90 - lado * (6 + 5 * k), d + .008, 2.5)); o.tubo([p, p + V([0, .003, -.03])], .0036, "g_hilo", 6); o.torno(p + V([0, .004, -.045]), [(.0005, -.02), (.0042, -.012), (.0052, .008), (.003, .016)], "g_metal", "z", 10)


def cuello_alto(o, m="g_gorra", d=.012, alto=1.572):
    o.en("cuello_g", "chest"); S = [(1.452, 0, -.004, .112, .098), (1.49, 0, -.004, .088, .084), (1.53, 0, .0, .077, .078), (alto, 0, .002, .076, .08)]; cascara(o, S, m, 104, 436, d, 34, 2.2, labio=.004); ribete(o, S, alto - .002, 104, 436, .0036, "g_hilo", d * .6, 2.2, 34); ribete(o, S, 1.455, 104, 436, .003, "g_hilo", d, 2.2, 34)
    for s in (1, -1): estrella(o, lambda x, y, e, s=s: punto(S, 1.515 + y * .013, 90 - s * (34 + x * 9), d + .001 + e, 2.2))


def cuello_de_piel(o, semilla=5, ancho=.034):
    """Cuello de piel de animal, a mechones."""
    o.en("cuello_p", "chest"); P = suave([(.07, .13, 1.4), (.112, .1, 1.46), (.135, .02, 1.505), (.12, -.08, 1.5), (0, -.128, 1.496), (-.12, -.08, 1.5), (-.135, .02, 1.505), (-.112, .1, 1.46), (-.07, .13, 1.4)], 6); o.tubo(P, ancho, "g_piel", 12); r = np.random.default_rng(semilla)
    for i in range(210):
        t = r.uniform(0, len(P) - 1.001); k = int(t); p = P[k] * (1 - t + k) + P[k + 1] * (t - k); e = P[k + 1] - P[k]; e /= np.linalg.norm(e); a = r.uniform(0, 2 * math.pi); n1 = np.cross(e, (0, 0, 1)); n1 /= np.linalg.norm(n1); n2 = np.cross(e, n1); n = n1 * math.cos(a) + n2 * math.sin(a); w = np.cross(n, e)
        b = p + n * ancho * .9; L = r.uniform(.016, .032); cae = V([0, 0, -.014]) + e * r.uniform(-.012, .012); cerrar(o, [b - w * .007, b + w * .007, b + n * L * .6 + cae, b + n * .007 + e * .004], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (1, 0, 3)], "g_piel")


def levita(o, z0=.5, borde="g_metal", a=(6, 80), p=(274, 356)):
    """Los faldones largos de la levita, con botones atrás."""
    F = [(z, x, y, c + .014, b + .02) for z, x, y, c, b in FALDA]; F = [(z0 - .02, 0, 0, F[0][3] + .012, F[0][4] + .012)] + F
    for juego, hueso, (g0, g1), k in (("levita_a", "faR~", a, 1), ("levita_p", "fpR~", p, 2)):
        o.en(juego, hueso); G = lambda u, v, d, g0=g0, g1=g1, k=k: punto(F, z0 + (1.045 - z0) * v, g0 + (g1 - g0) * u, .003 * math.sin(v * 6 + u * 3 + k) + .009 * math.sin(u * 15 + k) * (1 - v) + d, 2.5); H = lienzo(o, lambda u, v, d: G(u, v, d + .003), "g_capa", 16, 12, .005); lienzo(o, lambda u, v, d: G(u, v, d - .002), "g_forro", 16, 12, .003)
        o.tubo([G(u, .004, .003) for u in np.linspace(0, 1, 20)], .0042, borde, 6); q = 1 if k == 1 else 0; o.tubo([G(q, v, .003) for v in np.linspace(0, 1, 12)], .0042, borde, 6)
        for i in range(4): o.bulon(H(.93 if k == 1 else .1, .92 - i * .13, .001), normal(80 if k == 1 else 280), "g_metal", .0078, .004)


def cinturon(o, hebilla="g_metal", d=.016):
    o.en("cinto_g", "hips"); B = [(1.012, 0, 0, .15, .112), (1.036, 0, 0, .152, .114), (1.06, 0, 0, .149, .111)]; cascara(o, B, "g_banda", 0, 359.9, d, 40, 2.5, labio=.003); [ribete(o, B, z, 0, 359.9, .003, "g_filo", d, 2.5, 44) for z in (1.015, 1.057)]
    if hebilla: q = punto(B, 1.036, 90, d + .004, 2.5); torno(o, q, [(.0005, .008), (.018, .007), (.026, .003), (.028, -.004)], hebilla, "y", 26)
    return B


def espada(o, L=.66, vaina="g_visera", x=-.232, incl=-20, curva=.05):
    """El sable de mando, colgado a la izquierda."""
    o.en("espada", "thL"); o.mover(mat(rot("x", incl), (x, .02, .93))); P = [V([0, -curva * (t * t), -L * t]) for t in np.linspace(0, 1, 10)]
    o.tubo(P, .0125, vaina, 9); [o.tubo([P[i] * .98, P[i + 1]], .0145, "g_metal", 10) for i in (0, 4, 8)]; o.tubo([(0, 0, .01), (0, .004, .1)], .0105, "g_hilo", 9); [tor(o, (0, .0004 * i, .02 + i * .011), .0108, .0018, "g_metal", "z", 12, 5) for i in range(7)]
    o.tubo(suave([(0, -.028, .012), (0, .02, .012), (0, .05, .03), (0, .046, .075), (0, .008, .106)], 5), .0048, "g_metal", 7); torno(o, (0, .005, .112), [(.0005, .012), (.01, .009), (.014, 0), (.009, -.008)], "g_metal", "z", 14); o.volver()


# -- cabezas (origen: 0, 0, 1,54) -------------------------------------------------------------------------------------------------------
def gorra(o, emb=None, vuelo=.026, ala=.058, alza=9, laurel=True, aro=False):
    """Gorra de plato: aro, copa levantada adelante, visera de charol, cordón y emblema."""
    if aro: piel(o, PELO, "g_pelo", 26, 2.1)
    K = [(.1, 0, -.005, .0925, .1105), (.122, 0, -.006, .095, .113), (.15, 0, -.007, .096, .114)]; cascara(o, K, "g_banda", 0, 359.9, .007, 44, 2.1, labio=.002); [ribete(o, K, z, 0, 360, .0032, "g_filo", .006, 2.1, 44) for z in (.102, .149)]
    o.mover(mat(rot("x", alza), (0, 0, .148))); P = [(-.014, 0, -.006, .096, .114), (.018, 0, -.004, .102 + vuelo * .7, .12 + vuelo * .75), (.042, 0, -.002, .103 + vuelo, .121 + vuelo), (.056, 0, -.002, .099 + vuelo, .117 + vuelo), (.068, 0, -.002, .086, .104), (.073, 0, -.002, .05, .06), (.074, 0, -.002, .012, .014)]; piel(o, P, "g_gorra", 44, 2.1); ribete(o, P, .046, 0, 360, .0034, "g_filo", .001, 2.1, 48); o.volver()
    def G(u, v, d): a = math.radians(24 + 132 * u); r = v * ala * math.sin(a) ** .8; return V([math.cos(a) * (.099 + r * .55), -.005 + math.sin(a) * .117 + r, .106 - .5 * r - .006 * math.cos(2 * a) * v + d])
    lienzo(o, G, "g_visera", 26, 6, .0052); o.tubo([G(u, 1., 0) for u in np.linspace(.02, .98, 28)], .0036, "g_metal", 7)
    if laurel: [hoja(o, G, .5 + s * (.06 + i * .072), .5, s) for s in (1, -1) for i in range(6)]
    o.tubo([punto(K, .112 + .004 * math.sin(math.radians(a)), a, .0105, 2.1) for a in np.linspace(12, 168, 26)], .0052, "g_hilo", 8); [o.bulon(punto(K, .113, a, .008, 2.1), normal(a), "g_metal", .008, .006) for a in (10, 170)]
    if emb: q = punto(K, .152, 90, .012, 2.1); torno(o, (0, q[1] + .002, .156), [(.0005, .004), (.021, .0035), (.0245, 0), (.024, -.008)], "g_metal", "y", 26); emb(o, disco((0, q[1] + .0065, .156), (-1, 0, 0), (0, 0, 1), .0185))


def hoja(o, G, u, v, s):
    """Una hoja del laurel bordado en la visera."""
    P = [(u - s * .03, v - .12), (u, v - .22), (u + s * .034, v + .02), (u, v + .2)]; o.malla([G(a, b, .0036) for a, b in P], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], "g_hilo")


def media_mascara(o, m="g_forro", filo="g_hilo", nariz=True, lisa=False):
    """De los ojos para abajo: pañuelo de gala o careta."""
    J = [(-.044, 0, .012, .044, .068), (-.03, 0, .012, .052, .078), (-.004, 0, .011, .062, .09), (.022, 0, .009, .072, .1), (.046, 0, .006, .08, .106), (.062, 0, .005, .0825, .107)]; cascara(o, J, m, 8, 172, .0085, 32, 2.2, labio=.003); ribete(o, J, .06, 8, 172, .003, filo, .007, 2.2, 32); ribete(o, J, -.042, 8, 172, .003, filo, .007, 2.2, 32)
    if nariz: piel(o, [(.02, 0, .108, .02, .008), (.044, 0, .115, .0175, .013), (.062, 0, .1165, .012, .012), (.078, 0, .11, .0075, .006)], m, 14, 2.2)
    if not lisa: [o.tubo([punto(J, z + .004 * math.sin(math.radians(a) * 2 + i), a, .0088, 2.2) for a in np.linspace(14, 166, 20)], .0024, m, 5) for i, z in enumerate((-.024, -.004, .018, .038))]
    cascara(o, tramo(CRANEO, .028, .05, d=.004), m, 172, 368, .005, 26, 2.2)
    return J


def penacho(o, transversal=False, m="crin"): NRE.penacho(o, transversal, .1)


def boina(o, emb=None, cae=1):
    """Boina echada a un costado."""
    K = [(.098, 0, -.005, .0915, .1095), (.124, 0, -.006, .094, .112)]; cascara(o, K, "g_visera", 0, 359.9, .005, 44, 2.1, labio=.002); v, N, S = [], 40, [(.12, 0., 0., .0965, .1145), (.142, cae * .012, -.004, .118, .135), (.166, cae * .024, -.008, .128, .142), (.188, cae * .026, -.012, .116, .13), (.204, cae * .02, -.014, .086, .1), (.212, cae * .014, -.014, .046, .055), (.214, cae * .012, -.014, .01, .012)]
    piel(o, S, "g_gorra", N, 2.05); o.mover(mat(None, (0, 0, 0))); [o.tubo([punto(S, z, a, .0006, 2.05) for z in (.166, .188, .204, .212)], .0022, "g_filo", 5) for a in range(0, 360, 45)]; o.cil((cae * .012, -.014, .219), .006, .014, "g_gorra", "z", 10, b=.002); o.volver()
    if emb: a = 90 + cae * 26; p = V(punto(S, .15, a, .004, 2.05)); n = V(normal(a)); t = V([-n[1], n[0], 0]); q = disco(p, t, (0, 0, 1), .021); torno_ = [q(1.18 * math.cos(b), 1.18 * math.sin(b), 0) for b in np.linspace(0, 2 * math.pi, 25)]; o.tubo(torno_, .0034, "g_metal", 7); o.malla(torno_[:-1], [tuple(range(24))], "g_banda"); emb(o, lambda x, y, d: q(x, y, d + .002))


def radio(o):
    """La radio de mando a la espalda, con su antena larga."""
    o.caja((0, -.05, .0), (.21, .075, .26), "g_gorra", b=.016); o.caja((0, -.05, .1), (.216, .081, .02), "g_visera", b=.004); o.caja((0, -.091, .03), (.15, .008, .07), "g_visera", b=.003); [o.cil((-.05 + i * .033, -.098, .035), .0095, .012, "g_metal", "y", 14, b=.002) for i in range(4)]; estrella(o, disco((0, -.0895, -.065), (1, 0, 0), (0, 0, 1), .034), "g_metal")
    o.tubo([(.085, -.05, .13), (.088, -.055, .28), (.094, -.07, .47)], .0028, "g_visera", 6); o.cil((.085, -.05, .145), .009, .05, "g_metal", "z", 12, b=.002); o.tubo(suave([(-.09, -.05, .11), (-.13, -.02, .15), (-.15, .06, .12), (-.12, .13, .07)], 5), .0042, "g_visera", 7)


# -- cada facción -----------------------------------------------------------------------------------------------------------------------
def _de(nombre): return importlib.import_module(nombre)


ESPEJO = ("pernera", "muslo", "rodilla", "cana", "bota", "manga", "ruedo", "hombro", "codo", "faldon_a", "faldon_p", "levita_a", "levita_p", "charretera")
LIBRES = ("faldon_a", "faldon_p", "levita_a", "levita_p", "capa", "capa_h")
NRE = _de("nre_legionarios")


def EFE():
    M = _de("efe_infantes"); T = telas((24, 54, 38), (96, 74, 34), (30, 58, 42), (74, 50, 30), (190, 140, 62), cinta=(108, 156, 190), cinta2=(222, 216, 196), pelo=(34, 26, 22))
    def sol(o, q): estrella(o, q, "g_metal", 8); o.malla([q(.42 * math.cos(a), .42 * math.sin(a), .0045) for a in np.linspace(0, 2 * math.pi, 15)[:-1]], [tuple(range(14))], "savia")
    def hojas(o, H):           # guarda de hojas en el ruedo y el sol en la espalda
        def D(q, pl):
            for i in range(17): u = .06 + i * .055; [o.malla([q(u, .055, 0), q(u + s * .02, .085, 0), q(u, .135, 0), q(u + s * .004, .085, 0)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], "g_hilo") for s in (1, -1)]
            [o.malla([q(.5 + r1 * .2 * math.cos(a + b1), .64 + r1 * .0844 * math.sin(a + b1), e) for r1, b1 in ((.44, -.24), (1. if i % 2 else .8, 0), (.44, .24))], [(0, 1, 2)], "g_hilo") for i in range(16) for a, e in ((i * math.pi / 8, 0.),)]
            for R, m, e in ((.4, "g_hilo", .0006), (.33, "savia", .0014)): o.malla([q(.5 + R * .2 * math.cos(a), .64 + R * .0844 * math.sin(a), e) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], [tuple(range(24))], m)
        sobre(o, H, D)
    def cab(o): tapada(o, "malla", nariz=False); media_mascara(o, "g_capa"); visor_corrido(o, ROSTRO, .066, .1, 64, "vidrio", "g_metal", .004); [o.tubo([punto(ROSTRO, z, 90 - s * g, .0048, 2.2) for z, g in ((.08, 12), (.084, 26), (.09, 42))], .003, "savia", 6) for s in (1, -1)]; gorra(o, sol)
    def gala(o): capa(o, dibujo=hojas); charreteras(o); medallas(o); cordones(o); cinturon(o); espada(o, curva=.07)
    return M, (M.torso, M.cadera, M.faldones, M.pierna, M.brazo, M.unicos, gala), cab, None, T


def NAS():
    M = _de("nas_yanakuna"); T = telas((126, 26, 32), (28, 74, 78), (112, 28, 32), (30, 84, 86), (206, 154, 62), cinta=(40, 112, 114), cinta2=(214, 204, 178), pelo=(26, 22, 22))
    def guardas(o, H): sobre(o, H, lambda q, pl: (M.guarda(o, lambda u, v, d: q(.05 + .9 * u, .05 + .1 * v, d), 13), M.guarda(o, lambda u, v, d: q(.05 + .9 * u, .2 + .03 * v, d), 26, "t_turq", "t_oro", "t_negro"), M.inti(o, *pl(.5, .63), .11, "g_metal", .0004)))
    def cab(o):                # llauto de lana, la borla colorada en la frente y el sol de oro con plumas
        piel(o, M.CASCO[3:], "lana", 36, 2.2); tapada(o, "lana"); media_mascara(o, "crema", "oro", lisa=True); cascara(o, tramo(ROSTRO, .062, .082, .104), "g_metal", 18, 162, .004, 30, 2.2, labio=.002); oculares(o, .083, .036, .116, 18, r=.0165, m="ojo", aro="turq", base="g_metal"); [ribete(o, ROSTRO, z, 18, 162, .0026, "turq", .004, 2.2, 28) for z in (.064,)]; K = tramo(M.CASCO, .098, .118, .142); cascara(o, K, "lana2", 0, 359.9, .008, 44, 2.2); M.guarda(o, en_tela(K, .102, .138, 0, 360, 2.2, .0085), 17, "t_rojo", "t_oro", "t_turq")
        torno(o, (0, .135, .172), [(.0005, .008), (.03, .007), (.036, .002), (.036, -.01)], "oro", "y", 30); M.inti(o, (0, .1435, .172), (-1, 0, 0), (0, 0, 1), .052, "insignia", .001); [o.tubo([(x, .134 - .05 * abs(x), .128), (x, .137 - .05 * abs(x), .098)], .0042, "t_rojo", 6) for x in np.linspace(-.034, .034, 10)]; caja(o, (0, .134, .13), (.08, .012, .01), "oro", b=.003)
        for a, L in ((-30, .17), (-10, .22), (10, .22), (30, .17)): pluma(o, (math.sin(math.radians(a)) * .05, .06, .222), (math.sin(math.radians(a)) * .75, -.1, 1.), (0, 1, .1), L, .02, "pluma" if abs(a) > 20 else "lana2", "lana2" if abs(a) > 20 else "lana")
        for s in (1, -1): M.orejera(o, s, "oro", "turq", .066)
    def gala(o): capa(o, dibujo=guardas, W=(.32, .62)); charreteras(o, False, placa="oro"); banda(o, "lana3"); cinturon(o)
    return M, (C.tela, M.torso, M.cadera, M.fajas, M.pierna, M.brazo, M.unicos, gala), cab, None, T


def FCU():
    M = _de("fcu_contratistas"); T = telas((26, 34, 58), (150, 158, 170), (208, 212, 216), (26, 34, 58), (214, 168, 72), filo=(158, 165, 175), cinta=(40, 78, 160), cinta2=(222, 226, 230), pelo=(60, 46, 36))
    def cab(o): tapada(o, "azul2"); media_mascara(o, "azul", "plata", lisa=True); cascara(o, [(.072, 0, .006, .087, .106), (.086, 0, .005, .0885, .107), (.1, 0, .003, .0885, .107)], "visor", 24, 156, .009, 28, 2.2, labio=.003); ribete(o, [(.072, 0, .006, .087, .106), (.1, 0, .003, .0885, .107)], .1, 22, 158, .0034, "plata", .008, 2.2, 28); gorra(o, lambda o, q: estrella(o, q, "azul2"))
    def cinto(o):              # el cinturón de campeón: una placa de oro grande y dos a los costados
        B = cinturon(o, None); q = V(punto(B, 1.04, 90, .02, 2.5)); torno(o, q, [(.0005, .012), (.04, .011), (.052, .007), (.056, -.004)], "oro", "y", 34); M.sello(o, q + V([0, .0115, 0]), (-1, 0, 0), (0, 0, 1), .043, .002, "g_metal"); [torno(o, punto(B, 1.036, 90 + s * 52, .018, 2.5), [(.0005, .009), (.022, .008), (.028, .002), (.029, -.006)], "oro", "y", 24) for s in (1, -1)]
    def gala(o): levita(o, .46, "g_filo"); charreteras(o); medallas(o); cordones(o); cinto(o)
    return M, (C.tela, M.torso, M.cadera, M.pierna, M.brazo, M.unicos, gala), cab, radio, T


def APF():
    M = _de("apf_federados"); T = telas((150, 60, 34), (34, 94, 56), (190, 132, 50), (22, 20, 19), (206, 152, 64), cinta=(158, 38, 28), cinta2=(214, 150, 40), pelo=(24, 20, 19), piel_=(150, 104, 56))
    def kente(o, H): sobre(o, H, lambda q, pl: [M.kente(o, lambda u, v, d, a=a, b=b: q(.03 + .94 * u, a + (b - a) * v, d), 15, rombos=r) for a, b, r in ((.03, .12, False), (.14, .19, True), (.32, .4, False), (.42, .46, True), (.6, .68, False), (.7, .74, True))])
    def cab(o): tapada(o, "sombra"); media_mascara(o, "turq", "oro"); visor_corrido(o, ROSTRO, .066, .102, 66, "dorado", "oro", .0045); boina(o, lambda o, q: M.acacia(o, q))
    def gala(o): capa(o, dibujo=kente, borde="k_oro", W=(.33, .62)); cuello_de_piel(o, 7, .03); charreteras(o, False, placa="oro"); banda(o, "k_verde", "k_oro"); cinturon(o); medallas(o, .09, 1.3)
    return M, (M.ropa, M.torso, M.cadera, M.pierna, M.brazo, M.unicos, gala), cab, None, T


def HSN():
    M = _de("hsn_marineros"); T = telas((18, 46, 62), (30, 106, 104), (212, 214, 206), (16, 40, 54), (208, 158, 72), cinta=(30, 106, 104), cinta2=(214, 220, 212), pelo=(48, 42, 40))
    def cab(o): tapada(o, "lana"); media_mascara(o, "lana", "blanca"); visor_corrido(o, ROSTRO, .066, .102, 70, "visor", "g_metal", .0045); [o.tubo([punto(ROSTRO, z, 90 - s * g, .0055, 2.2) for z, g in ((.076, 14), (.08, 28), (.087, 44))], .0026, "luz", 6) for s in (1, -1)]; gorra(o, lambda o, q: M.tridente(o, lambda x, y, d: q(x, y, d), "mar2"), vuelo=.034)
    def gala(o): levita(o, .44); charreteras(o, largo=.038); medallas(o); cordones(o, -1); cinturon(o); espada(o, vaina="mar2", curva=.09); catalejo(o)
    def catalejo(o): o.en("catalejo", "thR"); torno(o, (.215, .03, .84), [(.017, -.13), (.02, -.125), (.02, -.03), (.0225, -.025), (.0225, .02), (.025, .025), (.025, .11), (.028, .115), (.028, .13), (.02, .13)], "g_metal", "z", 20); torno(o, (.215, .03, .84), [(.0232, -.015), (.0232, .012)], "cuero", "z", 20)
    return M, (C.tela, M.torso, M.cadera, M.pierna, M.brazo, M.unicos, gala), cab, radio, T


def NRE_():
    M = NRE; T = telas((74, 26, 84), (158, 112, 54), (74, 26, 84), (104, 22, 28), (212, 162, 74), cinta=(74, 26, 84), cinta2=(208, 200, 180)); T["crin"] = dict(c=(208, 196, 176), r=.9, me=0., g=.2, s=.9, ba=0., fi=(236, 228, 210))
    def greca(o, H):
        def D(q, pl):
            for i in range(20): x = .04 + i * .0465; [o.malla([q(x + a, v0, 0), q(x + b, v0, 0), q(x + b, v1, 0), q(x + a, v1, 0)], [(0, 1, 2, 3)], "g_hilo") for a, b, v0, v1 in ((0, .034, .05, .06), (0, .008, .06, .1), (0, .034, .1, .11), (.026, .034, .075, .1), (.014, .034, .075, .083))]
            M.aguila(o, *pl(.5, .62), .15, "g_metal", .0008)
        sobre(o, H, D)
    def cab(o):
        M.respirador(o, False); M.galea(o, "oro"); M.penacho(o, True, .1)
        for s in (1, -1): [o.malla([punto(M.CASCO, .15 + .006 * math.sin(i) + dz, 90 + s * (8 + i * 11 + da), .008, 2.25) for da, dz in ((-5, 0), (0, .009), (7, .012), (2, -.002))], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], "g_metal") for i in range(8)]
    def gala(o): capa(o, dibujo=greca, W=(.33, .64)); banda(o, "g_capa", "g_metal"); charreteras(o, False, placa="oro"); espada(o, .5, "cuero", curva=0., incl=-12)
    return M, (M.torso, M.cadera, M.faldellin, M.pierna, M.brazo, M.unicos, gala), cab, None, T


def ZAL():
    M = _de("zal_obreros"); T = telas((128, 30, 32), (40, 44, 50), (46, 44, 46), (150, 34, 34), (204, 156, 72), cinta=(26, 40, 62), cinta2=(224, 214, 190), pelo=(96, 58, 38))
    def cab(o): tapada(o, "cuero2"); media_mascara(o, "rojo", "k_amarillo"); cascara(o, tramo(ROSTRO, .064, .082, .102), "cuero", 8, 172, .0035, 30, 2.2, labio=.002); oculares(o, .083, .036, .115, 18, r=.0195, m="vidrio", aro="laton", base="cuero2"); o.caja((0, .126, .083), (.02, .008, .01), "laton", b=.002); gorra(o, lambda o, q: M.engranaje(o, q, fondo="k_negro", m="g_metal"), vuelo=.02)
    def tarta(o): H = banda(o, "k_verde", "k_amarillo"); M.tartan(o, lambda u, v, d: H(u, v, d + .0004), 1, 6, su=4, sv=22)
    def gala(o): levita(o, .4); cuello_alto(o, "g_capa"); charreteras(o); tarta(o); medallas(o); cinturon(o); espada(o, .7, curva=.03)
    return M, (M.ropa, M.torso, M.cadera, M.pierna, M.brazo, M.unicos, gala), cab, radio, T


def ASC():
    M = _de("asc_automata"); T = telas((24, 23, 26), (140, 22, 24), (30, 29, 33), (150, 24, 26), (196, 190, 176), filo=(150, 24, 26), cinta=(150, 24, 26), cinta2=(206, 200, 186), pelo=(30, 30, 32))
    def galones(o, H):         # tres galones y el sello del número en la espalda
        def D(q, pl):
            for i in range(3): v = .1 + i * .06; [o.malla([q(.5, v, 0), q(.5 + s * .4, v + .1, 0), q(.5 + s * .4, v + .138, 0), q(.5, v + .038, 0)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], "g_cinta") for s in (1, -1)]
            c, x, z = pl(.5, .62); w = disco(c, x, z, .1); o.malla([w(math.cos(a), math.sin(a), 0) for a in np.linspace(0, 2 * math.pi, 41)[:-1]], [tuple(range(40))], "g_cinta")
            [o.malla([w(r * math.cos(t + b), r * math.sin(t + b), .0008) for r, b in ((.2, -.8), (.52, -.3), (.86, -.26), (.86, .26), (.52, .3), (.2, .8))], [tuple(range(6))], "linea") for t in (math.pi / 2 + 2 * math.pi * k / 3 for k in range(3))]
        sobre(o, H, D)
    def cab(o):
        M.cuello(o); piel(o, M.CASCO, "grafito", 30, 2.35); cascara(o, tramo(M.CASCO, .035, .052, .07), "hueso", 20, 160, .012, 22, 2.35); lente(o, (.0, .126, .088), .03, .036); [lente(o, (s * .052, .108, .092), .012, .022) for s in (1, -1)]; [o.caja((-.022 + i * .011, .122, .048), (.005, .006, .016), "negro") for i in range(5)]
        for s in (1, -1): o.cil((s * .094, -.004, .075), .03, .02, "hueso", "x", 20, b=.005); o.cil((s * .104, -.004, .075), .018, .01, "carmesi", "x", 16, b=.003)
        o.tubo([(.104, -.02, .09), (.112, -.05, .24), (.114, -.065, .4)], .0032, "junta", 6); PEL = PELO[:]; PELO[:] = [(.09, 0, -.004, .08, .1), (.112, 0, -.006, .084, .102)]; gorra(o, lambda o, q: [o.malla([q(r * math.cos(w + b), r * math.sin(w + b), .001) for r, b in ((.15, -.9), (.95, -.3), (.95, .3), (.15, .9))], [(0, 1, 2, 3)], "carmesi") for w in (math.pi / 2 + 2 * math.pi * k / 3 for k in range(3))], vuelo=.036, laurel=False, aro=True); PELO[:] = PEL
    def gala(o): capa(o, dibujo=galones, borde="carmesi", W=(.34, .62), y0=.2); cuello_alto(o); charreteras(o, False, d=.034, placa="g_gorra"); cordones(o)
    return M, (M.torso, M.cadera, M.pierna, M.brazo, gala), cab, None, T


def SHD():
    M = _de("shd_caudales"); T = telas((22, 62, 50), (150, 158, 148), (24, 56, 48), (18, 38, 34), (200, 162, 90), cinta=(120, 28, 30), cinta2=(212, 220, 210), pelo=(22, 22, 26), piel_=(150, 146, 138))
    def olas(o, H):
        def D(q, pl):
            for k in range(3): X = np.linspace(.05, .95, 34); w = lambda x, k=k: .07 + k * .05 + .014 * math.sin(x * 40 + k * 2); [o.malla([q(a, w(a) - .009, 0), q(b, w(b) - .009, 0), q(b, w(b) + .009, 0), q(a, w(a) + .009, 0)], [(0, 1, 2, 3)], "g_hilo" if k != 1 else "marfil") for a, b in zip(X, X[1:])]
            M.presa(o, lambda x, y, d: q(.5 + x * .24, .62 + y * .1, d), "g_metal")
        sobre(o, H, D)
    def cab(o): tapada(o, "tela2"); media_mascara(o, "marfil", "laton", lisa=True); visor_corrido(o, ROSTRO, .068, .1, 64, "visor", "laton", .0045); [o.tubo([punto(ROSTRO, .083, 90 - s * g, .0055, 2.2) for g in (10, 24, 40)], .003, "luz", 6) for s in (1, -1)]; gorra(o, lambda o, q: M.presa(o, lambda x, y, d: q(x * .8, y * .8, d), "jade2"), vuelo=.02)
    def gala(o): capa(o, dibujo=olas, W=(.33, .6)); cuello_de_piel(o); charreteras(o); cordones(o); medallas(o); cinturon(o)
    return M, (C.tela, M.torso, M.cadera, M.pierna, M.brazo, M.unicos, gala), cab, None, T


def ZJP():
    M = _de("zjp_samurais"); T = telas((132, 24, 28), (28, 32, 46), (132, 24, 28), (24, 26, 36), (212, 164, 76), cinta=(168, 28, 36), cinta2=(206, 203, 193))
    def mon(o, H): sobre(o, H, lambda q, pl: M.mon(o, *pl(.5, .64), .115, "g_metal", .0006)); [o.tubo([H(u, .06 + .02 * k + .012 * math.sin(u * 30 + k), .002) for u in np.linspace(.04, .96, 60)], .0024, "g_hilo", 5) for k in range(3)]
    def cab(o):                # kabuto con la medialuna grande de oro
        M.kabuto(o, "rojo", "oro"); M.menpo(o, "indigo2", "hueso", "cordon2"); A = np.linspace(-118, 118, 40); f = lambda a, r: V([math.sin(math.radians(a)) * r, .142 + .012 * math.cos(math.radians(a)), .27 - math.cos(math.radians(a)) * r]); g = lambda a: .036 * math.cos(math.radians(a) * 90 / 124) ** .8 + .002; v = [p + V([0, e, 0]) for a in A for p, e in ((f(a, .118 - g(a)), 0), (f(a, .118 - g(a) * .5), .007), (f(a, .12), 0), (f(a, .118 - g(a) * .5), -.005))]
        n = len(A); cerrar(o, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple((n - 1) * 4 + j for j in range(4))], "oro"); torno(o, (0, .15, .168), [(.0005, .012), (.018, .01), (.024, .004), (.024, -.012)], "g_metal", "y", 24)
    def gala(o): capa(o, .5, (.34, .52), dibujo=mon, vuelo=.07); banda(o, "cordon2", "oro"); cinturon(o, None)
    return M, (C.tela, M.torso, M.cadera, M.kusazuri, M.pierna, M.brazo, M.unicos, gala), cab, None, T


FACCIONES = dict(EFE=EFE, NAS=NAS, FCU=FCU, APF=APF, HSN=HSN, NRE=NRE_, ZAL=ZAL, ASC=ASC, SHD=SHD, ZJP=ZJP)


def de(f):
    """La obra de una facción, con la forma de un módulo."""
    M, comunes, cab, espalda, T = FACCIONES[f]()
    def nada(o): o.caja((0, .12, -.05), (.05, .02, .03), "g_metal", b=.004)      # queda adentro del cuerpo
    def arma(o):               # el fusil de su infantería, con la correa y el grabado de oro
        n = len(o.partes); M.arma_asalto(o)
        for p in o.partes[n:]: p["hueso"], p["juego"] = p["hueso"].replace("@asalto", "@" + CLASE), p["juego"].replace("_asalto", "_" + CLASE)
        for k in [k for k in o.copias if k.endswith("_asalto")]: o.copias[k.replace("_asalto", "_" + CLASE)] = o.copias.pop(k)
    def construir():
        C.CLASES, C.SITIO = (CLASE,), {CLASE: (3., 0., 0.)}; espejo = ESPEJO + (("torso_l", "cadera_l", "pie", "brazo", "antebrazo") if f == "ASC" else ())
        o = C.armar({"cab_general": cab, "moc_general": espalda or nada, "arma_general": arma}, comunes, espejo, LIBRES); hay = {p["juego"] for p in o.partes}
        for k in [k for k in o.copias if k not in hay]: del o.copias[k]
        return o
    return types.SimpleNamespace(MATS={**T, **M.MATS, **T}, ESC=ESC, construir=construir)
