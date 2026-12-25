"""El Fumigador, apoyo cercano de la República Última: un biplano de fumigar, el mismo que curaba el trigo, con la tolva cambiada por condensadores. El barral que tiraba veneno ahora
lleva electrodos sobre aisladores y lo que cae sobre el campo es corriente. Vuela lento, a la altura de los alambres, y aterriza en cualquier camino. Sobre el ala alta va la bobina."""
from rep_aire import *

VISTAS = {"tres_cuartos": ((-27, 40, 19), (0, -1, 1), 74), "arriba": ((-14, 24, 48), (0, -1, 0), 74), "costado": ((52, 6, 7), (0, -1, 1), 80), "atras": ((26, -38, 17), (0, -2, 1), 74), "cerca": ((-16, 34, 3), (0, 0, 0), 84)}
F = [(8.7, 1.0, -.95, 1.05, 1), (8.4, 1.28, -1.25, 1.3, .98), (6.8, 1.45, -1.5, 1.5, .92), (4.6, 1.55, -1.65, 1.95, .84), (2.2, 1.6, -1.7, 2.45, .8), (.2, 1.55, -1.65, 2.5, .8), (-2.4, 1.4, -1.45, 2.2, .82), (-5.0, 1.1, -1.05, 1.7, .88), (-8.5, .66, -.45, 1.15, .95), (-12.0, .2, .05, .7, 1)]
ALTA = [(0., 5.0, 1.0, 5.1, .62), (9.0, 4.8, .9, 5.3, .58), (13.6, 4.4, .95, 5.42, .44), (14.7, 3.5, 1.3, 5.45, .22)]
BAJA = [(1.2, 2.2, -1.9, -1.0, .66), (8.5, 1.9, -1.9, -.55, .56), (12.2, 1.4, -1.8, -.32, .4), (13.1, .6, -1.6, -.27, .2)]
COLA = [(.2, -9.0, -12.3, .7, .34), (3.6, -9.8, -12.4, .7, .26), (4.7, -10.6, -12.4, .7, .14)]
HEL, BOB = (0, 9.45, .05), (0, 2.75, 5.42)
XP, XE = 9.4, 4.6                                                        # montante de afuera y cañones
CAN, LG = (XE, 1.6, -1.55), 3.4
BARRAL = [(1.9, -1.5), (8.5, -1.12), (12.4, -.9)]                          # (x, z), a popa del ala baja
YB = -2.75


def zb(x):
    return float(np.interp(x, [b[0] for b in BARRAL], [b[1] for b in BARRAL]))


def ala_z(A, x, y):
    return en_ala(A, x, y, 0)[2]


def bajo(A, x):
    """z de la cara de abajo de un ala, más o menos."""
    return float(np.interp(x, [s[0] for s in A], [s[3] - .3 * s[4] for s in A]))


def celula(o):
    rd = random.Random(6); o.en("casco", "hull"); fuselaje(o, F, "casco", "panza", 12, 4)
    for y in (6.7, 3.9, -.9, -3.9, -6.4):
        faja(o, F, y + .03, y - .03, "negro", -90, 90, .012, 1, 12)
    faja(o, F, 8.35, 7.9, "trigo", -90, 90, .035, 1, 14); faja(o, F, -6.9, -8.1, "trigo_p", -90, 90, .02, 2, 12)
    for y, t, w, h in ((5.9, 6, 1.5, 1.0), (1.4, 8, 2.0, 1.2)):
        q = en_lado(F, y, t); pegar(o, q, densa([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .4), "casco2", .04, 3); [o.caja(tuple(q(-w * .32 + w * .16 * k, 0, .05)), (.05, .1, h * .7), "negro") for k in range(5)]
    q = en_lado(F, -2.6, 0); manchas(o, q, 6, 4.0, 1.7, rd, .24)
    # escapes de la turbina
    P = [en_piel(F, 6.9, 32, -.05), en_piel(F, 6.4, 30, .45), en_piel(F, 5.0, 30, .5)]; o.tubo(P, .26, "tubo", 9); o.cil(tuple(P[-1] - Y * .02), .2, .04, "negro", "y", 9)
    # alas de chapa acanalada
    for A, ar, ab in ((ALTA, "chapa", "panza"), (BAJA, "chapa", "panza")):
        plano(o, acanalar(A, .26, .03), ar, ab); o.tubo([(x, a + .02, z) for x, a, b, z, e in A], .07, "trigo", 5)
    pano(o, acanalar(ALTA, .26, .03), 11.96, 13.27, .02, 1., "trigo_p", .035, 5); alerones(o, ALTA, 6.0, 11.4, .74); alerones(o, BAJA, 6.0, 11.6, .74)
    q = lambda u, v, g=0.: en_ala(ALTA, 10.35 + u, 2.9 + v, .035 + g); manchas(o, q, 6, 2.6, 3.0, rd, .3)
    # montantes en N, cabañas y riendas; las riendas son de cobre
    x = XP; a0, a1 = V([x, 3.9, bajo(ALTA, x)]), V([x, 1.6, bajo(ALTA, x)]); b0, b1 = V([x, 1.1, -.35]), V([x, -1.2, -.4])
    for a, b in ((a0, b0), (a1, b1), (a1, b0)):
        solido(o, [[p + Y * .34, p + X * .09, p - Y * .34, p - X * .09] for p in (b, a)], "casco2")
    aislador(o, (x, 3.95, ala_z(ALTA, x, 3.95)), .4, .16, 2)
    for y, yb in ((4.2, 4.0), (1.7, .4)):
        o.tubo([(1.9, y, bajo(ALTA, 1.9)), tuple(en_piel(F, yb, 58))], .11, "casco2", 7)
    A1, B1 = V([1.3, 1.5, -.75]), V([XP, 3.0, 5.12]); A2, B2 = V([2.0, 3.2, 5.0]), V([XP, .2, -.4])
    for a, b in ((A1, B1), (A2, B2)):
        o.tubo([a, b], .04, "cobre", 4); aislador(o, tuple(a + (b - a) * .42), .7, .17, 4, b - a)
    # barral: caño, brazos y electrodos
    P = [V([x, YB, z]) for x, z in BARRAL]; o.tubo(P, .1, "cobre", 7)
    for x in (2.2, 4.5, 6.8, 9.1, 11.4):
        z = float(np.interp(x, [s[0] for s in BAJA], [s[3] for s in BAJA])); aislador(o, (x, YB, zb(x) + .08), .46, .15, 3); o.tubo([(x, YB, zb(x) + .55), (x, -1.75, z)], .07, "grafito", 5)
    for k in range(10):
        x = 2.6 + 1.05 * k; o.torno((x, YB, zb(x)), [(.02, -.75), (.05, -.6), (.05, -.1)], "cobre", "z", 6); o.torno((x, YB, zb(x) - .78), [(.02, -.1), (.1, 0), (.02, .1)], "toro", "z", 8)
    o.torno((12.55, YB, zb(12.4)), [(.02, -.28), (.2, -.2), (.28, 0), (.2, .2), (.02, .28)], "toro", "x", 12)
    # tren fijo
    a = V([1.0, 2.5, -1.45]); r = V([3.1, 3.2, -3.9]); solido(o, [[p + Y * w, p + X * .13, p - Y * w, p - X * .13] for p, w in ((r, .34), (a, .55))], "casco"); o.tubo([(1.0, .6, -1.4), tuple(r - Y * .2)], .1, "casco2", 6)
    rueda(o, (3.1, 3.2, -4.15), .95, .62); gruesa(o, [(4.35, -4.0), (3.9, -3.25), (3.0, -3.0), (1.7, -3.3), (1.0, -3.95)], 2.66, 3.54, "trigo", .16)
    # estabilizador
    plano(o, COLA, "casco", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in COLA], .055, "trigo", 5); alerones(o, COLA, .7, 4.3, .62); o.tubo([(2.6, -11.0, .62), tuple(en_piel(F, -10.4, -60))], .06, "casco2", 5)
    # soporte del cañón
    pilon(o, XE, .6, -1.35, bajo(BAJA, XE), 1.8, .2); o.caja((XE, .7, -1.62), (.62, 2.8, .66), "casco2", b=.14)


def eje(o):
    o.en("medio", "hull")
    # deriva redondeada, con su timón
    D = [(-8.6, .95), (-9.4, 2.0), (-10.4, 3.9), (-11.1, 4.75), (-12.0, 4.95), (-12.8, 4.5), (-13.1, 3.4), (-13.1, .6), (-12.3, .1)]; gruesa(o, D[::-1], -.13, .13, "casco", .07)
    gruesa(o, [(-11.55, 3.75), (-11.7, 4.6), (-12.0, 4.78), (-12.65, 4.38), (-12.92, 3.75)], -.16, .16, "trigo", .02); [o.tubo([(s * .14, -11.5, .9), (s * .14, -11.5, 4.7)], .03, "negro", 4) for s in (1, -1)]
    o.tubo([(0, -11.2, .15), (0, -12.0, -.55)], .09, "casco2", 6); rueda(o, (0, -12.15, -.75), .36, .26)
    # tolva: tapa de carga y dos domos de condensador delante de la cabina
    T = Cara(o, (0, 3.75, 2.24), X, unir((0, 1, -.16))); T.escotilla(0, .75, .62, m="trigo"); [T.cil(s * .62, -.62, .3, .3, "chapa", 0, 12, .06) for s in (1, -1)]; [aislador(o, tuple(T(s * .62, -.62, .3)), .3, .14, 2) for s in (1, -1)]
    o.torno((0, 8.3, 0), [(1.02, 0), (1.12, .22), (.98, .36), (.6, .4)], "casco2", "y", 20, tapas=False); gruesa(o, [(8.5, -1.9), (8.75, -1.15), (6.2, -1.3), (6.4, -1.75)], -.55, .55, "casco2", .1); o.caja((0, 8.63, -1.5), (.86, .06, .5), "negro")
    # la bobina, chata, arriba del ala: es lo que se ve desde el mapa
    o.torno((BOB[0], BOB[1], BOB[2] - .2), [(1.75, 0), (1.7, .22), (1.3, .34)], "casco2", "z", 22); bobina(o, BOB, 1.75, .82, toro=2.25, r=.36, punta=.55)
    o.tubo([(0, 1.7, 5.45), (0, 1.0, 4.9), (0, 1.1, 3.6), (0, 1.5, 2.5)], .09, "cobre", 6)
    [antena_l(o, (0, y, z), h) for y, z, h in ((-5.2, 1.65, 1.3),)]; bola_optica(o, (0, 5.4, -1.5), .42, .12)
    o.caja((0, 1.2, -1.75), (1.7, 3.0, .4), "casco2", b=.12)


def vidrios(o):
    o.en("cabina", "hull"); cabina(o, [(1.1, .3, 2.3, 2.5), (.5, .92, 2.15, 3.35), (-.6, 1.02, 2.0, 3.8), (-1.9, .98, 1.95, 3.72), (-2.9, .8, 1.95, 3.15), (-3.9, .3, 1.95, 2.2)], (1, 2, 3), r=.065)


def letras(o):
    o.en("letras", "hull")
    qa = lambda x, y: lambda u, v, g=0.: en_alas(ALTA, x + u, y + v, .075 + g)
    leyenda(o, qa(5.5, 2.55), "MN 12", 1.05); insignia(o, qa(-6.4, 2.75), 1.5)
    for s in (1, -1):                                                                  # matrícula en la deriva
        leyenda(o, lambda x, y, g=0., s=s: V([s * (.15 + g), -12.3 + s * x * .85, 2.4 + y]), "12", .95)


RAYOS = {"chispa_a": 5, "chispa_b": 23}
LLUVIA = {f"rayo_{i}{l}": 31 + 7 * i + (3 if l == "I" else 0) for i in range(3) for l in "DI"}
XR = (3.65, 7.85, 11.0)
GC = V(BOB) + Z * (1.75 + .36)


def construir():
    o = Obra(); celula(o); eje(o); vidrios(o); letras(o); helice(o, "helice", "helice", 3.5, 4, .15, "grafito", "trigo", .62, 1.5, mc="trigo")
    pesada(o, "canon", "hull", L=LG, r=.15, caja=0); o.copias["canon"] = [(mat(None, (s * CAN[0], *CAN[1:])), igual) for s in (1, -1)]
    for h, k in RAYOS.items():
        rayo(o, h, h, corona(1.75, 2.0, 5, k, .35), k, .065); o.copias[h] = [(mat(None, GC), igual)]
    for h, k in LLUVIA.items():                                                        # del barral al suelo
        rd = random.Random(k); G = [((x, 0, 0), (x + rd.uniform(-1.4, 1.4), rd.uniform(-1.5, .6), rd.uniform(-8.5, -6.5))) for x in (-1.3, 0., 1.3)]; rayo(o, h, h, G, k, .14, 3); o.copias[h] = [(mat(None, punto(h)), igual)]
    o.copias["casco"] = o.copias["cabina"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["letras"] = o.copias["medio"] = [(np.eye(4), igual)]; o.copias["helice"] = [(mat(None, HEL), igual)]
    o.libres = {*RAYOS, *LLUVIA}
    return o


def punto(h):
    x = XR[int(h[5])]; return V([x if h[6] == "D" else -x, YB, zb(x) - .85])


ESCAPES = ()
RAF = tuple(range(4, 24, 2))
DISPAROS = tuple((c, f"boca_{'DI'[i % 2]}") for i, c in enumerate(RAF))
_ll = {h: tuple(c for c in range(34, 82) if (c + int(h[5]) * 5 + (3 if h[6] == "I" else 0)) % 13 in (0, 2, 4)) for h in LLUVIA}
SALTA = {"idle": {"chispa_a": (30, 32, 70), "chispa_b": (31, 33, 71)}, "move": {"chispa_a": (50, 52), "chispa_b": (51,)}, "attack": {"chispa_a": tuple(range(28, 82, 4)), "chispa_b": tuple(range(30, 82, 4))} | _ll}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice": ("hull", HEL)}
    for h in RAYOS:
        H[h] = ("hull", tuple(GC))
    for h in LLUVIA:
        H[h] = ("hull", tuple(punto(h)))
    for n, s in (("D", 1), ("I", -1)):
        H[f"boca_{n}"] = ("hull", (s * CAN[0], CAN[1] + LG + .5, CAN[2]))
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.9)
    p["helice"] = (rot("y", 90 * 11 * f + 30 * (f % 3)), (0, 0, 0))
    if a == "attack":
        R, d = p["hull"][:2]; p["hull"] = (R @ rot("x", -5 * (suave(f, 0, 8) - suave(f, 24, 40))), (d[0], d[1] - .05 * (f in RAF), d[2]))
    T = {h: SALTA[a].get(h, ()) for h in (*RAYOS, *LLUVIA)}; chispas(p, f, {h: T[h] for h in RAYOS}, "z"); chispas(p, f, {h: T[h] for h in LLUVIA}, "z", 180)
    return p
