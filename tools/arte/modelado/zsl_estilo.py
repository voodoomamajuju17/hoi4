"""Nueva Seleucia (2026-12-25, "hacé todas las unidades de tierra que falten; que no se vean personas, excepto por Móvil"): lo que comparten sus unidades.
Arena y púrpura, bronce y plata, como la Falange y el Catafracto; el ancla de Seleuco, la greca, el sol de Vergina (los seléucidas eran macedonios) y el
ladrillo esmaltado de la Puerta de Ishtar. Nadie a la vista: las armas van en montajes a distancia. Escala: 3 unidades por metro."""
from fac_estilo import *
from zsl_mecanizada import MATS as _S
from zsl_tanque_ligero import MATS as _T, escamas

MATS = _S | {k: _T[k] for k in ("hierro", "hierro2", "quemado")} | {
    "esmalte": dict(c=(34, 78, 138), c2=(24, 58, 116), cm=1.4, cu=.5, cb=.25, r=.3, me=.05, g=.9, s=1.1, ba=.35, pan=.62, pl=.3, fi=(112, 152, 196)),
    "ladrillo": dict(c=(186, 146, 98), c2=(164, 124, 80), cm=1.3, cu=.5, cb=.25, r=.88, g=.7, s=1.15, ba=.55, fi=(214, 184, 142)), "ladrillo2": dict(c=(150, 112, 72), c2=(130, 96, 62), cm=1.3, cu=.5, cb=.25, r=.9, g=.6, s=1.1, ba=.55),
    "esmalte_p": pintura((38, 86, 150)), "cobre": dict(c=(184, 104, 64), c2=(156, 84, 52), cm=1.2, cu=.5, cb=.25, r=.34, me=.85, g=.5, s=.9, ba=0., fi=(232, 164, 120)), "aislante": dict(c=(206, 200, 184), r=.4, g=.3, s=.8, ba=.2),
    "lente": dict(c=(54, 22, 66), r=.1, me=.4, g=0., s=.2, ba=0.), "verde_h": dict(c=(82, 104, 58), c2=(62, 84, 44), cm=.6, cu=.5, cb=.3, r=.95, g=0., s=.9, ba=0.),
}
PANIO = [(0, 1, 0, .1, "oro"), (0, 1, .1, .9, "tela_v"), (0, 1, .9, 1, "oro")]
FASES = {"idle": 96, "move": 24, "attack": 72}


def lado(l):
    return 1 if l == "D" else -1


def sello(o, c, ux, uy, w, h, R, m="violeta", tinta="oro_p", corte=.25):
    """Chapa con el ancla; mira hacia ux x uy."""
    ux, uy = unir(ux), unir(uy)
    placa(o, c, ux, uy, w, h, m, e=.08, corte=corte); ancla(o, plano_q(V(c, dtype=float) + np.cross(ux, uy) * .09, ux, uy, .02), R, tinta)


def vergina(o, q, R, m="oro_p", centro=True):
    """El sol de Vergina: dieciséis rayos largos y finos."""
    for i in range(16):
        t, r = 2 * math.pi * i / 16, 1. if i % 2 == 0 else .72
        d = lambda k, a: (k * R * math.cos(t + a), k * R * math.sin(t + a))
        poli(o, q, [d(.34, -.15), d(r, 0), d(.34, .15)], m)
    if centro:
        disco(o, q, R * .29, m, 0, 20); disco(o, q, R * .2, "violeta_p", .006, 16); flor(o, lambda u, v, k=0.: q(u, v, .012 + k), R * .17, m, m)


def pabellon(o, FLAG, z0, L=2.8, h=1.8, R=.62):
    """Asta con moharra y la bandera del ancla (hueso `bandera`)."""
    o.en("medio", "hull")
    o.cil((FLAG[0], FLAG[1], (z0 + FLAG[2]) / 2), .06, FLAG[2] - z0, "acero", "z", 7); o.torno(FLAG, [(.1, 0), (.17, .14), (.12, .4), (.02, .8)], "bronce", "z", 7)
    panio(o, "bandera", "bandera", L, h, PANIO, lambda q: ancla(o, q, R)); o.copias["bandera"] = [(mat(None, FLAG), igual)]


def flamear(p, w, k=1.):
    p["bandera"] = (rot("z", k * (9 * math.sin(w) + 4 * math.sin(2 * w + 1))) @ rot("x", 3 * math.sin(w)), (0, 0, 0))


def montaje(o, juego="arma", hueso="arma", L=3.4, r=.11, dos=False, escudo=True):
    """Ametralladora pesada en montaje a distancia: horquilla, ojo y escudo de bronce, sin nadie atrás. Origen en el centro del plato; el caño a z = 1.05."""
    o.en(juego, hueso)
    o.cil((0, 0, .1), .7, .2, "arena2", "z", 14, b=.04); o.cil((0, 0, .34), .42, .3, "acero", "z", 10, b=.04); o.caja((0, -.1, .6), (1.15, .8, .26), "arena2", b=.06)
    for s in (1, -1):
        o.losa([(-.4, .6), (.3, .6), (.2, 1.3), (-.25, 1.3)], .42 * s - (.12 if s < 0 else 0), .42 * s + (.12 if s > 0 else 0), "arena", ch=.03)
    o.mover(mat(None, (0, 0, 1.05)))
    for x in ((-.2, .2) if dos else (0,)):
        k0 = len(o.partes); pesada(o, juego, hueso, L=L, r=r, caja=0)
        for p in o.partes[k0:]:
            p["v"] = p["v"] + V([x, 0, 0])
    o.caja((-.78, -.3, -.12), (.44, .9, .66), "caja_m", b=.05); o.tubo([(-.6, -.2, .22), (-.35, -.15, .36), (0, -.15, .24)], .07, "bronce", 5)
    o.caja((.78, .05, .28), (.42, .62, .52), "arena2", b=.07); o.cil((.7, .38, .34), .12, .08, "lente", "y", 9); o.cil((.88, .38, .22), .07, .08, "vidrio", "y", 8); o.caja((.78, .3, .58), (.46, .3, .06), "arena", b=.02)
    if escudo:
        for s in (1, -1):
            lamina(o, [(s * .3, .5, -.5), (s * .95, .34, -.42), (s * 1.0, .34, .3), (s * .62, .42, .74), (s * .3, .5, .74)], Y, "bronce", e=.07)
    o.volver()


def pierna(o, a, b, r0, r1, m="arena", eje="acero", ancho=1.):
    """Tramo de una pata mecánica entre las articulaciones a y b: larguero, chapa por delante, pistón por detrás y rótula en `a`."""
    a, b = V(a, dtype=float), V(b, dtype=float); d = unir(b - a); L = float(np.linalg.norm(b - a)); n = unir(np.cross(X, d)); n = n if n[1] >= 0 else -n
    R = np.column_stack([X, n, np.cross(X, n)]) if np.cross(X, n) @ d > 0 else np.column_stack([-X, n, np.cross(-X, n)])
    o.mover(mat(R, a))
    o.cil((0, 0, 0), r0 * 1.15, r0 * 2.3 * ancho, eje, "x", 12, b=.05); o.cil((0, 0, 0), r0 * .6, r0 * 2.6 * ancho, "bronce", "x", 9, b=.03)
    o.loft([[V([x * k * ancho, y * k, z]) for x, y in ((r0 * .75, -r0 * .7), (r0 * .75, r0 * .5), (r0 * .4, r0 * .85), (-r0 * .4, r0 * .85), (-r0 * .75, r0 * .5), (-r0 * .75, -r0 * .7), (r0 * .75, -r0 * .7))] for z, k in ((r0 * .4, .85), (L * .3, 1.), (L * .75, r1 / r0), (L, r1 / r0 * .8))], "hierro2")
    lamina(o, [(-r0 * .8 * ancho, r0 * .92, L * .14), (r0 * .8 * ancho, r0 * .92, L * .14), (r1 * .85 * ancho, r1 * 1.05, L * .82), (-r1 * .85 * ancho, r1 * 1.05, L * .82)], Y, m, e=.09)
    o.tubo([(0, -r0 * 1.05, L * .12), (0, -r1 * 1.1, L * .56)], r0 * .26, "acero", 7); o.tubo([(0, -r1 * 1.1, L * .5), (0, -r1 * .8, L * .92)], r0 * .15, "tubo", 6)
    o.volver()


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
    g1 = g + codo * c; r2 = cad + A * V([math.cos(g1), math.sin(g1)]); e = cad + unir2(q) * D
    a1, b1 = g1, math.atan2(*(e - r2)[::-1])
    n = lambda x: (math.degrees(x) + 180) % 360 - 180
    return n(a1 - a0 - k), n((b1 - b0) - (a1 - a0))


def unir2(v):
    return v / max(1e-9, np.linalg.norm(v))


def ruedas(o, EJES, RX, RR, RW, tacos=12, lados=20, llanta="arena2"):
    ruedota(o, "rueda", "eje", RR, RW, llanta=llanta, cubo="bronce", tacos=tacos, lados=lados)
    o.copias["rueda"] = lugares(EJES, RX, RR)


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


def rafaga(f, tiros, k=.16):
    """Traqueteo del arma en los cuadros en que tira."""
    return -k * max((golpe(f, c, .8, 2.4) for c in tiros), default=0)


def tonel(o, L, m, n=10, tapas=True):
    """Cuerpo a lo largo de Y por elipses: L = [(y, rx, rz, zc)] de atrás hacia adelante."""
    o.loft([[V([rx * math.sin(t), y, zc + rz * math.cos(t)]) for t in np.linspace(0, 2 * math.pi, n + 1)] for y, rx, rz, zc in L], m, tapas=tapas)


class Pata:
    """Pata de dos tramos en el plano (y, z) a una distancia x del centro. codo como en `doblar`."""

    def __init__(self, x, cad, rod, pie, codo):
        self.x, self.cad, self.rod, self.pie, self.codo = x, cad, rod, pie, codo

    def modelar(self, o, juego, hc, hr, r=(.42, .3, .2), m=("arena", "arena2"), casco="bronce", ancho=1., pezunia=.42):
        q = lambda p: (self.x, p[0], p[1])
        o.en(juego, hc); pierna(o, q(self.cad), q(self.rod), r[0], r[1], m[0], ancho=ancho)
        o.en(juego, hr); pierna(o, q(self.rod), q(self.pie), r[1], r[2], m[1], ancho=ancho)
        y, z = self.pie; k = pezunia
        o.torno((self.x, y, 0), [(k * 1.05, 0), (k, .12), (k * .62, z * .75), (r[2] * .9, z + .05)], casco, "z", 10); o.caja((self.x, y + k * .75, .13), (k * 1.1, k * .9, .26), casco, b=.05)

    def huesos(self, H, hc, hr, padre, M=np.eye(4)):
        c = lambda p: tuple((M @ V([self.x, p[0], p[1], 1]))[:3])
        H[hc] = (padre, c(self.cad)); H[hr] = (hc, c(self.rod))

    def pose(self, p, hc, hr, dy=0., dz=0., piv=(0, 0), ang=0., tras=(0, 0)):
        a, b = doblar(self.cad, self.rod, self.pie, dy, dz, self.codo, piv, ang, tras)
        p[hc] = (rot("x", a), (0, 0, 0)); p[hr] = (rot("x", b), (0, 0, 0))
