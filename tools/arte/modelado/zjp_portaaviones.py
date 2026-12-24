"""Portaaviones de ZJP, clase Ryujin: el casco abajo, dos pisos de hangar encima y la pista apoyada en puntales en las dos puntas, con el puente escondido bajo el
labio de proa y las chimeneas dobladas hacia el agua, como los de Yokosuka. En los vanos del hangar todavía viaja carga de la HSN. Isla chica a babor."""
from zjp_estilo import *

N = Casco([(31, .05, .2, 3.0, .34, 5.5), (29, .75, 1.4, 2.8, 1.95, 5.3), (26.5, 1.7, 2.8, 2.5, 3.5, 5.0), (18, 3.9, 4.7, 2.1, 5.0, 4.4), (5, 5.0, 5.6, 2.0, 5.7, 4.2), (-16, 5.0, 5.6, 2.0, 5.7, 4.2), (-27, 4.0, 4.9, 2.0, 5.0, 4.3), (-31, 2.7, 3.8, 2.1, 4.0, 4.5)], 2.7, 42, lanza=2.6, tramo=8, bulbo=1.8)
Z1, Z2, ZD = 4.2, 6.3, 9.0
CUB = [(4.6, -32.0), (5.9, -28.0), (6.2, -14.0), (6.2, 12.0), (5.0, 21.0), (3.9, 28.2), (-3.9, 28.2), (-5.0, 21.0), (-6.2, 12.0), (-6.2, -14.0), (-5.9, -28.0), (-4.6, -32.0)]
YP = 28.2
BAT = Bateria("chica", "chica", "chica_canon", [("A", 6.6, 13.6, 7.0, -60, 1.1), ("B", -6.6, 13.6, 7.0, 60, 1.1), ("C", 6.6, -25.6, 7.0, -130, 1.1), ("D", -6.6, -25.6, 7.0, 130, 1.1), ("E", 0, 29.4, 5.42, 0, 1.0)], (0, 0, .86), (0, 1.1, .86), amp=34)
ELEV = (-7.4, -11.0)
SALEN = {"P": (-1.6, 6.0, 6), "Q": (1.6, 2.0, 56)}
IX, IY = -7.3, 1.5
EC = 1.1
YB = [26.0 - 3.0 * k for k in range(19)]


def casco(o):
    modelar(o, N, (27, 20))
    bloques(o, N, YB, {(3, 2), (7, 0), (8, 0), (12, 2), (15, 1)}, ((3, "三"), (12, "十")), hsn=(5, 10, 11, 13))
    sol(o, N, 24.4, 1.42, 1.15)
    tachado(o, N, -14.5, 1.38, .9)
    ancla(o, N, 21.4, 1.62)
    borda(o, N, (30.4, 28, 25, 22, 20.4)); borda(o, N, (-27, -29, -30.6), .97)


def hangar(o):
    o.en("puente", "hull")
    matricula(o, N, -23.6, 1.3, "二十", 1.25)
    # piso de abajo: vanos con carga; piso de arriba: cerrado, con persianas
    o.caja((0, -2.6, (Z1 + Z2) / 2), (8.6, 45.0, Z2 - Z1), "hueco")
    for y in (20.0, -25.2):
        o.caja((0, y, (Z1 + Z2) / 2), (10.0, .3, Z2 - Z1), "gris2")
    a = Bloque(o, octogono(5.15, 18.8, -24.4, .5), Z2 - .2, ZD - .5, 0., "gris2", "gris2")
    o.malla([(x, y, Z2 - .2) for x, y in octogono(5.15, 18.8, -24.4, .5)[::-1]], [tuple(range(8))], "grafito")
    for i in (1, 5):
        for k in range(14):
            u = (k + .5) / 14
            if k % 3 == 1:
                a.rejilla(i, u, .5, a.ancho(i) / 14 * .84, 1.7, 7, "grafito")
            else:
                a.placa(i, u, .5, a.ancho(i) / 14 * .93, 2.1, "minio" if k in (5, 12) else "petroleo" if k in (3, 9) else "gris", e=.06)
    # puente bajo el labio de proa, de borda a borda
    b = Bloque(o, octogono(4.7, 21.4, 18.4, 1.3), Z1 + .3, Z2 + .1, 0., "gris", "gris2")
    c = Bloque(o, octogono(5.0, 21.8, 18.4, 1.4), Z2 + .1, ZD - .5, -.05, "crema", "gris2")
    c.ventanas([5, 6, 7, 0, 1], .6, .62, .32); cornisa(c, .03)
    for i in (0, 6, 7):
        b.placa(i, .5, .5, b.ancho(i) * .8, 1.2, "gris2", e=.05)
    for s in (1, -1):
        for y in np.linspace(17.0, -23.8, 15):                  # columnas del costado, con su diagonal
            o.caja((s * 5.3, y, (Z1 + Z2) / 2), (.3, .26, Z2 - Z1), "gris"); o.tubo([(s * 5.35, y, Z2 - .1), (s * 6.0, y, ZD - .5)], .07, "gris2", 5)
        o.caja((s * 5.32, -3.4, Z1 + .5), (.08, 41, .07), "acero")
        # puntales de proa y de popa
        for y, x in ((24.0, 3.6), (27.2, 2.6), (-27.0, 4.2), (-30.0, 3.4)):
            zb = N.cubierta(min(30, y))
            o.tubo([(s * x, y, zb - .1), (s * x, y, ZD - .5)], .15, "gris", 7); o.tubo([(s * x, y, zb + .4), (s * x * .2, y, ZD - .6)], .07, "gris2", 5)
        for y0, y1, x0, x1 in ((24.0, 27.2, 3.6, 2.6), (-27.0, -30.0, 4.2, 3.4), (21.6, 24.0, 4.6, 3.6)):
            o.tubo([(s * x0, y0, N.cubierta(y0) + .3), (s * x1, y1, ZD - .6)], .07, "gris2", 5)
        for y in (13.6, -25.6):                                 # balcones de la defensa
            Bloque(o, [(s * 6.6 + a, y + b) for a, b in ((-1.3, -.9), (.9, -.9), (.9, .9), (-1.3, .9))] if s > 0 else [(s * 6.6 + a, y + b) for a, b in ((-.9, -.9), (1.3, -.9), (1.3, .9), (-.9, .9))], 6.7, 7.0, 0., "gris2", "cubierta")
            o.tubo([(s * 7.2, y, 6.7), (s * 5.4, y, 5.2)], .09, "gris2", 5)
    # chimeneas dobladas hacia el agua, a estribor
    for y in (3.4, -1.6):
        E = lambda c, d, r: [V(c, dtype=float) + V([d[1], 0, -d[0]]) * r * math.sin(t) + Y * r * 1.5 * math.cos(t) for t in np.linspace(0, 2 * math.pi, 11)]
        P = [((5.0, y, 7.4), (1, 0), 1.0), ((6.4, y - .1, 7.35), (.97, -.26), 1.0), ((7.4, y - .3, 6.8), (.7, -.71), .98), ((7.95, y - .5, 5.9), (.3, -.95), .94), ((8.1, y - .7, 4.8), (.1, -1), .9)]
        L = [E(*q) for q in P]
        o.loft(L[:4][::-1], "gris", tapas=False); o.loft(L[3:][::-1], "negro", tapas=False)
        o.malla(L[-1][:-1], [tuple(range(10))], "negro"); o.malla(L[-1][:-1], [tuple(range(10))[::-1]], "negro")
        o.tubo([q + (q - V(P[3][0])) * .04 for q in L[3]], .07, "rojo", 4)


def cubierta(o):
    o.en("puente", "hull")
    d = Bloque(o, CUB, ZD - .5, ZD, 0., "casco2", "vuelo")
    o.malla([(x, y, ZD - .5) for x, y in CUB], [tuple(range(len(CUB) - 1, -1, -1))], "grafito")
    for i in range(d.n):
        d.placa(i, .5, .5, d.ancho(i) * .985, .2, "gris", e=.04)
    z = ZD + .012
    sol_plano(o, (0, 20.6, ZD), X, Y, 2.5, g=.014, grua=True)
    for x in (-3.3, 3.3):                                       # pista y rayas en abanico
        raya(o, x, -8.0, z, .13, 40.0)
    for k in range(11):
        raya(o, 0, -26.0 + 3.6 * k, z, .16, 1.9, "ambar")
    for s in (1, -1):
        o.malla([(s * 3.25, 12.2, z), (s * 3.38, 12.2, z), (s * 2.9, 27.8, z), (s * 2.77, 27.8, z)], [(0, 1, 2, 3)[::s]], "linea")
    for k in range(9):                                          # popa a rayas rojas y blancas
        raya(o, -4.0 + k, -30.4, z, .98, 2.2, "sol" if k % 2 == 0 else "marca")
    for x, y0, _ in SALEN.values():
        L = 17.4 - y0
        for q in (-.55, .55):
            raya(o, x + q, y0 + L / 2 - 1.2, z, .07, L, "ambar")
        o.chapa([(x - 1.05, y0 - 2.0, ZD + .02), (x + 1.05, y0 - 2.0, ZD + .02), (x + 1.05, y0 - 2.5, ZD + .8), (x - 1.05, y0 - 2.5, ZD + .8)], "gris2", e=.05, junta=0, ch=.02)
        for q in (-.7, .7):
            o.tubo([(x + q, y0 - 3.1, ZD), (x + q, y0 - 2.55, ZD + .6)], .04, "acero", 4)
    for k in range(4):
        y = -24.5 + 2.0 * k
        o.tubo([(-3.0, y, ZD + .05), (3.0, y, ZD + .05)], .025, "acero", 4)
        for x in (-3.15, 3.15):
            o.caja((x, y, ZD + .06), (.3, .4, .12), "grafito")
    peligro(o, (0, 28.0, ZD), X, Y, 7.4, .36, g=.018)
    for i in (1, 2, 3, 7, 8, 9):
        a, b = V([*CUB[i], z]), V([*CUB[(i + 1) % len(CUB)], z])
        t = unir(b - a); w = np.cross(Z, t)
        o.malla([a + w * .25 + t * .1, b + w * .25 - t * .1, b + w * .38 - t * .15, a + w * .38 + t * .15], [(0, 1, 2, 3)], "linea")
    for y in (18, 6, -6, -18):
        for s in (1, -1):
            o.caja((s * (5.2 if y == 18 else 6.0), y, ZD + .05), (.16, .16, .1), "luz")
    for q in (-1, 1):
        o.caja((-6.35, ELEV[1] + q * 1.95, 7.3), (.3, .16, 3.0), "grua")
    o.tubo([(0, -31.8, ZD), (0, -32.2, ZD + 1.4)], .035, "laton", 5)


def plataforma_e(o):
    x, y = ELEV
    o.caja((x, y, ZD - .15), (2.4, 3.7, .26), "casco2"); o.caja((x, y, ZD - .012), (2.3, 3.6, .03), "vuelo")
    peligro(o, (x - 1.05, y, ZD + .004), Y, -X, 3.4, .24, g=.01)


def isla(o):
    o.en("puente", "hull")
    Bloque(o, [(IX - 1.5, IY - 3.4), (IX + 1.5, IY - 3.4), (IX + 1.5, IY + 3.0), (IX - 1.5, IY + 3.0)], ZD - .8, ZD + .02, -.1, "gris2", "cubierta")
    for y in (IY - 2.6, IY, IY + 2.2):
        o.tubo([(IX - .6, y, ZD - .8), (-5.4, y, 6.6)], .12, "gris2", 6)
    o.mover(mat(None, (IX, 0, 0)))
    caseta(o, 1.2, IY + 2.6, IY - 3.0, ZD, 1.3, .4, .05, cols=3, salto=4)
    o.volver()
    pagoda(o, IY + .7, ZD + 1.3, .92, [(1.0, 1.75, 1.9, 1.4, 0, "puente"), (.95, 1.4, 1.4, 1.2, .1, "radar"), (.8, 1.6, 1.2, 1.1, -.05, "puente"), (.8, 1.1, 1.2, .9, .1, "liso")], tope=.85, patas=False, x=IX)
    o.tubo([(IX, IY - 1.4, ZD + 1.3), (IX, IY - 1.8, ZD + 6.6)], .06, "acero", 6)
    for q, w in ((4.6, 1.3), (5.5, .9)):
        o.caja((IX, IY - 1.7, ZD + q), (w, .05, .05), "acero")
    grua_martillo(o, 5.3, -19.0, ZD, 2.6, 4.4, .75)
    for x, y, g in ((4.6, -6.4, 20), (4.4, 9.2, 0)):
        o.mover(mat(rot("z", g), (x, y, ZD))); o.caja((0, 0, .16), (.42, .72, .24), "grua", b=.04); o.caja((0, -.12, .34), (.36, .24, .14), "vidrio", b=.02); o.volver()


def carga(o):
    g = np.random.default_rng(12)
    for m in COLS:
        contenedor(o, m)
    Y_ = np.linspace(17.0, -23.8, 15)
    for k, (a, b) in enumerate(zip(Y_, Y_[1:])):
        for s in (1, -1):
            if (k + (s > 0)) % 4 == 3:
                continue                                         # vano libre: se ve el fondo del hangar
            for n in range(3 if g.random() < .75 else 2):
                o.copias[f"cont_{COLS[int(g.integers(0, 5))]}"].append((mat(np.diag([1.25, .94, 1.12]), (s * 4.75, (a + b) / 2, Z1 + .04 + CH * 1.12 * n)), igual))


def construir():
    o = Obra()
    casco(o); hangar(o); cubierta(o); isla(o); carga(o); ciws(o)
    o.en("elevador", "elevador"); plataforma_e(o)
    tsubame(o)
    L = [(4.6, -9.2 - 2.4 * k, 60) for k in range(3)] + [(-4.7, -16.4 - 2.4 * k, -60) for k in range(3)] + [(4.6, 4.6 - 2.4 * k, 60) for k in range(3)] + [(-4.6, 9.6, -55), (4.3, 12.2, 55)]
    o.copias["avion"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L]
    o.copias["avion"].append((mat(rot("z", -90) * EC, (*ELEV, ZD + .02)), lambda h: "elevador"))
    for n, (x, y, _) in SALEN.items():
        o.copias["avion"].append((mat(np.eye(3) * EC, (x, y, ZD + .02)), lambda h, n=n: f"vuelo_{n}"))
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.4, .8, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -32.2, ZD + 1.4)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(BAT.disparos(3, 6)) + tuple((c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items())
ANIMS = CUADROS_MAR


def huesos():
    z = ZD + 1.3 + sum(q + .11 for q in (1.0, .95, .8, .8)) + .24
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -32.2, ZD + 1.4)), "elevador": ("hull", (*ELEV, ZD)), "radar": ("hull", (IX, IY + .8, z)), "grua": ("hull", (5.3, -19.0, ZD + 2.6))}
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.5, ZD + .4))
    BAT.huesos(H)
    return H


def despegue(t, y0):
    """Carrera por la pista, salto y trepada. t en cuadros desde el disparo."""
    if t < 0 or t >= 48:
        return I3, (0, 0, 0), 1.
    if t < 36:
        d = .075 * t * t if t < 18 else 24.3 + 2.7 * (t - 18)
        u = max(0., y0 + d - YP)
        k = min(1., u / 14)
        return rot("x", 14 * k), (0, d, .27 * u * k), 1. if t < 34 else .02
    return I3, (0, 0, 0), .02 if t < 39 else min(1., (t - 38) / 7)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.3)
    u = .5 - .5 * math.cos(w)
    p["elevador"] = (I3, (0, 0, -2.7 * u * u * (3 - 2 * u)))
    p["grua"] = (rot("z", 180 + (30 * math.sin(w) if a == "idle" else 0)), (0, 0, 0))
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = despegue(f - f0, y0) if a == "attack" else (I3, (0, 0, 0), 1.)
    return p
