"""Submarino de la República Última, el Bagre: casco de anillos de hormigón, como los túneles, que es sordo al sonar y no le teme al fondo. No persigue: se echa en el barro del Misisipi o
en la plataforma del Golfo y espera con las barbas extendidas. Las barbas son electrodos; tres espiras de cobre le corren alrededor del casco. En el lomo, ocho silos de misiles."""
from rep_mar import *
from fcu_estilo import Huso

CZ = -.5
H_ = Huso([(20.0, .3, .12), (19.7, 1.7, .72), (18.6, 3.0, 1.25), (16.2, 3.95, 1.75), (12, 4.35, 2.1), (5, 3.95, 2.2), (-3, 3.2, 2.05), (-10, 2.25, 1.7), (-16, 1.35, 1.25), (-19.6, .8, .85)], CZ, .84)
EZ = 2.0                                                              # tapa del lomo
F = {"A": (1, -.6, 6), "B": (-1, -2.5, 26), "C": (1, -4.4, 46), "D": (-1, -.6, 66)}
FILAS, EX, RT = (-.6, -2.5, -4.4, -6.3), .82, .66
SAL = Salva([(n, (s * EX, y, EZ - 1.7), 90, 0, c, (s * (EX + RT), y, EZ + .1), "y", s * 110) for n, (s, y, c) in F.items()], rumbo_final=14., vuelo=40, giro=(8, 26))
B1, B2 = (1.75, 17.5, .42), (2.75, 14.6, .5)                       # raíces de las barbas
C1 = [(0, 0, 0), (1.0, 1.7, .4), (2.2, 3.6, .5), (3.2, 5.6, .25), (3.7, 7.2, -.1)]
C2 = [(0, 0, 0), (1.4, .5, .35), (2.8, .6, .38), (4.2, 0., .1), (5.1, -.9, -.2)]
T1, T2 = V(B1) + V(C1[-1]), V(B2) + V(C2[-1])


def casco(o):
    o.en("casco", "hull"); Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(18, -19.6, 22)), reverse=True)
    for a0, a1, m, n in ((0, 60, "casco", 6), (60, 98, "casco", 4), (98, 180, "casco2", 6)):
        an = np.linspace(a0, a1, n + 1); o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd], m, tapas=False)
    for k in range(13):                                           # anillos: dovelas con la junta a la vista
        y = 16.0 - 2.5 * k; f = k % 3
        for a0, a1 in ((14, 46), (47, 74), (75, 100)):
            H_.parche(o, y, y - 2.38, a0, a1, ("arena", "arena_c", "arena")[(k + (a0 > 40)) % 3], d=.07, ny=2, na=2)
    for y in (13.4, 3.4, -9.2):                                    # las espiras de cobre, sobre tacos de loza
        o.tubo([H_.piel(a, y, .26)[0] for a in np.linspace(0, 180, 15)], .1, "cobre", 6); o.tubo([H_.piel(a, y - .32, .26)[0] for a in np.linspace(0, 180, 15)], .1, "cobre", 6)
        for a in (24, 52, 80, 108):
            p, n = H_.piel(a, y - .16, .1); H_.parche(o, y + .12, y - .44, a - 2.4, a + 2.4, "loza", d=.2, ny=1, na=1)
    H_.parche(o, 17.4, 17.0, 0, 98, "trigo", d=.06, ny=1, na=9); H_.parche(o, -15.4, -15.8, 0, 98, "trigo", d=.09, ny=1, na=8)
    H_.parche(o, 19.3, 17.7, 62, 86, "arena_o", d=.06, ny=2, na=2); [H_.parche(o, 19.1, 17.9, a, a + 7, "hueco", d=.09, ny=2, na=1) for a in (65, 76)]   # boca: los tubos de torpedo
    # timones de proa cortos, y raíces de las barbas
    plano(o, [(3.4, 10.4, 8.2, -.6, .3), (5.2, 9.7, 8.1, -.55, .2), (6.0, 9.0, 8.0, -.5, .1)], "arena_c", "arena_o"); o.tubo([(3.4, 10.42, -.6), (5.2, 9.72, -.55), (6.0, 9.02, -.5)], .06, "trigo", 4)
    for b in (B1, B2):
        o.cil(tuple(V(b) - V([.1, 0, 0])), .4, .5, "arena_o", "z", 12, b=.05); o.torno(tuple(V(b) + V([-.1, 0, .25])), [(.42, 0), (.44, .02), (.44, .1), (.01, .14)], "trigo", "z", 12, tapas=False)


def lomo(o):
    o.en("puente", "hull")
    b = Bloque(o, sim([(1.3, 1.6), (1.85, .8), (1.85, -7.4), (1.3, -8.6)]), 1.0, EZ, .3, "arena", "cubierta"); cornisa(b, .04, "trigo")
    # vela: búnker bajo con nervios, ventanal y casquete de radar
    zv = 1.3; a = bunker(o, sim([(.55, 9.6), (1.35, 8.2), (1.45, 4.6), (.6, 2.4)]), zv, 4.2, [.12, .1, .14, .5, .14, .1, .12, .5], nervios=3.0, techo="arena_o"); n = a.n
    for i in (0, 1, n - 2, n - 3, n - 1):
        a.placa(i, .5, .8, a.ancho(i) * .62, .36, "vidrio", e=.06)
    o.cil((0, 6.4, 4.25), .8, .16, "arena_o", "z", 16); [o.torno((.5 * math.cos(g), 6.4 + .5 * math.sin(g), 4.3), [(.08, 0), (.16, .1), (.08, .2), (.16, .3), (.08, .42)], "loza", "z", 6, tapas=False) for g in np.arange(4) * 1.571 + .78]; o.torno((0, 6.4, 4.3), [(.26 + .04 * (i % 2), .08 * i) for i in range(7)], "cobre", "z", 10, tapas=False); casquete(o, (0, 6.4, 4.85), .95, costillas_=10)
    antena(o, .3, 4.0, 4.2, 2.0); antena(o, -.3, 3.6, 4.2, 1.5)
    for y in (11.6, 1.0):
        z = H_.piel(0, y)[0][2] + .06; o.cil((0, y, z if y > 9 else EZ), .4, .14, "arena_o", "z", 12); o.cil((0, y, (z if y > 9 else EZ) + .09), .26, .06, "trigo", "z", 10)
    # pintura
    q = lambda u, w, g=0.: V([u, 14.9 + w, H_.piel(0, 14.9 + w)[0][2] - .035 * u * u + .03 + g]); columna(o, q, 1.05)
    for s in (1, -1):
        def r(u, w, g=0., s=s):
            p, nn = H_.piel(58 - math.degrees(w / 2.6), -1.2 + s * u, .13 + g); return p * V([s, 1, 1])
        rotulo_c(o, r, "MN 05", 1.05, "rotulo", .16, 5)
        def r2(u, w, g=0., s=s):
            p, nn = H_.piel(56 - math.degrees(w / 3.), 9.9 + s * u, .1 + g); return p * V([s, 1, 1])
        rd = random.Random(12)
        for j in range(14):
            x, z_ = rd.randint(-8, 6) * .26, rd.randint(-2, 2) * .24; a_ = rd.choice((1, 2, 3)) * .26; poli(o, r2, [(x - a_ / 2, z_ - .12), (x + a_ / 2, z_ - .12), (x + a_ / 2, z_ + .12), (x - a_ / 2, z_ + .12)], rd.choice(("px1", "px3", "px1")), .002 * j)


def antena(o, x, y, z, h):
    o.cil((x, y, z + .1), .1, .2, "arena_o", "z", 8); o.torno((x, y, z + .2), [(.045, 0), (.03, h * .7), (.012, h)], "acero", "z", 5)


def cola(o):
    """Timones en X, aleta adiposa y hélice entubada."""
    o.en("cola", "hull"); k = len(o.partes); y = -17.2
    for g in (42, 138):
        o.mover(mat(rot("y", g - 90), (0, 0, CZ))); plano(o, [(.7, y + 1.1, y - 1.3, 0, .24), (2.5, y + .1, y - 1.5, 0, .16), (3.1, y - .5, y - 1.6, 0, .06)], "arena_c", "arena_c"); o.tubo([(.7, y + 1.12, 0), (2.5, y + .12, 0), (3.1, y - .48, 0)], .05, "trigo", 4); o.volver()
    espejar(o, k)
    o.torno((0, -20.6, CZ), [(1.02, -.9), (1.16, -.8), (1.3, .2), (1.22, .75), (1.08, .8), (1.02, .2)], "galva", "y", 22, cerrado=True, tapas=False); o.torno((0, -20.6, CZ), [(1.31, .1), (1.34, .12), (1.3, .5), (1.26, .5)], "trigo", "y", 22, tapas=False)
    for g in range(0, 360, 60):
        o.caja((0, 0, .85), (.08, .5, .5), "arena_o", r=rot("y", g + 30), t=(0, -20.2, CZ))
    o.losa([(-9.8, 1.1), (-13.6, .6), (-14.6, 2.4), (-13.4, 2.6)], -.13, .13, "arena_c", ch=.04); o.tubo([(0, -9.8, 1.12), (0, -13.4, 2.64), (0, -14.6, 2.44)], .06, "trigo", 4)
    o.en("helice", "helice"); o.torno((0, 0, 0), [(.8, .95), (.62, .3), (.5, -.4), (.02, -1.1)], "arena_o", "y", 14, tapas=False)
    for g in range(0, 360, 45):
        o.caja((0, 0, .72), (.3, .06, .62), "cobre", r=rot("y", g) @ rot("z", 32))


def barba(o, j, C):
    """Barba: caño articulado con anillos de loza y la punta, un racimo de cobre."""
    o.en(j, j); C = [V(c, dtype=float) for c in C]; n = len(C); o.tubo(C[:3], .15, "arena_o", 7); o.tubo(C[2:], .1, "cobre", 6)
    for i in (1, 2, 3):
        d = unir(C[min(i + 1, n - 1)] - C[i - 1]); o.mover(mat(base_z(d), C[i])); o.torno((0, 0, -.3), [(.1, 0), (.25, .1), (.15, .2), (.25, .3), (.15, .4), (.25, .5), (.1, .62)], "loza" if i > 1 else "trigo", "z", 10, tapas=False); o.volver()
    d = unir(C[-1] - C[-2]); o.mover(mat(base_z(d), C[-1])); aro(o, .26, .055, -.1, "toro", 12, 6); o.torno((0, 0, 0), [(.03, -.3), (.18, -.1), (.18, .2), (.02, .6)], "cobre", "z", 8); o.volver()


def silos(o):
    """Tapas redondas de silo; se abren cuatro."""
    o.en("marco", "hull"); o.cil((0, 0, .02), RT * 1.12, .1, "arena_o", "z", 18); o.cil((0, 0, .075), RT * .95, .02, "negro", "z", 18)
    o.en("escotilla", "tapa"); o.torno((0, 0, .08), [(RT, 0), (RT, .12), (RT * .8, .2), (.01, .24)], "galva", "z", 18); o.torno((0, 0, .1), [(RT * 1.0, 0), (RT * 1.05, .02), (RT * 1.05, .08), (RT, .1)], "trigo", "z", 18, tapas=False); o.caja((-RT, 0, .12), (.2, .4, .16), "grafito"); o.cil((0, 0, .32), .1, .1, "arena_o", "z", 7)
    o.copias["marco"], o.copias["escotilla"] = [], []
    for y in FILAS:
        for s in (1, -1):
            M = mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ)); k = next((n for n, (s_, y_, _) in F.items() if s_ == s and y_ == y), None); o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(k)))


def construir():
    o = Obra(); casco(o); lomo(o); cola(o); silos(o); barba(o, "barba1", C1); barba(o, "barba2", C2); misil(o, 2.4, .22); SAL.colocar(o); o.libres = {"misil", "llama"}
    for j, b in (("barba1", B1), ("barba2", B2)):
        o.copias[j] = [(mat(None, b), suf("D")), (ESX @ mat(None, b), suf("I"))]
    A, B = V(T1), V(T2); e = V([-1, 1, 1])
    for h, k in (("arco_a", 6), ("arco_b", 17)):                   # de punta a punta, y de cada punta al agua de adelante
        G = [(A, A * e)] + [(A * V([s, 1, 1]), A * V([s, 1, 1]) + V([s * (1.5 - k % 3), 7.0 + k % 4, -.3])) for s in (1, -1)] + [(B * V([s, 1, 1]), A * V([s, 1, 1])) for s in (1, -1)] + [(B * V([s, 1, 1]), B * V([s, 1, 1]) + V([s * 4.5, -3 + k % 5, -.3])) for s in (1, -1)]
        c = V([0, 14.0, 0]); rayo_m(o, h, [(a - c, b - c) for a, b in G], k, .09, 2); o.copias[h] = [(mat(None, c), igual)]; o.libres |= {h}
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["helice"] = [(mat(None, (0, -20.4, CZ)), igual)]
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()
SALTA = {"attack": {"arco_a": (14, 16, 18, 20, 23, 56, 58, 60, 63, 90, 92, 94), "arco_b": (15, 17, 19, 21, 24, 57, 59, 61, 64, 91, 93, 95)}, "idle": {"arco_a": (70, 72), "arco_b": (71,)}, "move": {"arco_a": (), "arco_b": ()}}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice": ("hull", (0, -20.4, CZ)), "arco_a": ("hull", (0, 14.0, CZ)), "arco_b": ("hull", (0, 14.0, CZ))}
    for j, b in (("barba1", B1), ("barba2", B2)):
        for n, s in (("D", 1), ("I", -1)):
            H[f"{j}_{n}"] = ("hull", (s * b[0], b[1], b[2]))
    SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, (), (), [], (), peso=.5); p["helice"] = (rot("y", 360 * {"idle": 2, "move": 4, "attack": 3}[a] * t), (0, 0, 0)); s = math.sin
    for i, (j, amp, k, cierra) in enumerate((("barba1", 6., 2, 34.), ("barba2", 7., 2, 62.))):
        for n, l in (("D", 1), ("I", -1)):                        # quietas tantean; navegando se pegan al casco; al atacar se clavan adelante
            g = {"idle": amp * s(k * w + i * 1.3 + (l < 0) * .6), "move": -cierra + 2.5 * s(3 * w + i), "attack": 0.}[a]
            p[f"{j}_{n}"] = (rot("z", l * g) @ rot("x", 2.5 * s(k * w + i) if a == "idle" else 0), (0, 0, 0))
    chispas(p, f, SALTA[a], giro=0); SAL.pose(p, a, f)
    return p
