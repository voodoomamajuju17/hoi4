"""
Parte el mapa político del mod en territorios jugables y escribe src/mundo/mapa.js.

  git show origin/claude/youthful-carson-7d9r1t:docs/enciclopedia_universal/mapa_2100.json > mapa.json
  python3 partir.py mapa.json ../../src/mundo/mapa.js [vista.png]

Hace falta shapely >= 2.1. Cada país (o grupo de países) se reparte entre las semillas de TERR por cercanía;
los bordes se simplifican juntos para que no queden huecos. Vecinos por tierra: los que comparten borde. Por mar: MAR, a mano.
"""
import json, math, re, sys
import shapely
from shapely.geometry import MultiPolygon, Point, Polygon
from shapely.ops import unary_union

# dueño inicial: [país(es) del mod, [(id, nombre, capital, lon, lat, terreno, gente, industria, combustible)]]
# terreno: 'costa' | 'nieve' | 'ciudad' | 'desierto' | 'selva' | 'estepa' | 'puerto' (elige el mapa de batalla). La primera de cada facción es su capital.
from territorios import EXTRA, FACCION, FORZAR, MAR, NO_TIERRA, TERR


def proy(lon, lat):
    l, p = math.radians(lon), math.radians(lat); p2, p4 = p * p, p ** 4
    x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return x * 100, -y * 100


def leer(d):
    g = Polygon()
    for s in re.findall(r'M[^M]+', d):
        n = [float(x) for x in re.findall(r'-?(?:\d+\.?\d*|\.\d+)', s)]
        x, y = n[0], n[1]; L = [(x, y)]
        for i in range(2, len(n) - 1, 2):
            x += n[i]; y += n[i + 1]; L.append((x, y))
        if len(L) > 3:
            p = Polygon(L).buffer(0)
            if p.area > 0.03: g = g.symmetric_difference(p) if g.contains(p.representative_point()) else g.union(p)
    return g


def partes(g):
    return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']


def main():
    D = json.load(open(sys.argv[1])); P = {k: leer(v['d']) for k, v in D['paises'].items()}; J = leer(D['nacen']['ZJP']['d'])
    for k in P: P[k] = P[k].difference(J.buffer(0.15))
    P['ZJP'] = J
    # sin superposiciones ni rendijas de redondeo
    hecho = Polygon(); base = {}
    for k in sorted(P, key=lambda k: P[k].area):
        base[k] = P[k].buffer(0.12, join_style=2).difference(hecho); hecho = hecho.union(base[k])
    tierra = unary_union(list(P.values())).buffer(0.12, join_style=2)
    T, usados = {}, set()
    for paises, L in TERR:
        g = unary_union([base[k] for k in paises]); usados |= set(paises)
        S = [(t[0], *proy(t[3], t[4])) for t in L]; S += [(i, *proy(*q)) for i, *_ in S for q in EXTRA.get(i, [])]; T.update({t[0]: [] for t in L})
        W = 700; caja = Polygon([(-W, -W), (W, -W), (W, W), (-W, W)]); celda = []
        for i, x, y in S:
            c = caja
            for j, u, v in S:
                if (u, v) == (x, y): continue
                mx, my, dx, dy = (x + u) / 2, (y + v) / 2, u - x, v - y; n = math.hypot(dx, dy); dx /= n; dy /= n
                c = c.intersection(Polygon([(mx - dy * W * 2, my + dx * W * 2), (mx + dy * W * 2, my - dx * W * 2), (mx + dy * W * 2 - dx * W * 3, my - dx * W * 2 - dy * W * 3), (mx - dy * W * 2 - dx * W * 3, my + dx * W * 2 - dy * W * 3)]))
            celda.append((i, c))
        for p in partes(g):
            if p.area < 14 or len(S) == 1:                # isla: entera al más cercano
                c = p.representative_point(); T[min(S, key=lambda s: math.hypot(s[1] - c.x, s[2] - c.y))[0]].append(p)
            else:
                for i, c in celda: T[i] += partes(p.intersection(c))
    falta = set(P) - usados
    if falta: print('sin repartir:', falta)
    T = {k: unary_union(v) for k, v in T.items()}
    # lo que quedó partido por el corte (pedazos sueltos en tierra firme) va con el vecino que más borde comparte
    for k in list(T):
        L = sorted(partes(T[k]), key=lambda p: -p.area); quedan = [L[0]]
        for p in L[1:]:
            o = max(((p.buffer(0.05).intersection(T[j]).area, j) for j in T if j != k), default=(0, None))
            pegado = any(p.buffer(0.05).intersects(q) for q in quedan)
            if not pegado and o[0] > 0.05 and p.area < 40: T[o[1]] = T[o[1]].union(p)
            else: quedan.append(p)
        T[k] = unary_union(quedan)
    for i, lon, lat in FORZAR:
        q = Point(*proy(lon, lat)); j, p = min(((j, p) for j in T for p in partes(T[j])), key=lambda a: a[1].distance(q)); print('muda', j, '->', i, round(p.area, 1))
        T[j] = T[j].difference(p); T[i] = unary_union([T[i].buffer(0.02), p])
    ids = list(T); C = shapely.coverage_simplify([T[k] for k in ids], 0.55); T = dict(zip(ids, C))
    for k in ids:                                         # islitas que no se ven
        L = partes(T[k]); m = max(p.area for p in L); T[k] = MultiPolygon([p for p in L if p.area > min(0.9, m * 0.5) and p.centroid.distance(Point(0, 0)) < 262])
    datos = {t[0]: t for _, L in TERR for t in L}; vec = {k: set() for k in ids}
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            q = T[a].buffer(0.12).intersection(T[b].buffer(0.12))
            if q.area > 0.3 and (a, b) not in NO_TIERRA and (b, a) not in NO_TIERRA: vec[a].add(b); vec[b].add(a)
    mar = {k: set() for k in ids}
    for a, b in MAR:
        assert a in mar and b in mar, (a, b)
        if b in vec[a]: print('ya se tocan por tierra:', a, b); continue
        mar[a].add(b); mar[b].add(a)
    todo = unary_union(list(T.values())); sal = []
    f = lambda v: re.sub(r'\.0$', '', f'{v:.1f}')
    for k in ids:
        _, nombre, cap, lon, lat, ter, ge, ind, com = datos[k]; g = T[k]; d = ''
        for p in sorted(partes(g), key=lambda p: -p.area):
            for r in [p.exterior, *p.interiors]: d += 'M' + ' '.join(f(x) + ' ' + f(y) for x, y in list(r.coords)[:-1]) + 'z'
        G = max(partes(g), key=lambda p: p.area); x, y = proy(lon, lat)
        if not G.buffer(-0.8).contains(Point(x, y)): c = shapely.maximum_inscribed_circle(G, tolerance=0.3).coords[0]; x, y = c
        costa = G.exterior.intersection(todo.boundary.buffer(0.05)).length
        sal.append(dict(id=k, n=nombre, cap=cap, de=FACCION.get(k), t=ter, g=ge, i=ind, c=com, x=round(x, 1), y=round(y, 1), costa=int(costa > 5), v=sorted(vec[k]), m=sorted(mar[k]), d=d))
    solos = [s['id'] for s in sal if not s['v'] and not s['m']]
    if solos: print('SIN VECINOS', solos)
    with open(sys.argv[2], 'w') as o:
        o.write('// Generado por tools/mundo/partir.py: no editar a mano.\n// id · n nombre · cap capital · de dueño inicial · t terreno · g gente, i industria, c combustible · v vecinos por tierra, m por mar · d contorno\n')
        o.write('export const MAPA = [\n' + ''.join('  ' + json.dumps(s, ensure_ascii=False, separators=(',', ':')) + ',\n' for s in sal) + '];\n')
    print(len(sal), 'territorios', len(open(sys.argv[2]).read()) // 1024, 'KB')
    for s in sal: print(f"{s['id']:5}{(s['de'] or '-'):5}{s['n']:28}{T[s['id']].area:7.0f} costa {s['costa']}  tierra {' '.join(s['v'])}  mar {' '.join(s['m'])}")
    if len(sys.argv) > 3: vista(sal, T, sys.argv[3])


def vista(sal, T, ruta):
    from PIL import Image, ImageDraw, ImageFont
    K = 5; im = Image.new('RGB', (536 * K, 250 * K), '#17252c'); g = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
    col = dict(EFE='#3f9a4c', ASC='#d23c36', FCU='#4d69cf', HSN='#17a0b3', NAS='#e2b83a', SHD='#6cc3a2', APF='#dd7f2f', NRE='#9156bd', ZAL='#5b9bf0', ZJP='#b8385a')
    q = lambda c: [((x + 268) * K, (y + 142) * K) for x, y in c]; X = {s['id']: s for s in sal}
    for s in sal:
        for p in partes(T[s['id']]): g.polygon(q(p.exterior.coords), fill=col.get(s['de'], '#7d8c88'), outline='#111')
    for s in sal:
        for o in s['m']: g.line(q([(s['x'], s['y']), (X[o]['x'], X[o]['y'])]), fill='#9fd', width=1)
        for o in s['v']: g.line(q([(s['x'], s['y']), (X[o]['x'], X[o]['y'])]), fill='#fff', width=1)
    for s in sal: g.text(q([(s['x'], s['y'])])[0], s['id'], fill='#fff', stroke_fill='#000', stroke_width=2, font=F, anchor='mm')
    im.save(ruta)


if __name__ == '__main__': main()
