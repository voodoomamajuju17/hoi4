"""Arma especial y dron de la ASC. Lanzaenjambre Asamblea: prisma hexagonal de cerámica con la boca hecha de celdas de tapa roja, armazón a la
vista, cinco ojos iguales en la ceja y una placa magnética donde iría la culata. Relé: el cuadricóptero de aros rojos y ojo triangular que
vuela de a tres. Acá también viven las formas que comparten las especiales de otras facciones (plano, anillo, viga, helice)."""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, tor, cerrar
from armas import MATS_ASC2, prisma, octo, meter, empunadura, guardamonte, gatillo

MATS = {k: dict(v, ba=0.) for k, v in MATS_ASC2.items()}
MATS["hueso"].update(cm=.5, r=.38); MATS["carmesi"].update(c=(150, 22, 24), r=.34, g=.42, fi=(150, 104, 96))
MATS.update(rojo=dict(c=(158, 26, 26), r=.45, g=0., s=.5, ba=0., pin=True), blanco=dict(c=(206, 200, 186), r=.5, g=0., s=.5, ba=0., pin=True), tapa=dict(MATS["carmesi"], c=(172, 26, 26), pan=0., g=.5, r=.3))
MATS["ojo"].update(c=(150, 0, 5)); MATS["brasa"].update(c=(178, 10, 4), em=1.)
ZC = .102                                    # altura del eje del prisma
CELDAS = [((i - 1.5) * .0415, (.5 - j) * .041) for j in range(2) for i in range(4)]      # centros (x, z) desde el eje: fila de arriba primero


# -- formas ------------------------------------------------------------------------------------------------------
def plano(o, c, ux, uy):
    """Se para sobre una cara: x para ux, y para uy, z para afuera."""
    a, b = V(ux, float), V(uy, float); a /= np.linalg.norm(a); b = b - a * (a @ b); b /= np.linalg.norm(b); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = a, b, np.cross(a, b), c; o.mover(M)


def pinta(o, P, m, e=.0003): o.malla([(x, y, e) for x, y in P], [tuple(range(len(P)))], m)


def loft(o, secs, m, eje="y", tapas=True):
    """Cuerpo por contornos: (t, puntos) a lo largo del eje; con eje y los puntos son (x, z), con eje z son (x, y)."""
    n = len(secs[0][1]); v = [((a, t, b) if eje == "y" else (a, b, t)) for t, P in secs for a, b in P]; f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(secs) - 1) for i in range(n)]
    cerrar(o, v, f + ([tuple(range(n - 1, -1, -1)), tuple((len(secs) - 1) * n + i for i in range(n))] if tapas else []), m)


def anillo(o, ext, inn, t0, t1, m, ch=.0015, eje="y"):
    """Marco macizo entre dos contornos de igual cantidad de puntos, con los cantos de afuera matados."""
    n = len(ext); e2 = meter(ext, ch); C = [(t0, e2), (t0 + ch, ext), (t1 - ch, ext), (t1, e2), (t1, inn), (t0, inn)]; v = [((a, t, b) if eje == "y" else (a, b, t)) for t, P in C for a, b in P]
    cerrar(o, v, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 6) * n + (i + 1) % n, ((k + 1) % 6) * n + i) for k in range(6) for i in range(n)], m)


def viga(o, p, q, w, h, m, b=.0012, arriba=(0, 0, 1)):
    """Barra de sección w x h entre dos puntos."""
    p, q = V(p, float), V(q, float); d = q - p; L = np.linalg.norm(d); d /= L; a = np.cross(d, V(arriba, float)); a /= np.linalg.norm(a); c = np.cross(a, d); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = a, d, c, (p + q) / 2; o.mover(M); o.caja((0, 0, 0), (w, L, h), m, b=b); o.volver()


def hexp(a, b, h, c=.0045):
    """Hexágono acostado con las puntas a los costados: medio ancho arriba, medio ancho al medio, medio alto. Las esquinas van cortadas."""
    P = V([(b, 0), (a, h), (-a, h), (-b, 0), (-a, -h), (a, -h)], float); r = []
    for i in range(6):
        for q in (P[i - 1], P[(i + 1) % 6]): d = q - P[i]; r.append(P[i] + d / np.linalg.norm(d) * c)
    return V(r)


def recta(a, h, k=.004):
    """Rectángulo con doce puntos, para casar con hexp."""
    return V([(a, -k), (a, k), (a, h - k), (a, h), (-a, h), (-a, h - k), (-a, k), (-a, -k), (-a, -h + k), (-a, -h), (a, -h), (a, -h + k)][0:12], float)


def helice(o, r, m, cubo="grafito", n=3, c=.02, punta=None, r0=.012, g0=30, g1=11, barre=.012, e=.0022, zc=0.):
    """Hélice que gira en z: palas torcidas y barridas, con la punta de otro color si se pide."""
    X = [0, .2, .55, .84, 1.]; W = [.55, 1., .92, .72, .36]
    for k in range(n):
        o.mover(mat(rot("z", 360 / n * k), (0, 0, zc))); S = []
        for u, w in zip(X, W):
            x = r0 * .7 + (r - r0 * .7) * u; a = math.radians(g0 + (g1 - g0) * u); h = c * w / 2; y = -barre * u * u; q = lambda s, z: (x, y + s * math.cos(a) - z * math.sin(a), s * math.sin(a) + z * math.cos(a)); t = e * (1 - .55 * u); S.append([q(-h, 0), q(h * .3, -t * .5), q(h, 0), q(h * .3, t)])
        for a, b, mm in ((0, 3, m), (3, 4, punta or m)):
            v = [p for s in S[a:b + 1] for p in s]; k2 = b - a; cerrar(o, v, [(j * 4 + i, j * 4 + (i + 1) % 4, (j + 1) * 4 + (i + 1) % 4, (j + 1) * 4 + i) for j in range(k2) for i in range(4)] + [(3, 2, 1, 0), tuple(k2 * 4 + i for i in range(4))], mm)
        o.volver()
    o.torno((0, 0, zc), [(r0 * .7, -r0 * .5), (r0, -r0 * .35), (r0, r0 * .3), (r0 * .72, r0 * .62), (r0 * .3, r0 * .8)], cubo, "z", 14)


def taco(o, c, d, m, k=.84):
    """Bloque chico: caja con la tapa achicada, sin chaflán (12 triángulos)."""
    o.caja(c, d, m, afina=(k, k))


def tornillo(o, c, r, m="acero", eje="z", s=1, h=.0012):
    """Cabeza de tornillo hexagonal, liviana."""
    o.torno(c, [(r, 0), (r * .74, s * h * 1.3)], m, eje, 6)


def liviano(o, f):
    """Corre f con todas las cajitas sin chaflán: el puño compartido trae treinta."""
    c = o.caja; o.caja = lambda *a, b=0., **k: c(*a, **k); f(); del o.caja


def manga(o, pts, r, m="junta", aro="grafito", franja="carmesi", n=3, k=6):
    """Manguera suave por puntos, con una boquilla en cada punta y una marca al medio."""
    P = V(pts, float); q = []
    for u in np.linspace(0, len(P) - 1, (len(P) - 1) * n + 1):
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, g = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - g) * f * f + (3 * b - a - 3 * c + g) * f ** 3))
    o.tubo(q, r, m, k)
    for i in (1, len(q) - 2): o.tubo([(q[i - 1] + q[i]) / 2, (q[i] + q[i + 1]) / 2], r * 1.4, aro, k)
    if franja: i = len(q) // 2; o.tubo([q[i] * .7 + q[i - 1] * .3, q[i] * .7 + q[i + 1] * .3], r * 1.28, franja, k)


def ojito(o, c, r, prof=.012, m="grafito", brillo="ojo"):
    """El ojo negro de la Comuna mirando a +y, en pocos triángulos."""
    x, y, z = c; o.torno(c, [(r * 1.2, -prof), (r * 1.32, -prof * .1), (r * 1.18, prof * .25), (r * .95, -prof * .1)], m, "y", 6, tapas=False, fase=0.); o.torno(c, [(r * 1.0, -prof * .1), (r * .6, prof * .12), (r * .06, prof * .24)], "vidrio", "y", 10, tapas=False); o.torno((x + r * .18, y + prof * .2, z + r * .16), [(r * .3, -prof * .08), (r * .03, prof * .06)], brillo, "y", 8, tapas=False)


def aspas(o, r, m="rojo", e=.0003):
    """Las tres aspas de la Comuna, sobre el plano en el que se está parado."""
    for k in range(3): w = math.pi / 2 + 2 * math.pi * k / 3; pinta(o, [(r * a * math.cos(w + b), r * a * math.sin(w + b)) for a, b in ((.15, -.9), (.5, -.35), (1.15, 0), (.5, .35), (.15, .9))], m, e)


def barras(o, x, y, h, m="marca", W=(1, 1, 2, 1, 3, 1, 2)):
    """Código de barras: la Comuna no firma, numera."""
    for w in W: pinta(o, [(x, y - h / 2), (x + w * h * .09, y - h / 2), (x + w * h * .09, y + h / 2), (x, y + h / 2)], m); x += w * h * .09 + h * .13


def calados(o, c, s, a, n, paso):
    """Triángulos negros alternados, pintados sobre un costado plano."""
    plano(o, c, (0, s, 0), (0, 0, 1))
    for i in range(n): k = 1 if i % 2 else -1; pinta(o, [((i - (n - 1) / 2) * paso + x * a / 2, y * k * a * .42) for x, y in ((-1, -1), (1, -1), (0, 1))][::k], "negro")
    o.volver()


def tri(r, g=90): return [(r * math.cos(math.radians(g + a)), r * math.sin(math.radians(g + a))) for a in (0, 120, 240)]


def cara(o, P, i, y, s=None):
    """Se para en el medio de la cara i de un contorno (x, z): x va para la boca del lado derecho y para atrás del izquierdo."""
    a, b = V(P[i]), V(P[(i + 1) % len(P)]); c = (a + b) / 2; d = b - a; s = s or (1 if c[0] > 0 else -1); d = d if d[1] * 1. > 0 else -d; plano(o, (c[0], y, ZC + c[1]), (0, s, 0), (d[0], 0, d[1]))


# -- Lanzaenjambre Asamblea ------------------------------------------------------------------------------------------
def arma(T):
    o = T.en("arma", "cuerpo"); zc = lambda P: [(x, z + ZC) for x, z in P]; H = hexp(.074, .1, .056)
    # prisma: tres tramos de cerámica sobre el alma oscura, con cuadernas rojas en las juntas
    loft(o, [(.046, zc(meter(H, .012))), (.05, zc(meter(H, .0055))), (.486, zc(meter(H, .0055)))], "grafito")
    for a, b in ((.066, .196), (.212, .342), (.358, .47)): loft(o, [(a, zc(meter(H, .0045))), (a + .004, zc(H)), (b - .004, zc(H)), (b, zc(meter(H, .0045)))], "hueso")
    for y in (.058, .204, .35): anillo(o, zc(meter(H, -.0032)), zc(meter(H, .007)), y - .0065, y + .0065, "carmesi", .0018)
    for s in (1, -1):                   # largueros rojos en los filos de los costados, con sus tacos
        viga(o, (s * .1035, .056, ZC), (s * .1035, .478, ZC), .0115, .0105, "carmesi", .002)
        for y in (.13, .278, .414): o.caja((s * .1035, y, ZC), (.0155, .03, .0165), "grafito"); tornillo(o, (s * .1112, y, ZC), .0036, eje="x", s=s)
    # caras: emblema, código, ranuras y el triángulo calado (las de arriba se ven en primera persona)
    for i in (1, 5, 7, 11):              # 1 y 5 arriba (derecha e izquierda), 7 y 11 abajo
        s = 1 if i in (1, 11) else -1; alto = i in (1, 5)
        cara(o, H, i, .131); o.caja((0, .0, .0006), (.1, .034, .0022), "hueso2", b=.0008 if alto else 0)
        if alto: aspas(o, .0125, e=.0021); [o.caja((s * x, 0, .0016), (.013, .0042, .0016), "negro") for x in (-.036, .036)]
        else: [pinta(o, [(-.039 + j * .012, -.011), (-.034 + j * .012, -.011), (-.034 + j * .012, .011), (-.039 + j * .012, .011)], "negro", .0019) for j in range(7)]
        o.volver(); cara(o, H, i, .277)
        for j in range(5): q = [(x + (j - 2) * .0165, y * (1 if j % 2 else -1)) for x, y in ((-.0105, -.0095), (.0105, -.0095), (0, .0095))]; pinta(o, q if j % 2 else q[::-1], "negro", .0004)
        for x in (-.052, .052): tornillo(o, (x, 0, 0), .0034) if i in (1, 5) else None
        o.volver(); cara(o, H, i, .414)
        if alto: barras(o, -.034, .0075, .011); pinta(o, [(-.034, -.013), (.034, -.013), (.034, -.0095), (-.034, -.0095)], "rojo"); taco(o, (.026, .006, .0004), (.016, .008, .0016), "brasa")
        else: o.caja((0, 0, .0006), (.066, .03, .0022), "hueso2")
        o.volver()
    # tapa de servicio, riel y panel de cuenta sobre el lomo
    o.caja((0, .131, ZC + .0572), (.104, .094, .0046), "hueso2", b=.0014); [prisma(o, [(.095 + k * .024, ZC + .058), (.107 + k * .024, ZC + .058), (.107 + k * .024, ZC + .0622), (.099 + k * .024, ZC + .0622)], .07, "grafito", .001) for k in range(4)]; tornillos_z(o, [(s * .046, y) for s in (1, -1) for y in (.09, .172)], ZC + .0595)
    o.caja((0, .277, ZC + .0575), (.03, .118, .0056), "carmesi", b=.0014); [taco(o, (0, .226 + i * .0102, ZC + .0612), (.024, .0058, .0034), "grafito", .8) for i in range(11)]
    for s in (1, -1): o.caja((s * .046, .277, ZC + .0565), (.034, .1, .0024), "hueso2", b=.0008); [o.caja((s * .046, .25 + k * .018, ZC + .0578), (.022, .0045, .0012), "negro") for k in range(4)]
    o.caja((0, .414, ZC + .0572), (.082, .07, .0044), "hueso2", b=.0014); plano(o, (0, .414, ZC + .0594), (1, 0, 0), (0, 1, 0)); aspas(o, .021, "rojo", .0004); o.volver()
    tablero(o, (0, .036, ZC + .064)); bajo(o); atras(o); boca(o)


def tornillos_z(o, P, z, m="acero", r=.003): [tornillo(o, (x, y, z), r, m) for x, y in P]


def tablero(o, c):
    """La cuenta de celdas mirando al que tira: ocho cuadros en el mismo orden que la boca."""
    x, y, z = c; prisma(o, [(y - .024, z - .012), (y + .034, z - .012), (y + .034, z - .003), (y + .012, z + .0195), (y + .002, z + .0195), (y - .024, z - .003)], .094, "hueso", .0022); prisma(o, [(y - .026, z - .0135), (y + .037, z - .0135), (y + .037, z - .0085), (y - .026, z - .0085)], .102, "carmesi", .0014)
    p, q = V([0, y - .024, z - .003]), V([0, y + .002, z + .0195]); plano(o, (p + q) / 2, (1, 0, 0), q - p); o.caja((0, 0, .0004), (.084, .0285, .0026), "grafito", b=.001); o.caja((-.011, 0, .0014), (.053, .0238, .0016), "negro")
    for i in range(4):
        for j in range(2): taco(o, (-.011 + (i - 1.5) * .0122, (.5 - j) * .0108, .0024), (.0096, .0086, .0015), "ojo")
    o.torno((.0285, .004, .001), [(.0068, 0), (.0068, .0022), (.005, .003), (.0044, .0016)], "carmesi", "z", 6); o.torno((.0285, .004, .0014), [(.0044, 0), (.002, .0012), (.0003, .0014)], "brasa", "z", 10, tapas=False); [o.caja((.0285 + k * .0042 - .0042, -.0088, .0018), (.0026, .0042, .0016), "brasa" if k else "hueso2") for k in range(3)]
    o.volver(); [o.caja((s * .0475, y + .012, z - .001), (.003, .026, .008), "carmesi") for s in (1, -1)]


def bajo(o):
    """Quilla con el grupo del gatillo y el agarre de adelante; todo recto, sin una curva para la mano."""
    liviano(o, lambda: empunadura(o, -.018, .033, .36, .102, .03, "goma", "carmesi", "hueso2")); guardamonte(o, -.014, .026, .032, .005, "carmesi", .0105); o.mover(mat(None, (0, .001, .042))); gatillo(o, "acero"); o.volver()
    prisma(o, [(-.056, .066), (.262, .066), (.262, .046), (.25, .04), (.17, .04), (.15, .046), (.112, .046), (.1, .034), (.033, .031), (-.03, .032), (-.05, .044)], .0262, "carmesi", .002); prisma(o, [(-.052, .066), (.1, .066), (.1, .053), (-.052, .053)], .034, "grafito", .0016)
    for s in (1, -1): calados(o, (s * .0131, .069, .043), s, .0115, 5, .0085); o.caja((s * .0172, .022, .0595), (.0014, .05, .003), "brasa"); tornillo(o, (s * .0131, .018, .0445), .0052, "carmesi", "x", s, .002); o.caja((s * .0162, .0115, .0455), (.0024, .0135, .0034), "carmesi")
    [tornillo(o, (s * .0132, y, z), .003, eje="x", s=s) for s in (1, -1) for y, z in ((-.036, .0515), (.09, .0435))]
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 18, 3.); [taco(o, (0, .0162, -.012 - i * .0095), (.021, .003, .0045), "goma") for i in range(4)]; octo_z(o, [(-.0665, .0155, .0185), (-.0635, .0172, .0205), (-.0555, .0172, .0205), (-.0535, .0155, .0185)], "carmesi"); octo_z(o, [(-.0015, .0148, .0175), (.0005, .0165, .02), (.012, .0165, .02)], "hueso2"); o.volver()
    # caja de guiado debajo del prisma, adelante de la mano
    prisma(o, [(.292, .05), (.45, .05), (.45, .034), (.432, .02), (.32, .02), (.292, .036)], .078, "hueso", .003); prisma(o, [(.3, .0245), (.444, .0245), (.436, .0155), (.324, .0155)], .052, "carmesi", .0018); [calados(o, (s * .0391, .384, .035), s, .017, 5, .0125) for s in (1, -1)]
    prisma(o, [(.446, .0465), (.4535, .0465), (.4535, .0355), (.446, .0305)], .062, "grafito", .001); ojito(o, (0, .456, .0395), .0072, .012)


def octo_z(o, S, m, c=.3):
    """Octógono a lo largo de z: (z, medio ancho, medio fondo)."""
    P = lambda a, b: (lambda k: [(a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b)])(c * 2 * min(a, b)); loft(o, [(z, P(a, b)) for z, a, b in S], m, "z")


def atras(o):
    """La mitad de atrás es armazón pelado: reticulado rojo, el alma con sus pilas y la placa que se pega al autómata."""
    y0, y1 = -.198, .056; A = lambda s, y: (s * (.05 + .014 * (y - y0) / (y1 - y0)), y, ZC + .036 + .004 * (y - y0) / (y1 - y0)); B = lambda s, y: (s * (.05 + .014 * (y - y0) / (y1 - y0)), y, ZC - .034)
    for s in (1, -1):
        viga(o, A(s, y0), A(s, y1), .0095, .011, "carmesi", .0018); viga(o, B(s, y0), B(s, y1), .0095, .011, "carmesi", .0018); Y = np.linspace(y0 + .02, y1 - .012, 6)
        for k, (a, b) in enumerate(zip(Y, Y[1:])): viga(o, (A if k % 2 else B)(s, a), (B if k % 2 else A)(s, b), .0066, .0074, "carmesi", 0, (s, 0, 0))
        for k, y in enumerate(Y): q = (B if k % 2 == 0 else A)(s, y); o.caja((q[0] + s * .0012, y, q[2]), (.0105, .017, .0145), "grafito"); tornillo(o, (q[0] + s * .0062, y, q[2]), .0032, eje="x", s=s) if k in (0, 3) else None
    [viga(o, (-.05, y, ZC + .036), (.05, y, ZC + .036), .0074, .0074, "carmesi", 0) for y in (-.12, -.03)]
    octo(o, [(-.2, ZC, .026, .023), (-.196, ZC, .03, .027), (.05, ZC, .03, .027)], "grafito", .28)
    for i in range(4): y = -.166 + i * .054; octo(o, [(y - .021, ZC, .0315, .0285), (y - .018, ZC, .0345, .031), (y + .018, ZC, .0345, .031), (y + .021, ZC, .0315, .0285)], "hueso2", .28); [o.caja((s * .0348, y, ZC), (.0016, .024, .0044), "brasa") for s in (1, -1)]; o.caja((0, y, ZC + .0312), (.03, .022, .002), "grafito")
    # lomo de cerámica (lo que queda más cerca de la cara)
    prisma(o, [(-.178, ZC + .036), (.004, ZC + .036), (.004, ZC + .0525), (-.004, ZC + .057), (-.15, ZC + .0545), (-.178, ZC + .044)], .066, "hueso", .0034); prisma(o, [(-.184, ZC + .032), (.01, ZC + .032), (.01, ZC + .039), (-.184, ZC + .039)], .076, "carmesi", .0016)
    plano(o, (0, -.077, ZC + .0558), (1, 0, 0), (0, 1, .0171)); o.caja((0, -.032, .0006), (.044, .05, .0024), "hueso2", b=.0009); barras(o, -.0145, -.032, .013, W=(1, 2, 1, 1, 3, 1)); [o.caja((0, .012 + k * .0085, .0004), (.04, .0035, .0016), "negro") for k in range(4)]; [tornillo(o, (s * .027, y, 0), .0028) for s in (1, -1) for y in (-.062, .054)]; o.volver()
    for s in (1, -1):
        manga(o, [(s * .022, -.196, ZC + .018), (s * .05, -.15, ZC + .012), (s * .058, -.06, ZC + .004), (s * .062, .02, ZC + .01), (s * .056, .054, ZC + .014)], .0058); manga(o, [(s * .02, -.196, ZC - .012), (s * .044, -.14, ZC - .016), (s * .046, -.04, ZC - .02), (s * .044, .052, ZC - .02)], .0048, franja=None, n=2)
    o.caja((0, -.12, ZC - .043), (.074, .13, .012), "goma", b=.004); [o.caja((0, -.172 + i * .0208, ZC - .049), (.066, .012, .004), "goma") for i in range(6)]
    # placa de acople
    zc = lambda P: [(x, z + ZC) for x, z in P]; P = hexp(.052, .076, .054); loft(o, [(-.238, zc(meter(P, .005))), (-.234, zc(P)), (-.204, zc(P)), (-.198, zc(meter(P, .008)))], "grafito")
    for k in (1, -1): prisma(o, [(-.232, ZC + k * .044), (-.206, ZC + k * .044), (-.209, ZC + k * .06), (-.229, ZC + k * .06)], .088, "hueso", .0024)
    for s in (1, -1): prisma(o, [(-.231, ZC - .018), (-.207, ZC - .018), (-.207, ZC + .018), (-.231, ZC + .018)], .014, "carmesi", .0018, s * .074); o.caja((s * .0815, -.219, ZC), (.0016, .012, .016), "brasa")
    o.torno((0, -.238, ZC), [(.02, .002), (.02, -.0045), (.0225, -.006), (.031, -.006), (.0335, -.004), (.0335, .002)], "acero", "y", 18, cerrado=True); tor(o, (0, -.2395, ZC), .0375, .0018, "ojo", "y", 18, 4); o.torno((0, -.238, ZC), [(.0, -.003), (.0145, -.003), (.017, .002)], "carmesi", "y", 6, tapas=False)
    for a in (30, 90, 150, 210, 270, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); o.torno((c * .0462, -.238, ZC + s * .0408), [(.0045, -.004), (.0062, -.0028), (.0062, .001)], "acero", "y", 6)


def boca(o):
    """El cabezal: marco de cerámica, la ceja con los cinco ojos y las ocho celdas vacías; las tapas van aparte."""
    zc = lambda P: [(x, z + ZC) for x, z in P]; P = hexp(.088, .115, .065, .006); R = recta(.0862, .0452)
    anillo(o, zc(P), zc(R), .472, .55, "hueso", .004); anillo(o, zc(meter(P, -.0022)), zc(meter(P, .006)), .494, .504, "carmesi", .0016); anillo(o, zc(meter(P, .0035)), zc(recta(.0824, .0416)), .546, .5555, "grafito", .002); anillo(o, zc(recta(.0866, .0456)), zc(recta(.0838, .0428)), .489, .554, "grafito", .0008)
    o.caja((0, .4905, ZC), (.172, .003, .09), "grafito")
    for x in (-.0415, 0, .0415): o.caja((x, .52, ZC), (.0036, .058, .086), "hueso2")
    o.caja((0, .52, ZC), (.168, .058, .0036), "hueso2")
    for x, z in CELDAS:
        o.torno((x, .492, ZC + z), [(.0125, 0), (.0092, .005)], "grafito", "y", 6); o.torno((x, .497, ZC + z), [(.0046, 0), (.0004, .0016)], "brasa", "y", 6, tapas=False)
    # bisagras fijas de cada fila, traba y bulones del marco
    for z in (.0412, .0002): [o.caja((x, .5565, ZC + z), (.028, .0035, .0036), "grafito") for x, _ in CELDAS[:4]]
    for s in (1, -1):
        for z in (.034, -.034): tornillo(o, (s * .0925, .5555, ZC + z), .0042, eje="y")
        o.caja((s * .1005, .556, ZC), (.0085, .002, .016), "ojo")
        plano(o, (s * .1072, .524, ZC + .0325), (0, s, 0), (-s * .027, 0, .065)); o.caja((0, 0, .0), (.03, .032, .0026), "hueso2", b=.001); pinta(o, [(-.011, -.011), (.011, -.011), (0, .009)] , "marca", .0016); o.volver()
        plano(o, (s * .1072, .524, ZC - .0325), (0, s, 0), (s * .027, 0, .065)); [o.caja(((i - 1) * .01, 0, .0), (.0045, .03, .002), "negro") for i in range(3)]; o.volver()
    # ceja
    prisma(o, [(.478, ZC + .062), (.556, ZC + .062), (.5625, ZC + .068), (.5625, ZC + .079), (.557, ZC + .0835), (.512, ZC + .0835), (.478, ZC + .07)], .164, "hueso", .0032); prisma(o, [(.555, ZC + .0665), (.564, ZC + .0665), (.564, ZC + .0805), (.555, ZC + .0805)], .15, "grafito", .0014)
    for i in range(5): ojito(o, ((i - 2) * .0285, .567, ZC + .0736), .0068, .013)
    p, q = V([0, .478, ZC + .07]), V([0, .512, ZC + .0835]); plano(o, (p + q) / 2, (1, 0, 0), q - p); [taco(o, ((i - 2) * .0285, .002, .0004), (.015, .0046, .0016), "ojo") for i in range(5)]; [o.caja((s * .0715, 0, .0002), (.008, .022, .0016), "carmesi") for s in (1, -1)]; o.volver()
    [o.caja((s * .0835, .53, ZC + .0742), (.0044, .036, .012), "carmesi", b=.0012) for s in (1, -1)]


def tapa(T):
    """Una tapa: cuelga de la bisagra de arriba (eje x), tapada mira para la boca. Gira para arriba al tirar."""
    o = T.en("arma", "tapa"); c = -.0196
    plano(o, (0, .0, c), (-1, 0, 0), (0, 0, 1)); o.caja((0, 0, .0016), (.0391, .0374, .0034), "tapa", b=.0014); o.caja((0, -.0005, .0036), (.0296, .0284, .0022), "tapa", b=.0014); pinta(o, tri(.0076, 90), "marca", .0049); [tornillo(o, (sx * .0112, sy * .0108 - .0005, .0044), .0018, h=.0008) for sx in (1, -1) for sy in (1, -1)]; o.volver()
    plano(o, (0, .0, c), (1, 0, 0), (0, 0, 1)); o.caja((0, 0, .0006), (.0345, .0335, .0016), "junta", b=.0006); [o.caja((x, 0, .0018), (.003, .026, .0016), "grafito") for x in (-.009, 0, .009)]; o.volver()
    o.cil((0, .0016, 0), .0021, .031, "acero", "x", 6); o.cil((0, .0016, 0), .0029, .0082, "tapa", "x", 6); o.caja((0, .001, -.0032), (.0074, .0034, .0074), "tapa")


# -- Relé -------------------------------------------------------------------------------------------------------------
ROT, RA = [(s * .1065, q * .0925 - .004) for q in (1, -1) for s in (1, -1)], .0625


def dron(T):
    o = T.en("dron", "cuerpo"); C = V([(.014, .096), (-.014, .096), (-.05, .05), (-.05, -.052), (-.03, -.09), (.03, -.09), (.05, -.052), (.05, .05)]); L = lambda *S: [(z, meter(C, d) if d else C) for z, d in S]
    # dos cáscaras de cerámica con la faja roja al medio
    loft(o, L((.0045, .002), (.0065, 0), (.017, 0), (.034, .0165), (.0365, .0205)), "hueso", "z"); loft(o, L((-.0065, .006), (.0065, .006)), "carmesi", "z"); loft(o, L((-.0305, .0215), (-.0285, .0175), (-.014, 0), (-.0065, 0), (-.0045, .002)), "hueso", "z")
    # lomo: visor de estado, rejilla y las tres aspas
    plano(o, (0, -.012, .0365), (1, 0, 0), (0, 1, 0)); o.caja((0, -.024, .0004), (.044, .05, .0032), "hueso2", b=.0012); o.mover(mat(None, (0, -.024, 0))); aspas(o, .0175, "rojo", .0023); o.volver(); [o.caja((0, .012 + i * .007, 0), (.03, .0034, .0024), "negro") for i in range(4)]; [tornillo(o, (s * .0185, y, .0016), .002) for s in (1, -1) for y in (-.044, -.004)]; o.volver()
    # ojo negro triangular con marco rojo
    plano(o, (0, .1035, .003), (-1, 0, 0), (0, -.3, 1)); ojo3(o, lambda r: V(tri(r, -90))); o.volver()
    for s in (1, -1): o.caja((s * .0505, -.004, .0115), (.0024, .05, .0058), "carmesi", b=.0008); o.caja((s * .0506, -.004, -.0105), (.0024, .036, .0038), "ojo", b=.0006); [o.caja((s * .05, -.004 + (i - 1) * .02, .0115), (.0044, .006, .0036), "negro") for i in range(3)]
    # brazos: viga roja con funda de cerámica
    for x, y in ROT:
        a, b = V([math.copysign(.04, x), y * .5 - .002, 0.]), V([x, y, 0.]); d = (b - a) / np.linalg.norm(b - a); f = b - d * (RA + .003); viga(o, a, f, .016, .0105, "carmesi", .002); viga(o, a + d * .008, f - d * .006, .0205, .0068, "hueso", .002); p = f + d * .001; viga(o, p - d * .006, p + d * .0035, .03, .0185, "hueso", .003); viga(o, p - d * .0085, p - d * .0055, .0245, .014, "grafito", .001)
        # aro rojo, motor y tres rayos
        o.torno((x, y, 0), [(RA - .006, -.0085), (RA - .003, -.0115), (RA, -.0095), (RA + .001, -.003), (RA + .001, .004), (RA - .001, .0085), (RA - .0035, .0095), (RA - .006, .0075)], "carmesi", "z", 28, cerrado=True)
        o.torno((x, y, 0), [(.0062, -.0135), (.0098, -.0115), (.0112, -.006), (.0112, -.0005), (.007, .0008)], "grafito", "z", 14); o.torno((x, y, 0), [(.0114, -.0072), (.0122, -.0062), (.0122, -.0044), (.0114, -.0034)], "hueso2", "z", 14, tapas=False); g0 = math.atan2(-d[1], -d[0])
        for k in range(3): w = g0 + 2 * math.pi * k / 3; e = V([math.cos(w), math.sin(w), 0]); viga(o, b + e * .008 + V([0, 0, -.006]), b + e * (RA - .004) + V([0, 0, -.0058]), .0042, .0066, "grafito", .001)
        o.torno((x, y, -.0132), [(.0002, -.0012), (.0048, -.0008), (.0056, .0004)], "ojo", "z", 10, tapas=False)
    # panza: triángulo rojo en relieve con la lente al medio; es lo que se ve desde abajo
    plano(o, (0, .004, -.0305), (1, 0, 0), (0, -1, 0)); T1, T2, T3 = V(tri(.045, -90)), V(tri(.03, -90)), V(tri(.0265, -90))
    n = 3; v = [(x, y, 0.) for x, y in T1] + [(x * .97, y * .97, .0042) for x, y in T1] + [(x, y, .0042) for x, y in T2] + [(x, y, .0002) for x, y in T2]; cerrar(o, v, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i) for k in range(4) for i in range(n)], "carmesi")
    pinta(o, T2, "negro", .0006); o.torno((0, 0, 0), [(.013, .0), (.0135, .004), (.0115, .0054), (.0098, .0046)], "grafito", "z", 18); o.torno((0, 0, .001), [(.0102, .003), (.007, .0058), (.003, .0072), (.0003, .0075)], "vidrio", "z", 16, tapas=False); o.torno((0, 0, .0072), [(.003, 0), (.0018, .001), (.0002, .0014)], "ojo", "z", 8, tapas=False)
    [tornillo(o, (.0365 * math.cos(w), .0365 * math.sin(w), .004), .0024) for w in (math.radians(-90 + 120 * k) for k in range(3))]; o.volver()
    plano(o, (0, .004, -.0305), (1, 0, 0), (0, -1, 0)); [pinta(o, [(s * .0262, .049), (s * .0205, .049), (s * .012, .034), (s * .0177, .034)][::s], "rojo", .0004) for s in (1, -1)]; [pinta(o, [(s * .0142, .049), (s * .0085, .049), (0, .034), (s * .0057, .034)][::s], "rojo", .0004) for s in (1, -1)]; barras(o, -.026, -.036, .009, W=(1, 2, 1, 3)); [pinta(o, [(.012 + i * .0045, -.041), (.0145 + i * .0045, -.041), (.0145 + i * .0045, -.031), (.012 + i * .0045, -.031)], "negro", .0004) for i in range(4)]; o.volver()
    # cola: enlace con los otros dos, antena y luz
    octo(o, [(-.106, .004, .0125, .0085), (-.103, .004, .0155, .0115), (-.088, .004, .0155, .0115)], "grafito", .28); o.caja((0, -.1064, .004), (.0195, .0016, .0036), "ojo", b=.0004); [o.tubo([(s * .017, -.078, .026), (s * .019, -.084, .046), (s * .0195, -.087, .066)], .0013, "junta", 5) for s in (1, -1)]; [o.cil((s * .0172, -.079, .031), .0028, .012, "carmesi", "z", 8) for s in (1, -1)]
    o = T.en("dron", "helice"); helice(o, RA - .008, "junta", "hueso", 3, .0185, "tapa", .0085, 32, 13, .007, .0018)


def ojo3(o, M):
    n = 3; q = lambda P, z: [(x, y, z) for x, y in P]; v = q(M(.04), -.03) + q(M(.044), .0045) + q(M(.04), .008) + q(M(.031), .008) + q(M(.029), .003); cerrar(o, v, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 5) * n + (i + 1) % n, ((k + 1) % 5) * n + i) for k in range(5) for i in range(n)], "carmesi")
    v = q(M(.0298), .0032) + q(M(.018), .0086) + [(0, 0, .0098)]; o.malla(v, [(i, (i + 1) % 3, 3 + (i + 1) % 3, 3 + i) for i in range(3)] + [(3, 4, 6), (4, 5, 6), (5, 3, 6)], "vidrio")
    o.torno((0, 0, .009), [(.0072, -.0006), (.0078, .0016), (.0062, .003), (.0052, .0018)], "grafito", "z", 14); o.torno((0, 0, .0098), [(.0052, .0), (.003, .0016), (.0003, .002)], "ojo", "z", 12, tapas=False); [tornillo(o, (x * .84, y * .84, .008), .0022) for x, y in M(.0425)]


def construir():
    T = Mesa(); arma(T); tapa(T); dron(T); return T.o
