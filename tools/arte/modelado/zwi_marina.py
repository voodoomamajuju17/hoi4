"""Marina del Indostán, el Magar (Gavial): una lancha cañonera de ocho ruedas para los ríos crecidos. El hocico largo es la funda del cañón de 76 mm, que corre de punta a punta del casco:
asoma apenas de la barranca, tira y se vuelve al barro. Las dos hileras del lomo son blindaje reactivo. En el agua lo empujan dos hélices con tobera; las ruedas se levantan."""
from zwi_tierra import *
from efe_tierra import _chaikin

VISTAS = {"tres_cuartos": ((-36, 52, 22), (0, 1.0, 3.6), 104), "arriba": ((-26, 34, 50), (0, .6, 3), 94), "costado": ((62, 6, 10), (0, 1.0, 4), 108), "atras": ((36, -46, 24), (0, 0, 3.6), 98), "frente": ((-16, 60, 14), (0, 3, 3.6), 96)}
RR, RW, RX = 1.35, 1.05, 3.55
EJES = (6.0, 2.4, -2.2, -5.8)
TORRE, CANON, LARGO = (0, -1.6, 6.0), (0, 1.5, .95), 6.6
HOC = 12.0                                                               # donde empieza a verse el caño
FLAG = (2.0, -8.6, 11.2)


def _h(w, z0, z1, k=.62):
    h = z1 - z0; return [(0, z0), (w * .62, z0 + .06 * h), (w * .96, z0 + .4 * h), (w, z0 + .56 * h), (w * .8, z0 + .84 * h), (w * .42, z1 - .03 * h), (0, z1)]


SEC = [(14.6, _h(.72, 3.1, 4.35)), (13.6, _h(.92, 2.8, 4.5)), (9.6, _h(1.35, 2.2, 4.85)), (7.6, _h(2.3, 1.7, 5.3)), (5.4, _h(3.3, 1.45, 5.75)), (-6.0, _h(3.5, 1.45, 5.75)), (-8.8, _h(3.2, 1.9, 5.3)), (-9.6, _h(2.9, 2.5, 4.9))]


def casco(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (1, 0)); k0 = len(o.partes); mb = P.B[len(P.B) // 2]; P.modelar([(mb[2] + .001, "arena_c"), (mb[3] + .001, "escama"), (1.01, "arena_o")])
    for q in o.partes[k0:]:
        q["f"] = partir(q["v"], q["f"])
    # chapas del lomo y del costado, mitad derecha
    k1 = len(o.partes); C = ("violeta", "arena", "violeta", "rosa2", "violeta", "arena", "violeta")
    ys = [13.4, 11.2, 8.9, 6.4, 3.3, .1, -3.2, -6.4, -8.7]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        P.escama(a, b + .1, mb[3] + .03, mb[5], ("violeta", "violeta", "violeta", "violeta", "arena", "violeta", "violeta", "rosa2")[i], .07, .13, .0, True, 3, 2, .08)
    for i, y in enumerate(np.linspace(9.6, -7.6, 17)):                   # dos hileras de escudos: ladrillos reactivos con cresta
        for b in (.86,):
            c, n = P(y, b, .1), P.normal(y, b); R = base_z(n); o.mover(mat(R, c)); F = Cara(o, (0, 0, 0), X, Y); o.volver()
            u = unir(np.cross(Y, n)); v = np.cross(n, u); w = .42; g = lambda x, z, k: c + u * x + v * z + n * k; o.malla([g(-w, -.44, 0), g(w, -.44, 0), g(w, .44, 0), g(-w, .44, 0), g(-w * .7, -.36, .22), g(w * .7, -.36, .22), g(w * .7, .3, .22), g(-w * .7, .3, .22), g(0, -.4, .38), g(0, .24, .28)], [(0, 1, 5, 4), (2, 3, 7, 6), (3, 0, 4, 7), (1, 2, 6, 5), (4, 5, 8), (5, 6, 9, 8), (6, 7, 9), (7, 4, 8, 9)], "arena_o")
    # guardabarros corrido, cadenas, escalones
    for y in EJES:
        arco_rueda(o, 2.7, 4.25, y, RR + .3, .05, math.pi - .05, "arena_o", 9, aro=RR)
        o.tubo([(1.9, y + .7, 2.3), (3.2, y, RR)], .2, "grafito", 7); o.tubo([(2.2, y - .3, 3.0), (3.2, y, RR + .1)], .12, "acero", 7)
    F = Cara(o, (3.62, .1, 3.35), Y, Z); jali(F, 0, 0, 2.6, 1.5, .12, .5, patas=False)
    # toberas con hélice (fija) a popa
    c = V([2.0, -10.0, 2.75]); o.torno(tuple(c), [(1.05, .55), (1.15, .4), (1.1, -.55), (1.0, -.6), (.98, .5)], "escama", "y", 20, cerrado=True); o.cil(tuple(c), .26, 1.5, "bronce", "y", 10)
    for i in range(4):
        o.mover(mat(rot("y", 90 * i + 20), c)); o.caja((0, 0, .6), (.42, .08, .75), "bronce", r=rot("z", 32), t=(0, 0, 0)); o.volver()
    o.tubo([c + V([-.6, .6, .9]), (1.5, -8.9, 4.2)], .14, "grafito", 6); o.caja((2.0, -9.2, 3.95), (.3, 1.0, .4), "grafito", b=.05)
    F = Cara(o, (2.15, -9.58, 4.35), X, Z); F.caja(0, 0, .5, .24, .1, "roja", 0, .02); F.caja(0, -.32, .5, .24, .1, "ambar", 0, .02)
    espejar(o, k0)
    # hocico: nariz, caño y anclote
    o.torno((0, 14.4, 3.72), [(.9, -.5), (.98, -.1), (.92, .35), (.62, .6), (.34, .62)], "bronce", "y", 18); [o.torno((0, 14.75 + .34 * i, 3.72), [(.6 - .07 * i, .15), (.64 - .07 * i, .2), (.64 - .07 * i, .36), (.56 - .07 * i, .4)], "escama" if i % 2 == 0 else "arena_c", "y", 14, tapas=False) for i in range(3)]
    for s in (1, -1):                                                    # verduguillo de acero y el nombre
        o.tubo([(s * .94, 14.0, 3.55), (s * 1.12, 11.6, 3.45), (s * 1.42, 9.6, 3.35), (s * 2.5, 7.4, 3.3)], .1, "acero", 6)
        a, b = P(1.7, mb[3] + .02, 0.), P(1.7, mb[4] - .01, 0.); m = V([s, 1, 1]); F = Cara(o, (a + b) / 2 * m, Y * s, (b - a) * m); hindi(o, F.q(0, .34, .24), "magar", .98, "cal_p", "negro_p")
    # tapa del chofer: ranuras de visión sobre el lomo, bocinas y visor
    a, b = P(7.3, 1., .12), P(5.6, 1., .12); T = Cara(o, (a + b) / 2, -X, b - a); T.placa(0, 0, 2.6, 1.7, "arena_o", .12, .2); [T.ventana(x, .1, 1.05, .6) for x in (-.62, .62)]; z = P(-1.6, 1.)[2]
    T = Cara(o, (0, 0, z), X, Y); T.escotilla(0, 2.4, .7, "arena_o", 3); o.cil((0, TORRE[1], z + .1), 1.8, .3, "grafito", "z", 24); T.rejilla(0, -5.2, 2.2, 1.9, 6); bultos(o, (0, -7.6, 5.55), 2.6, 1.8, .9, 3)
    F = Cara(o, (0, -9.66, 3.7), X, Z); F.placa(0, .5, 4.2, .75, "escama", .1, .08); horn_ok(F, 0, .5, .33, .1); limon(o, (0, -9.85, 3.6)); cadenas(o, (-1.6, -9.85, 3.75), (1.6, -9.85, 3.75), 4, .15, .4)
    o.tubo([(FLAG[0], FLAG[1], 4.8), (FLAG[0], FLAG[1], FLAG[2] + .1)], .055, "cana", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .1), [(.03, 0), (.16, .08), (.2, .2), (.1, .34), (.01, .7)], "oro", "z", 10, tapas=False); antena_l(o, (-1.9, -7.6, 5.1), 4.6); [faro(o, (s * 1.75, 8.0, 5.0), .8) for s in (1, -1)]


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes); coraza(o, [(1.8, .8, .95, .7, .3, .75, 1.45), (.6, 1.5, 1.7, 1.15, .2, .8, 1.85), (-1.4, 1.5, 1.7, 1.15, .2, .8, 1.85), (-2.3, 1.1, 1.3, .85, .4, .85, 1.65)], "arena_o", ["arena", "arena", "rosa2"], ["arena_c", "arena", "rosa2"], e=.1, ch=.035, junta=.02); espejar(o, k0); o.cil((0, 0, .15), 1.55, .3, "negro2", "z", 24)
    visor(o, (0, .2, 1.85), .9, "arena_o"); T = Cara(o, (0, -.9, 1.95), X, Y); T.escotilla(0, -.3, .45, "arena_o", 0)
    for s in (1, -1):
        lanzahumo(o, (s * 1.45, .8, 1.3), -55 * s, 3, False, .75); F = Cara(o, (s * 1.66, -.4, 1.1), Y * s, V([-.5 * s, 0, 1.])); hindi(o, F.q(0, .1, .16), "3", .6, "cal_p", "negro_p")


def canon_(o):
    o.en("canon", "canon"); o.caja((0, -.1, 0), (1.5, 1.2, .7), "arena_o", b=.08)
    for x in (-.36, .36):
        o.cil((x, 1.2, 0), .2, 1.6, "escama", "y", 10); o.torno((x, 1.9, 0), [(.21, 0), (.25, .03), (.25, .2), (.18, .24)], "bronce", "y", 10, tapas=False); o.cil((x, 3.6, 0), .1, 3.6, "tubo", "y", 9); o.torno((x, 5.4, 0), [(.11, 0), (.2, .15), (.2, .9), (.08, .9)], "grafito", "y", 9, tapas=False); o.cil((x, 6.2, 0), .09, .05, "hueco", "y", 8)


def grande(o):
    """El caño de 76 que sale del hocico."""
    o.en("grande", "grande"); o.torno((0, 0, 0), [(.3, -1.4), (.3, 1.5), (.26, 1.6)], "tubo", "y", 14); freno(o, 1.5, .25)


GR = (0, 15.2, 3.72)


def construir():
    o = Obra(); casco(o); torre(o); canon_(o); grande(o); ruedota(o, "rueda", "eje", RR, RW, llanta="bronce", cubo="escama", tacos=12, lados=20); o.copias["rueda"] = lugares(EJES, RX, RR); panio(o, "bandera", "bandera", 3.0, 1.9, [(0, 1, 0, 1, "tela_t")], lambda E: bandera_i(o, E, 3.0, 1.9)); T = V(TORRE)
    o.copias |= {"medio": [(np.eye(4), igual)], "torre": [(mat(None, T), igual)], "canon": [(mat(None, T + V(CANON)), igual)], "grande": [(mat(None, GR), igual)], "bandera": [(mat(None, FLAG), igual)]}; return o


ESCAPES = ()
GRAN, RAF = (12, 42), (20, 22, 24, 26, 28, 30, 50, 52, 54, 56, 58, 60)
DISPAROS = tuple(sorted([(c, "muzzle_grande") for c in GRAN] + [(c, f"muzzle_canon_{'ab'[i % 2]}") for i, c in enumerate(RAF)]))


def huesos():
    T = V(TORRE); c = T + V(CANON); H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "grande": ("hull", GR), "muzzle_grande": ("grande", tuple(V(GR) + V([0, 2.7, 0]))), "bandera": ("hull", FLAG)}
    for n, x in (("a", .36), ("b", -.36)):
        H[f"muzzle_canon_{n}"] = ("canon", tuple(c + V([x, 6.4, 0])))
    huesos_ruedas(H, EJES, RX, RR); return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [("torre", 40, .6)], 1.4, GRAN, .3); s = math.sin
    p["canon"] = (rot("x", {"idle": 8 + 6 * s(w), "move": 3., "attack": 3.}[a]), (0, 0, 0)); p["grande"] = (I3, (0, -.9 * max(golpe(f, c, 1.2, 12) for c in GRAN) if a == "attack" else 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 18 * suave(f, 12, 19) - 40 * suave(f, 34, 47) + 22 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 3), (0, rafaga(f, RAF, .25), 0))
    rodar(p, a, t, w, 4, 120, .06); ondear(p, w); return p
