"""La Cosechadora, bombardero de la República Última. Sale del mismo galpón que las trilladoras: el cuerpo es ancho y también sustenta, con la plataforma de corte adelante (ahí van las
tomas de aire), la cabina de vidrio arriba en el medio y la tolva abajo, que se abre a todo lo ancho. Cuatro hélices, dos largueros y dos bobinas en el lomo que se tiran la corriente
una a la otra. Es el único bombardero de la República: hace de táctico, de naval y de estratégico."""
from rep_aire import *

VISTAS = {"tres_cuartos": ((-34, 50, 26), (0, -4, 1), 74), "arriba": ((-12, 22, 60), (0, -4, 0), 72), "costado": ((64, 8, 8), (0, -4, 1), 80), "atras": ((32, -46, 24), (0, -4, 1), 74), "cerca": ((-22, 46, 9), (0, 0, 0), 84)}
CUERPO = [(0., 10.0, -8.8, .2, 5.4), (3.0, 9.8, -8.7, .2, 5.3), (3.9, 9.3, -8.4, .2, 4.9), (4.4, 8.2, -7.8, .2, 4.0)]      # x, borde de ataque, borde de fuga, z, espesor
FT, HT = (0, .008, .03, .07, .14, .27, .45, .65, .84, 1.), (.0, .17, .32, .44, .53, .58, .55, .41, .2, .015)
FB, HB = (0, .012, .05, .12, .24, .5, .72, .88, 1.), (.0, .14, .25, .31, .335, .34, .27, .13, .01)
ALA = [(4.2, 5.4, -1.9, .8, 1.9), (10.8, 4.2, -1.6, 1.0, 1.4), (17.0, 2.7, -1.2, 1.35, .9), (20.6, 1.6, -.9, 1.56, .5), (21.5, .7, -.7, 1.6, .18)]
XB = 4.35
COLA = [(0, -18.9, -22.0, 4.35, .42), (XB, -18.9, -22.0, 4.35, .42), (6.6, -19.6, -22.0, 4.35, .3), (7.3, -20.3, -21.9, 4.35, .14)]
MOT = {"a": (5.35, 10.9, .7), "b": (10.95, 7.7, 1.05)}
RH = 2.72
BOB = (2.35, -1.3, 0)
CUP = (0, 1.7, 0)
BOM = Bombas([(f"{i}{n}", (s * 1.2, 3.0 - 2.1 * i, -.85), 26 + 8 * i + (4 if s < 0 else 0)) for i in range(4) for s, n in ((1, "D"), (-1, "I"))], 2.55, 4.4, -4.6, -1.7)


def perfil(x):
    xs = [s[0] for s in CUERPO]; return [float(np.interp(x, xs, [s[i] for s in CUERPO])) for i in (1, 2, 3, 4)]


def lomo(x, y, g=0.):
    """Punto encima del cuerpo, de cualquiera de los dos lados."""
    a, b, z, e = perfil(min(4.4, abs(x))); f = min(1, max(0, (a - y) / (a - b))); return V([x, y, z + e * float(np.interp(f, FT, HT)) + .04 + g])


def cuerpo(o):
    n = 17; X_ = np.linspace(0, 4.4, n); T, B = [], []
    for i, x in enumerate(X_):
        a, b, z, e = perfil(x); w = .035 * (1 if i % 2 else -1) if 0 < i < n - 1 else 0.
        T.append([V([x, a + (b - a) * f, z + e * h + (w if h > .1 else 0)]) for f, h in zip(FT, HT)]); B.append([V([x, a + (b - a) * f, z - e * h]) for f, h in zip(FB[::-1], HB[::-1])])
    k = 5; o.loft([t[:k] for t in T], "casco", tapas=False); o.loft([t[k - 1:] for t in T], "chapa", tapas=False); o.loft(B, "panza", tapas=False); P = [*T[-1], *B[-1][1:-1]]; o.malla(P, [tuple(range(len(P)))], "casco")


def celula(o):
    rd = random.Random(9); o.en("casco", "hull"); cuerpo(o)
    # plataforma de corte: las tomas, con sus dedos de trigo
    F = Cara(o, (2.35, 9.95, .15), -X, Z); o.caja((2.35, 9.45, .15), (3.1, 1.2, 1.5), "casco2", b=.18); F.o.caja((2.35, 10.06, .15), (2.8, .06, 1.05), "negro"); [F.caja(-1.25 + .357 * k, 0, .09, 1.05, .12, "grafito", .02) for k in range(8)]
    F.caja(0, .68, 3.0, .2, .3, "trigo", .0, .05); F.caja(0, -.68, 3.0, .2, .3, "trigo", .0, .05); [F.cil(-1.2 + .4 * k, -.68, .07, .55, "acero", .3, 6, r2=.02) for k in range(7)]
    # ala
    plano(o, acanalar(ALA, .3, .03), "chapa", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .08, "trigo", 5); alerones(o, ALA, 13.6, 20.2, .74); alerones(o, ALA, 6.6, 13.2, .76); pano(o, acanalar(ALA, .3, .03), 18.6, 20.1, .02, 1., "trigo_p", .035, 5)
    manchas(o, lambda u, v, g=0.: en_ala(ALA, 8.1 + u, 1.7 + v, .035 + g), 6, 2.6, 4.2, rd, .34)
    # larguero, deriva y plano de cola
    P = [(.02, -3.2), (.5, -4.0), (.78, -6.5), (.74, -9.0), (.52, -15.0), (.4, -21.2), (.06, -21.9)]; o.torno((XB, 0, .75), P[::-1], "casco", "y", 16); [o.torno((XB, 0, .75), [(r + .01, y - .22), (r + .04, y), (r + .01, y + .22)], "trigo", "y", 16, tapas=False) for r, y in ((.655, -11.4),)]
    D = [(-17.0, 1.2), (-18.4, 3.2), (-19.3, 4.7), (-21.6, 4.9), (-22.3, 4.6), (-22.5, 1.0), (-21.3, .4)]; gruesa(o, D[::-1], XB - .15, XB + .15, "casco", .07); gruesa(o, [(-22.42, 2.6), (-20.9, 2.6), (-20.9, 4.0), (-22.36, 4.0)], XB - .18, XB + .18, "trigo", .02)
    plano(o, acanalar(COLA, .3, .025), "chapa", "panza"); o.tubo([(x, a + .02, z) for x, a, b, z, e in COLA], .06, "trigo", 5); alerones(o, COLA, .4, 3.9, .66); alerones(o, COLA, 4.7, 6.6, .66)
    # carena de la bobina: tapa de tolva y condensadores
    z = lomo(BOB[0], BOB[1])[2]; o.cil((BOB[0], BOB[1], z - .1), 1.5, .5, "casco2", "z", 22, b=.08); bobina(o, (BOB[0], BOB[1], z + .1), 1.9, .72, toro=2.15, r=.34, punta=.5)
    for y in (2.4, 3.9):
        silo(o, tuple(lomo(3.15, y, -.25)), .5, 1.0); aislador(o, tuple(lomo(3.15, y, .85)), .32, .14, 2)
    o.tubo([lomo(3.15, 3.9, 1.12), lomo(3.15, 2.4, 1.12), lomo(2.95, .6, .5), lomo(2.6, -.3, .5)], .07, "cobre", 5)
    for y in (-4.1, -6.0):                                                             # tapas de carga
        a, b = lomo(2.2, y - .5), lomo(2.2, y + .5); T = Cara(o, lomo(2.2, y, .0), X, b - a); T.placa(0, 0, 2.6, 1.3, "casco2", .08, .2); T.manija(0, 0, .7); [T.bisagra(u, .66, .4) for u in (-.8, .8)]
    # costado: respiraderos entre el motor y la raíz del ala
    o.caja((4.45, -4.6, .9), (.12, 2.0, .9), "casco2", b=.04); [o.caja((4.52, -3.9 - .28 * k, .9), (.06, .12, .7), "negro") for k in range(6)]


def eje(o):
    o.en("medio", "hull")
    P = [lomo(0, y, -.02) for y in np.linspace(-3.4, -6.7, 6)]; o.tubo(P, .1, "trigo", 5)
    z = lomo(0, CUP[1])[2]; o.cil((0, CUP[1], z), 1.3, .3, "casco2", "z", 22, b=.05); bola_optica(o, (0, 7.6, -1.35), .55, .15); antena_l(o, (0, -3.0, lomo(0, -3.0)[2]), 1.5)
    # nariz de la plataforma, en el medio: faros y separador
    o.caja((0, 9.75, .15), (1.5, 1.1, 1.7), "casco", b=.2); [faro(o, (s * .42, 10.3, .3), .8) for s in (1, -1)]; peligro(o, (0, 10.32, -.35), -X, Z, 1.2, .26)


def vidrios(o):
    o.en("cabina", "hull"); S = [(8.9, 1.1, None, 1.0), (8.5, 1.45, None, 2.0), (7.4, 1.6, None, 1.75), (5.8, 1.5, None, 1.15), (4.2, 1.2, None, .35), (3.5, .6, None, .1)]
    cabina(o, [(y, w, lomo(w, y)[2] - .15, lomo(0, y)[2] + h) for y, w, _, h in S], (0, 1, 2, 3, 4), r=.075)


def cupula(o):
    o.en("cupula", "cupula"); o.torno((0, 0, 0), ondas(1.02, .05, .55, 2, .05), "chapa", "z", 22, tapas=False); o.torno((0, 0, 0), [(1.06, .55), (1.1, .58), (1.1, .78), (.75, 1.05), (.01, 1.18)], "casco", "z", 22, tapas=False)
    for s in (1, -1):
        o.mover(mat(rot("x", 22), (s * .34, 1.0, .52))); pesada(o, "cupula", "cupula", L=2.5, r=.09, caja=0); o.volver()


def letras(o):
    o.en("letras", "hull"); L = lambda x, y: lambda u, v, g=0.: lomo(x + u, y + v, .055 + g)
    leyenda(o, L(0, -7.3), "COOPERATIVA 31", .47)
    q = lambda x, y: lambda u, v, g=0.: en_alas(ALA, x + u, y + v, .075 + g)
    leyenda(o, q(16.0, .75), "MN 31", 1.0); insignia(o, q(-15.9, .85), 1.45)
    for l in (1, -1):                                                                  # número en las dos caras de cada deriva
        for s in (1, -1):
            leyenda(o, lambda x, y, g=0., s=s, l=l: V([l * XB + s * (.17 + g), -19.75 + s * x * .8, 2.2 + y]), "31", 1.0)


RAYOS = {"chispa_a": 7, "chispa_b": 21}
PUENTE = {"rayo_a": 4, "rayo_b": 12}


def cima():
    return V([BOB[0], BOB[1], lomo(BOB[0], BOB[1])[2] + .1 + 1.9 + .3])


def construir():
    o = Obra(); celula(o); eje(o); vidrios(o); letras(o); cupula(o); turbohelice(o, "motor", 1.15, 9.0)
    for n, m in (("helice_d", 1), ("helice_i", -1)):
        helice(o, n, "helice", RH, 5, .16, "grafito", "trigo", .5, 1.2, mc="trigo", mano=m)
    o.copias["motor"] = [(mat(None, (s * x, y, z)), igual) for x, y, z in MOT.values() for s in (1, -1)]
    o.copias["helice_d"] = [(mat(None, p), lambda h, k=k: f"helice_{k}D") for k, p in MOT.items()]; o.copias["helice_i"] = [(mat(None, V(p) * V([-1, 1, 1])), lambda h, k=k: f"helice_{k}I") for k, p in MOT.items()]
    c = cima()
    for h, k in RAYOS.items():
        rayo(o, h, h, corona(1.5, 2.1, 5, k, .5), k, .07); o.copias[h] = [(mat(None, c), suf("D")), (mat(None, c * V([-1, 1, 1])), suf("I"))]
    for h, k in PUENTE.items():                                                        # de una bobina a la otra
        w = c[0] - 1.5; rayo(o, h, h, [((w, .2, 0), (-w, -.1, .1)), ((w, -.5, .1), (-w, .5, 0))], k, .09, 2); o.copias[h] = [(mat(None, (0, c[1], c[2])), igual)]
    o.copias["casco"] = o.copias["cabina"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["letras"] = o.copias["medio"] = [(np.eye(4), igual)]; o.copias["cupula"] = [(mat(None, base_cupula()), igual)]
    bomba(o, 1.95, .5, "chapa", "trigo"); BOM.colocar(o, "casco2"); o.libres = {*o.libres, *RAYOS, *PUENTE}
    return o


def base_cupula():
    return V([0, CUP[1], lomo(0, CUP[1])[2] + .12])


ESCAPES = ()
RAF = (4, 6, 8, 10, 12, 14, 80, 82, 84, 86)
DISPAROS = tuple((c, "boca_cupula") for c in RAF)
SALTA = {"idle": {"chispa_a": (20, 22), "chispa_b": (21, 66), "rayo_a": (40, 42, 68), "rayo_b": (41, 43, 69)}, "move": {"chispa_a": (50,), "chispa_b": (51,), "rayo_a": (10, 12), "rayo_b": (11,)},
         "attack": {"chispa_a": tuple(range(18, 72, 6)), "chispa_b": tuple(range(21, 72, 6)), "rayo_a": tuple(range(16, 76, 4)), "rayo_b": tuple(range(18, 76, 4))}}


def huesos():
    b = base_cupula(); c = cima(); H = {"hull": (None, (0, 0, 0)), "cupula": ("hull", tuple(b)), "boca_cupula": ("cupula", tuple(b + V([0, 3.8, 1.85])))}
    for k, (x, y, z) in MOT.items():
        H[f"helice_{k}D"] = ("hull", (x, y, z)); H[f"helice_{k}I"] = ("hull", (-x, y, z))
    for h in RAYOS:
        H[f"{h}_D"] = ("hull", tuple(c)); H[f"{h}_I"] = ("hull", tuple(c * V([-1, 1, 1])))
    for h in PUENTE:
        H[h] = ("hull", (0, c[1], c[2]))
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=.9); s = math.sin
    for k in MOT:
        p[f"helice_{k}D"] = (rot("y", 72 * 13 * f + 24 * (f % 3)), (0, 0, 0)); p[f"helice_{k}I"] = (rot("y", -72 * 13 * f - 24 * (f % 3)), (0, 0, 0))
    p["cupula"] = (rot("z", {"idle": 34 * s(w), "move": 0, "attack": 30 * s(w)}[a]), (0, 0, 0))
    T = SALTA[a]; chispas(p, f, {f"{h}_{l}": T[h] for h in RAYOS for l in "DI"}, "z"); chispas(p, f, {h: T[h] for h in PUENTE}, "x", 0)
    BOM.pose(p, a, f)
    return p
