"""Tanque ligero de Nueva Seleucia, el Catafracto: "Jinetes acorazados, todo hierro de la cabeza a los cascos. Los nuestros tienen orugas." Un cazacarros bajo,
vestido de escamas de hierro que cuelgan casi hasta el suelo y se hamacan al andar, con un cañón larguísimo que descansa en una horquilla con cadena, como la lanza
de dos manos que se colgaba del cuello del caballo. Tira en plena carrera: dos turbinas lo empujan los últimos metros."""
from fac_estilo import *
from zsl_mecanizada import MATS as _S

MATS = _S | {
    "hierro": dict(c=(104, 108, 116), c2=(82, 86, 96), cm=.7, cu=.5, cb=.2, r=.36, me=.75, g=.6, s=1.2, ba=.5, fi=(178, 184, 194)), "hierro2": dict(c=(70, 74, 84), c2=(58, 62, 72), cm=.7, cu=.5, cb=.2, r=.4, me=.7, g=.6, s=1.1, ba=.5, fi=(150, 156, 168)),
    "quemado": dict(c=(92, 80, 84), c2=(120, 90, 66), cm=1.1, cu=.5, cb=.3, r=.4, me=.7, g=.6, s=1., ba=0., fi=(160, 148, 140)),
}
ANIMS = {"idle": 96, "move": 24, "attack": 72}
OR = Oruga(1.15, 6, 17, 1.7)
OX = 2.45
E = {"D": mat(None, (OX, 0, 0)), "I": ESX @ mat(None, (OX, 0, 0))}
_m = ((3.1, 2.68), (3.42, 2.95), (3.42, 3.5), (2.85, 4.35), (2.4, 4.5))
SEC = [(8.7, ((1.2, 2.05), (1.6, 2.3), (1.6, 2.55), (1.3, 2.8), (1.05, 2.85))), (6.9, ((2.75, 2.5), (3.2, 2.8), (3.2, 3.15), (2.7, 3.65), (2.2, 3.75))), (3.6, _m), (.2, _m), (-3.4, _m), (-6.8, _m), (-8.3, ((2.9, 2.8), (3.2, 3.05), (3.2, 3.5), (2.7, 4.15), (2.2, 4.25)))]
TECHO = 4.62
CAS = (0, -1.0, TECHO - .1)                                         # casamata
CAN = (0, 1.4, 5.85)                                               # muñón
LC = 11.6
HOR = (0, 7.55, 3.45)                                              # horquilla
CUP, ARMA = (.95, -2.4, 6.75), .95
TUR = (1.35, -6.6, 5.05)                                           # turbinas
GUARDA = 7.                                                       # la llama se modela adentro del casco (el juego mide la malla en reposo); la saca la animación
PETO = [(6.9, 2.35), (2.35, -2.2), (-2.2, -6.75)]                    # paños de escamas de cada costado
XP, ZP = 3.62, 3.3
FLAG = (-2.1, -7.6, 10.4)


def escamas(o, f, L, filas, w, h, mats, solape=.62):
    """Paño de escamas: f(u, v, k) da el punto a u del centro, v hacia abajo y k hacia afuera. Cada fila tapa los remaches de la de abajo."""
    n = max(1, int(round(L / w)))
    for j in range(filas):
        for i in range(n + j % 2):
            u = -L / 2 + L / n * (i + (.5 if j % 2 == 0 else 0.)); v = h * solape * j
            a, b = max(-L / 2, u - L / n * .48), min(L / 2, u + L / n * .48)
            if b - a < .1:
                continue
            k = .05 + .035 * (filas - j); c = (a + b) / 2
            P = [(a, v, k - .03), (b, v, k - .03), (b, v + h * .62, k + .06), (c, v + h, k + .1), (a, v + h * .62, k + .06)]
            F = [f(*p) for p in P]; B = [f(x, y, z - .08) for x, y, z in P]
            m = mats[(i + j) % len(mats)] if not isinstance(mats[0], tuple) else mats[j % len(mats)][i % len(mats[j % len(mats)])]
            o.malla(F + B, [(0, 1, 2, 3, 4)[::-1], (1, 6, 7, 2)[::-1], (2, 7, 8, 3)[::-1], (3, 8, 9, 4)[::-1], (4, 9, 5, 0)[::-1]], m)
            o.caja((0, 0, 0), (.07, .07, .07), "bronce", b=0, t=tuple(f(c, v + h * .26, k + .02)))


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["hierro2", None, ("arena", "arena", "arena", "arena", "arena", "arena2"), "arena2"], ("arena", "arena", "arena2", "arena2", "arena2", "arena2"))
    # riel del que cuelga la barda, con su greca
    o.caja((3.48, -.2, 3.42), (.24, 14.4, .5), "violeta", b=.05); meandro(o, (3.61, -.2, 3.42), Y, Z, 13.8, .34)
    # hombreras: ladrillos de blindaje en el chaflán
    w = Pared((3.42, 0, 3.5), (2.85, 0, 4.35))
    for k in range(7):
        o.chapa([w(3.2 - 1.42 * k - 1.3, .12), w(3.2 - 1.42 * k, .12), w(3.2 - 1.42 * k, .9), w(3.2 - 1.42 * k - 1.3, .9)], "arena" if k % 2 else "arena2", e=.18, junta=0, ch=.05)
    # faros, ganchos, luces
    o.caja((2.45, 7.6, 3.3), (.7, .5, .45), "arena2", b=.08); o.cil((2.45, 7.88, 3.32), .17, .08, "luz", "y", 10)
    o.torno((1.15, 8.95, 2.2), [(.26, -.07), (.26, .07), (.14, .07), (.14, -.07)], "acero", "x", 9, cerrado=True)
    o.caja((2.65, -8.4, 3.75), (.5, .14, .36), "rojo", b=.03); lamina(o, [(1.6, -8.3, 2.7), (3.3, -8.3, 2.7), (3.3, -8.6, 1.5), (1.6, -8.6, 1.5)], -Y, "goma", e=.08)
    # turbinas de empuje
    x, y, z = TUR
    o.torno((x, y, z), [(.5, 1.9), (.72, 2.0), (.86, 1.6), (.9, .4), (.86, -1.0), (.7, -1.7)], "arena", "y", 16, tapas=False); o.torno((x, y, z), [(.69, -1.6), (.64, -2.4), (.54, -2.4), (.4, -1.5)], "quemado", "y", 16, tapas=False)
    o.torno((x, y, z), [(.5, 1.92), (.44, 1.3), (.02, 1.3)], "negro", "y", 14, tapas=False); o.torno((x, y, z), [(.2, 1.2), (.18, 1.7), (.02, 2.0)], "bronce", "y", 9, tapas=False); o.cil((x, y - 1.7, z), .42, .04, "negro", "y", 12)
    for a, r in ((1.0, .93), (-.9, .9)):
        o.torno((x, y, z), [(r - .06, a - .1), (r, a - .07), (r, a + .07), (r - .06, a + .1)], "bronce", "y", 16, tapas=False)
    for k in range(5):
        t = math.radians(20 + 35 * k); o.caja((0, 0, 0), (.12, .7, .05), "hueco", r=rot("y", 90 - math.degrees(t)), t=(x + .885 * math.cos(t), y + .1, z + .885 * math.sin(t)))
    o.caja((x, y, 4.5), (.7, 2.4, .5), "arena2", b=.06); o.tubo([(x + .75, y + .6, z - .2), (x + 1.2, y + 1.2, 4.5)], .1, "acero", 6)


def barda(o):
    """Los paños de escamas: origen en el riel, cuelgan hacia -Z y miran a +X."""
    L = PETO[0][0] - PETO[0][1]
    o.en("barda", "barda")
    f = lambda u, v, k: V([k + .02 * v, u, -v])
    o.caja((-.06, 0, -1.05), (.08, L - .08, 2.1), "cuero"); o.caja((.02, 0, -.02), (.3, L - .06, .16), "bronce", b=.03)
    escamas(o, f, L - .08, 4, .62, .82, [("hierro", "hierro", "hierro2"), ("hierro2", "hierro", "hierro"), ("hierro", "hierro2", "hierro"), ("bronce", "bronce")])
    lamina(o, [(-.02, -L / 2 + .06, -2.05), (-.02, L / 2 - .06, -2.05), (-.02, L / 2 - .06, -2.5), (-.02, -L / 2 + .06, -2.5)], X, "tela_v", e=.03, dorso="tela_v", ch=.01)
    for k in range(int(L / .3)):                                   # fleco
        o.caja((0, -L / 2 + .2 + .3 * k, -2.58), (.05, .12, .22), "oro_p", b=0)
    o.copias["barda"] = [(S @ mat(None, (XP, (a + b) / 2, ZP)), lambda h, i=i, l=l: f"barda_{l}{i}") for i, (a, b) in enumerate(PETO) for l, S in (("D", np.eye(4)), ("I", ESX))]


def medio(o):
    o.en("medio", "hull")
    o.caja((0, -.2, 1.75), (3.0, 15.6, 1.9), "negro2", b=.15)
    for s in (1, -1):
        for k in (1, -1):
            o.cil((s * 1.6, k * OR.recta / 2, OR.zc), .32, 1.2, "acero", "x", 10)
    # pechera de escamas en la proa, partida en dos por la quilla
    for s in (1, -1):
        a, b = V([s * .14, 8.95, 0]), V([s * 3.5, 6.98, 0]); d = unir(b - a); L = float(np.linalg.norm(b - a)); c = (a + b) / 2
        n = V([s * abs(d[1]), abs(d[0]), 0])
        dd = d if np.cross(d, Z) @ n > 0 else -d
        escamas(o, lambda u, v, k: c + dd * u + n * (k + .03 * v) + V([0, 0, 2.62 - v]), L, 3, .56, .72, [("hierro", "hierro2"), ("hierro",), ("bronce",)])
        o.malla([c + dd * x + V([0, 0, z]) for x, z in ((-L / 2, .95), (L / 2, .95), (L / 2, 2.65), (-L / 2, 2.65))], [(0, 1, 2, 3)], "cuero"); o.tubo([a + V([0, 0, 2.66]), b + V([0, 0, 2.72])], .1, "bronce", 6)
    o.losa([(8.9, .95), (9.25, 1.5), (9.2, 2.75), (8.75, 3.0), (8.6, 1.0)], -.16, .16, "bronce", ch=.05)
    # testera: la chapa de la trompa, con el ancla
    a, b = V([0, 8.7, 2.85]), V([0, 6.9, 3.75]); u = unir(b - a); n = unir(np.cross(b - a, X)); c = a + (b - a) * .32 + n * .1
    placa(o, c, -X, u, 2.0, 1.05, "violeta", e=.08, corte=.2); ancla(o, plano_q(c + n * .09, -X, u, .02), .48)
    # horquilla de la lanza y su cadena
    x, y, z = HOR
    o.caja((0, y, z + .1), (1.2, .9, .5), "arena2", b=.08)
    for s in (1, -1):
        o.tubo([(s * .16, y, z + .2), (s * .2, y, z + 1.0), (s * .5, y, z + 1.65), (s * .5, y, z + 2.5)], .13, "bronce", 7); o.tubo([(s * .9, y - 1.6, 3.9), (s * .3, y, z + 1.2)], .09, "acero", 6)
    o.cil((0, y, z + 1.92), .15, .95, "acero", "x", 9)
    for k in range(9):                                             # cadena
        t = k / 8; q = V([-.5 + t, y, z + 2.45 - .16 * math.sin(math.pi * t)])
        o.caja((0, 0, 0), (.17, .1 if k % 2 else .04, .04 if k % 2 else .1), "acero", b=.01, t=tuple(q))
    # casamata
    k0 = len(o.partes)
    o.mover(mat(None, CAS))
    S = [(3.5, 1.0, 1.35, 1.0, 0, .45, 1.1), (2.1, 2.1, 2.45, 1.55, 0, .5, 2.05), (-1.9, 2.2, 2.55, 1.65, 0, .5, 2.2), (-3.3, 1.7, 2.1, 1.35, 0, .5, 1.7)]
    p = coraza(o, S, "negro2", ["arena", "arena", "arena2"], ["arena2", "arena", "arena2"], e=.12, ch=.045, junta=.02)
    # yelmo: ranura de visión y nervio de bronce
    g = lambda u, v, k: (lambda A, B, C_, D: (A * (1 - u) + B * u) * (1 - v) + (C_ * (1 - u) + D * u) * v + unir(np.cross(B - A, C_ - A) * [1, 1, 1]) * k)(p(0, 2), p(1, 2), p(0, 3), p(1, 3))
    n = unir(np.cross(p(1, 2) - p(0, 2), p(0, 3) - p(0, 2))); s = 1 if n[1] > 0 else -1
    q = lambda u, v, k: g(u, v, 0.) + n * s * k
    lamina(o, [q(.12, .42, .13), q(.9, .42, .13), q(.9, .78, .13), q(.12, .78, .13)], n * s, "arena2", e=.1); lamina(o, [q(.18, .54, .25), q(.84, .54, .25), q(.84, .67, .25), q(.18, .67, .25)], n * s, "vidrio", e=.03, ch=.01)
    w = Pared((2.55, 0, .5), (1.65, 0, 2.2), .14); placa(o, w(.1, .5), Y, w.arr, 1.9, 1.35, "violeta", e=.07, corte=.25); ancla(o, plano_q(w(.1, .5, .08), Y, w.arr, .02), .58)
    for k in range(3):
        o.cil((0, 0, 0), .13, .5, "acero", "y", 8, r=rot("z", -36) @ rot("x", 30), t=(1.95, 1.5 - .4 * k, 1.75))
    o.tubo([p(i, 3) + V([.03, 0, .06]) for i in range(4)], .06, "bronce", 5)
    o.volver(); espejar(o, k0)
    o.cil((CUP[0], CUP[1], CUP[2] - .02), .82, .28, "arena2", "z", 16, b=.05); o.caja((-.95, -2.2, 6.86), (.8, .7, .5), "arena2", b=.1); o.cil((-.95, -1.82, 6.88), .2, .1, "vidrio", "y", 10); o.caja((-.9, -.5, 6.74), (.9, .9, .14), "arena2", b=.04)
    # paño púrpura con el ancla sobre las turbinas, para que lo reconozcan de arriba
    P = [(-4.55, 6.12), (-5.4, 6.12), (-7.3, 6.06), (-8.1, 5.78)]
    for (y0, z0), (y1, z1) in zip(P, P[1:]):
        lamina(o, [(-1.15, y0, z0), (1.15, y0, z0), (1.15, y1, z1), (-1.15, y1, z1)], Z, "tela_v", e=.05, dorso="tela_v", ch=.01)
        for s in (1, -1):
            lamina(o, [(s * 1.15, y0, z0 + .01), (s * 1.3, y0, z0 - .02), (s * 1.3, y1, z1 - .02), (s * 1.15, y1, z1 + .01)], Z, "oro_p", e=.05, dorso="tela_v", ch=.01)
    ancla(o, lambda a, b, k=0.: V([a, -6.35 + b, 6.09 + .0315 * (b + .95) + .06 + k]), .88)
    o.caja((0, -6.3, 4.95), (1.2, 3.4, 1.0), "arena2", b=.1)
    placa(o, (0, -8.36, 3.6), X, Z, 3.2, 1.2, "arena2", e=.1, corte=.2)
    for k in range(5):
        o.caja((0, -8.47, 3.2 + .2 * k), (2.8, .08, .1), "acero")
    o.cil((FLAG[0], FLAG[1], 7.4), .06, 6.0, "acero", "z", 7); o.torno(FLAG, [(.1, 0), (.17, .14), (.12, .4), (.02, .8)], "bronce", "z", 7); antena(o, 2.2, -4.2, TECHO, 4.6, "acero", "arena2")


def lanza(o):
    """El cañón: origen en el muñón."""
    o.en("canon", "canon")
    o.torno((0, 0, 0), [(.95, -.5), (.9, .5), (.62, 1.0)], "arena2", "y", 14, tapas=False); o.cil((0, .2, 0), .5, 2.2, "acero", "x", 12, b=.06)
    o.torno((0, 0, 0), [(.42, .6), (.42, 3.0), (.32, 3.2), (.3, 5.0), (.24, 5.2), (.19, LC - 1.7)], "tubo", "y", 14, tapas=False)
    o.torno((0, 0, 0), [(.44, 1.2), (.44, 2.7)], "arena", "y", 14, tapas=False)
    for k in range(7):                                             # empuñadura: cuero trenzado
        o.torno((0, 0, 0), [(.3, 3.45 + .22 * k), (.345, 3.5 + .22 * k), (.345, 3.62 + .22 * k), (.3, 3.67 + .22 * k)], "cuero", "y", 12, tapas=False)
    for y, r in ((1.15, .5), (2.75, .5), (3.3, .4), (5.12, .36), (7.4, .29), (9.0, .27)):
        o.torno((0, y, 0), [(r - .1, -.12), (r, -.08), (r, .08), (r - .1, .12)], "bronce", "y", 14, tapas=False)
    # freno de boca en hoja de lanza, con lumbreras
    o.losa([(LC - 1.8, -.17), (LC - 1.45, -.44), (LC - .5, -.3), (LC, -.14), (LC, .14), (LC - .5, .3), (LC - 1.45, .44), (LC - 1.8, .17)], -.17, .17, "bronce", ch=.06)
    for y in (LC - 1.4, LC - 1.05, LC - .7):
        for s in (1, -1):
            o.caja((0, y, s * .2), (.38, .17, .2), "negro")
    o.cil((0, LC + .005, 0), .1, .02, "negro", "y", 8)
    o.copias["canon"] = [(mat(None, CAN), igual)]


def tirador(o):
    pesada(o, "arma", "tirador", L=2.9, r=.1, escudo=False)
    o.cil((0, .2, -.5), .09, .9, "acero", "z", 7)
    persona(o, ((.2, .5, 4.0), (-.2, .5, 4.0)), ("tunica", "calza", "hierro", "bronce"), "cresta", piernas=False, p=(0, -1.4, -4.0))
    for s in (1, -1):
        o.tubo([(s * .1, -1.05, -.02), (s * .2, -1.2, -.02)], .05, "negro2", 5)
    o.copias["arma"] = [(mat(None, V(CUP) + V([0, .75, ARMA])), igual)]


def construir():
    o = Obra()
    casco(o); barda(o); medio(o); lanza(o); tirador(o)
    OR.modelar(o, guias=False); OR.apoyos(o, "carro", "carro", n=7, cubo="bronce", r=.45)
    for y, h in ((OR.recta / 2, "curvaf"), (-OR.recta / 2, "curvar")):
        motriz(o, OR, "carro", h, y, .85, cubo="bronce", llanta="arena2")
    o.copias["carro"] = [(P, suf(n)) for n, P in E.items()]
    for n, P in E.items():
        OR.colocar(o, n, P)
    fuego(o, "fuego", "fuego", 4.6, .62, 1, 10, ("fuego_c", "fuego_c", "fuego_n", "fuego_r"))
    M = mat(rot("z", 180), V(TUR) + V([0, -2.2 + GUARDA, 0]))
    o.copias["fuego0"] = [(M, lambda h: "fuego_D"), (ESX @ M, lambda h: "fuego_I")]
    o.libres = {"fuego0"}
    panio(o, "bandera", "bandera", 2.8, 1.8, [(0, 1, 0, .1, "oro"), (0, 1, .1, .9, "tela_v"), (0, 1, .9, 1, "oro")], lambda q: ancla(o, q, .64)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIRO = 15
DISPAROS = ((TIRO, "muzzle_main"),) + tuple((c, "muzzle_arma") for c in (34, 37, 40, 43, 46, 49))


def huesos():
    a = V(CUP) + V([0, .75, ARMA])
    H = {"hull": (None, (0, 0, 2)), "canon": ("hull", CAN), "muzzle_main": ("canon", (0, CAN[1] + LC + .1, CAN[2])), "tirador": ("hull", tuple(V(CUP) + V([0, 0, ARMA]))), "muzzle_arma": ("tirador", tuple(a + V([0, 3.4, 0]))), "bandera": ("hull", FLAG)}
    for l, s in (("D", 1), ("I", -1)):
        for i, (y0, y1) in enumerate(PETO):
            H[f"barda_{l}{i}"] = ("hull", (s * XP, (y0 + y1) / 2, ZP))
        H[f"fuego_{l}"] = ("hull", (s * TUR[0], TUR[1] - 2.2 + GUARDA, TUR[2]))
    for n, P in E.items():
        OR.huesos(H, n, P, "hull")
    return H


def _avance(f):
    """La carga: arranca, llega con el tiro y vuelve despacio a su lugar."""
    return 3.4 * (suave(f, 0, 17) ** 1.2 - suave(f, 24, 66))


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("tirador", 24, 1.2)], .7, tiros=(), empuje=0)
    s = math.sin
    sig = lambda l: 1 if l == "D" else -1
    if a == "attack":
        g = golpe(f, TIRO, 1.3, 11); d = _avance(f) - .55 * g
        p["hull"] = (rot("x", 1.5 * (suave(f, 0, 5) - suave(f, 9, 15)) + 1.4 * g), (0, d, 0))
        for n in E:
            OR.pose(p, n, (d / OR.paso) % 1, 0, pasos=1, cabeceo=0)
            p[f"carro_{n}"] = (I3, (0, 0, 0))
        e = suave(f, 0, 3) * (1 - suave(f, 13, 18))
    elif a == "move":
        for k, n in enumerate(E):
            OR.pose(p, n, t, k * 1.57, cabeceo=.2)
        g, e = 0, .3
    else:
        g, e = 0, 0
    p["canon"] = (I3, (0, -1.35 * g + (.04 * s(2 * w) if a == "move" else 0), 0))
    for l in "DI":
        for i in range(3):
            k = {"idle": .5 + .5 * s(w + .8 * i), "move": 3 + 3 * s(w + 1.1 * i + (l == "I")), "attack": 1.5 + 5.5 * suave(f, 0, 12) * (1 - suave(f, 17, 40)) * (1 + .5 * s(.9 * f + i)) + 6 * g}[a]
            p[f"barda_{l}{i}"] = (rot("y", -sig(l) * k), (0, 0, 0))
        p[f"fuego_{l}"] = (I3, (0, -GUARDA, 0), max(.02, e * (1 + .16 * s((2.1 if a == "attack" else math.pi / 3) * f + (l == "I")))))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
