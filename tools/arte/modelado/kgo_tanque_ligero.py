"""Tanque ligero del Kongo, la Mami Wata: el espíritu del agua lleva una serpiente en los hombros y un espejo en la mano. Este lleva un láser. Casco de piragua, angosto y con la proa
levantada, de chapa remachada como los vapores del río; nada entre los pantanos con dos hélices entubadas y sale del agua tirando. En la torre, un cañón automático de 57 mm y, en su
propia rótula, el espejo del láser que baja drones y ciega miras. La serpiente está pintada a mano, como los carteles de Kinsasa, y no hay dos iguales."""
from kgo_tierra import *

VISTAS = {"tres_cuartos": ((-34, 52, 19), (0, 1.6, 2.8), 84), "arriba": ((-26, 34, 50), (0, .8, 2.2), 78), "costado": ((62, 6, 9), (0, 1.4, 3), 90), "atras": ((36, -46, 22), (0, -.4, 2.9), 86)}
R = .92
RU = tuple(5.2 - 2.35 * i for i in range(6))
OR = Cadena([(-8.6, 2.0, .85), (7.4, 2.2, .8), (RU[0], R + .28, R + .09), (RU[-1], R + .28, R + .09)], n=56, ancho=1.45, ruedas=RU, R=R, XO=3.55)
TORRE, CANON, LC = (0, -1.4, 5.0), (0, 2.3, 1.05), 8.2
ESPEJO = (1.75, -.5, 3.0)                                               # rótula del láser, desde la torre
FLAG = (-2.4, -9.6, 8.1)
KH = 6.                                                                 # el haz se modela chico y el hueso lo agranda: si no, el juego lo cuenta en el largo y achica el tanque
# casco de piragua: (y, media manga abajo, borda, medio puente, z fondo, z borda, z puente)
E = [(14.4, .12, .3, .1, 4.8, 5.7, 5.75), (13.2, .6, 1.25, .8, 3.8, 5.2, 5.3), (11.2, 1.6, 2.5, 1.8, 3.1, 4.75, 4.95), (8.2, 2.9, 3.6, 2.6, 3.0, 4.5, 4.85), (4.5, 3.95, 4.4, 3.1, 3.12, 4.4, 4.85), (0., 4.15, 4.55, 3.2, 3.12, 4.4, 4.85), (-5., 4.15, 4.55, 3.2, 3.12, 4.4, 4.85), (-10., 3.85, 4.25, 3.0, 3.2, 4.45, 4.8)]


def casco(o):
    o.en("casco", "hull"); pt = coraza(o, E, "arena_o", ["arena", "arena_c", "arena", "arena", "arena", "arena", "arena"], ["arena_c", "arena", "arena", "arena", "arena", "arena", "arena_o"], e=.09, ch=.035, junta=.012, falda="arena_o")
    o.loft([[V([x, y, z]) for x, z in ((0, zf), (a, zf), (a + .1, z1), (0, z1))] for y, a, zf, z1 in ((13.4, .3, 3.4, 4.4), (11.0, 1.0, 2.0, 3.6), (7.6, 1.8, 1.15, 3.6), (-8.4, 1.9, 1.1, 3.6), (-10.0, 1.8, 2.0, 3.6))], "arena_o")
    B = [V([b, y, z]) + V([.1, 0, .0]) for y, _, b, _, _, z, _ in E]; o.tubo(B, .13, "cobre", 6)                 # verdugillo de cobre a lo largo de la borda
    for i in range(1, 7):                                               # hileras de remaches y cuadernas
        a, b, c = pt(i, 1), pt(i, 2), pt(i, 3); o.tubo([a + V([.1, 0, 0]), b + V([.14, 0, 0]), c + V([0, 0, .12])], .07, "arena_o", 5)
        for (p0, p1) in ((pt(i, 1), pt(i, 2)), ):
            for k in range(1, 4):
                q = p0 + (p1 - p0) * k / 4; [o.bulon(q + V([.1, d, 0]), (1, 0, -.2), "clavo", .06, .05) for d in (.22, -.22)]
    f = lambda i, j, k=.1: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    for i, sm in ((4, 2), (5, 6)):                                      # la guarda, entre la borda y el puente
        F = f(i, 2); kuba(o, F.q(0, 0, .02), F.w - .25, F.h * .72, .5, sm)
    F = f(6, 2); F.rejilla(0, 0, F.w * .72, F.h * .7, 8, vert=True); casco_minero(o, (1.7, 9.7, 5.4), (0, 1, .05), .9); o.tubo([(2.0, 9.4, 4.85), (2.1, 10.0, 5.45), (1.9, 9.6, 5.9), (1.35, 9.6, 5.9), (1.3, 9.4, 4.95)], .05, "acero", 5)
    # popa: hélice entubada, timón y argolla
    o.torno((2.4, -10.2, 2.75), [(.72, .3), (.95, .2), (1.0, -.9), (.86, -1.0), (.78, -.6)], "arena_o", "y", 18, tapas=False); o.torno((2.4, -10.2, 2.75), [(1.02, -.6), (1.02, -.8)], "cobre", "y", 18, tapas=False); o.cil((2.4, -10.6, 2.75), .22, .8, "cobre", "y", 10)
    for g in range(5):
        o.caja((0, 0, .48), (.36, .06, .62), "cobre", r=rot("y", 72 * g) @ rot("z", 32), t=(2.4, -10.75, 2.75))
    o.caja((2.4, -11.4, 2.75), (.08, .5, 1.5), "arena_o"); o.cil((2.4, -10.15, 2.75), .74, .04, "hueco", "y", 16); o.caja((3.7, -10.12, 3.9), (.4, .1, .18), "roja", b=.02)
    for y in (6.6, 2.2, -2.4, -7.0):                                    # guardabarros corto con trabas
        o.caja((4.5, y, 2.95), (.5, 4.2, .1), "arena_o", b=.02); o.caja((4.72, y, 2.66), (.07, 4.1, .55), "goma")


def serpiente(o, pt, s):
    """La serpiente, del verdugillo para abajo: cuerpo que ondea y la cabeza en la proa. Se pinta por lado, sobre la falda del casco."""
    o.en("puente", "hull"); T = [(y, a, b, zf, zb) for y, a, b, _, zf, zb, _ in E]
    def q(y, v, g=.0):
        i = next(i for i in range(len(T) - 1) if T[i + 1][0] <= y + 1e-6); A, B = T[i], T[i + 1]; t = (A[0] - y) / (A[0] - B[0]); a, b, zf, zb = (A[k] * (1 - t) + B[k] * t for k in (1, 2, 3, 4)); n = unir(V([zb - zf, 0, -(b - a)])); p = V([a + (b - a) * v, y, zf + (zb - zf) * v]) + n * (.115 + g); return p * V([s, 1, 1])
    Y0 = np.concatenate([[13.05, 12.95, 12.75, 12.5, 12.2, 11.95], np.linspace(11.7, -9.3, 57)]); cen = lambda y: .5 + .24 * math.sin((12 - y) * 1.05); anc = lambda y: .15 * min(1, .35 + (y + 9.3) / 5) if y < 11.8 else float(np.interp(y, [11.8, 12.2, 12.5, 12.95, 13.05], [.13, .2, .23, .12, .05]))
    for w, m, k in ((1.45, "kuba_o", 0.), (1., "oro_p", .006)):
        P = [(y, cen(y), anc(y) * w) for y in Y0]; v = [q(y, c - h, k) for y, c, h in P] + [q(y, c + h, k) for y, c, h in P]; n = len(P); F_ = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; A = v[0], v[1], v[n]; fuera = np.cross(A[1] - A[0], A[2] - A[0])[0] * s > 0; o.malla(v, F_ if fuera else [c[::-1] for c in F_], m)
    for i in range(8, 60, 2):                                           # rombos del lomo
        y = Y0[i]; c, h = cen(y), anc(y) * .72; L = [q(y + .2, c, .012), q(y, c + h, .012), q(y - .2, c, .012), q(y, c - h, .012)]; o.malla(L if np.cross(L[1] - L[0], L[2] - L[0])[0] * s > 0 else L[::-1], [(0, 1, 2, 3)], "tukula" if i % 4 else "verde_b")
    L = [q(y, cen(12.5) + d, .012) for y, d in ((12.42, .02), (12.62, .02), (12.62, .13), (12.42, .13))]; o.malla(L if np.cross(L[1] - L[0], L[2] - L[0])[0] * s > 0 else L[::-1], [(0, 1, 2, 3)], "rojo_p")


def puente(o):
    o.en("puente", "hull"); [serpiente(o, None, s) for s in (1, -1)]
    # roda con su argolla y la cruz fundida; tapa del chofer; cofre y soga
    o.tubo([(0, 14.45, 4.7), (0, 14.62, 5.7), (0, 14.3, 6.15)], .17, "cobre", 7); o.tubo([(0, 14.3, 6.1), (0, 13.9, 6.3), (0, 13.6, 5.9)], .08, "acero", 6)
    T = Cara.entre(o, (-1.6, 8.4, 4.86), (1.6, 8.4, 4.86), (1.2, 11.0, 4.95), (-1.2, 11.0, 4.95), .1); cruceta(T, 0, .1, .85, k=.02, e=.15)
    for s in (1, -1):                                                   # rompeolas en V, con la mirada de la figura pintada; pértigas y soga en el puente
        q = [V([s * .06, 8.35, 4.82]), V([s * 2.75, 7.15, 4.8]), V([s * 2.75, 6.95, 5.45]), V([s * .06, 8.15, 5.6])]; w = q if s < 0 else q[::-1]; o.malla([*w, *(p - V([0, .1, 0]) for p in w)], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (2, 1, 5, 6)], "arena_c"); o.tubo([q[3], q[2]], .06, "cobre", 5)
        F = Cara.entre(o, *(q if s < 0 else [q[1], q[0], q[3], q[2]]), .02); kuba(o, F.q(0, 0, .01), F.w - .5, F.h * .6, .3, 7)
        o.tubo([(s * 2.75, -5.2, 5.05), (s * 2.75, 1.8, 5.05)], .07, "madera", 6); [o.caja((s * 2.75, y, 4.97), (.3, .16, .3), "grafito") for y in (-3.6, .6)]
    T = Cara(o, (0, 6.0, 4.95), X, Y); T.escotilla(0, 0, .8, "arena_c", 3); T = Cara(o, (0, 3.0, 4.95), X, Y); T.tapa(2.2, 1.6); T.tapa(-2.2, 1.6)
    F = Cara.entre(o, (-2.6, -10.0, 4.8), (2.6, -10.0, 4.8), (2.6, -5.6, 4.85), (-2.6, -5.6, 4.85), .1); [F.rejilla(s * 1.3, .5, 2.0, 2.2, 8) for s in (1, -1)]
    o.cil((0, TORRE[1], TORRE[2] - .03), 2.55, .24, "grafito", "z", 28)
    bidones(o, (1.4, -9.35, 4.9), 3); saco(o, (-1.0, -9.35, 4.88), 2.0, 1.3, .9, "bulto2"); o.tubo([(FLAG[0], FLAG[1], 4.7), (FLAG[0], FLAG[1], FLAG[2] + .1)], .05, "acero", 6)
    # caño de respiración: para cruzar por el fondo
    o.cil((2.7, -5.4, 6.6), .28, 3.8, "arena_o", "z", 10); o.torno((2.7, -5.4, 8.4), [(.28, 0), (.42, .08), (.42, .4), (.2, .55), (.01, .55)], "arena_c", "z", 10, tapas=False); [o.torno((2.7, -5.4, z), [(.29, 0), (.33, .02), (.33, .12), (.29, .14)], "cobre", "z", 10, tapas=False) for z in (5.2, 7.2)]
    F = Cara(o, (0, -10.12, 3.8), X, Z); F.placa(0, .1, 2.2, 1.0, "arena", .07, .12); rotulo(o, F.q(0, .1, .09), "KGO 7", .55)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes)
    pt = coraza(o, [(2.9, .9, 1.3, .8, .15, .8, 1.75), (1.5, 1.9, 2.4, 1.6, .1, .85, 2.3), (-1.8, 2.1, 2.6, 1.7, .1, .85, 2.3), (-4.4, 1.7, 2.1, 1.5, .5, 1.05, 2.0)], "arena_o", ["arena_c", "arena", "arena"], ["arena_c", "arena", "arena"], e=.12, ch=.045, junta=.015)
    for i, sm in ((0, 3), (1, 5)):
        F = Cara.entre(o, pt(i + 1, 2), pt(i, 2), pt(i, 3), pt(i + 1, 3), .12); nkondi(F, 0, 0, F.w - .3, F.h - .25, .46, .62, sm)
    F = Cara.entre(o, pt(3, 2), pt(2, 2), pt(2, 3), pt(3, 3), .12); kuba(o, F.q(0, 0, .02), F.w - .4, F.h * .7, .5, 12); lanzahumo(o, (2.35, .3, .55), -60, 3, False, .75)
    espejar(o, k0)
    o.caja((0, 2.7, 1.05), (1.5, .8, 1.3), "arena_o", b=.1); T = Cara(o, (0, 0, 2.42), X, Y); T.escotilla(-.85, -.3, .7, "arena_c", 5); T.tapa(.0, 1.0, .2)
    canasto(o, (0, -5.1, .75), (3.6, 1.2, 1.0), False); o.cil((0, -5.1, 1.25), .42, 3.2, "lona", "x", 9, b=.1); lokole(o, (-.2, -5.1, 1.95), 3, 1.9, .36); antena_l(o, (-1.3, -3.8, 2.0), 4.0)
    # zócalo del espejo
    x, y, z = ESPEJO; o.cil((x, y, 2.5), .62, .3, "arena_o", "z", 14, b=.04)


def armas(o):
    o.en("canon", "canon"); o.torno((0, 0, 0), [(.35, -.5), (.62, -.2), (.66, .2), (.5, .5)], "arena_o", "y", 16); o.caja((0, .95, 0), (.7, 1.4, .7), "arena_c", b=.09); o.cil((0, 1.2 + (LC - 1.6) / 2, 0), .17, LC - 1.4, "tubo", "y", 12); o.torno((0, 1.7, 0), [(.2, 0), (.3, .05), (.27, 1.9), (.18, 2.0)], "arena_o", "y", 14, tapas=False)
    o.torno((0, LC - .9, 0), [(.18, 0), (.3, .05), (.3, .85), (.24, .9), (.1, .9), (.1, .2)], "grafito", "y", 12, tapas=False); [o.caja((s * .27, LC - .9 + d, 0), (.08, .16, .24), "hueco") for d in (.25, .55) for s in (1, -1)]; o.torno((0, LC - 1.3, 0), [(.18, 0), (.24, .02), (.24, .2), (.18, .22)], "cobre", "y", 12, tapas=False)
    # el espejo: horquilla y tambor
    o.en("espejo", "espejo"); o.cil((0, 0, -.62), .5, .3, "grafito", "z", 14)
    for s in (1, -1):
        o.losa([(-.4, -.55), (.4, -.55), (.24, .5), (-.24, .5)], s * .8 - (.16 if s > 0 else 0), s * .8 + (.16 if s < 0 else 0), "arena_c", ch=.03); o.cil((s * .84, 0, .12), .2, .12, "cobre", "x", 10)
    o.cil((0, -.05, .12), .6, 1.1, "arena_o", "y", 18, b=.08); o.caja((0, -.7, .12), (.6, .3, .6), "grafito", b=.05); nkisi(Cara(o, (0, .5, .12), -X, Z), 0, 0, .42, -.12)
    o.en("haz", "haz"); k = 1 / KH; o.tubo([(0, 0, 0), (0, 24 * k, 0)], .09 * k, "arco", 6); o.torno((0, 0, 0), [(.3 * k, 0), (.16 * k, .7 * k), (.09 * k, 1.6 * k)], "arco2", "y", 8)


def construir():
    o = Obra(); casco(o); puente(o); torre(o); armas(o); OR.modelar(o, cubo="cobre", disco="arena_o"); T = V(TORRE)
    panio(o, "bandera", "bandera", 2.6, 1.65, [(0, 1, 0, 1, "verde_b")], lambda E_: bandera_q(o, E_, 2.6, 1.65))
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["puente"] = [(np.eye(4), igual)]; o.copias["torre"] = [(mat(None, T), igual)]; o.copias["canon"] = [(mat(None, T + V(CANON)), igual)]; o.copias["espejo"] = [(mat(None, T + V(ESPEJO)), igual)]
    o.copias["haz"] = [(mat(None, T + V(ESPEJO) + V([0, .7, .12])), igual)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]; o.libres = {"haz"}
    return o


ESCAPES = ()
TIROS = (10, 13, 16, 19, 46, 49, 52, 55)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)
SALTA = {"attack": {"haz": (*range(27, 33), *range(62, 67))}, "idle": {"haz": ()}, "move": {"haz": ()}}


def huesos():
    T, c, e = V(TORRE), V(TORRE) + V(CANON), V(TORRE) + V(ESPEJO); H = {"hull": (None, (0, 0, 2.6)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LC + .1, 0]))), "espejo": ("torre", tuple(e)), "haz": ("espejo", tuple(e + V([0, .7, .12]))), "bandera": ("hull", FLAG)}
    OR.huesos(H); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1.2, TIROS, .05); s = math.sin
    p["torre"] = (rot("z", 22 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (rot("x", 3 + 3 * s(w - 1.57)) if a == "idle" else I3, (0, 0, 0)); g, e = (70 * s(w + 1) , 20 + 12 * s(2 * w)) if a == "idle" else (0., 0.)
    if a == "attack":
        p["torre"] = (rot("z", 12 * suave(f, 0, 8) - 26 * suave(f, 22, 42) + 14 * suave(f, 58, 71)), (0, 0, 0)); p["canon"] = (rot("x", 4 * (suave(f, 0, 8) - suave(f, 58, 71))), (0, rafaga(f, TIROS, .3), 0))
        g = 48 * suave(f, 16, 26) - 100 * suave(f, 36, 58) + 52 * suave(f, 67, 71.9); e = 24 * suave(f, 16, 26) + 14 * suave(f, 36, 58) - 38 * suave(f, 67, 71.9)
    p["espejo"] = (rot("z", g) @ rot("x", e), (0, 0, 0)); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0)); chispas(p, f, SALTA[a], giro=0); p["haz"] = (I3, (0, 0, 0), KH if f in SALTA[a]["haz"] else .01); OR.pose(p, a, t)
    return p
