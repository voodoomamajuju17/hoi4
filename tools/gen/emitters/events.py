"""Eventos y on_actions.

Produce:
  events/<namespace>.txt
  common/on_actions/00_meganations_on_actions.txt   (si algún evento es on_startup)
  localisation: <ns>.<n>.t, <ns>.<n>.d y <ns>.<n>.<letra> por opción

Los eventos con `trigger: { focus: X }` no se disparan desde acá: los agrega
el emisor de focos a la recompensa del foco (fired_by_focus). Todos son
`is_triggered_only`: nunca saltan solos por MTTH.

Imagen: se verifica contra interface/*.gfx. Si no existe se omite (el evento
carga sin imagen) y se avisa.
"""

from __future__ import annotations

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Quoted
from . import ideas as ideas_mod
from . import effects as effects_mod
from .effects import EffectContext, scripted_effect_ids, render_conditions, render_effects

SOURCE = "spec/12_events.yaml"
LOC_FILE = "meganations_events"
# sin "d" ni "t": son las claves del texto y el título (<id>.d, <id>.t)
OPTION_LETTERS = "abcefghi"


def _events(ctx: BuildContext):
    """(namespace, tag, evento) para cada evento del spec."""
    namespaces = ctx.spec.raw["events"].get("namespaces") or {}
    for ns, body in namespaces.items():
        for ev in body.get("events", []) or []:
            yield ns, body["country"], ev


def event_id(ns: str, ev: dict) -> str:
    return f"{ns}.{ev['id']}"


def fired_by_focus(ctx: BuildContext, focus_id: str) -> list[str]:
    out = []
    for ns, _, ev in _events(ctx):
        trig = ev.get("trigger")
        if isinstance(trig, dict) and trig.get("focus") == focus_id:
            out.append(event_id(ns, ev))
    return out


def all_event_ids(ctx: BuildContext) -> set[str]:
    return {event_id(ns, ev) for ns, _, ev in _events(ctx)}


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
    known_ideas = ideas_mod.all_idea_ids(ctx)
    icons = ctx.vanilla.gfx_names() if ctx.vanilla else None
    effects_used: dict[str, str] = {}
    startup: list[tuple[str, str]] = []  # (tag, id)
    capitulations: list[tuple[str, str, str]] = []  # (quien capitula, dueño del evento, id)
    civil_wars: list[tuple[str, str, str]] = []  # (país, bandera global de la guerra, id)
    by_ns: dict[str, Block] = {}
    seen: set[str] = set()
    own_sprites = Block()
    own_sprite_names: set[str] = set()
    focus_ids = _all_focus_ids(ctx)
    from .focus_trees import character_ids
    effect_ctx = EffectContext(
        known_ideas, {c.tag for c in ctx.spec.countries},
        wargoals=ctx.vanilla.wargoal_types() if ctx.vanilla else None,
        warn=ctx.warn, characters=character_ids(ctx), events=all_event_ids(ctx),
        scripted=scripted_effect_ids(ctx.spec.raw), dynamic_modifiers=effects_mod.dynamic_modifier_ids(ctx.spec.raw),
        tech_categories=ctx.vanilla.tech_categories() if ctx.vanilla else None,
    )

    for ns, tag, ev in _events(ctx):
        if tag is not None:          # sin país: eventos mundiales (los recibe cualquiera)
            ctx.spec.country(tag)
        eid = event_id(ns, ev)
        if eid in seen:
            raise SpecError(f"evento duplicado: {eid}", where="12_events.yaml")
        seen.add(eid)

        trig = ev.get("trigger")
        # civil_war_end trae su propio país (2026-10-11: el fin de la guerra de
        # los generales, igual para las 8 potencias)
        if tag is None and trig != "effect" and not (isinstance(trig, dict) and "civil_war_end" in trig):
            raise SpecError(f"{eid}: un evento mundial (sin country) solo puede dispararse por efecto", where="12_events.yaml")
        if trig == "on_startup":
            startup.append((tag, eid))
        elif trig == "effect":
            pass  # lo dispara el efecto `event` de un foco, decisión u otro evento
        elif isinstance(trig, dict) and "capitulation" in trig:
            # on_capitulation: cuando `loser` capitula y el dueño del evento está en guerra con él
            loser = trig["capitulation"]["loser"]
            ctx.spec.country(loser)
            capitulations.append((loser, tag, eid))
        elif isinstance(trig, dict) and "civil_war_end" in trig:
            # on_civil_war_end: ROOT es el que ganó (el país original o el bando
            # que se separó); el evento le llega al ganador, sea cual sea.
            cw = trig["civil_war_end"]
            ctx.spec.country(cw["tag"])
            civil_wars.append((cw["tag"], cw["flag"], eid))
        elif isinstance(trig, dict) and "focus" in trig:
            if trig["focus"] not in focus_ids:
                raise SpecError(f"{eid}: el foco '{trig['focus']}' no existe", where="12_events.yaml")
        else:
            raise SpecError(f"{eid}: trigger desconocido {trig!r}", where="12_events.yaml")

        b = Block()
        b.add("id", eid)
        b.add("title", _loc(ctx, f"{eid}.t", ev["title"]))
        b.add("desc", _loc(ctx, f"{eid}.d", ev["desc"]))
        picture = ev.get("picture")
        # `art`: la imagen es compartida por varios eventos (p. ej. los 168 armisticios)
        art = ev.get("art") or eid
        own = ctx.spec.root.parent / "assets" / "events" / f"{art}.dds"
        if own.exists():
            # convención de arte (tools/arte): assets/events/<id>.dds reemplaza la imagen genérica
            sprite_name = f"GFX_{art.replace('.', '_')}"
            if sprite_name not in own_sprite_names:
                own_sprite_names.add(sprite_name)
                ctx.copy_asset(f"assets/events/{art}.dds", f"gfx/event_pictures/meganations/{art}.dds")
                sp = Block()
                sp.add("name", Quoted(sprite_name))
                sp.add("texturefile", Quoted(f"gfx/event_pictures/meganations/{art}.dds"))
                own_sprites.add("spriteType", sp)
            b.add("picture", sprite_name)
            picture = None
        if picture:
            if icons is None:
                ctx.warn("imagenes de eventos: no se validaron contra interface/*.gfx (falta --vanilla-path).")
                b.add("picture", picture)
            elif picture in icons:
                b.add("picture", picture)
            else:
                ctx.warn(f"{eid}: la imagen '{picture}' no existe en el juego; el evento sale sin imagen.")
        b.add("is_triggered_only", True)
        if ev.get("when"):
            # 2026-10-16 (aventuras de las anarquías: "si deja de cumplirse el
            # requisito, se cancela la cadena"): un evento agendado con días no
            # sale si al llegar la fecha no se cumple la condición
            b.add("trigger", render_conditions(eid, ev["when"], effect_ctx.triggers_used, where="12_events.yaml"))
        immediate = Block()
        if not ev.get("hidden"):
            # Rastro en game.log (Documentos/Paradox Interactive/Hearts of Iron IV/logs):
            # así se puede ver qué eventos saltaron en una partida.
            immediate.add("log", Quoted(f"[GetDateText] MEGANATIONS evento {eid} para [Root.GetTag]"))
            effects_used.setdefault("log", eid)
        if ev.get("immediate"):
            # efectos al salir el evento, antes de que se elija una opción
            immediate.entries.extend(render_effects(eid, ev["immediate"], effect_ctx, effects_used,
                                                    where="12_events.yaml").entries)
        # 2026-12-07 (partida a 2120: Roma aceptó el armisticio que pidió la Comuna y, como "cada uno se queda con
        # lo que ocupa" vale para todo el bando, el Directorio se quedó con lo romano: de 278 regiones a 19). Antes
        # de elegir se cuenta cuánto de lo nuestro ocupa su bando y cuánto de lo suyo ocupa el nuestro; la IA no
        # firma un armisticio en el que pierde más de lo que gana.
        firma = {o_i: _armisticio_de(o) for o_i, o in enumerate(ev.get("options") or [])}
        firma = {k: v for k, v in firma.items() if v}
        for otro in dict.fromkeys(firma.values()):
            immediate.entries.extend(_cuenta_armisticio(otro).entries)
            for k in ("set_variable", "add_to_variable", "every_state"):
                effects_used.setdefault(k, eid)
            for k in ("tag", "is_subject_of", "is_in_faction_with", "check_variable"):
                effect_ctx.triggers_used.setdefault(k, eid)
        if immediate.entries:
            b.add("immediate", immediate)
        if ev.get("hidden"):
            b.add("hidden", True)  # evento de mantenimiento: corre sin ventana (hide_window no existe en HOI4)

        options = ev.get("options") or []
        if not options or len(options) > len(OPTION_LETTERS):
            raise SpecError(f"{eid}: entre 1 y {len(OPTION_LETTERS)} opciones", where="12_events.yaml")
        for o_i, (letter, opt) in enumerate(zip(OPTION_LETTERS, options)):
            if o_i in firma:
                opt = _ia_no_firma_perdiendo(opt, firma[o_i])
            ob = render_effects(eid, opt.get("effects") or [], effect_ctx, effects_used, where="12_events.yaml")
            ob.entries.insert(0, ("name", _loc(ctx, f"{eid}.{letter}", opt["name"])))
            if opt.get("when"):
                # opción que solo aparece si se cumple la condición
                ob.entries.insert(1, ("trigger", render_conditions(
                    eid, opt["when"], effect_ctx.triggers_used, where="12_events.yaml")))
            if "ai_chance" in opt:
                ac = opt["ai_chance"]
                if isinstance(ac, dict):
                    # base + modificadores con condición (2026-10-10: la IA con el
                    # destino abierto sigue la guerra en vez de firmar)
                    acb = Block([("base", ac.get("base", 1))])
                    for m in ac.get("modifiers") or []:
                        mb = Block([("factor", m["factor"])])
                        mb.entries.extend(render_conditions(eid, m["when"], effect_ctx.triggers_used,
                                                            where="12_events.yaml").entries)
                        acb.add("modifier", mb)
                    ob.add("ai_chance", acb)
                else:
                    ob.add("ai_chance", Block([("factor", ac)]))
            b.add("option", ob)

        by_ns.setdefault(ns, Block()).add("country_event", b)

    if own_sprites.entries:
        gfx_root = Block()
        gfx_root.add("spriteTypes", own_sprites)
        ctx.write_script("interface/meganations_events.gfx", gfx_root, source=SOURCE)

    for ns, events in by_ns.items():
        root = Block()
        root.add("add_namespace", ns)
        root.entries.extend(events.entries)
        ctx.write_script(f"events/{ns}.txt", root, source=SOURCE)

    if startup:
        _emit_on_actions(ctx, startup)
        effects_used.setdefault("country_event", "on_startup")
    if capitulations:
        _emit_capitulations(ctx, capitulations, effect_ctx.triggers_used)
        effects_used.setdefault("country_event", "on_capitulation")
    if civil_wars:
        effect = Block()
        for tag, flag, eid in civil_wars:
            effect.add("if", Block([
                ("limit", Block([("original_tag", tag), ("has_global_flag", flag)])),
                ("clr_global_flag", flag),
                ("country_event", eid)]))
        root = Block([("on_actions", Block([("on_civil_war_end", Block([("effect", effect)]))]))])
        ctx.write_script("common/on_actions/04_meganations_civil_war.txt", root, source=SOURCE)
        effects_used.setdefault("clr_global_flag", "on_civil_war_end")
        effects_used.setdefault("country_event", "on_civil_war_end")
        effect_ctx.triggers_used.setdefault("original_tag", "on_civil_war_end")
        effect_ctx.triggers_used.setdefault("has_global_flag", "on_civil_war_end")
    ctx.verify_keys("effects", effects_used)
    ctx.verify_keys("triggers", effect_ctx.triggers_used)


def _emit_on_actions(ctx: BuildContext, startup: list[tuple[str, str]]) -> None:
    if ctx.vanilla is not None:
        found = any(
            "on_startup" in p.read_text(encoding="utf-8-sig", errors="replace")
            for p in (ctx.vanilla.root / "common" / "on_actions").glob("*.txt")
        )
        if not found:
            raise SpecError("on_startup no aparece en common/on_actions/ del juego", where="12_events.yaml")

    effect = Block()
    for tag, eid in startup:
        scope = Block()
        scope.add("country_event", eid)
        effect.add(tag, scope)
    on_startup = Block()
    on_startup.add("effect", effect)
    actions = Block()
    actions.add("on_startup", on_startup)
    root = Block()
    root.add("on_actions", actions)
    ctx.write_script("common/on_actions/00_meganations_on_actions.txt", root, source=SOURCE)


def _emit_capitulations(ctx: BuildContext, items: list[tuple[str, str, str]], triggers_used: dict) -> None:
    """on_capitulation: ROOT es el país que capitula. El evento le llega al
    dueño si en ese momento está en guerra con él."""
    if ctx.vanilla is not None:
        found = any(
            "on_capitulation" in p.read_text(encoding="utf-8-sig", errors="replace")
            for p in (ctx.vanilla.root / "common" / "on_actions").glob("*.txt")
        )
        if not found:
            ctx.warn("on_capitulation no aparece en common/on_actions/ del juego: los eventos de capitulacion no se conectan.")
            return
    effect = Block()
    for loser, owner, eid in items:
        # No se depende de si ROOT es el que capitula o el que gana (el usuario
        # no vio saltar la cadena de los Emiratos): basta con que `loser` haya
        # capitulado y el dueño esté en guerra con él. Una sola vez (bandera).
        flag = f"{owner}_capitulacion_{loser.lower()}"
        cond = Block([(loser, Block([("has_capitulated", True)])),
                      (owner, Block([("has_war_with", loser),
                                     ("NOT", Block([("has_country_flag", flag)]))]))])
        body = Block([("limit", cond), (owner, Block([("set_country_flag", flag), ("country_event", eid)]))])
        effect.add("if", body)
    triggers_used.setdefault("has_capitulated", "on_capitulation")
    triggers_used.setdefault("has_war_with", "on_capitulation")
    triggers_used.setdefault("has_country_flag", "on_capitulation")
    root = Block([("on_actions", Block([("on_capitulation", Block([("effect", effect)]))]))])
    ctx.write_script("common/on_actions/03_meganations_capitulation.txt", root, source=SOURCE)


def _all_focus_ids(ctx: BuildContext) -> set[str]:
    out = set()
    for tree in (ctx.spec.raw["focus_trees"].get("trees") or {}).values():
        if isinstance(tree, dict):
            for branch in tree.get("branches", []) or []:
                out.update(f["id"] for f in branch.get("focuses", []) or [])
    return out


def _loc(ctx: BuildContext, key: str, texts: dict) -> str:
    return ctx.loc.define_and_reference(
        key, en=texts["english"], es=texts["spanish"], file=LOC_FILE, origin=f"events:{key}"
    )


def _armisticio_de(opt: dict) -> str | None:
    """El país con el que firma la opción (un `armistice` entre sus efectos de primer nivel), o None."""
    return next((e["value"] for e in opt.get("effects") or [] if isinstance(e, dict) and e.get("effect") == "armistice"),
                None)


def _bando(lider: str) -> Block:
    # el mismo bando que usa el efecto armistice (effects.py): él, sus satélites y su facción
    return Block([("OR", Block([("tag", lider), ("is_subject_of", lider), ("is_in_faction_with", lider)]))])


def _cuenta_armisticio(otro: str) -> Block:
    var = f"MN_arm_{otro}" if otro not in ("ROOT", "FROM", "PREV") else f"MN_arm_{otro.lower()}"
    out = Block()
    out.add("set_variable", Block([(f"{var}_pierdo", 0)]))
    out.add("set_variable", Block([(f"{var}_gano", 0)]))
    for owner, controller, cual in (("ROOT", otro, "pierdo"), (otro, "ROOT", "gano")):
        out.add("every_state", Block([
            ("limit", Block([("OWNER", _bando(owner)), ("CONTROLLER", _bando(controller))])),
            ("ROOT", Block([("add_to_variable", Block([(f"{var}_{cual}", 1)]))]))]))
    return out


def _ia_no_firma_perdiendo(opt: dict, otro: str) -> dict:
    """La opción con un modificador de IA: factor 0 si pierde más regiones de las que gana."""
    var = f"MN_arm_{otro}" if otro not in ("ROOT", "FROM", "PREV") else f"MN_arm_{otro.lower()}"
    cond = {"variable_below": {"var": f"{var}_gano", "value": f"{var}_pierdo"}}   # gana menos de lo que pierde
    ac = opt.get("ai_chance", 1)
    if not isinstance(ac, dict):
        ac = {"base": ac, "modifiers": []}
    ac = {"base": ac.get("base", 1), "modifiers": list(ac.get("modifiers") or []) + [{"factor": 0, "when": cond}]}
    return {**opt, "ai_chance": ac}
