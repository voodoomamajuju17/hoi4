"""Acorazado del Indostán, el Rath (el carro de guerra; el del templo de Puri dio la palabra "juggernaut"). Ocho cañones de riel en cuatro torres. La energía sale de ocho volantes de inercia
de catorce toneladas, en tambores cerrados a los costados de la ciudadela, que se descargan de golpe en cada andanada. El puente alto es una torre escalonada, toda de antenas."""
from zwi_mar import *
from zwi_tierra import arco_rueda

N = Casco([(36, .1, .5, 3.0, 1.0, 6.6), (32.4, 1.5, 2.5, 2.9, 3.2, 6.1), (25, 3.6, 4.8, 2.7, 5.2, 5.3), (15, 5.4, 6.4, 2.5, 6.6, 4.7), (5, 6.1, 7.1, 2.4, 7.2, 4.4), (-10, 6.1, 7.1, 2.4, 7.2, 4.4), (-22, 5.3, 6.4, 2.4, 6.4, 4.4), (-30, 4.3, 5.5, 2.4, 5.4, 4.4), (-35, 3.4, 4.6, 2.5, 4.5, 4.4)], 2.9, 46, lanza=3.4, tramo=11, bulbo=1.6)
ZC, Z1, Z2, Z3 = 4.4, 7.3, 9.4, 11.5
GR = Bateria("torre", "torre", "canon", [("A", 0, 25.2, 5.35, 0, 1.0), ("B", 0, 18.0, 6.75, 0, 1.0), ("C", 0, -20.4, 6.2, 180, 1.0), ("D", 0, -27.8, 4.6, 180, 1.0)], (0, 1.7, .95), (0, 8.8, .95), retro=.6, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.4, 11.2, Z1 + .1, -42, 1.1), ("B", -3.4, 11.2, Z1 + .1, 42, 1.1), ("C", 3.3, -13.0, Z1 + .1, -132, 1.1), ("D", -3.3, -13.0, Z1 + .1, 132, 1.1)], KOR["eje"], KOR["boca"], amp=26)
YR, RR, XR, ZR = (7.8, 2.6, -2.6, -7.8), 2.1, 5.75, 6.75
TC = (0, 2.6)                                                              # centro de la torre del carro
RAD = (0, -6.4, Z2 + 4.5)
FLAG = (0, -34.4, 4.4)


def casco(o):
    modelar(o, N); chapas(o, N, 26.0, -34.0, 1.06, 1.7, 5, ("arena",) * 9 + ("rosa2", "remiendo", "hollin"), liso=((-20.0, -31.0),)); chapas(o, N, 21.0, -34.0, .42, .94, 5, ("casco2", "casco") * 3 + ("hollin", "hollin", "casco"), .13); cinta(o, N, 34.0, -34.6, 1.0, .1); cinta(o, N, 26.0, -34.0, 1.76, .08, g=.09)
    [ancla(o, N, y, .82) for y in (30.6,)]; insignia(o, N, 30.8, 1.42, 0.59); borda(o, N, 34.6, 13.0, 2.2); borda(o, N, -11.6, -34.4, 2.2)


def torre_sensores(o):
    """El puente alto: cuatro cuerpos que se achican, como la torre de un templo del sur, con las antenas planas en las caras."""
    x, y = TC; z = Z3; L = lambda w, l: [(a + x, b + y) for a, b in sim([(w * .5, l), (w, l * .62), (w, -l * .62), (w * .5, -l)])]
    for k, (w, l, h, m) in enumerate(((2.5, 2.9, 2.3, "arena"), (2.05, 2.4, 2.1, "arena_o"), (1.6, 1.9, 1.9, "arena"), (1.15, 1.4, 1.3, "arena_o"))):
        b = Bloque(o, L(w, l), z, z + h, .1, m, "arena_o"); chajja(b, .22, cae=.1)
        for i in (0, 1, 2, 3, 4, 5, 6, 7) if k < 3 else ():
            a = b.ancho(i)
            if i % 2 == 1 or i in (3, 7):
                b.radar(i, .5, min(.78, h * .36, a * .4)) if k != 1 else [b.placa(i, .5, .5, a * .74, h * .6, "arena", .06, .12), b.rejilla(i, .5, .5, a * .5, h * .36, 4)]
            elif a > .8:
                b.placa(i, .5, .5, a * .74, h * .66, "arena_o" if m == "arena" else "arena", .05, .1)
        z += h
    o.torno((x, y, z), [(.95, 0), (.95, .3), (1.0, .34), (1.0, .7), (.86, 1.1), (.56, 1.4), (.2, 1.54), (.01, 1.56)], "arena_c", "z", 18, tapas=False)
    for s in (1, -1):
        palo(o, x + s * .9, y - 1.2, z - .1, 3.6, .06); o.tubo([(x + s * .9, y - 1.2, z + 2.2), (x + s * 2.0, y - 1.2, z + 2.2)], .04, "acero", 4)


def volante(o):
    """Volante de inercia: tambor de acero cerrado, tapa lisa abulonada y cuatro trampas de inspección. Gira sobre X; origen en el centro."""
    o.en("volante", "volante"); R = RR; o.torno((0, 0, 0), [(R, -.34), (R, .22), (R * .96, .3), (R * .84, .3), (R * .82, .24), (R * .4, .34), (R * .36, .5), (R * .24, .56), (.01, .56)], "arena_o", "x", 36, tapas=False)
    for k in range(18):
        r = rot("x", 20 * k); o.cil(tuple(r @ V([.32, 0, R * .9])), .07, .06, "hollin", "x", 6)
    for k in range(4):
        r = rot("x", 90 * k + 45); o.caja((0, 0, 0), (.08, .7, .46), "remiendo" if k == 0 else "hollin", b=.03, r=r, t=tuple(r @ V([.3, 0, R * .62])))
    o.cil((.58, 0, 0), .2, .08, "hollin", "x", 12)


def ciudadela(o):
    o.en("puente", "hull"); k0 = len(o.partes)
    # nichos de los volantes: arco blindado y cureña (mitad derecha)
    for y in YR:
        arco_rueda(o, XR - 1.1, XR + .52, y, RR + .32, -.12, math.pi + .12, "arena_o", 13, .2, "arena", aro=ZR); [o.caja((XR + .02, y + s * (RR + .3), ZC + .95), (1.2, .5, 1.95), "arena_o", b=.08) for s in (1, -1)]; o.caja((XR + .6, y, ZC + .55), (.24, 1.1, 1.2), "arena_o", b=.05); o.losa([(y - .5, ZC + 1.1), (y + .5, ZC + 1.1), (y + .24, ZR + .3), (y - .24, ZR + .3)], XR + .5, XR + .72, "arena_o", ch=.04); o.cil((XR + .7, y, ZR), .3, .22, "bronce", "x", 14)
    for y in (5.2, 0., -5.2):
        o.caja((XR - .4, y, ZC + 1.9), (.9, .5, 3.6), "arena_c", b=.06); o.cil((XR - .4, y, ZC + 3.75), .3, .2, "grafito", "z", 10)
    o.tubo([(XR - .7, 10.4, ZC + .3), (XR + .9, 9.9, ZC + .3), (XR + .9, -10.0, ZC + .3), (XR - .7, -10.5, ZC + .3)], .12, "acero", 6)
    espejar(o, k0)
    a = palacio(o, sim([(2.4, 14.4), (4.5, 12.4), (4.6, -14.0), (3.0, -15.6)]), ZC, Z1, .03, arcos=1.25, alero=.0, paredes=(0, 2, 3, 4, 6, 7)); cornisa(a, .07, "arena_c")
    o.cil((0, 25.2, 5.2), 2.05, .5, "arena_o", "z", 26); o.cil((0, 18.0, 5.7), 2.2, 2.1, "arena_o", "z", 26); o.cil((0, -20.4, 5.3), 2.2, 1.9, "arena_o", "z", 26); o.cil((0, -27.8, 4.5), 2.05, .4, "arena_o", "z", 26)
    b = palacio(o, sim([(1.8, 10.2), (3.5, 8.8), (3.6, -8.6), (2.6, -10.0)]), Z1, Z2, .06, arcos=1.3)
    c = palacio(o, sim([(1.7, 8.8), (3.2, 7.4), (3.2, -2.2), (2.4, -3.2)]), Z2, Z3, .02, arcos=1.3, paredes=(1, 2, 3, 4, 5)); ventanal(c, (0, 6, 7), .55, .62)
    for s in (1, -1):                                                    # balcones, quioscos y escalas
        F = Cara(o, (s * 3.52, -5.0, Z1 + 1.05), Y * s, Z); [jharokha(F, s * u, 0, 1.3, 1.5, .6) for u in (0.,)]
        chhatri(o, (s * 2.4, -7.4, Z2), .82, 1.5, radar=True); chhatri(o, (s * 3.35, -10.9, Z1), .7, 1.4, 6, radar=False)
        palo(o, s * 2.7, -2.4, Z3, 4.6, .07); farola(o, (s * 2.9, 6.6, Z3 + .3), .3); o.caja((s * 4.2, 8.6, Z2 - .1), (1.8, 1.4, .16), "arena_c", b=.03); estufa(o, (s * 1.2, -12.4, Z1), 1.8, .24)
    # chimenea: horno de ladrillos escalonado
    y = -9.4 + 3.0
    q = Bloque(o, sim([(.9, -11.2), (1.3, -11.6), (1.3, -14.0), (.9, -14.4)]), Z1, Z1 + 3.8, .06, "ladrillo", "hollin"); cornisa(q, .08, "arena_c"); [filete(de_pared(o, q, i), 0, 0, q.ancho(i) * .86, 3.2, .01, .08) for i in range(q.n) if q.ancho(i) > 1]; o.cil((0, -12.8, Z1 + 3.9), .8, .4, "hollin", "z", 14)
    m = Bloque(o, sim([(.5, RAD[1] + .8), (.8, RAD[1] + .4), (.8, RAD[1] - .5), (.5, RAD[1] - .9)]), Z2, RAD[2] - .1, .05, "arena_o"); o.cil((0, RAD[1], RAD[2] - .02), .6, .24, "grafito", "z", 14)
    # pintura y cubierta
    nombre(o, N, -25.4, 1.4, "rath", 1.15); nombre(o, N, 15.6, 1.4, "9", 1.05)
    hindi(o, Cara(o, (0, -35.1, 3.35), X, Z).q(0, 0, .06), "rath", 1.1, "cal_p", "rubia_p")
    bitas(o, N, (33.0, 29.0, -24.6, -33.4), .5); asta(o, FLAG, 3.2)
    for s in (1, -1):                                                    # tambores de misiles de defensa a los lados de B
        o.mover(mat(None, (s * 3.8, 20.6, N.cubierta(20.6) + .02))); revolver(o, .95); o.volver(); o.mover(mat(None, (s * 3.6, -23.6, ZC + .02))); revolver(o, .95); o.volver()


def construir():
    o = Obra(); casco(o); ciudadela(o); o.en("puente", "hull"); torre_sensores(o); volante(o); torre_i(o, 2, 6.9, .2, 1.95); kortik(o); radar_v(o, w=3.4, h=1.5); bandera_mar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["radar"] = [(mat(None, RAD), igual)]; o.copias["bandera"] = [(mat(None, V(FLAG) + Z * 3.2), igual)]; GR.colocar(o); BAT.colocar(o)
    o.copias["volante"] = [(mat(None, (XR, y, ZR)), suf(f"D{i}")) for i, y in enumerate(YR)] + [(ESX @ mat(None, (XR, y, ZR)), suf(f"I{i}")) for i, y in enumerate(YR)]
    return o


ESCAPES = ()
DISPAROS = tuple(sorted(repetir(GR.disparos(4, 7))))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, FLAG[1], FLAG[2] + 3.2)), "radar": ("hull", RAD)}
    for i, y in enumerate(YR):
        H[f"volante_D{i}"] = ("hull", (XR, y, ZR)); H[f"volante_I{i}"] = ("hull", (-XR, y, ZR))
    GR.huesos(H); BAT.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(4, 7), ["radar"], ["bandera"], peso=.4)
    for i in range(4):
        for l in "DI":
            p[f"volante_{l}{i}"] = (rot("x", (-1) ** i * 360 * {"idle": 1, "move": 2, "attack": 3}[a] * t), (0, 0, 0))
    return p
