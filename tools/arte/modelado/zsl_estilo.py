"""Nueva Seleucia (2026-12-25, segunda vuelta: "están re caricaturas todas"): lo que comparten sus unidades de tierra.
La vara es el tanque medio que ya estaba en el mod: una máquina primero. Arena gastada en tres tonos, grafito en los herrajes, vidrio petróleo y un solo
panel violeta con el ancla de Seleuco. Nada de formas de animales, ribetes dorados ni contornos negros: la identidad va en la pintura, en los rótulos y en
el nombre. Nadie a la vista: las armas van en estaciones a distancia. Escala: 3 unidades por metro."""
from fac_estilo import *


def mate(c, c2=None, **k):
    return dict(c=c, r=.84, g=.28, s=.62, ba=.55, fi=(116, 108, 94)) | (dict(c2=c2, cm=.55, cu=.5, cb=.34) if c2 else {}) | k


MATS = BASE | {
    "arena": mate((176, 150, 108), (160, 135, 97)), "arena_c": mate((200, 173, 126), (188, 160, 115)), "arena_o": mate((134, 114, 86), (120, 102, 78)),
    "violeta": mate((92, 66, 98), (112, 82, 104), cm=1.1), "grafito": mate((54, 58, 59), r=.62, me=.35, fi=(116, 118, 118), g=.4), "negro2": mate((37, 38, 36), r=.72, me=.2, fi=(84, 84, 80), g=.3),
    "acero": mate((112, 116, 116), r=.42, me=.7, fi=(160, 162, 162), g=.4), "tubo": mate((56, 59, 61), r=.4, me=.6, fi=(128, 130, 132), g=.45, ba=0.), "piston": mate((178, 184, 186), r=.2, me=.9, g=0., s=.3, ba=0.),
    "goma": mate((40, 38, 36), r=.92, fi=(70, 66, 60), ba=1.), "oruga": mate((66, 63, 59), r=.6, me=.5, fi=(130, 126, 118), g=.6, ba=1., s=.9), "caja_m": mate((96, 92, 72)), "bronce": mate((150, 116, 66), r=.45, me=.7, g=.2, ba=0.),
    "vidrio": dict(c=(24, 50, 62), r=.14, me=.3, g=0., s=.25, ba=.1), "lente": dict(c=(22, 92, 104), r=.1, me=.4, g=0., s=.1, ba=0.), "ambar": dict(c=(226, 132, 44), r=.4, g=0., s=.2, ba=0.), "roja": dict(c=(168, 46, 36), r=.4, g=0., s=.2, ba=0.),
    "lona": mate((122, 112, 82), (106, 98, 72), r=.95, g=0., cm=1.2), "oro_p": pintura((204, 164, 88)), "rotulo": pintura((214, 198, 160)), "rotulo_o": pintura((62, 56, 48)), "hueco": dict(c=(16, 16, 16), r=.9, g=0., s=0., ba=0.),
    "cobre": mate((146, 92, 62), r=.4, me=.8, g=.2, ba=0.), "ceramica": mate((204, 200, 186), r=.5, g=.2),
}
FASES = {"idle": 96, "move": 24, "attack": 72}
ESTUDIO = True
VISTAS = {"tres_cuartos": ((-34, 52, 17), (0, .6, 2.4), 95), "arriba": ((-26, 34, 50), (0, 0, 2), 80), "costado": ((62, 6, 9), (0, -.5, 3), 95), "atras": ((36, -46, 20), (0, 0, 2.6), 90)}


def lado(l):
    return 1 if l == "D" else -1


# -- una cara plana y todo lo que se le atornilla ------------------------------------------------------------------

class Cara:
    """Plano con origen c, ejes ux (a lo ancho) y uy (a lo alto) y normal ux x uy. Las medidas van en el plano: u, v y la altura k."""

    remaches = True                                                  # la fortaleza los apaga: a su escala no se ven

    def __init__(s, o, c, ux, uy):
        s.o, s.c, s.ux = o, V(c, dtype=float), unir(ux); s.n = unir(np.cross(s.ux, V(uy, dtype=float))); s.uy = np.cross(s.n, s.ux); s.R = np.column_stack([s.ux, s.uy, s.n])

    @classmethod
    def entre(cls, o, a, b, c, d, k=0.):
        """Sobre el cuadrilátero a-b-c-d (antihorario visto de afuera), con el origen en el centro y ux de a hacia b."""
        a, b, c, d = (V(x, dtype=float) for x in (a, b, c, d))
        q = cls(o, (a + b + c + d) / 4, (b - a) + (c - d), (d - a) + (c - b)); q.c = q.c + q.n * k
        q.w, q.h = float(np.linalg.norm((b + c - a - d) / 2)), float(np.linalg.norm((d + c - a - b) / 2))
        return q

    def sobre(s, k):
        """La misma cara, k más afuera: para apoyar cosas sobre una chapa ya puesta."""
        return Cara(s.o, s.c + s.n * k, s.ux, s.uy)

    def __call__(s, u, v, k=0.):
        return s.c + s.ux * u + s.uy * v + s.n * k

    def q(s, u, v, g=.012):
        return lambda x, y, k=0.: s(u + x, v + y, g + k)

    def caja(s, u, v, a, b, e, m, k=0., ch=0., g=0, afina=(1, 1)):
        s.o.caja((0, 0, 0), (a, b, e), m, b=ch, r=s.R @ rot("z", g), t=s(u, v, k + e / 2), afina=afina)

    def cil(s, u, v, R, h, m, k=0., n=12, b=0., eje="z", r2=None):
        s.o.cil((0, 0, 0), R, h, m, eje, n, r2=r2, b=b, r=s.R, t=s(u, v, k + h / 2 if eje == "z" else k))

    def bul(s, P, k=0., r=.05):
        for u, v in P if s.remaches else ():
            s.o.bulon(s(u, v, k), s.n, "grafito", r, .035)

    def fila(s, u0, v0, u1, v1, n, k=0., r=.04):
        s.bul([(u0 + (u1 - u0) * i / max(1, n - 1), v0 + (v1 - v0) * i / max(1, n - 1)) for i in range(n)], k, r)

    def placa(s, u, v, a, b, m, e=.06, corte=0., k=0., ch=.025):
        placa(s.o, s(u, v, k), s.ux, s.uy, a, b, m, e=e, ch=ch, corte=corte)

    def panel(s, u, v, a, b, m="arena", corte=.16, e=.09, marco="grafito", bul=True):
        """Módulo de blindaje: marco fino, chapa y cuatro bulones."""
        if marco:
            s.placa(u, v, a + .1, b + .1, marco, .045, corte + .03)
        k = .035 if marco else 0
        s.placa(u, v, a, b, m, e, corte, k)
        if bul:
            d = max(.15, corte * .75); s.bul([(u + i * (a / 2 - d), v + j * (b / 2 - d)) for i in (1, -1) for j in (1, -1)], k + e)
        return k + e

    def sello(s, u, v, a, b, R, corte=.3):
        k = s.panel(u, v, a, b, "violeta", corte, .1); ancla(s.o, s.q(u, v, k + .01), R, "oro_p")

    def rejilla(s, u, v, a, b, n=6, m="arena_o", marco="grafito", vert=False):
        s.placa(u, v, a, b, marco, .07, .08); s.placa(u, v, a - .16, b - .16, "hueco", .012, 0, .07, .004)
        for i in range(n):
            d = ((i + .5) / n - .5) * ((a if vert else b) - .22); w = ((a if vert else b) - .22) / n * .56
            s.caja(u + d * vert, v + d * (not vert), w if vert else a - .2, b - .2 if vert else w, .07, m, .07, .015)

    def manija(s, u, v, L=.45, g=0, h=.14):
        d = s.ux * math.cos(math.radians(g)) + s.uy * math.sin(math.radians(g)); p = s(u, v)
        s.o.tubo([p - d * L / 2, p - d * L / 2 + s.n * h, p + d * L / 2 + s.n * h, p + d * L / 2], .032, "grafito", 5)

    def bisagra(s, u, v, L=.4, g=0):
        d = s.ux * math.cos(math.radians(g)) + s.uy * math.sin(math.radians(g)); p = s(u, v, .07); s.o.tubo([p - d * L / 2, p + d * L / 2], .07, "grafito", 7)

    def cierre(s, u, v, k=.12):
        s.placa(u, v, .34, .34, "negro2", .05, .06, k); s.caja(u, v, .3, .09, .07, "acero", k + .04, .015, 20)

    def puerta(s, u, v, a, b, m="arena_o", n=4, corte=.24):
        k = s.panel(u, v, a, b, m, corte, .09); w = a - .9
        for i in range(n):
            s.caja(u - w / 2 + w * (i + .5) / n, v - .02, min(.2, w / n * .42), b * .66, .05, "arena", k, .02)
        s.cierre(u - a / 2 + .28, v, k); s.cierre(u + a / 2 - .28, v, k)
        for d in (-1, 1):
            s.bisagra(u + d * a * .3, v - b / 2 - .05, .46)

    def ventana(s, u, v, a, b, corte=.18, marco="arena_c"):
        d = min(.3, b * .3); s.placa(u, v, a, b, marco, .12, corte); s.placa(u, v, a - d, b - d, "negro2", .02, corte * .7, .115, .008); s.placa(u, v, a - d * 1.35, b - d * 1.35, "vidrio", .02, corte * .6, .13, .008)
        s.bul([(u + i * (a / 2 - .1), v + j * b * .22) for i in (1, -1) for j in (1, -1)], .12, .035)

    def escotilla(s, u, v, R=.75, m="arena_c", vision=0):
        """Escotilla de ocho lados con bisagra, traba y, si `vision`, periscopios alrededor."""
        P = [(math.cos(t), math.sin(t)) for t in np.linspace(math.pi / 8, 2 * math.pi + math.pi / 8, 9)[:-1]]
        s.o.chapa([s(u + x * R * 1.16, v + y * R * 1.16) for x, y in P], "grafito", e=.07, junta=0, ch=.02); s.o.chapa([s(u + x * R, v + y * R, .06) for x, y in P], m, e=.12, junta=0, ch=.04)
        s.manija(u, v + R * .3, .4); s.bisagra(u - .28, v - R * 1.08, .3); s.bisagra(u + .28, v - R * 1.08, .3); s.cil(u, v - R * .25, .13, .05, "grafito", .17, 10)
        for i in range(vision):
            t = math.pi * (.5 + (i - (vision - 1) / 2) * .24); s.periscopio(u + math.cos(t) * R * 1.42, v + math.sin(t) * R * 1.42, math.degrees(t) - 90)

    def periscopio(s, u, v, g=0):
        s.caja(u, v, .42, .26, .2, "arena_o", 0, .04, g); f = s.R @ rot("z", g)
        s.o.caja((0, .125, .12), (.32, .03, .11), "lente", r=f, t=s(u, v))

    def tapa(s, u, v, R=.22, m="arena_o"):
        s.cil(u, v, R, .08, m, 0, 12, .02); s.cil(u, v, R * .4, .05, "grafito", .08, 6)

    def franja(s, u, v, a, b, m, k=0.):
        """Marca pintada, sin relieve."""
        s.o.malla([s(u - a / 2, v - b / 2, k + .01), s(u + a / 2, v - b / 2, k + .01), s(u + a / 2, v + b / 2, k + .01), s(u - a / 2, v + b / 2, k + .01)], [(0, 1, 2, 3)], m)

    def aviso(s, u, v, k=0., h=.2, L=.62):
        """Renglones de instrucciones de mantenimiento: de lejos se leen como letra chica."""
        for i in range(3):
            s.franja(u - L * .06 * i, v - i * h * .42, L * (1 - .12 * i), h * .17, "rotulo_o", k)


LETRAS = {"Σ": [(1, 1, 0, 1), (0, 1, .55, .5), (.55, .5, 0, 0), (0, 0, 1, 0)], "Λ": [(0, 0, .5, 1), (.5, 1, 1, 0)], "Α": [(0, 0, .5, 1), (.5, 1, 1, 0), (.22, .36, .78, .36)], "Ν": [(0, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 1)], "Ε": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (0, .5, .8, .5)],
          "Τ": [(0, 1, 1, 1), (.5, 1, .5, 0)], "Μ": [(0, 0, 0, 1), (0, 1, .5, .4), (.5, .4, 1, 1), (1, 1, 1, 0)], "Π": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0)], "Κ": [(0, 0, 0, 1), (0, .45, 1, 1), (.25, .6, 1, 0)], "Ι": [(.5, 0, .5, 1)], "Ο": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)],
          "0": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)], "1": [(.5, 0, .5, 1), (.2, .8, .5, 1)], "2": [(0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5), (0, .5, 0, 0), (0, 0, 1, 0)], "3": [(0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0), (.2, .5, 1, .5)], "4": [(0, 1, 0, .45), (0, .45, 1, .45), (1, 1, 1, 0)],
          "5": [(1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5), (1, .5, 1, 0), (1, 0, 0, 0)], "6": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, .5), (1, .5, 0, .5)], "7": [(0, 1, 1, 1), (1, 1, .4, 0)], "8": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0), (0, .5, 1, .5)], "9": [(0, 0, 1, 0), (1, 0, 1, 1), (1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5)], "-": [(.1, .5, .9, .5)], "/": [(.1, 0, .9, 1)], " ": []}


def rotulo(o, q, txt, h, m="rotulo", g=.16):
    """Letras de plantilla centradas en q: trazos rectos. Nunca en un juego espejado."""
    a, e = h * .62, h * g / 2; L = len(txt) * a * 1.45 - a * .45
    for i, c in enumerate(txt):
        x0 = -L / 2 + i * a * 1.45
        for n, (x1, y1, x2, y2) in enumerate(LETRAS[c]):
            p, r = V([x0 + x1 * a, (y1 - .5) * h]), V([x0 + x2 * a, (y2 - .5) * h]); d = (r - p) / np.linalg.norm(r - p); w = V([-d[1], d[0]]) * e; p, r = p - d * e, r + d * e
            poli(o, q, [tuple(p - w), tuple(r - w), tuple(r + w), tuple(p + w)], m, .001 * n)


# -- equipo --------------------------------------------------------------------------------------------------------

def lanzahumo(o, p, g, n=3, dos=True, e=1.):
    """Batería de botes de humo; p es la base y g hacia dónde mira (grados, 0 = adelante)."""
    o.mover(mat(rot("z", g) @ rot("x", 32) * e, p)); o.caja((0, -.12, 0), (n * .3 + .1, .16, .62 if dos else .34), "grafito", b=.03)
    for i in range(n):
        for z in ((-.15, .15) if dos else (0,)):
            x = (i - (n - 1) / 2) * .3; o.cil((x, .2, z), .115, .56, "arena_o", "y", 9, b=.02); o.cil((x, .485, z), .085, .02, "hueco", "y", 8)
    o.volver()


def faro(o, p, e=1., m="arena_o"):
    """Grupo de luces hacia +Y: caja con visera, un faro, el infrarrojo y el giro."""
    o.mover(mat(I3 * e, p)); o.caja((0, 0, 0), (1.0, .4, .42), "grafito", b=.05); o.caja((0, .1, .25), (1.06, .5, .06), m, b=.02)
    o.cil((-.26, .21, 0), .15, .04, "luz", "y", 10); o.cil((.1, .21, 0), .12, .04, "lente", "y", 10); o.caja((.38, .21, 0), (.14, .03, .22), "ambar"); o.volver()


def bidon(o, p, m="arena_o", g=0):
    o.mover(mat(rot("z", g), p)); o.caja((0, 0, .5), (.42, 1.0, 1.0), m, b=.07); [o.caja((s * .215, 0, .48), (.02, .7, .12), "arena") for s in (1, -1)]; o.tubo([(0, -.25, 1.0), (0, -.25, 1.1), (0, .15, 1.1), (0, .15, 1.0)], .035, "grafito", 5); o.cil((0, .34, 1.03), .09, .1, "grafito", "z", 8); o.volver()


def canasto(o, c, d, carga=True, m="grafito"):
    """Canasto de varillas con lonas y cajas adentro. c: centro de la base."""
    x, y, z = d; o.mover(mat(None, c))
    for h in (0, z * .5, z):
        o.tubo([(-x / 2, -y / 2, h), (x / 2, -y / 2, h), (x / 2, y / 2, h), (-x / 2, y / 2, h), (-x / 2, -y / 2, h)], .035, m, 4)
    for i in range(max(2, int(x / .7)) + 1):
        a = -x / 2 + x * i / max(2, int(x / .7)); [o.tubo([(a, s * y / 2, 0), (a, s * y / 2, z)], .028, m, 4) for s in (1, -1)]
    for i in range(1, max(2, int(y / .7))):
        a = -y / 2 + y * i / max(2, int(y / .7)); [o.tubo([(s * x / 2, a, 0), (s * x / 2, a, z)], .028, m, 4) for s in (1, -1)]
    o.caja((0, 0, .03), (x, y, .05), m)
    if carga:
        r = min(y * .36, z * .55); o.cil((-x * .06, 0, r + .05), r, x * .82, "lona", "x", 9, b=.06); [o.cil((k * x, 0, r + .05), r + .02, .09, "grafito", "x", 9) for k in (-.3, .18)]
        o.caja((x * .4, 0, z * .42), (x * .15, y * .7, z * .8), "arena_o", b=.05)
    o.volver()


def rollo(o, p, L, r=.24, eje="x"):
    """Lona arrollada con dos correas."""
    o.cil(p, r, L, "lona", eje, 9, b=.05)
    for k in (-.3, .3):
        q = V(p, dtype=float); q[0 if eje == "x" else 1] += k * L; o.cil(tuple(q), r + .02, .08, "grafito", eje, 9)


def herramientas(F, u, v, L=2.4):
    """Pala, barreta y cable de remolque contra una cara."""
    o = F.o
    o.tubo([F(u - L / 2, v, .09), F(u + L / 2 - .5, v, .09)], .04, "arena_o", 5); F.caja(u + L / 2 - .3, v, .5, .3, .05, "grafito", .05, .02)
    o.tubo([F(u - L / 2, v - .26, .08), F(u + L / 2, v - .26, .08)], .035, "acero", 5)
    for d in (-.3, .25):
        F.caja(u + d * L, v - .13, .09, .5, .13, "grafito", 0, .02)


def ancla_remolque(o, p, s=1):
    """Grillete de remolque hacia +Y."""
    o.caja(p, (.26, .3, .4), "grafito", b=.04); o.tubo([V(p) + V([-.13, .1, .12]), V(p) + V([-.13, .36, .1]), V(p) + V([0, .46, 0]), V(p) + V([.13, .36, .1]), V(p) + V([.13, .1, .12])], .05, "acero", 6)


def antena_l(o, p, h):
    o.cil(tuple(V(p) + V([0, 0, .14])), .11, .28, "grafito", "z", 8, r2=.07); o.tubo([V(p) + V([0, 0, .25]), V(p) + V([0, -.06 * h, h])], .022, "negro2", 4)


def visor(o, p, e=1., m="arena", dos=True):
    """Cabeza optrónica: caja con visera y dos ópticas hacia +Y."""
    o.mover(mat(I3 * e, p)); o.cil((0, 0, .08), .3, .16, "grafito", "z", 12); o.caja((0, 0, .5), (.95, .8, .68), m, b=.09); o.caja((0, .06, .88), (1.0, .94, .07), "arena_o", b=.02)
    o.caja((0, .41, .5), (.8, .03, .46), "negro2"); o.cil((-.18, .43, .52), .17, .05, "lente", "y", 12); o.cil((.2, .43, .58), .1, .05, "vidrio", "y", 10)
    if dos:
        o.cil((.2, .43, .38), .07, .05, "lente", "y", 8)
    o.volver()


def estacion(o, juego="arma", hueso="arma", L=3.6, r=.095, humo=True):
    """Estación de armas a distancia: aro, base facetada, horquilla, ametralladora pesada con su caja y la cabeza optrónica. Origen en el centro del aro; el caño, a z = 1.0."""
    o.en(juego, hueso)
    o.cil((0, 0, .1), .98, .2, "grafito", "z", 20, b=.04); o.cil((0, 0, .26), .8, .16, "negro2", "z", 18)
    k0 = len(o.partes); coraza(o, [(.85, .5, .56, .4, .3, .42, .62), (.3, .72, .8, .62, .3, .46, .74), (-.7, .72, .8, .62, .3, .46, .74), (-1.05, .52, .6, .46, .34, .46, .66)], "arena_o", ["arena", "arena", "arena_o"], ["arena", "arena_c", "arena"], e=.05, ch=.025, junta=.015); espejar(o, k0)
    for s in (1, -1):
        o.losa([(-.42, .6), (.36, .6), (.26, 1.22), (-.2, 1.22)], .27 * s - (.09 if s < 0 else 0), .27 * s + (.09 if s > 0 else 0), "arena_c", ch=.025); o.cil((s * .38, .03, 1.0), .16, .08, "grafito", "x", 10, b=.02)
    o.mover(mat(None, (0, 0, 1.0))); pesada(o, juego, hueso, L=L, r=r, caja=0); o.volver()
    o.caja((-.66, -.2, .98), (.5, .95, .62), "arena_o", b=.05); [o.caja((-.92, -.45 + .17 * i, .98), (.03, .08, .4), "grafito") for i in range(4)]; o.tubo([(-.45, -.1, 1.26), (-.3, -.08, 1.36), (-.05, -.1, 1.24)], .07, "grafito", 6)
    visor(o, (.72, .1, .72), .62)
    if humo:
        lanzahumo(o, (.82, -.62, .72), -58, 3, False, .8); lanzahumo(o, (-.82, -.62, .72), 58, 3, False, .8)


def llantas(o, EJES, RX, RR, RW):
    """Ruedas todo terreno iguales, una textura para todas."""
    ruedota(o, "rueda", "eje", RR, RW, llanta="arena_o", cubo="grafito", tacos=12, lados=20)
    o.copias["rueda"] = lugares(EJES, RX, RR)


def suspension(o, EJES, RX, RR, z=2.6, x0=1.6):
    """Doble trapecio y amortiguador, mitad derecha."""
    for y in EJES:
        for d in (-.75, .75):
            o.tubo([(x0, y + d, RR + .5), (RX - .5, y + d * .3, RR + .35)], .1, "grafito", 5); o.tubo([(x0, y + d, RR - .35), (RX - .5, y + d * .3, RR - .35)], .11, "grafito", 5)
        o.tubo([(x0 + .3, y, z + .8), (RX - .7, y, RR)], .15, "negro2", 7); o.tubo([(x0 + .65, y, z + .2), (RX - .7, y, RR)], .09, "piston", 7)


def barreros(o, EJES, RR, x0, x1, z0, m="grafito"):
    """Chapas barreras delante y detrás de cada rueda, mitad derecha; z0: donde cuelgan del casco."""
    for y in EJES:
        for d in (-1, 1):
            a, b = y + d * RR * .86, y + d * RR * 1.14
            lamina(o, [(x0, a, z0), (x1, a, z0), (x1, b, z0 - .82), (x0, b, z0 - .82)], (0, d, .5), m, e=.05, ch=.015)


def tubos(o, c, R, L, nx, nz, m="arena_o", paso=None, tapa="violeta"):
    """Cajón de lanzadores hacia +Y: marco, nx x nz bocas cuadradas con tapa. c: centro."""
    p = paso or R * 2.2; w, h = nx * p + .12, nz * p + .12
    o.caja(c, (w, L, h), m, b=.05); o.caja((c[0], c[1] + L * .5 + .02, c[2]), (w - .06, .06, h - .06), "grafito", b=.01)
    for i in range(nx):
        for k in range(nz):
            x, z = c[0] + (i - (nx - 1) / 2) * p, c[2] + (k - (nz - 1) / 2) * p; F = Cara(o, (x, c[1] + L * .5 + .05, z), -X, Z); F.placa(0, 0, p * .84, p * .84, tapa, .05, p * .12)
    for y in (-.3, .3):
        o.caja((c[0], c[1] + y * L, c[2]), (w + .07, .12, h + .07), "grafito", b=.02)


def lugares(EJES, RX, RR):
    return [(mat(None, (RX, y, RR)) if s > 0 else ESX @ mat(None, (RX, y, RR)), suf(f"{'D' if s > 0 else 'I'}{i}")) for i, y in enumerate(EJES) for s in (1, -1)]


def huesos_ruedas(H, EJES, RX, RR):
    for l in "DI":
        for i, y in enumerate(EJES):
            H[f"eje_{l}{i}"] = (None, (lado(l) * RX, y, RR))


def rodar(p, a, t, w, n, vuelta=120, salto=.05):
    for l in "DI":
        for i in range(n):
            p[f"eje_{l}{i}"] = (rot("x", -vuelta * t if a == "move" else 0), (0, 0, salto * math.sin(2 * w + i * 1.7 + (l == "I")) if a == "move" else 0))


def tren(o, OR, XO, y0=0.):
    """Tren de orugas completo: cadena, motriz, tensora y apoyos. Un carro por lado (D, I)."""
    LUG = {"D": mat(None, (XO, y0, 0)), "I": ESX @ mat(None, (XO, y0, 0))}
    OR.modelar(o, "oruga", "grafito")
    for n, P in LUG.items():
        OR.colocar(o, n, P)
    for g, s in (("f", 1), ("r", -1)):
        motriz(o, OR, f"motriz{g}", f"curva{g}", s * OR.recta / 2, OR.ancho / 2, "grafito", "arena_o", "arena_o"); o.copias[f"motriz{g}"] = [(P, suf(n)) for n, P in LUG.items()]
    o.en("apoyos", "carro"); n = max(3, int(round((OR.recta - .2) / (2 * OR.R * .92)))); r = OR.R - .16
    for y in np.linspace(-OR.recta / 2 + OR.R * 1.75, OR.recta / 2 - OR.R * 1.75, n):
        o.cil((OR.ancho * .24, y, .24 + r), r, OR.ancho * .36, "goma", "x", 18, b=.05); o.cil((OR.ancho * .24, y, .24 + r), r * .82, OR.ancho * .37, "arena_o", "x", 16, b=.03); o.cil((OR.ancho * .43, y, .24 + r), r * .34, .16, "grafito", "x", 10, b=.04)
        for k in range(6):
            t = math.pi / 3 * k; o.bulon((OR.ancho * .425, y + r * .58 * math.cos(t), .24 + r + r * .58 * math.sin(t)), (1, 0, 0), "grafito", .06, .04)
    o.caja((-.1, 0, OR.zc), (OR.ancho * .34, OR.recta + .3, OR.R * .8), "negro2", b=.08)
    o.copias["apoyos"] = [(P, suf(n)) for n, P in LUG.items()]
    return LUG


def huesos_tren(H, OR, XO, y0=0.):
    for n, P in {"D": mat(None, (XO, y0, 0)), "I": ESX @ mat(None, (XO, y0, 0))}.items():
        OR.huesos(H, n, P)


def pose_tren(p, OR, a, t):
    for n in "DI":
        OR.pose(p, n, t if a == "move" else .5, 0 if n == "D" else 1.3, 2 if a == "move" else 0, .3 if a == "move" else 0)
        if a != "move":
            p[f"carro_{n}"] = (I3, (0, 0, 0))


def rafaga(f, tiros, k=.16):
    """Traqueteo del arma en los cuadros en que tira."""
    return -k * max((golpe(f, c, .8, 2.4) for c in tiros), default=0)


# -- patas -----------------------------------------------------------------------------------------------------------

def paso(t, fase, zancada, alto, apoyo=.6):
    """Pie de una pata que camina en el lugar: (adelanto, altura) en el momento t del bucle."""
    u = (t + fase) % 1
    if u < apoyo:
        return zancada * (.5 - u / apoyo), 0.
    k = (u - apoyo) / (1 - apoyo)
    return zancada * (-.5 + k * k * (3 - 2 * k)), alto * math.sin(math.pi * k)


def doblar(cad, rod, pie, dy=0., dz=0., codo=1, piv=(0, 0), ang=0., tras=(0, 0)):
    """Ángulos (grados, eje x) de cadera y rodilla que llevan el pie (dy, dz) lejos de su reposo, con el cuerpo girado `ang` alrededor de `piv` y corrido `tras`.
    Los puntos son (y, z); codo: +1 si la rodilla apunta hacia atrás del muslo, -1 al revés."""
    cad, rod, pie, piv = (V(q, dtype=float) for q in (cad, rod, pie, piv))
    A, B = np.linalg.norm(rod - cad), np.linalg.norm(pie - rod); a0, b0 = math.atan2(*(rod - cad)[::-1]), math.atan2(*(pie - rod)[::-1])
    k = math.radians(ang); cad = piv + V([[math.cos(k), -math.sin(k)], [math.sin(k), math.cos(k)]]) @ (cad - piv) + V(tras)
    q = pie + V([dy, dz]) - cad; D = min(np.linalg.norm(q), .999 * (A + B)); D = max(D, abs(A - B) * 1.01 + 1e-6)
    g = math.atan2(q[1], q[0]); c = math.acos(max(-1, min(1, (A * A + D * D - B * B) / (2 * A * D))))
    g1 = g + codo * c; r2 = cad + A * V([math.cos(g1), math.sin(g1)]); e = cad + q / max(1e-9, np.linalg.norm(q)) * D
    a1, b1 = g1, math.atan2(*(e - r2)[::-1])
    n = lambda x: (math.degrees(x) + 180) % 360 - 180
    return n(a1 - a0 - k), n((b1 - b0) - (a1 - a0))
