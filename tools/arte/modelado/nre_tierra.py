"""Vehículos de tierra de la NRE, el Neo Imperio Romano (2026-12-26, "Rehacer NRE tierra"). Los de noviembre eran juguetes rojos y blancos con ribetes dorados y una cresta de
casco arriba. Estos salen del mismo arsenal que la flota y la fortaleza Castrum:

- Ingeniería de Roma y no su disfraz: hierro negro, rojo sangre, travertino y bronce apagado, este último solo en los cantos. Nada de crestas, columnas ni escudos.
- El blindaje es una lorica segmentata: bandas que montan una sobre otra (`banda`) y se cambian de a una. Los faldones son chapas curvas (`chapa_curva`).
- Las letras son capitales talladas (`capital`), con los números en romanos y la sigla de la legión. El águila va pintada, chica, donde un ejército pinta su insignia.
- Sin gente a la vista. Lo demás es un tanque: rejillas, escotillas, herramientas y luces del mismo kit que el EFE y Nueva Seleucia.

Las claves "arena", "arena_c" y "arena_o" son del kit: acá valen rojo sangre, travertino y hierro. Escala: 3 unidades por metro, frente +Y."""
from efe_tierra import *
from efe_tierra import _v
import efe_tierra as _e
import nre_estilo as _n
from nre_estilo import aguila, camino, vano

MATS = _e.MATS | {
    "arena": _v((112, 33, 31), (90, 27, 27), cu=.5, cb=.1, cm=.4, r=.58, fi=(150, 104, 92), ba=.5), "arena2": _v((86, 27, 28), (72, 24, 25), cu=.5, cb=.1, cm=.4, r=.58, fi=(140, 96, 86), ba=.5),
    "arena_c": _v((176, 164, 140), (158, 145, 122), cu=.5, cb=.14, cm=.5, r=.66, fi=(112, 102, 86), ba=.55), "arena_o": _v((62, 59, 61), (51, 48, 51), cu=.5, cb=.12, cm=.4, r=.54, me=.25, fi=(128, 120, 114), ba=.55),
    "canto": dict(c=(132, 96, 52), r=.44, me=.7, g=.45, s=1., ba=.3, fi=(196, 156, 94)), "grafito": _v((42, 41, 43), r=.55, me=.45, fi=(114, 110, 106), g=.4), "negro2": _v((28, 27, 29), r=.7, me=.2, fi=(80, 76, 74), g=.3),
    "lona": _v((104, 92, 72), (88, 77, 60), r=.95, g=0., cm=1.1, cb=.2), "caja_m": _v((84, 76, 58)), "oruga": _v((62, 59, 57), r=.6, me=.5, fi=(130, 124, 118), g=.6, ba=1., s=.9), "goma": _v((37, 35, 34), r=.92, fi=(66, 62, 58), ba=1.),
    "tubo": _v((56, 54, 56), r=.38, me=.6, fi=(130, 126, 122), g=.4, ba=0.), "vidrio": dict(c=(26, 32, 40), r=.13, me=.4, g=0., s=.25, ba=.08), "lente": dict(c=(118, 42, 30), r=.1, me=.4, g=0., s=.1, ba=0.),
    "marca": pintura((214, 203, 178)), "marca_o": pintura((34, 31, 32)), "sello": pintura((204, 158, 80)) | dict(r=.5, me=.25), "rotulo": pintura((214, 203, 178)), "rotulo_o": pintura((34, 31, 32)),
    "tibia": dict(c=(255, 206, 132), r=.3, g=0., s=0., ba=0.), "tela_r": tela((128, 24, 26), (104, 18, 22)), "fleco": tela((176, 136, 72)), "trav": _v((168, 157, 135), (150, 138, 116), cu=.5, cb=.14, cm=.5), "casco2": _v((38, 35, 38), me=.3),
    "misil": dict(c=(186, 176, 152), r=.5, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.), "naranja": dict(c=(150, 44, 34), r=.5, g=.2, s=.6, ba=0.), "bandera": tela((128, 24, 26)),
}
ANIMS = FASES
SPQR = "S·P·Q·R"
# lo que le faltaba al abecedario de la flota (que solo escribía números y S P Q R)
_S, _arc = _n._S, _n._arco
_n.LETRAS.update({
    "A": (.7, [((.08, 0), (.35, 1), .08), ((.35, 1), (.62, 0), .15), ((.18, .34), (.54, .34), .07), ((-.02, .03), (.2, .03), .06), ((.5, .03), (.74, .03), .06)]),
    "F": (.52, [((.15, 0), (.15, 1), .15), ((.03, .97), (.52, .97), .07), ((.15, .51), (.42, .51), .07), ((.02, .03), (.28, .03), .06)]),
    "E": (.54, [((.15, 0), (.15, 1), .15), ((.03, .97), (.52, .97), .07), ((.15, .51), (.44, .51), .07), ((.03, .03), (.54, .03), .07)]),
    "G": (.76, _arc(.42, .5, .36, .46, 48, 320, 8, .13) + [((.68, 0), (.68, .42), .13), ((.56, .42), (.8, .42), .06)]),
    "O": (.8, _arc(.4, .5, .35, .46, 0, 360, 10, .13)), "T": (.66, [((.33, 0), (.33, 1), .15), ((.02, .95), (.64, .95), .08), *_S(.33)[:1]]),
    "N": (.74, [((.12, 0), (.12, 1), .08), ((.12, 1), (.62, 0), .15), ((.62, 0), (.62, 1), .08), ((.0, .97), (.16, .97), .06), ((.5, .97), (.74, .97), .06), ((0, .03), (.24, .03), .06)]),
    "M": (.9, [((.12, 0), (.18, 1), .08), ((.18, 1), (.45, .1), .14), ((.45, .1), (.72, 1), .08), ((.72, 1), (.78, 0), .15), ((0, .03), (.24, .03), .06), ((.66, .03), (.9, .03), .06)]),
    "B": (.58, [((.13, 0), (.13, 1), .15), *_arc(.2, .75, .25, .2, 90, -90, 4, .11), *_arc(.2, .28, .32, .24, 90, -90, 5, .12), ((.02, .03), (.22, .03), .06), ((.02, .97), (.22, .97), .06)]),
    "D": (.72, [((.13, 0), (.13, 1), .15), *_arc(.18, .5, .46, .46, 90, -90, 7, .13), ((.02, .03), (.22, .03), .06), ((.02, .97), (.22, .97), .06)]),
})


def capital(F, u, v, t, h, m="marca", k=.02, sep=.12, dos=False):
    """Capitales romanas centradas en (u, v) de una Cara, en un juego sin espejar."""
    _n.texto(F.o, F(u, v - h / 2), F.ux, F.uy, t, h, m, k, sep)


def insignia(F, u, v, R, k=.02):
    aguila(F.o, F(u, v), F.ux, F.uy, R, "sello", k)


def lados(o, C, D, k=.0):
    """Las dos Caras de una franja recta del costado, derecha e izquierda, con u que siempre corre hacia la derecha de quien la mira. C abajo y D arriba, a la derecha."""
    C, D = V(C, dtype=float), V(D, dtype=float); e = V([-1., 1, 1]); return tuple(Cara(o, (c + d) / 2 + unir(np.cross(u, d - c)) * k, u, d - c) for c, d, u in ((C, D, Y), (C * e, D * e, -Y)))


def partir(v, F):
    """Las caras de cuatro puntas, cortadas por su diagonal corta: así el casco y las bandas que lo cubren se doblan igual, y también igual de los dos lados."""
    v = V(v, dtype=float); out = []
    for c in F:
        if len(c) != 4:
            out.append(list(c)); continue
        a, b, d, e = c; out += [[a, b, d], [a, d, e]] if np.linalg.norm(v[a] - v[d]) <= np.linalg.norm(v[b] - v[e]) + 1e-6 else [[a, b, e], [b, d, e]]
    return out


def _hacia_afuera(o, P, F, m, c):
    """Malla con todas las caras mirando lejos de la línea que pasa por c a lo largo del vehículo."""
    P = V(P, dtype=float); A = []
    for f in partir(P, F):
        q = P[list(f)]; n = np.cross(q[1] - q[0], q[-1] - q[0]); d = q.mean(0) - V(c); d[1] = 0; A.append(f if n @ d > 0 else f[::-1])
    o.malla(P, A, m)


def banda(o, P, y0, y1, b0, m="arena", g0=.03, g1=.2, n=5, canto="canto", fleje=.1, b1=1.):
    """Banda de lorica de lado a lado de una Piel: arranca al ras en y0 (adelante) y termina levantada en y1, con el canto a la vista. Desde b0 (abajo) hasta el centro."""
    M = P.B[len(P.B) // 2]; J = [(j, 1.) for j in range(1, len(M)) if b0 + .02 < M[j] <= b1 + 1e-6]; j0 = J[0][0]; J = [(j0, float((b0 - M[j0 - 1]) / (M[j0] - M[j0 - 1])))] + J

    def punto(y, j, u, g):                                                                                                   # sobre las aristas del casco, para que no asome entre las bandas
        i = int(np.clip(np.searchsorted(-P.ys, -y) - 1, 0, len(P.ys) - 2)); t = float(np.clip((P.ys[i] - y) / (P.ys[i] - P.ys[i + 1]), 0, 1)); f = lambda A, k: A[k][j - 1] * (1 - u) + A[k][j] * u
        return f(P.G, i) * (1 - t) + f(P.G, i + 1) * t + P.normal(y, min(1., f(P.B, i) * (1 - t) + f(P.B, i + 1) * t)) * g
    fila = lambda y, g: [punto(y, j, u, g) * V([-1, 1, 1]) for j, u in J] + [punto(y, j, u, g) for j, u in J[::-1]]; B = J
    c = P(y0, .5)[2] * .5 + P(y0, .1)[2] * .5; k = 2 * len(B); T = [(i, i + 1, k + i + 1, k + i) for i in range(k - 1) if i != len(B) - 1 or b1 < 1]
    a = (y0 - y1); yf = y1 + min(fleje, a * .3); gf = g1 - (g1 - g0) * min(fleje, a * .3) / a
    _hacia_afuera(o, fila(y0, g0) + fila(yf, gf), T, m, (0, 0, c)); _hacia_afuera(o, fila(yf, gf + .012) + fila(y1, g1 + .012), T, canto, (0, 0, c))
    F = fila(y1, g1 + .012) + fila(y1, -.04); o.malla(F, T, canto); o.malla(F, [t[::-1] for t in T], canto)                  # el escalón de atrás
    for j in (0, k - 1):                                                                                                     # las puntas de abajo
        q = [fila(y0, g0)[j], fila(y1, g1)[j], fila(y1, -.04)[j], fila(y0, -.04)[j]]; o.malla(q, [(0, 1, 2, 3), (3, 2, 1, 0)], canto)

    def faceta(i, s=1):
        """Cara de la banda entre las aristas i e i + 1 (de abajo arriba), del lado s; u corre hacia la derecha de quien la mira."""
        A, C = ([punto(y, *J[n], g) * V([s, 1, 1]) for n in (i, i + 1)] for y, g in ((y1, g1), (y0, g0)))
        F = Cara.entre(o, A[0], C[0], C[1], A[1]) if s > 0 else Cara.entre(o, C[0], A[0], A[1], C[1]); return F.sobre(abs(float((A[0] - F.c) @ F.n)) + .004)       # la cara es apenas alabeada: se apoya en su punto más alto
    return faceta


def chapa_curva(o, x, y0, y1, z0, z1, m="arena", panza=.16, caida=.06, sale=0., nu=4):
    """Faldón del costado derecho: chapa combada hacia afuera, con el canto de bronce abajo y a los lados. `sale`: cuánto más afuera queda su borde de atrás."""
    ym, L = (y0 + y1) / 2, y0 - y1
    lamina_curva(o, lambda u, v, g: V([x + panza * (1 - u * u) + caida * v + sale * (1 - u) / 2 + g, ym + L / 2 * u, z1 - (z1 - z0) * v]), m, True, nu, 1, .08, z1 - z0, L)


def arco_vidrio(F, u, v, w, h, prof=.1, m="arena_c", luz=False, k=5):
    """Ventana blindada en arco: el paño de travertino, el hueco y el vidrio (o la luz de adentro). (u, v): medio del pie."""
    o = F.o; r = w * .36; hs = h * .9 - r - h * .12
    o.malla([F(u + a, v + b, .015) for a, b in ((-r, h * .12), (r, h * .12), (r, h * .9), (-r, h * .9))], [(0, 1, 2, 3)], "tibia" if luz else "vidrio")
    C = [(a, b + h * .12 if i not in (0, len(C0) - 1) else h * .12, c, d) for C0 in (camino(r, hs, w / 2, h, k=k),) for i, (a, b, c, d) in enumerate(C0)]
    vano(o, F(u, v), F.ux, F.uy, C, prof, m, "negro2"); o.malla([F(u + a, v + b, prof) for a, b in ((-w / 2, 0), (w / 2, 0), (r, h * .12), (-r, h * .12))], [(0, 1, 2, 3)], m)
    F.caja(u, v + h * .07, r * 2.2, h * .04, .05, "canto", prof, .01); F.caja(u, v + h * .5, .05, h * .7, .04, "grafito", .02)


def reja_arco(F, u, v, w, h, n=5, m="arena_o"):
    """Salida de motor en medio punto: rejas verticales detrás de un arco."""
    o = F.o; r = w * .4; vano(o, F(u, v), F.ux, F.uy, camino(r, h * .92 - r, w / 2, h, k=6), .12, m, "negro2", canto=True); o.malla([F(u + a, v + b, .012) for a, b in ((-r, 0), (r, 0), (r, h * .9), (-r, h * .9))], [(0, 1, 2, 3)], "hueco")
    for i in range(n):
        x = r * ((i + .5) / n * 2 - 1); H = h * .92 - r + math.sqrt(max(0, r * r - x * x)); F.caja(u + x, v + H / 2, r * .16, H, .06, "grafito", .02)


def vexillum(o, hueso, w=1.35, h=1.5, t="XII"):
    """El estandarte cuadrado de un destacamento, colgado de su travesaño, con el número de la legión. Origen en el centro del travesaño."""
    labaro(o, "vexillum", hueso, w, h, "tela_r", lambda E: _pinta_vex(o, E, h, t), n=5, fleco="fleco")


def _pinta_vex(o, E, h, t):
    """El águila y el número, cada uno en el plano que tiene la tela a su altura."""
    def marco(y, d=.05):
        c = E(0, y); return c, unir(E(.1, y) - c), unir(E(0, y + d) - E(0, y - d))
    c, a, b = marco(h * .12); aguila(o, c, a, b, h * .27, "sello", .015); c, a, b = marco(-h * .31); _n.texto(o, c - b * h * .1, a, b, t, h * .2, "sello", .012, .16)


def ondear(p, w, h="vexillum", k=1.):
    p[h] = (rot("x", k * (5 * math.sin(w) + 2.5 * math.sin(2 * w + 1))) @ rot("z", k * 5 * math.sin(w + .7)), (0, 0, 0))


def cable(o, P):
    o.tubo(P, .055, "acero", 6)


def flejes(o, y0, L, n, R, r2=None, m=("arena_o", "arena")):
    """Camisa del cañón por anillos solapados, cada uno un poco más ancho atrás: la misma idea que las bandas."""
    r2 = r2 or R; d = L / n
    for i in range(n):
        a, b = (R + (r2 - R) * k / n for k in (i, i + 1)); y = y0 + d * i; o.torno((0, y, 0), [(b * .7, d + .02), (b, d), (a * 1.13, .1), (a * 1.13, 0), (a * .7, 0)][::-1], m[i % len(m)], "y", 16, tapas=False); o.torno((0, y - .01, 0), [(a * .7, 0), (a * 1.17, 0), (a * 1.17, .1), (a * 1.0, .11)], "canto", "y", 16, tapas=False)


def freno(o, y, r, m="tubo"):
    """Freno de boca con dos ventanas por lado."""
    o.torno((0, y, 0), [(r, 0), (r * 1.55, .12), (r * 1.55, 1.25), (r * 1.3, 1.36), (r * .62, 1.36), (r * .62, .8)], m, "y", 14, tapas=False); o.cil((0, y + .82, 0), r * .64, .04, "hueco", "y", 10); o.torno((0, y + 1.14, 0), [(r * 1.5, 0), (r * 1.66, .02), (r * 1.66, .16), (r * 1.5, .18)], "canto", "y", 14, tapas=False)
    for s in (1, -1):
        for d in (.36, .78):
            o.caja((s * r * 1.5, y + d, 0), (r * .16, .26, r * 1.3), "hueco")
