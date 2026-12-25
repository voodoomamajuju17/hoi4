"""Móvil de Nueva Seleucia, los Niseos: "Los caballos de Nisea pastaban en Media y no había otros iguales. Estos no pastan." Dos jinetes de armadura cerrada sobre
monturas mecánicas con barda de escamas, y la lanza larga de dos manos con una carga en la punta: van en alto y en el ataque bajan al galope."""
from zsl_estilo import *

ANIMS = {"idle": 96, "move": 20, "attack": 80}
SITIO = [mat(None, (2.3, 1.7, 0)), mat(rot("z", 3), (-2.3, -1.9, 0))]
PIV = (0, 0, 4.2)                                                  # centro de giro del cuerpo
CU = (0, 2.3, 5.1)                                                  # nacimiento del cuello
MANO, INC = (1.12, .5, 6.35), 64                                    # puño de la lanza e inclinación en reposo
DEL = dict(cad=(1.85, 3.95), rod=(2.15, 2.15), pie=(1.75, .5)); TRA = dict(cad=(-1.95, 4.05), rod=(-2.55, 2.2), pie=(-2.0, .5))
PATAS = {"A": Pata(.78, **DEL, codo=1), "B": Pata(-.78, **DEL, codo=1), "C": Pata(.8, **TRA, codo=-1), "D": Pata(-.8, **TRA, codo=-1)}
GALOPE = {"D": 0., "C": .12, "B": .46, "A": .58}


def montura(o):
    o.en("montura", "cuerpo")
    tonel(o, [(-3.0, .5, .55, 4.55), (-2.7, .9, .9, 4.5), (-1.7, 1.05, 1.0, 4.4), (0, .92, .92, 4.35), (1.6, 1.0, 1.02, 4.4), (2.5, .8, .95, 4.55), (2.9, .45, .6, 4.7)], "hierro2", 12)
    for x, y, z in ((.62, 1.85, 3.95), (.64, -1.95, 4.05)):
        for s in (1, -1):
            o.cil((s * x, y, z), .62, .4, "arena2", "x", 12, b=.08)
    # barda: escamas que cuelgan del lomo, con ruedo de bronce y paño
    for s in (1, -1):
        f = lambda u, v, k: V([s * (.98 + .1 * v + .1 * math.cos(u * .9) + k), -u * s - .05, 5.05 - v])
        escamas(o, f, 4.9, 4, .55, .66, [("hierro", "hierro", "hierro2"), ("hierro2", "hierro", "hierro"), ("hierro", "hierro2", "hierro"), ("bronce", "bronce")])
        o.tubo([(s * 1.06, -2.55, 5.1), (s * 1.14, 0, 5.1), (s * 1.06, 2.4, 5.1)], .09, "bronce", 6)
        lamina(o, [(s * 1.2, -2.45, 3.25), (s * 1.2, 2.35, 3.25), (s * 1.24, 2.35, 2.85), (s * 1.24, -2.45, 2.85)], X * s, "tela_v", e=.03, dorso="tela_v", ch=.01)
    # grupa y pecho de chapa
    for s in (1, -1):
        o.chapa([V([s * .06, -2.95, 5.15]), V([s * .06, -1.5, 5.52]), V([s * .95, -1.5, 5.12]), V([s * .8, -2.85, 4.75])][::-s], "arena", e=.1, junta=.02); o.chapa([V([s * .06, 3.02, 4.75]), V([s * .85, 2.72, 4.65]), V([s * .7, 2.6, 3.6]), V([s * .06, 2.85, 3.45])][::-s], "arena", e=.12, junta=.02)
    sello(o, (0, 3.14, 4.35), -X, Z, .8, .8, .34, corte=.12)
    # mantilla y silla
    P = [(-1.45, 3.75), (-1.2, 4.95), (-.62, 5.46), (0, 5.56), (.62, 5.46), (1.2, 4.95), (1.45, 3.75)]
    for (x0, z0), (x1, z1) in zip(P, P[1:]):
        n = V([-(z1 - z0), 0, x1 - x0]); lamina(o, [(x0, -1.1, z0), (x1, -1.1, z1), (x1, .85, z1), (x0, .85, z0)], n, "tela_v", e=.05, dorso="tela_v", ch=.01)
        for y in (-1.1, .72):
            lamina(o, [(x0, y, z0), (x1, y, z1), (x1, y + .13, z1), (x0, y + .13, z0)], n, "oro_p", e=.07, dorso="tela_v", ch=.01)
    o.caja((0, -.15, 5.66), (.95, 1.5, .26), "cuero", b=.1); o.caja((0, -.9, 5.95), (.9, .2, .6), "cuero", b=.08); o.caja((0, .62, 5.85), (.6, .2, .4), "cuero", b=.08)
    # cola: cable trenzado con penacho
    o.tubo([(0, -2.95, 4.9), (0, -3.4, 4.8), (0, -3.65, 4.1), (0, -3.6, 3.2)], .12, "hierro2", 7); o.torno((0, -3.6, 3.3), [(.1, .1), (.24, -.2), (.2, -.8), (.02, -1.3)], "purpura", "z", 8, tapas=False)
    for s in (1, -1):
        o.tubo([(s * .5, -2.7, 5.0), (s * .55, -3.05, 5.35)], .11, "quemado", 7); o.cil((s * .5, 2.8, 4.35), .1, .1, "luz", "y", 8)
    # cuello de láminas y testera de bronce
    o.en("montura", "cuello")
    a, b = V([0, 2.35, 5.0]), V([0, 3.75, 7.15]); d = unir(b - a); L = float(np.linalg.norm(b - a)); e = unir(np.cross(d, X))
    an = lambda t, k, w: [a + d * L * t + X * w * x + e * k * y for x, y in ((0, 1.), (.75, .7), (1., 0), (.75, -.75), (0, -1.), (-.75, -.75), (-1., 0), (-.75, .7), (0, 1.))]
    o.loft([an(0, .8, .5), an(.5, .55, .38), an(1, .45, .32)], "hierro2")
    for i in range(5):
        t0, t1 = .02 + .19 * i, .02 + .19 * i + .24; k0, k1 = .86 - .36 * t0, .86 - .36 * t1
        A, B = an(t0, k0 + .1, .56 - .2 * t0 + .1), an(t1, k1, .56 - .2 * t1)
        for j in (0, 1, 6, 7):
            q = [A[j], A[j + 1], B[j + 1], B[j]]; lamina(o, q, (q[0] + q[1]) / 2 - (a + d * L * t0), "arena" if i % 2 else "hierro", e=.05, dorso="hierro2", ch=.015)
    h = lambda y, z: V([0, 3.55 + y, 7.0 + z])
    S = [(-.25, .5, .42, .5), (.35, .42, .46, .3), (1.05, -.05, .34, .28), (1.75, -.62, .24, .24), (2.05, -.88, .16, .15)]
    o.loft([[h(y, z) + V([w * x, v * .45 * k, v * k]) for x, k in ((0, 1.), (.8, .75), (1., 0), (.7, -.9), (0, -1.05), (-.7, -.9), (-1., 0), (-.8, .75), (0, 1.))] for y, z, w, v in S][::-1], "hierro2")
    for (y0, z0, w0, v0), (y1, z1, w1, v1) in zip(S, S[1:]):
        lamina(o, [h(y0, z0) + V([-w0 * .7, v0 * .5, v0 * 1.02]), h(y0, z0) + V([w0 * .7, v0 * .5, v0 * 1.02]), h(y1, z1) + V([w1 * .7, v1 * .5, v1 * 1.02]), h(y1, z1) + V([-w1 * .7, v1 * .5, v1 * 1.02])], V([0, .6, 1]), "bronce", e=.08, dorso="hierro2", ch=.02)
    for s in (1, -1):
        o.cil((s * .4, 4.32, 7.12), .13, .16, "lente", "x", 9); o.torno((s * .4, 4.32, 7.12), [(.2, -.05), (.2, .08), (.13, .1)] if s > 0 else [(.13, -.1), (.2, -.08), (.2, .05)], "bronce", "x", 10, tapas=False); o.torno((s * .24, 3.42, 7.75), [(.1, -.1), (.12, .1), (.03, .55)], "bronce", "z", 6, r=I3)
    lamina(o, [(-.05, y, z) for y, z in ((3.4, 7.45), (3.75, 7.6), (3.6, 8.3), (3.1, 8.35), (2.75, 7.8), (2.6, 7.0), (2.9, 6.9))], X, "purpura", e=.1, dorso="purpura", ch=.02)
    for k, q in PATAS.items():
        q.modelar(o, "montura", f"cad{k}", f"rod{k}", (.46, .3, .2))


def jinete(o):
    o.en("jinete", "jinete")
    persona(o, ((1.12, .5, 3.45), (-.3, 1.15, 3.2)), ("hierro2", "calza", "hierro", "bronce"), "cresta", piernas=False, p=(0, -.3, 2.9), capa="purpura")
    for s in (1, -1):
        q = [V([s * .32, -.25, 5.75]), V([s * 1.22, .8, 4.95]), V([s * 1.42, .25, 3.35])]
        o.tubo(q[:2], .3, "hierro2", 8); o.tubo([q[1], q[2]], .21, "hierro2", 8); o.caja(tuple(q[1] + V([s * .02, .08, 0])), (.42, .4, .46), "bronce", b=.1); o.caja((s * 1.44, .48, 3.12), (.32, .85, .3), "hierro", b=.07)
        lamina(o, [q[1] + V([-.2, .2, -.3]), q[1] + V([.2, .2, -.3]), q[2] + V([.18, .28, .35]), q[2] + V([-.18, .28, .35])], Y, "bronce", e=.07, ch=.02); o.tubo([(s * 1.44, .45, 2.95), (s * 1.2, .3, 4.1)], .04, "cuero", 4)
        for k in range(3):                                          # faldón de láminas
            o.caja((0, 0, -.42), (.3, .07, .85), "hierro" if k % 2 else "hierro2", b=.02, r=rot("y", -s * (18 + 6 * k)) @ rot("x", 38 - 34 * k), t=(s * (.35 + .1 * k), .32 - .3 * k, 5.75))
    o.caja((-.2, -.85, 6.7), (.62, .4, .95), "arena2", b=.1); o.tubo([(-.4, -.95, 7.1), (-.42, -1.0, 9.1)], .025, "acero", 4)


def lanza(o):
    """Origen en el puño; la moharra hacia +Y."""
    o.en("lanza", "lanza")
    o.torno((0, 0, 0), [(.09, -2.6), (.12, -2.4), (.12, -.4), (.17, -.35), (.17, .35), (.12, .4), (.12, 2.6), (.09, 5.1)], "tubo", "y", 8)
    for y in (-2.4, -.4, .4, 2.6):
        o.torno((0, y, 0), [(.1, -.08), (.17, -.05), (.17, .05), (.1, .08)], "bronce", "y", 8, tapas=False)
    for k in range(4):
        o.torno((0, -.27 + .15 * k, 0), [(.16, 0), (.195, .03), (.195, .09), (.16, .12)], "cuero", "y", 8, tapas=False)
    o.cil((0, 1.5, 0), .2, 1.3, "arena2", "y", 10, b=.06); o.caja((0, 1.5, .24), (.12, .7, .14), "acero", b=.03)
    o.torno((0, 0, 0), [(.1, 4.9), (.24, 5.1), (.26, 5.75), (.16, 5.95)], "violeta", "y", 10, tapas=False); o.losa([(5.85, -.1), (6.2, -.3), (7.3, -.04), (7.3, .04), (6.2, .3), (5.85, .1)], -.05, .05, "plata", ch=.03)
    lamina(o, [(0, 4.7, -.12), (0, 3.4, -.12), (0, 3.6, -.55), (0, 3.4, -.95), (0, 4.7, -.85)], X, "tela_v", e=.03, dorso="tela_v", ch=.01)


def construir():
    o = Obra()
    montura(o); jinete(o); lanza(o)
    sf = [lambda h, i=i: f"{h}_{i}" for i in range(2)]
    o.copias["montura"] = o.copias["jinete"] = [(M, sf[i]) for i, M in enumerate(SITIO)]
    o.copias["lanza"] = [(M @ mat(rot("x", INC), MANO), sf[i]) for i, M in enumerate(SITIO)]
    return o


ESCAPES = ()
GOLPES = (34, 40)
DISPAROS = tuple((c, f"muzzle_{i}") for i, c in enumerate(GOLPES))


def huesos():
    H = {}
    for i, M in enumerate(SITIO):
        q = lambda c: tuple((M @ V([*c, 1]))[:3])
        H[f"cuerpo_{i}"] = (None, q(PIV)); H[f"cuello_{i}"] = (f"cuerpo_{i}", q(CU)); H[f"jinete_{i}"] = (f"cuerpo_{i}", q((0, -.3, 5.6))); H[f"lanza_{i}"] = (f"jinete_{i}", q(MANO))
        H[f"muzzle_{i}"] = (f"lanza_{i}", q(V(MANO) + rot("x", INC) @ V([0, 7.4, 0])))
        for k, P in PATAS.items():
            P.huesos(H, f"cad{k}_{i}", f"rod{k}_{i}", f"cuerpo_{i}", M)
    return H


def _carga(f):
    return 4.2 * (suave(f, 4, 38) - suave(f, 44, 78))


def pose(a, f):
    t = f / ANIMS[a]; w = 2 * math.pi * t; s = math.sin; p = {}
    for i in range(2):
        g = w + 1.3 * i; av = 0.
        if a == "move":
            c, z, alto, inc = t + .37 * i, 3.4, 1.25, 0.
        elif a == "attack":
            f1 = f - 5 * i; av = _carga(f1); v = _carga(f1 + 1) - av; c, z, alto = 5 * t + .37 * i, 13 * v, 1.1 * min(1, abs(v) * 7)
        else:
            c, z, alto = 0., 0., 0.
        k = min(1., abs(z) / 3.4); u = 2 * math.pi * c
        ang = 5.5 * k * s(u + .6); dz = .28 * k * s(u + 2.2) - .05 * k + (.03 * s(2 * g) if a == "idle" else 0)
        p[f"cuerpo_{i}"] = (rot("x", ang), (0, av, dz))
        for n, P in PATAS.items():
            dy, h = paso(c, GALOPE[n], z, alto, .42) if k > .01 else (0., 0.)
            if a == "idle" and i == 0 and n == "A":                    # piafa
                q = ventana(t, .3, .62); h, dy = .75 * q * (1 + .3 * s(6 * w)), .35 * q
            P.pose(p, f"cad{n}_{i}", f"rod{n}_{i}", dy + av, h, PIV[1:], ang, (av, dz))
        p[f"cuello_{i}"] = (rot("x", (-7 * k * s(u + 1.1) - 10 * k) if k > .01 else 3 * s(g) + 2 * s(3 * g)) @ rot("z", 9 * s(g + .7) if a == "idle" else 0), (0, 0, 0))
        p[f"jinete_{i}"] = (rot("x", -.7 * ang - (10 * k if a != "idle" else 0)) @ rot("z", 6 * s(g) if a == "idle" else 0), (0, 0, .06 * k * s(u + 3)))
        b = 0. if a != "attack" else (INC - 3) * (suave(f1, 6, 24) - suave(f1, 46, 66))
        gol = golpe(f, GOLPES[i], 2, 10) if a == "attack" else 0
        R = rot("x", -b + (.7 * s(g) if a == "idle" else 2.5 * k * s(u) * (1 - b / 80)))
        p[f"lanza_{i}"] = (R, tuple(R @ rot("x", INC) @ V([0, -.9 * gol, 0])))
    return p
