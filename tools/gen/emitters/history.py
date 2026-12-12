"""history/countries/ — el estado de cada país el día uno.

Produce:
  history/countries/<TAG> - <Nombre>.txt

Contenido: slots de investigación, partido gobernante y popularidades,
ideas iniciales (05_ideas.yaml -> starting_ideas) y líder (recruit_character).

Capital: tiene que ser un state propio, así que sale del reparto que resolvió
el emisor de territorio (08_territory.yaml -> capital_state). Sin capital en el
spec se usa el state propio con más manpower (capital_fallback, invento
declarado). Un país sin states no lleva capital: existe como TAG pero no
aparece en el mapa.

Sujeciones (04_diplomacy.yaml): van en la historia del OVERLORD con
set_autonomy, una sola vez por par.
"""

from __future__ import annotations

import copy

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Quoted, text as pdx_text
from . import characters as characters_mod
from . import ideas as ideas_mod

SOURCE = "spec/02_countries.yaml + 03_leaders.yaml + 05_ideas.yaml"

GROUPS = ("democratic", "communism", "fascism", "neutrality")


def emit(ctx: BuildContext) -> None:
    defaults = ctx.spec.raw["countries"].get("default_politics") or {}
    for c in ctx.spec.countries:
        politics = {**defaults, **(c.raw.get("politics") or {})}
        b = Block()
        capital = _capital(ctx, c)
        if capital is not None:
            b.add("capital", capital)
        oob = (ctx.data.get("oob") or {}).get(c.tag)
        if oob:
            b.add("oob", Quoted(oob))
        air = (ctx.data.get("air_oob") or {}).get(c.tag)
        if air:
            b.add("set_air_oob", Quoted(air))
        b.add("set_research_slots", int(politics.get("research_slots", 3)))

        sp = Block()
        sp.add("ruling_party", c.ideology_group)
        sp.add("last_election", Quoted(str(politics.get("last_election", "2096.1.1"))))
        sp.add("election_frequency", int(politics.get("election_frequency", 48)))
        sp.add("elections_allowed", bool(politics.get("elections_allowed", False)))
        b.add("set_politics", sp)
        # 2026-11-07 ("puntos de experiencia para cada rama, en cada nación, según lore; ninguna
        # excediendo 30 de arranque"): spec/02_countries.yaml -> experience
        exp = (ctx.spec.raw["countries"].get("experience") or {}).get(c.tag) or {}
        for rama in ("army", "navy", "air"):
            v = int(exp.get(rama, 0))
            if not 0 <= v <= 30:
                from ..errors import SpecError
                raise SpecError(f"experience de {c.tag}: {rama} = {v} (de 0 a 30)", where="spec/02_countries.yaml")
            if v:
                b.add(f"{rama}_experience", v)
        propias = (ctx.spec.raw["countries"].get("popularities") or {}).get(c.tag)
        if propias:
            b.add("set_popularities", _popularities_propias(c.tag, c.ideology_group, propias))
        else:
            b.add("set_popularities", _popularities(c.ideology_group, int(politics.get("ruling_popularity", 70))))

        starting = list(ideas_mod.starting_idea_ids(ctx, c.tag))
        law = _conscription_law(ctx, c.tag)
        if law:
            starting.append(law)
        starting += [x for x in _kind_laws(ctx, c) if x not in starting]
        pp = ((ctx.spec.raw.get("balance") or {}).get("starting_political_power") or {}).get(_kind(c))
        if pp:
            b.add("add_political_power", int(pp))
        if starting:
            ideas = Block()
            for iid in starting:
                ideas.add(None, iid)
            b.add("add_ideas", ideas)

        # Contadores nacionales (06_mechanics.yaml -> variable), ej. BioSteel.
        for mech in ctx.spec.raw["mechanics"].get("mechanics", []) or []:
            variables = [mech["variable"]] if isinstance(mech.get("variable"), dict) else []
            variables += [v for v in mech.get("variables") or [] if isinstance(v, dict)]
            for var in variables:
                if var.get("country", mech.get("country")) != c.tag:
                    continue
                sv = Block()
                sv.add("var", var["name"])
                sv.add("value", var["start"])
                b.add("set_variable", sv)

        techs = (ctx.data.get("techs") or {}).get(c.tag)
        if techs:
            tb = Block()
            for tech in techs:
                tb.add(tech, 1)
            tb.add("popup", False)
            b.add("set_technology", tb)

        # Diseño de tanque (2026-09-30: "ni siquiera el EFE produce tanques").
        # Con No Step Back no se produce un chasis sin diseño; las meganaciones
        # arrancan con el del juego base (y las tecnologías que ese diseño pide).
        if c.is_major:
            design = _tank_design(ctx)
            if design:
                wrap, extra_techs, variants = design
                tb2 = Block([(t, 1) for t in extra_techs if t not in (techs or [])] + [("popup", False)])
                designs = []
                own_sprites = ctx.data.get("faction_sprites") or set()
                for i, v in enumerate(variants, start=1):
                    d = copy.deepcopy(v)
                    # nombre de 2100 en vez del de 1936 ("Panzer I")
                    d.entries = [(k, Quoted(f"Blindado {c.name_es.split()[0]} {i}") if k == "name" else x)
                                 for k, x in d.entries]
                    # el ícono propio de su chasis (2026-10-09: el diseño muestra
                    # su `icon`, no la imagen del equipo)
                    sprite = f"GFX_{c.tag}_{pdx_text(d.get('type'))}_medium"
                    if sprite in own_sprites:
                        d.entries = [(k, x) for k, x in d.entries if k != "icon"] + [("icon", Quoted(sprite))]
                    designs.append(("create_equipment_variant", d))
                inner = Block([("set_technology", tb2)] + designs)
                if wrap is not None:
                    b.add("if", Block([("limit", copy.deepcopy(wrap))] + inner.entries))
                else:
                    b.entries.extend(inner.entries)

        # Flota: primero los diseños de sus barcos (tomados del juego), después
        # la flota. 2026-10-08: sin diseño el juego armaba el casco pelado
        # ("el acorazado orgullo de la flota esta vacio").
        naval = (ctx.data.get("naval_oob") or {}).get(c.tag)
        if naval:
            own_sprites = ctx.data.get("faction_sprites") or set()
            for v in (ctx.data.get("naval_designs") or {}).get(c.tag, []):
                d = copy.deepcopy(v)
                sprite = f"GFX_{c.tag}_{pdx_text(d.get('type'))}_medium"
                if sprite in own_sprites:      # el ícono propio de su casco
                    d.entries = [(k, x) for k, x in d.entries if k != "icon"] + [("icon", Quoted(sprite))]
                b.add("create_equipment_variant", d)
            b.add("set_naval_oob", Quoted(naval))

        for item, amount in (ctx.data.get("stockpile") or {}).get(c.tag, []):
            eq = Block()
            eq.add("type", item)
            eq.add("amount", amount)
            eq.add("producer", c.tag)
            b.add("add_equipment_to_stockpile", eq)

        # Todos se reclutan acá (el juego avisa si recruit_character se usa
        # fuera de la historia). Los de `recruit_at_start: false` (líderes de
        # una revolución) van al final, y después se confirma al líder de
        # arranque con promote_character: un foco los asciende más tarde.
        # 2026-11-01 (Gran Bretaña): `recruit_in_history: false` no se recluta acá;
        # lo recluta un efecto `recruit` cuando se elige su camino
        # 2026-12-12: los asesores que llegan a mitad de partida también (ocultos): si no, no quedan en el guardado
        chars = [ch for ch in characters_mod.characters_of(ctx, c.tag)
                 if ch.get("recruit_in_history", True) or characters_mod.llegada(ch) == "asesor"]
        late = [ch for ch in chars if not ch.get("recruit_at_start", True)]
        for ch in [ch for ch in chars if ch.get("recruit_at_start", True)] + late:
            b.add("recruit_character", ch["id"])
        if late:
            first = next((ch for ch in chars if ch.get("recruit_at_start", True)
                          and isinstance((ch.get("roles") or {}).get("country_leader"), dict)), None)
            if first:
                b.add("promote_character", first["id"])

        for fb in _faction_blocks(ctx, c.tag):
            b.entries.append(fb)

        for entry in (ctx.data.get("diplomacy_history") or {}).get(c.tag, []):
            b.entries.append(entry)

        for rel in subjects_of(ctx, c.tag):
            sa = Block()
            sa.add("target", rel["subject"])
            sa.add("autonomy_state", rel["autonomy_level"])
            b.add("set_autonomy", sa)

        # HOI4 asocia el archivo al país por el prefijo "<TAG> - "; el resto del
        # nombre es libre. Sin apóstrofes para no complicar rutas en scripts.
        name = c.name_en.replace("'", "")
        ctx.write_script(f"history/countries/{c.tag} - {name}.txt", b, source=SOURCE)

    if "territory" not in ctx.data:
        ctx.skip(
            "history/countries -> capital",
            "la capital tiene que ser un state propio y el reparto territorial no esta generado",
            "Q035",
        )
    used = {"set_autonomy": "04_diplomacy.yaml"} if _any_subjects(ctx) else {}
    if ctx.data.get("naval_oob"):
        used["set_naval_oob"] = "forces.py"
    if any((ctx.data.get("naval_designs") or {}).values()):
        used["create_equipment_variant"] = "forces.py"
    if ctx.data.get("air_oob"):
        used["set_air_oob"] = "forces.py"
    if faction_plan(ctx):
        used["create_faction"] = "04_diplomacy.yaml"
        # create_faction_from_template no se verifica contra documentation/: su forma sale de un uso
        # real del juego instalado (facciones.forma), y la documentación del juego puede no listarlo
        used["add_to_faction"] = "04_diplomacy.yaml"
    if ctx.data.get("techs"):
        used["set_technology"] = "13_military.yaml"
    if any(isinstance(m.get("variable"), dict) or m.get("variables")
           for m in ctx.spec.raw["mechanics"].get("mechanics", []) or []):
        used["set_variable"] = "06_mechanics.yaml"
    if any(ctx.data.get("stockpile", {}).values()):
        used["add_equipment_to_stockpile"] = "13_military.yaml"
    ctx.verify_keys("effects", used)


def subjects_of(ctx: BuildContext, overlord: str) -> list[dict]:
    """Sujeciones con nivel de autonomía definido, validado contra el juego."""
    out = []
    known = ctx.vanilla.autonomy_ids() if ctx.vanilla else set()
    for rel in ctx.spec.raw["diplomacy"].get("subject_relations", []) or []:
        if rel.get("overlord") != overlord:
            continue
        level = rel.get("autonomy_level")
        if level in (None, "unknown"):
            ctx.skip(f"sujecion {overlord} -> {rel.get('subject')}", "falta el nivel de autonomia", "Q019")
            continue
        territory = ctx.data.get("territory")
        if territory is not None and rel["subject"] not in territory.values():
            ctx.warn(f"{rel['subject']} no tiene territorio: no se lo somete a {overlord}.")
            continue
        if known and level not in known:
            raise SpecError(
                f"autonomy_level '{level}' no existe en common/autonomous_states/ del juego",
                hint=f"existentes: {', '.join(sorted(known))}",
                where="04_diplomacy.yaml",
            )
        out.append(rel)
    return out


def faction_plan(ctx: BuildContext) -> list[tuple[dict, str, list[str]]]:
    """(facción, líder, miembros con territorio) de 04_diplomacy.yaml."""
    territory = ctx.data.get("territory") or {}
    counts: dict[str, int] = {}
    for tag in territory.values():
        counts[tag] = counts.get(tag, 0) + 1
    out = []
    for f in ctx.spec.raw["diplomacy"].get("factions", []) or []:
        if not isinstance(f, dict):
            continue
        members = [m for m in f["members"] if counts.get(m)]
        if not members:
            continue
        leader = max(members, key=lambda m: (counts[m], m)) if f.get("leader") == "largest" else f["leader"]
        out.append((f, leader, members))
    return out


def _faction_blocks(ctx: BuildContext, tag: str) -> list[tuple[str, object]]:
    """create_faction + add_to_faction, en la historia del líder."""
    out: list[tuple[str, object]] = []
    for f, leader, members in faction_plan(ctx):
        if leader != tag:
            continue
        key = ctx.loc.define_and_reference(
            f["id"], en=f["name"]["english"], es=f["name"]["spanish"],
            file="meganations_diplomacy", origin=f"factions:{f['id']}",
        )
        # 2026-11-15: con plantilla propia (y su emblema) si el juego muestra cómo; si no, como siempre
        from .facciones import crear
        out.append(crear(ctx, tag, key))
        for m in members:
            if m != leader:
                out.append(("add_to_faction", m))
    return out


def _any_subjects(ctx: BuildContext) -> bool:
    return any(
        r.get("autonomy_level") not in (None, "unknown")
        for r in ctx.spec.raw["diplomacy"].get("subject_relations", []) or []
    )


_idea_cache: dict[int, set[str]] = {}


def _conscription_law(ctx: BuildContext, tag: str) -> str | None:
    """Ley de reclutamiento de arranque (15_balance.yaml), verificada contra
    las ideas vanilla: una que no existe se saltea con aviso."""
    laws = ((ctx.spec.raw.get("balance") or {}).get("conscription") or {}).get("laws") or {}
    law = laws.get(tag)
    if not law or ctx.vanilla is None:
        return None
    known = _idea_cache.setdefault(id(ctx), ctx.vanilla.idea_names())
    if known and law not in known:
        ctx.warn(f"reclutamiento: la ley '{law}' no existe en common/ideas/; {tag} arranca con la de defecto.")
        return None
    return law


def _kind(c) -> str:
    return "meganation" if c.is_major else "satellite" if c.is_subject else "anarchy"


def _kind_laws(ctx: BuildContext, c) -> list[str]:
    """Leyes de arranque por tipo de país (15_balance.yaml -> starting_laws):
    economía y comercio. Pedido del usuario (2026-09-28): todos arrancaban en
    economía civil. Cada ley se verifica contra common/ideas/ del juego."""
    spec = (ctx.spec.raw.get("balance") or {}).get("starting_laws") or {}
    wanted = list((spec.get("overrides") or {}).get(c.tag) or spec.get(_kind(c)) or [])
    if not wanted or ctx.vanilla is None:
        return []
    known = _idea_cache.setdefault(id(ctx), ctx.vanilla.idea_names())
    out = []
    for law in wanted:
        if known and law not in known:
            ctx.warn(f"leyes: '{law}' no existe en common/ideas/; {c.tag} arranca con la de defecto.")
            continue
        out.append(law)
    return out


def _capital(ctx: BuildContext, c) -> int | None:
    return (ctx.data.get("capitals") or {}).get(c.tag)


def _popularities_propias(tag: str, ruling: str, pops: dict) -> Block:
    """2026-11-07 (captura del panel de Política: "esto sigue igual"): el reparto propio de un
    país (spec/02_countries.yaml -> popularities). Suma 100 y el que gobierna es el mayor."""
    from ..errors import SpecError
    vals = {g: int(pops.get(g, 0)) for g in GROUPS}
    extra = sorted(set(pops) - set(GROUPS))
    if extra or sum(vals.values()) != 100:
        raise SpecError(f"popularities de {tag}: grupos {', '.join(GROUPS)} y que sumen 100 (suman {sum(vals.values())})",
                        where="spec/02_countries.yaml")
    if any(v >= vals[ruling] for g, v in vals.items() if g != ruling):
        raise SpecError(f"popularities de {tag}: el que gobierna ({ruling}) tiene que ser el mayor",
                        where="spec/02_countries.yaml")
    b = Block()
    for g in GROUPS:
        b.add(g, vals[g])
    return b


def _popularities(ruling: str, share: int) -> Block:
    """El grupo gobernante se lleva `share`; el resto se reparte y suma 100."""
    others = [g for g in GROUPS if g != ruling]
    rest = 100 - share
    base, extra = divmod(rest, len(others))
    b = Block()
    for g in GROUPS:
        if g == ruling:
            b.add(g, share)
        else:
            b.add(g, base + (1 if extra > 0 else 0))
            extra -= 1 if extra > 0 else 0
    return b


def _tank_design(ctx: BuildContext):
    """El primer diseño de tanque ligero de la historia del juego base
    (create_equipment_variant con un tipo light_tank_chassis), el `limit` del
    if que lo envuelve (has_dlc = "No Step Back") y las tecnologías que ese
    mismo bloque le da al país. None si el juego no tiene ninguno."""
    if "tank_design" in ctx.data:
        return ctx.data["tank_design"]
    ctx.data["tank_design"] = None
    if ctx.vanilla is None:
        return None
    from ..pdx import parse_file

    def walk(block, parent):
        for k, v in block.entries:
            if isinstance(v, Block):
                if k == "create_equipment_variant" and "light_tank_chassis" in str(v.get("type") or ""):
                    return parent, v
                found = walk(v, v)
                if found:
                    return found
        return None

    for path in sorted((ctx.vanilla.root / "history" / "countries").glob("*.txt")):
        try:
            root = parse_file(path)
        except ValueError:
            continue
        found = walk(root, root)
        if not found:
            continue
        parent, _ = found
        variants = [v for k, v in parent.entries if k == "create_equipment_variant"
                    and "tank_chassis" in str(v.get("type") or "")]
        techs = [t for k, v in parent.entries if k == "set_technology" and isinstance(v, Block)
                 for t in v.keys() if t != "popup"]
        if parent is root:
            techs = [t for t in techs if any(w in t for w in ("tank", "armor", "engine", "suspension", "gun"))]
        wrap = parent.get("limit") if parent is not root else None
        ctx.data["tank_design"] = (wrap, techs, variants)
        ctx.note(f"tanques: diseño de arranque copiado de {path.name} ({len(variants)} diseños, "
                 f"{len(techs)} tecnologias: {', '.join(techs[:12])})")
        return ctx.data["tank_design"]
    ctx.warn("tanques: no encontre un diseño de tanque ligero en history/countries del juego.")
    return None
