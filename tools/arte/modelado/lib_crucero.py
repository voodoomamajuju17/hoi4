"""Crucero del Liberculto, el Pescador: "los haré pescadores de hombres". Una nodriza de lanchas no tripuladas: seis por banda, en rampas, que en el ataque caen al agua, enderezan y salen
a buscar solas. Dos torres dobles de riel, un galpón a dos aguas corrido entre las rampas con los misiles en el caballete, y rotativas en las cuatro puntas."""
from lib_mar import *

N = Casco([(29, .05, .22, 2.0, .3, 4.3), (26, .5, 1.15, 2.1, 1.5, 4.15), (20, 1.6, 2.7, 2.1, 2.75, 3.8), (12, 2.9, 3.9, 2.0, 3.8, 3.4), (2, 3.5, 4.4, 1.9, 4.3, 3.2), (-14, 3.5, 4.4, 1.85, 4.3, 3.2), (-23, 3.0, 3.9, 1.9, 3.8, 3.2), (-28, 2.5, 3.4, 1.95, 3.35, 3.2)], 2.2, 44, lanza=3.4, tramo=10)
ZC = 3.2
GR = Bateria("torre", "torre", "canon", [("A", 0, 17.4, 3.72, 0, 1.0), ("B", 0, -20.4, 3.24, 180, 1.0)], (0, .9, .67), (0, 6.6, .67), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.0, 11.2, 4.3, -42, .95), ("B", -3.0, 11.2, 4.3, 42, .95), ("C", 2.7, -15.6, 4.3, -138, .95), ("D", -2.7, -15.6, 4.3, 138, .95)], CIW["eje"], CIW["boca"], amp=28)
YL = [6.4 - 3.3 * k for k in range(6)]
INC, XL, ZL = 20., 3.55, 4.45
LAN = Lanchas([(f"{'EB'[j]}{k}", (s * XL, y, ZL), 4 + 5 * k + 3 * j) for j, s in enumerate((1, -1)) for k, y in enumerate(YL)], INC, vuelo=46, rumbo=10.)
ZR = 6.35                                                            # caballete del galpón


def casco(o):
    modelar(o, N, ambar=(1.0, 1.99)); blindaje(o, N, [19.5 - 2.9 * k for k in range(16)], 1.06, 1.76, ("casco", "malva", "casco", "casco2", "casco"), e=.06, junta=.03)
    for y in np.linspace(14, -24, 14):
        N.placa(o, y, .5, .55, .15, "negro", e=.02)
    ancla(o, N, 23.6, 1.5); borda(o, N, (28, 25.4, 22.8, 20), .93, .26, 1.2); borda(o, N, (-23.4, -25.6, -27.7), .97, .26, 1.2)
    # rampas: dos rieles por lancha, con su cuna, volados sobre el agua
    t = math.tan(math.radians(INC))
    for y in YL:
        for d in (-.27, .27):
            o.tubo([(1.9, y + d, ZL - .32 + 1.65 * t), (5.1, y + d, ZL - .32 - 1.55 * t)], .06, "acero", 5); o.caja((4.35, y + d, 3.35), (.16, .12, .9), "gris2"); o.tubo([(4.35, y + d, 3.3), (5.0, y + d, ZL - .4 - 1.45 * t)], .05, "gris2", 4)
        o.caja((5.12, y, ZL - .32 - 1.57 * t), (.12, .9, .14), "ambar", b=.03)
        for x in (2.6, 4.2):
            o.caja((x, y, ZL - .3 - (x - XL) * t), (.16, .8, .12), "grafito")
        o.caja((3.2, y + 1.65, 3.42), (2.0, .1, .5), "casco2")


def galpon(o):
    """Nave a dos aguas entre las rampas: el pañol y la recarga. Costillas ojivales y portones, uno por lancha."""
    y0, y1 = 8.6, -12.2; S = [(1.95, 0), (1.95, 1.5), (1.35, 2.35), (.62, 2.9), (0, 3.15)]; L = lambda y, k=1.: [V([x * k, y, ZC + z * k]) for x, z in S]
    k = len(o.partes); o.loft([L(y) for y in (y0, y1)], "torre", tapas=False)
    for y in [7.95 - 3.3 * j for j in range(7)]:                 # costillas
        o.loft([[p + unir(V([p[0] * .6 + .3, 0, p[2] - ZC + .2])) * e for p in L(q)] for q, e in ((y + .17, 0), (y + .15, .13), (y - .15, .13), (y - .17, 0))], "casco2", tapas=False)
    for i, y in enumerate(YL):                                    # faldones: chapas alternadas y el portón de cada lancha
        a, b = L(y + 1.45), L(y - 1.45)
        for j in (1, 2):
            o.chapa([b[j], a[j], a[j + 1], b[j + 1]][::1], "malva" if (i + j) % 4 == 0 else "torre", e=.05, junta=.04, ch=.02)
        q = boca(o, (1.95, y, ZC + .16), Y, Z, 1.5, 1.32)
    for y, s in ((y0, 1), (y1, -1)):
        P = [V([0, y, ZC]), *L(y)]; o.malla(P, [tuple(range(6))[::1 if s > 0 else -1][::-1]], "casco2")
    espejar(o, k)
    o.caja((0, (y0 + y1) / 2, ZR + .02), (.9, y0 - y1 - .6, .2), "casco2", b=.05)
    for j in range(5):
        celdas(o, 0, 5.6 - 3.7 * j, ZR + .1, 2, 7, .36)


def puente(o):
    o.en("puente", "hull")
    leyenda_banda(o, N, 20.6, 1.44, "§4", 1.15); leyenda_banda(o, N, -20.2, 1.42, "PROPIEDAD PRIVADA", .55); emblema_banda(o, N, 15.6, 1.42, .66)
    sol_piso(o, piso_q(0, 23.4, lambda y: N.cubierta(y)), .85)
    o.cil((0, 17.4, 3.68), 1.55, .3, "casco2", "z", 22); o.cil((0, -20.4, 3.22), 1.55, .16, "casco2", "z", 22)
    # torre de mando: caseta en cuña y la pirámide
    k = Bloque(o, sim([(.9, 14.6), (2.3, 13.0), (2.6, 11.4), (2.6, 8.9), (2.2, 8.3)]), ZC + .1, ZC + 2.0, [.7, .4, .18, .1, .1, .1, .18, .4, .7, 1.0], "torre", "cubierta"); n = k.n; cornisa(k, .04, "ambar")
    for i in (0, 1, n - 2, n - 3, n - 1):
        w = np.linalg.norm(k.t[i] - k.t[(i + 1) % n]) * .82; k.placa(i, .5, .74, w, .26, "vidrio", e=.04); chapado(k, i, max(1, int(k.ancho(i) / 1.3)), (.06, .56), ("torre", "malva", "torre"))
    b = caseta(o, 1.75, 13.0, 8.7, ZC + 2.0, 1.0, .5, .12, 3); piramide(o, 0, 10.7, ZC + 3.0, 1.45, 1.75, 6.4)
    for s in (1, -1):
        o.cil((s * 3.0, 11.2, 3.86), .72, .88, "casco2", "z", 14, r2=.62); o.cil((s * 2.7, -15.6, 3.76), .72, 1.08, "casco2", "z", 14, r2=.62)
        antena(o, s * 2.0, 8.9, ZC + 2.0, 2.4, "acero", "ambar"); domo(o, s * 1.95, 12.4, ZC + 2.1, .26, "torre"); o.caja((s * 2.25, 10.2, ZC + 1.6), (.1, .6, .1), "neon")
    # casa de máquinas a popa, con dos escapes y el portón
    c = caseta(o, 2.1, -12.6, -17.4, ZC, 1.7, .6, .12, 4); p, d, up, nn = c.pared(3, .5, .05); q = boca(o, p, d, up, 1.5, 1.4); reja_boca(o, q, 1.5, 1.4)
    for s in (1, -1):
        chimenea(o, s * .85, -13.9, ZC + 1.7, .55, .85, 1.7, .4)
    piramide(o, 0, -16.2, ZC + 1.7, .72, .72, 3.0, cruz=False, ojo=False, hiladas=2, punta="punta2", hueso="radar2")
    bitas(o, N, (24.6, 14.4, -23.0, -27.0), .4); o.caja((0, 21.4, 3.98), (.8, .7, .36), "acero", b=.05); peligro(o, (0, -26.4, 3.2), X, Y, 5.6, .4)
    o.tubo([(0, -27.6, 3.2), (0, -28.0, 4.8)], .04, "acero", 5)


def construir():
    o = Obra(); casco(o); o.en("puente", "hull"); galpon(o); puente(o); torre_ojival(o, 2, 5.3, .16, 1.5); rotativa_naval(o); lancha_mar(o); LAN.colocar(o); bandera_lib(o, (0, -28.0, 4.8), 1.3, .78)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 14)) + tuple((c, f"muzzle_chica_{n}") for n, c0 in (("A", 10), ("D", 34), ("B", 58), ("C", 74)) for c in range(c0, c0 + 26, 3))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 10.7, ZC + 3.0 + 6.4 * .66)), "radar2": ("hull", (0, -16.2, ZC + 1.7 + 3.0 * .66)), "bandera": ("hull", (0, -28.0, 4.8))}
    GR.huesos(H); BAT.huesos(H); LAN.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 14), ["radar", "radar2"], ["bandera"], peso=.6)
    girar(p, a, f, BAT); LAN.pose(p, a, f)
    return p
