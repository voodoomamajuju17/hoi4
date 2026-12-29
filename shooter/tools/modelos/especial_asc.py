"""Arma especial y dron de la ASC. Lanzaenjambre Asamblea: prisma hexagonal de cerámica con la boca hecha de celdas de tapa roja, armazón a la
vista, cinco ojos iguales en la ceja y una placa magnética donde iría la culata. Relé: el cuadricóptero de aros rojos y ojo triangular que
vuela de a tres. Acá también viven las formas que comparten las especiales de otras facciones (plano, anillo, viga, helice)."""
import math, sys
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC
from asc_automata import piel, tor, cerrar
from armas import MATS_ASC2, prisma, octo, meter, empunadura, guardamonte, gatillo

MATS = {k: dict(v, ba=0.) for k, v in MATS_ASC2.items()}
MATS["hueso"].update(cm=.5, r=.38); MATS["carmesi"].update(c=(150, 22, 24), r=.34, g=.42, fi=(150, 104, 96))
MATS.update(rojo=dict(c=(158, 26, 26), r=.45, g=0., s=.5, ba=0., pin=True), blanco=dict(c=(206, 200, 186), r=.5, g=0., s=.5, ba=0., pin=True), tapa=dict(MATS["carmesi"], c=(172, 26, 26), pan=0., g=.5, r=.3))
MATS["ojo"].update(c=(150, 0, 5)); MATS["brasa"].update(c=(178, 10, 4), em=1.)
# los mismos materiales con más lugar en el atlas (C: lo que queda pegado a la cara) o con menos (L: lo que casi no se ve)
for _k in ("hueso", "hueso2", "carmesi", "grafito"): MATS[_k + "C"] = dict(MATS[_k], lu=.45, s=.4, g=MATS[_k]["g"] * .7); MATS[_k + "L"] = MATS[_k]
MATS["hueso"]["lu"] = MATS["hueso2"]["lu"] = MATS["carmesi"]["lu"] = .7
CHICO = {**{k + "C": 1.35 for k in ("hueso", "hueso2", "carmesi", "grafito")}, **{k + "L": .55 for k in ("hueso", "hueso2", "carmesi", "grafito")}, "goma": .7, "junta": .8}
ZC = .102                                    # altura del eje del prisma
CELDAS = [((i - 1.5) * .0415, (.5 - j) * .041) for j in range(2) for i in range(4)]      # centros (x, z) desde el eje: fila de arriba primero


# -- taller ------------------------------------------------------------------------------------------------------
I4, ESPEJO = np.eye(4), np.diag([-1., 1., 1., 1.])


def copias(T, a, p, Ms, j):
    """Abre un juego de la pieza que se modela una vez y se repite con cada matriz de Ms (en metros, en el espacio de la pieza): todas usan la misma textura."""
    o = T.en(a, p, juego="." + j); t = mat(None, T.sitio(a, p) * ESC); i = np.linalg.inv(t); L = []
    for M in Ms: M = np.array(M, float); M[:3, 3] *= ESC; L.append((t @ M @ i, lambda h: h))
    o.copias[f"{a}.{p}.{j}"] = L; return o


def talle(o, suf, M, f):
    """Corre f con los materiales que tengan un gemelo `<nombre><suf>` en M cambiados por ese."""
    c = o.malla; o.malla = lambda v, k, m, *a, **q: c(v, k, m + suf if m + suf in M else m, *a, **q); f(); del o.malla


def lustre():
    """El horno le pone a todo el relieve y las manchas de una chapa usada. Acá se agregan dos llaves para los materiales de las especiales: `lu`, cuánto de
    eso le queda (0 = espejo), y `tra`, el paso en metros de una trama de carbono (`ct` el color de la hebra que brilla, `tk` cuánto se nota)."""
    H = sys.modules.get("hornear")
    if H is None or hasattr(H, "_lustre"): return
    H._lustre = base = H.material
    def material(n, d):
        m, k = base(n, d); nt = m.node_tree; N = H.Nodos(nt); orm = k["orm"].node
        if "lu" in d: next(q for q in nt.nodes if q.type == "BUMP").inputs["Strength"].default_value = .8 * d["lu"]; orm.inputs[1].links[0].from_node.inputs[0].links[0].from_node.inputs[1].links[0].from_node.inputs[1].default_value = .3 * d["lu"]
        if "tra" in d:
            g = N.n("ShaderNodeNewGeometry").outputs; p, q = (N.n("ShaderNodeSeparateXYZ", {"Vector": g[x]}).outputs for x in ("Position", "Normal")); c = d["tra"] * ESC; w = N.m("GREATER_THAN", N.m("ABSOLUTE", q[0]), N.m("ABSOLUTE", q[2]))
            u = N.m("ADD", N.m("MULTIPLY", p[0], N.m("SUBTRACT", 1., w)), N.m("MULTIPLY", p[2], w)); e = N.m("LESS_THAN", N.m("FRACT", N.m("DIVIDE", N.m("ADD", N.m("FLOOR", N.m("DIVIDE", p[1], c)), N.m("FLOOR", N.m("DIVIDE", u, c))), 4.)), .4)      # sarga: dos hebras arriba, dos abajo
            k["color"] = N.mezcla(N.m("MULTIPLY", e, d.get("tk", .6)), k["color"], H.lin(d["ct"])); nt.links.new(N.m("ADD", orm.inputs[1].links[0].from_socket, N.m("MULTIPLY", e, -.07), sat=True), orm.inputs[1])
        return m, k
    H.material = material


lustre()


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


def media(o, filas, m):
    """La mitad derecha de un cuerpo por contornos: filas (y, puntos (x, z) de abajo hacia arriba), abierta en el plano del medio."""
    n = len(filas[0][1]); o.malla([(a, t, b) for t, P in filas for a, b in P], [(k * n + i, (k + 1) * n + i, (k + 1) * n + i + 1, k * n + i + 1) for k in range(len(filas) - 1) for i in range(n - 1)], m)


def lamina(o, c, d, m, ch=None):
    """Chapa apoyada, sin fondo y con los cantos en bisel. c: centro de la base."""
    x, y, h = d[0] / 2, d[1] / 2, d[2]; k = h if ch is None else ch; o.malla(V([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x + k, -y + k, h), (x - k, -y + k, h), (x - k, y - k, h), (-x + k, y - k, h)]) + V(c), [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)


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
    o.torno((0, 0, zc), [(r0 * .7, -r0 * .5), (r0, -r0 * .35), (r0, r0 * .3), (r0 * .72, r0 * .62), (r0 * .3, r0 * .8)], cubo, "z", 10)


def taco(o, c, d, m, k=.84):
    """Bloque chico: caja con la tapa achicada, sin chaflán (12 triángulos)."""
    o.caja(c, d, m, afina=(k, k))


def tornillo(o, c, r, m="acero", eje="z", s=1, h=.0012):
    """Cabeza de tornillo hexagonal, liviana."""
    o.torno(c, [(r, 0), (r * .74, s * h * 1.3)], m, eje, 6)


def liviano(o, f):
    """Corre f con todas las cajitas sin chaflán: el puño compartido trae treinta."""
    c = o.caja; o.caja = lambda *a, b=0., **k: c(*a, **k); f(); del o.caja


def liso(o, f):
    """Como liviano, y además sin los granitos del puño: quedan siempre debajo de la mano."""
    c = o.caja; o.caja = lambda q, d, m, b=0., **k: None if d[0] < .0025 else c(q, d, m, **k); f(); del o.caja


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
    x, y, z = c; o.torno(c, [(r * 1.2, -prof), (r * 1.32, -prof * .1), (r * 1.18, prof * .25), (r * .95, -prof * .1)], m, "y", 6, tapas=False, fase=0.); o.torno(c, [(r * 1.0, -prof * .1), (r * .6, prof * .12), (r * .06, prof * .24)], "vidrio", "y", 8, tapas=False); o.torno((x + r * .18, y + prof * .2, z + r * .16), [(r * .3, -prof * .08), (r * .03, prof * .06)], brillo, "y", 6, tapas=False)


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
def mitad(P):
    """La mitad derecha de un contorno de doce puntos (hexp o recta), de abajo hacia arriba y ya a la altura del eje."""
    return V([(0, P[10][1]), P[10], P[11], P[0], P[1], P[2], P[3], (0, P[3][1])]) + V([0, ZC])


def arma(T):
    H = hexp(.074, .1, .056); M = lambda d: mitad(meter(H, d) if d else H); o = copias(T, "arma", "cuerpo", (I4, ESPEJO), "lado")       # todo lo que es igual de los dos lados
    # prisma: tres tramos de cerámica con cuadernas rojas en las juntas
    for a, b in ((.066, .196), (.212, .342), (.358, .47)): media(o, [(a - .005, M(.0045)), (a + .004, M(0)), (b - .004, M(0)), (b + .005, M(.0045))], "hueso")
    for y in (.058, .204, .35): media(o, [(y + a, M(d)) for a, d in ((-.0065, .0056), (-.0065, -.0014), (-.0047, -.0032), (.0047, -.0032), (.0065, -.0014), (.0065, .0056))], "carmesi")
    viga(o, (.1035, .056, ZC), (.1035, .478, ZC), .0115, .0105, "carmesi", .002)          # larguero rojo en el filo del costado, con sus tacos
    for y in (.13, .278, .414): o.caja((.1035, y, ZC), (.0155, .03, .0165), "grafito"); tornillo(o, (.1112, y, ZC), .0036, eje="x")
    # caras: emblema, código, ranuras y el triángulo calado (las de arriba se ven en primera persona)
    for i in (1, 11):
        alto = i == 1; cara(o, H, i, .131); lamina(o, (0, 0, -.0004), (.1, .034, .0024), "hueso2")
        if alto: aspas(o, .0125, e=.0023); [taco(o, (x, 0, .0018), (.013, .0042, .0016), "negro") for x in (-.036, .036)]
        else: [pinta(o, [(-.039 + j * .012, -.011), (-.034 + j * .012, -.011), (-.034 + j * .012, .011), (-.039 + j * .012, .011)], "negro", .0022) for j in range(7)]
        o.volver(); cara(o, H, i, .277)
        for j in range(5): q = [(x + (j - 2) * .0165, y * (1 if j % 2 else -1)) for x, y in ((-.0105, -.0095), (.0105, -.0095), (0, .0095))]; pinta(o, q if j % 2 else q[::-1], "negro", .0004)
        [tornillo(o, (x, 0, 0), .0034) for x in ((-.052, .052) if alto else ())]; o.volver(); cara(o, H, i, .414)
        if alto: barras(o, -.034, .0075, .011); pinta(o, [(-.034, -.013), (.034, -.013), (.034, -.0095), (-.034, -.0095)], "rojo"); taco(o, (.026, .006, .0004), (.016, .008, .0016), "brasa")
        else: lamina(o, (0, 0, -.0004), (.066, .03, .0022), "hueso2")
        o.volver()
    lamina(o, (.046, .277, ZC + .0555), (.034, .1, .0024), "hueso2"); [taco(o, (.046, .25 + k * .018, ZC + .058), (.022, .0045, .0016), "negro") for k in range(4)]; tornillos_z(o, [(.046, y) for y in (.09, .172)], ZC + .0595)
    bajo_lado(o); talle(o, "C", MATS, lambda: atras_lado(o)); boca_lado(o)
    # lo del medio: mamparo de atrás, tapa de servicio, riel y panel de cuenta sobre el lomo
    o = T.en("arma", "cuerpo"); loft(o, [(y, [(x, z + ZC) for x, z in meter(H, d)]) for y, d in ((.046, .012), (.05, .0055), (.056, .0055))], "grafito")
    lamina(o, (0, .131, ZC + .0552), (.104, .094, .0046), "hueso2", .0022); [prisma(o, [(.095 + k * .024, ZC + .058), (.107 + k * .024, ZC + .058), (.107 + k * .024, ZC + .0632), (.099 + k * .024, ZC + .0632)], .07, "grafito", .0012) for k in range(4)]
    lamina(o, (0, .277, ZC + .055), (.03, .118, .0056), "carmesi", .002); [taco(o, (0, .226 + i * .0102, ZC + .0616), (.022, .0058, .0034), "grafito", .8) for i in range(11)]
    lamina(o, (0, .414, ZC + .0552), (.082, .07, .0044), "hueso2", .002); plano(o, (0, .414, ZC + .0596), (1, 0, 0), (0, 1, 0)); aspas(o, .021, "rojo", .0004); o.volver()
    talle(o, "C", MATS, lambda: (tablero(o, (0, .036, ZC + .064)), atras(o))); bajo(o); boca(o)
    o = T.en("arma", "cohete"); cohete(o)


def tornillos_z(o, P, z, m="acero", r=.003): [tornillo(o, (x, y, z), r, m) for x, y in P]


def tablero(o, c):
    """La cuenta de celdas mirando al que tira: ocho cuadros en el mismo orden que la boca."""
    x, y, z = c; prisma(o, [(y - .024, z - .012), (y + .034, z - .012), (y + .034, z - .003), (y + .012, z + .0195), (y + .002, z + .0195), (y - .024, z - .003)], .094, "hueso", .0022); prisma(o, [(y - .026, z - .0135), (y + .037, z - .0135), (y + .037, z - .0085), (y - .026, z - .0085)], .102, "carmesi", .0014)
    p, q = V([0, y - .024, z - .003]), V([0, y + .002, z + .0195]); plano(o, (p + q) / 2, (1, 0, 0), q - p); o.caja((0, 0, .0004), (.084, .0285, .0026), "grafito", b=.0008); o.caja((-.011, 0, .0014), (.053, .0238, .0016), "negro")
    for i in range(4):
        for j in range(2): taco(o, (-.011 + (i - 1.5) * .0122, (.5 - j) * .0108, .0024), (.0096, .0086, .0015), "ojo")
    o.torno((.0285, .004, .001), [(.0068, 0), (.0068, .0022), (.005, .003), (.0044, .0016)], "carmesi", "z", 6); o.torno((.0285, .004, .0014), [(.0044, 0), (.002, .0012), (.0003, .0014)], "brasa", "z", 10, tapas=False); [o.caja((.0285 + k * .0042 - .0042, -.0088, .0018), (.0026, .0042, .0016), "brasa" if k else "hueso2") for k in range(3)]
    o.volver(); [o.caja((s * .0475, y + .012, z - .001), (.003, .026, .008), "carmesi") for s in (1, -1)]


def bajo(o):
    """Quilla con el grupo del gatillo y el agarre de adelante; todo recto, sin una curva para la mano."""
    liso(o, lambda: empunadura(o, -.018, .033, .36, .102, .03, "goma", "carmesi", "hueso2")); guardamonte(o, -.014, .026, .032, .005, "carmesi", .0105); o.mover(mat(None, (0, .001, .042))); gatillo(o, "acero"); o.volver()
    prisma(o, [(-.056, .066), (.262, .066), (.262, .046), (.25, .04), (.17, .04), (.15, .046), (.112, .046), (.1, .034), (.033, .031), (-.03, .032), (-.05, .044)], .0262, "carmesi", .002); prisma(o, [(-.052, .066), (.1, .066), (.1, .053), (-.052, .053)], .034, "grafito", .0016)
    o.mover(mat(rot("x", -11.5), (0, .208, .03))); piel(o, [(-.055, 0, 0, .0148, .0175), (0, 0, 0, .0138, .0165)], "goma", 16, 3.); [taco(o, (0, .0162, -.012 - i * .0095), (.021, .003, .0045), "goma") for i in range(4)]; octo_z(o, [(-.0665, .0155, .0185), (-.0635, .0172, .0205), (-.0555, .0172, .0205), (-.0535, .0155, .0185)], "carmesi"); octo_z(o, [(-.0015, .0148, .0175), (.0005, .0165, .02), (.012, .0165, .02)], "hueso2"); o.volver()
    # caja de guiado debajo del prisma, adelante de la mano
    prisma(o, [(.292, .05), (.45, .05), (.45, .034), (.432, .02), (.32, .02), (.292, .036)], .078, "hueso", .003); prisma(o, [(.3, .0245), (.444, .0245), (.436, .0155), (.324, .0155)], .052, "carmesi", .0018)
    prisma(o, [(.446, .0465), (.4535, .0465), (.4535, .0355), (.446, .0305)], .062, "grafito", .001); ojito(o, (0, .456, .0395), .0072, .012)


def bajo_lado(o):
    calados(o, (.0131, .069, .043), 1, .0115, 5, .0085); taco(o, (.0172, .022, .0595), (.0014, .05, .003), "brasa"); tornillo(o, (.0131, .018, .0445), .0052, "carmesi", "x", 1, .002); taco(o, (.0162, .0115, .0455), (.0024, .0135, .0034), "carmesi")
    [tornillo(o, (.0132, y, z), .003, eje="x") for y, z in ((-.036, .0515), (.09, .0435))]; calados(o, (.0391, .384, .035), 1, .017, 5, .0125)


def octo_z(o, S, m, c=.3):
    """Octógono a lo largo de z: (z, medio ancho, medio fondo)."""
    P = lambda a, b: (lambda k: [(a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k), (-a + k, -b), (a - k, -b)])(c * 2 * min(a, b)); loft(o, [(z, P(a, b)) for z, a, b in S], m, "z")


Y0, Y1 = -.198, .056                        # dónde empieza y termina el armazón de atrás


def atras_lado(o):
    """La mitad de atrás es armazón pelado. Este es el reticulado rojo de un costado, con las mangas que pasan por adentro."""
    A = lambda y: V([.05 + .014 * (y - Y0) / (Y1 - Y0), y, ZC + .036 + .004 * (y - Y0) / (Y1 - Y0)]); B = lambda y: V([.05 + .014 * (y - Y0) / (Y1 - Y0), y, ZC - .034])
    viga(o, A(Y0), A(Y1), .0095, .011, "carmesi", .0018); viga(o, B(Y0), B(Y1), .0095, .011, "carmesi", .0018); Y = np.linspace(Y0 + .02, Y1 - .012, 6)
    for k, (a, b) in enumerate(zip(Y, Y[1:])): viga(o, (A if k % 2 else B)(a), (B if k % 2 else A)(b), .0066, .0074, "carmesi", 0, (1, 0, 0))
    for k, y in enumerate(Y): q = (B if k % 2 == 0 else A)(y); o.caja((q[0] + .0012, y, q[2]), (.0105, .017, .0145), "grafito", b=.0016 if k % 2 else 0); tornillo(o, (q[0] + .0062, y, q[2]), .0032, eje="x") if k in (0, 3) else None; tornillo(o, (q[0] + .0006, y, q[2] + .0071), .003) if k % 2 else None
    manga(o, [(.022, -.196, ZC + .018), (.05, -.15, ZC + .012), (.058, -.06, ZC + .004), (.062, .02, ZC + .01), (.056, .054, ZC + .014)], .0058, n=2); manga(o, [(.02, -.196, ZC - .012), (.044, -.14, ZC - .016), (.046, -.04, ZC - .02), (.044, .052, ZC - .02)], .0048, franja=None, n=2)
    [taco(o, (.0348, -.166 + i * .054, ZC), (.0016, .024, .0044), "brasa") for i in range(4)]; prisma(o, [(-.231, ZC - .018), (-.207, ZC - .018), (-.207, ZC + .018), (-.231, ZC + .018)], .014, "carmesi", .0018, .074); taco(o, (.0815, -.219, ZC), (.0016, .012, .016), "brasa")


def atras(o):
    """El alma con sus pilas, el lomo de cerámica y la placa que se pega al autómata."""
    [viga(o, (-.05, y, ZC + .036), (.05, y, ZC + .036), .0074, .0074, "carmesi", .001) for y in (-.12, -.03)]
    octo(o, [(-.2, ZC, .026, .023), (-.196, ZC, .03, .027), (.05, ZC, .03, .027)], "grafito", .28)
    for i in range(4): y = -.166 + i * .054; octo(o, [(y - .021, ZC, .0315, .0285), (y - .018, ZC, .0345, .031), (y + .018, ZC, .0345, .031), (y + .021, ZC, .0315, .0285)], "hueso2", .28); taco(o, (0, y, ZC + .0312), (.03, .022, .002), "grafito")
    # lomo de cerámica (lo que queda más cerca de la cara)
    prisma(o, [(-.178, ZC + .036), (.004, ZC + .036), (.004, ZC + .0525), (-.004, ZC + .057), (-.15, ZC + .0545), (-.178, ZC + .044)], .066, "hueso", .0034); prisma(o, [(-.184, ZC + .032), (.01, ZC + .032), (.01, ZC + .039), (-.184, ZC + .039)], .076, "carmesi", .0016)
    plano(o, (0, -.077, ZC + .0558), (1, 0, 0), (0, 1, .0171)); lamina(o, (0, -.032, -.0006), (.046, .052, .0024), "hueso2", .0012); barras(o, -.0145, -.032, .013, W=(1, 2, 1, 1, 3, 1)); [taco(o, (0, .012 + k * .0085, .0004), (.04, .0035, .0016), "negro") for k in range(4)]; [tornillo(o, (s * .027, y, 0), .0028) for s in (1, -1) for y in (-.062, .054)]; o.volver()
    o.caja((0, -.12, ZC - .043), (.074, .13, .012), "goma", b=.004); [taco(o, (0, -.172 + i * .0208, ZC - .049), (.066, .012, .004), "goma", .9) for i in range(6)]
    # placa de acople
    zc = lambda P: [(x, z + ZC) for x, z in P]; P = hexp(.052, .076, .054); loft(o, [(-.238, zc(meter(P, .005))), (-.234, zc(P)), (-.204, zc(P)), (-.198, zc(meter(P, .008)))], "grafitoL")
    for k in (1, -1): prisma(o, [(-.232, ZC + k * .044), (-.206, ZC + k * .044), (-.209, ZC + k * .06), (-.229, ZC + k * .06)], .088, "hueso", .0024)
    o.torno((0, -.238, ZC), [(.0335, .002), (.0335, -.004), (.031, -.006), (.0225, -.006), (.02, -.0045), (.02, .002)][::-1], "acero", "y", 16, tapas=False); tor(o, (0, -.2395, ZC), .0375, .0018, "ojo", "y", 16, 3); o.torno((0, -.238, ZC), [(.0, -.003), (.0145, -.003), (.017, .002)], "carmesi", "y", 6, tapas=False)
    for a in (30, 90, 150, 210, 270, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tornillo(o, (c * .0462, -.238, ZC + s * .0408), .0062, "acero", "y", -1, .0028)


def boca_lado(o):
    """Medio cabezal: el marco de cerámica con su faja roja y el labio de grafito."""
    P = hexp(.088, .115, .065, .006); E, R, L, D = (lambda d: mitad(meter(P, d) if d else P)), mitad(recta(.0862, .0452)), mitad(recta(.0824, .0416)), mitad(recta(.0838, .0428))
    media(o, [(.472, R), (.472, E(.004)), (.476, E(0)), (.546, E(0)), (.55, E(.004))], "hueso"); media(o, [(.494, E(.001)), (.494, E(-.0006)), (.4956, E(-.0022)), (.5024, E(-.0022)), (.504, E(-.0006)), (.504, E(.001))], "carmesi")
    media(o, [(.546, E(.0035)), (.5535, E(.0035)), (.5555, E(.0055)), (.5555, L), (.55, L)], "grafito"); media(o, [(.554, D), (.489, D)], "grafitoL")
    for z in (.034, -.034): tornillo(o, (.0925, .5555, ZC + z), .0042, eje="y")
    taco(o, (.1005, .556, ZC), (.0085, .002, .016), "ojo"); viga(o, (.0735, .53, ZC + .0742), (.0857, .53, ZC + .0742), .036, .012, "carmesi", .0012)
    plano(o, (.1072, .524, ZC + .0325), (0, 1, 0), (-.027, 0, .065)); lamina(o, (0, 0, -.0012), (.031, .033, .0026), "hueso2", .0014); pinta(o, [(-.011, -.011), (.011, -.011), (0, .009)], "marca", .0017); o.volver()
    plano(o, (.1072, .524, ZC - .0325), (0, 1, 0), (.027, 0, .065)); [taco(o, ((i - 1) * .01, 0, 0), (.0045, .03, .002), "negro") for i in range(3)]; o.volver()


def boca(o):
    """El cabezal por dentro, las bisagras de cada fila y la ceja con los cinco ojos. Los cohetes y las tapas van aparte: así se cuentan los que faltan."""
    o.caja((0, .4905, ZC), (.172, .003, .09), "grafitoL"); [o.caja((x, .52, ZC), (.0036, .058, .086), "hueso2") for x in (-.0415, 0, .0415)]; o.caja((0, .52, ZC), (.168, .058, .0036), "hueso2")
    for x, z in CELDAS:         # el fondo de la celda vacía: aro de contacto y la brasa que queda
        o.torno((x, .492, ZC + z), [(.0125, 0), (.009, .0045)], "grafito", "y", 6, tapas=False); o.malla([(x + .009 * math.cos(math.pi * (i + .5) / 3), .4962, ZC + z + .009 * math.sin(math.pi * (i + .5) / 3)) for i in range(6)], [(5, 4, 3, 2, 1, 0)], "brasa")
    for z in (.0412, .0002): o.caja((0, .5565, ZC + z), (.158, .0035, .0036), "grafito")
    prisma(o, [(.478, ZC + .062), (.556, ZC + .062), (.5625, ZC + .068), (.5625, ZC + .079), (.557, ZC + .0835), (.512, ZC + .0835), (.478, ZC + .07)], .164, "hueso", .0032); prisma(o, [(.555, ZC + .0665), (.5656, ZC + .0665), (.5656, ZC + .0805), (.555, ZC + .0805)], .15, "grafito", .0014)
    for i in range(5): ojito(o, ((i - 2) * .0285, .567, ZC + .0736), .0068, .013)
    p, q = V([0, .478, ZC + .07]), V([0, .512, ZC + .0835]); plano(o, (p + q) / 2, (1, 0, 0), q - p); [taco(o, ((i - 2) * .0285, .002, .0004), (.015, .0046, .0016), "ojo") for i in range(5)]; [taco(o, (s * .0715, 0, .0002), (.008, .022, .0016), "carmesi") for s in (1, -1)]; o.volver()


def cohete(o):
    """El cohetito de una celda: origen en la cola, la punta roja a un pelo de la tapa cerrada. Se esconde al salir."""
    o.torno((0, 0, 0), [(.0142, .002), (.0142, .0255)], "blanco", "y", 8, tapas=False); o.torno((0, 0, 0), [(.0142, .0252), (.0152, .0272), (.0128, .038), (.0003, .0492)], "tapa", "y", 8, tapas=False)


def tapa(T):
    """Una tapa: cuelga de la bisagra de arriba (eje x), tapada mira para la boca. Gira para arriba al tirar."""
    o = T.en("arma", "tapa"); c = -.0196
    plano(o, (0, .0, c), (-1, 0, 0), (0, 0, 1)); lamina(o, (0, 0, 0), (.0391, .0374, .0033), "tapa", .0014); lamina(o, (0, -.0005, .0031), (.0296, .0284, .0016), "tapa"); pinta(o, tri(.0076, 90), "marca", .0049); [o.torno((sx * .0148, sy * .0142 - .0005, .0031), [(.0021, 0), (.0015, .0011)], "acero", "z", 4) for sx, sy in ((1, 1), (-1, -1))]; o.volver()
    plano(o, (0, .0, c), (1, 0, 0), (0, 0, 1)); taco(o, (0, 0, .0006), (.0345, .0335, .0016), "junta", .95); [taco(o, (x, 0, .0018), (.003, .026, .0016), "grafito") for x in (-.008, .008)]; o.volver()
    o.cil((0, .0016, 0), .0023, .031, "acero", "x", 4); taco(o, (0, .001, -.0032), (.0074, .0044, .0074), "tapa")


# -- Relé -------------------------------------------------------------------------------------------------------------
ROT, RA = [(s * .1065, q * .0925 - .004) for q in (1, -1) for s in (1, -1)], .061
ATRAS = mat(np.diag([1., -1., 1.]), (0, -.008, 0))                   # las dos de adelante, dadas vuelta, son las de atrás


def hexa(r, c=.009): return hexp(r / math.sqrt(3), 2 * r / math.sqrt(3), r, c)


def dron(T):
    # cuerpo en rombo cortado, ancho entre los aros: dos cáscaras de cerámica con la faja roja al medio
    o = T.en("dron", "cuerpo"); C = V([(.016, .098), (-.016, .098), (-.068, .014), (-.068, -.022), (-.03, -.092), (.03, -.092), (.068, -.022), (.068, .014)]); L = lambda *S: [(z, meter(C, d) if d else C) for z, d in S]
    loft(o, L((.0045, .002), (.0065, 0), (.015, 0), (.031, .0195), (.0335, .0245)), "hueso", "z"); loft(o, L((-.0065, .006), (.0065, .006)), "carmesi", "z"); loft(o, L((-.0305, .0215), (-.0285, .0175), (-.014, 0), (-.0065, 0), (-.0045, .002)), "hueso", "z")
    # lomo: visor de estado, rejilla y las tres aspas
    plano(o, (0, -.014, .0335), (1, 0, 0), (0, 1, 0)); lamina(o, (0, -.018, -.001), (.05, .046, .0032), "hueso2", .0014); o.mover(mat(None, (0, -.018, 0))); aspas(o, .0175, "rojo", .0025); o.volver(); [taco(o, (0, .014 + i * .007, .0002), (.034 - i * .004, .0034, .0024), "negro") for i in range(4)]; [tornillo(o, (s * .0205, y, .0018), .002) for s in (1, -1) for y in (-.036, 0)]; o.volver()
    plano(o, (0, .1055, .0065), (-1, 0, 0), (0, -.3, 1)); ojo3(o, lambda r: V(tri(r, -90))); o.volver()       # ojo negro triangular con marco rojo
    # panza: triángulo rojo en relieve con la lente al medio; es lo que se ve desde abajo
    plano(o, (0, .004, -.0305), (1, 0, 0), (0, -1, 0)); T1, T2 = V(tri(.045, -90)), V(tri(.03, -90))
    n = 3; v = [(x, y, 0.) for x, y in T1] + [(x * .97, y * .97, .0042) for x, y in T1] + [(x, y, .0042) for x, y in T2] + [(x, y, .0002) for x, y in T2]; cerrar(o, v, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i) for k in range(4) for i in range(n)], "carmesi")
    pinta(o, T2, "negro", .0006); o.torno((0, 0, 0), [(.0135, .0), (.0135, .004), (.0115, .0054), (.0098, .0046)], "grafito", "z", 16, tapas=False); o.torno((0, 0, .001), [(.0102, .003), (.007, .0058), (.003, .0072), (.0003, .0075)], "vidrio", "z", 14, tapas=False); o.torno((0, 0, .0072), [(.003, 0), (.0002, .0014)], "ojo", "z", 8, tapas=False)
    [tornillo(o, (.0365 * math.cos(w), .0365 * math.sin(w), .004), .0024) for w in (math.radians(-90 + 120 * k) for k in range(3))]
    for s in (1, -1): pinta(o, [(s * .0262, .045), (s * .0205, .045), (s * .012, .031), (s * .0177, .031)][::s], "rojo", .0004); pinta(o, [(s * .0142, .045), (s * .0085, .045), (0, .031), (s * .0057, .031)][::s], "rojo", .0004)
    [pinta(o, [((i - 2.5) * .0052 + a, .051 + b) for a, b in ((0, 0), (.0026, 0), (.0026, .0105), (0, .0105))], "negro", .0004) for i in range(5)]; o.volver()
    # cola: enlace con los otros dos y su luz
    octo(o, [(-.108, .004, .0125, .0085), (-.105, .004, .0155, .0115), (-.088, .004, .0155, .0115)], "grafito", .28); taco(o, (0, -.1082, .004), (.0195, .0016, .0036), "ojo")
    # lo que se repite de los dos lados
    o = copias(T, "dron", "cuerpo", (I4, ESPEJO), "lado"); viga(o, (.0672, -.004, .0115), (.0698, -.004, .0115), .032, .0058, "carmesi", .0008); taco(o, (.0686, -.004, -.0105), (.0024, .026, .0038), "ojo"); [taco(o, (.0692, -.004 + (i - 1) * .0105, .0115), (.0028, .005, .0032), "negro") for i in range(3)]
    o.tubo([(.017, -.07, .024), (.019, -.078, .044), (.0195, -.081, .064)], .0013, "junta", 5); o.cil((.0172, -.071, .029), .0028, .012, "carmesi", "z", 6)
    # un aro con su brazo: hexagonal como el prisma del arma; los otros tres son el mismo
    o = copias(T, "dron", "cuerpo", (I4, ESPEJO, ATRAS, ESPEJO @ ATRAS), "aro"); x, y = ROT[0]; a, b = V([.036, y * .5 - .002, 0.]), V([x, y, 0.]); d = V([math.cos(math.pi / 6), .5, 0]); f = b - d * (RA + .001)
    C = V([x, y]); E = lambda r: hexa(r) + C; loft(o, [(-.0088, E(RA - .0062)), (-.0108, E(RA - .0035)), (-.0092, E(RA - .0008)), (-.004, E(RA)), (.005, E(RA)), (.0082, E(RA - .0012)), (.0092, E(RA - .0034)), (.0074, E(RA - .0055)), (-.0088, E(RA - .0062))], "carmesi", "z", tapas=False)
    viga(o, a, f, .016, .0105, "carmesi", 0); viga(o, f - d * .009, f - d * .0035, .0215, .0068, "hueso", .001); viga(o, f - d * .0055, f + d * .003, .034, .0175, "hueso", .003); viga(o, f - d * .0085, f - d * .005, .0265, .013, "grafito", 0)
    o.torno((x, y, 0), [(.0062, -.0135), (.0098, -.0115), (.0112, -.006), (.0112, -.0005), (.007, .0008)], "grafito", "z", 12); o.torno((x, y, 0), [(.0114, -.0072), (.0122, -.0062), (.0122, -.0044), (.0114, -.0034)], "hueso2", "z", 12, tapas=False)
    for k in range(3): w = math.radians(210 + 120 * k); e = V([math.cos(w), math.sin(w), 0]); viga(o, b + e * .008 + V([0, 0, -.006]), b + e * (RA - .004) + V([0, 0, -.0058]), .0042, .0066, "grafito", 0)
    o.torno((x, y, -.0132), [(.0002, -.0012), (.0048, -.0008), (.0056, .0004)], "ojo", "z", 8, tapas=False)
    o = T.en("dron", "helice"); helice(o, RA - .0065, "junta", "hueso", 3, .0185, "tapa", .0085, 32, 13, .007, .0018)


def ojo3(o, M):
    """El ojo del Relé: cuello oscuro que sale de la trompa, marco rojo finito y el vidrio negro en punta."""
    n = 3; q = lambda P, z: [(x, y, z) for x, y in P]; F = lambda S: [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(S - 1) for i in range(n)]
    cerrar(o, q(M(.022), -.034) + q(M(.031), -.012) + q(M(.031), -.006), F(3) + [(2, 1, 0), (6, 7, 8)], "grafito"); cerrar(o, q(M(.025), -.021) + q(M(.0318), -.018) + q(M(.0318), -.014) + q(M(.025), -.0135), F(4) + [(2, 1, 0), (9, 10, 11)], "hueso2")
    v = q(M(.0335), -.0085) + q(M(.0405), -.0045) + q(M(.0405), .0045) + q(M(.037), .008) + q(M(.0285), .008) + q(M(.0265), .003); cerrar(o, v, F(6) + [(2, 1, 0), (15, 16, 17)], "carmesi")
    v = q(M(.0272), .0032) + q(M(.0165), .0086) + [(0, 0, .0098)]; o.malla(v, [(i, (i + 1) % 3, 3 + (i + 1) % 3, 3 + i) for i in range(3)] + [(3, 4, 6), (4, 5, 6), (5, 3, 6)], "vidrio")
    o.torno((0, 0, .009), [(.0068, -.0006), (.0074, .0016), (.006, .003), (.005, .0018)], "grafito", "z", 12, tapas=False); o.torno((0, 0, .0098), [(.005, .0), (.003, .0016), (.0003, .002)], "ojo", "z", 10, tapas=False); [tornillo(o, (x * .86, y * .86, .008), .002) for x, y in M(.039)]
    P = M(.0405); [(plano(o, (*((P[i] + P[(i + 1) % 3]) / 2), 0.), (*(P[(i + 1) % 3] - P[i]), 0), (0, 0, 1)), [taco(o, (t * .0095, 0, .0002), (.0062, .0042, .0014), "negro") for t in (-1, 0, 1)], [tornillo(o, (t * .0215, 0, 0), .0019) for t in (1, -1)], o.volver()) for i in (0, 2)]


def construir():
    T = Mesa(); arma(T); tapa(T); dron(T); T.o.uv_chico = CHICO; return T.o
