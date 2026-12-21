"""Estrategias de IA (spec/16_ai.yaml -> common/ai_strategy/meganations_ai.txt).

Cada plan es un bloque de ai_strategy de HOI4: a qué país se aplica
(`allowed`), cuándo se activa (`enable`), cuándo se abandona (`abort`) y una
lista de estrategias { type, target|id, value }.

Además se generan dos planes automáticos:
  - satélites: el señor protege a sus satélites y los satélites apoyan al
    señor (defaults.satellites);
  - rivales: las rivalidades de 04_diplomacy se antagonizan
    (defaults.rivals).

Los tipos se validan contra los que usa el juego instalado en
common/ai_strategy/: un tipo que el juego no conoce se descarta con aviso,
nunca se inventa. Una estrategia contra un país sin territorio se omite.
"""

from __future__ import annotations

import re

from ..context import BuildContext
from ..errors import SpecError
from ..pdx import Block, Compare
from .effects import render_conditions

SOURCE = "spec/16_ai.yaml"
# tipos cuyo `id` no es un país sino un rol o un tipo de equipo: se validan
# contra los ids que el juego usa con ese mismo tipo
ID_CHECKED = {"role_ratio", "unit_ratio", "equipment_production_factor", "equipment_variant_production_factor"}
# tipos cuyo `id` es una tecnología: se validan contra el árbol instalado
TECH_IDS = {"research_tech", "research_weight_factor"}
# tipos documentados (hoi4.paradoxwikis.com/AI_modding) que el juego base puede
# no usar en sus propios planes: se aceptan aunque no aparezcan en common/ai_strategy/.
# research_weight_factor = { id = <tecnología> value = <% de más> } (2026-09-30:
# "la HSN no investiga barcos"; research_tech no existe, éste sí).
DOCUMENTED = {"research_weight_factor", "naval_invasion_focus", "invasion_unit_request"}
# 2026-10-26 ("fijate qué hace que los aliados produzcan el día D o Japón invada
# marítimamente"): invasion_unit_request apunta con `tag`, no con `id`
# (hoi4.paradoxwikis.com/AI_modding).
TAG_PARAM = {"invasion_unit_request"}
# lo que el juego base usa para sus desembarcos: los planes que lo tienen se
# copian tal cual al reporte (desembarcos_del_juego.txt)
INVASION_RE = re.compile(r"\btype\s*=\s*(?:invade|naval_invasion_focus|invasion_unit_request)\b"
                         r"|\bordertype\s*=\s*invasion\b|\bput_unit_buffers\b")
# 2026-10-11 (reporte: "ids que el juego no usa con ese tipo, se omiten"): los
# planes de las unidades únicas pedían equipos que la IA del juego no conoce
# como id; se prueba con el más parecido que sí conoce.
ID_FALLBACK = {
    "railway_gun": ["artillery"],
    "rocket_artillery": ["artillery"],
    "armored_car": ["motorized"],
    "amphibious_mechanized": ["mechanized", "motorized"],
    "capital_ship": ["battleship", "heavy_cruiser"],
}


def emit(ctx: BuildContext) -> None:
    spec = ctx.spec.raw.get("ai") or {}
    territory = ctx.data.get("territory") or {}
    alive = set(territory.values()) if territory else {c.tag for c in ctx.spec.countries}
    # 2026-10-28: países que nacen en la partida (el Shogunato, el Santuario de Gaia):
    # sus planes y los planes contra ellos se escriben igual (16_ai.yaml -> born_later)
    alive |= set(spec.get("born_later") or []) & {c.tag for c in ctx.spec.countries}
    tags = {c.tag for c in ctx.spec.countries}
    known = ctx.vanilla.ai_strategy_types() if ctx.vanilla else None
    if known is None:
        ctx.warn("ia: los tipos de ai_strategy no se validaron (falta --vanilla-path o common/ai_strategy/).")
    known_ids = ctx.vanilla.ai_strategy_ids() if ctx.vanilla else None
    techs = set(ctx.vanilla.tech_tree()) if ctx.vanilla else None
    triggers_used: dict[str, str] = {}
    root = Block()
    dropped: set[str] = set()
    dropped_ids: set[str] = set()
    replaced_ids: set[str] = set()
    written = 0
    # 2026-10-21 (pedido del usuario: "que la HSN mejore las invasiones navales,
    # calidad, frecuencia y lógica"): cada plan de guerra del país (conquistar,
    # prepararse o declarar contra X) suma un `invade` contra X.
    invasions = spec.get("invasions") or {}
    invade_value = {k: int(v) for k, v in (invasions.get("by_country") or {}).items()}
    invade_from = set(invasions.get("from_types") or ["conquer", "prepare_for_war", "declare_war"])
    # 2026-10-26: como el Día D del juego base, además del `invade` contra el
    # objetivo: tropas reservadas para el desembarco contra él (unit_request)
    # y, mientras está en guerra, ganas de desembarcar en general (focus).
    unit_request = {k: int(v) for k, v in (invasions.get("unit_request") or {}).items()}
    invade_added = 0

    def add_plan(pid: str, country: str, strategies: list[dict], enable=None, abort=None) -> None:
        nonlocal written, invade_added
        if country not in tags:
            raise SpecError(f"ia {pid}: '{country}' no es un pais del mod", where=SOURCE)
        if country not in alive:
            return
        if invade_value.get(country):
            have = {st.get("target") for st in strategies if st.get("type") == "invade"}
            extra = []
            for st in strategies:
                tgt = st.get("target")
                if st.get("type") in invade_from and tgt and tgt not in have:
                    have.add(tgt)
                    extra.append({"type": "invade", "target": tgt, "value": invade_value[country]})
                    if unit_request.get(country):
                        extra.append({"type": "invasion_unit_request", "target": tgt,
                                      "value": unit_request[country]})
            if extra:
                strategies = list(strategies) + extra
                if known is None or "invade" in known:
                    invade_added += sum(1 for e in extra if e["type"] == "invade")
        lines = []
        targets = []
        for st in strategies:
            kind = st["type"]
            if known is not None and kind not in known and kind not in DOCUMENTED:
                dropped.add(kind)
                continue
            target = st.get("target")
            if target is not None:
                if target not in tags:
                    raise SpecError(f"ia {pid}: '{target}' no es un pais del mod", where=SOURCE)
                if target not in alive:
                    continue
                targets.append(target)
            ident = target if target is not None else st.get("id")
            if target is None and ident is not None:
                # ids de rol/equipo: solo los que el juego usa con ese tipo;
                # research_weight_factor: una tecnología del árbol instalado
                if kind in TECH_IDS:
                    if techs is not None and ident not in techs:
                        dropped_ids.add(f"{kind}:{ident}")
                        continue
                elif kind in ID_CHECKED and known_ids is not None and ident not in known_ids.get(kind, set()):
                    alt = next((a for a in ID_FALLBACK.get(ident, []) if a in known_ids.get(kind, set())), None)
                    if alt is None:
                        dropped_ids.add(f"{kind}:{ident}")
                        continue
                    replaced_ids.add(f"{kind}:{ident}->{alt}")
                    ident = alt
            b = Block()
            b.add("type", kind)
            if ident is not None:
                b.add("tag" if kind in TAG_PARAM else "id", ident)
            b.add("value", int(st["value"]))
            lines.append(b)
        if not lines:
            return
        plan = Block()
        plan.add("allowed", Block([("original_tag", country)]))
        triggers_used.setdefault("original_tag", pid)
        plan.add("enable", render_conditions(pid, enable, triggers_used, where=SOURCE) if enable
                 else Block([("always", True)]))
        if abort:
            plan.add("abort", render_conditions(pid, abort, triggers_used, where=SOURCE))
        elif targets:
            # se abandona cuando ya no queda ninguno de sus objetivos
            uniq = list(dict.fromkeys(targets))
            cond = ({"country_exists": uniq[0]} if len(uniq) == 1
                    else {"any": [{"country_exists": t} for t in uniq]})
            plan.add("abort", render_conditions(pid, {"not": cond}, triggers_used, where=SOURCE))
        else:
            plan.add("abort", Block([("always", False)]))
        for b in lines:
            plan.add("ai_strategy", b)
        root.add(f"MEGANATIONS_{pid}", plan)
        written += 1

    defaults = spec.get("defaults") or {}
    sat = defaults.get("satellites") or {}
    if sat:
        for c in ctx.spec.countries:
            if c.is_subject and c.overlord:
                add_plan(f"{c.overlord}_protege_{c.tag}", c.overlord,
                         [{"type": "protect", "target": c.tag, "value": sat.get("protect", 100)},
                          {"type": "befriend", "target": c.tag, "value": sat.get("befriend", 100)}])
                add_plan(f"{c.tag}_apoya_{c.overlord}", c.tag,
                         [{"type": "befriend", "target": c.overlord, "value": sat.get("befriend", 100)},
                          {"type": "support", "target": c.overlord, "value": sat.get("support", 100)}])
    # Nadie se alía con la Anarquía ni la garantiza (2026-09-29: una
    # partida mostró a los Caudillos del Amazonas dentro de la facción de la FCU).
    pariah = defaults.get("anarchy_pariah") or {}
    if pariah:
        # solo los señores de la guerra: el Santuario de Gaia es independiente
        # pero lo garantiza el EFE para siempre (2026-10-11: con -500 de
        # "protect" la IA del EFE podía soltarle la garantía)
        anarchies = [c.tag for c in ctx.spec.countries
                     if not c.is_major and not c.is_subject and c.ideology == "warlordism"]
        for c in ctx.spec.countries:
            if c.tag in anarchies:
                continue
            add_plan(f"{c.tag}_no_se_alia_con_la_anarquia", c.tag,
                     [{"type": kind, "target": a, "value": int(v)} for a in anarchies for kind, v in pariah.items()])
        # y la Anarquía tampoco busca aliados ni garantiza a nadie (2026-10-11)
        others = [c.tag for c in ctx.spec.countries if c.tag not in anarchies]
        for a in anarchies:
            add_plan(f"{a}_no_busca_aliados", a,
                     [{"type": kind, "target": o, "value": int(v)} for o in others for kind, v in pariah.items()])
    # 2026-12-06 (game.log a 2120: el Reino del Sol le declaró la guerra al Amazonas 26 veces, una cada seis meses,
    # y cada vez la selva cerrada lo devolvía a la paz blanca): mientras un país es intocable, nadie se prepara ni le
    # declara la guerra. La marca la pone su foco (ZWB_intocable); si se le saca, el plan se abandona solo.
    for t in defaults.get("untouchable") or []:
        target, marca = t["target"], t["flag"]
        if target not in tags:
            raise SpecError(f"ia untouchable: '{target}' no es un pais del mod", where=SOURCE)
        cerrada = {"all": [{"country_exists": target}, {"country": {"tag": target, "when": {"flag": marca}}}]}
        for c in ctx.spec.countries:
            if c.tag == target:
                continue
            add_plan(f"{c.tag}_respeta_a_{target}", c.tag,
                     [{"type": kind, "target": target, "value": -1000}
                      for kind in ("declare_war", "conquer", "prepare_for_war", "antagonize")],
                     enable=cerrada, abort={"not": cerrada})
    _great_power_discipline(ctx, defaults.get("great_powers") or {}, add_plan)
    riv = defaults.get("rivals") or {}
    if riv:
        for r in ctx.spec.raw["diplomacy"].get("rivalries", []) or []:
            a, b = r["between"]
            for x, y in ((a, b), (b, a)):
                add_plan(f"{x}_rivaliza_con_{y}", x,
                         [{"type": "antagonize", "target": y, "value": riv.get("antagonize", 30)}])

    _military_plans(ctx, spec.get("military") or {}, add_plan)
    _anarchy_war_plans(ctx, spec.get("anarchy_wars") or {}, add_plan)
    _destiny_war_plans(ctx, spec.get("destiny_wars") or {}, add_plan)
    _coalition_plans(ctx, spec.get("coalition") or {}, add_plan)
    _junta_plans(ctx, spec.get("junta_wars") or {}, add_plan)

    requires = (spec.get("anarchy_wars") or {}).get("requires") or {}
    for p in spec.get("plans", []) or []:
        add_plan(p["id"], p["country"], p["strategies"], war_ready(p.get("enable"), requires), p.get("abort"))
    # unidades únicas (20_unique_units.yaml): se activan con su desbloqueo
    for p in ctx.data.get("unique_ai_plans") or []:
        add_plan(p["id"], p["country"], p["strategies"], p.get("enable"), p.get("abort"))

    for country, value in (invasions.get("focus") or {}).items():
        add_plan(f"{country}_dia_d", country, [{"type": "naval_invasion_focus", "value": int(value)}],
                 enable={"at_war": True})
    written += _destiny_landings(ctx, invasions.get("destiny_states") or {}, root)
    if known is not None:
        ctx.note("ia: tipos de desembarco que usa el juego base: "
                 + ", ".join(f"{t} {'sí' if t in known else 'no'}"
                             for t in ("invade", "naval_invasion_focus", "invasion_unit_request")))
    _vanilla_invasion_reference(ctx)
    if invade_added:
        ctx.note(f"ia: {invade_added} planes de desembarco (invade) contra los objetivos de guerra de "
                 f"{', '.join(sorted(invade_value))}")
    if replaced_ids:
        ctx.note(f"ia: ids reemplazados por el mas parecido que usa el juego: {', '.join(sorted(replaced_ids))}")
    if dropped_ids:
        ctx.warn(f"ia: ids que el juego no usa con ese tipo, se omiten: {', '.join(sorted(dropped_ids))}")
    if dropped:
        ctx.warn(f"ia: el juego no conoce estos tipos de ai_strategy, se omiten: {', '.join(sorted(dropped))}")
    if written:
        ctx.write_script("common/ai_strategy/meganations_ai.txt", root, source=SOURCE)
        ctx.note(f"ia: {written} planes de estrategia")
    ctx.verify_keys("triggers", triggers_used)
    _naval_cap(ctx, spec.get("naval_cap") or {})
    _peace_military_cap(ctx, spec.get("peace_military_cap") or {})
    _invasion_capacity(ctx, spec.get("invasion_capacity") or {},
                       sorted(((spec.get("invasions") or {}).get("by_country") or {}).keys()))
    _ai_edge(ctx, spec.get("ai_edge") or {})


def _great_power_discipline(ctx: BuildContext, cfg: dict, add_plan) -> None:
    """Cada potencia con su bloque (2026-10-11, game.log de la partida a 2103:
    NAS, la Comuna y la APF garantizaban al SHD; cuando la HSN le declaró la
    guerra, entraron las tres con sus satélites y en dos años todos peleaban
    contra todos). Ninguna potencia busca aliarse con otra ni garantizarla, ni
    a los satélites de otra; los satélites, igual con las demás potencias.
    La Coalición de Ginebra y los pactos de 2106 van por eventos y decisiones,
    no por esto.

      great_powers: {alliance: -300, protect: -200}
    """
    if not cfg:
        return
    majors = [c.tag for c in ctx.spec.countries if c.is_major]
    bloc = {c.tag: (c.overlord if c.is_subject else c.tag) for c in ctx.spec.countries
            if c.is_major or (c.is_subject and c.overlord in majors)}
    n = 0
    for who, own in sorted(bloc.items()):
        strangers = [x for x, b in sorted(bloc.items()) if b != own]
        if strangers:
            add_plan(f"{who}_con_su_bloque", who,
                     [{"type": kind, "target": x, "value": int(v)} for x in strangers for kind, v in cfg.items()])
            n += 1
    ctx.note(f"ia: {n} paises no se alian ni garantizan fuera de su bloque ({cfg})")


AI_EDGE = "MEGANATIONS_ia_preparada"
AI_EDGE_FILE = "common/dynamic_modifiers/meganations_ia_preparada.txt"
AI_EDGE_ON_ACTIONS = "common/on_actions/05_meganations_ia_preparada.txt"


def _ai_edge(ctx: BuildContext, cfg: dict) -> None:
    """La IA de las potencias, mejor preparada (2026-10-11, pedido del usuario:
    "más competente, más desafiante y mejor preparada"). Un modificador
    dinámico para las ocho que solo pesa mientras la maneja la IA (is_ai):
    lo que a la IA del juego más le cuesta en este mundo (sostener la
    producción, construir y abastecer ejércitos grandes).

      ai_edge: {modifiers: {...}, name: {english, spanish}}
    """
    mods = {str(k).lstrip("?"): v for k, v in (cfg.get("modifiers") or {}).items()}
    # lo que el juego instalado no documenta se saltea con aviso (no frena el mod)
    missing = [k for k in mods if ctx.vanilla is not None and ctx.vanilla.is_documented("modifiers", k) is False]
    if missing:
        ctx.warn(f"ia: el mando preparado saltea modificadores que este juego no tiene: {', '.join(missing)}")
        mods = {k: v for k, v in mods.items() if k not in missing}
    if not mods:
        return
    body = Block([("enable", Block([("is_ai", True)]))])
    for key, value in mods.items():
        body.add(key, float(value))
    name = cfg.get("name") or {}
    ref = ctx.loc.define_and_reference(AI_EDGE, en=name.get("english", "Prepared Command"),
                                       es=name.get("spanish", "Mando preparado"), file="meganations_ai",
                                       origin="ai_edge")
    ctx.write_script(AI_EDGE_FILE, Block([(ref, body)]), source=SOURCE)
    majors = [c.tag for c in ctx.spec.countries if c.is_major]
    # 2026-11-07 ("DEMASIADOS espíritus"): solo a la IA; con el enable igual se le veía al jugador
    each = Block([("limit", Block([("is_ai", True), ("OR", Block([("original_tag", t) for t in majors]))])),
                  ("add_dynamic_modifier", Block([("modifier", AI_EDGE)]))])
    root = Block([("on_actions", Block([("on_startup", Block([("effect",
                  Block([("every_country", each)]))]))]))])
    ctx.write_script(AI_EDGE_ON_ACTIONS, root, source=SOURCE)
    ctx.verify_keys("modifiers", {k: "ai_edge" for k in mods})
    ctx.verify_keys("effects", {"add_dynamic_modifier": "ai_edge", "every_country": "ai_edge"})
    ctx.verify_keys("triggers", {"is_ai": "ai_edge", "original_tag": "ai_edge"})
    ctx.note(f"ia: las potencias de la IA tienen {mods} (no el jugador)")


INVASION_CAP = "MEGANATIONS_ia_desembarcos"
INVASION_CAP_FILE = "common/dynamic_modifiers/meganations_ia_desembarcos.txt"
INVASION_CAP_ON_ACTIONS = "common/on_actions/05_meganations_ia_desembarcos.txt"


def _invasion_capacity(ctx: BuildContext, cfg: dict, tags: list[str]) -> None:
    """Capacidad de desembarco de la IA (2026-12-09, partida a 2106: "no vi ningún desembarco naval"; error.log:
    680 veces "AI tried to post an invalid command: order_set_invasion_source_command"). Con la tecnología de
    transporte el juego deja 1 plan de 2 divisiones, y la IA armaba planes más grandes que el juego rechazaba.
    Un modificador dinámico, solo mientras la maneja la IA, para los países que buscan el mar (ai.invasions):
    más planes y más divisiones por plan. Se da al arrancar y cada mes al que no lo tenga (los que nacen después).

      invasion_capacity: {modifiers: {...}, name: {english, spanish}}
    """
    mods = {str(k).lstrip("?"): v for k, v in (cfg.get("modifiers") or {}).items()}
    missing = [k for k in mods if ctx.vanilla is not None and ctx.vanilla.is_documented("modifiers", k) is False]
    if missing:
        ctx.warn(f"ia: la capacidad de desembarco saltea modificadores que este juego no tiene: {', '.join(missing)}")
        mods = {k: v for k, v in mods.items() if k not in missing}
    if not mods or not tags:
        return
    body = Block([("enable", Block([("is_ai", True)]))])
    for key, value in mods.items():
        body.add(key, float(value))
    name = cfg.get("name") or {}
    ref = ctx.loc.define_and_reference(INVASION_CAP, en=name.get("english", "Landing Staff"),
                                       es=name.get("spanish", "Estado mayor de desembarcos"), file="meganations_ai",
                                       origin="invasion_capacity")
    ctx.write_script(INVASION_CAP_FILE, Block([(ref, body)]), source=SOURCE)
    cond = Block([("is_ai", True), ("OR", Block([("original_tag", t) for t in tags])),
                  ("NOT", Block([("has_dynamic_modifier", Block([("modifier", INVASION_CAP)]))]))])
    each = Block([("limit", cond), ("add_dynamic_modifier", Block([("modifier", INVASION_CAP)]))])
    mensual = Block([("if", Block([("limit", cond), ("add_dynamic_modifier", Block([("modifier", INVASION_CAP)]))]))])
    root = Block([("on_actions", Block([("on_startup", Block([("effect", Block([("every_country", each)]))])),
                                        ("on_monthly", Block([("effect", mensual)]))]))])
    ctx.write_script(INVASION_CAP_ON_ACTIONS, root, source=SOURCE)
    ctx.verify_keys("modifiers", {k: "invasion_capacity" for k in mods})
    ctx.verify_keys("effects", {"add_dynamic_modifier": "invasion_capacity", "every_country": "invasion_capacity"})
    ctx.verify_keys("triggers", {"is_ai": "invasion_capacity", "original_tag": "invasion_capacity",
                                 "has_dynamic_modifier": "invasion_capacity"})
    ctx.note(f"ia: capacidad de desembarco {mods} para la IA de {', '.join(tags)}")


NAVAL_CAP = "MEGANATIONS_tope_naval"
NAVAL_CAP_FILE = "common/dynamic_modifiers/meganations_tope_naval.txt"
NAVAL_CAP_ON_ACTIONS = "common/on_actions/05_meganations_tope_naval.txt"


def _naval_cap(ctx: BuildContext, cap: dict) -> None:
    """Tope de flota de la IA (2026-10-02: el EFE con 710 barcos en 2106).

    Un modificador dinámico que se da a todos los países al arrancar y solo
    pesa cuando el país es IA y tiene más barcos que su tope
    (has_navy_size): sus astilleros pierden la producción hasta que baje.

      naval_cap: {default: 25, by_country: {TAG: n}, modifiers: {...}, name: {english, spanish}}
    """
    if not cap:
        return
    mods = cap.get("modifiers") or {}
    if not mods:
        raise SpecError("naval_cap: sin modificadores", where=SOURCE)
    if ctx.vanilla is not None and ctx.vanilla.is_documented("triggers", "has_navy_size") is False:
        ctx.warn("ia: el juego no tiene has_navy_size; no se escribe el tope de flota de la IA.")
        return
    tags = {c.tag for c in ctx.spec.countries}
    per = {t: int(n) for t, n in (cap.get("by_country") or {}).items()}
    unknown = sorted(set(per) - tags)
    if unknown:
        raise SpecError(f"naval_cap.by_country: paises que no existen: {', '.join(unknown)}", where=SOURCE)
    default = int(cap.get("default", 25))

    def navy_over(n: int) -> Block:
        return Block([("size", Compare(">", n))])

    over_cap = Block()
    for t, n in sorted(per.items()):
        over_cap.add("AND", Block([("original_tag", t), ("has_navy_size", navy_over(n))]))
    rest = Block([("NOT", Block([("original_tag", t) for t in sorted(per)]))]) if per else Block()
    rest.add("has_navy_size", navy_over(default))
    over_cap.add("AND", rest)
    body = Block([("enable", Block([("is_ai", True), ("OR", over_cap)]))])
    for key, value in mods.items():
        body.add(key, float(value))
    name = cap.get("name") or {}
    ref = ctx.loc.define_and_reference(NAVAL_CAP, en=name.get("english", "Fleet at Capacity"),
                                       es=name.get("spanish", "Flota completa"), file="meganations_ai",
                                       origin="naval_cap")
    ctx.write_script(NAVAL_CAP_FILE, Block([(ref, body)]), source=SOURCE)
    effect = Block([("every_country", Block([("limit", Block([("is_ai", True)])),
                                             ("add_dynamic_modifier", Block([("modifier", NAVAL_CAP)]))]))])
    # 2026-12-08 ("asegurate de que todas las facciones tengan límites a las flotas"): el reparto del arranque no
    # alcanzaba a los países que nacen después (Japón, la Cruz del Mar, las guerras civiles, La Red): cada mes,
    # el país IA que no lo tiene lo recibe
    mensual = Block([("if", Block([("limit", Block([("is_ai", True),
                                                    ("NOT", Block([("has_dynamic_modifier", Block([("modifier", NAVAL_CAP)]))]))])),
                                    ("add_dynamic_modifier", Block([("modifier", NAVAL_CAP)]))]))])
    root = Block([("on_actions", Block([("on_startup", Block([("effect", effect)])),
                                        ("on_monthly", Block([("effect", mensual)]))]))])
    ctx.write_script(NAVAL_CAP_ON_ACTIONS, root, source=SOURCE)
    ctx.verify_keys("modifiers", {k: "naval_cap" for k in mods})
    ctx.verify_keys("effects", {"add_dynamic_modifier": "naval_cap", "every_country": "naval_cap"})
    ctx.verify_keys("triggers", {"has_navy_size": "naval_cap", "is_ai": "naval_cap", "original_tag": "naval_cap",
                                 "has_dynamic_modifier": "naval_cap"})
    caps = ", ".join(f"{t} {n}" for t, n in sorted(per.items()))
    ctx.note(f"ia: tope de flota para la IA ({caps}; el resto {default}): pasado el tope, astilleros {mods}")


PEACE_CAP = "MEGANATIONS_tope_militar_paz"
PEACE_CAP_FILE = "common/dynamic_modifiers/meganations_tope_militar_paz.txt"
PEACE_CAP_ON_ACTIONS = "common/on_actions/05_meganations_tope_militar_paz.txt"


def _peace_military_cap(ctx: BuildContext, cap: dict) -> None:
    """Tope de fábricas militares en tiempo de paz (2026-12-21, partida a 2114: la FCU arrancaba civil y llegaba a
    693 militares; "limitar la cantidad de fábricas en tiempo de paz, sí").

    Para IA y jugador. En paz y por encima del tope: no se construyen más militares (el modificador) y cada mes
    `reconvertir` militares pasan a civiles. En guerra no hay tope.

      peace_military_cap: {by_country: {TAG: n}, reconvertir: 3, modifiers: {...}, name: {english, spanish}}
    """
    per = {t: int(n) for t, n in (cap.get("by_country") or {}).items()}
    if not per:
        return
    tags = {c.tag for c in ctx.spec.countries}
    unknown = sorted(set(per) - tags)
    if unknown:
        raise SpecError(f"peace_military_cap.by_country: paises que no existen: {', '.join(unknown)}", where=SOURCE)
    mods = cap.get("modifiers") or {"production_speed_arms_factory_factor": -1.0}
    reconvertir = int(cap.get("reconvertir", 3))

    def sobre(t: str, n: int) -> Block:
        return Block([("original_tag", t), ("has_war", False), ("num_of_military_factories", Compare(">", n))])

    over = Block()
    for t, n in sorted(per.items()):
        over.add("AND", sobre(t, n))
    body = Block([("enable", Block([("OR", over)]))])
    for key, value in mods.items():
        body.add(key, float(value))
    name = cap.get("name") or {}
    ref = ctx.loc.define_and_reference(PEACE_CAP, en=name.get("english", "Peacetime Arms Limit"),
                                       es=name.get("spanish", "Tope militar de paz"), file="meganations_ai",
                                       origin="peace_military_cap")
    ctx.write_script(PEACE_CAP_FILE, Block([(ref, body)]), source=SOURCE)
    mensual = Block()
    for t, n in sorted(per.items()):
        paso = Block([("limit", Block([("arms_factory", Compare(">", 0))])),
                      ("remove_building", Block([("type", "arms_factory"), ("level", 1)])),
                      ("add_building_construction", Block([("type", "industrial_complex"), ("level", 1),
                                                           ("instant_build", True)]))])
        conv = Block()
        for _ in range(reconvertir):
            conv.add("if", Block([("limit", Block([("num_of_military_factories", Compare(">", n))])),
                                  ("random_owned_controlled_state", paso)]))
        mensual.add("if", Block([("limit", Block([("original_tag", t)])),
                                 ("if", Block([("limit", Block([("NOT", Block([("has_dynamic_modifier",
                                                Block([("modifier", PEACE_CAP)]))]))])),
                                               ("add_dynamic_modifier", Block([("modifier", PEACE_CAP)]))])),
                                 ("if", Block([("limit", sobre(t, n))] + conv.entries))]))
    root = Block([("on_actions", Block([("on_monthly", Block([("effect", mensual)]))]))])
    ctx.write_script(PEACE_CAP_ON_ACTIONS, root, source=SOURCE)
    ctx.verify_keys("modifiers", {k: "peace_military_cap" for k in mods})
    ctx.verify_keys("effects", {"add_dynamic_modifier": "peace_military_cap", "remove_building": "peace_military_cap",
                                "add_building_construction": "peace_military_cap",
                                "random_owned_controlled_state": "peace_military_cap"})
    ctx.verify_keys("triggers", {"has_war": "peace_military_cap", "num_of_military_factories": "peace_military_cap",
                                 "original_tag": "peace_military_cap", "has_dynamic_modifier": "peace_military_cap"})
    topes = ", ".join(f"{t} {n}" for t, n in sorted(per.items()))
    ctx.note(f"ia: tope de fábricas militares en paz ({topes}); pasado el tope, no construye más y reconvierte "
             f"{reconvertir} por mes")


def _military_plans(ctx: BuildContext, mil: dict, add_plan) -> None:
    """IA militar (2026-09-27): qué construye cada potencia, qué investiga y
    cuánta industria pone en armas, en paz y en guerra.

      military:
        peace: [ {type, value} ]          todas las meganaciones
        war:   [ {type, value} ]          todas, mientras están en guerra
        research_value: 60                (lo usa research.py: ai_will_do de las
                                          tecnologías que siguen en su especialidad)
        by_country: { TAG: [ {type, id, value} ] }
        anarchy: [ {type, value} ]        los países de la Anarquía
    """
    if not mil:
        return
    per = mil.get("by_country") or {}
    for c in ctx.spec.countries:
        if c.is_major:
            strategies = list(mil.get("peace") or []) + list(per.get(c.tag) or [])
            add_plan(f"{c.tag}_militar", c.tag, strategies)
            research = _research_weights(mil, c.tag)
            if research:
                add_plan(f"{c.tag}_investigacion", c.tag, research)
            if mil.get("war"):
                add_plan(f"{c.tag}_militar_en_guerra", c.tag, list(mil["war"]), enable={"at_war": True},
                         abort={"at_war": False})
        elif not c.is_subject and mil.get("anarchy"):
            add_plan(f"{c.tag}_defensa", c.tag, list(mil["anarchy"]))


def _research_weights(mil: dict, tag: str) -> list[dict]:
    """naval_research y armor_research (2026-09-30: "la HSN no investiga
    barcos"): además del ai_will_do de cada tecnología (research.py), una
    estrategia research_weight_factor por tecnología con el valor del país
    (value = 300 es +300%). Si una tecnología está en los dos bloques, gana
    el valor más alto."""
    best: dict[str, int] = {}
    # 2026-10-11: también industry_research, electronics_research y air_research
    for key in sorted(k for k in mil if k.endswith("_research")):
        block = mil.get(key) or {}
        v = (block.get("by_country") or {}).get(tag, block.get("value"))
        if not v:
            continue
        for t in block.get("techs") or []:
            best[t] = max(best.get(t, 0), int(v))
    return [{"type": "research_weight_factor", "id": t, "value": v} for t, v in best.items()]


def destiny_targets(ctx: BuildContext) -> dict[str, list[str]]:
    """Meganación -> quiénes tienen al arrancar las regiones que pide su forma
    final (las de <TAG>_reclamar_el_destino, 14_decisions), sin ella misma,
    sus satélites ni su facción."""
    from .territory import normalize
    ids = ctx.data.get("state_ids_by_name") or {}
    territory = ctx.data.get("territory") or {}
    subjects = {c.tag: c.overlord for c in ctx.spec.countries if c.is_subject}
    faction_of = {}
    for f in (ctx.spec.raw["diplomacy"].get("factions") or []):
        for m in f.get("members") or []:
            faction_of[m] = f["id"]
    out: dict[str, list[str]] = {}
    for cat in (ctx.spec.raw.get("decisions") or {}).get("categories") or []:
        for d in cat.get("decisions") or []:
            if not str(d.get("id", "")).endswith("_reclamar_el_destino"):
                continue
            tag = d["id"].split("_")[0]
            holders: list[str] = []
            for e in d.get("effects") or []:
                if e.get("effect") != "wargoal_holders":
                    continue
                for names in e.get("states") or []:
                    sid = next((ids[normalize(n)] for n in names if normalize(n) in ids), None)
                    who = territory.get(sid)
                    if (who and who != tag and subjects.get(who) != tag
                            and not (faction_of.get(who) and faction_of.get(who) == faction_of.get(tag))
                            and who not in holders):
                        holders.append(who)
            out[tag] = holders
    return out


def _destiny_landings(ctx: BuildContext, cfg: dict, root: Block) -> int:
    """Desembarcos sobre las regiones del destino (2026-10-28, copiado de
    JAP_invade_guam del juego base, que vio en su reporte.txt): un plan por
    región, activo mientras quien la controla está en guerra con el país;
    pide tropas de desembarco para ESA región (state =) y ganas de desembarcar.
    El juego base apunta por región, no por país: así sabe dónde ir."""
    from .territory import normalize
    ids = ctx.data.get("state_ids_by_name") or {}
    if not ids:
        if cfg:
            ctx.note("ia: desembarcos del destino sin escribir (faltan las regiones del juego base)")
        return 0
    written, lines = 0, []
    for cat in (ctx.spec.raw.get("decisions") or {}).get("categories") or []:
        for d in cat.get("decisions") or []:
            tag = str(d.get("id", "")).split("_")[0]
            if not str(d.get("id", "")).endswith("_reclamar_el_destino") or tag not in cfg:
                continue
            value = int((cfg[tag] or {}).get("unit_request", 400))
            focus = int((cfg[tag] or {}).get("focus", 0))
            for e in d.get("effects") or []:
                if e.get("effect") != "wargoal_holders":
                    continue
                for names in e.get("states") or []:
                    sid = next((ids[normalize(n)] for n in names if normalize(n) in ids), None)
                    if sid is None:
                        ctx.warn(f"ia: desembarco del destino de {tag}: no encuentro la región {names}")
                        continue
                    plan = Block()
                    plan.add("allowed", Block([("original_tag", tag)]))
                    plan.add("enable", Block([(str(sid), Block([("controller", Block([("has_war_with", tag)]))]))]))
                    plan.add("abort_when_not_enabled", True)
                    req = Block()
                    req.add("type", "invasion_unit_request")
                    req.add("state", sid)
                    req.add("value", value)
                    plan.add("ai_strategy", req)
                    if focus:
                        f = Block()
                        f.add("type", "naval_invasion_focus")
                        f.add("value", focus)
                        plan.add("ai_strategy", f)
                    root.add(f"MEGANATIONS_{tag}_desembarco_{sid}", plan)
                    written += 1
                    lines.append(f"{names[0]} ({sid})")
    if lines:
        ctx.note(f"ia: desembarcos del destino ({written}): " + ", ".join(lines))
    return written


def _destiny_war_plans(ctx: BuildContext, wars: dict, add_plan) -> None:
    """La IA persigue su forma final (2026-10-10, pedido del usuario: "que
    persiga más agresivamente sus objetivos finales"). Con el destino abierto
    (<TAG>_destino_abierto) y hasta proclamarla: más fábricas militares, y
    contra cada dueño de arranque de sus regiones: prepararse, conquistar,
    hostigar y declarar con un ejército de verdad (sin otra guerra, o con uno
    muy grande)."""
    if not wars:
        return
    targets = destiny_targets(ctx)
    lines = []
    for tag, holders in sorted(targets.items()):
        open_ = {"flag": f"{tag}_destino_abierto", "not_flag": f"{tag}_forma_final"}
        done = {"flag": f"{tag}_forma_final"}
        if wars.get("military_ratio"):
            add_plan(f"{tag}_destino_se_arma", tag,
                     [{"type": "added_military_to_civilian_factory_ratio", "value": int(wars["military_ratio"])}],
                     enable=open_, abort=done)
        for t in holders:
            gone = {"any": [done, {"not": {"country_exists": t}}, {"country": {"tag": t, "when": {"subject_of": tag}}}]}
            add_plan(f"{tag}_destino_contra_{t}", tag, [
                {"type": "prepare_for_war", "target": t, "value": wars.get("prepare", 150)},
                {"type": "conquer", "target": t, "value": wars.get("conquer", 250)},
                {"type": "antagonize", "target": t, "value": wars.get("antagonize", 60)},
            ], enable=open_, abort=gone)
            declare = dict(open_)
            # 2026-10-11 (game.log: la Unión le declaró a NAS, al EFE y a la HSN en
            # una semana): ninguna otra guerra con una potencia; las guerras
            # contra la Anarquía no frenan, pero con ellas hace falta más ejército
            others = [m for m in sorted(targets) if m != tag]
            declare["not"] = {"any": [{"war_with": t}] + [{"war_with": m} for m in others if m != t]}
            declare["any"] = [{"at_war": False}, {"divisions_at_least": int(wars.get("divisions_two_fronts", 50))}]
            declare["divisions_at_least"] = int(wars.get("divisions", 30))
            add_plan(f"{tag}_destino_declara_a_{t}", tag,
                     [{"type": "declare_war", "target": t, "value": wars.get("declare", 200)}], enable=declare, abort=gone)
        lines.append(f"{tag} contra {', '.join(holders) or '-'}")
    ctx.note("ia: guerras del destino: " + "; ".join(lines))


def war_ready(cond, requires: dict):
    """`anarchy_war_ready: [MEGA, ANARQUÍA]` -> el requisito de
    16_ai.yaml -> anarchy_wars.requires para ese par (2026-10-16: Roma y la
    Comuna declaraban siempre y demasiado temprano). Sin requisito, siempre."""
    if isinstance(cond, list):
        return [war_ready(c, requires) for c in cond]
    if not isinstance(cond, dict):
        return cond
    out = {}
    for k, v in cond.items():
        if k == "anarchy_war_ready":
            req = (requires.get(v[0]) or {}).get(v[1])
            out.setdefault("all", []).append(req if req else {"always": True})
        else:
            out[k] = war_ready(v, requires) if isinstance(v, (dict, list)) and k != "flags" else v
    return out


def _vanilla_invasion_reference(ctx: BuildContext, limit: int = 60000) -> None:
    """Copia al reporte los planes del juego base que desembarcan (Japón, el
    Día D de los aliados...), tal cual están escritos, para imitarlos."""
    if not ctx.vanilla:
        return
    out: list[str] = []
    size = 0
    for sub in ("ai_strategy", "ai_strategy_plans"):
        folder = ctx.vanilla.root / "common" / sub
        if not folder.is_dir():
            continue
        for path in sorted(folder.rglob("*.txt")):
            try:
                text = path.read_text(encoding="utf-8-sig", errors="replace")
            except OSError:
                continue
            for block in _top_blocks(text):
                if not INVASION_RE.search(block):
                    continue
                piece = f"# {sub}/{path.relative_to(folder).as_posix()}\n{block.strip()}\n"
                if size + len(piece) > limit:
                    out.append("# (cortado: hay más)")
                    break
                out.append(piece)
                size += len(piece)
    lines = ["DESEMBARCOS DEL JUEGO BASE (common/ai_strategy y ai_strategy_plans)",
             f"{len([o for o in out if not o.startswith('# (')])} planes con invade, naval_invasion_focus, "
             "invasion_unit_request, put_unit_buffers u órdenes de invasión", ""] + (out or ["ninguno"])
    path = ctx.out_root / "desembarcos_del_juego.txt"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    ctx.data["invasion_reference_path"] = str(path)


def _top_blocks(text: str) -> list[str]:
    """Los bloques `nombre = { ... }` de primer nivel de un archivo (sin
    comentarios), para copiarlos enteros."""
    clean = re.sub(r"#[^\n]*", "", text)
    blocks: list[str] = []
    depth = 0
    start = None
    for i, ch in enumerate(clean):
        if ch == "{":
            if depth == 0:
                start = clean.rfind("\n", 0, i) + 1
            depth += 1
        elif ch == "}" and depth:
            depth -= 1
            if depth == 0 and start is not None:
                blocks.append(clean[start:i + 1])
                start = None
    return blocks


def _anarchy_war_plans(ctx: BuildContext, wars: dict, add_plan) -> None:
    """Guerras contra la Anarquía vecina (2026-09-28): todos arrancan en paz
    con un casus belli permanente (04_diplomacy -> anarchy_hostility). La IA
    se prepara desde el día uno y declara a partir de su fecha
    (declare_after, escalonada para que no sea todos contra todos el primer
    año), con un ejército mínimo y sin otra guerra abierta."""
    if not wars:
        return
    after = wars.get("declare_after") or {}
    requires = wars.get("requires") or {}
    for mega, anar in ctx.data.get("anarchy_pairs") or []:
        req = (requires.get(mega) or {}).get(anar)
        # Si la anarquía pasa a ser satélite de otro (una conferencia de paz),
        # declararle es declararle a su señor: la partida de 2026-09-29 tuvo a
        # Roma en guerra con la Comuna porque Eurasia era satélite de la ASC.
        free = {"country": {"tag": anar, "when": {"subject": False}}}
        gone = {"any": [{"not": {"country_exists": anar}},
                        {"country": {"tag": anar, "when": {"subject": True}}}]}
        # prepararse sí desde el día uno; conquistar, recién desde su fecha
        add_plan(f"{mega}_se_prepara_contra_{anar}", mega, [
            {"type": "prepare_for_war", "target": anar, "value": wars.get("prepare", 100)},
            {"type": "antagonize", "target": anar, "value": wars.get("antagonize", 50)},
        ], enable=free, abort=gone)
        conquer_enable = dict(free)
        if after.get(mega):
            conquer_enable["date_after"] = str(after[mega])
        if req:
            conquer_enable["all"] = [req]
        add_plan(f"{mega}_contra_{anar}", mega, [
            {"type": "conquer", "target": anar, "value": wars.get("conquer", 150)},
        ], enable=conquer_enable, abort=gone)
        enable = {"divisions_at_least": int(wars.get("divisions", 12)), "at_war": False,
                  "country": {"tag": anar, "when": {"not_flag": f"{anar}_intocable", "subject": False}}}
        if after.get(mega):
            enable["date_after"] = str(after[mega])
        if req:
            enable["all"] = [req]
        add_plan(f"{mega}_declara_a_{anar}", mega,
                 [{"type": "declare_war", "target": anar, "value": wars.get("declare", 100)}], enable=enable, abort=gone)


def _coalition_plans(ctx: BuildContext, cfg: dict, add_plan) -> None:
    """La Coalición de Ginebra (2026-10-10): quien se unió (bandera
    MEGANATIONS_en_coalicion) se prepara contra cada potencia que proclamó su
    forma final o tiene la Hegemonía Mundial, salvo la propia, su señor o su
    facción."""
    if not cfg:
        return
    tags = (ctx.spec.raw["diplomacy"].get("race") or {}).get("tags") or []
    for a in tags:
        for b in tags:
            if a == b:
                continue
            enable = {"flag": "MEGANATIONS_en_coalicion",
                      "country": {"tag": b, "when": {"any": [{"flag": f"{b}_forma_final"},
                                                            {"flag": "MEGANATIONS_hegemon"}]}},
                      "not": {"any": [{"subject_of": b}, {"in_faction_with": b}]}}
            add_plan(f"{a}_coalicion_contra_{b}", a, [
                {"type": "antagonize", "target": b, "value": cfg.get("antagonize", 80)},
                {"type": "prepare_for_war", "target": b, "value": cfg.get("prepare", 100)},
                {"type": "conquer", "target": b, "value": cfg.get("conquer", 120)},
            ], enable=enable, abort={"any": [{"not": {"country_exists": b}}, {"subject_of": b}]})
    ctx.note(f"ia: coalicion de Ginebra lista para {len(tags)} potencias")


def _junta_plans(ctx: BuildContext, cfg: dict, add_plan) -> None:
    """La junta que ganó la guerra civil del ultimátum (2026-10-11): conquistar
    a las otras potencias para liberarlas como juntas títere. La junta conserva
    el original_tag de su país, así que el plan es de ese país y se activa con la
    bandera MEGANATIONS_junta_victoriosa."""
    if not cfg:
        return
    tags = (ctx.spec.raw["diplomacy"].get("race") or {}).get("tags") or []
    on = {"flag": "MEGANATIONS_junta_victoriosa"}
    # 2026-10-11 (rehecho): la única junta es la del Sol Negro (NAS)
    for a in cfg.get("tags") or tags:
        add_plan(f"{a}_junta_se_arma", a, [
            {"type": "added_military_to_civilian_factory_ratio", "value": int(cfg.get("military_ratio", 60))}], enable=on)
        for b in tags:
            if a == b:
                continue
            gone = {"any": [{"not": {"country_exists": b}}, {"subject_of": a}]}
            add_plan(f"{a}_junta_contra_{b}", a, [
                {"type": "prepare_for_war", "target": b, "value": cfg.get("prepare", 150)},
                {"type": "conquer", "target": b, "value": cfg.get("conquer", 250)},
                {"type": "antagonize", "target": b, "value": cfg.get("antagonize", 80)},
                {"type": "declare_war", "target": b, "value": cfg.get("declare", 150)},
            ], enable=dict(on), abort=gone)
    ctx.note(f"ia: junta militar lista para {', '.join(cfg.get('tags') or tags)}")
