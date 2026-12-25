"""Blindado ligero de Nueva Seleucia, el Escorpión: "Se queda atrás de la duna. Lo que asoma es la cola." Explorador 4x4 bajo y sin torre: el arma va en la punta
de un brazo articulado que se arquea sobre el lomo y tira por encima del terreno. Adelante, dos pinzas para levantar minas, con una ametralladora cada una."""
from zsl_estilo import *

ANIMS = FASES
RR, RW, RX = 1.75, 1.2, 3.35
EJES = [5.0, -4.4]
SEC = [(8.5, ((.9, 1.9), (1.25, 2.1), (1.25, 2.35), (1.0, 2.6), (.8, 2.7))), (6.7, ((1.5, 1.5), (1.95, 2.1), (1.95, 2.9), (1.6, 3.4), (1.3, 3.55))), (3.0, ((1.6, 1.4), (2.3, 2.1), (2.3, 3.5), (1.85, 4.3), (1.45, 4.5))),
       (.6, ((1.6, 1.4), (2.6, 2.2), (2.6, 3.8), (2.05, 4.9), (1.55, 5.1))), (-2.4, ((1.6, 1.4), (2.6, 2.2), (2.6, 3.8), (2.05, 4.9), (1.55, 5.1))), (-5.2, ((1.6, 1.5), (2.4, 2.2), (2.4, 3.6), (2.0, 4.5), (1.5, 4.7))), (-7.2, ((1.3, 2.0), (1.9, 2.5), (1.9, 3.2), (1.5, 3.8), (1.1, 3.95)))]
C = [(-5.0, 4.95), (-7.5, 6.9), (-7.9, 9.7), (-6.1, 12.0), (-3.4, 12.9)]       # articulaciones de la cola (y, z)
CAIDA = -9                                                                        # cuánto mira para abajo la punta
PIN = (1.55, 7.3, 2.3)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, SEC, ["arena2", ("arena", "arena", "violeta", "arena2"), ("arena2", "arena", "arena", "arena"), "arena2"], ("arena", "arena", "arena", None, None, None))
    # lomo de placas encimadas, como los anillos del bicho
    for k in range(7):
        y0, y1 = 1.0 - 1.18 * k, -.48 - 1.18 * k; f = 1 - .055 * max(0, k - 2); g = 1 if k < 3 else 1 - .05 * (k - 2)
        for s in (1,):
            a = [(s * .02, 5.74 * g), (s * 1.5 * f, 5.56 * g), (s * 2.5 * f, 4.95 * g), (s * 3.05 * f, 3.9 * g)]
            for (x0, z0), (x1, z1) in zip(a, a[1:]):
                n = V([-(z1 - z0) * s, 0, (x1 - x0) * s]) * 1.
                lamina(o, [(x0, y0, z0 - .22), (x1, y0, z1 - .22), (x1, y1, z1 + .04), (x0, y1, z0 + .04)], n, "arena" if k % 2 else "hierro", e=.12, dorso="hierro2", ch=.03)
            o.tubo([(x, y1 - .02, z + .06) for x, z in a], .07, "bronce", 5)
    # visor: ranura con periscopios y el racimo de ojos
    w = Pared((2.3, 0, 3.5), (1.85, 0, 4.3))
    for y in (3.6, 4.5):
        o.caja((1.72, y, 3.85 - .2 * (y - 3.6)), (.3, .55, .3), "negro2", b=.05); o.caja((1.88, y, 3.87 - .2 * (y - 3.6)), (.05, .4, .16), "vidrio")
    for x, y, z, r in ((.5, 7.35, 3.3, .22), (1.0, 7.0, 3.36, .16), (.42, 6.75, 3.62, .16), (.92, 6.4, 3.62, .12)):
        o.cil((0, 0, 0), r, .4, "negro2", "y", 10, r=rot("x", 12), t=(x, y, z)); o.cil((0, .2, 0), r * .75, .06, "lente", "y", 10, r=rot("x", 12), t=(x, y, z))
    o.caja((.98, 8.3, 2.42), (.42, .4, .2), "luz", b=.04)
    a, b = pt(1, 5), pt(2, 5)
    # franja y sello en el costado
    o.caja((2.7, -.9, 2.55), (.14, 3.6, .5), "violeta", b=.03); meandro(o, (2.785, -.9, 2.55), Y, Z, 3.4, .34)
    # ruedas sueltas: guardabarros y brazos
    for y in EJES:
        guardabarro(o, y, RR + .12, RR, 2.35, 4.05, m="arena", t=.1, canto="bronce")
        for d in (-.9, .9):
            o.tubo([(1.3, y + d, 2.3), (2.8, y + d * .25, RR + .15)], .13, "acero", 6); o.tubo([(1.3, y + d, 1.5), (2.8, y + d * .25, RR - .3)], .13, "acero", 6)
        o.tubo([(1.9, y + .5, 3.3), (2.65, y + .3, RR)], .19, "bronce", 8); o.tubo([(2.1, y + .44, 2.85), (2.65, y + .3, RR)], .11, "tubo", 7)
    for y in (-.1, -1.5):
        o.caja((2.85, y, 1.85), (.55, 1.2, .8), "arena2", b=.1); o.caja((3.14, y, 1.9), (.05, .5, .1), "acero")
    o.tubo([(2.2, -6.0, 3.0), (2.5, -7.0, 3.2), (2.4, -7.7, 3.5)], .2, "quemado", 8)
    o.caja((1.5, -7.4, 3.1), (.35, .14, .3), "rojo", b=.03)


def medio(o):
    o.en("medio", "hull")
    o.caja((0, .1, 1.7), (2.4, 14.6, .8), "negro2", b=.12)
    a, b = V([0, 6.7, 3.55]), V([0, 3.0, 4.5]); u = unir(b - a); n = unir(np.cross(b - a, X)); sello(o, (a + b) / 2 + n * .12 - u * .1, -X, u, 1.9, 1.9, .74)
    o.caja((0, 8.45, 2.0), (1.5, .5, .5), "acero", b=.08); o.cil((0, 8.75, 2.0), .2, .9, "tubo", "x", 9)
    # raíz de la cola
    y, z = C[0]; o.cil((0, y, z - .35), 1.45, .9, "hierro2", "z", 16, b=.08); o.cil((0, y, z + .12), 1.55, .14, "bronce", "z", 18, b=.04)
    for s in (1, -1):
        o.losa([(y - .9, z), (y + .9, z), (y + .5, z + .95), (y - .5, z + .95)], s * 1.12 - .17, s * 1.12 + .17, "hierro", ch=.04)
    placa(o, (0, -7.28, 3.1), X, Z, 2.0, 1.2, "arena2", e=.12, corte=.2); o.caja((0, -7.5, 2.2), (1.2, .4, .5), "acero", b=.08)
    antena(o, 1.6, -3.4, 4.7, 4.6, "acero", "arena2")


def cola(o):
    for i in range(4):
        a, b = V([0, *C[i]]), V([0, *C[i + 1]]); d = unir(b - a); L = float(np.linalg.norm(b - a)); n = np.cross(X, d); n = -n if n @ (V([0, -4.6, 8.0]) - (a + b) / 2) > 0 else n
        k = 1 - .13 * i; w, h = .95 * k, .8 * k
        o.en("cola", f"cola{i}")
        R = np.column_stack([np.cross(n, d), n, d]); o.mover(mat(R, a))
        o.cil((0, 0, 0), h * .72, 2.05 * k, "hierro2", "x", 14, b=.05); o.cil((0, 0, 0), h * .42, 2.3 * k, "bronce", "x", 10, b=.05)
        o.loft([[V([w * f * x, h * f * y, L * u]) for x, y in ((.6, -.8), (.8, .2), (.45, .75), (-.45, .75), (-.8, .2), (-.6, -.8), (.6, -.8))] for u, f in ((.14, .75), (.35, 1.), (.85, .9), (.97, .7))], "hierro2")
        # caparazón: tres paños por vértebra, el borde de afuera encima de la que sigue
        P = [(1.08, -.35), (.98, .45), (.5, 1.0), (-.5, 1.0), (-.98, .45), (-1.08, -.35)]
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            q = [V([w * x0 * .92, h * y0 * .9, L * .1]), V([w * x1 * .92, h * y1 * .9, L * .1]), V([w * x1 * 1.04, h * y1 * 1.12, L * .92]), V([w * x0 * 1.04, h * y0 * 1.12, L * .92])]
            m = (q[0] + q[1] + q[2] + q[3]) / 4; lamina(o, q, V([m[0], m[1] + .2, 0]), "arena" if i % 2 == 0 else "hierro", e=.1, dorso="hierro2", ch=.03)
        o.tubo([V([w * x * 1.05, h * y * 1.15, L * .92]) for x, y in P], .075, "bronce", 6)
        o.tubo([(0, -h * .9, L * .16), (0, -h * 1.0, L * .6)], .17 * k, "acero", 7); o.tubo([(0, -h * 1.0, L * .55), (0, -h * .8, L * .95)], .1 * k, "tubo", 6)
        for s in (1, -1):
            o.tubo([(s * w * .5, -h * .7, L * .1), (s * w * .62, -h * .95, L * .5), (s * w * .5, -h * .7, L * .95)], .06, "cuero", 5)
        o.volver()
    # la punta: bulbo de bronce y púrpura con el caño adentro; dos misiles de respeto a los lados
    o.en("cola", "punta")
    o.mover(mat(rot("x", CAIDA), (0, *C[4])))
    o.cil((0, 0, 0), .5, 1.5, "hierro2", "x", 12, b=.05)
    o.torno((0, 0, 0), [(.3, -.75), (.72, -.45), (.98, .3), (1.02, 1.0), (.86, 1.9), (.56, 2.7), (.36, 3.2)], "violeta", "y", 14); o.torno((0, 0, 0), [(1.0, .28), (1.08, .34), (1.1, .62), (1.03, .7)], "bronce", "y", 14, tapas=False); o.torno((0, 0, 0), [(.7, 2.3), (.72, 2.42), (.6, 2.72), (.52, 2.74)], "bronce", "y", 14, tapas=False)
    canon(o, 2.9, 0, 4.4, .15, aro="bronce", n=10)
    for s in (1, -1):
        o.caja((s * 1.3, .7, -.1), (.5, 1.5, .8), "arena", b=.1); o.cil((s * 1.3, 1.5, .1), .14, .08, "lente", "y", 9); o.cil((s * 1.3, 1.5, -.25), .1, .08, "vidrio", "y", 8)
        o.tubo([(s * 1.05, -.2, -.3), (s * .85, -.7, -.5), (s * .5, -.6, -.6)], .06, "cuero", 5)
    o.volver()


def pinza(o):
    """Origen en el hombro; se espeja con el hueso del otro lado."""
    o.en("pinza", "pinza_D")
    o.cil((0, 0, 0), .42, .7, "hierro2", "z", 12, b=.05); o.cil((0, 0, 0), .24, .85, "bronce", "z", 9, b=.04)
    o.loft([[V([.62 * t + .28 * x, 1.9 * t, .3 * z]) for x, z in ((1, -1), (1, 1), (-1, 1), (-1, -1), (1, -1))] for t in (.1, .9)], "arena2")
    o.tubo([(-.28, .3, 0), (.3, 1.7, 0)], .1, "acero", 6)
    o.mover(mat(rot("z", 7), (.62, 1.95, 0)))
    o.cil((0, 0, 0), .4, .74, "hierro2", "z", 12, b=.05); o.caja((0, .75, .06), (.95, 1.2, .72), "arena", b=.12); o.caja((0, .8, .46), (.6, .8, .1), "violeta", b=.03)
    o.cil((0, 1.75, .12), .15, 1.2, "acero", "y", 8); o.cil((0, 2.5, .12), .085, .9, "tubo", "y", 7); o.cil((0, 2.93, .12), .13, .16, "negro2", "y", 7)
    for s in (1, -1):                                               # garras: planchuela curva con filo
        T = np.linspace(0, 1, 5); A = [(s * (.5 + .55 * math.sin(2.3 * t)), 1.2 + 1.9 * t) for t in T]; B = [(s * (.28 + .52 * math.sin(2.3 * t) * (1 - .1 * t)), 1.25 + 1.75 * t) for t in T]
        for i in range(4):
            lamina(o, [(*A[i], -.12), (*A[i + 1], -.12), (*B[i + 1], -.12), (*B[i], -.12)], Z, "bronce", e=.13, dorso="bronce", ch=.02)
        o.cil((s * .42, 1.25, -.08), .14, .34, "acero", "z", 8)
    o.volver()


def construir():
    o = Obra()
    casco(o); medio(o); cola(o); pinza(o); ruedas(o, EJES, RX, RR, RW)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["pinza"] = [(mat(None, PIN), igual), (ESX @ mat(None, PIN), lambda h: "pinza_I")]
    return o


ESCAPES = ()
TIROS, LADO = (16, 28, 40, 52), tuple(range(18, 56, 5))
DISPAROS = tuple((c, "muzzle_cola") for c in TIROS) + tuple((c, f"muzzle_{'DI'[i % 2]}") for i, c in enumerate(LADO))


def huesos():
    H = {"hull": (None, (0, 0, 2.6))}
    for i in range(4):
        H[f"cola{i}"] = (f"cola{i - 1}" if i else "hull", (0, *C[i]))
    H["punta"] = ("cola3", (0, *C[4])); H["muzzle_cola"] = ("punta", tuple(V([0, *C[4]]) + rot("x", CAIDA) @ V([0, 7.4, 0])))
    for l in "DI":
        H[f"pinza_{l}"] = ("hull", (lado(l) * PIN[0], *PIN[1:])); H[f"muzzle_{l}"] = (f"pinza_{l}", (lado(l) * (PIN[0] + .3), PIN[1] + 5.0, PIN[2] + .12))
    huesos_ruedas(H, EJES, RX, RR)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2, tiros=TIROS, empuje=.08); s = math.sin
    if a == "attack":
        k = suave(f, 0, 11) - suave(f, 57, 71); g = max((golpe(f, c, 1.1, 8) for c in TIROS), default=0)
        A = [-13 * k + 3 * g, -9 * k + 3 * g, -4 * k + 2 * g, 8 * k + 2 * g, 15 * k + 5 * g]; giro = k * (9 * s(2 * math.pi * f / 48))
    elif a == "idle":
        A = [2.4 * s(w + .5 * i) for i in range(5)]; giro = 13 * s(w)
    else:
        A = [6 + 1.6 * s(2 * w), 5 + 1.6 * s(2 * w - .6), 4 + 1.6 * s(2 * w - 1.2), -6 + 1.6 * s(2 * w - 1.8), -8 - 3 * s(2 * w - 1.2)]; giro = 0.
    for i, n in enumerate(("cola0", "cola1", "cola2", "cola3", "punta")):
        p[n] = (rot("x", A[i]) if i else rot("z", giro) @ rot("x", A[0]), (0, 0, 0))
    for l in "DI":
        q = {"idle": 9 * s(w + (l == "I") * 2.1), "move": 0, "attack": 7 * s(w)}[a]
        p[f"pinza_{l}"] = (rot("z", lado(l) * q), (0, 0, 0))
    rodar(p, a, t, w, 2)
    return p
