"""Marina de la NRE, el Nuevo Imperio Romano: la ingeniería de Roma y no su disfraz (nada de templos, águilas talladas, escudos ni remos;
tampoco mampostería: el primer intento tenía un arco con cúpula que parecía un campanario). Los colores de la bandera: hierro negro, rojo
sangre en el cinturón blindado y bronce apagado, con travertino en los puentes. Proa hacha herrada, torres blindadas por bandas como una lorica,
arquerías solo donde hay algo adentro (botes, hangares) y matrícula en números romanos. El rasgo de familia es el arco: un aro blindado
echado a popa con las antenas embutidas como dovelas y la cabeza de sensores encima."""
from naval import *
from aereo import *
from asc_destructor import lancha
from asc_estilo import blindaje, celosia, panelear, raya
from efe_estilo import Prisma, Salva, cara, cornisa, misil, ribete, tiltrotor

MATS = {
    "casco": dict(c=(62, 58, 61), c2=(50, 46, 50), cm=.4, cu=.5, cb=.1, r=.5, me=.25, g=.75, s=1.05, ba=0., pan=.62, pl=.45, fi=(128, 120, 116)),
    "casco2": dict(c=(38, 35, 38), r=.52, me=.3, g=.6, s=.9, ba=0., pan=.62, pl=.45, fi=(98, 92, 90)),
    "sangre": dict(c=(98, 26, 27), c2=(78, 21, 24), cm=.45, cu=.5, cb=.1, r=.52, me=.1, g=.8, s=1.1, ba=0., pan=.62, pl=.45, fi=(146, 98, 88)),
    "trav": dict(c=(168, 157, 135), c2=(150, 138, 116), cm=.5, cu=.5, cb=.14, r=.6, me=0., g=.8, s=1.15, ba=0., pan=.62, pl=.45, fi=(112, 102, 86)),
    "jade": dict(c=(104, 28, 28), r=.5, me=.1, g=.6, s=.9, ba=0., pan=.62, pl=.42, fi=(150, 104, 92)),
    "jade_o": dict(c=(32, 30, 32), r=.55, me=.3, g=.5, s=.8, ba=0., pan=.62, pl=.42, fi=(104, 98, 94)),
    "oro": dict(c=(126, 90, 48), r=.42, me=.8, g=.5, s=1.05, ba=0., fi=(196, 154, 92)),
    "herraje": dict(c=(84, 66, 46), c2=(66, 54, 42), cm=.5, cu=.5, cb=.1, r=.46, me=.75, g=.8, s=1.1, ba=0., fi=(176, 142, 92)),
    "cubierta": dict(c=(66, 64, 63), r=.85, g=.4, s=1.05, ba=0., pan=1.1, pl=.5, fi=(104, 100, 96)),
    "vuelo": dict(c=(46, 45, 46), r=.9, g=.3, s=1., ba=0., pan=1.1, pl=.5, fi=(82, 80, 78)),
    "panza": dict(c=(150, 140, 122), r=.55, me=.05, g=.4, s=.9, ba=0., pan=.62, pl=.35, fi=(180, 170, 150)),
    "fondo": dict(c=(34, 33, 35), r=.65, g=.3, s=1., ba=0.),
    "acero": dict(c=(112, 110, 106), r=.42, me=.5, g=.5, s=.9, ba=0.), "tubo": dict(c=(54, 53, 55), r=.36, me=.65, g=.4, s=.7, ba=0.),
    "grafito": dict(c=(38, 37, 39), r=.5, me=.5, g=.4, s=.7, ba=0.), "tapa": dict(c=(186, 174, 148), r=.55, g=.4, s=.9, ba=0.),
    "misil": dict(c=(200, 194, 178), r=.45, g=.2, s=.5, ba=0.), "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.),
    "antena": dict(c=(28, 27, 30), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3),
    "linea": dict(c=(212, 202, 178), r=.6, g=0., s=.8, ba=0.), "marca": dict(c=(214, 203, 178), r=.6, g=0., s=.8, ba=0., pin=True),
    "ambar": dict(c=(204, 146, 54), r=.6, g=0., s=.8, ba=0., pin=True), "sello": dict(c=(200, 152, 74), r=.45, me=.3, g=0., s=.6, ba=0., pin=True),
    "bandera": dict(c=(112, 18, 22), r=.7, g=0., s=.5, ba=0.), "rojo": dict(c=(150, 40, 32), r=.5, g=.4, s=.8, ba=0.),
    "naranja": dict(c=(198, 88, 36), r=.6, g=.3, s=.7, ba=0.), "luz": dict(c=(255, 204, 126), r=.2, g=0., s=0., ba=0.),
    "ojo": dict(c=(34, 28, 28), r=.1, me=.4, g=0., s=.1, ba=0.), "vidrio": dict(c=(26, 24, 28), r=.1, me=.4, g=0., s=.1, ba=0.),
    "hueco": dict(c=(24, 20, 21), r=.6, g=0., s=.3, ba=0.), "negro": dict(c=(13, 12, 13), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True


# -- arcos -------------------------------------------------------------------------------------------

def camino(r, hs, w, h, wt=None, k=6):
    """Vano de medio punto en un paño: [(x adentro, z adentro, x afuera, z afuera)] del pie derecho al izquierdo.
    r luz (media), hs arranque del arco, w y h medio ancho y alto del paño, wt medio ancho arriba."""
    wt = w if wt is None else wt
    W = lambda z: w + (wt - w) * z / h
    D = [(r, 0., w, 0.), (r, hs, W(hs), hs)]
    for i in range(1, k + 1):
        t = 90 * i / k
        a = math.radians(t)
        z = hs + (h - hs) * min(1, t / 45)
        D.append((r * math.cos(a), hs + r * math.sin(a), W(z) if t <= 45 else wt * (90 - t) / 45, z))
    return D + [(-a, b, -c, d) for a, b, c, d in D[-2::-1]]


def toma(x0, x1, z0, z1, n=9):
    """Sección en arco: piso recto y medio punto arriba, antihoraria vista de frente (desde +Y)."""
    c, r = (x0 + x1) / 2, (x1 - x0) / 2
    zi = z1 - r
    return [(x1, z0), (x0, z0), (x0, zi)] + [(c - r * math.cos(math.pi * k / n), zi + r * math.sin(math.pi * k / n)) for k in range(1, n)] + [(x1, zi)]


def vano(o, p, ux, uy, C, e, m="trav", m2="casco2", canto=False):
    """Paño con el arco calado, separado e de la pared; p en el medio del pie."""
    p, ux, uy = V(p, dtype=float), V(ux, dtype=float), V(uy, dtype=float)
    n = np.cross(ux, uy)
    q = lambda x, z, d: p + ux * x + uy * z + n * d
    o.loft([[q(a, b, e), q(c, d, e)] for a, b, c, d in C], m, tapas=False)
    o.loft([[q(a, b, 0), q(a, b, e)] for a, b, c, d in C], m2, tapas=False)
    if canto:
        o.loft([[q(c, d, e), q(c, d, 0)] for a, b, c, d in C], m, tapas=False)


def arqueria(b, i, v0, v1, n=None, paso=.9, e=.07, luz=.62, m="trav", encendidas=0, k=4, u=(0., 1.)):
    """Hilera de arcos sobre la pared i de un Bloque, entre las alturas v0 y v1 (0..1)."""
    L = b.ancho(i) * (u[1] - u[0])
    n = n or max(1, int(round(L / paso)))
    H = float(np.linalg.norm(b.pared(i, .5, v1)[0] - b.pared(i, .5, v0)[0]))
    f = float(np.linalg.norm(b.t[(i + 1) % b.n] - b.t[i % b.n]) / b.ancho(i))
    w = L / n / 2
    r = w * luz
    hs = min(H * .84 - r, H * .62)
    for j in range(n):
        p, a, up, nn = b.pared(i, u[0] + (u[1] - u[0]) * (j + .5) / n, v0)
        vano(b.o, p, a, up, camino(r, hs, w * (1 + (f - 1) * v0), H, w * (1 + (f - 1) * v1), k), e, m)
        if encendidas and (j * 7 + i * 3) % 5 < encendidas:
            b.o.malla([p + a * x + up * z + nn * .012 for x, z in ((-r * .7, hs * .5), (r * .7, hs * .5), (r * .7, hs * .95), (-r * .7, hs * .95))], [(0, 1, 2, 3)], "luz")


def bastion(o, w, y0, y1, z, h, ch=.8, incl=.12, cols=4, vs=(.04, .96), m=("trav",), acento="casco", portico=0., paso=1.5, techo="cubierta", canto=True):
    """Cuerpo furtivo de paredes tendidas. portico: alto de una planta baja de arcos calados (botes, señuelos, tomas) debajo. Paredes 1/5 las bandas, 3 popa, 7 proa."""
    if portico:
        c = Bloque(o, octogono(w - .02, y0 - .02, y1 + .02, ch), z, z + portico, 0., "hueco", "casco2")
        for i in range(8):
            if c.ancho(i) > paso * .8:
                arqueria(c, i, 0, 1, paso=paso, e=.12, luz=.74, encendidas=1)
            else:
                c.placa(i, .5, .5, c.ancho(i), portico * .98, "casco", e=.05)
        z, h = z + portico, h - portico
    b = Bloque(o, octogono(w + (.14 if portico else 0), y0 + (.14 if portico else 0), y1 - (.14 if portico else 0), ch), z, z + h, incl, "casco2", techo)
    for i in range(8):
        n = cols if i in (1, 5) else max(1, int(round(b.ancho(i) / 1.5)))
        for k in range(len(vs) - 1):
            panelear(b, i, np.linspace(.01, .99, n + 1), vs[k:k + 2], [acento if n > 1 and (3 * q + 5 * k + i) % 7 == 2 else m[k % len(m)] for q in range(n)], e=.05, junta=.018)
    if canto:
        cornisa(b, .032)
    return b


def octogono(w, y0, y1, ch):
    return sim([(w - ch, y0), (w, y0 - ch), (w, y1 + ch), (w - ch, y1)])


def anillo(o, C, P, D, z_imposta, m="trav", dov=(2, 99)):
    """Aro facetado: sigue el camino C (adentro y afuera) con sección de hoja: filo adelante, filo atrás. P(x, z, fondo) da el punto."""
    R = []
    for a, b, c, d in C:
        xm, zm = (a + c) / 2, (b + d) / 2
        R.append([P(xm, zm, D(zm)), P(a, b, D(b) * .5), P(a, b, -D(b) * .55), P(xm, zm, -D(zm)), P(c, d, -D(d) * .55), P(c, d, D(d) * .5)])
    n = len(R)
    for k in range(6):
        for i in range(n - 1):
            q = [R[i][k], R[i][(k + 1) % 6], R[i + 1][(k + 1) % 6], R[i + 1][k]]
            o.malla(q, [(0, 1, 2, 3)], "casco2" if k == 1 else m)
            if dov[0] <= i < n - 1 - dov[0] and (i - dov[0]) % 2 == 0 and k in (0, 5, 2, 3):
                g = sum(q) / 4                                  # dovela: antena embutida, con el canto del arco a la vista
                o.chapa([g + (v - g) * .8 for v in q], "antena", e=.03, junta=0, ch=.01)
    return R


def arco(o, y, z, w, h, d, r, hs, wt=None, dt=None, cae=.3, cab=1.5, puente=True, tam=1., m="trav", k=6):
    """El arco de la familia. w medio ancho al pie (de borda a borda), wt arriba; h alto hasta la cabeza; d medio fondo; r media luz; hs arranque del
    medio punto; cae: cuánto se echa a popa por unidad de alto; cab: alto de la cabeza de sensores. Devuelve la punta."""
    wt, dt = wt or w * .74, dt or d * .5
    D = lambda q: d + (dt - d) * min(1, q / h)
    P = lambda x, q, g: V([-x, y - cae * q + g, z + q])
    C = camino(r, hs, w, h, wt, k)
    C[0] = (w - (w - r) * .9, 0., w, 0.); C[-1] = (-C[0][0], 0., -w, 0.)
    R = anillo(o, C, P, D, hs, m)
    for i in (1, len(C) - 2):                                   # faja de bronce en el arranque
        o.tubo([*R[i], R[i][0]], .05, "oro", 5)
    for t in (1, -1):                                           # zapata blindada donde el pilar muerde la cubierta
        o.caja((t * (w + C[0][0]) / 2, y, z + .18), (w - C[0][0] + .3, 2 * d * .9, .36), "casco2", b=.08)
        i = 0 if t < 0 else len(C) - 1                          # costado: chapa roja abajo y antena de banda arriba
        for a0, a1, mm in ((.1, .42, "sangre"), (.5, .92, "antena")):
            a, b = R[0 if t < 0 else -1], R[1 if t < 0 else -2]
            q = [a[4] * (1 - a0) + b[4] * a0, a[5] * (1 - a0) + b[5] * a0, a[5] * (1 - a1) + b[5] * a1, a[4] * (1 - a1) + b[4] * a1]
            c = sum(q) / 4
            q = [c + (v - c) * [1, .86, 1] for v in q]
            nn = np.cross(q[1] - q[0], q[3] - q[0])
            o.chapa(q if nn[0] * t > 0 else q[::-1], mm, e=.05, junta=0, ch=.015)
    # cabeza: cuerpo facetado, más ancho que el aro, con antenas en todas las caras
    ya, za = y - cae * h, z + h
    pl = lambda a, b: V([(x, yy + ya) for x, yy in octogono(wt * a, dt * b, -dt * b, dt * .55)])
    A = Prisma(o, pl(.92, 1.05), pl(1.16, 1.5), za - .06, za + cab * .34, "casco", "casco2")
    B = Prisma(o, pl(1.16, 1.5), pl(1.12, 1.44), za + cab * .34, za + cab * .72, "hueco" if puente else m, "casco2")
    E = Prisma(o, pl(1.16, 1.5), pl(.84, .98), za + cab * .72, za + cab, m, "casco2")
    cornisa(A, .035)
    if puente:
        B.ventanas(range(8), .5, cab * .24, .36)
    else:
        for i in range(8):
            nn = max(1, int(round(B.ancho(i) / 1.5)))
            for j in range(nn):
                B.placa(i, (j + .5) / nn, .5, B.ancho(i) / nn * .82, cab * .28, "antena", e=.04)
    for i in (0, 1, 2, 4, 5, 6):
        E.placa(i, .5, .5, E.ancho(i) * .5, cab * .15, "casco", e=.03)
    return columna(o, 0, ya - dt * .1, za + cab, min(wt * .34, dt * .8) * tam, h * .3 * tam)


def columna(o, x, y, z, R, h):
    """Cuerpo alto de guerra electrónica: ocho caras oscuras que se afinan, y el palo."""
    oc = lambda q: [(x + q * math.cos(math.radians(22.5 + 45 * k)), y + q * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
    A = Prisma(o, oc(R), oc(R * .72), z, z + h * .6, "casco2", "casco2")
    for i in range(8):
        A.placa(i, .5, .5, A.ancho(i) * .62, h * .44, "antena" if i % 2 == 0 else "trav", e=.035)
    B = Prisma(o, oc(R * .86), oc(R * .86), z + h * .6, z + h * .68, "oro", "casco2")
    C = Prisma(o, oc(R * .55), oc(R * .3), z + h * .68, z + h, "casco", "casco2")
    palo(o, x, y, z + h, h * .9, .05, ((.45, R * 1.7), (.75, R * 1.1)))
    return V([x, y, z + h])


# -- casco -----------------------------------------------------------------------------------------------

def modelar(o, casco, **k):
    """Obra muerta de hierro con un solo cintón de bronce en la arista."""
    casco.modelar(o, "casco", "casco2", "casco", borde="casco2", faja="fondo", **k)
    casco.filete(o, 1, .045, "oro")


def cinturon(o, casco, ys, u0=1.05, u1=1.74, m=("sangre",), e=.09):
    """Cinturón blindado rojo entre contrafuertes de hierro."""
    blindaje(o, casco, ys, u0, u1, m=m, e=e, junta=.2)


def galeria(o, casco, yc, n, paso=1.7, u0=1.02, alto=.92, m="trav", encendidas=2):
    """Bahías de botes y señuelos: n arcos calados sobre el costado, con fondo oscuro. Va en el juego del casco (mitad derecha)."""
    p, nn, a, b = casco.marco(yc, 1.4)
    f = casco.lado(yc, u0)
    H = float(np.linalg.norm(casco.lado(yc, 2) - f)) * alto
    W = n * paso / 2
    o.malla([f + a * x + b * zz + nn * .03 for x, zz in ((-W, 0), (W, 0), (W, H), (-W, H))], [(0, 1, 2, 3)], "hueco")
    r = min(paso * .38, H * .42)
    for j in range(n):
        x = (j - (n - 1) / 2) * paso
        vano(o, f + a * x + nn * .03, a, b, camino(r, H * .88 - r, paso / 2, H, k=4), .17, m, "casco2", canto=True)
        if (j * 2) % 5 < encendidas:
            q = f + a * x + nn * .045
            o.malla([q + a * s + b * zz for s, zz in ((-r * .7, H * .5), (r * .7, H * .5), (r * .7, H * .6), (-r * .7, H * .6))], [(0, 1, 2, 3)], "luz")


def contrafuertes(o, casco, ys, u0=1.02, u1=1.98, w=.34, e=.16, m="casco"):
    for y in ys:
        o.chapa([casco.lado(y - w / 2, u0), casco.lado(y + w / 2, u0), casco.lado(y + w * .34, u1), casco.lado(y - w * .34, u1)], m, e=e, junta=0, ch=.03)


def espolon(o, casco, L=1.7, alto=.8, z=.3, atras=3.4):
    """Proa hacha herrada: un filo de bronce de la cubierta a la quilla y una cuña baja que abre el agua. Es lo que queda del espolón de una galera."""
    y0 = casco.y[0]
    f = [casco.lado(y0, u) * [0, 1, 1] for u in (2, 1.6, 1.2, .8, .4, 0)] + [V([0, y0, -casco.cal * .5])]
    S = []
    for q in f:
        S.append([q + V([0, .16, 0]), q + V([.09, -.1, 0]), q + V([.16, -.75, 0])])
    o.loft([s_[::-1] for s_ in S], "herraje", tapas=False)
    Q = []
    for y, w, k in ((y0 + L, .03, .16), (y0 + L * .5, .13, .5), (y0, .26, .9), (y0 - atras * .5, None, .85), (y0 - atras, None, .3)):
        h = alto * k
        a = lambda zz: (float(np.interp(zz, [0, casco.en(y)[2]], [casco.en(y)[0], casco.en(y)[1]])) + .06) if w is None else w
        Q.append([V([0, y, z - h]), V([a(max(0, z - h * .6)) * .9, y, z - h * .6]), V([a(z), y, z]), V([a(z + h * .6) * (.7 if w else 1), y, z + h * .6]), V([0 if w else a(z + h) - .08, y, z + h])])
    o.loft(Q, "herraje", tapas=False)


# -- letras -----------------------------------------------------------------------------------------------

def _arco(cx, cy, rx, ry, a, b, n, t):
    A = np.radians(np.linspace(a, b, n + 1))
    P = [(cx + rx * math.cos(k), cy + ry * math.sin(k)) for k in A]
    return [(p, q, t) for p, q in zip(P, P[1:])]


_S = lambda x, w=.26: [((x - w / 2, .03), (x + w / 2, .03), .06), ((x - w / 2, .97), (x + w / 2, .97), .06)]
LETRAS = {
    "I": (.3, [((.15, 0), (.15, 1), .15), *_S(.15)]), "V": (.66, [((.08, 1), (.33, 0), .15), ((.58, 1), (.33, 0), .08), ((-.02, .97), (.2, .97), .06), ((.48, .97), (.68, .97), .06)]),
    "X": (.7, [((.08, 1), (.6, 0), .15), ((.6, 1), (.08, 0), .08), ((-.02, .97), (.2, .97), .06), ((.5, .03), (.72, .03), .06)]),
    "L": (.56, [((.15, 0), (.15, 1), .15), ((.05, .05), (.54, .05), .1), ((.02, .97), (.28, .97), .06), ((.52, .02), (.52, .24), .06)]),
    "C": (.72, _arco(.42, .5, .36, .46, 48, 312, 8, .13)), "S": (.52, _arco(.26, .73, .19, .22, 40, 270, 5, .12) + _arco(.26, .27, .2, .24, 90, -140, 5, .12)),
    "P": (.56, [((.13, 0), (.13, 1), .15), *_arco(.2, .72, .28, .23, 90, -90, 5, .11), *_S(.13)[:1]]),
    "Q": (.8, _arco(.4, .5, .35, .46, 0, 360, 10, .12) + [((.42, .2), (.8, -.14), .1)]),
    "R": (.64, [((.13, 0), (.13, 1), .15), *_arco(.2, .74, .27, .22, 90, -90, 5, .11), ((.26, .5), (.6, 0), .13), *_S(.13)[:1]]), "·": (.24, [((.06, .5), (.18, .5), .12)]),
}


def letra(o, p, der, arr, c, h, m="marca", g=.02):
    p, der, arr = V(p, dtype=float), unir(der), unir(arr)
    n = np.cross(der, arr)
    for j, (a, b, t) in enumerate(LETRAS[c][1]):
        a, b = V(a, dtype=float), V(b, dtype=float)
        d = (b - a) / np.linalg.norm(b - a)
        s = V([-d[1], d[0]]) * t / 2
        q = [a - s, b - s, b + s, a + s]
        o.malla([p + (der * x + arr * y) * h + n * (g + .0015 * j) for x, y in q], [(0, 1, 2, 3)], m)


def texto(o, p, der, arr, t, h, m="marca", g=.02, sep=.1):
    """Renglón centrado en p (p en la línea de base)."""
    A = [LETRAS[c][0] + sep for c in t]
    x = -sum(A) / 2 + sep / 2
    for c, a in zip(t, A):
        letra(o, V(p, dtype=float) + unir(der) * x * h, der, arr, c, h, m, g); x += a


def matricula(o, casco, y, u, t, h, dx=0., m="marca", g=.03, sep=.12):
    """Número romano en las dos bandas, siempre derecho. y: extremo de popa del número en la banda derecha."""
    e, A = V([-1., 1, 1]), [(LETRAS[c][0] + sep) * h for c in t]
    x = 0.
    for c, a in zip(t, A):
        p, n, f, b = casco.marco(y + x, u)
        letra(o, p + X * dx, f, b, c, h, m, g)
        p, n, f, b = casco.marco(y + sum(A) - sep * h - x, u)
        letra(o, (p + X * dx) * e, -f * e, b * e, c, h, m, g)
        x += a


def aguila(o, p, a, b, R, m="sello", g=.02):
    """El águila de la bandera reducida a un signo pintado: dos alas de cuatro plumas y media corona."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    q = lambda x, y, k: p + (a * x + b * y) * R + n * (g + .0015 * k)
    c = lambda L, k: o.malla([q(x, y, k) for x, y in L], [tuple(range(len(L)))], m)
    c([(-.09, -.34), (0, -.5), (.09, -.34), (.12, .3), (0, .52), (-.12, .3)], 0)
    for s in (1, -1):
        for i in range(4):
            y0, y1 = .34 - .15 * i, .44 - .2 * i
            L = [(s * .16, y0 - .11), (s * (1.12 - .2 * i), y1 - .03), (s * (1.2 - .2 * i), y1 + .09), (s * .16, y0)]
            c(L if s > 0 else L[::-1], 1)
        for i in range(5):
            t = math.radians(-80 + s * 0 + 22 * i)
            u, v = math.cos(t), math.sin(t)
            L = [(s * u * .66, v * .72 - .16), (s * (u * .78 + .02), v * .82 - .12), (s * math.cos(t + .42) * .74, math.sin(t + .42) * .78 - .13), (s * math.cos(t + .3) * .62, math.sin(t + .3) * .66 - .16)]
            c(L if s > 0 else L[::-1], 2)


def aguila_banda(o, casco, y, u, R):
    p, n, a, b = casco.marco(y, u)
    aguila(o, p, a, b, R)


# -- blindaje por bandas ------------------------------------------------------------------------------------

def bandas(o, S, m="casco", labio="oro", f=.05, perfil=((1, 0), (1, .42), (.8, .8), (.4, 1), (0, 1))):
    """Techo de bandas solapadas, como una lorica: cada una monta sobre la siguiente. S: [(y, media manga, alto, z)] de proa a popa. Mitad derecha."""
    q = lambda y, w, h, z, k: [V([w * a * k, y, z + h * b * k]) for a, b in perfil]
    for i, (s0, s1) in enumerate(zip(S, S[1:])):
        mm = m if isinstance(m, str) else m[i % len(m)]
        A, B = q(*s0, 1.), q(*s1, 1 + f)
        o.loft([A, B], mm, tapas=False)
        o.loft([B, q(*s1, 1.)], labio, tapas=False)


def torre_lorica(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.6, r=.15, a=1.4):
    """Torre blindada por bandas. Origen en el centro del anillo, frente +Y. Devuelve el alto del eje de los cañones."""
    o.en(juego, hueso)
    o.cil((0, 0, .05), a * .98, .26, "grafito", "z", 22); o.cil((0, 0, .15), a * 1.06, .08, "oro", "z", 22)
    z, h, k = .19, a * .74, len(o.partes)
    pf = ((.94, 0), (1, .3), (.86, .74), (.5, 1), (0, 1))
    S = [(1.12, .74, .7), (.62, .94, .9), (.08, 1.04, .98), (-.48, 1.04, .98), (-1.02, .96, .92), (-1.38, .76, .72)]
    S = [(y * a, w * a, h * q, z) for y, w, q in S]
    bandas(o, S, ("casco", "sangre", "casco", "sangre", "casco"), f=.05, perfil=pf)
    for s, i in ((S[0], 1), (S[-1], -1)):
        P = [V([s[1] * x, s[0], z + s[2] * y]) for x, y in pf] + [V([0, s[0], z])]
        P = [P[-1]] + P[:-1]
        o.malla(P, [tuple(range(len(P)))[::-i]], "casco2")
    espejar(o, k)
    for s in (1, -1):                                           # telémetros en las puntas del blindaje
        o.cil((s * a * 1.08, -a * .3, z + h * .42), a * .14, a * .22, "grafito", "x", 10)
        o.cil((s * a * .34, -a * .62, z + h + .06), a * .15, .16, "casco2", "z", 10, b=.03)
    o.caja((0, -a * .1, z + h * 1.02), (a * .34, a * .5, .1), "grafito", b=.02)
    o.en(juego, hc)
    zc = z + h * .46
    w = a * {1: .46, 2: .92, 3: 1.36}[n]
    o.caja((0, a * .92, zc), (w * 1.12, a * .7, h * .66), "jade_o", b=.08)
    for i in range(n):
        canon(o, a * 1.02, zc, L, r, m="tubo", aro="oro", x=(i - (n - 1) / 2) * w * (.52 if n == 2 else .36), funda="casco2", n=10)
    return zc


# -- lanzadores ------------------------------------------------------------------------------------------------

def onagro(o, w=1.5, L=2.4, h=.95):
    """Cajón de cohetes que se levanta para tirar, el del vehículo Onagro llevado al mar. Origen en la base, boca +Y; se guarda acostado."""
    o.en("afuste", "hull")
    o.caja((0, 0, .1), (w * .95, L * .96, .2), "grafito", b=.03)
    for s in (1, -1):
        o.caja((s * w * .42, -L * .36, .32), (.14, .5, .44), "acero", b=.03); o.tubo([(s * w * .3, L * .1, .2), (s * w * .3, -L * .1, .44)], .06, "oro", 5)
    o.en("cajon", "tapa")
    o.caja((0, 0, .4 + h / 2), (w, L, h), "casco", b=.05)
    o.caja((0, L * .5, .4 + h / 2), (w * 1.05, .14, h * 1.08), "trav", b=.03)
    for i in range(4):
        for j in range(2):
            o.caja(((i - 1.5) * w * .23, L * .5 + .06, .4 + h * (.28 + .44 * j)), (w * .18, .04, h * .34), "negro")
    for y in (-.28, .12):
        o.caja((0, L * y, .4 + h / 2), (w * 1.04, .12, h * 1.05), "oro", b=.02)
    o.caja((0, -L * .5, .4 + h / 2), (w * .8, .1, h * .7), "grafito", b=.02)


def salva_onagros(F, L=2.4, inc=32., e=.62, **k):
    """F: {nombre: (x, y, z, rumbo (90 babor, -90 estribor), cuadro)}."""
    out = []
    for n, (x, y, z, rum, c) in F.items():
        Rz = rot("z", rum)
        b = V([x, y, z]) + Rz @ V([0, -L * .4, .4])
        p = b + Rz @ rot("x", inc) @ V([0, L * .5, .46])
        out.append((n, tuple(p), inc, rum, c, tuple(b), "y", inc if rum > 0 else -inc))
    return Salva(out, e=e, abre=(14, 10), **{"rumbo_final": 9., "vuelo": 34, "giro": (3, 16), "v0": .55, **k})


def poner_onagros(o, F, SAL, mudos=()):
    """mudos: [(x, y, z, rumbo)] cajones que no tiran."""
    o.copias["afuste"], o.copias["cajon"] = [], []
    for n, (x, y, z, rum, c) in F.items():
        M = mat(rot("z", rum), (x, y, z))
        o.copias["afuste"].append((M, igual)); o.copias["cajon"].append((M, SAL.tapa(n)))
    for x, y, z, rum in mudos:
        M = mat(rot("z", rum), (x, y, z))
        o.copias["afuste"].append((M, igual)); o.copias["cajon"].append((M, lambda h: "hull"))


def corvus(o, x, y, z, giro=0., inc=12., L=6., h=1.6):
    """Pasarela de abordaje estabilizada, como las de las plataformas de alta mar: torre, viga reticulada y garra."""
    o.mover(mat(rot("z", giro), (x, y, z)))
    o.cil((0, 0, .15), .62, .3, "grafito", "z", 14); o.cil((0, 0, h * .5), .36, h, "casco", "z", 12); o.cil((0, 0, h * .82), .46, .16, "oro", "z", 12)
    o.caja((0, -.1, h + .3), (1.0, 1.2, .6), "trav", b=.05); o.caja((0, .52, h + .36), (.8, .04, .3), "vidrio")
    c = math.radians(inc)
    a, d = V([0, .4, h + .1]), V([0, math.cos(c), math.sin(c)])
    b = a + d * L
    celosia(o, a, b, .62, m="acero", n=7, r=.035, w2=.5)
    o.malla([a + V([-.28, 0, -.26]), a + V([.28, 0, -.26]), b + V([.22, 0, -.22]), b + V([-.22, 0, -.22])], [(0, 1, 2, 3), (3, 2, 1, 0)], "grafito")
    o.caja(tuple(b), (.7, .3, .66), "ambar", b=.04)
    for s in (1, -1):
        o.tubo([b + V([s * .26, .1, -.1]), b + V([s * .26, .45, -.42])], .05, "grafito", 5)
    o.volver()


# -- detalles ---------------------------------------------------------------------------------------------------

def ancla(o, casco, y, u=1.45):
    p, n, a, b = casco.marco(y, u)
    o.cil(tuple(p + n * .05), .2, .16, "acero", "x", 10); o.tubo([p + n * .14, p + n * .2 - b * .7], .06, "acero", 5)
    o.tubo([p + n * .2 - b * .5 - a * .3, p + n * .2 - b * .78, p + n * .2 - b * .5 + a * .3], .06, "acero", 5)


def bitas(o, casco, ys, f=.5):
    for y in ys:
        for s in (1, -1):
            for q in (-.14, .14):
                o.cil((s * (casco.en(y)[3] - f), casco.lado(y, 2)[1] + q, casco.cubierta(y) + .12), .07, .26, "grafito", "z", 7)


def escape(o, x, y, z, w, l, h, cae=.3):
    """Chimenea facetada, echada a popa, con rejas en la boca."""
    b = Prisma(o, V(octogono(w, l, -l, w * .3)) + V([x, y]), V(octogono(w * .86, l * .86, -l * .86, w * .26)) + V([x, y - cae * h]), z, z + h, "casco", "negro")
    for i in range(8):
        b.placa(i, .5, .8, b.ancho(i) * .9, h * .16, "trav", e=.03)
    cornisa(b, .03)
    for i in (1, 5):
        b.rejilla(i, .5, .4, b.ancho(i) * .7, h * .36, 4)
    for k in range(3):
        o.caja((x, y - cae * h + l * .5 * (k - 1), z + h + .03), (w * 1.5, l * .14, .1), "acero")


def arcada_doble(o, x, y0, y1, n, z, H, e=.5, luz=.74, m="trav"):
    """Arquería de dos caras a lo largo del barco, en x (mitad derecha y espejo): los pilares cargan de verdad lo que va encima."""
    P = (y0 - y1) / n
    r = P / 2 * luz
    for s in (1, -1):
        for j in range(n):
            p = V([s * x, y0 - P * (j + .5), z])
            for t in (1, -1):
                vano(o, p, Y * t, Z, camino(r, H * .9 - r, P / 2, H, k=6), e / 2, m, "casco2")
        for y in (y0, y1):                                      # cantos de los extremos
            o.caja((s * x, y, z + H / 2), (e, .06, H), m)
        for j in range(n + 1):
            o.caja((s * x, y0 - P * j, z + .16), (e * 1.3, P * (1 - luz) + .12, .32), "casco2", b=.04)
            o.caja((s * x, y0 - P * j, z + H * .9 - r), (e * 1.16, P * (1 - luz) + .06, .1), "oro")


# -- aeronaves y vehículos -----------------------------------------------------------------------------------------

def lorica(o, F, ys, m=("sangre", "casco"), t0=-6, g=(.06, .17), canto="oro"):
    """Bandas de chapa que montan una sobre otra encima de un fuselaje de avión, con el canto de bronce. ys: de proa a popa."""
    T = np.linspace(t0, 90, 9)
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        S = [[en_piel(F, y, t, h) for t in T] for y, h in ((a, g[0]), (b, g[1]))]
        for s in S:
            s[-1][0] = 0.
        o.loft(S, m[i % len(m)], tapas=False)
        o.loft([S[1], [en_piel(F, b, t, .02) * V([1 if t < 89 else 0, 1, 1]) for t in T]], canto, tapas=False)
        o.tubo([S[0][0], S[1][0]], .06, canto, 4)


def aquila(o, juego="avion", hueso="hull"):
    """Caza embarcado de la NRE: ala en delta quebrado, cuerpo ancho que se funde con ella y dos derivas abiertas. Nariz +Y."""
    o.en(juego, hueso)
    k = len(o.partes)
    S = [(1.6, .01, .3, .32), (1.15, .12, .23, .44), (.55, .22, .18, .54), (-.35, .3, .17, .5), (-1.1, .26, .22, .4)]
    o.loft([[V([0, y, a]), V([w * .85, y, a]), V([w, y, (a + b) / 2]), V([w * .5, y, b - .03]), V([0, y, b])] for y, w, a, b in S], "trav")
    A, B, C = (.18, .8, -.95, .32), (.74, -.22, -1.12, .29), (1.24, -.86, -1.2, .25)
    for (x0, a0, b0, z0), (x1, a1, b1, z1), m in ((A, B, "trav"), (B, C, "sangre")):
        o.malla([(x0, a0, z0 + .03), (x1, a1, z1 + .02), (x1, b1, z1 + .02), (x0, b0, z0 + .03)], [(0, 3, 2, 1)], m); o.malla([(x0, a0, z0 - .03), (x1, a1, z1 - .01), (x1, b1, z1 - .01), (x0, b0, z0 - .03)], [(0, 1, 2, 3)], "panza")
    o.malla([(.4, -.62, .34), (.4, -1.18, .34), (.62, -1.34, .86), (.62, -1.08, .86)], [(0, 1, 2, 3), (3, 2, 1, 0)], "sangre")
    o.malla([(.3, .52, .3), (.24, .52, .44), (.24, .1, .46), (.36, .1, .3)], [(0, 1, 2, 3), (3, 2, 1, 0)], "negro")
    o.cil((.15, -1.12, .31), .1, .12, "grafito", "y", 8)
    espejar(o, k)
    o.torno((0, .72, .46), [(.01, -.36), (.075, -.2), (.1, 0), (.07, .18), (.01, .34)], "vidrio", "y", 8)
    for a, b in ((0, .95), (.3, -.45), (-.3, -.45)):
        o.caja((a, b, .1), (.04, .08, .2), "negro")


def carro(o, juego="carro", hueso="hull"):
    """Tanque de legión en cubierta, para dar escala."""
    o.en(juego, hueso)
    for s in (1, -1):
        o.caja((s * .36, 0, .14), (.2, 1.3, .28), "goma" if "goma" in MATS else "grafito", b=.05); o.caja((s * .38, 0, .3), (.22, 1.2, .06), "sangre")
    o.caja((0, 0, .27), (.54, 1.24, .22), "trav", b=.04); o.caja((0, -.08, .48), (.46, .6, .2), "sangre", b=.05)
    o.tubo([(0, .2, .48), (0, .95, .5)], .035, "tubo", 6); o.caja((0, -.52, .4), (.4, .16, .1), "grafito")
