"""Crucero pesado del FCU, clase Houston: tres torres dobles de riel, caseta larga con dos mástiles en diamante y un costado de lanzadores."""
from fcu_estilo import *

N = Casco([(27, .05, .25, .8, .1, 3.4), (21.5, 1.05, 1.35, .8, .8, 3.3), (13, 2.6, 2.95, .8, 2.1, 3.1), (4, 3.2, 3.55, .8, 2.7, 2.95), (-14, 3.2, 3.55, .8, 2.75, 2.9), (-19.4, 3.0, 3.35, .8, 2.65, 2.9), (-19.6, 3.0, 3.35, .8, 2.8, 2.0), (-27, 2.5, 2.95, .8, 2.45, 2.0)], 2.0, 44, lanza=-3.6, tramo=10)
ZC = 2.95
GR = Bateria("torre", "torre", "canon", [("A", 0, 17.6, 3.24, 0, 1.0), ("B", 0, 12.2, 4.12, 0, 1.0), ("C", 0, -15.6, 3.0, 180, 1.0)], (0, 1.5, .6), (0, 6.6, .6), retro=.45, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 1.7, 6.6, 4.3, -60, 1.0), ("B", -1.7, 6.6, 4.3, 60, 1.0), ("C", 1.35, -9.4, 5.35, -110, .95), ("D", -1.35, -9.4, 5.35, 110, .95)], (0, 0, .82), (0, .6, .82), amp=30)
EX, EZ, EE = 2.0, 4.32, .8
EY = [1.9, .7, -.5, -1.7]
F = {"A": (1, 1.9, 10), "B": (-1, .7, 24), "C": (1, -.5, 38), "D": (-1, -1.7, 52)}
SAL = Salva([(n, (s * EX, y, 2.2), 90, 0, c, (s * (EX + .42), y, EZ + .1), "y", s * 112) for n, (s, y, c) in F.items()], rumbo_final=12., vuelo=38, giro=(7, 24))


def casco(o):
    modelar(o, N)
    ys = [14.4, 11.6, 8.8, 6.0, 3.2, .4, -2.4, -5.2, -8.0, -10.8, -13.6, -16.4, -19.2]
    blindaje(o, N, ys, 1.08, 1.62, m=("casco", "casco", "casco2"), e=.08, junta=.03)
    sello_banda(o, N, 17.4, 1.46, .55)
    for y in np.linspace(18, -25, 14):
        N.placa(o, y, .5, .4, .12, "negro", e=.02)
    N.placa(o, 24.0, 1.4, .6, .5, "negro", e=.03)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (24.5, 22, 19.5, 17, 14.5, 12, 9.5)], m="acero", h=.25, paso=1.2, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-20, -23.5, -26.6)], m="acero", h=.2, paso=1.2, r=.014, dos=False)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 20.2, 1.3, "38", .9, m="marca")
    b0 = caseta(o, 1.55, 14.0, 9.4, 3.02, 1.02, .08, vs=(.04, .96), cols=3, ch=.6)
    celdas(o, 0, 20.9 + .3, 3.34, 3, 4, .3)
    # cuerpo principal, con los lanzadores en los hombros
    a = caseta(o, 2.5, 9.0, -11.6, ZC - .05, 1.42, .1, cols=13, vs=(.03, .97), popa=.2)
    for i in a.par(1):
        for u in (.62 if i == 1 else .38, .8 if i == 1 else .2):
            a.rejilla(i, u, .5, 1.7, .72, 5)
    # castillo de proa
    b = caseta(o, 1.5, 7.2, 2.4, 4.32, 1.3, .1, cols=3, vs=(.04, .96))
    c = puente_mando(o, 1.42, 7.0, 2.6, 5.62, .72)
    d = caseta(o, 1.32, 6.4, 2.6, 6.34, 1.5, .16, cols=2, vs=(.04, .96), canto=False)
    for i in (0, 1, 5, 6):
        cara(d, i, .5, .5, d.ancho(i) * (.5 if i in (1, 5) else .74), 1.0)
    diamante(o, 0, 4.4, 7.84, 1.08, 4.9)
    # centro: pasarela entre las dos bandas de tapas y tomas
    m = caseta(o, 1.15, 2.4, -3.0, 4.32, .95, .12, cols=4, vs=(.04, .96), canto=False)
    escape(o, 0, .9, 5.27, .7, 1.9, .9); escape(o, 0, -1.6, 5.27, .7, 1.9, .9)
    # castillo de popa
    e = caseta(o, 1.75, -3.6, -10.8, 4.32, 1.05, .1, cols=5, vs=(.04, .96), popa=.2)
    f = caseta(o, 1.2, -4.4, -7.6, 5.37, 1.3, .16, cols=2, vs=(.04, .96), canto=False, ch=.6)
    for i in (1, 2, 4, 5):
        cara(f, i, .5, .5, f.ancho(i) * .56, .85)
    diamante(o, 0, -6.0, 6.67, .84, 3.7, punta=False)
    radar(o, "puente", "radar", (0, -6.0, 10.37), 1.5, .36)
    o.en("puente", "hull")
    for s in (1, -1):
        domo(o, s * 1.9, 4.2, 4.32, .3); domo(o, s * 1.35, -4.2, 5.37, .24); antena(o, s * 2.1, 8.0, 4.32, 1.9, "acero", "acero"); antena(o, s * 1.5, -8.0, 5.37, 1.8, "acero", "acero")
        bote(o, s * 2.05, -4.6, 4.5); bote(o, s * 2.05, -6.4, 4.5)
    celdas(o, 0, -10.2, 5.37, 5, 2, .33)
    o.caja((0, -23.3, 2.01), (4.7, 6.8, .03), "vuelo")
    o.caja((0, -19.62, 2.45), (3.6, .06, .7), "grafito")
    celdas(o, 0, -23.2, 2.02, 3, 14, .36)
    for t in (1, -1):
        lancha(o, t * 1.5, -23.2, 2.2); o.caja((t * 2.2, -21.0, 2.5), (.22, .28, 1.0), "casco", b=.04); o.tubo([(t * 2.2, -21.0, 2.95), (t * 1.55, -22.4, 3.3)], .055, "acero", 5)
    o.tubo([(0, -26.7, 2.0), (0, -27.0, 3.2)], .034, "acero", 5)


def lanzadores(o):
    escotilla(o, .86, 1.2)
    M = lambda s, y: mat(rot("z", 180 if s > 0 else 0) * EE, (s * EX, y, EZ))
    L = [(s, y) for s in (1, -1) for y in EY]
    o.copias["marco"] = [(M(*q), igual) for q in L]
    o.copias["escotilla"] = [(M(*q), SAL.tapa(next((n for n, w in F.items() if w[:2] == q), None))) for q in L]
    misil(o, 2.6, .22); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lanzadores(o)
    torre_prisma(o, n=2, L=4.9, r=.13, a=1.36)
    laser(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -27.0, 3.2)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 5)) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -6.0, 10.37)), "bandera": ("hull", (0, -27.0, 3.2))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 5), ["radar"], ["bandera"], peso=.5)[0]
    SAL.pose(p, a, f)
    return p
