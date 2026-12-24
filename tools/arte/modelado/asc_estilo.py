"""Marina de la ASC, la flota de máquinas: blindaje color hueso sobre estructura de grafito, carmesí medido, ninguna ventana.
Nadie va a bordo: en vez de puente hay una torre de sensores con franja negra y lentes rojas. Mismo idioma que ASC_fortaleza."""
from naval import *

MATS = {
    "casco": dict(c=(158, 155, 145), r=.55, me=.05, g=.5, s=1., ba=0., pan=.62, pl=.5, fi=(112, 112, 110)),
    "casco2": dict(c=(88, 92, 95), r=.5, me=.2, g=.4, s=.7, ba=0., pan=.62, pl=.42, fi=(134, 138, 140)),
    "jade": dict(c=(124, 22, 26), r=.48, me=.1, g=.6, s=.9, ba=0., pan=.62, pl=.4, fi=(168, 120, 112)),
    "jade_o": dict(c=(60, 63, 66), r=.55, me=.2, g=.4, s=.7, ba=0., pan=.62, pl=.42, fi=(110, 114, 116)),
    "cubierta": dict(c=(76, 78, 80), r=.85, g=.3, s=.9, ba=0., pan=1.1, pl=.5, fi=(112, 114, 114)),
    "vuelo": dict(c=(42, 44, 47), r=.9, g=.25, s=.9, ba=0., pan=1.1, pl=.5, fi=(78, 80, 82)),
    "fondo": dict(c=(84, 22, 24), r=.65, g=.25, s=1., ba=0.),
    "acero": dict(c=(116, 118, 120), r=.42, me=.5, g=.4, s=.8, ba=0.),
    "grafito": dict(c=(38, 40, 43), r=.5, me=.5, g=.4, s=.6, ba=0.),
    "antena": dict(c=(24, 26, 29), r=.6, me=.1, g=.05, s=.15, ba=0., pan=.2, pl=.3),
    "linea": dict(c=(212, 208, 196), r=.6, g=0., s=.8, ba=0.), "franja": dict(c=(132, 24, 28), r=.55, g=0., s=1., ba=0., pin=True),
    "marca": dict(c=(34, 35, 38), r=.6, g=0., s=.7, ba=0., pin=True), "ambar": dict(c=(172, 38, 34), r=.6, g=0., s=.8, ba=0., pin=True),
    "rojo": dict(c=(158, 28, 28), r=.5, g=.2, s=.6, ba=0.), "naranja": dict(c=(198, 86, 34), r=.6, g=.2, s=.6, ba=0.),
    "luz": dict(c=(255, 206, 140), r=.2, g=0., s=0., ba=0.), "ojo": dict(c=(255, 58, 40), r=.12, g=0., s=0., ba=0.),
    "vidrio": dict(c=(20, 24, 28), r=.1, me=.4, g=0., s=.1, ba=0.), "negro": dict(c=(13, 14, 15), r=.8, g=0., s=0., ba=0.),
}
TEXTURAS = (2048, 1024, 1024)
MAR = True


# -- pintura -----------------------------------------------------------------------------------------

def franja(o, casco, y, w, incl, m="franja", us=(.17, .6, .97, 1.03, 1.35, 1.7, 2.), g=.018):
    """Banda en diagonal sobre el costado derecho, de la flotación a la cubierta. incl: cuánto se corre hacia proa al subir."""
    S = []
    for u in us:
        f = []
        for k in range(4):
            yy = y + incl * u + w * (k / 3 - .5)
            f.append(casco.lado(yy, u) + casco.marco(yy, u)[1] * g)
        S.append(f)
    o.loft(S, m, tapas=False)


def emblema(o, p, a, b, R, fondo="franja", g=.02):
    """Aro con tres aspas de la bandera, pintado: p centro, a derecha, b arriba."""
    p, a, b = V(p, dtype=float), unir(a), unir(b)
    n = np.cross(a, b)
    c = lambda r, t, z: p + a * r * math.cos(t) + b * r * math.sin(t) + n * z
    k = 24
    t = [2 * math.pi * i / k for i in range(k)]
    if fondo:
        o.malla([c(R * 1.22, x, g) for x in t], [tuple(range(k))], fondo)
    o.malla([c(R * q, x, g + .008) for q in (.78, 1.) for x in t], [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)], "linea")
    for j in range(3):
        w = math.pi / 2 + 2 * math.pi * j / 3
        o.malla([c(R * r, w + d, g + .012) for r, d in ((.12, -.9), (.45, -.32), (1.12, 0), (.45, .32), (.12, .9))], [(0, 1, 2, 3, 4)], "linea")


def raya(o, x, y, z, a, b, m="linea"):
    """Rectángulo pintado en cubierta."""
    o.malla([(x - a / 2, y - b / 2, z), (x + a / 2, y - b / 2, z), (x + a / 2, y + b / 2, z), (x - a / 2, y + b / 2, z)], [(0, 1, 2, 3)], m)


# -- blindaje y estructura -----------------------------------------------------------------------------

def blindaje(o, casco, ys, u0, u1, m="casco", e=.1, junta=.035, salto=()):
    """Chapas atornilladas al costado entre las cuadernas ys (de proa a popa)."""
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        if i in salto:
            continue
        mm = m if isinstance(m, str) else m[i % len(m)]
        o.chapa([casco.lado(b, u0), casco.lado(a, u0), casco.lado(a, u1), casco.lado(b, u1)], mm, e=e, junta=junta, ch=.03)


def panelear(b, i, us, vs, m="casco", e=.06, junta=.025, salto=()):
    """Chapas sobre la pared i de un Bloque de grafito, con las juntas a la vista."""
    k = 0
    for v0, v1 in zip(vs, vs[1:]):
        for u0, u1 in zip(us, us[1:]):
            if k not in salto:
                mm = m if isinstance(m, str) else m[k % len(m)]
                q = [b.pared(i, u, v)[0] for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
                b.o.chapa(q, mm, e=e, junta=junta, ch=.02)
            k += 1


def visor(b, paredes, v, h, lentes=2, fr=.9):
    """Franja de sensores: banda negra pulida con lentes rojas donde un barco tripulado tendría el puente."""
    for i in paredes:
        w = b.ancho(i) * fr
        b.placa(i, .5, v, w, h, "antena", e=.05)
        for k in range(lentes):
            b.placa(i, .5 + (k - (lentes - 1) / 2) * .5 / max(1, lentes) * fr, v, h * .42, h * .42, "ojo", e=.08, corte=h * .13)


def radiador(o, x, y, z, a, l, h, n, eje="y", m="casco2"):
    """Banco de aletas: el cómputo de a bordo calienta y por algún lado sale."""
    o.caja((x, y, z + .05), (a + .12, l + .12, .1), "grafito")
    for i in range(n):
        t = (i + .5) / n - .5
        c, d = ((x, y + l * t, z + h / 2), (a, l / n * .35, h)) if eje == "y" else ((x + a * t, y, z + h / 2), (a / n * .35, l, h))
        o.caja(c, d, m)


def chimenea(o, x, y, z, h, r):
    """Las chimeneas flacas de la fortaleza: hueso, faja carmesí y boca de grafito."""
    o.cil((x, y, z + .1), r * 1.5, .2, "grafito", "z", 14, b=.04)
    o.cil((x, y, z + h * .44), r, h * .88, "casco", "z", 14, tapas=False)
    o.cil((x, y, z + h * .7), r * 1.06, h * .13, "jade", "z", 14)
    o.cil((x, y, z + h * .93), r * 1.12, h * .14, "grafito", "z", 14, hueco=r * .8)
    o.cil((x, y, z + h * .94), r * .8, .04, "negro", "z", 10)


def celosia(o, a, b, w, m="jade", n=6, r=.035, w2=None):
    """Viga reticulada de cuatro cordones."""
    a, b = V(a, dtype=float), V(b, dtype=float)
    d = unir(b - a)
    u = unir(np.cross(d, Z if abs(d[2]) < .9 else X))
    v = np.cross(d, u)
    w2 = w if w2 is None else w2
    q = lambda t, k: a + (b - a) * t + (u * (1, 1, -1, -1)[k % 4] + v * (1, -1, -1, 1)[k % 4]) * (w + (w2 - w) * t) / 2
    for k in range(4):
        o.tubo([q(0, k), q(1, k)], r, m, 4)
        for i in range(n):
            j = k + (i % 2)
            o.tubo([q(i / n, j), q((i + 1) / n, 2 * k + 1 - j)], r * .7, m, 3)


def cara(b, i, u, v, w, h):
    """Antena plana rectangular con marco: se lee como radar, no como ojo de buey."""
    b.placa(i, u, v, w * 1.12, h * 1.1, "casco2", e=.07, corte=min(w, h) * .12)
    b.placa(i, u, v, w, h, "antena", e=.1, corte=min(w, h) * .1)


def torre_ojo(o, c, r, h, largo=1.45, incl=(.3, .2, .13, .05), remate=.26):
    """Torre única de sensores, más larga que ancha e inclinada hacia popa: antenas planas, visor negro al ras y remate.
    r: media manga; largo: cuántas veces más larga; remate: alto de la parte de arriba (0 = sin remate)."""
    x, y, z = c
    pl = [(x + a, y + b) for a, b in sim([(r * .42, r * largo), (r, r * (largo - .6)), (r, -r * (largo - .35)), (r * .6, -r * largo)])]
    f, cf, l, p = incl
    inc = [cf, l, (l + p) / 2, p, (l + p) / 2, l, cf, f]                      # 7 frente, 1 y 5 bandas, 3 espalda
    h1 = h * (1 - remate)
    a = Bloque(o, pl, z, z + h1 * .86, inc, "casco2")
    for i in (1, 5):
        panelear(a, i, (.02, .5, .98), (.02, .24, .98), "casco", e=.05)
        cara(a, i, .5, .6, min(a.ancho(i) * .42, h * .26), h * .24)
        a.rejilla(i, .5, .13, a.ancho(i) * .4, h * .07, 4)
    for i in (0, 6):
        panelear(a, i, (.03, .97), (.02, .24, .98), "casco", e=.05)
        cara(a, i, .5, .6, min(a.ancho(i) * .5, h * .24), h * .24)
    for i in (2, 3, 4, 7):
        panelear(a, i, (.05, .95), (.02, .5, .98), ("casco", "casco2"), e=.05)
    T, m = a.t[:, :2], a.t[:, :2].mean(0)
    v = Bloque(o, m + (T - m) * 1.03, a.z1, z + h1, [k * .6 for k in inc], "antena", "casco2")
    visor(v, (0, 6, 7, 1, 5, 3), .5, (v.z1 - v.z0) * .62, 1)
    if not remate:
        return V([*v.t[:, :2].mean(0), v.z1])
    T, m = v.t[:, :2], v.t[:, :2].mean(0)
    d = Bloque(o, m + (T - m) * .74, v.z1, z + h, [k * .7 for k in inc], "casco", "casco2")
    for i in (0, 1, 5, 6):
        cara(d, i, .5, .55, d.ancho(i) * .5, h * remate * .42)
    for i in (1, 5):
        d.placa(i, .5, .12, d.ancho(i) * .96, h * .025, "jade", e=.04)
    return V([*d.t[:, :2].mean(0), d.z1])


def plato(o, juego, hueso, R, giro=18.):
    """Antena hexagonal de la fortaleza, giratoria; origen en el eje."""
    o.en(juego, hueso)
    o.cil((0, 0, .15), R * .16, .3, "grafito", "z", 10)
    o.caja((0, -R * .1, .3 + R * .3), (R * .24, R * .3, R * .6), "casco2", b=.03)
    o.mover(mat(rot("x", giro), (0, R * .12, .35 + R * .85)))
    H = [(R * math.cos(math.pi / 3 * k), 0, R * .92 * math.sin(math.pi / 3 * k)) for k in range(6)]
    o.malla([*[(a, .05, c) for a, _, c in H], *[(a, -.05, c) for a, _, c in H]],
            [tuple(range(5, -1, -1)), tuple(range(6, 12))], "antena")
    for k in range(6):
        o.tubo([H[k], H[(k + 1) % 6]], R * .05, "jade", 5)
        o.tubo([(H[k][0], .07, H[k][2]), (0, .07, 0)], R * .022, "jade", 4)
    o.tubo([(0, 0, 0), (0, R * .5, 0)], R * .03, "acero", 5); o.cil((0, R * .52, 0), R * .08, R * .1, "ojo", "y", 8)
    o.volver()


# -- armas -------------------------------------------------------------------------------------------

def canon_rieles(o, x, y0, z, L, r):
    """Dos rieles a la vista sujetos por abrazaderas, con la mitad de atrás enfundada."""
    o.caja((x, y0 + L * .04, z), (r * 3.2, L * .1, r * 3.), "grafito", b=r * .5)
    o.caja((x, y0 + L * .26, z), (r * 2.5, L * .4, r * 2.4), "casco", b=r * .45)
    for s in (1, -1):
        o.caja((x + s * r * .72, y0 + L * .7, z), (r * .72, L * .56, r * 1.7), "grafito", afina=(1, 1))
    o.caja((x, y0 + L * .7, z), (r * .7, L * .54, r * .8), "negro")
    for t in (.12, .47, .72):
        o.caja((x, y0 + L * t, z), (r * 2.6, L * .018, r * 2.5 if t < .5 else r * 1.9), "casco2")
    o.caja((x, y0 + L * .965, z), (r * 2.3, L * .07, r * 2.), "grafito", b=r * .3)
    o.caja((x, y0 + L * .9, z), (r * 2.34, L * .02, r * 2.), "jade")
    o.caja((x, y0 + L * 1.002, z), (r * .7, .02, r * 1.4), "negro")


def torre_cuna(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.6, r=.11, a=1.3):
    """Torre sin tripulación: cuña baja de chapas hueso sobre grafito. Origen en el centro del anillo, frente +Y."""
    o.en(juego, hueso)
    o.cil((0, 0, .06), a * .98, .24, "grafito", "z", 22)
    E = [(1.7 * a, .42 * a, .5 * a, .4 * a, .2, .2 + .1 * a, .2 + .16 * a), (.75 * a, .84 * a, .98 * a, .66 * a, .16, .2 + .2 * a, .2 + .56 * a),
         (-.75 * a, .92 * a, 1.04 * a, .72 * a, .16, .2 + .22 * a, .2 + .64 * a), (-1.55 * a, .66 * a, .76 * a, .5 * a, .26, .2 + .26 * a, .2 + .52 * a)]
    k = len(o.partes)
    pt = coraza(o, E, "grafito", ["casco", "casco", "jade_o"], ["casco2", "casco", "jade_o"], e=.05 * a, ch=.03, junta=.02, falda="jade_o")
    p, q = pt(1, 2), pt(2, 2)
    c = (pt(1, 2) + pt(2, 2) + pt(1, 3) + pt(2, 3)) / 4
    ax = unir(q - p) * -1
    bx = unir((pt(1, 3) + pt(2, 3)) / 2 - (p + q) / 2)
    nn = np.cross(ax, bx)
    placa(o, c + nn * .055 * a - ax * a * .3, ax, bx, a * .44, a * .1, "jade", e=.03, ch=.01)
    placa(o, c + nn * .055 * a + ax * a * .35, ax, bx, a * .3, a * .16, "antena", e=.03, ch=.01)
    espejar(o, k)
    z = .2 + .64 * a
    o.caja((0, -a * .7, z + .07), (a * .42, a * .5, .16), "casco2", b=.03); o.caja((0, -a * .44, z + .09), (a * .28, .03, .09), "ojo")
    o.cil((a * .42, -a * .2, z + .04), a * .13, .12, "grafito", "z", 10)
    o.en(juego, hc)
    zc = .2 + a * .3
    w = a * (1.05 if n > 1 else .5)
    o.caja((0, a * 1.15, zc), (w, a * .7, a * .4), "grafito", b=.05)
    for i in range(n):
        canon_rieles(o, (i - (n - 1) / 2) * w * (.42 if n == 3 else .62), a * 1.35, zc, L, r)
    return zc


# -- aeronaves ---------------------------------------------------------------------------------------

def ala(o, juego="ala", hueso="hull"):
    """Ala volante no tripulada, un metro y pico de semiala; nariz hacia +Y. Se reparte por copias."""
    o.en(juego, hueso)
    P = [(0, 1.0, -.52, .32, .02), (.2, .62, -.66, .24, .04), (.5, .3, -.36, .1, .1), (.98, -.2, -.5, .03, .12), (1.2, -.42, -.58, .01, .13)]
    def sec(x, le, te, zt, zb):
        b = .14
        return [V([x, le, b + .04]), V([x, le * .35 + te * .65 + .12, b + zt]), V([x, te, b + .05]), V([x, (le + te) / 2, b - .1 + zb]), V([x, le, b + .04])]
    S = [sec(*q) for q in P]
    k = len(o.partes)
    o.loft(S[:4], "casco", tapas=False); o.loft(S[3:], "jade", tapas=False)
    espejar(o, k)
    o.caja((0, .28, .4), (.2, .34, .12), "antena", b=.03, afina=(.7, .7)); o.caja((0, -.52, .3), (.26, .06, .1), "negro")
    for x, y in ((0, .5), (.24, -.2), (-.24, -.2)):
        o.caja((x, y, .06), (.05, .1, .12), "negro")


def poner_alas(o, L, e=1., z=0.):
    """L: [(x, y, giro)] estacionadas sobre la cubierta z."""
    o.copias["ala"] = [(mat(rot("z", g) * e, (x, y, z)), igual) for x, y, g in L]


def ronda(o, n, R, z, e=1., hueso="ronda"):
    """n alas volando en círculo alrededor del barco, antihorario, todas en un hueso que gira."""
    for k in range(n):
        T = mat(rot("z", 360 * k / n)) @ mat(rot("y", -20) * e, (R, 0, z))
        o.copias["ala"].append((T, lambda h, hueso=hueso: hueso))
