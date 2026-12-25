"""Bombardero del Liberculto, la Mano Invisible: ala volante furtiva, sin cola, que en el radar no existe. Cada punta se abre en cinco plumas, como la del cóndor, que gastan menos y
gobiernan sin timones: desde abajo son dos manos abiertas. En el lomo lleva el sol de la bandera pintado negro sobre negro. Baja las bombas y el mercado se acomoda solo."""
from lib_aire import *

VISTAS = {"tres_cuartos": ((-34, 50, 26), (0, -1.5, .3), 74), "arriba": ((-12, 22, 60), (0, -1.5, 0), 72), "costado": ((64, 8, 8), (0, -1.5, .4), 80), "atras": ((32, -46, 24), (0, -2, .3), 74), "cerca": ((-22, 46, 6), (0, 0, 0), 84)}
ALA = [(0., 12.0, -8.4, -.2, 3.3), (1.4, 10.6, -8.2, -.16, 3.15), (3.0, 8.2, -7.4, -.08, 2.6), (5.2, 5.2, -6.4, 0, 1.9), (9.0, 1.8, -5.2, .12, 1.15), (13.2, -1.4, -5.6, .4, .72), (14.2, -2.1, -5.9, .5, .62)]
ALA = [tuple(float(np.interp(x, [s[0] for s in ALA], [s[i] for s in ALA])) for i in range(5)) for x in sorted({*np.linspace(0, 14.2, 25).round(3), *(s[0] for s in ALA)})]   # más estaciones: la pintura asienta sin hundirse
DEDOS = [(14.0, -2.35, 21), (14.05, -3.05, 7), (14.0, -3.75, -8), (13.9, -4.45, -23), (13.7, -5.15, -39)]   # raíz x, y del borde de ataque, y para dónde apunta (0 = afuera; + adelante)
LARGO = (5.9, 6.9, 7.2, 6.7, 5.4)
SUBE = (9, 5, 1, -3, -7)
Z0 = .55
BOM = Bombas([(f"{i}{n}", (s * .62, 2.6 - 2.5 * i, -1.35), 30 + 8 * i + (4 if s < 0 else 0)) for i in range(3) for s, n in ((1, "D"), (-1, "I"))], 1.45, 4.4, -4.2, -1.72)


def lomo(x, y, g=0.):
    return en_ala(ALA, min(14.2, abs(x)), y, g) * V([1 if x >= 0 else -1, 1, 1])


def raya(o, P, r=.022, m="negro", n=8):
    """Costura sobre el lomo entre dos puntos (x, y)."""
    a, b = V(P[0], dtype=float), V(P[1], dtype=float); o.tubo([lomo(*(a + (b - a) * i / n), .006) for i in range(n + 1)], r, m, 3)


def celula(o):
    o.en("casco", "hull"); plano(o, ALA, "casco", "casco2", punta=True); o.tubo([(x, a + .01, z) for x, a, b, z, e in ALA[::2]], .07, "casco2", 5)
    # quilla del vientre: bodega y barriga
    o.loft([[V([0, y, z0]), V([w, y, z0]), V([w + .9, y, z1]), V([w + 1.5, y, -.4])] for y, w, z0, z1 in ((9.4, .3, -1.0, -.8), (6.4, 1.2, -1.62, -1.1), (-5.4, 1.3, -1.62, -1.1), (-7.8, .5, -.7, -.5))], "casco2", tapas=False)
    # toma ojival en el lomo y su barquilla
    S = [(y, [(x * k + 3.3 * (1 - k) + dx, z * k + 2.0 * (1 - k) + dz) for x, z in boca_ojival(2.3, .9, 2.75, 3.3)]) for y, k, dx, dz in ((3.2, 1., 0, 0), (1.6, 1.06, 0, .05), (-1.6, .95, -.05, -.25), (-4.6, .6, -.1, -.85), (-6.4, .34, -.1, -1.3))]; conducto(o, S, "casco", "casco2", .1, .9); [o.caja((3.3, 2.8, 1.2 + .4 * k), (1.8, .6, .05), "grafito") for k in range(4)]
    tobera_plana(o, 3.2, -5.6, .72, 2.5, .5, 1.5, "casco2", "grafito")
    # paneles furtivos: costuras en diente de sierra y mandos del borde de fuga
    for x0, x1 in ((5.6, 9.0), (9.3, 13.2)):
        alerones(o, ALA, x0, x1, .76)
    for k in range(5):
        x = 5.0 + 1.7 * k; ya = float(np.interp(x, [s[0] for s in ALA], [s[1] for s in ALA])); raya(o, ((x, ya - .5), (x + .7, ya - 1.6))); raya(o, ((x + .7, ya - 1.6), (x + 1.7, ya - 1.9 + 0)))
    raya(o, ((1.7, 9.2), (1.7, -7.4)), n=16); raya(o, ((4.9, 4.4), (4.9, -6.2)), n=12); raya(o, ((9.15, 1.2), (9.15, -5.0)))
    # el sol, casi negro sobre negro: rayos que salen de la cruz del lomo y se pierden en el ala
    xs = [s[0] for s in ALA]; en = lambda x, i: float(np.interp(x, xs, [s[i] for s in ALA]))
    for k in range(9):
        t, w = math.radians(-72 + 18 * k), math.radians(4.2); P = []
        for r in np.arange(2.3, 13.6, .35):
            x, y = r * math.cos(t), .6 + r * math.sin(t)
            if x < 13. and en(x, 2) + 1.9 < y < en(x, 1) - .5 and not (1.7 < x + abs(r * w * math.sin(t)) and x - abs(r * w * math.sin(t)) < 4.75 and -7.2 < y < 3.9):
                P.append(r)
            elif P:
                break
        if len(P) < 9:
            continue
        for a, b in zip(P, P[1:]):
            q = lambda r, u: lomo(r * math.cos(t + u * w), .6 + r * math.sin(t + u * w), .05); U = np.linspace(-1, 1, 5)
            o.malla([q(r, u) for r in (a, b) for u in U], [(n, 5 + n, 6 + n, 1 + n) for n in range(4)], "sombra")
    # raíz de las plumas: un puño macizo donde calzan las cinco
    P = [(12.9, -1.35), (14.3, -1.95), (14.75, -2.7), (14.85, -3.6), (14.75, -4.5), (14.3, -5.7), (12.9, -5.75)]; solido(o, [[(x, y, .36) for x, y in P], [(x + .08, y, .55) for x, y in P], [(x, y, .76) for x, y in P], [(13.2 + (x - 13.2) * .8, -3.7 + (y + 3.7) * .86, .9) for x, y in P]], "casco2")
    o.tubo([(x + .1, y, .56) for x, y in P[1:-1]], .05, "ambar", 4)


def dedo(o, i):
    """Pluma: hoja larga que se afina, con la quilla marcada. La raíz en el origen, hacia +X."""
    o.en(f"dedo{i}", f"dedo{i}"); L = LARGO[i]; c = .52
    A = [(-.7, c, -c, 0, .3), (L * .35, c * 1.12, -c * 1.05, .03 * L, .26), (L * .7, c * .92, -c * .9, .1 * L, .18), (L * .92, c * .5, -c * .62, .17 * L, .1), (L, .02, -c * .3, .2 * L, .04)]
    plano(o, A, "casco2", "casco2"); o.tubo([(x, a, z) for x, a, b, z, e in A], .035, "ambar", 4); o.tubo([sobre(A, x, .32, .01) for x in np.linspace(-.4, L * .9, 8)], .03, "grafito", 4)
    pano(o, A, L * .7, L * .8, .05, .95, "malva")


def eje(o):
    o.en("medio", "hull")
    # ranura de sensores en cruz sobre la nariz, y la cruz del lomo
    cruz = lambda u, v, g=0.: lomo(-u, 7.4 - v, .02 + g); cruz_sensor(o, lambda u, v, g=0.: cruz(u, v, g), 3.4, w=.1, neon=False)
    zt = max(lomo(0, .6 + d)[2] for d in (-1.6, 0, 1.6)) + .06; o.torno((0, .6, 0), [(1.78, zt - .75), (1.7, zt - .06), (1.6, zt), (.01, zt)], "casco2", "z", 32, tapas=False); emblema(o, lambda x, y, g=0.: V([x, .6 + y, zt + .02 + g]), 1.45, disco=False); o.torno((0, .6, 0), [(1.7, zt - .09), (1.75, zt - .05), (1.68, zt - .01)], "ambar", "z", 32, tapas=False)
    # punta y panza
    o.torno((0, 5.6, -1.6), [(.02, -.5), (.4, -.42), (.62, -.18), (.66, .1)], "vidrio", "z", 12, tapas=False); o.caja((0, -6.4, -1.0), (.8, 1.6, .24), "antena", b=.05)
    for s in (1, -1):
        o.caja((s * 14.45, -2.0, .72), (.3, .3, .14), "neon", b=.04)


def letras(o):
    """Los rótulos van en juego propio, sin espejar: se leen de los dos lados."""
    o.en("letras", "hull")
    leyenda(o, lambda u, v, g=0.: lomo(u, -5.0 + v, .03 + g), "§7", .9)
    leyenda(o, lambda u, v, g=0.: lomo(8.9 + u, -2.9 + v + .02 * u, .1 + g), "PROPIEDAD PRIVADA", .5); no_pisar(o, lambda u, v, g=0.: lomo(-8.6 + u, -3.2 + v, .1 + g), .42)


def construir():
    o = Obra(); celula(o); eje(o); letras(o)
    for i, (x, y, g) in enumerate(DEDOS):
        dedo(o, i); M = mat(rot("z", g) @ rot("y", -SUBE[i]), (x, y, Z0 + .04 * i)); o.copias[f"dedo{i}"] = [(M, suf("D")), (ESX @ M, suf("I"))]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; bomba(o, 2.3, .34, "casco2", "ambar"); BOM.colocar(o, "casco2")
    o.copias["letras"] = [(np.eye(4), igual)]
    return o


ESCAPES = ()
DISPAROS = ()


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for i, (x, y, g) in enumerate(DEDOS):
        for n, s in (("D", 1), ("I", -1)):
            H[f"dedo{i}_{n}"] = ("hull", (s * x, y, Z0))
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.1); s = math.sin
    for i in range(5):
        for n, k in (("D", 1), ("I", -1)):
            b = {"idle": 3.2, "move": 2.4, "attack": 3.6}[a] * (s(w - .55 * i) - s(-.55 * i) * 0) + {"idle": 0, "move": 1.5, "attack": 0}[a] * s(2 * w + i); v = 2.2 * s(w + .8 * k) * (i - 2) * .5
            p[f"dedo{i}_{n}"] = (rot("y", -k * b) @ rot("z", k * v), (0, 0, 0))
    BOM.pose(p, a, f)
    return p
