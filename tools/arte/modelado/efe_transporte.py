"""Transporte del EFE, clase Litoral: carguero mixto. Contenedores a proa, silos de grano al medio, dos invernaderos con plantines y
un pórtico que corre sobre rieles."""
from efe_estilo import *

MATS = {**MATS, "c_verde": dict(c=(70, 92, 62), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_arena": dict(c=(146, 128, 92), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35),
        "c_osc": dict(c=(46, 60, 50), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35), "c_ox": dict(c=(122, 70, 42), r=.6, g=.7, s=1.1, ba=0., pan=.12, pl=.35),
        "cristal": dict(c=(96, 122, 110), r=.12, me=.2, g=0., s=.2, ba=0.), "hoja": dict(c=(62, 104, 44), r=.8, g=0., s=.4, ba=0., c2=(40, 72, 34), cm=1.6), "silo": dict(c=(150, 146, 124), r=.5, g=.5, s=1., ba=0.)}
N = Casco([(24, .05, .35, 1.7, .9, 4.9), (20.5, 1.5, 2.0, 1.6, 2.7, 4.6), (17.6, 2.5, 2.95, 1.5, 3.3, 4.5), (17.4, 2.5, 2.95, 1.5, 3.3, 2.9), (9, 3.4, 3.65, 1.5, 3.75, 2.8), (-15, 3.4, 3.65, 1.5, 3.75, 2.8), (-24, 2.5, 3.2, 1.5, 3.5, 2.8)], 2.1, 36, lanza=-1.6, tramo=6, bulbo=.9)
ZC = 2.8
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 20.2, 4.72, 0, .8), ("B", 0, -22.2, 5.35, 180, .8)], (0, 0, .86), (0, 1.1, .86), amp=34)
CW, CL, CH = .56, 2.6, .56
COL = ["c_verde", "c_arena", "c_osc", "c_verde", "c_ox", "c_arena"]
BAHIAS = [15.4, 12.5, 9.6, 6.7]
PY = 11.05                      # el pórtico, en reposo, al medio de la bodega


def casco(o):
    modelar(o, N, )
    escamas(o, N, [14.2, 11.2, 8.2, 5.2, 2.2, -.8, -3.8, -6.8, -9.8, -12.8, -15.8], 1.15, 1.85, .4)
    laurel_banda(o, N, 18.4, 1.45, .7)
    for y in np.linspace(12, -20, 9):
        N.placa(o, y, .5, .5, .14, "negro", e=.02)
    baranda(o, [N.lado(y, 2) * [.98, 1, 1] for y in (16.8, 10, 3, -4, -10, -14.5)], m="acero", h=.28, paso=1.3, r=.014, dos=False)
    baranda(o, [N.lado(y, 2) * [.95, 1, 1] for y in (22.5, 20.5, 18)], m="acero", h=.28, paso=1.1, r=.014)
    o.caja((3.3, 11.05, ZC + .1), (.16, 12.6, .16), "acero")        # riel del pórtico


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, -20.2, 1.5, "56", .95)
    o.caja((0, 17.42, 3.7), (6.2, .1, 1.5), "casco2")
    # escotillas de bodega y guías
    for y in BAHIAS:
        o.caja((0, y, ZC + .12), (5.9, CL + .1, .24), "casco2")
        for x in (-2.95, 2.95):
            o.caja((x, y + CL / 2 + .14, 3.7), (.1, .12, 1.7), "acero")
    # silos de grano: tres cilindros por banda con pasarela
    for y in (3.0, .2, -2.6):
        for x in (-1.6, 1.6):
            o.cil((x, y, ZC + 1.15), 1.28, 2.3, "silo", "z", 18); o.torno((x, y, ZC + 2.3), [(1.28, 0), (1.05, .28), (.35, .52), (.3, .62)], "silo", "z", 18)
            for z in (.3, 1.15, 2.0):
                o.cil((x, y, ZC + z), 1.32, .1, "casco2", "z", 18)
    o.caja((0, .2, 5.3), (.5, 7.2, .08), "acero")
    for y in (3.4, -.0, -3.2):
        o.caja((0, y, 4.2), (.12, .12, 2.2), "acero")
    o.cil((0, .2, 5.55), .2, 7.0, "oro", "y", 10)
    baranda(o, [(.24, 3.8, 5.34), (.24, -3.4, 5.34)], m="acero", h=.3, paso=1.4, r=.014, dos=False)
    # invernaderos: arcos, vidrio y las hileras de plantines a la vista
    for y in (-6.6, -11.2):
        L = 4.0
        o.caja((0, y, ZC + .3), (5.6, L, .6), "casco2", b=.05)
        for x in (-2.1, -1.05, 0, 1.05, 2.1):
            for k in range(6):
                yy = y - L / 2 + .4 + k * .64
                h = .5 + .25 * math.sin(x * 3 + k * 2.1)
                o.torno((x, yy, ZC + .6), [(.1, 0), (.36, h * .45), (.24, h * .85), (.02, h * 1.15)], "hoja", "z", 6, tapas=False)
        A = [(2.7, .0), (2.62, .75), (1.7, 1.3), (0, 1.55), (-1.7, 1.3), (-2.62, .75), (-2.7, .0)]
        for yy in np.linspace(y - L / 2 + .05, y + L / 2 - .05, 6):
            o.tubo([(a, yy, ZC + .6 + b) for a, b in A], .05, "oro", 4)
        for a, b in A[1:-1]:
            o.tubo([(a, y - L / 2, ZC + .6 + b), (a, y + L / 2, ZC + .6 + b)], .035, "oro", 4)
        # vidrio solo en la franja de arriba y en los zócalos: adentro se ve verde
        for (a, b), (c, d) in ((A[2], A[3]), (A[3], A[4])):
            q = [V([a, y + L / 2, ZC + .6 + b]), V([c, y + L / 2, ZC + .6 + d]), V([c, y - L / 2, ZC + .6 + d]), V([a, y - L / 2, ZC + .6 + b])]
            for k in range(5):
                if k % 2 == 0:
                    u, w = k / 5, (k + 1) / 5
                    r_ = [q[0] + (q[3] - q[0]) * u, q[1] + (q[2] - q[1]) * u, q[1] + (q[2] - q[1]) * w, q[0] + (q[3] - q[0]) * w]
                    o.malla([p + [0, 0, .03] for p in r_], [(0, 1, 2, 3)], "cristal")
        for (a, b), (c, d) in ((A[0], A[1]), (A[5], A[6])):
            o.malla([V([a, y + L / 2, ZC + .6 + b]), V([c, y + L / 2, ZC + .6 + d]), V([c, y - L / 2, ZC + .6 + d]), V([a, y - L / 2, ZC + .6 + b])], [(0, 1, 2, 3)], "cristal")
    # popa: casillaje con puente, mástil en aleta chico y chimenea
    e = Bloque(o, sim([(2.6, -14.0), (3.1, -14.6), (3.1, -21.4), (2.5, -23.4)]), ZC, 4.5, .06, "casco", "cubierta")
    cornisa(e, .032); e.baranda([1, 2, 3, 4, 5], .26)
    for i in e.par(1):
        for k in range(6):
            e.placa(i, .1 + .16 * k, .62, .3, .26, "luz" if k in (1, 2, 4) else "vidrio", e=.03)
        e.rejilla(i, .5, .22, 3.6, .3, 3)
    f = Bloque(o, sim([(2.2, -14.4), (2.6, -15.0), (2.5, -18.6), (2.1, -19.2)]), 4.5, 5.9, .08, "escama", "cubierta")
    for i in f.par(1):
        for k in range(4):
            f.placa(i, .16 + .23 * k, .55, .3, .28, "luz" if k in (0, 3) else "vidrio", e=.03)
    f.placa(7, .5, .5, 3.4, .5, "casco2", e=.04)
    cornisa(f, .03)
    g = Bloque(o, sim([(2.6, -14.3), (3.0, -14.9), (2.6, -16.8), (2.0, -17.3)]), 5.9, 6.8, -.05, "casco", "cubierta")
    g.ventanas([7, 0, 1, 5, 6], .56, .42, .34); cornisa(g, .03)
    t = aleta(o, -15.8, 6.8, 1.9, .5, 3.2, bandas=(.45, .52, .8, .86))
    palo(o, 0, t[1], t[2], 1.0, .035, ((.5, .7),))
    h = Bloque(o, sim([(.8, -19.8), (1.1, -20.2), (1.0, -21.2)]), 4.5, 5.35, .1, "casco", "cubierta")
    salida(o, 1.6, -20.6, 4.5, .6, 1.1, 1.9, .14); salida(o, -1.6, -20.6, 4.5, .6, 1.1, 1.9, .14)
    for s in (1, -1):
        domo(o, s * 1.9, -15.6, 6.8, .24); bote(o, s * 2.85, -19.4, 4.75); antena(o, s * 1.2, -18.0, 5.9, 2.0, "acero", "oro")
    o.tubo([(0, -23.5, 2.8), (0, -23.9, 5.2)], .035, "oro", 5)
    radar(o, "puente", "radar", (0, float(t[1]), float(t[2])), .8, .22)


def portico(o):
    """Pórtico sobre rieles con su carro; se mueve entero en reposo."""
    o.en("portico", "portico")
    for s in (1, -1):
        o.caja((s * 3.3, PY, ZC + .3), (.36, 2.4, .3), "grafito", b=.04)
        for d in (1, -1):
            o.caja((s * 3.3, PY + d * .85, 5.0), (.2, .22, 4.2), "oro", b=.03)
        o.caja((s * 3.3, PY, 5.2), (.14, 1.7, .14), "oro"); o.caja((s * 3.3, PY, 7.1), (.26, 2.0, .24), "oro", b=.03)
        for a, b in ((-.85, .85), (.85, -.85)):
            o.tubo([(s * 3.3, PY + a, 3.4), (s * 3.3, PY + b, 5.2)], .05, "oro", 4)
    for d in (1, -1):
        o.caja((0, PY + d * .6, 7.2), (7.2, .22, .42), "casco", b=.03)
    for x in np.linspace(-3, 3, 7):
        o.caja((x, PY, 7.2), (.1, 1.1, .1), "acero")
    o.en("carro", "carro")
    o.caja((0, PY, 7.6), (1.2, 1.7, .4), "casco2", b=.05); o.caja((.75, PY, 7.0), (.5, .7, .6), "casco", b=.04); o.caja((.75, PY + .36, 7.0), (.4, .03, .4), "vidrio")
    for a in (-.2, .2):
        for b in (-.9, .9):
            o.tubo([(a, PY + b, 7.4), (a, PY + b, 5.9)], .02, "negro", 3)
    o.caja((0, PY, 5.86), (.5, 2.4, .12), "ambar", b=.02)


def carga(o):
    for m in dict.fromkeys(COL):
        o.en(f"cont_{m}", "hull")
        o.caja((0, 0, CH / 2), (CW * .95, CL * .985, CH * .96), m)
        for y in (-1, 1):
            o.caja((0, y * CL * .485, CH / 2), (CW * .97, .05, CH * .98), "acero")
        o.copias[f"cont_{m}"] = []
    rng = np.random.default_rng(7)
    for b, y in enumerate(BAHIAS):
        alto = [3, 4, 3, 4][b]
        for i in range(9):
            h = max(1, alto - int(rng.integers(0, 2)) - (1 if i in (0, 8) else 0))
            for n in range(h):
                o.copias[f"cont_{COL[(b + i // 2 + n) % len(COL)]}"].append((mat(None, ((i - 4) * .62, y, ZC + .24 + CH * n)), igual))


def construir():
    o = Obra()
    casco(o); puente(o); carga(o); portico(o); ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "bandera", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -23.9, 5.2)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = ()
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -16.28, 10.0)), "bandera": ("hull", (0, -23.9, 5.2)), "portico": ("hull", (0, PY, ZC)), "carro": ("portico", (0, PY, 7.6))}
    BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), radares=["radar"], banderas=["bandera"], peso=.6)
    if a == "idle":
        p["portico"] = (np.eye(3), (0, 3.4 * math.sin(w), 0)); p["carro"] = (np.eye(3), (1.9 * math.sin(2 * w), 0, 0))
    return p
