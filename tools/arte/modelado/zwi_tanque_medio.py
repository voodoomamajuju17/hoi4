"""Tanque medio del Indostán, el Hathi (Elefante de Guerra). Los colmillos cortan alambradas y desarman barricadas; las orejas son dos radiadores blindados con bisagra, que se abren para
refrescar el cañón. En el lomo lleva la howdah: una garita calada con dos cañones de 23 mm y un toldo, porque a cincuenta grados la electrónica también se cocina."""
from zwi_tierra import *
from efe_tierra import _chaikin

VISTAS = {"tres_cuartos": ((-36, 52, 21), (0, .8, 5.0), 98), "arriba": ((-26, 34, 50), (0, 0, 4), 90), "costado": ((62, 6, 10), (0, .6, 5.4), 100), "atras": ((36, -46, 24), (0, 0, 4.6), 94), "frente": ((-12, 60, 12), (0, 1, 5), 96)}
R = 1.12
RUEDAS = tuple(7.2 - 2.4 * i for i in range(7))
OR = Cadena([(-9.8, 2.45, 1.05), (9.7, 2.4, .95), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=70, ancho=1.95, ruedas=RUEDAS, R=R, XO=4.55)
TORRE, CANON, LARGO = (0, .2, 5.5), (0, 3.4, 1.55), 11.4
HOW = (0, -3.7, 3.35)                                                   # howdah, en la torre
CH = (0, .4, 1.55)
OREJA = (2.95, 1.6, 1.7)


def _t(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .7, z0), (w * .97, z0 + .26 * h), (w, z0 + .5 * h), (w * .82, z0 + .8 * h), (w * .44, z0 + .97 * h), (0, z1)]


ST = [(4.1, _t(1.35, .6, 2.6)), (3.2, _t(2.25, .3, 3.15)), (1.2, _t(3.0, .15, 3.45)), (-2.0, _t(3.1, .15, 3.4)), (-5.4, _t(2.5, .5, 3.1))]


def casco(o):
    o.en("casco", "hull")
    # faldón: chapas rosas con filete y, atrás, la celosía
    ys = [9.3, 6.4, 3.5, .6]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        F = Cara(o, (5.62, (a + b) / 2, 2.95), Y, Z); F.panel(0, 0, a - b - .08, 2.0, ("arena", "rosa2", "arena")[i], .12, .12); filete(F, 0, .0, a - b - .5, 1.6, .155, .06)
        if i != 1:
            dhal(F, 0, 0, .62, .13)
        else:
            loto(o, F.q(0, 0, .17), .66)
    F = Cara(o, (5.5, -4.75, 2.95), Y, Z); jali(F, 0, 0, 10.2, 1.95, .16, .66, patas=False)
    o.caja((4.6, -.2, 4.05), (2.1, 20.6, .16), "arena_o", b=.03); o.caja((4.6, 10.35, 3.4), (2.05, .9, .14), "arena_o", b=.03, r=None); lamina(o, [(3.6, 10.1, 4.05), (5.65, 10.1, 4.05), (5.65, 11.0, 3.4), (3.6, 11.0, 3.4)], (0, .6, 1), "escama", e=.1); o.caja((4.62, 11.02, 3.0), (2.0, .06, .8), "goma"); o.caja((4.62, -10.7, 3.4), (2.0, .06, 1.2), "goma")
    # cajones sobre el guardabarros
    for y, m in ((6.4, "arena"), (3.7, "violeta"), (-6.8, "arena"), (-9.0, "rosa2")):
        F = Cara(o, (5.45, y, 4.75), Y, Z); o.caja((4.75, y, 4.72), (1.4, 2.3, 1.2), "arena_o", b=.07); F.panel(0, 0, 2.0, .95, m, .1, .06, None); filete(F, 0, 0, 1.8, .75, .06, .05); F.cierre(.6, 0, .06)
    # colmillos: acero macizo con anillos de bronce, metidos en una bocina
    P = [(2.7, 10.0, 2.7), (2.85, 11.5, 2.3), (2.95, 13.0, 2.25), (2.9, 14.3, 2.7), (2.7, 15.2, 3.6), (2.45, 15.6, 4.7)]; T = list(_chaikin(V([P], dtype=float), 2)[0]); K = len(T)
    r = [.46 - .42 * (i / (K - 1)) ** 1.7 for i in range(K)]
    N = 12; dd = [unir(T[min(i + 1, K - 1)] - T[max(i - 1, 0)]) for i in range(K)]; sec = []
    for p, d, k in zip(T, dd, r):
        a = unir(np.cross(d, X)); b = np.cross(d, a); sec.append([p + (a * math.cos(t) + b * math.sin(t)) * k for t in np.linspace(0, 2 * math.pi, N + 1)])
    o.loft(sec, "acero")
    for i, u in ((K // 5, .5), (K * 2 // 5, .5), (K * 3 // 5, .5)):
        c = T[i] * (1 - u) + T[i + 1] * u; k = (r[i] * (1 - u) + r[i + 1] * u) * 1.14; o.mover(mat(base_z(unir(T[i + 1] - T[i])), c)); o.torno((0, 0, 0), [(k * .95, -.2), (k * 1.08, -.12), (k * 1.08, .12), (k * .95, .2)], "bronce", "z", 14, tapas=False); o.volver()
    o.torno((2.7, 9.6, 2.8), [(.5, .3), (.64, .32), (.64, .9), (.56, 1.1), (.48, 1.1)], "grafito", "y", 14); o.caja((2.7, 9.3, 2.45), (1.4, 1.0, .9), "arena_o", b=.08)
    faro(o, (4.65, 10.0, 4.4), 1.05)
    F = Cara(o, (4.0, -10.92, 4.6), X, Z); F.panel(0, 0, 1.3, .9, "arena_o", .12); F.caja(.2, .16, .5, .26, .1, "roja", .1, .02); F.caja(.2, -.18, .5, .26, .1, "ambar", .1, .02)


def medio(o):
    o.en("medio", "hull"); S = lambda y, w0, w1, z0, z1: [V([x, y, z]) for x, z in ((0, z0), (w0, z0), (w1, z0 + .7), (w1, z1), (-w1, z1), (-w1, z0 + .7), (-w0, z0), (0, z0))]
    o.loft([S(10.4, 2.6, 3.4, 1.9, 3.0), S(9.2, 2.6, 3.5, 1.35, 3.95), S(4.6, 2.6, 3.5, 1.15, 5.45), S(-10.0, 2.6, 3.5, 1.15, 5.45), S(-10.8, 2.6, 3.5, 2.3, 5.0)], "arena_o")
    # frente: la frente pintada del elefante, tres chapas
    A, B, C = (V([0, 10.42, 3.02]), V([0, 9.22, 3.97]), V([0, 4.62, 5.47])); G = Cara(o, (B + C) / 2, -X, C - B); L = np.linalg.norm(C - B)
    for s in (1, -1):
        G.panel(s * 2.45, -.1, 1.95, L - .4, "arena", .2, .13)
        filete(G, s * 2.45, -.1, 1.55, L - .8, .165, .07)
    G.panel(0, -.1, 2.8, L - .4, "escama", .2, .16); z = .195; filete(G, 0, -.1, 2.5, L - .7, z, .07); loto(o, G.q(0, .75, z + .012), 1.0); guarda(G, 0, -1.6, 2.2, .45, z); [guarda(G, s * 2.45, -1.7, 1.3, .36, .165, "petroleo_p") for s in (1, -1)]; [loto(o, G.q(s * 2.45, .7, .177), .55, "petroleo_p", "azafran_p") for s in (1, -1)]
    G = Cara(o, (A + B) / 2, -X, B - A); G.panel(0, 0, 6.6, 1.3, "arena_c", .16, .13); hindi(o, G.q(0, 0, .19), "hathi", .85, "rubia_p", "azafran_p"); F = Cara(o, (0, 10.42, 2.45), -X, Z); F.placa(0, 0, 5.6, .9, "grafito", .12, .1); [ancla_remolque(o, (x, 10.6, 2.2), 1.) for x in (-1.2, 1.2)]
    cadenas(o, (3.3, 10.62, 3.0), (-3.3, 10.62, 3.0), 8, .22, .55)
    for s in (1, -1):                                                    # el nombre del señor en el costado, sobre el guardabarros
        F = Cara(o, (s * 3.52, -1.4, 4.85), Y * s, Z); F.placa(0, 0, 6.6, 1.0, "arena_c", .07, .1); hindi(o, F.q(0, 0, .085), "jaipur", .78, "rubia_p", "azafran_p"); [guarda(F, u, 0, 1.6, .5, .07, "petroleo_p") for u in (-2.3, 2.3)]
    T = Cara(o, (0, 0, 5.46), X, Y); T.escotilla(1.9, 3.7, .62, "arena_o", 2); [T.rejilla(x, -7.4, 2.6, 4.2, 9) for x in (-1.6, 1.6)]; T.panel(0, -4.6, 6.0, .9, "arena", .1, .07); o.cil((0, TORRE[1], 5.5), 2.95, .22, "grafito", "z", 30)
    # popa: persiana, cartel y los caños
    F = Cara(o, (0, -10.88, 3.65), X, Z); F.rejilla(0, .55, 4.6, 1.1, 6); F.placa(0, -.62, 6.6, .8, "escama", .1, .08); horn_ok(F, 0, -.62, .42, .1); limon(o, (3.0, -11.1, 3.0)); cadenas(o, (-3.2, -11.05, 2.6), (2.6, -11.05, 2.6), 6, .22, .5); [o.cil((s * 2.9, -10.95, 4.55), .34, .7, "tubo", "y", 14) for s in (1, -1)]; [o.cil((s * 2.9, -11.31, 4.55), .28, .03, "hueco", "y", 12) for s in (1, -1)]
    o.tubo([(-3.1, -10.4, 5.0), (-3.1, -10.4, 13.1)], .055, "cana", 6); o.torno((-3.1, -10.4, 13.1), [(.03, 0), (.16, .08), (.2, .2), (.1, .34), (.01, .7)], "oro", "z", 10, tapas=False)


FLAG = (-3.1, -10.4, 13.0)


def torre(o):
    o.en("torre", "torre"); P = Piel(o, ST, (0, 0)); k0 = len(o.partes); P.modelar("arena_o"); M = P.B[2]
    for q in o.partes[k0:]:
        q["f"] = partir(q["v"], q["f"])
    espejar(o, k0); o.cil((0, 0, .1), 2.7, .3, "negro2", "z", 28)
    # la frente: cal, y los costados rosa
    B = [banda(o, P, a, b, M[2], m, .04, .2) for a, b, m in ((4.0, 3.0, "arena_c"), (3.0, 1.0, "arena"), (1.0, -2.2, "arena"), (-2.2, -4.6, "rosa2"))]
    a, b = P(2.95, 1., .1), P(1.0, 1., .2); T = Cara(o, (a + b) / 2 + Z * .06, -X, b - a); loto(o, T.q(0, .1, .02), .75, "rubia_p", "azafran_p")
    for s in (1, -1):
        F = B[2](0, s); hindi(o, F.q(0, .0, .01), "7", .95, "cal_p", "negro_p"); lanzahumo(o, P(-1.6, .75, .2) * V([s, 1, 1]), -80 * s, 4, False, .8); o.caja((s * 3.0, OREJA[1], 1.7), (.5, .5, 1.7), "grafito", b=.06)
    visor(o, (1.0, 1.9, 3.2), 1.0, "arena_o"); T = Cara(o, (0, 0, 3.62), X, Y); T.escotilla(-1.1, .7, .66, "arena_o", 2)
    # canasto de popa y la howdah
    k = HOW; w, l, h = 1.55, 1.75, 3.4; o.caja((0, k[1], k[2] + .05), (2 * w + .5, 2 * l + .5, .4), "arena_o", b=.08); o.caja((0, k[1], k[2] + .32), (2 * w + .1, 2 * l + .1, .2), "bronce", b=.04)
    for sx in (1, -1):
        for sy in (1, -1):
            o.torno((sx * w, k[1] + sy * l, k[2] + .4), [(.16, 0), (.16, .16), (.09, .24), (.09, h - .6), (.15, h - .5), (.15, h - .3), (.08, h - .2)], "bronce", "z", 8)
        F = Cara(o, (sx * w, k[1], k[2] + 1.0), Y * sx, Z); jali(F, 0, 0, 2 * l - .3, 1.05, .0, .5, patas=False)
    F = Cara(o, (0, k[1] - l, k[2] + 1.0), X, Z); jali(F, 0, 0, 2 * w - .3, 1.05, 0, .5, patas=False); toldo(o, "torre", w + .55, k[1] + l + .7, k[1] - l - .5, k[2] + h + .05, .6); rollo(o, (0, -5.75, 2.4), 3.6, .34); [bidon(o, (x, -5.5, .9), "bidon", 90) for x in (-1.3, 0, 1.3)]


def oreja(o):
    """Radiador blindado en bisagra: chapa curva en forma de oreja, lista por dentro. Origen en la bisagra, hacia atrás y afuera."""
    o.en("oreja", "oreja"); C = [(0, .95), (-.9, 1.35), (-2.1, 1.25), (-3.0, .7), (-3.25, -.25), (-2.7, -1.2), (-1.7, -1.75), (-.8, -1.55), (0, -.9)]; x = lambda y: .28 + .42 * math.sin(min(1, -y / 3.2) * math.pi * .6)
    out = [V([x(y) + .1, y, z]) for y, z in C]; mid = V([x(-1.7) + .24, -1.6, -.1]); L = lambda k, d=0.: [mid + (p - mid) * k + X * d for p in out]
    f = lambda A, B, m, s=1: [o.malla([A[i], A[(i + 1) % 9], B[(i + 1) % 9], B[i]], [(0, 1, 2, 3)[::s]], m) for i in range(9)]
    A0, A1, A2 = L(1.), L(.86, .05), L(.5, .08); f(A0, A1, "arena_o"); f(A1, A2, "arena"); [o.malla([A2[i], A2[(i + 1) % 9], mid + X * .1], [(0, 1, 2)], "arena") for i in range(9)]; B0 = L(1., -.12); f(A0, B0, "grafito", -1); [o.malla([B0[i], B0[(i + 1) % 9], mid - X * .06], [(2, 1, 0)], "negro2") for i in range(9)]
    q = lambda u, v, k=0.: mid + V([.1 + k - .06 * (u * u + v * v), u, v]); loto(o, q, .8, k=.05); [o.tubo([mid + V([-.1, u, -.95]), mid + V([-.1, u, 1.0])], .06, "acero", 5) for u in (-.9, -.45, 0, .45, .9)]
    o.cil((.05, 0, 0), .16, 2.1, "grafito", "z", 10); [o.caja((.2, -.35, z), (.18, .9, .26), "bronce", b=.03) for z in (.6, -.6)]


def canon_(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.3, -.9), (1.0, -.6), (1.12, 0), (.9, .5), (.55, .8)], "arena_o", "y", 18); y = .7
    for i in range(6):                                                   # camisa térmica en tramos cada vez más finos: la trompa
        L = 1.05; a = .56 - .042 * i; o.torno((0, y, 0), [(a, 0), (a, L * .86), (a * .88, L * .98)], ("arena", "rosa2")[i % 2], "y", 16, tapas=False); o.torno((0, y + L * .82, 0), [(a * 1.0, 0), (a * 1.09, .04), (a * 1.09, .14), (a * .9, .2)], "bronce", "y", 16, tapas=False); y += L
    o.torno((0, y - .1, 0), [(.27, 0), (.23, LARGO - y - 1.0)], "tubo", "y", 14, tapas=False); freno(o, LARGO - 1.5, .23); o.cil((.8, .5, .3), .16, 1.0, "tubo", "y", 8)


def chico(o):
    """Los dos cañones de la howdah."""
    o.en("chico", "chico"); o.cil((0, 0, -.55), .34, .8, "grafito", "z", 12); o.caja((0, -.1, 0), (1.0, 1.7, .62), "arena_o", b=.07); o.caja((-.75, -.2, -.02), (.42, 1.0, .7), "violeta", b=.05); o.cil((.62, .3, .12), .18, .5, "grafito", "y", 10); o.cil((.62, .57, .12), .14, .04, "lente", "y", 10)
    for x in (-.24, .24):
        o.cil((x, 1.3, 0), .13, 1.2, "grafito", "y", 9); o.cil((x, 2.3, 0), .07, 2.6, "tubo", "y", 8); o.cil((x, 3.6, 0), .13, .4, "grafito", "y", 9)


def construir():
    o = Obra(); casco(o); medio(o); torre(o); oreja(o); canon_(o); chico(o); OR.modelar(o, "bronce", "arena_o"); T = V(TORRE)
    panio(o, "bandera", "bandera", 3.2, 2.0, [(0, 1, 0, 1, "tela_t")], lambda E: bandera_i(o, E, 3.2, 2.0))
    o.copias |= {"casco": [(np.eye(4), igual), (ESX, igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "chico": [(mat(None, T + V(HOW) + V(CH)), igual)], "oreja": [(mat(None, T) @ M @ mat(None, OREJA), suf(n)) for n, M in (("D", np.eye(4)), ("I", ESX))], "bandera": [(mat(None, FLAG), igual)]}
    return o


ESCAPES = ()
TIRO, RAF = 30, (4, 7, 10, 13, 48, 51, 54, 57, 60)
DISPAROS = tuple(sorted([(TIRO, "muzzle_canon")] + [(c, "muzzle_chico") for c in RAF]))


def huesos():
    T = V(TORRE); c = T + V(CANON); h = T + V(HOW) + V(CH)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "chico": ("torre", tuple(h)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "muzzle_chico": ("chico", tuple(h + V([0, 3.9, 0]))), "bandera": ("hull", FLAG)}
    for n, s in (("D", 1), ("I", -1)):
        H[f"oreja_{n}"] = ("torre", tuple(T + V(OREJA) * V([s, 1, 1])))
    OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 16, 0.)], 1.1, (TIRO,), .22); s = math.sin
    p["canon"] = (rot("x", {"idle": 1.5 * s(w), "move": 2 + 1.0 * s(w), "attack": 0}[a]), (0, 0, 0)); p["chico"] = (rot("z", {"idle": 22 * s(w + 1), "move": 0, "attack": 0}[a]), (0, 0, 0)); ab = {"idle": 7 + 7 * s(2 * w), "move": 3 + 3 * s(2 * w), "attack": 0.}[a]
    if a == "attack":
        p["torre"] = (I3, (0, 0, 0)); p["canon"] = (rot("x", 2 * suave(f, 14, 26) - 2 * suave(f, 56, 70)), (0, -1.1 * golpe(f, TIRO, 1.2, 14), 0)); p["chico"] = (rot("z", 18 * suave(f, 0, 4) - 34 * suave(f, 36, 46) + 16 * suave(f, 62, 71)) @ rot("x", 5), (0, rafaga(f, RAF, .2), 0)); ab = 26 * (suave(f, TIRO, TIRO + 6) - suave(f, 52, 70))
    p["oreja_D"], p["oreja_I"] = (rot("z", ab), (0, 0, 0)), (rot("z", -ab), (0, 0, 0)); OR.pose(p, a, t); ondear(p, w); return p
