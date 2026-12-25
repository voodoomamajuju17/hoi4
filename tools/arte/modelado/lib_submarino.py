"""Submarino del Liberculto, el Jonás: "y mandó un gran pez". No lleva hélice: la cola es de tres tramos articulados y una aleta en media luna que bate como la de una ballena, sin cavitar y
sin hacer ruido. Casco negro de losetas, cabeza roma con el sonar, vela baja con la cruz de sensores y seis silos en el lomo."""
from lib_mar import *
from fcu_estilo import Huso

CZ = -.62
H_ = Huso([(20.0, .05, .05), (19.75, .95, .85), (19.0, 1.65, 1.42), (17.4, 2.3, 1.88), (14.5, 2.75, 2.15), (9.5, 2.95, 2.25), (0, 2.9, 2.22), (-6, 2.55, 2.05), (-9.4, 2.1, 1.8)], CZ, .86)
COLA = [("cola1", -9.2, -13.0, 2.0, 1.5), ("cola2", -13.0, -16.6, 1.5, 1.0), ("cola3", -16.6, -19.6, 1.0, .5)]     # hueso, arranque, final y medios anchos
AL = .86                                                              # alto de la cola respecto del ancho
YA = -20.0
ZL = CZ + 2.2                                                         # lomo
F = {"A": (1, -.2, 6), "B": (-1, -2.0, 24), "C": (1, -3.8, 42), "D": (-1, -.2, 60)}
EX, EZ = .62, ZL + .1
SAL = Salva([(n, (s * EX, y, EZ - 2.0), 90, 0, c, (s * (EX + .46), y, EZ + .1), "y", s * 112) for n, (s, y, c) in F.items()], rumbo_final=14., vuelo=40, giro=(8, 26))


def casco(o):
    o.en("casco", "hull")
    Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(18, -9.4, 15)), reverse=True)
    for a0, a1, m, n in ((0, 62, "goma2", 6), (62, 98, "goma", 4), (98, 180, "fondo", 7)):
        an = np.linspace(a0, a1, n + 1); o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd], m, tapas=False)
    for k, y in enumerate([15.0 - 2.4 * k for k in range(10)]):   # losetas anecoicas y costuras
        H_.parche(o, y, y - 2.3, 64, 95, ("goma", "goma2", "goma", "malva", "goma")[k % 5], d=.04, ny=2, na=3)
    for a in (63,):
        H_.parche(o, 16.4, -9.3, a - .9, a + .9, "ambar", d=.05, ny=14, na=1)
    H_.parche(o, 16.9, 16.7, 0, 98, "ambar", d=.045, ny=1, na=10)
    for a in (72, 86):                                            # tapas ojivales de los tubos de proa, y los sonares de banda
        H_.parche(o, 18.4, 17.4, a, a + 9, "vidrio", d=.05, ny=2, na=2)
    for y in (8.0, 3.0):
        H_.parche(o, y, y - 3.4, 70, 88, "antena", d=.09, ny=3, na=2)
    # timones de buceo de proa: aletas pectorales
    plano(o, [(2.5, 12.2, 9.9, -.35, .3), (4.4, 11.2, 9.6, -.3, .2), (5.7, 10.2, 9.3, -.22, .08)], "goma", "goma2"); o.tubo([(x, y + .01, z) for x, y, z in ((2.7, 12.1, -.35), (4.4, 11.2, -.3), (5.7, 10.2, -.22))], .05, "ambar", 4)


def lomo(o):
    o.en("puente", "hull")
    # lomo plano de los silos, que muere en la vela
    b = Bloque(o, sim([(.9, 6.4), (1.6, 5.0), (1.6, -4.8), (.8, -7.6)]), ZL - .5, EZ, [.7, .5, 1.1, 2.4, 1.1, .5, .7, 1.2], "goma", "goma2"); cornisa(b, .035, "ambar")
    # vela baja, en cuña, con los costados tendidos
    v = Prisma(o, sim([(.5, 11.4), (1.05, 9.8), (1.15, 7.6), (.8, 5.2), (.2, 3.4)]), sim([(.4, 9.7), (.6, 8.9), (.62, 7.5), (.45, 5.8), (.12, 4.6)]), ZL - .5, ZL + 2.1, "goma", "goma2"); n = v.n; cornisa(v, .035, "ambar")
    p, d, up, nn = v.pared(n - 1, .5, .56); cruz_sensor(o, plano_q(p + nn * .05, d, up, 0.), 1.5, w=.1, brazo=.42, alto=.68)
    for s in (1, -1):
        i = 1 if s < 0 else n - 3; p, d, up, nn = v.pared(i, .5, .5)
        R = plano_q(p, d, up, .04); emblema(o, lambda a, b_, k=0.: R(a, b_ - .05, k), .56)
        antena(o, s * .2, 5.4 - .3 * s, ZL + 2.1, 1.3, "acero", "casco2"); o.caja((s * .5, 9.3, ZL + 1.9), (.06, .3, .06), "neon")
    piramide(o, 0, 7.3, ZL + 2.1, .42, .8, 1.9, cruz=False, ojo=False, hiladas=1)
    # cubierta: letras y calafates
    q = lambda u, w, g=0.: V([u, 14.4 + w, H_.piel(0, 14.4 + w)[0][2] - .11 * u * u + .03 + g]); leyenda(o, q, "§2", 1.15)
    for y in (12.6, 1.6):
        z = H_.piel(0, y)[0][2] if y > 6.4 else EZ; o.cil((0, y, z), .34, .12, "goma2", "z", 14); o.cil((0, y, z + .07), .2, .06, "ambar", "z", 10)
    for s in (1, -1):                                             # rótulo en la banda alta, legible de los dos lados
        def r(u, w, g=0., s=s):
            p, nn = H_.piel(49 - math.degrees(w / 2.2), -2.2 + s * u, .03 + g); return p * V([s, 1, 1])
        leyenda(o, r, "PROPIEDAD PRIVADA", .52)
    baranda(o, [(.7, 11.6, ZL + .02), (.62, 13.0, ZL - .02)], m="acero", h=.3, paso=.7, r=.014)


def cola(o):
    """Tres tramos que se superponen, cada uno con su aro, y la aleta en media luna."""
    A = np.linspace(0, 2 * math.pi, 21)[:-1]; E = lambda y, w, y0: [V([w * math.sin(t), y - y0, w * AL * math.cos(t)]) for t in A]
    for i, (h, y0, y1, w0, w1) in enumerate(COLA):
        o.en(h, h); L = [(y0 + .9, w0 * .9), (y0 + .1, w0 * .985), (y0 - .5, w0 * .975), ((y0 + y1) / 2, w0 * .56 + w1 * .44), (y1, w1 * 1.02)]
        for (ya, wa), (yb, wb) in zip(L, L[1:]):
            P, Q = E(ya, wa, y0), E(yb, wb, y0); n = len(A)
            for m, K in (("goma" if i % 2 == 0 else "goma2", [k for k in range(n) if math.cos(A[k] + .15) > -.2]), ("fondo", [k for k in range(n) if math.cos(A[k] + .15) <= -.2])):
                o.malla([*P, *Q], [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in K], m)
        o.malla(E(*L[-1], y0), [tuple(range(20))], "goma2"); o.malla(E(*L[0], y0), [tuple(range(20))[::-1]], "goma2")
        o.torno((0, 0, 0), [(w0 * 1.0, -.62), (w0 * 1.03, -.5), (w0 * 1.03, -.3), (w0 * 1.0, -.18)], "casco2", "y", 20, tapas=False, r=np.diag([1, 1, AL])); o.torno((0, 0, 0), [(w0 * 1.04, -.44), (w0 * 1.04, -.36)], "ambar", "y", 20, tapas=False, r=np.diag([1, 1, AL]))
    o.en("cola3", "cola3"); q = lambda y, z: (0, y - COLA[2][1], z)       # deriva chica en el lomo del último tramo
    P = [(-16.9, .6), (-18.6, .42), (-18.9, 1.5), (-18.2, 1.55)]; o.losa([(y - COLA[2][1], z) for y, z in P][::-1], -.07, .07, "goma", ch=.02); o.losa([(y - COLA[2][1], -z) for y, z in P], -.07, .07, "fondo", ch=.02)
    o.en("aleta", "aleta"); k = len(o.partes)
    S = [(.02, 1.0, -1.1, 0, .46), (.9, .7, -1.2, 0, .4), (2.4, -.1, -1.55, 0, .28), (4.0, -1.3, -2.3, 0, .16), (5.1, -2.5, -3.0, 0, .06)]
    plano(o, S, "goma", "goma2"); o.tubo([(x, a + .01, z) for x, a, b, z, e in S], .055, "ambar", 4); o.tubo([sobre(S, x, .62, .01) for x in np.linspace(.5, 4.6, 7)], .025, "negro", 3); pano(o, S, 3.5, 4.3, .06, .96, "malva")
    espejar(o, k)


def silos(o):
    escotilla(o, .8, 1.36); o.copias["marco"], o.copias["escotilla"] = [], []
    for y in (-.2, -2.0, -3.8):
        for s in (1, -1):
            M = mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ)); k = next((n for n, (s_, y_, _) in F.items() if s_ == s and y_ == y), None); o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(k)))
    misil(o, 2.6, .24); SAL.colocar(o)


MATS = {**MATS, "goma": dict(c=(56, 54, 64), c2=(47, 45, 54), cm=.4, cu=.5, cb=.1, r=.72, me=0., g=.2, s=.85, ba=0., pan=.5, pl=.5, fi=(104, 100, 112)), "goma2": dict(c=(42, 40, 48), c2=(35, 34, 41), cm=.4, cu=.5, cb=.1, r=.76, me=0., g=.2, s=.8, ba=0., pan=.5, pl=.5, fi=(88, 85, 95))}


def construir():
    o = Obra(); casco(o); lomo(o); cola(o); silos(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    for h, y0, *_ in COLA:
        o.copias[h] = [(mat(None, (0, y0, CZ)), igual)]
    o.copias["aleta"] = [(mat(None, (0, YA, CZ)), igual)]
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 7.3, ZL + 2.1 + 1.9 * .66))}; padre = "hull"
    for h, y0, *_ in COLA:
        H[h] = (padre, (0, y0, CZ)); padre = h
    H["aleta"] = (padre, (0, YA, CZ)); SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, (), (), ["radar"], (), peso=.5)
    k, A = {"idle": (3, .5), "move": (4, 1.), "attack": (3, .7)}[a]     # la cola bate: la onda viaja del casco a la aleta
    for h, amp, fase in (("cola1", 2.6, 0), ("cola2", 5.0, .7), ("cola3", 7.0, 1.4), ("aleta", 13.0, 2.5)):
        p[h] = (rot("x", A * amp * math.sin(k * w - fase)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
