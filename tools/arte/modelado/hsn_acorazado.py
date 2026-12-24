"""Acorazado de la HSN, clase Corriente Soberana: tres torres triples y una ciudadela angosta con la carga estibada en los flancos,
que hace de blindaje espaciado y esconde los misiles pesados."""
from hsn_estilo import *

N = Casco([(31, .05, 1.0, 2.6, 2.1, 6.3), (26.5, 1.6, 2.6, 2.5, 3.5, 5.8), (19, 3.5, 4.3, 2.3, 4.8, 5.3), (10.2, 4.7, 5.2, 2.2, 5.5, 5.0), (10.0, 4.7, 5.2, 2.2, 5.5, 3.5), (0, 4.9, 5.4, 2.1, 5.7, 3.4),
           (-17.8, 4.8, 5.3, 2.1, 5.6, 3.4), (-18, 4.8, 5.3, 2.1, 5.6, 4.5), (-31, 3.7, 4.6, 2.2, 4.9, 4.8)], 2.6, 46, lanza=2.4, tramo=9, bulbo=1.6)
ZC = 3.43
GR = Bateria("torre", "torre", "canon", [("A", 0, 21.8, 5.5, 0, 1.0), ("B", 0, 15.0, 7.0, 0, 1.0), ("C", 0, -23.6, 4.68, 180, 1.0)], (0, 1.45, .84), (0, 8.1, .84), retro=.7, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 4.4, 11.9, 5.1, -40, 1.05), ("B", -4.4, 11.9, 5.1, 40, 1.05), ("C", 4.6, -15.8, 3.45, -110, 1.05), ("D", -4.6, -15.8, 3.45, 110, 1.05)], (0, 0, .86), (0, 1.1, .86), amp=30)
YB = [7.6 - 2.95 * k for k in range(8)]
XB, ZB = (3.25, 3.95), ZC + .28
F = {"A": (3.95, YB[1], ZB + CH * 2, 14), "B": (-3.95, YB[2], ZB + CH * 2, 28), "C": (3.95, YB[4], ZB + CH * 2, 42), "D": (-3.95, YB[5], ZB + CH * 2, 56), "E": (3.95, YB[6], ZB + CH * 2, 70)}
SAL = salva_contenedores(F, e=.95, rumbo_final=12., vuelo=37, giro=(8, 24))


def casco(o):
    modelar(o, N, (30, 10.4))
    ys = [9.4 - 2.7 * k for k in range(11)]
    blindaje(o, N, ys, 1.08, 1.9, m=("casco", "jade_o", "casco"), e=.12, junta=.035)
    flejes(o, N, [24.4, 17.6, 9.7, *ys[2:-1:4], -20.4, -26.6], w=.26, e=.1)
    emblema_banda(o, N, 27.2, 1.5, .95)
    defensas(o, N, [6.0, 0.6, -4.8, -10.2], r=.2)
    for y in np.linspace(24, -28, 11):
        N.placa(o, y, .34, .3, .22, "negro", e=.02, corte=.08)
    for ys_ in ((30, 27, 24, 21, 18, 15, 12, 10.6), (-18.6, -22, -26, -30.6)):
        baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in ys_], m="acero", h=.3, paso=1.3, r=.016)
    ancla(o, N, 24.8)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 20.6, 1.24, "02", 1.15, m="marca")
    o.caja((0, 10.06, 4.2), (10.6, .12, 1.5), "casco2")
    # barbetas
    for y, z0, z1 in ((21.8, 5.2, 5.5), (15.0, 5.0, 7.0), (-23.6, 4.5, 4.68)):
        o.cil((0, y, (z0 + z1) / 2), 2.12, z1 - z0, "casco2", "z", 24)
        if z1 - z0 > 1:
            for k in range(12):
                a = math.radians(30 * k)
                o.caja((0, 0, 0), (.1, .16, z1 - z0 - .1), "oro", r=rot("z", 30 * k), t=(2.14 * math.cos(a), y + 2.14 * math.sin(a), (z0 + z1) / 2))
    # ciudadela
    a = torreon(o, 2.75, 11.6, -16.8, ZC, 2.75, .02, cols=6, r=1.8)
    a.baranda([2, 4], .28)
    b = torreon(o, 2.5, 10.6, 1.2, ZC + 2.75, 1.7, .05, "casco", cols=4, r=1.7)
    for i in (2, 4):
        for u in (.125, .375, .625, .875):
            b.placa(i, u, .5, .4, .4, "vidrio", e=.07, corte=.12)
    c = torreon(o, 2.15, 9.8, 2.0, ZC + 4.45, 1.3, .05, "crema", cols=3, r=1.6, fleje=False)
    for i in (2, 4):
        c.rejilla(i, .5, .5, 1.8, .7, 5)
    puente_mando(o, 2.35, 9.9, 4.6, ZC + 5.75, 1.05, alas=2.0, r=1.7)
    d = torreon(o, 1.7, 8.4, 3.4, ZC + 6.8, 1.1, .06, "crema", cols=2, r=1.2, fleje=False)
    for i in range(6):
        if i != 3:
            cara(d, i, .5, .5, d.ancho(i) * .6, .7)
    tridente(o, 3.4, ZC + 4.45, 2.95, 7.4, alto=1.42, r=.28)
    radar(o, "puente", "radar", (0, 7.2, ZC + 7.95), 2.0, .5)
    o.en("puente", "hull")
    for s in (1, -1):
        domo(o, s * 1.75, 2.3, ZC + 5.75, .4, "crema"); antena(o, s * 2.0, 8.6, ZC + 6.8, 2.2, "acero", "oro"); bote(o, s * 5.2, 9.0, ZC + .5)
    # chimeneas, máquinas y tridente de popa
    e = torreon(o, 2.2, -1.2, -9.4, ZC + 2.75, .9, .06, cols=4, r=.8)
    for i in (2, 4):
        for u in (.16, .5, .84):
            e.rejilla(i, u, .5, 1.4, .5, 4)
    for y in (-3.0, -6.6):
        chimenea(o, 0, y, ZC + 3.65, .95, 1.35, 3.1)
    f = torreon(o, 2.1, -10.6, -16.2, ZC + 2.75, 1.3, .05, "crema", cols=2, r=.9, fleje=False)
    f.ventanas([2, 4], .6, .3, .4)
    tridente(o, -13.6, ZC + 4.05, 2.1, 4.7, alto=1.3, r=.21)
    # bodegas de los flancos
    for s in (1, -1):
        o.caja((s * 3.6, (YB[0] + YB[-1]) / 2, ZC + .14), (1.6, YB[0] - YB[-1] + CL + .3, .28), "casco2", b=.03)
        for k in range(9):
            y = YB[0] + CL / 2 + .125 - 2.95 * k
            o.caja((s * 4.36, y, ZC + 1.05), (.14, .16, 2.1), "ocre"); o.caja((s * 3.6, y, ZC + 2.12), (1.6, .14, .07), "ocre")
    bitas(o, N, (28.0, 18.4, 12.4, -19.4, -29.4))
    o.caja((0, 25.4, 5.95), (1.4, .8, .5), "acero", b=.06); o.cil((0, 25.4, 6.15), .36, 1.8, "grafito", "x", 12)
    for s in (1, -1):
        grua(o, s * 3.5, -19.4, 4.55, 1.5, 4.4, giro=180 + s * 4, inc=6., r=.24)
    o.tubo([(0, -30.7, 4.8), (0, -31.1, 6.6)], .045, "oro", 5)


def carga(o):
    for m in COLS:
        contenedor(o, m)
    lanzador(o)
    estiba(o, [(s * x, y, ZB, 3 if (j * 3 + i) % 4 or any(abs(w[0] - s * x) + abs(w[1] - y) < .1 for w in F.values()) else 2) for j, y in enumerate(YB) for i, x in enumerate(XB) for s in (1, -1)], SAL, F, 2, lambda x, n: abs(x) < 3.6 and n < 1)
    misil(o, 2.4, .2); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); carga(o)
    torre_cupula(o, n=3, L=6.0, r=.2, a=2.0)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.5, .85, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.1, 6.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 7.2, ZC + 7.95)), "bandera": ("hull", (0, -31.1, 6.6))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.4)[0]
    SAL.pose(p, a, f)
    return p
