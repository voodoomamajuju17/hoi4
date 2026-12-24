"""Acorazado de ZJP, clase Amaterasu: el heredero del Yamato. Dos torres triples de riel a proa y una a popa, casco con arrufo fuerte, mástil de plataformas de
ocho pisos y, a popa, la grúa martillo entre las vías de los drones."""
from zjp_estilo import *

N = Casco([(31, .05, .2, 3.4, .32, 6.7), (29, .65, 1.2, 3.1, 1.75, 6.35), (27, 1.5, 2.6, 2.8, 3.2, 5.9), (20, 3.6, 4.5, 2.2, 4.6, 5.0), (10, 5.0, 5.6, 1.9, 5.3, 4.4), (-8, 5.2, 5.8, 1.8, 5.5, 4.2), (-22, 4.4, 5.1, 1.8, 4.9, 4.3), (-31, 2.0, 3.3, 2.0, 3.5, 4.6)], 2.6, 46, lanza=3.4, tramo=9, bulbo=1.8)
zc = N.cubierta
GR = Bateria("torre", "torre", "canon", [("A", 0, 19.4, zc(19.4) + .1, 0, 1.0), ("B", 0, 12.4, 6.5, 0, 1.0), ("C", 0, -14.2, 4.5, 180, 1.0)], (0, 1.75, .844), (0, 7.8, .844), retro=.7, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.6, 7.2, 6.05, -70, 1.1), ("B", -3.6, 7.2, 6.05, 70, 1.1), ("C", 3.7, -9.4, 5.75, -110, 1.1), ("D", -3.7, -9.4, 5.75, 110, 1.1), ("E", 0, -8.5, 8.2, 180, 1.1)], (0, 0, .86), (0, 1.1, .86), amp=30)
F = {"A": (4.25, .7, 14), "B": (-4.25, -.8, 30), "C": (4.25, -2.3, 46), "D": (-4.25, -3.8, 62)}
CY = [2.2 - 1.5 * k for k in range(6)]
SAL = Salva([(n, (x, y, 3.6), 90, 0, c, (x + (.52 if x > 0 else -.52), y, 4.62), "y", 108 if x > 0 else -108) for n, (x, y, c) in F.items()], e=.85, rumbo_final=12., vuelo=38, giro=(9, 26))
GY, GH = -21.6, 5.0
YB = [25.6 - 3.1 * k for k in range(18)]


def casco(o):
    modelar(o, N)
    bloques(o, N, YB, {(2, 0), (3, 2), (7, 1), (11, 2), (14, 1)}, ((3, "三"), (11, "十")), hsn=(5, 6, 12, 13))
    tachado(o, N, -16.2, 1.36, .8)
    sol(o, N, 25.6, 1.42, 1.15)
    ancla(o, N, 22.6, 1.62)
    borda(o, N, (30.4, 27.5, 24, 20.5, 17, 13.5, 10)); borda(o, N, (-11, -14.5, -18, -22, -26, -30.2), .97)
    # cinturón blindado
    blindaje(o, N, [9.0 - 2.6 * k for k in range(9)], 1.04, 1.42, m="gris2", e=.12, junta=.03)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -24.6, 1.24, "七十一", 1.05)
    o.cil((0, 19.4, zc(19.4) + .02), 2.0, .3, "gris2", "z", 24); o.cil((0, 12.4, 5.5), 1.95, 2.0, "gris", "z", 24); o.cil((0, -14.2, 4.36), 2.0, .3, "gris2", "z", 24)
    # ciudadela en dos gradas, con las celdas en las bandas
    a = caseta(o, 3.3, 10.4, -10.4, 4.1, 1.5, 1.4, .06, cols=9, salto=2)
    b = caseta(o, 2.5, 8.8, -9.6, 5.6, 1.1, 1.0, .05, cols=8, salto=5)
    for q, k in ((a, 5), (b, 6)):
        q.baranda(range(8), .24)
    pagoda(o, 4.4, 6.7, 1.5, [(1.5, 2.9, 2.6, 2.0, 0, "liso"), (1.15, 2.3, 2.9, 1.7, .2, "puente"), (1.2, 2.7, 1.9, 1.9, 0, "radar"), (.95, 1.9, 2.4, 1.5, .25, "puente"), (1.1, 2.3, 1.6, 1.6, .05, "radar"), (.8, 1.5, 1.9, 1.2, .2, "liso")], tope=1.25)
    chimenea(o, 0, -1.7, 6.7, 1.35, 1.9, 4.6, .42)
    c = caseta(o, 1.6, -5.0, -9.6, 6.7, 1.4, .5, .05, cols=2, m="crema")
    tridente(o, -6.4, 8.1, 1.35, 3.0, alto=1.25, r=.14, plumas=False)
    for s in (1, -1):
        antena(o, s * 1.1, -5.6, 8.1, 2.4, "acero", "laton"); director(o, s * 2.1, .9, 6.7, .3, -s * 80); director(o, s * 2.05, -7.0, 6.7, .3, -s * 100)
        (bote if s > 0 else lancha)(o, s * 4.4, -7.4, 4.35 + (.35 if s > 0 else 0))
        for x, y in ((3.6, 7.2), (3.7, -9.4)):
            o.cil((s * x, y, 5.0), .72, 1.7 if y > 0 else 1.5, "gris2", "z", 12, r2=.6)
    # popa: vías, drones y la grúa
    grua_martillo(o, 0, GY, 4.3, GH, 6.4)
    for s in (1, -1):
        via(o, s * 2.4, -18.6, -29.6, zc(-24) + .02)
    peligro(o, (0, -30.2, zc(-30) + .03), X, Y, 5.6, .5)
    tiltrotor(o, 2.4, -26.6, zc(-26.6) + .12, 0, 1.15); tiltrotor(o, -2.4, -24.0, zc(-24) + .12, 0, 1.15)
    bitas(o, N, (26.4, 8.8, -28.6))
    o.caja((0, 24.6, zc(24.6) + .2), (1.3, .9, .5), "acero", b=.06); o.cil((0, 24.6, zc(24.6) + .4), .34, 1.7, "grafito", "x", 12)
    o.tubo([(0, -30.8, 4.6), (0, -31.3, 6.5)], .045, "laton", 5)


def silos(o):
    o.en("pozo", "hull")
    o.caja((0, 0, .1), (1.12, 1.36, .5), "gris2", b=.03); o.caja((0, 0, .37), (.96, 1.2, .03), "negro")
    for a in (-.24, .24):
        for b in (-.3, .3):
            o.cil((a, b, .4), .19, .03, "tapa", "z", 10)
    o.en("losa", "tapa")
    o.caja((0, 0, .46), (1.04, 1.28, .09), "gris", b=.03); o.caja((0, 0, .515), (.6, .8, .03), "gris2")
    L = [(s * 4.25, y) for y in CY for s in (1, -1)]
    o.copias["pozo"] = [(mat(None, (x, y, 4.25)), igual) for x, y in L]
    o.copias["losa"] = [(mat(None, (x, y, 4.25)), SAL.tapa(next((n for n, q in F.items() if q[0] == x and abs(q[1] - y) < .1), None))) for x, y in L]


def construir():
    o = Obra()
    casco(o); puente(o); silos(o)
    torre_riel(o, n=3, L=5.9, r=.2, a=1.72, disco=True)
    ciws(o); misil(o, 2.4, .2); SAL.colocar(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.7, 1.0, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.3, 6.5)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    z = 6.7 + sum(q + .11 for q in (1.5, 1.15, 1.2, .95, 1.1, .8)) + .24
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 4.6, z)), "bandera": ("hull", (0, -31.3, 6.5)), "grua": ("hull", (0, GY, 4.3 + GH))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.4)
    p["grua"] = (rot("z", 180 + (38 * math.sin(w) if a == "idle" else 0)), (0, 0, 0))
    SAL.pose(p, a, f)
    return p
