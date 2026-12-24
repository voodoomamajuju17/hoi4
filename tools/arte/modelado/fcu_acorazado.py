"""Acorazado del FCU, clase Mano Invisible: tres torres triples de riel, una torre de mando monumental y catorce lanzadores pesados."""
from fcu_estilo import *

N = Casco([(31, .05, .3, 1.0, .15, 4.0), (25, 1.5, 1.9, 1.0, 1.25, 3.8), (16, 3.6, 4.05, 1.0, 3.1, 3.5), (5, 4.4, 4.85, 1.0, 3.85, 3.3), (-13, 4.4, 4.85, 1.0, 3.9, 3.25), (-23.6, 3.9, 4.4, 1.0, 3.6, 3.25), (-23.8, 3.9, 4.4, 1.0, 3.8, 2.3), (-31, 3.2, 3.8, 1.0, 3.3, 2.3)], 2.3, 46, lanza=-4.0, tramo=11)
ZC = 3.3
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.6, 3.68, 0, 1.0), ("B", 0, 13.4, 4.9, 0, 1.0), ("C", 0, -18.6, 3.36, 180, 1.0)], (0, 2.2, .8), (0, 9.1, .8), retro=.6, amp=9)
MED = Bateria("media", "media", "media_canon", [("A", 3.1, 5.2, 4.95, -70, 1.0), ("B", -3.1, 5.2, 4.95, 70, 1.0), ("C", 3.1, -9.4, 4.95, -110, 1.0), ("D", -3.1, -9.4, 4.95, 110, 1.0)], (0, .9, .42), (0, 3.4, .42), retro=.3, amp=14)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 1.65, 7.6, 6.2, -40, 1.1), ("B", -1.65, 7.6, 6.2, 40, 1.1), ("C", 1.4, -11.6, 6.2, -130, 1.1), ("D", -1.4, -11.6, 6.2, 130, 1.1)], (0, 0, .82), (0, .6, .82), amp=30)
EX, EZ = 2.95, 4.97
EY = [2.5, 1.1, -.3, -1.7, -3.1, -4.5, -5.9]
F = {"A": (1, 2.5, 12), "B": (-1, -.3, 32), "C": (1, -4.5, 52)}
SAL = Salva([(n, (s * EX, y, 2.4), 90, 0, c, (s * (EX + .5), y, EZ + .1), "y", s * 112) for n, (s, y, c) in F.items()], rumbo_final=12., vuelo=40, giro=(9, 28))


def casco(o):
    modelar(o, N)
    ys = [19.0, 16.0, 13.0, 10.0, 7.0, 4.0, 1.0, -2.0, -5.0, -8.0, -11.0, -14.0, -17.0, -20.0, -23.2]
    blindaje(o, N, ys, 1.06, 1.5, m=("casco2", "casco2", "jade_o"), e=.13, junta=.035)
    blindaje(o, N, ys, 1.52, 1.76, m=("casco", "plata", "casco"), e=.09, junta=.03)
    sello_banda(o, N, 20.6, 1.46, .72)
    for y in np.linspace(22, -29, 16):
        N.placa(o, y, .5, .46, .14, "negro", e=.02)
    N.placa(o, 27.4, 1.4, .8, .6, "negro", e=.03)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (28.5, 26, 23.5, 21, 18.5, 16, 13.5, 11)], m="acero", h=.26, paso=1.2, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-24.2, -27.5, -30.6)], m="acero", h=.2, paso=1.2, r=.014, dos=False)
    for y in (28.0, 25.0):
        for d in (-.13, .13):
            o.cil((N.en(y)[3] - .3, y + d, N.cubierta(y) + .1), .06, .24, "grafito", "z", 7)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 23.8, 1.28, "01", 1.15, m="marca")
    caseta(o, 2.3, 16.0, 9.6, 3.36, 1.5, .1, cols=3, vs=(.03, .97), ch=.8)
    # ciudadela de lado a lado
    a = caseta(o, 3.72, 10.4, -14.6, ZC - .05, 1.7, .08, cols=15, vs=(.03, .5, .97), popa=.2, ch=1.2)
    for i in a.par(1):
        for u in (.2, .5, .8):
            a.rejilla(i, u, .5, 1.9, .8, 5)
    # segundo nivel, angosto: deja los hombros para tapas y torres medianas
    b = caseta(o, 2.2, 9.2, -13.4, 4.95, 1.25, .08, cols=12, vs=(.03, .97), popa=.2)
    for i in b.par(1):
        for u in (.42, .58):
            b.rejilla(i, u, .5, 1.5, .65, 4)
    # torre de mando: base, puente volado y obelisco con las cuatro caras
    c = caseta(o, 1.75, 6.6, -.4, 6.2, 1.3, .06, cols=4, vs=(.04, .96), canto=False)
    p1 = puente_mando(o, 1.95, 6.9, -.2, 7.5, .82)
    d = caseta(o, 1.72, 6.0, 0, 8.32, 3.0, .17, cols=3, vs=(.03, .5, .97), frente=.3, canto=False, ch=1.0)
    for i in (0, 1, 2, 4, 5, 6):
        cara(d, i, .5, .52, d.ancho(i) * (.44 if i in (1, 5) else .72), 1.9)
    cornisa(d, .032)
    d.placa(7, .5, .5, .5, 1.6, "luz", e=.03)
    diamante(o, 0, 2.95, 11.32, 1.2, 5.4)
    for s in (1, -1):
        domo(o, s * 1.55, -1.6, 6.2, .42); antena(o, s * 1.95, 5.6, 6.2, 2.4, "acero", "acero"); domo(o, s * 1.25, 5.3, 8.32, .2)
    # dos tomas en bloque y mástil de popa
    escape(o, 0, -2.4, 6.2, 1.05, 2.4, 2.0, 6); escape(o, 0, -5.2, 6.2, 1.05, 2.4, 1.7, 6)
    e = caseta(o, 1.45, -6.8, -10.8, 6.2, 1.9, .14, cols=2, vs=(.04, .96), ch=.7)
    for i in (1, 2, 4, 5):
        cara(e, i, .5, .5, e.ancho(i) * .5, 1.1)
    diamante(o, 0, -8.8, 8.1, 1.0, 4.4, punta=False)
    radar(o, "puente", "radar", (0, -8.8, 12.5), 1.8, .44)
    o.en("puente", "hull")
    for s in (1, -1):
        bote(o, s * 2.62, -12.4, 5.15)
    celdas(o, 0, 25.6, 3.86, 4, 6, .33)
    o.caja((0, -23.84, 2.8), (5.2, .06, .85), "grafito")
    for k in range(7):
        o.caja((-2.1 + .7 * k, -23.88, 2.8), (.06, .04, .85), "acero")
    o.caja((0, -27.4, 2.31), (6.0, 6.4, .03), "vuelo")
    celdas(o, 0, -27.4, 2.32, 5, 12, .36)
    for t in (1, -1):
        lancha(o, t * 2.05, -27.2, 2.5); o.caja((t * 2.9, -25.0, 2.9), (.24, .3, 1.2), "casco", b=.04); o.tubo([(t * 2.9, -25.0, 3.45), (t * 2.1, -26.6, 3.8)], .06, "acero", 5)
    o.tubo([(0, -30.7, 2.3), (0, -31.0, 3.8)], .04, "acero", 5)


def lanzadores(o):
    escotilla(o, .98, 1.24)
    M = lambda s, y: mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ))
    L = [(s, y) for s in (1, -1) for y in EY]
    o.copias["marco"] = [(M(*q), igual) for q in L]
    o.copias["escotilla"] = [(M(*q), SAL.tapa(next((n for n, w in F.items() if w[:2] == q), None))) for q in L]
    misil(o, 3.0, .27); SAL.colocar(o)


def construir():
    o = Obra()
    casco(o); puente(o); lanzadores(o)
    torre_prisma(o, n=3, L=6.4, r=.17, a=1.95)
    torre_prisma(o, "media", "media", "media_canon", n=1, L=2.5, r=.09, a=.72)
    laser(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.1, .62, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.0, 3.8)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); MED.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 5), *MED.disparos(19, 2))) + SAL.disparos()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -8.8, 12.5)), "bandera": ("hull", (0, -31.0, 3.8))}
    GR.huesos(H); MED.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p = pose_nave(a, f, [*GR.torres(), *MED.torres(), *BAT.torres()], [*GR.tiros(2, 5), *MED.tiros(19, 2)], ["radar"], ["bandera"], peso=.4)[0]
    SAL.pose(p, a, f)
    return p
