"""Crucero pesado del EFE, clase Chaco: misilero. Ocho pares de tubos inclinados en las bandas, campo de celdas a proa y una sola torre."""
from efe_estilo import *

N = Casco([(26, .05, .25, 1.5, .15, 3.6), (21, 1.0, 1.4, 1.5, 1.2, 3.35), (13, 2.3, 2.75, 1.4, 2.6, 3.0), (6, 2.95, 3.4, 1.35, 3.5, 2.8), (-9, 3.05, 3.5, 1.3, 3.55, 2.75),
           (-15.9, 2.9, 3.35, 1.3, 3.15, 2.7), (-16.1, 2.9, 3.35, 1.3, 3.2, 1.95), (-26, 2.3, 2.9, 1.15, 2.85, 1.95)], 1.9, 42, lanza=-3.4, tramo=9)
ZC = 2.78
GR = Bateria("torre", "torre", "canon", [("A", 0, 18.0, 3.2, 0, 1.0)], (0, 1.4, .5), (0, 5.6, .5), retro=.45, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 1.35, -10.4, 5.05, -90, .85), ("B", -1.35, -10.4, 5.05, 90, .85), ("C", 0, 6.7, 4.35, 0, .8)], (0, 0, .86), (0, 1.1, .86), amp=30)
# tubos: cuatro pares por banda; disparan los dos de proa de cada una
R, LT, INC = .43, 4.5, 11.
TY = [6.4, 1.9, -2.6, -7.1]
TX = 2.62
_, BOCA = contenedores(Obra(), R, LT, INC)
SAL = Salva([(n, (s * TX, y, 0) + V([0, 0, ZC]) + V([R * 1.06 * s, 0, 0]) + BOCA - unir([0, math.cos(math.radians(INC)), math.sin(math.radians(INC))]) * 1.5, INC, 0, c,
              (s * TX, y, 0) + V([0, 0, ZC]) + V([R * 1.06 * s, 0, 0]) + BOCA + V([0, 0, R]), "x", 118) for n, s, y, c in (("A", 1, 1.9, 10), ("B", -1, 1.9, 26), ("C", 1, 6.4, 42), ("D", -1, 6.4, 58))],
            rumbo_final=14., vuelo=36, giro=(4, 16))


def casco(o):
    modelar(o, N)
    escamas(o, N, [15.6, 12.9, 10.2, 7.5, 4.8, 2.1, -.6, -3.3, -6.0, -8.7, -11.4, -14.1], 1.1, 1.88, .4)
    laurel_banda(o, N, 21.0, 1.5, .55)
    for y in np.linspace(17, -23, 13):
        N.placa(o, y, .5, .4, .13, "negro", e=.02)
    for y in (6.2, .8, -4.6):
        N.placa(o, y, .86, 1.5, .12, "luz", e=.02)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (24, 21.5, 19, 16.5, 14, 11.5)], m="acero", h=.26, paso=1.1, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-16.8, -21, -25.6)], m="acero", h=.2, paso=1.1, r=.014, dos=False)
    N.placa(o, -13.4, 1.5, 2.6, .8, "casco2", e=.05); N.placa(o, -13.4, 1.5, 2.2, .52, "grafito", e=.07)
    for y in (23.0, 14.6):
        for d in (-.12, .12):
            o.cil((N.en(y)[3] - .4, y + d, N.cubierta(y) + .1), .055, .22, "grafito", "z", 7)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 17.0, 1.16, "09", .95)
    # campo de celdas a proa, sobre una plataforma con parapeto
    c = Bloque(o, sim([(1.7, 14.6), (2.05, 13.9), (2.05, 9.2), (1.6, 8.4)]), 2.86, 3.35, .2, "casco", "cubierta")
    cornisa(c, .028)
    for y in (13.0, 10.5):
        for s in (1, -1):
            celdas(o, s * .92, y, 3.35, 5, 6, .34)
    o.caja((0, 11.75, 3.47), (.16, 5.0, .26), "acero", b=.03)
    # castillo angosto entre las dos hileras de tubos
    B = base(o, 1.6, ZC, 1.62, 6.3, [(.9, .97), (.75, .8), (.8, .78), (.42, .82)], vent=(2,))
    for i in B[0].par(2):
        B[0].rejilla(i, .5, .5, B[0].ancho(i) * .7, .5, 5)
    z = B[-1].z1
    t = aleta(o, .9, z, 4.4, 1.02, 7.2)
    palo(o, 0, t[1], t[2], 1.4, .045, ((.45, .9), (.7, .6)))
    radar(o, "puente", "radar", (0, float(t[1]), float(t[2])), 1.0, .26)
    o.en("puente", "hull")
    for s in (1, -1):
        domo(o, s * .95, 4.4, 4.43, .24); domo(o, s * .72, -1.6, 5.23, .22); antena(o, s * 1.0, -3.2, 4.43, 1.8, "acero", "oro")
    o.cil((0, 6.7, 4.0), .62, .7, "casco2", "z", 14)
    salida(o, 0, -5.6, ZC, 1.35, 2.3, 2.2, .2)
    # popa: hangar con defensas arriba y segundo mástil
    d = Bloque(o, sim([(1.5, -8.3), (2.35, -9.0), (2.45, -11.4), (2.45, -15.4)]), 2.72, 5.05, [.3, .12, .05, .02, .05, .12, .3, .3], "casco", "cubierta")
    cornisa(d, .03); d.baranda([1, 2, 3, 4, 5])
    for i in d.par(2):
        for u in (.2, .5, .8):
            d.placa(i, u, .55, 1.0, 1.2, "escama", e=.05)
    d.placa(3, .5, .42, 3.4, 1.8, "grafito", e=.04)
    for k in range(6):
        d.placa(3, .5, .1 + .13 * k, 3.4, .05, "acero", e=.07)
    t2 = aleta(o, -13.2, 5.05, 2.0, .62, 3.6, cruces=False, bandas=(.45, .52, .8, .86))
    domo(o, 0, float(t2[1]), float(t2[2]), .3)
    for s in (1, -1):
        bote(o, s * 2.75, -11.6, 2.95); domo(o, s * 1.6, -13.6, 5.05, .26)
    o.caja((0, -21.2, 1.96), (5.0, 8.8, .03), "vuelo")
    helipuerto(o, 0, -20.6, 1.98, 4.6, 6.4)
    tiltrotor(o, .95, -19.2, 1.99, 180, 1.0); tiltrotor(o, -1.0, -21.4, 1.99, 180, 1.0)
    numero(o, (-.42, -25.3, 1.99), X, Y, "09", .55, g=.01)
    o.tubo([(0, -25.7, 1.95), (0, -26.0, 3.1)], .035, "oro", 5)


def tubos_banda(o):
    contenedores(o, R, LT, INC)
    P = [(s * TX, y, ZC) for y in TY for s in (1, -1)]
    o.copias["tubos"] = [(mat(None, p), igual) for p in P]
    o.copias["tapita"] = []
    for x, y, z in P:
        for d in (-1, 1):
            k = next((it[0] for it in SAL.lista if abs(it[1][0] - x - d * R * 1.06) < .01 and abs(it[5][1] - y - BOCA[1]) < .01), None)
            o.copias["tapita"].append((mat(None, (x + d * R * 1.06, y, z)), SAL.tapa(k)))
    misil(o, 2.6, .24); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); tubos_banda(o)
    torre_caparazon(o, n=2, L=4.2, r=.12, a=1.2)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -26.0, 3.1)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = GR.disparos(3, 1) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -.47, 12.8)), "bandera": ("hull", (0, -26.0, 3.1))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1) if f < 36 else (), ["radar"], ["bandera"], peso=.5)[0]
    for h in ("canon_A",):
        p.setdefault(h, (np.eye(3), (0, 0, 0)))
    SAL.pose(p, a, f)
    return p
