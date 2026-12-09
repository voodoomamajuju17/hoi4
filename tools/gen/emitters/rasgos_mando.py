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
  3. Imagen: assets/ui/rasgos_piel/<ruta del juego>.png (dibujado por tools/arte/rasgos_mando.py) se escribe sobre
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
    if mods.entries:
        tb.add(contenedor, mods)
    for terreno, valores in (r.get("terreno") or {}).items():
        if terreno in SITUACIONES and terreno not in tenia:
            avisos.append(f"{r['id']}: el rasgo del juego no usa '{terreno}'; ese bloque no se pone")
            continue
        if terreno not in TERRENOS + SITUACIONES:
            avisos.append(f"{r['id']}: terreno desconocido '{terreno}'")
            continue
        tb.add(terreno, pdx.Block([(k, v) for k, v in valores.items() if k in TERRENO_CLAVES]))
    return avisos


def emit(ctx: BuildContext) -> None:
    spec = ctx.spec.raw.get("rasgos_mando") or {}
    rasgos = {r["id"]: r for r in spec.get("rasgos") or []}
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

    # 1. efectos
    carpeta = ctx.vanilla.root / "common" / "unit_leader"

    def documentado(clave: str):
        return ctx.vanilla.is_documented("modifiers", clave)

    vistos: set[str] = set()
    renombrados = 0
    for path in sorted(carpeta.glob("*.txt")) if carpeta.is_dir() else []:
        try:
            raiz = pdx.parse_file(path)
        except ValueError as exc:
            ctx.warn(f"rasgos de mando: {path.name} no se pudo leer ({exc}); queda el del juego")
            continue
        tocado = False
        for bloque in raiz.get_all("leader_traits"):
            if not isinstance(bloque, pdx.Block):
                continue
            for i, (k, v) in enumerate(bloque.entries):
                if k in rasgos and isinstance(v, pdx.Block):
                    for aviso in reescribir(v, rasgos[k], documentado):
                        ctx.warn(f"rasgos de mando: {aviso}")
                    vistos.add(k)
                    tocado = True
            for viejo, nuevo in renombrar.items():
                for i, (k, v) in enumerate(bloque.entries):
                    if k == viejo:
                        bloque.entries[i] = (nuevo, v)
                        renombrados += 1
                        tocado = True
                n = _renombrar(bloque, viejo, nuevo)
                renombrados += n
                tocado = tocado or bool(n)
        if tocado:
            ctx.write_script(f"common/unit_leader/{path.name}", raiz, source=SOURCE)
    faltan = sorted(set(rasgos) - vistos)
    if faltan:
        ctx.note(f"rasgos de mando: el juego instalado no trae {', '.join(faltan)} (se saltean)")
    ctx.note(f"rasgos de mando: {len(vistos)} rasgos con efectos nuevos; {renombrados} nombres cambiados")

    # el rasgo renombrado necesita su sprite: usa la textura del viejo (que la piel reemplaza)
    if renombrar:
        from .ui_skin import sprite_table
        tabla = sprite_table(ctx.vanilla.root)
        sprites = pdx.Block()
        for viejo, nuevo in renombrar.items():
            info = tabla.get(f"GFX_trait_{viejo}")
            if info and info["textures"]:
                sprites.add("spriteType", pdx.Block([("name", pdx.Quoted(f"GFX_trait_{nuevo}")),
                                                     ("texturefile", pdx.Quoted(info["textures"][0]))]))
        if sprites.entries:
            ctx.write_script("interface/meganations_rasgos_mando.gfx", pdx.Block([("spriteTypes", sprites)]),
                             source=SOURCE)

    # 3. imagen
    hechas = aplicar_piel(ctx)
    ctx.note(f"rasgos de mando: {hechas} texturas del panel y de los íconos (assets/ui/rasgos_piel)")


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


def escribir_dds(img, dest: Path) -> None:
    """DDS sin comprimir A8R8G8B8, sin mipmaps (la interfaz no los usa)."""
    img = img.convert("RGBA")
    w, h = img.size
    flags = 0x1 | 0x2 | 0x4 | 0x1000 | 0x8
    cab = b"DDS " + struct.pack("<IIIIIII", 124, flags, h, w, w * 4, 0, 0) + b"\0" * 44
    cab += struct.pack("<IIIIIIII", 32, 0x41, 0, 32, 0x00FF0000, 0x0000FF00, 0x000000FF, 0xFF000000)
    cab += struct.pack("<IIIII", 0x1000, 0, 0, 0, 0)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(cab + img.tobytes("raw", "BGRA"))


def aplicar_piel(ctx: BuildContext) -> int:
    from PIL import Image
    base = ctx.spec.root.parent.joinpath(*PIEL)
    raiz = ctx.vanilla.root
    hechas = 0
    faltan: list[str] = []
    for arte in sorted(base.glob("**/*.png")) if base.exists() else []:
        rel = arte.relative_to(base).with_suffix("")
        destino = None
        for ext in (".dds", ".png", ".tga"):
            cand = rel.with_suffix(ext).as_posix()
            for p in [raiz / cand] + sorted((raiz / "dlc").glob(f"*/{cand}")):
                if p.exists():
                    destino = (cand, p)
                    break
            if destino:
                break
        if not destino:
            faltan.append(rel.as_posix())
            continue
        cand, original = destino
        w, h = _dims(original)
        if not (w and h):
            faltan.append(cand)
            continue
        img = Image.open(arte).convert("RGBA")
        if img.size != (w, h):
            img = img.resize((w, h), Image.LANCZOS)
        salida = ctx.mod_root / cand
        salida.parent.mkdir(parents=True, exist_ok=True)
        if cand.endswith(".dds"):
            escribir_dds(img, salida)
        elif cand.endswith(".png"):
            img.save(salida)
        else:
            img.save(salida, format="TGA")
        ctx.track(salida)
        hechas += 1
    if faltan:
        ctx.warn(f"rasgos de mando: {len(faltan)} texturas no existen en el juego instalado, no se usan: "
                 f"{', '.join(faltan[:10])}{' ...' if len(faltan) > 10 else ''}")
    return hechas
