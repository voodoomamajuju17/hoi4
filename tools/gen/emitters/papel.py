"""El papel amarillo del juego, en color acero (2026-12-25).

Pedido (captura de la lista de generales): "Tambien ese amarillo de fondo de los menus... ugh, seguro hay una mejor
opcion".

El juego pinta decenas de listas y fichas con el mismo papel viejo, cada una con su propia textura, y sus nombres cambian
entre versiones. En vez de una lista de archivos, acá se miran las texturas de gfx/interface/ del juego instalado, se
reconocen las que son papel (casi todo el dibujo en ocre claro) y se escribe en el mod la misma textura con el ocre pasado a
gris acero: la forma, las manchas y las rayas quedan; la cinta roja aguada queda como tinta sobre acero y lo demás
(sellos, íconos) no cambia. El texto negro del juego se sigue leyendo porque el papel sigue siendo claro.

No toca lo que el mod ya reemplazó (piel, fondos, eventos) ni las carpetas de íconos. Trabaja sobre el DDS sin
descomprimirlo (DXT1/3/5: se cambian los dos colores de cada bloque), así no hace falta Pillow en la PC del usuario.
Tono y excepciones: spec/11_scenario.yaml -> papel_de_menus. El reporte lista qué texturas cambió.
"""

from __future__ import annotations

import struct
from array import array
from pathlib import Path
from statistics import pstdev

from ..context import BuildContext

BASE = "gfx/interface"
# carpetas de íconos, fotos y contadores: ahí un ocre es parte del dibujo
CARPETAS_FUERA = {
    "ideas", "goals", "technologies", "traits", "counters", "medals", "equipmentdesigner", "decisions", "flags", "icons",
    "bookmarks", "achievements", "mapicons", "unit_icons", "terrains", "focusview", "techtree", "operations", "operatives",
    "military_raids", "special_projects", "buildings", "resources", "career_profile", "projections",
}
TINTE = (0.955, 1.0, 1.04)
BRILLO = 0.86
GAMA = 1.12


def _rampa(x: float, a: float, b: float) -> float:
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _tono(r: int, g: int, b: int) -> tuple[float, float]:
    """(tono en grados, saturación); (-1, 0) si no tiene color o es casi negro."""
    mx, mn = max(r, g, b), min(r, g, b)
    d = mx - mn
    if d < 8 or mx < 35:
        return -1.0, 0.0
    if mx == r:
        return 60 * (((g - b) / d) % 6), d / mx
    return (60 * ((b - r) / d + 2), d / mx) if mx == g else (240.0, d / mx)


def ocre(r: int, g: int, b: int) -> float:
    """Cuánto de papel viejo tiene un color (0 a 1): tono ocre, algo de saturación y no casi negro."""
    h, s = _tono(r, g, b)
    if h < 0:
        return 0.0
    return _rampa(h, 22, 33) * (1 - _rampa(h, 54, 66)) * _rampa(s, 0.06, 0.16) * _rampa(max(r, g, b), 35, 80)


def tinta(r: int, g: int, b: int) -> float:
    """Cuánto de tinta roja aguada sobre el papel tiene (la cinta de la lista de mandos): un rojo claro y poco saturado.
    El rojo lleno (un sello, un ícono) no cuenta."""
    h, s = _tono(r, g, b)
    if h < 0:
        return 0.0
    if h > 180:
        h -= 360
    return _rampa(h, 4, 12) * (1 - _rampa(h, 22, 33)) * _rampa(s, 0.06, 0.16) * (1 - _rampa(s, 0.56, 0.7)) * _rampa(max(r, g, b), 90, 140)


# el papel del juego, para saber cuánto tiñe lo que está impreso encima
PAPEL = (0.3 * 214 + 0.59 * 184 + 0.11 * 128, (214, 184, 128))


def acero(r: int, g: int, b: int, tinte=TINTE, brillo=BRILLO, gama=GAMA) -> tuple[int, int, int]:
    m, k = ocre(r, g, b), tinta(r, g, b)
    if not m and not k:
        return r, g, b
    luz = brillo * ((0.3 * r + 0.59 * g + 0.11 * b) / 255) ** gama * 255
    base = brillo * (PAPEL[0] / 255) ** gama * 255
    return tuple(min(255, max(0, round(c * (1 - m - k) + luz * t * m + c / q * base * t * k)))    # type: ignore[return-value]
                 for c, t, q in zip((r, g, b), tinte, PAPEL[1]))


def _de565(v: int) -> tuple[int, int, int]:
    r, g, b = v >> 11, (v >> 5) & 63, v & 31
    return (r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)


def _a565(r: int, g: int, b: int) -> int:
    return (min(31, (r * 31 + 127) // 255) << 11) | (min(63, (g * 63 + 127) // 255) << 5) | min(31, (b * 31 + 127) // 255)


class _Tabla(dict):
    """Color -> color nuevo, calculado la primera vez que aparece."""

    def __init__(self, fn):
        super().__init__()
        self.fn = fn

    def __missing__(self, v):
        self[v] = n = self.fn(v)
        return n


def formato(data: bytes) -> str | None:
    """'DXT1', 'DXT3', 'DXT5', 'BGRA', 'RGBA' o 'BGR'; None si no es un DDS que sepamos leer."""
    if len(data) < 129 or data[:4] != b"DDS ":
        return None
    flags, cc, bits, rojo = struct.unpack_from("<I4sII", data, 80)
    if flags & 4:
        return cc.decode("ascii", "replace") if cc in (b"DXT1", b"DXT3", b"DXT5") else None
    if flags & 0x40 and bits == 32:
        return {0xFF0000: "BGRA", 0xFF: "RGBA"}.get(rojo)
    if flags & 0x40 and bits == 24 and rojo == 0xFF0000:
        return "BGR"
    return None


def muestra(data: bytes, tope: int = 1600) -> list[tuple[int, int, int, int]]:
    """Unos cuantos píxeles (r, g, b, a) repartidos por el nivel más grande de la textura."""
    fmt = formato(data)
    h, w = struct.unpack_from("<II", data, 12)
    out = []
    if fmt in ("DXT1", "DXT3", "DXT5"):
        paso, corr = (8, 0) if fmt == "DXT1" else (16, 8)
        ancho, n = (w + 3) // 4, ((w + 3) // 4) * ((h + 3) // 4)
        salto = max(1, n // tope)
        if salto > 1 and ancho % salto == 0:
            salto += 1                                  # que no caiga siempre en la misma columna
        for i in range(0, n, salto):
            p = 128 + i * paso
            if p + paso > len(data):
                break
            c0, c1, ind = struct.unpack_from("<HHI", data, p + corr)
            k, a = (ind >> 10) & 3, 255                 # el píxel (1, 1) del bloque
            x, y = _de565(c0), _de565(c1)
            if k < 2:
                col = (x, y)[k]
            elif fmt == "DXT1" and c0 <= c1:
                col, a = tuple((q + s) // 2 for q, s in zip(x, y)), 255 if k == 2 else 0
            else:
                u = 2 if k == 2 else 1
                col = tuple((u * q + (3 - u) * s) // 3 for q, s in zip(x, y))
            if fmt == "DXT5":
                a = max(data[p], data[p + 1])
            elif fmt == "DXT3":
                a = (data[p + 2] >> 4) * 17
            out.append((*col, a))
        return out
    paso = 3 if fmt == "BGR" else 4
    n = w * h
    salto = max(1, n // tope)
    if salto > 1 and w % salto == 0:
        salto += 1
    for i in range(0, n, salto):
        p = 128 + i * paso
        if p + paso > len(data):
            break
        q = data[p:p + paso]
        r, b = (q[0], q[2]) if fmt == "RGBA" else (q[2], q[0])
        out.append((r, q[1], b, q[3] if paso == 4 else 255))
    return out


def es_papel(data: bytes) -> bool:
    """Fondo de papel ocre: grande, casi todo opaco y en su mayoría ocre claro y sin grandes sombras."""
    if formato(data) is None:
        return False
    h, w = struct.unpack_from("<II", data, 12)
    if w < 60 or h < 16 or w * h < 2400:
        return False
    px = muestra(data)
    vistos = [p for p in px if p[3] > 100]
    if not vistos or len(vistos) < len(px) * (0.5 if w >= 120 else 0.8):
        return False                                    # un ícono recortado o un marco, no un fondo
    claros = sum(1 for r, g, b, _ in vistos if max(r, g, b) > 105 and ocre(r, g, b) > 0.6)
    luz = [0.3 * r + 0.59 * g + 0.11 * b for r, g, b, _ in vistos]
    # un papel es parejo; un emblema o un marco dorado tiene sombras hondas y brillos
    return claros > len(vistos) * 0.58 and pstdev(luz) < 54


def _bloques(cuerpo: bytes, paso: int, corr: int, tabla: _Tabla, dxt1: bool) -> bytes:
    a = array("H", cuerpo[:len(cuerpo) // paso * paso])
    n, i0 = paso // 2, corr // 2
    c0, c1 = a[i0::n], a[i0 + 1::n]
    n0, n1 = array("H", [tabla[v] for v in c0]), array("H", [tabla[v] for v in c1])
    if dxt1:
        # en DXT1 el orden de los dos colores dice si el bloque tiene transparencia: se conserva
        for j, (v0, v1, x0, x1) in enumerate(zip(c0, c1, n0, n1)):
            p = j * n + 2
            if v0 > v1:
                if x0 < x1:
                    n0[j], n1[j] = x1, x0
                    a[p] ^= 0x5555
                    a[p + 1] ^= 0x5555
                elif x0 == x1:
                    a[p] = a[p + 1] = 0
            elif x0 > x1:
                n0[j], n1[j] = x1, x0
                for q in (p, p + 1):                    # solo 0 <-> 1; el medio y el transparente quedan
                    v = a[q]
                    a[q] = v ^ (~(v >> 1) & 0x5555)
    a[i0::n], a[i0 + 1::n] = n0, n1
    return a.tobytes() + cuerpo[len(cuerpo) // paso * paso:]


def tablas(tinte=TINTE, brillo=BRILLO, gama=GAMA) -> dict[str, _Tabla]:
    def f(r, g, b):
        return acero(r, g, b, tinte, brillo, gama)

    def bgra(v):
        r, g, b = f((v >> 16) & 255, (v >> 8) & 255, v & 255)
        return (r << 16) | (g << 8) | b

    def rgba(v):
        r, g, b = f(v & 255, (v >> 8) & 255, (v >> 16) & 255)
        return (b << 16) | (g << 8) | r
    return {"DXT": _Tabla(lambda v: _a565(*f(*_de565(v))) if ocre(*_de565(v)) or tinta(*_de565(v)) else v), "BGRA": _Tabla(bgra), "RGBA": _Tabla(rgba)}


def retintar(data: bytes, tab: dict[str, _Tabla]) -> bytes:
    """El mismo DDS (con todos sus niveles) con el ocre en acero."""
    fmt = formato(data)
    cab, cuerpo = data[:128], data[128:]
    if fmt == "DXT1":
        return cab + _bloques(cuerpo, 8, 0, tab["DXT"], True)
    if fmt in ("DXT3", "DXT5"):
        return cab + _bloques(cuerpo, 16, 8, tab["DXT"], False)
    if fmt in ("BGRA", "RGBA"):
        t, resto = tab[fmt], len(cuerpo) % 4
        a = array("I", cuerpo[:len(cuerpo) - resto])
        return cab + array("I", [t[v & 0xFFFFFF] | (v & 0xFF000000) for v in a]).tobytes() + cuerpo[len(cuerpo) - resto:]
    t = tab["BGRA"]
    out = bytearray(cuerpo)
    for i in range(0, len(cuerpo) - 2, 3):
        out[i:i + 3] = t[int.from_bytes(cuerpo[i:i + 3], "little")].to_bytes(3, "little")
    return cab + bytes(out)


def texturas(root: Path):
    """(ruta del juego, archivo) de cada .dds de la interfaz, sin las carpetas de íconos; el juego base gana a los DLC."""
    vistos = set()
    for raiz in [root] + (sorted(p for p in (root / "dlc").iterdir() if p.is_dir()) if (root / "dlc").is_dir() else []):
        for f in sorted((raiz / BASE).rglob("*.dds")) if (raiz / BASE).is_dir() else []:
            rel = f.relative_to(raiz).as_posix()
            if rel.lower() in vistos or {p.lower() for p in f.relative_to(raiz / BASE).parts[:-1]} & CARPETAS_FUERA:
                continue
            vistos.add(rel.lower())
            yield rel, f


def emit(ctx: BuildContext) -> None:
    cfg = (ctx.spec.raw.get("scenario") or {}).get("papel_de_menus") or {}
    if ctx.vanilla is None or cfg.get("apagado"):
        return
    fuera = {str(x).lower() for x in cfg.get("excluir") or []}
    tab = tablas(tuple(cfg.get("tinte") or TINTE), cfg.get("brillo") or BRILLO, cfg.get("gama") or GAMA)
    hechas, sin_leer = [], 0
    propias = {p.relative_to(ctx.mod_root).as_posix().lower() for p in (ctx.mod_root / BASE).rglob("*.dds")} \
        if (ctx.mod_root / BASE).is_dir() else set()
    for rel, f in texturas(ctx.vanilla.root):
        if rel.lower() in propias or rel.lower() in fuera:
            continue
        try:
            data = f.read_bytes()
        except OSError:
            continue
        if formato(data) is None:
            sin_leer += 1
            continue
        if not es_papel(data):
            continue
        dest = ctx.mod_root / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(retintar(data, tab))
        ctx.track(dest)
        hechas.append(rel)
    ctx.note(f"papel de los menús: {len(hechas)} texturas de papel amarillo del juego pasadas a acero"
             + (f" ({sin_leer} en un formato que no se lee, quedan igual)" if sin_leer else "")
             + (": " + ", ".join(h[len(BASE) + 1:] for h in hechas) if hechas else ""))
