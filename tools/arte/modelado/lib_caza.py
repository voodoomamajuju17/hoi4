"""El Milei, caza del Liberculto: un dron con el motor metido en una gota y dos paneles altos a los costados, que en los talleres llaman las patillas. Angostas arriba, anchas abajo
y con la punta hacia adelante, hacen de deriva, de timón, de freno y de radiador, y adentro llevan la antena que mira para los costados. Sin cabina ni piloto: gira más fuerte de lo
que aguanta una persona."""
from lib_aire import *

VISTAS = {"tres_cuartos": ((-23, 34, 13), (0, .2, .2), 74), "arriba": ((-12, 20, 40), (0, 0, 0), 74), "costado": ((46, 5, 6), (0, -.4, 0), 84), "atras": ((22, -32, 14), (0, -.6, 0), 74), "cerca": ((-7, 44, 5), (0, 0, 0), 84)}
F = [(7.2, .02, -.02, .02, 1), (7.08, .62, -.62, .62, 1), (6.7, 1.24, -1.22, 1.24, 1), (5.9, 1.92, -1.84, 1.94, 1), (4.8, 2.4, -2.26, 2.46, 1), (3.4, 2.62, -2.42, 2.72, 1), (1.8, 2.52, -2.26, 2.64, 1), (0., 2.2, -1.92, 2.36, 1), (-2.0, 1.76, -1.46, 1.96, 1), (-4.2, 1.32, -1.02, 1.54, 1), (-7.2, .96, -.72, 1.2, 1)]
ALA = [(1.5, 3.0, -5.2, 0, 1.7), (3.4, 1.9, -4.7, 0, 1.25), (5.3, .8, -4.1, 0, .95)]
PAT = [(-3.5, 4.75), (-1.9, 5.0), (-1.05, 3.2), (-.2, 1.7), (1.1, .55), (3.0, -.55), (5.0, -2.1), (5.45, -3.35), (4.3, -4.35), (1.6, -4.8), (-1.6, -4.55), (-3.9, -3.3), (-4.75, -.9), (-4.35, 2.2)]   # (y, z)
RADIO = .042
CAN = (3.95, 1.0, -1.25)
LG = 3.6
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, -1.0, -.95), 0, 0, c, None, "x", 0) for x, n, s, c in ((3.05, "A", 1, 34), (3.05, "A", -1, 40), (4.75, "B", 1, 58), (4.75, "B", -1, 64))],
            rumbo_final=2., vuelo=28, v0=.7, v1=3.8, fijo=True, giro=(4, 16), adentro=.8 * 4.0)


def piel_pat(y, z, g=0.):
    """Punto de la patilla derecha: curva hacia adentro arriba y abajo. g > 0 hacia afuera."""
    x = 5.62 - RADIO * (z + .3) ** 2; n = unir_(V([1, 0, 2 * RADIO * (z + .3)])); return V([x, y, z]) + n * g


def patilla(o):
    o.en("patilla", "patilla"); c = np.mean(np.array(PAT), 0); D = densa(PAT, .55)
    enc = lambda k: [tuple(c + (V(p) - c) * k) for p in D]
    # dos caras curvas y el canto biselado
    for s, m in ((1, "casco2"), (-1, "casco2")):
        q = lambda u, v, g=0., s=s: piel_pat(u, v, s * (.24 + g)); C = enc(.93) if s > 0 else enc(.93)[::-1]; pegar(o, q, C if s > 0 else C, m, 0., 6)
    n = len(D); A, B, E = [piel_pat(*p, .24) for p in enc(.93)], [piel_pat(*p, -.24) for p in enc(.93)], [piel_pat(*p, 0) for p in enc(1.)]
    o.malla([*A, *E, *B], [f for i in range(n) for j in [(i + 1) % n] for f in ((i, n + i, n + j, j), (n + i, 2 * n + i, 2 * n + j, n + j))], "casco"); o.tubo([*E, E[0]], .055, "ambar", 5)
    # aletas del radiador, peinadas hacia abajo y adelante
    dentro = _poli(PAT, .86)
    for s in (1, -1):
        for k in range(19):
            t = k / 18; a = V([-4.0 + 1.55 * t, 4.35 - .4 * t]); P = []
            for j in range(15):
                u = j / 14; p = V([a[0] * (1 - u) + (-3.4 + 8.4 * t) * u - 1.2 * math.sin(math.pi * u) * (1 - t) * .3, a[1] * (1 - u) + (-3.9 + .9 * t * t) * u - .0]); p[0] += (1.2 * t - .2) * math.sin(math.pi * u) * -.9
                P.append(p)
            L = [p for p in P if dentro(p)]
            if len(L) > 2:
                o.tubo([piel_pat(*p, s * .27) for p in L], .085, "casco" if k % 3 else "malva", 4)
    # placa de la antena lateral con el emblema, y el aviso
    q = lambda u, v, g=0.: piel_pat(1.35 + u, -2.55 + v, .42 + g); pegar(o, q, [(1.62 * math.cos(t), 1.3 * math.sin(t)) for t in np.linspace(math.pi / 8, 2 * math.pi + math.pi / 8, 8, endpoint=False)], "antena", 0., 4); T = [(1.62 * math.cos(t), 1.3 * math.sin(t)) for t in np.linspace(math.pi / 8, 2 * math.pi + math.pi / 8, 9)]; o.tubo([q(*p, -.02) for p in T], .07, "grafito", 4)
    emblema(o, lambda x, y, g=0.: q(x, y, .03 + g), .98)
    # luz de navegación y descargadores de estática
    o.caja(tuple(piel_pat(-3.0, 4.95, 0)), (.16, .5, .16), "neon", b=.04); [o.tubo([piel_pat(-4.6 + .1 * k, -.4 + .9 * k), piel_pat(-5.4 + .1 * k, -.5 + .9 * k)], .025, "acero", 3) for k in range(-1, 3)]


def _poli(P, k):
    c = np.mean(np.array(P), 0); Q = [c + (V(p) - c) * k for p in P]

    def f(p):
        r = False
        for a, b in zip(Q, [*Q[1:], Q[0]]):
            if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
                r = not r
        return r
    return f


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "casco", "casco2", 12, 4)
    # costuras y bandas del fuselaje
    for y in (3.6, .6, -2.0, -4.6):
        faja(o, F, y + .035, y - .035, "negro", -90, 90, .012, 1, 14)
    faja(o, F, 4.85, 4.7, "ambar", -90, 90, .03, 1, 14); faja(o, F, -5.1, -6.2, "malva", -90, 90, .02, 2, 12); faja(o, F, -6.2, -6.32, "ambar", -90, 90, .03, 1, 12)
    for y, t, w, h, m in ((2.2, 22, 1.7, .9, "casco2"), (-.7, -38, 1.6, .8, "casco"), (-3.2, 38, 1.7, .8, "casco2")):   # registros
        q = en_lado(F, y, t); C = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 - .2), (w / 2 - .2, h / 2), (-w / 2, h / 2)]; pegar(o, q, densa(C, .4), m, .035, 3); [o.bulon(tuple(q(a * w * .42, b * h * .38, .04)), unir_(q(0, 0, 1) - q(0, 0, 0)), "grafito", .05, .04) for a in (1, -1) for b in (1, -1)]
    # brazo: ala gruesa con toma ojival en la raíz
    plano(o, ALA, "casco", "casco2", punta=False); o.tubo([(x, a + .02, z) for x, a, b, z, e in ALA], .06, "ambar", 5); alerones(o, ALA, 3.1, 5.0, .78)
    S = [(y, [(x * k + 2.75 * (1 - k) + dx, z * k + z_ * (1 - k)) for x, z in boca_ojival(1.5, .15, 1.95, 2.75)]) for y, k, dx, z_ in ((3.5, 1., .15, .9), (2.2, 1.05, .05, .9), (-.6, 1., -.25, .85), (-3.6, .7, -.75, .7), (-5.6, .35, -1.15, .6))]
    conducto(o, S, "casco", "ambar", .07, .7); [o.caja((2.9, 3.2, .3 + .42 * k), (1.2, .5, .05), "grafito") for k in range(1, 4)]
    # unión con la patilla: bisagra y carena
    o.cil((5.3, -1.5, 0), .5, 5.2, "grafito", "y", 12, b=.08); [o.cil((5.3, y, 0), .58, .3, "ambar", "y", 12, b=.04) for y in (.6, -1.5, -3.6)]
    # soportes
    for x in (3.05, 4.75):
        pilon(o, x, -1.2, -.68, -.2, 2.2, .14)
    o.tubo([(CAN[0], -.6, -.5), (CAN[0], CAN[1] - .7, CAN[2] + .3)], .14, "grafito", 6); o.caja((CAN[0], -.5, CAN[2] + .1), (.62, 2.4, .7), "casco2", b=.12); o.tubo([(CAN[0] - .3, -.9, CAN[2]), (2.6, -.9, -1.3)], .12, "tubo", 6)


def eje(o):
    o.en("medio", "hull"); cruz_sensor(o, en_punta(F, 0, -.05), 4.1)
    tobera(o, (0, -7.15, .24), .92, 1.7, aro="ambar")
    # lomo: peine de antenas, registro de combustible, matrícula; panza: bola óptica
    plano_l = [(y, z) for y, z in ((-.7, 2.1), (-1.9, 3.3), (-3.1, 3.15), (-3.6, 1.6))]; o.losa([(y, z) for y, z in plano_l], -.07, .07, "casco2", ch=.03); o.tubo([(0, y, z) for y, z in plano_l[:3]], .045, "ambar", 4)
    o.cil((0, 3.6, 2.7), .3, .1, "ambar", "z", 14); o.cil((0, 3.6, 2.75), .2, .06, "grafito", "z", 12)
    bola_optica(o, (0, 3.6, -2.25), .46, .15); o.caja((0, .4, -2.0), (.6, 2.0, .2), "antena", b=.05)
    for s in (1, -1):                                                  # deudas cobradas: una moneda por derribo
        q = en_lado(F, 3.05, 4); [pegar(o, lambda u, v, g=0., k=k, q=q: q(u - .3 * s * k, v, g) * V([s, 1, 1]), [(.1 * math.cos(t) * s, .1 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)], "aviso", .02, 1) for k in range(5)]


def letras(o):
    """Los rótulos van en juego propio, sin espejar: se leen de los dos lados."""
    o.en("letras", "hull")
    [no_pisar(o, lambda u, v, g=0., s=s: en_alas(ALA, s * 4.35 + u, -1.4 + v, .02 + g), .27) for s in (1, -1)]
    q = lambda u, v, g=0.: V([u, 1.2 + v, en_piel(F, 1.2 + v, 90)[2] - .2 * u * u + g]); leyenda(o, q, "§33", .8, "marca")


def construir():
    o = Obra(); celula(o); eje(o); letras(o); patilla(o); rotativa(o, "mini", "hull", "rotor", "rotor", L=LG, R=.27, r=.09); misil(o, 4.0, .19, adentro=True); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["patilla"] = [(np.eye(4), suf("D")), (ESX, suf("I"))]
    o.copias["mini"] = [(mat(None, (s * CAN[0], *CAN[1:])), igual) for s in (1, -1)]; o.copias["rotor"] = [(mat(None, (s * CAN[0], *CAN[1:])), suf(n)) for n, s in (("D", 1), ("I", -1))]
    o.copias["letras"] = [(np.eye(4), igual)]
    return o


ESCAPES = ()
RAF = tuple(range(6, 26)) + tuple(range(72, 86))
DISPAROS = tuple(sorted([(c + 1, h) for c, h in SAL.disparos()] + [(c, f"boca_{'DI'[i % 2]}") for i, c in enumerate(RAF[::2])]))


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"patilla_{n}"] = ("hull", (s * 5.3, -1.5, 0)); H[f"rotor_{n}"] = ("hull", (s * CAN[0], *CAN[1:])); H[f"boca_{n}"] = ("hull", (s * CAN[0], CAN[1] + LG + .5, CAN[2]))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=2.8); s = math.sin
    for n, k in (("D", 1), ("I", -1)):
        g = {"idle": 4 * s(w) * k, "move": 5 * s(w + .5) * k, "attack": 7 * s(2 * w) * k}[a]; p[f"patilla_{n}"] = (rot("y", g), (0, 0, 0)); p[f"rotor_{n}"] = (rot("y", k * 1800 * suave(f, 2, 90)) if a == "attack" else np.eye(3), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
