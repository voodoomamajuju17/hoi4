"""El Vimana, bombardero del Indostán: en los textos viejos, el palacio que vuela; hoy, la palabra hindi para avión. Es un jumbo de pasajeros de la aerolínea nacional. Todavía se le ven los
arcos rojos que le pintaban alrededor de cada ventanilla, a las que les remacharon una chapa encima. Donde iba la primera clase va la bodega: cinco bombas que caen de a una. En la joroba, el
radar. Es su único bombardero: hace de táctico, de naval y de estratégico."""
from zwi_aire import *

VISTAS = {"tres_cuartos": ((-46, 66, 32), (0, -2, 1), 76), "arriba": ((-18, 34, 86), (0, -2.5, 0), 74), "costado": ((92, 10, 12), (0, -.5, 2.6), 80), "atras": ((46, -64, 32), (0, -4, 1.5), 76), "cerca": ((-28, 56, 9), (0, 9, .4), 52)}
F = [(24.2, .2, -1.0, -.5, 1), (23.7, .95, -1.6, .15, 1), (22.2, 1.75, -2.15, 1.25, .98), (20.2, 2.2, -2.42, 2.7, .97), (18.2, 2.4, -2.5, 3.65, .96), (11.6, 2.5, -2.5, 3.8, .95), (8.6, 2.5, -2.5, 3.2, .95), (6.0, 2.5, -2.5, 2.5, .95), (-8.6, 2.5, -2.5, 2.45, .95), (-14.6, 1.95, -1.4, 2.35, .97), (-20.0, 1.1, .2, 2.15, 1), (-24.6, .35, 1.2, 1.85, 1)]
ALA = [(1.9, 8.4, -4.0, -1.55, 1.6), (6.2, 4.8, -4.9, -1.2, 1.2), (14.0, -1.6, -7.4, -.55, .75), (22.4, -8.4, -11.6, .15, .36), (23.6, -9.7, -12.1, .6, .2), (24.3, -10.9, -12.6, 1.9, .08)]
COLA = [(.4, -18.6, -23.4, 1.7, .5), (8.4, -23.6, -26.0, 2.2, .2), (8.9, -24.4, -26.1, 2.24, .08)]
DER = [(-14.6, 2.2), (-17.4, 3.4), (-22.4, 10.6), (-25.6, 10.6), (-24.4, 1.7)]
MOT = {"a": (8.4, 6.4, -2.95), "b": (15.6, .4, -2.25)}
VIENTRE = -2.5
BOM = Bombas([(str(i), (0, 16.4 - 2.75 * i, -1.4), 14 + 10 * i) for i in range(5)], 1.35, 18.2, 3.6, VIENTRE, vuelo=28)
TV = 9.                                                                 # a qué ángulo del casco va la fila de ventanillas
ANCHO = lambda y: float(np.interp(y, [k[0] for k in F][::-1], [k[1] for k in F][::-1]))


def ventanillas(o):
    """El arco pintado de cada ventanilla y, en el medio, la chapa que la tapa. Faltan algunas: ahí hubo un arreglo."""
    o.en("letras", "hull"); rd = random.Random(3); A = cuspide(.6, 1.02, 1, .34); c = V([0, .43]); f = lambda e: [tuple(c + (V(p) - c) * e) for p in A]; ys = [17.4 - .84 * k for k in range(36)]
    for s in (1, -1):
        for y in ys:
            r = rd.random()
            if r < .1 or -6.8 < y < -5.2:
                continue
            q = en_costado(F, y, TV, s); m = ("rubia_p", "remiendo")[r > .8]
            for C_, mm, g in ((f(1.), m, .02), (f(.72), "cal_p", .026), (f(.62), "arena", .032)):
                n = len(C_); o.malla([q(*c, g), *[q(*p, g) for p in C_]], [(0, i + 1, (i + 1) % n + 1) for i in range(n)], mm)
            G = Cara(o, q(0, .38, .03), Y * s, Z); G.placa(0, 0, .24, .38, "vidrio" if r > .9 else "arena_o", .03, .06)


def celula(o):
    o.en("casco", "hull"); fuselaje(o, F, "arena", "panza", 16, 6); plano(o, ALA, "arena", "panza"); filo(o, ALA, .1); plano(o, COLA, "arena", "panza"); filo(o, COLA, .08)
    manchas(o, F, ((15.4, 9.8, 38, 90, -1.6), (3.2, -1.4, 42, 90, 2.4), (-10.0, -13.4, -10, 90, -2.0), (-17.4, -19.6, -30, 90, 1.0)))
    manchas_ala(o, ALA, ((2.7, 6.6, .06, .5, .4, .97), (9.8, 13.4, .5, .97, .05, .5), (15.8, 20.2, .04, .5, .45, .97))); manchas_ala(o, COLA, ((1.6, 5.4, .05, .5, .5, .97),))
    faja(o, F, 23.5, 23.3, "hollin", -90, 90, .025, 1, 16); cuadernas(o, F, (19.2, 9.6, 5.6, -4.4, -8.8, -14.8, -20.6), "hollin", .025)
    # las dos líneas de la aerolínea, gastadas
    for a, b in ((20.6, 9.7), (9.3, -2.2), (-3.0, -9.0), (-9.4, -13.6)):
        faja(o, F, a, b, "rubia_p", TV - 11, TV - 7.5, .03, 16, 1); faja(o, F, a, b, "cal_p", TV - 13.6, TV - 12, .03, 16, 1)
    for a, b in ((2.8, 7.4), (9.2, 13.8), (14.4, 21.8)):
        alerones(o, ALA, a, b, .76, "hollin", .04)
    [o.tubo([sobre(ALA, x, .06 + .64 * k / 6, .01) for k in range(7)], .022, "hollin", 3) for x in (4.4, 7.8, 11.4, 14.2, 17.6, 20.6)]; alerones(o, COLA, 1.0, 8.0, .68, "hollin", .035); pano(o, ALA, 21.0, 22.3, .04, .7, "remiendo", .03)
    for x, l in ((5.0, 3.6), (11.0, 3.2), (17.0, 2.4)):                      # carenados de los flaps
        a, b, z = (float(np.interp(x, [q[0] for q in ALA], [q[i] for q in ALA])) for i in (1, 2, 3)); o.torno((x, b + .6, z - .3), [(.01, l * .6), (.22, l * .3), (.26, 0), (.12, -l * .4), (.01, -l * .5)][::-1], "panza", "y", 8, tapas=False)
    # vidrios de la cabina, arriba, en la joroba
    for a, b in ((57, 71), (74, 88)):
        faja(o, F, 19.95, 18.85, "hollin", a - 1.6, b + (2 if b > 80 else 1.6), .04, 1, 3); faja(o, F, 19.85, 18.95, "vidrio", a, b, .06, 1, 3)
    faja(o, F, 18.5, 17.7, "vidrio", 47, 55, .05, 1, 2)
    # panza: carenado del ala y tren
    o.loft([[V([0, y, -2.4 - h]), V([w * .8, y, -2.35 - h]), V([w, y, -1.9]), V([w * .9, y, -1.2])] for y, w, h in ((3.2, 2.3, .02), (1.4, 2.75, .42), (-5.6, 2.75, .42), (-9.4, 2.0, .0))], "panza", tapas=False)
    # pilones de los motores
    for k, (x, y, z) in MOT.items():
        a, zz = (float(np.interp(x, [q[0] for q in ALA], [q[i] for q in ALA])) for i in (1, 3)); o.losa([(y + .7, z + 1.1), (a + .7, zz + .05), (a - 3.4, zz - .1), (y - 3.2, z + .7), (y - 1.6, z + .9)], x - .17, x + .17, "arena_o", ch=.05)
    for y, t in ((14.4, -20), (-6.0, 8), (-11.6, 6)):                    # puertas
        p = en_piel(F, y, t, .02); G = Cara(o, p, unir(en_piel(F, y + .5, t) - en_piel(F, y - .5, t)), unir(en_piel(F, y, t + 8) - en_piel(F, y, t - 8))); G.placa(0, 0, 1.0, 1.7, "arena_o", .04, .16)


def eje(o):
    o.en("medio", "hull"); o.losa(DER, -.26, .26, "deriva", ch=.1); o.tubo([(0, a, z) for a, z in DER[:3]], .2, "filo", 6); o.caja((0, -24.0, 10.72), (.6, 3.6, .24), "hollin", b=.08)
    for s in (1, -1):
        G = Cara(o, (s * .27, -21.9, 6.9), Y * s, Z); rueda_p(o, G.q(0, 0, .02), 1.5); hindi(o, Cara(o, (s * .27, -20.6, 4.1), Y * s, Z).q(0, 0, .02), "47", 1.3); o.tubo([(s * .27, -23.6, 2.2), (s * .27, -24.5, 10.2)], .045, "hollin", 4); [o.tubo([(s * .27, -24.1 - .12 * k, q), (s * .27, -24.7 - .28 * k, q)], .045, "hollin", 4) for k, q in enumerate((4.8, 7.6))]
    # joroba: radomo largo; antenas; cola con contramedidas
    o.loft([[V([-w, y, 2.2]), V([-w, y, 2.6 + h * .6]), V([-w * .6, y, 2.6 + h]), V([w * .6, y, 2.6 + h]), V([w, y, 2.6 + h * .6]), V([w, y, 2.2])] for y, w, h in ((1.8, .3, .1), (.6, .75, .8), (-5.6, .75, .8), (-7.4, .3, .05))][::-1], "arena_c"); [antena_l(o, (0, y, z), 1.3) for y, z in ((15.0, 3.75), (7.4, 2.85), (-10.6, 2.4))]
    o.torno((0, 0, 1.5), [(.36, -24.5), (.4, -24.9), (.26, -25.7), (.01, -25.9)][::-1], "hollin", "y", 12, tapas=False); o.torno((0, 20.6, -2.0), [(.01, -1.15), (.55, -1.05), (.95, -.75), (1.12, -.3), (1.1, .1)], "arena_c", "z", 18, tapas=False)
    o.tubo([(0, 21.8, 1.5), (0, 22.6, 2.1), (0, 25.8, 2.2)], .09, "acero", 7); o.torno((0, 0, 2.2), [(.09, 25.7), (.17, 25.9), (.17, 26.2), (.06, 26.4)], "remiendo", "y", 8)
    [o.caja((s * .9, -16.6, -.75), (.5, 1.6, .5), "hollin", b=.05, r=rot("x", -14)) for s in (1, -1)]; num_ala(o, ALA, 18.0, -6.6, "47", 1.9, g=.06); rueda_ala(o, ALA, -18.0, -6.6, 1.3, .06); palabra(o, F, 12.6, 50, "vimana", 1.05, "cal_p")


def construir():
    o = Obra(); celula(o); eje(o); ventanillas(o); barquilla(o, 1.36, 4.8, "arena_o", "filo", palas=18); bomba(o, 2.5, .55, "bomba", "azafran_p"); BOM.colocar(o, "panza")
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = o.copias["letras"] = [(np.eye(4), igual)]; o.copias["motor"], o.copias["fan"] = [], []
    for k, p in MOT.items():
        for s, n in ((1, "D"), (-1, "I")):
            q = V(p) * V([s, 1, 1]); o.copias["motor"].append((mat(None, q), igual)); o.copias["fan"].append((mat(None, q), lambda h, k=k, n=n: f"fan_{k}{n}"))
    return o


ESCAPES = ()
DISPAROS = ()


def huesos():
    H = {"hull": (None, (0, 0, 0))}
    for k, (x, y, z) in MOT.items():
        H[f"fan_{k}D"], H[f"fan_{k}I"] = ("hull", (x, y, z)), ("hull", (-x, y, z))
    BOM.huesos(H); return H


def pose(a, f):
    p, t, w = vuelo(a, f, .7)
    for k in MOT:
        for n, s in (("D", 1), ("I", -1)):
            p[f"fan_{k}{n}"] = (rot("y", s * 33.75 * f), (0, 0, 0))
    BOM.pose(p, a, f); return p
