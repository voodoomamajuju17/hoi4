"""Portaaviones de Eurasia, el Baikonur: medio portaaviones, medio cosmódromo. Adelante, la rampa de los barcos soviéticos, de la que salen aviones sin nadie adentro. Atrás, una plataforma
de lanzamiento con su "tulipán", los cuatro brazos que sostienen el cohete y se abren cuando despega. El cohete es el de siempre, el que llevó gente al espacio; ahora lleva otra cosa."""
from zwe_mar import *

N = Casco([(32.5, .1, .5, 3.1, .9, 6.6), (29, 1.5, 2.5, 3.1, 3.0, 6.3), (22, 3.4, 4.4, 3.0, 4.6, 5.7), (12, 4.8, 5.7, 2.9, 5.6, 5.4), (-10, 5.0, 5.9, 2.9, 5.7, 5.4), (-27, 4.7, 5.5, 2.9, 5.4, 5.4), (-34, 4.2, 5.0, 2.9, 4.9, 5.4)], 2.9, 44, lanza=3.0, tramo=9)
ZB, ZD = 7.3, 7.9
W, WP, L0, L1, YR = 7.2, 9.3, 36.5, -35.0, 21.0                        # manga, manga a babor, proa, popa, donde nace la rampa
XP = -2.6
XI, I0, I1 = 11.4, 9.6, -9.0
XS = 9.1
PAD = (0, -25.4)
ZK = ZD + 1.9                                                          # apoyo del cohete
HK = 15.6
SALEN = {"P": (XP, 6.0, 8), "Q": (XP, -4.6, 34), "R": (XP, -13.4, 60)}
BAT = Bateria("chica", "chica", "chica_canon", [("A", 7.8, 24.6, 6.7, -58, 1.15), ("B", -8.0, 22.6, 6.7, 62, 1.15), ("C", 8.0, -20.0, 6.7, -125, 1.15), ("D", -8.4, -26.0, 6.7, 118, 1.15)], KOR["eje"], KOR["boca"], amp=30)
RAD = (XS, -4.4, ZD + 9.6)
FLAG = (4.6, -34.6, ZD)
_yr = np.linspace(YR, L0, 9); _zr = ZD + 4.2 * ((_yr - YR) / (L0 - YR)) ** 1.9
rampa = lambda y: float(np.interp(y, _yr, _zr))                          # facetada, igual que la chapa: así la pintura no se hunde


def casco(o):
    modelar(o, N); chapas(o, N, 20.0, -33.0, 1.06, 1.7, 9, liso=((-20.0, -32.0),)); [ancla(o, N, y, 1.4) for y in (29.6, 28.7)]; N.filete(o, 1.0, .13, "arena_o", 24, -33); rd = random.Random(3); n = 18
    for k in range(n):                                            # ménsulas de la cubierta y, entre ellas, los hangares
        y = 20.6 - 3.0 * k; x = N.en(y)[3]; zi = 5.0 if y < -18 else 3.6; o.loft([[V([a, yy, z]) for a, z in ((x - .3, zi), (N.en(y)[1] + .2, zi), (N.en(y)[1] + .35, zi + .9), (W - .2, ZB + .02), (x - .3, ZB + .02))] for yy in (y + .2, y - .2)], "arena_o")
        if k < n - 1:
            ym = y - 1.5; F = Cara(o, (N.en(ym)[3] - .1, ym, 6.35), Y, Z); F.placa(0, 0, 2.6, 1.9, "arena_c" if k % 4 else "remiendo", .1)
            if k % 3 == 1:
                F.placa(0, -.1, 2.0, 1.4, "hueco", .03, .1, .1); [F.caja(0, v, 2.0, .16, .08, "arena_o", .12) for v in (-.6, -.3, 0, .3)]
            else:
                for u in (-.75, -.25, .25, .75):
                    q = F.q(u, .25, .11); disco(o, q, .17, "grafito", 0, 8); disco(o, q, .1, "brasa" if rd.random() < .25 else "vidrio", .03, 6)


def cubierta(o):
    o.en("puente", "hull"); P = [(6.0, L1), (W, L1 + 2.6), (W, YR), (-W, YR), (-WP, YR - 5), (-WP, -14), (-W, -20), (-W, L1 + 2.6), (-6.0, L1)]
    b = Bloque(o, P, ZB, ZD, 0., "arena_o", "vuelo"); o.malla([(x, y, ZB) for x, y in P], [tuple(range(len(P) - 1, -1, -1))], "arena_o"); cornisa(b, .07, "remiendo")
    # la rampa
    ys = np.linspace(YR, L0, 9); w = lambda y: W - 2.0 * ((y - YR) / (L0 - YR)) ** 1.6; T = [[V([-w(y), y, rampa(y)]), V([w(y), y, rampa(y)])] for y in ys]
    o.loft([t[::-1] for t in T], "vuelo", tapas=False); zb = lambda y: max(ZB, rampa(y) - 1.0)
    for s in (1, -1):
        o.loft([[V([s * w(y), y, zb(y)]), V([s * w(y), y, rampa(y)])][::s] for y in ys], "arena_o", tapas=False); o.tubo([V([s * w(y), y, rampa(y)]) for y in ys], .09, "remiendo", 4)
    o.loft([[V([-w(y), y, zb(y)]), V([w(y), y, zb(y)])] for y in ys], "arena_o", tapas=False); a = L0; o.malla([(-w(a), a, zb(a)), (w(a), a, zb(a)), (w(a), a, rampa(a)), (-w(a), a, rampa(a))], [(0, 1, 2, 3)[::-1]], "remiendo")
    for y in (24.0, 27.0, 30.0):                                  # cuadernas que la sostienen
        for s in (1, -1):
            o.tubo([(s * (N.en(y)[3] - .3), y, N.cubierta(y)), (s * (w(y) - .6), y + .6, zb(y + .6) + .05)], .18, "arena_o", 6)
    o.loft([[V([-2.2, y, N.cubierta(min(y, 31.5)) - .1]), V([2.2, y, N.cubierta(min(y, 31.5)) - .1]), V([2.6, y, zb(y) + .05]), V([-2.6, y, zb(y) + .05])] for y in (31.4, YR - .4)], "arena_c")
    q = lambda u, v, g=0.: V([u, 30.4 + v, rampa(30.4 + v) + .03 + g]); trebol_piso(o, q, 2.1); [poli(o, lambda u, v, g=0.: V([XP + s * 1.7 + u, v, rampa(v) + .025 + g]), [(-.08, y0), (.08, y0), (.08, y1), (-.08, y1)], "rotulo") for s in (1, -1) for y0, y1 in ((-19.0, 21.0),)]
    z = ZD + .012
    for k in range(10):
        raya(o, XP, 18.4 - 3.9 * k, z + .006, .18, 1.9, "azufre")
    for k in range(4):                                            # deflectores de chorro y cables
        o.tubo([(XP - 1.8, -8.6 - 1.7 * k, ZD + .1), (XP + 1.8, -8.6 - 1.7 * k, ZD + .1)], .03, "acero", 3)
    F = Cara(o, (XP, -17.4, ZD + .55), X, V([0, -.7, .8])); F.placa(0, 0, 4.0, 1.4, "remiendo", .1, .1); peligro(o, (XP, -15.9, ZD), X, Y, 4.0, .35)
    rotulo(o, piso_q(3.6, -16.6, ZD + .01, 0), "14", 2.4, "rotulo"); peligro(o, (0, YR - .3, ZD), X, Y, 13.8, .4); rd = random.Random(8)
    for x, y, a, b_, m in ((-7.4, 10.0, 2.6, 4.0, "cubierta"), (-6.9, -4.0, 3.4, 5.0, "arena_o"), (4.4, 10.6, 3.6, 3.0, "arena_o"), (5.0, -7.4, 3.0, 4.6, "cubierta"), (3.0, 1.0, 3.2, 4.0, "cubierta"), (-6.6, -12.4, 3.0, 2.8, "hollin")):
        raya(o, x, y, z, a, b_, m)                                # chapas de cubierta cambiadas
    # isla sobre su plataforma, y montajes de defensa
    e = Bloque(o, [(W, I1), (XI - 1.4, I1), (XI, I1 + 1.8), (XI, I0 - 1.8), (XI - 1.4, I0), (W, I0)], ZB, ZD, 0., "arena_o", "vuelo"); o.malla([(x, y, ZB) for x, y in ((W, I0), (XI - 1.4, I0), (XI, I0 - 1.8), (XI, I1 + 1.8), (XI - 1.4, I1), (W, I1))], [(0, 1, 2, 3, 4, 5)], "arena_o"); cornisa(e, .07, "remiendo")
    for y in np.linspace(I1 + 1.2, I0 - 1.2, 6):
        o.loft([[V([a, yy, zz]) for a, zz in ((5.4, 3.9), (6.1, 3.9), (XI - .6, ZB + .02), (5.4, ZB + .02))] for yy in (y + .22, y - .22)], "arena_o")
    for y in np.linspace(-13.0, 14.0, 9):
        o.loft([[V([a, yy, zz]) for a, zz in ((-5.4, ZB + .02), (-WP + .3, ZB + .02), (-6.1, 4.2), (-5.4, 4.2))] for yy in (y + .2, y - .2)], "arena_o")
    for n, x, y, zz, g, s in BAT.lista:
        b = 1 if x > 0 else -1; o.cil((x, y, zz - .2), 1.05, .4, "arena_o", "z", 14); o.tubo([(x - b * .4, y, zz - .4), (x - b * 2.6, y, zz - 2.4)], .2, "arena_o", 5); o.caja((x - b * .9, y, zz - .12), (1.2, 1.4, .2), "arena_o")
    rotulo_banda(o, N, -26.0, 1.4, "БАЙКОНУР", .92, "rotulo_o", .12); rotulo_banda(o, N, 26.0, 1.45, "014", 1.15, "rotulo_o", .1)


def trebol_piso(o, q, R):
    """Trébol pintado en una superficie que se curva: en franjas, para que siga la rampa."""
    g = lambda R0, R1, a0, a1, m, k: o.loft([[q(r * math.cos(t), r * math.sin(t), k) for r in np.linspace(R0, R1, 5)] for t in np.linspace(math.radians(a0), math.radians(a1), max(3, int((a1 - a0) / 13)))], m, tapas=False)
    g(0, R, 0, 360, "negro_p", .0); g(0, R * .92, 0, 360, "peligro_a", .02); g(0, R * .16, 0, 360, "negro_p", .04); [g(R * .26, R * .8, c - 30, c + 30, "negro_p", .04) for c in (90, 210, 330)]


def isla(o):
    o.en("puente", "hull"); c = V([XS, 0]); B = lambda L, *a, **k: caseta(o, sim(L) + c, *a, **k)
    B([(1.2, 9.2), (2.0, 8.2), (2.1, -7.4), (1.4, -8.4)], ZD, ZD + 2.3, .08, luces=(.35, .72), semilla=3); a = B([(1.1, 8.6), (1.9, 7.6), (1.9, -1.0), (1.3, -1.8)], ZD + 2.3, ZD + 4.6, .06, "arena", luces=(.3, .7), semilla=5)
    d = B([(1.2, 8.9), (2.2, 7.7), (2.2, 2.4), (1.5, 1.6)], ZD + 4.6, ZD + 6.0, -.02, techo="arena_o", semilla=6); ventanal(d, (0, 1, 5, 6, 7), .56, .56); e = B([(.9, 6.8), (1.5, 6.0), (1.5, 2.8), (1.0, 2.2)], ZD + 6.0, ZD + 7.6, .1, "arena_o", semilla=8); cupula(o, (XS, 4.6, ZD + 7.6), 1.05)
    icono(de_pared(o, a, 7), 0, .05, 1.3, 1.65, .02); g = B([(.7, -3.0), (1.1, -3.6), (1.1, -5.2), (.7, -5.8)], ZD + 2.3, ZD + 9.3, .05, "hollin", semilla=2); o.cil((XS, RAD[1], ZD + 9.45), .6, .3, "grafito", "z", 14)
    for s in (1, -1):
        palo(o, XS + s * 1.1, 1.0, ZD + 4.6, 5.0, .07); o.caja((XS + s * 2.4, 5.4, ZD + 4.8), (.9, 1.6, .14), "remiendo")
    [estufa(o, (XS + x, y, ZD + z_), 1.9, .24) for x, y, z_ in ((.9, -7.2, 2.3), (-1.0, .4, 4.6))]; farola(o, (XS - 1.1, 7.4, ZD + 6.4), .32); antena_l(o, (XS + .8, 6.2, ZD + 7.6), 2.6)


def plataforma(o):
    """El pozo de lanzamiento: mesa, canaleta de llamas a popa, torre de servicio y depósitos."""
    o.en("puente", "hull"); x, y = PAD; o.cil((x, y, ZD + .06), 4.4, .12, "hollin", "z", 32); q = piso_q(x, y, ZD + .13); [disco(o, q, r, m, k, 32) for r, m, k in ((4.3, "peligro_a", 0), (4.0, "hollin", .005), (2.4, "negro_p", .01))]
    o.torno((x, y, ZD + .12), [(3.0, 0), (2.7, 1.0), (2.1, 1.1), (2.0, .5), (1.7, -.1)], "grafito", "z", 24, tapas=False); o.cil((x, y, ZD + .3), 1.75, .06, "negro", "z", 20)
    for g in range(4):
        w = math.pi / 4 + g * math.pi / 2; o.caja((0, 2.35, .7), (.9, .8, 1.4), "arena_o", b=.08, r=rot("z", math.degrees(w) - 90), t=(x, y, ZD + .12))
    b = Bloque(o, sim([(4.4, -28.0), (4.4, -33.7)]), 5.3, ZB + .02, 0., "arena_o", "arena_o"); [o.caja((u, -33.75, 6.35), (.3, .3, 1.9), "grafito", b=.04) for u in (-4.2, -1.4, 1.4, 4.2)]; [de_pared(o, b, i).placa(0, 0, 1.6, 1.2, "remiendo", .06, .1) for i in (3,) if i < b.n]
    # canaleta: la llama sale por la popa
    F = Cara(o, (0, -34.03, 3.9), X, Z); F.placa(0, .2, 6.6, 2.6, "arena_o", .14, .2); F.placa(0, .2, 5.8, 1.9, "negro", .02, .1, .14); [F.caja(u, .2, .2, 1.9, .16, "grafito", .15) for u in np.linspace(-2.4, 2.4, 7)]
    # torre de servicio roja, con ascensor
    tx, ty = 5.2, -25.4; o.caja((tx, ty, ZD + .4), (2.6, 2.6, .8), "hollin", b=.05); celosia(o, (tx, ty, ZD + .8), 1.35, 1.0, 14.6, 8, 4, .1, "remiendo"); o.caja((tx, ty, ZD + 7.6), (1.0, 1.0, 14.4), "hollin"); o.caja((tx, ty, ZD + 15.6), (2.2, 2.2, .4), "remiendo", b=.04)
    for z_ in (4.4, 8.4, 12.4):
        o.caja((tx - .1, ty, ZD + z_), (2.6, 2.6, .14), "arena_o"); baranda(o, [(tx + 1.2, ty - 1.2, ZD + z_ + .05), (tx + 1.2, ty + 1.2, ZD + z_ + .05)], m="azufre", h=.45, paso=.8, r=.025)
    o.tubo([(tx, ty, ZD + 15.8), (tx, ty, ZD + 18.6)], .07, "acero", 5); o.caja((tx, ty, ZD + 18.6), (.2, .2, .2), "roja"); F = Cara(o, (tx, ty - 1.36, ZD + 10.4), X, Z); F.placa(0, 0, 1.8, 2.4, "hollin", .06, .1); bandera_z(o, lambda u, v, g=0.: F(v * 1.0, -u, .08 + g), 2.2, 1.5)
    for k in range(3):                                            # oxígeno: esferas de siempre
        c = V([-5.4, -30.6 + 2.6 * k, ZD + 1.3]); o.torno(tuple(c), [(math.cos(t) * 1.0, math.sin(t) * 1.0) for t in np.linspace(-1.5, 1.5, 9)], "arena_c", "z", 14, tapas=False); o.torno(tuple(c), [(1.0, -.12), (1.04, -.1), (1.04, .1), (1.0, .12)], "remiendo", "z", 14, tapas=False); [o.tubo([c + V([.75 * a, .75 * b, -.4]), V([c[0] + .85 * a, c[1] + .85 * b, ZD])], .07, "grafito", 4) for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1))]
    o.tubo([(-5.4, -31.2, ZD + .25), (-5.4, -24.6, ZD + .25), (-3.4, -25.4, ZD + .3)], .12, "galva", 6); reactor(o, (-1.6, -32.6, ZD + .85), 5.6, .72, "x"); asta(o, FLAG, 3.4)


def brazo(o):
    """Un pétalo del tulipán: viga de reja con contrapeso, bisagra en el origen, se abre hacia afuera (+Y)."""
    o.en("brazo", "brazo"); H = 7.4
    for s in (1, -1):
        o.tubo([(s * .5, 0, 0), (s * .24, -1.0, H)], .1, "arena_o", 5); o.tubo([(s * .5, .7, .2), (s * .24, -.75, H)], .08, "arena_o", 5)
        for k in range(5):
            f = lambda t, d: V([s * (.5 - .26 * t), (.7 - 1.45 * t) if d else -1.0 * t, H * t + .2 * d * (1 - t)]); o.tubo([f(k / 5, 0), f((k + 1) / 5, 1)], .05, "remiendo", 3)
    for k in range(1, 6):
        t = k / 5; o.tubo([(-(.5 - .26 * t), -1.0 * t, H * t), (.5 - .26 * t, -1.0 * t, H * t)], .06, "remiendo", 4)
    o.caja((0, -1.15, H - .1), (.9, .5, .4), "azufre", b=.05); o.cil((0, .3, 0), .3, 1.5, "grafito", "x", 12); o.caja((0, .9, -.1), (1.1, .9, .8), "hollin", b=.08)


def cohete(o):
    """El cohete de los años cincuenta: cuerpo central y cuatro cónicos pegados. Origen abajo."""
    o.en("cohete", "cohete"); n = 18
    o.torno((0, 0, 0), [(.5, .1), (.52, 5.4), (.74, 7.0), (.74, 9.4)], "arena", "z", n, tapas=False); o.torno((0, 0, 0), [(.6, 9.4), (.6, 9.8)], "grafito", "z", n, tapas=False); o.torno((0, 0, 0), [(.74, 9.8), (.74, 11.0), (.86, 11.3), (.86, 12.9), (.6, 14.0), (.2, 14.9), (.06, 15.1), (.05, HK), (.01, HK)], "arena_c", "z", n, tapas=False)
    [o.tubo([(.68 * math.cos(g), .68 * math.sin(g), 9.4), (.68 * math.cos(g + .39), .68 * math.sin(g + .39), 9.8), (.68 * math.cos(g + .785), .68 * math.sin(g + .785), 9.4)], .04, "grafito", 4) for g in np.arange(8) * math.pi / 4]
    for z0, z1, r, m in ((7.4, 7.8, .755, "remiendo"), (11.4, 11.9, .875, "remiendo"), (12.7, 12.85, .88, "negro_p")):
        o.torno((0, 0, 0), [(r - .01, z0), (r, z0 + .01), (r, z1 - .01), (r - .01, z1)], m, "z", n, tapas=False)
    for g in range(4):
        w = g * math.pi / 2; c, s = math.cos(w), math.sin(w); L = [(.62, 0), (.62, 1.2), (.44, 3.6), (.2, 6.0), (.04, 6.9)]; o.loft([[V([(1.05 - .8 * (z / 6.9) + r * math.cos(t)) * c - r * math.sin(t) * s, (1.05 - .8 * (z / 6.9) + r * math.cos(t)) * s + r * math.sin(t) * c, z]) for t in np.linspace(0, 2 * math.pi, 13)[:-1]] for r, z in L], "arena_o"); o.torno((1.05 * c, 1.05 * s, 0), [(.63, .1), (.65, .12), (.65, .7), (.63, .72)], "remiendo", "z", 12, tapas=False)
        [o.torno((1.05 * c + .28 * a, 1.05 * s + .28 * b, 0), [(.12, .1), (.2, -.32), (.01, -.1)], "hollin", "z", 8, tapas=False) for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1))]; o.caja((1.75, 0, .5), (.5, .05, .8), "remiendo", r=rot("z", math.degrees(w)))
    F = Cara(o, (0, -.87, 12.1), X, Z)
    for g in (45, 135, 225, 315):
        r = rot("z", g); trebol(Cara(o, tuple(r @ V([0, .755, 8.6])), r @ (-X), Z), 0, 0, .4, .01)
    o.en("fuego", "fuego"); o.torno((0, 0, 0), [(.02, -9.0), (.7, -6.0), (1.25, -2.6), (1.5, -.8), (1.2, -.1)], "llama", "z", 14, tapas=False)


def avion(o):
    """Interceptor sin cabina, ala volante con dos derivas. Nariz +Y; origen en la cubierta."""
    o.en("avion", "hull"); k = len(o.partes); c = .55
    o.loft([[V([0, y, c - h * .6]), V([w, y, c - .02]), V([w * .6, y, c + h * .7]), V([0, y, c + h])] for y, w, h in ((2.2, .02, .02), (1.5, .24, .16), (.4, .42, .3), (-1.0, .44, .28), (-1.7, .34, .2))], "arena"); plano(o, [(.36, .9, -1.4, c, .16), (1.9, -.75, -1.45, c, .06)], "arena_c", "arena_o"); o.losa([(-.7, c + .1), (-1.25, c + 1.0), (-1.75, c + 1.0), (-1.6, c + .1)], .34, .39, "remiendo", ch=.01)
    o.malla([(1.2, -.2, c + .1), (1.65, -.62, c + .08), (1.65, -1.2, c + .05), (1.2, -1.2, c + .07)], [(0, 3, 2, 1)], "arena_o"); o.cil((.24, -1.72, c + .04), .15, .2, "hollin", "y", 8); o.tubo([(.6, -.5, .08), (.55, -.5, c)], .04, "acero", 4); o.cil((.6, -.5, .1), .1, .08, "goma", "x", 8); espejar(o, k)
    o.tubo([(0, 1.1, .08), (0, 1.1, c)], .04, "acero", 4); o.cil((0, 1.1, .1), .1, .08, "goma", "x", 8); o.caja((0, 1.25, c + .22), (.16, .3, .1), "lente", b=.02); o.caja((0, -.3, c + .3), (.3, .9, .06), "hollin", b=.02)


def construir():
    o = Obra(); casco(o); cubierta(o); isla(o); plataforma(o); brazo(o); cohete(o); avion(o); kortik(o); radar_v(o, w=3.8, h=1.6); bandera_mar(o, 2.8, 1.75); I = np.eye(4); E = 1.12
    L = [(5.0, 18.0 - 2.9 * k, 58) for k in range(3)] + [(4.9, -3.6 - 3.0 * k, 58) for k in range(3)] + [(-7.0, y, -58) for y in (13.0, 9.6, 1.6, -1.8, -9.8)]
    o.copias["avion"] = [(mat(rot("z", g) * E, (x, y, ZD + .02)), igual) for x, y, g in L] + [(mat(np.eye(3) * E, (x, y, ZD + .02)), lambda h, n=n: f"vuelo_{n}") for n, (x, y, _) in SALEN.items()]
    o.copias |= {"casco": [(I, igual), (ESX, igual)], "radar": [(mat(None, RAD), igual)], "bandera": [(mat(None, V(FLAG) + Z * 3.4), igual)], "cohete": [(mat(None, (*PAD, ZK)), igual)], "fuego": [(mat(None, (*PAD, ZK)), igual)], "brazo": [(mat(rot("z", 45 + 90 * i), V([*PAD, ZK + .2]) + rot("z", 45 + 90 * i) @ V([0, 2.35, 0])), suf(str(i))) for i in range(4)]}
    o.libres = {"fuego"}; BAT.colocar(o); return o


SUBE = 20                                                              # cuadro del despegue
ESCAPES = ()
DISPAROS = tuple(sorted([(c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items()] + [(SUBE - 4 + 5 * i, f"muzzle_fuego_{i % 2}") for i in range(4)]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (FLAG[0], FLAG[1], FLAG[2] + 3.4)), "radar": ("hull", RAD), "cohete": ("hull", (*PAD, ZK)), "fuego": ("cohete", (*PAD, ZK)), "muzzle_fuego_0": ("hull", (0, -34.8, 4.1)), "muzzle_fuego_1": ("hull", (*PAD, ZD + .6))}
    for i in range(4):
        H[f"brazo_{i}"] = ("hull", tuple(V([*PAD, ZK + .2]) + rot("z", 45 + 90 * i) @ V([0, 2.35, 0])))
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.8, ZD + .6))
    BAT.huesos(H); return H


def despegue(t, y0):
    """Carrera, rampa y trepada. t en cuadros desde la salida."""
    if t < 0 or t >= 48:
        return I3, (0, 0, 0), 1.
    if t < 36:
        d = .11 * t * t if t < 14 else 21.6 + 3.1 * (t - 14); y = y0 + d; z = rampa(min(y, L0)) - ZD; k = 0. if y < YR else min(1., (y - YR) / 9); u = max(0., y - L0)
        return rot("x", 21 * k), (0, d, z + .37 * u), 1. if t < 34 else .02
    return I3, (0, 0, 0), .02 if t < 40 else min(1., (t - 39) / 8)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.28); at = a == "attack"
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = despegue(f - f0, y0) if at else (I3, (0, 0, 0), 1.)
    ab = (suave(f, 6, SUBE + 2) - suave(f, 88, 104)) if at else 0.
    for i in range(4):
        R = rot("z", 45 + 90 * i); p[f"brazo_{i}"] = (R @ rot("x", -34 * ab) @ R.T, (0, 0, 0))
    u = f - SUBE; sube = .032 * max(0, u) ** 2.1 if at else 0.; vuela = at and 0 <= u < 46
    p["cohete"] = (I3, (0, 0, sube), 1. if u < 44 else .02) if vuela else (I3, (0, 0, 0), .02 if at and 46 <= u < 62 else min(1., (u - 61) / 14) if at and u >= 62 else 1.)
    p["fuego"] = (I3, (0, 0, 0), (1. + .12 * (f % 2)) if at and -3 <= u < 44 else .02); return p
