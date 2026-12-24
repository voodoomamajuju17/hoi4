"""Marina de ZJP, el Shogunato de los Astilleros: barcos que nunca salen del todo del dique (nada de dragones, volcanes ni techos de templo).
Casco índigo armado por bloques, con chapas de repuesto todavía en antióxido; superestructura en gris de Kure; cubierta de linóleo pardo con tiras de
latón, como la marina imperial; numerales kanji. Un cuarto de cada barco sigue siendo de la HSN, que usó estos diques treinta años: bloques en
petróleo con fleje de bronce, el tridente tachado y alguna pieza heredada (puente crema, mástil, contenedores). Dos rasgos de familia: el mástil de plataformas apiladas, irregular, con el telémetro en T arriba, y la
grúa martillo de la bandera, amarilla, que cada barco grande lleva para repararse solo."""
from naval import *
from aereo import *
from asc_destructor import lancha
from asc_estilo import blindaje, celosia, panelear, raya
from efe_estilo import Prisma, Salva, cara, cornisa, misil, ribete, tiltrotor
from hsn_estilo import CH, CL, COLS, CW, MATS as MATS_HSN, contenedor, emblema_banda, estiba, lanzador, puente_mando, salva_contenedores, tridente

MATS = {
    "casco": dict(c=(33, 42, 64), c2=(26, 34, 54), cm=.4, cu=.5, cb=.1, r=.48, me=.15, g=.75, s=1.05, ba=0., pan=.62, pl=.45, fi=(96, 104, 120)),
    "casco2": dict(c=(22, 27, 41), r=.52, me=.2, g=.6, s=.9, ba=0., pan=.62, pl=.45, fi=(74, 82, 98)),
    "gris": dict(c=(104, 108, 112), c2=(88, 93, 99), cm=.45, cu=.5, cb=.12, r=.55, me=.1, g=.8, s=1.1, ba=0., pan=.62, pl=.45, fi=(156, 158, 158)),
    "gris2": dict(c=(62, 66, 73), r=.58, me=.15, g=.6, s=.95, ba=0., pan=.62, pl=.45, fi=(112, 116, 122)),
    "jade": dict(c=(104, 108, 112), r=.5, me=.1, g=.6, s=.9, ba=0., pan=.62, pl=.42, fi=(156, 158, 158)),
    "jade_o": dict(c=(34, 37, 46), r=.55, me=.3, g=.5, s=.8, ba=0., pan=.62, pl=.42, fi=(86, 92, 104)),
    "petroleo": {**MATS_HSN["casco"], "c": (40, 88, 96), "c2": (33, 72, 81)}, **{k: MATS_HSN[k] for k in ("crema", "ocre", "sello", *COLS)},
    "minio": dict(c=(122, 50, 38), c2=(100, 41, 33), cm=.5, cu=.5, cb=.12, r=.75, me=0., g=.9, s=1.3, ba=0., pan=.62, pl=.5, fi=(168, 108, 84)),
    "lino": dict(c=(80, 54, 44), c2=(68, 46, 39), cm=.4, cu=.5, cb=.1, r=.7, g=.45, s=1.05, ba=0., fi=(112, 82, 66)),
    "laton": dict(c=(142, 108, 58), r=.4, me=.75, g=.4, s=.9, ba=0., fi=(204, 168, 104)),
    "oro": dict(c=(142, 108, 58), r=.4, me=.75, g=.4, s=.9, ba=0., fi=(204, 168, 104)),
    "cubierta": dict(c=(62, 66, 73), r=.85, g=.4, s=1.05, ba=0., pan=1.1, pl=.5, fi=(104, 108, 112)),
    "vuelo": dict(c=(50, 51, 55), r=.9, g=.3, s=1., ba=0., pan=1.1, pl=.5, fi=(84, 86, 90)),
    "grua": dict(c=(196, 142, 34), c2=(172, 122, 32), cm=.5, cu=.5, cb=.1, r=.5, me=.05, g=.8, s=1.2, ba=0., fi=(150, 120, 74)),
    "panza": dict(c=(140, 144, 146), r=.55, me=.05, g=.4, s=.9, ba=0., pan=.62, pl=.35, fi=(170, 172, 172)),
    "fondo": dict(c=(116, 42, 34), r=.65, g=.4, s=1.1, ba=0.), "agua": dict(c=(18, 19, 24), r=.6, g=.3, s=1., ba=0.),
    "acero": dict(c=(110, 114, 118), r=.42, me=.5, g=.5, s=.9, ba=0.), "tubo": dict(c=(52, 56, 64), r=.36, me=.65, g=.4, s=.7, ba=0.),
    "grafito": dict(c=(36, 38, 44), r=.5, me=.5, g=.4, s=.7, ba=0.), "tapa": dict(c=(188, 188, 182), r=.55, g=.4, s=.9, ba=0.),
    "misil": dict(c=(198, 198, 194), r=.45, g=.2, s=.5, ba=0.), "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.),
    "antena": dict(c=(24, 27, 34), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3), "blanco": dict(c=(196, 194, 186), r=.6, g=.5, s=.9, ba=0., pan=.62, pl=.4),
    "linea": dict(c=(212, 210, 200), r=.6, g=0., s=.8, ba=0.), "marca": dict(c=(212, 210, 200), r=.6, g=0., s=.8, ba=0., pin=True),
    "ambar": dict(c=(214, 160, 40), r=.6, g=0., s=.8, ba=0., pin=True), "tinta": dict(c=(18, 18, 22), r=.6, g=0., s=.8, ba=0., pin=True),
    "sol": dict(c=(172, 26, 38), r=.6, g=0., s=.8, ba=0., pin=True), "bandera": dict(c=(172, 26, 38), r=.7, g=0., s=.5, ba=0.),
    "rojo": dict(c=(150, 36, 34), r=.5, g=.4, s=.8, ba=0.), "naranja": dict(c=(204, 92, 36), r=.6, g=.3, s=.7, ba=0.),
    "luz": dict(c=(255, 214, 150), r=.2, g=0., s=0., ba=0.), "arco": dict(c=(150, 214, 255), r=.2, g=0., s=0., ba=0.),
    "ojo": dict(c=(28, 32, 40), r=.1, me=.4, g=0., s=.1, ba=0.), "vidrio": dict(c=(22, 28, 38), r=.1, me=.4, g=0., s=.1, ba=0.),
    "hueco": dict(c=(18, 20, 26), r=.6, g=0., s=.3, ba=0.), "negro": dict(c=(12, 13, 15), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True


# -- casco -----------------------------------------------------------------------------------------------

def modelar(o, casco, laton=None, **k):
    """Casco índigo con cubierta de linóleo, y el cable de desmagnetizar corriendo por el costado."""
    casco.modelar(o, "casco", **{**dict(bajo="casco", alto="casco", cub="lino", borde="casco2", fondo="fondo", faja="agua"), **k})
    casco.filete(o, 1.8, .045, "gris2")
    a, b = laton or (casco.y[0] - 3.5, casco.y[-1] + 1.)
    n = max(1, int(round((a - b) / 1.9)))
    for i in range(n + 1):                                      # tiras de latón que sujetan el linóleo, de banda a banda
        y = a + (b - a) * i / n
        w, z = casco.en(y)[3] - .22, casco.cubierta(y) + .014
        z1 = casco.cubierta(y - .07) + .014
        o.malla([(0, y - .07, z1), (w, y - .07, z1), (w, y, z), (0, y, z)], [(0, 1, 2, 3)], "laton")


def bloques(o, casco, ys, parches=(), marcas=(), hsn=(), us=(1.03, 1.44, 1.76)):
    """Costuras de los bloques del astillero en las cuadernas ys. parches: {(i, fila)} chapas nuevas en antióxido entre ys[i] e ys[i+1]
    (fila 0 abajo, 1 arriba, 2 las dos, 3 bajo la arista); marcas: [(i, numeral)] con el número de bloque en tiza (solo 一 二 三 十, que son simétricos);
    hsn: {i} bloques enteros que siguen en el petróleo de la HSN, con su fleje de bronce."""
    for y in ys:
        w = .07
        for u0, u1 in ((.18, .98), (1.02, 1.76)):
            o.chapa([casco.lado(y - w, u0), casco.lado(y + w, u0), casco.lado(y + w, u1), casco.lado(y - w, u1)], "casco2", e=.035, junta=0, ch=.012)
    for i, f in parches:
        a, b = ys[i] - .1, ys[i + 1] + .1
        for u0, u1 in {0: ((us[0], us[1]),), 1: ((us[1], us[2]),), 2: ((us[0], us[1]), (us[1], us[2])), 3: ((.3, .95),)}[f]:
            o.chapa([casco.lado(b, u0), casco.lado(a, u0), casco.lado(a, u1), casco.lado(b, u1)], "minio", e=.04, junta=.03, ch=.012)
    for i in hsn:
        a, b = ys[i] - .1, ys[i + 1] + .1
        for u0, u1 in ((.2, .97), (us[0], us[2])):
            o.chapa([casco.lado(b, u0), casco.lado(a, u0), casco.lado(a, u1), casco.lado(b, u1)], "petroleo", e=.04, junta=.02, ch=.012)
        y = (a + b) / 2
        for u0, u1 in ((.96, us[0] + .3), (us[0] + .3, us[2])):
            o.chapa([casco.lado(y - .1, u0), casco.lado(y + .1, u0), casco.lado(y + .1, u1), casco.lado(y - .1, u1)], "oro", e=.085, junta=0, ch=.015)
    for i, c in marcas:
        p, n, a, b = casco.marco((ys[i] + ys[i + 1]) / 2 - .2, 1.36)
        letra(o, p, a, b, c, .42, "marca", g=.06)


def tachado(o, casco, y, u, R):
    """El tridente de la HSN que quedó pintado, cruzado con dos brochazos rojos. Va en el juego del casco."""
    p, n, a, b = casco.marco(y, u)
    p = p + n * .05
    emblema_banda(o, casco, y, u, R)
    for j, (x0, z0, x1, z1) in enumerate(((-1.05, -.8, 1.0, .95), (-.95, .9, 1.1, -.85))):
        d = unir(V([x1 - x0, z1 - z0])); s = V([-d[1], d[0]]) * .12
        P = [V([x0, z0]) - s, V([x1, z1]) - s * .7, V([x1, z1]) + s * .8, V([x0, z0]) + s]
        o.malla([p + (a * x + b * z) * R + n * (.012 + .004 * j) for x, z in P], [(0, 1, 2, 3)], "sol")


def sol(o, casco, y, u, R, grua=True):
    """El emblema de la bandera calcado sobre la curva de la proa: disco rojo con la grúa en negro. Va en el juego del casco (se espeja)."""
    L = float(np.linalg.norm(casco.lado(y, min(1.98, u + .3)) - casco.lado(y, u))) / (min(1.98, u + .3) - u)
    q = lambda x, z, g: (lambda m: m[0] + m[1] * g)(casco.marco(y + x * R, u + z * R / L))
    _sol(o, q, grua)


def sol_plano(o, p, a, b, R, g=.015, grua=False, borde=True):
    """El disco sobre un plano (techos de torre, cubierta de vuelo)."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    if borde:
        o.malla([p + (a * math.cos(t) + b * math.sin(t)) * R * 1.12 + n * g * .6 for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], [tuple(range(28))], "marca")
    _sol(o, lambda x, z, h: p + (a * x + b * z) * R + n * (g + h - .03), grua)


def _sol(o, q, grua):
    n = 28
    C = [(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    v = [q(0, 0, .03), *[q(.5 * x, .5 * y, .03) for x, y in C], *[q(x, y, .03) for x, y in C]]
    o.malla(v, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)], "sol")
    if not grua:
        return
    T = [[(-.44, -.82), (.12, -.82), (.12, -.7), (-.44, -.7)], [(-.36, -.7), (-.24, -.7), (-.2, .02), (-.28, .02)], [(-.08, -.7), (.04, -.7), (-.04, .02), (-.12, .02)],
         [(-.3, -.42), (-.02, -.42), (-.02, -.34), (-.3, -.34)], [(-.56, .02), (.04, .02), (.04, .3), (-.56, .3)], [(-.04, .1), (.72, .62), (.62, .74), (-.12, .3)],
         [(.64, .1), (.69, .1), (.69, .64), (.64, .64)], [(.56, -.06), (.77, -.06), (.72, .1), (.61, .1)]]
    for t in T:
        o.malla([q(x, y, .034) for x, y in t], [tuple(range(4))], "tinta")


def ancla(o, casco, y, u=1.45):
    p, n, a, b = casco.marco(y, u)
    o.cil(tuple(p + n * .05), .2, .16, "acero", "x", 10); o.tubo([p + n * .14, p + n * .2 - b * .7], .06, "acero", 5)
    o.tubo([p + n * .2 - b * .5 - a * .3, p + n * .2 - b * .78, p + n * .2 - b * .5 + a * .3], .06, "acero", 5)


def bitas(o, casco, ys, f=.5):
    for y in ys:
        for s in (1, -1):
            for q in (-.14, .14):
                o.cil((s * (casco.en(y)[3] - f), casco.lado(y, 2)[1] + q, casco.cubierta(y) + .12), .07, .26, "grafito", "z", 7)


def borda(o, casco, ys, f=.96, h=.28, paso=1.3):
    baranda(o, [casco.lado(y, 2) * [f, 1, 1] for y in ys], m="acero", h=h, paso=paso, r=.015)


# -- letras -----------------------------------------------------------------------------------------------

LETRAS = {
    "一": (1., [((.06, .5), (.94, .5), .15)]), "二": (1., [((.16, .76), (.84, .76), .14), ((.05, .18), (.95, .18), .15)]),
    "三": (1., [((.12, .86), (.88, .86), .13), ((.18, .5), (.82, .5), .13), ((.05, .1), (.95, .1), .14)]),
    "四": (1., [((.06, .88), (.94, .88), .12), ((.11, .9), (.11, .06), .12), ((.89, .9), (.89, .06), .12), ((.08, .1), (.92, .1), .12), ((.38, .86), (.27, .36), .11), ((.62, .86), (.62, .44), .11), ((.6, .42), (.82, .42), .1)]),
    "五": (1., [((.1, .9), (.9, .9), .12), ((.46, .9), (.32, .08), .13), ((.18, .54), (.78, .54), .12), ((.75, .54), (.71, .08), .13), ((.03, .06), (.97, .06), .13)]),
    "六": (1., [((.48, .98), (.54, .74), .14), ((.05, .64), (.95, .64), .13), ((.37, .46), (.14, .03), .14), ((.62, .46), (.88, .03), .14)]),
    "七": (1., [((.05, .48), (.95, .64), .14), ((.42, .97), (.42, .12), .14), ((.42, .08), (.92, .08), .13), ((.9, .06), (.9, .28), .11)]),
    "八": (1., [((.38, .84), (.08, .06), .15), ((.56, .92), (.94, .06), .15)]),
    "九": (1., [((.08, .66), (.74, .66), .13), ((.44, .97), (.36, .46), .13), ((.36, .5), (.06, .04), .13), ((.71, .7), (.66, .1), .13), ((.64, .08), (.96, .08), .12), ((.93, .05), (.93, .27), .11)]),
    "十": (1., [((.05, .56), (.95, .56), .15), ((.5, .97), (.5, .02), .15)]),
}


def letra(o, p, der, arr, c, h, m="marca", g=.02):
    p, der, arr = V(p, dtype=float), unir(der), unir(arr)
    n = np.cross(der, arr)
    for j, (a, b, t) in enumerate(LETRAS[c][1]):
        a, b = V(a, dtype=float) - [.5, 0], V(b, dtype=float) - [.5, 0]
        d = (b - a) / np.linalg.norm(b - a)
        s = V([-d[1], d[0]]) * t / 2
        o.malla([p + (der * x + arr * y) * h + n * (g + .0015 * j) for x, y in (a - s, b - s, b + s, a + s)], [(0, 1, 2, 3)], m)


def texto(o, p, der, arr, t, h, m="marca", g=.02, vertical=False):
    """Renglón (o columna, que baja) de numerales con el primero centrado en p si es columna, o todo centrado si es renglón."""
    p, der, arr = V(p, dtype=float), unir(der), unir(arr)
    for i, c in enumerate(t):
        letra(o, p - arr * 1.16 * h * i if vertical else p + der * (i - (len(t) - 1) / 2) * 1.14 * h, der, arr, c, h, m, g)


def matricula(o, casco, y, u, t, h, m="marca", g=.03):
    """Número kanji en las dos bandas, siempre derecho. y: centro del número."""
    e = V([-1., 1, 1])
    for i, c in enumerate(t):
        d = (i - (len(t) - 1) / 2) * 1.14 * h
        p, n, f, b = casco.marco(y + d, u); letra(o, p, f, b, c, h, m, g)
        p, n, f, b = casco.marco(y - d, u); letra(o, p * e, -f * e, b * e, c, h, m, g)


def peligro(o, p, a, b, L, h, g=.02):
    """Franja amarilla y negra de borde de dique, centrada en p; a a lo largo, b a lo alto."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    q = lambda x, y, k: p + a * x + b * y + n * k
    o.malla([q(x, y, g * .5) for x, y in ((-L / 2, -h / 2), (L / 2, -h / 2), (L / 2, h / 2), (-L / 2, h / 2))], [(0, 1, 2, 3)], "tinta")
    k = max(1, int((L - h * .8) / (h * 1.5)))
    s = (L - h * .8) / k
    for i in range(k):
        x = -L / 2 + s * i + .02
        o.malla([q(x, -h / 2, g), q(x + s * .5, -h / 2, g), q(x + s * .5 + h * .8, h / 2, g), q(x + h * .8, h / 2, g)], [(0, 1, 2, 3)], "ambar")


# -- superestructura -----------------------------------------------------------------------------------------

def octogono(w, y0, y1, ch):
    """Paredes: 1 y 5 las bandas, 3 popa, 7 proa, 0 y 6 chaflanes de proa, 2 y 4 de popa."""
    return sim([(w - ch, y0), (w, y0 - ch), (w, y1 + ch), (w - ch, y1)])


def caseta(o, w, y0, y1, z, h, ch=.6, incl=.06, m="gris", techo="gris2", cols=4, vs=(.03, .97), salto=0, canto=True):
    """Bloque de cubierta con chapas a la vista. Una de cada tantas está sin pintar."""
    b = Bloque(o, octogono(w, y0, y1, ch), z, z + h, incl, "gris2", techo)
    for i in range(8):
        n = cols if i in (1, 5) else max(1, int(round(b.ancho(i) / 1.4)))
        for k in range(len(vs) - 1):
            panelear(b, i, np.linspace(.01, .99, n + 1), vs[k:k + 2], ["minio" if salto and n > 1 and (3 * q + 5 * k + 2 * i + salto) % 11 == 0 else m for q in range(n)], e=.045, junta=.018)
    if canto:
        o.tubo([*b.t[:], b.t[0]], .035, "gris2", 4)
    return b


def plataforma(o, P, z, e=.12, piso="gris2", canto="casco"):
    """Plataforma volada: canto oscuro, piso y panza, con baranda."""
    b = Bloque(o, P, z, z + e, 0., canto, piso)
    o.malla([(x, y, z) for x, y in P], [tuple(range(len(P) - 1, -1, -1))], "grafito")
    baranda(o, [*b.t, b.t[0]], m="acero", h=.24, paso=.85, r=.013, dos=True)
    return b


def director(o, x, y, z, r=.2, giro=0.):
    """Director de tiro: pedestal, cuerpo con dos lentes y visera."""
    o.mover(mat(rot("z", giro), (x, y, z)))
    o.cil((0, 0, r * .5), r * .7, r, "gris2", "z", 8); o.caja((0, 0, r * 1.7), (r * 1.7, r * 1.6, r * 1.5), "gris", b=r * .25)
    for s in (1, -1):
        o.caja((s * r * .42, r * .82, r * 1.75), (r * .5, .03, r * .7), "ojo")
    o.volver()


def pagoda(o, y, z, w, NIV, hueso="radar", tope=1., patas=True, x=0.):
    """El mástil de la familia, a la manera del Fuso: plataformas agregadas una arriba de otra durante cien años de reformas.
    NIV: [(alto, ala, vuelo, cola, corrimiento, cosa)] de abajo arriba; ala medio ancho de la plataforma, vuelo y cola cuánto sale a proa y a popa del centro;
    cosa: puente (vidrio corrido), radar (caras planas), liso. Devuelve la altura del telémetro."""
    zz = z
    if x:
        o.mover(mat(None, (x, 0, 0)))
    for k, (h, ala, vu, co, dy, cosa) in enumerate(NIV):
        c, yc = w * (1 - .085 * k), y + dy
        if cosa == "puente":
            b = Bloque(o, octogono(c * 1.22, yc + 1.4 * c, yc - 1.15 * c, .5 * c), zz, zz + h, -.05, "gris", "gris2")
            b.ventanas([6, 7, 0, 1, 5], .62, min(.42, h * .36), .28)
            for i in (2, 3, 4):
                b.placa(i, .5, .55, b.ancho(i) * .6, h * .5, "gris2", e=.05)
        else:
            b = Bloque(o, octogono(c, yc + 1.1 * c, yc - 1.15 * c, .42 * c), zz, zz + h, .04, "gris", "gris2")
            if cosa == "radar":
                for i in (0, 1, 5, 6, 7):
                    cara(b, i, .5, .5, b.ancho(i) * .72, h * .6)
            else:
                for i in (1, 5, 7):
                    b.placa(i, .5, .5, b.ancho(i) * .7, h * .66, "minio" if (k * 3 + i) % 8 == 7 else "gris2", e=.05)
                    b.placa(i, .5, .6, b.ancho(i) * .44, .14, "luz" if i == 1 else "vidrio", e=.08)
        P = V(sim([(ala * .5, vu), (ala, vu * .32), (ala, -co * .5), (ala * .6, -co)])) + V([0, yc])
        plataforma(o, P, zz + h, .11)
        for s in (1, -1):                                       # ménsulas
            for q in (.3 * vu, -.4 * co):
                o.tubo([(s * c * .9, yc + q * .7, zz + h * .45), (s * ala * .94, yc + q, zz + h)], .035, "gris2", 4)
            o.tubo([(s * c * .4, yc + c, zz + h * .5), (s * ala * .4, yc + vu * .94, zz + h)], .035, "gris2", 4)
            zt = zz + h + .11
            if k % 3 == 0:
                director(o, s * ala * .8, yc + .1 * vu, zt, .2 * w ** .5, -s * 50)
            elif k % 3 == 1:
                domo(o, s * ala * .78, yc - .2 * co, zt, .19 * w ** .5, "blanco")
            else:
                o.cil((s * ala * .84, yc, zt + .16), .12, .3, "grafito", "z", 8); o.cil((s * ala * .84, yc + .02, zt + .34), .15, .16, "ojo", "y", 9)
        zz += h + .11
    y1 = y + NIV[-1][4]
    c = w * (1 - .085 * len(NIV))
    if patas:                                                   # trípode por atrás, como los de verdad
        for s in (1, -1):
            o.tubo([(s * w * 1.35, y - w * 2.3, z), (s * c * .5, y1 - c * 1.1, zz)], .09, "gris2", 6)
        o.tubo([(0, y1 - c * 1.2, zz - .3), (0, y1 - c * 1.6, zz + 1.9 * tope)], .05, "acero", 6)
        for q, a in ((.9, .75), (1.35, .5)):
            o.caja((0, y1 - c * 1.45, zz + q * tope), (2 * a * tope, .05, .05), "acero")
            for s in (1, -1):
                o.tubo([(s * a * .92 * tope, y1 - c * 1.45, zz + q * tope), (s * a * .92 * tope, y1 - c * 1.45, zz + (q + .28) * tope)], .02, "acero", 3)
    o.cil((0, y1, zz + .12), c * .62, .24, "gris2", "z", 12)
    if x:
        o.volver()
    telemetro(o, hueso, (x, y1, zz + .24), tope)
    o.en("puente", "hull")
    return zz


def telemetro(o, hueso, c, e=1.):
    """El remate en T: telémetro de base larga con las antenas arriba. Gira."""
    j = "telemetro_" + hueso
    o.en(j, hueso)
    o.cil((0, 0, .16 * e), .4 * e, .32 * e, "gris", "z", 12, b=.03)
    o.caja((0, 0, .5 * e), (.86 * e, .8 * e, .5 * e), "gris", b=.06 * e); o.caja((0, .41 * e, .54 * e), (.5 * e, .03, .22 * e), "ojo")
    o.cil((0, 0, .52 * e), .15 * e, 2.9 * e, "gris2", "x", 10)
    for s in (1, -1):
        o.caja((s * 1.46 * e, .03 * e, .52 * e), (.32 * e, .42 * e, .4 * e), "gris", b=.05 * e); o.caja((s * 1.46 * e, .25 * e, .52 * e), (.2 * e, .03, .24 * e), "ojo")
    o.caja((0, -.05 * e, .86 * e), (1.5 * e, .12 * e, .34 * e), "antena"); o.caja((0, -.12 * e, .86 * e), (1.2 * e, .1 * e, .2 * e), "acero")
    o.copias[j] = [(mat(None, c), igual)]
    o.en("puente", "hull")


def chimenea(o, x, y, z, w, l, h, cae=.4, boca=True):
    """Chimenea echada a popa, con sombrerete negro, banda roja y caños de vapor pegados."""
    A, B = V(octogono(w, l, -l, w * .55)) + V([x, y]), V(octogono(w * .86, l * .84, -l * .84, w * .5)) + V([x, y - cae * h])
    q = lambda t: A + (B - A) * t
    b = Prisma(o, A, q(.62), z, z + h * .62, "gris", "gris2")
    Prisma(o, q(.62), q(.72), z + h * .62, z + h * .72, "rojo", "gris2"); Prisma(o, q(.72), B, z + h * .72, z + h, "negro" if boca else "gris2", "negro")
    for i in (1, 5):
        b.rejilla(i, .5, .36, b.ancho(i) * .6, h * .22, 4)
    c = (B - B.mean(0)) * 1.1 + B.mean(0)
    Prisma(o, c, c, z + h * .97, z + h * 1.02, "grafito", "negro")
    for k in range(3):
        o.caja((x, y - cae * h + l * .5 * (k - 1), z + h * 1.02 + .02), (w * 1.4, l * .12, .07), "acero")
    for s in (1, -1):
        o.tubo([(x + s * w * .5, y + l * 1.04, z), (x + s * w * .44, y + l * .88 - cae * h, z + h * .98)], .055, "acero", 5)


def grua_martillo(o, x, y, z, h, L, e=1., juego="grua", carga=None, suelto=False):
    """La grúa de la bandera: torre reticulada fija y pluma martillo que gira (hueso `grua`, origen en el anillo). Pluma hacia +Y.
    suelto: el gancho va en su hueso `gancho` (origen en el carro) y el malacate de la punta tapa lo que sobra de cable al subir."""
    o.en("puente", "hull")
    o.caja((x, y, z + .1), (1.7 * e, 1.7 * e, .2), "gris2", b=.04)
    celosia(o, (x, y, z + .15), (x, y, z + h), 1.25 * e, m="grua", n=max(3, int(h / 1.1)), r=.075 * e, w2=.8 * e)
    o.cil((x, y, z + h * .98), .55 * e, .2 * e, "grafito", "z", 14)
    o.en(juego, "grua")
    o.cil((0, 0, .1 * e), .62 * e, .2 * e, "grua", "z", 14, b=.03)
    celosia(o, (0, -L * .42, .55 * e), (0, L, .55 * e), .72 * e, m="grua", n=11, r=.055 * e, w2=.5 * e)
    o.caja((0, -L * .36, .62 * e), (1.05 * e, L * .2, .95 * e), "grafito", b=.05 * e)       # contrapeso
    for s in (1, -1):
        peligro(o, (s * .53 * e, -L * .36, .62 * e), Y * s, Z, L * .19, .5 * e)
        o.tubo([(s * .3 * e, 0, .9 * e), (0, -.1 * e, 2.0 * e)], .06 * e, "grua", 5)
    o.tubo([(0, -.1 * e, 2.0 * e), (0, L * .74, .95 * e)], .035 * e, "acero", 4); o.tubo([(0, -.1 * e, 2.0 * e), (0, -L * .4, 1.0 * e)], .035 * e, "acero", 4)
    o.caja((.62 * e, .5 * e, .5 * e), (.55 * e, .8 * e, .7 * e), "gris", b=.04 * e); o.caja((.62 * e, .91 * e, .56 * e), (.42 * e, .03, .4 * e), "vidrio")
    yt = L * .8                                                 # carro, cables y gancho
    o.caja((0, yt, .24 * e), (.7 * e, .8 * e, .24 * e), "rojo", b=.03 * e)
    b = 1.5 * e if carga is None else carga
    if suelto:
        o.caja((0, yt, 1.1 * e), (.66 * e, .8 * e, .9 * e), "grua", b=.05 * e); peligro(o, (0, yt + .4 * e, 1.2 * e), -X, Z, .6 * e, .24 * e)
        o.en("gancho", "gancho")
        yt = 0
    for q in (-.14, .14):
        o.tubo([(q * e, yt, (1.45 if suelto else .1) * e), (q * .7 * e, yt, -b)], .018, "negro", 3)
    o.caja((0, yt, -b - .14 * e), (.34 * e, .3 * e, .32 * e), "grua", b=.04 * e); o.tubo([(0, yt, -b - .3 * e), (0, yt, -b - .46 * e), (.13 * e, yt, -b - .58 * e), (.2 * e, yt, -b - .44 * e)], .04 * e, "grafito", 5)
    o.copias[juego] = [(mat(None, (x, y, z + h)), igual)]
    if suelto:
        o.copias["gancho"] = [(mat(None, (x, y + L * .8, z + h)), igual)]
    o.en("puente", "hull")


# -- artillería ------------------------------------------------------------------------------------------------

def riel(o, x, y0, z, L, r):
    """Cañón de riel: dos rieles con la luz a la vista, abrazaderas y bloque de capacitores en la base."""
    o.caja((x, y0 + L * .1, z), (r * 3.2, L * .22, r * 3.4), "gris2", b=r * .5)
    for s in (1, -1):
        o.loft([[(x + a * w, y0 + L * t, z + s * (r * .32 + (b * r * .95) * w)) for a, b in ((-r * .8, 0), (r * .8, 0), (r * .8, 1), (-r * .8, 1), (-r * .8, 0))][::s] for t, w in ((1., .8), (.5, 1.), (.18, 1.12))], "tubo")
    o.caja((x, y0 + L * .6, z), (r * .5, L * .78, r * .5), "grafito")
    for k in range(5):
        t = .3 + .165 * k
        o.caja((x, y0 + L * t, z), (r * 2.3, r * .9, r * 3.3 * (1.08 - .2 * t)), "acero" if k % 2 else "grafito")
    o.caja((x, y0 + L * .985, z), (r * 2.0, L * .035, r * 2.7), "grafito", b=r * .2); o.caja((x, y0 + L * 1.004, z), (r * .7, .02, r * .7), "negro")


def torre_riel(o, juego="torre", hueso="torre", hc="canon", n=2, L=5., r=.16, a=1.5, disco=False):
    """Torre a la japonesa: larga, facetada, con las orejas del telémetro atrás. Origen en el anillo, frente +Y. Devuelve el alto del eje."""
    o.en(juego, hueso)
    h, w = a * .72, {1: .74, 2: .98, 3: 1.2}[n] * a
    o.cil((0, 0, .06), a * .94, .28, "gris2", "z", 22)
    P = lambda f, y0, y1: sim([(w * .66 * f, a * y0), (w * f, a * (y0 - .62 * f)), (w * .97 * f, -a * .82 * f), (w * .62 * f, -a * y1)])
    B = Prisma(o, P(1., 1.36, 1.5), P(.98, 1.16, 1.5), .2, .2 + h * .42, "gris", "gris2")
    C = Prisma(o, P(.98, 1.16, 1.5), P(.78, .62, 1.34), .2 + h * .42, .2 + h, "gris", "gris")
    o.tubo([*[(q[0], q[1], .2 + h * .42) for q in P(.985, 1.17, 1.51)], (*P(.985, 1.17, 1.51)[0], .2 + h * .42)], .03, "gris2", 4)
    for i in (1, 5):
        B.placa(i, .5, .5, B.ancho(i) * .8, h * .3, "gris2", e=.05); C.placa(i, .3, .5, C.ancho(i) * .34, h * .36, "minio" if i == 1 else "gris2", e=.05)
    B.placa(3, .5, .5, B.ancho(3) * .6, h * .3, "gris2", e=.05)
    o.cil((0, -a * .78, .2 + h * .74), a * .13, w * 2.36, "gris2", "x", 10)
    for s in (1, -1):
        o.caja((s * w * 1.18, -a * .76, .2 + h * .74), (a * .22, a * .4, a * .34), "gris", b=.03); o.caja((s * w * 1.18, -a * .555, .2 + h * .74), (a * .13, .03, a * .2), "ojo")
        o.caja((s * w * .42, -a * .95, .2 + h + .03), (a * .3, a * .34, .06), "gris2", b=.02)
    if disco:
        sol_plano(o, (0, -a * .16, .2 + h), X, Y, a * .46, g=.012)
    o.en(juego, hc)
    zc = .2 + h * .52
    paso = {1: 0, 2: w * .86, 3: w * .6}[n]
    for i in range(n):
        x = (i - (n - 1) / 2) * paso
        o.caja((x, a * .92, zc), (r * 4.2, a * .62, h * .56), "jade_o", b=.05)
        riel(o, x, a * 1.1, zc, L, r)
    return zc


# -- detalles ---------------------------------------------------------------------------------------------------

def via(o, x, y0, y1, z, w=.7, m="acero"):
    """Vía de hidroaviones: dos rieles y durmientes."""
    for s in (1, -1):
        o.caja((x + s * w / 2, (y0 + y1) / 2, z + .05), (.07, abs(y0 - y1), .1), m)
    n = max(2, int(abs(y0 - y1) / .9))
    for k in range(n):
        o.caja((x, y0 + (y1 - y0) * (k + .5) / n, z + .02), (w * 1.5, .12, .04), "grafito")




class Torpedos:
    """Torpedos que saltan del tubo, tocan el agua y corren hundidos en la animación de ataque. lista: [(nombre, boca, giro, cuadro)]."""

    def __init__(self, lista, vuelo=36, L=2.6):
        self.lista, self.vuelo, self.L = lista, vuelo, L

    def colocar(self, o):
        o.en("torpedo", "torpedo")
        L, r = self.L, .19
        o.torno((0, 0, 0), [(.05, -L * .5), (r * .6, -L * .45), (r, -L * .3), (r, L * .3), (r * .8, L * .43), (r * .4, L * .49), (.01, L * .5)], "grafito", "y", 10)
        o.torno((0, 0, 0), [(r * 1.03, L * .18), (r * 1.03, L * .26)], "rojo", "y", 10, tapas=False)
        for g in (0, 90, 180, 270):
            o.mover(mat(rot("y", g))); o.caja((0, -L * .42, r * 1.1), (.03, L * .12, r * .9), "acero"); o.volver()
        o.copias["torpedo"] = [(mat(rot("z", g), p), suf(n)) for n, p, g, c in self.lista]
        o.libres = {"torpedo"}

    def huesos(self, H):
        for n, p, g, c in self.lista:
            H[f"torpedo_{n}"] = ("hull", tuple(p)); H[f"muzzle_torpedo_{n}"] = ("hull", tuple(V(p, dtype=float) + rot("z", g) @ V([0, self.L * .6, 0])))

    def disparos(self):
        return tuple((c, f"muzzle_torpedo_{n}") for n, p, g, c in self.lista)

    def pose(self, p, a, f):
        for n, q, g, c in self.lista:
            t = f - c
            vivo = a == "attack" and 0 <= t < self.vuelo
            if not vivo:
                p[f"torpedo_{n}"] = (I3, (0, 0, 0), .02)
                continue
            hundido = -.34 - q[2]                                # corre apenas bajo la superficie
            z, inc = 0., 0.
            tc = math.sqrt(max(0., -hundido) / .016)              # cuadro en que llega al agua
            z = max(hundido, -.016 * t * t)
            inc = -min(24., 2.2 * t) if t < tc else -24. * max(0., 1 - (t - tc) / 6)
            d = .34 * t + (.012 * (t - tc) ** 2 if t > tc else 0)
            Rz = rot("z", g)
            p[f"torpedo_{n}"] = (Rz @ rot("x", inc) @ Rz.T, tuple(Rz @ V([0, d, z])), 1. if t < self.vuelo - 2 else .02)


def cuadruple(o, L=3.3, juego="cuadruple"):
    """Montaje de cuatro tubos con su escudo. Origen en el anillo, boca +Y."""
    o.en(juego, "hull")
    o.cil((0, 0, .1), .66, .2, "gris2", "z", 14)
    for i in range(4):
        x = (i - 1.5) * .44
        o.cil((x, 0, .46), .2, L, "gris", "y", 10); o.cil((x, L * .5 + .01, .46), .16, .03, "negro", "y", 10); o.cil((x, -L * .5 - .01, .46), .19, .06, "minio" if i == 2 else "gris2", "y", 10)
    for y in (-.36, .08, .4):
        o.caja((0, y * L, .46), (1.86, .12, .5), "gris2", b=.03)
    o.caja((0, -L * .14, .74), (1.5, 1.0, .5), "gris", b=.1); o.caja((0, -L * .14 + .51, .8), (1.0, .03, .16), "ojo")


# -- aeronaves ---------------------------------------------------------------------------------------------------

def _hoja(o, P, m, e=.02, abajo=None):
    """Lámina (ala o deriva) de cuatro puntos con dos caras."""
    n = unir(np.cross(V(P[1], dtype=float) - V(P[0], dtype=float), V(P[2], dtype=float) - V(P[0], dtype=float)))
    o.malla([V(q, dtype=float) + n * e for q in P], [tuple(range(len(P)))], m); o.malla([V(q, dtype=float) - n * e for q in P], [tuple(range(len(P)))[::-1]], abajo or m)


def tsubame(o, juego="avion", hueso="hull"):
    """Caza embarcado de ZJP: canard de empuje, a lo Shinden, con las derivas a media ala. Nariz +Y."""
    o.en(juego, hueso)
    k = len(o.partes)
    S = [(1.65, .01, .31, .33), (1.2, .1, .24, .43), (.6, .17, .2, .52), (-.2, .22, .18, .52), (-1.0, .2, .22, .44)]
    o.loft([[V([0, y, a]), V([w * .85, y, a]), V([w, y, (a + b) / 2]), V([w * .5, y, b - .03]), V([0, y, b])] for y, w, a, b in S], "blanco")
    _hoja(o, [(.08, 1.12, .36), (.1, .86, .36), (.56, .74, .37), (.56, .84, .37)], "gris2", .012)
    _hoja(o, [(.16, .28, .33), (.16, -.82, .33), (.78, -.98, .31), (.78, -.34, .31)], "blanco", .02, "panza"); _hoja(o, [(.78, -.34, .31), (.78, -.98, .31), (1.28, -1.08, .29), (1.28, -.82, .29)], "gris2", .016, "panza")
    _hoja(o, [(.76, -.42, .3), (.76, -1.0, .3), (.82, -1.2, .82), (.8, -.94, .82)], "gris2", .014)
    o.cil((.12, -1.04, .33), .1, .14, "grafito", "y", 8); o.caja((.21, .32, .36), (.1, .3, .16), "negro")
    espejar(o, k)
    for s in (1, -1):
        sol_plano(o, (s * .5, -.42, .345), X, Y, .17, g=.012, borde=False)
    o.torno((0, .66, .46), [(.01, -.36), (.075, -.2), (.1, 0), (.07, .18), (.01, .34)], "vidrio", "y", 8)
    for a, b in ((0, 1.0), (.3, -.4), (-.3, -.4)):
        o.caja((a, b, .1), (.04, .08, .2), "negro")


def seiran(o, juego="seiran", hueso="hull"):
    """Dron de reconocimiento y ataque del submarino: ala volante chica que entra en el hangar."""
    o.en(juego, hueso)
    k = len(o.partes)
    o.loft([[V([0, y, a]), V([w, y, (a + b) / 2]), V([0, y, b])] for y, w, a, b in ((1.15, .02, .0, .02), (.6, .2, -.1, .16), (-.2, .26, -.12, .2), (-.85, .16, -.06, .1))], "blanco")
    _hoja(o, [(.12, .55, .02), (.14, -.72, .02), (.82, -.7, .04), (.82, -.38, .04)], "gris2", .016)
    _hoja(o, [(.3, -.4, .06), (.3, -.8, .06), (.46, -.98, .4), (.44, -.78, .4)], "rojo", .012)
    espejar(o, k)
    o.cil((0, -.86, .03), .1, .1, "negro", "y", 8); o.cil((0, .72, .1), .07, .16, "ojo", "y", 8)
