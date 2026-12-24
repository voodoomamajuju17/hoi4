"""Marina del FCU, la Unión Libre de Capital Corporativo: herencia de la marina estadounidense con presupuesto de corporación.
Cascos que se cierran hacia arriba (proa que corta la ola), una sola caseta facetada, mástiles cerrados en forma de diamante (el rasgo de
familia), cañones de riel y láseres. Plata y azul marino, oro apenas en los cantos. Nada de terrazas blancas con ventanales: eran yates."""
from naval import *
from aereo import *
from asc_destructor import lancha
from asc_estilo import blindaje, celosia, panelear, raya
from efe_estilo import Prisma, Salva, cara, contenedores, cornisa, escotilla, misil, ribete, tiltrotor

MATS = {
    "casco": dict(c=(88, 98, 116), r=.45, me=.25, g=.5, s=.85, ba=0., pan=.62, pl=.42, fi=(150, 160, 176)),
    "casco2": dict(c=(30, 41, 70), r=.42, me=.2, g=.45, s=.7, ba=0., pan=.62, pl=.42, fi=(110, 124, 156)),
    "plata": dict(c=(138, 146, 158), r=.36, me=.45, g=.4, s=.8, ba=0., pan=.62, pl=.4, fi=(214, 219, 226)),
    "jade": dict(c=(42, 62, 112), r=.4, me=.2, g=.5, s=.8, ba=0., pan=.62, pl=.42, fi=(120, 138, 180)),
    "jade_o": dict(c=(25, 33, 54), r=.45, me=.2, g=.45, s=.7, ba=0., pan=.62, pl=.42, fi=(88, 100, 130)),
    "oro": dict(c=(190, 146, 62), r=.32, me=.8, g=.3, s=.7, ba=0., fi=(236, 202, 124)),
    "cubierta": dict(c=(62, 68, 80), r=.85, g=.3, s=.9, ba=0., pan=1.1, pl=.5, fi=(98, 105, 118)),
    "vuelo": dict(c=(42, 46, 55), r=.9, g=.25, s=.9, ba=0., pan=1.1, pl=.5, fi=(76, 82, 94)),
    "panza": dict(c=(136, 143, 153), r=.5, me=.15, g=.4, s=.8, ba=0., pan=.62, pl=.35, fi=(176, 182, 190)),
    "fondo": dict(c=(96, 30, 28), r=.65, g=.25, s=1., ba=0.),
    "acero": dict(c=(118, 123, 130), r=.42, me=.5, g=.4, s=.8, ba=0.),
    "grafito": dict(c=(38, 41, 47), r=.5, me=.5, g=.4, s=.6, ba=0.),
    "tubo": dict(c=(128, 136, 148), r=.5, me=.1, g=.5, s=1., ba=0.), "tapa": dict(c=(182, 186, 190), r=.5, me=.1, g=.4, s=.9, ba=0.),
    "misil": dict(c=(214, 216, 216), r=.42, g=.2, s=.5, ba=0.), "llama": dict(c=(255, 196, 104), r=.3, g=0., s=0., ba=0.),
    "antena": dict(c=(20, 25, 36), r=.4, me=.2, g=.05, s=.2, ba=0., pan=.18, pl=.3),
    "linea": dict(c=(222, 224, 226), r=.6, g=0., s=.7, ba=0.), "marca": dict(c=(226, 228, 230), r=.6, g=0., s=.7, ba=0., pin=True),
    "ambar": dict(c=(224, 170, 58), r=.6, g=0., s=.7, ba=0., pin=True), "sello": dict(c=(218, 170, 76), r=.4, me=.4, g=0., s=.4, ba=0., pin=True),
    "bandera": dict(c=(18, 20, 28), r=.7, g=0., s=.4, ba=0.), "cian": dict(c=(120, 226, 250), r=.2, g=0., s=0., ba=0.), "ojo": dict(c=(120, 226, 250), r=.2, g=0., s=0., ba=0.),
    "rojo": dict(c=(158, 40, 34), r=.5, g=.2, s=.6, ba=0.), "naranja": dict(c=(206, 96, 36), r=.6, g=.2, s=.6, ba=0.),
    "luz": dict(c=(255, 208, 132), r=.2, g=0., s=0., ba=0.),
    "vidrio": dict(c=(18, 28, 42), r=.08, me=.4, g=0., s=.1, ba=0.), "negro": dict(c=(12, 13, 17), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True


# -- casco y pintura ----------------------------------------------------------------------------------

def modelar(o, casco, **k):
    """Obra viva roja, faja azul marino hasta la arista, plata arriba y un hilo de oro."""
    casco.modelar(o, "casco", "casco2", "casco", borde="casco2", **k)
    casco.filete(o, 1, .035, "oro")


def sello(o, p, a, b, R, g=.02):
    """El sello de la Unión: aro partido en cuatro cuarteles, uno por corporación."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    c = lambda r, t, z=0.: p + a * r * math.cos(t) + b * r * math.sin(t) + n * (g + z)
    k = 24
    t = [2 * math.pi * i / k for i in range(k)]
    o.malla([c(R * 1.05, x) for x in t], [tuple(range(k))], "marca_o")
    o.malla([c(R * q, x, .006) for q in (.82, 1.) for x in t], [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)], "sello")
    for j in range(4):
        w = j * math.pi / 2
        e, f = a * math.cos(w) + b * math.sin(w), -a * math.sin(w) + b * math.cos(w)
        q = p + n * (g + .008)
        o.malla([q - f * R * .05, q + e * R * .84 - f * R * .05, q + e * R * .84 + f * R * .05, q + f * R * .05], [(0, 1, 2, 3)], "sello")
        m = p + (e + f) * R * .38 + n * (g + .008)
        o.malla([m - e * R * .15, m - f * R * .15, m + e * R * .15, m + f * R * .15][::1], [(0, 1, 2, 3)], "marca")


MATS["marca_o"] = dict(c=(20, 24, 36), r=.5, g=0., s=.5, ba=0., pin=True)


def sello_banda(o, casco, y, u, R):
    p, n, a, b = casco.marco(y, u)
    sello(o, p, a, b, R)


# -- caseta y mástil ----------------------------------------------------------------------------------

def planta(w, L0, L1, ch=.8, f=.55):
    """Planta de caseta: ancho w, de y=L0 (proa) a L1 (popa), esquinas en chaflán. Paredes: 0/6 chaflanes de proa, 1/5 bandas, 2/4 de popa, 3 popa, 7 proa."""
    return sim([(w * f, L0), (w, L0 - ch * 1.5), (w, L1 + ch), (w * f, L1)])


def caseta(o, w, y0, y1, z, h, incl=.2, m="casco", ch=.8, f=.55, frente=.45, cols=None, vs=(.03, .5, .97), mats=("casco", "casco", "casco2"), e=.045, canto=True, popa=None):
    """Volumen facetado con chapas a la vista. Devuelve el Bloque."""
    p = incl if popa is None else popa
    b = Bloque(o, planta(w, y0, y1, ch, f), z, z + h, [frente * .8, incl, p, p, p, incl, frente * .8, frente], "casco2", "cubierta")
    for i in range(8):
        n = cols if cols and i in (1, 5) else max(1, int(round(b.ancho(i) / 1.5)))
        for k in range(len(vs) - 1):
            panelear(b, i, np.linspace(.01, .99, n + 1), vs[k:k + 2], m if len(mats) == 1 else [mats[(k + j) % len(mats)] for j in range(n)] if i in (1, 5) else m, e=e, junta=.018)
    if canto:
        cornisa(b, .028)
    return b


def puente_mando(o, w, y0, y1, z, h, incl=.12, ch=.6):
    """Franja de puente: vidrio corrido entre dos cejas, con el techo volado."""
    b = Bloque(o, planta(w, y0, y1, ch), z, z + h, -.1, "casco2", "cubierta")
    b.ventanas([6, 7, 0, 1, 5], .55, h * .46, .3)
    cornisa(b, .028)
    return b


def diamante(o, x, y, z, r, h, l=1.4, caras=True, punta=True, oro=True):
    """Mástil cerrado: se abre hasta la cintura y se cierra arriba, ocho facetas con las antenas adentro. l: largo sobre ancho."""
    oc = lambda q: [(x + q * math.cos(math.radians(22.5 + 45 * k)), y + q * l * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
    a = Prisma(o, oc(r * .78), oc(r), z, z + h * .3, "casco2")
    c = Prisma(o, oc(r * 1.03), oc(r * 1.03), z + h * .3, z + h * .335, "plata")
    b = Prisma(o, oc(r), oc(r * .4), z + h * .335, z + h * .9, "casco", "casco2")
    for i in range(8):
        panelear(a, i, (.04, .96), (.05, .93), "casco2", e=.035, junta=.02)
        if caras:
            cara(b, i, .5, .33, b.ancho(i) * (.62 if i % 2 else .5), h * .19)
        b.placa(i, .5, .78, b.ancho(i) * .3, h * .07, "antena", e=.04)
    if oro:
        ribete(o, a.t + [0, 0, -.01], .022, "oro", True)
    d = Prisma(o, oc(r * .42), oc(r * .34), z + h * .9, z + h, "antena", "casco2")
    t = V([x, y, z + h])
    if punta:
        palo(o, x, y, z + h, h * .34, r * .055, ((.45, r * .95), (.7, r * .6)))
    return t


def escape(o, x, y, z, w, L, h, n=5):
    """Salida de turbinas al ras, con rejas."""
    b = Bloque(o, planta(w, y + L / 2, y - L / 2, w * .4) + V([x, 0]), z, z + h, .16, "casco2", "grafito")
    for i in (1, 5):
        b.rejilla(i, .5, .5, b.ancho(i) * .8, h * .55, 4)
    cornisa(b, .022)
    for k in range(n):
        o.caja((x, y + L * .7 * ((k + .5) / n - .5), z + h + .03), (w * 1.2, L * .06, .1), "acero")
    return b


# -- armas ----------------------------------------------------------------------------------------------

def torre_prisma(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.4, r=.12, a=1.3):
    """Torre furtiva en cuña, facetada; cañones de riel con la bobina encendida. Origen en el centro del anillo, frente +Y."""
    o.en(juego, hueso)
    o.cil((0, 0, .03), a * 1.0, .26, "grafito", "z", 22); o.cil((0, 0, .12), a * 1.06, .06, "oro", "z", 22)
    P = lambda *q: sim([(a * i, a * j) for i, j in q])
    h = a * .74
    z = [.16, .16 + h * .3, .16 + h]
    b = Prisma(o, P((.5, 1.45), (.98, .72), (1.02, -.95), (.66, -1.5)), P((.52, 1.55), (1.08, .75), (1.12, -1.0), (.7, -1.62)), z[0], z[1], "casco2")
    c = Prisma(o, P((.52, 1.55), (1.08, .75), (1.12, -1.0), (.7, -1.62)), P((.3, .5), (.66, .16), (.7, -.85), (.42, -1.2)), z[1], z[2], "jade_o", "casco2")
    ribete(o, b.t, .016 + .004 * a, "oro", True)
    for i in range(8):
        if i != 7:
            panelear(c, i, (.03, .97) if i not in (1, 5) else (.02, .5, .98), (.05, .95), "casco2" if i in (1, 5, 3) else "casco", e=.045 * a, junta=.02)
    o.caja((-a * .22, -a * .6, z[2] + .06), (a * .3, a * .4, .14), "casco2", b=.03); o.caja((-a * .22, -a * .39, z[2] + .08), (a * .2, .03, .08), "vidrio")
    o.cil((a * .26, -a * .4, z[2] + .04), a * .13, .1, "grafito", "z", 10)
    o.en(juego, hc)
    zc = .16 + a * .34
    w = a * (1.0 if n == 2 else 1.2 if n == 3 else .5)
    o.caja((0, a * .95, zc), (w * 1.02, a * .9, a * .46), "grafito", b=.05)
    for i in range(n):
        x = (i - (n - 1) / 2) * w * (.36 if n == 3 else .6)
        canon_riel(o, x, a * 1.35, zc, L, r)
        for s in (1, -1):
            o.caja((x + s * r * 1.32, a * 1.35 + L * .33, zc), (.03, L * .16, r * .5), "cian")
    return zc


def laser(o, juego="chica", hueso="chica", hc="chica_canon"):
    """Defensa láser: cabeza esférica con la óptica al frente, en una horquilla. Un metro de anillo."""
    o.en(juego, hueso)
    o.cil((0, 0, .1), .56, .2, "grafito", "z", 16); o.cil((0, 0, .24), .48, .12, "casco2", "z", 16)
    for s in (1, -1):
        o.losa([(-.3, .28), (.3, .28), (.2, .95), (-.2, .95)], s * .5 - .07, s * .5 + .07, "casco", ch=.03)
    o.en(juego, hc)
    R, k = .42, 6
    o.torno((0, 0, .82), [(R * math.sin(math.radians(q)), -R * math.cos(math.radians(q))) for q in (8, 35, 62, 90, 118, 140)], "casco", "y", 16)
    o.cil((0, .36, .82), .3, .12, "casco2", "y", 16); o.cil((0, .43, .82), .23, .04, "cian", "y", 14)
    o.cil((.3, .22, 1.08), .07, .2, "grafito", "y", 8)


# -- aeronaves ------------------------------------------------------------------------------------------

def caza(o, juego="caza", hueso="hull"):
    """Caza embarcado: delta con dos derivas inclinadas; dos metros y medio de largo en unidades de taller. Nariz +Y."""
    o.en(juego, hueso)
    k = len(o.partes)
    S = [(1.35, .01, .3, .32), (1.0, .1, .23, .42), (.55, .19, .19, .5), (0, .27, .17, .46), (-.7, .27, .18, .42), (-1.05, .2, .2, .38)]
    o.loft([[V([0, y, a]), V([w * .8, y, a]), V([w, y, (a + b) / 2 - .02]), V([w * .5, y, b - .03]), V([0, y, b])] for y, w, a, b in S], "casco")
    o.malla([(.22, .5, .3), (1.0, -.52, .3), (1.0, -.78, .3), (.24, -.86, .3)], [(0, 3, 2, 1)], "casco2"); o.malla([(.22, .5, .26), (1.0, -.52, .28), (1.0, -.78, .28), (.24, -.86, .26)], [(0, 1, 2, 3)], "panza")
    o.malla([(.2, -.8, .29), (.55, -1.12, .29), (.55, -1.28, .29), (.18, -1.1, .29)], [(0, 3, 2, 1), (0, 1, 2, 3)], "casco2")
    o.malla([(.24, -.5, .38), (.24, -1.02, .38), (.46, -1.14, .84), (.46, -.92, .84)], [(0, 1, 2, 3), (3, 2, 1, 0)], "jade")
    o.cil((.13, -1.08, .3), .09, .12, "grafito", "y", 8)
    espejar(o, k)
    o.torno((0, .62, .44), [(.01, .34), (.08, .2), (.1, 0), (.06, -.24), (.01, -.36)][::-1], "vidrio", "y", 8)
    for a, b in ((0, .8), (.2, -.35), (-.2, -.35)):
        o.caja((a, b, .09), (.04, .08, .18), "negro")


# -- submarino --------------------------------------------------------------------------------------------

class Huso:
    """Casco de submarino. perf: [(y, medio ancho, medio alto)]; cz: altura del eje; p: 1 redondo, menos de 1 más cuadrado."""

    def __init__(self, perf, cz, p=1.):
        self.perf, self.cz, self.p = perf, cz, p

    def med(self, y):
        Y_ = [-q[0] for q in self.perf]
        return [float(np.interp(-y, Y_, [q[k] for q in self.perf])) for k in (1, 2)]

    def piel(self, ang, y, d=0.):
        """Punto y normal de la banda derecha; ang en grados desde el lomo."""
        a, (w, h) = math.radians(ang), self.med(y)
        f = lambda t: V([w * math.copysign(abs(math.sin(t)) ** self.p, math.sin(t)), y, self.cz + h * math.copysign(abs(math.cos(t)) ** self.p, math.cos(t))])
        t = f(a + .02) - f(a - .02)
        n = unir(V([-t[2], 0, t[0]]))
        n = -n if n @ V([math.sin(a), 0, math.cos(a)]) < 0 else n
        return f(a) + n * d, n

    def parche(self, o, y0, y1, a0, a1, m, d=.03, ny=2, na=3):
        """Chapa pegada al casco: de y0 a y1 y de a0 a a1 grados."""
        ys, an = np.linspace(y0, y1, ny + 1), np.linspace(a0, a1, na + 1)
        G, B = ([[self.piel(a, y, e)[0] for a in an] for y in ys] for e in (d, -.02))
        o.loft([r[::-1] for r in G], m, tapas=False)
        vuelta = lambda Q: [Q[0][i] for i in range(na + 1)] + [Q[j][na] for j in range(1, ny + 1)] + [Q[ny][i] for i in range(na - 1, -1, -1)] + [Q[j][0] for j in range(ny - 1, 0, -1)]
        k = 2 * (na + ny)
        o.malla([*vuelta(G), *vuelta(B)], [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m)
