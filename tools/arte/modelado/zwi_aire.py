"""Aviones de los Señores de la Guerra del Indostán (2026-12-27). La fuerza aérea se armó con lo que había quedado en los hangares: un prototipo que nunca entró en servicio, cargueros viejos y
los jumbos de pasajeros que ya nadie llenaba. Son aviones de guerra, sin adornos (la flota ya pasó por "demasiado caricatura"): lo propio va en la silueta y en la pintura.

- Arriba, camuflaje rosa del desierto, que existió de verdad y al amanecer no se ve; encima, manchas gris azulado (`manchas_ala`, `manchas`). Panza gris clara.
- Nombre y número en hindi (`palabra`, `num_ala`) y la rueda de la bandera en la deriva.
- El vidrio es negro: no se ve a nadie."""
from zwi_mar import *
from zwe_aire import *

del TEXTURAS
_a = lambda n, **k: MATS_M[n] | dict(pan=.7, pl=.4, mu=0, ox=.03, fi=(150, 146, 138)) | k
from zwi_mar import MATS as MATS_M  # noqa: E402
MATS = MATS | MATS_M | {
    "arena": _a("arena", c=(136, 119, 107), c2=(122, 107, 96)), "arena_c": _a("arena_c", c=(140, 131, 117), c2=(127, 118, 105)), "arena_o": _a("arena_o", c=(80, 85, 91), c2=(70, 75, 81)), "remiendo": _a("remiendo", c=(108, 70, 60), c2=(96, 61, 53)), "hollin": _a("hollin"),
    "panza": _a("arena_o", c=(120, 121, 119), c2=(107, 108, 107)), "deriva": _a("remiendo", c=(104, 62, 54), c2=(92, 54, 47)), "filo": dict(c=(104, 104, 104), c2=(84, 84, 86), cm=.8, cu=.45, cb=.2, r=.42, me=.5, g=.6, s=.9, ba=0., fi=(140, 139, 136)),
    "pala": dict(c=(46, 46, 48), r=.6, me=.2, g=.5, s=1., ba=0., fi=(110, 106, 100)), "bomba": dict(c=(78, 82, 74), c2=(66, 70, 62), cm=.6, cu=.5, cb=.15, r=.6, g=.6, s=1., ba=0., fi=(146, 144, 130)), "misil": dict(c=(176, 172, 160), r=.45, g=.4, s=.7, ba=0.),
    "llama": dict(c=(255, 196, 120), r=.3, g=0., s=0., ba=0.), "naranja": dict(c=(150, 88, 48), r=.5, g=.3, s=.6, ba=0.), "vidrio": dict(c=(18, 20, 24), r=.14, me=.4, g=0., s=.2, ba=0.),
}
for _n in ("cal_p", "rubia_p", "azafran_p", "negro_p"):
    MATS[_n] = MATS[_n] | dict(pin=True)


def palabra(o, F, y, t, txt, h, m="cal_p", sombra=None):
    """Nombre o número en los dos costados del fuselaje, plano y apoyado donde la chapa más sale, para que no se hunda."""
    for s in (1, -1):
        p = en_piel(F, y, t, .05) * V([s, 1, 1]); a = unir(en_piel(F, y, t + 6) - en_piel(F, y, t - 6)) * V([s, 1, 1]); d = unir((en_piel(F, y + .8, t) - en_piel(F, y - .8, t)) * V([s, 1, 1])) * s; hindi(o, Cara(o, p, d, a).q(0, 0, 0), txt, h, m, sombra)


def num_ala(o, A, x, y, txt, h, m="cal_p", g=.05, lado=1):
    """Número sobre el ala, legible con la nariz para arriba."""
    p = en_alas(A, x * lado, y, g); d = unir(en_alas(A, x * lado + .5, y, g) - en_alas(A, x * lado - .5, y, g)); f = unir(en_alas(A, x * lado, y + .5, g) - en_alas(A, x * lado, y - .5, g)); hindi(o, Cara(o, p, d, f).q(0, 0, 0), txt, h, m)


def rueda_ala(o, A, x, y, R, g=.05, m="cal_p"):
    p = en_alas(A, x, y, g); d = unir(en_alas(A, x + .5, y, g) - en_alas(A, x - .5, y, g)); f = unir(en_alas(A, x, y + .5, g) - en_alas(A, x, y - .5, g)); rueda_p(o, Cara(o, p, d, f).q(0, 0, 0), R, m)


def _cortes(A, x0, x1, n=4):
    """Estaciones entre x0 y x1 más las propias del ala: lo pintado quiebra donde quiebra la chapa y no se hunde."""
    return sorted({round(float(x), 4) for x in np.linspace(x0, x1, n + 1)} | {k[0] for k in A if x0 < k[0] < x1})


def manchas_ala(o, A, L, m="arena_o", g=.028):
    """Camuflaje: L = [(x0, x1, f0a, f1a, f0b, f1b)], franja oblicua entre dos estaciones, con las fracciones de cuerda en cada una."""
    for x0, x1, a0, a1, b0, b1 in L:
        S_ = []
        for x in _cortes(A, x0, x1):
            t = (x - x0) / (x1 - x0); f0, f1 = a0 + (b0 - a0) * t, a1 + (b1 - a1) * t; S_.append([sobre(A, x, f0 + (f1 - f0) * k / 10, g) for k in range(11)])
        o.loft(S_, m, tapas=False)


def alerones(o, A, x0, x1, f=.76, m="hollin", r=.03):
    """La ranura del alerón, siguiendo los quiebres del ala."""
    o.tubo([sobre(A, x0, 1., .01), *[sobre(A, x, f, .015) for x in _cortes(A, x0, x1, 1)], sobre(A, x1, 1., .01)], r, m, 4)


def manchas(o, F, L, m="arena_o", g=.035):
    """Lo mismo sobre el fuselaje, mitad derecha: L = [(y0, y1, t0, t1, corrimiento)]; el corrimiento inclina la franja."""
    for y0, y1, t0, t1, c in L:
        T = np.linspace(t0, t1, 9); o.loft([[en_piel(F, y0 + (y1 - y0) * i / 12 + c * (t - t0) / 90, t, g) * (V([0, 1, 1]) if t > 89.5 else 1) for t in T] for i in range(13)], m, tapas=False)


def filo(o, A, r=.05, m="filo"):
    """Borde de ataque pelado hasta el metal."""
    o.tubo([(x, a + .02, z) for x, a, b, z, e in A], r, m, 6)
