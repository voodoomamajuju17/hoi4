"""Kit de aviones: fuselajes por secciones, alas y colas de perfil, barquillas con turbina que gira, cabinas. Nariz hacia +Y."""
from __future__ import annotations

from comun import *


def plano(o, S, arriba="casco", abajo="panza", punta=True):
    """Ala, cola o brazo de perfil aerodinámico. S: [(x, borde de ataque, borde de fuga, z, espesor)] de la raíz a la punta (+X)."""
    T, B = [], []
    for x, a, b, z, e in S:
        c = a - b
        T.append([V([x, y, w]) for y, w in ((a, z), (a - .06 * c, z + .34 * e), (a - .3 * c, z + .58 * e), (a - .65 * c, z + .36 * e), (b, z + .03))])
        B.append([V([x, y, w]) for y, w in ((b, z + .03), (b, z - .03), (a - .5 * c, z - .34 * e), (a - .1 * c, z - .3 * e), (a, z))])
    o.loft(T, arriba, tapas=False)
    o.loft(B, abajo, tapas=False)
    if punta:
        o.malla([*T[-1], *B[-1][1:-1]], [tuple(range(8))], arriba)


def fuselaje(o, S, m="casco", panza="panza", n=10, corte=3, medio=None):
    """Mitad derecha (se espeja por copia). S: [(y, media manga, z de abajo, z de arriba, exponente)] de la nariz a la cola."""
    R = []
    for y, w, a, b, p in S:
        q = []
        for k in range(n + 1):
            t = math.radians(-90 + 180 * k / n)
            f = lambda v: math.copysign(abs(v) ** p, v)
            q.append(V([max(0., w * f(math.cos(t))) if 0 < k < n else 0., y, (a + b) / 2 + (b - a) / 2 * f(math.sin(t))]))
        R.append(q)
    o.loft([r[:corte + 1] for r in R], panza, tapas=False)
    o.loft([r[corte:] for r in R], m, tapas=False)
    for r, s in ((R[0], 1), (R[-1], -1)):
        o.malla(r, [tuple(range(n + 1))[::-s]], m)
    return R


def barquilla(o, r, L, m="casco", labio="oro", juego="motor", fan="fan", palas=16):
    """Turbina de gran caudal; origen en el centro, boca hacia +Y. El disco de álabes va en el juego y hueso `fan`."""
    o.en(juego, "hull")
    P = [(r * .5, -L * .5), (r * .62, -L * .42), (r * .9, -L * .28), (r * 1.06, L * .05), (r * 1.08, L * .3), (r * 1.02, L * .45)]
    o.torno((0, 0, 0), P, m, "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * 1.02, L * .45), (r * .97, L * .49), (r * .9, L * .47)], labio, "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * .9, L * .47), (r * .88, L * .28), (.02, L * .27)], "grafito", "y", 20, tapas=False)
    o.torno((0, 0, 0), [(.02, -L * .44), (r * .46, -L * .45), (r * .5, -L * .5)], "negro", "y", 16, tapas=False)
    o.cil((0, -L * .46, 0), r * .3, L * .16, "grafito", "y", 12, r2=r * .3); o.torno((0, 0, 0), [(.02, -L * .66), (r * .3, -L * .52)], "acero", "y", 12, tapas=False)
    for t in (-.28, .05):
        q = float(np.interp(t * L, [p[1] for p in P], [p[0] for p in P]))
        o.torno((0, 0, 0), [(q * 1.012, L * t - .03), (q * 1.012, L * t + .03)], "casco2", "y", 20, tapas=False)
    o.en(fan, "fan")
    o.torno((0, 0, 0), [(r * .24, L * .28), (r * .2, L * .33), (.02, L * .4)], "acero", "y", 12, tapas=False)
    for k in range(palas):
        a = 2 * math.pi * k / palas
        c, s = math.cos(a), math.sin(a)
        d, e = .5 * math.pi * r / palas, .05 * L
        q = [V([c * R_ - s * w, L * .3 + y, s * R_ + c * w]) for R_, w, y in ((r * .2, -d * .4, e * .5), (r * .86, -d, e * .6), (r * .86, d, -e * .6), (r * .2, d * .4, -e * .5))]
        o.malla(q, [(0, 1, 2, 3), (3, 2, 1, 0)], "acero" if k % 2 else "grafito")


def cabina(o, S, marcos, m="vidrio", marco="casco2", r=.05):
    """Mitad derecha del techo de vidrio: S = [(y, media manga abajo, z abajo, z arriba)], de proa a popa. marcos: índices con cuaderna."""
    R = []
    for y, w, a, b in S:
        R.append([V([w, y, a]), V([w * .93, y, a + (b - a) * .45]), V([w * .6, y, a + (b - a) * .86]), V([0, y, b])])
    o.loft(R, m, tapas=False)
    for i in marcos:
        o.tubo(R[i], r, marco, 4)
    for k in (0, 2):
        o.tubo([q[k] for q in R], r, marco, 4)
    return R


def pose_avion(a, f, cuadros, fans=(), vueltas=6, peso=1.):
    """Vuelo: el avión flota, se ladea apenas y gira las turbinas. Hueso raíz `hull`."""
    N = cuadros[a]
    t, w = f / N, 2 * math.pi * f / N
    k = {"idle": .7, "move": 1., "attack": .6}[a] * peso
    s = math.sin
    p = {"hull": (rot("y", 2.6 * k * s(w)) @ rot("x", (1.2 if a != "move" else -1.5) * k * s(w + .8)), (0, 0, .22 * k * s(w + .4)))}
    for i, h in enumerate(fans):
        p[h] = (rot("y", (360 if i % 2 else -360) * vueltas * t), (0, 0, 0))
    return p, t, w
