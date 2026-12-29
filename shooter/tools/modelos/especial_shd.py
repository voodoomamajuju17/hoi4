"""Arma especial y dron del SHD. Ariete Pojia: tubo gordo de chapa gris y laca jade con abrazaderas, boca de esclusa con compuerta que sube,
escudo de hoja de represa, manómetro a la vista y mochila con el tanque redondo. Tongxin: cajón cuadrado con cuatro hélices enjauladas y un
solo ojo que barre el piso."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, tor, cerrar
from shd_caudales import rombo
from armas import prisma, empunadura, guardamonte, gatillo
from armas_shd import MATS as M0
from especial_asc import plano, pinta, loft, anillo, viga, helice, taco, tornillo, lamina, liso, copias, talle, I4, ESPEJO

MATS = {k: dict(v, ba=0.) for k, v in M0.items()}
MATS["jade"].update(c=(46, 106, 90), c2=(38, 91, 78), pan=0., cm=.6, cb=.25, r=.26, g=.42, s=.7); MATS["grafito"].update(pan=0., g=.24); MATS["laton"].update(g=.25); MATS["naranja"].update(c=(196, 88, 26), r=.42, g=.45)
MATS.update(cemento=dict(c=(118, 123, 121), c2=(104, 110, 108), cm=.7, cu=.5, cb=.25, r=.52, me=.25, g=.45, s=.7, ba=0., fi=(166, 172, 170)), corrugado=dict(c=(20, 22, 24), r=.62, me=0., g=.2, s=.5, ba=0., fi=(58, 62, 64)),
            rojo=dict(c=(176, 34, 30), r=.45, g=0., s=.3, ba=0., pin=True), verdeola=dict(c=(26, 128, 88), r=.45, g=0., s=.3, ba=0., pin=True), hueso=dict(c=(206, 212, 202), r=.5, g=0., s=.35, ba=0., pin=True),
            aguamar=dict(c=(0, 132, 104), r=.25, g=0., s=0., ba=0., em=1.), zverde=dict(c=(0, 122, 34), r=.3, g=0., s=0., ba=0., em=1.), zroja=dict(c=(168, 10, 6), r=.3, g=0., s=0., ba=0., em=1.), esfera=dict(c=(12, 26, 26), r=.3, me=0., g=0., s=0., ba=0.))
MATS["jade"]["lu"] = .5; MATS["jade2"] = dict(MATS["jade2"], lu=.5); MATS["laton"]["lu"] = .5; MATS["cemento"]["lu"] = .75
_C, _L = ("laton", "esfera", "hueso", "zverde", "zroja", "aguamar", "naranja", "grafito", "jade2", "cemento"), ("cemento", "jade", "grafito", "goma", "gris")
MATS.update({k + "C": dict(MATS[k]) for k in _C}); MATS.update({k + "L": MATS[k] for k in _L})      # C: lo que se ve desde la mira, con más lugar en el atlas; L: la mochila, con menos
CHICO = {**{k + "C": 1.4 for k in _C}, "jadeL": .8, "cementoL": .7, "grisL": .6, "grafitoL": .4, "gomaL": .4, "goma": .8}
ZC, R, N = .108, .058, 24


def aro(o, P, m, n=N): o.torno((0, 0, ZC), P, m, "y", n, tapas=False)


def lado(o, y, g, d=0., r=R):
    """Se para sobre el tubo en el ángulo g: x a lo largo (se lee derecho de los dos lados), y para arriba, z para afuera."""
    a = math.radians(g); n = V([math.cos(a), 0, math.sin(a)]); u = V([0, 1. if n[0] >= 0 else -1., 0]); plano(o, V([0, y, ZC]) + n * (r + d), u, np.cross(n, u))


def olas(o, r, n=16, e=.0002, k=.86, q=9):
    """Círculo de olas: roja arriba, verde abajo, el agua corriendo entre las dos. Sobre el plano en el que se está parado."""
    pinta(o, [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)], "hueso", e); w = lambda x: .17 * math.sin(x * 4.6 + .5); X = np.linspace(-k * .985, k * .985, q); c = lambda x: math.sqrt(max(k * k - x * x, 0))
    for s, m in ((1, "rojo"), (-1, "verdeola")):
        for a, b in zip(X, X[1:]): p, q = [w(t) + s * .075 for t in (a, b)]; P = [(a, p), (b, q), (b, s * max(c(b), s * q)), (a, s * max(c(a), s * p))]; pinta(o, [(x * r, y * r) for x, y in (P if s > 0 else P[::-1])], m, e + .0004)
        for a, b in zip(X[2:-2], X[3:-2]): p, q = [w(t) + s * .36 for t in (a, b)]; pinta(o, [(x * r, y * r) for x, y in ((a, p - .032), (b, q - .032), (b, q + .032), (a, p + .032))], "hueso", e + .0008)


def medalla(o, r, m="laton", n=18, **q):
    """Chapa redonda con el círculo de olas."""
    o.torno((0, 0, 0), [(r * 1.16, -.006), (r * 1.12, .0014), (r * .95, .0012)], m, "z", n, tapas=False); olas(o, r, n, .0018, **q)


def suaves(P, n=4):
    P = V(P, float); q = []
    for u in np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1): i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    return V(q)


def corrugada(o, P, r, paso=.0082, k=7, m="corrugado", cola=None):
    """Manguera corrugada: anillos gordos y flacos a paso parejo, con boquilla de latón en cada punta. cola (t, paso): desde esa fracción del largo va más espaciada."""
    q = suaves(P, 8); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; f, g = cola or (1., paso); t = [0.]; a = None; v = []
    while t[-1] < d[-1]: t.append(t[-1] + (paso if t[-1] < f * d[-1] else g))
    n = len(t) // 2 * 2 + 1; t = np.interp(np.linspace(0, len(t) - 1, n), range(len(t)), t); t *= d[-1] / t[-1]; q = V([np.interp(t, d, q[:, i]) for i in range(3)]).T
    for i, p in enumerate(q):
        u = q[min(i + 1, n - 1)] - q[max(i - 1, 0)]; u /= np.linalg.norm(u); a = np.cross(u, (0, 0, 1.) if a is None else np.cross(a, u)); a /= np.linalg.norm(a); b = np.cross(a, u); z = r * (1. if i % 2 else .76); v += [p + z * (a * math.cos(2 * math.pi * j / k) + b * math.sin(2 * math.pi * j / k)) for j in range(k)]
    cerrar(o, v, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) if i % 2 else (i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j, i * k + j) for i in range(n - 1) for j in range(k)] + [tuple(range(k - 1, -1, -1)), tuple((n - 1) * k + j for j in range(k))], m)
    for i, h in ((0, 1), (n - 1, -1)): u = q[i + h * 2] - q[i]; u /= np.linalg.norm(u); o.tubo([q[i] - u * .004, q[i] + u * .014], r * 1.26, "laton", 11)


def visor(o, a, b, r, k=.62, n=8):
    """Tubo de vidrio con el agua adentro: k dice hasta dónde llega."""
    a, b = V(a, float), V(b, float); d = b - a; o.tubo([a, a + d * k], r, "agua", n); o.tubo([a + d * k, b], r, "vidrio", n); [o.tubo([p - d * .05, p + d * .05], r * 1.45, "laton", n) for p in (a, b)]


def volante(o, r, m="naranja", n=14):
    """Volante de válvula sobre el plano."""
    tor(o, (0, 0, .012), r, r * .13, m, "z", n, 4); o.torno((0, 0, 0), [(r * .26, -.004), (r * .26, .013), (r * .14, .0165)], "acero", "z", 6)
    for k in range(3): o.mover(mat(rot("z", 120 * k + 20), (0, 0, .0118))); o.caja((r * .55, 0, 0), (r * .86, r * .19, r * .12), m); o.volver()


def dial(o, r, luz=True, n=24):
    """Manómetro mirando a -y, parado en su centro: caja, aro, cara oscura, zona verde (justo) y roja (desborde)."""
    o.torno((0, 0, 0), [(r * .93, -.0004), (r * .96, -.0065), (r * 1.06, -.0065), (r * 1.14, -.002), (r * 1.1, .017)] if luz else [(r * .94, -.004), (r * 1.07, -.006), (r * 1.12, .012)], "laton", "y", n, tapas=False); o.torno((0, 0, 0), [(.0002, -.0006), (r * .95, -.0006)], "esfera", "y", n, tapas=False); o.torno((0, 0, 0), [(r * 1.1, .0165), (.0002, .021)], "grafito", "y", 12, tapas=False) if luz else None
    plano(o, (0, -.0007, 0), (1, 0, 0), (0, 0, 1)); A = lambda g, q: (q * r * math.sin(g), q * r * math.cos(g))
    def arco(a, b, q0, q1, m, k, e=.0003): T = np.linspace(a, b, k + 1); [pinta(o, [A(t, q0), A(t, q1), A(s, q1), A(s, q0)], m, e) for s, t in zip(T, T[1:])]
    arco(.35, 1.35, .66, .84, "zverde", 6 if luz else 3); arco(1.35, 2.2, .66, .84, "zroja", 5 if luz else 3); arco(-2.2, .35, .78, .84, "hueso", 12 if luz else 6)
    for i in range(11) if luz else (0, 5, 10): g = -2.2 + i * .44; L = .56 if i % 5 == 0 else .66; w = .02 if i % 5 else .034; s, c = math.sin(g), math.cos(g); pinta(o, [(r * (q * s + z * c), r * (q * c - z * s)) for q, z in ((L, w), (.9, w), (.9, -w), (L, -w))], "hueso", .0006)
    if luz: arco(2.6, 3.68, .3, .5, "aguamar", 5); pinta(o, [(0, -.86 * r), (.12 * r, -.72 * r), (0, -.58 * r), (-.12 * r, -.72 * r)], "naranja", .0004)
    o.volver()


# -- Ariete Pojia -------------------------------------------------------------------------------------------------------
def arma(T):
    o = T.en("arma", "cuerpo")
    # tubo: culata abovedada, chapas gris cemento y laca jade alternadas, tobera
    aro(o, [(.0002, -.236), (.026, -.2335), (.043, -.224), (.051, -.208), (.052, -.196)], "cemento"); o.torno((0, 0, ZC), [(.0002, -.2425), (.0125, -.2415), (.0145, -.233)], "laton", "y", 10, tapas=False); aro(o, [(.05, -.2), (R, -.196), (R, -.047)], "jade"); aro(o, [(R - .002, -.05), (R - .002, .158)], "cemento"); aro(o, [(R, .155), (R, .305)], "jade"); aro(o, [(R - .002, .302), (R - .002, .43), (.0665, .478), (.0695, .53)], "cemento")
    for y, w in ((-.047, .012), (.155, .012), (.303, .009)):
        aro(o, [(R - .003, y - w), (R + .004, y - w * .8), (R + .004, y + w * .8), (R - .003, y + w)], "grafito")
        for g in (62, 118) if y < .3 else (): lado(o, y, g, .004); o.caja((0, 0, .003), (w * 1.7, .02, .009), "gris", afina=(.86, .8)); tornillo(o, (0, 0, .0072), .0052, "laton", "z", 1, .003); o.volver()
    talle(o, "C", MATS, lambda: lomo(o)); flanco(o); izquierda(o); bajo(o); boca(o); escudo(o)
    compuerta(T.en("arma", "compuerta")); o = T.en("arma", "aguja"); talle(o, "C", MATS, lambda: aguja(o, RM)); o = T.en("arma", "mochila"); talle(o, "L", MATS, lambda: mochila(o))


MAN, RM = V([-.05, .16, .205]), .031          # el manómetro: centro y radio


def aguja(o, r):
    """Aguja del manómetro: apunta para arriba, gira en y. La cola corta hace de contrapeso."""
    cerrar(o, [(x, y, z) for y in (-.0026, -.0014) for x, z in ((-.0017, -.3 * r), (.0017, -.3 * r), (.0022, 0), (.0004, .82 * r), (-.0004, .82 * r), (-.0022, 0))], [(0, 1, 2, 3, 4, 5), (11, 10, 9, 8, 7, 6)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)], "naranja"); o.torno((0, 0, 0), [(.0002, -.0042), (.0036, -.0034), (.0042, -.0008)], "laton", "y", 8, tapas=False)


def lomo(o):
    """Arriba: el manómetro grande, levantado y adelantado para que se lea desde la mira, y un espinazo bajo con las barras del código."""
    x, y, z = MAN; o.mover(mat(None, MAN)); dial(o, RM); o.volver(); o.torno((x + .004, y + .009, 0), [(.0125, .13), (.0125, .143), (.0085, .147), (.0085, z - .026)], "laton", "z", 10, tapas=False); viga(o, (x, y + .014, z - .012), (x + .021, y + .056, .1545), .014, .009, "grafito", 0); o.caja((x + .004, y + .009, .16), (.0225, .02, .005), "jade2", b=.0008)
    prisma(o, [(.085, .16), (.29, .16), (.288, .1695), (.278, .174), (.098, .174), (.087, .1695)], .03, "jade2", .0025); prisma(o, [(-.176, .158), (-.062, .158), (-.066, .169), (-.082, .1725), (-.158, .1725), (-.172, .168)], .036, "cemento", .0025)
    plano(o, (0, 0, .174), (1, 0, 0), (0, 1, 0))
    for i, F in enumerate(((1, 0, 1), (1, 1, 0), (0, 0, 1), (1, 0, 0))):      # trigramas: barra entera o partida
        for j, k in enumerate(F): y = .112 + i * .043 + j * .0075; [pinta(o, [(a, y - .0018), (b, y - .0018), (b, y + .0018), (a, y + .0018)], "hueso") for a, b in (((-.0095, .0095),) if k else ((-.0095, -.0016), (.0016, .0095)))]
        o.caja((0, .1355 + i * .043, .0002), (.02, .0032, .0022), "aguamar") if i < 3 else None
    o.volver(); [tornillo(o, (s * .0135, y, .172), .0032, "laton") for s, y in ((1, -.152), (-1, -.09))]; o.caja((0, -.121, .1735), (.02, .036, .003), "grafito"); [o.caja((0, -.134 + i * .0086, .1756), (.016, .003, .0014), "aguamar") for i in range(4)]


def flanco(o):
    """Los dos lados: círculo de olas en la chapa jade, chapas remachadas y rombos."""
    for g in (4, 176): lado(o, .229, g, .0016); medalla(o, .026); o.volver(); lado(o, .352, g + (6 if g < 90 else -6), -.0016); [rombo(o, lambda x, y, d, k=k: (k * .017 + x * .0062, y * .0085, d + .0004), "hueso", 0., None) for k in (-1, 0, 1)]; o.volver()
    # derecha: el visor de nivel y la válvula
    visor(o, (.0635, -.028, ZC + .012), (.0635, .118, ZC + .012), .0062, .64); lado(o, .046, 344, -.001); o.caja((0, 0, .0008), (.118, .026, .0036), "gris", afina=(.97, .88)); [tornillo(o, (s * .052, 0, .0026), .0034, "laton") for s in (1, -1)]; [pinta(o, [(-.036 + i * .012, -.007), (-.031 + i * .012, -.007), (-.027 + i * .012, .007), (-.032 + i * .012, .007)], "hueso", .0028) for i in range(6)]; o.volver()
    lado(o, -.118, 8, 0.); o.torno((0, 0, 0), [(.021, -.004), (.0205, .004), (.012, .0055), (.0115, .0098), (.0003, .0102)], "grafito", "z", 16, tapas=False); o.mover(mat(None, (0, 0, .009))); volante(o, .0235); o.volver(); o.volver()


def izquierda(o):
    """Las dos mangueras a la mochila: salen del colector y corren por el flanco hasta atrás."""
    prisma(o, [(.078, .058), (.142, .058), (.146, .066), (.146, .11), (.138, .118), (.086, .118), (.078, .108)], .024, "cemento", .003, -.0625); prisma(o, [(.09, .068), (.134, .068), (.134, .108), (.09, .108)], .004, "jade2", .001, -.0755)
    plano(o, (-.0776, .112, .088), (0, -1, 0), (0, 0, 1)); [pinta(o, [(-.013 + k * .0095, -.012), (-.0075 + k * .0095, -.012), (-.0075 + k * .0095, .012 - k * .006), (-.013 + k * .0095, .012 - k * .006)], "hueso") for k in range(3)]; o.volver(); [tornillo(o, (-.0774, y, z), .003, "laton", "x", -1) for y, z in ((.096, .103), (.128, .073))]
    for z, x in ((.1005, -.069), (.0735, -.066)): corrugada(o, [(x - .003, .08, z), (x - .008, .03, z - .003), (x - .006, -.05, z - .001), (x - .004, -.13, z - .004), (x + .004, -.2, z - .012), (x + .012, -.262, z - .03)], .0112, .0075, 12, cola=(.42, .0175))
    o.caja((-.071, -.05, .087), (.03, .014, .058), "gris"); tornillo(o, (-.0855, -.05, .087), .0045, "laton", "x", -1, .002)


def bajo(o):
    liso(o, lambda: empunadura(o, -.018, .033, .36, .102, .03, "goma", "laton", "jade2")); guardamonte(o, -.014, .026, .032, .005, "acero", .0105); o.mover(mat(None, (0, .001, .042))); gatillo(o, "laton"); o.volver()
    prisma(o, [(-.066, .064), (.25, .064), (.246, .052), (.232, .042), (.178, .042), (.152, .05), (.112, .05), (.098, .035), (.034, .031), (-.03, .032), (-.056, .045)], .029, "cemento", .003); prisma(o, [(-.06, .066), (.24, .066), (.236, .0555), (-.057, .0555)], .042, "jade2", .002)
    for s in (1, -1): [tornillo(o, (s * .0146, y, z), .0034, "laton", "x", s) for y, z in ((-.038, .05), (.224, .0485))]; tornillo(o, (s * .0146, .016, .0455), .0052, "acero", "x", s, .002)
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 16, 2.6); [taco(o, (0, .0162, -.012 - i * .0095), (.0215, .003, .0045), "goma") for i in range(4)]; piel(o, [(-.066, 0, 0, .013, .0154), (-.0625, 0, 0, .0158, .0185), (-.054, 0, 0, .0156, .0182)], "laton", 14, 2.8); piel(o, [(-.002, 0, 0, .0155, .0182), (.013, 0, 0, .0165, .02)], "grafito", 14, 2.8); o.volver()


def ocho(a, b, c):
    """Contorno de dieciséis puntos: rectángulo de medio ancho a y medio alto b con las esquinas cortadas en c, con los puntos medios."""
    P = V([(a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b)], float); return V([p for i in range(8) for p in (P[i], (P[i] + P[(i + 1) % 8]) / 2)])


def ronda(P, r): A = np.arctan2(P[:, 1], P[:, 0]); return np.c_[np.cos(A), np.sin(A)] * r
def alto(P): return P + V([0, ZC])


def boca(o):
    """Marco de esclusa: brida cuadrada, guías donde corre la compuerta, pistones y la tobera con su luz."""
    E = ocho(.09, .07, .014); anillo(o, alto(E), alto(ronda(E, .055)), .524, .55, "cemento", .003); aro(o, [(.0585, .5495), (.0575, .553), (.0505, .553)], "grafito"); aro(o, [(.0505, .553), (.043, .47), (.0002, .47)], "negro", 18); aro(o, [(.0444, .4985), (.0424, .474)], "aguamar", 18)
    for k in range(4): a = math.pi / 2 * k + .785; o.torno((math.cos(a) * .0285, .47, ZC + math.sin(a) * .03), [(.0105, 0), (.009, .013), (.0055, .003)], "laton", "y", 7, tapas=False)
    o.torno((0, .47, ZC), [(.0135, 0), (.011, .019), (.006, .004)], "laton", "y", 10, tapas=False)
    for s in (1, -1):
        viga(o, (s * .0895, .567, .034), (s * .0895, .567, .236), .007, .04, "grafito", 0, (0, 1, 0)); viga(o, (s * .0825, .585, .034), (s * .0825, .585, .236), .015, .006, "gris", 0, (0, 1, 0))
        o.torno((s * .1035, .537, 0), [(.0095, .06), (.0095, .158), (.005, .1585)], "grafito", "z", 8, tapas=False); o.torno((s * .1035, .537, 0), [(.0052, .156), (.0052, .222)], "acero", "z", 6, tapas=False); viga(o, (s * .088, .537, .222), (s * .112, .537, .222), .016, .009, "laton", 0); viga(o, (s * .088, .537, .058), (s * .112, .537, .058), .018, .012, "laton", 0)
    viga(o, (-.092, .568, .0345), (.092, .568, .0345), .04, .008, "grafito", 0); viga(o, (-.0935, .551, .2315), (.0935, .551, .2315), .01, .012, "naranja", .0014)          # umbral y dintel: la hoja sube por delante


def compuerta(o):
    """Hoja de la boca: chapa jade con costillas y el círculo de olas; el origen, en su centro. Sube en z: con 0,13 deja la brida entera a la vista y no llega a la línea de mira."""
    h = .0555; P = ocho(.0775, h, .004)[::2]; Q = ocho(.0755, h - .002, .004)[::2]; loft(o, [(-.0055, P), (.0035, P), (.0055, Q)], "jade")
    for z in (-.0455, .0455): viga(o, (-.069, .0075, z), (.069, .0075, z), .006, .012, "cemento", 0)
    for x in (-.0605, .0605): viga(o, (x, .007, -.04), (x, .007, .04), .012, .005, "cemento", 0, (0, 1, 0))
    for z in (-.018, .018): [viga(o, (s * .033, .0066, z), (s * .055, .0066, z), .005, .008, "cemento", 0) for s in (1, -1)]
    plano(o, (0, .0066, 0), (-1, 0, 0), (0, 0, 1)); medalla(o, .0305, "laton", 22); o.volver(); [tornillo(o, (x, .0105, z), .0036, "laton", "y", 1, .0016) for x, z in ((-.056, .0455), (.056, .0455), (-.056, -.0455), (.056, -.0455))]
    plano(o, (0, -.0056, 0), (1, 0, 0), (0, 0, 1)); [pinta(o, [(-.07, z - .003), (.07, z - .003), (.07, z + .003), (-.07, z + .003)], "hueso") for z in (-.034, -.021)]; o.volver()


def escudo(o):
    """Hoja de represa alrededor del tubo: costillas acostadas y el canto claro."""
    E = ocho(.117, .083, .026); D = V([0, -.008]); anillo(o, alto(E) + D, alto(ronda(E, .055)), .396, .4045, "jade", .002); aro(o, [(R - .003, .385), (R + .011, .392), (R - .003, .416)], "grafito")
    for s in (1, -1):
        for z, a, b in ((-.055, .058, .1), (-.03, .068, .111), (-.004, .072, .111), (.022, .07, .111), (.045, .062, .1)): viga(o, (s * a, .4065, ZC + z), (s * b, .4065, ZC + z), .006, .009, "cemento", 0)
        viga(o, (s * .1165, .4, ZC - .062), (s * .1165, .4, ZC + .046), .005, .015, "cemento", 0, (0, 1, 0)); viga(o, (s * .066, .3925, .066), (s * .108, .3925, .066), .007, .01, "grafito", 0); viga(o, (s * .066, .3925, .142), (s * .108, .3925, .142), .007, .01, "grafito", 0)
        [tornillo(o, (s * x, .3965, ZC + z), .004, "laton", "y", -1, .002) for x, z in ((.1, .058),)]; pinta_atras(o, [(s * .0885 + a, ZC - .004 + b) for a, b in ((0, -.017), (.0105, 0), (0, .017), (-.0105, 0))])


def pinta_atras(o, P): plano(o, (0, .396, 0), (1, 0, 0), (0, 0, 1)); pinta(o, P, "hueso"); o.volver()


def mochila(o):
    """Bastidor, tanque redondo, botella de presión, dos manómetros y el volante. Crece para -y."""
    o.caja((0, -.014, 0), (.27, .018, .42), "grafito", b=.006); [o.caja((s * .075, -.004, .01), (.07, .012, .34), "goma", afina=(.9, .97)) for s in (1, -1)]; [viga(o, (s * .118, -.028, -.2), (s * .118, -.028, .2), .02, .014, "cemento", 0, (0, 1, 0)) for s in (1, -1)]
    X, Z = -.042, -.045; t = lambda P, m, n=20: o.torno((X, 0, Z), [(r, -y) for r, y in P[::-1]], m, "y", n, tapas=False)
    t([(.117, .022), (.118, .07)], "jade"); t([(.118, .07), (.118, .11)], "cemento"); t([(.118, .108), (.112, .13), (.09, .1465), (.05, .156), (.0002, .158)], "jade"); t([(.116, .06), (.1235, .063), (.1235, .079), (.116, .082)], "grafito"); t([(.116, .1), (.1225, .107), (.116, .114)], "laton")
    plano(o, (X, -.1595, Z), (1, 0, 0), (0, 0, 1)); medalla(o, .047, "laton", 18, k=.78, q=6); o.volver()
    # botella de presión con sus zunchos
    B = lambda P, m, n=14: o.torno((.122, -.066, 0), P, m, "z", n, tapas=False); B([(.0002, -.21), (.03, -.203), (.04, -.18), (.04, .1), (.031, .13), (.013, .142), (.013, .156)], "cemento"); [B([(.0435, z - .009), (.0435, z + .009), (.0395, z + .0092)], m) for z, m in ((-.14, "grafito"), (.07, "jade"))]
    B([(.017, .15), (.017, .168), (.01, .172), (.01, .186)], "laton", 10); plano(o, (.122, -.066, .184), (1, 0, 0), (0, 1, 0)); volante(o, .034, n=11); o.volver(); visor(o, (.122, -.112, -.115), (.122, -.112, .04), .006, .7, 6)
    # colector con los dos manómetros
    prisma(o, [(-.024, .095), (-.075, .095), (-.09, .11), (-.09, .16), (-.078, .175), (-.024, .175)], .19, "cemento", .005, -.045); o.tubo([(X, -.075, .096), (X, -.075, .06)], .014, "laton", 8); o.tubo([(.045, -.055, .15), (.1, -.06, .165), (.122, -.066, .164)], .0085, "laton", 8)
    for x, k in ((-.095, .9), (.004, .2)):
        o.mover(mat(None, (x, -.1, .137))); dial(o, .034, False, 14); plano(o, (0, -.0018, 0), (math.cos(k), 0, -math.sin(k)), (math.sin(k), 0, math.cos(k))); cerrar(o, [(-.0072, -.004, -.001), (.0072, -.004, -.001), (0, .03, -.001), (-.0056, -.003, .0022), (.0056, -.003, .0022), (0, .0275, .0014)], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], "naranja"); o.volver(); o.torno((0, 0, 0), [(.0002, -.0062), (.0062, -.005), (.007, -.0008)], "laton", "y", 8, tapas=False); o.volver()
    [o.caja((-.045, -.0905, z), (.012, .002, .01), m) for z, m in ((.156, "aguamar"), (.137, "aguamar"), (.118, "zroja"))]
    for i, x in enumerate((.03, .062)): corrugada(o, [(x - .02, -.05 - i * .03, -.17), (x + .01, -.05 - i * .03, -.2), (x + .07, -.04 - i * .03, -.212), (.168, -.012 - i * .03, -.196 + i * .012)], .0125, .0165, 6)


# -- Tongxin --------------------------------------------------------------------------------------------------------------
XH, YH, RH = .212, .128, .086


def dron(T):
    o = T.en("dron", "cuerpo"); c = ocho(.08, .15, .012)[::2]; k = ocho(.074, .144, .012)[::2]
    loft(o, [(-.046, k), (-.04, c), (-.006, c)], "cemento", "z"); loft(o, [(-.006, c * .985), (.002, c * .985)], "grafito", "z"); loft(o, [(.002, c), (.036, c), (.043, k)], "jade", "z")
    # tapa: chapa lisa, cierres y rombos
    o.caja((0, -.03, .0445), (.108, .17, .005), "jade2", b=.0016); [tornillo(o, (s * .047, y, .0468), .0038, "laton") for s in (1, -1) for y in (-.108, .048)]; plano(o, (0, -.03, .0471), (1, 0, 0), (0, 1, 0)); [rombo(o, lambda x, y, d, j=j: (x * .012, y * .0165 + j * .042, d), "hueso", .0002, None) for j in (-1, 0, 1)]; o.volver(); [o.caja((s * .036, -.03, .0475), (.004, .09, .0016), "aguamar") for s in (1, -1)]
    [o.caja((s * .03, .098, .0435), (.03, .02, .004), "grafito", b=.001) for s in (1, -1)]; o.caja((0, -.137, .046), (.05, .016, .012), "grafito", b=.003)
    for s in (1, -1):
        plano(o, (s * .0801, 0, .02), (0, s, 0), (0, 0, 1)); medalla(o, .0155, n=14); o.volver(); [taco(o, (s * .0805, y, -.022), (.003, .011, .018), "negro") for y in (-.032, -.016, 0, .016, .032)]
    j = copias(T, "dron", "cuerpo", (I4, ESPEJO, np.diag([1., -1., 1., 1.]), np.diag([-1., -1., 1., 1.])), "jaula"); y = YH; viga(j, (.07, y, .002), (.128, y, .002), .042, .026, "gris", .003); viga(j, (.084, y, .002), (.096, y, .002), .05, .034, "grafito", .003); [viga(j, (.1, y + d, .002), (.116, y + d, .002), .003, .01, "aguamar", 0) for d in (-.0225, .0225)]; jaula(j, XH, y, 1); o = T.en("dron", "cuerpo")
    plano(o, (0, -.1501, 0), (1, 0, 0), (0, 0, 1)); [taco(o, (x, -.024, .0005), (.013, .022, .003), "negro") for x in (-.045, -.0225, 0, .0225, .045)]; o.volver(); o.caja((0, -.151, .02), (.09, .003, .007), "zroja"); o.caja((0, -.1505, .02), (.1, .003, .014), "grafito")
    panza(o); frente(o); helice(T.en("dron", "helice"), RH - .006, "marfil2", "grafito", 4, .024, "naranja", .012, 30, 12, .004, .0024, .006); ojo(T.en("dron", "ojo"))


def jaula(o, x, y, s):
    """Jaula cuadrada de una hélice: marco jade con esquinas grises, barrotes abajo y arriba."""
    E = ocho(.1, .1, .02); C = V([x, y]); anillo(o, E + C, ronda(E, RH + .004) + C, -.016, .018, "jade", .003, "z")
    for a in range(4): g = math.radians(45 + 90 * a); u = V([math.cos(g), math.sin(g), 0]); p = V([x, y, .001]) + u * .1245; viga(o, p - V([0, 0, .0195]), p + V([0, 0, .0205]), .034, .012, "cemento", 0, tuple(u))
    for z, m, n in ((-.0145, "gris", 2), (.0195, "gris", 2)):
        for k in range(n): g = math.radians(45 + 90 * k if z < 0 else 90 * k); u = V([math.cos(g), math.sin(g), 0]); q = .118 if z < 0 else .0965; c = V([x, y, z]); viga(o, c - u * q, c + u * q, .0055, .004, m, 0)
        for k in range(4) if z > 0 else (): g = math.pi / 2 * k; o.mover(mat(rot("z", 90 * k), (x + .0942 * math.cos(g), y + .0942 * math.sin(g), .0195))); lamina(o, (0, 0, -.003), (.0096, .017, .0065), "grafito", .0016); o.volver()          # el taco que agarra cada punta al marco
    o.torno((x, y, -.0145), [(.05, -.002), (.0535, -.002), (.0535, .002), (.05, .002)], "gris", "z", 10, cerrado=True)
    o.torno((x, y, 0), [(.0002, -.0195), (.0135, -.0185), (.0165, -.013), (.0165, -.002), (.012, .001)], "grafito", "z", 12, tapas=False); o.torno((x, y, -.0195), [(.0002, -.001), (.0074, .0004)], "aguamar", "z", 8, tapas=False); o.caja((x + s * .1005, y, .001), (.003, .05, .008), "aguamar")


def panza(o):
    """Desde abajo: chapa gris con el círculo de olas grande, marco de luz y dos patines rectos."""
    zb = -.0465; o.caja((0, -.03, zb), (.118, .19, .005), "jade2", b=.0016); plano(o, (0, -.035, zb - .0025), (1, 0, 0), (0, -1, 0)); medalla(o, .041, "laton", 24); o.volver()
    for s in (1, -1): o.caja((s * .0475, -.035, zb - .003), (.0045, .1, .002), "aguamar"); [tornillo(o, (s * .0475, y, zb - .0024), .0038, "laton", "z", -1) for y in (-.115, .056)]; viga(o, (s * .066, -.15, -.078), (s * .066, .13, -.078), .011, .009, "grafito", .002); [viga(o, (s * .066, y, -.076), (s * .062, y * .92, -.04), .012, .008, "gris", 0, (0, 1, 0)) for y in (-.1, .09)]; o.caja((s * .066, .127, -.0785), (.0125, .012, .0105), "naranja"); o.caja((s * .066, -.147, -.0785), (.0125, .012, .0105), "naranja")
    plano(o, (0, .046, zb - .0025), (1, 0, 0), (0, -1, 0)); [pinta(o, [(-.022 + i * .012, -.007), (-.0165 + i * .012, -.007), (-.0125 + i * .012, .007), (-.018 + i * .012, .007)], "hueso") for i in range(4)]; o.volver(); [taco(o, (x, -.107, zb - .003), (.009, .02, .002), "negro") for x in (-.03, -.015, 0, .015, .03)]


def frente(o):
    """Horquilla del ojo."""
    for s in (1, -1): viga(o, (s * .043, .145, -.012), (s * .043, .192, -.012), .009, .034, "gris", .002); o.cil((s * .0475, .184, -.012), .011, .005, "laton", "x", 12)
    o.caja((0, .1505, -.012), (.086, .006, .05), "grafito", b=.002); o.caja((0, .151, .026), (.09, .003, .007), "aguamar"); [tornillo(o, (s * .062, .1505, z), .004, "laton", "y", 1, .002) for s in (1, -1) for z in (.026, -.028)]


def ojo(o):
    """El ojo: tambor con una lente grande y la lámpara abajo. Origen en su eje; cabecea en x."""
    o.torno((0, 0, 0), [(.0002, -.03), (.02, -.028), (.03, -.018), (.034, -.002), (.034, .022), (.0305, .03), (.0252, .03), (.0245, .02)], "cemento", "y", 18, tapas=False); o.torno((0, 0, 0), [(.0335, .003), (.0362, .0065), (.0362, .0125), (.0335, .016)], "jade", "y", 18, tapas=False); o.torno((0, 0, 0), [(.0252, .021), (.0165, .0225)], "aguamar", "y", 18, tapas=False); o.torno((0, 0, 0), [(.0178, .019), (.0165, .0285), (.0135, .028)], "laton", "y", 14, tapas=False); o.torno((0, 0, 0), [(.0145, .0255), (.009, .0305), (.0002, .0325)], "visor", "y", 14, tapas=False)
    o.torno((.004, 0, .005), [(.0038, .0295), (.0002, .032)], "aguamar", "y", 8, tapas=False); [o.cil((s * .0345, 0, 0), .009, .006, "grafito", "x", 10) for s in (1, -1)]; viga(o, (-.012, .022, .0345), (.012, .022, .0345), .02, .005, "grafito", 0)


def construir():
    T = Mesa(); arma(T); dron(T); T.o.uv_chico = CHICO; return T.o
