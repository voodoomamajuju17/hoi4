"""Aviones de los Señores de la Guerra de Eurasia (2026-12-26). Salieron de los cementerios de aviones de la estepa, donde la Unión y después la Federación estacionaron miles. Cada uno está
armado con pedazos de cuatro o cinco, y se nota: chapa blanca de invierno, oliva y minio, con la costura a la vista. Lo nuevo es el motor: un reactor chico de los Urales que calienta el aire
en vez de quemar nada, así que no llevan combustible. Tampoco piloto: adentro no se puede estar. Donde iba la cabina hay una tapa de plomo con una ranura (`tapa_plomo`)."""
from zwe_mar import *
from aereo import *
from lib_aire import densa, en_alas, en_punta, pegar
from efe_tierra import rotulo_c

del TEXTURAS
PISO = -14.
ANIMS = {"idle": 96, "move": 96, "attack": 96}
MATS = MATS | {n: MATS[n] | dict(pan=.7, pl=.4, mu=.08) for n in ("arena", "arena_c", "arena_o", "remiendo", "hollin")} | {
    "panza": MATS["arena_o"] | dict(c=(118, 122, 118), c2=(104, 108, 105), pan=.8, pl=.4, mu=0), "cuervo": MATS["hollin"] | dict(c=(56, 55, 58), c2=(47, 46, 49), pan=.8, pl=.4, mu=0, fi=(118, 112, 106)), "bomba": dict(c=(82, 84, 64), c2=(70, 72, 54), cm=.6, cu=.5, cb=.15, r=.6, g=.6, s=1., ba=0., fi=(150, 146, 124)),
    "pala": dict(c=(52, 50, 48), r=.6, me=.2, g=.5, s=1., ba=0., fi=(110, 104, 96)), "misil": MATS["misil"] | dict(c=(188, 184, 172)), "llama": dict(c=(150, 222, 250), r=.3, g=0., s=0., ba=0.), "naranja": dict(c=(146, 54, 40), r=.5, g=.3, s=.6, ba=0.), "casco2": MATS["hollin"],
    "rotulo": MATS["rotulo"] | dict(pin=True), "rotulo_o": MATS["rotulo_o"] | dict(pin=True), "rojo_p": MATS["rojo_p"] | dict(pin=True),
}
LETRAS.update({"С": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0)], "Г": [(0, 0, 0, 1), (0, 1, 1, 1)], "Р": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)], "Л": [(0, 0, .5, 1), (.5, 1, 1, 0)], "О": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)],
               "В": [(0, 0, 0, 1), (0, 1, .85, 1), (.85, 1, .85, .5), (0, .5, 1, .5), (1, .5, 1, 0), (1, 0, 0, 0)], "Б": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, .52), (1, .52, 0, .52)]})


def parches(o, F, y0, y1, semilla, mats=("arena_c", "arena_c", "arena_o", "arena_o", "remiendo", "hollin"), paso=(1.5, 3.2), franjas=((-50, -6), (-4, 34), (36, 72)), hay=.45, g=.045, vale=None):
    """Chapas de otros aviones remachadas sobre el fuselaje, lado derecho. vale(y, t): dónde se puede."""
    rd = random.Random(semilla); y = y0; ult = None
    while y > y1 + .4:
        d = max(y1, y - rd.uniform(*paso))
        for a, b in franjas:
            if rd.random() < hay and (vale is None or vale((y + d) / 2, (a + b) / 2)):
                m = rd.choice([k for k in mats if k != ult]); ult = m; faja(o, F, y - .05, d + .05, m, a, b, g, 2, 4); borde(o, F, y - .05, d + .05, a, b, g)
        y = d


def borde(o, F, y0, y1, a, b, g):
    """Remaches en las esquinas y a lo largo del canto de un parche."""
    for y in np.linspace(y0 - .14, y1 + .14, max(2, int((y0 - y1) / .7))):
        for t in (a + 4, b - 4):
            p = en_piel(F, y, t, g); o.bulon(tuple(p), unir(en_piel(F, y, t, g + .1) - p), "grafito", .035, .03)


def cuadernas(o, F, ys, m="hollin", e=.03):
    [faja(o, F, y + e, y - e, m, -90, 90, .012, 1, 12) for y in ys]


def parches_ala(o, A, xs, fs, semilla, mats=("arena_c", "arena_c", "arena_o", "remiendo", "hollin"), hay=.5, g=.03, libre=()):
    """libre: tramos (índice de xs) que quedan sin parche, para el número o el emblema."""
    rd = random.Random(semilla); ult = None
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        for f0, f1 in fs:
            if rd.random() < hay and i not in libre:
                m = rd.choice([k for k in mats if k != ult]); ult = m; pano(o, A, a + .05, b - .05, f0, f1, m, g)
        o.tubo([sobre(A, a, .03, .012), sobre(A, a, .97, .012)], .022, "hollin", 3)


def en_costado(F, y, t, s):
    """Superficie para letras en el costado s (1 derecho, -1 izquierdo): u corre hacia la derecha de quien mira."""
    w = float(np.interp(y, [k[0] for k in F][::-1], [k[1] for k in F][::-1])); return lambda u, v, g=0.: en_piel(F, y + s * u, t + math.degrees(v / max(.3, w)), .01 + g) * V([s, 1, 1])


def nombre(o, F, y, t, txt, h, m="rotulo_o", g=.17):
    [rotulo_c(o, en_costado(F, y, t, s), txt, h, m, g, 3) for s in (1, -1)]


def trebol_c(o, q, R):
    """El trébol sobre una superficie q(u, v, realce)."""
    C = [(R * math.cos(t), R * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 25)[:-1]]; pegar(o, q, C, "negro_p", .015, 4); pegar(o, q, [(x * .92, y * .92) for x, y in C], "peligro_a", .03, 4); pegar(o, q, [(x * .17, y * .17) for x, y in C[::3]], "negro_p", .055, 1)
    for g in (90, 210, 330):
        A = [math.radians(g + d) for d in (-30, -10, 10, 30)]; L = [(R * .27 * math.cos(a), R * .27 * math.sin(a)) for a in A] + [(R * .8 * math.cos(a), R * .8 * math.sin(a)) for a in A[::-1]]; pegar(o, q, densa(L, R * .2), "negro_p", .055, 3)


def tapa_plomo(o, P, z, ranura=True):
    """La tapa de plomo donde iba la cabina: cajón remachado con una ranura de cuarzo. P: [(y, media manga, alto)] de proa a popa; z: base. Va en un juego sin espejar."""
    o.loft([[V([-w, y, z]), V([-w * .82, y, z + h * .7]), V([-w * .4, y, z + h]), V([w * .4, y, z + h]), V([w * .82, y, z + h * .7]), V([w, y, z])] for y, w, h in P][::-1], "arena_o"); (y0, w0, h0), (y1, w1, h1) = P[0], P[1]
    if ranura:
        a, b = V([0, y0, z + h0]), V([0, y1, z + h1]); T = Cara(o, a * .45 + b * .55, -X, b - a).sobre(.02); T.caja(0, 0, w1 * 1.15, .34, .12, "grafito", 0, .04); T.caja(0, 0, w1 * .95, .16, .03, "lente", .12)
    for y, w, h in P[1:-1]:
        o.tubo([V([x * w * 1.01, y, z + k * h * 1.01]) for x, k in ((-1, 0), (-.82, .7), (-.4, 1), (.4, 1), (.82, .7), (1, 0))], .05, "grafito", 4)


def aliento(o, c, r, L=.5):
    """El fondo de la tobera de un motor nuclear: no hay llama, hay un disco azul detrás de las rejas. Boca hacia -Y."""
    o.cil((c[0], c[1] - L, c[2]), r, .05, "cherenkov", "y", 16); [o.torno((c[0], c[1] - L - .08, c[2]), [(r * k, 0), (r * k + .05, .03), (r * k, .06)], "grafito", "y", 16, tapas=False) for k in (.35, .68)]
    for g in (0, 60, 120):
        o.caja((0, 0, 0), (r * 2, .06, .08), "grafito", r=rot("y", g), t=(c[0], c[1] - L - .06, c[2]))


def aletas_reactor(o, F, y0, y1, n=9, ventanas=(38, -4), alto=.12):
    """La sección del reactor, que queda a la vista: chapa galvanizada, aletas que largan el calor y mirillas por donde se ve el azul. Lado derecho."""
    faja(o, F, y0, y1, "galva", -90, 90, .03, 2, 12); ym = (y0 + y1) / 2
    for i in range(n):
        y = y0 + (y1 - y0) * (i + .5) / n
        if abs(y - ym) > abs(y0 - y1) * .17:
            faja(o, F, y + .045, y - .045, "grafito", -64, 90, alto, 1, 12); [o.malla([p for t in np.linspace(-64, 90, 13) for p in (en_piel(F, y + d, t, .02), en_piel(F, y + d, t, alto))], [((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) if d < 0 else (2 * k + 2, 2 * k + 3, 2 * k + 1, 2 * k)) for k in range(12)], "grafito") for d in (.045, -.045)]
    faja(o, F, ym + abs(y0 - y1) * .15, ym - abs(y0 - y1) * .15, "hollin", -64, 90, alto * .8, 1, 12)
    for t in ventanas:
        q = lambda u, v, g=0.: en_piel(F, ym + u, t + math.degrees(v / max(.5, float(np.interp(ym, [k[0] for k in F][::-1], [k[1] for k in F][::-1])))), alto * .8 + g); d = abs(y0 - y1) * .11
        pegar(o, q, densa([(-d, -.34), (d, -.34), (d, .34), (-d, .34)], .25), "grafito", .02, 2); pegar(o, q, densa([(-d * .72, -.25), (d * .72, -.25), (d * .72, .25), (-d * .72, .25)], .25), "cherenkov", .05, 2)
    for y in (y0, y1):
        faja(o, F, y + .1, y - .1, "hollin", -90, 90, alto * .7, 1, 12)


def rotor(o, juego, hueso, R, palas=4, mano=1, c=.86, sube=.5):
    """Rotor de helicóptero, cubo en el origen: puños de acero, palas remendadas y la punta de color. mano: 1 gira a la izquierda visto de arriba, -1 a la derecha."""
    o.en(juego, hueso); o.cil((0, 0, 0), .62, .42, "acero", "z", 14, b=.06); o.cil((0, 0, .26), .42, .3, "grafito", "z", 12, b=.05)
    sube *= mano; A = [(1.9, .3, -.3, .06, .16), (2.5, c * .42, -c * .58, .08, .15), (R * .55, c * .42, -c * .58, sube * .5, .13), (R * .9, c * .42, -c * .58, sube, .1), (R, c * .2, -c * .6, sube * 1.1, .07)]; k = lambda x: tuple(float(np.interp(x, [a[0] for a in A], [a[i] for a in A])) for i in range(5))
    for i in range(palas):
        o.mover(mat(rot("z", 360 * i / palas) @ (I3 if mano > 0 else rot("x", 180)), (0, 0, 0)))
        o.caja((1.1, 0, 0), (1.5, .34, .26), "grafito", b=.05); o.cil((.95, 0, 0), .2, .5, "acero", "z", 10); o.caja((1.95, 0, 0), (.5, .5, .2), "acero", b=.04); o.tubo([(.55, .5 * mano, -.1), (1.8, .42 * mano, -.06)], .06, "acero", 5)
        m = ("pala", "pala", "arena_c", "pala")[i % 4]; plano(o, [*A[:3], k(R * .72)], m, "pala", False); plano(o, [k(R * .72), k(R * .9)], "pala", "pala", False); plano(o, [k(R * .9), k(R * .945)], "peligro_a", "peligro_a", False); plano(o, [k(R * .945), A[-1]], "remiendo", "remiendo"); o.volver()


def vuelo(a, f, peso=1.):
    return pose_avion(a, f, ANIMS, peso=peso)
