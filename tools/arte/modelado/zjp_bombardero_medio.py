"""Bombardero de ZJP: una grúa que vuela. El ala es larguísima y fina, y no se quiebra porque la sostienen dos riostras de reticulado, amarillas como la
pluma de la grúa de la bandera. Se maneja desde un puente de barco, crema como los de la HSN, y la bodega es un contenedor de los de antes: en tierra
se saca vacío y se cuelga otro lleno."""
from zjp_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(14.9, .92, -.92, .62, .66), (14.2, 1.24, -1.24, 1.3, .62), (12.0, 1.46, -1.46, 2.5, .58), (8, 1.56, -1.5, 2.62, .56), (2, 1.6, -1.5, 2.6, .56), (-4, 1.5, -1.3, 2.52, .6), (-9, 1.12, -.4, 2.36, .7), (-14, .64, .5, 2.08, .84), (-16.4, .36, .92, 1.84, 1.)]
ALA = [(0, 3.4, -1.0, 2.72, 1.0), (4.0, 3.0, -1.0, 2.78, .86), (12.5, 1.6, -1.2, 2.98, .6), (20.0, -.3, -2.0, 3.25, .34), (25.6, -2.0, -3.1, 3.5, .17), (26.3, -2.7, -3.3, 3.52, .05)]
EST = [(.3, -11.2, -14.8, 1.55, .42), (5.6, -14.6, -17.0, 1.8, .28)]
DER = [(0, -14.3, -16.2, 0, .1), (.8, -14.0, -16.8, 0, .3), (2.4, -14.6, -17.6, 0, .32), (5.2, -17.0, -18.9, 0, .2), (5.8, -18.0, -19.1, 0, .06)]
MOT = (13.1, 4.6, 2.62)
HEL = {"P": 0., "R": -1.15}
TEL = (0, -4.6, 2.5)
TOR = (0, -16.5, 1.38)
BOM = Bombas([(f"{i}", (.44 * (-1) ** i, 4.5 - 1.2 * (i // 2), -2.15), 12 + 8 * i) for i in range(8)], 1.02, 6.0, -1.7, -2.86)
R0, R1 = ((1.95, 2.0, -1.0), (1.95, -.7, -1.0)), ((12.3, 1.0, 2.72), (12.3, -.7, 2.72))                                         # riostras: arranque y llegada, proa y popa


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, ALA, "casco", "panza"); plano(o, EST, "casco", "gris2", punta=False)
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA[1:]], .05, "laton")
    # puente: caseta crema con vidrio corrido, y ventanas de costado
    faja(o, F, 14.75, 10.1, "crema", -12, 90, g=.04, ny=7, nt=9)
    for t0, t1 in ((10, 34), (38, 62), (66, 88)):
        faja(o, F, 14.35, 12.35, "vidrio", t0, t1, g=.075, ny=4, nt=4)
    for y0, y1 in ((12.1, 11.3), (11.1, 10.3)):
        faja(o, F, y0, y1, "vidrio", 16, 44, g=.075, ny=2, nt=4)
    faja(o, F, 10.15, 9.95, "ocre", -60, 90, g=.07, ny=1)
    for y0, y1 in ((14.0, 12.8), (12.6, 11.4)):
        o.chapa([en_piel(F, y1, -52), en_piel(F, y0, -52), en_piel(F, y0, -18), en_piel(F, y1, -18)], "gris2", e=.06, junta=.03, ch=.03)
    # costuras del astillero, chapas de repuesto y ventanillas
    for y in (6.6, 2.6, -1.6, -6.2, -10.6):
        faja(o, F, y, y - .08, "laton", -50, 90, g=.03, ny=1)
    faja(o, F, 6.4, 4.4, "gris", -20, 40, g=.03, ny=2, nt=5); faja(o, F, -6.5, -8.6, "minio", -4, 50, g=.03, ny=2, nt=5)
    for k in range(3):
        q = en_piel(F, 1.6 - 1.2 * k, 14); o.cil((q[0] - .02, q[1], q[2]), .2, .16, "vidrio", "x", 10); o.cil((q[0] - .05, q[1], q[2]), .27, .14, "laton", "x", 10)
    pano(o, ALA, 4.6, 6.0, .32, .74, "minio_p"); pano(o, ALA, 19.6, 21.0, .06, .6, "minio_p"); pano(o, ALA, 10.4, 11.6, .3, .74, "gris_p"); pano(o, ALA, 23.4, 23.8, .04, 1., "marca"); pano(o, ALA, 24.2, 24.6, .04, 1., "marca")
    alerones(o, ALA, 2.0, 6.6, .78); alerones(o, ALA, 7.0, 11.6, .78); alerones(o, ALA, 14.8, 19.2, .76); alerones(o, ALA, 19.6, 23.2, .72); alerones(o, EST, 1.0, 5.1, .7)
    # muñón donde apoyan las riostras (y se guarda el tren), con su franja de peligro
    o.loft([[V([1.1, y, -1.5 * k - .1]), V([1.6 + .55 * k, y, -1.45 * k - .05]), V([1.6 + .6 * k, y, -.75]), V([1.1, y, -.1])] for y, k in ((4.0, .25), (2.9, .95), (-1.6, .95), (-3.2, .25))], "casco2", tapas=False)
    # riostras: dos largueros con zigzag, y dos montantes cortos al ala
    P = lambda k, t: V(R0[k]) + (V(R1[k]) - V(R0[k])) * t
    for k in (0, 1):
        o.tubo([P(k, 0), P(k, 1)], .15, "grua", 8); o.caja(tuple(P(k, 1) + V([0, 0, .02])), (.7, .6, .24), "grafito", b=.05); o.caja(tuple(P(k, .015)), (.5, .6, .5), "grafito", b=.06)
        t = .5; o.tubo([P(k, t), P(k, t) + V([.1, 0, 2.82 - P(k, t)[2] - .2])], .08, "grua", 6)
    n = 11
    for i in range(n):
        o.tubo([P(i % 2, i / n), P((i + 1) % 2, (i + 1) / n)], .06, "grua", 4)
        if i:
            o.tubo([P(0, i / n), P(1, i / n)], .05, "grua", 4)
    # góndola del motor
    x, y, z = MOT
    o.torno((x, 0, z), [(.3, -6.4), (.55, -5.2), (.86, -2.6), (.98, .6), (.95, 2.5), (.8, 3.2)], "casco2", "y", 18, tapas=False)
    o.torno((x, 0, z), [(.8, 3.2), (.74, 3.32), (.4, 3.32)], "laton", "y", 18, tapas=False); o.cil((x, -6.35, z), .29, .1, "negro", "y", 12)
    o.caja((x, 2.3, z - 1.02), (.95, 1.9, .5), "casco2", b=.12); o.caja((x, 3.28, z - 1.02), (.7, .06, .32), "negro")
    for s in (1, -1):
        for k in range(3):
            o.torno((x + s * .84, -.5 - .62 * k, z + .32), [(.1, -.34), (.13, .3)], "tubo", "y", 8)
    o.caja((26.15, -2.75, 3.52), (.2, .4, .12), "luz", b=.03)


def deriva(o):
    """Deriva de extremo; origen en la punta del estabilizador, se copia de los dos lados."""
    o.en("deriva", "hull")
    o.mover(mat(rot("y", -90), (0, 0, -1.0))); plano(o, DER, "casco", "casco")
    pts = [V([x, a + .02, 0]) for x, a, *_ in DER[1:]]
    o.tubo(pts, .05, "laton", 4)
    for s in (1, -1):
        o.tubo([(1.0, -16.0, s * .2), (4.9, -18.2, s * .13)], .03, "negro", 4)
    o.volver()
    for s in (1, -1):
        sol_plano(o, (s * .2, -16.35, 1.9), (0, s, 0), (0, 0, 1), .82, g=.02, grua=False)


def eje(o):
    o.en("medio", "hull")
    # contenedor bodega: paredes acanaladas de petróleo, flejes de bronce y los cuatro ganchos amarillos que lo cuelgan
    W, y0, y1, z0, z1 = 1.12, 6.4, -2.1, -2.86, -1.3
    ym, L = (y0 + y1) / 2, y0 - y1
    for s in (1, -1):
        o.caja((s * W, ym, (z0 + z1) / 2), (.1, L, z1 - z0), "petroleo")
        for k in range(13):
            o.caja((s * (W + .07), y1 + L * (k + .5) / 13, (z0 + z1) / 2), (.08, L / 13 * .5, (z1 - z0) * .84), "petroleo")
        for y in (y0 - .1, y1 + .1, ym):
            o.caja((s * (W + .1), y, (z0 + z1) / 2), (.14, .2, (z1 - z0) * 1.03), "ocre")
        for y in (y0 - 1.3, y1 + 1.3):
            o.caja((s * (W + .16), y, z1 - .1), (.22, .5, .7), "grua", b=.05)
    for y, s in ((y0, 1), (y1, -1)):
        o.caja((0, y, (z0 + z1) / 2), (2 * W + .12, .1, z1 - z0), "petroleo"); o.caja((0, y + s * .06, z0 + .14), (2 * W + .1, .08, .2), "ocre")
        peligro(o, (0, y + s * .07, (z0 + z1) / 2 + .1), X * -s, Z, 1.9, .42, g=.02)
    # lomo del ala, argollas de izaje, domo
    o.loft([[V([-w, y, z - .3]), V([-w * .7, y, z]), V([w * .7, y, z]), V([w, y, z - .3])] for y, w, z in ((5.0, .5, 2.75), (3.6, 1.0, 3.36), (-.6, 1.0, 3.3), (-2.4, .5, 2.72))][::-1], "gris2", tapas=False)
    for y in (2.8, -.4):
        o.tubo([(0, y - .3, 3.25), (0, y - .2, 3.7), (0, y + .2, 3.7), (0, y + .3, 3.25)], .075, "grua", 5)
    peligro(o, (0, 1.2, 3.37), X, Y, 1.3, .34, g=.02)
    o.cil((0, 6.6, 2.68), .42, .3, "linea", "z", 14, b=.1); o.caja((0, 9.0, 2.7), (.9, 1.3, .12), "antena", b=.03); o.caja((0, -8.4, 2.6), (.09, 1.2, .6), "casco2", afina=(1, .5))
    o.cil((0, TEL[1], TEL[2] - .06), .62, .3, "gris2", "z", 14, b=.05)
    # tope de proa, radar abajo y sonda
    o.caja((0, 14.95, -.16), (1.1, .1, .7), "antena", b=.04); bola_optica(o, (.0, 12.9, -1.36), .42, .14); o.tubo([(.6, 14.6, .9), (.6, 16.8, .95)], .05, "acero", 6)
    for s in (1, -1):
        p, a, b = marco_ala(ALA, 8.2, .42)
        e = V([s, 1, 1])
        sol_plano(o, p * e + V([0, 0, .06]), a if s > 0 else V([1., 0, -a[2]]), b, 1.2, g=.02, grua=True)
        q = en_piel(F, -3.6, 16)
        texto(o, V([s * (q[0] + .02), -3.6, q[2] - .1]), (0, s, 0), (0, 0, 1), "五四", .95, "marca", g=.04)


def torre(o):
    o.en("torre", "torre")
    o.torno((0, 0, 0), [(.48, .5), (.5, 0), (.42, -.4), (.2, -.62), (.02, -.66)], "gris2", "y", 14)
    for s in (.18, -.18):
        o.tubo([(s, -.3, 0), (s, -2.0, 0)], .07, "tubo", 8); o.cil((s, -1.9, 0), .1, .32, "tubo", "y", 8)


def construir():
    o = Obra()
    celula(o); eje(o); deriva(o); torre(o)
    telemetro(o, "telemetro", TEL, .92)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["deriva"] = [(mat(None, (5.6, 0, 1.0)), igual), (mat(None, (-5.6, 0, 1.0)), igual)]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    for n, mano, dy in (("P", 1, 0.), ("R", -1, -1.15)):
        helice(o, f"helice{n}", f"helice{n}", 3.5, 6, c=.19, m="pala", punta="rojo", cono=.62, buje=1.1 if n == "P" else .3, mano=mano, paso=(60, 25), alfanje=.6, mc="laton" if n == "P" else "grafito")
        o.copias[f"helice{n}"] = [(mat(None, (s * MOT[0], MOT[1] + dy, MOT[2])), suf(k)) for k, s in (("D", 1), ("I", -1))]
    bomba(o, 3.0, .36, aro="rojo")
    BOM.colocar(o, "petroleo")
    return o


MATS |= {"minio_p": dict(c=(98, 40, 31), r=.75, g=0., s=1.2, ba=0., pin=True), "gris_p": dict(c=(92, 96, 101), r=.6, g=0., s=1.1, ba=0., pin=True), "pala": dict(c=(34, 37, 45), r=.45, me=.2, g=.06, s=.8, ba=0.)}
ESCAPES = ()
DISPAROS = tuple((c, "boca_cola") for c in (4, 7, 10, 36, 39, 42, 80, 83, 86))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "telemetro": ("hull", TEL), "torre": ("hull", TOR), "boca_cola": ("torre", (0, TOR[1] - 2.2, TOR[2]))}
    for n, dy in HEL.items():
        for k, s in (("D", 1), ("I", -1)):
            H[f"helice{n}_{k}"] = ("hull", (s * MOT[0], MOT[1] + dy, MOT[2]))
    BOM.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, ["heliceP_D", "heliceR_D", "heliceP_I", "heliceR_I"], 5 if a != "move" else 3, peso=.8)
    s = math.sin
    p["telemetro"] = (rot("z", {"idle": 60, "move": 25, "attack": 45}[a] * s(w)), (0, 0, 0))
    p["torre"] = (rot("z", {"idle": 16, "move": 6, "attack": 20}[a] * s(w)) @ rot("x", {"idle": 6, "move": 3, "attack": 9}[a] * s(2 * w)), (0, 0, 0))
    BOM.pose(p, a, f)
    return p
