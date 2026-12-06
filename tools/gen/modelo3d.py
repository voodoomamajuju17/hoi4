"""Arreglos de los modelos 3D propios al armar el mod (2026-11-13).

Del error.log y las capturas del usuario (1.19.5): "Mesh "NRE_tanque_medio_mesh" has too many joints!
( 100 / 50 )", la infantería que "flashea", todo muy oscuro y tamaños fuera de escala. Acá:

- huesos: el juego no anima mallas con más de 50 huesos. Se juntan con su padre los huesos hoja que
  menos se apartan de él en las animaciones (ruedas, pernos, antenas) hasta quedar en 50; los vértices
  pasan al padre y el hueso sale también de las animaciones de la misma carpeta.
- animaciones: los cuaterniones de un hueso que cambian de signo entre un cuadro y el siguiente
  (q y -q son el mismo giro, pero al interpolar dan una vuelta entera de golpe) quedan del mismo signo.
- sombreado: las texturas siguen la convención de PdxMeshAdvanced (normal en RRxG, especular en G,
  metal en B, brillo en A), como la infantería del juego. Con PdxMeshStandard la normal sale invertida y
  el modelo se ve negro; se pasa a PdxMeshAdvanced.
- tamaño: medida mayor de la malla (alto, largo o envergadura según el tipo) para la escala.
"""

from __future__ import annotations

import math
import re

from . import pdxbin

MAX_HUESOS = 50
SHADERS = {b"PdxMeshStandard\0": b"PdxMeshAdvanced\0", b"PdxMeshStandard": b"PdxMeshAdvanced"}


# -- álgebra mínima (sin numpy: el armado corre en la máquina del usuario) ---------------------

def _inv(m):
    """Inversa de una afín 3x4 dada como 4 columnas de 3 (como guarda el .mesh la inversa de bind)."""
    (a, d, g), (b, e, h), (c, f, i), t = m[0:3], m[3:6], m[6:9], m[9:12]
    det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
    if abs(det) < 1e-12:
        return None
    r = [[(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det],
         [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det],
         [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det]]
    tt = [-sum(r[k][j] * t[j] for j in range(3)) for k in range(3)]
    return [r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]] + tt


def _mul(a, b):
    """a * b para afines en columnas."""
    def col(m, j):
        return m[3 * j:3 * j + 3]
    ra = [[a[3 * j + k] for j in range(3)] for k in range(3)]   # filas de a
    out = []
    for j in range(3):
        c = col(b, j)
        out += [sum(ra[k][x] * c[x] for x in range(3)) for k in range(3)]
    t = b[9:12]
    out += [sum(ra[k][x] * t[x] for x in range(3)) + a[9 + k] for k in range(3)]
    return out


def _quat(m):
    """Cuaternión (x, y, z, w) de la parte de giro (normalizada) de una afín en columnas."""
    cols = [m[0:3], m[3:6], m[6:9]]
    esc = [math.sqrt(sum(v * v for v in c)) or 1.0 for c in cols]
    r = [[cols[j][k] / esc[j] for j in range(3)] for k in range(3)]
    tr = r[0][0] + r[1][1] + r[2][2]
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        return ((r[2][1] - r[1][2]) / s, (r[0][2] - r[2][0]) / s, (r[1][0] - r[0][1]) / s, 0.25 * s), esc
    if r[0][0] > r[1][1] and r[0][0] > r[2][2]:
        s = math.sqrt(1.0 + r[0][0] - r[1][1] - r[2][2]) * 2
        return (0.25 * s, (r[0][1] + r[1][0]) / s, (r[0][2] + r[2][0]) / s, (r[2][1] - r[1][2]) / s), esc
    if r[1][1] > r[2][2]:
        s = math.sqrt(1.0 + r[1][1] - r[0][0] - r[2][2]) * 2
        return ((r[0][1] + r[1][0]) / s, 0.25 * s, (r[1][2] + r[2][1]) / s, (r[0][2] - r[2][0]) / s), esc
    s = math.sqrt(1.0 + r[2][2] - r[0][0] - r[1][1]) * 2
    return ((r[0][2] + r[2][0]) / s, (r[1][2] + r[2][1]) / s, 0.25 * s, (r[1][0] - r[0][1]) / s), esc


def _angulo(q1, q2) -> float:
    d = abs(sum(a * b for a, b in zip(q1, q2)))
    n = math.sqrt(sum(a * a for a in q1) * sum(b * b for b in q2)) or 1.0
    return 2 * math.acos(min(1.0, d / n))


# -- animaciones -----------------------------------------------------------------------------

def _sa(junta: pdxbin.Nodo) -> str:
    v = junta.get("sa", [b""])
    return v[0].rstrip(b"\0").decode("latin-1") if v else ""


class Anim:
    def __init__(self, datos: bytes):
        self.raiz = pdxbin.leer(datos)
        self.info = next(n for n in self.raiz.todos() if n.nombre == "info")
        self.muestras = next((n for n in self.raiz.todos() if n.nombre == "samples"), None)
        self.cuadros = int(self.info.get("sa", [0])[0])

    def juntas(self):
        return self.info.hijos

    def pistas(self):
        """{nombre: {"t": [(x,y,z) por cuadro], "q": ..., "s": ...}} con los valores fijos si no hay pista."""
        out = {j.nombre: {} for j in self.juntas()}
        datos = {k: (self.muestras.get(k, []) if self.muestras else []) for k in "tqs"}
        ancho = {"t": 3, "q": 4, "s": 1}
        for canal in "tqs":
            con = [j for j in self.juntas() if canal in _sa(j)]
            n, w = len(con), ancho[canal]
            for k, j in enumerate(con):
                out[j.nombre][canal] = [tuple(datos[canal][(f * n + k) * w:(f * n + k) * w + w])
                                        for f in range(self.cuadros)]
            for j in self.juntas():
                if canal not in out[j.nombre]:
                    out[j.nombre][canal] = [tuple(j.get(canal, [0, 0, 0, 1][:w] if canal != "s" else [1]))]
        return out

    def arreglar_signos(self) -> int:
        """Mismo signo de cuaternión entre cuadros seguidos de cada hueso. Devuelve cuántos cambió."""
        if not self.muestras or "q" not in self.muestras.props:
            return 0
        q = list(self.muestras.get("q"))
        con = [j for j in self.juntas() if "q" in _sa(j)]
        n, cambios = len(con), 0
        for k in range(n):
            for f in range(1, self.cuadros):
                a, b = (f - 1) * n + k, f * n + k
                if sum(q[a * 4 + i] * q[b * 4 + i] for i in range(4)) < 0:
                    for i in range(4):
                        q[b * 4 + i] = -q[b * 4 + i]
                    cambios += 1
        self.muestras.put("q", q)
        return cambios

    def quitar(self, nombres: set[str]) -> None:
        if not nombres:
            return
        ancho = {"t": 3, "q": 4, "s": 1}
        if self.muestras:
            for canal in "tqs":
                if canal not in self.muestras.props:
                    continue
                con = [j for j in self.juntas() if canal in _sa(j)]
                n, w = len(con), ancho[canal]
                quedan = [k for k, j in enumerate(con) if j.nombre not in nombres]
                v = self.muestras.get(canal)
                nuevo = []
                for f in range(self.cuadros):
                    for k in quedan:
                        nuevo += v[(f * n + k) * w:(f * n + k) * w + w]
                self.muestras.put(canal, nuevo)
        self.info.hijos = [j for j in self.juntas() if j.nombre not in nombres]
        if "j" in self.info.props:
            self.info.put("j", [len(self.info.hijos)], "i")

    def bytes(self) -> bytes:
        return pdxbin.escribir(self.raiz)


FAMILIA = 6     # desde cuántas piezas iguales se toma como familia (orugas, ruedas)


def familia(nombre: str) -> str:
    """'shoeR12', 'shoeL3' -> 'shoe'; 'LRoll_2' -> 'roll'; 'track40' -> 'track'."""
    s = re.sub(r"[\d_.]+$", "", nombre)
    s = re.sub(r"(?<=[a-z])[LR]$", "", s)
    s = re.sub(r"^[LR](?=[A-Z])", "", s)
    return s.lower()


# -- mallas ----------------------------------------------------------------------------------

class Malla:
    def __init__(self, datos: bytes):
        self.raiz = pdxbin.leer(datos)

    def esqueletos(self):
        return [n for n in self.raiz.todos() if n.nombre == "skeleton"]

    def formas(self):
        """(malla, piel) de cada pieza de la malla."""
        for n in self.raiz.todos():
            if n.nombre == "mesh":
                yield n, n.hijo("skin")

    def huesos(self) -> int:
        return max((len(s.hijos) for s in self.esqueletos()), default=0)

    def medida(self) -> tuple[float, float, float]:
        mn, mx = [math.inf] * 3, [-math.inf] * 3
        for m, _ in self.formas():
            caja = m.hijo("aabb")
            if caja is None:
                continue
            for i in range(3):
                mn[i] = min(mn[i], caja.get("min")[i])
                mx[i] = max(mx[i], caja.get("max")[i])
        return tuple((mx[i] - mn[i]) if mx[i] > mn[i] else 0.0 for i in range(3))

    def sombreado_avanzado(self) -> bool:
        cambio = False
        for n in self.raiz.todos():
            if n.nombre == "material" and "shader" in n.props:
                v = [SHADERS.get(s, s) for s in n.get("shader")]
                if v != n.get("shader"):
                    n.put("shader", v, "s")
                    cambio = True
        return cambio

    def bytes(self) -> bytes:
        return pdxbin.escribir(self.raiz)

    # el recorte -------------------------------------------------------------------------------

    def recortar(self, anims: list[Anim], maximo: int = MAX_HUESOS) -> list[str]:
        """Junta huesos hoja con su padre hasta dejar `maximo`. Devuelve los nombres quitados."""
        quitados: list[str] = []
        pistas = [a.pistas() for a in anims]
        for esq in self.esqueletos():
            if len(esq.hijos) <= maximo:
                continue
            juntas = esq.hijos
            por_ix = {int(j.get("ix")[0]): j for j in juntas}
            padre = {int(j.get("ix")[0]): int(j.get("pa")[0]) for j in juntas if "pa" in j.props}
            inv = {i: j.get("tx") for i, j in por_ix.items()}
            mundo = {i: _inv(m) for i, m in inv.items()}
            # vértices de cada hueso (de todas las piezas que usan este esqueleto)
            pos_por_hueso: dict[int, list[tuple[float, float, float]]] = {i: [] for i in por_ix}
            for m, piel in self.formas():
                if piel is None:
                    continue
                p, ix, w = m.get("p"), piel.get("ix"), piel.get("w")
                for v in range(len(p) // 3):
                    for k in range(4):
                        b = ix[v * 4 + k]
                        if b >= 0 and w[v * 4 + k] > 0 and b in pos_por_hueso:
                            pos_por_hueso[b].append(tuple(p[v * 3:v * 3 + 3]))

            def radio(i: int) -> float:
                o = mundo[i][9:12] if mundo[i] else (0, 0, 0)
                return max((math.dist(o, q) for q in pos_por_hueso[i]), default=0.0)

            def desvio(i: int) -> float:
                """Lo más que el hueso se aparta de su lugar de reposo respecto del padre."""
                if i not in padre or mundo[i] is None:
                    return math.inf
                local = _mul(inv[padre[i]], mundo[i])
                qb, eb = _quat(local)
                tb = local[9:12]
                nombre = por_ix[i].nombre
                r, peor = radio(i), 0.0
                for pi in pistas:
                    if nombre not in pi:
                        continue
                    ts, qs, ss = pi[nombre]["t"], pi[nombre]["q"], pi[nombre]["s"]
                    for f in range(max(len(ts), len(qs), len(ss))):
                        t, q, s = ts[min(f, len(ts) - 1)], qs[min(f, len(qs) - 1)], ss[min(f, len(ss) - 1)]
                        e = math.dist(t, tb) + _angulo(q, qb) * r + abs(s[0] - eb[0]) * r
                        peor = max(peor, e)
                return peor

            costo = {i: desvio(i) for i in por_ix}
            arrastre = {i: 0.0 for i in por_ix}      # error que ya cargan los vértices del hueso
            vivos = set(por_ix)
            destino = {i: i for i in por_ix}

            def juntar(i: int) -> None:
                p = padre[i]
                arrastre[p] = max(arrastre[p], arrastre[i] + costo[i])
                pos_por_hueso[p] += pos_por_hueso[i]
                vivos.discard(i)
                destino[i] = p
                quitados.append(por_ix[i].nombre)

            # primero las piezas repetidas (eslabones de oruga, ruedas): la familia entera queda quieta
            # respecto de su padre; con algunos eslabones moviéndose y otros no, se pisarían
            while len(vivos) > maximo:
                hijos = {padre[i] for i in vivos if i in padre}
                familias: dict[str, list[int]] = {}
                for i in vivos:
                    if i in padre and i not in hijos:
                        familias.setdefault(familia(por_ix[i].nombre), []).append(i)
                grandes = [f for f in familias.values() if len(f) >= FAMILIA]
                if not grandes:
                    break
                for i in max(grandes, key=lambda f: (len(f), -min(f))):
                    juntar(i)
            while len(vivos) > maximo:
                hijos = {padre[i] for i in vivos if i in padre}
                hojas = [i for i in vivos if i in padre and i not in hijos]
                if not hojas:
                    break
                juntar(min(hojas, key=lambda h: (costo[h] + arrastre[h], len(pos_por_hueso[h]), h)))

            def final(i: int) -> int:
                while destino[i] != i:
                    i = destino[i]
                return i
            nuevo = {viejo: k for k, viejo in enumerate(sorted(vivos))}
            for m, piel in self.formas():
                if piel is None:
                    continue
                ix, w = list(piel.get("ix")), list(piel.get("w"))
                for v in range(len(ix) // 4):
                    vistos: dict[int, int] = {}
                    for k in range(v * 4, v * 4 + 4):
                        if ix[k] < 0 or ix[k] not in destino:
                            continue
                        b = nuevo[final(ix[k])]
                        if b in vistos:              # el padre ya estaba: se suman los pesos
                            w[vistos[b]] += w[k]
                            w[k] = 0.0
                        else:
                            vistos[b] = k
                        ix[k] = b
                piel.put("ix", ix, "i")
                piel.put("w", w, "f")
            esq.hijos = [j for j in juntas if int(j.get("ix")[0]) in vivos]
            for j in esq.hijos:
                j.put("ix", [nuevo[int(j.get("ix")[0])]], "i")
                if "pa" in j.props:
                    j.put("pa", [nuevo[int(j.get("pa")[0])]], "i")
        for a in anims:
            a.quitar(set(quitados))
        return quitados


def _girar_anim(a: Anim) -> None:
    """La raíz de cada animación, girada 180 grados alrededor de Y (R . local)."""
    raices = {j.nombre for j in a.juntas() if j.nombre in a.raices}
    for canal, ancho in (("t", 3), ("q", 4)):
        con = [j for j in a.juntas() if canal in _sa(j)]
        n = len(con)
        if a.muestras is not None and canal in a.muestras.props:
            v = list(a.muestras.get(canal))
            for k, j in enumerate(con):
                if j.nombre not in raices:
                    continue
                for f in range(a.cuadros):
                    i = (f * n + k) * ancho
                    v[i:i + ancho] = _girar_valor(canal, v[i:i + ancho])
            a.muestras.put(canal, v)
        for j in a.juntas():
            if j.nombre in raices and canal in j.props and canal not in _sa(j):
                j.put(canal, _girar_valor(canal, j.get(canal)))


def _girar_valor(canal: str, v: list) -> list:
    if canal == "t":
        x, y, z = v
        return [-x, y, -z]
    x, y, z, w = v       # q' = (0,1,0,0) * q
    return [z, w, -x, -y]


def girar(m: Malla, anims: list[Anim]) -> None:
    """2026-11-15 (captura: "caminan para atrás siempre"): los modelos del juego miran hacia -Z (el
    cañón de ENG_tank_medium apunta a -Z) y los nuestros, hechos en Blender, hacia +Z. Se da vuelta todo
    180 grados alrededor del eje vertical: vértices, normales, tangentes y caja; la inversa de bind de
    cada hueso (IB . R, así el reposo cierra) y la raíz de cada animación (R . local)."""
    for mesh, _piel in m.formas():
        for clave, ancho in (("p", 3), ("n", 3), ("ta", 4)):
            if clave not in mesh.props:
                continue
            v = list(mesh.get(clave))
            for i in range(0, len(v), ancho):
                v[i], v[i + 2] = -v[i], -v[i + 2]
            mesh.put(clave, v)
        caja = mesh.hijo("aabb")
        if caja is not None:
            mn, mx = list(caja.get("min")), list(caja.get("max"))
            caja.put("min", [-mx[0], mn[1], -mx[2]])
            caja.put("max", [-mn[0], mx[1], -mn[2]])
    raices: set[str] = set()
    for esq in m.esqueletos():
        for j in esq.hijos:
            tx = list(j.get("tx"))
            for i in (0, 1, 2, 6, 7, 8):    # IB . R con R = diag(-1, 1, -1): columnas 0 y 2 cambian de signo
                tx[i] = -tx[i]
            j.put("tx", tx)
            if "pa" not in j.props:
                raices.add(j.nombre)
    for a in anims:
        a.raices = raices
        _girar_anim(a)


def alzar(m: Malla, factor: float, falda: float) -> None:
    """2026-11-30 (captura: "la altura/relieve tapa todos los modelos"): el mapa del juego exagera el relieve y sus
    edificios son más altos que anchos de lo real; los nuestros, a escala real y con la base plana, quedaban
    enterrados en las pendientes. Se estira la altura (y x factor) y lo que está en el piso (y = 0) baja `falda`
    unidades de malla, como cimientos que entran en el terreno. Normales y tangentes, corregidas (la normal por la
    inversa: y / factor). En los que tienen huesos, las piezas que giran sobre el eje vertical (grúas, radar,
    torretas) siguen bien: el estirado vertical no cambia ese giro."""
    for mesh, _piel in m.formas():
        p = list(mesh.get("p") or [])
        if not p:
            continue
        piso = min(p[1::3])
        for i in range(1, len(p), 3):
            y = p[i] - piso
            p[i] = piso - falda if y < 1e-4 else piso + y * factor
        mesh.put("p", p, "f")
        for clave, ancho, div in (("n", 3, True), ("ta", 4, False)):
            if clave not in mesh.props:
                continue
            v = list(mesh.get(clave))
            for i in range(0, len(v), ancho):
                x, y, z = v[i], v[i + 1] / factor if div else v[i + 1] * factor, v[i + 2]
                largo = math.sqrt(x * x + y * y + z * z) or 1.0
                v[i:i + 3] = [x / largo, y / largo, z / largo]
            mesh.put(clave, v, "f")
        caja = mesh.hijo("aabb")
        if caja is not None:
            caja.put("min", [min(p[0::3]), min(p[1::3]), min(p[2::3])])
            caja.put("max", [max(p[0::3]), max(p[1::3]), max(p[2::3])])


def arreglar_normales(m: Malla) -> int:
    """2026-11-21 (el cuadrado blanco sobre la infantería de los Emiratos y de Eurasia): normales y tangentes de
    largo cero (tiras finitas exportadas sin cara) hacen que el sombreado dé NaN, y el resplandor de la pantalla
    lo agranda en un cuadrado blanco. Cada normal rota toma la de sus caras (o la de la cara más grande que la
    usa); cada tangente rota, una perpendicular a esa normal. Las demás se dejan a largo 1. Devuelve cuántos
    vértices arregló."""
    arreglados = 0
    for forma, _piel in m.formas():
        p, n, tri = forma.get("p"), forma.get("n"), forma.get("tri")
        if not p or not n or not tri:
            continue
        p, n = list(p), list(n)
        ta = list(forma.get("ta") or [])
        V = len(p) // 3
        largo = lambda v: math.sqrt(n[3 * v] ** 2 + n[3 * v + 1] ** 2 + n[3 * v + 2] ** 2)
        rotos = {v for v in range(V) if not (largo(v) > 1e-6) or any(math.isnan(x) for x in n[3 * v:3 * v + 3])}
        if ta:
            rotos |= {v for v in range(V) if not (math.sqrt(sum(x * x for x in ta[4 * v:4 * v + 3])) > 1e-6)}
        if not rotos:
            continue
        acum = {v: [0.0, 0.0, 0.0] for v in rotos}
        for k in range(0, len(tri), 3):
            ids = tri[k:k + 3]
            if not any(i in acum for i in ids):
                continue
            a, b, c = (p[3 * i:3 * i + 3] for i in ids)
            ab = [b[i] - a[i] for i in range(3)]
            ac = [c[i] - a[i] for i in range(3)]
            cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]
            for i in ids:
                if i in acum:
                    acum[i] = [acum[i][j] + cr[j] for j in range(3)]
        for v in rotos:
            if largo(v) > 1e-6 and not any(math.isnan(x) for x in n[3 * v:3 * v + 3]):
                nv = [n[3 * v + j] / largo(v) for j in range(3)]
            else:
                s_ = acum[v]
                L = math.sqrt(sum(x * x for x in s_))
                nv = [x / L for x in s_] if L > 1e-12 else [0.0, 1.0, 0.0]
                n[3 * v:3 * v + 3] = nv
            if ta:
                t = ta[4 * v:4 * v + 3]
                if not (math.sqrt(sum(x * x for x in t)) > 1e-6):
                    # perpendicular a la normal (la que menos se le parece de los ejes)
                    eje = min(([1.0, 0, 0], [0, 1.0, 0], [0, 0, 1.0]), key=lambda e: abs(sum(e[j] * nv[j] for j in range(3))))
                    d = sum(eje[j] * nv[j] for j in range(3))
                    t = [eje[j] - d * nv[j] for j in range(3)]
                    L = math.sqrt(sum(x * x for x in t)) or 1.0
                    ta[4 * v:4 * v + 3] = [x / L for x in t]
                    if not ta[4 * v + 3]:
                        ta[4 * v + 3] = 1.0
            arreglados += 1
        forma.put("n", n, "f")
        if ta:
            forma.put("ta", ta, "f")
    return arreglados


# 2026-12-06 (captura: "hay de vuelta modelos volteados hacia el otro lado"): no todos llegan mirando igual. Los
# primeros (y la mayoría) vienen de Blender mirando al revés que los del juego y se giran; los de NAS y la FCU de
# diciembre y las infanterías de las facciones ya vienen bien, y girarlos los dejaba de espaldas. En los que
# tienen huesos de izquierda y derecha (piernas, brazos) se mide de qué lado quedan los izquierdos: así se sabe
# para dónde mira el modelo. Los que no los tienen (vehículos, barcos) se giran como siempre.
_LADOS = [(r"(?<=[a-z])L$", "R"), (r"(?<=_)l(?=[a-z]{3})", "r"), (r"_I(?=\d)", "_D"), (r"\.L$", ".R"),
          (r"_L$", "_R"), (r"_l$", "_r"), (r"Left", "Right"), (r"left", "right"), (r"\.l$", ".r")]
_EXTREMIDAD = re.compile(r"thigh|leg|foot|shin|calf|hip|upper|arm|shoulder|clav|boot|femur", re.I)


def _posicion(tx: list, columnas: bool) -> list:
    r, t = [tx[0:3], tx[3:6], tx[6:9]], tx[9:12]
    if columnas:
        return [-(r[i][0] * t[0] + r[i][1] * t[1] + r[i][2] * t[2]) for i in range(3)]
    return [-(r[0][i] * t[0] + r[1][i] * t[1] + r[2][i] * t[2]) for i in range(3)]


def lado_izquierdo(m: "Malla") -> float | None:
    """Mediana de (x del hueso izquierdo - x del derecho) en reposo; None si no hay pares de extremidades.
    Negativa: el modelo mira como los de Blender (hay que girarlo); positiva: ya mira como los del juego."""
    difs = []
    for esq in m.esqueletos():
        tx = {j.nombre: list(j.get("tx")) for j in esq.hijos if j.get("tx") is not None}
        mejor = None
        for columnas in (True, False):    # la lectura de la matriz que deja las cabezas arriba de los pies
            pos = {n: _posicion(v, columnas) for n, v in tx.items()}
            arriba = [pos[n][1] for n in pos if re.search("head|neck|cabeza", n, re.I)]
            abajo = [pos[n][1] for n in pos if re.search("foot|toe|boot|pie", n, re.I)]
            alto = (sum(arriba) / len(arriba) - sum(abajo) / len(abajo)) if arriba and abajo else 0
            if mejor is None or alto > mejor[0]:
                mejor = (alto, pos)
        pos = mejor[1]
        for n in pos:
            if not _EXTREMIDAD.search(n):
                continue
            for a, b in _LADOS:
                if re.search(a, n):
                    otro = re.sub(a, b, n, count=1)
                    if otro != n and otro in pos:
                        difs.append(pos[n][0] - pos[otro][0])
                    break
    if not difs:
        return None
    difs.sort()
    return difs[len(difs) // 2]


def arreglar_carpeta(malla: bytes, anims: dict[str, bytes], maximo: int = MAX_HUESOS,
                     girar_180: bool | None = None) -> tuple[bytes, dict[str, bytes], dict]:
    """Malla y animaciones de una carpeta, arregladas. Devuelve también un resumen."""
    m = Malla(malla)
    a = {k: Anim(v) for k, v in anims.items()}
    antes = m.huesos()
    quitados = m.recortar(list(a.values()), maximo)
    signos = sum(x.arreglar_signos() for x in a.values())
    sombra = m.sombreado_avanzado()
    normales = arreglar_normales(m)
    lado = lado_izquierdo(m)
    if girar_180 is None:
        girar_180 = lado is None or lado < 0
    if girar_180:
        girar(m, list(a.values()))
    return m.bytes(), {k: v.bytes() for k, v in a.items()}, {
        "huesos": (antes, m.huesos()), "quitados": quitados, "signos": signos, "sombreado": sombra,
        "medida": m.medida(), "girado": girar_180, "lado": lado, "normales": normales}
