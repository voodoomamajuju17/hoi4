"""Marina del Liberculto (2026-12-26): corsarios con patente propia, hechos por la misma gente que en Kiev hacía lanchas no tripuladas. Barcos de guerra creíbles y sin tripulación a la
vista; lo religioso y lo mercantil va en para qué sirve cada cosa y en lo que se pinta con plantilla. Tres rasgos de familia: el mástil es una pirámide con la punta separada, que gira y
es el radar (la del billete), el canto ámbar corre por la arista del casco y las bocas (hangares, tomas, lanzadores) son ojivales. Casco negro violáceo, casetas más claras para que se
lean sobre el agua oscura y muy poco neón."""
from lib_aire import *
from naval import *
from asc_estilo import blindaje, panelear, raya
from efe_estilo import Prisma, Salva, cornisa, escotilla, misil, ribete
from lib_estilo import emblema, peligro, rayos, rotativa
from zjp_estilo import ancla, bitas, borda, octogono, riel

MAR = True
PISO = 0.
TEXTURAS = (2048, 1024, 1024)
_m = lambda c, c2, **k: dict(c=c, c2=c2, cm=.4, cu=.5, cb=.1, r=.52, me=.14, g=.7, s=1.05, ba=0., pan=.62, pl=.45, fi=(120, 116, 126)) | k
MATS = MATS | {
    "casco": _m((66, 63, 75), (55, 52, 64)), "casco2": _m((37, 35, 43), (30, 29, 36), fi=(92, 89, 98)), "torre": _m((98, 95, 108), (84, 81, 94), fi=(156, 152, 160)),
    "malva": _m((92, 60, 104), (78, 50, 90), fi=(146, 128, 154)), "cubierta": _m((70, 67, 77), (62, 59, 69), r=.85, me=0., g=.4, pan=1.1, pl=.5), "vuelo": _m((52, 50, 57), (46, 44, 51), r=.9, me=0., g=.35, pan=1.1, pl=.5),
    "fondo": dict(c=(92, 44, 88), r=.65, g=.4, s=1.1, ba=0.), "faja": dict(c=(20, 19, 24), r=.6, g=.3, s=1., ba=0.), "tapa": _m((122, 118, 130), (108, 104, 116)),
    "antena": dict(c=(26, 25, 33), r=.42, me=.2, g=.05, s=.2, ba=0., pan=.18, pl=.3), "grafito": dict(c=(38, 37, 44), r=.5, me=.5, g=.4, s=.7, ba=0.), "acero": dict(c=(112, 111, 118), r=.42, me=.5, g=.5, s=.9, ba=0.),
    "gris2": dict(c=(60, 58, 68), r=.5, me=.35, g=.5, s=.8, ba=0., fi=(120, 116, 126)), "jade": dict(c=(98, 95, 108), r=.5, me=.1, g=.5, s=.9, ba=0., fi=(150, 146, 156)), "jade_o": dict(c=(37, 35, 43), r=.55, me=.3, g=.5, s=.8, ba=0., fi=(90, 88, 96)),
    "tubo": dict(c=(58, 57, 66), r=.36, me=.65, g=.4, s=.7, ba=0.), "linea": pintura((186, 178, 156)), "bandera": dict(c=(30, 29, 34), r=.8, g=0., s=.5, ba=0.), "hueco": dict(c=(14, 14, 18), r=.7, g=0., s=.3, ba=0.),
    "oro": dict(c=(148, 104, 46), c2=(124, 86, 40), cm=.5, cu=.5, cb=.1, r=.46, me=.7, g=.4, s=.9, ba=0., pan=.4, pl=.4, fi=(230, 190, 116)),
}
ANIMS = CUADROS_MAR


# -- casco -------------------------------------------------------------------------------------------------

def modelar(o, N, juego="casco", ambar=(1.0,), **k):
    """Media banda con la arista en ámbar."""
    N.modelar(o, juego, **{**dict(bajo="casco", alto="casco", cub="cubierta", borde="casco2", fondo="fondo", faja="faja"), **k})
    for u in ambar:
        N.filete(o, u, .05, "ambar", y1=N.y[-1] + .02)


def banda_q(N, y, u, lado=1, g=.07, dx=0.):
    """(a lo largo, a lo alto, realce) -> punto pintable en la banda, siempre al derecho. lado: 1 estribor, -1 babor."""
    esc = float(np.linalg.norm(N.lado(y, min(1.98, u + .2)) - N.lado(y, u))) / (min(1.98, u + .2) - u)

    def q(a, b, k=0.):
        p, n, _, _ = N.marco(y + lado * a, u + b / esc); return (p + n * (g + k) + X * dx) * V([lado, 1, 1])
    return q


def leyenda_banda(o, N, y, u, txt, h, m="marca", g=.07):
    for s in (1, -1):
        leyenda(o, banda_q(N, y, u, s, g), txt, h, m)


def emblema_banda(o, N, y, u, R, g=.07):
    for s in (1, -1):
        q = banda_q(N, y, u, s, g); pegar(o, q, [(R * math.cos(t), R * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], "amb_p", .0, 3); emblema(o, lambda a, b, k=0.: q(a, b, .012 + k), R, disco=False)


def piso_q(x, y, z, giro=0.):
    """Coordenadas sobre una cubierta (z puede ser función de y)."""
    c, s = math.cos(math.radians(giro)), math.sin(math.radians(giro))

    def q(u, v, g=0.):
        a, b = x + u * c - v * s, y + u * s + v * c; return V([a, b, (z(b) if callable(z) else z) + .018 + g])
    return q


def sol_piso(o, q, R, R1=None, n=16, C=None, m="sombra"):
    """El sol de la bandera pintado en cubierta: emblema en el centro y rayos violeta recortados al contorno C."""
    if C:
        rayos(o, q, C, (0, 0), n, R * 1.18, m=m)
    emblema(o, lambda a, b, k=0.: q(a, b, .006 + k), R)


# -- superestructura ----------------------------------------------------------------------------------------

def cuadro(x, y, w, l):
    """Planta rectangular: paredes 0 popa, 1 estribor, 2 proa, 3 babor."""
    return [(x - w, y - l), (x + w, y - l), (x + w, y + l), (x - w, y + l)]


def piramide(o, x, y, z, w, l, h, corte=.66, ojo=True, m="torre", caras=True, hiladas=2, cruz=True, punta="punta", hueso="radar"):
    """El mástil de la familia: pirámide trunca con las cuatro caras de radar y, separada por una ranura encendida, la punta de bronce que gira. Devuelve el centro de la ranura."""
    a, zc, luz = 1 - corte, z + h * corte, min(.34, h * .055)
    o.en("puente", "hull")
    zs = np.linspace(0, corte, hiladas + 1); B = []
    for i, (t0, t1) in enumerate(zip(zs, zs[1:])):
        k = 1.
        B.append(Prisma(o, cuadro(x, y, w * (1 - t0) * k, l * (1 - t0) * k), cuadro(x, y, w * (1 - t1) * k, l * (1 - t1) * k), z + h * t0, z + h * t1, "casco", "grafito"))
        if i:
            pass
    b = B[-1]
    for i in range(4):                                           # caras de radar arriba, chapas abajo
        if caras and not (cruz and i == 2):
            s = min(b.ancho(i), b.z1 - b.z0) * .26; b.placa(i, .5, .46, s * 2.1, s * 2.1, "acero", e=.05, corte=s * .55); b.placa(i, .5, .46, s * 1.8, s * 1.8, "antena", e=.09, corte=s * .48)
        for r, c in enumerate(B):                                # chapas al ras, de una sola pendiente: que no se lea escalonada
            n = max(1, int(round(c.ancho(i) / 1.6))) if r == 0 else 1
            panelear(c, i, np.linspace(.02, .98, n + 1), (.03, .5, .97), [m, m, "malva" if (i + r) % 3 == 1 else m, m, m], e=.035, junta=.02)
    cornisa(b, .05, "ambar")
    o.caja((x, y, zc + luz / 2), (w * a * 1.1, l * a * 1.1, luz + .02), "neon")
    if cruz:
        p, d, up, nn = B[0].pared(2, .5, 0.); H = min(4.8, h * corte * .8); cruz_sensor(o, plano_q(p + nn * .04 + up * (H * .5 + h * .05), d, up, 0.), H, w=.085, brazo=.4, alto=.68)
    # punta: bronce con el ojo en cada cara; el origen queda en el eje para que gire
    o.en(punta, hueso)
    c = Prisma(o, cuadro(0, 0, w * a * .97, l * a * .97), cuadro(0, 0, .02, .02), luz, h * (1 - corte), "oro", "oro"); cornisa(type("B", (), dict(o=o, t=c.b))(), .035, "ambar")
    if ojo:                                                       # una ranura por cara, no un ojo con pupila: de lejos parecía una carita
        for i in range(4):
            p, d, up, nn = c.pared(i, .5, .3); r = w * a; placa(o, p + nn * .02, d, up, r * .8, r * .16, "vidrio", e=.05, ch=.015); placa(o, p + nn * .035 , d, up, r * .5, r * .03, "neon", e=.05, ch=.01)
    o.copias.setdefault(punta, []); o.copias[punta] = [e for e in o.copias[punta] if not np.allclose(e[0], np.eye(4))] + [(mat(None, (x, y, zc)), (lambda q: lambda h: q)(hueso))]
    o.en("puente", "hull")
    return (x, y, zc)


def chapado(b, i, n, vs=(.04, .96), mats=("torre",), salto=(), e=.05):
    panelear(b, i, np.linspace(.01, .99, n + 1), vs, mats, e=e, junta=.02, salto=salto)


def caseta(o, w, y0, y1, z, h, ch=.7, incl=.12, cols=5, vs=(.04, .96), mats=("torre", "torre", "torre", "casco", "torre"), techo="cubierta", x=0., canto="ambar"):
    """Caseta de chapas con el canto del techo en ámbar. Paredes de `octogono`: 1 y 5 las bandas, 3 popa, 7 proa."""
    b = Bloque(o, [(x + a, c) for a, c in octogono(w, y0, y1, ch)], z, z + h, incl, "casco2", techo)
    for i in range(8):
        chapado(b, i, cols if i in (1, 5) else max(1, int(round(b.ancho(i) / 1.5))), vs, mats)
    if canto:
        cornisa(b, .035, canto)
    return b


def boca(o, p, a, b, w, h, fondo="hueco", marco="ambar", hondo=0., m="casco2"):
    """Boca ojival (portón, toma o escape) sobre un plano: marco en relieve y paño oscuro. p: centro del umbral."""
    q = plano_q(p, a, b, 0.); C = boca_ojival(w, 0, h); D = [(u * .84, v * .93 + h * .015) for u, v in C]; n = len(C)
    o.malla([q(*e, .07) for e in C] + [q(*e, .07) for e in D] + [q(*e, 0) for e in C], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(i, 2 * n + i, 2 * n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    o.malla([q(*e, .03) for e in D], [tuple(range(n))], fondo); o.tubo([q(*e, .075) for e in [*D, D[0]]], .03, marco, 4)
    return q


def reja_boca(o, q, w, h, n=5, m="grafito"):
    for k in range(n):
        v = h * (.1 + .62 * k / max(1, n - 1)); r = w * .4 * (1 if v < h * .42 else math.sqrt(max(.05, 1 - ((v / h - .42) / .6) ** 2)))
        o.malla([q(-r, v, .035), q(r, v, .035), q(r, v + h * .07, .075), q(-r, v + h * .07, .075)], [(0, 1, 2, 3)], m)


def chimenea(o, x, y, z, w, l, h, cae=.5):
    """Escape ojival de máquinas, echado hacia popa, con la boca arriba."""
    L = []
    for t in (0, .5, 1.):
        k = 1 - .22 * t; L.append([V([x + a * w * k, y - cae * h * t + b * l * k, z + h * t]) for a, b in ((-1, -.8), (1, -.8), (1, .2), (.55, .75), (0, 1.1), (-.55, .75), (-1, .2), (-1, -.8))])
    o.loft(L[:2], "torre", tapas=False); o.loft(L[1:], "malva", tapas=False)
    T = L[-1][:-1]; c = np.mean(T, 0); D = [c + (p - c) * .84 for p in T]; n = len(T)
    o.malla([*T, *D], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], "ambar"); o.malla([p - Z * .02 for p in D], [tuple(range(n))], "negro")
    for k in range(3):
        o.caja((float(c[0]), float(c[1]) - l * .35 + l * .35 * k, float(c[2]) + .02), (w * 1.3, .07, .08), "grafito")


# -- armas -----------------------------------------------------------------------------------------------------

def torre_ojival(o, n=2, L=4.6, r=.15, a=1.4, techo="torre", numero_="", juego="torre", hueso="torre", hc="canon"):
    """Torre principal: planta en ojiva, frente bajo, cañones de riel. Origen en el anillo, frente +Y. Devuelve el alto del eje."""
    o.en(juego, hueso); h = a * .7
    P = lambda k, d=0.: sim([(a * x * k, a * (y * k + d)) for x, y in ((.34 if n < 3 else .6, 1.42), (.86, .9), (1.06, .1), (1.0, -.9), (.62, -1.42))])
    o.cil((0, 0, .06), a * .96, .26, "grafito", "z", 22); o.torno((0, 0, 0), [(a * 1.0, .1), (a * 1.0, .16)], "ambar", "z", 22, tapas=False)
    b = Prisma(o, P(.94), P(1.), .18, .18 + h * .34, "casco2", "casco2"); c = Prisma(o, P(1.), P(.74, -.12), .18 + h * .34, .18 + h, "torre", techo)
    ribete(o, b.t, .03, "ambar", True); k = c.n
    for i in (1, 2, k - 3, k - 4):
        if c.ancho(i) > .5:
            c.placa(i, .5, .5, c.ancho(i) * .78, h * .46, "torre" if i in (1, k - 3) else "malva", e=.05, corte=.06)
    zt = .18 + h
    if numero_:
        leyenda(o, piso_q(0, -a * .3, zt - .004), numero_, a * .5)
    else:
        emblema(o, lambda u, v, g=0.: V([u, -a * .22 + v, zt + .012 + g]), a * .42)
    for s in (1, -1):
        o.caja((s * a * .56, -a * .98, zt + .0), (a * .26, a * .34, .16), "grafito", b=.03); o.caja((s * a * .56, -a * .8, zt + .02), (a * .16, .03, .07), "neon")
    o.en(juego, hc); zc = .18 + h * .5; paso = {1: 0, 2: a * .78, 3: a * .62}[n]
    for i in range(n):
        x = (i - (n - 1) / 2) * paso; o.caja((x, a * .86, zc), (r * 4.0, a * .62, h * .5), "casco2", b=.05); riel(o, x, a * 1.0, zc, L, r); o.caja((x, a * 1.0 + L * .36, zc), (r * 2.5, r * .9, r * 3.2), "ambar", b=.02)
    return zc


CIW = dict(eje=(0, 0, .98), boca=(0, 2.3, .98))


def rotativa_naval(o, juego="chica", hueso="chica", hc="chica_canon"):
    """Defensa cercana de la casa: rotativa de seis caños sobre un pedestal, con su bola de sensores. El haz de caños gira (`girar`)."""
    o.en(juego, hueso)
    o.cil((0, 0, .1), .56, .2, "grafito", "z", 14); o.torno((0, 0, 0), [(.6, .16), (.6, .22)], "ambar", "z", 14, tapas=False)
    Prisma(o, sim([(.3, .42), (.46, .16), (.44, -.5)]), sim([(.2, .2), (.34, .06), (.34, -.42)]), .2, .62, "torre", "casco2")
    for s in (1, -1):
        o.caja((s * .36, -.08, .84), (.12, .62, .66), "torre", b=.05); o.cil((s * .43, 0, .98), .13, .06, "acero", "x", 8)
    o.caja((0, -.5, 1.0), (.5, .5, .5), "casco2", b=.08); o.cil((0, -.42, 1.4), .15, .2, "casco2", "z", 8); o.cil((0, -.42, 1.56), .17, .18, "vidrio", "z", 10, b=.04)
    o.torno((0, 0, .98), [(.24, -.5), (.27, -.4), (.27, .16), (.2, .22)], "torre", "y", 12)
    o.en(juego, hc)
    o.cil((0, .3, .98), .21, .16, "acero", "y", 10)
    for k in range(6):
        t = 2 * math.pi * k / 6; o.cil((.12 * math.cos(t), 1.25, .98 + .12 * math.sin(t)), .042, 1.9, "tubo", "y", 5)
    for y, w, m in ((.9, .07, "acero"), (1.6, .07, "acero"), (2.12, .14, "ambar")):
        o.cil((0, y, .98), .175, w, m, "y", 10)


def girar(p, a, f, bat, grados=60., cuando=None):
    """Hace rodar los caños de las rotativas de una Bateria alrededor de su propio eje, en las corridas de fuego."""
    if a != "attack":
        return
    N_ = CUADROS_MAR["attack"]; t = suave(f, 4, N_ - 6) * round(grados * N_ / 360.) * 360
    for it in bat.lista:
        R = rot("z", it[4]); p[f"{bat.canon}_{it[0]}"] = (R @ rot("y", t) @ R.T, (0, 0, 0))


# -- lo que llevan a bordo ----------------------------------------------------------------------------------------

def lancha_mar(o, juego="lancha", hueso="lancha"):
    """Lancha no tripulada, la nieta de las del Mar Negro: cinco metros y medio de casco planeador, carga en la proa y un ojo. Proa +Y, 2,8 de largo; origen en el centro, a la altura de flote."""
    o.en(juego, hueso); k = len(o.partes)
    S = [(1.5, .02, .3, .34), (1.1, .2, .0, .34), (.4, .34, -.14, .32), (-.6, .37, -.16, .28), (-1.3, .34, -.14, .26)]
    o.loft([[V([0, y, b]), V([w * .8, y, b + .1]), V([w, y, b + (t - b) * .62])] for y, w, b, t in S], "casco2", tapas=False); o.loft([[V([w, y, b + (t - b) * .62]), V([w * .8, y, t]), V([0, y, t + .05])] for y, w, b, t in S], "casco", tapas=False)
    o.tubo([(w + .005, y, b + (t - b) * .62) for y, w, b, t in S], .025, "ambar", 4)
    y, w, b, t = S[-1]; o.malla([(0, y, b), (w * .8, y, b + .1), (w, y, b + (t - b) * .62), (w * .8, y, t), (0, y, t + .05)], [(0, 1, 2, 3, 4)], "grafito")
    espejar(o, k)
    o.caja((0, -.35, .42), (.36, .8, .2), "torre", b=.06); o.caja((0, .06, .44), (.2, .04, .08), "neon"); o.cil((0, -.2, .62), .03, .3, "acero", "z", 5); o.cil((0, -.2, .8), .08, .1, "vidrio", "z", 8); o.caja((0, .62, .36), (.3, .34, .04), "malva")
    o.caja((0, -1.36, .02), (.26, .16, .22), "acero")


class Lanchas:
    """Lanchas que se largan de su rampa en el ataque, caen al agua, enderezan hacia proa y se van. lista: [(nombre, (x, y, z), cuadro)]; el signo de x dice la banda."""

    def __init__(self, lista, inc=20., vuelo=44, agua=.02, rumbo=8.):
        self.lista, self.inc, self.vuelo, self.agua, self.rumbo = lista, inc, vuelo, agua, rumbo

    def _g(self, x):
        return -90. if x > 0 else 90.

    def colocar(self, o, juego="lancha"):
        o.copias[juego] = [(mat(rot("z", self._g(q[0])) @ rot("x", -self.inc), q), suf(n)) for n, q, c in self.lista]

    def huesos(self, H, hueso="lancha"):
        for n, q, c in self.lista:
            H[f"{hueso}_{n}"] = ("hull", tuple(q))

    def pose(self, p, a, f, hueso="lancha"):
        i0 = math.radians(self.inc)
        for n, (x, y, z), c in self.lista:
            t = f - c; s = 1 if x > 0 else -1
            if a != "attack" or t < 0:
                p[f"{hueso}_{n}"] = (I3, (0, 0, 0), 1.); continue
            if t >= self.vuelo:
                p[f"{hueso}_{n}"] = (I3, (0, 0, 0), min(1., max(.02, (t - self.vuelo - 4) / 8))); continue
            g0 = self._g(x); caida = z - self.agua; X_, Y_, Z_, g, inc = 0., 0., 0., g0, -self.inc
            for j in range(t):
                v = .06 + .035 * j if j < 12 else min(1.5, .48 + .05 * (j - 12))
                u = suave(j, 12, 28); g = g0 + (-s * self.rumbo - g0) * u; d = rot("z", g) @ V([0, 1., 0]); X_ += v * d[0]; Y_ += v * d[1]
                Z_ = -min(caida, abs(X_) * math.tan(i0) + (.02 * max(0, j - 8) ** 2))
                inc = -self.inc if Z_ > -caida + .05 else inc + (6. - inc) * .3
            R = rot("z", g) @ rot("x", inc); R0 = rot("z", g0) @ rot("x", -self.inc)
            p[f"{hueso}_{n}"] = (R @ R0.T, (X_, Y_, Z_), 1. if t < self.vuelo - 2 else .02)


def milei(o, juego="avion", hueso="hull"):
    """El caza del Liberculto visto desde el puente: la gota y las dos patillas. Nariz +Y, 2,2 de largo; origen en la cubierta."""
    o.en(juego, hueso); k = len(o.partes); c = .52
    S = [(1.0, .02, .02), (.9, .17, .17), (.62, .29, .28), (.3, .34, .33), (-.2, .28, .27), (-.7, .17, .17), (-1.1, .12, .12)]
    A = [math.radians(g) for g in (-90, -45, 0, 45, 90)]
    o.loft([[V([w * math.cos(t), y, c + h * math.sin(t)]) for t in A] for y, w, h in S], "torre"); o.malla([(.3, .25, c), (.3, -.45, c), (.92, -.42, c + .04), (.92, .02, c + .04)], [(0, 1, 2, 3), (3, 2, 1, 0)], "casco")
    q = [(.0, .92), (.42, .1), (.34, -.5), (-.34, -.62), (-.62, -.5)]                      # patilla de perfil: (y, z) abajo adelante, arriba atrás
    P = [(.72, -.46), (.3, -.52), (-.4, -.34), (-.72, .1), (-.86, .62), (-.52, .6), (-.1, .16)]; e = lambda x: [V([x - .22 * abs(z), y, c + z]) for y, z in P]
    I, D = e(.92), e(1.0); n = len(P); o.malla(D, [tuple(range(n))], "malva"); o.malla(I, [tuple(range(n))[::-1]], "casco2"); o.malla([*D, *I], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], "ambar")
    espejar(o, k)
    o.torno((0, 0, c), [(.345, .2), (.345, .26)], "ambar", "y", 10, tapas=False); o.cil((0, -1.12, c), .1, .06, "negro", "y", 8); o.caja((0, .98, c + .06), (.05, .06, .2), "neon")
    for x, y in ((0, .5), (.16, -.4), (-.16, -.4)):
        o.caja((x, y, .12), (.05, .08, .26), "negro")


def bandera_lib(o, p, L=1.3, h=.8):
    """La bandera, a popa."""
    bandera(o, "bandera", "bandera", (0, 0, 0), L, h, "bandera", ondas=1.2, caida=.1); o.copias["bandera"] = [(mat(None, p), igual)]
