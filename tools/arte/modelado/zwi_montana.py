"""Montaña del Indostán, el Palki: en el Himalaya los señores subían en palanquín, a hombros de cuatro personas, por senderos donde no entraba ni una mula. El que sube ahora es un obús de
122. Lo llevan dos porteadores mecánicos con dos varas de acero al hombro; para tirar se agachan, el palanquín apoya sus cuatro patas cortas y las varas quedan libres de esfuerzo."""
from zwi_tierra import *

VISTAS = {"tres_cuartos": ((-36, 52, 23), (0, .4, 5.2), 104), "arriba": ((-26, 34, 50), (0, .2, 4), 94), "costado": ((62, 6, 10), (0, .4, 6), 108), "atras": ((36, -46, 26), (0, -.4, 5), 102), "frente": ((-14, 60, 14), (0, 1, 5.4), 96)}
YB, XC, ZC = 6.2, 3.05, 6.1                                              # porteadores y caderas
ROD, PIE = (1.35, 3.45), (.1, .5)                                        # rodilla y tobillo: (y desde la cadera, z)
PATAS = {"DF": (1, YB), "IF": (-1, YB), "DT": (1, -YB), "IT": (-1, -YB)}
TORRE, CANON, LARGO = (0, .4, 8.55), (0, 1.0, 1.35), 9.0
XV, ZV = 1.95, 7.35                                                      # varas
BAJA = 1.72
FLAG = (-1.05, -7.1, 13.0)


def porteador(o, y, frente):
    """Bloque de caderas con el yugo que apoya en las varas."""
    s = 1 if frente else -1; o.losa([(y - 1.25, 5.3), (y + 1.25, 5.3), (y + 1.55, 6.0), (y + 1.25, 6.95), (y - 1.25, 6.95), (y - 1.55, 6.0)], -2.15, 2.15, "arena_o", ch=.1); o.cil((0, y, ZC), .75, 5.0, "grafito", "x", 18, b=.06); o.cil((0, y, ZC), .5, 5.3, "bronce", "x", 14, b=.05)
    for x in (XV, -XV):
        o.caja((x, y, ZV), (.95, 1.5, .85), "grafito", b=.08); o.caja((x, y, ZV + .45), (1.05, 1.1, .22), "bronce", b=.05)
    T = Cara(o, (0, y, 6.97), X, Y); T.panel(0, 0, 2.6, 2.0, "arena", .15, .08); loto(o, T.q(0, 0, .13), .72); F = Cara(o, (0, y - s * 1.45, 5.7), X * -s if False else X * (1 if s > 0 else -1), Z); F.rejilla(0, 0, 2.6, .7, 5)
    o.caja((0, y, 5.0), (2.6, 1.9, .7), "negro2", b=.1)


def cuerpo(o):
    o.en("cuerpo", "hull"); porteador(o, YB, True); porteador(o, -YB, False)
    # varas, con puntas de bronce y anillos
    for s in (1, -1):
        o.cil((s * XV, 0, ZV), .24, 18.6, "arena_c", "y", 12); [o.torno((s * XV, y, ZV), [(.24, 0), (.32, .03), (.32, .22), (.24, .25)], "escama" if i % 2 else "bronce", "y", 12, tapas=False) for i, y in enumerate((-8.4, -8.0, -4.3, -3.9, 3.7, 4.1, 7.9, 8.3))]
        for d in (1, -1):
            o.mover(mat(I3 if d > 0 else rot("z", 180), (s * XV, d * 9.3, ZV))); o.torno((0, 0, 0), [(.26, -.1), (.4, 0), (.42, .3), (.3, .55), (.36, .75), (.3, 1.0), (.01, 1.2)], "bronce", "y", 12); o.volver()
    # palanquín: caja entre las varas, más ancha abajo, con arcos calados
    S = lambda y, k: [V([x * k, y, z]) for x, z in ((-1.55, 4.1), (1.55, 4.1), (1.95, 4.5), (1.62, 7.0), (1.62, 8.2), (-1.62, 8.2), (-1.62, 7.0), (-1.95, 4.5), (-1.55, 4.1))]; o.loft([S(3.6, .9), S(3.2, 1.), S(-3.2, 1.), S(-3.6, .9)], "arena_o")
    for s in (1, -1):
        F = Cara(o, (s * 1.8, 0, 5.72), Y * s, V([-.33 * s, 0, 2.5])); F.panel(0, 0, 6.2, 2.3, "arena", .15, .1); filete(F, 0, 0, 5.8, 1.95, .135, .06)
        for u in (-1.95, 1.95):
            arco_p(F, u, -.95, 1.5, 1.95, "negro_p", .135, g=.1); jali(F, u, -.18, 1.12, 1.15, .16, .38, patas=False, marco="arena_c")
        F.placa(0, 0, 2.1, 1.7, "escama", .06, .1, .135); hindi(o, F.q(0, .12, .21), "palki", .78, "cal_p", "azafran_p"); guarda(F, 0, -.62, 1.9, .3, .195)
        G = Cara(o, (s * 1.62, 0, 7.82), Y * s, Z); G.placa(0, 0, 6.0, .56, "violeta", .08, .06); guarda(G, 0, 0, 5.7, .4, .08, "petroleo_p")
        cadenas(o, (s * 2.35, 3.5, ZV - .1), (s * 2.35, -3.5, ZV - .1), 7, .3, .62)
        for y in (2.5, -2.5):                                            # patas cortas del palanquín
            o.torno((s * 1.35, y, 1.72), [(.62, 0), (.66, .06), (.62, .16), (.3, .3), (.26, .7), (.34, .8), (.34, .95), (.24, 1.05), (.24, 2.4)], "bronce", "z", 12); o.cil((s * 1.35, y, 3.6), .36, 1.1, "grafito", "z", 12, b=.03)
    o.caja((0, 0, 8.3), (3.5, 5.4, .25), "bronce", b=.05); o.cil((0, TORRE[1], 8.5), 1.75, .2, "grafito", "z", 24)
    # cabeza del porteador de adelante: escudo pintado, faros y óptica
    G = Cara(o, (0, YB + 1.75, 6.2), -X, V([0, -.35, 1.6])); G.placa(0, 0, 4.0, 1.9, "arena_o", .1, .3); z = .1; G.placa(0, 0, 3.7, 1.6, "escama", .1, .25, z); z += .1; filete(G, 0, 0, 3.4, 1.35, z, .06); loto(o, G.q(0, 0, z + .012), .6, "cal_p", "azafran_p", "rubia_p"); [guarda(G, s * 1.15, -.35, .9, .3, z, "petroleo_p") for s in (1, -1)]
    visor(o, (0, YB + .95, 6.95), .95, "arena_o"); [faro(o, (s * 1.7, YB + 1.3, 7.95), .8) for s in (1, -1)]; [o.tubo([(s * 1.7, YB + 1.2, 7.3), (s * 1.7, YB + 1.2, 7.8)], .1, "grafito", 6) for s in (1, -1)]; [ancla_remolque(o, (s * 1.2, YB + 1.75, 5.15), .9) for s in (1, -1)]
    # el de atrás: grupo electrógeno, bidones y cartel
    o.caja((0, -YB - .1, 7.7), (2.6, 2.3, 1.4), "arena_o", b=.1); F = Cara(o, (0, -YB - 1.27, 7.75), X, Z); F.rejilla(0, 0, 2.2, 1.0, 6); T = Cara(o, (0, -YB - .1, 8.41), X, Y); T.panel(0, 0, 2.2, 1.9, "violeta", .12, .07); o.cil((.95, -YB + .8, 8.7), .17, .9, "tubo", "z", 10)
    F = Cara(o, (0, -YB - 1.62, 6.0), X, Z); F.placa(0, 0, 4.3, .75, "escama", .12, .08); horn_ok(F, 0, 0, .34, .12); limon(o, (1.6, -YB - 1.85, 5.6)); cadenas(o, (-2.0, -YB - 1.8, 5.55), (1.4, -YB - 1.8, 5.55), 4, .18, .5); [bidon(o, (s * 2.6, -3.6, 7.6), "bidon") for s in ()]
    o.tubo([(FLAG[0], FLAG[1], 8.4), (FLAG[0], FLAG[1], FLAG[2] + .1)], .055, "cana", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .1), [(.03, 0), (.16, .08), (.2, .2), (.1, .34), (.01, .7)], "oro", "z", 10, tapas=False)


def patas(o):
    """Muslo, caña y pie; se dibujan del lado derecho, con el origen en la articulación."""
    y, z = ROD[0], ROD[1] - ZC; L = math.hypot(y, z); g = math.degrees(math.atan2(y, -z)); o.en("muslo", "muslo"); o.cil((.2, 0, 0), .82, .8, "grafito", "x", 18, b=.06); F = Cara(o, (.62, 0, 0), Y, Z); dhal(F, 0, 0, .7, 0)
    o.mover(mat(rot("x", g))); k = lambda w, h, z, c=0.: [V([.25 + x * w, c + q * h, z]) for x, q in ((-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6), (-1, -.6))]
    o.loft([k(.42, .62, .1), k(.46, .78, -.8), k(.38, .5, -L + .3), k(.34, .42, -L)][::-1], "arena"); F = Cara(o, (.72, 0, -1.25), Y, Z); filete(F, 0, 0, .7, 1.2, -.02, .05); o.tubo([(.25, -.75, -.3), (.25, -.62, -L + .5)], .13, "acero", 7); o.tubo([(.25, -.75, -.3), (.25, -.7, -1.4)], .19, "bronce", 8); o.volver()
    o.en("cana", "cana"); y, z = PIE[0] - ROD[0], PIE[1] - ROD[1]; L = math.hypot(y, z); g = math.degrees(math.atan2(y, -z)); o.cil((.25, 0, 0), .52, 1.0, "grafito", "x", 16, b=.05); o.cil((.25, 0, 0), .32, 1.12, "bronce", "x", 12, b=.04)
    o.mover(mat(rot("x", g))); o.loft([k(.3, .4, -.1), k(.42, .52, -.8, .05), k(.36, .44, -1.9, .02), k(.2, .24, -L + .35), k(.2, .24, -L)][::-1], "arena_o"); o.caja((.25, .5, -1.3), (.5, .12, 1.5), "escama", b=.04); [o.torno((.25, 0, zz), [(.34, 0), (.4, .04), (.4, .14), (.34, .18)], "bronce", "z", 10, tapas=False) for zz in (-L + .5, -L + .75)]; o.volver()
    o.en("pie", "pie"); o.cil((.25, 0, 0), .3, .62, "bronce", "x", 12, b=.04); o.loft([[V([.25 + x * w, c + q * h, z]) for x, q in ((-1, -.7), (-.7, -1), (.7, -1), (1, -.7), (1, .6), (.5, 1), (-.5, 1), (-1, .6), (-1, -.7))] for z, w, h, c in ((-.34, .7, 1.05, .15), (-.18, .66, .95, .1), (.12, .4, .5, 0))], "grafito"); o.caja((.25, .12, -.42), (1.3, 2.0, .16), "goma", b=.04); [o.caja((.25 + x, 1.25, -.32), (.3, .5, .32), "acero", b=.03, afina=(.7, .8)) for x in (-.4, 0, .4)]
    M = {n: (np.eye(4) if s > 0 else ESX) for n, (s, y) in PATAS.items()}
    o.copias |= {"muslo": [(M[n] @ mat(None, (XC, y, ZC)), suf(n)) for n, (s, y) in PATAS.items()], "cana": [(M[n] @ mat(None, (XC, y + ROD[0], ROD[1])), suf(n)) for n, (s, y) in PATAS.items()], "pie": [(M[n] @ mat(None, (XC, y + PIE[0], PIE[1])), suf(n)) for n, (s, y) in PATAS.items()]}


def torre(o):
    o.en("torre", "torre"); o.cil((0, 0, .1), 1.65, .24, "arena_o", "z", 24, b=.04)
    for s in (1, -1):                                                    # gualderas y escudo de dos hojas
        o.losa([(-1.7, .2), (1.4, .2), (1.55, 1.9), (.4, 2.1), (-1.5, 1.0)], s * .95 - (.2 if s > 0 else 0), s * .95 + (.2 if s < 0 else 0), "arena", ch=.05); o.cil((s * 1.05, 1.0, 1.35), .5, .3, "bronce", "x", 16, b=.05)
        P = [V(p) for p in ((s * .62, 2.35, .3), (s * 2.2, 1.5, .35), (s * 2.1, 1.35, 2.5), (s * .62, 2.05, 2.8))][::-s]; o.chapa(P, "arena", e=.12, ch=.04, junta=0); o.chapa(P[::-1], "arena_o", e=.05, ch=0, junta=0); F = Cara.entre(o, *(P if s < 0 else [P[2], P[3], P[0], P[1]]), .13); c = Cara(o, F.c, unir(np.cross(Z, F.n)), Z); loto(o, c.q(0, 0, .02), .55)
        lanzahumo(o, (s * 2.0, .9, 1.6), -70 * s, 3, False, .75)
    # santabárbara detrás, con las vainas a la vista, y el toldo
    o.caja((0, -2.3, .45), (3.0, 1.9, .3), "arena_o", b=.05); [o.torno((x, y, .6), [(.2, 0), (.2, .95), (.15, 1.05), (.15, 1.2), (.01, 1.75)], "bronce", "z", 9) for x in (-1.15, -.7, 1.15, .7) for y in (-2.75, -2.25, -1.8)]
    for sx in (1, -1):
        for y in (-3.1, -.3):
            o.tubo([(sx * 1.45, y, .5), (sx * 1.45, y, 3.75)], .07, "bronce", 7)
    toldo(o, "torre", 1.85, .1, -3.5, 3.75, .5); visor(o, (1.65, .6, 1.95), .7, "arena_o", False)


def canon_(o):
    o.en("cuna", "canon"); o.caja((0, .5, 0), (1.05, 4.2, .85), "arena_o", b=.08); [o.cil((x, 2.0, .62), .15, 3.4, "acero", "y", 10) for x in (-.22, .22)]; o.caja((0, 3.5, .5), (.8, .25, .5), "bronce", b=.04)
    o.en("cano", "cano"); o.caja((0, -1.6, 0), (.85, 1.0, .8), "grafito", b=.07); y = 1.4; [o.torno((0, y + 1.0 * i, 0), [(.5 - .045 * i, 0), (.5 - .045 * i, .82), (.55 - .045 * i, .84), (.55 - .045 * i, .98)], ("escama", "arena_c", "escama")[i], "y", 14, tapas=False) for i in range(3)]; o.torno((0, 4.3, 0), [(.32, 0), (.27, LARGO - 5.8)], "tubo", "y", 14, tapas=False); freno(o, LARGO - 1.7, .28)


def construir():
    o = Obra(); cuerpo(o); patas(o); torre(o); canon_(o); panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_t")], lambda E: bandera_i(o, E, 3.0, 1.9)); T = V(TORRE); c = mat(None, T + V(CANON))
    o.copias |= {"cuerpo": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "cuna": [(c, igual)], "cano": [(c, igual)], "bandera": [(mat(None, FLAG), igual)]}; return o


ESCAPES = ()
TIROS = (18, 36, 54)
DISPAROS = tuple((c, "muzzle_canon") for c in TIROS)


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 5)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "cano": ("canon", tuple(c)), "muzzle_canon": ("cano", tuple(c + V([0, LARGO + .1, 0]))), "bandera": ("hull", FLAG)}
    for n, (s, y) in PATAS.items():
        H[f"muslo_{n}"] = ("hull", (s * XC, y, ZC)); H[f"cana_{n}"] = (f"muslo_{n}", (s * XC, y + ROD[0], ROD[1])); H[f"pie_{n}"] = (f"cana_{n}", (s * XC, y + PIE[0], PIE[1]))
    return H


def pose(a, f):
    t = f / ANIMS[a]; w = 2 * math.pi * t; s = math.sin; p = {}; dy = dz = ang = 0.; el = 4.; ret = 0.; g = 0.
    if a == "idle":
        dz = -.12 - .08 * s(2 * w); ang = .3 * s(w); el = 6 + 3 * s(w); g = 10 * s(w)
    elif a == "move":
        dz = -.3 + .1 * s(2 * w); ang = .7 * s(w)
    else:
        k = suave(f, 0, 11) - suave(f, 60, 71); R = sum(golpe(f, c, 1.2, 9) for c in TIROS); dz = -BAJA * k; dy = -.12 * R; el = 4 + 32 * k; ret = -1.3 * R; g = 6 * suave(f, 20, 30) * (1 - suave(f, 38, 48)) - 6 * suave(f, 38, 48) * (1 - suave(f, 58, 68))
    p["hull"] = (rot("x", ang), (0, dy, dz)); p["torre"] = (rot("z", g), (0, 0, 0)); p["canon"] = (rot("x", el), (0, 0, 0)); p["cano"] = (I3, (0, ret, 0))
    for n, (l, y) in PATAS.items():
        fy, fz = paso(t, 0. if n in ("DF", "IT") else .5, 3.4, 1.1, .58) if a == "move" else (0., 0.)
        A, B = doblar((y, ZC), (y + ROD[0], ROD[1]), (y + PIE[0], PIE[1]), fy, fz, -1 if False else 1, (0, 5), ang, (dy, dz)); p[f"muslo_{n}"] = (rot("x", A), (0, 0, 0)); p[f"cana_{n}"] = (rot("x", B), (0, 0, 0)); p[f"pie_{n}"] = (rot("x", -A - B - ang), (0, 0, 0))
    ondear(p, w); return p
