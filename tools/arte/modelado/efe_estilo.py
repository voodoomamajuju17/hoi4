"""Marina y aviación del EFE, el Imperio Verde: bioacero camuflado, cantos de bronce, laurel. Buques lanzamisiles con el mástil en
aleta del destructor (frente tendido, espalda a plomo) sobre una base escalonada: es el rasgo de familia de toda la flota."""
from naval import *
from aereo import *

MATS = {
    "casco": dict(c=(72, 89, 63), c2=(45, 57, 45), cm=.2, cu=.5, cb=.012, r=.52, me=.1, g=.45, s=.8, ba=0., pan=.62, pl=.42, fi=(134, 142, 118)),
    "casco2": dict(c=(50, 63, 53), r=.52, me=.15, g=.4, s=.7, ba=0., pan=.62, pl=.42, fi=(118, 126, 110)),
    "escama": dict(c=(82, 98, 69), c2=(54, 70, 52), cm=.2, cu=.5, cb=.012, r=.5, me=.1, g=.6, s=.9, ba=0., pan=.62, pl=.3, fi=(150, 150, 120)),
    "jade": dict(c=(34, 84, 60), r=.45, me=.1, g=.6, s=.9, ba=0., pan=.62, pl=.42, fi=(138, 150, 128)),
    "jade_o": dict(c=(32, 52, 42), r=.5, me=.1, g=.5, s=.8, ba=0., pan=.62, pl=.42, fi=(108, 122, 106)),
    "oro": dict(c=(158, 114, 54), r=.4, me=.75, g=.3, s=.8, ba=0., fi=(220, 184, 112)),
    "cubierta": dict(c=(70, 71, 63), r=.85, g=.3, s=.9, ba=0., pan=1.1, pl=.5, fi=(104, 104, 92)),
    "vuelo": dict(c=(48, 52, 48), r=.9, g=.25, s=.9, ba=0., pan=1.1, pl=.5, fi=(82, 86, 80)),
    "panza": dict(c=(128, 136, 122), r=.55, me=.1, g=.4, s=.8, ba=0., pan=.62, pl=.35, fi=(160, 164, 150)),
    "fondo": dict(c=(86, 50, 34), r=.65, g=.25, s=1., ba=0.),
    "acero": dict(c=(112, 114, 106), r=.42, me=.5, g=.4, s=.8, ba=0.),
    "grafito": dict(c=(40, 43, 42), r=.5, me=.5, g=.4, s=.6, ba=0.),
    "tubo": dict(c=(104, 112, 86), r=.55, me=.05, g=.5, s=1., ba=0., fi=(150, 150, 124)),
    "tapa": dict(c=(150, 132, 92), r=.6, g=.4, s=.9, ba=0.), "misil": dict(c=(186, 182, 162), r=.45, g=.2, s=.5, ba=0.),
    "llama": dict(c=(255, 188, 92), r=.3, g=0., s=0., ba=0.),
    "antena": dict(c=(28, 34, 34), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3),
    "linea": dict(c=(210, 206, 186), r=.6, g=0., s=.8, ba=0.), "ambar": dict(c=(204, 142, 52), r=.6, g=0., s=.8, ba=0., pin=True),
    "laurel": dict(c=(206, 162, 76), r=.45, me=.3, g=0., s=.5, ba=0., pin=True), "bandera": dict(c=(24, 66, 48), r=.7, g=0., s=.5, ba=0.),
    "rojo": dict(c=(150, 44, 32), r=.5, g=.2, s=.6, ba=0.), "naranja": dict(c=(198, 92, 38), r=.6, g=.2, s=.6, ba=0.),
    "luz": dict(c=(255, 206, 128), r=.2, g=0., s=0., ba=0.),
    "vidrio": dict(c=(22, 32, 34), r=.1, me=.4, g=0., s=.1, ba=0.), "negro": dict(c=(13, 15, 14), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True


# -- casco -------------------------------------------------------------------------------------------

def escamas(o, casco, ys, u0, u1, sesgo=.5, m=("escama", "casco"), e=.08, junta=.03, salto=()):
    """Placas de bioacero solapadas sobre el costado: rombos echados hacia popa, cada una un poco más salida atrás."""
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        if i in salto:
            continue
        o.chapa([casco.lado(b + sesgo, u0), casco.lado(a + sesgo, u0), casco.lado(a - sesgo, u1), casco.lado(b - sesgo, u1)], m[i % len(m)], e=e * (1 + .35 * (i % 2)), junta=junta, ch=.03)


def modelar(o, casco, **k):
    """Casco del EFE: cubierta con canto fino de bronce y la arista marcada."""
    casco.modelar(o, "casco", "casco2", "casco", borde="casco2", **k)
    casco.filete(o, 2, .045, "oro"); casco.filete(o, 1, .03, "oro")


def laurel(o, p, a, b, R, hojas=9):
    """Corona pintada, chata: dos ramas de hojas dobles abiertas arriba."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    q = lambda r, t: p + a * r * math.cos(t) + b * r * math.sin(t) + n * .02
    for s in (1, -1):
        for i in range(hojas):
            t = math.radians(-90 + s * (12 + i * 138 / (hojas - 1)))
            d = s * math.radians(24)
            for r1 in (1.3, .74):
                L = [q(R, t - d * .1), q(R * (1 + r1) / 2 + R * .09, t + d * .42), q(R * r1, t + d), q(R * (1 + r1) / 2 - R * .09, t + d * .42 + d * .25)]
                L = L if (np.cross(L[1] - L[0], L[2] - L[0]) @ n) > 0 else L[::-1]
                o.malla(L, [(0, 1, 2, 3)], "laurel")
        o.malla([q(R * k, math.radians(-90 + s * g)) for g in (4, 60, 118, 150) for k in (.97, 1.03)],
                [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[::-s] for i in range(3)], "laurel")


def laurel_banda(o, casco, y, u, R):
    """El laurel del imperio en la amura (simétrico: puede ir en el juego espejado)."""
    p, n, a, b = casco.marco(y, u)
    laurel(o, p, a, b, R)


def ribete(o, pts, r=.028, m="oro", cerrado=False):
    pts = [V(p, dtype=float) for p in pts]
    o.tubo([*pts, pts[0]] if cerrado else pts, r, m, 4)


# -- superestructura -----------------------------------------------------------------------------------

def ovalo(w, L, y=0., n=6, p=.72):
    """Planta ovalada de 2n lados; aristas 0..n-2 babor de proa a popa, n-1 popa, 2n-1 proa."""
    A = [math.radians(90 - (k + .5) * 180 / n) for k in range(n)]
    s = lambda v: math.copysign(abs(v) ** p, v)
    return sim([(w * s(math.cos(a)), y + L * s(math.sin(a))) for a in A])


class Prisma(Bloque):
    """Bloque con la planta de arriba dada, en vez de inclinación."""

    def __init__(self, o, B, T, z0, z1, m="casco", techo=None):
        B, T = V(B, dtype=float), V(T, dtype=float)
        n = len(B)
        self.o, self.n, self.z0, self.z1 = o, n, z0, z1
        self.b, self.t = np.column_stack([B, np.full(n, z0)]), np.column_stack([T, np.full(n, z1)])
        o.malla([*self.b, *self.t], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
        o.malla(self.t, [tuple(range(n))], techo or m)


def cornisa(b, r=.03, m="oro", z=.0):
    """Canto de bronce alrededor del techo de un bloque."""
    ribete(b.o, b.t + [0, 0, z], r, m, True)


def cara(b, i, u, v, w, h):
    """Antena plana rectangular con marco."""
    b.placa(i, u, v, w * 1.12, h * 1.1, "casco2", e=.06, corte=min(w, h) * .14)
    b.placa(i, u, v, w, h, "antena", e=.09, corte=min(w, h) * .12)


def aleta(o, y, z, L, w, h, k=.24, kx=.34, cruces=True, bandas=(.36, .42, .74, .79), antenas=True):
    """Mástil en aleta: frente tendido y espalda a plomo. L largo y w media manga abajo; k y kx, cuánto queda arriba. Devuelve la punta."""
    P = V(sim([(w * .22, L), (w * .8, L * .62), (w, L * .2), (w * .7, 0)]))
    def pl(t, f=1.):
        a, c = 1 + (kx - 1) * t, 1 + (k - 1) * t
        q = P * [a, c]
        m = q.mean(0)
        return (m + (q - m) * f) + [0, y - L * .42]
    T = [0, *bandas, 1]
    B = []
    for j, (a, c) in enumerate(zip(T, T[1:])):
        f = 1.05 if j % 2 else 1.
        B.append(Prisma(o, pl(a, f), pl(c, f), z + h * a, z + h * c, "antena" if j % 2 else "casco", "casco2"))
    n = len(P)
    for i in (0, 3, 4, 7):                                      # nervios de bronce: los dos de proa y los dos de popa
        ribete(o, [[*pl(t, 1.03)[i], z + h * t] for t in (0, .5, 1)], w * .035)
    if antenas:
        for i in (1, n - 3):
            b = B[0]
            cara(b, i, .5, .55, b.ancho(i) * .8, h * .17)
        for i in (0, n - 2):
            b = B[0]
            cara(b, i, .5, .55, b.ancho(i) * .62, h * .15)
            B[2].placa(i, .5, .5, B[2].ancho(i) * .5, h * .12, "antena", e=.05)
        B[0].placa(3, .5, .35, w * .7, h * .16, "grafito", e=.04)
        for v in (.3, .6):
            B[2].placa(3, .5, v, w * .4, h * .04, "luz", e=.03)
    if cruces:
        for t, e in ((.58, 1.), (.88, .7)):
            q = pl(t)
            yy, zz, x0 = float(q[:, 1].mean()), z + h * t, float(q[:, 0].max())
            for s in (1, -1):
                x1 = s * (x0 + w * .95 * e)
                o.malla([(s * x0 * .6, yy + w * .5 * e, zz), (x1, yy - w * .1 * e, zz + .03), (x1, yy - w * .35 * e, zz + .03), (s * x0 * .6, yy - w * .55 * e, zz),
                         (s * x0 * .6, yy + w * .5 * e, zz + .09), (x1, yy - w * .1 * e, zz + .09), (x1, yy - w * .35 * e, zz + .09), (s * x0 * .6, yy - w * .55 * e, zz + .09)],
                        [q_[::s] for q_ in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))], "casco2")
                domo(o, x1 * .96, yy - w * .2 * e, zz + .09, .1 * e + .03, "tapa")
    q = pl(1.)
    return V([0, float(q[:, 1].mean()), z + h])


def base(o, y, z, w, L, tramos, vent=()):
    """Base escalonada: óvalos cada vez más chicos con canto de bronce. tramos: [(alto, encoge)]; vent: tramos con puente."""
    out = []
    for k, (h, f) in enumerate(tramos):
        b = Bloque(o, ovalo(w, L, y), z, z + h, .22 if k not in vent else -.06, "casco" if k % 2 == 0 else "escama", "cubierta")
        cornisa(b, .032)
        if k in vent:
            b.ventanas([11, 0, 1, 2, 8, 9, 10], .62, h * .36, .3)
        out.append(b)
        z += h
        w, L = w * f, L * f
        y -= L * .04
    return out


def salida(o, x, y, z, w, L, h, incl=.25):
    """Escape de turbinas: caja facetada volcada a popa con rejas arriba."""
    a = Bloque(o, sim([(w * .6, y + L), (w, y + L * .5), (w, y - L * .7), (w * .7, y - L)]) + V([x, 0]), z, z + h, incl, "casco", "grafito")
    cornisa(a, .025)
    for i in (1, 5):
        a.rejilla(i, .5, .5, a.ancho(i) * .7, h * .5, 4)
    t = a.t[:, :2]
    c, d = t.mean(0), (t.max(0) - t.min(0))
    for k in range(5):
        o.caja((c[0], c[1] + d[1] * .72 * ((k + .5) / 5 - .5), z + h + .03), (d[0] * .7, d[1] * .06, .1), "acero")
    return a


# -- misiles -------------------------------------------------------------------------------------------

def misil(o, L=2.2, r=.17, aletas=True, adentro=False):
    """Misil con la llama puesta; origen en el centro, nariz +Y. Vive escondido en el tubo hasta que sale.
    adentro: la llama se guarda dentro del misil (los colgados de un avión se ven en reposo) y la saca Salva(adentro=.8 * L)."""
    o.en("misil", "misil")
    o.torno((0, 0, 0), [(r * .5, -L * .5), (r * .8, -L * .48), (r, -L * .42), (r, L * .22), (r * .82, L * .36), (r * .45, L * .46), (.01, L * .5)][::1], "misil", "y", 10)
    o.cil((0, L * .16, 0), r * 1.04, L * .04, "naranja", "y", 10); o.cil((0, -L * .3, 0), r * 1.04, L * .03, "grafito", "y", 10)
    for g in (45, 135, 225, 315) if aletas else ():
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
        q = [V([c * a, b, s * a]) for a, b in ((r * .9, -L * .24), (r * 2.3, -L * .38), (r * 2.3, -L * .46), (r * .9, -L * .46))]
        o.malla(q, [(0, 1, 2, 3), (3, 2, 1, 0)], "casco2")
    o.en("llama", "llama")
    d, q = (L * .8, .72) if adentro else (0, 1.)
    o.torno((0, d, 0), [(.02, -L * 1.25), (r * .7 * q, -L * .85), (r * 1.05 * q, -L * .62), (r * .6 * q, -L * .5)], "llama", "y", 8)


class Salva:
    """Misiles que salen de verdad en la animación de ataque: se abre la tapa, el misil sube, se vuelca hacia proa y se pierde de vista.

    lista: [(nombre, punto de reposo, inclinación de salida, rumbo, cuadro, bisagra, eje, grados)]. Sin bisagra (None) no hay tapa.
    fijo: el misil se ve colgado en reposo (aviones); si no, en reposo está escondido y achicado."""

    def __init__(self, lista, e=1., rumbo_final=8., vuelo=34, v0=.35, v1=3.4, caida=0., fijo=False, padre="hull", giro=(6, 22), adentro=0., abre=(9, 6)):
        self.__dict__.update(lista=lista, e=e, fin=rumbo_final, vuelo=vuelo, v0=v0, v1=v1, caida=caida, fijo=fijo, padre=padre, giro=giro, adentro=adentro, abre=abre)

    def colocar(self, o):
        M = [(mat(rot("z", it[3]) @ rot("x", it[2]) * self.e, it[1]), suf(it[0])) for it in self.lista]
        o.copias["misil"], o.copias["llama"] = M, M
        o.libres = {"misil", "llama"}

    def tapa(self, k):
        """Función de copia para la tapa k (o la que no se abre, si k no está)."""
        return (lambda h: f"tapa_{k}") if any(it[0] == k and it[5] is not None for it in self.lista) else (lambda h: "hull")

    def huesos(self, H, bocas=None):
        for it in self.lista:
            n, p = it[0], tuple(it[1])
            H[f"misil_{n}"] = (self.padre, p)
            H[f"llama_{n}"] = (f"misil_{n}", p)
            if it[5] is not None:
                H[f"tapa_{n}"] = (self.padre, tuple(it[5]))
            H[f"muzzle_misil_{n}"] = (self.padre, tuple(it[5] if it[5] is not None else p))

    def disparos(self):
        return tuple((it[4], f"muzzle_misil_{it[0]}") for it in self.lista)

    def pose(self, p, a, f):
        for n, q, inc, rum, f0, bis, eje, gr in self.lista:
            t = f - f0
            Rz = rot("z", rum)
            vivo = a == "attack" and 0 <= t < self.vuelo
            x, y, inc1 = 0., 0., inc
            if vivo:
                for j in range(t):                              # se integra cuadro a cuadro: acelera y se vuelca
                    u = min(1, max(0, (j - self.giro[0]) / (self.giro[1] - self.giro[0])))
                    inc1 = inc + (self.fin - inc) * (u * u * (3 - 2 * u))
                    v = self.v0 + (self.v1 - self.v0) * min(1, j / self.vuelo) ** 1.4
                    if self.caida and j < 7:
                        v, y = v * .4, y - self.caida * (1 - abs(j - 3) / 4) / 4
                    x, y = x + v * math.cos(math.radians(inc1)), y + v * math.sin(math.radians(inc1))
            d = Rz @ V([0, x, y])
            r = Rz @ rot("x", inc1 - inc) @ Rz.T
            if vivo:
                s = 1. if t < self.vuelo - 2 else .02
            elif self.fijo:
                s = min(1., max(.02, (t - self.vuelo - 6) / 8)) if a == "attack" and t >= self.vuelo else 1.
            else:
                s = .02
            p[f"misil_{n}"] = (r, tuple(d), s)
            prende = vivo and (not self.caida or t > 6)
            if self.adentro:
                p[f"llama_{n}"] = (np.eye(3), tuple(Rz @ rot("x", inc) @ V([0, -self.adentro * self.e if prende else 0., 0])))
            else:
                p[f"llama_{n}"] = (np.eye(3), (0, 0, 0), 1. if prende else .02)
            if bis is not None:
                k = 0.
                if a == "attack":
                    k = min(1, max(0, (t + self.abre[0]) / self.abre[1])) if t < 8 else max(0, 1 - (t - 14) / 9) if t > 14 else 1.
                    k = k * k * (3 - 2 * k)
                p[f"tapa_{n}"] = (rot(eje, gr * k), (0, 0, 0))


def contenedores(o, r=.42, L=4.4, inc=11.):
    """Par de tubos lanzadores inclinados, como los de los viejos cruceros misileros; origen en la cubierta, boca hacia +Y."""
    o.en("tubos", "hull")
    zc = r + .34 + L * .5 * math.sin(math.radians(inc)) * .7
    R = rot("x", inc)
    for x in (-r * 1.06, r * 1.06):
        o.cil((x, 0, 0), r, L, "tubo", "y", 12, r=R, t=(0, 0, zc), b=.03)
        for y in (-.42, -.14, .14, .42):
            o.cil((x, L * y, 0), r * 1.09, .1, "casco2", "y", 12, r=R, t=(0, 0, zc))
        o.cil((x, L * .485, 0), r * 1.13, .14, "oro", "y", 12, r=R, t=(0, 0, zc)); o.cil((x, L * .502, 0), r * .9, .03, "negro", "y", 12, r=R, t=(0, 0, zc))
        o.cil((x, -L * .5, 0), r * .7, .16, "grafito", "y", 10, r=R, t=(0, 0, zc))
    for y in (-.32, .3):
        z = zc + L * y * math.sin(math.radians(inc)) - r * .5
        o.caja((0, L * y, z / 2), (r * 4.1, .3, z), "casco2")
    o.caja((0, 0, .05), (r * 4.3, L * .86, .1), "cubierta")
    o.en("tapita", "tapa")
    boca = R @ V([0, L * .5 + .05, 0]) + [0, 0, zc]
    o.torno((0, 0, 0), [(r * 1.0, -.05), (r * 1.0, .03), (r * .7, .1), (.01, .13)], "tapa", "y", 12, r=R, t=boca)
    return zc, boca


def escotilla(o, w=.86, l=1.15):
    """Tapa grande de lanzador vertical pesado: bisagra a un costado. Origen en el centro, al ras de la cubierta."""
    o.en("marco", "hull")
    o.caja((0, 0, .03), (w * 1.18, l * 1.14, .1), "acero"); o.caja((0, 0, .075), (w, l, .02), "negro")
    o.en("escotilla", "tapa")
    o.caja((0, 0, .13), (w * .98, l * .98, .1), "tapa", b=.04)
    o.caja((0, 0, .19), (w * .5, l * .56, .03), "casco2", b=.02); o.caja((-w * .5, 0, .13), (.08, l * .5, .12), "grafito")


# -- artillería ------------------------------------------------------------------------------------------

def torre_caparazon(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.4, r=.12, a=1.3):
    """Torre baja en caparazón de placas, con canto de bronce; origen en el centro del anillo, frente +Y."""
    o.en(juego, hueso)
    o.cil((0, 0, .03), a * 1.0, .28, "grafito", "z", 22); o.cil((0, 0, .12), a * 1.07, .07, "oro", "z", 22)
    f = lambda k, y=0.: ovalo(a * 1.12 * k, a * 1.5 * k, -a * .18 + y, p=.8)
    z0, h = .16, a * .74
    b = [Prisma(o, f(.94), f(1.), z0, z0 + h * .3, "casco2"), Prisma(o, f(1.), f(.9, -a * .03), z0 + h * .3, z0 + h * .62, "escama"), Prisma(o, f(.9, -a * .03), f(.55, -a * .1), z0 + h * .62, z0 + h, "casco", "escama")]
    ribete(o, b[0].t, .02, "oro", True)
    for i in (1, 2, 3, 7, 8, 9):
        b[1].placa(i, .5, .5, b[1].ancho(i) * .82, h * .26, "casco", e=.05); b[2].placa(i, .5, .5, b[2].ancho(i) * .56, h * .3, "escama", e=.05)
    z = z0 + h
    o.caja((-a * .2, -a * .45, z + .06), (a * .34, a * .4, .14), "casco2", b=.03); o.caja((-a * .2, -a * .24, z + .08), (a * .24, .03, .08), "vidrio")
    o.cil((a * .26, -a * .2, z + .04), a * .13, .1, "grafito", "z", 10)
    o.en(juego, hc)
    zc = z0 + a * .3
    w = a * (1.0 if n > 1 else .5)
    o.caja((0, a * 1.2, zc), (w, a * .5, a * .44), "grafito", b=.06)
    for i in range(n):
        canon_riel(o, (i - (n - 1) / 2) * w * .62, a * 1.35, zc, L, r)
    return zc


def tiltrotor(o, x, y, z, giro=0., e=1.):
    """Convertiplano estacionado, con las palas plegadas a popa."""
    o.mover(mat(rot("z", giro) * e, (x, y, z)))
    k = len(o.partes)
    S = [(1.1, .04, .24, .3), (.8, .2, .12, .5), (.2, .27, .08, .66), (-.5, .25, .1, .64), (-1.2, .1, .34, .56), (-1.6, .05, .42, .54)]
    o.loft([[V([0, yy, a]), V([w * .8, yy, a + (b - a) * .15]), V([w, yy, (a + b) / 2]), V([w * .7, yy, b - (b - a) * .12]), V([0, yy, b])] for yy, w, a, b in S], "casco")
    o.caja((.62, -.1, .68), (1.0, .4, .07), "casco2"); o.cil((1.12, -.05, .66), .13, .75, "casco", "y", 8, r2=.1)
    for g in (-7, 0, 7):
        o.caja((1.12 + g * .012, -.85, .66 + abs(g) * .006), (.05, 1.1, .02), "grafito")
    o.malla([(.05, -1.35, .5), (.05, -1.65, .5), (.5, -1.75, .95), (.5, -1.55, .95)], [(0, 1, 2, 3), (3, 2, 1, 0)], "jade")
    espejar(o, k)
    o.caja((0, .72, .44), (.26, .4, .16), "vidrio", b=.05, afina=(.7, .7))
    for a, b in ((0, .7), (.22, -.4), (-.22, -.4)):
        o.caja((a, b, .06), (.05, .1, .14), "negro")
    o.volver()
