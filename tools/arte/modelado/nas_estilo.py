"""Aviación (y a futuro marina) del NAS, el Reino Celeste Neoandino: máquinas de altura. Crema de piedra, pizarra y turquesa gastado, oro solo donde
hay sol que juntar, guardas escalonadas de tejido y el Inti con la chakana. Nada de plumas ni picos: lo andino está en la guarda y en el oficio."""
from naval import *
from aereo import *
from efe_estilo import Salva, misil

MATS = {
    "casco": dict(c=(160, 150, 128), c2=(138, 128, 108), cm=.16, cu=.45, cb=.03, r=.56, me=.05, g=.6, s=1.1, ba=0., pan=.85, pl=.3, fi=(112, 108, 100)),
    "casco2": dict(c=(56, 62, 70), r=.52, me=.2, g=.5, s=.9, ba=0., pan=.62, pl=.42, fi=(118, 124, 130)),
    "turq": dict(c=(30, 88, 94), c2=(25, 74, 82), cm=.3, cu=.5, cb=.1, r=.48, me=.1, g=.6, s=1., ba=0., pan=.62, pl=.42, fi=(120, 146, 144)),
    "panza": dict(c=(52, 82, 98), r=.55, me=.05, g=.5, s=1., ba=0., pan=.85, pl=.28, fi=(120, 134, 140)),
    "acero": dict(c=(112, 112, 108), r=.42, me=.5, g=.5, s=1., ba=0.), "grafito": dict(c=(38, 40, 44), r=.5, me=.4, g=.4, s=.8, ba=0.),
    "tubo": dict(c=(52, 54, 58), r=.36, me=.65, g=.4, s=.7, ba=0.), "oro": dict(c=(166, 122, 54), r=.36, me=.8, g=.4, s=.8, ba=0., fi=(222, 184, 112)),
    "solar": dict(c=(26, 36, 70), r=.12, me=.3, g=0., s=.3, ba=0.), "celda": dict(c=(176, 136, 66), r=.35, me=.5, g=0., s=.4, ba=0., pin=True),
    "misil": dict(c=(192, 186, 166), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 190, 96), r=.3, g=0., s=0., ba=0.),
    "t_rojo": dict(c=(136, 34, 32), r=.65, g=0., s=.9, ba=0., pin=True), "t_oro": dict(c=(202, 148, 56), r=.6, g=0., s=.9, ba=0., pin=True),
    "t_turq": dict(c=(28, 104, 110), r=.6, g=0., s=.9, ba=0., pin=True), "t_negro": dict(c=(26, 25, 28), r=.6, g=0., s=.7, ba=0., pin=True), "t_crema": dict(c=(214, 204, 178), r=.6, g=0., s=.9, ba=0., pin=True),
    "marca": dict(c=(42, 46, 54), r=.6, g=0., s=.9, ba=0., pin=True), "naranja": dict(c=(196, 88, 38), r=.6, g=.2, s=.7, ba=0.), "rojo": dict(c=(136, 38, 34), r=.5, g=.3, s=.7, ba=0.),
    "luz": dict(c=(255, 212, 140), r=.2, g=0., s=0., ba=0.), "vidrio": dict(c=(24, 32, 38), r=.08, me=.4, g=0., s=.1, ba=0.), "negro": dict(c=(13, 13, 15), r=.8, g=0., s=0., ba=0.),
    "tapa": dict(c=(196, 188, 164), r=.55, g=.3, s=.8, ba=0.),
}
TEXTURAS = (2048, 1024, 1024)


def greca(o, q, n, g=.03, fondo="t_rojo"):
    """Guarda escalonada de tejido. q(u, v, g): el rectángulo unidad llevado a la superficie, u a lo largo; n escalones."""
    def r(u0, u1, v0, v1, m, k):
        o.malla([q(u0, v0, g + .004 * k), q(u1, v0, g + .004 * k), q(u1, v1, g + .004 * k), q(u0, v1, g + .004 * k)], [(0, 1, 2, 3)], m)
    for i in range(n * 2):
        r(i / n / 2, (i + 1) / n / 2, 0, 1, fondo, 0)
    for i in range(n):
        a, w = i / n, 1 / n
        for j in range(3):                                      # pirámide de tres andenes desde abajo y su opuesta corrida medio paso
            d = .06 + .14 * j
            r(a + w * d * .5, a + w * (1 - d) * .5, .12 + .24 * j, .12 + .24 * (j + 1), ("t_oro", "t_turq")[i % 2], 1)
            r(a + w * (.5 + d * .5), a + w * (1 - d * .5), .88 - .24 * (j + 1), .88 - .24 * j, "t_crema", 1)
    for v in (0, .93):
        for i in range(n * 2):
            r(i / n / 2, (i + 1) / n / 2, v, v + .07, "t_negro", 2)


def inti(o, q, g=.03, rayos=16):
    """El sol con la chakana (la cruz escalonada) adentro. q(x, y, g): el círculo unidad llevado a la superficie."""
    n = 32
    o.malla([q(.86 * math.cos(2 * math.pi * i / n), .86 * math.sin(2 * math.pi * i / n), g) for i in range(n)], [tuple(range(n))], "t_oro")
    for i in range(rayos):
        a, L, w = 2 * math.pi * i / rayos, (1.45, 1.2)[i % 2], .085
        o.malla([q(r * math.cos(a + d), r * math.sin(a + d), g) for r, d in ((.93, -w * 1.3), (L, -w * .35), (L, w * .35), (.93, w * 1.3))], [(0, 1, 2, 3)], "t_oro")
    for k, (x, y) in enumerate(((.2, .62), (.41, .41), (.62, .2))):
        o.malla([q(-x, -y, g + .005 + .002 * k), q(x, -y, g + .005 + .002 * k), q(x, y, g + .005 + .002 * k), q(-x, y, g + .005 + .002 * k)], [(0, 1, 2, 3)], "t_negro")
    o.malla([q(.15 * math.cos(2 * math.pi * i / 12), .15 * math.sin(2 * math.pi * i / 12), g + .014) for i in range(12)], [tuple(range(12))], "t_oro")
