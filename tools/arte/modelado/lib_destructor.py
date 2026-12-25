"""Destructor del Liberculto, el Caminante: el que anda sobre las aguas. Un hidroala de noventa metros: parado flota como cualquiera y, al navegar, el casco sale entero del agua y corre
sobre tres planos sumergidos. Una torre de riel, rotativas en las bandas y dos racimos de misiles inclinados a popa."""
from lib_mar import *

N = Casco([(23, .05, .22, 1.9, .3, 3.5), (20.5, .4, 1.05, 2.0, 1.35, 3.42), (16, 1.1, 2.1, 2.05, 2.3, 3.3), (9, 1.9, 2.95, 2.0, 3.0, 3.15), (0, 2.3, 3.35, 1.9, 3.25, 3.0), (-10, 2.4, 3.35, 1.85, 3.2, 2.9), (-20, 2.15, 2.95, 1.8, 2.85, 2.85)], 1.7, 40, lanza=3.4, tramo=9)
SUBE = 3.3                                                            # lo que se levanta el casco al navegar
ZF = -4.7
GR = Bateria("torre", "torre", "canon", [("A", 0, 12.0, 3.24, 0, 1.0)], (0, .9, .6), (0, 5.8, .6), retro=.45, amp=18)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 2.35, 1.2, 4.62, -38, .82), ("B", -2.35, 1.2, 4.62, 38, .82)], CIW["eje"], CIW["boca"], amp=30)
IN = 24.
T_ = [(s, i, k) for s in (1, -1) for i in range(2) for k in range(2)]
XT, YT, ZT = (1.05, 1.98), -10.4, (3.62, 4.42)
SAL = Salva([(n, (s * XT[i], YT, ZT[k] + .02), IN, -s * 4, c, None, "x", 0) for n, (s, i, k), c in (("A", (1, 0, 1), 8), ("B", (-1, 1, 1), 26), ("C", (1, 1, 0), 44), ("D", (-1, 0, 0), 62))], rumbo_final=9., vuelo=36)


def casco(o):
    modelar(o, N, ambar=(1.0, 1.99)); blindaje(o, N, [15.5 - 2.6 * k for k in range(14)], 1.06, 1.72, ("casco", "casco", "malva", "casco", "casco2"), e=.05, junta=.025)
    for y in np.linspace(8, -18, 9):
        N.placa(o, y, .5, .5, .14, "negro", e=.02)
    ancla(o, N, 18.6, 1.5)
    borda(o, N, (21.5, 19, 16.5, 14), .93, .24, 1.2); borda(o, N, (-14.6, -17, -19.6), .97, .24, 1.2)
    # planos: dos patas a media eslora y una a proa, con el góndola del impulsor en cada pie
    P = lambda y0, y1: [(-.14, y1 + .3), (0, y1), (.14, y1 + .3), (.17, (y0 + y1) / 2 + .2), (0, y0), (-.17, (y0 + y1) / 2 + .2)]
    for x, y, zt in ((2.3, -9.0, .4),):
        q = V(P(1.1, -1.1)) + [x + .5, y]; Prisma(o, q, q - [.5, 0], ZF, zt, "torre", "torre")
        o.torno((x + .5, y, ZF), [(.02, 2.1), (.26, 1.7), (.4, .9), (.42, -.9), (.3, -1.7), (.2, -1.9)], "casco2", "y", 12); o.torno((x + .5, y, ZF), [(.44, .55), (.44, .7)], "ambar", "y", 12, tapas=False)
        for g in range(5):
            o.mover(mat(rot("y", 72 * g), (x + .5, y - 1.95, ZF))); o.malla([(-.08, .1, .1), (.1, -.1, .1), (.24, -.12, .72), (.02, .1, .78)], [(0, 1, 2, 3), (3, 2, 1, 0)], "oro"); o.volver()
    plano(o, [(.02, -8.2, -9.5, ZF, .22), (2.8, -8.4, -9.6, ZF, .22), (6.1, -9.4, -10.1, ZF + .55, .1)], "torre", "torre")
    plano(o, [(.02, 13.9, 12.4, ZF, .2), (3.7, 13.0, 12.2, ZF + .3, .1)], "torre", "torre")


def puente(o):
    o.en("puente", "hull")
    q = V([(-.13, 12.5), (0, 12.1), (.13, 12.5), (.16, 13.4), (0, 14.3), (-.16, 13.4)]); Prisma(o, q, q, ZF, .2, "torre", "torre"); o.torno((0, 13.2, ZF), [(.02, 1.5), (.24, 1.1), (.28, -.7), (.03, -1.6)], "casco2", "y", 10)
    leyenda_banda(o, N, 15.6, 1.45, "§14", .95); leyenda_banda(o, N, -5.0, 1.42, "NO PISAR", .5, "aviso"); emblema_banda(o, N, -15.4, 1.42, .52)
    # caseta única en cuña, con la pirámide encima
    z = 2.98
    k = Bloque(o, sim([(.55, 8.9), (1.75, 6.2), (2.6, 2.4), (2.75, -3.4), (2.0, -6.4)]), z, z + 1.72, [1.0, .62, .45, .4, .3, .4, .45, .62, 1.0, 1.9], "torre", "cubierta"); n = k.n
    cornisa(k, .035, "ambar")
    for i in k.par(1):
        k.placa(i, .5, .7, np.linalg.norm(k.t[i] - k.t[(i + 1) % n]) * .8, .2, "vidrio", e=.04)
    for i in k.par(2):
        chapado(k, i, 3, (.1, .62), ("torre", "malva", "torre")); q = boca(o, k.pared(i, .5, .66)[0], *k.pared(i, .5, .66)[1:3], .5, .42); 
    for i in k.par(3):
        p, d, up, nn = k.pared(i, .5, .08); q = boca(o, p, d, up, 1.3, 1.35); reja_boca(o, q, 1.3, 1.35, 6)
    k.placa(4, .5, .45, 2.6, 1.0, "casco2", e=.05); boca(o, k.pared(4, .5, .06)[0], *k.pared(4, .5, .06)[1:3], 1.7, 1.3)
    b = caseta(o, 1.35, 3.5, -1.8, z + 1.7, .85, .5, .14, 3); piramide(o, 0, .9, z + 2.53, 1.1, 1.45, 5.4)
    chimenea(o, 0, -3.6, z + 1.7, .8, .95, 1.5, .4)
    for s in (1, -1):
        o.cil((s * 2.35, 1.2, 4.2), .62, .84, "casco2", "z", 14, r2=.54); antena(o, s * 1.5, -1.3, z + 1.7, 2.0, "acero", "ambar"); domo(o, s * 1.35, -5.0, z + 1.7, .26, "torre"); o.caja((s * 1.9, 3.6, z + 1.32), (.1, .5, .1), "neon")
    o.cil((0, 12.0, 3.2), 1.36, .16, "casco2", "z", 22); celdas(o, 0, 9.1 - 17.0, 2.95, 5, 3, .36)
    # racimos de misiles y popa de trabajo
    for s in (1, -1):
        for i in range(2):
            for j in range(2):
                c = (s * XT[i], YT, ZT[j]); R = rot("z", -s * 4) @ rot("x", IN)
                o.caja((0, 0, 0), (.8, 3.3, .74), "torre" if (i + j) % 2 else "tapa", b=.05, r=R, t=c); o.caja((0, 1.67, 0), (.6, .04, .54), "negro", r=R, t=c); o.caja((0, 1.1, 0), (.83, .12, .77), "ambar", r=R, t=c)
        o.losa([(YT - 1.5, 2.86), (YT + 1.4, 2.86), (YT + 1.2, 3.9), (YT - 1.4, 2.95)], s * 1.5 - .7, s * 1.5 + .7, "casco2", ch=.03)
    helipuerto(o, 0, -16.2, 2.9, 4.6, 5.2, circulo=False); emblema(o, piso_q(0, -16.2, 2.895), 1.25)
    bitas(o, N, (19.0, 7.8, -13.2, -19.2), .35); o.caja((0, 17.4, 3.4), (.7, .6, .34), "acero", b=.05)
    o.tubo([(0, -19.7, 2.85), (0, -20.1, 4.2)], .035, "acero", 5)


def construir():
    o = Obra(); casco(o); puente(o); torre_ojival(o, 1, 4.6, .19, 1.25); rotativa_naval(o); misil(o, 2.7, .2); SAL.colocar(o); bandera_lib(o, (0, -20.1, 4.2), 1.1, .66)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 8)) + tuple((c, f"muzzle_chica_{n}") for n, c0 in (("A", 12), ("B", 48)) for c in range(c0, c0 + 34, 3)) + SAL.disparos()


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, .9, 2.98 + 2.53 + 5.4 * .66)), "bandera": ("hull", (0, -20.1, 4.2))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 8), ["radar"], ["bandera"], peso={"idle": .9, "move": .35, "attack": .6}[a])
    if a == "move":                                              # sobre los planos: arriba, con la proa apenas levantada y sin mecerse
        R, d = p["hull"][:2]; p["hull"] = (rot("x", 1.6) @ R, (d[0], d[1], SUBE + .5 * d[2]))
    girar(p, a, f, BAT); SAL.pose(p, a, f)
    return p


VISTAS = {"tres_cuartos": ((-30, 44, 17), (0, 1.5, 2.2), 60), "arriba": ((-13, 26, 52), (0, 0, 0), 62), "atras": ((26, -40, 17), (0, -1, 2), 62), "costado": ((62, 4, 9), (0, 1, 2.6), 58), "cerca": ((-26, 34, 17), (0, .5, 5), 170), "cerca2": ((28, -32, 17), (0, -4, 4), 170)}
