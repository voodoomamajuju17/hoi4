"""Crucero del Indostán, el Alang: tres barcos que se desguazaron juntos en la misma playa, soldados en uno. La proa y el cañón son de una fragata; el medio, de un portacontenedores, y sigue
cargado: en cuatro de los contenedores, que por afuera son iguales a los otros, hay misiles contra buques. La popa es de un crucero de lujo, con los balcones y la pileta. Las dos costuras se
ven desde lejos: nadie las quiso tapar. Es el crucero ligero y el pesado."""
from zwi_mar import *

N = Casco([(30, .1, .6, 2.9, 1.0, 6.4), (27, 1.4, 2.3, 2.8, 2.7, 5.9), (21, 3.0, 4.0, 2.6, 4.2, 5.2), (13.4, 4.1, 5.0, 2.5, 5.0, 4.8), (12.0, 4.5, 5.5, 2.5, 5.6, 4.8), (11.8, 5.4, 6.2, 2.5, 6.2, 5.5), (-9.0, 5.6, 6.2, 2.5, 6.2, 5.5), (-9.2, 5.2, 5.9, 2.5, 5.9, 5.0), (-22, 4.8, 5.6, 2.5, 5.6, 5.0), (-28.6, 3.6, 4.6, 2.6, 4.5, 5.0)], 2.8, 44, lanza=3.4, tramo=10, suaves=1)
S1, S2 = 11.9, -9.1                                                             # las costuras
GR = Bateria("torre", "torre", "canon", [("A", 0, 21.4, 5.5, 0, 1.0), ("B", 0, -25.0, 7.5, 180, .84)], (0, 1.3, .75), (0, 7.2, .75), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 2.9, 12.9, 6.9, -50, 1.05), ("B", -2.9, 12.9, 6.9, 50, 1.05), ("C", 4.1, -23.4, 7.5, -120, 1.05), ("D", -4.1, -23.4, 7.5, 120, 1.05)], KOR["eje"], KOR["boca"], amp=26)
LC, WC, HC = 5.7, 2.2, 2.3                                                        # contenedor
XC = (-4.7, -2.35, 0., 2.35, 4.7)
YC = (7.6, 1.2, -5.2)                                                             # tres bodegas, a lo largo
Z0 = 5.75
LANZA = {"A": (4, 0, 1, 14), "B": (0, 0, 1, 30), "C": (3, 1, 1, 46), "D": (1, 1, 1, 62)}      # (columna, bodega, piso, cuadro)
GI = 72.                                                                           # cuánto se para el lanzador


def _pie(n):
    c, b, p, _ = LANZA[n]; return V([XC[c], YC[b] - LC / 2 + .35, Z0 + p * HC + .35])


_boca = lambda n: _pie(n) + rot("x", GI) @ V([0, 2.6, .75])
SAL = Salva([(n, tuple(_boca(n)), GI, 0, c, None, None, 0) for n, (_, _, _, c) in LANZA.items()], rumbo_final=10., vuelo=40, v0=.6, v1=3.2, giro=(10, 28))
RAD = (0, 14.4, 15.4)
FLAG = (0, -28.2, 5.0)


def casco(o):
    modelar(o, N)
    # cada tercio, con la pintura que traía
    chapas(o, N, 21.6, S1 + .3, 1.06, 1.74, 5, ("arena",) * 7 + ("rosa2", "remiendo", "hollin"), .07, 2.4); chapas(o, N, 20.0, S1 + .3, .3, .94, 3, ("casco2", "casco") * 3 + ("hollin", "hollin", "casco"), .12)
    chapas(o, N, S1 - .3, S2 + .3, 1.04, 1.76, 6, ("violeta",) * 8 + ("casco2", "hollin", "arena"), .1, 3.2, liso=((6.0, -4.0),)); chapas(o, N, S1 - .3, S2 + .3, .24, .96, 8, ("violeta",) * 5 + ("casco2", "hollin", "remiendo"), .1, 3.2); chapas(o, N, S2 - .3, -28.2, .86, 1.74, 7, ("arena_c",) * 8 + ("arena", "hollin", "remiendo"), .08, 2.8); chapas(o, N, S2 - .3, -28.2, .24, .8, 7, ("casco2", "casco") * 3 + ("hollin", "remiendo", "casco"), .08, 2.8)
    for y, k in ((S1, .16), (S2, .16)):                                             # las costuras: cordón de soldadura, y grapas de vía de tren
        o.tubo([N.lado(y, u) + V([.06, 0, 0]) for u in (.02, .5, 1.0, 1.5, 2.0)], k, "acero", 6)
        for u in (.28, .62, .96, 1.32, 1.7):
            p, n, a, b = N.marco(y, u); F = Cara(o, p + n * .12, Y, Z); F.caja(0, 0, 2.6, .3, .14, "acero", 0, .03); F.bul([(-1.0, 0), (-.6, 0), (.6, 0), (1.0, 0)], .16, .07)
    ancla(o, N, 25.6, .85); insignia(o, N, 25.4, 1.42, 0.58); borda(o, N, 28.6, 14.0, 2.0); borda(o, N, -10.0, -28.0, 2.2)


def cajon(o, c, m, abierto=False, dibujo=None, puertas=True):
    """Contenedor de 40 pies de chapa acanalada. Origen en el centro del piso."""
    x, y, z = c; a, l, h = WC / 2, LC / 2, HC; e = .06
    o.caja((x, y, z + h / 2 - (.0 if not abierto else .0)), (WC - .16, LC - .12, h - .14), m) if not abierto else [o.caja((x + s * (a - .1), y, z + h / 2), (.12, LC - .1, h - .1), m) for s in (1, -1)] + [o.caja((x, y, z + .1), (WC - .1, LC - .1, .12), "hollin"), o.caja((x, y - l + .1, z + h / 2), (WC - .1, .1, h - .1), m), o.caja((x, y + l - .1, z + h / 2), (WC - .1, .1, h - .1), m)]
    for i in (1, -1):
        for j in (1, -1):
            o.caja((x + i * (a - .07), y + j * (l - .07), z + h / 2), (.16, .16, h), m, b=.02)
        for k in (.07, h - .07):
            o.caja((x + i * (a - .07), y, z + k), (.16, LC, .14), m); o.caja((x, y + i * (l - .07), z + k), (WC, .16, .14), m)


def costillas_c(o, F, w, h, m, n):
    for i in range(n):
        F.caja((i + .5) / n * w - w / 2, 0, w / n * .46, h, .06, m)


def carga(o):
    """Las tres bodegas: dos y tres pisos de contenedores. Los que tiran tienen el techo abierto."""
    o.en("puente", "hull"); rd = random.Random(12); T = ("arena", "violeta", "amarillo", "escama", "arena_o", "arena_c", "rosa2", "naranja2", "violeta", "escama"); L = {(c, b, p): n for n, (c, b, p, _) in LANZA.items()}; ALT = ((2, 2, 1, 2, 2), (2, 2, 3, 2, 2), (3, 3, 3, 3, 2)); ant = None
    o.caja((0, 1.2, 5.6), (11.9, 19.6, .3), "arena_o", b=.05)
    for b, yb in enumerate(YC):
        for c, xc in enumerate(XC):
            for p in range(ALT[b][c]):
                m = rd.choice([t for t in T if t != ant]); ant = m; ab = (c, b, p) in L; cajon(o, (xc, yb, Z0 + p * HC), m, ab)
                for s in (1, -1):                                                    # costados a la vista
                    v = c + s
                    if not (0 <= v < 5) or ALT[b][v] <= p:
                        F = Cara(o, (xc + s * (WC / 2 - .08), yb, Z0 + p * HC + HC / 2), Y * s, Z); costillas_c(o, F, LC - .4, HC - .3, m, 11)
                for s in (1, -1):                                                    # puertas y testeros
                    if (s > 0 and b == 0) or (s < 0 and b == 2) or ALT[b - s][c] <= p:
                        F = Cara(o, (xc, yb + s * (LC / 2 - .06), Z0 + p * HC + HC / 2), -X * s, Z)
                        if (b + c + p) % 3 == 0 and not ab: [F.caja(u, 0, .07, HC - .4, .1, "acero") for u in (-.62, -.24, .24, .62)]
                        else: [F.caja(u, 0, .07, HC - .4, .1, "acero") for u in (-.62, -.24, .24, .62)]
                if p == ALT[b][c] - 1 and not ab:
                    F = Cara(o, (xc, yb, Z0 + (p + 1) * HC - .1), X, Y); costillas_c(o, Cara(o, F.c, Y, -X), LC - .3, WC - .3, m, 9)
    for yb in (YC[0] + 3.2, (YC[0] + YC[1]) / 2, (YC[1] + YC[2]) / 2, YC[2] - 3.2):       # guías de celda
        for x in (-5.95, 5.95):
            o.caja((x, yb, Z0 + 2.4), (.18, .5, 4.9), "acero", b=.03)
        for x0, x1 in ((-5.95, -3.5), (-3.5, -1.2), (1.2, 3.5), (3.5, 5.95)):
            o.tubo([(x0, yb, Z0 + .3), (x1, yb, Z0 + 2.2)], .05, "acero", 4)


def grua(o):
    """El pórtico que trajo el portacontenedores: corre por la borda y sirve para recargar en alta mar."""
    o.en("puente", "hull"); y, H = -1.9, 14.4
    for s in (1, -1):
        for d in (-1.1, 1.1):
            o.caja((s * 6.05, y + d, (5.6 + H) / 2), (.36, .36, H - 5.6), "amarillo", b=.04)
        o.tubo([(s * 6.05, y - 1.1, 6.2), (s * 6.05, y + 1.1, 9.8), (s * 6.05, y - 1.1, 13.4)], .09, "amarillo", 4); o.caja((s * 6.05, y, 5.75), (.6, 3.0, .4), "hollin", b=.05); peligro(o, (s * 6.24, y, 6.3), Y * s, Z, 2.6, .34)
    for d in (-1.1, 1.1):
        o.caja((0, y + d, H), (13.4, .4, .7), "amarillo", b=.05)
    o.caja((2.6, y, H + .1), (1.6, 2.6, .8), "arena_o", b=.08); o.caja((2.6, y, H - .9), (1.3, 1.2, 1.0), "arena_o", b=.06); o.caja((2.6, y + .62, H - .85), (1.0, .03, .6), "vidrio"); [o.tubo([(2.6 + dx, y + dy, H - .3), (2.6 + dx * .8, y + dy, H - 2.5)], .03, "grafito", 3) for dx in (-.9, .9) for dy in (-.4, .4)]; o.caja((2.6, y, H - 2.6), (1.9, 1.5, .22), "amarillo", b=.03)


def proa(o):
    """Lo que vino de la fragata: barbeta, puente facetado y el mástil con sus caras planas."""
    o.en("puente", "hull"); o.cil((0, 21.4, 5.35), 1.75, .6, "arena_o", "z", 24)
    a = palacio(o, sim([(2.2, 18.2), (3.7, 16.6), (4.0, 12.4), (3.6, 12.1)]), 4.8, 6.9, .08, arcos=1.3); b = Bloque(o, sim([(1.8, 17.2), (3.0, 15.9), (3.0, 12.9), (2.4, 12.4)]), 6.9, 9.2, [.1, .14, .16, .1, .16, .14, .1, .24], "arena", "arena_c"); ventanal(b, (0, 1, 5, 6, 7), .72, .5); [F.placa(0, -.45, 1.9, .9, "arena_o", .06, .1) for F in (de_pared(o, b, 1), de_pared(o, b, 5))]; F = de_pared(o, b, 7); rueda_p(o, F.q(0, -.5, .03), .46); chajja(b, .3)
    c = Bloque(o, sim([(1.1, 16.0), (1.8, 15.3), (1.8, 13.7), (1.2, 13.0)]), 9.2, 13.0, [.12, .12, .2, .2, .2, .12, .12, .2], "arena", "arena_c"); [c.radar(i, .45, .62) for i in (0, 2, 4, 6)]; cornisa(c, .06, "arena_c"); o.caja((0, RAD[1], 14.2), (.9, .9, 2.4), "arena_o", b=.05); o.cil((0, RAD[1], 15.3), .55, .24, "grafito", "z", 14); [palo(o, s * .9, 13.4, 13.0, 3.4, .05) for s in (1, -1)]
    [farola(o, (s * 2.2, 16.0, 9.5), .28) for s in (1, -1)]; o.mover(mat(None, (0, 24.9, N.cubierta(24.4) + .0))); revolver(o, .8); o.volver()


def popa(o):
    """Lo que vino del crucero de lujo: cuatro pisos de balcones, la chimenea en cuña y la pileta."""
    o.en("puente", "hull"); zc = 5.0
    a = palacio(o, sim([(4.6, -10.0), (5.1, -10.5), (5.1, -20.8), (4.2, -21.6)]), zc, 7.4, .0, arcos=1.3, alero=.3, paredes=(3,)); b = palacio(o, sim([(4.3, -10.0), (4.8, -10.5), (4.8, -19.0), (4.0, -19.8)]), 7.4, 9.7, .0, alero=.3, paredes=(3,), arcos=1.3); c = palacio(o, sim([(3.9, -10.0), (4.4, -10.5), (4.4, -17.2), (3.6, -18.0)]), 9.7, 11.8, .0, alero=.3, paredes=(3,), arcos=1.3)
    d = palacio(o, sim([(3.0, -9.6), (4.9, -10.8), (4.9, -13.4), (3.2, -14.0)]), 11.8, 13.4, -.02, alero=.3, paredes=(3, 4, 2)); ventanal(d, (0, 1, 5, 6, 7), .56, .66)
    for k, (x, z, y0, n) in enumerate(((5.1, 6.15, -11.9, 5), (4.8, 8.5, -11.8, 4), (4.4, 10.7, -11.7, 3))):   # los balcones de los camarotes: ahora, troneras
        for s in (1, -1):
            F = Cara(o, (s * x, y0, z), Y * s, Z)
            for i in range(n):
                jharokha(F, s * -1.9 * i, 0, 1.42, 1.5, .55, rejas=(i + k) % 2 == 0, m=("arena", "rosa2")[(i + k) % 2])
    # chimenea y quioscos
    q = Bloque(o, sim([(.9, -14.3), (1.5, -14.9), (1.5, -17.0), (.8, -17.6)]), 11.8, 15.4, [.0, .0, .02, .3, .02, .0, .0, -.1], "escama", "hollin"); cornisa(q, .07, "arena_c")
    for i in range(q.n):
        F = de_pared(o, q, i); w = q.ancho(i)
        if w > 1.6: rueda_p(o, F.q(0, .3, .03), .8); F.franja(0, 1.35, w * .98, .16, "cal_p", .01)
    [o.cil((0, -15.4 - .9 * k, 15.5), .3, .7, "hollin", "z", 10) for k in range(2)]; [chhatri(o, (s * 3.6, -12.1, 13.4), .8, 1.3, radar=s > 0) for s in (1, -1)]
    # pileta de popa y el pañol
    e = palacio(o, sim([(3.6, -21.4), (4.3, -21.9), (4.0, -27.0), (3.4, -27.5)]), zc, 7.35, .0, arcos=1.3, alero=.24); o.cil((0, -25.0, 7.4), 1.5, .26, "arena_o", "z", 22); F = Cara(o, (0, -20.4, 7.42), X, Y); F.placa(0, 0, 5.4, 1.7, "arena_c", .16, .3); F.placa(0, 0, 4.8, 1.2, "estanque", .02, .25, .15)
    [o.cil((s * 2.2, -19.7, 7.9), .05, 1.0, "acero", "z", 5) for s in (1, -1)]
    for s in (1, -1):                                                                  # botes salvavidas anaranjados
        for y in (-22.8, -25.6):
            o.loft([[V([s * 4.95 + w * math.cos(t), yy, 6.1 + h * math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 9)[:-1]] for yy, w, h in ((y + 1.15, .12, .12), (y + .8, .42, .42), (y - .7, .46, .46), (y - 1.1, .2, .22))], "naranja2"); [o.tubo([(s * 4.3, y + d, 5.4), (s * 4.7, y + d, 7.0), (s * 5.0, y + d, 6.8)], .06, "grafito", 4) for d in (.6, -.6)]
    F = Cara(o, (0, -28.7, 3.9), X, Z); hindi(o, F.q(0, 0, .06), "alang", 1.2, "cal_p", "rubia_p"); asta(o, FLAG, 3.0); bitas(o, N, (27.0, 24.0, -27.6), .5)
    nombre(o, N, 1.4, 1.38, "alang", 1.75, g=.2); nombre(o, N, -20.0, 1.38, "26", 1.1, "rubia_p", "azafran_p", g=.16)


def lanzador(o):
    """Cuna de dos tubos que se para adentro del contenedor. Origen en la bisagra, tubos hacia +Y."""
    o.en("lanza", "lanza")
    for s in (1, -1):
        o.torno((s * .48, 0, .75), [(.4, -.1), (.42, 0), (.42, 4.7), (.46, 4.72), (.46, 4.95), (.34, 4.95), (.34, 4.6), (.01, 4.58)], "arena_o", "y", 12, tapas=False); o.cil((s * .48, -.1, .75), .4, .06, "hollin", "y", 12); [o.torno((s * .48, y, .75), [(.42, -.08), (.47, -.06), (.47, .06), (.42, .08)], "bronce", "y", 12, tapas=False) for y in (.8, 2.4, 4.0)]
    o.caja((0, 2.3, .28), (1.5, 4.6, .16), "acero", b=.03); [o.caja((0, y, .5), (1.7, .18, .5), "amarillo", b=.03) for y in (.6, 2.3, 4.0)]


def construir():
    o = Obra(); casco(o); carga(o); grua(o); proa(o); popa(o); lanzador(o); torre_i(o, 2, 5.6, .16, 1.55); kortik(o); radar_v(o, w=2.8, h=1.3); bandera_mar(o, 2.6, 1.6); misil(o, 4.2, .32); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["radar"] = [(mat(None, RAD), igual)]; o.copias["bandera"] = [(mat(None, V(FLAG) + Z * 3.0), igual)]; o.copias["lanza"] = [(mat(None, _pie(n)), suf(n)) for n in LANZA]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple(sorted(repetir(GR.disparos(4, 15)) + SAL.disparos()))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, FLAG[1], FLAG[2] + 3.0)), "radar": ("hull", RAD)}
    for n in LANZA:
        H[f"lanza_{n}"] = ("hull", tuple(_pie(n)))
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(4, 15), ["radar"], ["bandera"], peso=.5); SAL.pose(p, a, f)
    for n, (_, _, _, c) in LANZA.items():
        k = (suave(f, c - 13, c - 2) - suave(f, c + 14, c + 30)) if a == "attack" else 0.; p[f"lanza_{n}"] = (rot("x", GI * k), (0, 0, 0))
    return p
