"""Arma especial y dron de la Federación de los Pueblos Africanos (APF).

Nyati: lanzador de dos tubos curvos como los cuernos del búfalo cafre; nacen del testuz, bajan, se abren y levantan las puntas, y en el medio va la
cabeza de bronce con los ojos que guían los misiles. Ndege: el avioncito de taller de aldea, de bambú, plástico color madera y remiendos, con la
hélice empujando entre los dos timones.
"""
import math
import numpy as np
from base import V, mat, rot
from especial import Mesa, ESC  # noqa: F401
from asc_automata import piel, cascara, tor, cerrar, lente
from armas import prisma, guardamonte, gatillo, en_piel
from armas_apf import MATS as M0
from apf_federados import kente, acacia, paneles, cuentas
from efe_infantes import suave
from nas_yanakuna import torno, en_plano, disco, lienzo
from especial_nas import mango, cordel, asa, remaches

pinta = lambda c, r=.42, **k: dict(dict(c=c, r=r, me=.08, g=.55, s=.75, ba=0., fi=(170, 160, 140)), **k)
MATS = {k: dict(v) for k, v in M0.items()}
MATS.update({
    "cuerno": dict(c=(60, 52, 46), c2=(92, 78, 62), cm=.22, cu=.45, cb=.3, r=.4, me=.02, g=.55, s=.8, ba=0., fi=(168, 146, 114)), "cuerno2": dict(c=(36, 32, 29), c2=(54, 47, 41), cm=.3, cu=.5, cb=.3, r=.5, me=.02, g=.45, s=.9, ba=0., fi=(128, 110, 88)),
    "tierra": pinta((146, 62, 40), .5, c2=(124, 50, 33), cm=.5, cu=.5, cb=.2, g=.8, s=.9, me=.2, pan=2., pl=.25, fi=(158, 148, 132)), "p_oro": pinta((218, 152, 36)), "p_verde": pinta((38, 104, 60)), "p_rojo": pinta((172, 40, 28)), "p_negro": pinta((26, 24, 23), fi=(110, 104, 94)),
    "bambu": dict(c=(190, 148, 82), c2=(162, 122, 62), cm=.3, cu=.5, cb=.3, r=.5, me=0., g=.4, s=.95, ba=0., fi=(226, 196, 136)), "nudo": dict(c=(126, 90, 46), r=.6, me=0., g=.3, s=.9, ba=0., fi=(196, 158, 100)),
    "ala": dict(c=(176, 128, 78), c2=(150, 106, 62), cm=.18, cu=.5, cb=.12, r=.56, me=0., g=.4, s=.9, ba=0., pan=2.4, pl=.15, fi=(214, 176, 126)), "blanca": dict(c=(214, 206, 186), c2=(194, 186, 166), cm=.4, cu=.5, cb=.25, r=.52, me=0., g=.5, s=1., ba=0., pan=2., pl=.22, fi=(140, 132, 116)),
    "remiendo": dict(c=(150, 142, 122), c2=(132, 124, 106), cm=.6, cu=.5, cb=.2, r=.62, me=.1, g=.5, s=.9, ba=0., fi=(196, 188, 168)),
})


# -- los cuernos: superficies barridas a lo largo de una curva ----------------------------------------------------
RECTA = [(.088 - .1263 * (y - .3), y, .1 + .3053 * (y - .3)) for y in (.3, .35, .4, .45, .5, .58)]          # la punta es un caño derecho: el misil entra entero y sin torcerse
EJE = V(suave([(.05, -.3, .086), (.05, -.2, .087), (.05, -.1, .0855), (.0605, 0, .0785), (.08, .1, .0705), (.091, .2, .0755), (.0925, .25, .0855), *RECTA], 12))


def eje(y): return V([np.interp(y, EJE[:, 1], EJE[:, k]) for k in range(3)])
def marcha(y): t = eje(y + .012) - eje(y - .012); return t / np.linalg.norm(t)


def en_cuerno(s, y, g, r):
    """Punto a r del eje del cuerno s (1 derecho, -1 izquierdo): g = 0 hacia afuera, 90 arriba."""
    c, t = eje(y), marcha(y); a = np.cross(t, (0, 0, 1.)); a /= np.linalg.norm(a); b = np.cross(a, t); w = math.radians(g); p = c + r * (math.cos(w) * a + math.sin(w) * b); return p * V([s, 1, 1])


def barrido(o, s, L, m, n=18, tapas=False, fase=.5):
    """Tubo de radio variable sobre el cuerno: L = [(y, radio)]; si el perfil vuelve para atrás, esa parte es el interior."""
    v = [en_cuerno(s, y, 360 * (i + fase) / n, r) for y, r in L for i in range(n)]; K = len(L); f = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n)[::s] for k in range(K - 1) for i in range(n)]
    if tapas: f += [tuple(range(n))[::s], tuple((K - 1) * n + i for i in range(n))[::-s]]
    o.malla(v, f, m)


def tapon(o, s, y, r, m, frente=1, n=16): q = [en_cuerno(s, y, 360 * (i + .5) / n, r) for i in range(n)]; o.malla(q[::-s * frente], [tuple(range(n))], m)


def cuerno(o, s):
    """De la cola a la boca una sola piel de 16 lados: cada tramo empieza en el aro donde termina el anterior, así de lejos no se abre."""
    n = 16; P = [(-.2, .022)]; tapon(o, s, -.201, .0235, "negro", -1)
    def sigue(L, m): nonlocal P; barrido(o, s, P + L, m, n); P = L[-1:]
    sigue([(-.2365, .0345), (-.2355, .0378), (-.213, .0292), (-.2045, .0318), (-.2022, .0353), (-.1972, .0353), (-.195, .031)], "bronce"); sigue([(-.1555, .031)], "tierra"); sigue([(-.151, .0348), (-.1465, .0312)], "cuero"); sigue([(-.142, .0345), (-.1375, .031)], "correa"); sigue([(-.084, .031)], "tierra"); sigue([(-.08, .0385)], "cuerno")
    for i in range(7): t = i / 9; y = -.066 + .36 * t ** 1.12; g = .0405 - .0098 * t; sigue([(y, g - .0006)], "cuerno"); sigue([(y + .0055, g + .0042 * (1 - .8 * t))], "cuerno2")          # anillos de crecimiento: el escalón mira al que tira y se va borrando hacia la punta
    sigue([(.24, .0317), (.278, .031), (.3085, .0302)], "cuerno"); sigue([(.3108, .0343), (.3155, .0343), (.318, .0298)], "bronce"); sigue([(.368, .0298)], "p_oro"); sigue([(.3705, .0343), (.375, .0343), (.3775, .03)], "bronce"); kente(o, lambda u, v, d: en_cuerno(s, .3192 + .0476 * v, s * (90 - 360 * u), .0301 + d), 10, .0004, .0003)
    for b, m in ((.394, "tierra"), (.4055, "p_verde"), (.417, "p_oro"), (.4285, "p_rojo"), (.446, "tierra")): sigue([(b, .03)], m)
    sigue([(.4495, .0335), (.462, .0335), (.467, .0318), (.49, .036), (.4935, .0352), (.4935, .0272), (.487, .0259)], "bronce"); sigue([(.41, .0255)], "negro"); tapon(o, s, .414, .0262, "negro"); [o.bulon(en_cuerno(s, .456, g, .0333), en_cuerno(s, .456, g, .05) - en_cuerno(s, .456, g, .03), "acero", .003, .0016) for g in range(18, 360, 72)]
    a = en_cuerno(s, .3132, 268, .0343); tor(o, a - V([0, 0, .0052]), .0058, .0013, "oro", "x", 8, 3); cuentas(o, [a - V([0, 0, .0148 + i * .0072]) for i in range(2)], .004, ("k_rojo", "turq"))                # las cuentas cuelgan del aro de adelante, lejos de las manos


# -- Nyati ----------------------------------------------------------------------------------------------------------
TESTA = [(.02, 0, .092, .044, .036), (.07, 0, .089, .0455, .0385), (.125, 0, .0855, .0435, .037), (.18, 0, .0825, .0385, .033), (.24, 0, .0815, .0365, .031), (.282, 0, .082, .044, .0325), (.32, 0, .081, .0465, .0315), (.339, 0, .08, .0385, .0255)]


def cabeza(o):
    """La cabeza de bronce entre los dos tubos."""
    S = lambda y0, y1, d, n=4: [(y, 0, *(float(np.interp(y, [c[0] for c in TESTA], [c[k] for c in TESTA])) + (d if k > 2 else 0) for k in (2, 3, 4))) for y in np.linspace(y0, y1, n)]
    piel(o, TESTA, "bronce", 18, 2.5, "y"); cascara(o, S(.04, .118, 0, 4), "gris", 38, 142, .004, 7, 2.5, "y", .0016); cascara(o, S(.128, .262, 0, 5), "madera", 58, 122, .0034, 5, 2.5, "y", .0014)            # testuz de chapa, caballete de madera
    F = lambda u, v, d: (lambda y, g: (lambda c, w: V([(c[3] + .0036 + d) * math.copysign(abs(math.cos(w)) ** .8, math.cos(w)), y, c[2] + (c[4] + .0036 + d) * abs(math.sin(w)) ** .8]))(S(y, y, 0, 1)[0], math.radians(g)))(.134 + .122 * u, 68 + 44 * v); kente(o, F, 6, .0003, .0003, True)
    cascara(o, S(.268, .284, 0, 2), "cuero", 0, 359.9, .0026, 16, 2.5, "y", .001); acacia(o, disco((0, .078, .1307), (1, 0, 0), (0, 1, -.085), .0165), .0002, .0003)
    for s in (1, -1):
        o.mover(mat(rot("z", -s * 38) @ rot("x", 8), (s * .036, .15, .088))); torno(o, (0, 0, 0), [(.018, -.012), (.018, .006), (.0142, .0092), (.013, .006)], "bronce", "y", 12); torno(o, (0, 0, 0), [(.0132, .006), (.0085, .0108), (.0005, .0122)], "luz", "y", 10)                    # los ojos que guían, con su párpado
        cascara(o, [(-.012, 0, 0, .0182, .0182), (.0145, 0, .001, .0192, .0192)], "gris", 22, 158, .0032, 7, 2., "y", .001); o.volver()
        o.mover(mat(rot("z", -s * 34), (s * .0225, .3335, .0855))); torno(o, (0, 0, 0), [(.0125, -.006), (.0125, .004), (.009, .0058), (.0076, .0012)], "bronce", "y", 10); o.cil((0, .0012, 0), .008, .001, "negro", "y", 10); o.volver()                                                         # ollares
        # orejas de cuero, cortas y pegadas por debajo del cuerno
        c = V([s * .033, .068, .053]); d = V([s * .05, -.022, -.026]); e = V([.0, .024, -.009]); n = np.cross(d, e); n /= np.linalg.norm(n); P = [(0, .5), (.35, 1.), (.7, .8), (1, .12)]; v = [c + d * t + e * w * k + n * h * (.006 if t < 1 else .002) - n * .006 * t for t, w in P for k, h in ((-1, 0), (0, .7), (1, 0), (0, -.5))]
        cerrar(o, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(3) for j in range(4)] + [(3, 2, 1, 0), (12, 13, 14, 15)], "cuero")


def arma(T):
    o = T.en("arma", "cuerpo"); mango(o, "madera", "bronce", "grafito"); cordel(o, .102, .03, "correa", 3); guardamonte(o, -.014, .026, .032, .005, "acero"); o.mover(mat(None, (0, .004, .0405))); gatillo(o, "acero"); o.volver(); asa(o, "madera", "bronce")
    prisma(o, [(-.066, .062), (-.06, .036), (-.03, .031), (.034, .0275), (.05, .033), (.18, .034), (.19, .0285), (.23, .0285), (.242, .05), (.2, .062)], .036, "grafito", .003); prisma(o, [(-.2, .062), (-.06, .058), (-.05, .1), (-.2, .104)], .042, "gris", .004); remaches(o, [(-.046, .044), (.075, .043), (.165, .043), (.222, .038)], .018, "acero")
    for s in (1, -1): cuerno(o, s)
    # el testuz: las dos bases que se juntan en el medio, y el yugo de cuero cosido que las ata bajo la mira
    def yugo(u, v, d): x = (u - .5) * .066; q = lambda k: float(np.interp(abs(x), (.0015, .008, .024, .042), ((.05, .056, .062, .0635), (.03, .0345, .038, .0405), (.098, .1, .099, .093))[k])); w = math.radians(12 + 156 * v); return V([x, -.012 + (q(0) + .0014 + d) * math.copysign(abs(math.cos(w)) ** .87, math.cos(w)), q(2) + (q(1) + .0014 + d) * math.sin(w) ** .87])
    H = lienzo(o, yugo, "cuero", 4, 8, .0024); [o.tubo([H(u, k / 8, .0002) for k in range(9)], .0017, "mimbre", 3) for u in (.07, .93)]; kente(o, lambda u, v, d: H(.24 + .52 * v, .67 + .3 * u, d + .0004), 4, .0003, .0003)
    for s in (1, -1): piel(o, [(s * x, y, z, a, b) for x, y, z, a, b in ((.0015, -.012, .098, .05, .03), (.008, -.012, .1, .056, .0345), (.024, -.012, .099, .062, .038), (.042, -.012, .093, .0635, .0405), (.062, -.011, .086, .06, .04), (.08, -.008, .08, .046, .032))][::s], "cuerno", 14, 2.3, "x"); [o.tubo([(s * x, -.012 + math.cos(a) * (h + .0004), z + math.sin(a) * (k + .0004)) for a in np.linspace(.1, math.pi - .1, 7)], .0024, "cuerno2", 3) for x, z, h, k in ((.016, .0995, .059, .0363), (.033, .0962, .0628, .0393), (.052, .0896, .0618, .0403))]
    cabeza(o); mira(o)
    # cola: panel solar sobre los dos tubos, culatín y la correa
    o.caja((0, -.146, .1225), (.094, .066, .007), "bronce", b=.002); paneles(o, en_plano((0, -.146, .1263), (1, 0, 0), (0, 1, 0), .087, .059), 4, 2)
    piel(o, [(-.206, 0, .046, .05, .012), (-.2, 0, .045, .062, .0155), (-.122, 0, .045, .062, .0155), (-.114, 0, .047, .05, .012)], "cuero", 16, 3.2, "y"); [o.tubo([(s * .0625, -.198, .0455), (s * .0625, -.124, .0455)], .0016, "mimbre", 3) for s in (1, -1)]; [o.tubo([(x, y, .0296) for y in (-.198, -.124)], .0015, "correa", 4) for x in (-.03, .03)]        # almohadilla para el hombro
    prisma(o, [(-.214, .066), (-.198, .062), (-.198, .108), (-.214, .104)], .03, "bronce", .003); acacia(o, disco((0, -.2142, .085), (1, 0, 0), (0, 0, 1), .0125), .0002, .0003)
    for y in (-.185, -.106): cascara(o, [(y - .006, 0, .0868, .083, .0335), (y + .006, 0, .0868, .083, .0335)], "gris", 0, 359.9, .0028, 12, 3.4, "y", .0012); remaches(o, [(y, .086)], .0855, "acero", .0036, .002)            # abrazaderas de los dos tubos
    parche(o)


def mira(o):
    """La caja que sigue el tiro: lente ámbar adelante, ocular atrás, y la visera."""
    o.mover(mat(None, (0, 0, .021)))
    prisma(o, [(-.052, .128), (.03, .128), (.034, .134), (.034, .154), (.026, .158), (-.046, .158), (-.052, .152)], .034, "tierra", .0035); prisma(o, [(-.054, .095), (.026, .095), (.016, .13), (-.044, .13)], .024, "grafito", .002)
    [o.caja((0, y, .1435), (.0352, .0055, .0302), m) for y, m in ((-.026, "p_verde"), (-.0195, "p_oro"), (-.013, "p_rojo"))]; torno(o, (0, .034, .1435), [(.0135, -.002), (.0135, .007), (.0112, .008), (.0105, .002)], "bronce", "y", 18); torno(o, (0, .034, .1435), [(.0106, .002), (.0065, .0048), (.0005, .0058)], "ambar", "y", 16)
    o.caja((0, -.0535, .1435), (.0285, .004, .0225), "goma", b=.002); y = -.0558; r = lambda x0, x1, z0, z1, m="luz", d=.0003, k=0.: o.malla([(x0, y - d, .1435 + z0), (x1, y - d, .1435 + z0), (x1 + k, y - d, .1435 + z1), (x0 + k, y - d, .1435 + z1)], [(0, 1, 2, 3)], m); r(-.0112, .0112, -.0083, .0083, "vidrio", 0.)
    # en la pantalla, el blanco y no una cruz: la silueta del tanque entre sus esquinas y las dos barras de los misiles cargados
    for q in ((-.0042, .0042, -.0026, -.0006), (-.0034, .0034, -.0002, .001), (-.0016, .002, .0014, .003), (.0024, .0056, .002, .0026)): r(*q)
    [r(*sorted((a * .0082, a * .0055)), b * .0048 - .0002 + .0004 * (b < 0), b * .0048 + .0002 + .0004 * (b < 0)) or r(*sorted((a * .0082, a * .0077)), *sorted((b * .0048, b * .0026))) for a in (1, -1) for b in (1, -1)]; [r(-.0082 + .0088 * i, -.0006 + .0088 * i, -.0071, -.0061) for i in (0, 1)]
    o.volver()


def parche(o):
    """La chapa soldada de una reparación vieja, en el tubo izquierdo."""
    F = lambda u, v, d: en_cuerno(-1, -.193 + .052 * u, 152 - 74 * v, .0313 + d); H = lienzo(o, F, "acero", 3, 5, .003); [o.bulon(H(u, v, .0), H(u, v, .01) - H(u, v, 0), "bronce", .003, .0018) for u in (.12, .88) for v in (.12, .88)]


def misil(o):
    """Misil a rayas; el origen está en el centro y sale para +Y."""
    r = .0188; B = [(-.15, "grafito"), (-.104, "p_verde"), (-.08, "p_oro"), (-.056, "p_verde"), (-.032, "p_oro"), (.03, "p_verde"), (.054, "p_rojo"), (.08, None)]
    for (a, m), (b, _) in zip(B, B[1:]): o.torno((0, 0, 0), [(r, a), (r, b)], m, "y", 12, tapas=False)
    torno(o, (0, 0, 0), [(.0125, -.144), (.0165, -.16), (.0188, -.158), (.0188, -.15)][::-1], "acero", "y", 12); o.cil((0, -.145, 0), .0135, .001, "negro", "y", 12); o.torno((0, 0, 0), [(.0189, .078), (.0201, .081), (.0189, .088)], "bronce", "y", 12, tapas=False); o.torno((0, 0, 0), [(.0187, .087), (.0172, .11), (.0132, .13), (.0092, .145)], "p_oro", "y", 12, tapas=False); o.torno((0, 0, 0), [(.0093, .145), (.0066, .154), (.0004, .16)], "luz", "y", 12, tapas=False)
    for g in range(45, 405, 90): o.mover(mat(rot("y", g))); o.caja((0, -.13, .0205), (.0022, .036, .0072), "acero", afina=(.6, .7)); o.caja((0, .043, .0203), (.002, .02, .006), "acero", afina=(.6, .5)); o.volver()          # aletas plegadas: caben en el tubo


# -- Ndege ----------------------------------------------------------------------------------------------------------
PERFIL = [(.5, .0), (.47, .035), (.38, .072), (.2, .096), (-.05, .09), (-.3, .05), (-.5, .006), (-.5, -.004), (-.25, .004), (.05, -.008), (.32, -.022), (.46, -.02)]      # corte del ala, de la punta de ataque y por arriba
CASCO = [(-.125, 0, .0, .024, .028), (-.112, 0, .0, .032, .037), (0, 0, -.004, .0385, .046), (.1, 0, -.006, .0385, .045), (.165, 0, -.01, .034, .039), (.205, 0, -.014, .026, .029)]


COMBA = (0, .09, .145, .255, .284, .32, .356, .38, .4)                       # dónde quiebra el ala; entre medio es chapa derecha, y todo lo que se le apoya sale de acá
def comba(x): return float(np.interp(abs(x), COMBA, [.046 + .034 * (a / .4) ** 1.6 for a in COMBA]))


def costado(x, d=0., cuerda=None):
    """El corte del ala a la altura x: apenas en V y con la punta recogida."""
    a = abs(x); c = cuerda or (.158 if a < .36 else .158 - .052 * ((a - .36) / .04) ** 2); z = comba(a); return [V([x, .042 + p * c + math.copysign(d, p) * (abs(p) > .4), z + q * c * 1.12 + (d if q > 0 or i < 7 else -d)]) for i, (p, q) in enumerate(PERFIL)]


def tramo(o, x0, x1, m, d=0., punta=False, corte=costado):
    """Un tramo del ala, abierto en las costuras y cerrado en la punta."""
    A, B = corte(min(x0, x1), d), corte(max(x0, x1), d); n = len(A); o.malla(A + B, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
    if punta: o.malla(B if x1 > x0 else A, [tuple(range(n))[:: 1 if x1 > x0 else -1]], m)


def sobre(x, y, d=0.):
    """Punto de la cara de arriba del ala."""
    P = costado(x)[:7][::-1]; return V([x, y, np.interp(y, [p[1] for p in P], [p[2] for p in P]) + d])


def costilla(o, x, arriba, m="bambu", w=.0021):
    """Varilla pegada a una sola cara del ala: sigue la chapa, no la atraviesa."""
    k = slice(1, 7) if arriba else slice(7, 12); e = V([0, 0, .0009 if arriba else -.0009]); A, B = ([p + e for p in costado(x + q)[k]] for q in (-w, w)); n = len(A); o.malla(A + B, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m)


def cana(o, a, b, r=.0085, nudos=3, n=8, m="bambu"):
    """Caña de bambú con sus nudos."""
    a, b = V(a, float), V(b, float); o.tubo([a, b], r, m, n); d = (b - a) / np.linalg.norm(b - a)
    for i in range(nudos): p = a + (b - a) * (i + .7) / (nudos + .4); v = p - d * .0022; w = p + d * .0022; o.tubo([v, w], r * 1.22, "nudo", n)


def dron(T):
    o = T.en("dron", "cuerpo"); F = lambda y, g, d=0.: V(en_piel(CASCO, y, g, d, 3.6))
    piel(o, CASCO, "blanca", 20, 3.6, "y"); piel(o, [(.205, 0, -.014, .026, .029, 3.6), (.222, 0, -.0165, .0192, .0208, 2.7), (.238, 0, -.02, .0095, .01, 2.3), (.243, 0, -.021, .004, .0045, 2.)], "p_oro", 20, 2.6, "y"); cascara(o, [(.196, 0, -.0133, .028, .0312), (.206, 0, -.0142, .0258, .0288)], "p_negro", 0, 359.9, .0012, 18, 3.4, "y", .0004)
    for s in (1, -1):                                                        # ojos de pájaro pintados, sol y acacia, remiendos
        g = lambda a: a if s > 0 else 180 - a; A = np.linspace(-60, 60, 61)
        def q(R, y0, z0, k): L = [(y0 + R * math.cos(w), z0 + R * math.sin(w)) for w in np.linspace(0, 2 * math.pi, 15)[:-1]]; return [F(y, g(float(np.interp(z, [F(y, a)[2] for a in A], A))), k) for y, z in L]
        for R, k, m, e in ((.0125, .0008, "p_negro", 0), (.0098, .0013, "blanco", 0), (.0056, .0018, "p_negro", .0025)): o.malla(q(R, .173 + e, .002 + e * .4, k)[::s], [tuple(range(14))], m)
        acacia(o, disco((s * .0392, -.0285, -.006), (0, s, 0), (0, 0, 1), .0205), .0002, .0004)
        for y0, y1, a0, a1, m in ((.075, .125, -24, 16, "remiendo"), (-.095, -.055, -8, 34, "tierra")) if s > 0 else ((.06, .115, -4, 30, "turq"), (-.1, -.06, -34, 6, "remiendo")):
            H = lienzo(o, lambda u, v, d: F(y0 + (y1 - y0) * u, g(a0 + (a1 - a0) * v), d + .0008), m, 1, 3, .0016)
            for u, v, du, dv in [(t, k, .0, .12) for t in (.2, .5, .8) for k in (0., 1.)] + [(k, t, .1, .0) for t in (.3, .7) for k in (0., 1.)]: a, b = H(u - du, v - dv, .0004), H(u + du, v + dv, .0004); o.tubo([a, b], .0011, "k_negro", 3)
    # ala: bambú, plástico color madera y las franjas de las puntas
    for s in (1, -1):
        for a, b, m in ((0, .09, "ala"), (.09, .145, "ala"), (.145, .255, "ala"), (.255, .284, "p_negro"), (.284, .32, "p_oro"), (.32, .356, "p_rojo"), (.356, .38, "p_negro"), (.38, .4, "p_oro")): tramo(o, s * a, s * b, m, punta=b == .4)
        [costilla(o, s * x, 0) for x in (.094, .147, .2475)]; [costilla(o, s * x, 1) for x in (.1, .1375, .175, .2125, .25)]
        tramo(o, s * .044, s * .074, "tela", .0022); kente(o, lambda u, v, d: sobre(s * .059 + .0115 * (2 * v - 1), .112 - .14 * u, .0026 + d), 6, .0002, .0003)                                              # correas tejidas que atan el ala
        c = costado(s * .197)[9]; acacia(o, disco((s * .197, .044, float(c[2]) - .0013), (-1, 0, -s * .0894), (0, 1, -.046), .045), .0002, .0005)                                              # el sol y la acacia bajo el ala, entre costillas
        cana(o, (s * .036, .075, -.034), (s * .122, .07, .0475), .0048, 1, 6); cana(o, (s * .036, .0, -.036), (s * .1185, .004, .04), .0048, 1, 6)                                            # tornapuntas: una a la costilla, la otra al herraje del larguero de cola
        for a in (0, .129): cana(o, (s * a, .1205, comba(a) + .0005), (s * (a + .127), .1205, comba(a + .127) + .0005), .0072, 1, 8)                                                           # larguero de ataque
        # largueros de cola, timones y patines
        cana(o, (s * .128, .02, .048), (s * .128, -.335, .044), .0085, 4, 8); o.caja((s * .128, .0, .046), (.024, .05, .02), "grafito", b=.003); timon(o, s)
        o.tubo([(s * .027, .088, -.04), (s * .042, .114, -.07), (s * .0452, .1165, -.0785), (s * .0465, .108, -.0848), (s * .0465, -.052, -.0848), (s * .0452, -.0605, -.0785), (s * .042, -.058, -.07), (s * .027, -.03, -.04)], .0058, "bambu", 6); [o.tubo([(s * .0465, y - .0025, -.0853), (s * .0465, y + .0025, -.0853)], .0072, "nudo", 6) for y in (.03,)]; o.caja((s * .027, .088, -.043), (.014, .016, .006), "acero", b=.0015); o.caja((s * .027, -.03, -.043), (.014, .016, .006), "acero", b=.0015)                # patín: una sola caña doblada al vapor, de la panza a la panza
    tramo(o, -.128, .128, "ala", corte=lambda x, d: [V([x, -.302 + p * .07, .046 + q * .075]) for p, q in PERFIL]); [tramo(o, x - .012, x + .012, "p_rojo", corte=lambda x, d: [V([x, -.302 + p * .073, .046 + (q + (.012 if i < 7 else -.012)) * .075]) for i, (p, q) in enumerate(PERFIL)]) for x in (-.05, .05)]
    # lomo: panel solar y antena; panza: la luz ámbar
    o.caja((0, .046, .066), (.066, .102, .006), "bronce", b=.0016); paneles(o, en_plano((0, .046, .0693), (1, 0, 0), (0, 1, 0), .06, .095), 3, 4); o.tubo([(.014, -.06, .03), (.014, -.075, .125)], .0016, "acero", 5); o.torno((.014, -.0752, .126), [(.0005, -.004), (.004, 0), (.0005, .004)], "p_rojo", "z", 8, tapas=False)
    torno(o, (0, .035, -.05), [(.0205, .006), (.0215, -.002), (.018, -.0045), (.0165, -.002)], "bronce", "z", 18); torno(o, (0, .035, -.05), [(.0168, -.002), (.0125, -.0085), (.0005, -.0115)], "luz", "z", 16); prisma(o, [(-.09, -.042), (-.02, -.049), (-.02, -.053), (-.085, -.047)], .034, "tierra", .0015); [o.caja((0, -.075 + .013 * i, -.0485 - .0009 * i), (.026, .005, .004), "negro") for i in range(4)]
    # horquilla de la cámara: aro bajo el morro y dos brazos con los pernos del eje
    o.torno((0, .142, -.047), [(.0135, -.0045), (.0225, -.0045), (.0255, -.0025), (.0255, .004)], "bronce", "z", 14, tapas=False)
    for s in (1, -1): o.caja((s * .0232, .142, -.0615), (.0032, .0135, .025), "bronce", b=.001); o.cil((s * .0232, .142, -.068), .0052, .006, "acero", "x", 8)
    motor(o); helice(T.en("dron", "helice")); ojo(T.en("dron", "ojo"))


def timon(o, s):
    """Timón de cola, con las franjas."""
    x = s * .128; prisma(o, [(-.258, .046), (-.338, .046), (-.35, .058), (-.348, .098), (-.281, .098)], .0085, "ala", .0022, x)
    for z0, z1, y0, y1, m in ((.098, .11, -.281, -.289, "p_negro"), (.11, .124, -.289, -.299, "p_oro"), (.124, .14, -.299, -.314, "p_rojo")): prisma(o, [(-.348, z0), (-.346 if z1 < .13 else -.34, z1), (y1, z1), (y0, z0)], .0085, m, .0012, x)
    prisma(o, [(-.285, .042), (-.33, .042), (-.325, .016), (-.305, .012)], .007, "ala", .0018, x); o.tubo([(x + s * .004, -.255, .06), (s * .036, -.03, .02)], .0009, "acero", 3)


def motor(o):
    """El motorcito empujador: cárter, cilindro con aletas y el escape."""
    piel(o, [(-.158, 0, .004, .0195, .0195, 2.), (-.155, 0, .004, .0215, .0215, 2.), (-.1425, 0, .004, .0215, .0215, 2.), (-.1405, 0, .0035, .026, .0262, 2.2), (-.131, 0, .002, .0262, .0275, 2.6), (-.125, 0, 0, .024, .028)], "grafito", 20, 3.6, "y"); o.cil((0, -.166, .004), .006, .02, "acero", "y", 8)
    torno(o, (0, -.138, .004), [(.0135, .02), (.0135, .028), (.0185, .029), (.0185, .032), (.0135, .033), (.0135, .037), (.0185, .038), (.0185, .041), (.0135, .042), (.0135, .046), (.0165, .047), (.0165, .053), (.0005, .055)], "gris", "z", 12); o.cil((0, -.138, .061), .004, .01, "acero", "z", 6)
    o.tubo(suave([(.014, -.138, .036), (.034, -.1355, .0365), (.047, -.1385, .03), (.0555, -.1475, .019)], 2), .0052, "bronce", 6)          # el escape dobla para afuera y corta antes del disco de la hélice
    [o.tubo([(s * .021, -.118, -.018), (s * .017, -.148, -.012)], .0034, "acero", 5) for s in (1, -1)]


def helice(o):
    """Hélice de madera de dos palas con las puntas pintadas: gira en Y."""
    o.torno((0, 0, 0), [(.0005, -.02), (.0085, -.013), (.013, -.002), (.013, .006), (.0005, .0065)], "p_rojo", "y", 14, tapas=False)
    C = [(.004, .008, .0052, 50), (.024, .0125, .0042, 38), (.05, .014, .003, 26), (.076, .0125, .0022, 19), (.094, .009, .0016, 15), (.102, .004, .0012, 14)]          # radio, media cuerda, medio grosor, paso
    def corte(k, s): R, c, e, g = C[k]; w = math.radians(g); u, n = V([s * math.cos(w), math.sin(w), 0]), V([-s * math.sin(w), math.cos(w), 0]); u, n = V([u[0], u[1], 0]), V([n[0], n[1], 0]); return [V([0, 0, s * R]) + u * c * a + n * e * b for a, b in ((-1, 0), (-.3, 1), (.5, .8), (1, 0), (.4, -.8), (-.4, -.8))]
    for s in (1, -1):
        for K, m in (((0, 1, 2, 3), "madera"), ((3, 4, 5), "p_oro")): v = [p for k in K for p in corte(k, s)]; h = len(K); cerrar(o, v, [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(h - 1) for j in range(6)] + [tuple(range(5, -1, -1)), tuple((h - 1) * 6 + j for j in range(6))], m)


def ojo(o):
    """La cámara colgada bajo el morro: origen en el centro de la bola."""
    o.torno((0, 0, 0), [(.0005, -.0205), (.0125, -.0165), (.0195, -.006), (.0195, .006), (.0125, .0165), (.0005, .0205)], "grafito", "x", 12, tapas=False); lente(o, (0, .0197, 0), .0095, .008, "bronce", "luz")


def construir():
    T = Mesa(); arma(T); misil(T.en("arma", "misil")); dron(T); return T.o
