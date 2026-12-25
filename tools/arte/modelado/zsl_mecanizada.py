"""Mecanizado de Nueva Seleucia, la Falange: un transporte de ocho ruedas para el desierto con una pared de escudos plateados colgada de cada costado, que se
hamacan para tragarse la carga hueca, y los fusiles de la tropa asomando entre uno y otro. Arriba, diez cañones largos y finos como sarisas: marchan en alto y, a la
orden del estratega, bajan todos juntos."""
from fac_estilo import *

MATS = BASE | {
    "arena": dict(c=(188, 164, 122), c2=(170, 146, 106), cm=.8, cu=.5, cb=.14, r=.72, me=.05, g=1.05, s=1.15, ba=.75, pan=.62, pl=.35, fi=(120, 108, 88)), "arena2": dict(c=(128, 108, 80), r=.7, g=.8, s=1., ba=.75, fi=(176, 158, 128)),
    "violeta": dict(c=(92, 44, 98), c2=(78, 36, 86), cm=.8, cu=.5, cb=.14, r=.58, me=.1, g=1.05, s=1.1, ba=.6, pan=.62, pl=.3, fi=(158, 122, 160)), "plata": dict(c=(176, 182, 188), c2=(152, 160, 170), cm=.7, cu=.5, cb=.2, r=.3, me=.75, g=.5, s=1.1, ba=.35, fi=(226, 230, 234)),
    "bronce": dict(c=(168, 114, 54), c2=(144, 96, 46), cm=1.2, cu=.5, cb=.25, r=.34, me=.85, g=.6, s=1., ba=0., fi=(226, 180, 108)), "negro_m": dict(c=(128, 108, 80), r=.65, g=.8, s=.9, ba=.4), "ambar": dict(c=(168, 114, 54), r=.4, me=.8, g=.6, s=.9, ba=0.), "neon": dict(c=(168, 114, 54), r=.4, me=.7, g=0., s=0., ba=0.),
    "amb_p": pintura((214, 170, 80)), "oro_p": pintura((222, 178, 82)), "violeta_p": pintura((92, 40, 100)), "tela_v": tela((104, 44, 120), (92, 38, 108)), "purpura": tela((112, 42, 122), (96, 34, 106)), "tunica": tela((184, 164, 128)), "calza": tela((92, 78, 62)),
}
ANIMS = {"idle": 96, "move": 24, "attack": 96}
RR, RW, RX = 1.62, 1.2, 2.85
EJES = [7.6, 3.4, -3.6, -7.8]
_m = ((2.2, 2.0), (3.35, 3.5), (3.3, 4.7), (2.85, 7.0), (2.45, 7.35))
SEC = [(11.0, ((1.7, 2.7), (2.2, 3.1), (2.2, 3.7), (1.95, 4.05), (1.75, 4.15))), (9.9, ((2.2, 2.2), (3.0, 3.3), (2.95, 4.4), (2.5, 5.3), (2.15, 5.5))), (7.6, _m), (4.0, _m), (.4, _m), (-3.2, _m), (-6.8, _m), (-9.8, _m), (-10.8, ((2.2, 2.4), (3.1, 3.6), (3.05, 4.7), (2.65, 6.6), (2.3, 6.9)))]
TECHO = 7.47
ESC = [7.0, 3.7, .4, -2.9, -6.2]                                    # centro de cada escudo
BX, BZ = 3.62, 6.95                                                # riel del que cuelgan
EA, EH = 1.8, 2.06                                                # semiejes del escudo
TOR, MUN = (0, 1.5, TECHO), (0, .3, 2.0)                            # plato y eje de los caños
COL = [(k - 2) * .6 for k in range(5)]
LS = 8.6
FLAG = (2.3, -10.0, 13.4)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena2", "arena", ("arena", "arena", "arena", "arena", "arena", "arena", "violeta", "arena2"), "arena2"], ("arena", "arena", "arena", "arena2", "arena2", "arena", "arena", "arena2"))
    # visera del conductor y chapa púrpura de la trompa
    a, b = pt(1, 5), pt(2, 5)
    n = unir(np.cross(b - a, X))
    f = lambda u, v, k=.12: V([(a[0] + (b[0] - a[0]) * v) * u, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]) + n * k
    for u0, u1 in ((.06, .46), (.54, .94)):
        o.chapa([f(u0, .42), f(u0, .84), f(u1, .84), f(u1, .42)], "arena2", e=.16, junta=0, ch=.05); o.chapa([f(u0 + .05, .54, .27), f(u0 + .05, .72, .27), f(u1 - .05, .72, .27), f(u1 - .05, .54, .27)], "vidrio", e=.03, junta=0, ch=.01)
    lamina(o, [f(0, .92, .1), f(1.0, .92, .1), f(1.0, .92, .1) + V([0, .75, .3]), f(0, .92, .1) + V([0, .75, .3])], V([0, -.3, 1]), "bronce", e=.08)
    # rieles de los escudos con la greca, bisagras y puntales
    o.caja((BX - .22, (ESC[0] + ESC[-1]) / 2, BZ + .28), (.3, 17.6, .56), "violeta", b=.05); meandro(o, (BX - .07, (ESC[0] + ESC[-1]) / 2, BZ + .28), Y, Z, 17.2, .4)
    for y in ESC:
        for d in (-.75, .75):
            o.caja((BX + .02, y + d, BZ), (.34, .34, .26), "bronce", b=.05)
        o.tubo([(BX - .3, y + 1.65, BZ + .1), (2.7, y + 1.65, BZ + .55)], .1, "acero", 5)
        # rótula del fusil, en el hueco que dejan dos escudos
        o.torno((3.0, y - 1.65, 6.32), [(.44, -.1), (.42, .12), (.26, .26), (.12, .3)], "arena2", "x", 12, tapas=False)
    # paño púrpura con el ancla, atrás
    w = Pared((3.3, 0, 4.7), (2.85, 0, 7.0)); w.placa(o, -9.0, .5, 1.5, 1.9, "violeta", e=.08, corte=.25); ancla(o, w.q(-9.0, .5, .11), .78)
    # guardabarros corridos: de acero, con canto de bronce
    for y0, y1 in ((9.9, 1.3), (-1.4, -10.4)):
        o.caja((3.05, (y0 + y1) / 2, 3.36), (1.3, y0 - y1, .12), "arena2", b=.03); o.caja((3.72, (y0 + y1) / 2, 3.32), (.07, y0 - y1, .3), "bronce", b=.02)
        lamina(o, [(2.4, y0, 3.36), (3.7, y0, 3.36), (3.7, y0 + .75, 2.5), (2.4, y0 + .75, 2.5)], V([0, 1, 1]), "arena", e=.1)
    lamina(o, [(2.4, -10.4, 3.36), (3.7, -10.4, 3.36), (3.7, -11.0, 2.4), (2.4, -11.0, 2.4)], V([0, -1, 1]), "arena", e=.1)
    o.caja((2.75, -.05, 2.35), (1.1, 2.3, 1.5), "arena2", b=.1); o.caja((3.32, -.05, 2.5), (.08, 1.7, .9), "hueco"); [o.caja((3.36, -.05, 2.2 + .2 * k), (.08, 1.7, .08), "acero") for k in range(4)]
    # faros, luces, espejos
    o.caja((1.45, 11.1, 3.45), (1.0, .16, .5), "negro2", b=.05)
    for x in (1.22, 1.68):
        o.cil((x, 11.2, 3.45), .17, .08, "luz", "y", 10)
    o.caja((2.3, -10.95, 5.6), (.4, .14, .6), "rojo", b=.03); o.tubo([(2.6, 9.0, 6.0), (3.5, 9.7, 6.3), (3.5, 9.7, 5.5)], .055, "acero", 5); o.caja((3.5, 9.7, 5.75), (.45, .1, .85), "arena2", b=.05)
    # techo: escotillas de la tropa y lanzadores contra drones
    for y in (-4.2, -6.6):
        o.caja((1.25, y, TECHO + .08), (1.7, 1.8, .18), "arena2", b=.06); o.caja((1.95, y, TECHO + .2), (.14, 1.1, .12), "acero"); o.caja((1.05, y - .5, TECHO + .2), (.6, .1, .1), "acero")
    for k in range(3):
        o.cil((0, 0, 0), .13, .55, "acero", "y", 8, r=rot("z", -40) @ rot("x", 32), t=(1.8 - .02 * k, 5.9 - .42 * k, TECHO + .3))
    o.caja((1.75, 5.45, TECHO + .08), (.6, 1.4, .2), "arena2", b=.04)


def medio(o):
    o.en("medio", "hull")
    o.caja((0, -.2, 2.2), (2.6, 20.2, 1.1), "negro2", b=.1)
    for y in EJES:
        o.cil((0, y, RR), .22, 5.0, "acero", "x", 8); o.caja((0, y, RR + .1), (1.1, 1.0, .9), "negro2", b=.1)
    # espolón de trirreme, de tres hojas: para correr autos y puertas
    o.caja((0, 11.2, 2.75), (2.6, .9, 1.1), "arena2", b=.12)
    for z in (2.35, 2.75, 3.15):
        o.losa([(11.5, z - .09), (12.35, z - .03), (12.35, z + .03), (11.5, z + .09)], -1.15, 1.15, "bronce", ch=.02)
    o.caja((0, 11.75, 2.75), (.34, .9, 1.25), "bronce", b=.06)
    for s in (1, -1):
        o.torno((s * 1.75, 11.15, 2.7), [(.27, -.07), (.27, .07), (.15, .07), (.15, -.07)], "acero", "x", 9, cerrado=True)
    a, b = V([0, 11.0, 4.15]), V([0, 9.9, 5.5]); n = unir(np.cross(b - a, X)); c = a + (b - a) * .5 + n * .1
    placa(o, c, -X, unir(b - a), 2.9, 1.45, "violeta", e=.09, corte=.25); ancla(o, plano_q(c + n * .1, -X, unir(b - a), .02), .66)
    # ojo del conductor, conducto y antenas
    o.cil((0, 7.4, TECHO + .2), .3, .4, "arena2", "z", 10, b=.05); o.caja((0, 7.45, TECHO + .6), (.6, .6, .5), "arena", b=.1); o.cil((0, 7.78, TECHO + .62), .17, .1, "vidrio", "y", 10)
    o.cil((0, TOR[1], TECHO + .02), 2.35, .3, "bronce", "z", 28, b=.05)
    antena(o, -2.1, -8.6, TECHO, 5.2, "acero", "arena2"); antena(o, -2.2, 6.6, 7.3, 3.6, "acero", "arena2")
    o.caja((0, -8.7, TECHO + .28), (2.6, 1.3, .6), "lona", b=.18); [o.caja((x, -8.7, TECHO + .29), (.14, 1.36, .64), "cuero", b=.03) for x in (-.8, .8)]
    # rampa de popa
    placa(o, (0, -10.86, 4.9), X, Z, 3.7, 3.3, "arena", e=.16, corte=.35); placa(o, (0, -11.02, 5.35), X, Z, 1.9, 1.9, "violeta", e=.07, corte=.2); ancla(o, plano_q((0, -11.09, 5.35), X, Z, .02), .8); peligro(o, (0, -11.02, 3.65), X, Z, 3.2, .36)
    for s in (1, -1):
        o.cil((s * 1.6, -11.0, 3.35), .16, .7, "acero", "x", 9); o.tubo([(s * 1.7, -10.95, 6.3), (s * 1.7, -11.15, 4.6)], .07, "acero", 5)
    o.cil((FLAG[0], FLAG[1], 10.2), .07, 6.4, "acero", "z", 7); o.torno(FLAG, [(.1, 0), (.18, .14), (.13, .4), (.02, .85)], "bronce", "z", 7)


def escudo(o):
    """Un escudo argiráspide: plato ovalado, con nervio, borde de bronce y el ancla. Origen en la bisagra, cuelga hacia -Z y mira a +X."""
    o.en("escudo", "escudo")
    n = 16                                                          # óvalo alto, de caras planas: chapa plegada, no plato torneado
    ang = lambda k: 2 * math.pi * (k + .5) / n
    sup = lambda c: math.copysign(abs(c) ** .82, c)
    P = lambda r, t, x: V([x, EA * r * sup(math.cos(t)), -EH + EH * r * sup(math.sin(t))])
    T = [ang(k) for k in range(n)]
    def aro(r0, x0, r1, x1, m, corte=1):                             # corona entre dos radios, en gajos de `corte` caras
        for k in range(0, n, corte):
            for h in range(corte):
                a, b = T[(k + h) % n], T[(k + h + 1) % n]
                o.malla([P(r0, a, x0), P(r0, b, x0), P(r1, b, x1), P(r1, a, x1)], [(0, 1, 2, 3)], m)
    aro(1., -.09, 1., .05, "bronce"); aro(1., .05, .95, .09, "bronce"); aro(.95, .09, .93, .05, "bronce"); aro(.93, .05, .76, .3, "plata"); aro(.76, .3, .75, .24, "negro2"); aro(.75, .24, .73, .24, "negro2"); aro(.73, .24, .71, .36, "plata")
    o.malla([P(.71, t, .36) for t in T], [tuple(range(n))], "plata"); o.malla([P(1., t, -.09) for t in T], [tuple(range(n))[::-1]], "acero")
    ancla(o, lambda a, b, k=0.: V([.372 + k, a, -EH + b]), 1.1, "violeta_p")
    for t in range(8):
        o.bulon(tuple(P(.845, T[2 * t], .19)), (1, 0, 0), "acero", .09, .07)
    o.caja((-.02, 0, -.2), (.16, 1.9, .5), "acero", b=.04)
    G = rot("z", -4.5)
    o.copias["escudo"] = [(S @ mat(G, (BX, y, BZ)), lambda h, i=i, l=l: f"esc_{l}{i}") for i, y in enumerate(ESC) for l, S in (("D", np.eye(4)), ("I", ESX))]
    # fusiles, todos del mismo costado en un hueso
    o.en("fusiles", "fusiles")
    for y in ESC:
        c = V([3.2, y - 1.65, 6.32])
        o.cil(tuple(c + V([.1, 0, 0])), .17, .8, "negro2", "x", 9, b=.03); o.cil(tuple(c + V([.75, 0, 0])), .085, 1.1, "tubo", "x", 7); o.cil(tuple(c + V([1.25, 0, 0])), .13, .3, "acero", "x", 8, b=.02); o.cil(tuple(c + V([1.41, 0, 0])), .07, .02, "negro", "x", 7)
    o.copias["fusiles"] = [(np.eye(4), suf("D")), (ESX, suf("I"))]


def torre(o):
    o.en("torre", "torre")
    k0 = len(o.partes)
    S = [(1.9, .9, 1.2, .9, .1, .4, .8), (1.0, 1.8, 2.1, 1.75, .1, .55, 1.0), (-1.6, 1.9, 2.15, 1.8, .1, .55, 1.0), (-2.6, 1.3, 1.6, 1.2, .1, .45, .8)]
    coraza(o, S, "negro2", ["arena", "violeta", "arena"], ["arena2", "arena", "arena2"], e=.1, ch=.035, junta=.02)
    z = MUN[2]
    o.losa([(-1.0, .9), (1.5, .9), (1.05, z + .55), (.3, z + .8), (-.45, z + .5)], 1.72, 2.02, "arena", ch=.08); o.losa([(-.35, 1.15), (.95, 1.15), (.7, z - .5), (-.1, z - .5)], 2.02, 2.08, "violeta", ch=.02)
    o.cil((2.1, MUN[1], z), .42, .24, "bronce", "x", 14, b=.05); o.cil((2.24, MUN[1], z), .2, .14, "acero", "x", 8, b=.03)
    o.tubo([(2.2, -.9, 1.0), (2.2, -.05, 1.75)], .17, "acero", 7); o.tubo([(2.2, -1.4, .75), (2.2, -.7, 1.2)], .26, "arena2", 8)
    # baranda del estratega
    o.tubo([(1.35, -1.7, 1.0), (1.35, -1.7, 2.7), (0, -1.55, 2.75)], .05, "bronce", 5); o.tubo([(1.35, -1.7, 2.7), (1.3, -2.9, 2.6), (1.3, -2.9, .7)], .05, "bronce", 5)
    espejar(o, k0)
    o.cil((0, MUN[1], z), .17, 3.7, "acero", "x", 10); o.caja((0, -2.4, .98), (2.5, 1.3, .12), "acero", b=.03)
    persona(o, ((.55, .72, 3.0), (-.75, 1.0, 3.75)), ("tunica", "calza", "bronce", "bronce"), "cresta", p=(0, -2.45, 1.04), capa="purpura")
    o.caja((-.75, -1.42, 4.95), (.5, .08, .34), "negro2", b=.02, r=I3); o.caja((-.75, -1.48, 4.95), (.42, .04, .26), "vidrio")
    # las sarisas: dos caños por columna, finos y larguísimos, con el contrapeso atrás
    o.en("sarisa", "sarisa")
    o.caja((0, -.35, 0), (.5, 1.9, 1.3), "arena2", b=.07); o.caja((0, -1.5, 0), (.42, .5, 1.0), "bronce", b=.1); o.caja((0, .75, 0), (.4, .4, 1.15), "bronce", b=.06)
    o.caja((0, -.3, .68), (.2, 1.3, .1), "acero", b=.02)
    for s in (1, -1):
        z = .33 * s
        o.torno((0, 0, z), [(.17, .8), (.17, 2.4), (.125, 2.55), (.115, 5.2), (.09, LS - .9)], "tubo", "y", 8, tapas=False)
        for y, r in ((2.45, .2), (4.0, .165), (5.4, .155)):
            o.torno((0, y, z), [(r - .06, -.1), (r, -.06), (r, .06), (r - .06, .1)], "bronce", "y", 8, tapas=False)
        # freno de boca con forma de moharra
        o.losa([(LS - 1.0, z - .1), (LS - .72, z - .24), (LS - .2, z - .15), (LS, z - .07), (LS, z + .07), (LS - .2, z + .15), (LS - .72, z + .24), (LS - 1.0, z + .1)], -.075, .075, "bronce", ch=.03)
        for y in (LS - .72, LS - .45):
            o.caja((0, y, z), (.17, .1, .24), "negro")
        o.cil((0, LS + .005, z), .05, .02, "negro", "y", 6)
    M = mat(None, V(TOR) + V(MUN))
    o.copias["torre"] = [(mat(None, TOR), igual)]; o.copias["sarisa"] = [(M @ mat(None, (x, 0, 0)), lambda h, i=i: f"col{i}") for i, x in enumerate(COL)]


def construir():
    o = Obra()
    casco(o); medio(o); escudo(o); torre(o)
    ruedota(o, "rueda", "eje", RR, RW, llanta="arena2", cubo="bronce", tacos=12, lados=20)
    o.copias["rueda"] = [(mat(None, (RX, y, RR)) if s > 0 else ESX @ mat(None, (RX, y, RR)), suf(f"{'D' if s > 0 else 'I'}{i}")) for i, y in enumerate(EJES) for s in (1, -1)]
    panio(o, "bandera", "bandera", 3.5, 2.3, [(0, 1, 0, .1, "oro"), (0, 1, .1, .9, "tela_v"), (0, 1, .9, 1, "oro")], lambda q: ancla(o, q, .82)); o.copias["bandera"] = [(mat(None, FLAG), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
ORDEN = [2, 1, 3, 0, 4]                                             # del centro a las puntas
TIROS = [(20 + 5 * i, ORDEN[i % 5]) for i in range(10)]
DISPAROS = tuple((c, f"muzzle_{k}") for c, k in TIROS) + tuple((c + 2 * i, f"muzzle_{l}") for c in (24, 40, 56) for i, l in enumerate("DI"))


def huesos():
    g = V(TOR) + V(MUN)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TOR), "bandera": ("hull", FLAG)}
    for i, x in enumerate(COL):
        H[f"col{i}"] = ("torre", tuple(g + V([x, 0, 0]))); H[f"muzzle_{i}"] = (f"col{i}", tuple(g + V([x, LS + .1, 0])))
    for l, s in (("D", 1), ("I", -1)):
        for i, y in enumerate(ESC):
            H[f"esc_{l}{i}"] = ("hull", (s * BX, y, BZ))
        H[f"fusiles_{l}"] = ("hull", (s * 3.2, 0, 6.3)); H[f"muzzle_{l}"] = (f"fusiles_{l}", (s * 4.7, ESC[1] - 1.65, 6.32))
        for i, y in enumerate(EJES):
            H[f"eje_{l}{i}"] = (None, (s * RX, y, RR))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 9, .5)], .8, tiros=(), empuje=0)
    s = math.sin
    for i in range(5):
        if a == "idle":
            e = 34 + 2.2 * s(w + .5 * i)
        elif a == "move":
            e = 22 + .8 * s(w + .6 * i)
        else:                                                       # bajan en abanico, tiran en tandas, vuelven a levantarse
            d = abs(i - 2)
            e = 34 - 31 * (suave(f, 2 + 1.5 * d, 13 + 1.5 * d) - suave(f, 72 + 2 * d, 90 + 2 * d))
        g = max((golpe(f, c, 1.2, 8) for c, k in TIROS if k == i), default=0) if a == "attack" else 0
        R = rot("x", e)
        p[f"col{i}"] = (R, tuple(R @ V([0, -.75 * g, 0])))
    for l, z in (("D", 1), ("I", -1)):
        for i in range(5):
            if a == "attack":
                k = 15 * ventana(f / 96, .16 + .05 * i, .72 + .05 * i) + 1.2 * s(6 * w + i) * ventana(f / 96, .16, .9)
            else:
                k = 1.6 + 1.6 * s(w + .8 * i + (z < 0)) if a == "move" else .5 + .5 * s(w + .8 * i)
            p[f"esc_{l}{i}"] = (rot("y", -z * k), (0, 0, 0))
        x = .0 if a == "attack" else -.75
        g = max(golpe(f, c + 2 * (z < 0), 1., 5) for c in (24, 40, 56)) if a == "attack" else 0
        p[f"fusiles_{l}"] = (I3, (z * (-.75 * (1 - suave(f, 12, 20) + suave(f, 74, 84)) - .25 * g if a == "attack" else x), 0, 0))
        for i in range(4):
            p[f"eje_{l}{i}"] = (rot("x", -120 * t if a == "move" else 0), (0, 0, .05 * s(2 * w + i * 1.7 + (z < 0)) if a == "move" else 0))
    p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    return p
