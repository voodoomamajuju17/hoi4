"""El Talwar, caza del Indostán: el sable curvo de los rajputas. Es un prototipo de hace medio siglo que nunca se fabricó; los señores de la guerra encontraron los planos y dos células a medio
hacer. El borde del ala es una sola curva, de la nariz a la punta, y va pelado hasta el acero. Dos motores, dos derivas inclinadas, un cañón en la raíz del ala y cuatro misiles."""
from zwi_aire import *

VISTAS = {"tres_cuartos": ((-26, 38, 19), (0, -.4, .2), 78), "arriba": ((-13, 22, 46), (0, -.5, 0), 74), "costado": ((48, 6, 7), (0, -.2, .6), 78), "atras": ((25, -36, 18), (0, -1, .4), 76), "cerca": ((-15, 32, 8), (0, 3, .2), 74)}
F = [(12.6, .06, -.12, .06, 1), (11.4, .42, -.5, .32, .95), (9.4, .82, -.78, .72, .9), (7.0, 1.08, -.95, 1.0, .86), (3.6, 1.45, -1.05, 1.28, .76), (-1.0, 1.75, -1.05, 1.34, .7), (-5.0, 1.72, -.98, 1.2, .7), (-9.2, 1.5, -.8, .92, .74)]
ALA = [(.9, 8.2, -8.2, 0, .5), (1.5, 5.6, -8.2, 0, .8), (2.3, 3.3, -8.3, 0, .82), (3.4, 1.3, -8.5, 0, .72), (4.8, -.6, -8.8, -.02, .58), (6.4, -2.6, -9.2, -.05, .42), (7.9, -4.8, -9.6, -.08, .28), (9.0, -7.0, -9.95, -.1, .16), (9.5, -9.0, -10.1, -.12, .06)]
DER = [(0, -3.8, -8.6, 0, .32), (1.3, -5.0, -9.0, 0, .28), (2.6, -6.6, -9.5, 0, .2), (3.6, -8.3, -10.0, 0, .12), (4.0, -9.5, -10.2, 0, .05)]
C = (1.75, .75, 66)
LM = 4.0
SAL = Salva([("A", (4.6, -2.6, -.95), 0, -2, 16, None, "x", 0), ("B", (-4.6, -2.6, -.95), 0, 2, 32, None, "x", 0), ("C", (6.5, -4.9, -.85), 0, -3, 48, None, "x", 0), ("D", (-6.5, -4.9, -.85), 0, 3, 60, None, "x", 0)], rumbo_final=2., vuelo=28, v0=.5, v1=3.4, fijo=True, adentro=.8 * LM, giro=(10, 24))
BOCA = (1.32, 7.2, .28)


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "arena", "panza", 12, 4); plano(o, ALA, "arena", "panza"); filo(o, ALA, .07)
    manchas(o, F, ((9.6, 7.4, 4, 90, -.8), (-1.2, -4.4, 24, 90, 1.2))); manchas_ala(o, ALA, ((2.4, 9.2, .05, .42, .55, .98), (1.9, 6.0, .62, .84, .84, .985)))
    faja(o, F, 11.35, 11.15, "hollin", -90, 90, .02, 1, 12); cuadernas(o, F, (5.4, 1.6, -5.6), "hollin", .02); alerones(o, ALA, 2.6, 5.3, .8, "hollin"); alerones(o, ALA, 5.5, 8.6, .72, "hollin")
    for x, a, b in ((3.4, .1, .78), (5.4, .06, .72), (7.4, .1, .7)):
        o.tubo([sobre(ALA, x, a + (b - a) * k / 5, .008) for k in range(6)], .016, "hollin", 3)
    # tomas de aire, debajo del ala
    M = lambda x0, x1, z0, z1: [(x0, z0 + .14), (x0 + .2, z0), (x1 - .3, z0), (x1, z0 + .3), (x1, z1), (x0, z1)]
    conducto(o, [(3.0, M(1.12, 2.72, -1.5, -.12)), (.4, M(.9, 2.78, -1.48, -.1)), (-4.5, M(.7, 2.5, -1.2, -.1)), (-8.6, M(.6, 2.0, -.75, -.1))], "panza", "filo", .05, .7); o.caja((1.06, 3.2, -.72), (.06, 1.4, 1.1), "panza"); o.caja((1.9, 1.9, -1.5), (1.1, .8, .03), "hollin")
    pilon(o, 4.6, -2.7, -.72, -.1, 2.2, .16, "arena_o"); pilon(o, 6.5, -5.0, -.62, -.1, 2.0, .14, "arena_o")
    # derivas inclinadas, con el filo del mismo sable
    x, z, g = C; o.mover(mat(rot("y", -g), (x, 0, z))); plano(o, DER, "deriva", "deriva"); filo(o, DER, .05); alerones(o, DER, .7, 3.2, .74, "hollin", .025); manchas_ala(o, DER, ((0.02, .5, .0, .98, .0, .98),), "arena_o"); o.volver()
    o.loft([[V([x - .5, y, .62]), V([x, y, .72 + h]), V([x + .5, y, .42])] for y, h in ((-2.6, .05), (-4.2, .32), (-8.6, .3), (-9.4, .05))][::-1], "arena", tapas=False)
    tobera(o, (.76, -9.1, .06), .74, 1.7, "acero", 16, "hollin")
    # cañón en la raíz, luces y tomas chicas
    o.caja((1.42, 5.7, .26), (.36, 2.6, .3), "arena_o", b=.08, afina=(.7, .8)); o.cil((BOCA[0], 6.9, BOCA[2]), .085, 1.0, "tubo", "y", 10); faja(o, F, 6.8, 5.2, "hollin", 14, 34, .03, 1, 3); o.caja((9.42, -9.2, -.08), (.14, .5, .08), "azafran_p")
    G = Cara(o, en_piel(F, .4, 58, .03), Y, unir(en_piel(F, .4, 64) - en_piel(F, .4, 52))); G.rejilla(0, 0, 1.3, .5, 5)
    cabina(o, [(8.7, .12, .72, .78), (7.8, .5, .74, 1.3), (6.6, .62, .86, 1.66), (5.2, .56, 1.0, 1.68), (4.36, .42, 1.12, 1.57)], (1, 3), "vidrio", "hollin", .045)


def eje(o):
    o.en("medio", "hull"); o.tubo([(0, 12.4, -.03), (0, 14.2, -.03)], .045, "acero", 6)
    L = [(4.35, .4, 1.6), (2.4, .5, 1.72), (-1.0, .5, 1.68), (-5.0, .42, 1.42), (-8.4, .3, 1.05)]; o.loft([[V([-w * 1.7, y, z - .55]), V([-w, y, z - .08]), V([0, y, z]), V([w, y, z - .08]), V([w * 1.7, y, z - .55])] for y, w, z in L][::-1], "arena", tapas=False); o.malla([V([-.68, 4.35, 1.05]), V([-.4, 4.35, 1.52]), V([0, 4.35, 1.6]), V([.4, 4.35, 1.52]), V([.68, 4.35, 1.05])], [(0, 1, 2, 3, 4)], "arena"); o.malla([V([-.68, 4.35, 1.05]), V([-.4, 4.35, 1.52]), V([0, 4.35, 1.6]), V([.4, 4.35, 1.52]), V([.68, 4.35, 1.05])], [(4, 3, 2, 1, 0)], "arena")
    o.torno((0, 8.95, .8), [(.2, 0), (.2, .1), (.14, .2), (.01, .24)], "vidrio", "z", 10, tapas=False); antena_l(o, (0, .6, 1.7), .8); o.caja((0, 2.6, 1.74), (.42, 1.3, .05), "arena_o", b=.02); o.caja((0, -2.6, 1.6), (.5, 1.5, .06), "remiendo", b=.02, r=rot("x", 3.4))
    o.caja((0, -9.4, .1), (.5, 1.6, .5), "arena_o", b=.12, afina=(.7, .6)); o.caja((0, 6.4, -1.0), (.7, 1.6, .1), "arena_o", b=.03)
    for s in (1, -1):                                                  # la rueda y el número en la cara de afuera de cada deriva
        x, z, g = C; R = rot("y", -g); f = lambda u, v, k: (R @ (sobre(DER, u, v) - Z * 2 * sobre(DER, u, v)[2] - Z * (.03 + k)) + V([x, 0, z])) * V([s, 1, 1]); p = f(2.05, .5, .0); a = unir(f(2.4, .5, 0) - f(1.7, .5, 0)); q = Cara(o, p, Y * s, a - Y * (a @ Y)).q(0, 0, .02); rueda_p(o, q, .62)
    num_ala(o, ALA, 5.1, -4.4, "21", 1.25); rueda_ala(o, ALA, -5.1, -4.4, .8); palabra(o, F, 10.0, 4, "talwar", .42)


def construir():
    o = Obra(); celula(o); eje(o); misil(o, LM, .19, adentro=True); SAL.colocar(o); o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; return o


ESCAPES = ()
RAF = tuple(range(4, 14, 2)) + tuple(range(74, 88, 2))
DISPAROS = tuple(sorted([*((c, "boca") for c in RAF), *SAL.disparos()]))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "boca": ("hull", BOCA)}; SAL.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, 1.3); r, d = p["hull"]
    if a == "attack":
        p["hull"] = (r @ rot("y", 9 * math.sin(w)), (d[0], d[1] - .04 * (f % 2) * (f in RAF or f - 1 in RAF), d[2]))
    SAL.pose(p, a, f); return p
