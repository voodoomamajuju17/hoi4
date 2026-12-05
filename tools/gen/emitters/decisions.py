"""Paneles de decisiones (spec/14_decisions.yaml).

Produce:
  common/decisions/categories/meganations_categories.txt
  common/decisions/meganations_decisions.txt
  localisation: <categoria>, <categoria>_desc, <decision>, <decision>_desc

Nada se escribe de memoria:
  - los campos que usamos (cost, days_re_enable, complete_effect...) se
    verifican contra los que usan las decisiones y categorías vanilla;
  - los íconos se eligen entre los que usan las decisiones vanilla
    (icon_prefer en orden, si no el primero disponible).
Sin --vanilla-path se emite con el primer ícono preferido y se avisa.
"""

from __future__ import annotations

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Quoted, parse_file
from . import ideas as ideas_mod
from . import effects as effects_mod
from .effects import EffectContext, scripted_effect_ids, render_conditions, render_effects

SOURCE = "spec/14_decisions.yaml"
LOC_FILE = "meganations_decisions"
DECISION_FIELDS = ("icon", "cost", "days_re_enable", "available", "complete_effect", "ai_will_do")
# Campos opcionales: se validan solo si algún spec los usa.
OPTIONAL_FIELDS = ("visible", "fire_only_once")
CATEGORY_FIELDS = ("icon", "allowed")


def emit(ctx: BuildContext) -> None:
    _emit(ctx)
    effects_mod.flush_tooltips(ctx)


def _emit(ctx: BuildContext) -> None:
    effects_mod.use_states(ctx.data.get("state_ids_by_name"))
    effects_mod.use_variable_names(ctx.spec.raw)
    effects_mod.use_build_context(ctx)
    effects_mod.use_territory(ctx.data.get("territory"))
    effects_mod.use_cores(ctx.data.get("state_cores"))
    effects_mod.use_equipment(ctx.vanilla)
    categories = (ctx.spec.raw.get("decisions") or {}).get("categories") or []
    scripted = (ctx.spec.raw.get("decisions") or {}).get("scripted_effects") or []
    if not categories and not scripted:
        return
    vanilla = _vanilla(ctx)
    known_ideas = ideas_mod.all_idea_ids(ctx)
    effects_used: dict[str, str] = {}
    from . import events as events_mod
    from .focus_trees import character_ids
    effect_ctx = EffectContext(
        known_ideas, {c.tag for c in ctx.spec.countries},
        ctx.vanilla.building_keys() if ctx.vanilla else None,
        ctx.vanilla.wargoal_types() if ctx.vanilla else None,
        warn=ctx.warn, characters=character_ids(ctx), events=events_mod.all_event_ids(ctx),
        scripted=scripted_effect_ids(ctx.spec.raw), dynamic_modifiers=effects_mod.dynamic_modifier_ids(ctx.spec.raw),
        tech_categories=ctx.vanilla.tech_categories() if ctx.vanilla else None,
        shared_slots=ctx.vanilla.shared_slot_buildings() if ctx.vanilla else None,
    )
    triggers_used = effect_ctx.triggers_used
    used_optional: set[str] = set()

    cats = Block()
    decs = Block()
    # 2026-11-15: las categorías de los paneles del recurso pasan a su ventana propia
    # (emitters/paneles.py): ahí van como botones; acá quedan solo para la IA, salvo las misiones
    from .paneles import categorias as _paneles
    de_panel = _paneles()
    acciones: dict[str, list[dict]] = {}
    for cat in categories:
        cid = cat["id"]
        tag = cat["country"]
        tags = tag if isinstance(tag, list) else [tag]   # panel compartido (la Señal, 2026-09-29)
        for t_ in tags:
            ctx.spec.country(t_)
        cb = Block()
        cb.add("icon", _icon(ctx, vanilla["category_icons"], cat.get("icon_prefer", [])))
        allowed = Block()
        if len(tags) == 1:
            allowed.add("original_tag", tags[0])
        else:
            allowed.add("OR", Block([("original_tag", t_) for t_ in tags]))
        cb.add("allowed", allowed)
        triggers_used.setdefault("original_tag", cid)
        vis_cat = render_conditions(cid, cat["visible"], triggers_used, where=SOURCE) if cat.get("visible") else Block()
        if cid in de_panel and not any(d.get("mission") for d in cat.get("decisions") or []):
            vis_cat.add("is_ai", True)
            triggers_used.setdefault("is_ai", cid)
        if vis_cat.entries:
            cb.add("visible", vis_cat)
        cats.add(ctx.loc.reference(cid, f"decisions:{cid}"), cb)
        _loc(ctx, cid, cat["name"], define_only=True)
        _loc(ctx, f"{cid}_desc", cat["desc"])

        body = Block()
        # after_effects: se aplican al final de CADA decisión del panel (ej.
        # recalcular la Sinergia del Directorio después de cada contrato).
        after = cat.get("after_effects") or []
        for d in cat.get("decisions", []) or []:
            did = d["id"]
            db = Block()
            db.add("icon", _icon(ctx, vanilla["decision_icons"], d.get("icon_prefer", [])))
            if not d.get("mission"):
                # error.log 2026-10-11: "Cost for normal missions not implemented"
                # (las misiones no llevan costo, ni siquiera 0)
                db.add("cost", int(d.get("cost", 0)))
            if d.get("cooldown_days"):
                db.add("days_re_enable", int(d["cooldown_days"]))
            vis = render_conditions(did, d["visible"], triggers_used, where=SOURCE) if d.get("visible") else None
            en_panel = cid in de_panel and not d.get("mission")
            if en_panel:
                vis_ia = Block(list(vis.entries) if vis else [])
                vis_ia.add("is_ai", True)
                triggers_used.setdefault("is_ai", did)
                db.add("visible", vis_ia)
                used_optional.add("visible")
            elif vis is not None:
                db.add("visible", vis)
                used_optional.add("visible")
            if d.get("fire_only_once"):
                db.add("fire_only_once", True)
                used_optional.add("fire_only_once")
            if d.get("available"):
                db.add("available", render_conditions(did, d["available"], triggers_used, where=SOURCE))
            if d.get("mission"):
                # misión con reloj (2026-10-10): se activa sola con `activation`,
                # se cumple cuando `available` da sí y si vence el plazo corre
                # `timeout_effects`
                m = d["mission"]
                db.add("days_mission_timeout", int(m["days"]))
                db.add("activation", render_conditions(did, m["activation"], triggers_used, where=SOURCE))
                db.add("timeout_effect", render_effects(did, list(d.get("timeout_effects") or []), effect_ctx,
                                                        effects_used, where=SOURCE))
                used_optional.update({"days_mission_timeout", "activation", "timeout_effect"})
            efecto = render_effects(did, list(d["effects"]) + list(after), effect_ctx, effects_used, where=SOURCE)
            db.add("complete_effect", efecto)
            if en_panel:
                acciones.setdefault(cid, []).append({
                    "id": did, "nombre": (d["name"]["english"], d["name"]["spanish"]),
                    "costo": int(d.get("cost", 0)), "espera": d.get("cooldown_days"),
                    "una_vez": bool(d.get("fire_only_once")), "visible": vis, "efectos": efecto,
                    "disponible": db.get("available") if d.get("available") else None,
                })
            ai = Block()
            ai_spec = d.get("ai") or {}
            ai.add("factor", ai_spec.get("factor", int(d.get("ai_factor", 1))))
            # peso condicional: la IA decide según el estado de la mecánica
            for m in ai_spec.get("modifiers") or []:
                mod = Block()
                mod.add("factor", m["factor"])
                mod.entries.extend(render_conditions(did, m["when"], triggers_used, where=SOURCE).entries)
                ai.add("modifier", mod)
            db.add("ai_will_do", ai)
            body.add(ctx.loc.reference(did, f"decisions:{did}"), db)
            _loc(ctx, did, d["name"], define_only=True)
            _loc(ctx, f"{did}_desc", d["desc"])
        decs.add(cid, body)

    if scripted:
        se = Block()
        for e in scripted:
            se.add(e["id"], render_effects(e["id"], e["effects"], effect_ctx, effects_used, where=SOURCE))
        ctx.write_script("common/scripted_effects/meganations_effects.txt", se, source=SOURCE)
    _emit_dynamic_modifiers(ctx)
    # 2026-10-17: ganchos del juego (on_actions), ej. on_nuke_drop para que el
    # mundo reaccione recién cuando alguien usa la bomba
    hooks = (ctx.spec.raw.get("decisions") or {}).get("on_actions") or []
    if hooks:
        merged: dict[str, Block] = {}
        for h in hooks:
            body_h = render_effects(h.get("id", h["hook"]), list(h["effects"]), effect_ctx, effects_used, where=SOURCE)
            dest = merged.setdefault(h["hook"], Block())
            dest.entries.extend(body_h.entries)
        on = Block()
        for hook, eff in merged.items():
            on.add(hook, Block([("effect", eff)]))
        ctx.write_script("common/on_actions/06_meganations_ganchos.txt", Block([("on_actions", on)]), source=SOURCE)
    ctx.data["paneles_acciones"] = acciones
    _check_fields(vanilla, ctx, used_optional)
    ctx.write_script("common/decisions/categories/meganations_categories.txt", cats, source=SOURCE)
    ctx.write_script("common/decisions/meganations_decisions.txt", decs, source=SOURCE)
    ctx.verify_keys("effects", effects_used)
    ctx.verify_keys("triggers", triggers_used)
    ctx.note(f"decisiones: {sum(len(c.get('decisions', [])) for c in categories)} en {len(categories)} panel(es)")


def _emit_dynamic_modifiers(ctx: BuildContext) -> None:
    """Espíritus vivos (dynamic_modifiers): cada modificador toma su valor de
    una variable del país, así el espíritu muestra el bonus de ESE momento.
    Las variables las calcula el pulso mensual de cada mecánica (math)."""
    mods = (ctx.spec.raw.get("decisions") or {}).get("dynamic_modifiers") or []
    if not mods:
        return
    gfx = ctx.vanilla.gfx_names() if ctx.vanilla else None
    idea_sprites = ideas_mod.generic_candidates(gfx or (), ctx.vanilla.gfx_textures() if ctx.vanilla else None,
                                                ctx.vanilla.root if ctx.vanilla else None)
    repo = ctx.spec.root.parent
    root = Block()
    sprites = Block()
    used: dict[str, str] = {}
    for m in mods:
        mid = m["id"]
        tag = m["country"]
        if tag is not None:
            ctx.spec.country(tag)
        # sin país (2026-10-01): sirve para cualquiera (ej. la Leva Forzosa de
        # las emergencias, que usan meganaciones y anarquías)
        tag = tag or "MEGANATIONS"
        if not mid.startswith(f"{tag}_"):
            raise SpecError(f"dynamic_modifier '{mid}' no empieza con '{tag}_'", where=SOURCE)
        values = m.get("modifiers") or {}
        if not values:
            raise SpecError(f"dynamic_modifier '{mid}': sin modificadores", where=SOURCE)
        body = Block()
        own = repo / "assets" / tag / "ideas" / f"{mid}.dds"
        if own.exists():
            texture = f"gfx/interface/ideas/meganations/{mid}.dds"
            ctx.copy_asset(f"assets/{tag}/ideas/{mid}.dds", texture)
            sprite = Block()
            sprite.add("name", Quoted(f"GFX_idea_{mid}"))
            sprite.add("texturefile", Quoted(texture))
            sprites.add("spriteType", sprite)
            body.add("icon", f"GFX_idea_{mid}")
        else:
            first = next(iter(values))
            generic = ideas_mod._generic_picture({first: 1}, idea_sprites)
            if not generic:
                # cualquier genérico del juego antes que el ícono vacío
                fallback = [n for n in idea_sprites if "generic" in n.lower()]
                generic = fallback[0][len("GFX_idea_"):] if fallback else None
            if generic:
                body.add("icon", f"GFX_idea_{generic}")
        body.add("enable", Block([("always", True)]))
        for key, var in values.items():
            if key.startswith("?"):
                # opcional (2026-10-11): si el juego no lo documenta, se saltea con aviso
                key = key[1:]
                if ctx.vanilla is not None and ctx.vanilla.documented_keys("modifiers") is not None \
                        and not ctx.vanilla.is_documented("modifiers", key):
                    ctx.warn(f"{mid}: el modificador '{key}' no existe en este juego; se omite.")
                    continue
                # 2026-11-20: también con variable (ej. el Golpe del Código de La Red)
                body.add(key, var if isinstance(var, str) else float(var))
                continue
            if isinstance(var, (int, float)) and not isinstance(var, bool):
                body.add(key, float(var))      # valor fijo (modificador con duración)
                used.setdefault(key, mid)
                continue
            if not isinstance(var, str):
                raise SpecError(f"{mid}.{key}: tiene que ser el nombre de una variable o un número", where=SOURCE)
            body.add(key, var)
            used.setdefault(key, mid)
        root.add(ctx.loc.reference(mid, f"dynamic_modifiers:{mid}"), body)
        _loc(ctx, mid, m["name"], define_only=True)
        _loc(ctx, f"{mid}_desc", m["desc"])
    ctx.write_script("common/dynamic_modifiers/meganations_dynamic_modifiers.txt", root, source=SOURCE)
    if sprites.entries:
        ctx.write_script("interface/meganations_dynamic_modifiers.gfx", Block([("spriteTypes", sprites)]),
                         source=SOURCE)
    ctx.verify_keys("modifiers", used)


def _vanilla(ctx: BuildContext) -> dict:
    out = {"decision_icons": [], "category_icons": [], "decision_fields": set(), "category_fields": set()}
    if ctx.vanilla is None:
        return out
    root = ctx.vanilla.root / "common" / "decisions"
    for path in sorted(root.glob("categories/*.txt")):
        try:
            block = parse_file(path)
        except ValueError:
            continue
        for _, cat in block.entries:
            if isinstance(cat, Block):
                out["category_fields"].update(cat.keys())
                icon = cat.get("icon")
                if icon is not None and not isinstance(icon, Block):
                    out["category_icons"].append(str(getattr(icon, "text", icon)))
    for path in sorted(root.glob("*.txt")):
        try:
            block = parse_file(path)
        except ValueError:
            continue
        for _, cat in block.entries:
            if not isinstance(cat, Block):
                continue
            for _, dec in cat.entries:
                if isinstance(dec, Block):
                    out["decision_fields"].update(dec.keys())
                    icon = dec.get("icon")
                    if icon is not None and not isinstance(icon, Block):
                        out["decision_icons"].append(str(getattr(icon, "text", icon)))
    return out


def _icon(ctx: BuildContext, available: list[str], prefer: list[str]) -> str:
    if not available:
        if ctx.vanilla is not None:
            ctx.warn("decisiones: no encontre iconos vanilla; uso el preferido sin verificar.")
        return prefer[0] if prefer else "generic_industry"
    for icon in prefer:
        if icon in available:
            return icon
    return available[0]


def _check_fields(vanilla: dict, ctx: BuildContext, used_optional: set[str] = frozenset()) -> None:
    if ctx.vanilla is None:
        return
    decision_fields = DECISION_FIELDS + tuple(sorted(used_optional))
    for fields, known, what in ((decision_fields, vanilla["decision_fields"], "decision"),
                                (CATEGORY_FIELDS, vanilla["category_fields"], "categoria")):
        if not known:
            continue
        missing = [f for f in fields if f not in known]
        if missing:
            raise SpecError(f"ninguna {what} vanilla usa {missing}: el formato cambio en esta version",
                            where=SOURCE)


def _loc(ctx: BuildContext, key: str, texts: dict, *, define_only: bool = False) -> None:
    if define_only:
        ctx.loc.define(key, en=texts["english"], es=texts["spanish"], file=LOC_FILE, origin=f"decisions:{key}")
    else:
        ctx.loc.define_and_reference(key, en=texts["english"], es=texts["spanish"],
                                     file=LOC_FILE, origin=f"decisions:{key}")
