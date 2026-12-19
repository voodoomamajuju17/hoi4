"""Los rasgos de mando (2026-12-09, spec/63_rasgos_mando.yaml).

Pedido (captura de "Detalles de líder"): "Hay que rediseñar este panel, todos sus íconos, los efectos e imagen en
general. No tengas miedo de intentar algo medio radical."

Tres partes:
  1. Efectos: se lee common/unit_leader/*.txt del juego instalado y, en cada rasgo que nombra el spec, se sacan los
     modificadores y bloques de terreno del juego y se ponen los nuevos. Lo que hace que el rasgo se gane
     (experiencia, padres, requisitos, exclusiones, IA) queda tal cual. El archivo sale con el mismo nombre, así
     reemplaza al del juego. "paratrooper" pasa a llamarse mn_asalto_vertical (su nombre chocaba con el batallón de
     paracaidistas, que en el mod son los Hijos del Cóndor).
  2. Nombres, descripciones y títulos de las columnas (localisation/<idioma>/replace/).
  3. Imagen: assets/ui/rasgos_piel/<ruta del juego>.dds (dibujado por tools/arte/rasgos_mando.py) se escribe sobre
     la textura del juego con la misma ruta (.dds, .png o .tga), estirada a su tamaño: los íconos de los rasgos y
     las piezas del panel (fondo, placas, separadores, líneas del árbol, barra de experiencia).
"""

from __future__ import annotations

import struct
from pathlib import Path

from .. import pdx
from ..context import BuildContext

SOURCE = "spec/63_rasgos_mando.yaml"
LOC_FILE = "replace/meganations_rasgos_mando"
PIEL = ("assets", "ui", "rasgos_piel")
# los íconos de los rasgos nuevos (no pisan nada del juego: van con su propio sprite)
NUEVOS = ("assets", "ui", "rasgos_nuevos")

# lo que el rasgo del juego hace y el spec reemplaza
CONTENEDORES = ("field_marshal_modifier", "modifier", "non_shared_modifier", "corps_commander_modifier")
EFECTOS = CONTENEDORES + ("sub_unit_modifiers",)
TERRENOS = ("plains", "forest", "hills", "mountain", "jungle", "marsh", "desert", "urban")
# terrenos "de situación" (no son terreno del mapa): solo si el rasgo del juego ya los usaba
SITUACIONES = ("river", "amphibious", "fort")
TERRENO_CLAVES = {"attack", "defence", "movement"}
# dónde un rasgo nombra a otro (para el cambio de nombre)
REFERENCIAS = {"parent", "has_trait", "add_unit_leader_trait", "remove_unit_leader_trait"}
LISTAS = {"any_parent", "all_parents", "mutually_exclusive", "parents"}


def _renombrar(b: pdx.Block, viejo: str, nuevo: str, clave_padre: str | None = None) -> int:
    hechos = 0
    for i, (k, v) in enumerate(b.entries):
        if isinstance(v, pdx.Block):
            if k == viejo and clave_padre == "trait_xp_factor":
                b.entries[i] = (nuevo, v)
                hechos += 1
            hechos += _renombrar(v, viejo, nuevo, k)
        elif v == viejo and (k in REFERENCIAS or (k is None and clave_padre in LISTAS)):
            b.entries[i] = (k, nuevo)
            hechos += 1
        elif k == viejo and clave_padre == "trait_xp_factor":
            b.entries[i] = (nuevo, v)
            hechos += 1
    return hechos


def reescribir(tb: pdx.Block, r: dict, documentado) -> list[str]:
    """Cambia los efectos de un rasgo del juego por los del spec. Devuelve avisos."""
    avisos: list[str] = []
    if r.get("conservar_efectos"):
        return avisos
    tenia = {k for k, v in tb.entries if isinstance(v, pdx.Block)}
    # 2026-12-19 (error.log 1.20.2.1: "Unexpected token: forest" en 00_traits.txt): los bloques de terreno van ADENTRO
    # del modificador del rasgo (modifier = { forest = { attack = 0.1 } }), no sueltos; así los trae el juego
    for k, v in tb.entries:
        if k in CONTENEDORES and isinstance(v, pdx.Block):
            tenia |= {kk for kk, vv in v.entries if isinstance(vv, pdx.Block)}
    preferidos = CONTENEDORES if r.get("rama") == "alto_mando" else ("modifier",) + CONTENEDORES
    contenedor = next((c for c in preferidos if c in tenia), "modifier")
    tb.entries[:] = [(k, v) for k, v in tb.entries
                     if not (isinstance(v, pdx.Block) and (k in EFECTOS or k in TERRENOS or k in SITUACIONES))]
    mods = pdx.Block()
    for clave, valor in (r.get("efectos") or {}).items():
        if documentado(clave) is False:
            avisos.append(f"{r['id']}: el modificador '{clave}' no existe en este juego; se omite")
            continue
        mods.add(clave, valor)
    for terreno, valores in (r.get("terreno") or {}).items():
        if terreno in SITUACIONES and terreno not in tenia:
            avisos.append(f"{r['id']}: el rasgo del juego no usa '{terreno}'; ese bloque no se pone")
            continue
        if terreno not in TERRENOS + SITUACIONES:
            avisos.append(f"{r['id']}: terreno desconocido '{terreno}'")
            continue
        mods.add(terreno, pdx.Block([(k, v) for k, v in valores.items() if k in TERRENO_CLAVES]))
    if mods.entries:
        tb.add(contenedor, mods)
    return avisos


def todos_los_rasgos(spec: dict) -> dict[str, dict]:
    """Los de generales y los de almirantes (2026-12-10)."""
    return {r["id"]: r for r in (spec.get("rasgos") or []) + (spec.get("rasgos_marina") or [])}


PADRES = ("parent", "any_parent", "all_parents", "num_parents_needed")
EXCLUSION = ("mutually_exclusive",)


def _forma_padre(rasgos: dict[str, pdx.Block]) -> str:
    """Cómo escribe el juego el padre de un rasgo: `parent = x`, `parent = { traits = { x } ... }` o
    `any_parent = { x }`. Se escribe igual que el juego instalado."""
    for tb in rasgos.values():
        v = tb.get("parent")
        if isinstance(v, pdx.Block):
            return "bloque" if v.get("traits") is not None else "lista"
        if v is not None:
            return "simple"
        if tb.get("any_parent") is not None:
            return "any_parent"
    return "simple"


def _poner(tb: pdx.Block, clave: str, valor) -> None:
    for i, (k, _v) in enumerate(tb.entries):
        if k == clave:
            tb.entries[i] = (clave, valor)
            return
    tb.add(clave, valor)


def _padre(tb: pdx.Block, padre: str | None, forma: str) -> None:
    """Cambia el padre (en el mismo lugar del bloque donde estaba el del juego)."""
    pos = next((i for i, (k, _v) in enumerate(tb.entries) if k in PADRES), len(tb.entries))
    tb.entries[:] = [(k, v) for k, v in tb.entries if k not in PADRES]
    if not padre:
        return
    if forma == "bloque":
        par = ("parent", pdx.Block([("traits", pdx.inline_list(padre)), ("num_parents_needed", 1)]))
    elif forma == "lista":
        par = ("parent", pdx.inline_list(padre))
    elif forma == "any_parent":
        par = ("any_parent", pdx.inline_list(padre))
    else:
        par = ("parent", padre)
    tb.entries.insert(min(pos, len(tb.entries)), par)


def armar(archivos: list[tuple[Path, pdx.Block]], spec: dict, documentado) -> dict:
    """Efectos, rasgos nuevos y árbol sobre los archivos del juego ya leídos (se modifican en el lugar)."""
    import copy
    rasgos = todos_los_rasgos(spec)
    renombrar: dict[str, str] = spec.get("renombrar") or {}
    out = {"avisos": [], "notas": [], "tocados": set(), "nuevos": []}
    # índice: rasgo -> (archivo, bloque leader_traits, bloque del rasgo)
    indice: dict[str, tuple[str, pdx.Block, pdx.Block]] = {}
    for path, raiz in archivos:
        for lt in raiz.get_all("leader_traits"):
            if isinstance(lt, pdx.Block):
                for k, v in lt.entries:
                    if isinstance(k, str) and isinstance(v, pdx.Block):
                        indice[k] = (path.name, lt, v)
    if not indice:
        out["notas"].append("el juego instalado no trae common/unit_leader/; no se toca")
        return out
    todos = {k: v[2] for k, v in indice.items()}
    forma = _forma_padre(todos)
    excl = next((c for c in EXCLUSION if any(tb.get(c) is not None for tb in todos.values())), None)
    tiene_gui = any(tb.get("gui_row") is not None for tb in todos.values())

    # rasgos nuevos: copia de la plantilla, sin su padre, sus exclusiones ni su lugar
    for tid, r in rasgos.items():
        if not r.get("nuevo"):
            continue
        if tid in indice:
            out["avisos"].append(f"{tid}: ya existe en el juego; no se crea")
            continue
        pl = indice.get(r.get("plantilla"))
        if not pl:
            out["avisos"].append(f"{tid}: la plantilla '{r.get('plantilla')}' no está en el juego; no se crea")
            continue
        nb = copy.deepcopy(pl[2])
        nb.entries[:] = [(k, v) for k, v in nb.entries
                         if k not in PADRES + EXCLUSION + ("trait_xp_factor", "gui_row", "gui_column")]
        if r.get("xp_de") and r["xp_de"] in indice:
            fuente = indice[r["xp_de"]][2]
            for clave in ("gain_xp", "gain_xp_on_spotting"):
                if fuente.get(clave) is not None:
                    _poner(nb, clave, copy.deepcopy(fuente.get(clave)))
        lt = pl[1]
        pos = next(i for i, (k, _v) in enumerate(lt.entries) if k == r["plantilla"]) + 1
        lt.entries.insert(pos, (tid, nb))
        indice[tid] = (pl[0], lt, nb)
        out["nuevos"].append(tid)
        out["tocados"].add(pl[0])

    # efectos
    vistos = []
    for tid, r in rasgos.items():
        if tid not in indice:
            continue
        for aviso in reescribir(indice[tid][2], r, documentado):
            out["avisos"].append(aviso)
        vistos.append(tid)
        out["tocados"].add(indice[tid][0])
    faltan = sorted(set(rasgos) - set(indice))
    if faltan:
        out["notas"].append(f"el juego instalado no trae {', '.join(faltan)} (se saltean)")

    # los árboles: el de generales y el de almirantes (cada uno con su panel de terreno)
    if tiene_gui:
        for nombre, marina in (("arbol", False), ("arbol_marina", True)):
            arbol = spec.get(nombre) or {}
            terreno = spec.get(f"{nombre}_terreno") or {}
            for tid, lugar in {**arbol, **terreno}.items():
                if tid not in indice:
                    continue
                tb = indice[tid][2]
                _poner(tb, "gui_row", int(lugar[0]))
                _poner(tb, "gui_column", int(lugar[1]))
                if tid in arbol:
                    _padre(tb, lugar[2] if len(lugar) > 2 else None, forma)
                    if excl:
                        tb.entries[:] = [(k, v) for k, v in tb.entries if k != excl]
                        otros = [o for o in (lugar[3] if len(lugar) > 3 else []) if o in indice]
                        # 2026-12-19 (error.log: "Unexpected token: defensive_doctrine"): el juego escribe una línea
                        # `mutually_exclusive = rasgo` por cada uno, no una lista
                        for o in otros[:5]:
                            tb.add(excl, o)
                elif len(lugar) > 2:
                    _padre(tb, lugar[2], forma)
                out["tocados"].add(indice[tid][0])
            # los de ese árbol que el spec no ubica (de un parche o una expansión): abajo de todo
            if not arbol:
                continue
            fila = max(int(v[0]) for v in arbol.values()) + 1
            for tid, (archivo, _lt, tb) in indice.items():
                tipo = str(tb.get("type") or "")
                clase = str(tb.get("trait_type") or "")
                if (tid in arbol or tid in terreno or tb.get("gui_row") is None or ("navy" in tipo) != marina
                        or "terrain" in clase):
                    continue
                _poner(tb, "gui_row", fila)
                out["notas"].append(f"{tid} no está en el {nombre} del spec: va a la fila {fila}")
                fila += 1
                out["tocados"].add(archivo)
        if not excl:
            out["notas"].append("el juego instalado no usa mutually_exclusive: las bifurcaciones no se ponen")
    else:
        out["notas"].append("los rasgos del juego no tienen gui_row: el árbol queda como está")

    # el cambio de nombre, al final
    for viejo, nuevo in renombrar.items():
        for _path, raiz in archivos:
            for lt in raiz.get_all("leader_traits"):
                if not isinstance(lt, pdx.Block):
                    continue
                n = 0
                for i, (k, v) in enumerate(lt.entries):
                    if k == viejo:
                        lt.entries[i] = (nuevo, v)
                        n += 1
                n += _renombrar(lt, viejo, nuevo)
                if n:
                    out["tocados"].add(_path.name)
    out["notas"].append(f"{len(vistos)} rasgos con efectos nuevos, {len(out['nuevos'])} rasgos nuevos")
    return out


def emit(ctx: BuildContext) -> None:
    spec = ctx.spec.raw.get("rasgos_mando") or {}
    rasgos = todos_los_rasgos(spec)
    if not rasgos:
        return
    renombrar: dict[str, str] = spec.get("renombrar") or {}
    final = {tid: renombrar.get(tid, tid) for tid in rasgos}

    # 2. textos
    for tid, r in rasgos.items():
        key = final[tid]
        ctx.loc.define_and_reference(key, en=r["nombre"]["english"], es=r["nombre"]["spanish"], file=LOC_FILE,
                       origin=f"rasgos_mando:{tid}")
        if r.get("desc"):
            ctx.loc.define_and_reference(f"{key}_desc", en=r["desc"]["english"], es=r["desc"]["spanish"], file=LOC_FILE,
                           origin=f"rasgos_mando:{tid}")
    for key, txt in (spec.get("columnas") or {}).items():
        ctx.loc.define_and_reference(key, en=txt["english"], es=txt["spanish"], file=LOC_FILE, origin="rasgos_mando:columnas")

    if ctx.vanilla is None:
        ctx.note("rasgos de mando: sin el juego instalado no se reescriben los efectos ni la imagen")
        return

    # 1. efectos y árbol
    carpeta = ctx.vanilla.root / "common" / "unit_leader"

    def documentado(clave: str):
        return ctx.vanilla.is_documented("modifiers", clave)

    archivos: list[tuple[Path, pdx.Block]] = []
    for path in sorted(carpeta.glob("*.txt")) if carpeta.is_dir() else []:
        try:
            archivos.append((path, pdx.parse_file(path)))
        except ValueError as exc:
            ctx.warn(f"rasgos de mando: {path.name} no se pudo leer ({exc}); queda el del juego")
    resultado = armar(archivos, spec, documentado)
    for aviso in resultado["avisos"]:
        ctx.warn(f"rasgos de mando: {aviso}")
    for nota in resultado["notas"]:
        ctx.note(f"rasgos de mando: {nota}")
    for path, raiz in archivos:
        if path.name in resultado["tocados"]:
            ctx.write_script(f"common/unit_leader/{path.name}", raiz, source=SOURCE)

    # los sprites: el rasgo renombrado usa la textura del viejo (que la piel reemplaza); los nuevos, la suya
    from .ui_skin import sprite_table
    tabla = sprite_table(ctx.vanilla.root)
    sprites = pdx.Block()
    for viejo, nuevo in renombrar.items():
        info = tabla.get(f"GFX_trait_{viejo}")
        if info and info["textures"]:
            sprites.add("spriteType", pdx.Block([("name", pdx.Quoted(f"GFX_trait_{nuevo}")),
                                                 ("texturefile", pdx.Quoted(info["textures"][0]))]))
    medida = _dims(ctx.vanilla.root / "gfx/interface/traits/trait_unknown.dds")
    if not all(medida):
        medida = (23, 33)
    base = ctx.spec.root.parent.joinpath(*NUEVOS)
    for tid in resultado["nuevos"]:
        arte = base / f"{tid}.dds"
        if not arte.exists():
            ctx.warn(f"rasgos de mando: falta el ícono {arte.name}")
            continue
        rel = f"gfx/interface/traits/meganations_mando/{tid}.dds"
        escribir_a_medida(arte.read_bytes(), medida, ctx.mod_root / rel)
        ctx.track(ctx.mod_root / rel)
        sprites.add("spriteType", pdx.Block([("name", pdx.Quoted(f"GFX_trait_{tid}")), ("texturefile", pdx.Quoted(rel))]))
    if sprites.entries:
        ctx.write_script("interface/meganations_rasgos_mando.gfx", pdx.Block([("spriteTypes", sprites)]), source=SOURCE)

    # 3. imagen. 2026-12-18 ("No module named 'PIL'" frenó todo el armado): si algo de las imágenes falla, se avisa
    # y el mod sale igual, con los íconos y el panel del juego
    try:
        hechas = aplicar_piel(ctx)
        ctx.note(f"rasgos de mando: {hechas} texturas del panel y de los íconos (assets/ui/rasgos_piel)")
    except Exception as exc:  # noqa: BLE001
        ctx.warn(f"rasgos de mando: las imágenes del panel no se pudieron preparar ({exc}); quedan las del juego")


def _dims(path: Path) -> tuple[int, int]:
    try:
        with path.open("rb") as fh:
            cab = fh.read(32)
    except OSError:
        return 0, 0
    if cab[:4] == b"DDS ":
        h, w = struct.unpack_from("<II", cab, 12)
        return w, h
    if cab[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", cab[16:24])
        return w, h
    if path.suffix.lower() == ".tga" and len(cab) >= 16:
        w, h = struct.unpack_from("<HH", cab, 12)
        return w, h
    return 0, 0


def estirar_dds(data: bytes, nw: int, nh: int) -> bytes:
    """2026-12-18 (reporte: "No module named 'PIL'" en la compu del usuario): el armado no usa Pillow. Las imágenes
    vienen preparadas como DDS sin comprimir (A8R8G8B8, tools/arte/rasgos_mando.py) y acá solo se estiran a la medida
    de la textura del juego: cada píxel nuevo es el promedio del rectángulo que le toca del original."""
    h, w = struct.unpack_from("<II", data, 12)
    src = data[128:128 + w * h * 4]
    if (w, h) == (nw, nh):
        return data[:128 + w * h * 4]
    out = bytearray(nw * nh * 4)
    for y in range(nh):
        y0 = y * h // nh
        y1 = max(y0 + 1, (y + 1) * h // nh)
        for x in range(nw):
            x0 = x * w // nw
            x1 = max(x0 + 1, (x + 1) * w // nw)
            acc = [0, 0, 0, 0]
            n = 0
            for yy in range(y0, y1):
                fila = yy * w * 4
                for xx in range(x0, x1):
                    i = fila + xx * 4
                    acc[0] += src[i]
                    acc[1] += src[i + 1]
                    acc[2] += src[i + 2]
                    acc[3] += src[i + 3]
                    n += 1
            j = (y * nw + x) * 4
            out[j:j + 4] = bytes(v // n for v in acc)
    return cabecera_dds(nw, nh) + bytes(out)


def encajar_dds(data: bytes, nw: int, nh: int) -> bytes:
    """2026-12-18 (captura de los generales de Japón: "hay algo mal con el espaciado de los iconos"): los rasgos propios
    (las Casas, las Leyendas) son medallas cuadradas de 40x40 y el juego reserva 23x33 por rasgo, así que se pisaban
    con el de al lado. Se achica sin deformar (mismo ancho o alto que entre) y se centra con transparente alrededor."""
    h, w = struct.unpack_from("<II", data, 12)
    if (w, h) == (nw, nh):
        return data[:128 + w * h * 4]
    escala = min(nw / w, nh / h)
    aw, ah = max(1, round(w * escala)), max(1, round(h * escala))
    chica = estirar_dds(data, aw, ah)[128:]
    x0, y0 = (nw - aw) // 2, (nh - ah) // 2
    out = bytearray(nw * nh * 4)
    for y in range(ah):
        j = ((y0 + y) * nw + x0) * 4
        out[j:j + aw * 4] = chica[y * aw * 4:(y + 1) * aw * 4]
    return cabecera_dds(nw, nh) + bytes(out)


def cabecera_dds(w: int, h: int) -> bytes:
    flags = 0x1 | 0x2 | 0x4 | 0x1000 | 0x8
    cab = b"DDS " + struct.pack("<IIIIIII", 124, flags, h, w, w * 4, 0, 0) + b"\0" * 44
    cab += struct.pack("<IIIIIIII", 32, 0x41, 0, 32, 0x00FF0000, 0x0000FF00, 0x000000FF, 0xFF000000)
    return cab + struct.pack("<IIIII", 0x1000, 0, 0, 0, 0)


def escribir_a_medida(data: bytes, medida: tuple[int, int], dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(estirar_dds(data, *medida))


def aplicar_piel(ctx: BuildContext) -> int:
    """assets/ui/rasgos_piel/<ruta del juego>.dds -> la misma ruta en el mod, a la medida de la textura del juego.
    Solo texturas .dds del juego (los íconos y las piezas del panel lo son)."""
    base = ctx.spec.root.parent.joinpath(*PIEL)
    raiz = ctx.vanilla.root
    hechas = 0
    faltan: list[str] = []
    for arte in sorted(base.glob("**/*.dds")) if base.exists() else []:
        rel = arte.relative_to(base).as_posix()
        original = next((p for p in [raiz / rel] + sorted((raiz / "dlc").glob(f"*/{rel}")) if p.exists()), None)
        w, h = _dims(original) if original else (0, 0)
        if not (w and h):
            faltan.append(rel)
            continue
        escribir_a_medida(arte.read_bytes(), (w, h), ctx.mod_root / rel)
        ctx.track(ctx.mod_root / rel)
        hechas += 1
    if faltan:
        ctx.warn(f"rasgos de mando: {len(faltan)} texturas no existen en el juego instalado, no se usan: "
                 f"{', '.join(faltan[:10])}{' ...' if len(faltan) > 10 else ''}")
    return hechas
