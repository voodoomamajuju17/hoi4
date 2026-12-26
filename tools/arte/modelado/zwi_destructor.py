"""Destructor del Indostán, el Chundan: toma el nombre y las proporciones de las canoas de carrera de Kerala, cuarenta metros de largo por uno y medio de ancho. El casco es igual de finito y
corta el agua sin levantar ola; para que no se dé vuelta lleva dos flotadores. En los costados, doce pares de tubos de misiles apuntados hacia adelante y afuera, como los remos de la canoa."""
from zwi_mar import *

N = Casco([(33, .05, .3, 2.7, .55, 5.6), (29, .7, 1.2, 2.5, 1.45, 4.7), (21, 1.7, 2.3, 2.2, 2.5, 4.0), (10, 2.3, 2.9, 2.0, 3.0, 3.6), (-8, 2.4, 3.0, 2.0, 3.1, 3.6), (-20, 2.0, 2.6, 2.1, 2.7, 3.8), (-27, 1.4, 1.9, 2.4, 2.0, 4.4)], 2.2, 44, lanza=4.0, tramo=12)
XF, F0, F1 = 7.3, 5.0, -21.0                                                      # flotadores
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.6, 4.35, 0, .92)], (0, 1.3, .75), (0, 7.2, .75), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 13.6, 5.9, 0, 1.0), ("B", 0, -14.6, 6.1, 180, 1.0)], KOR["eje"], KOR["boca"], amp=30)
INC, RUM, RC, LC = 32., 34., .4, 4.4                                                  # los remos: inclinación, apertura, radio y largo
YC = tuple(8.6 - 2.05 * k for k in range(6))
_R = lambda s: rot("z", -s * RUM) @ rot("x", INC)
def _lugar(s, k, j): return V([s * (3.0 + .0 * j), YC[k] - .3, 4.55 + .92 * j])
_boca = lambda s, k, j: _lugar(s, k, j) + _R(s) @ V([0, LC / 2, 0])
F = {"A": (1, 0, 1, 6), "B": (-1, 1, 1, 22), "C": (1, 2, 1, 38), "D": (-1, 3, 1, 54), "E": (1, 4, 1, 68)}
SAL = Salva([(n, tuple(_lugar(s, k, j)), INC, -s * RUM, c, tuple(_boca(s, k, j) + _R(s) @ V([0, .05, RC])), "x", 116) for n, (s, k, j, c) in F.items()], rumbo_final=8., vuelo=38, v0=.7, v1=3.2, giro=(14, 32))
RAD = (0, -1.7, 12.9)
FLAG = (0, -26.9, 4.4)


def casco(o):
    modelar(o, N); chapas(o, N, 23.0, -26.4, 1.08, 1.7, 5, ("arena",) * 8 + ("rosa2", "remiendo", "hollin"), .06, 2.4, liso=((-9.0, -24.0),)); chapas(o, N, 20.0, -26.4, .34, .92, 3, ("casco2", "casco") * 3 + ("hollin", "hollin", "casco"), .1, 3.0); cinta(o, N, 30.0, -27.0, 1.0, .12)
    insignia(o, N, 27.4, 1.42, 0.48); borda(o, N, 31.4, 15.0, 2.0); ancla(o, N, 27.0, .8)


def flotador(o):
    """El de estribor, con sus dos brazos; el otro es el espejo."""
    o.en("flota", "hull"); L = [(F0 + 2.4, .04, .1, .9), (F0, .42, .62, 1.0), (F0 - 5, .72, .95, 1.0), (F0 - 16, .78, 1.0, 1.0), (F1 + 2, .6, .85, 1.05), (F1, .3, .5, 1.2)]
    S_ = [[V([XF + w * a, y, z + h * b]) for a, b in ((0, -1.1), (.7, -.7), (1, 0), (.72, .72), (.28, 1.0), (-.28, 1.0), (-.72, .72), (-1, 0), (-.7, -.7))] for y, w, h, z in L]; n = len(S_[0])
    for i in range(n):
        o.loft([[q[i], q[(i + 1) % n]] for q in S_][::-1], ("fondo", "casco", "arena", "arena_c", "cubierta", "arena_c", "arena", "casco", "fondo")[i], tapas=False)
    o.malla(S_[-1], [tuple(range(n))[::-1]], "arena_o"); o.malla(S_[0], [tuple(range(n))], "arena_o")
    for y in (-.5, -14.5):                                                             # brazos arqueados
        o.loft([[V([x, y + c, z + d]) for c, d in ((1.0 - .3 * t, 0), (.2, .24), (-1.0 + .3 * t, 0), (0, -.2))] for x, z, t in ((2.2, 3.3, 0), (3.6, 3.7, .3), (5.2, 3.5, .6), (6.6, 2.6, .9), (XF, 1.8, 1.))], "arena_o"); o.tubo([(2.6, y + .9, 3.5), (3.6, y + .88, 3.76), (5.2, y + .8, 3.56), (6.6, y + .7, 2.7)], .07, "acero", 5)
        F_ = Cara(o, (4.4, y, 3.86), X, Y); F_.placa(0, 0, 1.3, .9, "arena", .05, .1)
    for y in (-3.0, -11.0, -17.6):
        o.torno((XF, y, 1.9), [(.34, 0), (.34, .12), (.2, .16), (.2, .5), (.3, .52), (.01, .8)], "arena_o", "z", 10, tapas=False)


def popa(o):
    """Popa de trabajo: hangar bajo del sonar de arrastre y, encima, el mástil de popa inclinado hacia atrás, lo único que quedó de la popa alta de la canoa."""
    o.en("puente", "hull"); b = Bloque(o, sim([(1.5, -22.6), (1.9, -23.2), (1.6, -26.2), (1.3, -26.6)]), 4.0, 5.9, .1, "arena", "cubierta"); cornisa(b, .05, "arena_c"); F = de_pared(o, b, 3); F.rejilla(0, 0, 1.8, 1.0, 5)
    P = lambda t, w, l: [V([a, -24.6 - 3.4 * t + c, 5.8 + 6.2 * t]) for a, c in ((-w * .5, l), (-w, 0), (-w * .5, -l), (w * .5, -l), (w, 0), (w * .5, l))]; o.loft([P(0, 1.0, 1.2), P(.55, .7, .85), P(1., .45, .5)], "arena"); [o.loft([P(t, .94 - .5 * t, 1.12 - .66 * t), P(t + .05, .92 - .5 * t, 1.09 - .66 * t)], "arena_o") for t in (.3, .62)]
    o.caja((0, -26.6, 10.3), (1.7, .3, 1.7), "arena_o", b=.06, r=rot("x", 20)); o.caja((0, -26.42, 10.36), (1.4, .12, 1.4), "antena", r=rot("x", 20)); o.torno((0, -28.0, 12.0), [(.5, 0), (.55, .2), (.5, .5), (.3, .74), (.01, .82)], "arena_c", "z", 14)
    o.caja((0, -27.4, 3.0), (1.7, 1.0, 1.0), "hollin", b=.08); o.cil((0, -28.0, 3.2), .42, 1.4, "acero", "x", 14); o.tubo([(0, -28.4, 3.3), (0, -29.4, 2.4), (0, -30.0, .9)], .07, "negro2", 5); o.torno((0, -30.1, .7), [(.02, 1.0), (.24, .7), (.3, 0), (.26, -.6), (.05, -.9)], "amarillo", "y", 10)
    [o.caja((0, 0, .5), (.06, .4, .5), "amarillo", r=rot("y", g), t=(0, -30.7, .7)) for g in (0, 90, 180, 270)]


def tapa_tubo(o, R):
    """Tapa abombada y lisa, con el cierre arriba."""
    o.torno((0, 0, 0), [(R * 1.08, .0), (R * 1.08, .12), (R * .96, .2), (R * .5, .28), (.01, .3)], "arena_o", "y", 16, tapas=False); o.caja((0, .06, R * 1.1), (.3, .16, .14), "grafito")


def puente(o):
    o.en("puente", "hull"); zc = N.cubierta
    o.cil((0, 20.6, 4.15), 1.6, .55, "arena_o", "z", 22)
    # lomo central, donde se apoyan los remos
    a = palacio(o, sim([(1.4, 15.6), (2.0, 14.4), (2.1, -15.0), (1.5, -16.4)]), 3.6, 5.9, .02, alero=.0, arcos=1.3, paredes=(0, 6, 7, 3, 2, 4)); cornisa(a, .06, "arena_c")
    b = palacio(o, sim([(1.2, 11.6), (1.9, 10.4), (1.9, -4.4), (1.3, -5.4)]), 5.9, 7.9, .04, arcos=1.3)
    c = palacio(o, sim([(1.1, 11.2), (2.2, 9.6), (2.2, 6.2), (1.6, 5.4)]), 7.9, 9.3, -.03, paredes=(2, 3, 4)); ventanal(c, (0, 1, 5, 6, 7), .56, .58)
    chhatri(o, (0, 7.6, 9.3), 1.05, 1.35); m = Bloque(o, sim([(.7, .4), (1.1, -.2), (1.1, -3.0), (.8, -3.6)]), 7.9, 11.4, [.06, .06, .12, .12, .12, .06, .06, .12], "arena", "arena_c"); [m.radar(i, .55, .62) for i in (1, 5, 7, 3)]; cornisa(m, .06, "arena_c"); o.caja((0, RAD[1], 12.0), (.7, .7, 1.4), "arena_o", b=.05); o.cil((0, RAD[1], 12.8), .5, .24, "grafito", "z", 14)
    [palo(o, s * .85, -.6, 11.4, 3.6, .05) for s in (1, -1)]; [farola(o, (s * 1.6, 9.4, 9.6), .26) for s in (1, -1)]
    q = Bloque(o, sim([(.6, -6.6), (1.0, -7.0), (1.0, -10.2), (.6, -10.6)]), 5.9, 8.4, [.0, .0, .05, .24, .05, .0, .0, .1], "ladrillo", "hollin"); cornisa(q, .06, "arena_c"); [o.cil((0, -7.8 - 1.0 * k, 8.5), .28, .4, "hollin", "z", 10) for k in range(2)]
    chhatri(o, (0, -12.4, 5.9), .8, 1.3, 6, radar=False)
    # popa: loto donde baja el helicóptero no tripulado
    helipuerto(o, 0, -19.6, zc, 1.95); bitas(o, N, (29.0, 24.0, -17.4, -24.0), .4); asta(o, FLAG, 2.2)
    nombre(o, N, -19.6, 1.4, "chundan", 1.35, g=.12); nombre(o, N, 11.6, 1.4, "7", 1.0, g=.12)


def remos(o):
    o.en("tubo", "hull"); contenedor(o, LC, RC); o.en("tapon", "tapa"); tapa_tubo(o, RC); o.copias["tubo"], o.copias["tapon"] = [], []
    for s in (1, -1):
        R = _R(s)
        for k in range(6):
            for j in (0, 1):
                p = _lugar(s, k, j); n = next((n for n, (a, b, c, _) in F.items() if (a, b, c) == (s, k, j)), None); o.copias["tubo"].append((mat(R, p), igual)); o.copias["tapon"].append((mat(R, _boca(s, k, j)), SAL.tapa(n)))
    o.en("cuna", "hull")
    for k in range(6):
        for t, h in ((-1.1, .0), (.9, 0)):
            p = _lugar(1, k, 0) + _R(1) @ V([0, t, 0]); o.caja((p[0] - .1, p[1], (3.55 + p[2] - .3) / 2), (.7, .3, max(.2, p[2] - 3.85)), "arena_o", b=.03); q = p + _R(1) @ V([0, 0, .46]); [o.caja((0, 0, 0), (.16, .3, 1.9), "arena_o", r=_R(1), t=tuple(q + _R(1) @ V([x, 0, 0]))) for x in (-.46, .46)]


def construir():
    o = Obra(); casco(o); flotador(o); popa(o); puente(o); remos(o); torre_i(o, 2, 5.6, .16, 1.55, num="7"); kortik(o); radar_v(o, w=2.6, h=1.2); bandera_mar(o, 2.4, 1.5); misil(o, 3.4, .24); SAL.colocar(o)
    for j in ("casco", "flota", "cuna"):
        o.copias[j] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["radar"] = [(mat(None, RAD), igual)]; o.copias["bandera"] = [(mat(None, V(FLAG) + Z * 2.2), igual)]; GR.colocar(o); BAT.colocar(o); return o


ESCAPES = ()
DISPAROS = tuple(sorted(repetir(GR.disparos(4, 9)) + SAL.disparos()))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, FLAG[1], FLAG[2] + 2.2)), "radar": ("hull", RAD)}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(4, 9), ["radar"], ["bandera"], peso=.7); SAL.pose(p, a, f); return p
