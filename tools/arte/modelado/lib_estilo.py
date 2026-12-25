"""Vehículos del Liberculto: lo que hicieron los talleres de drones de Kiev con las camionetas artilladas de las Tierras Sin Ley. Negro mate, violeta de casco,
amarillo peligro y una tira de neón magenta en la frente, como la infantería. Lo fanático es lo que le agregan los fieles: la barra antivuelco y la jaula
antidrón en arco ojival, la campana, las bocinas del sermón y las tiras del Evangelio del Contrato. Escala: 3 unidades por metro."""
from comun import *
from naval import Bloque, sim, unir, X, Y, Z

MATS = {
    "negro_m": dict(c=(43, 42, 48), c2=(35, 34, 40), cm=.8, cu=.5, cb=.1, r=.6, me=.15, g=1.05, s=1.05, ba=.75, pan=.62, pl=.4, fi=(118, 116, 122)),
    "negro2": dict(c=(27, 26, 31), r=.6, me=.25, g=.55, s=.7, ba=.6, fi=(92, 90, 98)),
    "violeta": dict(c=(82, 52, 92), c2=(70, 44, 80), cm=.8, cu=.5, cb=.1, r=.58, me=.15, g=1.1, s=1.1, ba=.75, pan=.62, pl=.4, fi=(150, 132, 156)),
    "ambar": dict(c=(204, 143, 32), c2=(176, 118, 28), cm=1.1, cu=.45, cb=.16, r=.58, me=.1, g=1.35, s=1.25, ba=.75, ox=.16, fi=(74, 66, 58)),
    "amb_p": dict(c=(212, 146, 28), r=.85, g=0., s=.6, ba=0., pin=True), "tinta": dict(c=(18, 17, 21), r=.6, g=0., s=.5, ba=0., pin=True),
    "neon": dict(c=(255, 58, 190), r=.25, g=0., s=0., ba=0.), "neon_p": dict(c=(255, 58, 190), r=.4, g=0., s=0., ba=0., pin=True),
    "luz": dict(c=(255, 236, 200), r=.2, g=0., s=0., ba=0.),
    "acero": dict(c=(104, 104, 110), r=.42, me=.6, g=.6, s=.9, ba=.5), "tubo": dict(c=(58, 58, 66), r=.34, me=.7, g=.5, s=.6, ba=0., fi=(140, 140, 150)),
    "oruga": dict(c=(56, 53, 52), r=.6, me=.5, g=.6, s=1.1, ba=1.), "goma": dict(c=(34, 32, 32), r=.85, g=.3, s=1., ba=1., fi=(70, 66, 62)),
    "bronce": dict(c=(178, 128, 58), r=.35, me=.85, g=.4, s=.8, ba=0., fi=(226, 186, 110)), "oro": dict(c=(178, 128, 58), r=.35, me=.85, g=.4, s=.8, ba=0.),
    "vidrio": dict(c=(22, 24, 32), r=.12, me=.4, g=0., s=.3, ba=.3), "ojo": dict(c=(22, 24, 32), r=.12, me=.4, g=0., s=.1, ba=0.),
    "papel": dict(c=(206, 194, 160), c2=(190, 176, 140), cm=1.2, cu=.5, cb=.2, r=.9, g=0., s=.6, ba=0.),
    "tunica": dict(c=(48, 45, 54), r=.95, g=0., s=.6, ba=0.), "traje": dict(c=(32, 31, 36), r=.8, g=0., s=.5, ba=0.), "piel": dict(c=(214, 206, 188), r=.7, g=0., s=.3, ba=0.),
    "tela_n": dict(c=(30, 29, 34), r=.95, g=0., s=.4, ba=0.), "tela_a": dict(c=(222, 160, 34), r=.95, g=0., s=.4, ba=0.),
    "hueco": dict(c=(14, 14, 17), r=.8, g=0., s=0., ba=0.), "negro": dict(c=(12, 12, 14), r=.8, g=0., s=0., ba=0.), "caja_m": dict(c=(84, 82, 72), r=.65, g=.8, s=.9, ba=.3),
}
TEXTURAS = (2048, 1024, 1024)
CUADROS_T = {"idle": 96, "move": 24, "attack": 48}


# -- pintura --------------------------------------------------------------------------------------------------

def _recortar(P, C):
    """Recorta el polígono P (2D) con el convexo antihorario C."""
    P = [V(p, dtype=float) for p in P]
    for a, b in zip(C, [*C[1:], C[0]]):
        a, b = V(a, dtype=float), V(b, dtype=float)
        d = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        S = []
        for p, q in zip(P, [*P[1:], P[0]]):
            i, j = d(p), d(q)
            if i >= 0:
                S.append(p)
            if (i > 0 > j) or (i < 0 < j):
                S.append(p + (q - p) * i / (i - j))
        P = S
        if len(P) < 3:
            return []
    return P


def _pintar(o, q, P, m):
    if len(P) >= 3:
        o.malla([q(*p) for p in P], [tuple(range(len(P)))], m)


def rayos(o, q, C, c, n=18, R0=0., m="amb_p", fase=0., ancho=.5):
    """Sol de la bandera: rayos desde c, recortados al polígono C (2D antihorario visto de afuera). q lleva (u, v) a la superficie."""
    for i in range(n):
        a, b = (2 * math.pi * (i + fase + s * ancho / 2) / n for s in (-1, 1))
        d = lambda t, r: (c[0] + r * math.cos(t), c[1] + r * math.sin(t))
        _pintar(o, q, _recortar([d(a, R0), d(a, 60), d(b, 60), d(b, R0)] if R0 else [c, d(a, 60), d(b, 60)], C), m)


def plano_q(p, a, b, g=.02):
    """(u, v) -> punto del plano por p con ejes a y b, levantado g."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    return lambda u, v, k=0.: p + a * u + b * v + n * (g + k)


def emblema(o, q, R, disco=True):
    """Cruz de circuitos con la serpiente enroscada, sobre el disco del sol. q: (u, v, realce) -> punto."""
    P = lambda L, m, k: o.malla([q(x * R, y * R, k) for x, y in L], [tuple(range(len(L)))], m)
    if disco:
        P([(math.cos(t), math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], "amb_p", 0)
    for w, m, k in ((.23, "neon_p", .004), (.17, "tinta", .008)):
        P([(-w, -.94), (w, -.94), (w, .84), (-w, .84)], m, k); P([(-.76, .26 - w), (.76, .26 - w), (.76, .26 + w), (-.76, .26 + w)], m, k + .001)
    for x0, y0, x1, y1 in ((-.68, .26, -.3, .26), (.3, .26, .68, .26), (0, .5, 0, .74), (0, -.84, 0, -.5)):
        d = V([x1 - x0, y1 - y0]); d = d / np.linalg.norm(d); s = V([-d[1], d[0]]) * .03
        P([V([x0, y0]) - s, V([x1, y1]) - s, V([x1, y1]) + s, V([x0, y0]) + s], "amb_p", .012)
    T = np.linspace(0, 1, 23)
    S = [V([.34 * math.sin(2 * math.pi * 1.55 * t + .3) * (1 - .25 * t), -.84 + 1.72 * t]) for t in T]
    for w, m, k in ((.105, "neon_p", .016), (.06, "tinta", .02)):
        L, D = [], []
        for i, p in enumerate(S):
            d = unir(V([*(S[min(i + 1, len(S) - 1)] - S[max(i - 1, 0)]), 0]))[:2]
            s = V([-d[1], d[0]]) * w * (.45 + .55 * min(1, 5 * T[i]))
            L.append(p + s); D.append(p - s)
        o.malla([q(*(p * R), k) for p in [*D, *L]], [(i, i + 1, len(S) + i + 1, len(S) + i) for i in range(len(S) - 1)], m)
    e = S[-1]
    P([e + V(z) for z in ((-.16, -.02), (.02, -.1), (.2, .03), (.05, .13), (-.12, .1))], "neon_p", .022)


def peligro(o, p, a, b, L, h, g=.02):
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    q = lambda x, y, k: p + a * x + b * y + n * k
    o.malla([q(x, y, g * .5) for x, y in ((-L / 2, -h / 2), (L / 2, -h / 2), (L / 2, h / 2), (-L / 2, h / 2))], [(0, 1, 2, 3)], "tinta")
    k = max(1, int((L - h * .8) / (h * 1.5)))
    s = (L - h * .8) / k
    for i in range(k):
        x = -L / 2 + s * i + .02
        o.malla([q(x, -h / 2, g), q(x + s * .5, -h / 2, g), q(x + s * .5 + h * .8, h / 2, g), q(x + h * .8, h / 2, g)], [(0, 1, 2, 3)], "amb_p")


def contrato(o, c, w, h, n, lineas=9, viento=.0, arr=Z):
    """Tira del Evangelio del Contrato: papel largo con renglones, sello y punta rota, colgado de su borde de arriba (arr: para dónde es arriba)."""
    n, c = unir(n), V(c, dtype=float)
    a = unir(np.cross(arr, n))
    f = lambda x, z, k=0.: c + a * x - unir(arr) * z + n * (.05 + k + viento * (z / h) ** 2 + .035 * math.sin(z * 2.3 + c[1] * 3))
    k = 7
    v = [f(s * w / 2, h * i / k) for i in range(k + 1) for s in (-1, 1)]
    v[-1] = f(w / 2, h * .955)
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k)]
    o.malla(v, F, "papel"); o.malla([p - n * .03 for p in v], [q[::-1] for q in F], "papel")
    g = np.random.default_rng(int(abs(c[1] * 100)) + 7)
    for i in range(lineas):
        z = h * (.1 + .66 * i / lineas)
        x1 = w * (.38 if i % 4 != 3 else float(g.uniform(-.1, .2)))
        o.malla([f(-w * .38, z, .012), f(-w * .38, z + h * .028, .012), f(x1, z + h * .028, .012), f(x1, z, .012)], [(0, 1, 2, 3)], "tinta")
    o.malla([f(w * .3 * math.cos(t), h * .85 + w * .3 * math.sin(t), .014) for t in np.linspace(0, 2 * math.pi, 10, endpoint=False)][::-1], [tuple(range(10))], "neon_p")
    o.tubo([f(-w * .56, 0, .01), f(w * .56, 0, .01)], .045, "acero", 5)


def estandarte(o, juego, hueso, L, h, n=6, onda=.16):
    """La bandera del Liberculto, pintada de los dos lados. Origen en la esquina de arriba del asta; el paño va hacia -Y."""
    o.en(juego, hueso)
    f = lambda u, v: V([onda * h * math.sin(5.6 * u) * math.sqrt(max(u, 0)), -L * u, -h * (1 - v) - .1 * L * u * u])
    for s in (1, -1):
        G = lambda u, v, k=0.: f(u if s < 0 else u, v) + X * s * (.015 + k)
        giro = 1 if s < 0 else -1
        for i in range(n):
            a, b = i / n, (i + 1) / n
            o.malla([G(a, 0), G(b, 0), G(b, 1), G(a, 1)][::giro], [(0, 1, 2, 3)], "tela_n")
            C = [(a * L, .02 * h), (b * L, .02 * h), (b * L, .98 * h), (a * L, .98 * h)]
            H = lambda x, y, k=0.: G(x / L, y / h, .012 + k)
            for j in range(16):
                t0, t1 = (2 * math.pi * (j + w * .25) / 16 for w in (-1, 1))
                c = (L / 2, h / 2)
                P = _recortar([c, (c[0] + 9 * math.cos(t0), c[1] + 9 * math.sin(t0)), (c[0] + 9 * math.cos(t1), c[1] + 9 * math.sin(t1))], C)
                _pintar(o, H, P[::giro], "tela_a")
        R = h * .3
        # el emblema va chato, despegado lo justo para que la onda del paño no se lo coma de ningún lado
        p0, d = f(.5, .5)[0], (f(.55, .5)[0] - f(.45, .5)[0]) / .1
        alto = max(0., *(s * (f(.5 + t, .5)[0] - p0 - d * t) for t in np.linspace(-R / L, R / L, 9)))

        def E(x, y, k=0.):
            t = (x if giro > 0 else -x) / L
            return V([p0 + d * t + s * (.045 + alto + k), *G(.5 + t, .5 + y / h)[1:]])
        emblema(o, E, R)


# -- forma ----------------------------------------------------------------------------------------------------

def ojiva(w, h, n=7):
    """Media ojiva: puntos (x, z) desde (w, 0) hasta (0, h)."""
    c = (h * h - w * w) / (2 * w)
    A = math.atan2(h, c)
    return [(-c + (w + c) * math.cos(t), (w + c) * math.sin(t)) for t in np.linspace(0, A, n)]


def ventanal(o, p, a, b, w, h, m="vidrio", marco="negro2", e=.05, hz=.6):
    """Ventana o boca de fuego ojival: marco y paño. p: centro del alféizar; w ancho total, h alto total; hz: fracción recta."""
    q = plano_q(p, a, b, 0.)
    def contorno(f):
        w2, z0 = w / 2 * f, h * hz
        M = [(x, z0 + z) for x, z in ojiva(w2, (h - z0) * (1 if f == 1 else .96), 6)]
        y0 = 0 if f == 1 else h * .05
        return [(-w2, y0), (w2, y0), *M, *[(-x, z) for x, z in M[-2::-1]]]
    for f, mm, g in ((1, marco, e), (.76, m, e + .015)):
        C = contorno(f)
        n = len(C)
        v = [q(x, y, g) for x, y in C]
        F = [tuple(range(n))]
        if f == 1:
            v += [q(x, y, 0) for x, y in C]
            F += [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
        o.malla(v, F, mm)


def lamina(o, P, n, m, e=.12, dorso="negro2", ch=.03):
    """Chapa suelta de dos caras: P en cualquier orden de giro, n la dirección del frente."""
    P = [V(p, dtype=float) for p in P]
    k = sum((np.cross(P[i], P[(i + 1) % len(P)]) for i in range(len(P))), np.zeros(3))
    if k @ V(n, dtype=float) < 0:
        P = P[::-1]
    o.chapa(P, m, e=e, junta=0, ch=ch); o.malla(P[::-1], [tuple(range(len(P)))], dorso)


def guardabarro(o, yc, z, R, x0, x1, m="negro_m", largo=0., t=.16, canto="ambar"):
    """Guardabarros facetado sobre una rueda (o dos, con largo). z: altura del eje."""
    L = largo / 2
    P = [(yc + L + R * 1.28, z + R * .1), (yc + L + R * .84, z + R * 1.05), (yc - L - R * .84, z + R * 1.05), (yc - L - R * 1.28, z + R * .1)]
    for (ya, za), (yb, zb) in zip(P, P[1:]):
        d = unir(V([0, yb - ya, zb - za])); n = V([0, d[2], -d[1]]); n = n if n[2] > -.01 else -n
        a, b = V([0, ya, za]), V([0, yb, zb])
        lamina(o, [a + X * x0, a + X * x1, b + X * x1, b + X * x0], n, m, e=t)
        lamina(o, [a + X * x1 - n * .02, a + X * x1 + n * t, b + X * x1 + n * t, b + X * x1 - n * .02], X, canto, e=.05, ch=.01)


def anillos(o, L, m, n=10, tapas=True):
    """Cuerpo por elipses: L = [(z, rx, ry, cy)] de abajo arriba."""
    o.loft([[V([rx * math.cos(t), cy + ry * math.sin(t), z]) for t in np.linspace(0, 2 * math.pi, n + 1)] for z, rx, ry, cy in L], m, tapas=tapas)


# -- gente ----------------------------------------------------------------------------------------------------

def creyente(o, tipo, manos, piernas=True, giro=0., p=(0, 0, 0)):
    """Figura de 1,8 m (5,4 unidades), pies en p, mirando a +Y. tipo: predicador o fusilero. manos: ((x, y, z) derecha, izquierda)."""
    o.mover(mat(rot("z", giro), p))
    if piernas:
        for s in (1, -1):
            o.loft([[V([s * (.3 + .05 * (1 - z / 2.7)) + r * math.cos(t), .06 * math.sin(z) + r * math.sin(t), z]) for t in np.linspace(0, 2 * math.pi, 8)] for z, r in ((.2, .2), (1.3, .23), (1.5, .26), (2.75, .33))], "traje")
            o.caja((s * .35, .12, .15), (.36, .74, .3), "negro2", b=.06)
            if tipo == "fusilero":
                o.caja((s * .32, .26, 1.42), (.36, .16, .4), "ambar", b=.05)
    if tipo == "predicador":
        anillos(o, [(1.0, .86, .74, -.1), (1.9, .68, .56, -.04), (2.75, .5, .38, 0), (3.5, .58, .38, 0), (4.15, .74, .4, 0), (4.42, .5, .34, 0), (4.6, .24, .24, .02)], "tunica", 12)
        o.tubo([(.88 * math.cos(t), -.1 + .76 * math.sin(t), 1.0) for t in np.linspace(0, 2 * math.pi, 13)], .035, "neon", 4)
        o.tubo([(.1, .4, 2.75), (.14, .42, 3.5), (.22, .42, 4.2)], .025, "neon", 4); o.tubo([(-.1, .4, 2.75), (-.14, .42, 3.5), (-.22, .42, 4.2)], .025, "neon", 4)
        o.caja((0, .02, 2.72), (1.06, .84, .16), "negro2", b=.03); o.caja((0, .44, 3.7), (.1, .05, .34), "bronce"); o.caja((0, .44, 3.76), (.26, .05, .08), "bronce")
        o.torno((0, -.05, 4.4), [(.3, 0), (.47, .3), (.5, .62), (.42, .92), (.2, 1.12), (.02, 1.18)], "tunica", "z", 12)
        o.torno((0, .33, 4.93), [(.3, 0), (.36, .1)], "neon", "y", 10, tapas=False); o.cil((0, .36, 4.92), .29, .06, "hueco", "y", 10)
        o.caja((0, .44, 4.82), (.34, .12, .34), "piel", b=.05)
        for s in (1, -1):
            o.caja((s * .1, .47, 5.02), (.14, .08, .06), "neon")
    else:
        anillos(o, [(2.6, .5, .36, 0), (3.1, .48, .34, 0), (3.9, .66, .42, 0), (4.3, .62, .36, 0), (4.5, .3, .24, 0), (4.7, .2, .2, 0)], "traje", 10)
        o.caja((0, .34, 3.86), (.88, .28, .74), "ambar", b=.1); o.caja((0, -.42, 3.7), (.8, .36, 1.1), "negro2", b=.08); o.caja((0, 0, 2.72), (1.04, .8, .18), "negro2", b=.03)
        o.torno((0, 0, 4.6), [(.28, 0), (.42, .2), (.44, .5), (.36, .76), (.16, .92), (.02, .95)], "ambar", "z", 11)
        o.caja((0, .36, 4.94), (.6, .2, .2), "vidrio", b=.05); o.caja((0, .45, 4.96), (.48, .06, .07), "neon"); o.caja((0, .36, 4.72), (.34, .22, .22), "negro2", b=.05)
        o.caja((0, -.06, 5.52), (.12, .7, .14), "negro2")
    for s, m in zip((1, -1), manos):
        h, m = V([s * .72, 0, 4.12]), V(m, dtype=float)
        d = m - h
        c = (h + m) / 2 + unir(V([s * .8, -.3, -.9])) * math.sqrt(max(.02, 1.05 ** 2 - min(1.04, np.linalg.norm(d) / 2) ** 2))
        o.tubo([h, c, m], .17, "tunica" if tipo == "predicador" else "traje", 7); o.caja(tuple(m), (.24, .26, .24), "negro2", b=.05)
        if tipo == "fusilero":
            o.caja((s * .8, 0, 4.16), (.46, .6, .4), "ambar", b=.1)
        else:
            o.tubo([m - unir(m - c) * .22, m - unir(m - c) * .12], .2, "neon", 7)
    o.volver()


# -- armas ----------------------------------------------------------------------------------------------------

def rotativa(o, fijo, hueso, rotor, hrotor, L=5.0, R=.32, r=.095, carga=1):
    """Ametralladora rotativa de seis caños. En `fijo` va la caja del motor; en `rotor`, los caños, con el eje +Y por el origen del juego."""
    o.en(fijo, hueso)
    o.torno((0, 0, 0), [(R * .9, -1.5), (R * 1.35, -1.4), (R * 1.35, -.7), (R * 1.7, -.6), (R * 1.7, .1), (R * 1.45, .2)], "negro2", "y", 14)
    o.caja((0, -.95, R * 1.5), (R * 1.2, 1.0, R * 1.1), "acero", b=.05); o.caja((0, -.3, -R * 1.6), (R * 1.9, .7, R * 1.0), "negro_m", b=.05)
    o.caja((carga * R * 1.7, -.3, 0), (R * .9, .6, R * 1.6), "acero", b=.04)
    o.torno((0, 0, 0), [(R * 1.74, -.36), (R * 1.74, -.22)], "neon", "y", 14, tapas=False)
    o.en(rotor, hrotor)
    o.cil((0, .3, 0), R * 1.3, .3, "acero", "y", 12, b=.04)
    for k in range(6):
        t = 2 * math.pi * k / 6
        o.cil((R * math.cos(t), .3 + L / 2, R * math.sin(t)), r, L, "tubo", "y", 7)
        o.cil((R * math.cos(t), .3 + L + .005, R * math.sin(t)), r * .6, .02, "negro", "y", 6)
    o.cil((0, .3 + L * .4, 0), r * .8, L * .8, "negro2", "y", 6)
    for y, w in ((L * .3, .14), (L * .62, .14), (L * .95, .22)):
        o.cil((0, .3 + y, 0), R + r * 1.35, w, "acero" if w < .2 else "negro2", "y", 12, b=.03)
    o.torno((0, 0, 0), [(R + r * 1.6, .3 + L * .915), (R + r * 1.6, .3 + L * .935)], "ambar", "y", 12, tapas=False)


def pesada(o, juego, hueso, L=3.4, r=.085, caja=1, escudo=False):
    """Ametralladora pesada: cajón de mecanismos, camisa agujereada, freno de boca y caja de cinta. Eje +Y por el origen."""
    o.en(juego, hueso)
    o.caja((0, -.5, 0), (.34, 1.5, .46), "negro2", b=.04); o.caja((0, -.3, .27), (.3, .9, .1), "acero", b=.02)
    o.cil((0, .25 + L * .22, 0), r * 1.9, L * .44, "acero", "y", 9)
    for k in range(4):
        for s in (1, -1):
            o.caja((s * r * 1.75, .45 + L * .1 * k, 0), (r * .6, L * .05, r * 1.3), "negro")
    o.cil((0, .25 + L * .5, 0), r, L, "tubo", "y", 8); o.cil((0, .25 + L * .97, 0), r * 1.8, L * .1, "negro2", "y", 9, b=.02); o.cil((0, .25 + L * 1.021, 0), r * .9, .02, "negro", "y", 7)
    if caja:
        o.caja((caja * .46, -.35, -.1), (.52, .85, .62), "caja_m", b=.05); o.tubo([(caja * .4, -.2, .2), (caja * .2, -.15, .32), (0, -.15, .2)], .07, "bronce", 5)
    if escudo:
        for s in (1, -1):
            lamina(o, [(s * .24, .3, -.7), (s * 1.0, .1, -.7), (s * 1.0, .1, .5), (s * .7, .16, .95), (s * .24, .3, 1.2)], Y, "negro_m", e=.08)


def cinta(o, P, r=.16, m="bronce"):
    """Canaleta flexible de munición: eslabones a lo largo de una curva por los puntos P."""
    P = [V(p, dtype=float) for p in P]
    n = 4 * (len(P) - 1)
    def cr(t):
        i = min(int(t), len(P) - 2); u = t - i
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
    Q = [cr(t) for t in np.linspace(0, len(P) - 1, n + 1)]
    o.tubo(Q, r * .8, "negro2", 6)
    for a, b in zip(Q, Q[1:]):
        o.tubo([a * .72 + b * .28, a * .28 + b * .72], r, m, 6)


# -- lo que agregan los fieles ------------------------------------------------------------------------------------

def bocina(o, p, d, e=1.):
    """Bocina del sermón."""
    d = unir(d)
    a = unir(np.cross(d, Z)) if abs(d[2]) < .95 else X
    R = np.column_stack([a, d, np.cross(a, d)])
    o.mover(mat(R * e, p))
    o.cil((0, -.12, 0), .2, .4, "negro2", "y", 10, b=.04)
    o.torno((0, 0, 0), [(.12, .08), (.16, .3), (.28, .62), (.56, .95), (.6, 1.0), (.55, 1.0), (.24, .62), (.02, .4)], "ambar", "y", 12, tapas=False)
    o.volver()


def campana(o, juego="campana", hueso="campana", e=1.):
    """Origen en el eje del que cuelga."""
    o.en(juego, hueso)
    o.torno((0, 0, 0), [(.5 * e, -1.12 * e), (.56 * e, -1.12 * e), (.5 * e, -.98 * e), (.38 * e, -.7 * e), (.33 * e, -.36 * e), (.24 * e, -.18 * e), (.02, -.12 * e)], "bronce", "z", 14, tapas=False)
    o.torno((0, 0, 0), [(.02, -.3 * e), (.28 * e, -.4 * e), (.44 * e, -1.0 * e), (.5 * e, -1.12 * e)], "negro2", "z", 14, tapas=False)
    o.caja((0, 0, -.06 * e), (.5 * e, .14 * e, .16 * e), "acero"); o.cil((0, 0, -1.08 * e), .1 * e, .2 * e, "negro2", "z", 8)


def dron(o, juego="dron", hueso="dron", e=1., aspa="aspa", haspa="dron_h"):
    """Dron de la Fe: cuatro rotores (huesos dron_h1 a h4), bomba chica y ojo magenta."""
    o.en(juego, hueso)
    k = 1.0 * e
    o.caja((0, 0, 0), (.6 * e, .95 * e, .26 * e), "papel", b=.07 * e); o.caja((0, .1 * e, .16 * e), (.34 * e, .5 * e, .1 * e), "ambar", b=.03 * e)
    o.cil((0, .5 * e, -.04 * e), .12 * e, .1 * e, "neon", "y", 8); o.cil((0, 0, -.34 * e), .13 * e, .7 * e, "negro2", "y", 8, b=.04 * e)
    C = [(s * k, t * k) for s in (1, -1) for t in (1, -1)]
    for x, y in C:
        o.tubo([(x * .2, y * .3, 0), (x, y, .06 * e)], .05 * e, "negro2", 5); o.cil((x, y, .12 * e), .1 * e, .2 * e, "acero", "z", 8)
        o.torno((x, y, .16 * e), [(.62 * e, -.05 * e), (.66 * e, 0), (.62 * e, .05 * e), (.58 * e, 0)], "negro2", "z", 14, cerrado=True, tapas=False)
    o.en(aspa, haspa)
    o.caja((0, 0, 0), (1.1 * e, .1 * e, .03 * e), "acero"); o.caja((0, 0, .01), (.1 * e, 1.1 * e, .03 * e), "acero")
    return [(x, y, .24 * e) for x, y in C]


def pose_tierra(a, f, torres=(), balanceo=1.):
    """Pose del casco y las torres. Devuelve (p, t, w)."""
    N = CUADROS_T[a]
    t = f / N
    w, s = 2 * math.pi * t, math.sin
    p = {}
    if a == "idle":
        p["hull"] = (I3, (0, 0, .012 * s(6 * w)))
    elif a == "move":
        p["hull"] = (rot("x", .7 * balanceo * s(w)) @ rot("y", .5 * balanceo * s(w + 1.2)), (0, 0, .07 * balanceo * s(2 * w)))
    else:
        p["hull"] = (rot("x", .25 * balanceo * s(8 * w)), (0, -.03 * (1 + s(12 * w)), 0))
    for h, amp, fase in torres:
        k = {"idle": 1., "move": 0., "attack": .6}[a]
        p[h] = (rot("z", k * amp * (s(w + fase) - s(fase))), (0, 0, 0))
    return p, t, w
