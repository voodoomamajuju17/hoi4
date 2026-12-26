"""Marina de los Señores de la Guerra del Indostán (2026-12-26). En la playa de Alang se desguazó durante un siglo la mitad de los barcos del mundo; cuando el mundo dejó de pagar por el
desguace, los señores de la guerra dieron vuelta el negocio y empezaron a armarlos. De ahí sale toda la flota. Lo que se repite:

- Son buques de guerra gastados, no carrozas: casco gris azulado y la banda alta de rosa de Jaipur, ya desteñido por el sol y la sal.
- Lo indio va en la arquitectura y en la pintura, nunca en la silueta (2026-12-26: "demasiado caricatura están algunos"). Pisos de puente con troneras de arco (`palacio`), aleros contra el
  sol (`chajja`), balcones blindados (`jharokha`) y algún radomo sobre columnas (`chhatri`). Ni ojos, ni guirnaldas, ni flores.
- Nombre y número en hindi (`nombre`) y la rueda de la bandera, chica, en la proa (`insignia`).

Nadie a la vista. Los materiales tienen los nombres del kit de Eurasia (`zwe_mar`) y otros colores, así las piezas comunes (kortik, radar_v, contenedor) salen pintadas de acá."""
from zwe_mar import *
from zwe_mar import _h as _hz
from zwi_tierra import MATS as _Z
from zwi_tierra import pintura
from zwi_tierra import arco_p, bandera_i, cuspide, filete, hindi, rueda_p

_h = lambda c, c2=None, **k: _hz(c, c2, **{**dict(mu=0, fi=(126, 112, 100), g=.7), **k})
MATS = MATS | {n: {a: b for a, b in v.items() if a != "bc"} | {"ba": 0.} for n, v in _Z.items()} | {
    "casco": _h((60, 64, 74), (52, 56, 66)), "casco2": _h((48, 51, 60), (42, 45, 53)), "fondo": dict(c=(98, 46, 38), r=.78, g=.7, s=1.2, ba=0.), "faja": dict(c=(32, 32, 36), r=.7, g=.4, s=1., ba=0.),
    "arena": _h((140, 106, 92), (124, 93, 80)), "arena_c": _h((158, 149, 132), (143, 134, 118)), "arena_o": _h((66, 69, 77), (57, 60, 68)), "rosa2": _h((122, 90, 78), (108, 80, 70)), "escama": _h((104, 54, 48), (90, 47, 42)), "violeta": _h((62, 82, 80), (54, 71, 70)),
    "cubierta": _h((70, 78, 76), (61, 69, 67), g=.7, pan=1.1), "vuelo": _h((64, 68, 70), (56, 60, 62), g=.6, pan=1.2), "remiendo": _h((112, 62, 52), (98, 54, 46), ox=.3, fi=(156, 112, 94)), "hollin": _h((52, 52, 56), (45, 45, 49), ox=.24), "tapa": _h((136, 130, 116)), "jade": _h((66, 69, 77)), "antena": _h((58, 62, 66), g=.3),
    "amarillo": _h((158, 124, 62), (140, 108, 54)), "naranja2": _h((146, 92, 58), (128, 80, 50)), "estanque": dict(c=(38, 60, 64), r=.3, me=.1, g=0., s=.3, ba=0., fi=(48, 72, 76)), "goma2": _h((52, 54, 58), (44, 46, 50), g=.3, pan=0, ox=.05, fi=(78, 80, 84)), "goma3": _h((62, 66, 70), (54, 58, 62), g=.3, pan=0, ox=.05, fi=(86, 88, 92)),
    "bronce": dict(c=(104, 86, 58), c2=(84, 70, 48), cm=1.2, cu=.45, cb=.3, r=.5, me=.55, g=.7, s=1., ba=0., fi=(160, 138, 98)), "bronce_o": dict(c=(92, 78, 56), c2=(74, 63, 46), cm=1.2, cu=.45, cb=.3, r=.5, me=.55, g=.7, s=1., ba=0., fi=(150, 130, 94)), "canto": _h((118, 110, 98)), "piedra": _h((126, 114, 98), (110, 100, 86)), "ladrillo": _h((112, 78, 66), (100, 70, 60)),
    "cal_p": pintura((176, 167, 146)), "rubia_p": pintura((112, 52, 46)), "azafran_p": pintura((164, 108, 58)), "indigo_p": pintura((48, 50, 66)), "petroleo_p": pintura((48, 74, 72)), "rosa_p": pintura((150, 104, 86)),
}


# -- casco --------------------------------------------------------------------------------------------------------------

def nombre(o, N, y, u, txt, h, m="cal_p", sombra="rubia_p", g=.14, lados=(1, -1)):
    """Palabra plana apoyada en la banda (curvada con el casco, la sombra se mete adelante de la letra)."""
    for s in lados:
        p, n, a, b = N.marco(y, u); e = V([s, 1, 1]); F = Cara(o, (p + n * g) * e, a * e * s, b * e); hindi(o, F.q(0, 0, 0), txt, h, m, sombra)


def insignia(o, N, y, u, R, g=.08):
    """La rueda de la bandera en la amura derecha."""
    p, n, a, b = N.marco(y, u); rueda_p(o, Cara(o, p + n * g, a, b).q(0, 0, 0), R)


def cinta(o, N, y0, y1, u, w=.1, m="cal_p", g=.03):
    """Raya de cal a lo largo de la banda derecha."""
    f = lambda y, d: (lambda q: q[0] + q[1] * g)(N.marco(y, u + d)); o.loft([[f(y, -w / 2), f(y, w / 2)] for y in N.y if y1 <= y <= y0], m, tapas=False)



# -- palacio ---------------------------------------------------------------------------------------------------------------

def palacio(o, planta, z0, z1, incl=.04, m="arena", techo="cubierta", arcos=1.2, alero=.3, paredes=None, h=.62):
    """Un piso del puente con troneras de arco y alero. arcos: separación entre troneras."""
    b = Bloque(o, planta, z0, z1, incl, m, techo); H = z1 - z0
    for i in range(b.n):
        w = b.ancho(i)
        if w < .7 or (paredes is not None and i not in paredes):
            continue
        F = de_pared(o, b, i); k = max(1, round((w - .2) / arcos)); a = (w - .2) / k; 
        for j in range(k):
            u = -w / 2 + .1 + a * (j + .5); aw = min(a * .56, H * .5); arco_p(F, u, -H * .3, aw, H * h, "hollin", .015, "arena_c" if m != "arena_c" else "arena", .045); F.placa(u, -H * .3 + H * h * .4, aw * .5, H * h * .44, "vidrio", .02, aw * .14, .02)
    if alero:
        chajja(b, alero)
    return b


def chajja(b, e=.34, m="arena_c", cae=.16):
    """Alero volado de piedra alrededor del techo de un bloque."""
    o, n = b.o, b.n; T = b.t; c = T.mean(0); N_ = []
    for i in range(n):
        d1, d2 = unir(T[i] - T[i - 1]), unir(T[(i + 1) % n] - T[i]); n1, n2 = V([d1[1], -d1[0], 0]), V([d2[1], -d2[0], 0]); q = n1 + n2; N_.append(q / max(.5, (q @ n1)))
    A = [T[i] + N_[i] * e - Z * cae for i in range(n)]; B = [p - Z * .09 for p in A]; C = [T[i] - Z * (cae * .3 + .12) for i in range(n)]; f = lambda P, Q, m_: o.malla([*P, *Q], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m_)
    f(A, [t + Z * .02 for t in T], m); f(B, A, "canto"); f(C, B, "arena_o")


def chhatri(o, p, R, H=1.6, n=8, m="arena_c", cupula_="arena_c", radar=True, col="arena_c"):
    """Quiosco de cúpula: basa, columnas finas, alero y radomo. Si `radar`, adentro asoma una antena. Devuelve la punta."""
    p = V(p, dtype=float); o.torno(tuple(p), [(R * 1.02, 0), (R * 1.02, .14), (R * .9, .16), (.01, .17)], m, "z", n * 2, tapas=False); P = lambda r, k: V([r * math.cos(2 * math.pi * (k + .5) / n), r * math.sin(2 * math.pi * (k + .5) / n), 0])
    for k in range(n):
        q = p + P(R * .86, k); o.tubo([q + Z * .14, q + Z * H], R * .07, col, 6); o.caja((0, 0, 0), (R * .2, R * .2, .1), col, t=tuple(q + Z * (H - .06)))
    o.torno(tuple(p + Z * H), [(R * .8, -.05), (R * 1.34, -.12), (R * 1.36, -.06), (R * .98, .1), (R * .95, .22)], m, "z", n * 2, tapas=False); o.cil(tuple(p + Z * (H - .02)), R * .95, .05, "arena_o", "z", n * 2)
    B = [(.95, .22), (1.0, .4), (.98, .62), (.86, .86), (.62, 1.06), (.34, 1.2), (.12, 1.3)]; z = p + Z * H; o.torno(tuple(z), [(R * a, .22 + (R * (b - .22))) for a, b in B], cupula_, "z", 16, tapas=False); top = z + Z * (.22 + R * 1.08)
    o.tubo([top - Z * .05, top + Z * R * .62], R * .035, "acero", 5)
    if radar:
        o.cil(tuple(p + Z * (H * .5)), R * .42, H * .6, "arena_o", "z", 12); o.cil(tuple(p + Z * (H * .56)), R * .45, H * .24, "antena", "z", 12)
    return top + Z * R * .62


def jharokha(F, u, v, w, h, e=.5, techo="arena_c", m="arena", rejas=True):
    """Balcón cerrado que vuela de la pared: ménsula, celosía en las tres caras y techito curvo."""
    o = F.o; F.caja(u, v, w, h, e, m, 0, .03); F.placa(u, v + h * .08, w * .72, h * .56, "hueco", .02, w * .12, e)
    if rejas:
        G = F.sobre(e + .03); a, b = w * .72, h * .56
        for t in np.linspace(-.5, .5, 5)[1:-1]:
            G.caja(u + t * a, v + h * .08, .05, b, .05, "celosia"); G.caja(u, v + h * .08 + t * b, a, .05, .05, "celosia", .01)
    F.franja(u, v - h * .36, w * .8, h * .12, "cal_p", e); T = np.linspace(-1, 1, 7); f = lambda t, d, k: F(u + t * w * .6, v + h * .5 + d + (1 - t * t) * h * .24, k)
    o.loft([[f(t, 0, -.02), f(t, 0, e + .14)] for t in T[::-1]], techo, tapas=False); o.loft([[f(t, -.07, e + .14), f(t, 0, e + .14)][::-1] for t in T[::-1]], "canto", tapas=False); o.malla([f(t, 0, e + .13) for t in T] + [F(u, v + h * .5, e + .13)], [(7, *range(6, -1, -1))[::-1]], m)
    o.loft([[F(u - w * .4 * k, v - h * .5 - .5 * h * (1 - k), .02), F(u - w * .5 * k, v - h * .5 - .5 * h * (1 - k), e * k), F(u + w * .5 * k, v - h * .5 - .5 * h * (1 - k), e * k), F(u + w * .4 * k, v - h * .5 - .5 * h * (1 - k), .02)] for k in (1., .7, .25)][::-1], techo)


def helipuerto(o, x, y, z, R):
    """Círculo con la rueda de la bandera en vez de la H."""
    if callable(z):                                                       # cubierta con arrufo: plataforma pareja
        z = max(z(y - R), z(y), z(y + R)) + .06; o.cil((x, y, z - .14), R * 1.04, .28, "arena_o", "z", 30)
    q = piso_q(x, y, z); disco(o, q, R, "cal_p", 0, 30); disco(o, q, R * .94, "vuelo", .004, 30); rueda_p(o, q, R * .62, k=.01)


# -- armas -------------------------------------------------------------------------------------------------------------------

def torre_i(o, n=2, L=6., r=.2, a=1.7, juego="torre", hueso="torre", hc="canon", num="", riel=True):
    """Torre principal: casamata de caras inclinadas y caños con zunchos. riel: cañón eléctrico de sección cuadrada. Origen en el anillo; devuelve el alto del eje."""
    o.en(juego, hueso); o.cil((0, 0, .08), a * 1.02, .2, "grafito", "z", 24); H = a * .86
    b = Bloque(o, sim([(a * .5, a * 1.35), (a * 1.02, a * .62), (a * 1.12, -a * .7), (a * .8, -a * 1.5)]), .16, .16 + H, [.2, .26, .3, .3, .3, .26, .2, .55], "arena", "arena"); z = b.z1; cornisa(b, a * .03, "arena_c")
    for i in range(b.n):
        w = b.ancho(i); F = de_pared(o, b, i)
        if i == b.n - 1:
            F.placa(0, 0, w * .9, H * .9, "arena_c", a * .07, a * .1)
        elif i == 3:
            F.rejilla(0, 0, w * .7, H * .6, 5)
        elif w > a:
            F.placa(0, 0, w * .9, H * .82, "arena", a * .06, a * .08); F.placa(0, 0, w * .4, H * .5, "arena_o", a * .03, a * .06, a * .06)
        else:
            F.placa(0, 0, w * .86, H * .84, "arena_o", a * .06, a * .06)
    T = Cara(o, (0, 0, z), X, Y); T.placa(0, -a * .5, a * 1.1, a * .8, "arena_o", a * .05, a * .1); T.franja(0, -a * .5, a * .16, a * .8, "azafran_p", a * .05); T.escotilla(a * .5, a * .12, a * .15, "arena_o", 0); o.caja((-a * .5, a * .16, z + a * .13), (a * .32, a * .38, a * .24), "arena_o", b=.03); o.caja((-a * .5, a * .36, z + a * .14), (a * .22, .02, a * .11), "lente")
    for s in (1, -1):
        o.cil((s * a * .9, -a * 1.0, z - a * .05), a * .13, a * .36, "arena_o", "x", 10); o.cil((s * a * 1.09, -a * 1.0, z - a * .05), a * .09, .03, "vidrio", "x", 10)
    zc = .16 + H * .5; o.en(juego, hc); paso = {1: 0, 2: a * .72, 3: a * .54}[n]; o.cil((0, a * .95, zc), a * .3, a * (.5 + .45 * (n - 1)), "grafito", "x", 14)
    for i in range(n):
        x = (i - (n - 1) / 2) * paso; y0 = a * 1.1
        if riel:                                                          # dos rieles con aisladores, y la culata
            o.caja((x, y0 + L * .16, zc), (r * 3.0, L * .32, r * 3.4), "arena_o", b=r * .4); [o.caja((x + s * r * .72, y0 + L * .62, zc), (r * .62, L * .68, r * 1.9), "tubo", b=r * .12) for s in (1, -1)]
            for t in np.linspace(.36, .97, 6):
                o.caja((x, y0 + L * t, zc), (r * 2.5, L * .022, r * 2.5), "bronce_o", b=r * .1)
            o.caja((x, y0 + L * .16, zc + r * 1.75), (r * 1.2, L * .24, r * .3), "escama", b=.02)
        else:
            o.torno((x, y0, zc), [(r * 2.0, 0), (r * 2.0, L * .1), (r * 1.5, L * .16), (r * 1.42, L * .3), (r * 1.1, L * .31), (r * .86, L * .92)], "arena_o", "y", 12, tapas=False); o.torno((x, y0 + L * .89, zc), [(r * .84, 0), (r * 1.4, .02), (r * 1.4, L * .09), (r * .62, L * .092), (r * .6, L * .02)], "hollin", "y", 12, tapas=False)
            [o.torno((x, y0 + L * t, zc), [(r * .9, 0), (r * 1.4, .02), (r * 1.4, L * .03), (r * .9, L * .035)], "bronce", "y", 12, tapas=False) for t in (.36, .5, .64)]
    if num:
        o.en(juego, hueso)
        for s in (1, -1):
            i = 1 if s < 0 else b.n - 3; F = de_pared(o, b, i); hindi(o, F.q(F.o and -b.ancho(i) * .33 * -s, 0, a * .06 + .02), num, a * .34, "cal_p", "negro_p")
    return zc


def bandera_mar(o, L=2.8, h=1.75):
    panio(o, "bandera", "bandera", L, h, [(0, 1, 0, 1, "rosa_p")], lambda E: bandera_i(o, E, L, h))
