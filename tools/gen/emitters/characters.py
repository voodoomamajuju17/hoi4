"""Personajes (common/characters/, sintaxis moderna — TN003).

Produce:
  common/characters/<TAG>_characters.txt
  gfx/leaders/<TAG>/<archivo>.dds    retrato placeholder
  localisation del nombre visible

Solo se emiten los personajes con `id` en 03_leaders.yaml. Las entradas sin id
son huecos declarados (Q016): no se inventa un líder para taparlos, el juego
genera uno genérico.

Traits: propios del mod (03_leaders.yaml -> leader_traits), escritos en
  common/country_leader/meganations_traits.txt
Un trait vanilla escrito de memoria rompe la carga si no existe (TN004); uno
propio lo definimos nosotros. Un personaje que pide un trait que no está en
leader_traits frena el build.
"""

from __future__ import annotations

import re

from ..art import write_dds
from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Quoted

SOURCE = "spec/03_leaders.yaml"
LOC_FILE = "meganations_characters"

LAND_SKILLS = ("skill", "attack_skill", "defense_skill", "planning_skill", "logistics_skill")
NAVY_SKILLS = ("skill", "attack_skill", "defense_skill", "maneuvering_skill", "coordination_skill")

# Tamaño estándar de retrato de líder en HOI4.
PORTRAIT_SIZE = (156, 210)
SMALL_PORTRAIT_SIZE = (65, 67)   # casilla de asesor y alto mando (como un ícono de idea)


def defined_characters(ctx: BuildContext) -> list[dict]:
    return [ch for ch in ctx.spec.raw["leaders"].get("characters", []) or [] if ch.get("id")]


UNIT_ROLES = ("field_marshal", "corps_commander", "navy_leader")


# 2026-12-25 (captura de la lista de generales: "saca la palabra general repetida"): el juego ya muestra el rango
# al lado de cada mando. Se sacan solo los rangos comunes; los títulos propios (Hetman, Legado, Sardar, Coronel...)
# dicen algo que el juego no dice y se quedan. Los ministros y los líderes de país conservan el suyo.
RANGO = {"english": re.compile(r"^(?:Field Marshal|Marshal|General|Admiral) (?=\S)"),
         "spanish": re.compile(r"^(?:Mariscal de Campo|Mariscala?|Generala?|Almirant[ea]) (?!de )(?=\S)")}


def nombre_visible(ch: dict, idioma: str) -> str:
    """El nombre como se lee en el juego: sin el rango si el personaje manda tropas o barcos."""
    nombre = ch["name"]["regnal"][idioma]
    roles = ch.get("roles") or {}
    return RANGO[idioma].sub("", nombre) if any(isinstance(roles.get(r), dict) for r in UNIT_ROLES) else nombre


def llegada(ch: dict) -> str | None:
    """2026-12-12 (error.log de una partida cargada desde un guardado de 2105: "recruit_character: Unknown
    character" para las seis Leyendas que llegaron y dos personajes de la Eurasia atómica): los personajes que
    no se reclutan al arrancar no quedan en el guardado, y después de cargarlo no existen. Cómo llegan sin
    depender de eso:
      - "asesor": se recluta al arrancar con su país, oculto (visible/available piden la bandera
        MN_recluta_<id>); al llegar se pone la bandera y aparece para nombrarlo;
      - "crear": un general, mariscal o almirante se crea al llegar (create_corps_commander...), con su
        nombre, retrato, rasgos y números;
      - None: el de siempre (líderes de país, o con más de un papel): recruit_character."""
    if ch.get("recruit_in_history", True) or not ch.get("country"):
        return None
    roles = {k for k, v in (ch.get("roles") or {}).items() if isinstance(v, dict)}
    if roles == {"advisor"}:
        # los de una rebelión (FNA_, KGO_, CSL_...: su país en el spec es del que se separan) los recluta el
        # bando rebelde, que no existe al arrancar: esos siguen con recruit_character
        return "asesor" if ch["id"].startswith(ch["country"] + "_") else None
    if len(roles) == 1 and roles <= set(UNIT_ROLES):
        return "crear"
    return None


def bandera_llegada(cid: str) -> str:
    return f"MN_recluta_{cid}"


def characters_of(ctx: BuildContext, tag: str) -> list[dict]:
    return [ch for ch in defined_characters(ctx) if ch["country"] == tag]


def leaders_of(ctx: BuildContext, tag: str) -> list[dict]:
    return [
        ch for ch in defined_characters(ctx)
        if ch["country"] == tag and isinstance((ch.get("roles") or {}).get("country_leader"), dict)
    ]


TRAITS_SOURCE = "spec/03_leaders.yaml -> leader_traits"


def _emit_traits(ctx: BuildContext) -> set[str]:
    traits = ctx.spec.raw["leaders"].get("leader_traits") or []
    if not traits:
        return set()
    if ctx.vanilla is not None:
        found = any(
            "leader_traits" in p.read_text(encoding="utf-8-sig", errors="replace")
            for p in (ctx.vanilla.root / "common" / "country_leader").glob("*.txt")
        )
        if not found:
            raise SpecError("common/country_leader/ del juego no usa 'leader_traits': cambio el formato",
                            where="03_leaders.yaml")
    body = Block()
    modifiers_used: dict[str, str] = {}
    for trait in traits:
        tid = trait["id"]
        tb = Block()
        tb.add("random", False)
        for key, value in (trait.get("modifiers") or {}).items():
            if key.startswith("?"):
                # modificador opcional (los de inteligencia son de La Résistance):
                # si el juego no lo documenta, se saltea con aviso
                key = key[1:]
                if ctx.vanilla is not None and ctx.vanilla.documented_keys("modifiers") is not None \
                        and not ctx.vanilla.is_documented("modifiers", key):
                    ctx.warn(f"{tid}: el modificador '{key}' no existe en este juego; se omite.")
                    continue
                tb.add(key, float(value))
                continue
            tb.add(key, float(value))
            modifiers_used.setdefault(key, tid)
        body.add(ctx.loc.reference(tid, f"traits:{tid}"), tb)
        ctx.loc.define(tid, en=trait["name"]["english"], es=trait["name"]["spanish"],
                       file=LOC_FILE, origin=f"traits:{tid}")
    root = Block()
    root.add("leader_traits", body)
    ctx.write_script("common/country_leader/meganations_traits.txt", root, source=TRAITS_SOURCE)
    ctx.verify_keys("modifiers", modifiers_used)
    return {t["id"] for t in traits}


def emit(ctx: BuildContext) -> None:
    from . import effects as _ef
    _ef.PERSONAJES.clear()
    _ef.PERSONAJES.update({ch["id"]: ch for ch in defined_characters(ctx)})
    known_traits = _emit_traits(ctx)
    xp_rules = {k: v for k, v in (ctx.spec.raw["leaders"].get("advisor_experience") or {}).items() if k != "src"}
    ministros = (ctx.spec.raw.get("lider_ck") or {}).get("ministros") or {}
    unit_traits = ctx.vanilla.unit_leader_traits() if ctx.vanilla else None
    own_unit_traits = _emit_unit_traits(ctx)
    if unit_traits is not None:
        unit_traits = set(unit_traits) | own_unit_traits
    types, _ = ctx.spec.ideology_index()
    adv_triggers: dict[str, str] = {}
    by_country: dict[str, list[dict]] = {}
    for ch in defined_characters(ctx):
        by_country.setdefault(ch["country"], []).append(ch)

    for tag in sorted(by_country):
        country = ctx.spec.country(tag)
        characters = Block()
        for ch in by_country[tag]:
            cid = ch["id"]
            body = Block()
            body.add("name", ctx.loc.reference(cid, f"characters:{cid}"))

            portrait = ch.get("portrait") or {}
            portrait_path = portrait.get("path")
            if not portrait_path and (ctx.spec.root.parent / f"assets/{country.tag}/leaders/{cid}.dds").exists():
                # 2026-10-06: el retrato pedido por tools/arte llega con el id del
                # personaje y se conecta solo, aunque el spec no tenga `portrait`
                portrait_path = f"gfx/leaders/{country.tag}/{cid}.dds"
                roles = {k for k, v in (ch.get("roles") or {}).items() if v}
                portrait = {"path": portrait_path,
                            "role": "navy" if "navy_leader" in roles
                            else "army" if roles & {"corps_commander", "field_marshal"} else "civilian"}
            if portrait_path:
                repo = ctx.spec.root.parent
                name = portrait_path.rsplit('/', 1)[-1]
                own = f"assets/{country.tag}/leaders/{name}"
                small_rel = f"{portrait_path.rsplit('/', 1)[0]}/small/{name}"
                src = portrait.get("asset") or (own if (repo / own).exists() else None)
                if src is None and portrait.get("placeholder", True) is False:
                    # pedido al generador de imágenes (2026-09-29): hasta que llegue,
                    # el juego usa su retrato genérico, no un provisorio del mod
                    src = "skip"
                if src != "skip":
                    if src:
                        # convención de arte (tools/arte): el retrato llegó después
                        ctx.copy_asset(src, portrait_path)
                        small_src = f"{src.rsplit('/', 1)[0]}/small/{name}"
                        if (repo / small_src).exists():
                            ctx.copy_asset(small_src, small_rel)
                        else:
                            _write_portrait(ctx, small_rel, country.color, SMALL_PORTRAIT_SIZE)
                    else:
                        _write_portrait(ctx, portrait_path, country.color)
                        _write_portrait(ctx, small_rel, country.color, SMALL_PORTRAIT_SIZE)
                    # 2026-12-19 (error.log: "Result from converting gfx/leaders/ZJP/ZJP_ley_general_otsuka.dds into
                    # small portrait does not exist"): a los que se crean al llegar (create_corps_commander, que solo
                    # recibe el grande) el juego les busca el chico en <grande>_small.dds
                    if llegada(ch) == "crear":
                        chico = ctx.mod_root / small_rel
                        if chico.exists():
                            # (2026-12-26: con ese solo el aviso seguía saliendo; va también en small/)
                            for camino in (portrait_path, small_rel):
                                destino = ctx.mod_root / (camino[:-len(".dds")] + "_small.dds")
                                destino.write_bytes(chico.read_bytes())
                                ctx.track(destino)
                    # 2026-11-03: la Ficha del Líder (ficha_lider.py) usa el mismo retrato
                    ctx.data.setdefault("retratos", {})[cid] = portrait_path
                    sizes = Block()
                    sizes.add("large", Quoted(portrait_path))
                    # el chico explícito: sin él el juego arma "<grande>_small" y, con un
                    # archivo, queda vacío (error.log: Icon definition "_small")
                    sizes.add("small", Quoted(small_rel))
                    portraits = Block()
                    # civilian para lideres de pais, army para militares
                    portraits.add(portrait.get("role", "civilian"), sizes)
                    body.add("portraits", portraits)

            # 2026-10-06 (captura: un ministro con "?" en la casilla de asesores;
            # error.log: Icon definition "_small"): los asesores sin retrato
            # propio no reciben uno genérico del juego. Llevan una silueta en el
            # color de su país hasta que llegue el arte.
            if body.get("portraits") is None and "advisor" in (ch.get("roles") or {}):
                large = f"gfx/leaders/{country.tag}/mn_silueta.dds"
                small = f"gfx/leaders/{country.tag}/small/mn_silueta.dds"
                if not (ctx.mod_root / large).exists():
                    _write_silhouette(ctx, large, country.color, PORTRAIT_SIZE)
                    _write_silhouette(ctx, small, country.color, SMALL_PORTRAIT_SIZE)
                body.add("portraits", Block([("civilian", Block([("large", Quoted(large)), ("small", Quoted(small))]))]))
                ctx.data.setdefault("retratos", {})[cid] = large

            leader = (ch.get("roles") or {}).get("country_leader")
            if isinstance(leader, dict):
                ideology = leader.get("ideology")
                if ideology not in types:
                    raise SpecError(
                        f"{cid}: ideologia de lider '{ideology}' no existe en 01_ideologies.yaml",
                        where="03_leaders.yaml",
                    )
                # los que llegan en la partida (recruit_at_start: false, ej. la reina de
                # Albión) cambian la ideología a propósito: no es un descuido
                if ideology != country.ideology and ch.get("recruit_at_start", True):
                    ctx.warn(
                        f"{cid} lidera con '{ideology}' pero {tag} arranca en "
                        f"'{country.ideology}'. Ver TN001."
                    )
                role = Block()
                role.add("ideology", ideology)
                traits = Block()
                wanted = leader.get("traits")
                for trait in wanted if isinstance(wanted, list) else []:
                    if trait not in known_traits:
                        raise SpecError(f"{cid}: el trait '{trait}' no esta en leader_traits",
                                        where="03_leaders.yaml")
                    traits.add(None, trait)
                role.add("traits", traits)
                body.add("country_leader", role)

            roles = ch.get("roles") or {}
            for role, keys in (("field_marshal", LAND_SKILLS), ("corps_commander", LAND_SKILLS),
                               ("navy_leader", NAVY_SKILLS)):
                spec_role = roles.get(role)
                if not isinstance(spec_role, dict):
                    continue
                rb = Block()
                traits = Block()
                for trait in spec_role.get("traits") or []:
                    if unit_traits is not None and trait not in unit_traits:
                        ctx.warn(f"{cid}: el rasgo '{trait}' no existe en common/unit_leader/; se omite.")
                        continue
                    traits.add(None, trait)
                rb.add("traits", traits)
                for key in keys:
                    if key not in spec_role:
                        raise SpecError(f"{cid}: {role} sin {key}", where="03_leaders.yaml")
                    rb.add(key, int(spec_role[key]))
                body.add(role, rb)

            advisor = roles.get("advisor")
            if isinstance(advisor, dict):
                ab = Block()
                ab.add("slot", advisor.get("slot", "political_advisor"))
                ab.add("idea_token", cid)
                if advisor.get("ledger"):
                    # alto mando (2026-09-29): ejército, marina o aire en el panel militar
                    ab.add("ledger", advisor["ledger"])
                ab.add("allowed", Block([("original_tag", tag)]))
                # 2026-11-01 (Japón y Gran Bretaña): ministros que solo aparecen o solo
                # se pueden nombrar con una condición (la Casa que gobierna, el camino)
                for cond in ("visible", "available"):
                    if advisor.get(cond) or llegada(ch) == "asesor":
                        from .effects import render_conditions
                        cb = (render_conditions(cid, advisor[cond], adv_triggers, where="03_leaders.yaml")
                              if advisor.get(cond) else Block())
                        if llegada(ch) == "asesor":
                            # 2026-12-12: reclutado al arrancar, oculto hasta que llega (ver llegada())
                            cb.add("has_country_flag", bandera_llegada(cid))
                        ab.add(cond, cb)
                traits = Block()
                wanted_traits = list(advisor.get("traits") or [])
                # experiencia por cargo (03_leaders.yaml -> advisor_experience)
                xp = xp_rules.get(advisor.get("slot", "political_advisor"))
                if isinstance(xp, dict):
                    xp = xp.get(advisor.get("ledger") or "army")
                if isinstance(xp, str) and xp not in wanted_traits:
                    wanted_traits.append(xp)
                for trait in wanted_traits:
                    if trait not in known_traits:
                        raise SpecError(f"{cid}: el rasgo de ministro '{trait}' no esta en leader_traits",
                                        where="03_leaders.yaml")
                    traits.add(None, trait)
                ab.add("traits", traits)
                # 2026-11-01 (pedido del usuario: "cada ministro suma o resta alguna stat
                # al líder"): 27_lider_ck.yaml -> lider_ck.ministros
                cambios = ministros.get(cid) or {}
                # 2026-11-17 (las Cuatro de la Unión): efectos guionados al nombrarlo y al sacarlo
                extra = (ctx.spec.raw.get("asesor_efectos") or {}).get(cid) or {}
                on_add, on_remove = Block(), Block()
                for b, clave in ((on_add, "on_add"), (on_remove, "on_remove")):
                    for se in extra.get(clave) or []:
                        b.add(se, True)
                if cambios:
                    for stat, valor in cambios.items():
                        var = f"MEGANATIONS_lider_bono_{stat}"
                        on_add.add("add_to_variable", Block([("var", var), ("value", valor)]))
                        on_remove.add("add_to_variable", Block([("var", var), ("value", -valor)]))
                    # 2026-11-03: su casilla en la Ficha del Líder se enciende mientras gobierna
                    from .ficha_lider import casilla
                    n = casilla(ctx, cid)
                    if n:
                        on_add.add("set_country_flag", f"MEGANATIONS_gabinete_{n}")
                        on_remove.add("clr_country_flag", f"MEGANATIONS_gabinete_{n}")
                    for b in (on_add, on_remove):
                        b.add("if", Block([("limit", Block([("has_country_flag", "MEGANATIONS_lider_listo")])),
                                           ("MEGANATIONS_lider_recalcular", True)]))
                    # 2026-11-03 (error.log: "Invalid scope type for trigger has_country_flag in
                    # common/characters/..."): on_add/on_remove corren en el personaje; todo va
                    # dentro de OWNER (el país), como hace Millennium Dawn
                if on_add.entries:
                    ab.add("on_add", Block([("OWNER", on_add)]))
                if on_remove.entries:
                    ab.add("on_remove", Block([("OWNER", on_remove)]))
                ab.add("cost", int(advisor.get("cost", 150)))
                ab.add("ai_will_do", Block([("factor", float(advisor.get("ai_factor", 1)))]))
                body.add("advisor", ab)

            characters.add(cid, body)

            regnal = (ch.get("name") or {}).get("regnal")
            if not isinstance(regnal, dict):
                raise SpecError(f"{cid}: falta name.regnal en EN y ES", where="03_leaders.yaml")
            ctx.loc.define(cid, en=nombre_visible(ch, "english"), es=nombre_visible(ch, "spanish"),
                           file=LOC_FILE, origin=f"characters:{cid}")

        root = Block()
        root.add("characters", characters)
        ctx.write_script(f"common/characters/{tag}_characters.txt", root, source=SOURCE)
    ctx.verify_keys("triggers", adv_triggers)


UNIT_TRAITS_SOURCE = "spec/03_leaders.yaml -> unit_leader_traits"
TRAIT_ICON_SIZE = (40, 40)


def _emit_unit_traits(ctx: BuildContext) -> set[str]:
    """Rasgos propios de generales y almirantes (2026-11-01, las Casas de Japón).

    common/unit_leader/meganations_unit_traits.txt -> leader_traits. Solo se usan
    los campos de siempre (type, trait_type y los puntos de habilidad); el ícono
    va como GFX_trait_<id>, de assets/<TAG>/rasgos/<id>.dds si existe (si no,
    un disco del color del país)."""
    traits = ctx.spec.raw["leaders"].get("unit_leader_traits") or []
    if not traits:
        return set()
    body = Block()
    sprites = Block()
    repo = ctx.spec.root.parent
    skill_keys = ("attack_skill", "defense_skill", "planning_skill", "logistics_skill",
                  "maneuvering_skill", "coordination_skill")
    for t in traits:
        tid = t["id"]
        tb = Block()
        # 2026-11-07 (error.log: "Unexpected token: random"): los rasgos de generales no lo aceptan
        tb.add("type", t.get("type", "land"))
        tb.add("trait_type", t.get("trait_type", "personality_trait"))
        for key in skill_keys:
            if t.get(key):
                tb.add(key, int(t[key]))
        # 2026-11-16 (las Leyendas): lo que el rasgo les suma a las tropas que manda. Un modificador
        # que el juego no documenta se saltea con aviso (no rompe el armado)
        mods = Block()
        documentados = ctx.vanilla.documented_keys("modifiers") if ctx.vanilla is not None else None
        for key, value in (t.get("modifier") or {}).items():
            if documentados is not None and not ctx.vanilla.is_documented("modifiers", key):
                ctx.warn(f"{tid}: el modificador '{key}' no existe en este juego; se omite.")
                continue
            mods.add(key, float(value))
        if mods.entries:
            tb.add("modifier", mods)
        body.add(ctx.loc.reference(tid, f"unit_traits:{tid}"), tb)
        ctx.loc.define(tid, en=t["name"]["english"], es=t["name"]["spanish"], file=LOC_FILE,
                       origin=f"unit_traits:{tid}")
        if t.get("desc"):
            # el juego busca <rasgo>_desc solo, como con los espíritus
            ctx.loc.define_and_reference(f"{tid}_desc", en=t["desc"]["english"], es=t["desc"]["spanish"],
                                         file=LOC_FILE, origin=f"unit_traits:{tid}")
        tag = t.get("country", "MEGANATIONS")
        dest = f"gfx/interface/traits/meganations/{tid}.dds"
        own = f"assets/{tag}/rasgos/{tid}.dds"
        # 2026-12-08 ("es el mismo círculo rojo para todo"): mientras no llega el definitivo, el provisorio
        # dibujado por tools/arte/rasgos_oficiales.py (una medalla con su símbolo); el disco liso, solo si falta
        provisorio = f"assets/{tag}/rasgos_provisorios/{tid}.dds"
        if (repo / own).exists():
            _copiar_icono_rasgo(ctx, repo / own, dest)
        elif (repo / provisorio).exists():
            _copiar_icono_rasgo(ctx, repo / provisorio, dest)
        else:
            color = ctx.spec.country(tag).color if tag != "MEGANATIONS" else (90, 110, 120)
            _write_trait_disc(ctx, dest, color)
        sprites.add("spriteType", Block([("name", Quoted(f"GFX_trait_{tid}")), ("texturefile", Quoted(dest))]))
    ctx.write_script("common/unit_leader/meganations_unit_traits.txt", Block([("leader_traits", body)]),
                     source=UNIT_TRAITS_SOURCE)
    ctx.write_script("interface/meganations_unit_traits.gfx", Block([("spriteTypes", sprites)]),
                     source=UNIT_TRAITS_SOURCE)
    return {t["id"] for t in traits}


# 2026-12-18: la medida de un ícono de rasgo en el juego (igual que los del juego, ver rasgos_mando)
TRAIT_SLOT = (23, 33)


def _copiar_icono_rasgo(ctx: BuildContext, src, relative: str) -> None:
    """Copia el ícono y, si es un DDS sin comprimir de otra medida (las medallas de 40x40), lo encaja en 23x33 para que
    no se pise con el rasgo de al lado en la lista de oficiales. Un DDS comprimido viaja tal cual."""
    from .rasgos_mando import encajar_dds
    data = src.read_bytes()
    path = ctx.mod_root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    sin_comprimir = len(data) >= 128 and data[:4] == b"DDS " and data[80:84] in (b"\x41\0\0\0", b"\x40\0\0\0") \
        and data[88] == 32 and data[84:88] == b"\0\0\0\0"
    path.write_bytes(encajar_dds(data, *TRAIT_SLOT) if sin_comprimir else data)
    ctx.track(path)


def _write_trait_disc(ctx: BuildContext, relative: str, color: tuple[int, int, int]) -> None:
    w, h = TRAIT_ICON_SIZE
    cx, cy, r = w / 2, h / 2, w / 2 - 2
    pixels = []
    for y in range(h):
        for x in range(w):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if d <= r - 3:
                pixels.append(tuple(min(255, int(c * 0.8) + 30) for c in color) + (255,))
            elif d <= r:
                pixels.append((200, 190, 150, 255))
            else:
                pixels.append((0, 0, 0, 0))
    path = ctx.mod_root / relative
    write_dds(path, w, h, pixels)
    from .rasgos_mando import encajar_dds
    path.write_bytes(encajar_dds(path.read_bytes(), *TRAIT_SLOT))
    ctx.track(path)


def _write_silhouette(ctx: BuildContext, relative: str, color: tuple[int, int, int],
                      size: tuple[int, int]) -> None:
    """Silueta de cabeza y hombros sobre un fondo oscuro del color del país."""
    w, h = size
    dark = tuple(int(c * 0.35) for c in color)
    light = tuple(min(255, int(c * 0.6) + 70) for c in color)
    cx, head_y, head_r = w / 2, h * 0.38, min(w, h) * 0.2
    sh_y, sh_rx, sh_ry = h * 0.95, w * 0.42, h * 0.32
    pixels = []
    for y in range(h):
        for x in range(w):
            in_head = (x - cx) ** 2 + (y - head_y) ** 2 <= head_r ** 2
            in_body = y >= h * 0.62 and ((x - cx) / sh_rx) ** 2 + ((y - sh_y) / sh_ry) ** 2 <= 1
            shade = 1 - 0.35 * y / h
            base = tuple(int(c * shade) for c in dark)
            pixels.append(light if in_head or in_body else base)
    path = ctx.mod_root / relative
    write_dds(path, w, h, pixels)
    from .rasgos_mando import encajar_dds
    path.write_bytes(encajar_dds(path.read_bytes(), *TRAIT_SLOT))
    ctx.track(path)


def _write_portrait(ctx: BuildContext, relative: str, color: tuple[int, int, int],
                    size: tuple[int, int] | None = None) -> None:
    """Retrato placeholder: fondo liso del color del país, con un marco claro.

    Se lee como placeholder a propósito (regla de arte del proyecto).
    """
    w, h = size or PORTRAIT_SIZE
    frame = tuple(min(255, int(c * 1.5) + 40) for c in color)
    pixels = [
        frame if x < 4 or y < 4 or x >= w - 4 or y >= h - 4 else color
        for y in range(h)
        for x in range(w)
    ]
    path = ctx.mod_root / relative
    write_dds(path, w, h, pixels)
    from .rasgos_mando import encajar_dds
    path.write_bytes(encajar_dds(path.read_bytes(), *TRAIT_SLOT))
    ctx.track(path)
