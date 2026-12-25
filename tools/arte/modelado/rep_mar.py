"""Marina de la República Última (2026-12-26): una flota de río y de Grandes Lagos hecha por los que levantan silos. Los cascos son de hormigón de fibra, como los buques de cemento de las
dos guerras del siglo XX, y se cuelan en los mismos encofrados. Rasgos de familia: costillas de muralla en la banda, canto y faja de trigo, torres que son un silo bajo, borda electrificada
(contra abordajes) y una torre de reja con su bobina. La defensa cercana también es de corriente: un cañón de arco."""
from lib_mar import MATS as _L, banda_q, girar, piso_q
from asc_estilo import blindaje, panelear, raya
from efe_estilo import Prisma, Salva, cornisa, escotilla, misil, ribete
from aereo import plano, sobre
from naval import *
from rep_tierra import *
from rep_tierra import MATS as _T
from comun import Bateria
from zjp_estilo import ancla, bitas, octogono                 # después de rep_tierra, que trae otra `ancla`

Cara.remaches = False
MAR = True
PISO = 0.
TEXTURAS = (2048, 1024, 1024)
_h = lambda c, c2, **k: dict(c=c, c2=c2, cm=.35, cu=.5, cb=.14, r=.88, me=0., g=.7, s=1.15, ba=0., pan=.95, pl=.5, fi=(200, 196, 186)) | k
MATS = _L | _T | {
    "casco": _h((166, 162, 151), (149, 145, 135)), "casco2": _h((82, 87, 78), (71, 76, 68), fi=(150, 152, 142)), "arena": _h((166, 162, 151), (149, 145, 135)), "arena_c": _h((186, 182, 170), (170, 166, 155), fi=(210, 206, 196)),
    "arena_o": _h((82, 87, 78), (71, 76, 68), fi=(150, 152, 142)), "cubierta": _h((104, 106, 98), (93, 95, 88), g=.5, pan=1.1), "vuelo": _h((88, 91, 83), (79, 82, 75), g=.45, pan=1.2), "fondo": dict(c=(116, 58, 38), r=.7, g=.6, s=1.2, ba=0.), "faja": dict(c=(38, 41, 37), r=.7, g=.3, s=1., ba=0.),
    "trigo": TRIGO | dict(cm=.6, g=.9), "galva": dict(c=(158, 162, 160), c2=(138, 143, 143), cm=.7, cu=.5, cb=.25, r=.42, me=.55, g=.6, s=1.1, ba=0., ox=.14, fi=(206, 208, 206)), "tapa": _h((172, 169, 159), (156, 153, 144)), "acero": dict(c=(128, 131, 128), r=.42, me=.5, g=.5, s=.9, ba=0.),
    "campo1": pintura((176, 148, 74)), "campo2": pintura((92, 106, 62)), "campo3": pintura((126, 112, 78)), "campo4": pintura((70, 84, 58)), "bandera": tela((218, 168, 40)), "ladrillo": _h((132, 74, 54), (118, 64, 46), fi=(176, 116, 92)), "luz_r": dict(c=(214, 40, 30), r=.3, g=0., s=.1, ba=0.),
}
ANIMS = CUADROS_MAR


# -- casco -------------------------------------------------------------------------------------------------

def modelar(o, N, juego="casco", lineas=(1.0,), **k):
    """Media banda de hormigón: cinta y trancanil de trigo."""
    N.modelar(o, juego, **{**dict(bajo="casco", alto="casco", cub="cubierta", borde="trigo", fondo="fondo", faja="faja"), **k})
    for u in lineas:
        N.filete(o, u, .06, "arena_o", y1=N.y[-1] + .02)


def costillas(o, N, ys, u0=.35, u1=1.9, e=.34, a=.5, m="arena_c"):
    """Contrafuertes de muralla en la banda (van en un juego espejado)."""
    for y in ys:
        n = N.marco(y, .8)[1]; L = []
        for d in (a / 2, -a / 2):
            P = [N.lado(y + d, u) for u in (u0, 1.0, u1)]; Q = [P[0] + n * e * .35, P[1] + n * e, P[2] + n * e * .9]
            L.append([P[0] - n * .1, *Q, P[2] - n * .1, P[1] - n * .1])
        o.loft(L, m)


def pixeles_banda(o, N, y, u, n, semilla, c=.24, g=.1):
    """Manchas de cuadraditos pintadas en las dos bandas (juego sin espejar)."""
    rd = random.Random(semilla); G = []
    for _ in range(n):
        m = rd.choice(("px1", "px1", "px2", "px3")); x, z = rd.randint(-6, 6) * c, rd.randint(-1, 1) * c
        G += [(m, x + rd.randint(-3, 3) * c, z + rd.randint(-1, 1) * c, rd.choice((1, 2, 3)) * c) for _ in range(5)]
    for s in (1, -1):
        q = banda_q(N, y, u, s, g)
        for j, (m, x, z, a) in enumerate(G):
            poli(o, lambda p, r, k=0.: q(x + p, z + r, .002 * j + k), [(-a / 2, -c / 2), (a / 2, -c / 2), (a / 2, c / 2), (-a / 2, c / 2)], m)


def sello_banda(o, N, y, u, R, g=.1):
    for s in (1, -1):
        columna(o, banda_q(N, y, u, s, g), R)


def rotulo_banda(o, N, y, u, txt, h, m="blanco_p", g=.1):
    for s in (1, -1):
        rotulo(o, banda_q(N, y, u, s, g), txt, h, m)


def valla(o, P, h=.42, m="acero"):
    """Borda electrificada: postes, aisladores y dos hilos. Barata: hay muchas."""
    P = [V(p, dtype=float) for p in P]
    for p in P:
        o.tubo([p, p + Z * h], .026, "galva", 4)
        for k in (.5, .95):
            o.cil(tuple(p + Z * h * k), .06, .09, "loza", "z", 4)
    for k in (.5, .95):
        o.tubo([p + Z * h * k for p in P], .012, m, 3)


def valla_borda(o, N, y0, y1, paso=2.1, f=.93, h=.42):
    n = max(2, int(round(abs(y0 - y1) / paso)) + 1); valla(o, [N.lado(y, 2) * [f, 1, 1] for y in np.linspace(y0, y1, n)], h)


# -- superestructura ----------------------------------------------------------------------------------------

def de_pared(o, b, i, u=.5, v=.5, k=0.):
    """La pared i de un Bloque como Cara."""
    p, a, c, n = b.pared(i, u, v); return Cara(o, p + n * k, a, c)


def tronera_m(F, u, v, w=.7, h=.3, luz="hueco"):
    """Tronera de mar: marco, ranura y visera."""
    F.placa(u, v, w, h, "arena_o", .07, .05, 0, .015); F.caja(u, v - .02, w * .78, h * .4, .02, luz, .07); F.caja(u, v + h * .4, w * .95, .07, .2, "arena_c", .03, .015)


def bunker(o, planta, z0, z1, incl=.12, techo="cubierta", nervios=1.7, ventana=None, m="arena", canto="trigo", nv=(.0, 1.), e=.14, salto=()):
    """Caseta de hormigón: paredes lisas con nervios de contrafuerte cada tanto, canto de trigo. ventana: altura (0 a 1) de una fila de troneras."""
    b = Bloque(o, planta, z0, z1, incl, m, techo); H = z1 - z0
    for i in range(b.n):
        w = b.ancho(i)
        if w < .6 or i in salto:
            continue
        k = max(1, int(round(w / nervios))); F = de_pared(o, b, i)
        for j in range(k + 1):
            u = (j / k - .5) * w * .97; F.caja(u, H * ((nv[0] + nv[1]) / 2 - .5) - .02, .2, H * (nv[1] - nv[0]) * .99, e, "arena_c")
        if ventana is not None:
            for j in range(k):
                tronera_m(F, ((j + .5) / k - .5) * w * .97, (ventana - .5) * H, min(1.0, w / k * .66), .32, "vidrio")
    if canto:
        cornisa(b, .05, canto)
    return b


def reja(o, c, r0, r1, h, n=4, patas=4, g=.07, m="galva", fase=None):
    """Torre de reja, de molino."""
    x, y, z = c; fase = math.pi / patas if fase is None else fase; Q = [(math.cos(fase + 2 * math.pi * i / patas), math.sin(fase + 2 * math.pi * i / patas)) for i in range(patas)]
    P = lambda i, k: V([x + Q[i % patas][0] * (r0 + (r1 - r0) * k / n), y + Q[i % patas][1] * (r0 + (r1 - r0) * k / n), z + h * k / n])
    for i in range(patas):
        o.tubo([P(i, 0), P(i, n)], g, m, 5)
        for k in range(n):
            a, b = (i, i + 1) if (i + k) % 2 else (i + 1, i); o.tubo([P(a, k), P(b, k + 1)], g * .55, m, 3); o.tubo([P(i, k + 1), P(i + 1, k + 1)], g * .6, m, 3)


def bobina_m(o, p, H, R, toro=2.0, r=None, eje=Z, punta=.5, gajos=14, pie=True):
    """La bobina, en escala de barco: zócalo, tres aisladores, primario, secundario acanalado de cobre y toro. Devuelve la punta."""
    p, e = V(p, dtype=float), unir(eje); r = r or R * .5; o.mover(mat(base_z(e), p)); z = .0
    if pie:
        o.cil((0, 0, R * .1), R * 1.8, R * .2, "arena_o", "z", gajos)
        for g in range(4):
            w = math.pi / 4 + g * math.pi / 2; o.torno((R * 1.35 * math.cos(w), R * 1.35 * math.sin(w), R * .2), [(R * .2, 0), (R * .34, R * .12), (R * .2, R * .24), (R * .34, R * .36), (R * .18, R * .5)], "loza", "z", 7, tapas=False)
        o.cil((0, 0, R * .78), R * 1.65, R * .16, "arena_o", "z", gajos); z = R * .86
        for i in range(3):
            aro(o, R * (1.25 + .17 * i), R * .07, z + R * (.12 + .16 * i), "cobre", gajos, 4)
    n = max(4, min(13, int((H - z) / (R * .34)))); P = [(R * .92, z)]
    for i in range(n):
        a = z + (H - z) * i / n; P += [(R * .88, a + .01), (R, a + (H - z) / n * .55)]
    o.torno((0, 0, 0), P + [(R * .88, H)], "cobre", "z", gajos, tapas=False)
    for q in (z + .02, H - R * .22):
        o.torno((0, 0, q), [(R * .9, 0), (R * 1.1, 0), (R * 1.1, R * .2), (R * .9, R * .2)], "negro2", "z", gajos, tapas=False)
    aro(o, R * toro, r, H + r * .8, "toro", gajos + 6, 8); o.cil((0, 0, H + r * .7), R * toro - r * .5, r * .3, "arena_o", "z", gajos)
    q = H + r * 1.0; o.cil((0, 0, q + punta / 2), R * .09, punta, "cobre", "z", 5); o.torno((0, 0, q + punta), [(.02, -R * .16), (R * .17, -R * .06), (R * .17, R * .06), (.02, R * .16)], "cobre", "z", 7); o.volver()
    return p + e * (q + punta)


def casquete(o, c, R, k=.72, m="cobre", costillas_=12, toro=True):
    """Cúpula de Wardenclyffe: casquete de cobre con costillas de aluminio y su toro. c: centro del plano del borde."""
    c = V(c, dtype=float); o.torno(tuple(c), [(R * math.cos(t), R * k * math.sin(t)) for t in np.linspace(0, math.radians(84), 6)], m, "z", 24, tapas=False)
    o.torno(tuple(c), [(.01, -.05), (R * .98, -.05)], "arena_o", "z", 24, tapas=False)
    if toro:
        o.torno(tuple(c), [(R - .1, -.14 * R), (R + .07 * R, -.1 * R), (R + .12 * R, 0), (R + .07 * R, .1 * R), (R - .04 * R, .13 * R)], "toro", "z", 24, tapas=False)
    for g in range(costillas_):
        w = 2 * math.pi * g / costillas_; o.tubo([c + V([R * 1.01 * math.cos(t) * math.cos(w), R * 1.01 * math.cos(t) * math.sin(w), R * 1.01 * k * math.sin(t)]) for t in np.linspace(.1, 1.42, 5)], R * .025, "toro", 3)
    z = c + Z * R * k; o.cil(tuple(z), R * .16, R * .1, "toro", "z", 10); o.tubo([z, z + Z * R * .7], R * .03, "cobre", 5); o.torno(tuple(z + Z * R * .7), [(.02, -R * .08), (R * .08, 0), (.02, R * .08)], "cobre", "z", 7)
    return z + Z * R * .78


def techo_chapa(o, w, y0, y1, z, h, x=0., vuelo=.18, n=None):
    """Techo a dos aguas de chapa acanalada."""
    n = n or int((y0 - y1) / .34)
    for s in (1, -1):
        a, b = V([x + s * (w + vuelo), 0, z - .06]), V([x, 0, z + h]); P = [a + Y * (y0 + vuelo), a + Y * (y1 - vuelo), b + Y * (y1 - vuelo), b + Y * (y0 + vuelo)]
        lamina(o, P if s > 0 else P[::-1], V([s * h, 0, w]), "galva", e=.05, dorso="arena_o")
        for i in range(n):
            y = y1 + (y0 - y1) * (i + .5) / n; o.tubo([a + Y * y + Z * .04, b + Y * y + Z * .04], .035, "galva", 3)
    for y, s in ((y0, 1), (y1, -1)):
        o.malla([(x - w, y, z - .02), (x + w, y, z - .02), (x, y, z + h - .02)], [(0, 1, 2)[::-s]], "arena_c")


def silo_m(o, p, R, H, m="galva", gajos=18, n=None, tapa=True, faja=True):
    """Silo a escala de barco."""
    p = V(p, dtype=float); n = n or max(3, min(7, int(H / .42))); o.torno(tuple(p), ondas(R, 0, H, n, min(.05, R * .06)) if m == "galva" else [(R, 0), (R, H)], m, "z", gajos, tapas=False)
    if m != "galva":
        [o.torno(tuple(p + Z * H * k), [(R, 0), (R + .06, .02), (R + .06, .14), (R, .16)], "arena_c", "z", gajos, tapas=False) for k in (.02, .36)]
    if faja:
        o.torno(tuple(p + Z * H * .72), [(R + .04, 0), (R + .08, .02), (R + .08, min(.5, H * .16)), (R + .04, min(.52, H * .17))], "trigo", "z", gajos, tapas=False)
    if tapa:
        o.torno(tuple(p + Z * H), [(R + .1, -.08), (R + .1, .06), (R * .3, .06 + R * .32), (.01, .08 + R * .34)], "arena_o" if m != "galva" else "galva", "z", gajos, tapas=False)


# -- armas -----------------------------------------------------------------------------------------------------

def torre_silo(o, n=2, L=5.4, r=.15, a=1.5, juego="torre", hueso="torre", hc="canon", num=""):
    """Torre principal: un silo bajo de chapa con tapa de hormigón y cañones de los de siempre. Origen en el anillo, frente +Y. Devuelve el alto del eje."""
    o.en(juego, hueso); h = a * .78; q = 22
    o.torno((0, 0, 0), [(a * .94, 0), (a * 1.07, .04), (a * 1.07, h * .16)], "arena_o", "z", q, tapas=False); o.torno((0, 0, 0), ondas(a, h * .16, h * .42, 2, a * .025), "galva", "z", q, tapas=False)
    o.torno((0, 0, 0), [(a * 1.01, h * .42), (a * 1.05, h * .44), (a * 1.05, h * .62), (a * 1.01, h * .64)], "trigo", "z", q, tapas=False); o.torno((0, 0, 0), ondas(a, h * .64, h * .86, 2, a * .025), "galva", "z", q, tapas=False)
    o.torno((0, 0, 0), [(a * 1.08, h * .86), (a * 1.08, h * .97), (a * .74, h * 1.12), (.01, h * 1.16)], "arena", "z", q, tapas=False)
    zc, w = h * .56, a * {1: .8, 2: 1.35, 3: 1.72}[n]
    F = Cara(o, (0, a * .84, zc), -X, Z); F.placa(0, 0, w, h * .92, "arena_o", a * .16, a * .12)
    for s in (1, -1):                                             # hombreras y contrapeso
        G = Cara(o, (s * (w / 2 + a * .1), a * .62, zc), rot("z", -s * 38) @ (-X), Z); G.placa(0, 0, a * .62, h * .98, "arena_c", a * .16, a * .1)
    o.caja((0, -a * 1.0, h * .6), (a * 1.25, a * .5, h * .72), "arena", b=.06); T = Cara(o, (0, 0, h * 1.1), X, Y)
    o.cil((a * .36, -a * .28, h * 1.16), a * .19, .1, "arena_o", "z", 8); o.caja((-a * .4, a * .24, h * 1.16), (a * .3, a * .34, a * .2), "arena_o", b=.03); o.caja((-a * .4, a * .42, h * 1.17), (a * .2, .02, a * .1), "lente")
    if num:
        rotulo(o, Cara(o, (0, -a * 1.25, h * .6), X, Z).q(0, 0, .02), num, h * .4, "trigo_p")
    o.en(juego, hc); paso = {1: 0, 2: a * .66, 3: a * .56}[n]
    for i in range(n):
        x = (i - (n - 1) / 2) * paso; o.torno((x, 0, zc), [(r * 1.7, a * .86), (r * 1.95, a * .92), (r * 1.95, a * 1.0 + L * .2), (r * 1.4, a * 1.0 + L * .25)], "arena", "y", 12, tapas=False); o.torno((x, a * 1.0 + L * .1, zc), [(r * 1.95, 0), (r * 2.15, .01), (r * 2.15, L * .05), (r * 1.95, L * .052)], "trigo", "y", 12, tapas=False)
        o.torno((x, a, zc), [(r * 1.15, L * .2), (r * .86, L * .9)], "tubo", "y", 10, tapas=False); o.torno((x, a + L * .55, zc), [(r * .98, 0), (r * 1.25, .01), (r * 1.25, L * .03), (r * .98, L * .032)], "trigo", "y", 10, tapas=False)
        o.torno((x, a + L * .88, zc), [(r * .8, 0), (r * 1.4, L * .015), (r * 1.4, L * .1), (r * 1.1, L * .12), (r * .6, L * .12), (r * .6, L * .04)], "tubo", "y", 10, tapas=False)
    return zc


ARC = dict(eje=(0, 0, .92), boca=(0, 2.35, .92))


def canon_arco(o, juego="chica", hueso="chica", hc="chica_canon"):
    """Defensa cercana: cañón de arco sobre un pedestal de silo. Tira una descarga por un camino que abre el láser."""
    o.en(juego, hueso); o.torno((0, 0, 0), [(.62, 0), (.62, .12), (.5, .16), *ondas(.48, .16, .5, 2, .025), (.56, .5), (.56, .58), (.01, .6)], "galva", "z", 10, tapas=False); o.torno((0, 0, .5), [(.57, 0), (.58, .08)], "trigo", "z", 10, tapas=False)
    for s in (1, -1):
        o.caja((s * .42, -.02, .84), (.14, .6, .62), "arena", b=.05); o.cil((s * .5, 0, .92), .13, .06, "trigo", "x", 8)
    o.caja((0, -.42, .86), (.62, .3, .46), "arena_o", b=.05)
    o.en(juego, hc); o.caja((0, .02, .92), (.6, .6, .5), "arena_o", b=.06); bobina_m(o, (0, .3, .92), 1.35, .2, toro=1.75, r=.1, eje=Y, punta=.32, gajos=7, pie=False); o.torno((0, .36, .92), [(.24, 0), (.34, .02), (.34, .12), (.24, .14)], "trigo", "y", 10, tapas=False)
    o.cil((0, .3, 1.26), .1, .7, "arena_c", "y", 8); o.cil((0, .66, 1.26), .07, .03, "lente", "y", 8)


def rayo_m(o, juego, golpes, semilla=1, r=.075, ramas=2):
    """`rayo` a escala de barco: quiebres más largos, que de lejos se leen igual y pesan la mitad."""
    rd = random.Random(semilla); o.en(juego, juego)
    for a, b in golpes:
        a, b = V(a, dtype=float), V(b, dtype=float); L = float(np.linalg.norm(b - a)); P = zigzag(rd, a, b, max(5, min(9, int(L / 1.1))), .07); o.tubo(P, r, "arco", 3)
        for _ in range(ramas):
            q = P[rd.randint(1, len(P) - 2)]; d = unir(b - a + V([rd.uniform(-1, 1), rd.uniform(-1, 1), rd.uniform(-1, 1)]) * L * .8); o.tubo(zigzag(rd, q, q + d * L * rd.uniform(.22, .4), 3, .12), r * .6, "arco2", 3)


class Arcos:
    """Descargas de los cañones de arco: dos dibujos que se alternan, todos los cañones a la vez."""

    def __init__(s, bat, L=9., hueso="arco", z=3.):
        s.bat, s.L, s.h, s.z = bat, L, hueso, z

    def colocar(s, o):
        for k, l in enumerate("ab"):
            j = f"{s.h}_{l}"; rayo_m(o, j, [((0, 0, 0), (1.2 - 2.4 * k, s.L, 1.6 + k)), ((0, 0, 0), (-.8 + 1.6 * k, s.L * .7, .4 + 1.6 * k))], 71 + k, .05, 1); o.copias[j] = [(s.bat.M(it) @ mat(None, s.bat.boca), igual) for it in s.bat.lista]; o.libres = (o.libres or set()) | {j}

    def huesos(s, H):
        for l in "ab":
            H[f"{s.h}_{l}"] = ("hull", (0, 0, s.z))

    def salta(s, *C):
        """Cuadros en que tira: una ráfaga de ocho desde cada uno de C."""
        return {f"{s.h}_a": tuple(c + k for c in C for k in (0, 2, 5, 7)), f"{s.h}_b": tuple(c + k for c in C for k in (1, 3, 6))}


def tambor(o, R=1.0, L=2.6, juego="tambor", hueso="tambor"):
    """La hormigonera de cohetes del camión, en su versión de mar: origen en el eje, boca hacia +Y."""
    o.en(juego, hueso); o.torno((0, 0, 0), [(R * .5, -L * .5), (R * .86, -L * .4), (R, -L * .1), (R, L * .2), (R * .86, L * .5)], "galva", "y", 18, tapas=False); o.torno((0, 0, 0), [(R * 1.0, -.1 * L), (R * 1.07, -.09 * L), (R * 1.07, .09 * L), (R * 1.0, .1 * L)], "trigo", "y", 18, tapas=False)
    o.torno((0, 0, 0), [(R * .86, L * .5), (R * .92, L * .5), (R * .92, L * .42)], "arena_o", "y", 18, tapas=False); o.cil((0, L * .47, 0), R * .86, .06, "arena_o", "y", 18); o.cil((0, -L * .52, 0), R * .5, .16, "arena_o", "y", 12)
    for x, z in [(0, 0)] + [(R * .56 * math.cos(math.pi / 3 * k), R * .56 * math.sin(math.pi / 3 * k)) for k in range(6)]:
        o.torno((x, L * .5, z), [(R * .24, 0), (R * .24, .08), (R * .19, .08), (R * .19, .02)], "grafito", "y", 9, tapas=False); o.cil((x, L * .5 + .02, z), R * .19, .02, "hueco", "y", 9)


CANOS_T = [(0, 0)] + [(.56 * math.cos(math.pi / 3 * k), .56 * math.sin(math.pi / 3 * k)) for k in range(6)]


def fumigador(o, juego="avion", hueso="hull"):
    """El avión de campo de la República, sin nadie arriba: ala recta y baja, nariz larga y la barra de fumigar debajo. Nariz +Y, 2,3 de largo; origen en la cubierta."""
    o.en(juego, hueso); k = len(o.partes); c = .42
    S = [(1.15, .07, .07), (1.05, .15, .15), (.5, .17, .19), (.05, .17, .26), (-.35, .13, .17), (-1.1, .04, .07)]; A = [math.radians(g) for g in (-90, -40, 0, 45, 90)]
    o.loft([[V([w * math.cos(t), y, c + h * math.sin(t)]) for t in A] for y, w, h in S], "trigo"); plano(o, [(.1, .42, -.1, c - .1, .09), (1.45, .36, -.04, c - .02, .06)], "trigo", "arena_c"); plano(o, [(.02, -.82, -1.12, c + .06, .04), (.5, -.88, -1.1, c + .06, .03)], "trigo", "arena_c")
    o.malla([(1.0, .4, c + .045), (1.2, .39, c + .035), (1.2, -.05, c + .03), (1.0, -.06, c + .03)], [(0, 3, 2, 1)], "verde_p"); o.tubo([(.15, -.16, c - .2), (1.3, -.14, c - .14)], .018, "cobre", 3); o.tubo([(.42, .16, 0.06), (.42, .16, c - .08)], .025, "acero", 4); o.cil((.42, .16, .07), .07, .05, "goma", "x", 8)
    espejar(o, k)
    o.malla([(0, -.78, c + .06), (0, -1.14, c + .05), (0, -1.18, c + .44), (0, -.98, c + .44)], [(0, 1, 2, 3), (3, 2, 1, 0)], "trigo"); o.caja((0, .12, c + .27), (.14, .3, .1), "vidrio", b=.03); o.cil((0, 1.17, c), .05, .1, "acero", "y", 6)
    for g in (0, 90):
        o.caja((0, 0, 0), (.62, .02, .06), "grafito", r=rot("y", g + 20), t=(0, 1.18, c))
    o.caja((0, -1.0, .2), (.03, .04, .3), "acero")


def bandera_rep(o, L=2.0, h=1.25):
    panio(o, "bandera", "bandera", L, h, [(0, 1, 0, 1, "tela_t")], lambda E: columna(o, E, h * .43, disc=False))


def cielo(o, h, p, golpes, semilla, r=.09, ramas=3):
    """Descarga grande desde la punta p. golpes: destinos relativos."""
    rayo_m(o, h, [((0, 0, 0), g) if len(g) == 3 else g for g in golpes], semilla, r, ramas); o.copias[h] = [(mat(None, p), igual)]; o.libres = (o.libres or set()) | {h}

