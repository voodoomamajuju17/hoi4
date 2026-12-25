"""Infantería de marina de Nueva Seleucia, la Trirreme: "Tres órdenes de remos. Hoy son toberas, y suben la playa." Aerodeslizador de asalto con casco de galera:
espolón de bronce, los ojos pintados en la proa, tres filas de toberas donde iban los remos y la popa curva por encima de las hélices. La tropa va adentro, cerrada."""
from zsl_estilo import *

ANIMS = FASES
Z0 = 1.9                                                           # piso del casco, arriba del faldón
# contorno del casco: (y, media manga)
L = [(11.2, .0), (9.8, 1.35), (7.6, 2.75), (4.6, 3.75), (.5, 4.15), (-4.0, 4.1), (-7.6, 3.7), (-9.6, 3.0)]
TOR = (0, 1.4, 6.35)
HEL = (1.95, -8.3, 6.1)
FLAG = (0, -4.4, 12.6)


def contorno(k=1., dy=0., n=0):
    P = [(x * k + (.0 if x == 0 else dy), y + (dy if x == 0 else dy * .4)) for y, x in L]; P[-1] = (P[-1][0], L[-1][0] - dy)
    return P


def casco(o):
    o.en("casco", "hull")
    # faldón de dedos: goma inflada, de a uno
    A, B = [V([x, y]) for x, y in contorno(1., .15)], []
    A.append(V([0, L[-1][0] - .35]))
    for a, b in zip(A, A[1:]):
        m = max(1, int(round(np.linalg.norm(b - a) / .95)))
        B += [a + (b - a) * i / m for i in range(m)]
    B.append(A[-1])
    for i, (a, b) in enumerate(zip(B, B[1:])):
        n = V([-(b - a)[1], (b - a)[0]]); n = n / np.linalg.norm(n); n = n if n @ ((a + b) / 2 - V([0, 0])) > 0 or i == len(B) - 2 else -n
        S = [(2.15, .1, .5), (1.75, .42, .47), (1.15, .56, .47), (.55, .4, .46), (.08, .05, .38)]
        for (z0, k0, w0), (z1, k1, w1) in zip(S, S[1:]):
            c, d = (a + b) / 2, (b - a)
            q = [V([*(c + d * (-w0) + n * k0 * .72), z0]), V([*(c + n * k0), z0]), V([*(c + d * w0 + n * k0 * .72), z0]), V([*(c + d * w1 + n * k1 * .72), z1]), V([*(c + n * k1), z1]), V([*(c - d * w1 + n * k1 * .72), z1])]
            nn = np.cross(q[1] - q[0], q[5] - q[0]); g = 1 if nn[0] * n[0] + nn[1] * n[1] > 0 else -1
            o.malla(q, [(0, 1, 4, 5)[::g], (1, 2, 3, 4)[::g]], "goma")
    # casco de galera: tres tracas y la borda
    F = [(1.0, 0., Z0), (1.0, .22, Z0 + .95), (1.0, .42, Z0 + 1.9), (1.0, .3, Z0 + 2.85)]
    pts = lambda j: [V([max(0, x + (F[j][1] if x > 0 else 0)), y + (F[j][1] * 1.4 if x == 0 else 0), F[j][2] + (.55 * max(0, (y - 6.5) / 4.7) ** 1.5 + .75 * max(0, (-5.5 - y) / 4) ** 1.6) * j / 3]) for y, x in L]
    G = [pts(j) for j in range(4)]
    H = [[V([p[0], p[1], p[2] if j < 3 else Z0 + 2.5]) for p in G[j]] for j in range(4)]      # la tapa del relleno va plana, por debajo de la cubierta
    o.loft([[V([0, g[0][1], g[0][2]]), *g[1:], V([0, g[-1][1], g[-1][2]])] for g in H], "negro2"); o.caja((1.55, -9.62, 4.85), (3.1, .24, 1.7), "arena2", b=.04)
    for j, m in enumerate((("arena2",) * 7, ("arena", "arena", "violeta", "arena", "arena", "violeta", "arena"), ("arena",) * 7)):
        for i in range(7):
            o.chapa([G[j][i + 1], G[j][i], G[j + 1][i], G[j + 1][i + 1]], m[i], e=.12, ch=.03, junta=.02)
    for j, r in ((1, .09), (2, .09), (3, .15)):
        o.tubo([p + V([.1 if p[0] > 0 else 0, .12 if p[0] == 0 else 0, 0]) for p in G[j]], r, "bronce", 6)
    # las tres filas de toberas: cada una con su aleta
    for j in range(3):
        for i in range(8):
            y = 3.4 - 1.12 * i - .28 * j
            k = next(n for n in range(7) if L[n + 1][0] <= y <= L[n][0]); u = (L[k][0] - y) / (L[k][0] - L[k + 1][0])
            a, b = G[j][k] + (G[j][k + 1] - G[j][k]) * u, G[j + 1][k] + (G[j + 1][k + 1] - G[j + 1][k]) * u; c = (a + b) / 2; n = unir(np.cross(G[j][k] - G[j][k + 1], b - a)); n = n if n[0] > 0 else -n
            t = unir(np.cross(Z, n)); up = np.cross(n, t); R = np.column_stack([n, t, up])
            o.mover(mat(R, c + n * .14)); o.caja((.02, 0, 0), (.1, .74, .42), "negro2", b=.02); o.caja((.09, 0, 0), (.04, .56, .26), "hueco"); o.caja((0, 0, 0), (.62, .07, .34), "bronce", b=.01, r=rot("z", 34), t=(.3, -.12, 0)); o.volver()
    # ojo de proa
    a, b, c, d = G[1][2], G[1][1], G[2][1], G[2][2]; m = (a + b + c + d) / 4; n = unir(np.cross(b - a, d - a)); n = n if n[0] > 0 else -n; u = unir(b - a); q = plano_q(m + n * .125, u, np.cross(n, u), .01)
    al = lambda k, h: [(k * math.cos(t), h * math.sin(t) * (1 - .25 * math.cos(t))) for t in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
    poli(o, q, al(1.18, .56), "negro_m"); poli(o, q, al(1.04, .45), "blanco_p", .02); disco(o, q, .41, "esmalte_p", .04, 18); disco(o, q, .2, "negro", .06, 14); disco(o, q, .07, "blanco_p", .08, 8, (.09, .1))
    poli(o, q, [(-1.25, .5), (-.4, .92), (.7, .8), (1.3, .4), (.65, .66), (-.35, .76)], "oro_p", .02)
    # cubierta y casamata de la tropa
    top = G[3]
    for i in range(1, 7):
        o.chapa([V([.02, top[i][1], top[i][2] + .02]), V([.02, top[i + 1][1], top[i + 1][2] + .02]), top[i + 1] + V([-.16, 0, .02]), top[i] + V([-.16, 0, .02])], "arena2" if i % 2 else "arena", e=.08, ch=.02)
    o.chapa([V([.02, top[0][1] - .3, top[0][2] + .02]), V([.02, top[1][1], top[1][2] + .02]), top[1] + V([-.16, 0, .02])], "arena", e=.08, ch=.02)
    CS = [(6.4, ((1.0, 4.6), (1.1, 4.75), (1.0, 4.95), (.85, 5.1), (.7, 5.15))), (4.6, ((1.7, 4.4), (1.95, 4.8), (1.75, 5.5), (1.45, 5.9), (1.2, 6.0))), (-3.0, ((2.0, 4.4), (2.3, 4.8), (2.1, 5.6), (1.75, 6.1), (1.45, 6.2))), (-5.6, ((1.9, 4.4), (2.15, 4.8), (1.95, 5.3), (1.6, 5.7), (1.3, 5.8)))]
    carroceria(o, CS, ["arena2", "arena", "arena2", "arena"], "arena")
    w = Pared((2.16, 0, 4.8), (1.96, 0, 5.55))
    for y in (3.2, 1.6, 0, -1.6):
        w.placa(o, y, .5, .9, .5, "arena2", e=.1, corte=.1); o.caja(tuple(w(y, .5, .12)), (.08, .6, .14), "hueco"); o.cil(tuple(w(y, .5, .3)), .055, .5, "tubo", "x", 6)
    baranda(o, [top[i] + V([-.15, 0, 0]) for i in range(2, 7)], "bronce", h=.75, paso=2.1, r=.035)
    # popa: pilones, toberas de las hélices, timones y la curva del aplustre
    x, y, z = HEL
    o.torno((x, y, z), [(1.75, -.7), (1.95, -.65), (2.0, .3), (1.9, .75), (1.72, .8), (1.66, .5), (1.66, -.6)], "arena", "y", 24, cerrado=True, tapas=False); o.torno((x, y, z), [(2.0, .32), (2.08, .4), (2.02, .66), (1.92, .78)], "bronce", "y", 24, tapas=False); o.torno((x, y, z), [(1.98, -.35), (2.03, -.3), (2.03, 0), (1.99, .05)], "violeta", "y", 24, tapas=False)
    o.torno((x, y, z), [(.06, 1.25), (.3, 1.0), (.42, .4), (.42, -.7), (.2, -1.1)], "acero", "y", 12)
    for g in (90, 210, 330):
        o.caja((0, 0, 1.05), (.16, .5, 1.5), "acero", r=rot("y", g), t=(x, y - .35, z), b=.03)
    o.caja((x, y, z - 2.0), (1.6, 1.3, .8), "arena2", b=.1)
    for d in (-.75, 0, .75):
        o.caja((x + d, y - 1.75, z), (.09, 1.2, 2.9), "arena2", b=.03)
    for zz in (-1.45, 1.45):
        o.caja((x, y - 1.45, z + zz), (1.9, .5, .1), "acero", b=.02)
    # aplustre: cinco costillas que se abren hacia adelante
    for k in range(3):
        d = .16 + .42 * k; P = [V([d * .4, -9.8, 5.0]), V([d * .5, -10.9 + .1 * k, 7.0]), V([d * .8, -10.7 + .3 * k, 9.3]), V([d, -9.7 + .4 * k, 10.7 - .1 * k]), V([d * 1.25, -8.6 + .1 * k, 11.3 - .3 * k]), V([d * 1.5, -7.6 - .45 * k, 10.9 - .5 * k])]
        T = [P[0]] + [(P[i] * (1 - u) + P[i + 1] * u) for i in range(5) for u in (.5, 1)]
        o.tubo(P, .17 - .03 * k, "bronce" if k != 1 else "arena", 7)
        o.torno(tuple(P[-1]), [(.0, -.24), (.2, -.12), (.24, .02), (.16, .18), (.0, .26)], "bronce", "x", 9)


def medio(o):
    o.en("medio", "hull")
    # espolón de tres filos y roda
    for z, l in ((2.35, 1.55), (2.75, 1.9), (3.15, 1.55)):
        o.loft([[V([x * k, y, z + e * k]) for x, e in ((.62, 0), (0, .15), (-.62, 0), (0, -.15), (.62, 0))] for y, k in ((10.2, 1.5), (11.3, 1.2), (11.4 + l, .16))], "bronce")
    o.loft([[V([x * k, y, 2.75 + e * k]) for x, e in ((.3, .6), (-.3, .6), (-.3, -.6), (.3, -.6), (.3, .6))] for y, k in ((10.2, 1.5), (11.4, 1.0), (12.6, .4))], "hierro")
    R = [(11.4, 3.6), (11.75, 4.9), (11.5, 6.2), (10.8, 7.1), (10.0, 7.2), (9.7, 6.7), (10.0, 6.35)]; o.tubo([(0, *q) for q in R], .24, "bronce", 8); o.caja((0, 11.35, 4.7), (.5, .5, 1.8), "arena2", b=.08)
    o.cil((0, TOR[1], TOR[2] - .1), 1.75, .3, "bronce", "z", 22, b=.04)
    a = V([0, -1.7, 6.33]); sello(o, a, -X, -Y, 1.9, 1.9, .75)
    for y, m in ((-3.7, "arena2"),):
        placa(o, (0, y, 6.2), X, Y, 1.9, 1.1, m, e=.14, corte=.2); o.caja((0, y, 6.42), (.8, .12, .12), "acero")
    S = [(2.15, .5, .25), (1.75, .6, .55), (1.15, .62, .7), (.55, .58, .55), (.08, .45, .15)]
    o.loft([[V([x * w, y, z]) for x, y in ((1, 10.5), (.9, 11.2 + d * .6), (0, 11.4 + d), (-.9, 11.2 + d * .6), (-1, 10.5), (1, 10.5))] for z, w, d in S[::-1]], "goma")
    # mástil del radar
    o.loft([[V([x * k, -4.7 + y * k, z]) for x, y in ((.7, .5), (-.7, .5), (-.7, -.5), (.7, -.5), (.7, .5))] for z, k in ((5.7, 1.1), (8.4, .6))], "arena2"); o.caja((0, -4.6, 8.55), (2.4, .7, .24), "arena", b=.05)
    for s in (1, -1):
        o.cil((s * 1.0, -4.45, 8.85), .22, .4, "arena2", "z", 10, b=.05); o.cil((s * 1.0, -4.2, 8.88), .12, .1, "lente", "y", 8); antena(o, s * .55, -4.8, 8.6, 3.0, "acero", "bronce")
    placa(o, (0, -9.7, 3.9), X, Z, 4.2, 2.2, "arena2", e=.14, corte=.25)


def torre(o):
    o.en("torre", "torre")
    E = [(2.3, .7, .9, .55, .2, .7, 1.0), (1.0, 1.35, 1.6, 1.05, .2, .75, 1.5), (-.9, 1.4, 1.65, 1.1, .2, .75, 1.55), (-2.1, .9, 1.05, .75, .3, .75, 1.25)]
    coraza(o, E, "negro2", ("arena", "violeta", "arena2"), ("arena", "arena2", "arena"))
    o.cil((.55, -.6, 1.62), .42, .16, "acero", "z", 12, b=.04); o.caja((1.75, .1, .95), (.4, 1.5, .5), "arena2", b=.08)
    for k in range(3):
        o.cil((0, 0, 0), .13, .55, "acero", "y", 8, r=rot("z", -36) @ rot("x", 32), t=(1.45, 1.55 - .36 * k, 1.05))
    o.copias["torre"] = [(mat(None, TOR), igual), (mat(None, TOR) @ ESX, igual)]
    o.en("canon", "canon"); o.caja((0, 0, 0), (1.5, 1.0, .85), "bronce", b=.1)
    for x in (-.36, .36):
        canon(o, .4, 0, 5.4, .13, aro="bronce", x=x, n=10)
    o.caja((-.75, .35, .5), (.4, .7, .4), "arena2", b=.05); o.cil((-.75, .72, .52), .12, .06, "lente", "y", 8)
    o.copias["canon"] = [(mat(None, V(TOR) + V([0, 2.2, .72])), igual)]


def helice(o):
    o.en("helice", "helice_D")
    o.cil((0, 0, 0), .4, .5, "bronce", "y", 12, b=.05)
    for g in range(0, 360, 60):
        o.mover(mat(rot("y", g) @ rot("z", 26))); o.loft([[V([w * x, .05 * y, z]) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))] for z, w in ((.3, .16), (.9, .27), (1.6, .2))], "tubo"); o.volver()
    o.copias["helice"] = [(mat(None, V(HEL) + V([0, .25, 0])), igual), (ESX @ mat(None, V(HEL) + V([0, .25, 0])), lambda h: "helice_I")]


def construir():
    o = Obra()
    casco(o); medio(o); torre(o); helice(o); pabellon(o, FLAG, 8.6, 2.8, 1.8, .62)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    return o


ESCAPES = ()
TIROS = (12, 20, 28, 44, 52, 60)
DISPAROS = tuple((c, f"muzzle_{i % 2}") for i, c in enumerate(TIROS))


def huesos():
    q = V(TOR) + V([0, 2.2, .72])
    H = {"hull": (None, (0, 0, 2.2)), "torre": ("hull", TOR), "canon": ("torre", tuple(q)), "bandera": ("hull", FLAG)}
    for i, x in enumerate((-.36, .36)):
        H[f"muzzle_{i}"] = ("canon", tuple(q + V([x, 5.9, 0])))
    for l in "DI":
        H[f"helice_{l}"] = ("hull", (lado(l) * HEL[0], HEL[1] + .25, HEL[2]))
    return H


def pose(a, f):
    t = f / ANIMS[a]; w = 2 * math.pi * t; s = math.sin; p = {}
    # flota: nunca está quieta del todo
    k = {"idle": .5, "move": 1.5, "attack": .7}[a]
    g = max((golpe(f, c, 1.2, 7) for c in TIROS), default=0) if a == "attack" else 0
    p["hull"] = (rot("x", k * (.8 * s(w) + .3 * s(3 * w)) + (.8 if a == "move" else 0) + .5 * g) @ rot("y", k * .9 * s(w + 1.3)) @ rot("z", k * .5 * s(w + .4)), (0, -.1 * g, .1 * k * (s(2 * w) + .4 * s(5 * w))))
    if a == "attack":
        p["torre"] = (rot("z", 24 * suave(f, 0, 9) - 50 * suave(f, 30, 42) + 26 * suave(f, 62, 71)), (0, 0, 0)); p["canon"] = (rot("x", 3 * (suave(f, 0, 9) - suave(f, 62, 71))), (0, -.5 * g, 0))
    else:
        p["torre"] = (rot("z", 18 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["canon"] = (I3, (0, 0, 0))
    n = {"idle": 8, "move": 4, "attack": 9}[a]                         # vueltas enteras de sexto: la hélice tiene seis palas
    for l in "DI":
        p[f"helice_{l}"] = (rot("y", lado(l) * 60 * n * t * (2 if a != "move" else 1)), (0, 0, 0))
    flamear(p, w, 1.2)
    return p
