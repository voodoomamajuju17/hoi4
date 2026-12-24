"""Marina de la HSN, la Nación de Mercado de Alta Mar: cargueros blindados para mar abierto. Proa alta y lanzada, cubierta de trabajo
hundida, petróleo oscuro con flejes de bronce (como el Kraken), puente color crema y teca en el castillo. El rasgo de familia es el mástil en
tridente: dos postes de carga y una torre al medio, como en su bandera. Los misiles viajan en contenedores iguales a los de la carga."""
from naval import *
from aereo import *
from asc_destructor import lancha
from asc_estilo import blindaje, celosia, panelear, raya
from efe_estilo import Prisma, Salva, cara, cornisa, misil, ribete, tiltrotor

MATS = {
    "casco": dict(c=(34, 74, 84), c2=(28, 60, 70), cm=.3, cu=.5, cb=.08, r=.5, me=.15, g=.8, s=1.05, ba=0., pan=.62, pl=.45, fi=(120, 142, 144)),
    "casco2": dict(c=(24, 48, 58), r=.5, me=.2, g=.7, s=1., ba=0., pan=.62, pl=.45, fi=(98, 116, 120)),
    "crema": dict(c=(186, 176, 152), r=.55, me=0., g=.7, s=1.15, ba=0., pan=.62, pl=.45, fi=(120, 112, 96)),
    "jade": dict(c=(38, 88, 94), r=.48, me=.15, g=.7, s=1., ba=0., pan=.62, pl=.42, fi=(128, 150, 150)),
    "jade_o": dict(c=(20, 38, 46), r=.5, me=.2, g=.6, s=.9, ba=0., pan=.62, pl=.42, fi=(84, 100, 104)),
    "oro": dict(c=(160, 116, 56), r=.4, me=.8, g=.4, s=1., ba=0., fi=(220, 180, 108)),
    "teca": dict(c=(122, 98, 68), c2=(104, 82, 58), cm=.8, cu=.5, cb=.2, r=.85, g=.3, s=1., ba=0., pan=.24, pl=.5, fi=(150, 126, 92)),
    "cubierta": dict(c=(70, 74, 74), r=.85, g=.4, s=1.1, ba=0., pan=1.1, pl=.5, fi=(108, 112, 110)),
    "vuelo": dict(c=(48, 54, 56), r=.9, g=.3, s=1., ba=0., pan=1.1, pl=.5, fi=(84, 90, 90)),
    "panza": dict(c=(176, 172, 158), r=.55, me=.05, g=.4, s=.9, ba=0., pan=.62, pl=.35, fi=(196, 192, 178)),
    "fondo": dict(c=(128, 42, 32), r=.65, g=.3, s=1.1, ba=0.),
    "acero": dict(c=(112, 116, 116), r=.42, me=.5, g=.5, s=.9, ba=0.), "tubo": dict(c=(52, 58, 62), r=.36, me=.65, g=.4, s=.7, ba=0.),
    "grafito": dict(c=(38, 42, 45), r=.5, me=.5, g=.4, s=.7, ba=0.), "ocre": dict(c=(196, 142, 48), r=.55, g=.7, s=1., ba=0., fi=(120, 100, 70)),
    "tapa": dict(c=(186, 180, 160), r=.55, g=.4, s=.9, ba=0.), "misil": dict(c=(206, 204, 192), r=.45, g=.2, s=.5, ba=0.),
    "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.), "antena": dict(c=(24, 32, 36), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3),
    "linea": dict(c=(214, 208, 190), r=.6, g=0., s=.8, ba=0.), "marca": dict(c=(216, 210, 192), r=.6, g=0., s=.8, ba=0., pin=True),
    "ambar": dict(c=(208, 150, 50), r=.6, g=0., s=.8, ba=0., pin=True), "sello": dict(c=(206, 158, 72), r=.45, me=.3, g=0., s=.6, ba=0., pin=True),
    "bandera": dict(c=(18, 34, 62), r=.7, g=0., s=.5, ba=0.), "rojo": dict(c=(150, 46, 36), r=.5, g=.4, s=.8, ba=0.),
    "naranja": dict(c=(202, 92, 38), r=.6, g=.3, s=.7, ba=0.), "luz": dict(c=(255, 208, 132), r=.2, g=0., s=0., ba=0.),
    "ojo": dict(c=(24, 34, 40), r=.1, me=.4, g=0., s=.1, ba=0.), "vidrio": dict(c=(20, 32, 38), r=.1, me=.4, g=0., s=.1, ba=0.),
    "negro": dict(c=(12, 14, 15), r=.8, g=0., s=0., ba=0.),
    "c_rojo": dict(c=(138, 58, 44), r=.6, g=.8, s=1.2, ba=0., pan=.12, pl=.35), "c_azul": dict(c=(46, 74, 108), r=.6, g=.8, s=1.2, ba=0., pan=.12, pl=.35),
    "c_ocre": dict(c=(162, 118, 52), r=.6, g=.8, s=1.2, ba=0., pan=.12, pl=.35), "c_crema": dict(c=(172, 164, 144), r=.6, g=.8, s=1.2, ba=0., pan=.12, pl=.35),
    "c_verde": dict(c=(44, 92, 88), r=.6, g=.8, s=1.2, ba=0., pan=.12, pl=.35),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True
CW, CL, CH, PX = .62, 2.7, .6, .7                # contenedor: ancho, largo, alto y paso
COLS = ["c_rojo", "c_verde", "c_azul", "c_crema", "c_ocre"]


# -- casco -------------------------------------------------------------------------------------------

def modelar(o, casco, teca=None, **k):
    """Obra muerta en petróleo con dos cintones de bronce. teca: (y0, y1) del castillo entablonado."""
    casco.modelar(o, "casco", "casco2", "casco", borde="casco2", faja="fondo", **k)
    casco.filete(o, 1, .05, "oro"); casco.filete(o, 2, .035, "oro")
    if teca:
        ys = [y for y in casco.y if teca[1] <= y <= teca[0]]
        o.loft([[casco.lado(y, 2) * [.86, 1, 1] + [0, 0, .025], V([0, casco.lado(y, 2)[1], casco.cubierta(y) + .025])] for y in ys], "teca", tapas=False)


def flejes(o, casco, ys, u0=.96, u1=2., w=.2, e=.07, m="oro"):
    """Zunchos de bronce remachados que abrazan el costado."""
    for y in ys:
        us = [u for u in (u0, 1., 1.5, u1) if u0 <= u <= u1]
        for a, b in zip(us, us[1:]):
            q = [casco.lado(y - w / 2, a), casco.lado(y + w / 2, a), casco.lado(y + w / 2, b), casco.lado(y - w / 2, b)]
            o.chapa(q, m, e=e, junta=0, ch=.015)
        for u in (1.12, 1.88):
            p, n, _, _ = casco.marco(y, u)
            o.bulon(p + n * e, n, "acero", w * .28, .04)


def emblema(o, p, a, b, R, g=.02, m="sello"):
    """Tridente y ancla de la bandera, pintados. p centro, a derecha, b arriba."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    q = lambda x, y, k=0: p + (a * x + b * y) * R + n * (g + .002 * k)
    c = lambda L, k=0: o.malla([q(x, y, k) for x, y in L], [tuple(range(len(L)))], m)
    c([(-.07, -.82), (.07, -.82), (.07, .62), (-.07, .62)])
    c([(-.46, .1), (.46, .1), (.46, .23), (-.46, .23)], 1)
    c([(-.19, .58), (.19, .58), (0, 1.05)], 1)
    for s in (1, -1):
        c([(s * .46 - .06, .2), (s * .46 + .06, .2), (s * .46 + .06, .56), (s * .46 - .06, .56)], 2)
        c([(s * .46 - .15, .52), (s * .46 + .15, .52), (s * .46, .9)], 3)
        L = [(0, -1.0), (s * .42, -.86), (s * .72, -.5), (s * .62, -.42), (s * .36, -.68), (0, -.8)]
        c(L if s > 0 else L[::-1], 2)
        L = [(s * .48, -.5), (s * .84, -.58), (s * .78, -.14)]
        c(L if s > 0 else L[::-1], 3)


def emblema_banda(o, casco, y, u, R):
    p, n, a, b = casco.marco(y, u)
    emblema(o, p, a, b, R)


def defensas(o, casco, ys, u=1.35, r=.17):
    """Defensas de caucho colgadas de la borda: están siempre por abarloarse a alguien."""
    for y in ys:
        p, n, a, b = casco.marco(y, u)
        o.tubo([p + n * r * .9 - b * .42, p + n * r * .9 + b * .42], r, "grafito", 8)
        o.tubo([p + n * r * .7 + b * .4, casco.lado(y, 2) + n * .03], .02, "acero", 3)


def ancla(o, casco, y, u=1.5):
    p, n, a, b = casco.marco(y, u)
    o.cil(tuple(p + n * .05), .2, .16, "acero", "x", 10); o.tubo([p + n * .14, p + n * .2 - b * .7], .06, "acero", 5)
    o.tubo([p + n * .2 - b * .5 - a * .3, p + n * .2 - b * .78, p + n * .2 - b * .5 + a * .3], .06, "acero", 5)


def bitas(o, casco, ys, f=.5):
    for y in ys:
        for s in (1, -1):
            for q in (-.14, .14):
                o.cil((s * (casco.en(y)[3] - f), casco.lado(y, 2)[1] + q, casco.cubierta(y) + .12), .07, .26, "grafito", "z", 7)


def grua(o, x, y, z, h, L, giro=0., inc=28., r=.3):
    """Grúa articulada de cubierta, estibada."""
    o.mover(mat(rot("z", giro), (x, y, z)))
    o.cil((0, 0, h / 2), r, h, "ocre", "z", 12); o.cil((0, 0, .1), r * 1.5, .2, "casco2", "z", 12); o.caja((r * 1.2, 0, h * .9), (r * 1.4, r * 2, r * 2.2), "crema", b=.04); o.caja((r * 1.2, r * 1.02, h * .93), (r * 1.1, .03, r * 1.1), "vidrio")
    a, c = V([0, 0, h]), math.radians(inc)
    b = a + V([0, L * .55 * math.cos(c), L * .55 * math.sin(c)]); d = b + V([0, L * .42, -L * .16])
    o.tubo([a, b], r * .55, "ocre", 6); o.tubo([b, d], r * .4, "ocre", 6); o.cil(tuple(b), r * .7, r * 1.2, "grafito", "x", 10)
    o.tubo([a + V([0, r, -h * .35]), a + (b - a) * .5], r * .22, "acero", 5); o.tubo([d, d - V([0, 0, h * .4])], .02, "negro", 3); o.caja(tuple(d - V([0, 0, h * .45])), (.1, .1, .2), "acero")
    o.volver()


# -- superestructura -----------------------------------------------------------------------------------

def frente(w, y0, y1, r=1.2):
    """Planta con el frente redondeado: aristas 0, 1 y 2 de proa a banda, 3 la banda, 4 el espejo... (y sus simétricas; la última es la proa)."""
    return sim([(w * .38, y0), (w * .74, y0 - r * .28), (w, y0 - r), (w, y1)])


def torreon(o, w, y0, y1, z, h, incl=.06, m="casco", r=1.2, cols=3, vs=(.03, .97), fleje=True, techo="cubierta", e=.05):
    """Bloque de chapa gruesa con el frente redondeado y zunchos de bronce. Paredes: 0/5 y 1/4 el frente, 2/... la banda; ver `frente`."""
    b = Bloque(o, frente(w, y0, y1, r), z, z + h, incl, "casco2", techo)
    for i in range(b.n):
        n = cols if i in (2, 4) else max(1, int(round(b.ancho(i) / 1.4)))
        us = np.linspace(.01, .99, n + 1)
        for k in range(len(vs) - 1):
            panelear(b, i, us, vs[k:k + 2], m, e=e, junta=.018)
        if fleje and i in (2, 4):
            for u in us[1:-1]:
                b.placa(i, u, .5, .13, h * .94, "oro", e=e + .035)
    cornisa(b, .03)
    return b


def puente_mando(o, w, y0, y1, z, h, alas=0., r=1.):
    """Puente cerrado: franja angosta de vidrio con cejas, y alerones de borda a borda si alas > 0."""
    b = Bloque(o, frente(w, y0, y1, r), z, z + h, -.08, "crema", "casco2")
    for i in range(b.n):
        if i != 3:
            b.placa(i, .5, .56, b.ancho(i) * .96, h * .36, "vidrio", e=.03)
            for u in np.linspace(.04, .96, max(2, int(b.ancho(i) / .34) + 1)):
                b.placa(i, u, .56, .05, h * .38, "crema", e=.05)
            b.placa(i, .5, .86, b.ancho(i) * 1.0, h * .1, "casco2", e=.12)
    if alas:
        for s in (1, -1):
            x0, x1 = w * .9, w + alas
            o.caja((s * (x0 + x1) / 2, y0 - r - .5, z + h * .22), (x1 - x0, .9, h * .44), "crema", b=.03)
            o.caja((s * (x1 - .35), y0 - r - .5, z + h * .66), (.7, .96, h * .5), "crema", b=.04); o.caja((s * (x1 - .35), y0 - r - .01, z + h * .7), (.56, .03, h * .24), "vidrio")
            o.tubo([(s * (x1 - .2), y0 - r - .5, z), (s * w * .95, y0 - r - .5, z - .8)], .05, "acero", 5)
    cornisa(b, .026)
    return b


def tridente(o, y, z, w, h, alto=1.35, r=.2, radar_=True, plumas=True):
    """Mástil de familia: dos postes de carga unidos por un dintel y una torre al medio que los pasa. Devuelve la punta de la torre."""
    for s in (1, -1):
        a, b = V([s * w, y, z]), V([s * w * .86, y - h * .05, z + h])
        k = len(o.partes)
        S = [[a + (b - a) * t + V([p * q, d * q, 0]) for p, d in ((1, .55), (.55, 1), (-.55, 1), (-1, .55), (-1, -.55), (-.55, -1), (.55, -1), (1, -.55), (1, .55))] for t, q in ((0, r * 1.5), (.12, r * 1.15), (.8, r * .85), (1, r * .8))]
        o.loft(S, "crema")
        for t in (.12, .52, .82):
            c = a + (b - a) * t
            o.cil(tuple(c), r * 1.32, h * .035, "oro", "z", 10)
        c = b + V([0, 0, 0])
        o.torno(tuple(c), [(r * 1.1, -.02), (r * 1.1, .14), (r * .4, .2), (r * .3, h * .1), (.02, h * .2)], "grafito", "z", 8)          # la punta del diente
        o.tubo([a + (b - a) * .5, V([s * w * .3, y, z + h * .2])], r * .3, "acero", 5)
        if plumas:                                              # pluma de carga estibada
            o.tubo([a + V([0, r * 1.4, .25]), a + V([-s * w * .1, r * 1.6 + h * .34, h * .62])], r * .32, "ocre", 5)
            o.tubo([a + V([-s * w * .1, r * 1.6 + h * .34, h * .62]), b], .018, "negro", 3)
    # dintel
    zd = z + h * .82
    o.caja((0, y - h * .04, zd), (w * 1.86, r * 1.5, h * .09), "crema", b=.03); o.caja((0, y - h * .04 + r * .8, zd), (w * 1.5, .03, h * .045), "casco2")
    # torre central
    H = h * alto
    oc = lambda q: [(q * math.cos(math.radians(22.5 + 45 * k)), y - h * .04 + q * 1.15 * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
    R = w * .4
    A = Prisma(o, oc(R), oc(R * .74), z, z + H * .56, "casco2", "casco2")
    for i in range(8):
        panelear(A, i, (.05, .95), (.02, .34, .66, .98), "crema", e=.035, junta=.02)
    B = Prisma(o, oc(R * 1.0), oc(R * 1.1), z + H * .56, z + H * .64, "casco2", "casco2"); cornisa(B, .025)
    C = Prisma(o, oc(R * .78), oc(R * .5), z + H * .64, z + H * .92, "casco2", "casco2")
    for i in range(8):
        if i % 2 == 0:
            cara(C, i, .5, .5, C.ancho(i) * .7, H * .17)
        else:
            C.placa(i, .5, .5, C.ancho(i) * .7, H * .2, "crema", e=.04)
    for i in (0, 2, 4, 6, 7):
        B.placa(i, .5, .5, B.ancho(i) * .6, H * .035, "vidrio", e=.03)
    t = V([0, y - h * .04, z + H * .92])
    o.torno(tuple(t), [(R * .5, 0), (R * .56, H * .015), (R * .5, H * .03), (R * .3, H * .05)], "casco2", "z", 8)
    o.cil((0, t[1], t[2] + H * .012), R * .6, H * .012, "oro", "z", 12)
    palo(o, 0, t[1], t[2], H * .22, r * .3, ((.45, R * 1.6), (.7, R)))
    return t


def chimenea(o, x, y, z, w, l, h, caida=.35, banda="oro"):
    """Chimenea ovalada volcada a popa, con sombrerete."""
    k = 14
    E = lambda q, zz, dy: [V([x + w * q * math.cos(2 * math.pi * i / k), y + dy + l * q * math.sin(2 * math.pi * i / k), zz]) for i in range(k + 1)]
    T = [(0, 1.12), (.06, 1.), (.62, .94), (.62, .97), (.76, .96), (.76, .93), (.92, .92), (.92, 1.02), (1., 1.02)]
    M = ["casco2", "crema", "crema", banda, banda, "crema", "grafito", "grafito"]
    for (a, q), (b, p), m in zip(T, T[1:], M):
        o.loft([E(q, z + h * a, -caida * h * a), E(p, z + h * b, -caida * h * b)], m, tapas=False)
    o.malla(E(.98, z + h * .97, -caida * h)[:-1], [tuple(range(k))], "negro")
    for d in (-.35, .35):
        o.cil((x, y - caida * h + l * d, z + h * 1.02), w * .42, h * .14, "grafito", "z", 10)


# -- armas ----------------------------------------------------------------------------------------------

def torre_cupula(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.6, r=.15, a=1.4):
    """Torre fundida, redonda y baja, zunchada en bronce, con cañones de ánima lisa gruesos. Origen en el centro del anillo, frente +Y."""
    o.en(juego, hueso)
    o.cil((0, 0, .04), a * .98, .26, "grafito", "z", 24); o.cil((0, 0, .14), a * 1.08, .09, "oro", "z", 24)
    k = 12
    P = lambda q, f=0.: [(a * q * math.cos(2 * math.pi * (i + .5) / k), a * (q * 1.16 * math.sin(2 * math.pi * (i + .5) / k) - .1 + f)) for i in range(k)]
    z, h = .18, a * .78
    A = Prisma(o, P(1.0), P(1.1), z, z + h * .32, "casco2")
    B = Prisma(o, P(1.1), P(.92, -.03), z + h * .32, z + h * .68, "casco", "casco")
    C = Prisma(o, P(.92, -.03), P(.5, -.08), z + h * .68, z + h, "casco2", "casco")
    ribete(o, A.t, .03 + .008 * a, "oro", True)
    for i in range(k):
        if i not in (1, 2, 3, 4):
            B.placa(i, .5, .5, B.ancho(i) * .82, h * .32, "casco", e=.045 * a)
        if i % 2:
            C.placa(i, .5, .5, C.ancho(i) * .6, h * .34, "jade", e=.03 * a)
    for s in (1, -1):                                           # telémetros a los costados, como orejas
        o.cil((s * a * 1.12, -a * .25, z + h * .5), a * .17, a * .24, "casco2", "x", 12, b=.03); o.cil((s * a * 1.25, -a * .25, z + h * .5), a * .12, .04, "oro", "x", 12)
    o.cil((a * .22, -a * .25, z + h + .05), a * .2, .14, "casco2", "z", 12, b=.03); o.caja((-a * .25, -a * .3, z + h + .06), (a * .3, a * .36, .15), "grafito", b=.03)
    o.en(juego, hc)
    zc = z + h * .42
    w = a * {1: .5, 2: .98, 3: 1.5}[n]
    o.cil((0, a * .72, zc), a * .36, w * 1.1, "grafito", "x", 14, b=.04)
    for i in range(n):
        canon(o, a * .95, zc, L, r, m="tubo", aro="oro", x=(i - (n - 1) / 2) * w * (.56 if n == 2 else .36), funda="casco2", n=10)
    return zc


# -- carga y misiles escondidos en la carga ----------------------------------------------------------------

def contenedor(o, m, juego=None):
    o.en(juego or f"cont_{m}", "hull")
    o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), m)
    for y in (-1, 1):
        o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
    o.copias[juego or f"cont_{m}"] = []


def lanzador(o, m="c_verde"):
    """Contenedor lanzamisiles: la caja queda y el paquete de cuatro tubos se levanta girando en la punta de popa. Origen abajo al centro."""
    o.en("caja_l", "hull")
    for s in (1, -1):
        o.caja((s * CW * .455, 0, CH / 2), (CW * .06, CL * .985, CH * .96), m); o.caja((0, s * CL * .48, CH * .42), (CW * .95, .06, CH * .8), "acero")
    o.caja((0, 0, .04), (CW * .9, CL * .96, .06), "negro")
    o.en("paquete", "tapa")
    o.caja((0, .02, CH * .52), (CW * .8, CL * .9, CH * .74), "tubo", b=.02); o.caja((0, .0, CH * .93), (CW * .95, CL * .97, CH * .08), m)
    for x in (-1, 1):
        for z in (.34, .7):
            o.cil((x * CW * .19, CL * .47 + .02, CH * z), CH * .15, .05, "tapa", "y", 10)
    o.copias["caja_l"], o.copias["paquete"] = [], []


def salva_contenedores(F, e=.8, **k):
    """F: {nombre: (x, y, z del piso del contenedor, cuadro)}. Devuelve la Salva."""
    return Salva([(n, (x, y - CL * .45, z + CL * .62), 90, 0, c, (x, y - CL * .46, z + CH * .3), "x", 90) for n, (x, y, z, c) in F.items()], e=e, abre=(14, 11), **k)


def estiba(o, pilas, SAL, F, semilla=5, tapado=lambda x, n: False):
    """pilas: [(x, y, z, alto)]. Los contenedores de F van encima de todo, con su lanzador."""
    g = np.random.default_rng(semilla)
    for j, (x, y, z, alto) in enumerate(pilas):
        for n in range(alto):
            if tapado(x, n):
                continue
            zz = z + CH * n
            q = next((k for k, w in F.items() if abs(w[0] - x) + abs(w[1] - y) + abs(w[2] - zz) < .05), None)
            if q:
                o.copias["caja_l"].append((mat(None, (x, y, zz)), igual)); o.copias["paquete"].append((mat(None, (x, y, zz)), SAL.tapa(q)))
            else:
                o.copias[f"cont_{COLS[int(g.integers(0, 5))]}"].append((mat(None, (x, y, zz)), igual))


# -- aeronaves ------------------------------------------------------------------------------------------

def gaviota(o, juego="avion", hueso="hull"):
    """Caza embarcado de la HSN: ala quebrada con aletas en las puntas, canards y dos turbinas. Nariz +Y, unos dos metros y medio."""
    o.en(juego, hueso)
    k = len(o.partes)
    S = [(1.4, .01, .32, .34), (1.05, .1, .24, .44), (.5, .17, .19, .52), (-.2, .17, .19, .48), (-.95, .12, .24, .4)]
    o.loft([[V([0, y, a]), V([w * .85, y, a]), V([w, y, (a + b) / 2]), V([w * .5, y, b - .03]), V([0, y, b])] for y, w, a, b in S], "crema")
    A, B, C = (.14, .42, -.62, .33), (.62, -.1, -.62, .24), (1.22, -.62, -.92, .3)
    for (x0, a0, b0, z0), (x1, a1, b1, z1), m in ((A, B, "crema"), (B, C, "jade")):
        o.malla([(x0, a0, z0 + .03), (x1, a1, z1 + .02), (x1, b1, z1 + .02), (x0, b0, z0 + .03)], [(0, 3, 2, 1)], m); o.malla([(x0, a0, z0 - .03), (x1, a1, z1 - .01), (x1, b1, z1 - .01), (x0, b0, z0 - .03)], [(0, 1, 2, 3)], "panza")
    o.malla([(1.21, -.66, .3), (1.21, -.98, .3), (1.32, -1.12, .66), (1.32, -.94, .66)], [(0, 1, 2, 3), (3, 2, 1, 0)], "jade")
    o.malla([(.15, .92, .36), (.52, .7, .36), (.52, .58, .36), (.16, .66, .36)], [(0, 3, 2, 1), (0, 1, 2, 3)], "jade")
    o.cil((.3, -.42, .38), .13, .95, "jade", "y", 10); o.cil((.3, .07, .38), .1, .04, "negro", "y", 10); o.cil((.3, -.92, .38), .09, .08, "grafito", "y", 8)
    o.malla([(.32, -.5, .48), (.32, -.98, .48), (.4, -1.14, .92), (.4, -.9, .92)], [(0, 1, 2, 3), (3, 2, 1, 0)], "jade")
    espejar(o, k)
    o.torno((0, .7, .46), [(.01, -.34), (.07, -.2), (.095, 0), (.07, .18), (.01, .32)], "vidrio", "y", 8)
    for a, b in ((0, .85), (.24, -.35), (-.24, -.35)):
        o.caja((a, b, .1), (.04, .08, .2), "negro")
