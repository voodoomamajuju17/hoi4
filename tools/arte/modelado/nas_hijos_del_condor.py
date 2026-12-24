"""Los Hijos del Cóndor: el transporte y su gente. Convertiplano de cuatro rotores, porque a cinco mil metros con dos no alcanza para levantar una
compañía. Parado en el aire baja a la tropa por sogas; en vuelo la bandada lo sigue con alas rígidas de carbono, y al atacar saltan por la rampa."""
from apf_estilo import celdas_solares
from nas_estilo import *
from efe_estilo import ribete
from nas_apoyo_cercano import AV, MATS as MATS_CAS, gondola

MATS = {**MATS_CAS, "uni": dict(c=(186, 184, 172), c2=(132, 136, 134), cm=.4, cu=.5, cb=.04, r=.8, g=.3, s=.9, ba=0., fi=(170, 170, 160)), "equipo": dict(c=(66, 78, 84), r=.7, g=.4, s=.9, ba=0., fi=(104, 108, 110)),
        "soga": dict(c=(184, 164, 118), r=.9, g=.2, s=.8, ba=0.), "piso": dict(c=(74, 80, 86), r=.8, me=.1, g=.5, s=1.1, ba=0., fi=(130, 134, 136))}
MAR = True
PISO = -15.
ANIMS = {"idle": 96, "move": 96, "attack": 96}
F = [(15.4, .08, -.75, -.35, 1.), (14.5, 1.0, -1.4, .35, .82), (12.6, 1.8, -2.0, 1.4, .62), (9.8, 2.3, -2.35, 2.15, .5), (6, 2.5, -2.45, 2.55, .42), (-2, 2.55, -2.45, 2.6, .4), (-6.4, 2.45, -2.05, 2.6, .42), (-11, 1.95, .1, 2.6, .5), (-14.2, 1.2, 1.3, 2.5, .64), (-16.4, .3, 1.9, 2.35, .95)]
A1 = [(1.5, 8.0, 4.3, 2.75, .95), (4.5, 7.8, 4.4, 2.95, .9), (8.2, 7.5, 4.6, 3.15, .8)]
A2 = [(.9, -4.6, -9.4, 3.75, 1.15), (5.0, -5.2, -9.2, 4.1, 1.05), (11.0, -5.8, -9.0, 4.5, .85)]
P1, P2, RR = (9.1, 6.1, 3.2), (11.9, -7.4, 4.55), 5.6
DER = [(0, -10.4, -15.8, 0, .6), (3.2, -12.8, -16.8, 0, .44), (5.6, -14.8, -17.6, 0, .26), (6.2, -15.8, -17.8, 0, .1)]
TOR = (0, 11.6, -1.95)
INC = {"idle": 76, "move": 8, "attack": 58}
RAMPA = (0, -6.5, -2.12)
SOGA = {"1": (3.95, 2.2, 2.05), "2": (-3.95, 2.2, 2.05), "3": (3.95, -2.6, 2.05), "4": (-3.95, -2.6, 2.05)}
LS = 14.6
# la gente: lugar en la bodega, soga y fase en que baja, puesto en la bandada
GENTE = {"a": ((1.0, 2.6, .1), "1", .10, (6.6, 5.0, -6.2)), "b": ((-1.0, 2.6, .1), "2", .42, (-6.6, 5.0, -6.2)), "c": ((1.0, .2, .1), "3", .30, (11.0, 1.0, -6.8)),
         "d": ((-1.0, .2, .1), "4", .66, (-11.0, 1.0, -6.8)), "e": ((1.0, -2.2, .1), "1", .60, (15.4, -3.0, -7.4)), "f": ((-1.0, -2.2, .1), "4", .16, (-15.4, -3.0, -7.4))}


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "panza", corte=3)
    plano(o, A1, "casco", "panza", punta=False); plano(o, A2, "casco", "panza", punta=False)
    celdas_solares(o, A1, 2.7, 7.4, .12, .64, 6, 3); celdas_solares(o, A2, 2.6, 10.2, .12, .64, 9, 3)
    alerones(o, A1, 2.7, 7.6, .74); alerones(o, A2, 2.6, 6.3, .74); alerones(o, A2, 6.5, 10.4, .74)
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in A1]); ribete(o, [(x, a + .02, z) for x, a, b, z, e in A2])
    for (x, y, z), d in ((P1, .8), (P2, .8)):                  # collares de basculación
        o.cil((x - d, y, z), .78, .5, "grafito", "x", 18, b=.06); o.cil((x - d - .14, y, z), .84, .14, "oro", "x", 18)
    # cabina de dos plazas con piso vidriado
    cabina(o, [(13.7, .55, .1, .2), (12.7, 1.2, .5, 1.4), (11.5, 1.62, .85, 2.25), (10.2, 1.7, 1.15, 2.7), (8.7, 1.3, 1.7, 2.62)], (1, 2, 3), marco="casco2", r=.07)
    for y0, y1 in ((14.1, 13.3), (13.15, 12.2)):
        faja(o, F, y0, y1, "vidrio", -52, -14, g=.03, ny=2, nt=4)
    # coraza de los cachetes y cono de radar
    for y0, y1 in ((12.0, 10.5), (10.4, 8.9)):
        o.chapa([en_piel(F, y1, -24), en_piel(F, y0, -24), en_piel(F, y0, 12), en_piel(F, y1, 12)], "casco2", e=.1, junta=.03, ch=.03)
    faja(o, F, 15.39, 14.3, "casco2", -90, 90, g=.025, ny=2)
    # guardas de tejido: una vuelta entera y dos filetes
    greca(o, lambda u, v, g: en_piel(F, .75 - 1.9 * v, -34 + 124 * u, g), 5)
    faja(o, F, 1.35, 1.0, "t_turq", -60, 90); faja(o, F, -1.4, -1.75, "t_turq", -60, 90)
    # puertas de los costados, con el pescante de la soga
    for y in (2.2, -2.6):
        yc = y + (.55 if y > 0 else -.55)
        o.caja((2.5, yc, .35), (.12, 1.7, 3.1), "casco2", b=.04); o.caja((2.56, yc, .35), (.06, 1.36, 2.7), "negro")
        x, _, z = SOGA["1"]
        o.tubo([(2.1, y, z + .2), (x + .15, y, z + .12)], .1, "acero", 7); o.tubo([(2.4, y, z - .9), (x - .3, y, z + .06)], .06, "acero", 5); o.cil((x, y, z + .02), .16, .26, "oro", "x", 10)
        o.caja((2.72, yc, -1.3), (.5, 1.5, .1), "piso")
    for y in (5.6, 7.1):                                        # ventanillas
        o.cil((2.44, y, .75), .36, .14, "oro", "x", 14); o.cil((2.49, y, .75), .28, .12, "vidrio", "x", 14)
    # barquillas del tren
    o.loft([[V([1.9, y, -2.3]), V([w, y, -2.2]), V([w, y, z]), V([1.9, y, z + .35])] for y, w, z in ((7.6, 2.0, -2.0), (6.4, 3.0, -1.35), (-5.0, 3.05, -1.3), (-6.6, 2.1, -1.9))], "casco2", tapas=False)
    for y in (5.2, 4.2, -4.6):
        o.cil((2.86, y, -2.15), .52, .42, "equipo", "x", 14); o.cil((3.05, y, -2.15), .24, .12, "acero", "x", 10)
    # planos de cola
    S = [(.7, -12.4, -15.2, 1.95, .42), (4.4, -14.2, -16.0, 1.95, .24), (5.0, -14.9, -16.2, 1.95, .08)]
    plano(o, S, "turq", "turq"); ribete(o, [(x, a + .02, z) for x, a, b, z, e in S], .05)
    o.caja((2.35, -4.6, 1.9), (.4, 1.6, .7), "grafito", b=.06)


def eje(o):
    o.en("medio", "hull")
    # joroba que levanta el ala de atrás y le da la entrada al aire
    J = ((-2.4, .5, 2.7), (-3.6, 1.5, 3.7), (-5.4, 1.7, 4.55), (-9.0, 1.6, 4.4), (-11.6, .5, 3.0))
    o.loft([[V([-w, y, 2.3]), V([-w * .92, y, z - .5]), V([-w * .62, y, z]), V([w * .62, y, z]), V([w * .92, y, z - .5]), V([w, y, 2.3])] for y, w, z in J][::-1], "casco2", tapas=False)
    o.loft([[V([-w, y, 2.3]), V([-w * .8, y, z]), V([w * .8, y, z]), V([w, y, 2.3])] for y, w, z in ((8.9, .8, 2.75), (7.8, 1.7, 3.3), (4.5, 1.75, 3.35), (3.4, .9, 2.7))][::-1], "casco2", tapas=False)
    o.tubo([V([w * .8, y, z]) * V([q, 1, 1]) for q, L in ((-1, 1), (1, -1)) for y, w, z in ((3.6, 1.0, 2.8), (4.5, 1.75, 3.37), (7.8, 1.7, 3.32), (8.8, .85, 2.8))[::L]], .05, "oro", 5)
    # el sol, arriba de la joroba y sobre el lomo
    o.caja((0, 1.0, 2.62), (3.4, 3.6, .12), "casco2", b=.04); inti(o, lambda x, y, g: V([1.05 * x, 1.0 + 1.05 * y, 2.69 + g * .5]), g=.05)
    # rampa: el hueco, el piso y los marcos (la tapa va aparte)
    a, b = V([0, -6.5, -2.08]), V([0, -11.0, .05])
    o.malla([a - X * 1.75, b - X * 1.4, b + X * 1.4, a + X * 1.75], [(0, 1, 2, 3)], "negro"); o.malla([a - X * 1.75, b - X * 1.4, b + X * 1.4, a + X * 1.75], [(3, 2, 1, 0)], "negro")
    # deriva con la guarda
    o.mover(mat(rot("y", -90), (0, 0, 2.2))); plano(o, DER, "casco", "casco"); o.tubo([(x, a + .02, 0) for x, a, *_ in DER], .06, "oro", 5)
    greca(o, lambda u, v, g: sobre(DER, 3.0 + 1.2 * v, .05 + .9 * u, g), 4); greca(o, lambda u, v, g: sobre(DER, 3.0 + 1.2 * v, .95 - .9 * u, g) * V([1, 1, -1]), 4)
    o.volver()
    cifra_deriva(o, .3, -13.4, 3.4, "5", 1.15)
    # nariz, sonda y antenas
    bola_optica(o, (0, 13.3, -1.6), .42, .12); o.tubo([(.9, 14.0, -.6), (.9, 17.4, -.5)], .07, "acero", 6); o.cil((.9, 17.4, -.5), .13, .3, "naranja", "y", 8)
    o.caja((0, 9.3, 2.7), (.1, 1.2, .6), "casco2", afina=(1, .5)); o.cil((0, 4.0, -2.5), .5, .2, "tapa", "z", 14, b=.07); o.torno((0, 0, 2.1), [(.02, -16.75), (.12, -16.4)], "luz", "y", 8, tapas=False)
    cifra(o, F, -4.6, "5", 1.0, -34, 14, g=.06)


def rampa(o):
    o.en("rampa", "rampa")
    q = V([0, -4.5, 2.13]); L = float(np.linalg.norm(q)); u = q / L; n = unir(np.cross(u, X))
    n = n if n[2] < 0 else -n
    e = lambda w, t, h: V(RAMPA) + X * w + u * t + n * h
    for m, h0, h1, k in (("panza", .03, .15, 1.), ("piso", -.02, .03, .93)):
        solido(o, [[e(-1.8 * k, .02, h), e(1.8 * k, .02, h), e(1.45 * k, L, h), e(-1.45 * k, L, h)] for h in (h0, h1)], m)
    for t in (.22, .42, .62, .82):
        o.tubo([e(-1.45, L * t, -.04), e(1.45, L * t, -.04)], .04, "acero", 4)
    o.cil(tuple(e(0, 0, .06)), .1, 3.4, "acero", "x", 8)


def torre(o):
    o.en("torre", "torre")
    o.cil((0, 0, -.14), .62, .3, "grafito", "z", 16)
    for s in (1, -1):
        o.caja((s * .5, 0, -.52), (.18, .9, .62), "casco2", b=.05)
    o.en("torre", "canon")
    o.cil((0, 0, -.6), .36, .8, "acero", "x", 14); o.caja((0, .35, -.6), (.46, 1.1, .5), "casco2", b=.06)
    canon(o, .7, -.6, 3.4, .1, m="tubo", aro="oro", n=10, funda="grafito")


ALA_H = [(.22, 1.3, -.8, 0, .22), (1.1, .8, -.82, 0, .17), (2.05, -.05, -.8, .05, .11), (2.75, -.9, -1.12, .14, .04)]


def paracaidista(o):
    """Uno de los Hijos: parado mira a +Y y la cabeza va a +Z; volando se lo acuesta. El ala rígida cuelga de la mochila y tiene hueso propio."""
    o.en("hijo", "hijo")
    for s in (1, -1):
        o.caja((s * .19, .02, -.62), (.3, .36, .8), "uni", b=.08, afina=(1.1, 1.15)); o.caja((s * .19, .06, -1.16), (.27, .34, .5), "uni", b=.06); o.caja((s * .19, .12, -1.42), (.29, .52, .24), "equipo", b=.06)
        o.caja((s * .19, .24, -.88), (.24, .1, .22), "equipo", b=.03)
        o.mover(mat(rot("z", -s * 14) @ rot("x", 26), (s * .46, .06, .62))); o.caja((0, 0, -.26), (.22, .26, .62), "uni", b=.06); o.volver()
        o.mover(mat(rot("x", 96), (s * .5, .2, .14))); o.caja((-s * .08, 0, -.26), (.19, .2, .56), "uni", b=.05); o.caja((-s * .1, 0, -.58), (.18, .18, .18), "equipo", b=.04); o.volver()
    o.caja((0, 0, .06), (.68, .42, .62), "uni", b=.1); o.caja((0, .02, .42), (.8, .5, .56), "equipo", b=.12); o.caja((0, .3, .34), (.52, .16, .3), "equipo", b=.04)
    o.caja((0, 0, -.24), (.72, .46, .14), "equipo", b=.04)
    o.caja((0, .02, .78), (.44, .42, .2), "turq", b=.06)         # chalina
    o.torno((0, .02, 1.04), [(.2, -.24), (.29, -.1), (.31, .06), (.24, .22), (.02, .3)], "tapa", "z", 12); o.caja((0, .26, 1.02), (.42, .16, .18), "vidrio", b=.05); o.caja((0, .02, 1.12), (.66, .16, .08), "oro", b=.02)
    o.caja((0, -.38, .3), (.56, .32, .86), "casco2", b=.08); o.caja((0, -.38, .8), (.5, .3, .14), "turq", b=.04)
    o.caja((.0, .56, .2), (.1, .12, .2), "equipo"); o.mover(mat(rot("y", 62), (0, .5, .26))); o.caja((0, 0, 0), (.1, .12, 1.3), "grafito", b=.02); o.cil((0, 0, .8), .035, .4, "tubo", "z", 6); o.volver()


def ala_rigida(o):
    o.en("alita", "alita")
    o.mover(mat(rot("x", 90), (0, -.58, .1)))
    k = len(o.partes)
    plano(o, ALA_H, "casco2", "panza"); pano(o, ALA_H, 1.12, 2.0, .04, .96, "t_crema", g=.02); pano(o, ALA_H, 2.07, 2.6, .04, .96, "t_turq", g=.02); pano(o, ALA_H, .98, 1.08, .04, .96, "t_oro", g=.02)
    espejar(o, k)
    o.caja((0, .1, .05), (.5, 1.9, .22), "casco2", b=.06)
    inti(o, lambda x, y, g: V([.2 * x, .25 + .2 * y, .165 + g * .2]), g=.03, rayos=8)
    o.volver()


def soga(o):
    o.en("soga", "soga")
    o.tubo([(0, 0, 0), (.03, .05, -LS * .3), (-.04, 0, -LS * .7), (.05, -.05, -LS)], .055, "soga", 5); o.torno((.05, -.05, -LS - .1), [(.02, -.5), (.12, -.4), (.12, 0), (.05, .15)], "equipo", "z", 8)


def construir():
    o = Obra()
    celula(o); eje(o); rampa(o); gondola(o); torre(o); paracaidista(o); ala_rigida(o); soga(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    M = {"1D": mat(None, P1), "1I": ESX @ mat(None, P1), "2D": mat(None, P2), "2I": ESX @ mat(None, P2)}
    o.copias["gondola"] = [(m, suf(k)) for k, m in M.items()]
    helice(o, "rotor", "rotor", RR, 5, c=.16, m="pala", punta="t_punta", cono=.62, buje=1.9, paso=(52, 12), alfanje=.3, mc="turq")
    o.copias["rotor"] = [(m @ mat(None, (0, AV, 0)), suf(k)) for k, m in M.items()]
    o.copias["torre"] = [(mat(None, TOR), igual)]
    o.copias["hijo"] = o.copias["alita"] = None
    for j in ("hijo", "alita"):
        o.copias[j] = [(mat(None, g[0]), suf(k)) for k, g in GENTE.items()]
    o.copias["soga"] = [(mat(None, p), suf(k)) for k, p in SOGA.items()]
    o.libres = {"hijo", "alita", "soga", "rampa"}
    return o


ESCAPES = ()
DISPAROS = tuple((c, "boca_canon") for c in (*range(4, 24, 4), *range(36, 56, 4), *range(68, 88, 4)))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "rampa": ("hull", RAMPA), "torre": ("hull", TOR), "canon": ("torre", (TOR[0], TOR[1], TOR[2] - .6)), "boca_canon": ("canon", (0, TOR[1] + 4.2, TOR[2] - .6))}
    for n, (x, y, z) in (("1", P1), ("2", P2)):
        for l, s in (("D", 1), ("I", -1)):
            H[f"gondola_{n}{l}"] = ("hull", (s * x, y, z)); H[f"rotor_{n}{l}"] = (f"gondola_{n}{l}", (s * x, y + AV, z))
    for k, p in SOGA.items():
        H[f"soga_{k}"] = ("hull", p)
    for k, g in GENTE.items():
        H[f"hijo_{k}"] = ("hull", g[0]); H[f"alita_{k}"] = (f"hijo_{k}", (g[0][0], g[0][1] - .4, g[0][2] + .2))
    return H


def suave(x):
    x = min(1., max(0., x))
    return x * x * (3 - 2 * x)


def salto(t, s):
    """Cuadro t del salto por la rampa: corre, se tira de cabeza, abre el ala y se va en curva hacia su lado. Devuelve punto, giro y apertura."""
    p = V([s * .62, -5.6, -.62])
    for j in range(t):
        h, g = math.radians(180 + s * 150 * suave((j - 15) / 30)), math.radians(-8 - 52 * suave((j - 7) / 6) + 48 * suave((j - 16) / 14))
        v = .5 + .5 * suave((j - 8) / 20)
        p = p + v * V([-math.sin(h) * math.cos(g), math.cos(h) * math.cos(g), math.sin(g)])
        if j < 7:
            p[2] -= .05
    h, g = 180 + s * 150 * suave((t - 15) / 30), -52 * suave((t - 7) / 6) + 44 * suave((t - 16) / 14)
    b = -s * 38 * suave((t - 13) / 8) * (1 - .6 * suave((t - 36) / 10))
    return p, rot("z", h) @ rot("x", g) @ rot("y", b) @ rot("x", -90 * suave((t - 6) / 7)), suave((t - 11) / 7)


VUELO = 50


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=1.2)
    s = math.sin
    for n in ("1", "2"):
        for l, q in (("D", 1), ("I", -1)):
            p[f"gondola_{n}{l}"] = (rot("x", INC[a] + (2.2 * s(w + (0 if q > 0 else 1.2) + (0 if n == "1" else 2.)) if a != "move" else 0)), (0, 0, 0))
            p[f"rotor_{n}{l}"] = (rot("y", q * (1 if n == "1" else -1) * 360 * (7 if a == "move" else 5) * t), (0, 0, 0))
    r, d = p["hull"]
    p["hull"] = (r @ rot("x", {"idle": 1, "move": -3, "attack": 3}[a]), d)
    p["rampa"] = (rot("x", {"idle": 0, "move": 0, "attack": 40}[a]), (0, 0, 0))
    p["torre"] = (rot("z", {"idle": 40, "move": 10, "attack": 26}[a] * s(w)), (0, 0, 0))
    p["canon"] = (rot("x", {"idle": -12, "move": 0, "attack": -14}[a] * (1 - math.cos(w)) / 2), (0, 0, 0))
    for i, k in enumerate(SOGA):
        p[f"soga_{k}"] = (rot("x", 1.6 * s(w + i)) @ rot("y", 1.2 * s(w + 2 * i)), (0, 0, 0), 1. if a == "idle" else .02)
    for i, (k, (o_, sg, fase, pu)) in enumerate(GENTE.items()):
        o_ = V(o_)
        if a == "idle":                                         # baja por la soga, frenando antes de tocar el suelo
            u = (t + fase) % 1.
            q = SOGA[sg]
            z = -1.4 - (LS - 1.9) * (u + .06 * s(2 * math.pi * u))
            e = min(1., max(.02, u / .06), max(.02, (1 - u) / .05))
            ang = (1.6 * s(w + int(sg) - 1), 1.2 * s(w + 2 * int(sg) - 2))
            d = V(q) + rot("x", ang[0]) @ rot("y", ang[1]) @ V([0, -.42, z])
            p[f"hijo_{k}"], ab = (rot("z", 22 * s(2 * math.pi * u + i)), tuple(d - o_), e), .02
        elif a == "move":                                       # la bandada: cada uno en su puesto, flotando a su ritmo
            c = w + 1.1 * i
            d = V(pu) + V([.5 * s(c), .7 * s(c + 1.3), .55 * s(c + 2.1)])
            p[f"hijo_{k}"], ab = (rot("y", -9 * math.cos(c)) @ rot("x", -84 + 4 * s(c + .6)), tuple(d - o_), 1.), 1.
        else:
            c = f - (2 + 8 * i)
            if 0 <= c < VUELO:
                d, R, ab = salto(c, 1 if i % 2 == 0 else -1)
                p[f"hijo_{k}"], ab = (R, tuple(d - o_), min(1., max(.02, c / 4), ) if c < VUELO - 5 else max(.02, (VUELO - 1 - c) / 5)), max(.02, ab)
            else:
                p[f"hijo_{k}"], ab = (np.eye(3), (0, 0, 0), .02), .02
        p[f"alita_{k}"] = (np.eye(3), (0, 0, 0), ab)
    return p
