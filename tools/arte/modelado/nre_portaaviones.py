"""Portaaviones de la NRE, clase Aquilifera. Dos cubiertas: arriba se aterriza, abajo se sale. Los cazas dejan el hangar por tres portones en arco
numerados, como los carros en las carceres del circo, y corren por la cubierta de proa. La isla es el arco de la familia puesto de perfil, a caballo del ascensor."""
from nre_estilo import *

N = Casco([(31, .05, .8, 1.9, .9, 4.2), (27, 1.7, 2.6, 2.1, 2.9, 4.2), (18, 4.1, 4.8, 2.1, 5.0, 4.2), (5, 5.3, 5.9, 2.0, 6.0, 4.2), (-16, 5.3, 5.9, 2.0, 6.0, 4.2), (-31, 4.6, 5.5, 2.1, 5.8, 4.2)], 2.7, 40, lanza=-1.6, tramo=6)
ZH, ZL, ZD = 4.2, 4.8, 7.95                                     # cubierta del casco, de salida y de vuelo
YF, YT, YP = 17.0, 11.8, 31.4                                   # frente de los portones, fondo del túnel y punta de la cubierta de salida
SAL_ = [(5.9, YT), (5.9, 18.0), (5.2, 27.0), (3.7, YP), (-3.7, YP), (-5.2, 27.0), (-5.9, 18.0), (-5.9, YT)]
CUB = [(6.2, -31.6), (7.6, -28.5), (7.6, 11.0), (6.1, 17.7), (-6.1, 17.7), (-7.0, 12.4), (-9.6, 6.0), (-9.6, -14.5), (-7.5, -24.0), (-6.2, -31.6)]
PX, RX = 3.4, 1.44                                              # paso y luz de los portones
SALEN = {"P": (-PX, 18.7, 4), "Q": (PX, 18.7, 52)}              # caza: x, y de arranque, cuadro
BAT = Bateria("chica", "chica", "chica_canon", [("A", 7.7, 14.0, 5.6, -60, 1.1), ("B", -7.9, 14.6, 5.6, 60, 1.1), ("C", 8.3, -29.2, 5.6, -130, 1.1), ("D", -8.3, -28.0, 5.6, 130, 1.1)], (0, 0, .86), (0, 1.1, .86), amp=34)
ELEV = (8.8, -1.0)
AY, AX, GI = -30.4, 1.2, 9.5
EC = 1.06


def casco(o):
    modelar(o, N)
    ys = [15.6 - 2.5 * k for k in range(18)]
    contrafuertes(o, N, ys, w=.3, e=.13)
    cinturon(o, N, ys, e=.08)
    espolon(o, N, 1.8, .9)
    aguila_banda(o, N, 21.0, 1.36, .95)
    ancla(o, N, 18.6, 1.4)


def loza(o, P, z, e, techo="vuelo", canto="trav"):
    """Cubierta volada: polígono antihorario, con fondo y canto."""
    d = Bloque(o, P, z - e, z, 0., "casco2", techo)
    o.malla([(x, y, z - e) for x, y in P], [tuple(range(len(P) - 1, -1, -1))], "grafito")
    for i in range(d.n):
        d.placa(i, .5, .5, d.ancho(i) * .985, e * .42, canto, e=.04)
    return d


def portones(o):
    """Las carceres: tres arcos gruesos con su túnel atrás."""
    H = ZD - .5 - ZL
    for j in (-1, 0, 1):
        vano(o, (j * PX, YF, ZL), -X, Z, camino(RX, H - .16 - RX, PX / 2, H, k=6), .75, "trav", "casco2")
        for s in (1, -1):                                       # luces del marco
            o.caja((j * PX + s * (RX - .04), YF + .4, ZL + .5), (.05, .14, .8), "luz")
        o.caja((j * PX, YF + .78, ZL + H - .1), (.44, .12, .34), "oro", b=.02)
        o.caja((j * PX, YT + 2.4, ZD - .56), (.5, 3.0, .06), "luz")
    for s in (1, -1):
        o.caja((s * 5.5, (YF + .75 + YT) / 2, ZL + H / 2), (.8, YF + .75 - YT, H), "casco2")
        for k in range(2):
            placa(o, (s * 5.93, YT + 1.5 + 2.9 * k, ZL + H / 2), Y * s, Z, 2.7, H * .92, "casco" if k else "sangre", e=.06, ch=.02)
    for x in (-PX / 2, PX / 2):                                 # tabiques entre túneles
        o.caja((x, (YF + YT) / 2, ZL + H / 2), (.36, YF - YT, H), "hueco")


def cubierta(o):
    o.en("puente", "hull")
    # cuerpo del hangar con galería de arcos en las bandas
    c = Bloque(o, sim([(5.86, YT), (6.3, 7.5), (6.3, -26.0), (5.8, -30.8)]), ZH, ZD - .5, 0., "hueco", "casco2")
    for i in (0, 1, 2, 4, 5, 6):
        arqueria(c, i, 0, 1, paso=2.4, e=.26, luz=.76, encendidas=2, k=5)
    arqueria(c, 3, 0, 1, n=3, e=.26, luz=.76, encendidas=1, k=5)
    for i in (1, 5):                                            # señuelos y botes en algunos vanos
        for k in range(14):
            if k % 3 == 1:
                p, a, u, n = c.pared(i, (k + .5) / 14, .0)
                o.mover(mat(np.column_stack([a, n, Z]), p + n * .02)); o.caja((0, .1, .7), (1.3, .5, .4), "ambar" if k % 2 else "acero", b=.06); o.volver()
    # cubierta de salida
    loza(o, SAL_, ZL, .5)
    z = ZL + .012
    for j in (-1, 0, 1):
        x = j * PX
        y1 = YP - (1.2 if j else .4)
        for q_ in (-.6, .6):
            raya(o, x + q_, (YT + 1 + y1) / 2, z, .08, y1 - YT - 1, "ambar")
        raya(o, x, (YF + 1.5 + y1) / 2, z, .13, y1 - YF - 1.5)
        for k in range(5):
            for q_ in (-.95, .95):
                o.caja((x + q_, YF + 2.0 + 2.5 * k, ZL + .03), (.1, .1, .06), "luz")
    portones(o)
    # cubierta de vuelo
    d = loza(o, CUB, ZD, .5)
    for j in (-1, 0, 1):
        texto(o, (j * PX, 17.76, ZD - .43), -X, Z, ("III", "II", "I")[j + 1], .36, "casco2", g=.015)
    z = ZD + .012
    o.mover(mat(rot("z", GI), (AX, AY, 0)))
    for x in (-2.0, 2.0):
        raya(o, x, 19.0, z, .15, 35.6)
    for k in range(12):
        raya(o, 0, 2.6 + 3.0 * k, z, .17, 1.6, "ambar")
    for k in range(4):
        y = 7.5 + 2.1 * k
        o.tubo([(-2.2, y, ZD + .05), (2.2, y, ZD + .05)], .025, "acero", 4)
        for x in (-2.35, 2.35):
            o.caja((x, y, ZD + .06), (.3, .4, .12), "grafito")
    for k in range(5):
        raya(o, -1.5 + .75 * k, 1.9, z, .32, 1.0)
    o.volver()
    aguila(o, (2.2, 13.2, ZD), X, Y, 1.9, "sello", g=.014)
    texto(o, (-3.2, 12.6, ZD), X, Y, "IX", 2.2, "marca", g=.014)
    for i in (1, 2, 4, 5, 6, 7, 8):
        a, b = V([*CUB[i], z]), V([*CUB[(i + 1) % len(CUB)], z])
        t = unir(b - a); w = np.cross(Z, t)
        o.malla([a + w * .25 + t * .1, b + w * .25 - t * .1, b + w * .4 - t * .15, a + w * .4 + t * .15], [(0, 1, 2, 3)], "linea")
    for x, y in ((7.4, -28.4), (7.4, -14), (7.4, 10.8), (-9.4, -14.4), (-9.4, 5.8), (6.0, -31.3), (-6.0, -31.3), (5.9, 17.5), (-5.9, 17.5)):
        o.caja((x, y, ZD + .05), (.16, .16, .1), "luz")
    # ascensores y balcones
    for x, y in ((8.8, -19.5), ELEV):
        for q in (-1, 1):
            o.caja((7.8, y + q * 1.95, 6.3), (.3, .16, 3.0), "oro")
    plataforma(o, 8.8, -19.5, ZD)
    for n_, x, y, z_, g, e in BAT.lista:
        s = 1 if x > 0 else -1
        Bloque(o, [(x + a * .95, y + b) for a, b in ((-2.6 if s > 0 else .1, -.4), (-.1 if s > 0 else 2.6, -.4), (-.1 if s > 0 else 2.6, .4), (-2.6 if s > 0 else .1, .4))], 4.2, 5.35, -.75, "casco2", "cubierta")
        o.caja((x - s * .75, y, 5.47), (3.5, 2.6, .26), "casco", b=.05); o.caja((x - s * .75, y, 5.6), (3.3, 2.4, .02), "cubierta")
    o.tubo([(0, -31.3, ZD), (0, -31.7, ZD + 1.4)], .035, "oro", 5)


def plataforma(o, x, y, z):
    o.caja((x, y, z - .15), (2.4, 3.7, .26), "casco2"); o.caja((x, y, z - .012), (2.3, 3.6, .03), "vuelo")
    raya(o, x + 1.02, y, z + .012, .12, 3.4, "ambar")
    for d in (-1.7, 1.7):
        raya(o, x, y + d, z + .012, 2.0, .1, "ambar")


def isla(o):
    o.en("puente", "hull")
    o.mover(mat(rot("z", 90), (6.15, ELEV[1], 0)))
    arco(o, 0, ZD, 5.7, 5.9, 1.25, 3.0, 2.55, wt=4.3, dt=.95, cae=0., cab=1.7, tam=.95)
    o.volver()
    for y, w in ((-9.4, 1.0), (-12.2, 1.0)):
        escape(o, 6.2, y, ZD, w, 1.0, 2.6)
    o.mover(mat(None, (6.3, 0, 0)))
    b = bastion(o, .95, 9.4, 5.6, ZD, 1.9, .5, .06, cols=2); b.placa(1, .5, .7, 2.2, .3, "vidrio", e=.08); b.placa(5, .5, .7, 2.2, .3, "vidrio", e=.08)
    domo(o, 0, 8.3, ZD + 1.9, .42, "trav"); antena(o, .3, 6.6, ZD + 1.9, 2.2, "acero", "oro")
    o.volver()
    for x, y, g in ((3.4, -3.6, 20), (3.2, -17.6, 70), (4.0, 9.0, 0)):
        o.mover(mat(rot("z", g), (x, y, ZD))); o.caja((0, 0, .16), (.42, .72, .24), "ambar", b=.04); o.caja((0, -.12, .34), (.36, .24, .14), "vidrio", b=.02); o.volver()


def construir():
    o = Obra()
    casco(o); cubierta(o); isla(o); ciws(o)
    o.en("elevador", "elevador"); plataforma(o, *ELEV, ZD)
    aquila(o)
    L = [(4.4, -15.4 - 2.4 * k, 55) for k in range(3)] + [(5.6, -24.6, 40), (3.4, -26.4, 25)] + [(-8.1, -12.6 + 2.5 * k, -65) for k in range(5)] + [(-6.4, 8.8, -45), (2.8, 4.4, 40), (3.4, 1.4, 40), (8.8, -19.5, 90)]
    o.copias["avion"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L]
    o.copias["avion"].append((mat(np.eye(3) * EC, (0, 18.0, ZL + .02)), igual))
    o.copias["avion"].append((mat(rot("z", 90) * EC, (*ELEV, ZD + .02)), lambda h: "elevador"))
    for n, (x, y, _) in SALEN.items():
        o.copias["avion"].append((mat(np.eye(3) * EC, (x, y, ZL + .02)), lambda h, n=n: f"vuelo_{n}"))
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.3, .75, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -31.7, ZD + 1.4)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(BAT.disparos(3, 6)) + tuple((c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items())
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -31.7, ZD + 1.4)), "elevador": ("hull", (*ELEV, ZD))}
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZL)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.5, ZL + .4))
    BAT.huesos(H)
    return H


def salida_(t, y0):
    """Carrera desde el portón, salto de la proa y trepada; después asoma otro del fondo del túnel. t en cuadros desde el disparo."""
    if t < 0 or t >= 54:
        return I3, (0, 0, 0), 1.
    if t < 32:
        d = .068 * t * t if t < 18 else 22.03 + 2.45 * (t - 18)
        u = max(0., y0 + d - YP)
        k = min(1., u / 16)
        return rot("x", 15 * k), (0, d, .30 * u * k), 1. if t < 30 else .02
    u = min(1., max(0., (t - 35) / 18))                           # el siguiente rueda hasta la boca
    return I3, (0, -4.9 * (1 - u * u * (3 - 2 * u)), 0), .02 if t < 34 else min(1., (t - 33) / 2)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), (), ["bandera"], peso=.3)
    u = .5 - .5 * math.cos(w)
    p["elevador"] = (I3, (0, 0, -3.0 * u * u * (3 - 2 * u)))
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = salida_(f - f0, y0) if a == "attack" else (I3, (0, 0, 0), 1.)
    return p
