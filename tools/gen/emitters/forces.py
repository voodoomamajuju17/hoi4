"""Armada y aviación de arranque: herencia de las flotas y alas de 1936.

Produce:
  history/units/<TAG>_2100_naval.txt   flotas + variantes de barcos
  history/units/<TAG>_2100_air.txt     alas aéreas + variantes de aviones
y deja en ctx.data["naval_oob"] / ["air_oob"] los nombres para la historia.

No se inventa ningún barco: los barcos del juego necesitan variantes con
módulos, y un campo mal escrito ahí rompe la carga. Se leen los OOB navales y
aéreos vanilla (los que cada país vanilla carga con set_naval_oob /
set_air_oob; si hay versión de DLC "mtg" y "legacy", se usa la de DLC) y cada
flota o ala pasa al país del mod que ahora tiene su base:

  flota -> dueño del state de su naval_base (o de su primer task_force)
  ala   -> dueño del state donde está basada

Solo cuentan los OOB de arranque (1936): los set_naval_oob / set_air_oob
dentro de bloques con fecha (1939...) son de otros bookmarks y duplicarían
todo. Un ala en un state sin base aérea (el juego lo rechaza) se muda a la
base aérea más grande del mismo país; si no tiene ninguna, se descarta.

Lo que queda en territorio de la Anarquía se descarta.

Recorte (13_military.yaml -> forces): sobrevive la fracción `keep`. Barcos:
se recorren en orden y se queda uno de cada 1/keep (así se mantiene la mezcla
de tipos); los task_force y flotas vacíos desaparecen. Solo los países de
`navies` tienen flota. Aviones: cada cantidad se multiplica por keep; si un
país queda con menos de `min_planes`, su entrada más grande se sube hasta
ese piso (sin pasar lo que tenía en 1936). Aviones: las variantes del
instant_effect de cada archivo se copian a cada país que hereda algo de él.
Barcos: el diseño de cada barco (su version_name) se busca en todo el juego
(archivos de flota e historia de los países) y se copia sin name_group.
owner y creator pasan al país nuevo.
"""

from __future__ import annotations

import copy
import re
from collections import defaultdict

from ..context import BuildContext
from ..pdx import Block, Quoted, banner_for, parse_file, render
from .military import faction_kind

SOURCE = "flotas y alas vanilla de 1936, reasignadas por 08_territory.yaml"

_DATE_KEY = re.compile(r"^\d{1,4}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?$")


def emit(ctx: BuildContext) -> None:
    assignment = ctx.data.get("territory")
    if ctx.vanilla is None or assignment is None:
        return
    kinds = {c.tag: faction_kind(c) for c in ctx.spec.countries}
    receivers = {t for t, k in kinds.items() if k in ("meganation", "satellite")}
    cut = (ctx.spec.raw.get("military") or {}).get("forces") or {}
    keep = float(cut.get("keep", 1.0))
    navies = set(cut["navies"]) if "navies" in cut else receivers
    min_planes = int(cut.get("min_planes", 0))
    ship_definition = cut.get("ship_definition")      # p.ej. destroyer: solo ese tipo de barco
    raw_max = cut.get("max_ships", 0) or 0              # tope por país (número o {TAG: n, default: n})
    max_of = (lambda t: int(raw_max.get(t, raw_max.get("default", 0)) or 0)) if isinstance(raw_max, dict) \
        else (lambda t: int(raw_max))
    max_ships = any(max_of(t) for t in navies)
    with_air = bool(cut.get("air", True))
    unknown = navies - receivers
    if unknown:
        ctx.warn(f"armada: {', '.join(sorted(unknown))} en forces.navies no es meganacion ni satelite; se ignora.")
    prov_state = {p: s.id for s in ctx.vanilla.states() for p in s.provinces}
    air_base = {s.id: (s.buildings or {}).get("air_base", 0) for s in ctx.vanilla.states()}
    best_base: dict[str, int] = {}
    for sid, tag in sorted(assignment.items()):
        if air_base.get(sid, 0) > air_base.get(best_base.get(tag), 0):
            best_base[tag] = sid

    # 2026-11-01 (regla "Japón descolonizado"): Japón (ZJP) existe en el mapa desde el
    # arranque, pero las flotas y aviones de 1936 basados ahí siguen siendo de la HSN
    # (forces.owner_remap: {ZJP: HSN}); se mudan a la mejor base propia de la HSN.
    remap = cut.get("owner_remap") or {}

    def raw_owner(prov) -> str | None:
        sid = prov_state.get(_int(prov))
        return assignment.get(sid) if sid is not None else None

    def owner_of_province(prov) -> str | None:
        tag = raw_owner(prov)
        tag = remap.get(tag, tag)
        return tag if tag in receivers else None

    def owner_of_state(sid) -> str | None:
        tag = assignment.get(_int(sid))
        tag = remap.get(tag, tag)
        return tag if tag in receivers else None
    mudar: list[Block] = []

    naval_files, air_files = _vanilla_oob_files(ctx)
    # Flotas que quedan guardadas para un evento (2026-10-10: la república
    # pirata de Australia): las de 1936 basadas en su territorio no se
    # descartan, se guardan aparte y el evento las carga con load_oob.
    pirates_cfg = cut.get("pirate_fleets") or {}
    pirate_fleets: dict[str, Block] = defaultdict(Block)
    # 2026-10-08 ("el acorazado orgullo de la flota esta vacio"): los diseños
    # de barcos no estaban en el instant_effect de los archivos de flota; sin
    # diseño el juego arma el casco pelado. Se buscan en todos lados.
    ship_variants = _ship_variant_index(ctx, naval_files)
    fleets: dict[str, Block] = defaultdict(Block)
    wings: dict[str, dict[int, Block]] = defaultdict(dict)
    air_variants: dict[str, list] = defaultdict(list)
    ships = defaultdict(int)
    planes = defaultdict(int)
    dropped = 0
    moved = 0
    capital_pool: list[Block] = []   # buques capitales de 1936, de cualquier dueño

    # 2026-10-28 (Japón): copia de barcos de un país de 1936 para un país que nace en la
    # partida (13_military -> forces.reserved_fleets: {TAG: {from, definition, copies, name}}).
    # No se le sacan a nadie: es una copia que el evento carga con load_oob.
    reserved_cfg = cut.get("reserved_fleets") or {}
    if reserved_cfg:
        pirates_cfg = dict(pirates_cfg)
        for rtag, rc in reserved_cfg.items():   # el efecto existe siempre (vacío si no hay barcos)
            pirates_cfg.setdefault(rtag, {"name": rc.get("name", f"{rtag}_flota"), "copies": rc.get("copies", 1)})
    for path in naval_files:
        root = _safe_parse(ctx, path)
        if root is None:
            continue
        units = root.get("units")
        if not isinstance(units, Block):
            continue
        for rtag, rc in reserved_cfg.items():
            if not path.name.upper().startswith(str(rc.get("from", "")).upper() + "_"):
                continue
            for key, fleet in units.entries:
                if key != "fleet" or not isinstance(fleet, Block):
                    continue
                kept = copy.deepcopy(fleet)
                want = rc.get("definition")
                for tf_key, tf in kept.entries:
                    if tf_key == "task_force" and isinstance(tf, Block) and want:
                        tf.entries = [(k, v) for k, v in tf.entries
                                      if k != "ship" or (isinstance(v, Block) and _text(v.get("definition")) == want)]
                kept.entries = [(k, v) for k, v in kept.entries
                                if k != "task_force" or (isinstance(v, Block) and _count(v, "ship"))]
                if _count(kept, "ship"):
                    _retag(kept, rtag)
                    pirate_fleets[rtag].add("fleet", kept)

        for ship in _ships_in(units):
            if _text(ship.get("definition")) in CAPITALS:
                capital_pool.append(copy.deepcopy(ship))
        for key, fleet in units.entries:
            if key != "fleet" or not isinstance(fleet, Block):
                continue
            base = fleet.get("naval_base")
            if base is None:
                tf = fleet.get("task_force")
                base = tf.get("location") if isinstance(tf, Block) else None
            tag = owner_of_province(_text(base)) if base is not None else None
            if tag is None or tag not in navies:
                if tag in pirates_cfg:
                    kept_fleet = copy.deepcopy(fleet)
                    _retag(kept_fleet, tag)
                    pirate_fleets[tag].add("fleet", kept_fleet)
                dropped += 1
                continue
            _retag(fleet, tag)
            if raw_owner(_text(base)) in remap:
                mudar.append(fleet)
            fleets[tag].add("fleet", fleet)
            ships[tag] += _count(fleet, "ship")

    for path in (air_files if with_air else []):
        root = _safe_parse(ctx, path)
        if root is None:
            continue
        air = root.get("air_wings")
        if not isinstance(air, Block):
            continue
        used_by = set()
        for sid, wing in air.entries:
            if not isinstance(wing, Block):
                continue
            tag = owner_of_state(sid)
            if tag is None:
                dropped += 1
                continue
            sid = _int(sid)
            if assignment.get(sid) in remap and tag in best_base:
                sid = best_base[tag]
                moved += 1
            elif air_base.get(sid, 0) <= 0:
                if tag not in best_base:
                    dropped += 1
                    continue
                sid = best_base[tag]
                moved += 1
            _retag(wing, tag)
            merged = wings[tag].setdefault(sid, Block())
            merged.entries.extend(wing.entries)
            planes[tag] += _sum_amounts(wing)
            used_by.add(tag)
        for tag in used_by:
            air_variants[tag].extend(_variants(root))

    if mudar:
        ids = {id(f) for f in mudar}
        for tag in {remap[t] for t in remap}:
            otras = [f for k, f in fleets[tag].entries if k == "fleet" and isinstance(f, Block) and id(f) not in ids]
            base = next((f.get("naval_base") for f in otras if f.get("naval_base") is not None), None)
            for f in mudar:
                if base is None or f not in [x for _, x in fleets[tag].entries]:
                    continue
                f.entries = [(k, base if k == "naval_base" else v) for k, v in f.entries]
                for k, tf in f.entries:
                    if k == "task_force" and isinstance(tf, Block):
                        tf.entries = [(kk, base if kk == "location" else vv) for kk, vv in tf.entries]
        ctx.note(f"armada: {len(mudar)} flotas de los puertos de {', '.join(remap)} quedan para "
                 f"{', '.join(sorted(set(remap.values())))} en otra base")

    before = (sum(ships.values()), sum(planes.values()))
    if keep < 1.0:
        for tag in list(fleets):
            fleets[tag] = _thin_fleets(fleets[tag], keep)
            ships[tag] = _count(fleets[tag], "ship")
            if not ships[tag]:
                del fleets[tag], ships[tag]
        for tag in list(wings):
            planes[tag] = _thin_wings(wings[tag], keep, min_planes)
            wings[tag] = {sid: w for sid, w in wings[tag].items() if w.entries}
            if not wings[tag]:
                del wings[tag], planes[tag]

    if ship_definition or max_ships:
        for tag in list(fleets):
            fleets[tag] = _pick_ships(fleets[tag], ship_definition, max_of(tag))
            ships[tag] = _count(fleets[tag], "ship")
            if not ships[tag]:
                del fleets[tag], ships[tag]

    # 2026-10-03 (pedido del usuario): cada flota de arranque tiene su orgullo
    # de la flota, el barco más grande, con experiencia máxima.
    pride = cut.get("pride_of_the_fleet")
    if pride:
        xp = float(pride.get("experience", 1.0)) if isinstance(pride, dict) else 1.0
        if isinstance(pride, dict) and pride.get("capital"):
            # 2026-10-03 ("que sea un buque capital"): la flota que no tiene uno
            # recibe un acorazado de 1936 (el casco más nuevo primero, uno
            # distinto por país) con su variante; se llama como el primer
            # capital de su lista de nombres (19_unit_names).
            names = (((ctx.spec.raw.get("unit_names") or {}).get("unit_names") or {}).get("ships") or {})
            # primero los que tienen diseño en el juego (si no, el barco sale vacío)
            pool = sorted(capital_pool, key=lambda sh: (bool(_ship_designs(Block([("ship", sh)]), ship_variants)[1]),
                                                        -_hull_level(sh)))
            for i, tag in enumerate(sorted(fleets)):
                if not pool or any(_text(sh.get("definition")) in CAPITALS for sh in _ships_in(fleets[tag])):
                    continue
                ship = copy.deepcopy(pool[i % len(pool)])
                _retag(ship, tag)
                own = ((names.get(tag) or {}).get("capital") or {}).get("names") or []
                if own:
                    _set_name(ship, own[0])
                tf = _first_task_force(fleets[tag])
                if tf is None:
                    continue
                tf.add("ship", ship)
                ships[tag] += 1
                ctx.note(f"armada: {tag} recibe el buque capital {_text(ship.get('name'))}")
        for tag, block in fleets.items():
            name = _crown_pride(block, xp)
            if name:
                ctx.note(f"armada: orgullo de la flota de {tag}: {name} (experiencia {xp:g})")

    ctx.data["naval_oob"] = {}
    ctx.data["air_oob"] = {}
    ctx.data["ship_equipment"] = {}
    ctx.data["naval_designs"] = {}
    for tag, block in fleets.items():
        root = Block()
        root.add("units", block)
        # Solo las variantes que usan los barcos que quedaron: el resto serían
        # diseños "basura" en el diseñador.
        # Los diseños van en la historia del país, antes de set_naval_oob, como
        # en el juego (history.py): así existen cuando se crean los barcos.
        designs, missing = _ship_designs(block, ship_variants)
        ctx.data["naval_designs"][tag] = designs
        ctx.data["ship_equipment"][tag] = _equipment_of(Block([("create_equipment_variant", v) for v in designs]))
        names = sorted({_text(v.get("name")) for v in designs})
        ctx.note(f"armada: {tag}: {len(names)} disenos de barco del juego ({', '.join(names[:6])}"
                 f"{'...' if len(names) > 6 else ''})" + (f"; SIN DISENO: {', '.join(missing)}" if missing else ""))
        if missing:
            ctx.warn(f"armada: {tag}: no encontre el diseno de {', '.join(missing)}; esos barcos salen sin modulos.")
        name = f"{tag}_2100_naval"
        ctx.write_text(f"history/units/{name}.txt", banner_for(SOURCE) + render(root))
        ctx.data["naval_oob"][tag] = name
    _pirate_fleets(ctx, pirates_cfg, pirate_fleets, ship_variants)
    for tag, by_state in wings.items():
        block = Block()
        for sid in sorted(by_state):
            block.add(str(sid), by_state[sid])
        root = Block()
        root.add("air_wings", block)
        _add_variants(root, air_variants[tag])
        name = f"{tag}_2100_air"
        ctx.write_text(f"history/units/{name}.txt", banner_for(SOURCE) + render(root))
        ctx.data["air_oob"][tag] = name
    # Los barcos que quedan necesitan las tecnologías de su casco y módulos.
    if ctx.data["ship_equipment"]:
        tree = ctx.vanilla.tech_tree()
        for tag, eq in ctx.data["ship_equipment"].items():
            need = sorted(t for t, info in tree.items() if info.get("enables", set()) & eq)
            techs = ctx.data.setdefault("techs", {}).setdefault(tag, [])
            techs.extend(t for t in need if t not in techs)
            if need:
                ctx.note(f"armada: {tag} recibe {', '.join(need)} para sus barcos")
            else:
                # diagnóstico (2026-10-06): qué piden sus barcos y no se encontró
                ctx.note(f"armada: {tag} no recibe tecnologias para sus barcos; equipo: {', '.join(sorted(eq)[:12])}")
    ctx.data["ships"] = dict(ships)
    ctx.data["planes"] = dict(planes)
    if fleets or wings:
        ctx.note(f"armada y aviacion: {sum(ships.values())} barcos y {sum(planes.values())} aviones "
                 f"(de {before[0]} y {before[1]} heredados de 1936, se queda el {keep:.0%}); "
                 f"flota solo para {', '.join(sorted(navies))}; {dropped} flotas/alas descartadas "
                 f"(Anarquia o sin armada); {moved} alas mudadas a una base aerea propia")
    elif naval_files or air_files:
        ctx.warn("armada y aviacion: habia OOB vanilla pero ninguna base quedo en manos de un pais del mod.")


# ---------------------------------------------------------------------------


def _pirate_fleets(ctx: BuildContext, cfg: dict, fleets: dict, ship_variants: dict) -> None:
    """La flota guardada de cada país de `pirate_fleets` (13_military ->
    forces): sus barcos de 1936, multiplicados (`copies`, con nombre II, III...),
    en history/units/<name>.txt, y el efecto MEGANATIONS_flota_pirata_<TAG>
    que el evento corre: tecnologías de sus cascos y módulos, sus diseños y
    load_oob. Sin barcos, el efecto queda vacío (el evento no falla)."""
    if not cfg:
        return
    tree = ctx.vanilla.tech_tree()
    script = Block()
    for tag, opts in sorted(cfg.items()):
        name = (opts or {}).get("name", f"{tag}_flota_pirata")
        block = fleets.get(tag) or Block()
        copies = int((opts or {}).get("copies", 1))
        for ship in _ships_in(block):      # un orgullo de la flota por país, y no es este
            ship.entries[:] = [(k, v) for k, v in ship.entries if k not in ("pride_of_the_fleet", "start_experience_factor")]
        if copies > 1:
            _multiply_ships(block, copies)
        designs, missing = _ship_designs(block, ship_variants)
        eq = _equipment_of(Block([("create_equipment_variant", v) for v in designs]))
        need = sorted(t for t, info in tree.items() if info.get("enables", set()) & eq)
        body = Block()
        n = _count(block, "ship")
        if n:
            if need:
                body.add("set_technology", Block([(t, 1) for t in need] + [("popup", False)]))
            for v in designs:
                body.add("create_equipment_variant", copy.deepcopy(v))
            ctx.write_text(f"history/units/{name}.txt", banner_for(SOURCE) + render(Block([("units", block)])))
            body.add("load_oob", Quoted(name))
        script.add(f"MEGANATIONS_flota_pirata_{tag}", body)
        ctx.note(f"armada guardada de {tag} ({name}): {n} barcos en {_count(block, 'fleet')} flotas, "
                 f"{len(designs)} disenos" + (f"; sin diseno: {', '.join(missing)}" if missing else ""))
    ctx.write_script("common/scripted_effects/meganations_flota_pirata.txt", script, source=SOURCE)


def _multiply_ships(block: Block, copies: int) -> None:
    """Cada barco de cada task_force, `copies` veces (los nuevos con II, III...)."""
    from .unit_names import roman
    for k, v in block.entries:
        if not isinstance(v, Block):
            continue
        if k == "task_force":
            extra = []
            for kk, ship in v.entries:
                if kk != "ship" or not isinstance(ship, Block):
                    continue
                for i in range(2, copies + 1):
                    clone = copy.deepcopy(ship)
                    base = _text(clone.get("name"))
                    _set_name(clone, f"{base} {roman(i)}")
                    extra.append(("ship", clone))
            v.entries.extend(extra)
        else:
            _multiply_ships(v, copies)


def _vanilla_oob_files(ctx: BuildContext):
    """Archivos de history/units que los países vanilla cargan como naval/aéreo."""
    naval: set[str] = set()
    air: set[str] = set()
    for _, path in ctx.vanilla.country_history_files().items():
        try:
            root = parse_file(path)
        except ValueError:
            continue
        found_n: list[str] = []
        found_a: list[str] = []
        _collect(root, "set_naval_oob", found_n)
        _collect(root, "set_air_oob", found_a)
        mtg = [n for n in found_n if "mtg" in n.lower()]
        naval.update(mtg or [n for n in found_n if "legacy" not in n.lower()])
        air.update(found_a)
    units_dir = ctx.vanilla.root / "history" / "units"
    to_paths = lambda names: [units_dir / f"{n}.txt" for n in sorted(names) if (units_dir / f"{n}.txt").exists()]
    return to_paths(naval), to_paths(air)


def _collect(block: Block, key: str, out: list[str]) -> None:
    for k, v in block.entries:
        if k == key and not isinstance(v, Block):
            out.append(_text(v))
        elif isinstance(v, Block) and not _DATE_KEY.match(str(k)):
            _collect(v, key, out)


def _safe_parse(ctx: BuildContext, path):
    raw = path.read_text(encoding="utf-8-sig", errors="replace")
    if re.search(r'^[^#"\n]*[<>]', raw, re.MULTILINE):
        ctx.warn(f"{path.name}: usa comparaciones; no lo reasigno.")
        return None
    try:
        return parse_file(path)
    except ValueError:
        ctx.warn(f"{path.name}: no parsea; sus unidades no se heredan.")
        return None


def _sin_mio(block: Block) -> Block:
    """2026-12-06 (error.log: "mio:ENG_cammell_laird_organization was not found in country scope NRE"): las
    variantes de barcos y aviones de 1936 traen el equipo de diseño (design_team = mio:...) de su dueño original, que
    el país nuevo no tiene. Se saca: la variante queda igual, sin organización."""
    block.entries[:] = [(k, v) for k, v in block.entries
                        if not (k == "design_team" and str(v).strip('"').startswith("mio:"))]
    for _, v in block.entries:
        if isinstance(v, Block):
            _sin_mio(v)
    return block


def _retag(block: Block, tag: str) -> None:
    _sin_mio(block)
    for i, (k, v) in enumerate(block.entries):
        if k in ("owner", "creator") and not isinstance(v, Block):
            block.entries[i] = (k, Quoted(tag) if isinstance(v, Quoted) else tag)
        elif isinstance(v, Block):
            _retag(v, tag)


def _variants(root: Block) -> list[tuple[str, Block]]:
    """Entradas de instant_effect que definen variantes (o bloques if con variantes)."""
    effect = root.get("instant_effect")
    if not isinstance(effect, Block):
        return []
    out = []
    for k, v in effect.entries:
        if k == "create_equipment_variant" or (isinstance(v, Block) and _has(v, "create_equipment_variant")):
            out.append((k, v))
    return out


def _ship_variant_index(ctx: BuildContext, naval_files) -> dict[str, list[Block]]:
    """nombre -> diseños (create_equipment_variant) del juego. Se buscan en los
    archivos de flota (instant_effect o donde sea) y en la historia de cada
    país (el juego los define ahí, dentro de if = { limit = { has_dlc = "Man
    the Guns" } }). Los de bloques con fecha (1939...) van al final."""
    found: list[tuple[int, int, str, Block]] = []

    def walk(block: Block, dated: int) -> None:
        for k, v in block.entries:
            if not isinstance(v, Block):
                continue
            if k == "create_equipment_variant":
                if v.get("name") is not None and v.get("type") is not None:
                    found.append((dated, len(found), _text(v.get("name")), _sin_mio(v) if isinstance(v, Block) else v))
            else:
                walk(v, dated or int(bool(_DATE_KEY.match(str(k)))))

    paths = list(naval_files) + list(ctx.vanilla.country_history_files().values())
    for path in paths:
        try:
            root = parse_file(path)
        except (ValueError, OSError):
            continue
        walk(root, 0)
    index: dict[str, list[Block]] = defaultdict(list)
    for _, _, name, v in sorted(found, key=lambda e: (e[0], e[1])):
        index[name].append(v)
    return index


def _ship_designs(block: Block, index: dict[str, list[Block]]) -> tuple[list[Block], list[str]]:
    """Diseños que necesitan los barcos de `block` (uno por nombre, del mismo
    casco que el barco y, si hay, con módulos) y los nombres que no aparecen."""
    out: dict[str, Block] = {}
    missing: list[str] = []
    for ship in _ships_in(block):
        eq = ship.get("equipment")
        if not isinstance(eq, Block):
            continue
        for hull, spec in eq.entries:
            if not isinstance(spec, Block) or spec.get("version_name") is None:
                continue
            name = _text(spec.get("version_name"))
            if name in out or name in missing:
                continue
            same = [v for v in index.get(name, []) if _text(v.get("type")) == str(hull)]
            if not same:
                missing.append(name)
                continue
            best = next((v for v in same if isinstance(v.get("modules"), Block)), same[0])
            # sin name_group: los grupos de nombres del juego son de otro país
            out[name] = Block([(k, v) for k, v in best.entries if k != "name_group"])
    return list(out.values()), missing


def _has(block: Block, key: str) -> bool:
    return any(k == key or (isinstance(v, Block) and _has(v, key)) for k, v in block.entries)


def _add_variants(root: Block, entries: list[tuple[str, Block]]) -> None:
    if not entries:
        return
    seen: set[str] = set()
    effect = Block()
    for k, v in entries:
        sig = render(Block([(k, v)]))
        if sig in seen:
            continue
        seen.add(sig)
        effect.add(k, _sin_mio(v) if isinstance(v, Block) else v)
    root.add("instant_effect", effect)


def _pick_ships(fleets: Block, definition: str | None, limit: int) -> Block:
    """Se queda con los barcos de ese tipo (definition) hasta `limit`, en
    orden; borra task_force y flotas vacíos."""
    left = [limit if limit else 10 ** 9]

    def pick(block: Block) -> Block:
        out = Block()
        for k, v in block.entries:
            if k == "ship":
                d = _text(v.get("definition")) if isinstance(v, Block) else None
                if (definition is None or d == definition) and left[0] > 0:
                    out.add(k, v)
                    left[0] -= 1
            elif k in ("task_force", "fleet") and isinstance(v, Block):
                sub = pick(v)
                if _count(sub, "ship"):
                    out.add(k, sub)
            else:
                out.add(k, v)
        return out

    return pick(fleets)


CAPITALS = ("battleship", "battle_cruiser")


def _ships_in(block: Block) -> list[Block]:
    out: list[Block] = []
    for k, v in block.entries:
        if k == "ship" and isinstance(v, Block):
            out.append(v)
        elif isinstance(v, Block):
            out.extend(_ships_in(v))
    return out


def _first_task_force(block: Block) -> Block | None:
    for k, v in block.entries:
        if k == "task_force" and isinstance(v, Block):
            return v
        if isinstance(v, Block):
            found = _first_task_force(v)
            if found is not None:
                return found
    return None


def _hull_level(ship: Block) -> int:
    """Nivel del casco (ship_hull_heavy_2 -> 2); 0 si no se sabe."""
    eq = ship.get("equipment")
    if isinstance(eq, Block):
        for k, _ in eq.entries:
            m = re.search(r"_(\d+)$", str(k))
            if m:
                return int(m.group(1))
    return 0


def _set_name(ship: Block, name: str) -> None:
    for i, (k, _) in enumerate(ship.entries):
        if k == "name":
            ship.entries[i] = ("name", Quoted(name))
            return
    ship.entries.insert(0, ("name", Quoted(name)))


# del más grande al más chico: el orgullo de la flota es el primero que haya
PRIDE_ORDER = ("battleship", "battle_cruiser", "carrier", "heavy_cruiser", "light_cruiser", "destroyer", "submarine")


def _crown_pride(fleets: Block, xp: float) -> str | None:
    """Marca un barco como orgullo de la flota (pride_of_the_fleet) con
    start_experience_factor = xp. Devuelve su nombre."""
    ships: list[Block] = []

    def walk(block: Block) -> None:
        for k, v in block.entries:
            if k == "ship" and isinstance(v, Block):
                ships.append(v)
            elif isinstance(v, Block):
                walk(v)

    walk(fleets)
    if not ships:
        return None

    def rank(ship: Block) -> int:
        d = _text(ship.get("definition"))
        return PRIDE_ORDER.index(d) if d in PRIDE_ORDER else len(PRIDE_ORDER)

    best = min(ships, key=rank)
    entries = [(k, v) for k, v in best.entries if k not in ("pride_of_the_fleet", "start_experience_factor")]
    at = next((i + 1 for i, (k, _) in enumerate(entries) if k == "definition"), len(entries))
    entries[at:at] = [("start_experience_factor", xp), ("pride_of_the_fleet", True)]
    best.entries[:] = entries
    return _text(best.get("name"))


def _equipment_of(root: Block) -> set[str]:
    """Tipos de casco y módulos que usan las variantes: para dar las
    tecnologías que los habilitan."""
    out: set[str] = set()

    def walk(b: Block) -> None:
        for k, v in b.entries:
            if k == "create_equipment_variant" and isinstance(v, Block):
                if v.get("type") is not None:
                    out.add(_text(v.get("type")))
                mods = v.get("modules")
                if isinstance(mods, Block):
                    out.update(_text(m) for _, m in mods.entries if not isinstance(m, Block))
            elif isinstance(v, Block):
                walk(v)
    walk(root)
    return out


def _thin_fleets(fleets: Block, keep: float) -> Block:
    """Se queda uno de cada 1/keep barcos, en orden; borra task_force y flotas vacías."""
    seen = [0]

    def kept() -> bool:
        i = seen[0]
        seen[0] += 1
        return i == 0 or int(i * keep) != int((i + 1) * keep)

    def thin(block: Block) -> Block:
        out = Block()
        for k, v in block.entries:
            if k == "ship":
                if kept():
                    out.add(k, v)
            elif k in ("task_force", "fleet") and isinstance(v, Block):
                sub = thin(v)
                if _count(sub, "ship"):
                    out.add(k, sub)
            else:
                out.add(k, v)
        return out

    return thin(fleets)


def _thin_wings(wings: dict[int, Block], keep: float, min_planes: int) -> int:
    """Multiplica cada cantidad por keep (in place). Devuelve el total que queda."""
    total = 0
    biggest = None  # (original, bloque de equipo)
    for wing in wings.values():
        entries = []
        for k, v in wing.entries:
            amount = v.get("amount") if isinstance(v, Block) else None
            if amount is None:
                entries.append((k, v))
                continue
            original = _int(amount) or 0
            new = int(original * keep)
            if biggest is None or original > biggest[0]:
                biggest = (original, v, wing, k)
            _set(v, "amount", new)
            if new > 0:
                entries.append((k, v))
                total += new
        wing.entries = entries
    if total < min_planes and biggest is not None:
        original, equip, wing, key = biggest
        current = _int(equip.get("amount")) or 0
        target = min(original, current + min_planes - total)
        _set(equip, "amount", target)
        if current == 0:
            wing.entries.append((key, equip))
        total += target - current
    # Un ala que solo conserva el nombre no es un ala.
    for wing in wings.values():
        if not any(isinstance(v, Block) and v.get("amount") is not None for _, v in wing.entries):
            wing.entries = []
    return total


def _set(block: Block, key: str, value: int) -> None:
    for i, (k, _) in enumerate(block.entries):
        if k == key:
            block.entries[i] = (k, str(value))
            return


def _count(block: Block, key: str) -> int:
    return sum(1 if k == key else _count(v, key) if isinstance(v, Block) else 0 for k, v in block.entries)


def _sum_amounts(block: Block) -> int:
    total = 0
    for k, v in block.entries:
        if isinstance(v, Block):
            amount = v.get("amount")
            if amount is not None:
                total += _int(amount) or 0
    return total


def _text(v) -> str:
    return str(getattr(v, "text", v))


def _int(v) -> int | None:
    try:
        return int(_text(v))
    except (TypeError, ValueError):
        return None
