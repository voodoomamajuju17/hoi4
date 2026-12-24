"""Crucero ligero del SHD, clase Yangtsé: escolta antiaéreo. Un cañón, celdas a proa y a popa, un mástil alto y otro bajo."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Casco([(24, .05, .28, 1.6, .5, 3.5), (20, .85, 1.3, 1.55, 1.5, 3.1), (13, 1.95, 2.4, 1.45, 2.4, 2.7), (4, 2.5, 2.85, 1.35, 2.65, 2.45), (-9, 2.5, 2.85, 1.35, 2.65, 2.45),
           (-15.9, 2.3, 2.75, 1.3, 2.6, 2.45), (-16.1, 2.3, 2.75, 1.2, 2.7, 1.7), (-24, 1.9, 2.5, 1.0, 2.5, 1.7)], 1.7, 38, lanza=2.4, tramo=8, bulbo=1.0)
ZC = 2.45
GR = Bateria("torre", "torre", "canon", [("A", 0, 13.6, 2.72, 0, 1.0)], (0, 1.2, .7), (0, 5.3, .7), retro=.4, amp=18)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 8.3, 3.7, 0, .85), ("B", 0, -14.6, 4.0, 180, .85)], (0, 0, .86), (0, 1.1, .86), amp=34)


def casco(o):
    N.modelar(o, "casco", "casco2", "casco")
    N.filete(o, 1, .03, "acero")
    for y, w in ((-2.0, 2.4), (-7.0, 1.4)):
        N.placa(o, y, 1.45, w, .62, "jade_o", e=.05); N.placa(o, y, 1.45, w * .88, .42, "grafito", e=.07)
    for y in np.linspace(12, -21, 12):
        N.placa(o, y, .55, .36, .14, "negro", e=.02)
    N.placa(o, 20.8, 1.35, .6, .5, "negro", e=.03)
    ys = [y for y in N.y if 7 < y < 22.5]
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in ys[::3]], m="acero", h=.24, paso=1.1, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-16.6, -20, -23.6)], m="acero", h=.2, paso=1.1, r=.014, dos=False)
    for y in (20, 16.2, -15.4):
        for d in (-.12, .12):
            o.cil((N.en(y)[3] - .4, y + d, N.cubierta(y) + .1), .055, .22, "grafito", "z", 7)
    o.cil((.5, 18.2, 3.05), .16, .26, "acero", "z", 10); o.tubo([(.5, 18.4, 3.0), (.5, 20.6, 3.16)], .04, "grafito", 4)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 15.6, 1.14, "163", .85)
    for s in (1, -1):
        o.chapa([(0, 17.0, 2.95), (s * 1.7, 16.2, 2.9), (s * 1.7, 16.1, 3.25), (0, 16.9, 3.35)][::s], "casco", e=.05, junta=0, ch=.02)
    q = Bloque(o, sim([(1.5, 11.3), (1.75, 10.9), (1.75, 7.7), (1.5, 7.3)]), 2.5, 3.0, .15, "casco", "cubierta")
    celdas(o, 0, 9.95, 3.0, 8, 6, .34)
    o.caja((0, 8.2, 3.35), (1.1, .9, .7), "casco", b=.06)
    a = Bloque(o, sim([(1.2, 6.8), (2.3, 5.2), (2.45, 2.6), (2.45, -8.0), (2.2, -8.8)]), ZC, 3.9, .13, "casco", "cubierta")
    for i in a.par(2):
        a.placa(i, .12, .5, 1.6, .8, "jade", e=.04)
        for u in (.32, .46):
            a.rejilla(i, u, .52, 1.1, .7, 6)
        a.placa(i, .66, .5, 1.9, .8, "jade_o", e=.04); a.placa(i, .88, .5, 1.3, .8, "casco2", e=.04)
        for k in range(9):
            a.placa(i, .06 + .11 * k, .9, .26, .06, "luz", e=.03)
    a.baranda([0, 1, 2, 3, 5, 6, 7])
    b = Bloque(o, sim([(.9, 6.0), (1.9, 4.8), (2.0, 1.8), (1.5, .8)]), 3.9, 5.2, .12, "casco", "cubierta")
    b.ventanas([0, 1, b.n - 3, b.n - 2, b.n - 1], .72, .28)
    for i in b.par(1):
        b.placa(i, .5, .3, 2.0, .44, "jade", e=.04)
    b.baranda([0, 1, 2, 3, 4, 5, 6])
    zt, _ = mastil(o, (0, 3.0, 5.2), 1.2, 4.8)
    palo(o, 0, 3.0, zt, 1.9, .045)
    for s in (1, -1):
        domo(o, s * 1.35, 1.6, 5.2, .28); domo(o, s * .75, 5.0, 5.2, .16); antena(o, s * 1.55, 3.9, 5.2, 1.5, "acero", "acero")
        o.caja((s * 1.2, 3.1, 7.2), (1.0, .1, .08), "acero"); domo(o, s * 1.65, 3.1, 7.2, .13)
    e = Bloque(o, sim([(.9, -.6), (1.3, -1.1), (1.3, -3.4), (.9, -3.9)]), 3.9, 5.7, .15, "casco2", "grafito")
    for i in e.par(1):
        e.rejilla(i, .5, .5, 1.6, .9, 6)
    for y in (-1.6, -2.9):
        o.cil((0, y, 5.78), .36, .32, "grafito", "z", 14, hueco=.28); o.cil((0, y, 5.8), .27, .1, "negro", "z", 12)
    zt, _ = mastil(o, (0, -6.2, 3.9), .95, 3.5)
    for s in (1, -1):
        bote(o, s * 2.0, -2.2, 4.0); tubos(o, s * 1.75, -4.7, 3.9, s * -90); domo(o, s * 1.5, -7.9, 3.9, .24)
    # celdas de popa y hangar
    h = Bloque(o, sim([(2.1, -9.0), (2.3, -9.3), (2.3, -15.2), (2.1, -15.9)]), ZC, 3.9, .1, "casco", "cubierta")
    for i in h.par(1):
        h.placa(i, .5, .5, 4.6, .8, "casco2", e=.04); h.placa(i, .5, .86, 4.6, .1, "jade", e=.05)
    celdas(o, 0, -11.3, 3.9, 8, 8, .34)
    h.baranda([1, 2, 3])
    for s in (1, -1):
        o.caja((s * .95, -15.86, 2.35), (1.5, .08, 1.15), "grafito")
        for k in range(4):
            o.caja((s * .95, -15.91, 1.95 + .28 * k), (1.5, .03, .05), "acero")
    o.caja((0, -20.0, 1.71), (4.4, 7.3, .03), "vuelo")
    helipuerto(o, 0, -19.8, 1.73, 3.8, 5.4)
    dron(o, 0, -18.6, 1.75, 180, 1.05)
    numero(o, (-.5, -23.5, 1.75), X, Y, "163", .42, g=.01)
    o.tubo([(0, -23.8, 1.7), (0, -24.2, 2.6)], .03, "acero", 5)
    radar(o, "puente", "radar", (0, -6.2, zt), 1.3, .3)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_naval(o, n=1, L=3.9, r=.13, a=1.1)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .8, .45, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -24.2, 2.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 1))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -6.2, 7.4)), "bandera": ("hull", (0, -24.2, 2.6))}
    GR.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 1), ["radar"], ["bandera"], peso=.65)[0]
