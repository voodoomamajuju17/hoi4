"""Unidades únicas (spec/20_unique_units.yaml).

Produce:
  common/scripted_effects/meganations_unique_units.txt   <id>_desbloqueo
  common/ideas/meganations_unique_units.txt              el espíritu de cada unidad
y deja para otros emisores:
  ctx.data["tech_locks"]        tech -> TAG: solo ese país la investiga (research.py
                                la bloquea con allow/allow_branch; ver lock_techs)
  ctx.data["unique_ai_plans"]   planes de IA que se activan con el desbloqueo (ai.py)
Además saca de las tecnologías de arranque de cada país (military.py) las
que son únicas de otro.

Nada se escribe de memoria: el chasis, sus casillas, las piezas, el equipo y
las tecnologías que los habilitan se leen de la instalación. Una preferencia
del spec que no existe se saltea; lo que quedó va al reporte.
"""

from __future__ import annotations

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Compare, Quoted, parse_file, text
from . import ideas as ideas_mod
from .effects import EffectContext, render_effects

UPKEEP_EFFECT = "MEGANATIONS_unidades_unicas_ia"
SOURCE = "spec/20_unique_units.yaml"
LOC_FILE = "replace/meganations_unique_units"


def emit(ctx: BuildContext) -> None:
    units = (ctx.spec.raw.get("unique_units") or {}).get("units") or []
    if not units:
        return
    if ctx.vanilla is None:
        ctx.skip("unidades unicas", "el chasis, las piezas y las tecnologias salen del juego instalado", "Q035")
        return
    tree = ctx.vanilla.tech_tree()
    equip = _equipment_blocks(ctx.vanilla.root)
    modules = _module_blocks(ctx.vanilla.root)
    sub_units = ctx.vanilla.sub_units()
    look = ctx.spec.raw.get("research_look") or {}
    renamed = set(look.get("techs") or {}) | set(look.get("equipment") or {})
    gfx = ctx.vanilla.gfx_names()
    idea_sprites = ideas_mod.generic_candidates(gfx or (), ctx.vanilla.gfx_textures(), ctx.vanilla.root)
    enabled_by: dict[str, str] = {}
    for t, info in sorted(tree.items(), key=lambda kv: (kv[1]["year"], kv[0])):
        for e in info["enables"]:
            enabled_by.setdefault(e, t)

    locks: dict[str, str] = ctx.data.setdefault("tech_locks", {})
    visible: set[str] = ctx.data.setdefault("tech_locks_visible", set())
    plans: list[dict] = ctx.data.setdefault("unique_ai_plans", [])
    effects = Block()
    sub_changes: dict[str, dict] = {}
    upkeep_calls: list[tuple[str, str]] = []
    sat_triggers: dict[str, str] = {}
    ideas = Block()
    effects_used: dict[str, str] = {}
    modifiers_used: dict[str, str] = {}
    ec = EffectContext(set(), {c.tag for c in ctx.spec.countries})
    for u in units:
        uid, tag = u["id"], u["country"]
        ctx.spec.country(tag)
        if not uid.startswith(f"{tag}_"):
            raise SpecError(f"la unidad '{uid}' de {tag} no empieza con '{tag}_'", where=SOURCE)

        # 1. Bloqueo de la investigación. Explícitas (las que existan) y las
        # que SOLO habilitan cosas con alguna de las palabras de `enables`.
        lock = u.get("lock") or {}
        words = lock.get("enables") or []
        locked = [t for t in lock.get("techs") or [] if t in tree]
        locked += [t for t, info in tree.items() if t not in locked and words and info["enables"]
                   and all(any(w in e for w in words) for e in info["enables"])]
        for t in locked:
            if locks.get(t, tag) != tag:
                raise SpecError(f"{uid}: la tecnologia '{t}' ya es unica de {locks[t]}", where=SOURCE)
            locks[t] = tag
            if lock.get("hide_branch") is False:
                visible.add(t)
        if not locked:
            ctx.warn(f"{uid}: ninguna tecnologia para bloquear en este juego; la unidad no es unica.")

        # 2. El equipo de la unidad: un diseño armado o un equipo fijo
        design = u.get("design") or {}
        grant: list[str] = []
        variant, version = None, None
        if design:
            variant, grant = _design(ctx, uid, design, equip, modules, tree, enabled_by)
            eq_type = text(variant.get("type")) if variant is not None else None
            version = design["name"] if variant is not None else None
            # 2026-10-09 (captura: "Gliptodonte Mk4" con el tanque del juego): los
            # tanques, aviones y barcos diseñados muestran el ícono que lleva el
            # diseño, no el del equipo. Con su imagen (faction_tech la registra
            # como GFX_<TAG>_<equipo>_medium), el diseño la lleva.
            if eq_type and (ctx.spec.root.parent / "assets" / tag / "armas" / f"{uid}.dds").exists():
                variant.entries = [(k, v) for k, v in variant.entries if k != "icon"]
                variant.add("icon", Quoted(f"GFX_{tag}_{eq_type}_medium"))
        else:
            eq_type = _fixed_equipment(u.get("equipment") or [], equip, enabled_by)
            if u.get("equipment") and not eq_type:
                ctx.warn(f"{uid}: el juego no tiene equipo para {u['equipment']}")
        if eq_type and eq_type in enabled_by:
            grant.insert(0, enabled_by[eq_type])
        g = u.get("grant") or {}
        grant = [t for t in g.get("techs") or [] if t in tree] + grant
        for word in g.get("techs_enabling") or []:
            hit = next((t for e, t in sorted(enabled_by.items(), key=lambda kv: (tree[kv[1]]["year"], kv[0]))
                        if word in e), None)
            if hit:
                grant.append(hit)
        grant = list(dict.fromkeys(grant))

        body = Block()
        if grant:
            body.add("set_technology", Block([(t, 1) for t in grant] + [("popup", False)]))
            effects_used.setdefault("set_technology", uid)
        if variant is not None:
            body.add("create_equipment_variant", variant)
            effects_used.setdefault("create_equipment_variant", uid)
        stock = [(eq_type, int(g.get("equipment", 0)), version)] if eq_type and g.get("equipment") else []
        for extra in g.get("extra_equipment") or []:
            t = _fixed_equipment([extra["like"]], equip, enabled_by)
            if t:
                stock.append((t, int(extra["amount"]), None))
        for t, amount, ver in stock:
            sb = Block([("type", t), ("amount", amount), ("producer", tag)])
            if ver:
                sb.add("variant_name", Quoted(ver))
            body.add("add_equipment_to_stockpile", sb)
            effects_used.setdefault("add_equipment_to_stockpile", uid)

        # plantilla y divisiones de arranque (el DSL de focos/eventos: el
        # nombre sale como una sola palabra, create_unit lo necesita así)
        tpl = u.get("template")
        dsl: list[dict] = [{"effect": "flag", "value": f"{uid}_desbloqueado"}]
        if tpl and tpl.get("support"):
            # apoyo opcional (2026-10-27): una compañía que el juego no tiene se omite sola
            gone = [r for r in tpl["support"] if r not in sub_units]
            if gone:
                ctx.warn(f"{uid}: compañias de apoyo que el juego no tiene ({', '.join(gone)}): se omiten")
                tpl = dict(tpl, support=[r for r in tpl["support"] if r in sub_units])
        bad = [r for r in (tpl or {}).get("regiments", []) + ((tpl or {}).get("support") or []) if r not in sub_units]
        if bad:
            ctx.warn(f"{uid}: batallones que el juego no tiene ({', '.join(bad)}): sin plantilla ni divisiones")
        if tpl and not bad:
            # lo que el juego trata como apoyo va en `support` aunque el spec lo
            # ponga como batallón (el superpesado es apoyo en 1.19.3)
            support_type = ctx.vanilla.support_sub_units()
            regs = [r for r in tpl["regiments"] if r not in support_type]
            sup = list(tpl.get("support") or []) + [r for r in tpl["regiments"] if r in support_type]
            if len(sup) > 5:
                ctx.warn(f"{uid}: mas de 5 compañias de apoyo; se dejan 5")
                sup = sup[:5]
            if not regs:
                regs = ["infantry"]
            dsl.append({"effect": "division_template", "name": tpl["name"], "regiments": regs,
                        "support": sup})
            if int(u.get("divisions", 0) or 0):
                dsl.append(dict({"effect": "create_units", "template": tpl["name"], "count": int(u["divisions"]),
                                 "experience": 0.3}, **_zona(u)))
        body.entries.extend(render_effects(uid, dsl, ec, effects_used, where=SOURCE).entries)

        # cola de producción: arranca fabricándola (jugador e IA)
        prod = u.get("production")
        if prod and eq_type:
            eb = Block([("type", eq_type), ("creator", Quoted(tag))])
            if version:
                eb.add("version_name", Quoted(version))
            body.add("add_equipment_production", Block([
                ("equipment", eb), ("requested_factories", int(prod.get("factories", 1))),
                ("progress", float(prod.get("progress", 0))), ("amount", int(prod.get("amount", 1)))]))
            effects_used.setdefault("add_equipment_production", uid)

        # 3. El espíritu
        spirit = u.get("spirit")
        if spirit and not eq_type and not spirit.get("modifiers"):
            ctx.warn(f"{uid}: sin equipo en este juego, el espiritu {spirit['id']} no se crea")
            spirit = None
        if spirit:
            sid = spirit["id"]
            idea = Block()
            picture = _picture(idea_sprites, spirit.get("picture_prefer") or [])
            if picture:
                idea.add("picture", picture)
            idea.add("allowed", Block([("always", False)]))
            idea.add("removal_cost", -1)
            mods = Block()
            for key, value in (spirit.get("modifiers") or {}).items():
                if key.startswith("?"):
                    key = key[1:]
                    if ctx.vanilla.documented_keys("modifiers") is not None \
                            and not ctx.vanilla.is_documented("modifiers", key):
                        ctx.warn(f"{sid}: el modificador '{key}' no existe en este juego; se omite.")
                        continue
                else:
                    modifiers_used.setdefault(key, sid)
                mods.add(key, float(value))
            if mods.entries:
                idea.add("modifier", mods)
            if spirit.get("equipment_bonus") and eq_type:
                chassis = equip.get(eq_type) or Block()
                archetype = text(chassis.get("archetype")) or eq_type
                bonus = Block([(k, float(v)) for k, v in spirit["equipment_bonus"].items()] + [("instant", True)])
                idea.add("equipment_bonus", Block([(archetype, bonus)]))
            if not mods.entries and idea.get("equipment_bonus") is None:
                idea.add("modifier", Block([("army_org_factor", 0.0)]))   # el juego no acepta una idea vacía
            ideas.add(ctx.loc.reference(sid, f"unique:{sid}"), idea)
            ctx.loc.define(sid, en=spirit["name"]["english"], es=spirit["name"]["spanish"],
                           file="meganations_unique_units", origin=f"unique:{sid}")
            ctx.loc.define_and_reference(f"{sid}_desc", en=spirit["desc"]["english"], es=spirit["desc"]["spanish"],
                                         file="meganations_unique_units", origin=f"unique:{sid}")
            body.add("add_ideas", sid)
            effects_used.setdefault("add_ideas", uid)

        # 2026-11-09 ("¿las naciones están haciendo sus unidades únicas y usándolas?"): queda en
        # game.log, así una partida de observador muestra cuándo y quién la desbloqueó
        body.add("log", Quoted(f"[GetDateText] MEGANATIONS unica {uid} desbloqueada por [Root.GetTag]"))
        # 2026-12-20 (desbloqueo de respaldo para la IA): una sola vez; si ya está desbloqueada, no hace nada
        # (ni divisiones ni producción de más si después igual toma la decisión o captura una capital)
        effects.add(f"{uid}_desbloqueo", Block([("if", Block(
            [("limit", Block([("NOT", Block([("has_country_flag", f"{uid}_desbloqueado")]))]))] + body.entries))]))

        # 2026-10-27 (partida de observador: "no veo que la IA la produzca"): el
        # juego no conoce el equipo como id de producción de la IA y no arma
        # divisiones con plantillas que no diseñó. Cada `every_days` la IA dueña
        # encarga el modelo más nuevo que tenga y suma `divisions` divisiones.
        upkeep = u.get("ai_upkeep")
        if upkeep is None and u.get("production") and eq_type:
            # sin ai_upkeep propio: lo mismo que encarga al desbloquearla, cada 180 días
            pr = u["production"]
            upkeep = {"every_days": 180, "amount": int(pr.get("amount", 50)),
                      "factories": int(pr.get("factories", 2)), "divisions": 1}
        if upkeep:
            keep = Block()
            cond = Block([("is_ai", True), ("has_country_flag", f"{uid}_desbloqueado"),
                          ("NOT", Block([("has_country_flag", f"{uid}_ia_espera")]))])
            keep.add("log", Quoted(f"[GetDateText] MEGANATIONS unica {uid} la IA encarga su equipo"
                                   + (" y suma una division" if tpl and not bad and int(upkeep.get("divisions", 0) or 0) else "")))
            keep.add("set_country_flag", Block([("flag", f"{uid}_ia_espera"), ("value", 1),
                                                ("days", int(upkeep.get("every_days", 180)))]))
            models = [(t, e) for t, e in (upkeep.get("models") or [])] + ([(None, eq_type)] if eq_type else [])
            chain = None
            for i, (tech, eq) in enumerate(models):
                eqb = Block([("type", eq), ("creator", Quoted(tag))])
                if tech is None and version:
                    eqb.add("version_name", Quoted(version))
                order = Block([("equipment", eqb),
                               ("requested_factories", int(upkeep.get("factories", 2))),
                               ("progress", 0.0), ("amount", int(upkeep.get("amount", 100)))])
                if tech is None:
                    branch = Block([("add_equipment_production", order)])
                    if chain is None:
                        keep.entries.extend(branch.entries)
                    else:
                        keep.add("else", branch)
                    break
                b = Block([("limit", Block([("has_tech", tech)])), ("add_equipment_production", order)])
                keep.add("if" if chain is None else "else_if", b)
                chain = True
            if tpl and not bad and int(upkeep.get("divisions", 0) or 0):
                # error.log 2026-11-01 ("Malformed token: Onagros", "create_unit error reading
                # army data"): la IA edita o borra la plantilla; si falta, se vuelve a crear
                keep.entries.extend(render_effects(uid, [
                    {"effect": "ensure_template", "name": tpl["name"], "regiments": regs, "support": sup},
                    dict({"effect": "create_units", "template": tpl["name"],
                          "count": int(upkeep["divisions"]), "experience": 0.2}, **_zona(u))], ec, effects_used,
                    where=SOURCE).entries)
            first = (u.get("lock") or {}).get("techs") or []
            first = [t for t in first if t in locked][:1]
            catch = []
            if first:
                # la IA que investigó la tecnología sin tomar la decisión recibe el desbloqueo igual
                catch = [("if", Block([("limit", Block([("is_ai", True), ("has_tech", first[0]),
                                                        ("NOT", Block([("has_country_flag", f"{uid}_desbloqueado")]))])),
                                       (f"{uid}_desbloqueo", True)]))]
            # 2026-12-20 (partida a 2105: Roma y la Alta Mar nunca juntaron Gloria ni Botín para la decisión): la IA que
            # para la fecha de respaldo no la tiene la desbloquea igual; el jugador sigue con su requisito
            respaldo = str(u.get("ia_respaldo", "2102.1.1"))
            catch.append(("if", Block([("limit", Block([("is_ai", True), ("date", Compare(">", respaldo)),
                                                        ("NOT", Block([("has_country_flag", f"{uid}_desbloqueado")]))])),
                                       ("log", Quoted(f"[GetDateText] MEGANATIONS unica {uid} desbloqueo de respaldo "
                                                      f"(IA sin la decision para {respaldo})")),
                                       (f"{uid}_desbloqueo", True)])))
            effects.add(f"{uid}_ia_produccion", Block(catch + [("if", Block([("limit", cond)] + keep.entries))]))
            upkeep_calls.append((tag, f"{uid}_ia_produccion"))
            effects_used.setdefault("add_equipment_production", uid)

        # Botín de capital (2026-10-10): al tomar la capital de un enemigo
        # (meganación o anarquía) el evento corre <id>_botin: si la unidad no
        # estaba desbloqueada se desbloquea, llega su equipo (o se encarga, si
        # es un barco) y 3 divisiones gigantes salen en la capital propia.
        spoils = u.get("capital_spoils")
        if spoils:
            loot = Block([("if", Block([
                ("limit", Block([("NOT", Block([("has_country_flag", f"{uid}_desbloqueado")]))])),
                (f"{uid}_desbloqueo", True)]))])
            if eq_type and spoils.get("equipment") and any(w in eq_type for w in ("railway_gun", "ship_hull")):
                # el juego no los acepta en el depósito (error.log 2026-10-13)
                raise SpecError(f"{uid}: botin de capital con '{eq_type}' en el deposito; "
                                "los trenes blindados y los barcos van con `production`", where=SOURCE)
            if eq_type and spoils.get("equipment"):
                sb = Block([("type", eq_type), ("amount", int(spoils["equipment"])), ("producer", tag)])
                if version:
                    sb.add("variant_name", Quoted(version))
                loot.add("add_equipment_to_stockpile", sb)
            if eq_type and spoils.get("production"):
                pr = spoils["production"]
                eb = Block([("type", eq_type), ("creator", Quoted(tag))])
                if version:
                    eb.add("version_name", Quoted(version))
                loot.add("add_equipment_production", Block([
                    ("equipment", eb), ("requested_factories", int(pr.get("factories", 1))),
                    ("progress", float(pr.get("progress", 0))), ("amount", int(pr.get("amount", 1)))]))
                effects_used.setdefault("add_equipment_production", uid)
            stpl = spoils.get("template") or {}
            regs = [r if r in sub_units else "infantry" for r in stpl.get("regiments") or []]
            missing = sorted({r for r in stpl.get("regiments") or [] if r not in sub_units})
            if missing:
                ctx.warn(f"{uid}: botin de capital con batallones que el juego no tiene ({', '.join(missing)}): van de infanteria")
            if regs:
                support_type = ctx.vanilla.support_sub_units()
                line = [r for r in regs if r not in support_type][:25] or ["infantry"]
                sup = [r for r in regs if r in support_type][:5]
                loot_dsl = [{"effect": "division_template", "name": stpl["name"], "regiments": line, "support": sup},
                            {"effect": "create_units", "template": stpl["name"], "count": int(spoils.get("divisions", 3)),
                             "experience": float(spoils.get("experience", 0.5))}]
                loot.entries.extend(render_effects(uid, loot_dsl, ec, effects_used, where=SOURCE).entries)
            effects.add(f"{uid}_botin", loot)
            ctx.data.setdefault("capital_spoils", {})[tag] = spoils["event"]
            ctx.note(f"botin de capital {uid}: {spoils.get('equipment') or spoils.get('production')} "
                     f"de {eq_type or '-'} y {spoils.get('divisions', 3)} divisiones '{stpl.get('name')}' de {len(line) if regs else 0} batallones")

        # Estadísticas del batallón que no son del equipo (ej. uso de
        # suministros): se cambia la definición del juego (solo la tiene esta
        # potencia). Factor: 1.05 = +5%.
        if u.get("sub_unit_stats"):
            for k, v in u["sub_unit_stats"].items():
                sub_changes.setdefault(k, {}).update(v)
        # Límite sin spam (2026-10-18, pedido del usuario): los batallones únicos
        # cuentan como fuerzas especiales (tope del juego: un porcentaje de todos
        # los batallones); el espíritu sube ese tope para que no quede bajo.
        cap = u.get("cap") or {}
        for k in cap.get("special_forces") or []:
            sub_changes.setdefault(k, {})["special_forces"] = True
        # Barcos, aviones y trenes únicos: con demasiados, la producción se satura
        # (un espíritu que encarece el equipo hasta bajar del tope).
        sat = cap.get("saturation")
        if sat and not eq_type:
            effects.add(f"{uid}_revisar_saturacion", Block())   # sin equipo en este juego: no hace nada
        if sat and eq_type:
            chassis = equip.get(eq_type) or Block()
            archetype = text(chassis.get("archetype")) or eq_type
            sat_id = f"{uid}_saturacion"
            kind, size = sat["kind"], int(sat["size"])
            if kind == "navy":
                trig = ("has_navy_size", Block([("size", Compare(">", size - 1)), ("type", sat["type"])]))
            elif kind == "air":
                trig = ("has_deployed_air_force_size", Block([("size", Compare(">", size - 1)), ("type", sat["type"])]))
            else:
                trig = ("has_equipment", Block([(archetype, Compare(">", size - 1))]))
            sat_triggers[trig[0]] = uid
            idea = Block([("allowed", Block([("always", False)])), ("removal_cost", -1)])
            pic = _picture(idea_sprites, ["industry", "production", "factory"])
            if pic:
                idea.add("picture", pic)
            idea.add("equipment_bonus", Block([(archetype, Block([("build_cost_ic", float(sat.get("build_cost", 0.5))),
                                                                   ("instant", True)]))]))
            ideas.add(ctx.loc.reference(sat_id, f"unique:{sat_id}"), idea)
            ctx.loc.define(sat_id, en=sat["name"]["english"], es=sat["name"]["spanish"],
                           file="meganations_unique_units", origin=f"unique:{sat_id}")
            ctx.loc.define_and_reference(f"{sat_id}_desc", en=sat["desc"]["english"], es=sat["desc"]["spanish"],
                                         file="meganations_unique_units", origin=f"unique:{sat_id}")
            check = Block()
            check.add("if", Block([("limit", Block([trig, ("NOT", Block([("has_idea", sat_id)]))])), ("add_ideas", sat_id)]))
            check.add("else_if", Block([("limit", Block([("NOT", Block([trig])), ("has_idea", sat_id)])), ("remove_ideas", sat_id)]))
            effects.add(f"{uid}_revisar_saturacion", check)
            effects_used.setdefault("add_ideas", uid)
            effects_used.setdefault("remove_ideas", uid)
            ctx.note(f"unidad unica {uid}: saturacion con {trig[0]} > {size - 1} (+{sat.get('build_cost', 0.5):g} de costo)")

        # 4. IA: después del desbloqueo, que la fabrique (sin exagerar)
        if u.get("ai"):
            plans.append({"id": f"{uid}_produccion", "country": tag, "strategies": list(u["ai"]),
                          "enable": {"flag": f"{uid}_desbloqueado"}})

        # Para el arte (faction_tech): su ícono en el equipo y las tecnologías propias
        ctx.data.setdefault("uu_art", []).append({"id": uid, "tag": tag, "equipment": eq_type,
                                                   "techs": sorted(locked),
                                                   # imagen por nivel (assets/<TAG>/armas/<id>_<n>.dds)
                                                   "levels": {int(n): list(ts) for n, ts in (u.get("art_levels") or {}).items()}})

        # 5. Nombres: el batallón (pisa el del juego) y las tecnologías bloqueadas
        names = {}
        if u.get("sub_unit"):
            names[u["sub_unit"]] = u["sub_unit_name"]
            names[f"{u['sub_unit']}_desc"] = u["lore"]
        for t, n in (u.get("tech_names") or {}).items():
            if t in locked and t not in renamed:
                names[t] = {"english": n["en"], "spanish": n["es"]}
        for key, n in (u.get("names") or {}).items():
            if key not in renamed:
                names[key] = {"english": n["en"], "spanish": n["es"]}
        # 2026-10-02 (captura del usuario: "Tanque moderno Mk2"): el juego le
        # pone a cada diseño nuevo el nombre del ARQUETIPO + Mk N. Si el equipo
        # es solo de esta potencia (bloqueado al resto), el arquetipo lleva el
        # nombre de la unidad única: "Gliptodonte Mk2".
        arche = None
        if eq_type and enabled_by.get(eq_type) in locked:
            arche = text((equip.get(eq_type) or Block()).get("archetype")) or eq_type
            if arche in names or arche in renamed:
                arche = None
            else:
                ctx.note(f"unidad unica {uid}: los disenos nuevos se llaman '{u['name']['spanish']} MkN' ({arche})")
        have = ctx.vanilla.localisation("english", set(names))
        if arche:
            names[arche] = u["name"]
            have = set(have) | {arche}   # aunque el juego de prueba no lo tenga
        for key in sorted(have):
            n = names[key]
            ctx.loc.define_and_reference(key, en=n["english"], es=n["spanish"], file=LOC_FILE,
                                         origin=f"unique:{uid}")
        # 2026-10-27: la tecnología bloqueada lleva el nombre de su equipo también
        # con la clave por país (<TAG>_<tecnología>), que es la que el juego muestra
        # si existe y pisa cualquier otro nombre
        for t in sorted(locked):
            eqs = [e for e, by in enabled_by.items() if by == t and e in names and e in have]
            if eqs and f"{tag}_{t}" not in ctx.loc._defined:
                n = names[eqs[0]]
                ctx.loc.define_and_reference(f"{tag}_{t}", en=n["english"], es=n["spanish"], file=LOC_FILE,
                                             origin=f"unique:{uid}")

        ctx.note(f"unidad unica {uid} ({tag}): {len(locked)} tecnologias bloqueadas para el resto "
                 f"({', '.join(sorted(locked)[:10])}); equipo {eq_type or 'ninguno'}; "
                 f"el desbloqueo da {', '.join(grant) or 'nada'}")

    # Nadie arranca con la tecnología única de otro (las especialidades de
    # 13_military eligen por pestaña y podían caer en una).
    for tag, techs in (ctx.data.get("techs") or {}).items():
        gone = [t for t in techs if locks.get(t, tag) != tag]
        if gone:
            techs[:] = [t for t in techs if t not in gone]
            ctx.note(f"unidades unicas: {tag} ya no arranca con {', '.join(gone)} (son de otra potencia)")

    # lo corre el pulso mensual de cada potencia (MEGANATIONS_eventos_mundiales)
    calls = Block()
    for tag, eff in upkeep_calls:
        calls.add("if", Block([("limit", Block([("original_tag", tag)])), (eff, True)]))
    effects.add(UPKEEP_EFFECT, calls)
    if upkeep_calls:
        ctx.note("unidades unicas: la IA dueña encarga su unidad y suma una division cada 180 dias ("
                 + ", ".join(t for t, _ in upkeep_calls) + ")")
    # 2026-11-11: la marina y los montañeros (y desde el 25/12, los paracaidistas, los cohetes: el Onagro, y el tanque moderno: el Gliptodonte con sus variantes) con sprite propio (modelos 3D de cada nación; si una
    # nación no tiene el suyo, assets/modelos usa su infantería: ver modelos.respaldo)
    for sub_unit, sprite in (("marine", "marine"), ("mountaineers", "mountaineers"), ("paratrooper", "paratrooper"),
                             ("rocket_artillery_brigade", "rocket_artillery"), ("modern_armor", "modern_armor"), ("modern_tank_destroyer_brigade", "modern_armor"),
                             ("modern_sp_artillery_brigade", "modern_armor"), ("modern_sp_anti_air_brigade", "modern_armor")):
        if sub_unit in sub_units:
            sub_changes.setdefault(sub_unit, {})["sprite"] = sprite
    if sub_changes:
        _sub_unit_stats(ctx, "unidades unicas", sub_changes)
    eq_changes: dict = {}
    for u in units:
        for eq, stats in (u.get("equipment_stats") or {}).items():
            eq_changes.setdefault(eq, {}).update(stats)
    if eq_changes:
        _equipment_stats(ctx, eq_changes)
    ctx.write_script("common/scripted_effects/meganations_unique_units.txt", effects, source=SOURCE)
    # 2026-11-18: al juego le falta el ícono chico del auto blindado como unidad principal de la
    # división (tiene el mediano, no el chico). Con el Centinela de la Comuna eso aparece y el
    # error.log se llenaba de "Couldnt find texticon: unit_hq_armored_car_icon_small|2" (un log del
    # juego sin el mod no lo tenía). Se define con la textura chica del auto blindado del juego.
    if "GFX_unit_hq_armored_car_icon_small" not in (gfx or ()):
        ctx.write_text("interface/meganations_texticons_juego.gfx",
                       "# Generado por tools/gen/emitters/unique_units.py: íconos que le faltan al juego\n"
                       "spriteTypes = {\n\tspriteType = {\n"
                       '\t\tname = "GFX_unit_hq_armored_car_icon_small"\n'
                       '\t\ttexturefile = "gfx/texticons/unit_armored_car_icon_small.dds"\n'
                       "\t\tlegacy_lazy_load = no\n\t\tnoOfFrames = 2\n\t}\n}\n")
    if ideas.entries:
        ctx.write_script("common/ideas/meganations_unique_units.txt",
                         Block([("ideas", Block([("country", ideas)]))]), source=SOURCE)
    ctx.verify_keys("effects", effects_used)
    ctx.verify_keys("modifiers", modifiers_used)
    ctx.verify_keys("triggers", {"original_tag": "unique_units", "has_idea": "unique_units", **sat_triggers})


def _fixed_equipment(words: list[str], equip: dict[str, Block], enabled_by: dict[str, str]) -> str | None:
    """El equipo más viejo (no arquetipo) cuyo id tenga alguna de las palabras,
    prefiriendo los que habilita una tecnología."""
    hits = [(n not in enabled_by, _year(b), n) for n, b in equip.items()
            if any(w in n for w in words) and text(b.get("is_archetype")) != "yes"]
    return sorted(hits)[0][2] if hits else None


def _design(ctx, uid: str, design: dict, equip: dict[str, Block], modules: dict[str, Block],
            tree: dict[str, dict], enabled_by: dict[str, str]) -> tuple[Block | None, list[str]]:
    """El diseño armado con las piezas del juego y las tecnologías que pide."""
    words = design.get("chassis") or []
    skip = design.get("chassis_exclude") or []
    by_year = sorted((_year(b), name) for name, b in equip.items()
                     if any(w in name for w in words) and not any(x in name for x in skip)
                     and text(b.get("is_archetype")) != "yes"
                     and _inherited(b, equip, "module_slots") is not None)
    if not by_year:
        ctx.warn(f"{uid}: el juego no tiene un chasis con casillas para {words}; sin diseño.")
        return None, []
    chassis = by_year[0][1]
    block = equip[chassis]
    slots = _inherited(block, equip, "module_slots")
    defaults = _inherited(block, equip, "default_modules")
    max_year = design.get("max_module_year")

    def year_of(m: str) -> int:
        return tree.get(enabled_by.get(m, ""), {}).get("year", 0)

    chosen: dict[str, str] = {}
    picked_from: dict[str, str] = {}
    prefs = design.get("modules") or {}

    def prefs_for(slot: str) -> list[str]:
        if slot in prefs:
            return prefs[slot]
        return next((v for k, v in prefs.items() if k in slot), [])

    order = [k for k in prefs if k in slots.keys()]
    order += [k for k in slots.keys() if k not in order]
    for slot in order:
        sb = slots.get(slot)
        if not isinstance(sb, Block):
            continue
        cats = sb.get("allowed_module_categories")
        allowed = {text(v) for _, v in cats.entries} if isinstance(cats, Block) else set()
        fits = {m: b for m, b in modules.items() if text(b.get("category")) in allowed
                and (max_year is None or year_of(m) <= int(max_year))
                and not _conflicts(m, b, chosen, modules)}
        pick = None
        for want in prefs_for(slot):
            hits = [m for m in fits if m == want] or sorted((m for m in fits if want in m), key=lambda m: (year_of(m), m))
            if hits:
                pick, picked_from[slot] = hits[0], want
                break
        if pick is None and isinstance(defaults, Block) and text(defaults.get(slot)) in fits:
            pick, picked_from[slot] = text(defaults.get(slot)), "por defecto"
        if pick is None and text(sb.get("required")) == "yes" and fits:
            pick = sorted(fits, key=lambda m: (year_of(m), m))[0]
            picked_from[slot] = "la primera que entra"
        if pick is not None:
            chosen[slot] = pick
        elif text(sb.get("required")) == "yes":
            ctx.warn(f"{uid}: la casilla obligatoria {slot} quedo vacia")

    if design.get("thrust_check"):
        # error.log 2026-10-15: "'Caza Eagle Prime' - Thrust 11 is lower than
        # weight 13.5": el juego rechaza el diseño. Se sacan piezas que no son
        # obligatorias (de la última preferida a la primera) hasta que el
        # motor pueda con el peso.
        def total(key: str) -> float:
            return _stat(block, equip, key) + sum(_stat(modules.get(m) or Block(), {}, key) for m in chosen.values())
        optional = [s for s in reversed(order) if s in chosen and text((slots.get(s) or Block()).get("required")) != "yes"
                    and "engine" not in s]
        dropped = []
        # 2026-11-07 (error.log: "'Ala de Obsidiana' - Thrust is lower than weight for 'Bombardeo
        # estratégico', 'Ataque a puerto'"): en esas misiones la carga pesa más que en la ficha;
        # `thrust_margin` pide ese margen de empuje de sobra
        margen = float(design.get("thrust_margin", 1.0))
        while total("weight") * margen > total("thrust") > 0 and optional:
            slot = optional.pop(0)
            dropped.append(f"{slot}={chosen.pop(slot)}")
            picked_from.pop(slot, None)
        if dropped:
            ctx.note(f"{uid}: sin {', '.join(dropped)} para que el motor pueda con el peso "
                     f"(empuje {total('thrust'):g}, peso {total('weight'):g})")
        if total("thrust") == 0:
            ctx.warn(f"{uid}: no pude leer empuje y peso de las piezas; el diseño va sin control de peso")
        elif total("weight") > total("thrust"):
            ctx.warn(f"{uid}: empuje {total('thrust'):g} menor que el peso {total('weight'):g} aun sin piezas opcionales")

    variant = Block([("name", Quoted(design["name"])), ("type", chassis), ("parent_version", 0)])
    variant.add("modules", Block(list(chosen.items())))
    ups = _inherited(block, equip, "upgrades")
    if isinstance(ups, Block) and design.get("upgrades"):
        names = [text(v) for k, v in ups.entries if k is None] + [k for k, _ in ups.entries if k]
        levels = Block()
        for word, level in design["upgrades"].items():
            hit = next((n for n in names if n and word in n), None)
            if hit:
                levels.add(hit, int(level))
        if levels.entries:
            variant.add("upgrades", levels)
    variant.add("obsolete", False)
    grant = [enabled_by[m] for m in chosen.values() if m in enabled_by]
    ctx.note(f"{uid}: diseño '{design['name']}' sobre {chassis}: "
             + ", ".join(f"{s}={m} ({picked_from[s]})" for s, m in chosen.items()))
    return variant, grant


def _stat(block: Block, equip: dict[str, Block], key: str) -> float:
    """Un valor (thrust, weight) del equipo o de la pieza: directo, en add_stats
    o add_average_stats, o heredado del padre/arquetipo."""
    seen = set()
    while isinstance(block, Block):
        for where in (block, block.get("add_stats"), block.get("add_average_stats")):
            if isinstance(where, Block) and where.get(key) is not None:
                try:
                    return float(text(where.get(key)))
                except (TypeError, ValueError):
                    pass
        nxt = text(block.get("parent")) or text(block.get("archetype"))
        if not nxt or nxt in seen:
            return 0.0
        seen.add(nxt)
        block = equip.get(nxt)
    return 0.0


def _conflicts(mid: str, mb: Block, chosen: dict[str, str], modules: dict[str, Block]) -> bool:
    """Una pieza que prohíbe (o es prohibida por) alguna ya elegida."""
    def forbidden(b: Block) -> set[str]:
        out = set()
        for k, v in b.entries:
            if k and ("forbid" in k or "incompatible" in k) and isinstance(v, Block):
                out |= {text(x) for _, x in v.entries if not isinstance(x, Block)}
        return out
    mine = forbidden(mb)
    for other in chosen.values():
        ob = modules.get(other) or Block()
        if other in mine or text(ob.get("category")) in mine:
            return True
        theirs = forbidden(ob)
        if mid in theirs or text(mb.get("category")) in theirs:
            return True
    return False


def _inherited(block: Block, equip: dict[str, Block], key: str):
    """Un campo del equipo, o del arquetipo/padre si dice `inherit` o no está."""
    seen = set()
    while block is not None:
        value = block.get(key)
        if isinstance(value, Block):
            return value
        nxt = text(block.get("parent")) or text(block.get("archetype"))
        if not nxt or nxt in seen:
            return None
        seen.add(nxt)
        block = equip.get(nxt)
    return None


def _year(b: Block) -> int:
    y = text(b.get("year")) if b.get("year") is not None else None
    return int(y) if y and y.isdigit() else 1936


def _zona(u: dict) -> dict:
    """2026-12-20 (los Hijos del Cóndor salían en la capital): `zona_divisiones` = regiones en orden; las divisiones
    salen en la primera que el país controle y sea suya; si no le queda ninguna, en la capital como siempre."""
    z = u.get("zona_divisiones")
    return {"zones": [[[n] for n in z]], "capital_si_no": True} if z else {}


def _equipment_blocks(root) -> dict[str, Block]:
    out: dict[str, Block] = {}
    for path in sorted((root / "common" / "units" / "equipment").glob("*.txt")):
        try:
            blk = parse_file(path).get("equipments")
        except ValueError:
            continue
        if isinstance(blk, Block):
            out.update({k: v for k, v in blk.entries if k and isinstance(v, Block)})
    return out


def _module_blocks(root) -> dict[str, Block]:
    out: dict[str, Block] = {}
    for path in sorted((root / "common" / "units" / "equipment" / "modules").glob("*.txt")):
        try:
            blk = parse_file(path).get("equipment_modules")
        except ValueError:
            continue
        if isinstance(blk, Block):
            out.update({k: v for k, v in blk.entries if k and isinstance(v, Block) and not k.startswith("@")})
    return out


def _picture(idea_sprites: list[str], words: list[str]) -> str | None:
    for w in words:
        hits = [n for n in idea_sprites if w in n.lower()]
        if hits:
            generic = [n for n in hits if "generic" in n.lower()]
            return (generic or hits)[0][len("GFX_idea_"):]
    return idea_sprites[0][len("GFX_idea_"):] if idea_sprites else None


def lock_techs(src: str, locks: dict[str, str], visible: set[str] | frozenset = frozenset()) -> tuple[str, int]:
    """Suma `original_tag = TAG` al `allow` y al `allow_branch` de cada
    tecnología única (los crea si no están). allow: nadie más la investiga;
    allow_branch: nadie más la ve en el árbol (salvo las de `visible`, que
    se ven pero no se pueden investigar: una línea de la que cuelgan otras).
    Si ya tenían condiciones (un DLC), la nuestra se suma a ellas."""
    from .research import _children
    inserts: list[tuple[int, str]] = []
    count = 0
    for key, open_at, end in _children(src, 0, len(src)):
        if key != "technologies":
            continue
        for tech, t_open, t_end in _children(src, open_at + 1, end):
            tag = locks.get(tech)
            if not tag:
                continue
            count += 1
            own = {k: o for k, o, _ in _children(src, t_open + 1, t_end)}
            fields = ("allow",) if tech in visible else ("allow", "allow_branch")
            for field in fields:
                if field in own:
                    inserts.append((own[field] + 1, f"\n\t\t\toriginal_tag = {tag}  # 2100 unidad unica\n\t\t\t"))
                else:
                    inserts.append((t_open + 1, f"\n\t\t{field} = {{ original_tag = {tag} }}  # 2100 unidad unica"))
    for at, snippet in sorted(inserts, key=lambda x: x[0], reverse=True):
        src = src[:at] + snippet + src[at:]
    return src, count


def _equipment_stats(ctx: BuildContext, wanted: dict) -> None:
    """2026-10-27 (pedido del usuario: "mejorá las stats de la unidad, del
    equipo"): estadísticas de equipos del juego, en una copia del archivo con el
    mismo nombre. Número = factor; "+N" = se suma. Si el modelo no tiene la
    estadística, se parte de la de su arquetipo (o de 0)."""
    from ..pdx import text as ptext
    files = []
    for path in sorted((ctx.vanilla.root / "common" / "units" / "equipment").glob("*.txt")):
        try:
            root = parse_file(path)
        except ValueError:
            continue
        block = root.get("equipments")
        if isinstance(block, Block):
            files.append((path, root, block))
    archetypes = {name: eq for _, _, b in files for name, eq in b.entries if isinstance(eq, Block)}

    def base(eq: Block, stat: str) -> float:
        for src in (eq, archetypes.get(ptext(eq.get("archetype")) if eq.get("archetype") is not None else "")):
            if isinstance(src, Block) and src.get(stat) is not None:
                try:
                    return float(ptext(src.get(stat)))
                except (TypeError, ValueError):
                    return 0.0
        return 0.0

    found = set()
    for path, root, block in files:
        changed = []
        for name, eq in block.entries:
            if name not in wanted or not isinstance(eq, Block):
                continue
            found.add(name)
            for stat, how in wanted[name].items():
                old = base(eq, stat)
                new = old + float(str(how)[1:]) if str(how).startswith("+") else old * float(how)
                new = round(new, 3)
                if eq.get(stat) is None:
                    eq.add(stat, new)
                else:
                    eq.entries = [(k, new if k == stat else v) for k, v in eq.entries]
                changed.append(f"{name}.{stat} {old:g} -> {new:g}")
        if changed:
            ctx.write_script(f"common/units/equipment/{path.name}", root,
                             source=f"{path.name} del juego con {', '.join(changed)} ({SOURCE})")
            ctx.note("unidades unicas (equipo): " + ", ".join(changed))
    missing = sorted(set(wanted) - found)
    if missing:
        ctx.warn(f"unidades unicas: equipos que el juego no tiene ({', '.join(missing)}): no se cambian")


def _sub_unit_stats(ctx: BuildContext, uid: str, wanted: dict) -> None:
    """Multiplica estadísticas de batallones del juego (common/units), en una
    copia del archivo con el mismo nombre (pisa al original)."""
    from ..pdx import text as ptext
    for path in sorted((ctx.vanilla.root / "common" / "units").glob("*.txt")):
        try:
            root = parse_file(path)
        except ValueError:
            continue
        subs = root.get("sub_units")
        if not isinstance(subs, Block):
            continue
        changed = []
        for key, body in subs.entries:
            if key not in wanted or not isinstance(body, Block):
                continue
            for stat, factor in wanted[key].items():
                if isinstance(factor, dict):
                    # bloque por terreno (2026-10-27, el Centinela: "bonificaciones a
                    # movimiento por territorio"): valores absolutos, no factores
                    sub = body.get(stat)
                    if not isinstance(sub, Block):
                        sub = Block()
                        body.add(stat, sub)
                    for k2, v2 in factor.items():
                        if sub.get(k2) is None:
                            sub.add(k2, float(v2))
                        else:
                            sub.entries = [(k, float(v2) if k == k2 else v) for k, v in sub.entries]
                    changed.append(f"{key}.{stat} = {{{', '.join(f'{k2} {float(v2):g}' for k2, v2 in factor.items())}}}")
                    continue
                if isinstance(factor, str):
                    # valor de texto (2026-11-11: el sprite de la marina y los montañeros, para que
                    # tengan su modelo 3D y no el de la infantería común)
                    if body.get(stat) is None:
                        body.add(stat, factor)
                    else:
                        body.entries = [(k, factor if k == stat else v) for k, v in body.entries]
                    changed.append(f"{key}.{stat} = {factor}")
                    continue
                if isinstance(factor, bool):
                    # atributo sí/no (special_forces): se pone aunque el juego no lo tenga
                    if body.get(stat) is None:
                        body.add(stat, factor)
                    else:
                        body.entries = [(k, factor if k == stat else v) for k, v in body.entries]
                    changed.append(f"{key}.{stat} = {'yes' if factor else 'no'}")
                    continue
                old = body.get(stat)
                try:
                    val = float(ptext(old))
                except (TypeError, ValueError):
                    ctx.warn(f"{uid}: el batallon {key} no tiene '{stat}' en el juego; no se cambia.")
                    continue
                new = round(val * float(factor), 4)
                body.entries = [(k, new if k == stat else v) for k, v in body.entries]
                changed.append(f"{key}.{stat} {val:g} -> {new:g}")
        if changed:
            ctx.write_script(f"common/units/{path.name}", root,
                             source=f"{path.name} del juego con {', '.join(changed)} ({SOURCE})")
            ctx.note(f"{uid}: {', '.join(changed)}")
