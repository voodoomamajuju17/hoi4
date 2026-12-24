"""Apoyo cercano de la NRE: un ariete con alas. Fuselaje romo con herraje en la proa, bandas solapadas como una lorica, dos cañones en los cachetes,
tomas de aire en arco y la cola resuelta con el arco de la familia: dos derivas que se cierran arriba, con el timón de travesaño."""
from nre_estilo import *

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 48, "attack": 96}
F = [(13.4, .62, -.45, .75, .62), (12.5, 1.12, -.9, 1.4, .56), (10.5, 1.55, -1.2, 1.95, .5), (7, 1.9, -1.4, 2.4, .46), (2, 2.1, -1.45, 2.7, .44), (-4, 1.95, -1.25, 2.6, .48), (-9, 1.35, -.45, 2.3, .58), (-12.5, .75, .45, 2.0, .72), (-13.9, .3, .9, 1.65, .9)]
ALA = [(1.8, 4.9, -3.3, .8, 1.25), (6.5, 3.5, -3.3, .45, 1.05), (12, 1.5, -3.1, .02, .74), (16.2, -.3, -2.9, -.32, .44), (17.4, -1.4, -3.0, -.42, .18)]
AX, AZ, AR = 3.35, 4.7, 3.35                                      # arco: media luz, alto del arranque y radio
PIL = {"A": (9.3, .1, -1.35), "B": (12.7, -.6, -1.5)}
COH = (6.0, .4, -1.2)
SAL = Salva([(f"{n}{'D' if s > 0 else 'I'}", (s * x, y, z - .35), 0, 0, c, None, "x", 0) for n, s, c in (("A", 1, 12), ("A", -1, 20), ("B", 1, 40), ("B", -1, 48)) for x, y, z in (PIL[n],)],
            rumbo_final=-5., vuelo=32, v0=.5, v1=3.1, caida=1.6, fijo=True, giro=(8, 20), adentro=.8 * 4.8)
CAN = (.92, 10.6, -.62)


def toma(x0, x1, z0, z1, n=9):
    """Sección en arco: piso recto y medio punto arriba, antihoraria vista de frente (desde +Y)."""
    c, r = (x0 + x1) / 2, (x1 - x0) / 2
    zi = z1 - r
    return [(x1, z0), (x0, z0), (x0, zi)] + [(c - r * math.cos(math.pi * k / n), zi + r * math.sin(math.pi * k / n)) for k in range(1, n)] + [(x1, zi)]


def camino_arco(t):
    """t 0..1 del arranque a la clave. Punto (x, z) y normal hacia afuera."""
    recto, curva = AZ - 2.1, math.pi * AR / 2
    d = t * (recto + curva)
    if d < recto:
        return V([AX, 2.1 + d]), V([1., 0])
    a = (d - recto) / AR
    return V([AR * math.cos(a), AZ + AR * math.sin(a)]), V([math.cos(a), math.sin(a)])


def sec_arco(t, k=1.):
    (x, z), (nx, nz) = camino_arco(t)
    a, b = -8.5 - 1.9 * t, -11.8 - 1.5 * t
    c = a - b
    q = lambda y, h: V([x + nx * h * k, y, z + nz * h * k])
    return [q(a, 0), q(a - .1 * c, .17), q(a - .35 * c, .25), q(a - .7 * c, .16), q(b, .02), q(b, -.02), q(a - .7 * c, -.16), q(a - .35 * c, -.25), q(a - .1 * c, -.17)]


def celula(o):
    o.en("casco", "hull")
    fuselaje(o, F, "casco", "casco2", corte=3)
    plano(o, ALA, "casco", "panza")
    # la lorica: bandas que montan una sobre otra, con canto de bronce
    ys = [4.6, 2.9, 1.2, -.5, -2.2, -3.9, -5.6, -7.3]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        m = ("sangre", "casco")[i % 2]
        S = [[en_piel(F, y, t, g) for t in np.linspace(-6, 90, 9)] for y, g in ((a, .06), (b, .17))]
        for s in S:
            s[-1][0] = 0.
        o.loft(S, m, tapas=False)
        o.loft([S[1], [en_piel(F, b, t, .02) * V([1 if t < 89 else 0, 1, 1]) for t in np.linspace(-6, 90, 9)]], "oro", tapas=False)
        o.tubo([S[0][0], S[1][0]], .06, "oro", 4)
    # cachetes blindados de la proa
    for y0, y1, m in ((12.2, 10.7, "sangre"), (10.6, 8.9, "casco"), (8.8, 7.1, "sangre"), (7.0, 5.0, "casco")):
        q = [en_piel(F, y1, -28), en_piel(F, y0, -28), en_piel(F, y0, 24), en_piel(F, y1, 24)]
        o.chapa(q, m, e=.13, junta=.03, ch=.04)
        n = unir(np.cross(q[1] - q[0], q[3] - q[0]))
        for u, v in ((.12, .12), (.88, .12), (.88, .88), (.12, .88)):
            o.bulon((q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[3] * (1 - u) + q[2] * u) * v + n * .13, n, "oro", .06, .05)
    # motores: toma en arco con parteluz de bronce, tobera redonda
    A = [(4.3, 1.75, 3.55, .55, 2.75), (1.0, 1.7, 3.7, .4, 2.95), (-5.0, 1.7, 3.75, .5, 2.95), (-9.6, 1.95, 3.6, .75, 2.65)]
    S = [[V([x, y, z]) for x, z in toma(*r)] for y, *r in A]
    solido(o, S, "casco2", tapas=False)
    P = [V([x, 4.3, z]) for x, z in toma(*A[0][1:])]
    o.malla([p - Y * .5 for p in P], [tuple(range(len(P)))[::-1]], "negro"); o.malla([p - Y * .5 for p in P], [tuple(range(len(P)))], "negro")
    o.tubo([*P, P[0]], .11, "oro", 5)
    for x in (2.35, 2.95):
        o.caja((x, 4.2, 1.55), (.09, .3, 2.0 if x < 2.6 else 2.05), "oro")
    solido(o, [[V([x + (.04 if x > 2.6 else 0), y, z]) for x, z in toma(1.6, 3.76, .38, 2.99)] for y in (-1.3, -1.9)], "sangre", tapas=False)
    o.torno((2.78, -9.5, 1.68), [(.62, -1.9), (.78, -1.2), (.92, 0)], "acero", "y", 18, tapas=False); o.torno((2.78, -9.5, 1.68), [(.02, -1.5), (.66, -1.6), (.62, -1.9)][::1], "negro", "y", 18, tapas=False)
    o.torno((2.78, -9.5, 1.68), [(.93, -.2), (.97, 0), (.93, .2)], "oro", "y", 18, tapas=False)
    # el arco de cola, por dovelas
    T = [0, .16, .32, .46, .58, .69, .79, .88, .965]
    for i, (a, b) in enumerate(zip(T, T[1:])):
        solido(o, [sec_arco(a), sec_arco(b)], ("casco", "casco", "casco", "casco", "trav", "casco", "trav", "sangre")[i], tapas=False)
        if i:
            s = [p for p in sec_arco(a, 1.12)]
            o.tubo([*s, s[0]], .035, "negro", 3)
    o.tubo([sec_arco(t)[0] + Y * .03 for t in np.linspace(0, .965, 14)], .08, "oro", 5)
    plano(o, [(0, -9.7, -12.5, AZ + .1, .34), (3.3, -9.5, -12.3, AZ + .1, .34)], "casco", "casco2", punta=False)
    o.tubo([(.2, -11.7, AZ + .27), (3.2, -11.5, AZ + .27)], .03, "negro", 4)
    # ala: canto de bronce, faja de sangre, travertino en la punta, águila y alerones
    ribete(o, [(x, a + .02, z) for x, a, b, z, e in ALA], .08)
    pano(o, ALA, 13.6, 14.5, .05, 1., "sangre_p"); pano(o, ALA, 14.65, 14.85, .05, 1., "marca"); pano(o, ALA, 13.25, 13.45, .05, 1., "marca")
    alerones(o, ALA, 4.2, 10.4, .76); alerones(o, ALA, 10.7, 13.0, .76)
    p, a, b = marco_ala(ALA, 9.4, .42)
    aguila(o, p, a, b, 1.75, "sello", g=.14)
    # cargas
    for x, y, z in PIL.values():
        pilon(o, x, y, z + .05, float(np.interp(x, [s[0] for s in ALA], [s[3] for s in ALA])) - .1, 2.6)
    pilon(o, COH[0], COH[1], COH[2] + .72, .3, 2.4)
    o.mover(mat(None, COH)); cohetera(o, .78, 3.6, "sangre", aro="oro"); o.volver()
    # cabina baja y muy enrejada
    cabina(o, [(11.4, .3, 1.72, 1.78), (10.4, .84, 1.86, 2.62), (9.4, .98, 2.02, 2.98), (8.2, 1.0, 2.2, 3.12), (7.0, .96, 2.34, 3.12), (5.7, .74, 2.44, 2.86)], (1, 2, 3, 4), marco="casco2", r=.085)
    # cañón del cachete: carenado
    x, y, z = CAN
    o.torno((x, 0, z), [(.12, 5.4), (.42, 6.6), (.5, 9.5), (.5, 11.6), (.4, 12.4)], "casco2", "y", 14, tapas=False); o.torno((x, 0, z), [(.44, 12.3), (.5, 12.4), (.46, 12.55), (.3, 12.55)], "oro", "y", 14, tapas=False)


def eje(o):
    o.en("medio", "hull")
    # herraje del ariete en la proa
    o.caja((0, 13.42, .15), (1.5, .5, 1.35), "herraje", b=.16); o.caja((0, 13.75, .2), (.9, .3, .8), "herraje", b=.1)
    for x in (-.55, .55):
        for z in (-.3, .6):
            o.bulon((x, 13.68, z), (0, 1, 0), "oro", .08, .07)
    # clave del arco: cabeza de sensores
    c, _ = camino_arco(1.)
    o.caja((0, -11.8, c[1] + .06), (.9, 2.7, .78), "trav", b=.12); o.torno((0, 0, c[1] + .1), [(.05, -13.5), (.3, -13.2), (.34, -10.6), (.3, -10.0), (.04, -9.6)], "herraje", "y", 14)
    o.cil((0, -9.75, c[1] + .1), .2, .2, "vidrio", "y", 12); o.tubo([(0, -11.4, c[1] + .4), (0, -11.8, c[1] + 1.5)], .035, "acero", 4)
    # lomo y panza
    o.caja((0, 5.3, 2.7), (.5, .9, .3), "casco2", b=.08); o.caja((0, -8.4, 2.5), (.1, 1.2, .6), "casco2", afina=(1, .5))
    bola_optica(o, (0, 8.8, -1.35), .46, .16)
    o.loft([[V([-w, y, -1.2]), V([-w * .8, y, z]), V([w * .8, y, z]), V([w, y, -1.2])] for y, w, z in ((5.6, .2, -1.4), (4.2, 1.1, -1.95), (-3.6, 1.1, -1.95), (-5.6, .2, -1.3))], "casco2", tapas=False)
    for s in (1, -1):
        texto(o, (s * 3.755, -3.4, 1.55), (0, s, 0), (0, 0, 1), "XIV", .95, "marca", g=.02)


def canon_(o):
    o.en("canon", "canon")
    canon(o, 0, 0, 6.6, .17, m="tubo", aro="oro", n=12, funda="grafito")


def construir():
    o = Obra()
    celula(o); eje(o); canon_(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["canon"] = [(mat(None, CAN), suf("D")), (ESX @ mat(None, CAN), suf("I"))]
    misil(o, 4.8, .33, adentro=True)
    SAL.colocar(o)
    return o


MATS |= {"sangre_p": dict(c=(98, 24, 26), r=.55, g=0., s=1., ba=0., pin=True)}
ESCAPES = ()
TIROS = [(f, "DI"[i % 2]) for i, f in enumerate((3, 9, 15, 33, 39, 45, 63, 69, 75, 81))]
DISPAROS = tuple((c + 7, h) for c, h in SAL.disparos()) + tuple((c, f"boca_{n}") for c, n in TIROS) + tuple((c, f"boca_coh{'DI'[i % 2]}") for i, c in enumerate(range(52, 62, 3)))


def huesos():
    x, y, z = CAN
    H = {"hull": (None, (0, 0, 0))}
    for n, s in (("D", 1), ("I", -1)):
        H[f"canon_{n}"] = ("hull", (s * x, y, z)); H[f"boca_{n}"] = (f"canon_{n}", (s * x, y + 6.8, z)); H[f"boca_coh{n}"] = ("hull", (s * COH[0], COH[1] + 1.9, COH[2]))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_avion(a, f, ANIMS, peso=.8)
    for n in "DI":
        c = max(golpe(f, k, 1., 6) for k, q in TIROS if q == n) if a == "attack" else 0.
        p[f"canon_{n}"] = (np.eye(3), (0, -.8 * c, 0))
    SAL.pose(p, a, f)
    return p
