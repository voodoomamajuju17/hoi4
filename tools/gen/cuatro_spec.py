"""El humor de las Cuatro (spec/43_las_cuatro.yaml, 2026-11-17): lo que se arma al cargar el spec.

A partir de las fichas de cada corporación, la situación mensual, los asesores y las decisiones:
  - las variables FCU_humor_<corp> (arrancan en 50), FCU_sabotajes_<corp> y FCU_razon_1..3 (en la ficha de
    mecánicas del Directorio, para que la historia las ponga al empezar);
  - el pulso mensual FCU_cuatro_pulso (corre dentro de FCU_pulso_del_directorio): situación, vuelta a
    50, Socia (bono), presión (<40) y sabotaje en escalera (<25), y el Golpe de Mercado;
  - lo que hace cada asesor al entrar y al salir (asesor_efectos -> characters.py);
  - el humor en las decisiones del Directorio, en los focos de la Unión y en las opciones de sus eventos (paso 2);
  - los eventos (meganations_cuatro), los favores (decisiones) y los bonos de Socia (dynamic_modifiers);
  - el registro de los últimos tres cambios (cuatro_razones -> paneles.py los pone en palabras).
"""

from __future__ import annotations

from typing import Any

NS = "meganations_cuatro"
EN, ES = "english", "spanish"


def humor(corp: str) -> str:
    return f"FCU_humor_{corp}"


def _nombre(cfg: dict, corp: str, lang: str) -> str:
    return cfg["corporaciones"][corp]["nombre"][lang]


def _cambios_txt(cfg: dict, deltas: dict[str, int], lang: str) -> str:
    return ", ".join(f"{_nombre(cfg, c, lang)} {v:+d}" for c, v in deltas.items())


def expandir(raw: dict[str, Any], cfg: dict) -> None:
    corps = list(cfg["corporaciones"])
    razones: list[tuple[int, str, str]] = []

    def razon(deltas: dict[str, int], por_en: str, por_es: str) -> list[dict]:
        """Efectos que suman el humor y anotan el porqué en el registro."""
        code = len(razones) + 1
        razones.append((code, f"{_cambios_txt(cfg, deltas, EN)}: {por_en}", f"{_cambios_txt(cfg, deltas, ES)}: {por_es}"))
        out: list[dict] = []
        for c, v in deltas.items():
            out += [{"effect": "add_variable", "var": humor(c), "value": v},
                    {"effect": "clamp", "var": humor(c), "min": 0, "max": 100}]
        return out + [{"effect": "set_variable", "var": "FCU_razon_nueva", "value": code},
                      {"effect": "run", "value": "FCU_razon_anotar"}]

    # -- variables (la ficha de mecánicas del Directorio) -------------------------------------
    mec = next(m for m in raw["mechanics"]["mechanics"] if m.get("id") == "four_corporations")
    mec["variables"] += ([{"name": humor(c), "start": 50} for c in corps]
                         + [{"name": f"FCU_sabotajes_{c}", "start": 0} for c in corps]
                         + [{"name": f"FCU_razon_{i}", "start": 0} for i in (1, 2, 3)])
    dec = raw.setdefault("decisions", {})
    names = dec.setdefault("variable_names", {})
    for c in corps:
        names[humor(c)] = {EN: f"{_nombre(cfg, c, EN)}'s mood", ES: f"Humor de {_nombre(cfg, c, ES)}"}

    efectos = dec.setdefault("scripted_effects", [])
    efectos.append({"id": "FCU_razon_anotar", "src": "user_request", "effects": [
        {"effect": "set_variable", "var": "FCU_razon_3", "value": "FCU_razon_2"},
        {"effect": "set_variable", "var": "FCU_razon_2", "value": "FCU_razon_1"},
        {"effect": "set_variable", "var": "FCU_razon_1", "value": "FCU_razon_nueva"}]})

    # -- asesores -----------------------------------------------------------------------------
    chars = {c["id"]: c for c in raw["leaders"]["characters"]}
    asesor_efectos = raw.setdefault("asesor_efectos", {})
    for cid, corp in (cfg.get("asesores") or {}).items():
        n = (chars.get(cid) or {}).get("name", {}).get("regnal") or {EN: cid, ES: cid}
        entra, sale = f"FCU_asesor_{cid}_entra", f"FCU_asesor_{cid}_sale"
        efectos.append({"id": entra, "src": "user_request",
                        "effects": razon({corp: 8}, f"{n[EN]} joins the government", f"{n[ES]} entra al gobierno")})
        efectos.append({"id": sale, "src": "user_request",
                        "effects": razon({corp: -5}, f"{n[EN]} leaves the government", f"{n[ES]} sale del gobierno")})
        asesor_efectos[cid] = {"on_add": [entra], "on_remove": [sale]}

    # -- decisiones del Directorio ------------------------------------------------------------
    todas = {d["id"]: d for cat in dec.get("categories") or [] for d in cat.get("decisions") or []}
    for did, deltas in (cfg.get("decisiones") or {}).items():
        d = todas[did]
        d["effects"] = list(d.get("effects") or []) + razon(deltas, d["name"][EN], d["name"][ES])

    # -- focos y eventos de la Unión (paso 2, 2026-12-05) ----------------------------------------
    # Cada foco de `focos` firma con sus corporaciones por el registro (con tope): se sacan las sumas sueltas
    # que tenía (add_variable FCU_humor_*), pero no las que ponen el humor en 0 o 100 (la ruta de Rourke).
    focos = {f["id"]: f for t_ in [raw["focus_trees"]["trees"]["FCU"]] for b in t_["branches"] for f in b["focuses"]}
    for fid, deltas in (cfg.get("focos") or {}).items():
        f = focos[fid]
        f["reward"] = [r for r in (f.get("reward") or [])
                       if not (isinstance(r, dict) and r.get("effect") == "add_variable"
                               and str(r.get("var", "")).startswith("FCU_humor_"))] + razon(deltas, f["name"][EN], f["name"][ES])
    eventos_ns = raw["events"]["namespaces"]
    for eid, opciones in (cfg.get("eventos") or {}).items():
        ns, num = eid.rsplit(".", 1)
        ev = next(e for e in eventos_ns[ns]["events"] if str(e["id"]) == num)
        if len(opciones) != len(ev["options"]):
            raise ValueError(f"cuatro.eventos {eid}: {len(opciones)} firmas para {len(ev['options'])} opciones")
        for op, deltas in zip(ev["options"], opciones):
            if deltas:
                op["effects"] = list(op.get("effects") or []) + razon(
                    deltas, f"{ev['title'][EN]} ({op['name'][EN]})", f"{ev['title'][ES]} ({op['name'][ES]})")

    # -- eventos ------------------------------------------------------------------------------
    eventos: list[dict] = []
    n_ev = 0

    def evento(title: dict, desc: dict, options: list[dict], arte: str,
               picture: str = "GFX_report_event_generic_factory") -> str:
        nonlocal n_ev
        n_ev += 1
        # una imagen compartida por tipo (arte/eventos_descripciones.yaml)
        eventos.append({"id": n_ev, "trigger": "effect", "picture": picture, "src": "user_request", "art": f"{NS}_{arte}",
                        "title": title, "desc": desc, "options": options})
        return f"{NS}.{n_ev}"

    pres_ev, sab_ev, golpe_ev = {}, {}, {}
    for c in corps:
        p = cfg["presion"][c]
        pres_ev[c] = evento(p["title"], {lang: p["desc"][lang] + (
            "\\n\\nGIVE IN: +15 mood. REFUSE: -10 mood." if lang == EN else
            "\\n\\nCEDER: +15 de humor. NEGARSE: -10 de humor.") for lang in (EN, ES)}, [
            {"name": p["ceder"], "ai_chance": 60,
             "effects": list(p.get("ceder_efectos") or []) + razon({c: 15}, f"we gave in ({p['title'][EN]})",
                                                                   f"cedimos ({p['title'][ES]})")},
            {"name": p["negar"], "ai_chance": 40,
             "effects": razon({c: -10}, f"we refused ({p['title'][EN]})", f"nos negamos ({p['title'][ES]})")}], "presion")
        sab_ev[c] = []
        for nivel, s in enumerate(cfg["sabotaje"][c], start=1):
            grado = {1: ("FIRST SABOTAGE (light)", "PRIMER SABOTAJE (leve)"), 2: ("SECOND SABOTAGE (strong)", "SEGUNDO SABOTAJE (fuerte)"),
                     3: ("THIRD SABOTAGE (terrible)", "TERCER SABOTAJE (terrible)")}[nivel]
            sab_ev[c].append(evento(s["title"], {
                EN: f"{grado[0]}. {s['desc'][EN]}\\n\\n{_nombre(cfg, c, EN)} is hostile (mood under 25): each sabotage is worse than the last, until its mood goes back over 50.",
                ES: f"{grado[1]}. {s['desc'][ES]}\\n\\n{_nombre(cfg, c, ES)} está hostil (humor bajo 25): cada sabotaje es peor que el anterior, hasta que su humor vuelva a pasar de 50."},
                [{"name": {EN: "We will remember this.", ES: "Esto no se olvida."}, "ai_chance": 100,
                  "effects": list(s.get("efectos") or []) + [{"effect": "set_variable", "var": "FCU_razon_nueva",
                                                              "value": _anotar_solo(razones, cfg, c, s)},
                                                             {"effect": "run", "value": "FCU_razon_anotar"}]}], "sabotaje"))
        nom_en, nom_es = _nombre(cfg, c, EN), _nombre(cfg, c, ES)
        golpe_ev[c] = evento(
            {EN: f"The Market Coup: {nom_en}", ES: f"El Golpe de Mercado: {nom_es}"},
            {EN: f"{nom_en} has sabotaged us three times and it is done waiting. Its board sends the Union a single page: "
                 f"either the Board does what {nom_en} says, or {nom_en} stops being part of the Union.\\n\\nGIVE IN: {nom_en} gets "
                 f"its way and its mood recovers, at a price. BREAK THE CONTRACT: we stand firm, and it will not forgive us.",
             ES: f"{nom_es} ya nos saboteó tres veces y se cansó de esperar. Su directorio le manda a la Unión una sola hoja: "
                 f"o el Directorio hace lo que dice {nom_es}, o {nom_es} deja de ser parte de la Unión.\\n\\nCEDER: {nom_es} se sale con "
                 f"la suya y su humor se recupera, a un precio. ROMPER EL CONTRATO: nos plantamos, y no nos lo va a perdonar."},
            [{"name": {EN: f"Give {nom_en} what it wants.", ES: f"Darle a {nom_es} lo que pide."}, "ai_chance": 50,
              "effects": [{"effect": "add_political_power", "value": -150}, {"effect": "add_stability", "value": -0.05},
                          {"effect": "set_variable", "var": f"FCU_sabotajes_{c}", "value": 0},
                          {"effect": "run", "value": "FCU_recalcular_directorio"}]
                         + razon({c: 40}, "we gave in to the Market Coup", "cedimos ante el Golpe de Mercado")},
             {"name": {EN: "Break the contract.", ES: "Romper el contrato."}, "ai_chance": 50,
              "effects": [{"effect": "add_stability", "value": -0.1},
                          {"effect": "flag", "value": f"FCU_golpe_roto_{c}"},
                          {"effect": "run", "value": "FCU_recalcular_directorio"}]
                         + razon({c: -10}, "we broke its contract", "le rompimos el contrato")}],
            "golpe", picture="GFX_report_event_generic_rally")
    raw.setdefault("events", {}).setdefault("namespaces", {})[NS] = {"country": "FCU", "events": eventos}

    # -- favores y bonos de Socia -------------------------------------------------------------
    cat_dir = next(cat for cat in dec["categories"] if cat["id"] == "FCU_directorio_category")
    for c in corps:
        cc = cfg["corporaciones"][c]
        f = cc["favor"]
        cat_dir.setdefault("decisions", []).append({
            "id": f"FCU_favor_{c}", "src": "user_request", "icon_prefer": ["generic_political_actions"],
            "name": f["name"],
            "desc": {lang: f["desc"][lang] + ("\\n\\nOnly while it is a Partner (mood 80+); costs 15 of its mood." if lang == EN
                                              else "\\n\\nSolo mientras es Socia (humor 80 o más); le cuesta 15 de humor.")
                     for lang in (EN, ES)},
            "cost": 0, "cooldown_days": 365,
            "visible": {"variable_at_least": {"var": humor(c), "value": 80}},
            "effects": list(f["effects"]) + razon({c: -15}, f"we used its favour", f"usamos su favor"),
            "ai": {"factor": 5}})

    # -- el pulso mensual ---------------------------------------------------------------------
    pulso: list[dict] = []
    for regla in cfg.get("situacion") or []:
        pulso.append({"effect": "if", "when": regla["cuando"],
                      "then": [{"effect": "add_variable", "var": humor(c), "value": v} for c, v in regla["humor"].items()]})
    for c in corps:
        h = humor(c)
        pulso += [
            # vuelve despacio hacia 50
            {"effect": "if", "when": {"variable_at_least": {"var": h, "value": 61}},
             "then": [{"effect": "add_variable", "var": h, "value": -1}]},
            {"effect": "if", "when": {"variable_below": {"var": h, "value": 40}},
             "then": [{"effect": "add_variable", "var": h, "value": 1}]},
            {"effect": "clamp", "var": h, "min": 0, "max": 100},
            # la escalera vuelve a cero cuando se le pasa
            {"effect": "if", "when": {"variable_at_least": {"var": h, "value": 50}},
             "then": [{"effect": "set_variable", "var": f"FCU_sabotajes_{c}", "value": 0}]},
            # Molesta: presiona
            {"effect": "if", "when": {"all": [{"variable_below": {"var": h, "value": 40}}, {"variable_at_least": {"var": h, "value": 25}},
                                              {"not_flag": f"FCU_presion_{c}"}, {"not_flag": "FCU_opa_consumada"}]},
             "then": [{"effect": "flag", "value": f"FCU_presion_{c}", "days": 180}, {"effect": "event", "id": pres_ev[c], "days": 2}]},
            # Hostil: sabotea, cada vez peor
            {"effect": "if", "when": {"all": [{"variable_below": {"var": h, "value": 25}}, {"not_flag": f"FCU_sabotaje_{c}"},
                                              {"not_flag": "FCU_opa_consumada"}]},
             "then": [
                 {"effect": "flag", "value": f"FCU_sabotaje_{c}", "days": 120},
                 {"effect": "add_variable", "var": f"FCU_sabotajes_{c}", "value": 1},
                 {"effect": "clamp", "var": f"FCU_sabotajes_{c}", "min": 0, "max": 3},
                 {"effect": "if", "when": {"variable_is": {"var": f"FCU_sabotajes_{c}", "value": 1}},
                  "then": [{"effect": "event", "id": sab_ev[c][0], "days": 2}]},
                 {"effect": "if", "when": {"variable_is": {"var": f"FCU_sabotajes_{c}", "value": 2}},
                  "then": [{"effect": "event", "id": sab_ev[c][1], "days": 2}]},
                 {"effect": "if", "when": {"variable_is": {"var": f"FCU_sabotajes_{c}", "value": 3}},
                  "then": [{"effect": "event", "id": sab_ev[c][2], "days": 2},
                           # el tercero trae el Golpe de Mercado
                           {"effect": "event", "id": golpe_ev[c], "days": 10}]}]},
        ]
    pulso.append({"effect": "run", "value": "FCU_cuatro_recalcular"})
    efectos.append({"id": "FCU_cuatro_pulso", "src": "user_request", "effects": pulso})
    efectos.append({"id": "FCU_cuatro_recalcular", "src": "user_request", "effects": recalcular(cfg, corps)})
    _espiritu(dec, cfg, corps)
    pulso_dir = next(e for e in efectos if e["id"] == "FCU_pulso_del_directorio")
    pulso_dir["effects"] = list(pulso_dir.get("effects") or []) + [{"effect": "run", "value": "FCU_cuatro_pulso"}]

    # -- el texto del Directorio (2026-12-01): humor, lo que rinde ahora, las monedas y las reglas -----
    lineas = {lang: "\\n".join(f"{_nombre(cfg, c, lang)} ({cfg['corporaciones'][c]['rubro'][lang]}): "
                                 f"[?{humor(c)}|0] [FCU_humor_palabra_{c}]" for c in corps) for lang in (EN, ES)}
    rinde = {lang: "\\n".join(f"{NOMBRE_MOD[k][0 if lang == EN else 1]}: [?{_ef(k)}_ver|1]{'' if k in ABSOLUTOS else '%'}"
                                for k in claves(cfg)) for lang in (EN, ES)}
    cat_dir["desc"] = {
        EN: cat_dir["desc"][EN] + "\\n\\nMOOD (0 to 100):\\n" + lineas[EN]
            + "\\n\\nTHE FOUR GIVE RIGHT NOW:\\n" + rinde[EN]
            + "\\n\\nDividends: [?FCU_dividendos|0] (each of the [?FCU_productoras_r|0] corporate headquarters adds 1 a month)."
              "\\nScandal: [?FCU_escandalo|0] / 100 (every contract adds it; it falls 2 a month. 50: Under Suspicion. 80: Crisis of Confidence)."
              "\\n\\nPartner (80+): its full bonus and one favour a year. Content (50+): half the bonus. Under 40: it pressures. Under 25:"
              " it sabotages, every time worse (light, strong, terrible), and the third time comes the Market Coup."
              "\\nAll four Content or better: Board Synergy. Two Hostile: Black Tuesday. Three Partners: the Bubble."
              "\\nMeridian a Partner with two Hostile rivals: the Hostile Takeover opens."
              "\\n\\nLATEST CHANGES:\\n[FCU_razon_txt_1]\\n[FCU_razon_txt_2]\\n[FCU_razon_txt_3]",
        ES: cat_dir["desc"][ES] + "\\n\\nHUMOR (de 0 a 100):\\n" + lineas[ES]
            + "\\n\\nLO QUE DAN LAS CUATRO AHORA:\\n" + rinde[ES]
            + "\\n\\nDividendos: [?FCU_dividendos|0] (cada una de las [?FCU_productoras_r|0] sedes corporativas suma 1 por mes)."
              "\\nEscándalo: [?FCU_escandalo|0] / 100 (lo suma cada contrato; baja 2 por mes. 50: Bajo Sospecha. 80: Crisis de Confianza)."
              "\\n\\nSocia (80 o más): su bono entero y un favor por año. Conforme (50 o más): la mitad del bono. Menos de 40: presiona."
              " Menos de 25: sabotea, cada vez peor (leve, fuerte, terrible), y a la tercera llega el Golpe de Mercado."
              "\\nLas cuatro Conformes o más: Sinergia del Directorio. Dos Hostiles: el Martes Negro. Tres Socias: la Burbuja."
              "\\nMeridian Socia con dos rivales Hostiles: se habilita la OPA Hostil."
              "\\n\\nÚLTIMOS CAMBIOS:\\n[FCU_razon_txt_1]\\n[FCU_razon_txt_2]\\n[FCU_razon_txt_3]",
    }
    raw["cuatro_razones"] = razones
    raw["cuatro_corps"] = corps


# -- los bonos por escalón (2026-12-01) ---------------------------------------------------------------------

SOCIA, CONFORME, HOSTIL = 80, 50, 25
ABSOLUTOS = {"political_power_gain"}
NOMBRE_MOD = {
    "stability_factor": ("Stability", "Estabilidad"), "war_support_factor": ("War support", "Apoyo a la guerra"),
    "consumer_goods_factor": ("Consumer goods", "Bienes de consumo"),
    "recruitable_population_factor": ("Recruitable population", "Población reclutable"),
    "industrial_capacity_factory": ("Military factory output", "Producción de fábricas militares"),
    "army_org_factor": ("Division organisation", "Organización de las divisiones"),
    "political_power_gain": ("Political power per day", "Poder político por día"),
    "production_speed_buildings_factor": ("Construction speed", "Velocidad de construcción"),
}


def claves(cfg: dict) -> list[str]:
    """Los modificadores de los bonos de Socia, en el orden de las corporaciones."""
    out: list[str] = []
    for c in cfg["corporaciones"].values():
        out += [k for k in c["socia"] if k not in out]
    return out


def _ef(k: str) -> str:
    return f"FCU_ef_{k}"


def _alguna(conds: list[dict], n: int) -> dict:
    """Al menos n de las condiciones."""
    from itertools import combinations
    return {"any": [{"all": list(grupo)} for grupo in combinations(conds, n)]}


def recalcular(cfg: dict, corps: list[str]) -> list[dict]:
    """FCU_cuatro_recalcular: Socia da el bono entero, Conforme la mitad; Sinergia, OPA, Martes Negro y Burbuja."""
    out: list[dict] = [{"effect": "clamp", "var": humor(c), "min": 0, "max": 100} for c in corps]
    out.append({"effect": "math", "ops": [["set", _ef(k), 0] for k in claves(cfg)]})
    for c in corps:
        socia = cfg["corporaciones"][c]["socia"]
        out.append({"effect": "if", "when": {"variable_at_least": {"var": humor(c), "value": SOCIA}},
                    "then": [{"effect": "math", "ops": [["add", _ef(k), v] for k, v in socia.items()]}],
                    "else": [{"effect": "if", "when": {"variable_at_least": {"var": humor(c), "value": CONFORME}},
                              "then": [{"effect": "math", "ops": [["add", _ef(k), round(v / 2, 4)] for k, v in socia.items()]}]}]})
    ver = []
    for k in claves(cfg):
        ver += [["set", f"{_ef(k)}_ver", _ef(k)]] + ([] if k in ABSOLUTOS else [["mul", f"{_ef(k)}_ver", 100]])
    out.append({"effect": "math", "ops": ver})
    out.append({"effect": "dynamic_modifier", "id": "FCU_mod_directorio"})
    contentas = [{"variable_at_least": {"var": humor(c), "value": CONFORME}} for c in corps]
    out.append({"effect": "if", "when": {"all": [{"not_flag": "FCU_opa_consumada"}] + contentas},
                "then": [{"effect": "if", "when": {"not_idea": "FCU_sinergia_del_directorio"},
                          "then": [{"effect": "add_ideas", "value": "FCU_sinergia_del_directorio"}]}],
                "else": [{"effect": "if", "when": {"idea": "FCU_sinergia_del_directorio"},
                          "then": [{"effect": "remove_idea", "value": "FCU_sinergia_del_directorio"}]}]})
    hostiles = {c: {"variable_below": {"var": humor(c), "value": HOSTIL}} for c in corps}
    rivales = [hostiles[c] for c in corps if c != "meridian"]
    out.append({"effect": "if", "when": {"all": [{"not_flag": "FCU_opa_habilitada"},
                                                 {"variable_at_least": {"var": humor("meridian"), "value": SOCIA}},
                                                 _alguna(rivales, 2)]},
                "then": [{"effect": "flag", "value": "FCU_opa_habilitada"}, {"effect": "event", "id": "meganations_fcu.2"}]})
    out.append({"effect": "if", "when": {"all": [{"not_flag": "FCU_crash_reciente"}, {"not_flag": "FCU_opa_consumada"},
                                                 _alguna(list(hostiles.values()), 2)]},
                "then": [{"effect": "flag", "value": "FCU_crash_reciente", "days": 730},
                         {"effect": "event", "id": "meganations_fcu.901", "days": 1}]})
    socias = [{"variable_at_least": {"var": humor(c), "value": SOCIA}} for c in corps]
    out.append({"effect": "if", "when": {"all": [{"not_flag": "FCU_burbuja_reciente"}, _alguna(socias, 3)]},
                "then": [{"effect": "flag", "value": "FCU_burbuja_reciente", "days": 730},
                         {"effect": "event", "id": "meganations_fcu.902", "days": 1}]})
    return out


def _espiritu(dec: dict, cfg: dict, corps: list[str]) -> None:
    """El espíritu «El Directorio»: un modificador por bono, con su valor en una variable."""
    dm = next(d for d in dec["dynamic_modifiers"] if d["id"] == "FCU_mod_directorio")
    dm["modifiers"] = {k: _ef(k) for k in claves(cfg)}
    partes = {lang: "; ".join(f"{_nombre(cfg, c, lang)}: " + ", ".join(
        f"{NOMBRE_MOD[k][0 if lang == EN else 1]} {v:+g}{'' if k in ABSOLUTOS else ''}" if k in ABSOLUTOS else
        f"{NOMBRE_MOD[k][0 if lang == EN else 1]} {v * 100:+g}%" for k, v in cfg["corporaciones"][c]["socia"].items())
        for c in corps) for lang in (EN, ES)}
    dm["desc"] = {EN: "What the Four give: the full bonus while a Partner (mood 80+), half while Content (50+). " + partes[EN] + ".",
                  ES: "Lo que dan las Cuatro: el bono entero mientras es Socia (humor 80 o más), la mitad mientras está Conforme "
                      "(50 o más). " + partes[ES] + "."}


def _anotar_solo(razones: list, cfg: dict, corp: str, s: dict) -> int:
    """Un renglón del registro sin cambio de humor (los sabotajes)."""
    code = len(razones) + 1
    razones.append((code, f"{_nombre(cfg, corp, EN)}: {s['title'][EN]} (sabotage)",
                    f"{_nombre(cfg, corp, ES)}: {s['title'][ES]} (sabotaje)"))
    return code
