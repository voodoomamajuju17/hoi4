"""Marina de los Señores de la Guerra de Eurasia (2026-12-26): lo que quedó amarrado en Múrmansk, en el Caspio y en Vladivostok, vuelto a poner en marcha. Un barco nuclear parado cien años
arranca igual; lo que no hay es astillero, así que la chapa es de otros barcos. Rasgos de familia: cubiertas de minio rojo como las de la marina soviética, banda blanca de invierno remendada
sobre la cinta negra, torres de enfriamiento en vez de chimeneas, radomos dorados en forma de cúpula y el ícono del Culto del Átomo en la frente del puente. Nadie en cubierta: hace frío."""
import rep_mar as _r
from lib_mar import MATS as _L, banda_q, girar, piso_q
from asc_estilo import blindaje, raya
from efe_estilo import Prisma, Salva, cornisa, misil
from aereo import barquilla, fuselaje, plano, sobre
from naval import *
from zwe_tierra import *
from zwe_tierra import MATS as _T
from comun import Bateria
from zjp_estilo import ancla, bitas, peligro

Cara.remaches = False
MAR = True
PISO = 0.
TEXTURAS = (2048, 1024, 1024)
de_pared, celosia, costillas = _r.de_pared, _r.reja, _r.costillas
_h = lambda c, c2=None, **k: dict(c=c, r=.74, me=.06, g=.8, s=1.15, ba=0., pan=.95, pl=.5, ox=.24, fi=(196, 190, 178), mu=.2, muc=NIEVE) | (dict(c2=c2, cm=.35, cu=.4, cb=.16) if c2 else {}) | k
MATS = _L | {n: {a: b for a, b in v.items() if a != "bc"} | {"ba": 0.} for n, v in _T.items()} | {
    "casco": _h((62, 62, 62), (52, 52, 53), fi=(128, 120, 110), mu=0), "casco2": _h((44, 43, 42), fi=(104, 98, 90), mu=0), "arena": _h((166, 164, 154), (150, 148, 138), mu=.12), "arena_c": _h((186, 183, 172), (170, 167, 156), mu=.12), "arena_o": _h((82, 82, 64), (70, 70, 55), fi=(138, 132, 112)),
    "cubierta": _h((122, 60, 48), (108, 52, 42), g=.7, pan=1.1, fi=(160, 104, 86), mu=.12), "vuelo": _h((82, 76, 70), (73, 68, 63), g=.6, pan=1.2, fi=(120, 112, 102), mu=.1), "fondo": dict(c=(112, 40, 32), r=.75, g=.7, s=1.2, ba=0.), "faja": dict(c=(34, 32, 31), r=.7, g=.4, s=1., ba=0.),
    "remiendo": _h((134, 50, 38), (116, 43, 33), ox=.3, fi=(178, 116, 90)), "hollin": _h((60, 57, 53), (50, 47, 44), ox=.26, fi=(116, 108, 96)), "tapa": _h((148, 144, 132)), "jade": _h((82, 82, 64), fi=(138, 132, 112)), "oro_c": dict(c=(196, 150, 64), c2=(170, 124, 50), cm=.6, cu=.5, cb=.2, r=.32, me=.72, g=.4, s=1., ba=0., fi=(240, 208, 132)),
    "hielo_c": dict(c=(112, 152, 172), c2=(142, 178, 194), cm=.6, cu=.5, cb=.25, r=.3, me=0., g=.2, s=.8, ba=0., fi=(196, 218, 226)), "hielo": dict(c=(208, 214, 216), c2=(172, 192, 202), cm=.5, cu=.5, cb=.25, r=.45, me=0., g=.2, s=.8, ba=0., fi=(232, 240, 242)), "misil": _h((150, 148, 138), mu=0, pan=0), "madera": dict(c=(110, 88, 68), r=.9, g=.4, s=1., ba=0.),
}
ANIMS = CUADROS_MAR
LETRAS.setdefault("Л", LETRAS["Λ"]); LETRAS.setdefault("М", LETRAS["Μ"]); LETRAS.setdefault("А", LETRAS["Α"]); LETRAS.setdefault("О", LETRAS["Ο"]); LETRAS.setdefault("П", LETRAS["Π"])
LETRAS.update({"Й": LETRAS["И"] + [(.3, 1.22, .7, 1.22)], "Ю": [(0, 0, 0, 1), (0, .5, .35, .5), (.35, 0, .35, 1), (.35, 1, 1, 1), (1, 1, 1, 0), (1, 0, .35, 0)], "Д": [(.12, .12, .5, 1), (.5, 1, .88, .12), (0, .12, 1, .12), (0, .12, 0, -.1), (1, .12, 1, -.1)]})
TELON = ("arena", "arena_c") * 6 + ("arena_o", "remiendo", "hollin")


# -- casco -------------------------------------------------------------------------------------------------

def modelar(o, N, juego="casco", **k):
    N.modelar(o, juego, **{**dict(bajo="casco", alto="arena", cub="cubierta", borde="arena_o", fondo="fondo", faja="faja"), **k})


def chapas(o, N, y0, y1, u0, u1, semilla=1, mats=TELON, e=.07, paso=2.7, liso=()):
    """La banda, chapa por chapa y de largos distintos: casi todo es del color del barco y cada tanto hay un remiendo. liso: tramos (y0, y1) sin remiendos, donde va el nombre."""
    rd = random.Random(semilla); ys = [y0]
    while ys[-1] > y1 + paso * .7:
        ys.append(max(y1, ys[-1] - paso * rd.uniform(.6, 1.5)))
    raras, M = set(mats[-3:]), []
    for a, b in zip(ys, ys[1:]):
        cerca = any(b < p and a > q for p, q in liso); M.append(rd.choice([m for m in mats if (m not in raras or not (cerca or M and M[-1] in raras))]))
    blindaje(o, N, ys, u0, u1, tuple(M), e=e, junta=.035)


def rotulo_banda(o, N, y, u, txt, h, m="rotulo_o", g=.1):
    for s in (1, -1):
        rotulo(o, banda_q(N, y, u, s, g), txt, h, m)


def borda(o, N, y0, y1, paso=2.0, f=.95, h=.42, m="acero"):
    """Pasamanos de cable en las dos bandas (en un juego espejado)."""
    n = max(2, int(abs(y0 - y1) / paso) + 1); P = [N.lado(y, 2) * [f, 1, 1] for y in np.linspace(y0, y1, n)]
    [o.tubo([p, p + Z * h], .028, m, 4) for p in P]; [o.tubo([p + Z * h * k for p in P], .014, m, 3) for k in (.5, .96)]


# -- superestructura ----------------------------------------------------------------------------------------

def caseta(o, planta, z0, z1, incl=.1, m="arena_c", techo="cubierta", luces=None, canto="arena_o", semilla=1, salto=()):
    """Bloque del puente: chapas remendadas y, si `luces`, una fila de ojos de buey; algunos están encendidos (adentro hay estufa)."""
    b = Bloque(o, planta, z0, z1, incl, m, techo); rd = random.Random(semilla); H = z1 - z0
    for i in range(b.n):
        w = b.ancho(i)
        if w < .8 or i in salto:
            continue
        F = de_pared(o, b, i); n = max(1, round(w / 2.0))
        for j in range(n):
            if rd.random() < .32:
                F.placa(((j + .5) / n - .5) * w, 0, w / n * .92, H * .84, rd.choice(("arena", "arena", "arena_o", "remiendo", "hollin")), .045, .06)
        for v in ([luces] if isinstance(luces, float) else luces or ()):
            k = max(1, int(w / .62))
            for j in range(k):
                u = ((j + .5) / k - .5) * w * .94; q = F.q(u, (v - .5) * H, .055); disco(o, q, .16, "grafito", 0, 8); disco(o, q, .1, "brasa" if rd.random() < .25 else "vidrio", .03, 6)
    if canto:
        cornisa(b, .05, canto)
    return b


def ventanal(b, paredes, v=.58, h=.42, f=.92):
    """La timonera: vidrio corrido con parteluces."""
    for i in paredes:
        w = b.ancho(i) * f; F = de_pared(b.o, b, i); H = b.z1 - b.z0; F.placa(0, (v - .5) * H, w, h * 1.3, "hollin", .06, .05); F.placa(0, (v - .5) * H, w * .96, h, "vidrio", .02, .03, .055)
        n = max(1, int(w / .5)); [F.caja(((j + 1) / (n + 1) - .5) * w, (v - .5) * H, .05, h, .04, "arena_c", .07) for j in range(n)]


def cupula(o, p, R, m="oro_c", atomo_=True):
    """Radomo en forma de cúpula: tambor, bulbo de gajos y el átomo donde iría la cruz. Adentro gira una antena de verdad."""
    p = V(p, dtype=float); o.torno(tuple(p), [(R * .8, 0), (R * .8, R * .42), (R * .9, R * .44), (R * .9, R * .54), (R * .74, R * .58)], "arena_c", "z", 16, tapas=False)
    for g in range(8):
        w = 2 * math.pi * (g + .5) / 8; o.caja((0, 0, 0), (R * .2, .04, R * .26), "vidrio", r=rot("z", math.degrees(w) + 90), t=tuple(p + V([R * .8 * math.cos(w), R * .8 * math.sin(w), R * .22])))
    P = [(.74, .56), (.93, .72), (1.0, .95), (.94, 1.2), (.74, 1.47), (.45, 1.72), (.2, 1.92), (.07, 2.12), (.03, 2.4)]; o.torno(tuple(p), [(R * a, R * b) for a, b in P], m, "z", 16, tapas=False)
    for g in range(8):
        w = 2 * math.pi * g / 8; o.tubo([p + V([R * a * 1.005 * math.cos(w), R * a * 1.005 * math.sin(w), R * b]) for a, b in P[:-1]], R * .028, "bronce", 3)
    z = p + Z * R * 2.4; o.torno(tuple(z), [(.01, -R * .1), (R * .1, 0), (.01, R * .1)], "oro", "z", 8)
    if atomo_:
        atomo(Cara(o, tuple(z + Z * R * .55), X, Z), 0, 0, R * .5, "oro", r=R * .045, n=16); o.tubo([z, z + Z * R * .5], R * .04, "oro", 4)
    return p + Z * R * 3.4


def radar_v(o, juego="radar", hueso="radar", w=3.4, h=1.5):
    """La antena grande de dos caras, como una reja combada: gira. Origen en el eje, abajo."""
    o.en(juego, hueso); o.cil((0, 0, .15), .3, .3, "grafito", "z", 12); o.tubo([(0, 0, .2), (0, 0, h * .7 + .3)], .12, "acero", 6)
    for s in (1, -1):
        f = lambda u, v: V([w / 2 * u, s * (.34 + .28 * (1 - u * u)), .35 + h * (v + 1) / 2 + .0]); o.loft([[f(u, -1), f(u, 1)] for u in np.linspace(-1, 1, 7)[::-s]], "antena", tapas=False); o.loft([[f(u, -1) - Y * s * .05, f(u, 1) - Y * s * .05] for u in np.linspace(-1, 1, 7)[::s]], "hollin", tapas=False)
        for v in np.linspace(-1, 1, 6):
            o.tubo([f(u, v) + Y * s * .03 for u in np.linspace(-1, 1, 7)], .035, "arena_c", 3)
        for u in np.linspace(-1, 1, 7):
            o.tubo([f(u, -1) + Y * s * .02, f(u, 1) + Y * s * .02], .035, "arena_c", 3)
    [o.tubo([(0, 0, .5), (x, s * .45, .5)], .05, "grafito", 4) for x in (-w * .3, w * .3) for s in (1, -1)]


def asta(o, p, h=2.4):
    o.tubo([p, V(p) + Z * h], .05, "acero", 5); return tuple(V(p, dtype=float) + Z * h)


def bandera_mar(o, L=2.4, h=1.5):
    panio(o, "bandera", "bandera", L, h, [(0, 1, 0, 1, "tela_n")], lambda E: bandera_z(o, E, L, h))


# -- armas -----------------------------------------------------------------------------------------------------

def torre_z(o, n=2, L=5.2, r=.15, a=1.5, juego="torre", hueso="torre", hc="canon", num=""):
    """Torre principal: casamata angulosa con chapas de otros barcos y caños con manguito rojo. Origen en el anillo, frente +Y. Devuelve el alto del eje."""
    o.en(juego, hueso); o.cil((0, 0, .06), a * 1.02, .2, "grafito", "z", 22)
    b = Bloque(o, sim([(a * .72, a * 1.22), (a * 1.0, a * .5), (a * 1.08, -a * .75), (a * .74, -a * 1.42)]), .14, .14 + a * .92, [.14, .2, .24, .4, .24, .2, .14, .4], "arena", "arena_c"); z = b.z1; rd = random.Random(int(a * 100) + n)
    for i in range(b.n):
        w = b.ancho(i); F = de_pared(o, b, i); H = a * .92
        if i in (0, 6, 7):
            F.placa(0, 0, w * .92, H * .86, "arena_c" if i == 7 else "arena_o", a * .09, a * .12)
        else:
            k = 2 if w > a else 1; [F.placa(((j + .5) / k - .5) * w, 0, w / k * .9, H * .8, m, a * .05, a * .08) for j, m in zip(range(k), rd.sample(("arena_c", "remiendo", "arena_o", "hollin"), k))]
    T = Cara(o, (0, 0, z), X, Y); T.placa(0, -a * .3, a * 1.1, a * .9, "arena", a * .05, a * .1); T.escotilla(a * .4, -a * .5, a * .16, "arena_o", 0); o.caja((-a * .42, a * .12, z + a * .12), (a * .3, a * .36, a * .22), "arena_o", b=.03); o.caja((-a * .42, a * .31, z + a * .13), (a * .2, .02, a * .1), "lente")
    for s in (1, -1):                                             # telémetro
        o.cil((s * a * .98, -a * .75, z - a * .02), a * .13, a * .3, "arena_o", "x", 10); o.cil((s * a * 1.14, -a * .75, z - a * .02), a * .09, .03, "vidrio", "x", 10)
    if num:
        q = T.q(0, -a * .3, a * .05 + .012); rotulo(o, q, num, a * .55, "rotulo_o")
    zc = .14 + a * .44; o.en(juego, hc); paso = {1: 0, 2: a * .7, 3: a * .54}[n]; o.cil((0, a * .8, zc), a * .3, a * (.5 + .5 * (n - 1)), "grafito", "x", 14)
    for i in range(n):
        x = (i - (n - 1) / 2) * paso; y0 = a * .95; o.torno((x, y0, zc), [(r * 2.0, 0), (r * 2.0, L * .1), (r * 1.5, L * .16), (r * 1.42, L * .3), (r * 1.1, L * .31), (r * .86, L * .92)], "arena_o", "y", 12, tapas=False)
        o.torno((x, y0 + L * .5, zc), [(r * 1.0, 0), (r * 1.5, .02), (r * 1.5, L * .12), (r * 1.0, L * .125)], "remiendo", "y", 12, tapas=False); o.torno((x, y0 + L * .89, zc), [(r * .84, 0), (r * 1.4, .02), (r * 1.4, L * .09), (r * .62, L * .092), (r * .6, L * .02)], "hollin", "y", 12, tapas=False)
    return zc


KOR = dict(eje=(0, 0, .95), boca=(0, 1.9, .95))


def kortik(o, juego="chica", hueso="chica", hc="chica_canon"):
    """Defensa cercana: dos rotativas de seis caños, ocho tubos de misil y su radar, todo en un montaje."""
    o.en(juego, hueso); o.torno((0, 0, 0), [(.62, 0), (.62, .14), (.48, .2), (.42, .5), (.5, .56), (.5, .64), (.01, .66)], "arena_o", "z", 14, tapas=False); o.caja((0, -.1, .92), (.44, .74, .62), "arena_c", b=.06)
    o.torno((0, .12, 1.5), [(.02, -.14), (.3, -.02), (.36, .06), (.3, .04), (.02, -.08)], "arena", "y", 12, tapas=False); o.tubo([(0, -.1, 1.2), (0, 0, 1.5)], .07, "grafito", 5)
    o.en(juego, hc)
    for s in (1, -1):
        o.caja((s * .42, .05, .95), (.3, .8, .4), "arena", b=.05); o.cil((s * .42, .7, .92), .11, .6, "arena_o", "y", 10); [o.cil((s * .42 + .06 * math.cos(g), 1.3, .92 + .06 * math.sin(g)), .028, 1.1, "tubo", "y", 5) for g in np.arange(6) * math.pi / 3]; o.cil((s * .42, 1.6, .92), .1, .08, "hollin", "y", 10)
        for i in (0, 1):
            for j in (0, 1):
                o.cil((s * (.4 + .2 * i), .0, 1.27 + .2 * j), .09, 1.2, "remiendo" if (i + j) % 2 else "arena_o", "y", 8); o.cil((s * (.4 + .2 * i), .61, 1.27 + .2 * j), .07, .02, "hueco", "y", 8)


def revolver(o, R=1.05, n=8):
    """Lanzador vertical de tambor: ocho tapas en ronda, de las que sale siempre la que está arriba del tubo. Origen al ras de cubierta."""
    o.cil((0, 0, .06), R * 1.12, .12, "arena_o", "z", 24, b=.03); o.cil((0, 0, .14), R, .06, "hollin", "z", 24)
    for k in range(n):
        w = 2 * math.pi * k / n; c = (R * .7 * math.cos(w), R * .7 * math.sin(w), .2); o.cil(c, R * .235, .1, "tapa", "z", 12, b=.02); o.cil((c[0], c[1], .26), R * .1, .04, "remiendo" if k % 4 == 1 else "arena_o", "z", 8)
    o.cil((0, 0, .22), R * .28, .14, "remiendo", "z", 12, b=.02)


def salva_vertical(o, lugares, SAL, R=.5, m="tapa"):
    """Escotillones redondos: se abren los que tienen misil. lugares: [(x, y, z, nombre o None)]; bisagra del lado de afuera."""
    o.en("marco", "hull"); o.cil((0, 0, .03), R * 1.18, .12, "arena_o", "z", 18); o.cil((0, 0, .1), R * .96, .02, "negro", "z", 18)
    o.en("escotilla", "tapa"); o.torno((0, 0, .1), [(R, 0), (R, .12), (R * .8, .2), (.01, .23)], m, "z", 18); o.caja((-R, 0, .12), (.18, R * .7, .16), "grafito"); o.cil((0, 0, .32), R * .16, .05, "remiendo", "z", 8)
    o.copias["marco"], o.copias["escotilla"] = [], []
    for x, y, z, n in lugares:
        M = mat(rot("z", 180 if x > 0 else 0), (x, y, z)); o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(n)))


def bisagra(x, y, z, R=.5):
    """Bisagra para la lista de Salva, que calza con `salva_vertical`."""
    return (x + (R if x > 0 else -R), y, z + .12), "y", 108 if x > 0 else -108


def contenedor(o, L=6.6, R=.72):
    """Tubo grande de misil contra buques, de los de las bandas del Slava. Origen en el centro, boca +Y; la tapa va aparte."""
    o.torno((0, 0, 0), [(R * .9, -L / 2), (R, -L / 2 + .12), (R, L / 2 - .5), (R * 1.08, L / 2 - .48), (R * 1.08, L / 2), (R * .92, L / 2), (R * .9, L / 2 - .5), (.01, L / 2 - .52)], "arena", "y", 14, tapas=False); o.cil((0, -L / 2, 0), R * .9, .06, "hollin", "y", 14)
    for t in (-.3, .02, .34):
        o.torno((0, L * t, 0), [(R, -.1), (R * 1.09, -.08), (R * 1.09, .08), (R, .1)], "arena_o", "y", 14, tapas=False)
    o.torno((0, L * .23, 0), [(R * 1.01, -.24), (R * 1.03, -.22), (R * 1.03, .22), (R * 1.01, .24)], "remiendo", "y", 14, tapas=False)


def tapa_contenedor(o, R=.72):
    """Tapa abombada roja; origen en el centro de la boca."""
    o.torno((0, 0, 0), [(R * 1.06, .01), (R * 1.06, .12), (R * .82, .3), (R * .4, .4), (.01, .43)], "remiendo", "y", 14, tapas=False); o.cil((0, .02, 0), R * 1.04, .03, "hueco", "y", 14); o.caja((0, .1, R * 1.08), (.5, .2, .16), "grafito"); o.cil((0, .44, 0), .12, .06, "oro", "y", 8)
