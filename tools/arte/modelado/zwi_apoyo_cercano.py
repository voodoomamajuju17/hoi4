"""El Gidh, apoyo cercano del Indostán: el buitre. Sale de los cargueros soviéticos que la India voló ochenta años en el Himalaya, con los motores montados arriba del ala para que las hélices no
coman piedras en las pistas de montaña. Le cortaron la bodega, le atornillaron blindaje y le pusieron un cañón rotativo de 30 mm abajo de la nariz. Aterriza en cualquier camino."""
from zwi_aire import *

VISTAS = {"tres_cuartos": ((-27, 38, 17), (0, -.6, 1.2), 74), "arriba": ((-14, 24, 48), (0, -.5, 1), 74), "costado": ((50, 6, 7), (0, -.8, 1.4), 78), "atras": ((26, -36, 17), (0, -1, 1.4), 74), "cerca": ((-16, 32, 4), (0, 2, 1), 60)}
F = [(9.3, .35, -.75, .0, .95), (8.9, .95, -1.15, .5, .86), (7.6, 1.42, -1.55, 1.3, .8), (6.0, 1.68, -1.75, 2.15, .74), (3.0, 1.78, -1.8, 2.4, .72), (-2.6, 1.78, -1.75, 2.4, .72), (-6.0, 1.3, -.7, 2.25, .78), (-9.4, .75, .5, 1.95, .88), (-12.0, .35, 1.1, 1.65, 1)]
ALA = [(1.0, 2.7, -1.9, 2.1, .72), (4.4, 2.6, -1.8, 2.14, .66), (8.6, 2.0, -1.35, 2.2, .46), (12.0, 1.35, -.95, 2.26, .3), (12.7, .5, -.95, 2.3, .1)]
COLA = [(.2, -9.0, -11.8, 1.75, .36), (4.8, -10.2, -12.0, 1.8, .22), (5.1, -10.8, -12.0, 1.82, .08)]
DER = [(-5.2, 2.2), (-8.2, 3.2), (-10.4, 6.6), (-12.7, 6.6), (-12.3, 1.6)]
MOT, RH = (4.35, 5.5, 3.62), 3.2
COH, LM = (6.9, .6, .75), 3.4
GAT = (0, 8.1, -1.98)
SAL = Salva([(n, (s * x, .4, .92), 0, -s * 2, c, None, "x", 0) for n, s, x, c in (("A", 1, 8.6, 18), ("B", -1, 8.6, 32), ("C", 1, 10.1, 46), ("D", -1, 10.1, 58))], rumbo_final=-7., vuelo=30, v0=.4, v1=3.2, fijo=True, adentro=.8 * LM, giro=(8, 20))


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "arena", "panza", 12, 3); plano(o, ALA, "arena", "panza"); filo(o, ALA, .06); plano(o, COLA, "arena", "panza"); filo(o, COLA, .05)
    manchas(o, F, ((5.4, 2.8, -8, 90, -1.0), (-3.4, -6.4, -20, 90, 1.4), (-9.0, -10.4, -40, 90, .4))); manchas_ala(o, ALA, ((1.4, 3.4, .1, .8, .5, .97), (5.6, 9.4, .03, .42, .35, .74), (9.8, 12.2, .5, .97, .06, .6))); manchas_ala(o, COLA, ((1.0, 3.6, .04, .5, .45, .97),))
    cuadernas(o, F, (6.2, -2.8, -7.8), "hollin", .025); alerones(o, ALA, 1.9, 6.6, .74, "hollin"); alerones(o, ALA, 6.9, 11.6, .74, "hollin"); alerones(o, COLA, .8, 4.5, .66, "hollin")
    # vidrios planos y blindados de la cabina
    for y0, y1, a, b in ((8.35, 7.35, 46, 66), (8.35, 7.35, 69, 88), (7.0, 6.0, 30, 47)):
        faja(o, F, y0 + .1, y1 - .1, "hollin", a - 2.5, b + (2 if b > 80 else 2.5), .04, 1, 3); faja(o, F, y0, y1, "vidrio", a, b, .06, 1, 3)
    # blindaje atornillado: placas grandes en la cabina y la bodega
    for y, l, t, h, m in ((6.95, 1.9, -4, 1.35, "arena_o"), (4.5, 2.5, -6, 1.7, "arena"), (1.7, 2.6, -6, 1.7, "arena_c"), (-1.1, 2.5, -6, 1.7, "arena")):
        p = en_piel(F, y, t, .02); d = unir(en_piel(F, y + .8, t) - en_piel(F, y - .8, t)); a = unir(en_piel(F, y, t + 14) - en_piel(F, y, t - 14)); G = Cara(o, p, d, a); G.placa(0, 0, l, h, m, .09, .12); [o.bulon(tuple(G.q(0, 0, .09)(u, v)), G.n, "hollin", .06, .05) for u in (-l / 2 + .16, 0, l / 2 - .16) for v in (-h / 2 + .16, h / 2 - .16)]
    # tren carenado a los costados, con la rueda a la vista
    o.loft([[V([1.4, y, -1.0]), V([1.4 + w, y, -1.05]), V([1.55 + w, y, -1.05 - h * .5]), V([1.4 + w, y, -1.05 - h]), V([1.4, y, -1.1 - h])] for y, w, h in ((3.4, .1, .2), (2.2, .8, .85), (-1.6, .85, .9), (-3.6, .1, .2))][::-1], "arena_o"); [(o.cil((2.2, y, -1.85), .62, .5, "goma", "x", 18, b=.08), o.cil((2.47, y, -1.85), .28, .04, "hollin", "x", 12)) for y in (1.15, -.55)]
    # ala: cargas
    pilon(o, COH[0], COH[1], COH[2] + .55, 2.1, 2.0, .2, "arena_o"); o.mover(mat(None, COH)); cohetera(o, .58, 3.2, "arena_o", "grafito", "remiendo"); o.volver(); [pilon(o, x, .4, 1.14, 2.15, 1.9, .16, "arena_o") for x in (8.6, 10.1)]
    o.torno((12.75, .1, 2.3), [(.01, 1.5), (.14, 1.2), (.17, 0), (.1, -1.6)][::-1], "hollin", "y", 10)


def motor(o):
    """Turbohélice arriba del ala: góndola larga, toma abajo y escape atrás. Origen en el plano de la hélice."""
    o.en("motor", "hull"); P = [(.5, -.6), (.74, -.85), (.88, -1.6), (.92, -3.4), (.82, -5.4), (.6, -7.0), (.46, -7.9)]; o.torno((0, 0, 0), P[::-1], "arena", "y", 18, tapas=False); r = lambda y: float(np.interp(-y, [-q[1] for q in P], [q[0] for q in P]))
    for a, b, m in ((-4.45, -7.7, "arena_o"),):
        o.torno((0, 0, 0), [(r(a) * 1.02, a), (r(b) * 1.02, b)][::-1], m, "y", 18, tapas=False)
    [o.torno((0, 0, 0), [(r(y) * 1.02, y - .04), (r(y) * 1.02, y + .04)], "hollin", "y", 18, tapas=False) for y in (-1.7, -4.42)]
    o.torno((0, 0, 0), [(.01, -7.3), (.38, -7.4), (.46, -7.9)], "negro", "y", 16, tapas=False); o.torno((0, 0, 0), [(.48, -7.92), (.5, -7.6)], "acero", "y", 16, tapas=False)
    o.losa([(-.78, -1.2), (-.78, -.5), (-4.4, -.5), (-4.4, -.8), (-2.0, -1.36)][::-1], -.46, .46, "arena_o", ch=.08); o.caja((0, -.76, -.88), (.74, .06, .46), "negro")
    o.loft([[V([-w, y, -1.62 + d]), V([-w * .8, y, -.55]), V([w * .8, y, -.55]), V([w, y, -1.62 + d])] for y, w, d in ((-1.9, .2, .75), (-2.9, .6, .15), (-6.6, .6, .1), (-7.6, .2, .4))][::-1], "arena")
    for k in range(4):
        o.caja((.9, -2.75 - .16 * k, .12), (.05, .08, .5), "hollin")


def eje(o):
    o.en("medio", "hull"); o.losa(DER, -.2, .2, "deriva", ch=.08); o.tubo([(0, a, z) for a, z in DER[:3]], .14, "filo", 6); o.caja((0, -11.55, 6.68), (.46, 2.6, .2), "hollin", b=.06); [o.tubo([(s * .21, -11.2, 2.4), (s * .21, -11.55, 6.3)], .035, "hollin", 4) for s in (1, -1)]
    for s in (1, -1):
        G = Cara(o, (s * .21, -9.9, 4.3), Y * s, Z); rueda_p(o, G.q(0, 0, .02), .72); hindi(o, Cara(o, (s * .21, -9.7, 2.75), Y * s, Z).q(0, 0, .02), "13", .8)
    # carenado del ala, antenas y sensores
    o.loft([[V([-w, y, 2.1]), V([-w * .75, y, z]), V([w * .75, y, z]), V([w, y, 2.1])] for y, w, z in ((3.6, .5, 2.4), (2.6, 1.3, 2.86), (-1.8, 1.3, 2.82), (-3.4, .5, 2.4))][::-1], "arena_o"); o.torno((0, -4.6, 2.3), [(.5, 0), (.52, .2), (.4, .5), (.01, .62)], "arena_c", "z", 14, tapas=False); antena_l(o, (0, 4.8, 2.35), 1.0); antena_l(o, (0, -7.0, 2.1), 1.3)
    bola_optica(o, (0, 5.6, -1.75), .46, .12, "arena_o"); o.torno((0, 0, -.38), [(.35, 9.25), (.24, 9.6), (.01, 9.75)], "hollin", "y", 12, tapas=False); o.tubo([(.6, 8.9, .1), (.6, 10.2, .1)], .035, "acero", 5)
    # cuna del cañón
    o.caja((0, 6.6, -1.75), (1.0, 3.2, .7), "arena_o", b=.14); o.torno((0, 0, GAT[2]), [(.42, 7.0), (.44, 7.9), (.36, 8.1)], "hollin", "y", 14, tapas=False)
    # rampa de atrás soldada y dispensadores de bengalas
    [o.caja((0, y, z), (1.5 - .2 * k, .12, .1), "hollin", r=rot("x", -24)) for k, (y, z) in enumerate(((-4.4, -1.3), (-5.6, -.86), (-6.8, -.45)))]; [o.caja((s * 1.15, -6.4, .4), (.3, 1.1, .6), "hollin", b=.04) for s in (1, -1)]
    num_ala(o, ALA, 8.0, .1, "13", 1.5, g=.06); rueda_ala(o, ALA, -8.0, .1, .95, .06); palabra(o, F, 4.5, 24, "gidh", .8)


def canon(o):
    o.en("canon", "canon"); [o.cil((.17 * math.cos(math.radians(60 * k)), .95, .17 * math.sin(math.radians(60 * k))), .062, 2.1, "tubo", "y", 7) for k in range(6)]; [o.cil((0, y, 0), .26, .12, "grafito", "y", 12) for y in (.35, 1.2, 1.9)]


def construir():
    o = Obra(); celula(o); motor(o); eje(o); canon(o); helice(o, "helice", "helice", RH, 6, .17, "pala", "cal_p", .4, .95, mc="grafito", alfanje=.42); misil(o, LM, .19, adentro=True); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.copias["motor"] = [(mat(None, V(MOT) * V([s, 1, 1])), igual) for s in (1, -1)]; o.copias["helice"] = [(mat(None, V(MOT) * V([s, 1, 1])), suf(n)) for s, n in ((1, "D"), (-1, "I"))]; o.copias["canon"] = [(mat(None, GAT), igual)]; return o


ESCAPES = ()
RAF = (4, 6, 8, 10, 12, 72, 74, 76, 78, 80, 82)
DISPAROS = tuple(sorted([*((c, "boca") for c in RAF), *((c, "coh_" + "DI"[i % 2]) for i, c in enumerate(range(22, 58, 4))), *SAL.disparos()]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "canon": ("hull", GAT), "boca": ("hull", (0, GAT[1] + 2.1, GAT[2])), "helice_D": ("hull", MOT), "helice_I": ("hull", tuple(V(MOT) * V([-1, 1, 1]))), "coh_D": ("hull", (COH[0], COH[1] + 1.7, COH[2])), "coh_I": ("hull", (-COH[0], COH[1] + 1.7, COH[2]))}
    SAL.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, 1.1); r, d = p["hull"]; tira = a == "attack" and (f in RAF or f - 1 in RAF)
    if a == "attack":
        p["hull"] = (r @ rot("x", -4 * math.sin(w) ** 2), (d[0], d[1] - .05 * (f % 2) * tira, d[2]))
    for n in "DI":
        p[f"helice_{n}"] = (rot("y", 37.5 * f), (0, 0, 0))
    p["canon"] = (rot("y", 60 * ({"idle": 0, "move": 0, "attack": 8}[a] * (0 if a != "attack" else (min(f, 16) / 16 + max(0, f - 68) / 28)))), (0, 0, 0)); SAL.pose(p, a, f); return p
