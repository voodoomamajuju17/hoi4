"""Transporte de ZJP, clase Kōshō: un dique flotante con motor. Castillo de carguero de la HSN a proa y, entre dos paredes, un destructor a medio armar que se termina
en viaje. En reposo la grúa martillo le baja el puente de mando."""
from zjp_estilo import *

N = Casco([(27, .05, .2, 2.4, .32, 6.0), (25.4, .85, 1.45, 2.25, 1.65, 5.8), (23.5, 1.9, 2.7, 2.1, 2.9, 5.5), (18, 3.9, 4.4, 1.9, 4.5, 5.1), (12.2, 4.8, 5.0, 1.7, 4.9, 4.9), (12.0, 4.8, 5.0, 1.7, 5.0, 2.0), (-18, 4.8, 5.0, 1.5, 5.0, 2.0), (-24, 4.3, 4.8, 1.5, 4.8, 2.0)], 2.2, 42, lanza=2.4, tramo=7, bulbo=1.2, suaves=1)
zc = N.cubierta
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 23.4, 5.62, 0, 1.0), ("B", 4.25, -21.6, 5.72, 180, 1.0), ("C", -4.25, -21.6, 5.72, 180, 1.0)], (0, 0, .86), (0, 1.1, .86), amp=32)
ZW, W0, W1 = 5.7, 3.45, 4.98                                     # paredes: altura, cara de adentro y de afuera
WY0, WY1 = 12.1, -22.8
GX, GY, GH, GL = 4.2, -3.2, 4.6, 5.25
ZH, ZQ, HB = 2.55, 4.95, 1.25                                    # casco en obra: quilla, cubierta, media manga
SUBE = 1.35
YB = [24.0 - 2.8 * k for k in range(17)]


def casco(o):
    modelar(o, N, (24, 13.4))
    bloques(o, N, YB, {(8, 0), (12, 0)}, (), hsn=(1, 5, 6, 10, 11, 14), us=(1.03, 1.44, 1.72))
    tachado(o, N, 19.8, 1.4, .95)
    ancla(o, N, 22.2, 1.66)
    borda(o, N, (26.4, 24, 21, 18, 15, 12.8))


def paredes(o):
    o.en("pared", "hull")
    b = Bloque(o, [(W0, WY1), (W1, WY1), (W1, WY0), (W0, WY0)], 1.9, ZW, 0., "casco2", "gris2")
    n = 12
    for i, vs in ((1, (.02, .5, .97)), (3, (.02, .34, .66, .97))):
        for k in range(len(vs) - 1):
            m = [("minio" if (5 * q + 3 * k + i) % 13 == 2 else "petroleo" if i == 1 and q in (3, 4, 8) else ("casco" if i == 1 else "gris")) for q in range(n)]
            panelear(b, i, np.linspace(.004, .996, n + 1), vs[k:k + 2], m, e=.045, junta=.018)
    panelear(b, 0, (.02, .98), (.02, .97), "casco", e=.045); panelear(b, 2, (.02, .98), (.02, .97), "gris", e=.045)
    L = WY0 - WY1
    peligro(o, (W0 + .16, (WY0 + WY1) / 2, ZW), -Y, X, L - .4, .24); peligro(o, (W0 - .05, (WY0 + WY1) / 2, ZW - .3), Y, Z, L - .4, .3)
    baranda(o, [(W1 - .06, WY1 + .2, ZW), (W1 - .06, WY0 - .2, ZW)], m="acero", h=.3, paso=1.5, r=.014)
    for y in np.linspace(9.6, -20.4, 11):                        # luces y escalas de adentro
        o.caja((W0 - .06, y, 4.4), (.06, .3, .12), "luz")
    # chimenea chata de cada sala de máquinas
    chimenea(o, 4.22, -17.4, ZW, .52, .9, 1.9, .3)
    for y in (-13.9, -14.6):
        o.cil((4.22, y, ZW + .25), .24, .5, "gris", "z", 10); o.cil((4.22, y, ZW + .54), .32, .1, "grafito", "z", 10)
    o.copias["pared"] = [(np.eye(4), igual), (ESX, igual)]


def forma(y):
    """Media cuaderna del destructor en obra: (medio ancho en cubierta, medio ancho abajo, arrufo)."""
    y = max(-19.6, min(9.6, y))
    w = HB * float(np.interp(-y, [-9.6, -7.5, -4.5, -1, 10, 16, 19.6], [.05, .34, .72, 1., 1., .84, .66]))
    return w, w * float(np.interp(-y, [-9.6, -4.5, 0, 10, 19.6], [.1, .5, .8, .85, .5])), .055 * max(0., y - 1) ** 1.35


def costilla(y, k=1.):
    w, b, a = forma(y)
    zq = ZH + (.9 * max(0, y - 6.5) / 3.1 if y > 6.5 else 0) + (.7 * max(0, -14 - y) / 5.6)
    zt = ZQ + a
    return [V([.02, y, zq]), V([b * .62 * k, y, zq + .1]), V([b * k + .02, y, zq + .45]), V([(b * .35 + w * .65) * k + .02, y, (zq + .45) * .45 + zt * .55]), V([w * k + .02, y, zt])]


def obra(o):
    """El destructor: proa pintada, medio en antióxido, popa en cuadernas. Va en el juego del casco (se espeja)."""
    for ya, yb, m, h in ((9.6, 3.4, "casco", 5), (3.4, -6.6, "minio", 5), (-6.6, -11.8, "minio", 4)):
        ys = [y for y in np.linspace(ya, yb, 5)]
        o.loft([costilla(y)[:h] for y in ys], m, tapas=False)
        o.loft([costilla(y, .96)[:h][::-1] for y in ys], "gris2", tapas=False)
    o.loft([[V([0, y, costilla(y)[4][2] + .02]), costilla(y)[4]] for y in np.linspace(9.6, -6.6, 8)], "gris2", tapas=False)
    w, zt = costilla(-6.6)[4][0], costilla(-6.6)[4][2]
    q = costilla(-6.6, .97)
    o.malla([*q, V([0, -6.6, zt])], [tuple(range(6)), tuple(range(6))[::-1]], "gris2")
    for y in (6.4, 3.4, .4, -2.6, -6.6):                         # costuras
        o.tubo([p + V([.012, 0, 0]) for p in costilla(y)[1:]], .03, "gris2", 4)
    for y in np.arange(-7.4, -19.8, -.8):                        # cuadernas a la vista
        o.tubo(costilla(y), .05, "minio", 4); w, _, a = forma(y); o.tubo([costilla(y)[4], V([0, y, ZQ])], .04, "minio", 4)
    for j in (2, 3, 4):
        o.tubo([costilla(y)[j] for y in (-6.6, -10, -14, -19.6)], .04, "gris2", 4)
    # andamio
    for y in np.linspace(8.2, -19.0, 9):
        for x in (1.95, 2.75):
            o.tubo([(x, y, 2.0), (x, y, 5.1)], .035, "grua", 4)
        o.tubo([(1.95, y, 2.1), (2.75, y, 3.5)], .022, "acero", 3)
    for z in (3.5, 4.7):
        for x in (1.95, 2.75):
            o.tubo([(x, 8.2, z), (x, -19.0, z)], .028, "grua", 4)
        for a, b in ((8.2, 1.4), (-5.4, -12.2), (-12.2, -19.0)) if z > 4 else ((4.8, -5.4), (-8.8, -15.6)):
            o.caja((2.35, (a + b) / 2, z + .04), (.72, a - b, .06), "lino")
    for y in np.linspace(7.4, -18.6, 9):                         # picaderos
        z = costilla(y)[1][2]
        o.caja((.36, y, (2.0 + z) / 2), (.72, .5, z - 2.0), "ocre"); o.caja((.9 * forma(y)[1] + .16, y, 2.3), (.3, .4, .66), "grafito")


def modulo(o):
    """Lo que baja la grúa: el puente del destructor, con dos plataformas ya puestas. Origen en el gancho; piso a -ALTO."""
    o.en("modulo", "gancho")
    z = -ALTO
    b = Bloque(o, octogono(1.02, 1.3, -1.3, .4), z, z + .9, .05, "gris2", "gris2")
    for i in range(8):
        b.placa(i, .5, .5, b.ancho(i) * .9, .74, "minio" if i in (2, 5) else "crema", e=.04)
    c = Bloque(o, octogono(.74, .95, -.7, .3), z + .9, z + 1.5, -.05, "gris", "gris2"); c.ventanas([6, 7, 0, 1, 5], .62, .26, .24)
    plataforma(o, octogono(.95, 1.25, -.95, .4), z + 1.5, .08)
    d = Bloque(o, octogono(.42, .5, -.4, .16), z + 1.58, z + 1.95, .04, "minio", "gris2")
    for s in (1, -1):
        for y in (.9, -.9):
            o.tubo([(s * .8, y, z + .9), (s * .1, y * .1, -.02)], .018, "negro", 3)


ALTO = 2.6


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 14.9, 1.42, "六十", 1.2)
    o.caja((0, 12.12, 3.4), (2 * W0, .12, 2.9), "gris2")
    for s in (1, -1):
        o.caja((s * 2.0, 12.02, 3.0), (1.5, .08, 1.8), "grafito"); peligro(o, (s * 2.0, 11.97, 4.05), X, Z, 1.7, .22)
    a = caseta(o, 3.3, 20.2, 12.9, 4.85, 1.5, 1.0, .06, cols=4, salto=5)
    a.baranda(range(8), .26)
    b = caseta(o, 2.5, 18.6, 13.6, 6.35, 1.2, .8, .05, cols=3, m="crema", salto=8)
    puente_mando(o, 2.2, 17.6, 14.8, 7.55, 1.15, alas=1.5, r=.9)
    pagoda(o, 16.6, 8.7, .92, [(.8, 1.6, 1.6, 1.3, 0, "radar"), (.75, 1.25, 1.4, 1.0, .1, "puente"), (.6, 1.0, 1.0, .9, 0, "liso")], tope=.8, patas=False)
    tridente(o, 14.0, 7.55, 1.75, 3.3, alto=1.0, r=.13, plumas=False)
    for s in (1, -1):
        bote(o, s * 3.95, 15.6, 5.05); antena(o, s * 2.6, 13.4, 6.35, 2.0, "acero", "laton"); director(o, s * 2.7, 18.4, 6.35, .26, -s * 40)
    o.cil((0, 23.4, 5.5), .7, .24, "gris2", "z", 14)
    bitas(o, N, (24.6, 21.2), .45)
    grua_martillo(o, GX, GY, ZW, GH, GL, 1.0, suelto=True, carga=.5)
    # portón de popa abatido y defensas
    o.caja((0, -23.4, 2.1), (6.6, 1.1, .2), "grafito"); peligro(o, (0, -23.5, 2.2), X, Y, 6.2, .4, g=.03)
    for s in (1, -1):
        o.caja((s * 4.25, -21.6, ZW + .02), (1.2, 1.2, .06), "cubierta")
    o.tubo([(-4.7, -22.6, ZW), (-4.7, -23.0, ZW + 1.6)], .035, "laton", 5)
    o.caja((-.75, -9.0, 4.86), (.1, .1, .1), "arco"); o.caja((.9, -13.8, 4.4), (.1, .1, .1), "arco")


def carga(o):
    g = np.random.default_rng(4)
    for m in COLS:
        contenedor(o, m)
    for s, ys in ((-1, (10.4, 7.6, 4.8, 2.0, -.8, -3.6, -6.4, -9.2)), (1, (10.4, 7.6, 4.8, 2.0, -9.2))):
        for y in ys:
            for x in (3.92, 4.56):
                for n in range(int(g.integers(1, 3))):
                    o.copias[f"cont_{COLS[int(g.integers(0, 5))]}"].append((mat(None, (s * x, y, ZW + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); obra(o); paredes(o); puente(o); modulo(o); carga(o); ciws(o)
    o.copias["modulo"] = [(mat(rot("z", 90), (GX - GL * .8, GY, ZW + GH - 1.1)), igual)]
    o.copias["grua"] = [(mat(rot("z", 90), (GX, GY, ZW + GH)), igual)]; o.copias["gancho"] = [(mat(rot("z", 90), (GX - GL * .8, GY, ZW + GH)), igual)]
    bandera(o, "bandera", "bandera", (0, 0, 0), 1.1, .65, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (-4.7, -23.0, ZW + 1.6)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (-4.7, -23.0, ZW + 1.6)), "radar": ("hull", (0, 16.6, 8.7 + sum(q + .11 for q in (.8, .75, .6)) + .24)),
         "grua": ("hull", (GX, GY, ZW + GH)), "gancho": ("grua", (GX - GL * .8, GY, ZW + GH))}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.6)
    e = lambda q, i, j: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (q - i) / (j - i))))
    # la pieza baja, prueba el encastre, sube y la grúa se la lleva a dar una vuelta por la popa
    baja = e(t, .04, .22) - e(t, .42, .56) if a == "idle" else 0.
    va = e(t, .56, .74) - e(t, .82, .99) if a == "idle" else 0.
    p["gancho"] = (I3, (0, 0, -SUBE * baja)); p["grua"] = (rot("z", 46 * va), (0, 0, 0))
    return p
