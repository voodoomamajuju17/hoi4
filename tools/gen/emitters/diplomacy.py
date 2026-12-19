"""Diplomacia de arranque (spec/04_diplomacy.yaml): mundo vivo.

Produce:
  common/opinion_modifiers/meganations_opinion_modifiers.txt
y deja en ctx.data["diplomacy_history"][TAG] entradas que la historia del país
agrega tal cual:
  add_opinion_modifier   rivalidades (en los dos sentidos)
  declare_war_on         guerras activas al arranque
  add_named_threat       tensión mundial inicial (en el país por defecto)

Los reclamos sobre la Anarquía los calcula territory.py (necesita el mapa).
Tipos de wargoal verificados contra common/wargoals; efectos contra
documentation/. Un país sin territorio no entra en guerras ni rivalidades.
"""

from __future__ import annotations

from collections import defaultdict

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Compare, banner_for

SOURCE = "spec/04_diplomacy.yaml"
LOC_FILE = "meganations_diplomacy"


def emit(ctx: BuildContext) -> None:
    spec = ctx.spec.raw["diplomacy"]
    territory = ctx.data.get("territory") or {}
    alive = set(territory.values())
    out: dict[str, list] = defaultdict(list)
    effects: dict[str, str] = {}

    mods = spec.get("opinion_modifiers") or []
    if mods:
        body = Block()
        for m in mods:
            mb = Block()
            mb.add("value", int(m["value"]))
            body.add(ctx.loc.reference(m["id"], f"diplomacy:{m['id']}"), mb)
            ctx.loc.define(m["id"], en=m["name"]["english"], es=m["name"]["spanish"],
                           file=LOC_FILE, origin=f"diplomacy:{m['id']}")
        root = Block()
        root.add("opinion_modifiers", body)
        ctx.write_script("common/opinion_modifiers/meganations_opinion_modifiers.txt", root, source=SOURCE)
    known_mods = {m["id"] for m in mods}

    for r in spec.get("rivalries", []) or []:
        a, b = r["between"]
        if not r.get("modifier"):
            # 2026-11-14: la opinión de un punto de fricción la pone friccion.py al activarse
            continue
        if r["modifier"] not in known_mods:
            raise SpecError(f"rivalidad {a}-{b}: modificador '{r['modifier']}' no definido", where=SOURCE)
        if a not in alive or b not in alive:
            continue
        for x, y in ((a, b), (b, a)):
            om = Block()
            om.add("target", y)
            om.add("modifier", r["modifier"])
            out[x].append(("add_opinion_modifier", om))
        effects["add_opinion_modifier"] = SOURCE

    wargoals = ctx.vanilla.wargoal_types() if ctx.vanilla else set()
    for w in spec.get("wars_at_start", []) or []:
        if not isinstance(w, dict):
            continue
        att, dfd = w["attacker"], w["defender"]
        if att not in alive or dfd not in alive:
            ctx.warn(f"guerra {att} -> {dfd}: alguno no tiene territorio; no se declara.")
            continue
        if wargoals and w["wargoal"] not in wargoals:
            raise SpecError(f"wargoal '{w['wargoal']}' no existe en common/wargoals/", where=SOURCE)
        dw = Block()
        dw.add("target", dfd)
        dw.add("type", w["wargoal"])
        out[att].append(("declare_war_on", dw))
        effects["declare_war_on"] = SOURCE
        ctx.note(f"guerra al arranque: {att} contra {dfd}")

    # Justificaciones de guerra ya hechas: el país arranca con el objetivo de
    # guerra listo y decide él cuándo declarar.
    for w in spec.get("wargoals_at_start", []) or []:
        if not isinstance(w, dict):
            continue
        holder, target = w["holder"], w["target"]
        if holder not in alive or target not in alive:
            ctx.warn(f"justificacion {holder} -> {target}: alguno no tiene territorio; no se crea.")
            continue
        if wargoals and w["wargoal"] not in wargoals:
            raise SpecError(f"wargoal '{w['wargoal']}' no existe en common/wargoals/", where=SOURCE)
        cw = Block()
        cw.add("type", w["wargoal"])
        cw.add("target", target)
        out[holder].append(("create_wargoal", cw))
        effects["create_wargoal"] = SOURCE
        ctx.note(f"justificacion al arranque: {holder} contra {target}")

    _anarchy_hostility(ctx, spec, alive, out, effects, wargoals, known_mods)

    tension = spec.get("world_tension")
    if isinstance(tension, dict) and tension.get("threat"):
        # la amenaza la "genera" un país: el elegido en tension.host, si no el
        # preseleccionado del bookmark, si no la primera meganación destacada
        bookmark = ctx.spec.raw["scenario"]["bookmark"]
        host = tension.get("host") or bookmark["default_country"]
        if host == "---":
            host = (bookmark.get("featured") or [{}])[0].get("tag") or ctx.spec.countries[0].tag
        key = ctx.loc.define_and_reference(
            "MEGANATIONS_THREAT_COLLAPSE", en=tension["name"]["english"], es=tension["name"]["spanish"],
            file=LOC_FILE, origin="diplomacy:world_tension",
        )
        nt = Block()
        nt.add("threat", int(tension["threat"]))
        nt.add("name", key)
        out[host].append(("add_named_threat", nt))
        effects["add_named_threat"] = SOURCE

    ctx.data["diplomacy_history"] = dict(out)
    ctx.verify_keys("effects", effects)


HOSTILITY_EFFECT = "MEGANATIONS_renovar_casus_belli"
ANNEX_EFFECT = "MEGANATIONS_anexar_anarquias_titere"
CAPTURE_EFFECT = "MEGANATIONS_capitales_tomadas"
CAPTURE_TARGET = "meganations_capital_caida"


def anarchy_pairs(ctx: BuildContext) -> list[tuple[str, str]]:
    """(meganación, anarquía) que se tocan en el mapa: sale de los reclamos
    (territory.py) — un state de la Anarquía reclamado por una meganación es
    frontera entre las dos. Las excluidas (04_diplomacy -> anarchy_hostility.exclude) no cuentan."""
    spec = (ctx.spec.raw["diplomacy"].get("anarchy_hostility") or {})
    if not spec:
        return []
    exclude = set(spec.get("exclude") or [])
    territory = ctx.data.get("territory") or {}
    pairs = set()
    for sid, who in (ctx.data.get("claims") or {}).items():
        owner = territory.get(sid)
        if owner is None or owner in exclude:
            continue
        for mega in who:
            pairs.add((mega, owner))
    return sorted(pairs)


def _annex_anarchy_puppets(ctx: BuildContext, hs: dict, effects: dict) -> Block | None:
    """Una anarquía que quedó como títere de un país de la IA pasa a ser
    suya del todo (annex_country). La conferencia de paz de la IA elegía
    títere demasiado seguido (pedido del usuario, 2026-10-08). Corre en el
    pulso mensual; el jugador decide solo; `keep_flag` en la anarquía la salva."""
    ap = hs.get("annex_puppets") or {}
    if not ap:
        return None
    tags = {c.tag for c in ctx.spec.countries}
    anarchies = list(ap.get("tags") or [])
    for a in anarchies:
        if a not in tags:
            raise SpecError(f"anarchy_hostility.annex_puppets: '{a}' no es un pais del mod", where=SOURCE)
    keep = ap.get("keep_flag")
    overlords = [c.tag for c in ctx.spec.countries if c.tag not in anarchies]
    body = Block()
    for a in anarchies:
        cond = Block([("exists", True), ("is_subject", True)])
        if keep:
            cond.add("NOT", Block([("has_country_flag", keep)]))
        inner = Block([("limit", Block([(a, cond)]))])
        for i, o in enumerate(overlords):
            inner.add("if" if i == 0 else "else_if", Block([
                ("limit", Block([(a, Block([("is_subject_of", o)])), (o, Block([("is_ai", True)]))])),
                (o, Block([("annex_country", Block([("target", a), ("transfer_troops", True)]))]))]))
        body.add("if", inner)
    effects["annex_country"] = SOURCE
    ctx.verify_keys("triggers", {"exists": SOURCE, "is_subject": SOURCE, "is_subject_of": SOURCE,
                                 "has_country_flag": SOURCE, "is_ai": SOURCE})
    ctx.note(f"anarquias titere de la IA se anexan: {', '.join(anarchies)} ({len(overlords)} posibles senores)")
    return body


def _dispersed_anarchies(ctx: BuildContext, hs: dict, effects: dict) -> Block | None:
    """Anarquías repartidas por el mundo (2026-10-24, pedido del usuario: "el ZAN
    fue anexionado por la FCU aunque tenía África y Kiev; si todavía sobrevive en
    algún continente, no debería capitular"). Cada mes se cuenta en cuántos
    continentes controla al menos una región (cualquier región del continente,
    suya de arranque o conquistada); con `min_continents` o más tiene el
    modificador (+límite de rendición), y con menos se le saca."""
    cfg = hs.get("dispersed") or {}
    if not cfg:
        return None
    continents = ctx.vanilla.state_continents() if ctx.vanilla else {}
    if not continents:
        ctx.warn("anarquias dispersas: sin continentes en el mapa; no se aplica.")
        return None
    by_cont: dict[str, list[int]] = {}
    for sid, cont in continents.items():
        by_cont.setdefault(cont, []).append(sid)
    tags = {c.tag for c in ctx.spec.countries}
    need = int(cfg.get("min_continents", 2))
    mod = cfg["modifier"]
    body = Block()
    for a in cfg.get("tags") or []:
        if a not in tags:
            raise SpecError(f"anarchy_hostility.dispersed: '{a}' no es un pais del mod", where=SOURCE)
        inner = Block([("set_temp_variable", Block([("var", "MN_continentes"), ("value", 0)]))])
        for cont in sorted(by_cont):
            inner.add("if", Block([
                ("limit", Block([("OR", Block([("controls_state", s) for s in sorted(by_cont[cont])]))])),
                ("add_to_temp_variable", Block([("var", "MN_continentes"), ("value", 1)]))]))
        inner.add("if", Block([
            ("limit", Block([("check_variable", Block([("var", "MN_continentes"), ("value", need), ("compare", "greater_than_or_equals")])),
                             ("NOT", Block([("has_dynamic_modifier", Block([("modifier", mod)]))]))])),
            ("add_dynamic_modifier", Block([("modifier", mod)]))]))
        inner.add("if", Block([
            ("limit", Block([("check_variable", Block([("var", "MN_continentes"), ("value", need), ("compare", "less_than")])),
                             ("has_dynamic_modifier", Block([("modifier", mod)]))])),
            ("remove_dynamic_modifier", Block([("modifier", mod)]))]))
        body.add(a, Block([("if", Block([("limit", Block([("exists", True)]))] + inner.entries))]))
    for k in ("set_temp_variable", "add_to_temp_variable", "add_dynamic_modifier", "remove_dynamic_modifier"):
        effects[k] = SOURCE
    ctx.verify_keys("triggers", {"controls_state": SOURCE, "check_variable": SOURCE,
                                 "has_dynamic_modifier": SOURCE, "exists": SOURCE})
    ctx.note(f"anarquias dispersas: {', '.join(cfg.get('tags') or [])} no capitulan con tierra en {need}+ continentes "
             f"({len(by_cont)} continentes en el mapa)")
    return body


def _capital_capture(ctx: BuildContext, anarchies: list[str], effects: dict) -> Block | None:
    """Botín de capital (2026-10-10): cuando una meganación controla la
    capital de arranque de una meganación o anarquía con la que está en
    guerra, le salta su evento (20_unique_units -> capital_spoils.event), una
    vez por cada enemigo. Se mira la capital de ARRANQUE: el juego muda la
    capital apenas cae, así que la actual nunca está ocupada. El enemigo queda
    guardado como event target (meganations_capital_caida) para el texto."""
    spoils = ctx.data.get("capital_spoils") or {}
    capitals = ctx.data.get("capitals") or {}
    if not spoils:
        return None
    majors = [c.tag for c in ctx.spec.countries if c.is_major]
    targets = [t for t in majors + anarchies if t in capitals]
    body = Block()
    for tag, event in sorted(spoils.items()):
        checks = Block([("limit", Block([("tag", tag)]))])
        for t in targets:
            if t == tag:
                continue
            flag = f"MEGANATIONS_capital_{t}"
            checks.add("if", Block([
                ("limit", Block([("has_war_with", t), ("controls_state", capitals[t]),
                                 ("NOT", Block([("has_country_flag", flag)]))])),
                ("set_country_flag", flag),
                (t, Block([("save_event_target_as", CAPTURE_TARGET)])),
                ("country_event", Block([("id", event), ("days", 1)]))]))
        body.add("if", checks)
    for k in ("set_country_flag", "save_event_target_as", "country_event"):
        effects[k] = SOURCE
    ctx.verify_keys("triggers", {"has_war_with": SOURCE, "controls_state": SOURCE, "has_country_flag": SOURCE,
                                 "tag": SOURCE})
    ctx.note(f"botin de capital: {len(spoils)} meganaciones; capitales enemigas vigiladas: {', '.join(targets)}")
    return body


ABSORB_EFFECT = "MEGANATIONS_absorber_capital"
ABSORB_CHECK = "MEGANATIONS_revisar_capitales_tomadas"


def _absorb_otros(ctx: BuildContext) -> None:
    """Los países con Ficha (y trofeos) que no son meganación: la misma revisión, una vez por mes."""
    from .ficha_lider import paises
    majors = {c.tag for c in ctx.spec.countries if c.is_major}
    otros = [t for t in paises(ctx) if t not in majors]
    if not otros:
        return
    tags = " ".join(f"tag = {t}" for t in otros)
    ctx.write_text("common/on_actions/09_meganations_capitales_tomadas.txt", banner_for(SOURCE)
                   + "on_actions = {\n\ton_monthly = {\n\t\teffect = {\n"
                   f"\t\t\tif = {{ limit = {{ OR = {{ {tags} }} }} {ABSORB_CHECK} = yes }}\n"
                   "\t\t}\n\t}\n}\n")
ABSORB_EVENT = "meganations_mundo.130"
ABSORB_TARGET = "meganations_capital_absorbida"


def _capital_absorb(ctx: BuildContext, effects: dict) -> tuple[Block | None, Block | None]:
    """Capital tomada, algo suyo absorbido (2026-10-10, pedido del usuario: "cuando
    se captura una capital extranjera se absorba un pequeño bonus en relación a
    la nación ex dueña"). Cada país con espíritu MEGANATIONS_botin_<TAG>
    (14_decisions -> dynamic_modifiers; un satélite da la mitad del de su señor):
    la meganación que en guerra controla su capital de ARRANQUE lo recibe para
    siempre, una vez por país (mundo.130 lo anuncia y lo aplica, así el texto
    muestra el bonus exacto)."""
    from .effects import dynamic_modifier_ids
    mods = dynamic_modifier_ids(ctx.spec.raw)
    capitals = ctx.data.get("capitals") or {}
    targets = sorted(t for t in capitals if f"MEGANATIONS_botin_{t}" in mods)
    if not targets:
        return None, None
    check = Block()
    apply = Block()
    for t in targets:
        flag = f"MEGANATIONS_absorbido_{t}"
        check.add("if", Block([
            ("limit", Block([("NOT", Block([("tag", t)])), ("has_war_with", t), ("controls_state", capitals[t]),
                             ("NOT", Block([("has_country_flag", flag)]))])),
            ("set_country_flag", flag),
            (t, Block([("save_event_target_as", ABSORB_TARGET)])),
            ("country_event", Block([("id", ABSORB_EVENT), ("days", 1)]))]))
        mod = f"MEGANATIONS_botin_{t}"
        apply.add("if", Block([
            ("limit", Block([("has_country_flag", flag),
                             ("NOT", Block([("has_dynamic_modifier", Block([("modifier", mod)]))]))])),
            ("add_dynamic_modifier", Block([("modifier", mod)]))]))
    for k in ("set_country_flag", "save_event_target_as", "country_event", "add_dynamic_modifier"):
        effects[k] = SOURCE
    ctx.verify_keys("triggers", {"has_war_with": SOURCE, "controls_state": SOURCE, "has_country_flag": SOURCE,
                                 "tag": SOURCE, "has_dynamic_modifier": SOURCE})
    ctx.note(f"capitales tomadas: bonus absorbible de {len(targets)} paises ({', '.join(targets)})")
    return check, apply


def _anarchy_hostility(ctx, spec, alive, out, effects, wargoals, known_mods) -> None:
    """Todos arrancan en paz, pero cada meganación que toca una anarquía tiene
    un casus belli contra ella que no vence (se renueva cada mes si se perdió)
    y se odian (opinión en los dos sentidos). Pedido del usuario, 2026-09-28."""
    hs = spec.get("anarchy_hostility") or {}
    if not hs:
        return
    kind = hs.get("wargoal", "annex_everything")
    if wargoals and kind not in wargoals:
        raise SpecError(f"anarchy_hostility: wargoal '{kind}' no existe en common/wargoals/", where=SOURCE)
    mod = hs.get("opinion")
    if mod and mod not in known_mods:
        raise SpecError(f"anarchy_hostility: modificador '{mod}' no definido", where=SOURCE)
    pairs = [(m, a) for m, a in anarchy_pairs(ctx) if m in alive and a in alive]
    # Fecha desde la que la IA puede ir a la guerra (16_ai.yaml -> anarchy_wars.declare_after).
    # Con el casus belli desde el día uno la IA declaraba sola en 2100 aunque su plan
    # esperara (2026-09-29: "Panáfrica le declara la guerra demasiado rápido a los
    # Emiratos"). El jugador lo tiene desde el primer pulso; la IA, desde su fecha.
    wars = (ctx.spec.raw.get("ai") or {}).get("anarchy_wars") or {}
    after = wars.get("declare_after") or {}
    # 2026-10-16: requisito mayor para la IA en algunos pares (16_ai.yaml ->
    # anarchy_wars.requires): ejército, fecha y el foco de esa guerra
    requires = wars.get("requires") or {}
    req_triggers: dict[str, str] = {}
    renew = Block()
    # 2026-10-27 (pedido del usuario: "¿por qué se declaran la guerra?"): el casus
    # belli ya no está desde el día uno; llega con un incidente de frontera
    # (23_rumbo_2120.yaml -> anarchy_incidents) que cuenta el porqué.
    incidents = ctx.spec.raw.get("anarchy_incidents") or {}
    default_inc = incidents.get("default")
    war_news: list[tuple[str, str, str]] = []
    for mega, anar in pairs:
        cw = Block([("type", kind), ("target", anar)])
        req = (requires.get(mega) or {}).get(anar)
        inc = (incidents.get(mega) or {}).get(anar) or default_inc
        if inc:
            flag = f"{mega}_incidente_{anar}"
            y, m, d = (int(x) for x in str(inc["date"]).split(".")[:3])
            renew.add("if", Block([
                ("limit", Block([("tag", mega), ("date", Compare(">", f"{y}.{m}.{d}")),
                                 (anar, Block([("exists", True)])),
                                 ("NOT", Block([("has_country_flag", flag)]))])),
                ("set_country_flag", flag),
                ("country_event", Block([("id", inc["incident"]), ("days", 1)]))]))
            if inc.get("war"):
                war_news.append((mega, anar, inc["war"]))
        elif not after.get(mega) and not req:
            out[mega].append(("create_wargoal", cw))
        if mod:
            out[mega].append(("add_opinion_modifier", Block([("target", anar), ("modifier", mod)])))
            out[anar].append(("add_opinion_modifier", Block([("target", mega), ("modifier", mod)])))
        cond = Block([("tag", mega),
                      (anar, Block([("exists", True), ("NOT", Block([("has_country_flag", f"{anar}_intocable")]))])),
                      ("NOT", Block([("has_war_with", anar)])),
                      ("NOT", Block([("has_wargoal_against", anar)]))])
        if inc:
            cond.add("has_country_flag", f"{mega}_incidente_{anar}")
        if after.get(mega) or req:
            ready = Block()
            if after.get(mega):
                y, m, d = (int(x) for x in str(after[mega]).split(".")[:3])
                ready.add("date", Compare(">", f"{y}.{m}.{d}"))
            if req:
                from .effects import render_conditions
                ready.entries.extend(render_conditions(f"{mega}_contra_{anar}", req, req_triggers,
                                                       where="16_ai.yaml -> anarchy_wars.requires").entries)
            cond.add("OR", Block([("is_ai", False)]
                                 + (ready.entries if len(ready.entries) == 1 else [("AND", ready)])))
        renew.add("if", Block([("limit", cond), ("create_wargoal", Block([("type", kind), ("target", anar)]))]))
    # 2026-10-15 (game.log: la FCU en guerra con la NAS, el SHD, el EFE y la
    # HSN a la vez): la IA recibe los objetivos del destino de a uno; el
    # siguiente, sin guerra ni objetivo contra otra potencia y cada 4 meses.
    majors = list((ctx.spec.raw["diplomacy"].get("race") or {}).get("tags") or [])
    if majors:
        from .effects import DESTINY_EFFECT, DESTINY_FLAG
        cond = Block([("is_ai", True), ("has_country_flag", DESTINY_FLAG),
                      ("NOT", Block([("has_country_flag", "MEGANATIONS_destino_ia_espera")])),
                      ("NOT", Block([("OR", Block([("has_war_with", t) for t in majors]
                                                   + [("has_wargoal_against", t) for t in majors]))]))])
        renew.add("if", Block([("limit", cond),
                               ("set_country_flag", Block([("flag", "MEGANATIONS_destino_ia_espera"), ("value", 1), ("days", 120)])),
                               (DESTINY_EFFECT, True)]))
    dispersed = _dispersed_anarchies(ctx, hs, effects)
    if dispersed is not None:
        renew.entries.extend(dispersed.entries)
    annex = _annex_anarchy_puppets(ctx, hs, effects)
    if annex is not None:
        renew.add(ANNEX_EFFECT, True)
    capture = _capital_capture(ctx, list((hs.get("annex_puppets") or {}).get("tags") or []), effects)
    absorb, absorb_effect = _capital_absorb(ctx, effects)
    if absorb is not None:
        # 2026-12-19 ("capturé la capital de SHD con ZJP y nunca tuve el trofeo"): la revisión va en su propio efecto,
        # así la corren también los países con Ficha que no son meganación (Japón, Albión) y no tienen ese pulso
        capture = capture if capture is not None else Block()
        capture.add(ABSORB_CHECK, True)
    if capture is not None:
        renew.add(CAPTURE_EFFECT, True)
    # el archivo se escribe siempre: los pulsos de 14_decisions lo llaman
    # el que se llama va primero: el juego lee los scripted_effects en orden
    script = Block([(ANNEX_EFFECT, annex)] if annex is not None else [])
    if absorb is not None:
        script.add(ABSORB_CHECK, absorb)
        _absorb_otros(ctx)
    if capture is not None:
        script.add(CAPTURE_EFFECT, capture)
    script.add(HOSTILITY_EFFECT, renew)
    script.add(ABSORB_EFFECT, absorb_effect if absorb_effect is not None else Block())
    ctx.write_script("common/scripted_effects/meganations_casus_belli.txt", script,
                     source=SOURCE + " -> anarchy_hostility")
    if not pairs:
        return
    effects["create_wargoal"] = SOURCE
    if mod:
        effects["add_opinion_modifier"] = SOURCE
    if req_triggers:
        ctx.verify_keys("triggers", req_triggers)
    ctx.verify_keys("triggers", {"has_wargoal_against": SOURCE, "exists": SOURCE, "has_war_with": SOURCE,
                                 "has_country_flag": SOURCE, "tag": SOURCE, "is_ai": SOURCE, "date": SOURCE})
    ctx.data["anarchy_pairs"] = pairs
    pw = ctx.spec.raw.get("power_wars") or {}
    majors_pw = [c.tag for c in ctx.spec.countries if c.is_major and c.tag in alive]
    if war_news or pw:
        # al empezar la guerra, cada jugador recibe el porqué (una vez por par)
        body = Block()
        for mega, anar, ev in war_news:
            g = f"MEGANATIONS_guerra_{mega}_{anar}"
            body.add("if", Block([
                ("limit", Block([("NOT", Block([("has_global_flag", g)])),
                                 ("OR", Block([("AND", Block([("tag", mega), ("FROM", Block([("tag", anar)]))])),
                                               ("AND", Block([("tag", anar), ("FROM", Block([("tag", mega)]))]))]))])),
                ("set_global_flag", g),
                ("every_country", Block([("limit", Block([("is_ai", False)])),
                                         ("country_event", Block([("id", ev), ("days", 1)]))]))]))
        # entre potencias (2026-10-27): los pares de rivalidad con texto propio, el resto el general
        own = {frozenset(p["between"]): p["event"] for p in pw.get("pairs") or []}
        # 2026-11-14: Japón y Albión no son potencias mayores, pero sus pares tienen su porqué
        extra_pw = sorted({t for p in pw.get("pairs") or [] for t in p["between"]
                           if t in alive and t not in majors_pw})
        majors_pw = majors_pw + extra_pw
        for i, a in enumerate(majors_pw):
            for b in majors_pw[i + 1:]:
                ev = own.get(frozenset((a, b))) or (None if {a, b} & set(extra_pw) else pw.get("default"))
                if not ev:
                    continue
                g = f"MEGANATIONS_guerra_{a}_{b}"
                body.add("if", Block([
                    ("limit", Block([("NOT", Block([("has_global_flag", g)])),
                                     ("OR", Block([("AND", Block([("tag", a), ("FROM", Block([("tag", b)]))])),
                                                   ("AND", Block([("tag", b), ("FROM", Block([("tag", a)]))]))]))])),
                    ("set_global_flag", g),
                    ("save_global_event_target_as", "MN_guerra_a"),
                    ("FROM", Block([("save_global_event_target_as", "MN_guerra_b")])),
                    ("every_country", Block([("limit", Block([("is_ai", False)])),
                                             ("country_event", Block([("id", ev), ("days", 1)]))]))]))
        on = Block([("on_actions", Block([("on_declare_war", Block([("effect", body)]))]))])
        ctx.write_script("common/on_actions/08_meganations_guerras_anarquia.txt", on,
                         source=SOURCE + " -> 23_rumbo_2120.yaml (anarchy_incidents)")
        effects["country_event"] = SOURCE
        ctx.verify_keys("triggers", {"has_global_flag": SOURCE})
    if incidents:
        ctx.note("incidentes de frontera (casus belli contra la Anarquia): "
                 + ", ".join(f"{m}->{a} {((incidents.get(m) or {}).get(a) or default_inc or {}).get('date')}"
                             for m, a in pairs))
    ctx.note("casus belli permanentes contra la Anarquia: " + ", ".join(f"{m}->{a}" for m, a in pairs))
