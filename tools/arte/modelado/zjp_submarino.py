"""Submarino de ZJP, clase Shinkai: el nieto del Sen-Toku. Hangar cilíndrico en el lomo con portón redondo, vela corrida a babor, catapulta hasta la proa y
tres drones que salen en fila en el ataque. Dos tramos del casco vienen de un corsario de la HSN, con sus flejes puestos."""
from zjp_estilo import *
from fcu_estilo import Huso
from hsn_estilo import emblema

MATS = {**MATS, "goma_s": dict(c=(28, 38, 64), c2=(23, 31, 53), cm=.4, cu=.5, cb=.1, r=.7, me=0., g=.2, s=.8, ba=0., pan=.5, pl=.5, fi=(78, 88, 108)),
        "goma2": dict(c=(23, 28, 42), r=.75, me=0., g=.16, s=.7, ba=0., pan=.5, pl=.5, fi=(62, 70, 88)),
        "goma_h": dict(c=(38, 82, 90), r=.7, me=0., g=.25, s=.9, ba=0., pan=.5, pl=.5, fi=(84, 116, 120)), "bronce": dict(c=(136, 98, 54), r=.35, me=.85, g=.3, s=.7, ba=0.)}
CZ = -.7
H_ = Huso([(21.0, .04, .3), (20.0, .35, .95), (18.4, .95, 1.4), (15.5, 1.75, 1.75), (12, 2.35, 1.95), (8, 2.6, 2.0), (-8, 2.6, 2.0), (-12, 2.3, 1.8), (-15.5, 1.7, 1.4), (-18.5, .95, .95), (-20.6, .42, .55)], CZ, .85)
ZD = 1.62
zd = lambda y: ZD + max(0., y - 7.4) * .034                      # la cubierta sube hacia la proa, con la catapulta
HX, R0, R1, HZ = .35, 1.24, 1.06, ZD + .82                       # hangar: corrimiento, radio, luz y altura del eje
HY0, HY1 = 6.6, -6.4
ES = 1.0
YP = 11.6
SALEN = {"P": 4, "Q": 34, "R": 60}
TV, TR = 26, 22                                                  # cuadros de vuelo; y lo que tarda en salir del hangar
VX = -.85                                                        # vela a babor


def casco(o):
    o.en("casco", "hull")
    Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(11, -9, 9)), reverse=True)
    for a0, a1, m in ((0, 96, "goma_s"), (96, 101, "minio"), (101, 180, "fondo")):
        an = np.linspace(a0, a1, 2 if m == "minio" else 9)
        o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd], m, tapas=False)
    # tramos heredados, chapas en antióxido y costuras de bloque
    for y in (3.6, -9.8):
        H_.parche(o, y, y - 3.0, 38, 95, "goma_h", d=.035, ny=2, na=6)
        for q in (y - .05, y - 2.8):
            H_.parche(o, q, q - .16, 37, 96, "oro", d=.08, ny=1, na=6)
    H_.parche(o, 10.4, 7.8, 52, 74, "minio", d=.035, ny=2, na=2); H_.parche(o, -4.6, -7.0, 74, 94, "minio", d=.035, ny=2, na=2); H_.parche(o, 14.2, 12.8, 74, 92, "minio", d=.035, ny=1, na=2)
    for y in (17.0, 14.2, 10.5, 7.2, -1.8, -4.5, -7.2, -13.4, -16.0):
        H_.parche(o, y, y - .1, 30, 95, "goma2", d=.025, ny=1, na=6)
    p, n = H_.piel(76, -11.3)
    a, b = Y, unir(np.cross(n, Y))
    emblema(o, p + n * .06, a, b, .62)                           # el tridente, tachado
    for j, (x0, z0, x1, z1) in enumerate(((-1.05, -.8, 1.0, .95), (-.95, .9, 1.1, -.85))):
        d = unir(V([x1 - x0, z1 - z0])); s = V([-d[1], d[0]]) * .12
        P = [V([x0, z0]) - s, V([x1, z1]) - s * .7, V([x1, z1]) + s * .8, V([x0, z0]) + s]
        o.malla([p + (a * x + b * z) * .62 + n * (.1 + .004 * j) for x, z in P], [(0, 1, 2, 3)], "sol")
    for a in (64, 80, 96):                                       # tubos de proa y sonares de banda
        H_.parche(o, 17.6, 16.4, a, a + 9, "goma2", d=.05, ny=2, na=2)
    for y in (6.6, .0):
        H_.parche(o, y, y - 2.6, 78, 92, "goma2", d=.09, ny=2, na=2)
    # cubierta: superestructura libremente inundable, angosta y afilada a proa
    S = [(21.0, .03, .03), (19.8, .5, .6), (17.6, .98, 1.1), (13.5, 1.5, 1.72), (7.4, 1.75, 2.0), (-8.5, 1.75, 2.0), (-12.5, 1.3, 1.5), (-16.4, .5, .62), (-17.6, .05, .08)]
    L = []
    for y, w, e in S:
        yp = min(y, 20.4)
        zc = max(H_.piel(a, yp)[0][2] for a in np.linspace(0, 89, 70) if H_.piel(a, yp)[0][0] >= min(e, H_.med(yp)[0] * .97)) - .05
        zt = zd(y) if y > -8.5 else zd(y) - (abs(y + 8.5) / 9.1) ** 1.6 * .75
        zc = min(zc, -.35) if y > 20.4 else zc
        L.append([V([e, y, min(zc, zt - .1)]), V([w + .02, y, zt - .1]), V([w * .97, y, zt]), V([0, y, zt])])
    for q, k in zip(L, (1.9, 1.1, .3)):                          # roda lanzada
        z0 = q[0][2]
        for v in q[1:]:
            v[1] += k * (v[2] - z0) / (zd(21) - z0)
    o.loft([q[:3] for q in L], "goma_s", tapas=False); o.loft([q[2:] for q in L], "goma2", tapas=False)
    for (y0, *_), (y1, *_), q, r in zip(S, S[1:], L, L[1:]):     # imbornales
        n = int((y0 - y1) / 1.3)
        for k in range(n):
            t = (k + .5) / n
            a, b = q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t
            if b[2] - a[2] < .4:
                continue
            f, up = unir(r[1] - q[1]) * -1, unir(b - a)
            nn = unir(np.cross(f, up)); c = a * .45 + b * .55 + nn * .02
            o.malla([c - f * .3 - up * .06, c + f * .3 - up * .06, c + f * .3 + up * .06, c - f * .3 + up * .06], [(0, 1, 2, 3)], "negro")
    baranda(o, [(w * .92, y + k, zd(y)) for (y, w, e), k in zip(S[1:5], (1.0, .3, 0, 0))], m="acero", h=.3, paso=1.6, r=.014)
    # planos de proa y de popa
    plano(o, [(1.0, 17.8, 16.6, -.5, .2), (2.7, 17.1, 16.4, -.5, .08)], "goma_s", "goma2")
    plano(o, [(.4, -16.6, -19.4, CZ, .24), (3.3, -18.2, -19.5, CZ, .1)], "goma_s", "goma2")


def lomo(o):
    o.en("puente", "hull")
    # hangar: caño con cunas, zunchos y el portón adelante
    E = lambda y, r: [V([HX - r * math.sin(t), y, HZ + r * math.cos(t)]) for t in np.linspace(0, 2 * math.pi, 25)]
    o.loft([E(HY0, R0), E(HY1, R0)], "gris", tapas=False)
    o.loft([E(HY1, R1), E(HY0, R1)], "hueco", tapas=False); o.malla(E(HY0 - 3.2, R1)[:-1], [tuple(range(24))], "negro"); o.malla(E(HY0 - 3.2, R1)[:-1], [tuple(range(24))[::-1]], "negro")
    o.loft([E(HY0 + .02, R1), E(HY0 + .02, R0 + .08)], "grafito", tapas=False); o.loft([E(HY0 + .02, R0 + .08), E(HY0 - .5, R0 + .08), E(HY0 - .5, R0)], "grafito", tapas=False)
    o.torno((HX, 0, HZ), [(.02, HY1 - 1.0), (.6, HY1 - .8), (1.0, HY1 - .4), (R0, HY1)], "gris2", "y", 24, tapas=False)
    for y in (4.2, 1.6, -1.0, -3.6, -6.0):
        o.loft([E(y + .09, R0), E(y + .09, R0 + .05), E(y - .09, R0 + .05), E(y - .09, R0)], "minio" if y == -3.6 else "gris2", tapas=False)
        for s in (1, -1):
            o.caja((HX + s * .98, y, ZD + .22), (.34, .3, .5), "gris2", b=.03)
    o.loft([E(-3.75, R0 + .02), E(-5.85, R0 + .02)], "goma_h", tapas=False)
    # catapulta
    for s in (1, -1):
        o.tubo([(HX + s * .4, HY0 - .1, zd(HY0) + .07), (HX + s * .4, 7.4, zd(7.4) + .07), (HX + s * .22, 19.4, zd(19.4) + .07)], .045, "acero", 4)
    for y in np.linspace(7.8, 18.8, 12):
        o.caja((HX * .8, y, zd(y) + .02), (1.25 - (y - 7.8) * .04, .1, .05), "grafito")
    peligro(o, (HX, 19.3, zd(19.3) + .05), X, Y, .7, .2)
    # grúa rebatida a estribor
    a, b, c = V([1.45, 7.2, ZD + .1]), V([1.45, 7.2, ZD + .62]), V([1.18, 13.2, zd(13.2) + .36])
    o.cil((1.45, 7.2, ZD + .3), .15, .6, "grua", "z", 8); celosia(o, b, c, .3, m="grua", n=8, r=.028, w2=.2); o.caja((1.18, 13.3, zd(13.3) + .18), (.3, .24, .36), "grafito")
    vela(o)
    # escotillas de popa y antena de cable
    for y in (-9.2, -10.6):
        o.cil((0, y, zd(y) - .02), .36, .1, "goma_s", "z", 14)
    o.tubo([(VX, -3.4, HZ + 2.5), (0, -14.6, 1.25)], .015, "laton", 3)
    # cola: timón vertical abajo y arriba
    for z0, z1, m in ((.5, 2.1, "goma_s"), (-1.9, -3.1, "fondo")):
        A = [(-.13, -17.4), (-.09, -19.6), (.09, -19.6), (.13, -17.4), (0, -16.9)]
        B = [(-.07, -18.4), (-.05, -19.7), (.05, -19.7), (.07, -18.4), (0, -18.1)]
        if z1 > z0:
            Prisma(o, V(A), V(B), z0 - 1.0, z1, m, m)
        else:
            Prisma(o, V(B), V(A), z1, z0 + 1.0, m, m)


def ala(w, y0, y1, n=6):
    """Planta de perfil: nariz redonda, costado recto y cola en punta."""
    c = y0 - y1
    M = [(.45 * w, y0), (.85 * w, y0 - .07 * c), (w, y0 - .2 * c), (w, y0 - .6 * c), (.6 * w, y0 - .85 * c), (.12 * w, y1)]
    return V(sim(M))


def vela(o):
    q = V([VX, 0])
    f = Prisma(o, ala(.98, 4.6, -4.8) + q, ala(.8, 4.2, -4.4) + q, ZD - .1, HZ + .9, "goma_s", "goma2")
    v = Prisma(o, ala(.74, 3.7, -2.6) + q, ala(.6, 3.4, -2.3) + q, HZ + .9, HZ + 2.7, "goma_s", "goma2")
    n = v.n
    zt = HZ + 2.7
    for i in range(n):                                           # ventanillas del puente, solo adelante
        c = (v.b[i] + v.b[(i + 1) % n]) / 2
        if c[1] > 2.2:
            v.placa(i, .5, .78, v.ancho(i) * .74, .24, "vidrio", e=.03)
    for s in (1, -1):
        i = max(range(n), key=lambda i: s * (v.b[i][0] + v.b[(i + 1) % n][0] - 2 * VX) * (1 if v.ancho(i) > 2 else 0))
        p, d, up, nn = v.pared(i, .5, .5)
        sol_plano(o, p + nn * .02 + d * (.55 * s), d, up, .62, g=.03, grua=True, borde=True)
        letra(o, p + nn * .02 - d * (s * .75) + up * .42, d, up, "四", .5, g=.03); letra(o, p + nn * .02 - d * (s * .75) - up * .16, d, up, "十", .5, g=.03); letra(o, p + nn * .02 - d * (s * .75) - up * .74, d, up, "一", .5, g=.03)
        plano_v = [(.6, 2.4, 1.2, 0, .14), (1.7, 2.0, 1.25, 0, .06)]
        o.mover(mat(None, (VX, 0, HZ + 1.75)) @ (np.eye(4) if s > 0 else ESX)); plano(o, plano_v, "goma_s", "goma2"); o.volver()
    # plataforma trasera, con su baranda, y mástiles
    P = V(ala(.62, -1.6, -4.2)) + q
    baranda(o, [(x, y, HZ + .9) for x, y in [*P, P[0]]], m="acero", h=.3, paso=.8, r=.014)
    for x, y, h, r in ((.16, 2.0, .9, .06), (-.16, 1.5, 1.4, .05), (.1, -.4, 1.1, .08), (-.14, -.9, .8, .06), (0, -1.6, 1.5, .045)):
        o.cil((VX + x, y, zt + h / 2 - .05), r, h, "acero", "z", 8); o.cil((VX + x, y, zt + h - .05), r * 1.5, .2, "goma2", "z", 8, b=.02)
    telemetro(o, "radar", (VX, .7, zt - .02), .5)


def porton(o):
    """Portón del hangar: disco abombado con su rueda. Origen en la bisagra, a estribor."""
    o.en("porton", "porton")
    c = -R0 - .12
    o.torno((c, .1, 0), [(R0 + .02, -.06), (R0 + .02, .1), (R0 * .8, .24), (R0 * .4, .34), (.02, .36)], "gris", "y", 24, tapas=False)
    o.torno((c, .1, 0), [(.02, -.06), (R0 + .02, -.06)], "grafito", "y", 24, tapas=False)
    sol_plano(o, (c, .47, 0), -X, Z, .36, g=.01, borde=False)
    for k in range(6):
        a = math.radians(60 * k + 30)
        o.caja((c + .98 * math.cos(a), .3, .98 * math.sin(a)), (.14, .12, .14), "acero", b=.02)
    for z in (-.5, .5):
        o.caja((-.16, .16, z), (.5, .16, .2), "acero", b=.02)
    o.cil((0, .06, 0), .08, 1.5, "acero", "z", 8)
    o.copias["porton"] = [(mat(None, (HX + R0 + .12, HY0 + .02, HZ)), igual)]


def helices(o):
    for j, (n, y, R, g) in enumerate((("A", -20.7, .98, 1), ("B", -21.3, .86, -1))):
        o.en(f"helice{n}", f"helice_{n}")
        o.torno((0, 0, 0), [(.3, .3), (.28, -.28)] if j == 0 else [(.28, .28), (.2, -.2), (.03, -.75)], "bronce", "y", 12)
        for k in range(7 - 2 * j):
            o.mover(mat(rot("y", 360 / (7 - 2 * j) * k)))
            q = [(-.08 * g, .14, .22), (.1 * g, -.14, .22), (.3 * g, -.16, R * .7), (.42 * g, -.04, R), (.24 * g, .12, R * .96), (.02 * g, .16, R * .6)]
            o.malla(q, [tuple(range(6)), tuple(range(6))[::-1]], "bronce")
            o.volver()
        o.copias[f"helice{n}"] = [(mat(None, (0, y, CZ)), igual)]


def construir():
    o = Obra()
    casco(o); lomo(o); porton(o); helices(o)
    seiran(o)
    o.copias["seiran"] = [(mat(np.eye(3) * ES, (HX, YP, zd(YP) + .28)), lambda h, n=n: f"vuelo_{n}") for n in SALEN]
    o.libres = {"seiran"}
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
DISPAROS = tuple((c, f"muzzle_sale_{n}") for n, c in SALEN.items())
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (VX, .7, HZ + 2.68)), "porton": ("hull", (HX + R0 + .12, HY0 + .02, HZ)), "helice_A": ("hull", (0, -20.7, CZ)), "helice_B": ("hull", (0, -21.3, CZ))}
    for n in SALEN:
        H[f"vuelo_{n}"] = ("hull", (HX, YP, zd(YP) + .28)); H[f"muzzle_sale_{n}"] = ("hull", (HX, YP - 1.1, zd(YP) + .4))
    return H


DENTRO = -(YP - 4.2)                                             # lugar en el hangar, contado desde la catapulta


def afuera(t):
    """Del hangar a la catapulta en TR cuadros. Devuelve (corrimiento, escala)."""
    u = min(1., max(0., t / TR))
    u = u * u * (3 - 2 * u)
    d = DENTRO * (1 - u)
    return (0, d, -(zd(YP) - zd(YP + d)) if YP + d > 7.4 else ZD - zd(YP)), 1.


def vuela(t):
    d = .055 * t * t
    s = max(0., d - (20 - YP))
    k = min(1., s / 8)
    return rot("x", 2 + 11 * k), (0, d, .034 * min(d, 20 - YP) + .26 * s * k + .02 * s), 1. if t < TV - 2 else .02


def pose(a, f):
    p, t, w = pose_nave(a, f, (), (), ["radar"], (), peso=.6)
    g = 360 * {"idle": 3, "move": 6, "attack": 4}[a] * t
    p["helice_A"], p["helice_B"] = (rot("y", g), (0, 0, 0)), (rot("y", -g), (0, 0, 0))
    e = lambda q, i, j: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (q - i) / (j - i))))
    ab = e(f, 1, 11) - e(f, 97, 107) if a == "attack" else 0.
    p["porton"] = (rot("z", -112 * ab), (0, 0, 0))
    for n, c in SALEN.items():
        if a != "attack":
            p[f"vuelo_{n}"] = (I3, (0, 0, 0), 1.) if n == "P" else (I3, (0, DENTRO, ZD - zd(YP)), .02)
        elif c <= f < c + TV:
            p[f"vuelo_{n}"] = vuela(f - c)
        elif n == "P":
            d, s = afuera(f - 72)
            p["vuelo_P"] = (I3, (0, 0, 0), 1.) if f < c else (I3, d, 1. if f >= 70 else .02)
        else:
            d, s = afuera(f - (c - TR))
            p[f"vuelo_{n}"] = (I3, d, 1. if c - TR - 2 <= f < c else .02)
    return p
