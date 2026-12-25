"""Armas y tecnologías con nombre e imagen de cada facción (17_research.yaml ->
by_faction, pedido del usuario 2026-10-03).

El equipo y la tecnología son los mismos para todos; cambia lo que ve cada país:

  localisation  <TAG>_<equipo> y <TAG>_<tecnología>   "Fusil Espina II"
  interface     GFX_<TAG>_<equipo>_medium y GFX_<TAG>_<tecnología>_medium,
                desde assets/<estilo>/tech/<familia>.dds, al tamaño del ícono
                del juego (sin imagen, queda la del juego)

Los satélites usan el estilo de su señor; `inherit` asigna otros. Lo que solo
habilita una tecnología bloqueada por una unidad única no se toca (ya tiene el
nombre de la unidad). El reporte dice si el juego instalado usa esos nombres
por país (claves y sprites con prefijo de TAG), para saber que se ven.
"""

from __future__ import annotations

import re

from ..context import BuildContext
from ..pdx import Block, Quoted, parse_file, text as _text
from .unit_names import roman

SOURCE = "spec/17_research.yaml -> by_faction"
LOC_FILE = "meganations_faction_tech"
GFX_FILE = "interface/meganations_faction_tech.gfx"
TEX_DIR = "gfx/interface/technologies/meganations"


def emit(ctx: BuildContext) -> None:
    spec = (ctx.spec.raw.get("research_look") or {}).get("by_faction") or {}
    if not spec or ctx.vanilla is None:
        return
    families = spec["families"]
    names = spec["names"]
    inherit = spec.get("inherit") or {}
    single = spec.get("single_art") or {}
    for tag, fams in names.items():
        unknown = set(fams) - set(families)
        if unknown:
            from ..errors import SpecError
            raise SpecError(f"by_faction.names.{tag}: familias que no existen: {', '.join(sorted(unknown))}",
                            where=SOURCE)

    # Quién usa qué estilo
    style_of: dict = {}
    # 2026-11-01 (Japón y Gran Bretaña con armas propias): mientras no llegue la
    # imagen propia de una familia se usa la del estilo que tenían antes
    # (`inherit` o el señor), no la del juego
    art_fallback: dict = {}
    for c in ctx.spec.countries:
        if c.tag in names:
            style_of[c.tag] = c.tag
            if c.tag in inherit:
                art_fallback[c.tag] = inherit[c.tag]
            elif c.is_subject and c.overlord in names:
                art_fallback[c.tag] = c.overlord
        elif c.tag in inherit and isinstance(inherit[c.tag], dict):
            # 2026-10-28 (Japón): estilo por tipo de arma, p. ej. lo terrestre de la
            # HSN y lo naval y aéreo del SHD ({default, naval, air})
            style_of[c.tag] = {k: v for k, v in inherit[c.tag].items() if v in names}
        elif c.tag in inherit and inherit[c.tag] in names:
            style_of[c.tag] = inherit[c.tag]
        elif c.is_subject and c.overlord in names:
            style_of[c.tag] = c.overlord

    tree = ctx.vanilla.tech_tree()
    equipment = dict(ctx.vanilla.equipment())
    for info in tree.values():     # lo que habilita una tecnología también cuenta
        for e in info.get("enables") or ():
            equipment.setdefault(e, (e, 0))
    members = family_members(families, equipment)
    locks = ctx.data.get("tech_locks") or {}
    enabled_by: dict[str, list[str]] = {}
    for t, info in tree.items():
        for e in info.get("enables") or ():
            enabled_by.setdefault(e, []).append(t)

    def free(eq: str) -> list[str]:
        """Tecnologías (no únicas) que habilitan el equipo."""
        return [t for t in sorted(enabled_by.get(eq, [])) if t not in locks]

    repo = ctx.spec.root.parent
    textures = ctx.vanilla.gfx_textures()
    sizes = _Sizes(ctx, textures, equipment, tree)
    sprites = Block()
    written: dict[tuple[str, str, int, int], str] = {}
    counts = {"nombres": 0, "tecnologias": 0, "sprites": 0}
    for tag, style_spec in sorted(style_of.items(), key=lambda x: x[0]):
        named_techs: set[str] = set()
        mix = style_spec if isinstance(style_spec, dict) else {"default": style_spec}
        per_family = []
        for fam in families:
            style = mix.get(_family_kind(fam)) or mix.get("default")
            if style and fam in names.get(style, {}):
                per_family.append((fam, style, names[style][fam]))
        for fam, style, entry in per_family:
            # v2 (arte/armas_descripciones.yaml) primero; si no, la primera tanda
            style, base_art = _family_art(repo, style, fam, art_fallback.get(tag) if style == tag else None, names)
            one = _single_art(repo, single, style, fam)
            for eq, gen in members.get(fam, []):
                # 2026-10-24 (pedido del usuario: "las imágenes de los diseños no
                # progresan; pedidos nuevos para cada investigación"): una imagen
                # propia por generación (assets/<estilo>/armas/<familia>_<n>.dds,
                # pedida en arte/pedidos); mientras no llegue, la de la familia
                # las intermedias sin imagen propia toman la más cercana (empate: la anterior)
                have = {g: repo / "assets" / style / "armas" / f"{fam}_{g}.dds"
                        for g in range(2, gen + 8) if (repo / "assets" / style / "armas" / f"{fam}_{g}.dds").exists()}
                near = min([1] + list(have), key=lambda g: (abs(g - gen), g))
                art = have[near] if near in have else base_art
                look = near if near in have else None
                if one:
                    look, art = one
                if enabled_by.get(eq) and not free(eq):
                    continue      # de una unidad única
                en, es = f"{entry['en']} {roman(gen)}", f"{entry['es']} {roman(gen)}"
                for key in (f"{tag}_{eq}", f"{tag}_{eq}_short"):
                    ctx.loc.define_and_reference(key, en=en, es=es, file=LOC_FILE, origin=f"faction_tech:{tag}")
                counts["nombres"] += 1
                targets = [eq]
                for t in free(eq):
                    if t in named_techs:
                        continue      # habilita varios equipos: el primero le da el nombre
                    named_techs.add(t)
                    ctx.loc.define_and_reference(f"{tag}_{t}", en=en, es=es, file=LOC_FILE,
                                                 origin=f"faction_tech:{tag}")
                    counts["tecnologias"] += 1
                    targets.append(t)
                if art.exists():
                    for target in targets:
                        rel = _texture(ctx, art, style, fam, sizes.of(target), written, look)
                        sprites.add("spriteType", Block([("name", Quoted(f"GFX_{tag}_{target}_medium")),
                                                         ("texturefile", Quoted(rel))]))
                        counts["sprites"] += 1
    # Unidades únicas (2026-10-03: "¿no hay imagen única para el Gliptodonte?"):
    # assets/<TAG>/armas/<id>.dds -> su equipo y sus tecnologías bloqueadas,
    # para el país dueño (y nadie más, son solo suyas).
    for uu in ctx.data.get("uu_art") or []:
        art = repo / "assets" / uu["tag"] / "armas" / f"{uu['id']}.dds"
        if not art.exists():
            continue
        targets = ([uu["equipment"]] if uu.get("equipment") else []) + list(uu.get("techs") or [])
        level_of = {t: n for n, ts in (uu.get("levels") or {}).items() for t in ts}
        targets += [t for t in level_of if t not in targets and (t in equipment or t in tree)]
        for target in targets:
            # 2026-10-27 (captura del usuario: las tres del Centinela iguales): cada
            # nivel con su imagen si llegó; si no, la de la unidad
            n = level_of.get(target)
            own = repo / "assets" / uu["tag"] / "armas" / f"{uu['id']}_{n}.dds" if n else None
            if own is not None and own.exists():
                rel = _texture(ctx, own, uu["tag"], uu["id"], sizes.of(target), written, n)
            else:
                rel = _texture(ctx, art, uu["tag"], uu["id"], sizes.of(target), written)
            name = f"GFX_{uu['tag']}_{target}_medium"
            # la unidad única le gana a la imagen de la familia (el Gliptodonte
            # es el tanque moderno del EFE): un solo sprite con ese nombre
            sprites.entries = [(k, v) for k, v in sprites.entries
                               if not (isinstance(v, Block) and _text(v.get("name")) == name)]
            sprites.add("spriteType", Block([("name", Quoted(name)), ("texturefile", Quoted(rel))]))
            counts["sprites"] += 1
    # 2026-11-03 (captura del usuario: tecnologías del árbol con la imagen del
    # juego). Las líneas de una unidad única que los demás ven pero no pueden
    # investigar (hide_branch: false) se quedaban con la imagen del juego para
    # todos menos el dueño: ahora muestran la de la unidad, que es de quien es.
    visible = ctx.data.get("tech_locks_visible") or set()
    if visible:
        have = {_text(v.get("name")) for _, v in sprites.entries if isinstance(v, Block)}
        n_vis = 0
        for uu in ctx.data.get("uu_art") or []:
            for t in uu.get("techs") or []:
                if t not in visible or t not in tree:
                    continue
                own = _text(next((v.get("texturefile") for _, v in sprites.entries if isinstance(v, Block)
                                  and _text(v.get("name")) == f"GFX_{uu['tag']}_{t}_medium"), None) or "")
                if not own:
                    continue
                for c in ctx.spec.countries:
                    name = f"GFX_{c.tag}_{t}_medium"
                    if name in have:
                        continue
                    sprites.add("spriteType", Block([("name", Quoted(name)), ("texturefile", Quoted(own))]))
                    have.add(name)
                    counts["sprites"] += 1
                n_vis += 1
        if n_vis:
            ctx.note(f"armas por faccion: {n_vis} tecnologias de unidades unicas que los demas ven "
                     f"con la imagen de la unidad")
    # 2026-11-03: tecnologías que habilitan un equipo fuera de las familias (las
    # cubiertas de conversión de portaaviones) toman la imagen de una familia
    # (by_faction.tech_art: tecnología -> familia). No pisa una imagen que ya esté.
    tech_art = spec.get("tech_art") or {}
    if tech_art:
        have = {_text(v.get("name")) for _, v in sprites.entries if isinstance(v, Block)}
        for tag, style_spec in sorted(style_of.items(), key=lambda x: x[0]):
            mix = style_spec if isinstance(style_spec, dict) else {"default": style_spec}
            for tech, fam in sorted(tech_art.items()):
                name = f"GFX_{tag}_{tech}_medium"
                if tech not in tree or tech in locks or name in have or fam not in families:
                    continue
                style = mix.get(_family_kind(fam)) or mix.get("default")
                if not style or fam not in names.get(style, {}):
                    continue
                style, art = _family_art(repo, style, fam, art_fallback.get(tag) if style == tag else None, names)
                look, art = _single_art(repo, single, style, fam) or (None, art)
                if not art.exists():
                    continue
                rel = _texture(ctx, art, style, fam, sizes.of(tech), written, look)
                sprites.add("spriteType", Block([("name", Quoted(name)), ("texturefile", Quoted(rel))]))
                have.add(name)
                counts["sprites"] += 1
    # Equipo común (by_faction.shared, 2026-10-07: el tren): una imagen,
    # assets/COMUN/armas/<familia>.dds, para el equipo y sus tecnologías en
    # todos los países.
    shared = spec.get("shared") or {}
    for fam, members_of in family_members(shared, equipment).items():
        art = repo / "assets" / "COMUN" / "armas" / f"{fam}.dds"
        if not art.exists():
            continue
        targets = [t for eq, _ in members_of for t in [eq] + free(eq)]
        for target in dict.fromkeys(targets):
            rel = _texture(ctx, art, "COMUN", fam, sizes.of(target), written)
            for c in ctx.spec.countries:
                sprites.add("spriteType", Block([("name", Quoted(f"GFX_{c.tag}_{target}_medium")),
                                                 ("texturefile", Quoted(rel))]))
                counts["sprites"] += 1
    # Tecnologías comunes (2026-10-10, arte/tecnologias_descripciones.yaml):
    # assets/COMUN/tecnologias/<tecnología>.dds, la misma para todos los
    # países; `same_as` reusa la de otra. No pisa una imagen propia.
    techs_dir = repo / "assets" / "COMUN" / "tecnologias"
    if techs_dir.is_dir():
        have = {_text(v.get("name")) for _, v in sprites.entries if isinstance(v, Block)}
        arts = {p.stem: p for p in sorted(techs_dir.glob("*.dds"))}
        for alias, base in _tech_aliases(repo).items():
            if base in arts:
                arts.setdefault(alias, arts[base])
        n_techs = 0
        replaced: list[str] = []
        not_dds: list[str] = []
        for tech, art in sorted(arts.items()):
            if tech not in tree:
                continue
            rel = _texture(ctx, art, "COMUN", f"tec_{art.stem}", sizes.of(tech), written)
            n_techs += 1
            # 2026-10-11 (captura: "en el árbol aparece la imagen nueva pero en
            # la descripción todavía la vieja"): el detalle usa el sprite común
            # GFX_<tecnología>_medium. Como la imagen es la misma para todos, se
            # pisa el archivo del juego en su misma ruta (si es .dds).
            vanilla_tex = textures.get(f"GFX_{tech}_medium")
            if vanilla_tex and vanilla_tex.lower().endswith(".dds"):
                dest = ctx.mod_root / vanilla_tex
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes((ctx.mod_root / rel).read_bytes())
                ctx.track(dest)
                replaced.append(tech)
            elif vanilla_tex:
                not_dds.append(tech)
            for c in ctx.spec.countries:
                name = f"GFX_{c.tag}_{tech}_medium"
                if name in have:
                    continue
                sprites.add("spriteType", Block([("name", Quoted(name)), ("texturefile", Quoted(rel))]))
                counts["sprites"] += 1
        ctx.note(f"tecnologias comunes: {n_techs} con imagen ({len(arts)} en assets/COMUN/tecnologias); "
                 f"{len(replaced)} tambien en el detalle (archivo del juego reemplazado)"
                 + (f"; sin reemplazo (no es .dds): {', '.join(not_dds[:10])}" if not_dds else ""))
    # los diseños de arranque (history.py) llevan el ícono propio si existe
    ctx.data["faction_sprites"] = {_text(v.get("name")) for _, v in sprites.entries if isinstance(v, Block)}
    if sprites.entries:
        ctx.write_script(GFX_FILE, Block([("spriteTypes", sprites)]), source=SOURCE)
        _designer_icons(ctx, sorted(style_of), sprites, equipment)
    ctx.note(f"armas por faccion: {counts['nombres']} nombres de equipo y {counts['tecnologias']} de tecnologia "
             f"para {len(style_of)} paises ({len(names)} estilos); {counts['sprites']} iconos propios "
             f"({len(written)} imagenes)")
    _probe(ctx, members, enabled_by)


def _family_art(repo, style: str, fam: str, fb, names: dict):
    """(estilo, imagen) de una familia: v2 (armas/) o la primera tanda (tech/);
    si el país todavía no tiene la suya, la del estilo que heredaba (`fb`)."""
    base_art = repo / "assets" / style / "armas" / f"{fam}.dds"
    if not base_art.exists():
        base_art = repo / "assets" / style / "tech" / f"{fam}.dds"
    if fb is not None and not base_art.exists():
        fb_style = (fb.get(_family_kind(fam)) or fb.get("default")) if isinstance(fb, dict) else fb
        if fb_style in names:
            style = fb_style
            base_art = repo / "assets" / style / "armas" / f"{fam}.dds"
            if not base_art.exists():
                base_art = repo / "assets" / style / "tech" / f"{fam}.dds"
    return style, base_art


def _single_art(repo, single: dict, style: str, fam: str):
    """(generación, imagen) si la familia muestra un solo ícono en todos los
    niveles (by_faction.single_art), para que coincida con el modelo del mapa."""
    gen = (single.get(style) or {}).get(fam)
    if not gen:
        return None
    path = repo / "assets" / style / "armas" / f"{fam}_{gen}.dds"
    return (gen, path) if path.exists() else None


def _tech_aliases(repo) -> dict[str, str]:
    """arte/tecnologias_descripciones.yaml: tecnología -> la que le presta la
    imagen (`same_as`, la variante de otra expansión)."""
    import yaml
    path = repo / "arte" / "tecnologias_descripciones.yaml"
    data = yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {}
    return {t: d["same_as"] for g in ((data or {}).get("groups") or {}).values()
            for t, d in (g.get("techs") or {}).items() if isinstance(d, dict) and d.get("same_as")}


GRAPHIC_DB = ("gfx", "interface", "equipmentdesigner", "graphic_db")
_PICTURE = re.compile(r"^GFX_|\.(dds|tga|png)$", re.IGNORECASE)


def _designer_icons(ctx: BuildContext, tags: list[str], sprites: Block, equipment: dict) -> None:
    """Las imágenes propias, elegibles en los diseñadores (2026-10-09: "la
    imagen de los aviones aparece en el diseño de arranque pero no se mantiene
    si lo actualizás, y no hay forma de elegirla"). El diseñador toma sus
    íconos de la base de imágenes del juego (graphic_db), por país. Se copia
    el bloque de un país del juego como plantilla, se le pone el TAG de cada
    país del mod y, en cada lista de íconos cuya categoría es un arquetipo o
    un equipo con imagen propia (small_plane_airframe, light_tank_chassis...),
    las nuestras van primero. El resto de la plantilla queda igual."""
    import copy
    folder = ctx.vanilla.root.joinpath(*GRAPHIC_DB)
    files = sorted(folder.glob("*.txt")) if folder.is_dir() else []
    if not files:
        ctx.note("disenadores: el juego no tiene " + "/".join(GRAPHIC_DB) + "; los iconos propios no se pueden elegir")
        return
    # sprite propio -> textura, y por país: categoría (arquetipo, equipo o raíz) -> sprites
    own: dict[str, dict[str, list[tuple[str, str]]]] = {}
    for _, sp in sprites.entries:
        if not isinstance(sp, Block):
            continue
        name, tex = _text(sp.get("name")), _text(sp.get("texturefile"))
        m = re.match(r"^GFX_([A-Z][A-Z0-9]{2})_(.+)_medium$", name)
        if not m or m.group(2) not in equipment:
            continue
        tag, eq = m.group(1), m.group(2)
        archetype = equipment[eq][0] or eq
        for cat in {archetype, eq, re.sub(r"_\d+$", "", eq)}:
            lst = own.setdefault(tag, {}).setdefault(cat, [])
            if tex not in {t for _, t in lst}:     # una por imagen (las generaciones la comparten)
                lst.append((name, tex))
    tag_rx = re.compile(r"^[A-Z][A-Z0-9]{2}$")
    vanilla_tags = {t for t in ctx.vanilla.country_tags() if t not in tags}

    def is_tag(k) -> bool:
        return isinstance(k, str) and k not in tags and (k in vanilla_tags or bool(tag_rx.match(k)))

    report = []
    for path in files:
        try:
            parsed = parse_file(path)
        except ValueError:
            report.append(f"{path.name}: no se pudo leer")
            continue
        # los bloques por país pueden estar arriba o dentro de un envoltorio
        wrapper, holder = None, parsed
        if not any(is_tag(k) for k, v in parsed.entries if isinstance(v, Block)):
            for k, v in parsed.entries:
                if isinstance(v, Block) and any(is_tag(kk) for kk, vv in v.entries if isinstance(vv, Block)):
                    wrapper, holder = k, v
                    break
        candidates = [(k, v) for k, v in holder.entries if isinstance(v, Block) and is_tag(k)]
        if not candidates:
            keys = sorted({str(k) for k, _ in parsed.entries})[:8]
            report.append(f"{path.name}: sin bloques por pais (arriba: {', '.join(keys)})")
            continue
        # plantilla: el país con más íconos
        template_tag, template = max(candidates, key=lambda kv: _count_pictures(kv[1]))
        out = Block()
        lists = 0
        for tag in tags:
            mine = own.get(tag) or {}
            if not mine:
                continue
            block = copy.deepcopy(template)
            n = _add_own(block, mine, [])
            if n:
                out.add(tag, block)
                lists += n
        cats = sorted({str(k) for k, v in template.entries if isinstance(v, Block)})[:10]
        if out.entries:
            body = Block([(wrapper, out)]) if wrapper else out
            ctx.write_script("/".join(GRAPHIC_DB) + f"/meganations_{path.name}", body, source=SOURCE)
        report.append(f"{path.name}: plantilla {template_tag} ({', '.join(cats)}); "
                      f"{len(out.entries)} paises con iconos propios en {lists} listas")
    # 2026-10-24 (pedido del usuario: "las imágenes del equipo naval cambian a las de
    # vainilla"): el juego no trae lista de íconos para barcos, pero la base de
    # imágenes acepta cualquier tipo de equipo (graphic_db/_documentation.info:
    # "Associates equipment archetypes and/or types with a GFX entry"). Sin lista,
    # cada diseño nuevo tomaba la imagen de vainilla; con esta, los cascos de cada
    # país arrancan con la suya.
    ships = Block()
    n_ships = 0
    # error.log 2026-10-25 ("Unknown equipment type: ship_hull_super_heavy"): solo equipos
    # que el juego define en common/units/equipment (no los que solo nombra una tecnología)
    real = set(ctx.vanilla.equipment())
    for tag in tags:
        mine = {cat: lst for cat, lst in (own.get(tag) or {}).items() if cat.startswith("ship_hull") and cat in real}
        if not mine:
            continue
        block = Block()
        for cat in sorted(mine):
            block.add(cat, Block([("pool", Block([("icons", Block([(None, name) for name, _ in mine[cat]]))]))]))
            n_ships += 1
        ships.add(tag, block)
    if ships.entries:
        ctx.write_script("/".join(GRAPHIC_DB) + "/meganations_00_ship_icons.txt", ships, source=SOURCE)
        report.append(f"meganations_00_ship_icons.txt (barcos, propia): {len(ships.entries)} paises, {n_ships} listas")
    ctx.note("disenadores (iconos elegibles): " + " | ".join(report))


NAVAL_FAMILIES = {"destroyer", "cruiser", "capital", "carrier", "submarine"}


def _family_kind(fam: str) -> str:
    """naval, air o land (para heredar el estilo por tipo de arma)."""
    if fam in NAVAL_FAMILIES:
        return "naval"
    if fam.endswith("_plane"):
        return "air"
    return "land"


def _count_pictures(block: Block) -> int:
    n = 0
    for k, v in block.entries:
        if isinstance(v, Block):
            n += _count_pictures(v)
        elif k is None and _PICTURE.search(_text(v)):
            n += 1
    return n


def _add_own(block: Block, mine: dict, path: list[str]) -> int:
    """En cada lista de íconos de `block`, las imágenes propias de su
    categoría (la clave más cercana que sea un arquetipo o equipo) primero."""
    n = 0
    items = [v for k, v in block.entries if k is None]
    if items and len(items) == len(block.entries) and any(_PICTURE.search(_text(v)) for v in items):
        cat = next((c for c in reversed(path) if c in mine), None)
        if cat:
            textures = any(_text(v).lower().endswith((".dds", ".tga", ".png")) for v in items)
            quoted = any(isinstance(v, Quoted) for v in items)
            new = []
            for name, tex in mine[cat]:
                val = tex if textures else name
                new.append((None, Quoted(val) if quoted else val))
            have = {_text(v) for v in items}
            block.entries[:0] = [e for e in new if _text(e[1]) not in have]
            return 1
        return 0
    for k, v in block.entries:
        if isinstance(v, Block):
            n += _add_own(v, mine, path + [str(k)])
    return n


def family_members(families: dict, equipment: dict) -> dict[str, list[tuple[str, int]]]:
    """familia -> [(equipo, generación)], generación 1, 2, 3... dentro de cada
    raíz (light_tank_chassis_0 -> 1). Solo equipos concretos, no arquetipos."""
    out: dict[str, list[tuple[str, int]]] = {}
    for fam, f in families.items():
        by_stem: dict[str, list[tuple[int, str]]] = {}
        for eq, (archetype, _) in equipment.items():
            if archetype is None:
                continue
            for order, pattern in enumerate(f["match"]):
                m = re.match(pattern, eq)
                if m:
                    num = m.group(1) if m.re.groups else ""
                    # `line`: una sola línea aunque cambie el prefijo (2026-10-21: el
                    # vehículo blindado de 1918 es gw_armored_car_equipment, sin número,
                    # y los siguientes armored_car_equipment_1, _2)
                    stem = f.get("line") or eq[:m.start(1)]
                    by_stem.setdefault(stem, []).append(((order, int(num) if num else 0), eq))
                    break
        found = []
        for stem in sorted(by_stem):
            for gen, (_, eq) in enumerate(sorted(by_stem[stem]), start=1):
                found.append((eq, gen))
        out[fam] = found
    return out


# 2026-10-03 (captura del usuario: "algunas imágenes son gigantes"): sin la
# medida del ícono del juego la imagen quedaba en 300x200 y tapaba la fila de
# al lado. Si el sprite exacto no se puede leer (muchos están dentro de los zip
# de las expansiones), se usa la medida más común de los íconos de equipo o de
# tecnología del juego, y si tampoco, una fija.
# 2026-10-06 (captura: "las imágenes están perfectas pero la escala es un poco
# chica"): respaldo más grande y se recorta el borde transparente de la imagen
# antes de encajarla. 17_research -> by_faction.icon_size pisa estos valores y
# `scale` agranda o achica todo.
FALLBACK_EQUIPMENT = (160, 72)
FALLBACK_TECH = (100, 50)


class _Sizes:
    def __init__(self, ctx: BuildContext, textures: dict, equipment: dict, tree: dict):
        from .menu import _texture_dims
        self.ctx, self.textures, self.tree = ctx, textures, tree
        self.archetype = {e: a for e, (a, _) in equipment.items() if a}
        self._dims = _texture_dims
        self._cache: dict[str, tuple[int, int]] = {}
        eq_keys = set(equipment) | {a for a in self.archetype.values()}
        pat = re.compile(r"^GFX_(?:[A-Z]{3}_)?(\w+?)_medium$")
        eq_sizes, tech_sizes = [], []
        for name, tex in textures.items():
            m = pat.match(name)
            if not m or m.group(1) not in eq_keys and m.group(1) not in tree:
                continue
            d = self._read(tex)
            if d[0] and d[1]:
                (eq_sizes if m.group(1) in eq_keys else tech_sizes).append(d)
        conf = ((ctx.spec.raw.get("research_look") or {}).get("by_faction") or {}).get("icon_size") or {}
        self.scale = float(conf.get("scale", 1.0))
        # la medida del juego manda (reporte 2026-10-06: 146x54); icon_size es el respaldo
        self.default_eq = _most_common(eq_sizes) or tuple(conf.get("equipment") or ()) or FALLBACK_EQUIPMENT
        self.default_tech = _most_common(tech_sizes) or tuple(conf.get("tech") or ()) or FALLBACK_TECH
        ctx.note(f"armas por faccion: tamano de los iconos {self.default_eq[0]}x{self.default_eq[1]} (equipo, "
                 f"{len(eq_sizes)} del juego) y {self.default_tech[0]}x{self.default_tech[1]} (tecnologia, "
                 f"{len(tech_sizes)} del juego)")

    def _read(self, tex: str) -> tuple[int, int]:
        if tex not in self._cache:
            self._cache[tex] = self._dims(self.ctx, tex)
        return self._cache[tex]

    def of(self, target: str) -> tuple[int, int]:
        w, h = self._of(target)
        # 2026-10-27 (captura del usuario: fusiles, lanzadores y artillería chicos
        # en su recuadro; los tanques bien): el sprite del juego de esas armas es
        # más chico que el recuadro. Los íconos anchos (tarjetas de equipo) van
        # todos a la medida grande; los cuadrados (tecnologías chicas) quedan.
        dw, dh = self.default_eq
        if h and w / h >= 1.5 and (w < dw or h < dh):
            w, h = max(w, dw), max(h, dh)
        return max(1, round(w * self.scale)), max(1, round(h * self.scale))

    def _of(self, target: str) -> tuple[int, int]:
        names = [f"GFX_{target}_medium"]
        names += sorted(n for n in self.textures if n.endswith(f"_{target}_medium") and n.startswith("GFX_"))
        if target in self.archetype:
            names.append(f"GFX_{self.archetype[target]}_medium")
        for n in names:
            if n in self.textures:
                d = self._read(self.textures[n])
                if d[0] and d[1]:
                    return d
        return self.default_tech if target in self.tree and target not in self.archetype else self.default_eq


def _most_common(sizes: list[tuple[int, int]]) -> tuple[int, int] | None:
    if not sizes:
        return None
    from collections import Counter
    return Counter(sizes).most_common(1)[0][0]


def _fit(data: bytes, w: int, h: int, nw: int, nh: int) -> bytes:
    """Encaja la imagen entera en nw x nh (sin cortar), centrada, con fondo
    transparente; promedia los píxeles al achicar. DDS A8R8G8B8 sin comprimir
    (el que escribe art.write_dds)."""
    import struct
    body = data[128:128 + w * h * 4]
    # recorte del borde transparente: el arma llena el ícono
    xs0, ys0, xs1, ys1 = w, h, -1, -1
    for y in range(0, h):
        row = body[y * w * 4:(y + 1) * w * 4]
        alphas = row[3::4]
        if max(alphas) > 16:
            ys0, ys1 = min(ys0, y), y
            first = next(i for i, a in enumerate(alphas) if a > 16)
            last = len(alphas) - 1 - next(i for i, a in enumerate(reversed(alphas)) if a > 16)
            xs0, xs1 = min(xs0, first), max(xs1, last)
    if xs1 >= xs0 and ys1 >= ys0 and (xs1 - xs0 + 1, ys1 - ys0 + 1) != (w, h):
        cw, ch = xs1 - xs0 + 1, ys1 - ys0 + 1
        body = b"".join(body[(y * w + xs0) * 4:(y * w + xs1 + 1) * 4] for y in range(ys0, ys1 + 1))
        w, h = cw, ch
    scale = min(nw / w, nh / h)
    sw, sh = max(1, round(w * scale)), max(1, round(h * scale))
    ox, oy = (nw - sw) // 2, (nh - sh) // 2
    out = bytearray(nw * nh * 4)
    for y in range(sh):
        y0, y1 = y * h // sh, max(y * h // sh + 1, (y + 1) * h // sh)
        for x in range(sw):
            x0, x1 = x * w // sw, max(x * w // sw + 1, (x + 1) * w // sw)
            acc = [0, 0, 0, 0]
            n = 0
            for yy in range(y0, y1):
                row = yy * w * 4
                for xx in range(x0, x1):
                    i = row + xx * 4
                    a = body[i + 3]
                    acc[0] += body[i] * a
                    acc[1] += body[i + 1] * a
                    acc[2] += body[i + 2] * a
                    acc[3] += a
                    n += 1
            o = ((y + oy) * nw + x + ox) * 4
            if acc[3]:
                out[o:o + 4] = bytes((acc[0] // acc[3], acc[1] // acc[3], acc[2] // acc[3], acc[3] // n))
    header = bytearray(data[:128])
    struct.pack_into("<III", header, 12, nh, nw, nw * 4)
    return bytes(header) + bytes(out)


def _texture(ctx: BuildContext, art, style: str, fam: str, size: tuple[int, int],
             written: dict, gen: int | None = None) -> str:
    """La imagen de la familia al tamaño del ícono del juego (una por tamaño y,
    si es la imagen propia de una generación, una por generación)."""
    from .menu import _dims
    nw, nh = size
    key = (style, fam, nw, nh) + ((gen,) if gen else ())
    if key in written:
        return written[key]
    data = art.read_bytes()
    w, h = _dims(data)
    if (nw, nh) != (w, h) and w and h:
        data = _fit(data, w, h, nw, nh)
    suffix = f"_{gen}" if gen else ""
    rel = f"{TEX_DIR}/{style}_{fam}{suffix}_{nw}x{nh}.dds"
    dest = ctx.mod_root / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    ctx.track(dest)
    written[key] = rel
    return rel


def _probe(ctx: BuildContext, members: dict, enabled_by: dict) -> None:
    """¿El juego instalado usa nombres e íconos por país? Si trae alguno
    (GER_infantry_equipment_1, GFX_GER_..._medium), los nuestros se ven."""
    eqs = [eq for fam in members.values() for eq, _ in fam]
    techs = sorted({t for eq in eqs for t in enabled_by.get(eq, [])})
    tags = ("GER", "SOV", "ENG", "USA", "FRA", "ITA", "JAP")
    loc_eq = ctx.vanilla.localisation("english", {f"{t}_{e}" for t in tags for e in eqs})
    loc_tech = ctx.vanilla.localisation("english", {f"{t}_{x}" for t in tags for x in techs})
    gfx = ctx.vanilla.gfx_names()
    pat = re.compile(r"^GFX_[A-Z]{3}_(.+)_medium$")
    gfx_eq = sorted(n for n in gfx if (m := pat.match(n)) and m.group(1) in set(eqs))
    gfx_tech = sorted(n for n in gfx if (m := pat.match(n)) and m.group(1) in set(techs))
    ctx.note("armas por faccion, que usa el juego por pais: "
             f"nombres de equipo {len(loc_eq)} (ej. {', '.join(sorted(loc_eq)[:3]) or '-'}); "
             f"nombres de tecnologia {len(loc_tech)} (ej. {', '.join(sorted(loc_tech)[:3]) or '-'}); "
             f"iconos de equipo {len(gfx_eq)} (ej. {', '.join(gfx_eq[:3]) or '-'}); "
             f"iconos de tecnologia {len(gfx_tech)} (ej. {', '.join(gfx_tech[:3]) or '-'})")
