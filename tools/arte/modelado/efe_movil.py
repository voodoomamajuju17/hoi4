"""Móvil del EFE, los Aguará: caballería de verdad, dos montas robot de cuatro patas con su granadero. Todas las demás naciones andan en moto; en el monte cerrado y en el estero
una rueda no entra, una pata sí. El nombre es del aguará guazú, el zorro zancudo del pastizal: patas largas y negras, lomo corto. No tiene cara: adelante va una ametralladora
con su óptica, y la crin es el radiador. A los costados lleva guardamontes, como los gauchos de Güemes: allá eran alas de cuero contra las espinas, acá son de bioacero y
cubren las piernas de quien monta. Poncho térmico y casco con la franja de bronce, los mismos de la infantería. El primero carga alforjas y radio; el segundo, cuatro
municiones merodeadoras."""
from efe_tierra import *
from efe_tierra import _chaikin, _v

ANIMS = FASES
VISTAS = {"tres_cuartos": ((-26, 38, 15), (0, 0, 4.3), 100), "arriba": ((-20, 26, 38), (0, 0, 3), 95), "costado": ((44, 5, 8), (0, 0, 4.3), 100), "atras": ((25, -36, 17), (0, 0, 4.2), 100), "frente": ((-9, 44, 7), (0, 0, 4.3), 105)}
MATS = MATS | {"poncho": _v((104, 106, 76), (64, 76, 54), r=.95, g=0., cm=.8, cu=.5, cb=.03, s=.8, ba=.3), "tela": _v((62, 70, 56), (50, 58, 47), r=.95, g=0., s=.7, ba=.3), "cuero": _v((66, 50, 36), r=.7, g=.3, fi=(120, 94, 66)),
               "media": _v((35, 38, 37), r=.55, me=.2, g=.35, s=.7, fi=(86, 90, 86))}
for _k in ("arena", "arena_c", "escama", "escama_o"):
    MATS[_k] = MATS[_k] | dict(cm=.42)
LETRAS["Á"] = [*LETRAS["Α"], (.35, 1.22, .8, 1.42)]
SITIO = {"1": mat(rot("z", 6), (-3.1, 2.5, 0)), "2": mat(rot("z", -5), (3.1, -2.7, 0))}
XP = 1.2
#        cadera        rodilla       muñeca/garrón  pie, en (y, z)
PATA = {"d": ((2.3, 4.9), (1.5, 3.8), (2.0, 1.75), (1.82, .3)), "t": ((-2.0, 4.95), (-1.15, 3.6), (-2.85, 2.1), (-2.4, .3))}
FASE = {("d", "D"): 0., ("t", "I"): .03, ("d", "I"): .5, ("t", "D"): .53}  # trote: van juntas las patas cruzadas
ARMA = V([0, 4.2, 6.02]); ASIENTO = V([0, -.35, 6.02]); LEAN = mat(rot("x", -13), ASIENTO); CUELLO = (LEAN @ V([0, 0, 1.82, 1]))[:3]; LANZA = V([0, -2.55, 5.95])


class Manga:
    """Cuerpo liso alrededor de una línea: pts los centros, R los radios (a lo ancho, a lo hondo). (s, t) ubica un punto: s de 0 a 1 a lo largo, t en grados (0 = `ref`)."""

    def __init__(s, o, pts, R, it=2, ref=X, ex=2.):
        G = _chaikin(np.column_stack([V(pts, dtype=float), V(R, dtype=float)]), it); s.o, s.c, s.r, s.ref, s.ex = o, G[:, :3], G[:, 3:], V(ref, dtype=float), ex
        L = np.linalg.norm(np.diff(G, axis=0), axis=1); s.k = np.concatenate([[0], np.cumsum(L)]); s.L = s.k[-1]; s.k = s.k / s.L

    def eje(s, v):
        f = lambda A, v: V([np.interp(v, s.k, A[:, i]) for i in range(A.shape[1])]); a, b = max(0, v - .04), min(1, v + .04)
        d = unir(f(s.c, b) - f(s.c, a)); x = unir(s.ref - d * (s.ref @ d)); return f(s.c, v), f(s.r, v), x, np.cross(d, x)

    def __call__(s, v, t, k=0.):
        c, r, x, y = s.eje(v); t = math.radians(t); e = 2 / s.ex; p = lambda w: math.copysign(abs(w) ** e, w); return c + x * (r[0] + k) * p(math.cos(t)) + y * (r[1] + k) * p(math.sin(t))

    def modelar(s, m, n=12, tapas=True):
        s.o.loft([[s(v, t) for t in np.linspace(0, 360, n + 1)] for v in s.k], m, tapas=tapas)

    def coraza(s, v0, v1, t0, t1, m="escama", g0=.03, g1=.1, bow=.25, canto=True, nu=4, nv=2, e=.06, borde=.05):
        """Chapa curva encima, de v0 (metida) a v1 (salida)."""
        a = abs(t1 - t0) * math.pi / 180 * float(np.mean(s.r)); lamina_curva(s.o, lambda u, v, g: s(v0 + (v1 - v0) * v * (1 - bow * u * u * v), t0 + (t1 - t0) * (u + 1) / 2, g0 + (g1 - g0) * v + g), m, canto, nu, nv, e, abs(v1 - v0) * s.L, a, borde)


def _s(w, z0, z1):
    h = z1 - z0; return [(0, z0), (w * .62, z0 + .04 * h), (w, z0 + .4 * h), (w * .97, z0 + .62 * h), (w * .72, z0 + .9 * h), (w * .3, z1), (0, z1 + .03)]


SEC = [(3.35, _s(.5, 4.55, 5.35)), (2.95, _s(.88, 4.15, 5.75)), (2.1, _s(1.02, 3.95, 5.95)), (.9, _s(.9, 4.12, 5.75)), (-.6, _s(.82, 4.28, 5.62)), (-1.8, _s(1.0, 4.1, 5.72)), (-2.85, _s(.84, 4.3, 5.62)), (-3.35, _s(.5, 4.6, 5.35))]


# -- la monta ----------------------------------------------------------------------------------------------------------

def articulacion(o, c, R, w, m="arena_o", eje="canto"):
    y, z = c; g = R > .4; o.cil((XP, y, z), R, w, "media", "x", 18 if g else 12, b=.04 if g else 0)
    for s in (1, -1):
        o.cil((XP + s * w * .5, y, z), R * .84, .08, m, "x", 16 if g else 10, b=.025 if s > 0 else 0)
    o.cil((XP + w * .5 + .06, y, z), R * .34, .06, eje, "x", 8); g and [o.bulon((XP + w * .5 + .045, y + R * .6 * math.cos(t), z + R * .6 * math.sin(t)), X, "acero", .035, .03) for t in np.linspace(0, 2 * math.pi, 7)[:-1]]


def tramo(o, a, b, R, m, x=XP, n=10):
    """Hueso liso entre dos articulaciones; R: [(fracción, medio ancho, medio fondo, corrimiento hacia adelante)]."""
    a, b = V([x, *a]), V([x, *b]); d = unir(b - a); ade = V([0, -d[2], d[1]]); M = Manga(o, [a + (b - a) * f + ade * c for f, _, _, c in R], [(p, q) for _, p, q, _ in R], 1); M.modelar(m, n); return M, ade


def patas(o):
    for n, (A, B, C, D) in PATA.items():
        s = 1 if n == "d" else -1; ang = 0
        o.en("muslo_" + n, "muslo_" + n); articulacion(o, A, .47, .5, "arena")
        M, ade = tramo(o, A, B, ((.12, .27, .4, 0), (.4, .3, .47, .02), (.72, .25, .36, 0), (.95, .2, .26, 0)), "arena"); M.coraza(.1, .86, -78, 78, "escama", .03, .1, .35)
        o.en("cana_" + n, "cana_" + n); articulacion(o, B, .33, .5, "grafito", "acero")
        M, ade = tramo(o, B, C, ((.06, .2, .27, 0), (.25, .22, .3, -.02 * s), (.6, .16, .2, 0), (.96, .14, .17, 0)), "media"); M.coraza(.08, .52, -80, 80, "escama_o", .02, .08, .5)
        b, c = V([XP, *B]), V([XP, *C]); at = -ade * .33 * s if n == "t" else -ade * .3
        for d in (.11, -.11):
            o.tubo([b + (c - b) * .2 + at + X * d, b + (c - b) * .55 + at * .95 + X * d], .062, "grafito", 7); o.tubo([b + (c - b) * .55 + at * .95 + X * d, b + (c - b) * .92 + at * .5 + X * d], .036, "piston", 6)
        o.en("canilla_" + n, "canilla_" + n); articulacion(o, C, .22, .42, "grafito", "acero")
        M, ade = tramo(o, C, D, ((.08, .13, .18, 0), (.4, .115, .15, 0), (.85, .13, .15, 0), (1, .12, .13, 0)), "media"); M.coraza(.16, .72, -165, -15, "negro2", .02, .05, .3, False, 4, 1)
        # pie: tobillo y pezuña partida de goma
        o.en("pie_" + n, "pie_" + n); y, z = D; o.cil((XP, y, z), .17, .4, "grafito", "x", 10); o.caja((XP, y + .06, z - .05), (.4, .46, .22), "grafito", b=.06, afina=(.75, .7))
        for d in (.145, -.145):
            o.losa([(y - .38, 0), (y + .5, 0), (y + .56, .08), (y + .26, .25), (y - .3, .25), (y - .42, .12)], XP + d - .125, XP + d + .125, "goma", ch=.04)


def cuerpo(o):
    """Mitad derecha de la monta, y la pierna de quien monta."""
    o.en("cuerpo", "cuerpo"); P = Piel(o, SEC, (1, 2)); P.modelar([(.3, "arena_o"), (1.01, "arena")])
    # anca: escamas arriba, el nombre va abajo (en `centro`); paleta y pecho
    for i, (a, b) in enumerate(((-1.55, -2.5), (-2.2, -3.15))):
        P.escama(a, b, .7, .985, ("escama", "escama_o")[i], .03 + .02 * i, .13, .35, e=.06)
    P.escama(3.22, 2.3, .3, .56, "escama_o", .02, .1, .3, e=.06); P.escama(3.1, 2.0, .54, .8, "escama", .04, .13, .3, e=.06)
    for y, z in (PATA["d"][0], PATA["t"][0]):
        o.cil((.93, y, z), .6, .34, "arena_o", "x", 20, b=.07)
    F = P.cara(.35, P.alto(.35, 4.85)); F.rejilla(0, 0, .95, .5, 4); F = P.cara(-.75, P.alto(-.75, 4.85)); F.panel(0, 0, .85, .5, "arena_o", .1, .06); F.cierre(.2, 0, .07)
    o.tubo([(.95, 1.5, 4.5), (1.02, .6, 4.32), (1.0, -.6, 4.4), (1.02, -1.3, 4.5)], .045, "negro2", 6)
    # alforjas
    o.caja((1.02, -1.62, 5.52), (.46, 1.05, .82), "lona", b=.13); o.caja((1.06, -1.62, 5.84), (.5, 1.1, .3), "lona", b=.1); [o.caja((1.07, -1.62 + d, 5.6), (.5, .09, .9), "cuero", b=.02) for d in (-.3, .3)]; [o.caja((1.33, -1.62 + d, 5.56), (.04, .13, .13), "canto", b=.01) for d in (-.3, .3)]
    # pierna: muslo, rodillera, caña de la bota y estribo
    H, K, T = V([.38, -.28, 6.02]), V([1.13, .72, 5.42]), V([1.24, -.08, 4.15])
    Manga(o, [H, H * .6 + K * .4 + V([0, 0, .06]), H * .15 + K * .85 + V([0, 0, .03]), K + V([.02, .04, -.02])], [(.36, .36), (.35, .37), (.27, .29), (.22, .22)], 1, Z).modelar("tela", 10)
    M = Manga(o, [K + V([0, .02, .06]), K * .75 + T * .25 + V([0, -.06, 0]), K * .35 + T * .65 + V([0, -.05, 0]), T], [(.22, .23), (.25, .27), (.2, .21), (.17, .19)], 1); M.modelar("cuero", 10)
    M.coraza(.06, .8, -155, -25, "escama_o", .02, .06, .3, True, 4, 2, .05, .04); o.mover(mat(rot("x", 38), K + V([.02, .12, .12]))); o.cil((0, 0, 0), .24, .12, "escama", "z", 10, b=.05, r2=.17); o.volver()
    Manga(o, [T + V([.02, -.22, -.1]), T + V([.02, .05, -.08]), T + V([.03, .42, -.2]), T + V([.03, .66, -.27])], [(.15, .17), (.18, .22), (.18, .15), (.12, .07)], 1).modelar("cuero", 8); o.caja((T[0] + .025, .13, 3.75), (.36, .92, .07), "goma", b=.02)
    o.caja((T[0] + .02, .2, 3.69), (.5, .3, .07), "acero", b=.02); [o.tubo([(T[0] + .02 + d, .2, 3.7), (T[0] + .02 + d * .8, .1, 4.4), (1.02, .0, 4.75)], .035, "acero", 5) for d in (.24, -.24)]


GM = _chaikin(V([(6.85, 1.02, 2.0, 1.72, 1.9), (6.45, 1.0, 2.12, 2.3, 1.62), (5.75, 1.25, 2.16, 2.66, 1.34), (5.0, 1.64, 2.06, 2.72, 1.24), (4.2, 1.72, 1.88, 2.56, 1.24), (3.45, 1.78, 1.66, 2.22, 1.36)], dtype=float), 2)   # guardamonte: (z, borde de adentro x y, borde de afuera x y)


def guardamonte(u, h, g=0.):
    """Punto de la chapa: u de -1 (adentro) a 1 (afuera), h de 0 (arriba) a 1 (abajo)."""
    F = lambda h: V([np.interp(min(1, max(0, h)) * (len(GM) - 1), range(len(GM)), GM[:, i]) for i in range(5)]); z, xi, yi, xe, ye = F(h); a, b = V([xi, yi]), V([xe, ye]); d = (b - a) / np.linalg.norm(b - a); n = V([-d[1], d[0]])
    p = (a + b) / 2 + (b - a) * u / 2 + n * (.24 * (1 - u * u) + g); return V([p[0], p[1], z])


def guardamontes(o):
    o.en("cuerpo", "cuerpo"); U, H = np.linspace(-1, 1, 7), np.linspace(0, 1, 8)
    for g, m, d in ((0., "arena_o", 1), (-.07, "cuero", -1)):
        v = [guardamonte(u, h, g) for h in H for u in U]; o.malla(v, [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7)[::-d] for i in range(7) for j in range(6)], m)
    B = [guardamonte(u, 0, -.03) for u in U] + [guardamonte(1, h, -.03) for h in H[1:]] + [guardamonte(u, 1, -.03) for u in U[::-1][1:]] + [guardamonte(-1, h, -.03) for h in H[::-1][1:]]; o.tubo(B, .06, "grafito", 5)
    for i, (a, b) in enumerate(((.02, .34), (.27, .6), (.52, .82), (.74, .99))):
        lamina_curva(o, lambda u, v, g: guardamonte(u * .95, a + (b - a) * v * (1 - .24 * u * u * v), .05 + .1 * v + g), ("escama", "escama_o")[i % 2], True, 5, 2, .06, 1.1, 1.3, .06)
    for h, q in ((.16, (.75, 1.5, 5.75)), (.5, (.98, 1.45, 5.1))):
        o.tubo([guardamonte(-.3, h, -.1), V(q) * .5 + guardamonte(-.3, h, -.4) * .5, q], .055, "grafito", 6)
    for h in (.16, .5, .85):
        a, b = guardamonte(-.8, h, -.12), guardamonte(.8, h, -.12); o.tubo([a, guardamonte(0, h, -.12), b], .04, "grafito", 5)


def cuello(o):
    return Manga(o, [(0, 2.2, 4.95), (0, 2.85, 5.2), (0, 3.6, 5.62), (0, 4.2, 5.9)], [(.7, .74), (.62, .64), (.44, .44), (.36, .34)], 2, ex=2.3)


def centro(o):
    """Lo que no se espeja: cuello, crin, montura, manubrio, nombre."""
    o.en("centro", "cuerpo"); P = Piel(o, SEC, (1, 2))
    N = cuello(o); N.modelar("media", 14)
    for i, (a, b) in enumerate(((.99, .7), (.78, .46), (.54, .2))):                          # gola: tres láminas por el lado de la garganta
        N.coraza(a, b, 38, 142, ("escama", "escama_o")[i % 2], .02, .1, .25, True, 6, 2, .06)
    for s in (1, -1):
        lamina_curva(o, lambda u, v, g: N(.2 + .74 * v, (0 if s > 0 else 180) + s * (-8 + 42 * u), .02 + g), "arena", True, 4, 3, .05, 1.6, .8, .045)
        rotulo_c(o, lambda u, v, k=0.: N(.695 + s * u / N.L, (0 if s > 0 else 180) - s * (4 + math.degrees(v / .45)), .085 + k), "AGUARÁ", .18)
    o.cil((0, ARMA[1], ARMA[2] - .06), .42, .16, "grafito", "z", 18, b=.03)
    # crin: el radiador, aletas negras a lo largo del cuello hasta la cruz
    for i in range(5):
        x = (i - 2) * .135; k = 1 - .13 * abs(i - 2); W = np.linspace(.04, .86, 6); o.losa([tuple(N(v, 270, -.12)[1:]) for v in W] + [tuple(N(v, 270, k * (.1 + .3 * math.sin(math.pi * (v - .04) / .82) ** .6))[1:]) for v in W[::-1]], x - .03, x + .03, "negro2", ch=.012)
    # montura: asiento, borrén y mandil
    o.losa([(-1.02, 5.62), (.95, 5.66), (1.02, 6.02), (.8, 6.1), (.45, 5.93), (-.45, 5.88), (-.8, 6.04), (-1.0, 6.28), (-1.12, 6.24)], -.42, .42, "cuero", ch=.1)
    v = [P.techo_p(y, x, .06) for y in (.95, .3, -.4, -1.05) for x in (-.82, -.55, 0, .55, .82)]; o.malla(v, [(i * 5 + j, i * 5 + j + 5, i * 5 + j + 6, i * 5 + j + 1)[::-1] for i in range(3) for j in range(4)], "lona")
    # manubrio, pantalla y parabrisas bajo
    o.tubo([(0, 1.2, 5.75), (0, 1.38, 6.62)], .11, "grafito", 8); o.tubo([(-.98, 1.02, 6.74), (-.62, 1.2, 6.72), (-.2, 1.4, 6.64), (.2, 1.4, 6.64), (.62, 1.2, 6.72), (.98, 1.02, 6.74)], .05, "grafito", 7)
    for s in (1, -1):
        o.tubo([(s * .66, 1.18, 6.72), (s * 1.0, 1.01, 6.74)], .075, "goma", 7); o.tubo([(s * .7, 1.32, 6.7), (s * .98, 1.16, 6.7)], .022, "acero", 4)
    F = Cara(o, (0, 1.5, 6.78), X, V([0, .45, 1])); F.o.caja((0, 1.5, 6.76), (.72, .16, .5), "grafito", b=.04, r=rot("x", -24)); o.mover(mat(rot("x", -24), (0, 1.5, 6.76))); o.caja((0, -.09, .02), (.6, .02, .38), "lente"); o.volver()
    # matra enrollada, farol del pecho, nombre y laureles
    rollo(o, (0, -1.38, 6.08), 1.7, .22); F = Cara(o, (0, 3.37, 4.98), -X, Z); F.placa(0, 0, .62, .3, "grafito", .08, .06); F.caja(0, 0, .48, .1, .04, "lente", .08, .01)
    for s in (1, -1):
        q = lambda h, s=s: (lambda u, v, k=0.: guardamonte(-s * u / .72, h - v / 3.4, .235 + k) * V([s, 1, 1]))
        laurel_q(o, q(.2), .34, 7); rotulo_c(o, q(.47), "41", .36)
    F = Cara(o, (0, -3.37, 5.0), X, Z); F.placa(0, 0, .6, .5, "grafito", .06, .08); [F.caja(s * .2, .08, .12, .2, .05, "roja", .06, .01) for s in (1, -1)]; ancla_remolque(o, (0, -3.45, 4.62), -1)


def arma(o):
    """La cabeza de la monta: ametralladora de 12,7 con tambor a un lado y óptica al otro."""
    o.en("arma", "arma"); C = Manga(o, [(0, -.95, .34), (0, -.7, .34), (0, .1, .36), (0, .8, .32), (0, 1.15, .27)], [(.3, .24), (.4, .36), (.42, .42), (.34, .32), (.22, .2)], 2, ex=2.8); C.modelar("arena", 16); o.cil((0, 0, -.02), .38, .16, "grafito", "z", 16)
    lamina_curva(o, lambda u, v, g: C(.86 - .5 * v * (1 - .2 * u * u * v), 270 - 62 * u, .02 + .07 * v + g), "escama", True, 5, 2, .06, 1.0, .9, .06); lamina_curva(o, lambda u, v, g: C(.44 - .42 * v * (1 - .2 * u * u * v), 270 - 62 * u, .02 + .05 * v + g), "escama_o", True, 5, 2, .06, .9, .9, .06)
    o.torno((0, 1.05, .28), [(.12, 0), (.17, .04), (.17, .16), (.14, .2), (.14, .95), (.1, 1.0)], "grafito", "y", 14); [o.cil((.138 * math.cos(t), 1.05 + d, .28 + .138 * math.sin(t)), .03, .1, "hueco", "y", 5) for d in (.4, .75) for t in np.linspace(0, 2 * math.pi, 7)[:-1]]
    o.cil((0, 2.45, .28), .062, 1.0, "tubo", "y", 10); o.torno((0, 2.8, .28), [(.07, 0), (.1, .02), (.1, .26), (.075, .3)], "grafito", "y", 10); o.cil((0, 3.105, .28), .04, .02, "hueco", "y", 8)
    # tambor (a la derecha) y su tapa; óptica (a la izquierda) con visera
    o.cil((.62, -.18, .22), .44, .42, "arena_o", "x", 20, b=.06); o.cil((.85, -.18, .22), .3, .05, "grafito", "x", 14, b=.02); o.cil((.88, -.18, .22), .08, .05, "canto", "x", 8); o.caja((.5, .28, .3), (.3, .5, .2), "grafito", b=.04)
    o.caja((-.6, .1, .38), (.4, .95, .5), "arena_o", b=.08); o.caja((-.6, .6, .38), (.32, .04, .4), "negro2"); o.cil((-.6, .63, .48), .1, .04, "vidrio", "y", 12); o.cil((-.66, .63, .28), .06, .04, "lente", "y", 10); o.cil((-.52, .63, .27), .045, .04, "vidrio", "y", 8); o.caja((-.6, .72, .64), (.44, .34, .04), "arena_o", b=.015); o.caja((-.44, .1, .38), (.2, .4, .3), "grafito", b=.03)


def cargas(o):
    # 1: radio y antenas; 2: cuatro municiones merodeadoras
    o.en("radio", "cuerpo"); o.caja((0, -2.3, 5.98), (1.0, .95, .56), "arena_o", b=.08); F = Cara(o, (0, -2.78, 6.0), X, Z); F.rejilla(0, 0, .8, .4, 4); [o.caja((0, -2.3 + d, 5.98), (1.05, .08, .6), "grafito", b=.02) for d in (-.3, .3)]; bidon(o, (.0, -2.95, 5.62), g=0) if False else None
    antena_l(o, (.38, -2.5, 6.25), 3.4); antena_l(o, (-.38, -2.5, 6.25), 2.4); red(o, (0, -2.2, 6.26), (.9, .6, .3))
    o.en("lanza", "cuerpo"); o.caja((0, -2.45, 5.78), (.9, .9, .2), "grafito", b=.04); [o.tubo([(s * .4, -2.1, 5.8), (s * .36, -2.0, 6.5)], .05, "grafito", 6) for s in (1, -1)]
    o.mover(mat(rot("x", 58), LANZA + V([0, 0, .75]))); tubos(o, (0, 0, 0), .2, 1.9, 2, 2, "arena_o", .46, "arena_c"); o.volver()


# -- quien monta -------------------------------------------------------------------------------------------------------

def _poncho(t, v, k=0.):
    """Poncho térmico: t en grados alrededor (0 derecha, 90 adelante), v de 0 (cuello) a 1 (ruedo)."""
    c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); largo = .92 + .42 * abs(s) ** 1.5
    T = _chaikin(V([(0, .25, .23, 1.86), (.18, .5, .33, 1.76), (.36, .78, .44, 1.52), (.66, .95, .6, 1.52 - .45 * largo), (1, 1.04, .74, 1.52 - largo)], dtype=float), 2); rx, ry, z = (np.interp(v, T[:, 0], T[:, i]) for i in (1, 2, 3))
    b = math.exp(-((abs(((t + 90) % 360) - 180) - 48) / 24) ** 2); z += .16 * b * v * v                       # los brazos levantan el paño adelante
    f = 1 + .13 * b * min(1, v * 1.6) + v * v * (.05 * math.cos(math.radians(8 * t + 30)) + .025 * math.cos(math.radians(13 * t))); return V([(rx + k) * c * f, (ry + k) * s * f + .06 * v * max(0, s), z + k * .3])


def granadero(o):
    o.en("torso", "torso"); o.mover(LEAN)
    Manga(o, [(0, 0, -.18), (0, 0, .3), (0, .03, .85), (0, .02, 1.4), (0, 0, 1.72)], [(.42, .34), (.4, .31), (.48, .34), (.5, .3), (.22, .2)], 1, ex=2.4).modelar("tela", 12); o.caja((0, 0, .16), (.92, .74, .16), "cuero", b=.04); [o.caja((s * .3, .36, .12), (.28, .16, .3), "lona", b=.04) for s in (1, -1)]; [o.caja((s * .42, -.2, .06), (.22, .34, .34), "lona", b=.05) for s in (1, -1)]
    n, V_ = 32, np.linspace(0, 1, 8)
    for k, m, d in ((0., "poncho", 1), (-.035, "arena_o", -1)):
        A = [_poncho(360 * j / n, v, k) for v in V_ for j in range(n)]; o.malla(A, [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n)[::d] for i in range(7) for j in range(n)], m)
    for v0, v1, m in ((.84, .87, "laurel"), (.89, .955, "arena_o"), (.975, 1.0, "laurel")):
        A = [_poncho(360 * j / n, v, .012) for v in (v0, v1) for j in range(n)]; o.malla(A, [(j, n + j, n + (j + 1) % n, (j + 1) % n) for j in range(n)], m)
    o.torno((0, .02, 1.72), [(.2, 0), (.34, .02), (.38, .12), (.33, .22), (.2, .24)], "lona", "z", 16)
    # carabina cruzada a la espalda, con su correa
    o.tubo([_poncho(t, v, .03) for t, v in ((62, .62), (48, .4), (30, .26), (-20, .26), (-62, .42), (-90, .62), (-118, .8))], .035, "cuero", 5)
    o.mover(mat(rot("y", 38) @ rot("x", 6), (.05, -.72, 1.02))); o.caja((0, 0, -.1), (.13, .26, .95), "grafito", b=.03); o.losa([(-.14, -.55), (.1, -.55), (.12, -1.25), (-.24, -1.25)][::-1], -.055, .055, "arena_o", ch=.02); o.caja((0, 0, .62), (.15, .2, .55), "arena_o", b=.03); o.cil((0, .02, 1.25), .035, .8, "tubo", "z", 8); o.cil((0, .02, 1.66), .055, .18, "grafito", "z", 8); o.caja((0, -.24, -.12), (.09, .26, .2), "negro2", b=.02); o.caja((0, -.22, -.42), (.09, .22, .12), "negro2", b=.02); o.cil((0, .2, .05), .06, .42, "negro2", "z", 9); o.volver()
    o.volver()
    for s in (1, -1):                                                                       # brazos: del borde del poncho al manubrio
        w = lambda p: (LEAN @ V([*p, 1]))[:3]; S, M = w((s * .42, .06, 1.2)), V([s * .8, 1.08, 6.77]); E = V([s * .98, .4, 6.55])
        Manga(o, [S, S * .5 + E * .5, E, E * .45 + M * .55, M + V([0, -.16, -.01])], [(.16, .16), (.17, .17), (.17, .17), (.15, .15), (.11, .11)], 1, Z).modelar("tela", 10)
        G = Manga(o, [E * .62 + M * .38, E * .2 + M * .8, M + V([0, -.05, .01])], [(.165, .165), (.14, .14), (.12, .13)], 1, Z); G.modelar("cuero", 10); o.caja(M + V([0, .02, .03]), (.26, .2, .19), "cuero", b=.06, r=rot("z", -s * 27)); o.caja(M + V([0, .12, -.03]), (.25, .1, .16), "cuero", b=.04, r=rot("z", -s * 27))
    # casco cerrado, con la franja de bronce del imperio
    o.en("cabeza", "cabeza"); o.mover(mat(rot("x", -3), CUELLO)); o.cil((0, 0, .06), .19, .34, "negro2", "z", 12)
    K = Manga(o, [(0, .12, .06), (0, .1, .14), (0, .06, .42), (0, .02, .72), (0, -.02, .98), (0, -.03, 1.12), (0, -.03, 1.15)], [(.2, .24), (.27, .34), (.345, .44), (.365, .46), (.29, .37), (.12, .15), (.01, .01)], 2, ex=2.15); K.modelar("escama", 16)
    lamina_curva(o, lambda u, v, g: K(.5 - .14 * v + .02 * u * u, 90 + 82 * u, .0 + g), "vidrio", False, 8, 2, .035); lamina_curva(o, lambda u, v, g: K(.49 + .05 * v + .02 * u * u, 90 + 86 * u, .01 + g), "arena_o", False, 8, 1, .05)
    lamina_curva(o, lambda u, v, g: K(.37 - .3 * v * (1 - .1 * u * u), 90 + 62 * u, .01 + .02 * v + g), "escama_o", True, 6, 2, .045, .4, .7, .045); [o.caja(K(.2, 90 + d, .06), (.05, .05, .13), "negro2", b=.01) for d in (-26, -13, 0, 13, 26)]
    R = [K(v, 90, .0) for v in np.linspace(.56, 1, 7)] + [K(v, 270, .0) for v in np.linspace(1, .5, 8)[1:]]; R = V(R); c = V([0, 0, .6])
    lamina_curva(o, lambda u, v, g: (lambda q: q + unir(q - c) * (g + .01) + X * u * (.035 + .05 * math.sin(math.pi * min(1, v * 1.1))))(V([np.interp(v * (len(R) - 1), range(len(R)), R[:, i]) for i in range(3)])), "canto", False, 1, 14, .03)
    for s in (1, -1):
        o.cil((s * .37, 0, .52), .15, .07, "grafito", "x", 12, b=.02); o.cil((s * .41, 0, .52), .07, .03, "canto", "x", 8)
    o.tubo([(-.4, -.06, .6), (-.42, -.1, 1.25)], .014, "negro2", 4); o.volver()


def construir():
    o = Obra()
    cuerpo(o); guardamontes(o); centro(o); arma(o); cargas(o); granadero(o); patas(o)
    J = [f"{h}_{n}" for h in ("muslo", "cana", "canilla", "pie") for n in "dt"]
    for j in ("cuerpo", "centro", "arma", "torso", "cabeza", *J):
        o.copias[j] = []
    for n, M in SITIO.items():
        o.copias["cuerpo"] += [(M, suf(n)), (M @ ESX, suf(n))]; o.copias["arma"].append((M @ mat(None, ARMA), suf(n)))
        for j in ("centro", "torso", "cabeza"):
            o.copias[j].append((M, suf(n)))
        for j in J:
            o.copias[j] += [(M, suf(n + "D")), (M @ ESX, suf(n + "I"))]
    o.copias["radio"] = [(SITIO["1"], suf("1"))]; o.copias["lanza"] = [(SITIO["2"], suf("2"))]
    return o


ESCAPES = ()
TIROS = {"1": tuple(range(10, 28, 3)) + tuple(range(46, 58, 3)), "2": tuple(range(28, 46, 3))}
MISILES = (14, 56)
DISPAROS = tuple(sorted([(c, f"muzzle_{n}") for n, L in TIROS.items() for c in L] + [(c, "muzzle_lanza") for c in MISILES]))


def huesos():
    H = {}; q = lambda M, p: tuple((M @ V([*p, 1]))[:3])
    for n, M in SITIO.items():
        H[f"cuerpo_{n}"] = (None, q(M, (0, 0, 5.0))); H[f"arma_{n}"] = (f"cuerpo_{n}", q(M, ARMA)); H[f"muzzle_{n}"] = (f"arma_{n}", q(M, ARMA + V([0, 3.15, .28]))); H[f"torso_{n}"] = (f"cuerpo_{n}", q(M, ASIENTO)); H[f"cabeza_{n}"] = (f"torso_{n}", q(M, CUELLO))
        for l in "DI":
            for k, P in PATA.items():
                ant = f"cuerpo_{n}"
                for h, c in zip(("muslo", "cana", "canilla", "pie"), P):
                    H[f"{h}_{k}_{n}{l}"] = (ant, q(M, (lado(l) * XP, *c))); ant = f"{h}_{k}_{n}{l}"
    H["muzzle_lanza"] = ("cuerpo_2", q(SITIO["2"], LANZA + V([0, .75, 1.75])))
    return H


def _codo(P):
    """Signo con el que `doblar` deja la pata quieta cuando el pie no se mueve."""
    return min((1, -1), key=lambda c: sum(abs(x) for x in doblar(*P[:3], 0, 0, c)))


CODO = {k: _codo(P) for k, P in PATA.items()}


def pata(k, y, z, m, pie, ang, tras):
    """Ángulos de los cuatro huesos: el pie va a (y, z) de su lugar, la canilla queda inclinada `m` grados y el pie `pie`."""
    A, B, C, D = PATA[k]; g = math.radians(m); d = V(C) - V(D); w = V([math.cos(g) * d[0] - math.sin(g) * d[1], math.sin(g) * d[0] + math.cos(g) * d[1]]) - d
    a, b = doblar(A, B, C, y + w[0], z + w[1], CODO[k], (0, 5.0), ang, tras); return a, b, m - (a + b + ang), pie - m


def pose(a, f):
    N = ANIMS[a]; p = {}; s = math.sin
    for k, (n, M) in enumerate(SITIO.items()):
        B = M[:3, :3]; t = ((f + k * N * 3 // 8) % N) / N; w = 2 * math.pi * t; g = 0.
        if a == "idle":
            ang, dz, dy, tor, cab = .5 * s(w), .035 * s(2 * w) - .04, .03 * s(w), rot("x", 1.2 * s(w + .6)), rot("z", 34 * s(w + .4) - 34 * s(.4))
        elif a == "move":
            ang, dz, dy = 1.5 * s(2 * w + .9), .13 * s(2 * w) - .16, 0.; tor, cab = rot("x", -5 + 3 * s(2 * w - .5)), rot("x", 4 - 2.6 * s(2 * w - .5)) @ rot("z", 5 * s(w))
        else:
            g = max((golpe(f, c, 1.2, 6) for c in TIROS[n]), default=0); l = max((golpe(f, c, 1.5, 12) for c in MISILES), default=0) if n == "2" else 0; e = suave(f, 0, 8) - suave(f, 62, 71)
            ang, dz, dy = .5 * g - 2.2 * l, -.3 * e - .06 * l, -.05 * g + .04 * l; tor, cab = rot("x", -7 * e), rot("x", 4 * e)
        p[f"cuerpo_{n}"] = (B @ rot("x", ang) @ B.T, tuple(B @ V([0, dy, dz]))); alto = max(0, s(2 * w - .5)) * .1 if a == "move" else 0.
        p[f"torso_{n}"] = (B @ tor @ B.T, (0, 0, alto)); p[f"cabeza_{n}"] = (B @ cab @ B.T, (0, 0, 0))
        if a == "attack":
            q = (1 if k == 0 else -1) * (24 * suave(f, 0, 9) - 44 * suave(f, 28, 42) + 20 * suave(f, 60, 71)); G = rot("z", q); p[f"arma_{n}"] = (G, tuple(G @ B @ V([0, rafaga(f, TIROS[n], .07), 0]))); p[f"cabeza_{n}"] = (B @ cab @ rot("z", q * .8) @ B.T, (0, 0, 0))
        else:
            p[f"arma_{n}"] = (rot("z", 30 * s(w + k * 2) - 30 * s(k * 2.)) if a == "idle" else B @ rot("x", 2.5 * s(2 * w + 2)) @ B.T, (0, 0, 0))
        for l in "DI":
            for j in PATA:
                y = z = m = pie = 0.
                if a == "move":
                    u = (t + FASE[j, l]) % 1; y, z = paso(t, FASE[j, l], 2.5, .85, .5); v = max(0, (u - .5) * 2); e = math.sin(math.pi * v) ** 1.6 if u > .5 else 0.
                    m = -y * 9 - (58 if j == "d" else 34) * e * (1 - .45 * v); pie = -46 * e * (1 - v) + 14 * e * v
                elif a == "idle" and (n, j, l) in (("2", "d", "I"), ("1", "t", "D")):       # escarba con una mano, descansa una pata
                    e = ventana(t, .52, .78); y, z, m, pie = .12 * e, .34 * e, (-26 if j == "d" else -12) * e, -18 * e
                for h, x in zip(("muslo", "cana", "canilla", "pie"), pata(j, y, z, m, pie, ang, (dy, dz))):
                    p[f"{h}_{j}_{n}{l}"] = (B @ rot("x", x) @ B.T, (0, 0, 0))
    return p
