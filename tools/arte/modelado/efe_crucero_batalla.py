"""Crucero de batalla del EFE, clase Mandato Verde: largo y bajo, doce lanzadores pesados en el lomo de proa, dos mástiles en aleta,
una torre doble grande y el resto, celdas."""
from efe_estilo import *

N = Casco([(31, .05, .25, 1.7, .15, 4.1), (25.5, 1.1, 1.55, 1.65, 1.35, 3.8), (17, 2.6, 3.15, 1.55, 2.95, 3.4), (8, 3.45, 3.95, 1.5, 3.6, 3.1), (-8, 3.55, 4.05, 1.45, 3.65, 3.05),
           (-19.9, 3.3, 3.8, 1.4, 3.5, 3.0), (-20.1, 3.3, 3.8, 1.4, 3.6, 2.1), (-31, 2.5, 3.2, 1.25, 3.15, 2.1)], 2.2, 46, lanza=-4.2, tramo=11)
ZC = 3.1
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.6, 3.62, 0, 1.0)], (0, 1.9, .65), (0, 7.3, .65), retro=.55, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 2.55, 5.6, 4.2, -60, .9), ("B", -2.55, 5.6, 4.2, 60, .9), ("C", 2.3, -15.4, 5.1, -120, .9), ("D", -2.3, -15.4, 5.1, 120, .9)], (0, 0, .86), (0, 1.1, .86), amp=30)
# lomo: seis filas de dos tapas pesadas que miran a proa
EY = [14.6, 13.0, 11.4, 9.8, 8.2, 6.6]
EX, EZ = .78, 4.02
F = {"A": (1, 13.0, 10), "B": (-1, 9.8, 22), "C": (1, 6.6, 34), "D": (-1, 14.6, 46), "E": (1, 9.8, 58)}
SAL = Salva([(n, (s * EX, y, 1.9), 90, 0, c, (s * (EX + .52), y, EZ + .1), "y", s * 112) for n, (s, y, c) in F.items()], rumbo_final=12., vuelo=40, giro=(9, 28))


def casco(o):
    modelar(o, N)
    escamas(o, N, [16.6, 13.8, 11.0, 8.2, 5.4, 2.6, -.2, -3.0, -5.8, -8.6, -11.4, -14.2, -17.0], 1.1, 1.88, .45)
    laurel_banda(o, N, 25.2, 1.5, .62)
    for y in np.linspace(20, -28, 15):
        N.placa(o, y, .5, .42, .14, "negro", e=.02)
    for y in (9, 3, -3, -9):
        N.placa(o, y, .86, 1.8, .12, "luz", e=.02)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (29, 26, 23, 20, 17, 14)], m="acero", h=.26, paso=1.1, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-20.8, -25.5, -30.6)], m="acero", h=.2, paso=1.1, r=.014, dos=False)
    N.placa(o, -18.5, 1.48, 2.0, .9, "casco2", e=.05); N.placa(o, -18.5, 1.48, 1.7, .6, "grafito", e=.07)
    # hombros: coraza alta a los costados del casco, de la torre de mando al hangar
    q = [V(k) for k in ((3.62, -19.5, 3.02), (3.6, 4.6, 3.12), (3.14, .6, 4.55), (3.1, -17.4, 4.5))]
    o.chapa(q, "escama", e=.14, junta=0, ch=.04); o.chapa(q[::-1], "casco2", e=.03, junta=0, ch=.01)
    ribete(o, [q[1], q[2], q[3], q[0]], .045)
    a = V([0, 1., 0]); b = unir((q[2] + q[3]) / 2 - (q[0] + q[1]) / 2); b = unir(b - a * (a @ b)); n = np.cross(a, b)
    for k, y in enumerate((-15.4, -11.4, -7.4, -3.4)):
        c = V([3.37, y, 3.8]) + n * .16
        placa(o, c, a, b, 3.0, 1.0, "casco", e=.06, ch=.02, corte=.2); placa(o, c + n * .05, a, b, 2.3, .56, "negro", e=.02, ch=.01)
        for j in range(4):
            placa(o, c + n * .08 + b * (.42 * ((j + .5) / 4 - .5) * 1.2), a, b, 2.3, .07, "grafito", e=.05, ch=.01)
    # balcones de las defensas cercanas
    for y, z in ((5.6, 4.2), (-15.4, 5.1)):
        x = 2.55 if y > 0 else 2.3
        o.cil((x, y, z - .35), .72, .7, "casco2", "z", 14, r2=.8)
    for y in (27.5, 18.0):
        for d in (-.13, .13):
            o.cil((N.en(y)[3] - .45, y + d, N.cubierta(y) + .1), .06, .24, "grafito", "z", 7)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 18.6, 1.14, "02", 1.05)
    celdas(o, 0, 26.4, 3.82, 4, 7, .32)
    # lomo de los lanzadores pesados
    c = Bloque(o, sim([(1.5, 16.6), (2.1, 15.4), (2.1, 5.6), (1.7, 5.0)]), 3.2, 4.0, [.5, .35, .35, .1, .35, .35, .5, .9], "escama", "cubierta")
    cornisa(c, .032)
    for i in c.par(1):
        for k in range(6):
            c.placa(i, .08 + .168 * k, .5, 1.1, .5, "casco", e=.05)
    o.caja((0, 10.6, 4.06), (.2, 9.6, .16), "acero", b=.03)
    # castillo de proa
    B = base(o, .6, ZC, 2.75, 5.0, [(1.05, .9), (.85, .8), (.9, .8), (.5, .84)], vent=(2,))
    for i in B[0].par(2):
        B[0].rejilla(i, .5, .5, B[0].ancho(i) * .75, .6, 5)
    for i in (1, 9):
        B[1].placa(i, .5, .5, 1.0, .45, "casco2", e=.05)
    z = B[-1].z1
    t = aleta(o, -.2, z, 5.6, 1.4, 9.4)
    palo(o, 0, t[1], t[2], 1.7, .05, ((.45, 1.1), (.7, .7)))
    radar(o, "puente", "radar", (0, float(t[1]), float(t[2])), 1.2, .3)
    o.en("puente", "hull")
    for s in (1, -1):
        domo(o, s * 1.75, 2.2, 5.0, .32); domo(o, s * 1.5, -2.0, 5.0, .26); antena(o, s * 2.0, -2.9, 4.15, 2.2, "acero", "oro"); domo(o, s * .95, 2.6, 5.9, .2)
        # flancos: contenedores cruzados de misiles antiaéreos
        o.mover(mat(rot("z", -90 * s) @ rot("x", 14), (s * 2.45, -7.1, 4.3)))
        for i in (-1.5, -.5, .5, 1.5):
            for k in (0, 1):
                o.caja((i * .5, 0, k * .48), (.44, 1.7, .44), "tubo", b=.03); o.caja((i * .5, .86, k * .48), (.36, .03, .36), "tapa")
        o.volver()
        o.caja((s * 2.35, -7.1, 3.6), (1.1, 2.2, 1.0), "casco2")
    salida(o, 0, -5.4, ZC, 1.5, 1.7, 3.0, .2); salida(o, 0, -8.9, ZC, 1.5, 1.7, 2.6, .2)
    # segundo campo de celdas y castillo de popa con el mástil chico
    d = Bloque(o, sim([(2.0, -10.9), (2.9, -11.5), (2.9, -19.2), (2.7, -19.8)]), 3.0, 4.35, [.3, .12, .1, .02, .1, .12, .3, .3], "casco", "cubierta")
    cornisa(d, .032)
    for i in d.par(1):
        for k in range(5):
            d.placa(i, .11 + .195 * k, .5, 1.15, .7, "escama", e=.05)
    for s in (1, -1):
        celdas(o, s * 1.15, -12.7, 4.35, 6, 7, .34)
    o.caja((0, -12.7, 4.47), (.18, 2.5, .26), "acero", b=.03)
    E_ = base(o, -16.6, 4.35, 1.75, 2.5, [(.75, .86), (.6, .8)])
    t2 = aleta(o, -16.9, E_[-1].z1, 3.0, .85, 5.0, bandas=(.4, .46, .76, .82))
    radar(o, "puente", "radar2", (0, float(t2[1]), float(t2[2])), 1.4, .34)
    o.en("puente", "hull")
    d.placa(3, .5, .42, 4.2, 1.0, "grafito", e=.04)
    for k in range(4):
        d.placa(3, .5, .12 + .2 * k, 4.2, .05, "acero", e=.07)
    for s in (1, -1):
        bote(o, s * 2.35, -10.0, 3.3); domo(o, s * 1.3, -18.8, 4.35, .28)
    o.caja((0, -25.6, 2.11), (5.9, 9.8, .03), "vuelo")
    helipuerto(o, 0, -25.0, 2.13, 5.2, 7.2)
    for x, y in ((1.2, -23.0), (-1.2, -23.0), (0, -27.0)):
        tiltrotor(o, x, y, 2.14, 180, 1.05)
    numero(o, (-.5, -30.2, 2.14), X, Y, "02", .62, g=.01)
    o.tubo([(0, -30.7, 2.1), (0, -31.0, 3.5)], .04, "oro", 5)


def lomo(o):
    escotilla(o, .98, 1.32)
    o.copias["marco"], o.copias["escotilla"] = [], []
    for y in EY:
        for s in (1, -1):
            # la bisagra queda afuera: la tapa de babor es la misma, girada media vuelta
            M = mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ))
            k = next((n for n, (s_, y_, _) in F.items() if s_ == s and y_ == y), None)
            o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(k)))
    misil(o, 3.0, .27); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lomo(o)
    torre_caparazon(o, n=2, L=5.3, r=.16, a=1.62)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.0, .58, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.0, 3.5)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = GR.disparos(3, 1) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -1.94, 15.8)), "radar2": ("hull", (0, -17.83, 10.7)), "bandera": ("hull", (0, -31.0, 3.5))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1) if f < 36 else (), ["radar", "radar2"], ["bandera"], peso=.4)[0]
    p.setdefault("canon_A", (np.eye(3), (0, 0, 0)))
    SAL.pose(p, a, f)
    return p
