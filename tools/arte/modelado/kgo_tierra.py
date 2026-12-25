"""Vehículos de la República Libre del Kongo (2026-12-26, "Labura en el Kongo"). Salen de los talleres de las minas de Katanga y andan con la luz del Inga: son eléctricos y se cargan
del tendido con un pantógrafo, como los camiones mineros. Tres cosas los distinguen y ninguna es adorno:

- Los clavos (`nkondi`). Cada soldado clava uno en la figura nkisi antes de ir al frente; los demás los clavan en el blindaje. Un campo de fierros parados hace estallar a un dron lejos de la chapa.
- El cobre a la vista. La cruz de Katanga (`cruceta`), el lingote que fue moneda, se atornilla en los faldones como blindaje suelto.
- La guarda kuba (`kuba`): rombos y zigzags de la tela de rafia del Kasai, que cambian de dibujo de golpe, como en la tela. Rompe la silueta entre la selva.

Lo demás es monte y uso: verde de selva, barro rojo de laterita, bidones amarillos y bultos. "arena" y compañía son del kit de `zsl_estilo`: acá valen verdes. Frente +Y, 3 unidades por metro."""
import random

from lib_tierra import *
from fac_estilo import BASE as _F, estrella, panio
from rep_tierra import aislador, aro, base_z, chispas, LETRAS
import lib_tierra as _t

LAT = (138, 74, 44)                                                    # laterita
_k = lambda c, c2=None, **k: dict(c=c, r=.7, me=.06, g=.7, s=.95, ba=.85, bc=LAT, fi=(152, 146, 122)) | (dict(c2=c2, cm=.42, cu=.5, cb=.05) if c2 else {}) | k
MATS = _t.MATS | {k: _F[k] for k in ("blanco_p", "madera", "rojo", "llama", "misil", "naranja", "casco2")} | {
    "arena": _k((72, 88, 68), (50, 65, 52)), "arena_c": _k((98, 112, 84), (74, 92, 70)), "arena_o": _k((42, 52, 45)), "escama": _k((70, 102, 78)), "violeta": _k((36, 52, 45)),
    "negro2": _k((32, 34, 32), r=.75, g=.4), "grafito": _k((62, 64, 60), r=.5, me=.45, g=.5, fi=(150, 146, 136)), "goma": _k((40, 37, 35), r=.92, fi=(74, 66, 58), ba=1.), "oruga": _k((70, 64, 58), r=.6, me=.5, g=.6, ba=1., fi=(140, 130, 118)),
    "cobre": dict(c=(150, 88, 56), c2=(96, 112, 92), cm=1.0, cu=.28, cb=.3, r=.48, me=.55, g=.8, s=.9, ba=.5, bc=LAT, fi=(214, 142, 92)), "canto": dict(c=(140, 82, 54), r=.46, me=.65, g=.6, s=.9, ba=.4, bc=LAT, fi=(212, 144, 98)),
    "clavo": dict(c=(112, 84, 66), c2=(78, 56, 44), cm=2.2, cu=.5, cb=.2, r=.55, me=.5, g=.9, s=.7, ba=.3, bc=LAT, fi=(196, 188, 176)), "rafia": _k((194, 162, 108), (178, 146, 94), g=.35),
    "rafia_p": pintura((198, 166, 112)), "kuba_o": pintura((44, 32, 27)), "tukula": pintura((150, 62, 38)), "caolin": dict(c=(222, 214, 198), r=.9, g=.3, s=.7, ba=.2, bc=LAT, fi=(170, 160, 140)),
    "rio_p": pintura((58, 108, 158)), "verde_b": pintura((34, 92, 56)), "oro_p": pintura((214, 176, 66)), "rojo_p": pintura((204, 46, 40)), "rotulo": pintura((214, 200, 166)), "rotulo_o": pintura((40, 34, 28)),
    "bidon": _k((222, 176, 44), g=.5, r=.6), "saco": tela((196, 184, 156), (176, 162, 132)), "bulto": tela((62, 92, 140), (48, 74, 118)), "bulto2": tela((158, 62, 44), (132, 48, 36)), "lona": _k((106, 98, 70), (86, 84, 58), g=0., r=.95),
    "luz": _F["luz"], "vidrio": dict(c=(22, 40, 42), r=.14, me=.35, g=0., s=.25, ba=.1), "azul": _k((60, 92, 112), (48, 76, 94)), "lente": dict(c=(34, 76, 80), r=.1, me=.4, g=0., s=.1, ba=0.), "espejo": dict(c=(186, 214, 220), r=.08, me=.75, g=0., s=.05, ba=0.),
    "loza": dict(c=(164, 154, 136), r=.3, me=.05, g=.3, s=.7, ba=.2, bc=LAT), "arco": dict(c=(232, 248, 255), r=1., g=0., s=0., ba=0.), "arco2": dict(c=(150, 214, 255), r=1., g=0., s=0., ba=0.), "acero": _k((120, 118, 110), r=.42, me=.65, g=.5, fi=(176, 170, 158)),
}
ANIMS = FASES
LETRAS.update({"J": [(1, 1, 1, 0), (1, 0, 0, 0), (0, 0, 0, .35)], "Z": [(0, 1, 1, 1), (1, 1, 0, 0), (0, 0, 1, 0)], "K": LETRAS["Κ"], "S": LETRAS["5"], "X": [(0, 0, 1, 1), (0, 1, 1, 0)], "Q": [*LETRAS["Ο"], (.6, .3, 1.05, -.12)], "W": [(0, 1, .25, 0), (.25, 0, .5, .7), (.5, .7, .75, 0), (.75, 0, 1, 1)]})


# -- pintura --------------------------------------------------------------------------------------------------------

def kuba(o, q, w, h, c=.8, semilla=1, borde=True):
    """Guarda de tela kuba centrada en q: fondo de rafia y dibujo en marrón de brea y rojo de tukula. El motivo cambia a lo largo, sin aviso."""
    rd = random.Random(semilla); R = lambda P, m, k: poli(o, q, P, m, k); sq = lambda x0, y0, x1, y1, m, k: R([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], m, k)
    sq(-w / 2, -h / 2, w / 2, h / 2, "rafia_p", 0.); b = .09 if borde else 0.
    if borde:
        for s in (1, -1):
            sq(-w / 2, s * h / 2 - (b if s > 0 else 0), w / 2, s * h / 2 + (0 if s > 0 else b), "kuba_o", .003)
    H = h - 2 * b; ny = max(1, round(H / c)); nx = max(1, round(w / c)); a, e = w / nx, H / ny; mot, i0 = rd.choice(("rombo", "zig")), 0
    for i in range(nx):
        if i - i0 >= 3 and rd.random() < .5 or i - i0 >= 6:
            mot, i0 = rd.choice([m for m in ("rombo", "zig", "nudo") if m != mot]), i
        for j in range(ny):
            x, y = -w / 2 + (i + .5) * a, -H / 2 + (j + .5) * e; D = lambda r: [(x + r * a / 2, y), (x, y + r * e / 2), (x - r * a / 2, y), (x, y - r * e / 2)]
            if mot == "rombo":
                for r in (.98, .56):
                    A, B = D(r), D(r - .2); [R([A[n], A[(n + 1) % 4], B[(n + 1) % 4], B[n]], "kuba_o", .004) for n in range(4)]
                R(D(.2), "tukula", .004)
            elif mot == "zig":
                for n, m in ((-.34, "kuba_o"), (0, "tukula"), (.34, "kuba_o")):
                    t = .075 * e; d = .16 * e; yy = y + n * e; R([(x - a / 2, yy - d - t), (x, yy + d - t), (x, yy + d + t), (x - a / 2, yy - d + t)], m, .004); R([(x, yy + d - t), (x + a / 2, yy - d - t), (x + a / 2, yy - d + t), (x, yy + d + t)], m, .004)
            else:                                                       # nudo: dos bandas que se cruzan, una por arriba
                s = 1 if (i + j) % 2 else -1
                for m, t, k in (("kuba_o", .17, .004), ("rafia_p", .06, .007)):
                    R([(x - a / 2, y - s * e * (.5 - t)), (x - a / 2 + t * a, y - s * e / 2), (x + a / 2, y + s * e * (.5 - t)), (x + a / 2 - t * a, y + s * e / 2)], m, k)
                R(D(.22), "tukula", .009)


def bandera_q(o, q, w, h):
    """La bandera: el río que cruza el campo verde, el rayo del Inga y la estrella."""
    P = lambda L, m, k: poli(o, q, [((x - .5) * w, (y - .5) * h) for x, y in L], m, k); P([(0, 0), (1, 0), (1, 1), (0, 1)], "verde_b", 0)
    C = [(0., 1.0, .97), (.1, .97, .80), (.2, .80, .66), (.36, .72, .58), (.46, .58, .40), (.62, .48, .32), (.78, .36, .18), (.9, .24, .06), (1., .16, .0)]
    for (x0, a0, b0), (x1, a1, b1) in zip(C, C[1:]):
        P([(x0, b0), (x1, b1), (x1, a1), (x0, a0)], "rio_p", .004)
    for T in ([(.667, .96), (.42, .585), (.545, .655)], [(.42, .585), (.495, .585), (.605, .66), (.54, .66)], [(.495, .585), (.37, .37), (.49, .44), (.605, .66)], [(.37, .37), (.445, .37), (.565, .445), (.49, .445)], [(.445, .37), (.305, .05), (.565, .445)]):
        P(T, "oro_p", .008)
    estrella(o, q, (.275 * w, .21 * h), min(w, h) * .14, "rojo_p", .008)


# -- fierro y cobre --------------------------------------------------------------------------------------------------

def clavo(o, p, n, L, tipo="clavo", m="clavo", r=.06, g=0.):
    """Un clavo de forja parado en p: tres caras y la cabeza cuadrada. tipo "hoja": una hoja chata, como las que también se clavan en los nkisi."""
    B = base_z(unir(n)) @ rot("z", g); f = lambda x, y, z: V(p) + B @ V([x, y, z])
    if tipo == "hoja":
        a, t = r * 3., r * .7; P = [(-a, 0), (0, -t), (a, 0), (0, t)]; o.malla([f(x, y, -.05) for x, y in P] + [f(x * .8, y, L * .82) for x, y in P] + [f(0, 0, L * 1.1)], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(4 + i, 4 + (i + 1) % 4, 8) for i in range(4)], m); return
    P = [(r * math.cos(t), r * math.sin(t)) for t in (0, 2.094, 4.189)]; o.malla([f(x, y, -.05) for x, y in P] + [f(x, y, L - .05) for x, y in P], [(i, (i + 1) % 3, 3 + (i + 1) % 3, 3 + i) for i in range(3)], m)
    c = r * 2.5; Q = [(c, 0), (0, c), (-c, 0), (0, -c)]; o.malla([f(x * .6, y * .6, L - .1) for x, y in Q] + [f(x, y, L) for x, y in Q], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(4, 5, 6, 7)], m)


def nkondi(F, u, v, w, h, paso=.62, L=.8, semilla=1, salta=None, incl=.24, k=0.):
    """Campo de clavos sobre la cara F, centrado en (u, v): cada uno lo clavó alguien distinto. salta(u, v): dónde no va ninguno."""
    rd = random.Random(semilla); ny, nx = max(1, round(h / paso)), max(1, round(w / paso))
    for j in range(ny):
        for i in range(nx):
            x, y = u + ((i + .5 + (.25 if j % 2 else -.25)) / nx - .5) * w + rd.uniform(-.14, .14) * paso, v + ((j + .5) / ny - .5) * h + rd.uniform(-.14, .14) * paso
            if salta and salta(x, y) or rd.random() < .06:
                continue
            n = F.n + F.ux * rd.uniform(-incl, incl) + F.uy * rd.uniform(-incl, incl); clavo(F.o, F(x, y, k), n, L * rd.uniform(.72, 1.15), "hoja" if rd.random() < .14 else "clavo", g=rd.uniform(0, 90))


def cruceta(F, u, v, R, m="cobre", e=.13, k=0., g=45, bul=True):
    """La cruz de Katanga: cuatro brazos que se abren hacia la punta, con el nervio del molde."""
    o = F.o
    for i in range(4):
        w = math.radians(g + 90 * i); d, s = V([math.cos(w), math.sin(w)]), V([-math.sin(w), math.cos(w)])
        f = lambda a, b, z: F(*(V([u, v]) + (d * a + s * b) * R), k + z)
        P = [f(.0, -.17, 0), f(1., -.3, 0), f(1., .3, 0), f(0., .17, 0), f(0., -.13, e), f(.96, -.24, e), f(.96, .24, e), f(0., .13, e), f(0, 0, e * 1.5), f(.93, 0, e * 1.35)]
        o.malla(P, [(4, 5, 9, 8), (8, 9, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 9, 5)], m)
    if bul:
        F.bul([(u + math.cos(math.radians(g + 90 * i)) * R * .74, v + math.sin(math.radians(g + 90 * i)) * R * .74) for i in range(4)], k + e * 1.2, .06)


def cara_b(b, i):
    """`Cara` de la pared i de un Bloque, con sus medidas en .w y .h."""
    j = (i + 1) % b.n; return Cara.entre(b.o, b.b[i % b.n], b.b[j], b.t[j], b.t[i % b.n])


def nkisi(F, u, v, R, k=0.):
    """El vidrio de la figura: ventana redonda con aro de caolín y de cobre, hundida en el blindaje. Detrás va la óptica."""
    F.cil(u, v, R * 1.42, .16, "arena_o", k, 20, .03); o = F.o; o.mover(mat(F.R, F(u, v, k + .16)))
    o.torno((0, 0, 0), [(R * 1.2, 0), (R * 1.18, .05), (R * 1.06, .05), (R * 1.04, 0)], "caolin", "z", 20, tapas=False); o.torno((0, 0, 0), [(R * 1.06, .0), (R * 1.04, .14), (R * .88, .14), (R * .86, .02)], "cobre", "z", 20, tapas=False); o.cil((0, 0, .03), R * .88, .04, "espejo", "z", 20); [o.caja((x * R, 0, .15), (.07, 1.9 * R * math.sqrt(1 - x * x), .07), "arena_o") for x in (-.5, 0, .5)]; o.caja((0, 0, .16), (1.9 * R, .07, .07), "arena_o"); o.volver()


# -- corriente -------------------------------------------------------------------------------------------------------

LA, LB = 3.3, 3.5                                                       # brazos del pantógrafo


def pantografo(o, p):
    """El colector plegado, con la base en p (sobre el techo) y el brazo hacia adelante. Huesos pant_a y pant_b; se levanta con `pose_pant`."""
    p = V(p, dtype=float)
    for x in (-.8, .8):
        for y in (-.5, .5):
            aislador(o, p + V([x, y, 0]), .5, .2, 2)
    o.caja(tuple(p + Z * .55), (2.1, 1.5, .14), "arena_o", b=.03); o.cil(tuple(p + Z * .72), .13, 1.5, "grafito", "x", 8); [o.cil(tuple(p + V([x, -.45, .72])), .13, .9, "acero", "y", 8) for x in (-.35, .35)]
    j, hz = o.partes[-1]["juego"], o.partes[-1]["hueso"]
    o.en("pant_a", "pant_a"); [o.tubo([(s * .55, 0, 0), (s * .22, LA, 0)], .075, "canto", 6) for s in (1, -1)]; o.caja((0, LA * .45, 0), (.7, .1, .08), "canto"); o.cil((0, LA, 0), .12, .7, "grafito", "x", 8)
    o.en("pant_b", "pant_b"); [o.tubo([(s * .2, 0, .02), (s * .85, -LB, .02)], .06, "canto", 6) for s in (1, -1)]; o.caja((0, -LB * .55, .02), (1.0, .08, .07), "canto")
    for y in (-LB - .2, -LB + .22):
        o.tubo([(-1.9, y, -.12), (-1.5, y, .12), (1.5, y, .12), (1.9, y, -.12)], .075, "cobre", 6)
    [o.caja((s * .85, -LB, .08), (.1, .6, .1), "grafito") for s in (1, -1)]
    a = p + Z * .72; o.copias["pant_a"] = [(mat(None, a), igual)]; o.copias["pant_b"] = [(mat(None, a + Y * LA + Z * .16), igual)]; o.en(j, hz)


def huesos_pant(H, p, padre="hull"):
    a = V(p, dtype=float) + Z * .72; H["pant_a"] = (padre, tuple(a)); H["pant_b"] = ("pant_a", tuple(a + Y * LA + Z * .16))


def pose_pant(p, g):
    """g: grados del brazo de abajo; el de arriba acompaña para que la barra quede sobre la base."""
    p["pant_a"] = (rot("x", g), (0, 0, 0)); p["pant_b"] = (rot("x", -1.93 * g), (0, 0, 0))


# -- carga ------------------------------------------------------------------------------------------------------------

def bidones(o, p, n, g=0, eje="x"):
    """Bidones amarillos de aceite: en el Kongo todo viaja ahí adentro."""
    for i in range(n):
        q = V(p, dtype=float) + (X if eje == "x" else Y) * (i - (n - 1) / 2) * .82; o.mover(mat(rot("z", g + (i * 37 % 11 - 5)), q)); o.caja((0, 0, .58), (.7, .95, 1.12), "bidon", b=.12); o.cil((0, .28, 1.2), .13, .16, "grafito", "z", 7); o.tubo([(0, -.38, 1.1), (0, -.3, 1.3), (0, .05, 1.3), (0, .1, 1.12)], .07, "bidon", 5); o.volver()


def saco(o, c, a, b, h, m="saco", g=0.):
    """Bolsa llena, aplastada por su peso."""
    o.mover(mat(rot("z", g) @ np.diag([1., b / a, h / a]), c)); r = a / 2; o.torno((0, 0, r * .8), [(r * .3, -r * .98), (r * .78, -r * .82), (r * .9, -r * .3), (r * .9, r * .35), (r * .74, r * .84), (r * .28, r * .98)], m, "x", 8); o.volver()


def bultos(o, c, w, l, h, semilla=1, n=7):
    """La carga del techo: bolsas y atados, con sogas por encima."""
    rd = random.Random(semilla); c = V(c, dtype=float); nx, ny = max(1, round(w / 1.7)), max(1, round(l / 1.5))
    for k, e in enumerate((1., .72)):                                   # dos camadas; la de arriba, más chica y corrida
        for i in range(nx - k):
            for j in range(ny - k):
                a, b = w / nx, l / ny; saco(o, c + V([(i - (nx - k - 1) / 2) * a, (j - (ny - k - 1) / 2) * b, k * h * .52]), a * 1.1, b * 1.12, h * .62, rd.choice(("saco", "saco", "bulto", "bulto2", "lona", "saco")), rd.uniform(-10, 10))
    for j in range(max(2, int(l / 1.8))):
        y = c[1] - l / 2 + l * (j + .5) / max(2, int(l / 1.8)); o.tubo([(c[0] - w / 2 - .1, y, c[2] - .05), (c[0] - w * .46, y, c[2] + h * .55), (c[0], y + .1, c[2] + h * 1.12), (c[0] + w * .46, y, c[2] + h * .55), (c[0] + w / 2 + .1, y, c[2] - .05)], .04, "negro2", 4)


def lokole(o, p, g=0, L=2.0, r=.42):
    """Tambor de hendidura: por radio se escucha todo; por acá, solo los que saben."""
    o.mover(mat(rot("z", g), p)); o.torno((0, 0, 0), [(r * .7, -L / 2), (r, -L * .38), (r, L * .38), (r * .7, L / 2)], "madera", "x", 12); o.caja((0, 0, r * .96), (L * .62, .12, .1), "hueco"); [o.caja((s * L * .31, 0, r * .96), (.26, .28, .1), "hueco") for s in (1, -1)]; [o.torno((s * L * .42, 0, 0), [(r * 1.0, -.05), (r * 1.0, .05)], "tukula", "x", 12, tapas=False) for s in (1, -1)]; o.volver()


def chukudu(o, M):
    """El monopatín de madera del Kivu, que carga media tonelada cuesta abajo. M: matriz que lo cuelga donde vaya."""
    o.mover(M); o.caja((0, -.3, .75), (.5, 4.2, .24), "madera", b=.04); o.caja((0, 0, 0), (.3, .34, 2.7), "madera", b=.04, r=rot("x", 22), t=(0, 2.05, 1.7)); o.cil((0, 1.62, 2.85), .1, 2.3, "madera", "x", 7)
    for y, r in ((2.6, .62), (-2.3, .5)):
        o.cil((0, y, .55), r, .24, "madera", "x", 14); o.torno((0, y, .55), [(r, -.13), (r + .07, -.13), (r + .07, .13), (r, .13)], "goma", "x", 14, tapas=False); o.cil((0, y, .55), .12, .4, "grafito", "x", 7)
    o.volver()


def casco_minero(o, p, d=Y, e=1.):
    """Lámpara de minero: el reflector redondo con su aro de cobre."""
    d = unir(d); o.mover(mat(base_z(d) * e, p)); o.cil((0, 0, -.12), .3, .34, "arena_o", "z", 12); o.torno((0, 0, .05), [(.3, 0), (.36, .03), (.34, .14), (.27, .1)], "cobre", "z", 14, tapas=False); o.cil((0, 0, .1), .27, .04, "luz", "z", 14); o.volver()
