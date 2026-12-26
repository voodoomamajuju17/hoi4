"""Infantería de la EFE para el shooter: gente con uniforme de paño verde, bioacero con nervios de bronce y vetas
encendidas, casco con cresta. Mismas ideas que EFE_infanteria / EFE_marina / EFE_montana, modeladas para verlas de cerca.

Metros, X derecha, Y frente, Z arriba, parados derechos con los brazos abajo, sobre el mismo esqueleto que los autómatas
de la ASC (así comparten animaciones). Un hueso terminado en "~" es tela: convertir.py le reparte los pesos entre los
huesos vecinos según la altura. Los faldones del capote cuelgan de cuatro huesos propios (faR, faL, fpR, fpL).
"""
import math
import numpy as np
from base import Obra, V, mat, rot
from asc_automata import piel, cascara, tor, cerrar, suelto, CLASES, SITIO

ESC = 8.
MATS = {
    "pano": dict(c=(32, 62, 44), c2=(26, 52, 38), cm=.5, cu=.5, cb=.25, r=.93, me=0., g=.12, s=.8, ba=.1, fi=(84, 116, 84)),
    "camo": dict(c=(62, 78, 50), c2=(34, 46, 34), cm=1.05, cu=.55, cb=.03, r=.92, me=0., g=.12, s=.8, ba=.35, fi=(98, 104, 76)),
    "camo2": dict(c=(118, 122, 82), c2=(68, 84, 54), cm=.95, cu=.55, cb=.03, r=.94, me=0., g=.12, s=.8, ba=.3, fi=(146, 146, 112)),
    "malla": dict(c=(30, 36, 32), r=.9, me=0., g=.1, s=.6, ba=0.),
    "verde": dict(c=(66, 92, 58), c2=(46, 70, 48), cm=.7, cu=.5, cb=.06, r=.42, me=.12, g=.6, s=.7, ba=.05, pan=1.1, pl=.25, fi=(168, 160, 108)),
    "verde2": dict(c=(36, 58, 42), r=.5, me=.12, g=.5, s=.7, ba=0., fi=(124, 126, 92)),
    "bronce": dict(c=(146, 102, 48), r=.36, me=.8, g=.45, s=.75, ba=0., fi=(230, 190, 114)),
    "corteza": dict(c=(92, 62, 38), c2=(70, 46, 28), cm=1.4, cu=.5, cb=.15, r=.66, me=0., g=.5, s=.9, ba=.3, fi=(156, 114, 68)),
    "lona": dict(c=(104, 98, 66), c2=(88, 84, 56), cm=.8, cu=.5, cb=.2, r=.94, me=0., g=.3, s=.9, ba=.1, fi=(146, 138, 98)),
    "correa": dict(c=(56, 52, 36), r=.86, me=0., g=.3, s=.6, ba=0., fi=(104, 96, 66)),
    "savia": dict(c=(236, 184, 88), r=.35, g=0., s=0., ba=0., em=.5),
    "acero": dict(c=(104, 106, 102), r=.34, me=.85, g=.5, s=.6, ba=0.),
    "grafito": dict(c=(42, 45, 43), r=.48, me=.5, g=.6, s=.6, ba=0., fi=(130, 130, 120)),
    "goma": dict(c=(28, 29, 27), r=.85, me=0., g=.25, s=.8, ba=.4, fi=(62, 62, 56)),
    "guante": dict(c=(58, 50, 36), r=.84, me=0., g=.35, s=.8, ba=0., fi=(110, 96, 68)),
    "tez": dict(c=(164, 112, 84), r=.58, me=0., g=0., s=.35, ba=0.),
    "vidrio": dict(c=(14, 34, 32), r=.07, me=.4, g=0., s=0., ba=0.),
    "luz": dict(c=(255, 196, 96), r=.2, g=0., s=0., ba=0., em=1.),
    "laton": dict(c=(186, 142, 66), r=.3, me=.9, g=.2, s=.4, ba=0.),
    "insignia": dict(c=(214, 172, 86), r=.45, me=.3, g=0., s=.3, ba=0., pin=True),
    "celeste": dict(c=(108, 156, 190), r=.8, me=0., g=0., s=.5, ba=0.),
    "blanco": dict(c=(206, 206, 196), r=.8, me=0., g=0., s=.6, ba=0.),
    "negro": dict(c=(11, 12, 11), r=.85, g=0., s=0., ba=0.),
}


# -- formas ------------------------------------------------------------------------------------------------
def interp(secs, t):
    s = sorted(secs, key=lambda q: q[0]); k = max(0, min(len(s) - 2, sum(t > a[0] for a in s) - 1)); a, b = s[k], s[k + 1]
    p, q = s[max(0, k - 1)], s[min(len(s) - 1, k + 2)]; f = min(1., max(0., (t - a[0]) / (b[0] - a[0]))); r = [t]
    for i in range(1, 5):                      # curva suave que pasa por las secciones
        m0, m1 = (b[i] - p[i]) / max(b[0] - p[0], 1e-6) * (b[0] - a[0]), (q[i] - a[i]) / max(q[0] - a[0], 1e-6) * (b[0] - a[0])
        r.append((2 * f ** 3 - 3 * f * f + 1) * a[i] + (f ** 3 - 2 * f * f + f) * m0 + (3 * f * f - 2 * f ** 3) * b[i] + (f ** 3 - f * f) * m1)
    return r


def punto(secs, t, g, d=0., e=2.4):
    """Punto a d de la piel (eje z) en la altura t y el ángulo g (0 = +x, 90 = frente)."""
    _, x, y, a, b = interp(secs, t); w = math.radians(g); k = 2 / e; c, s = math.cos(w), math.sin(w)
    return (x + (a + d) * math.copysign(abs(c) ** k, c), y + (b + d) * math.copysign(abs(s) ** k, s), t)


def suave(pts, n=6):
    P = V(pts, float); q = []
    for u in np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1):
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    return q


def veta(o, secs, pts, r=.0022, m="savia", d=.001, e=2.4, n=6, lados=(1,)):
    """Hilo sobre una piel: puntos (altura, ángulo)."""
    for s in lados: o.tubo([punto(secs, z, g if s > 0 else 180 - g, d, e) for z, g in suave(pts, n)], r, m, 5)


def trapo(o, secs, m, n=24, e=2.2, paso=.016, arr=(), base=.0012, fase=0.):
    """Manga o pernera: piel tupida con arrugas. arr: (altura, amplitud, alcance)."""
    z0, z1 = secs[0][0], secs[-1][0]; K = max(3, int(abs(z1 - z0) / paso)); v = []
    for j in range(K + 1):
        z = z0 + (z1 - z0) * j / K; _, x, y, a, b = interp(secs, z)
        amp = base + sum(A * math.exp(-((z - c) / w) ** 2) for c, A, w in arr); amp *= min(1, j / 2, (K - j) / 2)
        for i in range(n):
            g = 2 * math.pi * (i + .5) / n; c, s = math.cos(g), math.sin(g); k = 2 / e
            u = .5 + .5 * math.sin(g * 2 + z * 21 + fase); d = amp * (u * math.sin(z * 118 + 2 * g + 1.3 * math.sin(g + fase)) + (1 - u) * math.sin(z * 92 - 3 * g + fase) + .5 * math.sin(z * 47 + g + fase))
            v.append((x + (a + d) * math.copysign(abs(c) ** k, c), y + (b + d) * math.copysign(abs(s) ** k, s), z))
    f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(K) for i in range(n)]
    cerrar(o, v, f + [tuple(range(n - 1, -1, -1)), tuple(K * n + i for i in range(n))], m)


def ribete(o, secs, z, a0, a1, r=.0035, m="bronce", d=.0, e=2.4, n=18): o.tubo([punto(secs, z, a0 + (a1 - a0) * i / n, d, e) for i in range(n + 1)], r, m, 6)


def placa(o, secs, m, a0, a1, g=.011, n=14, e=2.4, canto="bronce", r=.0034, eje="z"):
    """Chapa de bioacero curva con el borde nervado en bronce."""
    cascara(o, secs, m, a0, a1, g, n, e, eje)
    if canto and eje == "z":
        z0, z1 = secs[0][0], secs[-1][0]
        for z in (z0, z1): ribete(o, secs, z + (.002 if z == z0 else -.002), a0, a1, r, canto, g * .7, e, n)
        for a in (a0, a1): o.tubo([punto(secs, z0 + (z1 - z0) * i / 8, a, g * .7, e) for i in range(9)], r, canto, 6)


def bolsillo(o, c, d, m="lona", ang=0, broche="bronce", tapa=.4):
    """Portacargador con solapa y broche; mira hacia +y girado ang grados sobre z."""
    x, y, z = d; o.mover(mat(rot("z", ang), c))
    o.caja((0, y / 2, 0), (x, y, z), m, b=.007); h = z * tapa
    o.caja((0, y / 2 + .003, z / 2 - h / 2 + .003), (x + .005, y + .006, h), m, b=.005); o.caja((0, y + .0075, z / 2 - h), (x * .3, .004, .018), "correa", b=.001)
    if broche: o.bulon((0, y + .009, z / 2 - h + .002), (0, 1, 0), broche, .005, .003)
    o.volver()


def dedo(o, p, d, u, L, r, m="guante"):
    p, d, u = (V(q, float) for q in (p, d, u)); q = [p]
    for i, a in enumerate((14, 76, 146)): w = math.radians(a); q.append(q[-1] + (d * math.cos(w) + u * math.sin(w)) * L * (.42, .34, .26)[i])
    o.tubo(suave(q, 3), r, m, 8)


# -- cuerpo común --------------------------------------------------------------------------------------------
TRONCO = [(1.0, 0, .0, .142, .104), (1.06, 0, .0, .136, .1), (1.14, 0, .004, .142, .104), (1.24, 0, .008, .162, .116), (1.34, 0, .008, .178, .124), (1.42, 0, .0, .176, .114), (1.47, 0, -.006, .142, .092), (1.505, 0, -.01, .088, .07)]


def torso(o):
    o.en("tronco", "torso~"); trapo(o, TRONCO, "pano", 34, 2.5, .016, [(1.1, .003, .05), (1.4, .0015, .06)])
    o.en("pecho", "chest")
    P = [interp(TRONCO, z) for z in (1.215, 1.25, 1.3, 1.36, 1.41, 1.445)]; P = [(z, x, y + .004, a, b + .004) for z, x, y, a, b in P]
    placa(o, P, "verde", 28, 152, .015, 26, 2.5)
    # quilla y nervadura del peto, con las vetas de savia
    cascara(o, P[1:], "verde2", 83, 97, .022, 4, 2.5)
    for a in ((1.232, 60), (1.29, 50), (1.36, 47), (1.425, 56)), ((1.225, 78), (1.27, 72), (1.33, 70), (1.39, 62)): veta(o, P, a, .0032, "bronce", .015, 2.5, 6, (1, -1))
    veta(o, P, [(1.24, 68), (1.3, 60), (1.35, 60), (1.4, 53)], .0019, "savia", .0155, 2.5, 6, (1, -1)); veta(o, P, [(1.3, 60), (1.32, 50), (1.36, 40)], .0016, "savia", .0155, 2.5, 6, (1, -1))
    o.caja((0, .152, 1.345), (.016, .01, .06), "savia", b=.003)
    # insignia: sol de ocho puntas al pecho
    c = V([.088, .146, 1.392]); n = 16; v = [c + V([0, .004, 0])] + [c + V([(.0155 if i % 2 == 0 else .0078) * math.cos(i * math.pi / 8), -.002 - .0, (.0155 if i % 2 == 0 else .0078) * math.sin(i * math.pi / 8)]) for i in range(n)]
    o.malla(v, [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], "insignia")
    # espaldar
    placa(o, P, "verde", 212, 328, .014, 24, 2.5)
    for i in range(7): z = 1.225 + i * .034; o.caja((0, interp(P, z)[2] - interp(P, z)[4] - .014, z), (.034 - .002 * abs(i - 3), .02, .022), "bronce" if i % 2 else "verde2", b=.005)
    # láminas del vientre
    for i, (z, w) in enumerate(((1.16, 46), (1.182, 49), (1.204, 52))):
        S = [(k, x, y, a + .003 + i * .002, b + .003 + i * .002) for k, x, y, a, b in (interp(TRONCO, z - .02), interp(TRONCO, z), interp(TRONCO, z + .014))]; cascara(o, S, "verde2", 90 - w, 90 + w, .009, 16, 2.5); ribete(o, S, z - .018, 90 - w, 90 + w, .0026, "bronce", .007, 2.5)
    # correaje: tirantes, chapita, radio al hombro
    for s in (1, -1):
        o.tubo(suave([(s * .085, .125, 1.43), (s * .088, .1, 1.478), (s * .092, .03, 1.497), (s * .088, -.05, 1.485), (s * .08, -.108, 1.42)], 4), .011, "correa", 6)
        o.caja((s * .087, .142, 1.436), (.03, .01, .022), "bronce", b=.003)
    o.en("pecho_l", "chest")
    o.caja((-.112, .128, 1.4), (.036, .026, .062), "grafito", b=.006); o.cil((-.122, .13, 1.45), .0045, .05, "goma", "z", 8); [o.caja((-.112, .1425, 1.39 + i * .008), (.022, .002, .003), "negro") for i in range(4)]; o.caja((-.104, .142, 1.424), (.006, .003, .006), "luz")
    o.tubo(suave([(-.112, .13, 1.43), (-.13, .1, 1.47), (-.09, .02, 1.52), (-.075, .0, 1.56)], 5), .0028, "goma", 5)
    # cuello alto
    piel(o, [(1.475, 0, -.008, .098, .078), (1.505, 0, -.008, .074, .068), (1.54, 0, -.002, .064, .064), (1.555, 0, .0, .058, .058)], "pano", 24, 2.2); ribete(o, [(1.5, 0, -.008, .076, .07), (1.552, 0, .0, .06, .06)], 1.55, 0, 359, .003, "bronce", 0, 2.2, 26)


def cadera(o):
    o.en("cadera", "hips")
    piel(o, [(.86, 0, 0, .05, .06), (.89, 0, 0, .1, .088), (.94, 0, 0, .142, .104), (1.0, 0, 0, .143, .105), (1.04, 0, 0, .134, .1)], "camo", 30, 2.4)
    # cinturón con hebilla y portacargadores
    B = [(1.012, 0, 0, .147, .109), (1.03, 0, 0, .148, .11), (1.052, 0, 0, .145, .107)]; cascara(o, B, "correa", 0, 359.9, .008, 36, 2.5)
    o.caja((0, .121, 1.032), (.052, .012, .036), "bronce", b=.005); o.caja((0, .129, 1.032), (.026, .004, .016), "insignia", b=.002)
    o.en("bolsas", "hips")
    for x, a in ((.062, -12), (.108, -34)): bolsillo(o, (x, .115 if x < .1 else .088, .995), (.042, .032, .086), "lona", a)
    for x, a in ((-.062, 12), (-.108, 34)): bolsillo(o, (x, .115 if x > -.1 else .088, .995), (.042, .032, .086), "lona", a)
    bolsillo(o, (.09, -.092, .99), (.082, .046, .096), "lona", 200, None); bolsillo(o, (-.09, -.092, .985), (.09, .05, .11), "corteza", 160)
    # cantimplora y dos granadas
    o.cil((-.158, -.02, .975), .036, .1, "camo2", "z", 16, b=.012); o.cil((-.158, -.02, 1.032), .013, .018, "grafito", "z", 12, b=.002); o.caja((-.158, -.02, .98), (.078, .078, .012), "correa", b=.004)
    for y in (.02, -.03): o.cil((.162, y, .985), .019, .048, "verde2", "z", 12, b=.009); o.cil((.162, y, 1.015), .009, .014, "acero", "z", 8, b=.002); o.caja((.172, y, 1.0), (.004, .008, .036), "bronce", b=.001)


def faldones(o):
    """Capote abierto adelante, atrás y a los lados: cuatro paños que cuelgan de la cintura."""
    F = [(.6, 0, 0, .205, .168), (.68, 0, 0, .192, .155), (.8, 0, 0, .174, .138), (.92, 0, 0, .156, .118), (1.02, 0, 0, .146, .108)]
    for h, a0, a1 in (("faR", 10, 66), ("fpR", 273, 352)):
        o.en("faldon_" + h[1], h + "~"); K, N = 16, 14; v = []
        for c in (0, 1):
            for j in range(K + 1):
                z = .6 + .42 * j / K; q = (1.02 - z) / .42
                for i in range(N + 1):
                    a = a0 + (a1 - a0) * i / N; ond = .007 * q * math.sin(i * 1.35 + j * .12 + a0) + .003 * q * math.sin(i * 2.9 + j * .4)
                    corte = .03 * q * math.cos((i / N - .5) * math.pi) if j == 0 else 0
                    x, y, _ = punto(F, z, a, ond + (.0055 if c else 0), 2.5); v.append((x, y, z - corte))
        n = N + 1; q = lambda c, j, i: c * (K + 1) * n + j * n + i; f = []
        for j in range(K):
            for i in range(N): f += [(q(1, j, i), q(1, j, i + 1), q(1, j + 1, i + 1), q(1, j + 1, i)), (q(0, j, i), q(0, j + 1, i), q(0, j + 1, i + 1), q(0, j, i + 1))]
            f += [(q(1, j, 0), q(1, j + 1, 0), q(0, j + 1, 0), q(0, j, 0)), (q(0, j, N), q(0, j + 1, N), q(1, j + 1, N), q(1, j, N))]
        for i in range(N): f += [(q(0, 0, i), q(0, 0, i + 1), q(1, 0, i + 1), q(1, 0, i)), (q(1, K, i), q(1, K, i + 1), q(0, K, i + 1), q(0, K, i))]
        cerrar(o, v, f, "pano")
        # guarda bordada en el ruedo
        for k, m in ((1, "bronce"), (2, "insignia")): o.tubo([V(v[q(1, k, i)]) * [1.004, 1.004, 1] for i in range(N + 1)], .0022 if k == 1 else .0014, m, 5)


def pierna(o):
    x = .1
    o.en("pernera", "pierna~R")
    trapo(o, [(.17, x, 0, .05, .054), (.2, x, 0, .062, .068), (.235, x, 0, .06, .068), (.34, x, -.004, .061, .072), (.42, x, -.006, .062, .072), (.5, x, .002, .058, .064), (.56, x, .004, .062, .068), (.68, x, .004, .072, .082), (.82, x + .002, .002, .08, .092), (.92, x + .002, 0, .078, .092), (.975, x - .004, 0, .062, .08)],
          "camo", 24, 2.2, .015, [(.21, .0035, .04), (.5, .0038, .06), (.88, .0028, .07), (.36, .0015, .05)])
    o.en("muslo", "thR")
    M = [(.64, x + .004, .004, .073, .082), (.7, x + .004, .004, .077, .086), (.78, x + .004, .004, .081, .092), (.83, x + .004, .002, .082, .094)]
    placa(o, M, "verde", -38, 62, .01, 14); veta(o, M, [(.65, 20), (.7, 6), (.75, 22), (.82, 10)], .0018, "savia", .011)
    for z in (.665, .8): cascara(o, [(z - .009, *interp(M, z)[1:]), (z + .009, *interp(M, z)[1:])], "correa", 62, 322, .004, 22, 2.4)
    o.en("rodilla", "shR")
    R = [(.452, x, .012, .056, .066), (.485, x, .016, .062, .074), (.525, x, .018, .064, .078), (.562, x, .014, .06, .072), (.59, x, .008, .05, .06)]
    placa(o, R, "verde", 22, 158, .012, 16); veta(o, R, [(.47, 90), (.52, 90), (.575, 90)], .0045, "bronce", .012)
    for z in (.485, .545): cascara(o, [(z - .007, *interp(R, z)[1:]), (z + .007, *interp(R, z)[1:])], "correa", 158, 382, .003, 18, 2.3)
    C = [(.262, x, .004, .058, .07), (.3, x, .004, .062, .074), (.37, x, .002, .065, .078), (.432, x, .004, .062, .074)]
    placa(o, C, "verde", 34, 146, .011, 14); veta(o, C, [(.27, 78), (.32, 66), (.36, 82), (.425, 70)], .0018, "savia", .0115); veta(o, C, [(.268, 108), (.35, 114), (.428, 106)], .0028, "bronce", .011)
    # bota: caña de cuero acordonada y suela con tacos
    o.en("cana", "shR")
    piel(o, [(.085, x, -.004, .046, .056), (.12, x, -.006, .047, .054), (.17, x, -.006, .053, .06), (.225, x, -.006, .062, .07), (.24, x, -.006, .06, .068)], "corteza", 22, 2.3)
    tor(o, (x, -.006, .238), .0625, .0055, "correa", n=22)
    for i in range(5): z = .125 + i * .022; o.tubo([(x - .02, .046 + i * .0035, z), (x, .054 + i * .0038, z + .005), (x + .02, .046 + i * .0035, z)], .0026, "correa", 5)
    for z in (.15, .205): cascara(o, [(z - .008, x, -.006, .052 + (z - .15) * .15, .059 + (z - .15) * .15), (z + .008, x, -.006, .054 + (z - .15) * .15, .061 + (z - .15) * .15)], "correa", -120, 60, .004, 12, 2.3); o.caja((x + .058 + (z - .15) * .12, .012, z), (.008, .018, .02), "bronce", b=.002)
    o.en("bota", "ftR")
    piel(o, [(-.078, x, .052, .036, .034), (-.06, x, .06, .044, .05), (-.02, x, .066, .047, .056), (.03, x, .064, .049, .052), (.08, x, .052, .052, .038), (.13, x, .044, .054, .03), (.17, x, .038, .048, .024), (.193, x, .03, .034, .014)], "corteza", 22, 2.5, "y")
    piel(o, [(.128, x, .042, .056, .031), (.172, x, .037, .05, .025), (.197, x, .029, .036, .015)], "verde2", 20, 2.6, "y")
    for i in range(3): o.tubo([(x - .026, .06 + i * .02, .098 - i * .012), (x, .062 + i * .02, .106 - i * .012), (x + .026, .06 + i * .02, .098 - i * .012)], .0026, "correa", 5)
    piel(o, [(-.086, x, .012, .04, .012), (-.05, x, .012, .05, .013), (.02, x, .012, .05, .013), (.1, x, .012, .058, .013), (.165, x, .012, .052, .013), (.202, x, .014, .032, .011)], "goma", 20, 4., "y")
    for i in range(8): o.caja((x, -.07 + i * .035, .007), (.1 + .012 * (2 < i < 7), .014, .014), "goma", b=.003)


def brazo(o):
    x = .2
    o.en("manga", "brazo~R")
    trapo(o, [(.895, x, 0, .034, .038), (.94, x, 0, .039, .044), (1.02, x, 0, .045, .05), (1.1, x, 0, .046, .05), (1.14, x, 0, .046, .049), (1.22, x, 0, .052, .057), (1.33, x - .003, 0, .055, .063), (1.4, x - .01, 0, .058, .067), (1.45, x - .024, -.002, .054, .062), (1.485, x - .044, -.004, .036, .046)],
          "pano", 22, 2.2, .014, [(1.14, .0038, .055), (.94, .002, .04), (1.32, .0022, .05)], fase=1.)
    o.en("hombro", "uaR")
    H = lambda dz, k: [(1.335 - dz, x + .004, 0, .058 * k, .072 * k), (1.38 - dz, x + .004, 0, .064 * k, .079 * k), (1.425 - dz, x - .004, 0, .061 * k, .077 * k), (1.462 - dz, x - .017, 0, .049 * k, .063 * k), (1.487 - dz, x - .035, 0, .028 * k, .04 * k)]
    placa(o, H(.085, .93)[:3], "verde2", -70, 74, .009, 16); placa(o, H(.045, .98)[:3], "verde", -78, 80, .01, 18)
    piel(o, [(z, a, b, c + .012, d + .012) for z, a, b, c, d in H(0, 1.)] + [(1.502, x - .044, 0, .012, .018)], "verde", 28, 2.4); ribete(o, H(0, 1.), 1.339, 0, 359, .0042, "bronce", .011, 2.4, 28)
    veta(o, H(0, 1.), [(1.345, 20), (1.39, 4), (1.43, 18), (1.47, 6)], .002, "savia", .0125); veta(o, H(0, 1.), [(1.34, -30), (1.4, -34), (1.472, -20)], .0032, "bronce", .012); veta(o, H(0, 1.), [(1.34, 52), (1.41, 56), (1.472, 40)], .0032, "bronce", .012)
    o.en("codo", "laR")
    A = [(.93, x, .002, .04, .046), (.97, x, .002, .046, .052), (1.03, x, .002, .05, .056), (1.075, x, .0, .05, .055)]
    placa(o, A, "verde", -84, 84, .009, 18); veta(o, A, [(.94, 10), (.98, -8), (1.02, 12), (1.07, -4)], .0018, "savia", .0095); veta(o, A, [(.935, 44), (1.0, 50), (1.07, 40)], .0026, "bronce", .009)
    for z in (.95, 1.05): cascara(o, [(z - .008, *interp(A, z)[1:]), (z + .008, *interp(A, z)[1:])], "correa", 84, 276, .004, 16, 2.3)
    o.torno((x, -.044, 1.135), [(.034, .012), (.036, .0), (.026, -.014), (.01, -.02)], "verde2", "y", 16)
    # guante cerrado sobre la empuñadura (eje a lo largo de Y), con nudillos de bioacero
    piel(o, [(.862, x, 0, .027, .03), (.88, x, 0, .034, .038), (.905, x, 0, .04, .045), (.912, x, 0, .038, .042)], "corteza", 18, 2.3); tor(o, (x, 0, .9), .041, .004, "correa", n=18)
    piel(o, [(.802, x + .004, 0, .02, .034), (.815, x + .004, 0, .024, .039), (.84, x + .003, 0, .025, .038), (.868, x, 0, .024, .03)], "guante", 18, 2.7)
    piel(o, [(.812, x + .024, 0, .006, .034), (.835, x + .026, 0, .008, .035), (.856, x + .022, 0, .006, .026)], "verde2", 14, 3.); [o.caja((x + .026, dy, .811), (.014, .0125, .014), "bronce", b=.004) for dy in (.027, .009, -.009, -.027)]
    for i, dy in enumerate((.027, .009, -.009, -.027)): dedo(o, (x + .012, dy, .808), (0, 0, -1), (-1, 0, 0), .078 - .004 * abs(i - 1), .0096)
    dedo(o, (x - .008, .036, .842), (-.4, .25, -1), (-1, 0, -.2), .066, .0105)


def unicos(o):
    """Lo que va de un solo lado: pistolera en el muslo derecho, bolsa en el izquierdo, bandera en la manga."""
    o.en("pistolera", "thR"); o.mover(mat(rot("x", 6), (.196, .01, .72)))
    o.caja((0, 0, 0), (.036, .07, .15), "corteza", b=.01); o.caja((.004, -.004, .085), (.026, .05, .04), "goma", b=.007); o.caja((.002, .0, .05), (.042, .076, .014), "correa", b=.003); o.bulon((.022, .0, .052), (1, 0, 0), "bronce", .006, .003); o.volver()
    o.en("bandera", "uaL"); x = -.2
    for i, m in enumerate(("celeste", "blanco", "celeste")): z = 1.228 - i * .016; o.malla([(x - .0585 - .002 * s, y, z + dz) for y, dz, s in ((.026, 0, 0), (0, 0, 1), (-.026, 0, 0), (-.026, .016, 0), (0, .016, 1), (.026, .016, 0))], [(0, 1, 4, 5), (1, 2, 3, 4)], m)
    o.bulon((x - .06, 0, 1.22), (-1, 0, 0), "insignia", .005, .002)
    o.en("bolsa_i", "thL"); bolsillo(o, (-.186, .0, .74), (.085, .034, .12), "lona", 90)
    for z in (.7, .79): cascara(o, [(z - .008, -.1, .002, .082, .092), (z + .008, -.1, .002, .083, .093)], "correa", 0, 359.9, .004, 26, 2.3)


# -- cabezas (origen en la nuca, z = 1,54) ---------------------------------------------------------------------
CASCO = [(.07, 0, -.006, .094, .112), (.1, 0, -.006, .099, .119), (.14, 0, -.008, .1, .12), (.18, 0, -.012, .092, .11), (.212, 0, -.016, .07, .086), (.232, 0, -.018, .04, .05), (.24, 0, -.018, .012, .016)]
CRANEO = [(-.03, 0, -.004, .05, .05), (.02, 0, .0, .052, .056), (.045, 0, .02, .062, .076), (.08, 0, .012, .078, .094), (.12, 0, .004, .082, .098), (.17, 0, -.004, .076, .09), (.21, 0, -.01, .05, .06)]


def cresta(o, m="bronce"):
    for a, r in ((90, .0), ):
        pts = [(0, .115, .12), (0, .112, .15), (0, .096, .19), (0, .062, .225), (0, .01, .244), (0, -.05, .24), (0, -.1, .205), (0, -.128, .15), (0, -.126, .1)]
        P = suave(pts, 4); w = .013; v = []
        for i, p in enumerate(P):
            d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); n = V([0, -d[2], d[1]]); n = n if n @ (p - V([0, -.012, .1])) > 0 else -n; h = .012 * math.sin(math.pi * min(1, .12 + i / (len(P) - 1) * .88))
            v += [p + V([-w, 0, 0]) - n * .006, p + V([-w * .55, 0, 0]) + n * h, p + V([w * .55, 0, 0]) + n * h, p + V([w, 0, 0]) - n * .006]
        k = len(P); cerrar(o, v, [(a * 4 + i, a * 4 + (i + 1) % 4, a * 4 + 4 + (i + 1) % 4, a * 4 + 4 + i) for a in range(k - 1) for i in range(4)] + [(3, 2, 1, 0), tuple((k - 1) * 4 + i for i in range(4))], m)


def casco(o, m="verde", ala=.0):
    piel(o, CASCO, m, 34, 2.25)
    cascara(o, [(.03, 0, -.012, .092, .108), (.06, 0, -.008, .096, .114), (.09, 0, -.006, .099, .118)], m, 158, 382, .006, 26, 2.25)      # nuca y orejas
    ribete(o, [(.03, 0, -.012, .092, .108), (.09, 0, -.006, .099, .118)], .032, 158, 382, .0036, "bronce", .004, 2.25, 26)
    ribete(o, CASCO, .112, 12, 168, .0042, "bronce", .002, 2.25, 22)
    for s in (1, -1): o.cil((s * .102, .0, .085), .024, .014, "verde2", "x", 18, b=.004); o.cil((s * .11, .0, .085), .013, .008, "bronce", "x", 14, b=.002)
    veta(o, CASCO, [(.12, 40), (.15, 30), (.18, 44), (.205, 30)], .0018, "savia", .0008, 2.25, 6, (1, -1)); veta(o, CASCO, [(.11, 218), (.15, 226), (.19, 214)], .0018, "savia", .0008, 2.25, 6, (1, -1))


def cara(o, tapado=True):
    """Pasamontañas con la franja de los ojos a la vista."""
    piel(o, CRANEO, "malla", 26, 2.2)
    F = [(.07, 0, .013, .076, .093), (.09, 0, .01, .08, .096), (.112, 0, .006, .082, .098)]; cascara(o, F, "tez", 38, 142, .0025, 18, 2.2, labio=.001)
    piel(o, [(.062, 0, .11, .013, .01), (.074, 0, .114, .013, .014), (.09, 0, .108, .009, .01), (.108, 0, .102, .007, .005)], "tez", 12, 2.)


def antiparras(o, z=.098, puestas=True):
    G = [(z - .024, 0, .012, .083, .104), (z, 0, .011, .085, .107), (z + .022, 0, .008, .085, .105)]
    cascara(o, G, "goma", 26, 154, .013, 24, 2.3); cascara(o, [(z - .016, 0, .012, .085, .107), (z, 0, .011, .086, .108), (z + .015, 0, .009, .086, .107)], "vidrio", 34, 146, .017, 22, 2.3, labio=.006); cascara(o, [(z - .009, 0, 0, .1, .112), (z + .009, 0, 0, .101, .113)], "correa", 154, 386, .004, 24, 2.3)


def panuelo(o, m="camo2"):
    trapo(o, [(-.055, 0, .0, .092, .09), (-.03, 0, .004, .086, .088), (.0, 0, .008, .073, .082), (.03, 0, .014, .07, .088), (.062, 0, .012, .077, .102), (.072, 0, .01, .074, .096)], m, 28, 2.1, .011, [(-.02, .006, .04), (.04, .003, .03)])


def cab_asalto(o):
    piel(o, CRANEO, "malla", 24, 2.2); casco(o); cresta(o)
    # visor en ranura y careta de bioacero con mandíbula de bronce
    cascara(o, [(.082, 0, -.002, .096, .118), (.097, 0, -.003, .097, .119), (.111, 0, -.004, .098, .119)], "vidrio", 14, 166, .004, 26, 2.25)
    K = [(-.004, 0, .014, .058, .084), (.016, 0, .012, .072, .1), (.045, 0, .006, .084, .112), (.08, 0, -.002, .092, .118)]
    placa(o, K, "verde", 22, 158, .01, 22, 2.3); cascara(o, [(-.012, 0, .014, .054, .08), (.004, 0, .014, .064, .092), (.018, 0, .012, .073, .101)], "bronce", 26, 154, .014, 20, 2.3)
    for s in (1, -1):
        o.cil((s * .036, .127, .034), .014, .016, "grafito", "y", 16, b=.003); [o.caja((s * .036, .1365, .028 + i * .006), (.018, .002, .0025), "negro") for i in range(3)]; veta(o, K, [(.01, 62), (.04, 48), (.075, 40)], .0024, "bronce", .011, 2.3, 5, (s,))
    o.caja((0, .134, .058), (.012, .008, .03), "savia", b=.002)


def cab_apoyo(o):
    cara(o); casco(o, "verde2"); cresta(o); panuelo(o); antiparras(o)
    o.caja((.0, .118, .152), (.034, .016, .024), "grafito", b=.004); o.caja((-.108, -.03, .15), (.012, .05, .018), "grafito", b=.003); o.cil((-.108, .004, .15), .007, .02, "acero", "y", 12, b=.001)


def cab_antitanque(o):
    piel(o, CRANEO, "malla", 24, 2.2); casco(o); cresta(o)
    # visera panorámica y filtros a los costados
    Vz = [(.03, 0, .01, .083, .108), (.055, 0, .008, .09, .118), (.085, 0, .003, .095, .122), (.112, 0, -.002, .097, .12)]
    cascara(o, Vz, "vidrio", 20, 160, .005, 26, 2.25); ribete(o, Vz, .032, 20, 160, .0045, "bronce", .005, 2.25, 22); cascara(o, [(-.008, 0, .014, .062, .088), (.012, 0, .012, .074, .1), (.03, 0, .01, .082, .108)], "verde2", 24, 156, .01, 20, 2.3)
    for s in (1, -1): o.cil((s * .06, .088, .006), .024, .036, "grafito", "y", 18, b=.004); o.cil((s * .06, .108, .006), .018, .006, "bronce", "y", 16, b=.001); [o.caja((s * .06, .1125, -.002 + i * .008), (.024, .002, .003), "negro") for i in range(3)]
    o.caja((.112, .03, .13), (.022, .08, .03), "grafito", b=.005); o.cil((.112, .078, .132), .011, .016, "vidrio", "y", 14)


def cab_tirador(o):
    cara(o); panuelo(o, "camo2")
    # capucha de red con tiras y monóculo
    H = [(-.05, 0, -.02, .11, .1), (.0, 0, -.022, .1, .102), (.05, 0, -.018, .1, .112), (.1, 0, -.012, .103, .12), (.15, 0, -.012, .1, .118), (.19, 0, -.016, .084, .1), (.222, 0, -.022, .054, .066), (.236, 0, -.024, .018, .024)]
    trapo_h = [(z, x, y, a, b) for z, x, y, a, b in H]; cascara(o, trapo_h[:5], "camo2", 138, 402, .006, 30, 2.2); piel(o, trapo_h[4:], "camo2", 30, 2.2); ribete(o, H, .15, 40, 140, .006, "camo2", .002, 2.2, 16)
    r = np.random.default_rng(7)
    for i in range(44):
        z, g = r.uniform(.0, .2), r.uniform(150, 390); p = V(punto(H, z, g, .004, 2.2)); n = V([math.cos(math.radians(g)), math.sin(math.radians(g)), 0]); t = V([-n[1], n[0], 0]); L = r.uniform(.03, .06); w = .007
        cerrar(o, [p - t * w, p + t * w, p + t * w * .5 + n * .012 + V([0, 0, -L]), p - t * w * .5 + n * .012 + V([0, 0, -L]), p + n * .003 - t * w, p + n * .003 + t * w], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 4, 3, 2), (4, 0, 3), (1, 5, 2)], ("camo", "camo2", "lona")[i % 3])
    o.caja((.034, .118, .125), (.03, .02, .022), "grafito", b=.004); o.torno((.034, .118, .096), [(.017, -.012), (.019, .0), (.019, .034), (.016, .04)], "grafito", "y", 18); o.torno((.034, .158, .096), [(.0155, .0), (.008, .004), (.001, .005)], "luz", "y", 16, tapas=False)


# -- mochilas (origen: y = -0,15, z = 1,36) --------------------------------------------------------------------
def rollo(o, z, y, L, r, m="lona"):
    o.cil((0, y, z), r, L, m, "x", 18, b=.01); [o.cil((s * L * .28, y, z), r + .003, .016, "correa", "x", 18, b=.002) for s in (1, -1)]; [o.torno((s * L / 2, y, z), [(r * .75, 0), (r * .5, s * .003), (r * .2, s * .001)], "correa", "x", 14, tapas=False) for s in (1, -1)]


def mochila(o, w, h, p, m="lona", z=0.):
    piel(o, [(-h / 2 + z, 0, -p / 2, w * .44, p * .44), (-h / 2 + z + .02, 0, -p / 2, w / 2, p / 2), (z, 0, -p / 2 - .006, w * .52, p * .54), (h / 2 + z - .03, 0, -p / 2, w * .49, p / 2), (h / 2 + z, 0, -p / 2 + .006, w * .4, p * .4)], m, 26, 3.4)
    piel(o, [(h / 2 + z - .055, 0, -p / 2 - .003, w * .52, p * .54), (h / 2 + z - .01, 0, -p / 2, w * .515, p * .53), (h / 2 + z + .008, 0, -p / 2 + .004, w * .42, p * .42)], m, 26, 3.4)
    for s in (1, -1): o.caja((s * w * .24, -p - .008, z + .01), (.018, .008, h * .8), "correa", b=.002); o.caja((s * w * .24, -p - .013, z + h * .1), (.026, .006, .018), "bronce", b=.002)


def moc_asalto(o):
    mochila(o, .23, .26, .11); rollo(o, -.155, -.06, .26, .04, "camo"); bolsillo(o, (0, -.12, -.03), (.12, .035, .1), "lona", 180)
    o.caja((-.1, -.05, .135), (.045, .04, .09), "grafito", b=.007); o.caja((-.1, -.0715, .15), (.026, .003, .02), "luz"); o.tubo([(-.108, -.05, .17), (-.112, -.058, .3), (-.118, -.072, .46)], .0026, "goma", 5); o.cil((-.109, -.052, .2), .006, .05, "grafito", "z", 10)


def moc_antitanque(o):
    o.caja((0, -.025, .0), (.22, .05, .26), "verde2", b=.014)
    for x, z in ((-.072, 0.), (0, .03), (.072, 0.)):
        o.mover(mat(rot("y", x / .072 * 4), (x, -.09, z - .03)))
        o.cil((0, 0, .03), .031, .4, "camo", "z", 20, b=.004); [o.cil((0, 0, q), .034, .018, "bronce", "z", 20, b=.003) for q in (-.15, .21)]; o.torno((0, 0, .235), [(.029, 0), (.031, .03), (.024, .075), (.01, .115), (.004, .125)], "verde", "z", 18); tor(o, (0, 0, .262), .031, .003, "savia", n=18, k=6)
        for k in range(4): w = math.pi / 4 + k * math.pi / 2; o.caja((.034 * math.cos(w), .034 * math.sin(w), -.19), (.02, .003, .04), "acero", r=None)
        o.volver()
    for z in (-.1, .08): o.caja((0, -.09, z), (.235, .085, .014), "correa", b=.004)


def moc_apoyo(o):
    piel(o, [(-.16, 0, -.075, .125, .064), (-.14, 0, -.075, .136, .074), (.1, 0, -.075, .136, .074), (.12, 0, -.075, .12, .06)], "verde", 28, 4.); cascara(o, [(-.02, 0, -.075, .136, .074), (.02, 0, -.075, .136, .074)], "bronce", 0, 359.9, .004, 30, 4.)
    o.caja((0, -.152, .06), (.14, .008, .06), "verde2", b=.004); [o.caja((-.05 + i * .02, -.158, .06), (.008, .006, .046), "savia" if i in (1, 4) else "bronce", b=.001) for i in range(6)]
    rollo(o, .165, -.07, .24, .038, "camo2")
    P = suave([(.11, -.08, -.06), (.17, -.07, -.12), (.2, .02, -.2), (.165, .13, -.21), (.11, .22, -.1)], 5); o.tubo(P, .017, "goma", 8)
    for a, b in zip(P[::2], P[1::2]): o.tubo([a, a + (V(b) - a) * .45], .021, "bronce", 8)


def moc_tirador(o):
    mochila(o, .26, .34, .14, "camo2", -.01); rollo(o, .19, -.07, .3, .045, "lona"); bolsillo(o, (.13, -.07, -.05), (.1, .04, .15), "camo2", 270); bolsillo(o, (-.13, -.07, -.05), (.1, .04, .15), "camo2", 90)
    r = np.random.default_rng(3)
    for i in range(30):          # tiras de red
        a = r.uniform(-1, 1); p = V([a * .15, -.155 + .03 * abs(a), r.uniform(-.1, .2)]); L = r.uniform(.05, .1); w = .009
        cerrar(o, [p + V(q) for q in ((-w, 0, 0), (w, 0, 0), (w * .5, -.018, -L), (-w * .5, -.018, -L), (-w, -.004, 0), (w, -.004, 0))], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 4, 3, 2), (4, 0, 3), (1, 5, 2)], ("camo", "lona", "camo2")[i % 3])


# -- armas (origen en el hueso del arma, caño hacia +Y) -----------------------------------------------------------
def mango(o, y=-.03):
    o.mover(mat(rot("x", 14), (0, y, -.03))); piel(o, [(-.105, 0, 0, .017, .024), (-.09, 0, 0, .0175, .023), (-.04, 0, 0, .016, .021), (0, 0, 0, .0145, .021)], "goma", 14, 2.8); cascara(o, [(-.1, 0, 0, .0175, .0235), (0, 0, 0, .015, .021)], "bronce", 235, 305, .002, 6, 2.8, labio=.001); o.volver()
    o.tubo([(0, y + .03, -.035), (0, y + .035, -.075), (0, y + .075, -.075), (0, y + .08, -.035)], .004, "bronce", 6); o.caja((0, y + .05, -.05), (.006, .006, .026), "acero")


def mira(o, y, z, r=.014, L=.07, m="grafito"):
    o.torno((0, y, z), [(r * .8, -L / 2 - .02), (r, -L / 2 - .015), (r, -L / 2), (r * .85, -L / 4), (r * .85, L / 5), (r * 1.2, L / 2.4), (r * 1.2, L / 2 + .015), (r, L / 2 + .016), (r, L / 2 + .006)], m, "y", 20)
    o.torno((0, y + L / 2 + .007, z), [(r, 0), (r * .5, .003), (0.0005, .004)], "vidrio", "y", 16, tapas=False); o.torno((0, y - L / 2 - .0195, z), [(0.0005, -.001), (r * .75, 0)], "vidrio", "y", 14, tapas=False)
    for d in (-L * .25, L * .15): tor(o, (0, y + d, z), r * .98, .003, "bronce", "y", 16, 6)


def cuerpo_arma(o, S, e=3., n=22):
    """Cáscara orgánica de bioacero con nervios y vetas."""
    piel(o, S, "verde", n, e, "y"); T = [(t, x, y, a, b) for t, x, y, a, b in (s[:5] for s in S)]; y0, y1 = T[0][0], T[-1][0]; g = lambda f: y0 + (y1 - y0) * f
    Y = lambda t, a, d: (lambda p: (p[0], t, p[1]))((punto([(k[0], k[1], k[2], k[3], k[4]) for k in T], t, a, d, e)))
    for pts, r, m in (([(.06, 40), (.3, 20), (.6, 34), (.94, 12)], .0032, "bronce"), ([(.1, -30), (.45, -14), (.8, -30)], .0032, "bronce"), ([(.12, 8), (.35, -4), (.55, 12), (.85, 0)], .0018, "savia")):
        for s in (1, -1): o.tubo([Y(g(f), a if s > 0 else 180 - a, .0008) for f, a in suave(pts, 6)], r, m, 5)


def arma_asalto(o):
    cuerpo_arma(o, [(-.25, 0, -.004, .018, .046), (-.2, 0, .0, .022, .05), (-.12, 0, .008, .022, .034), (-.05, 0, .01, .024, .038), (.08, 0, .012, .026, .042), (.18, 0, .012, .024, .034), (.34, 0, .012, .021, .027), (.38, 0, .012, .016, .02)])
    o.caja((0, -.256, -.006), (.036, .014, .1), "goma", b=.005); mango(o)
    for i in range(6): [o.caja((s * .0235, .2 + i * .022, .016), (.006, .011, .016), "negro", b=.002) for s in (1, -1)]
    o.cil((0, .44, .012), .0095, .16, "acero", "y", 14); o.torno((0, .53, .012), [(.011, -.03), (.0155, -.026), (.0155, .03), (.012, .034), (.008, .034)], "bronce", "y", 16); [o.caja((0, .515 + i * .013, .024), (.018, .005, .008), "negro") for i in range(3)]
    o.mover(mat(rot("x", -12), (0, .09, -.02))); suelto(o, lambda: (piel(o, [(-.17, 0, .012, .014, .031), (-.1, 0, .003, .0145, .031), (-.03, 0, 0, .0145, .031), (.01, 0, 0, .0145, .031)], "verde2", 14, 3.4), cascara(o, [(-.176, 0, .013, .0145, .032), (-.158, 0, .011, .0145, .0315)], "bronce", 0, 359.9, .003, 16, 3.4), o.caja((.0145, .006, -.08), (.003, .016, .08), "savia", b=.001))); o.volver()
    o.caja((0, .06, .058), (.017, .2, .012), "grafito", b=.003); [o.caja((0, -.03 + i * .016, .0655), (.019, .007, .005), "grafito") for i in range(12)]; mira(o, .03, .092); o.caja((0, .03, .074), (.016, .04, .014), "grafito", b=.003); o.caja((0, .27, -.022), (.026, .06, .022), "goma", b=.006); o.caja((.026, .07, .022), (.004, .04, .014), "negro")


def arma_antitanque(o):
    R = .05; o.cil((0, .06, .07), R, .86, "verde", "y", 28, tapas=False, hueco=R - .007)
    for y, a, m in ((-.35, .045, "bronce"), (-.1, .03, "verde2"), (.14, .03, "bronce"), (.34, .03, "verde2"), (.475, .04, "bronce")): o.cil((0, y, .07), R + .006, a, m, "y", 28, b=.004, hueco=R - .006)
    o.torno((0, -.4, .07), [(R - .01, .03), (R, .03), (R + .02, -.04), (R + .01, -.04)], "grafito", "y", 26, cerrado=True)
    suelto(o, lambda: (o.torno((0, .47, .07), [(.03, -.12), (.036, -.03), (.056, .02), (.056, .08), (.03, .16), (.01, .2), (.004, .21)], "verde2", "y", 24), tor(o, (0, .52, .07), .0565, .004, "savia", "y", 24, 6), tor(o, (0, .555, .07), .056, .004, "bronce", "y", 24, 6)))
    for k in range(4): w = .4 + k * 1.2; o.tubo([((R + .001) * math.cos(w + .25 * math.sin(i * .9)), -.3 + i * .08, .07 + (R + .001) * math.sin(w + .25 * math.sin(i * .9))) for i in range(9)], .002 if k % 2 else .003, "savia" if k % 2 else "bronce", 5)
    # escudo partido para el tirador
    for s in (1, -1):
        q = [(s * .055, .36, -.1), (s * .21, .33, -.07), (s * .24, .32, .08), (s * .2, .33, .24), (s * .09, .35, .27), (s * .062, .36, .17)]; k = len(q); D = V([0, .012, 0]); c = sum(V(p) for p in q) / k; I = [c + (V(p) - c) * .82 for p in q]; cerrar(o, [V(p) for p in q] + [V(p) + D for p in q] + [p + D * 1.35 for p in I], [tuple(range(k - 1, -1, -1)), tuple(range(2 * k, 3 * k))] + [(a * k + i, a * k + (i + 1) % k, (a + 1) * k + (i + 1) % k, (a + 1) * k + i) for a in (0, 1) for i in range(k)], "verde"); o.tubo([V(p) + V([0, .008, 0]) for p in q + q[:1]], .0055, "bronce", 6)
        o.tubo([(s * .05, .33, .07), (s * .13, .34, .07)], .01, "grafito", 8); [o.bulon((s * a, .361 - .018 * (a > .15), b), (0, 1, 0), "bronce", .007, .005) for a, b in ((.1, -.05), (.19, .0), (.18, .2), (.1, .22))]
    mango(o); o.caja((0, .0, .006), (.034, .15, .03), "grafito", b=.007); o.caja((0, .25, -.02), (.03, .04, .075), "goma", b=.008); o.caja((0, -.2, .002), (.05, .15, .03), "goma", b=.01)
    o.mover(mat(None, (-.078, .06, .015))); mira(o, .0, .09, .018, .1); o.caja((0, 0, .066), (.02, .06, .02), "grafito", b=.004); o.volver()


def arma_apoyo(o):
    cuerpo_arma(o, [(-.28, 0, -.01, .02, .05), (-.2, 0, -.002, .026, .054), (-.08, 0, .004, .032, .05), (.08, 0, .006, .034, .052), (.18, 0, .006, .03, .044), (.24, 0, .008, .022, .03)])
    o.caja((0, -.286, -.012), (.04, .014, .11), "goma", b=.005); mango(o, -.06)
    o.cil((0, .42, .014), .0125, .44, "acero", "y", 14); o.cil((0, .36, .014), .024, .24, "grafito", "y", 20, b=.003); [o.caja((.0235 * math.cos(w), .28 + i * .026, .014 + .0235 * math.sin(w)), (.008, .012, .008), "negro") for i in range(7) for w in (.6, 2.54, 3.9, 5.5)]
    o.torno((0, .64, .014), [(.013, -.03), (.02, -.02), (.024, .03), (.02, .034), (.01, .034)], "bronce", "y", 18)
    # caja de cinta y cinta a la vista
    suelto(o, lambda: (piel(o, [(-.15, 0, .03, .044, .05), (-.14, 0, .03, .05, .056), (-.055, 0, .03, .05, .056), (-.045, 0, .03, .044, .05)], "verde2", 20, 4.), cascara(o, [(-.11, 0, .03, .05, .056), (-.095, 0, .03, .05, .056)], "bronce", 0, 359.9, .003, 24, 4.)))
    for i in range(8): w = i / 7; p = V([-.045 + .012 * math.sin(w * 3.1), .03, -.045 + .075 * w]); o.cil(p, .0052, .046, "laton", "y", 8, b=.001); o.torno(p + V([0, .023, 0]), [(.004, 0), (.0028, .009), (.0006, .013)], "bronce", "y", 8)
    for s in (1, -1): o.tubo([(s * .012, .5, -.005), (s * .03, .4, -.034), (s * .034, .3, -.036)], .0055, "acero", 8); o.caja((s * .034, .295, -.036), (.014, .02, .01), "goma", b=.003)
    o.tubo(suave([(0, .03, .058), (0, .04, .1), (0, .14, .1), (0, .15, .058)], 4), .008, "corteza", 8); mira(o, -.04, .09, .015, .07); o.caja((0, -.04, .07), (.018, .05, .016), "grafito", b=.003); o.caja((0, .26, -.02), (.026, .08, .02), "goma", b=.006)


def arma_tirador(o):
    cuerpo_arma(o, [(-.32, 0, -.014, .018, .05), (-.26, 0, -.008, .021, .05), (-.16, 0, .004, .02, .03), (-.05, 0, .01, .022, .034), (.1, 0, .012, .024, .036), (.22, 0, .012, .021, .027), (.36, 0, .012, .017, .021)])
    o.caja((0, -.326, -.014), (.036, .014, .11), "goma", b=.005); o.caja((0, -.2, .036), (.026, .1, .022), "corteza", b=.007); mango(o)
    o.cil((0, .6, .012), .0105, .52, "acero", "y", 14, r2=.0088); [o.cil((0, y, .012), .0125, .012, "bronce", "y", 14, b=.002) for y in (.42, .56, .7)]; o.torno((0, .86, .012), [(.011, -.05), (.019, -.044), (.021, .03), (.016, .036), (.008, .036)], "grafito", "y", 18); [o.caja((0, .83 + i * .018, .012), (.044, .007, .012), "negro") for i in range(3)]
    suelto(o, lambda: (o.caja((0, .09, -.05), (.024, .06, .07), "verde2", b=.006), o.caja((0, .09, -.084), (.027, .064, .012), "bronce", b=.003))); o.caja((0, .03, .052), (.017, .22, .012), "grafito", b=.003); mira(o, .03, .092, .02, .19); [o.caja((0, y, .068), (.02, .022, .024), "bronce", b=.003) for y in (-.02, .08)]
    for s in (1, -1): o.tubo([(s * .014, .33, -.01), (s * .026, .48, -.026), (s * .028, .58, -.028)], .0055, "acero", 8); o.caja((s * .028, .59, -.028), (.012, .02, .012), "goma", b=.003)
    for i in range(9):           # cinta de camuflaje en el caño
        y = .24 + i * .012; o.torno((0, y, .012), [(.0215 - i * .0002, -.007), (.0235 - i * .0002, 0), (.0215 - i * .0002, .007)], ("lona", "camo2")[i % 2], "y", 14, tapas=False)


def construir():
    o = Obra(); o.mover(mat(np.eye(3) * ESC))
    torso(o); cadera(o); faldones(o); pierna(o); brazo(o); unicos(o)
    ESX = np.diag([-1., 1, 1, 1]); der = lambda h: h; izq = lambda h: h.replace("R~", "L~") if h.endswith("R~") else h[:-2] + "~L" if h.endswith("~R") else h[:-1] + "L" if h.endswith("R") else h
    for j in ("faldon_a", "faldon_p", "pernera", "muslo", "rodilla", "cana", "bota", "manga", "hombro", "codo"): o.copias[j] = [(np.eye(4), der), (ESX, izq)]
    g = globals(); o.corre = {}; o.libres = {"tronco", "cadera", "pernera", "manga", "faldon_a", "faldon_p", "cana", *(f"carg_{c}" for c in CLASES)}      # la tela tapada asoma al moverse
    for c in CLASES:
        for k, b, z in (("cab", "head", (0, 0, 1.54)), ("moc", "chest", (0, -.15, 1.36)), ("arma", "gun", (.1, .2, 1.34))):
            t = V(SITIO[c]) + V([0, {"cab": 0, "moc": 2.5, "arma": 5.}[k], z[2]])
            o.en(f"{k}_{c}", f"{b}@{c}"); o.mover(mat(None, t)); g[f"{k}_{c}"](o); o.volver()
            for h in (b, "carg") if b == "gun" else (b,): o.corre[f"{h}@{c}"] = (V(z) - t).tolist()
    return o
