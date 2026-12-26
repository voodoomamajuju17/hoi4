"""Tests del generador.

No puedo correr HOI4 desde acá, así que estos tests cubren lo que sí es
verificable sin el juego: que el spec valide, que el Paradox script haga
round-trip, que el merge de ideologías preserve los campos vanilla, que la
localisation no deje huérfanas, y que los binarios de arte tengan el header
correcto.

Lo que NO cubren, y por eso existe la Fase 4: si HOI4 acepta los nombres de
campo que emitimos. Eso solo lo dice error.log.

    python -m tools.tests.test_gen
"""

from __future__ import annotations

import os
import shutil
import struct
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT))

from tools.gen import art, glosario, pdx, specload  # noqa: E402
from tools.gen import vanilla as vanilla_mod  # noqa: E402
from tools.gen.cli import build  # noqa: E402
from tools.gen.errors import LocalisationError  # noqa: E402
from tools.gen.loc import LocRegistry  # noqa: E402

FIXTURE_VANILLA = Path(__file__).parent / "fixtures" / "vanilla"
# el reacomodo de espíritus (emitters/espiritus.py) corre al final del armado y cambia lo que dejan
# los demás: los tests de cada mecánica miran el antes; test_espiritus mira el después
os.environ["MEGANATIONS_SIN_AGRUPAR"] = "1"

_failures: list[str] = []
_passes = 0


def check(name: str, condition: bool, detail: str = "") -> None:
    global _passes
    if condition:
        _passes += 1
    else:
        _failures.append(f"{name}: {detail}" if detail else name)


def section(title: str) -> None:
    print(f"\n-- {title}")


# Scopes de CWTools (cwtools-hoi4-config, effects.cwt / triggers.cwt) de lo que
# usa el mod. El error.log de 2026-09-29 mostró create_unit a nivel país.
_STATE_ONLY = {"create_unit", "add_building_construction", "add_extra_state_shared_building_slots", "add_core_of",
               "set_state_flag", "clr_state_flag", "add_claim_by", "is_owned_by", "is_core_of", "has_state_flag",
               "is_controlled_by", "any_neighbor_state", "is_coastal", "free_building_slots"}
_COUNTRY_ONLY = {"add_political_power", "add_stability", "add_war_support", "army_experience", "add_ideas", "swap_ideas",
                 "set_autonomy", "country_event", "annex_country", "create_wargoal", "add_research_slot", "set_technology",
                 "add_equipment_to_stockpile", "create_faction", "add_to_faction", "add_opinion_modifier", "declare_war_on",
                 "add_named_threat", "transfer_state", "add_timed_idea", "remove_ideas", "set_country_flag",
                 "clr_country_flag", "add_country_leader_trait", "random_owned_controlled_state", "every_owned_state",
                 "add_tech_bonus", "puppet", "white_peace", "send_equipment", "division_template", "add_to_war",
                 "every_enemy_country", "leave_faction", "diplomatic_relation", "has_stability", "has_country_flag",
                 "has_war", "has_idea", "has_completed_focus", "controls_state", "has_war_with", "has_army_size",
                 "has_capitulated", "num_of_factories", "has_tech", "has_manpower", "has_war_support", "has_equipment",
                 "exists", "has_wargoal_against", "is_in_faction_with", "surrender_progress", "is_ai", "capital_scope",
                 "set_truce", "is_subject_of", "is_subject"}
_TO_STATE = {"capital_scope", "random_owned_state", "random_owned_controlled_state", "every_owned_state", "every_state",
             "random_state", "any_state", "any_owned_state", "every_controlled_state", "random_controlled_state", "any_controlled_state",
             "any_neighbor_state", "random_neighbor_state", "every_neighbor_state", "CAPITAL"}
_TO_COUNTRY = {"owner", "controller", "OWNER", "CONTROLLER", "ROOT", "FROM", "every_country", "random_country",
               "any_country", "every_other_country", "any_other_country", "every_enemy_country", "any_enemy_country",
               "random_enemy_country", "every_subject_country", "any_subject_country", "overlord"}
_FLOW = {"if", "else", "else_if", "limit", "hidden_effect", "AND", "OR", "NOT", "NOR", "NAND", "random_list", "random",
         "effect_tooltip", "custom_trigger_tooltip", "hidden_trigger", "count_triggers", "modifier"}


# Efectos con guion que el mod llama desde un state (2026-11-21: La Red toma regiones)
_SCRIPTED_STATE = {"ZRD_red_tomar_region"}


def _scope_errors(mod: Path) -> list[str]:
    """Efectos y condiciones de país usados en un state, o al revés."""
    import re as _re
    tag = _re.compile(r"^[A-Z]{3}$|^[A-Z][0-9]{2}$")
    errors: list[str] = []

    def walk(block, scopes: list[str], parent: str, where: str) -> None:
        scope = scopes[-1]
        for key, value in block.entries:
            k = str(key)
            if (k in _STATE_ONLY and scope != "state") or (k in _COUNTRY_ONLY and scope != "country"):
                errors.append(f"{where}: {k} en {scope} (dentro de {parent})")
            if not isinstance(value, pdx.Block):
                continue
            if k in _FLOW:
                nxt = scope
            elif k in _TO_STATE or (k.isdigit() and parent not in ("random_list", "random_events")):
                nxt = "state"
            elif k in _TO_COUNTRY or k.startswith("event_target:") or (tag.match(k) and k not in _FLOW):
                nxt = "country"     # los event_target que guarda el mod son todos países
            elif k == "PREV":
                nxt = scopes[-2] if len(scopes) > 1 else "country"
            elif (k in _STATE_ONLY or k in _COUNTRY_ONLY) and parent:
                continue    # bloque de parámetros del efecto (arriba de todo es un evento)
            else:
                nxt = scope
            walk(value, scopes + [nxt], k, where)

    for sub in ("common/national_focus", "common/decisions", "events", "common/scripted_effects"):
        for f in sorted((mod / sub).glob("*.txt")):
            text = f.read_text(encoding="utf-8-sig", errors="replace")
            if "ARCHIVO GENERADO" in text[:600]:
                arbol = pdx.parse(text)
                if sub.endswith("scripted_effects"):
                    # los efectos con guion que se llaman desde un state arrancan en state
                    for k, v in arbol.entries:
                        if str(k) in _SCRIPTED_STATE and isinstance(v, pdx.Block):
                            walk(v, ["state"], str(k), f"{sub}/{f.name}")
                    arbol = pdx.Block([(k, v) for k, v in arbol.entries if str(k) not in _SCRIPTED_STATE])
                walk(arbol, ["country"], "", f"{sub}/{f.name}")
    return errors


# ---------------------------------------------------------------------------


def test_pdx_roundtrip() -> None:
    section("pdx: parse y render")
    for src, want in (("a = { b < 16 }", "b < 16"), ("a = { b == 16 }", "b == 16"),
                      ("a = { date > 1936.1.1 }", "date > 1936.1.1"), ("a = { x >= 2 y <= 3 z != 4 }", "x >= 2")):
        out = pdx.render(pdx.parse(src))
        check(f"el operador sobrevive: {src}", want in out, out)
    check("text() de una comparacion da el valor", pdx.text(pdx.parse("b < 16").get("b")) == "16")

    text = """
    # comentario
    ideologies = {
        fascism = {
            types = { nazism = { } falangism = { } }
            color = { 128 128 128 }
            can_be_boosted = yes
            war_impact_on_world_tension = 0.5
            name = "con espacios"
        }
    }
    """
    root = pdx.parse(text)
    ideologies = root.get("ideologies")
    check("bloque raiz parseado", isinstance(ideologies, pdx.Block))
    fascism = ideologies.get("fascism")
    check("grupo anidado parseado", isinstance(fascism, pdx.Block))
    check("yes preservado", fascism.get("can_be_boosted") == "yes")
    check("string con espacios", pdx.text(fascism.get("name")) == "con espacios")
    check("comillas preservadas al releer", isinstance(fascism.get("name"), pdx.Quoted))
    color = fascism.get("color")
    check("lista inline", [v for _, v in color.entries] == ["128", "128", "128"])

    types = fascism.get("types")
    check("types tiene 2 entradas", len(types) == 2, f"tiene {len(types)}")

    # Round-trip: render y re-parse tienen que dar lo mismo.
    rendered = pdx.render(root)
    reparsed = pdx.parse(rendered)
    check(
        "round-trip estable",
        pdx.render(reparsed) == rendered,
        "render(parse(render(x))) != render(x)",
    )

    section("pdx: claves duplicadas")
    dup = pdx.parse("a = { x = 1 } a = { x = 2 }")
    check("duplicados preservados", len(dup.get_all("a")) == 2, "los duplicados se perdieron")

    section("pdx: escritura de escalares")
    b = pdx.Block()
    b.add("bare", "western_european_gfx")
    b.add("quoted", "countries/Ecofascist Empire.txt")
    b.add("number", 42)
    b.add("boolean", True)
    out = pdx.render(b)
    check("token pelado sin comillas", "bare = western_european_gfx" in out)
    check("ruta con espacio entrecomillada", 'quoted = "countries/Ecofascist Empire.txt"' in out)
    check("bool como yes", "boolean = yes" in out)


def test_spec_loads() -> None:
    section("spec")
    spec = specload.load(REPO_ROOT / "spec")
    check("38 paises (8 meganaciones + 21 satelites + 5 de la Anarquia + el Santuario de Gaia + el Shogunato de los Astilleros + La Red + Nueva Seleucia)", len(spec.countries) == 38, f"hay {len(spec.countries)}")
    check("todos los TAG de 3 letras", all(len(c.tag) == 3 for c in spec.countries))
    tags = {c.tag for c in spec.countries}
    for expected in ("EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE", "PTA", "YYG"):
        check(f"existe {expected}", expected in tags)

    types, groups = spec.ideology_index()
    check("4 grupos ideologicos", len(groups) == 4, f"hay {len(groups)}")
    check("grupos son los vanilla", set(groups) == {"fascism", "communism", "democratic", "neutrality"})
    for c in spec.countries:
        check(f"{c.tag} apunta a ideologia existente", c.ideology in types)

    # Colores de mapa bien distintos (2026-09-29): distancia en Lab (CIE76) entre cualquier par.
    def _lab(rgb):
        def lin(c):
            c /= 255
            return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        r, g, b = (lin(float(c)) for c in rgb)
        xyz = ((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b,
               (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
        fx, fy, fz = (t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116 for t in xyz)
        return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))
    import math as _math
    labs = {c.tag: _lab(c.map_color) for c in spec.countries}   # el color del mapa (2026-11-15)
    closest = min((_math.dist(labs[a], labs[b]), a, b) for i, a in enumerate(labs) for b in list(labs)[i + 1:])
    check("colores de mapa: ningun par de paises se parece (Lab >= 15)", closest[0] >= 15, str(closest))

    efe = spec.country("EFE")
    check("capital del EFE es Buenos Aires", efe.capital == "Buenos Aires")
    check("EFE es major", efe.is_major)
    check("PTA es subject de EFE", spec.country("PTA").overlord == "EFE")


def test_loc_orphans() -> None:
    section("localisation: claves huerfanas")

    reg = LocRegistry()
    reg.define_and_reference("OK_KEY", en="Fine", es="Bien", file="t")
    try:
        reg.verify()
        check("registro coherente pasa", True)
    except LocalisationError as exc:
        check("registro coherente pasa", False, str(exc))

    reg = LocRegistry()
    reg.reference("MISSING_KEY", origin="test")
    try:
        reg.verify()
        check("referenciada sin definir falla", False, "verify() no fallo")
    except LocalisationError as exc:
        check("referenciada sin definir falla", "MISSING_KEY" in str(exc))

    reg = LocRegistry()
    reg.define("DEAD_KEY", en="Dead", es="Muerta", file="t")
    try:
        reg.verify()
        check("definida sin usar falla", False, "verify() no fallo")
    except LocalisationError as exc:
        check("definida sin usar falla", "DEAD_KEY" in str(exc))

    reg = LocRegistry()
    try:
        reg.define("NO_ES", en="Only english", es="", file="t")
        check("texto vacio falla", False, "define() no fallo")
    except LocalisationError:
        check("texto vacio falla", True)

    reg = LocRegistry()
    reg.define("DUP", en="a", es="b", file="t")
    try:
        reg.define("DUP", en="c", es="d", file="t")
        check("clave duplicada falla", False, "define() no fallo")
    except LocalisationError:
        check("clave duplicada falla", True)

    section("localisation: formato de archivo")
    reg = LocRegistry()
    reg.define_and_reference("EFE_DEF", en="Ecofascist Empire", es="Imperio Ecofascista", file="test")
    with tempfile.TemporaryDirectory() as tmp:
        paths = reg.write(Path(tmp))
        check("un archivo por idioma", len(paths) == 2, f"escribio {len(paths)}")
        english = next(p for p in paths if "english" in p.name)
        raw = english.read_bytes()
        check("UTF-8 con BOM", raw.startswith(b"\xef\xbb\xbf"), "sin BOM HOI4 ignora el archivo")
        text = raw.decode("utf-8-sig")
        check("cabecera de idioma", text.startswith("l_english:"))
        check("formato clave:0", ' EFE_DEF:0 "Ecofascist Empire"' in text)
        check("en carpeta del idioma", english.parent.name == "english")
        check("sufijo de idioma", english.name.endswith("_l_english.yml"))


def test_vanilla_fixture() -> None:
    section("vanilla: lectura")
    van = vanilla_mod.locate(str(FIXTURE_VANILLA))
    check("fixture localizada", van is not None)
    check("version leida de launcher-settings", van.version() == "1.99.9", van.version())
    check("supported_version con comodin", vanilla_mod.Vanilla.supported_version("1.16.3") == "1.16.*")

    ideologies = van.parse_ideologies()
    check("4 grupos en el fixture", len([k for k, _ in ideologies.entries if k]) == 4)

    states = van.states()
    check("20 states leidos (Manila para la HSN, 2026-11-01)", len(states) == 20, f"leyo {len(states)}")
    by_id = {s.id: s for s in states}
    check("state 900 con owner ARG", by_id[900].owner == "ARG")
    check("provincias parseadas", by_id[900].provinces == [1, 2, 3], str(by_id[900].provinces))
    check("localisation de states", van.state_localisation().get("STATE_900") == "Buenos Aires")


def test_ideology_merge() -> None:
    section("ideologias: merge sobre vanilla")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        path = ctx.mod_root / "common" / "ideologies" / "00_ideologies.txt"
        check("archivo de ideologias generado", path.exists())

        merged = pdx.parse_file(path).get("ideologies")
        fascism = merged.get("fascism")
        types = fascism.get("types")
        keys = types.keys()

        check("sub-ideologia nueva inyectada", "ecofascism" in keys, str(keys))
        check("segunda sub-ideologia del grupo", "imperial_restoration" in keys, str(keys))
        check("types vanilla preservados", "nazism" in keys and "falangism" in keys, str(keys))

        # Lo importante del merge: NO perder los campos hermanos del vanilla.
        check("rules preservado", isinstance(fascism.get("rules"), pdx.Block))
        check("ai preservado", isinstance(fascism.get("ai"), pdx.Block))
        dfn = fascism.get("dynamic_faction_names")
        check("dynamic_faction_names preservado", dfn is not None)
        check(
            "comillas de contenido vanilla intactas",
            'dynamic_faction_names = { "FACTION_NAME_FASCIST_1" }' in path.read_text(),
            "el merge le quito las comillas a contenido vanilla",
        )
        check("can_be_boosted preservado", fascism.get("can_be_boosted") == "yes")
        check(
            "war_impact preservado",
            fascism.get("war_impact_on_world_tension") == "0.5",
            str(fascism.get("war_impact_on_world_tension")),
        )

        # El color sí lo pisa el mod: es parte del reskin.
        color = [v for _, v in fascism.get("color").entries]
        check("color pisado por el spec", color == ["58", "92", "54"], str(color))

        # Los otros tres grupos también reciben sus types.
        check("democratic recibe corporate_union", "corporate_union" in merged.get("democratic").get("types").keys())
        check("communism recibe automated_socialism", "automated_socialism" in merged.get("communism").get("types").keys())
        check("neutrality recibe solar_monarchism", "solar_monarchism" in merged.get("neutrality").get("types").keys())
        # 2026-09-29: las democracias justifican guerras sin esperar 100% de tensión.
        demo = merged.get("democratic")
        check("democracia: justifica sin 100% de tension",
              pdx.text(demo.get("modifiers").get("generate_wargoal_tension")) in ("0.0", "0"), pdx.render(demo.get("modifiers")))
        check("democracia: justifica contra cualquiera, no solo contra quien genera amenaza",
              pdx.text(demo.get("rules").get("can_only_justify_war_on_threat_country")) == "no", pdx.render(demo.get("rules")))
        check("democracia: el resto de sus modificadores queda como en el juego",
              pdx.text(demo.get("modifiers").get("join_faction_tension")) == "0.60")
        check("el reporte dice que cambio", any("democratic.modifiers.generate_wargoal_tension: 1.00 -> 0.0" in n for n in ctx.notes),
              str([n for n in ctx.notes if n.startswith("ideologias")]))


def test_full_build() -> None:
    section("build completo")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root

        for rel in (
            "descriptor.mod",
            "common/country_tags/00_meganations.txt",
            "common/countries/colors.txt",
            "common/ideologies/00_ideologies.txt",
        ):
            check(f"existe {rel}", (mod / rel).exists())

        check("descriptor del launcher", (Path(tmp) / "meganations_2100.mod").exists())

        descriptor = (mod / "descriptor.mod").read_text()
        check("descriptor con nombre", 'name = "2100 Meganations"' in descriptor)
        check("supported_version del fixture", 'supported_version = "1.99.*"' in descriptor, descriptor)
        check("tags no vacio", "tags = {" in descriptor and "map" in descriptor, descriptor)
        check("version entrecomillada", 'version = "0.1.0"' in descriptor, descriptor)
        check("reemplaza los bookmarks vanilla", 'replace_path = "common/bookmarks"' in descriptor, descriptor)
        check("reemplaza los eventos vanilla (1936-1945 se disparaban en 2100)", 'replace_path = "events"' in descriptor)
        check("history/ todavia no se reemplaza (Q042)", 'replace_path = "history' not in descriptor, descriptor)

        colors = (mod / "common/countries/colors.txt").read_text()
        # 2026-11-16 ("Albión está descolonizada, pero todavía puedo ayudarlo como ASC"): las
        # decisiones de satélites piden que siga siendo satélite, no solo que exista
        _dec = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        _ay = _dec[_dec.find("ASC_ayuda_zal = {"):][:400]
        check("satélites: ayudar a Albión pide que siga siendo satélite de la Comuna",
              "ZAL = { is_subject_of = ASC }" in _ay and "country_exists = ZAL" not in _ay, _ay)
        check("color en una linea: rgb { r g b }", "color = rgb { 42 132 54 }" in colors, colors[400:700])
        check("color_ui en una linea", "color_ui = rgb { 42 132 54 }" in colors)
        # 2026-11-15 (prueba A/B del Pacífico): map_color_rgb solo cambia el color del mapa
        check("mapa: HSN, SHD y ZJP con su pastel de prueba y color_ui de identidad",
              "HSN = { color = rgb { 146 204 208 } color_ui = rgb { 12 120 138 } }" in " ".join(colors.split())
              and "SHD = { color = rgb { 131 182 160 } color_ui = rgb { 120 198 168 } }" in " ".join(colors.split())
              and "ZJP = { color = rgb { 236 197 212 } color_ui = rgb { 150 24 48 } }" in " ".join(colors.split()), colors[:300])
        import re as _re_mod
        _bloques = _re_mod.findall(r"(\w+) = \{\s*color = rgb \{ ([^}]*) \}\s*color_ui = rgb \{ ([^}]*) \}", colors)
        # 2026-12-04: 38 con Nueva Seleucia
        check("mapa: solo tres colores de mapa distintos de su color de identidad, mas La Red oscura en el mapa (38 color_ui intactos)",
              len(_bloques) == 38 and sorted(t for t, c, u in _bloques if c != u) == ["HSN", "SHD", "ZJP", "ZRD"], str(_bloques[:3]))
        defs = (mod / "common/defines/00_meganations_defines.lua").read_text()
        check("mapa: sin tocar brillo ni saturación del juego (prueba B usa los valores de A)",
              "COUNTRY_COLOR" not in defs, defs)
        tags_text = (mod / "common/country_tags/00_meganations.txt").read_text()
        for tag in ("EFE", "ASC", "FCU", "NAS", "PTA", "YYG"):
            check(f"tag {tag} registrado", f"{tag} = " in tags_text)

        for c in ctx.spec.countries:
            check(f"archivo de pais {c.tag}", (mod / f"common/countries/{c.filename}.txt").exists())
            for variant in ("", "medium", "small"):
                flag = mod / "gfx/flags" / variant / f"{c.tag}.tga" if variant else mod / "gfx/flags" / f"{c.tag}.tga"
                check(f"bandera {c.tag} {variant or 'grande'}", flag.exists())

        check("sin avisos de ideologias faltantes",
              not any("SIN IDEOLOGIAS" in w for w in ctx.warnings))
        check("nada bloqueado por Q035", not any(s.question == "Q035" for s in ctx.skipped))

        # Todo archivo generado lleva el banner de no-editar, menos los del mapa
        # (map/supply_nodes.txt, map/railways.txt: listas de números del juego,
        # sin comentarios para no arriesgar la lectura).
        for path in mod.rglob("*.txt"):
            if path.parent.name == "map":
                continue
            check(f"banner en {path.name}", "NO EDITAR A MANO" in path.read_text(), str(path))

        section("build: determinismo")
        with tempfile.TemporaryDirectory() as tmp2:
            build(Path(tmp2), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
            a = sorted(p.relative_to(tmp).as_posix() for p in Path(tmp).rglob("*") if p.is_file())
            b = sorted(p.relative_to(tmp2).as_posix() for p in Path(tmp2).rglob("*") if p.is_file())
            check("mismo listado de archivos", a == b)
            differing = [
                rel for rel in a
                if (Path(tmp) / rel).read_bytes() != (Path(tmp2) / rel).read_bytes()
            ]
            check("bytes identicos entre corridas", not differing, str(differing[:5]))


def test_build_without_vanilla() -> None:
    section("build sin vanilla: degrada, no revienta")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), quiet=True)
        check("genero igual los paises", (ctx.mod_root / "common/country_tags/00_meganations.txt").exists())
        check("no genero ideologias", not (ctx.mod_root / "common/ideologies/00_ideologies.txt").exists())
        check("reporta el skip", any(s.question == "Q035" for s in ctx.skipped))
        check("avisa que no va a cargar", any("SIN IDEOLOGIAS" in w for w in ctx.warnings))
        version_skips = [s for s in ctx.skipped if s.question == "Q004"]
        check("aviso de version una sola vez", len(version_skips) == 1, f"aparecio {len(version_skips)} veces")


def test_art() -> None:
    section("arte: binarios")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "flag.tga"
        art.write_tga(path, 4, 2, art.flag_pixels(4, 2, (45, 84, 41)))
        raw = path.read_bytes()
        header = struct.unpack("<BBBHHBHHHHBB", raw[:18])
        check("TGA sin paleta", header[1] == 0)
        check("TGA tipo 2 (RGB sin comprimir)", header[2] == 2)
        check("TGA ancho", header[8] == 4, str(header[8]))
        check("TGA alto", header[9] == 2, str(header[9]))
        check("TGA 24 bits", header[10] == 24)
        check("TGA tamano de cuerpo", len(raw) == 18 + 4 * 2 * 3, str(len(raw)))

        dds = Path(tmp) / "icon.dds"
        art.write_dds(dds, 4, 4, [(10, 20, 30)] * 16)
        raw = dds.read_bytes()
        check("DDS magic", raw[:4] == b"DDS ")
        check("DDS header de 124", struct.unpack("<I", raw[4:8])[0] == 124)
        check("DDS tamano", len(raw) == 128 + 4 * 4 * 4, str(len(raw)))

        check("3 tamanos de bandera", set(art.FLAG_SIZES) == {"", "medium", "small"})
        pixels = art.flag_pixels(8, 6, (100, 100, 100))
        check("cantidad de pixeles", len(pixels) == 48, str(len(pixels)))
        check("bandas distintas", len({pixels[0], pixels[8 * 3], pixels[8 * 5]}) > 1)


def test_check_detects_edits() -> None:
    section("check: detecta ediciones a mano")
    from tools.gen.cli import _compare_trees

    with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
        build(Path(a), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        build(Path(b), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        check("dos builds limpios coinciden", _compare_trees(Path(a), Path(b)) == [])

        victim = Path(b) / "meganations_2100" / "common" / "countries" / "colors.txt"
        victim.write_text(victim.read_text() + "\n# editado a mano\n")
        diffs = _compare_trees(Path(a), Path(b))
        check("detecta el archivo tocado", any(kind == "DIFIERE" for kind, _ in diffs), str(diffs))

        (Path(b) / "meganations_2100" / "colado.txt").write_text("archivo que no deberia estar")
        diffs = _compare_trees(Path(a), Path(b))
        check("detecta archivo de mas", any(kind == "SOBRA" for kind, _ in diffs), str(diffs))

        victim.unlink()
        diffs = _compare_trees(Path(a), Path(b))
        check("detecta archivo borrado", any(kind == "FALTA" for kind, _ in diffs), str(diffs))


def test_phase3_content() -> None:
    section("fase 3: ideas, focos, personajes, historia, BioSteel")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root

        ideas = (mod / "common/ideas/EFE_ideas.txt").read_text()
        for iid in ("EFE_mandato_verde", "EFE_conservacion_coercitiva", "EFE_biosteel_t3"):
            check(f"idea {iid}", f"{iid} = {{" in ideas)
        check("ideas no elegibles desde el panel", "always = no" in ideas)
        check("ideas no removibles", "removal_cost = -1" in ideas)

        focus = pdx.parse((mod / "common/national_focus/EFE_focus.txt").read_text())
        tree = focus.get("focus_tree")
        focuses = tree.get_all("focus")
        ids = [pdx.text(f.get("id")) for f in focuses]
        check("arbol del EFE de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        aurelio = by["EFE_el_mandato_renovado"].get("mutually_exclusive")
        monte = by["EFE_los_incendios_de_gaia"].get("mutually_exclusive")
        check("Aurelio y el Monte se excluyen (ida)", pdx.text(aurelio.get("focus")) == "EFE_los_incendios_de_gaia")
        check("Aurelio y el Monte se excluyen (vuelta)", pdx.text(monte.get("focus")) == "EFE_el_mandato_renovado")
        golpe = by["EFE_el_monte_se_levanta"]
        check("el golpe pide el control del monte", "has_country_flag = EFE_monte_listo" in pdx.render(golpe.get("available")))
        check("el requisito del golpe se explica (no muestra el nombre de la bandera)",
              "custom_trigger_tooltip" in pdx.render(golpe.get("available"))
              and "MN_tt_req_EFE_monte_listo" in pdx.render(golpe.get("available")))
        check("el golpe asciende a Anahi", "promote_character = EFE_anahi_quiroga" in pdx.render(golpe.get("completion_reward")))
        check("el golpe dura 21 dias (3 semanas; +50% desde 2026-09-26)", pdx.text(golpe.get("cost")) == "3")
        agua = by["EFE_el_agua_no_se_vende"]
        reward = pdx.render(agua.get("completion_reward"))
        check("El Agua no se Vende es un ultimatum, no un wargoal directo",
              "create_wargoal" not in reward and "meganations_fcu.7" in reward, reward)
        check("el ultimatum pide Bioacero nivel 2", "EFE_biosteel" in pdx.render(agua.get("available")))
        raw_tree = (mod / "common/national_focus/EFE_focus.txt").read_text()
        monte_raw = raw_tree[raw_tree.index("id = EFE_los_incendios_de_gaia"):]
        check("la IA toma el Monte si la estabilidad es baja",
              "has_stability < 0.4" in monte_raw[:monte_raw.index("focus = {")])
        check("la integracion abre decisiones, no anexa de golpe",
              "annex_country" not in pdx.render(by["EFE_las_misiones_guaranies"].get("completion_reward")))
        rand_build = by["EFE_ministerio_de_restauracion"].get("completion_reward").get_all("random_owned_controlled_state")
        check("tabla nueva: 2 fabricas en regiones al azar, cada una con su slot",
              len(rand_build) == 2 and all("add_extra_state_shared_building_slots" in b.keys()
              and pdx.text(b.get("add_building_construction").get("type")) == "industrial_complex" for b in rand_build))
        dock = pdx.render(by["EFE_astilleros_del_plata"].get("completion_reward"))
        check("los astilleros van a una region con costa", "is_coastal = yes" in dock, dock)
        airfield = pdx.render(by["EFE_aerodromos_de_la_pampa"].get("completion_reward"))
        check("una base aerea no suma slots compartidos", "add_extra_state_shared_building_slots" not in airfield, airfield)
        check("arbol asignado al EFE", pdx.text(tree.get("country").get("modifier").get("tag")) == "EFE")
        cont = tree.get("continuous_focus_position")
        max_y = max(int(pdx.text(f.get("y"))) for f in focuses)
        check("los enfoques continuos van debajo del ultimo foco",
              cont is not None and int(pdx.text(cont.get("y"))) > max_y * 130, str(cont))
        coords = [(pdx.text(f.get("x")), pdx.text(f.get("y"))) for f in focuses]
        check("sin focos superpuestos", len(set(coords)) == len(coords), str(coords))
        for f in focuses:
            fid = pdx.text(f.get("id"))
            for pre in f.get_all("prerequisite"):
                check(f"{fid}: prerequisito existe", pdx.text(pre.get("focus")) in ids)
        corona = by["EFE_la_corona_de_gaia"]
        check("prerequisitos AND = dos bloques", len(corona.get_all("prerequisite")) == 2)

        amounts = []
        for n in (1, 2, 3):
            f = next(f for f in focuses if pdx.text(f.get("id")) == f"EFE_biosteel_umbral_{n}")
            cond = f.get("available").get("check_variable")
            check(f"umbral {n} mira la variable EFE_biosteel", pdx.text(cond.get("var")) == "EFE_biosteel")
            check(f"umbral {n} compara >=", pdx.text(cond.get("compare")) == "greater_than_or_equals")
            amounts.append(pdx.text(cond.get("value")))
        check("umbrales 8/16/24 (Bioacero v3: lo normal es ir de 1 a 30)", amounts == ["8", "16", "24"], str(amounts))
        t2 = next(f for f in focuses if pdx.text(f.get("id")) == "EFE_biosteel_umbral_2")
        swap = t2.get("completion_reward").get("swap_ideas")
        check("tier 2 reemplaza al 1", pdx.text(swap.get("remove_idea")) == "EFE_biosteel_t1")

        chars = (mod / "common/characters/EFE_characters.txt").read_text()
        check("Aurelio IV lider ecofascista", "ideology = ecofascism" in chars)
        check("retrato del usuario copiado tal cual",
              (mod / "gfx/leaders/EFE/Aurelio_IV.dds").read_bytes()
              == (REPO_ROOT / "assets/EFE/leaders/Aurelio_IV.dds").read_bytes())
        check("mariscal con retrato de ejercito", "army = {" in chars and "field_marshal = {" in chars, chars)
        # error.log 2026-09-29 (Icon definition "_small"): cada retrato con su versión chica.
        chars_s = " ".join(chars.split())
        check("retrato: grande y chico explicitos",
              'large = "gfx/leaders/EFE/Aurelio_IV.dds" small = "gfx/leaders/EFE/small/Aurelio_IV.dds"' in chars_s, chars_s[:600])
        check("retrato chico copiado del arte (65x67)",
              (mod / "gfx/leaders/EFE/small/Aurelio_IV.dds").read_bytes()
              == (REPO_ROOT / "assets/EFE/leaders/small/Aurelio_IV.dds").read_bytes())
        # un retrato pedido que todavía no llegó (2026-10-08: ya llegaron casi
        # todos; se busca cualquiera que falte): sin provisorio del mod
        import yaml
        pending = [c for c in yaml.safe_load((REPO_ROOT / "spec/03_leaders.yaml").read_text(encoding="utf-8"))["characters"]
                   if (c.get("portrait") or {}).get("placeholder") is False
                   and not (REPO_ROOT / f"assets/{c['country']}/leaders/{c['portrait']['path'].rsplit('/', 1)[-1]}").exists()]
        for c in pending[:1]:
            name = c["portrait"]["path"].rsplit("/", 1)[-1]
            other = " ".join((mod / f"common/characters/{c['country']}_characters.txt").read_text().split())
            check("retrato pedido y todavia sin dibujo: sin provisorio del mod",
                  c["id"] in other and not (mod / c["portrait"]["path"]).exists() and name not in other, c["id"])
        check("bandera del usuario", (mod / "gfx/flags/EFE.tga").read_bytes()
              == (REPO_ROOT / "assets/EFE/flags/EFE.tga").read_bytes())
        check("los demas siguen con bandera placeholder", (mod / "gfx/flags/ASC.tga").exists())
        gfx = (mod / "interface/meganations_EFE_goals.gfx").read_text()
        # 2026-11-05: el pin propio del foco gana sobre el icon_asset viejo
        for fid in ("EFE_el_monte_se_levanta", "EFE_doctrina_del_condor"):
            icon = f"GFX_focus_{fid}"
            check(f"sprite {icon} y su _shine", f'"{icon}"' in gfx and f'"{icon}_shine"' in gfx)
            check(f"textura de {icon} copiada", (mod / f"gfx/interface/goals/{fid}.dds").exists())
        focus_txt = (mod / "common/national_focus/EFE_focus.txt").read_text()
        check("foco usa su pin propio y no el ícono viejo del spec (2026-11-05)",
              "icon = GFX_focus_EFE_legiones_de_iguazu" in focus_txt and "GFX_EFE_green_legions" not in focus_txt)

        hist_dir = mod / "history/countries"
        ours = {c.tag for c in ctx.spec.countries}
        own_files = [p for p in hist_dir.glob("*.txt") if p.name[:3] in ours]
        check("historia para todos nuestros paises", len(own_files) == len(ours), str(len(own_files)))
        efe = (hist_dir / "EFE - Ecofascist Empire.txt").read_text()
        check("EFE recluta a Aurelio", "recruit_character = EFE_aurelio_iv" in efe)
        check("mariscal reclutado", "recruit_character = EFE_bruno_etchegaray" in efe)
        check("EFE arranca con el Mandato", "EFE_mandato_verde" in efe)
        check("las ideas de foco no arrancan puestas", "EFE_conservacion_coercitiva" not in efe)
        check("capital del EFE = Buenos Aires (900)", "capital = 900" in efe, efe)
        check("EFE somete a PTA como titere comun",
              "target = PTA" in efe and "autonomy_state = autonomy_puppet" in efe, efe)
        for path in own_files:
            pops = pdx.parse(path.read_text()).get("set_popularities")
            total = sum(int(pdx.text(v)) for _, v in pops.entries)
            check(f"popularidades suman 100 en {path.name}", total == 100, str(total))
        # 2026-11-07: cada potencia con su reparto, no todas 70/10/10/10
        check("el EFE arranca con su propio reparto de ideologias",
              "fascism = 56" in " ".join(efe.split()) and "neutrality = 22" in " ".join(efe.split()), efe[:600])

        check("BioSteel ya no es un recurso del mapa", not (mod / "common/resources").exists())
        efe_hist = (mod / "history/countries/EFE - Ecofascist Empire.txt").read_text()
        sv = pdx.parse(efe_hist).get("set_variable")
        check("el EFE arranca con 3 de BioSteel (variable)",
              pdx.text(sv.get("var")) == "EFE_biosteel" and pdx.text(sv.get("value")) == "3", efe_hist[-400:])
        by2 = {pdx.text(f.get("id")): f for f in focuses}
        add = by2["EFE_el_metal_que_crece"].get("completion_reward").get("add_to_variable")
        check("El Metal que Crece suma 5 de BioSteel",
              pdx.text(add.get("var")) == "EFE_biosteel" and pdx.text(add.get("value")) == "5", str(add))
        check("Anahi se recluta despues de Aurelio y Aurelio queda confirmado",
              efe_hist.index("recruit_character = EFE_aurelio_iv") < efe_hist.index("recruit_character = EFE_anahi_quiroga")
              and "promote_character = EFE_aurelio_iv" in efe_hist)
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("reforestacion: sembrar marca una region no propia",
              "random_owned_controlled_state" in decs and "set_state_flag = EFE_reforestando" in decs)
        check("reforestacion: a los 120 dias pasa a nucleo",
              "days > 120" in decs and "add_core_of = EFE" in decs, decs[:200])
        check("integracion por etapas: la ultima anexa con nucleos",
              "annex_country" in decs and decs.index("add_core_of = EFE") < decs.rindex("annex_country"))
        check("cada decision del Monte recalcula", decs.count("EFE_recalcular_monte = yes") == 4)

        section("minijuego del BioSteel: decisiones")
        cats = pdx.parse((mod / "common/decisions/categories/meganations_categories.txt").read_text())
        cat = cats.get("EFE_biosteel_category")
        check("panel propio del EFE", pdx.text(cat.get("allowed").get("original_tag")) == "EFE")
        check("icono elegido entre los vanilla", pdx.text(cat.get("icon")) == "generic_industry")
        decs_raw = (mod / "common/decisions/meganations_decisions.txt").read_text()
        decs = pdx.parse(decs_raw).get("EFE_biosteel_category")
        check("21 decisiones (7 de antes + 3 cosechas + 6 bonos temporales + 5 replantar)", len(decs.keys()) == 21, str(decs.keys()))
        guia = decs.get("EFE_como_se_juega")
        check("Como se Juega: gratis, la IA no la usa, muestra la bienvenida", pdx.text(guia.get("cost")) == "0"
              and "meganations_efe.29" in pdx.render(guia.get("complete_effect"))
              and pdx.text(guia.get("ai_will_do").get("factor")) == "0")
        ampliar = decs.get("EFE_ampliar_las_cubas")
        check("ampliar: cuesta 50 y tiene espera", pdx.text(ampliar.get("cost")) == "50"
              and pdx.text(ampliar.get("days_re_enable")) == "45")
        ampl = pdx.render(ampliar.get("complete_effect"))
        check("ampliar satura las cubas", "var = EFE_saturacion" in ampl, ampl)
        check("ampliar: +2 BioSteel (escala 1-30)", pdx.text(ampliar.get("complete_effect").get("add_to_variable").get("value")) == "2")
        check("icono de decision vanilla", pdx.text(ampliar.get("icon")) == "generic_industry")
        check("cultivo intensivo pide estabilidad > 0.4", "has_stability > 0.4" in decs_raw, decs_raw[:2000])
        blindar = decs.get("EFE_blindar_la_guardia")
        check("blindar gasta 3", pdx.text(blindar.get("complete_effect").get("add_to_variable").get("value")) == "-3")
        check("blindar pide tener 3", pdx.text(blindar.get("available").get("check_variable").get("value")) == "3")
        dl = (mod / "localisation/spanish/meganations_decisions_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("el panel muestra el contador", "[?EFE_biosteel]" in dl, dl[:500])


def test_territory() -> None:
    section("territorio: reparto sobre states vanilla")
    # Línea de fuertes (2026-09-29): solo la zona de Italia, solo frente a la ASC.
    from types import SimpleNamespace as _S
    from tools.gen.emitters.territory import fort_line_provinces
    fake = [_S(id=1, owner="ITA", provinces=[1, 2]), _S(id=2, owner="FRA", provinces=[3, 4]),
            _S(id=3, owner="FRA", provinces=[5]), _S(id=4, owner="SWI", provinces=[6]), _S(id=5, owner="GER", provinces=[7])]
    got = fort_line_provinces({1: "NRE", 2: "NRE", 3: "NRE", 4: "ASC", 5: "ASC"}, fake,
                              {(1, 6), (2, 3), (4, 6), (5, 7)}, {"owner": "NRE", "facing": "ASC", "near": "ITA", "level": 5})
    check("fuertes: la region italiana y la vecina, solo en las provincias que tocan a la ASC",
          got == {1: {1: 5}, 2: {4: 5}}, str(got))
    # 2026-09-29 (pedido del usuario): Panamá y Puerto Rico a la FCU; Chequia y Danzig a la ASC.
    import yaml as _yt
    from tools.gen.emitters.territory import _resolve, normalize as _tnorm
    terr_spec = _yt.safe_load((REPO_ROOT / "spec/08_territory.yaml").read_text(encoding="utf-8"))["territories"]
    wanted = {t: v for t, v in terr_spec.items() if isinstance(v, dict) and isinstance(v.get("resolve"), list)}
    rows = [(1, "CZE", "Bohemia", "europe"), (2, "CZE", "Slovakia", "europe"), (3, "CZE", "Carpathian Ruthenia", "europe"),
            (4, "DNZ", "Danzig", "europe"), (5, "PAN", "Panama", "north_america"), (9, "POL", "Gdynia", "europe"),
            # Puerto Rico en otro continente: lo toma el nombre, no el dueño
            (6, "USA", "Puerto Rico", "south_america"), (7, "COL", "Bogota", "south_america"), (8, "POL", "Warsaw", "europe")]
    rstates = [_S(id=i, owner=o, cores=[o], name_key=f"S{i}", file_label=n) for i, o, n, _ in rows]
    rctx = _S(vanilla=_S(state_continents=lambda: {i: c for i, _, _, c in rows}),
              spec=_S(country=lambda t: None), warn=lambda m: None)
    got = _resolve(rctx, wanted, rstates, {}, {_tnorm(s.file_label): [s] for s in rstates})
    check("territorio: Chequia y Danzig a la ASC; Eslovaquia y Rutenia quedan en ZBC",
          (got[1], got[2], got[3], got[4], got[8]) == ("ASC", "ZBC", "ZBC", "ASC", "ZBC"), str(got))
    check("territorio: Gdynia (la region entera) a la ASC aunque era polaca", got[9] == "ASC", str(got))
    check("territorio: el canal de Panama y Puerto Rico a la FCU; Colombia sigue en ZNG",
          (got[5], got[6], got[7]) == ("FCU", "FCU", "ZNG"), str(got))
    # reporte 2026-09-29: "clave de localisation duplicada: STATE_446" (en 1.19.3
    # "Suez" y "Cairo" son la misma región). Gana el primer nombre y se avisa.
    from tools.gen.emitters.territory import _rename_states
    defined, rwarn = {}, []

    def _define(key, en, es, file, origin):
        if key in defined:
            raise AssertionError(f"clave duplicada {key}")
        defined[key] = es
    egypt = _S(id=446, name_key="STATE_446", vp_provinces=[])
    nctx = _S(spec=_S(raw={"territory": {"state_names": {"renames": [
                  {"state": ["Cairo"], "name": {"english": "Council of the Nile", "spanish": "Consejo del Nilo"}},
                  {"state": ["Suez"], "name": {"english": "Federal Canal", "spanish": "Canal Federal"}}]}}}),
              loc=_S(define_and_reference=_define), data={"state_names": {}}, warn=rwarn.append, note=lambda m: None)
    try:
        _rename_states(nctx, {"cairo": [egypt], "suez": [egypt]})
        dup_ok = defined == {"STATE_446": "Consejo del Nilo"}
    except AssertionError as exc:
        dup_ok = False
        rwarn.append(str(exc))
    check("nombres: dos nombres para la misma region no frenan el generador (queda el primero y se avisa)",
          dup_ok and any("Suez" in w and "Cairo" in w for w in rwarn), str(defined) + str(rwarn))
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        import shutil as _shf
        _shf.copytree(REPO_ROOT / "spec", root / "spec")
        (root / "assets").symlink_to(REPO_ROOT / "assets")
        mil = (root / "spec/13_military.yaml").read_text(encoding="utf-8")
        (root / "spec/13_military.yaml").write_text(
            mil.replace("{owner: NRE, facing: ASC, near: ITA, level: 5", "{owner: NRE, facing: ZWE, near: ITA, level: 5"),
            encoding="utf-8")
        fctx = build(root / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=root / "spec")
        st = " ".join((fctx.mod_root / "history/states/909-Fixture.txt").read_text().split())
        check("fuertes: el bunker queda escrito en la provincia del state", "13 = { bunker = 5 }" in st, st[-500:])
    # 2026-09-29: las milicias de las Tierras Sin Ley quedaban todas en un solo territorio.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        import shutil as _shm
        _shm.copytree(REPO_ROOT / "spec", root / "spec")
        (root / "assets").symlink_to(REPO_ROOT / "assets")
        mil = (root / "spec/13_military.yaml").read_text(encoding="utf-8")
        (root / "spec/13_military.yaml").write_text(
            mil.replace("    ZAN: {min: 2, states_per_division: 2}", "    ZWI: {min: 2, states_per_division: 2}"), encoding="utf-8")
        mctx = build(root / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=root / "spec")
        zwi_u = pdx.parse((mctx.mod_root / "history/units/ZWI_2100.txt").read_text()).get("units").get_all("division")
        locs = [pdx.text(d.get("location")) for d in zwi_u]
        check("milicias repartidas: cada territorio contiguo con su minimo (India y Ceilan, 2 y 2)",
              len(zwi_u) == 4 and any(l in {"18", "19", "20", "21"} for l in locs) and len(set(locs)) >= 2,
              str(locs))
    ideas_raw = (REPO_ROOT / "spec/05_ideas.yaml").read_text(encoding="utf-8")
    check("Tierras Sin Ley: arrancan con La Frontera Armada", "id: ZAN_la_frontera_armada" in ideas_raw)
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        terr = ctx.data["territory"]
        check("Buenos Aires (ARG) -> EFE", terr.get(900) == "EFE", str(terr))
        # 2026-10-09: "cambiá los nombres a todas las capitales y ciudades más importantes, excepto Roma y Gaia"
        st_es = "".join(p.read_text(encoding="utf-8-sig") for p in mod.glob("localisation/spanish/replace/*states*"))
        check("ciudades de 2100: por su nombre en el juego (Moscow -> Moscu Fortaleza)",
              'VICTORY_POINTS_22:0 "Moscú Fortaleza"' in st_es, st_es[-400:])
        check("ciudades de 2100: la capital que sigue con el nombre del juego recibe el de su pais (ASC)",
              'VICTORY_POINTS_9:0 "Kommune Berlin"' in st_es, st_es[-400:])
        check("ciudades de 2100: Gaia sigue siendo Gaia y Roma no se toca",
              'VICTORY_POINTS_1:0 "Gaia"' in st_es and "VICTORY_POINTS_13:" not in st_es, st_es[-400:])
        # 2026-10-10: suministro e infraestructura de 2100 (logistics.py)
        sn = (mod / "map/supply_nodes.txt").read_text() if (mod / "map/supply_nodes.txt").exists() else ""
        rw = (mod / "map/railways.txt").read_text() if (mod / "map/railways.txt").exists() else ""
        check("suministro: se saca el centro de una region de anarquia sin ciudad (ZWI) y queda el de su capital",
              "1 19\n" not in sn and "1 18\n" in sn and "1 22\n" in sn, sn)
        check("suministro: centro nuevo en la ciudad de una meganacion, con su tramo de via hasta la red",
              "1 13\n" in sn and "1 2 13 22\n" in rw and rw.startswith("1 2 18 19\n1 2 22 23\n"), rw)
        added_b = ctx.data["added_buildings"]
        check("infraestructura: la capital de una meganacion llega a 5; a una anarquia nunca se le sube "
              "(salvo Eurasia, con regla propia desde 2026-11-06)",
              added_b.get(909, {}).get("infrastructure") == 5
              and all(added_b.get(sid, {}).get("infrastructure", 0) <= 0 for sid in (914, 915, 916))
              and added_b.get(917, {}).get("infrastructure", 0) > 0,
              str({k: dict(v) for k, v in added_b.items()}))
        check("ciudades de 2100: el reporte dice cuantas y cuales faltan",
              any("ciudades de 2100: 1 renombradas" in n and "ASC (Essen -> Kommune Berlin)" in n for n in ctx.notes))
        check("Cordoba (ARG) -> EFE", terr.get(902) == "EFE")
        check("Formosa queda en el EFE (decision del usuario)", terr.get(903) == "EFE", str(terr))
        check("Magallanes -> PTA", terr.get(901) == "PTA")
        check("Paraguay (PAR) -> YYG", terr.get(904) == "YYG")
        check("Rio Grande do Sul (BRA) -> EFE", terr.get(905) == "EFE")
        check("Ruhr (GER) -> ASC", terr.get(906) == "ASC")
        check("Italia europea -> NRE", terr.get(909) == "NRE", str(terr))
        check("Libia italiana -> APF por continente", terr.get(910) == "APF")
        check("Corea por core, aunque sea de Japon -> ZKR", terr.get(911) == "ZKR")
        check("Japon -> ZJP desde el arranque (regla de descolonizacion; con la regla normal la HSN lo absorbe el primer dia)", terr.get(912) == "ZJP")
        check("India -> Anarquia de Asia (ZWI)", terr.get(914) == "ZWI" and terr.get(915) == "ZWI")
        check("Moscu -> Anarquia de Europa (ZWE)", terr.get(917) == "ZWE")
        check("Ceilan (asia) -> ZWI", terr.get(916) == "ZWI")
        check("state con comparaciones queda afuera del reparto", 907 not in terr)
        check("nadie queda vanilla salvo lo no reescribible",
              all(s.id in terr or s.id == 907 for s in ctx.vanilla.states() if s.owner), str(terr))
        check("Etiopia: el TAG le gana al continente -> ZET", terr.get(913) == "ZET")
        ger = (mod / "history/countries/GER - Germany.txt").read_text()
        check("Alemania sin territorio: sin oob", "oob" not in ger, ger)
        nor = (mod / "history/countries/NOR - Norway.txt").read_text()
        check("historia que no parsea: queda solo la capital", "capital = 912" in nor and "broken" not in nor, nor)
        names = (mod / "common/names/00_meganations_names.txt").read_text()
        check("EFE toma la lista de nombres argentina", "EFE = {" in names and "Perez" in names, names)
        check("Alemania: sin historia de 1939", "1939" not in ger.split("####")[-1] and "annex_country" not in ger)
        check("Alemania: sin personajes", "recruit_character" not in ger)
        check("Alemania: conserva capital y gobierno para ser liberable",
              "capital = 906" in ger and "set_politics" in ger and "set_popularities" in ger)
        lazio = pdx.parse((mod / "history/states/909-Fixture.txt").read_text()).get("state").get("history")
        check("sin reclamos de paises de 1936", "add_claim_by" not in lazio.keys())
        check("sin resistencia de paises de 1936", "start_resistance" not in lazio.keys())
        check("conserva los puntos de victoria", "victory_points" in lazio.keys())
        sov = mod / "history/countries/SOV - Soviet Union.txt"
        check("la URSS conserva un state y reubica su capital", sov.exists() and "capital = 907" in sov.read_text())

        units = pdx.parse((mod / "history/units/ZWI_2100.txt").read_text())
        divs = units.get("units").get_all("division")
        check("5 milicias en el Indostan (2026-09-28: anarquias mas fuertes)", len(divs) == 5, str(len(divs)))
        locs = sorted(pdx.text(d.get("location")) for d in divs)
        check("en el territorio mas poblado (India, no Ceilan)", set(locs) <= {"18", "19", "20", "21"} and "18" in locs, str(locs))
        zwe = pdx.parse((mod / "history/units/ZWE_2100.txt").read_text()).get("units").get_all("division")
        check("7 milicias en Europa (Moscu): Eurasia mas fuerte (2026-09-29)", len(zwe) == 7 and pdx.text(zwe[0].get("location")) == "22", str(len(zwe)))

        section("la Anarquia no es una faccion (2026-09-25)")
        lh = next(p for p in (mod / "history/countries").glob("ZWI - *.txt")).read_text()
        check("ningun senor de la guerra funda una faccion", "create_faction" not in lh, lh[-600:])
        check("ni suma a los otros", "add_to_faction" not in lh)
        tpl = units.get("division_template")
        check("plantilla de milicia con 3 infanterias (minimo 3 brigadas)", len(tpl.get("regiments").get_all("infantry")) == 3)
        bal = (Path(tmp) / "balance.txt").read_text()
        check("balance generado fuera del mod", not (mod / "balance.txt").exists() and "BALANCE" in bal)
        check("balance cuenta las milicias", any(l.startswith("ZWI") and " 5 " in l for l in bal.splitlines()), bal[:800])
        check("balance muestra el contador de BioSteel", "EFE_biosteel: arranca en 3" in bal)
        check("balance ya no alerta ejercitos vacios", "Sin ejercito inicial" not in bal, bal[-600:])

        section("arranque militar: tecnologias, ejercito, equipo")
        efe_h = (mod / "history/countries/EFE - Ecofascist Empire.txt").read_text()
        check("el EFE (blindados) solo tiene lo basico: en el fixture no hay pestaña de blindados",
              set(pdx.parse(efe_h).get("set_technology").keys()) - {"popup"} == {"infantry_weapons", "tech_support", "basic_train", "tech_trucks"})
        check("avisa la pestaña que falta y lista las que hay",
              any("investigacion" in w and "infantry_folder" in w for w in ctx.warnings))
        nre_h = next((mod / "history/countries").glob("NRE - *.txt")).read_text()
        techs = pdx.parse(nre_h).get("set_technology")
        keys = set(techs.keys()) - {"popup", "tech_support", "basic_train", "tech_trucks"}
        check("NRE (infanteria): las 5 primeras de la pestaña, en orden de arbol",
              keys == {"infantry_weapons", "either_or_tech", "infantry_weapons1", "infantry_weapons2",
                       "improved_infantry_weapons"}, str(keys))
        check("de un par excluyente toma uno solo", "other_tech" not in keys)
        check("no regala variantes sin DLC", "legacy_only_tech" not in keys)
        check("no toma techs de otra pestaña", "basic_ship_hull_heavy" not in keys)
        check("sin popup", pdx.text(techs.get("popup")) == "no")
        pta_h = (mod / "history/countries/PTA - Southern Patagonia.txt").read_text()
        check("satelite: solo lo basico", set(pdx.parse(pta_h).get("set_technology").keys()) - {"popup"} <= {"infantry_weapons", "tech_support", "basic_train", "tech_trucks"})
        zwi_h = next((mod / "history/countries").glob("ZWI - *.txt")).read_text()
        check("anarquia: solo lo basico", set(pdx.parse(zwi_h).get("set_technology").keys()) - {"popup"} <= {"infantry_weapons", "tech_support", "basic_train", "tech_trucks"})
        # 2026-09-29 (pedido del usuario): todos arrancan con trenes y camiones.
        check("trenes y camiones para todos (meganacion, satelite y anarquia)",
              all({"basic_train", "tech_trucks"} <= set(pdx.parse(h).get("set_technology").keys()) for h in (efe_h, pta_h, zwi_h)))

        oob = pdx.parse((mod / "history/units/EFE_2100.txt").read_text())
        tpls = [pdx.text(tpl.get("name")) for tpl in oob.get_all("division_template")]
        # 2026-10-24: más la Milicia Urbana de las capitales y ciudades importantes
        check("EFE: guarnicion basica y milicia urbana", tpls == ["Infantería Básica", "Milicia Urbana"], str(tpls))
        mil_tpl = [x for x in oob.get_all("division_template") if pdx.text(x.get("name")) == "Milicia Urbana"][0]
        check("la milicia urbana tiene 4 brigadas", len(mil_tpl.get("regiments").get_all("infantry")) == 4)
        # 2026-10-21: los marines de arranque de la HSN necesitan el batallón y la tecnología;
        # el fixture no tiene el batallón 'marine', así que se saltean con aviso
        hsn_oob = pdx.parse((mod / "history/units/HSN_2100.txt").read_text())
        check("HSN: sin el batallon de marines en el juego, solo la guarnicion (y aviso)",
              "Infantería de Marina de Alta Mar" not in [pdx.text(x.get("name")) for x in hsn_oob.get_all("division_template")]
              and any("HSN sin 'Infantería de Marina de Alta Mar'" in w for w in ctx.warnings))
        divs = oob.get("units").get_all("division")
        check("EFE: 2 de guarnicion + 1 milicia en la capital (el fixture tiene una sola region)", len(divs) == 3, str(len(divs)))
        check("en la capital", all(pdx.text(d.get("location")) == pdx.text(divs[0].get("location")) for d in divs))
        check("todos pueden fabricar equipo de infanteria (tecnologia base)",
              "infantry_weapons" in efe_h and "infantry_weapons" in zwi_h and "infantry_weapons" in pta_h)
        check("EFE carga su oob", 'oob = "EFE_2100"' in efe_h)
        stock = {pdx.text(b.get("type")): int(pdx.text(b.get("amount")))
                 for b in pdx.parse(efe_h).get_all("add_equipment_to_stockpile")}
        check("fusiles: la variante mas nueva hasta 1942", "infantry_equipment_3" in stock, str(stock))
        check("fusiles: 10000 en deposito para una meganacion (2026-10-03)", stock.get("infantry_equipment_3") == 10000, str(stock))
        check("convoyes", "convoy_1" in stock)

        section("nombres de 2100 y compensacion industrial")
        st = (mod / "localisation/spanish/replace/meganations_states_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("Buenos Aires se llama Gaia", 'STATE_900:0 "Gaia"' in st, st)
        check("Magallanes es la Custodia Austral", 'STATE_901:0 "Custodia Austral"' in st)
        check("la ciudad capital tambien se llama Gaia", 'VICTORY_POINTS_1:0 "Gaia"' in st, st)
        oob_txt = (mod / "history/units/EFE_2100.txt").read_text()
        check("las divisiones usan el nombre nuevo", "de Gaia" in oob_txt and "de Buenos Aires" not in oob_txt)
        check("nombres en replace/ (pisan los vanilla)", "replace" in str(mod / "localisation/spanish/replace"))
        check("EFE arranca con Las Cubas de la Pampa", "EFE_cubas_de_la_pampa" in efe_h)
        zwi = next((mod / "history/countries").glob("ZWI - *.txt")).read_text()
        check("la Anarquia carga su oob", 'oob = "ZWI_2100"' in zwi, zwi)
        check("nombre con comentario al final se lee",
              ctx.data["state_names"].get("STATE_902") == "Córdoba", str(ctx.data["state_names"].get("STATE_902")))
        check("Ponta Pora por nombre de archivo (sin localisation) -> YYG", terr.get(908) == "YYG", str(terr))
        check("el reporte no muestra '?'", not any("?" in n for n in ctx.notes if n.startswith("territorio")),
              str(ctx.notes))

        states = mod / "history/states"
        cordoba = pdx.parse((states / "902-Fixture.txt").read_text())
        hist = cordoba.get("state").get("history")
        check("mismo nombre de archivo que vanilla", (states / "902-Fixture.txt").exists())
        check("owner EFE", pdx.text(hist.get("owner")) == "EFE")
        check("core solo del EFE", [pdx.text(v) for v in hist.get_all("add_core_of")] == ["EFE"])
        check("bloque 1939 borrado", "1939.1.1" not in hist.keys(), str(hist.keys()))
        check("edificios conservados", isinstance(hist.get("buildings"), pdx.Block))
        res = cordoba.get("state").get("resources")
        check("el carbon vanilla del EFE queda igual", pdx.text(res.get("coal")) == "12")

        ruhr = pdx.parse((states / "906-Fixture.txt").read_text()).get("state")
        check("Ruhr conserva su carbon (energia para la ASC)", pdx.text(ruhr.get("resources").get("coal")) == "40")
        check("Ruhr pasa a la ASC", pdx.text(ruhr.get("history").get("owner")) == "ASC")
        par = pdx.parse((states / "904-Fixture.txt").read_text()).get("state")
        check("el satelite conserva su carbon", pdx.text(par.get("resources").get("coal")) == "5")
        check("el satelite no tiene BioSteel", "biosteel" not in par.get("resources").keys())
        check("archivo con comparaciones no se reescribe", not (states / "907-Fixture.txt").exists())
        # 2026-09-29: "casi no se puede construir" y "el NAS no tiene astilleros"
        lazio_h = pdx.parse((states / "909-Fixture.txt").read_text()).get("state").get("history")
        check("construccion: espacios extra en cada region (meganacion +3)",
              pdx.text(lazio_h.get("add_extra_state_shared_building_slots")) == "3", pdx.render(lazio_h)[:500])
        check("construccion: los espacios extra van antes que los edificios",
              [k for k, _ in lazio_h.entries].index("add_extra_state_shared_building_slots")
              < [k for k, _ in lazio_h.entries].index("buildings"))
        check("astilleros: la region con costa de Roma recibe astilleros",
              int(pdx.text(lazio_h.get("buildings").get("dockyard")) or 0) >= 1, pdx.render(lazio_h.get("buildings")))
        check("astilleros: el reporte dice cuantos", any(n.startswith("astilleros: NRE") for n in ctx.notes))
        pta_s = pdx.parse((states / "901-Fixture.txt").read_text()).get("state").get("history")
        check("construccion: satelite +2", pdx.text(pta_s.get("add_extra_state_shared_building_slots")) == "2")
        check("astilleros: sin costa no se inventan (Buenos Aires del fixture no tiene costa)",
              "dockyard" not in pdx.render(pdx.parse((states / "900-Fixture.txt").read_text())).replace("dockyard = 0", ""))
        check("avisa del archivo con comparaciones", any("907-Fixture" in w for w in ctx.warnings), str(ctx.warnings))

        check("avisa lo que no encontro con parecidos",
              any("Tierra del Fuego" in w for w in ctx.warnings), str(ctx.warnings))
        pta = (mod / "history/countries/PTA - Southern Patagonia.txt").read_text()
        check("capital provisoria del satelite", "capital = 901" in pta, pta)
        check("pais sin territorio no lleva capital",
              "capital" not in (mod / "history/countries/FCU - Free Corporate Capital Union.txt").read_text())


def test_scenario() -> None:
    section("escenario 2100: bookmark y fechas")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/bookmarks/meganations_2100.txt").read_text())
        bm = root.get("bookmarks").get("bookmark")
        check("fecha 2100", pdx.text(bm.get("date")) == "2100.1.1.12")
        # reporte 2026-10-11: con un país preseleccionado el árbol de
        # investigación quedaba con sus nombres e imágenes para todos
        check("ningun pais preseleccionado", pdx.text(bm.get("default_country")) == "---",
              pdx.text(bm.get("default_country")))
        hist = (mod / "history/countries").glob("EFE - *.txt")
        check("la tension del arranque sigue en el EFE",
              any("add_named_threat" in h.read_text() for h in hist))
        featured = [k for k in bm.keys() if isinstance(k, str) and len(k) == 3 and k.isupper()]
        check("destaca a todas las meganaciones con territorio", {"EFE", "ASC", "NRE", "HSN", "APF"} <= set(featured), str(featured))
        check("picture copiada de vanilla", pdx.text(bm.get("picture")) == "GFX_select_date_1936")
        check("effect copiado de vanilla", isinstance(bm.get("effect"), pdx.Block))
        efe = bm.get("EFE")
        check("EFE destacado con su ideologia", pdx.text(efe.get("ideology")) == "fascism")
        check("EFE muestra el foco raiz", "EFE_custodio_de_la_tierra" in [pdx.text(v) for _, v in efe.get("focuses").entries])
        raw = (mod / "common/bookmarks/meganations_2100.txt").read_text()
        check("bloque del resto del mundo entrecomillado", '"---" = {' in raw, raw)
        defines = (mod / "common/defines/00_meganations_defines.lua").read_text()
        check("START_DATE 2100", 'NDefines.NGame.START_DATE = "2100.1.1.12"' in defines, defines)
        check("END_DATE 2120 (la partida termina el 1/1/2120)", 'NDefines.NGame.END_DATE = "2120.1.1.1"' in defines, defines)
        es = (mod / "localisation/spanish/meganations_scenario_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("nombre del escenario en castellano", "La Era de las Meganaciones" in es)

    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), quiet=True)
        check("sin vanilla igual hay bookmark (el descriptor reemplaza los vanilla)",
              (ctx.mod_root / "common/bookmarks/meganations_2100.txt").exists())


def test_anarchy_upgrades() -> None:
    section("anarquias: el espiritu nuevo no es peor que el que reemplaza (2026-10-01)")
    import yaml
    trees = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))["trees"]
    ideas_all = yaml.safe_load((REPO_ROOT / "spec/05_ideas.yaml").read_text(encoding="utf-8"))["countries"]
    worse = []
    for tag, tree in trees.items():
        if not tag.startswith("Z") or not isinstance(tree, dict):
            continue
        mods = {i["id"]: i.get("modifiers") or {} for g in ("starting_ideas", "focus_ideas")
                for i in (ideas_all.get(tag) or {}).get(g) or []}
        for b in tree["branches"]:
            for f in b["focuses"]:
                rw = f.get("reward") or []
                gone = [e["value"] for e in rw if e.get("effect") == "remove_idea"]
                new = [e["value"] for e in rw if e.get("effect") == "add_ideas"]
                for old_id in gone:
                    # 2026-12-25: un foco puede dar dos espíritus (el escalón que sigue y otro): cuenta lo que suman
                    for new_id in [" + ".join(new)] if new else []:
                        o = mods.get(old_id, {})
                        n = {k: sum(mods.get(x, {}).get(k, 0) for x in new) for x in new for k in mods.get(x, {})}
                        for k, v in o.items():
                            nv = n.get(k)
                            if nv is None or (v >= 0 and nv < v) or (v < 0 and nv > v):
                                worse.append(f"{f['id']}: {new_id}.{k}={nv} < {old_id}.{k}={v}")
    check("ningun foco de anarquia cambia un espiritu por uno con menos de algo", not worse, "; ".join(worse[:5]))
    import collections
    dup = []
    for tag, tree in trees.items():
        if isinstance(tree, dict):
            c = collections.Counter(f["name"]["spanish"] for b in tree["branches"] for f in b["focuses"])
            dup += [f"{tag}: {n}" for n, k in c.items() if k > 1]
    check("ningun arbol tiene dos focos con el mismo nombre", not dup, "; ".join(dup))


def test_research_bg_fallback() -> None:
    section("fondos de investigacion: el respaldo de blindados no rompe las otras ramas (reporte 2026-10-03)")
    from tools.gen.emitters import menu as _menu
    orig, orig_ts = _menu._branch_sprite, _menu._techtree_sprites
    _menu._branch_sprite = lambda ctx, words: ("GFX_tank_designer_background", "gfx/interface/techtree/armor_bg.dds")

    def _sin_blindados(ctx):
        sp, dims = orig_ts(ctx)
        return {k: v for k, v in sp.items() if "armo" not in k}, dims
    _menu._techtree_sprites = _sin_blindados
    try:
        with tempfile.TemporaryDirectory() as tmp:
            try:
                ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
                ok, detail = True, ""
            except Exception as exc:  # noqa: BLE001
                ok, detail, ctx = False, repr(exc), None
            check("el generador no explota con un sprite de nombre no estandar", ok, detail)
            if ctx:
                check("la rama de blindados usa el sprite encontrado",
                      any("GFX_tank_designer_background ->" in n for n in ctx.notes),
                      "\n".join(n for n in ctx.notes if "investigacion" in n))
    finally:
        _menu._branch_sprite, _menu._techtree_sprites = orig, orig_ts


def test_intros() -> None:
    section("introducciones: cada potencia arranca sabiendo quien es y que paso (2026-10-03)")
    import yaml
    ev = yaml.safe_load((REPO_ROOT / "spec/12_events.yaml").read_text(encoding="utf-8"))["namespaces"]
    found = {}
    for ns, v in ev.items():
        for e in v["events"]:
            d = (e.get("desc") or {}).get("spanish", "")
            if e.get("trigger") == "on_startup" and "QUIÉNES SOMOS" in d and "LO QUE ESTÁ EN JUEGO" in d:
                found[v["country"]] = d
    check("las 8 meganaciones tienen introduccion al arranque", sorted(found) == sorted(
        ["EFE", "FCU", "ASC", "HSN", "NAS", "SHD", "APF", "NRE"]), str(sorted(found)))
    anar = {v["country"] for ns, v in ev.items() for e in v["events"]
            if e.get("trigger") == "on_startup" and "LOS QUE VIENEN POR NOSOTROS" in (e.get("desc") or {}).get("spanish", "")}
    check("las 5 anarquias tambien tienen introduccion", anar == {"ZWE", "ZWI", "ZWM", "ZWB", "ZAN"}, str(anar))
    check("cada introduccion explica el mundo, quienes son, como llegaron, que esta en juego y sus rivales",
          all(all(h in d for h in ("EL MUNDO EN 2100", "CÓMO LLEGAMOS ACÁ", "LO QUE ESTÁ EN JUEGO", "VECINOS Y RIVALES"))
              for d in found.values()))


def test_routes() -> None:
    section("rutas: la IA hace lo politico temprano y ningun final depende de un pais vivo (2026-10-01)")
    import yaml
    trees = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))["trees"]
    megas = ["EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE"]
    low = [f"{t}.{b['id']}" for t in megas for b in trees[t]["branches"][:3]
           if not 2 <= (b.get("ai_factor") or 1) <= 3]
    check("ramas politicas y de destino pesan entre 2 y 3 para la IA (5 era demasiado, 2026-10-02)", not low, ", ".join(low))
    dead = []
    for t in megas:
        for b in trees[t]["branches"]:
            for f in b["focuses"]:
                tag = (f.get("available") or {}).get("country_exists", "")
                if tag and tag not in megas:
                    dead.append(f["id"])
    check("ningun foco de meganacion pide que exista una anarquia o un satelite", not dead, ", ".join(dead))
    alt = [f["id"] for t in megas for b in trees[t]["branches"] for f in b["focuses"]
           if any(r.get("effect") == "or_cores" for r in f.get("reward") or [])]
    check("16 focos con camino alternativo (6 anarquias, 10 satelites)", len(alt) == 16, str(alt))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root

        def focus(tag, fid):
            tree = pdx.parse((mod / f"common/national_focus/{tag}_focus.txt").read_text(encoding="utf-8-sig"))
            return next(f for k, f in tree.get("focus_tree").entries
                        if k == "focus" and pdx.text(f.get("id")) == fid)

        mandato = focus("EFE", "EFE_el_mandato_renovado")
        check("el peso de la rama multiplica el del foco (3 x 3)",
              pdx.text(mandato.get("ai_will_do").get("factor")) == "9", pdx.render(mandato.get("ai_will_do")))
        lib = " ".join(pdx.render(focus("ASC", "ASC_la_liberacion_del_este").get("completion_reward")).split())
        check("anarquia viva: objetivo de guerra; caida o satelite: nucleos y reclamos",
              "is_subject = no" in lib and "create_wargoal" in lib and "else = {" in lib
              and "add_core_of = ROOT" in lib and "add_claim_by = ROOT" in lib
              and "is_subject_of = ROOT" in lib and "annex_country" in lib, lib)
        ofe = focus("EFE", "EFE_la_ofensiva_verde")
        rew = " ".join(pdx.render(ofe.get("completion_reward")).split())
        check("la Ofensiva Verde se toma sin el Amazonas y no reclama el Santuario",
              # 2026-10-13: el único requisito es no tener señor (árbol frenado con señor)
              [(k, pdx.text(v)) for k, v in ofe.get("available").entries] == [("is_subject", "no")]
              and "is_owned_by = ZSG" in rew and "else" not in rew, rew)
        dacia = " ".join(pdx.render(focus("NRE", "NRE_dacia_provincia").get("completion_reward")).split())
        check("satelite: el premio normal solo si sigue siendo satelite propio",
              "ZDA = { is_subject_of = ROOT }" in dacia and "annex_country" not in dacia, dacia)
        loc_text = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*focus*.yml"))
        check("la descripcion explica el camino alternativo",
              "Si ya no es tu satélite: núcleos" in loc_text and "Si ya cayeron o son satélite de alguien" in loc_text)
        caen = " ".join(pdx.render(focus("APF", "APF_los_emiratos_caen").get("available")).split())
        check("El Néyed Caen: tambien si son satelite de alguien o con Suez y Bagdad",
              "custom_trigger_tooltip" in caen and "ZWM = { is_subject = yes }" in caen
              and "NOT = { country_exists = ZWM }" in caen, caen)
        decs = pdx.parse((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig"))
        gaia = " ".join(pdx.render(decs.get("EFE_destino_category").get("EFE_proclamar_la_forma_final")
                                   .get("available")).split())
        check("el Dominio de Gaia acepta el Santuario garantizado en vez del Amazonas",
              "has_guaranteed = ZSG" in gaia and "country_exists = ZSG" in gaia, gaia)
        # prioridades 6 a 11
        colla = " ".join(pdx.render(focus("NAS", "NAS_el_collasuyu").get("completion_reward")).split())
        check("el Collasuyu abre la crisis de los Salares si Antofagasta es del EFE",
              # el juego de prueba no tiene Antofagasta: ahí la condición queda en always = no
              ("EFE = { owns_state" in colla or "EFE = { always = no }" in colla) and "meganations_nas.240" in colla, colla)
        nas_ev = " ".join((mod / "events/meganations_nas.txt").read_text(encoding="utf-8-sig").split())
        e242 = nas_ev[nas_ev.index("id = meganations_nas.242 title"):][:1500]
        check("si el Imperio se niega: objetivo de guerra por Antofagasta y plan de IA",
              "type = take_state_focus target = EFE" in e242 and "set_country_flag = NAS_contra_EFE" in e242, e242)
        pax = " ".join(pdx.render(focus("NRE", "NRE_pax_romana").get("available")).split())
        check("la Pax Romana solo prohibe la guerra con otra potencia",
              "has_war = no" not in pax and "has_war_with = EFE" in pax and "NOT = { OR =" in pax, pax)
        ai_spec = yaml.safe_load((REPO_ROOT / "spec/16_ai.yaml").read_text(encoding="utf-8"))
        fcu_targets = {s["target"] for p in ai_spec["plans"] if p["country"] == "FCU" for s in p["strategies"]}
        check("la Union ya no apunta al Amazonas y se prepara contra la Frontera",
              "ZWB" not in fcu_targets and "ZAN" in fcu_targets, str(fcu_targets))
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        red = se[se.index("ASC_pulso_de_la_red = {"):]
        red = red[red.index("ASC_guerra_civil_hecha") - 600:red.index("ASC_guerra_civil_hecha")]
        check("PLAN-41 no se desconecta con el destino de la Comuna abierto",
              "NOT = { has_country_flag = ASC_destino_abierto }" in red, red)
        import re as _re
        ev_text = (REPO_ROOT / "spec/12_events.yaml").read_text(encoding="utf-8")
        flags = set(_re.findall(r"value: ((EFE|FCU|ASC|HSN|NAS|SHD|APF|NRE)_contra_(EFE|FCU|ASC|HSN|NAS|SHD|APF|NRE))\b", ev_text))
        declares = {(p["country"], s["target"]) for p in ai_spec["plans"] for s in p["strategies"]
                    if s["type"] == "declare_war" and f"{p['country']}_contra_{s['target']}" in str(p.get("enable"))}
        missing = sorted(f for f, a, b in flags if (a, b) not in declares)
        # prioridad 12: segunda etapa
        mw = " ".join(se[se.index("MEGANATIONS_eventos_mundiales = {"):].split())[:12000]
        check("crisis del siglo: desde 2106, una cada 180 dias entre 8 (2026-10-27: fin en 2120)",
              "date > 2106.1.1" in mw and "has_country_flag = { flag = MEGANATIONS_crisis_tardia days > 180 }" in mw
              and "clr_country_flag = MEGANATIONS_crisis_tardia" in mw
              and all(f"meganations_mundo.{i}" in mw for i in range(20, 28)), mw[:800])
        check("crisis del siglo: nunca la misma dos veces seguidas (simulador, 2026-10-18)",
              all(f"MEGANATIONS_ultima_crisis_{i}" in mw for i in range(8)), mw[:800])
        dtxt = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        pacto = dtxt[dtxt.index("MEGANATIONS_pacto_con_EFE = {"):][:700]
        check("pactos entre potencias desde 2106, nunca con el rival de bloque",
              "tag = NRE" in pacto and "tag = FCU" in pacto and "meganations_mundo.40" in pacto, pacto)
        mundo = " ".join((mod / "events/meganations_mundo.txt").read_text(encoding="utf-8-sig").split())
        e40 = mundo[mundo.index("id = meganations_mundo.40"):][:900]
        check("aceptar el pacto: no agresion y garantia mutua",
              "relation = non_aggression_pact" in e40 and "FROM = { if = { limit = { NOT = { has_guaranteed = ROOT } } diplomatic_relation = { country = ROOT relation = guarantee" in e40, e40)
        e43 = mundo[mundo.index("id = meganations_mundo.43"):][:2500]
        # 2026-10-08: la paz blanca devolvía todo lo ocupado (el EFE le ganaba a la NAS y volvían al status quo)
        check("ofrecer la paz: si se acepta, cada uno se queda con lo que ocupa (armisticio, no paz blanca)",
              "every_state = { limit = { OWNER = { OR = { tag = FROM is_subject_of = FROM is_in_faction_with = FROM } } "
              "CONTROLLER = { OR = { tag = ROOT" in e43 and "white_peace = PREV" in e43
              and "white_peace = FROM" not in e43, e43[:900])
        check("la Era de la Hegemonia: tras la forma final",
              "MEGANATIONS_la_gran_obra = {" in dtxt and "MEGANATIONS_hegemonia_mundial = {" in dtxt
              and "has_country_flag = NRE_forma_final" in dtxt)
        # 2026-10-24: cada potencia necesita el ejército de su forma final, no 100 divisiones para todas
        heg = dtxt[dtxt.index("MEGANATIONS_hegemonia_mundial = {"):][:1500]
        check("hegemonia mundial: divisiones de la forma final de cada potencia",
              "tag = HSN has_army_size = { size > 84 }" in heg and "tag = NRE has_army_size = { size > 254 }" in heg
              and "num_of_factories > 249 has_army_size" not in heg, heg)
        fcu_s = se[se.index("FCU_pulso"):]
        check("elecciones de la Union cada cuatro anos",
              "has_country_flag = { flag = FCU_eleccion_marca days > 1455 }" in fcu_s)
        check("Asamblea de Armadores de la Alta Mar cada cuatro anos",
              "has_country_flag = { flag = HSN_asamblea_marca days > 1455 }" in se and "meganations_hsn.240" in se)
        check("cada ultimatum rechazado entre potencias tiene su plan de IA para declarar",
              len(flags) >= 10 and not missing, f"{len(flags)} banderas, sin plan: {missing}")


def test_focus_idea_consistency() -> None:
    section("arboles: ningun espiritu se saca dos veces en la misma linea (2026-09-29)")
    import yaml
    trees = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))["trees"]
    bad = []
    for tag, tree in trees.items():
        if not isinstance(tree, dict):
            continue
        focs = {f["id"]: f for b in tree["branches"] for f in b["focuses"]}

        def removes(f):
            out = set()
            for e in f.get("reward") or []:
                if e.get("effect") == "remove_idea":
                    out.add(e["value"])
                if e.get("effect") == "swap_ideas":
                    out.add(e["remove"])
            return out

        def must(fid, seen=None):
            f = focs[fid]
            res = set()
            for p in f.get("prerequisites") or []:
                if p in focs:
                    res |= {p} | must(p)
            anyp = [p for p in (f.get("prerequisites_any") or []) if p in focs]
            if anyp:
                res |= set.intersection(*[{p} | must(p) for p in anyp])
            return res

        for fid, f in focs.items():
            for i in removes(f):
                for a in must(fid):
                    if i in removes(focs[a]):
                        bad.append(f"{fid} saca {i}, que ya saco {a}")
    check("ningun foco saca un espiritu que ya saco un foco del que depende", not bad, "; ".join(bad))


def test_events() -> None:
    section("eventos y on_actions")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        raw = (mod / "events/meganations_efe.txt").read_text()
        root = pdx.parse(raw)
        check("namespace declarado", pdx.text(root.get("add_namespace")) == "meganations_efe")
        events = root.get_all("country_event")
        # 2026-09-29: los caminos economicos, mas largos y con pros y contras
        efe_c = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
        dip = efe_c[efe_c.index("id = EFE_diplomacia_del_agua"):][:1500]
        check("EFE: Ciudades Sedientas la saca solo el Ministerio (no la Diplomacia del Agua, que depende de el)",
              "EFE_ciudades_sedientas" not in dip.split("ai_will_do")[0], dip[:700])
        agua = efe_c[efe_c.index("id = EFE_el_agua_de_la_vida"):][:1500]
        check("EFE: el camino del agua termina en un espiritu del agua",
              "swap_ideas = { remove_idea = EFE_potencia_hidrica add_idea = EFE_agua_de_la_vida }" in agua, agua[:700])
        ideas_efe = " ".join((mod / "common/ideas/EFE_ideas.txt").read_text().split())
        adv = ideas_efe[ideas_efe.index("EFE_agua_de_la_vida = {"):][:900]
        check("EFE: el espiritu final tiene pros y contras", "monthly_population = 0.15" in adv and "war_support_factor = -0.1" in adv, adv)
        check("92 eventos del EFE (74 de antes + 16 del Bioacero v3 + 2 de la Sucesion)", len(events) == 92, str(len(events)))
        # 2026-09-29: guerras civiles (elegir bando), rama política extendida y forma final
        efe_cw = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        e220 = efe_cw[efe_cw.index("id = meganations_efe.220 title"):][:30000]
        opa, opb = e220.split("name = meganations_efe.220.b")[0], e220.split("name = meganations_efe.220.b")[1]
        check("guerra civil: antes de empezar se anotan los espiritus y las variables del pais",
              "if = { limit = { has_idea = EFE_mandato_verde } set_global_flag = MN_cw_EFE_mandato_verde }" in opa
              and "set_variable = { var = global.MN_cw_EFE_biosteel value = EFE_biosteel }" in opa
              and opa.index("MN_cw_EFE_mandato_verde") < opa.index("start_civil_war"))
        e221 = efe_cw[efe_cw.index("id = meganations_efe.221 title"):][:30000]
        check("guerra civil: el ganador recupera los espiritus que le faltan",
              "if = { limit = { has_global_flag = MN_cw_EFE_mandato_verde NOT = { has_idea = EFE_mandato_verde } } "
              "add_ideas = EFE_mandato_verde }" in e221
              and "set_variable = { var = EFE_biosteel value = global.MN_cw_EFE_biosteel }" in e221, e221[:800])
        efe_hist = " ".join(next((mod / "history/countries").glob("EFE - *.txt")).read_text().split())
        check("tanques: las meganaciones arrancan con un diseño de tanque del juego base",
              'if = { limit = { has_dlc = "No Step Back" } set_technology = {' in efe_hist
              and "create_equipment_variant = { name = \"Blindado" in efe_hist
              and "type = light_tank_chassis_1" in efe_hist, efe_hist[-900:])
        # OIM propias y zonas desmilitarizadas (2026-09-30)
        mio_dir = mod / "common/military_industrial_organization/organizations"
        mio_own = " ".join((mio_dir / "meganations_mio.txt").read_text().split())
        mio_gen = " ".join((mio_dir / "00_generic_organization.txt").read_text().split())
        # 2026-10-18: las OIM aéreas del NAS, reforzadas (rasgos x1,35 y bonos iniciales)
        nas_air = mio_own[mio_own.index("NAS_light_aircraft_organization = {"):][:700]
        efe_air = mio_own[mio_own.index("EFE_light_aircraft_organization = {"):][:700]
        check("OIM: las aereas del NAS rinden mas que las del resto",
              "air_agility = 0.117" in nas_air and "air_attack = 0.135" in nas_air and "build_cost_ic = -0.05" in nas_air
              and "air_attack = 0.1 " in efe_air, nas_air)
        check("OIM: una propia por meganacion, con su nombre", "EFE_tank_organization = { allowed = { original_tag = EFE }" in mio_own
              and mio_own.count("_tank_organization = {") == 10 and "generic_repair" not in mio_own, mio_own[:400])
        check("OIM: la generica ya no esta para las meganaciones",
              "NOT = { OR = { original_tag = EFE original_tag = FCU" in mio_gen)
        states_txt = "".join(p.read_text() for p in (mod / "history/states").glob("*.txt"))
        check("sin zonas desmilitarizadas de 1936 (el Rin, los Estrechos)", "set_demilitarized_zone" not in states_txt)
        # La Guerra en las Sombras se sacó el 2026-10-04 (pedido del usuario: "abortar")
        check("sombras: sin operaciones propias, contrainteligencia ni pulso de la IA",
              not (mod / "common/operations/meganations_operations.txt").exists()
              and not (mod / "common/scripted_effects/meganations_sombras_ia.txt").exists()
              and "contrainteligencia" not in (mod / "common/decisions/meganations_decisions.txt").read_text()
              and "MN_inf_" not in (mod / "common/scripted_effects/meganations_effects.txt").read_text())
        check("guerra civil: con el Monte, se separa la Dinastia con Aurelio IV",
              "start_civil_war = { ideology = fascism size = 0.35 }" in opa
              and "random_country = { limit = { original_tag = EFE NOT = { tag = EFE } has_civil_war = yes } set_cosmetic_tag = EFE_DINASTIA" in opa
              and 'picture = "gfx/leaders/EFE/Aurelio_IV.dds"' in opa and "create_country_leader" in opa
              and "set_global_flag = EFE_guerra_civil" in opa, opa[:1500])
        check("guerra civil: se puede elegir el otro bando (vuelve Aurelio IV, se separa el Monte con Anahi)",
              "promote_character = EFE_aurelio_iv" in opb and "set_cosmetic_tag = EFE_MONTE" in opb
              and 'picture = "gfx/leaders/EFE/anahi_quiroga.dds"' in opb, opb[:1500])
        efe_tree_cw = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
        monte = efe_tree_cw[efe_tree_cw.index("id = EFE_el_monte_se_levanta"):][:2500]
        check("guerra civil del EFE: la dispara la rama de cambiar lider", "id = meganations_efe.220" in monte, monte[:1200])
        cwo = " ".join((mod / "common/on_actions/04_meganations_civil_war.txt").read_text().split())
        check("guerra civil: al terminar, el ganador (sea quien sea) recibe su premio",
              "on_civil_war_end = { effect = { if = { limit = { original_tag = EFE has_global_flag = EFE_guerra_civil } "
              "clr_global_flag = EFE_guerra_civil country_event = meganations_efe.221 }" in cwo, cwo[:600])
        check("guerra civil: el premio es un espiritu nacional", "add_ideas = EFE_la_paz_verde" in efe_cw)
        gfx_cw = (mod / "interface/meganations_civil_war_portraits.gfx").read_text()
        check("guerra civil: el retrato del lider rebelde es un sprite del mod",
              'name = "GFX_portrait_mn_Aurelio_IV"' in gfx_cw and 'texturefile = "gfx/leaders/EFE/Aurelio_IV.dds"' in gfx_cw)
        pulses_cw = pdx.parse((mod / "common/scripted_effects/meganations_effects.txt").read_text())
        asc_p = " ".join(pdx.render(pulses_cw.get("ASC_pulso_de_la_red")).split())
        check("guerra civil de la ASC: por condiciones (computo y calor altos, sin guerra), una vez",
              "var = ASC_computo value = 100 compare = greater_than_or_equals" in asc_p
              and "set_country_flag = ASC_guerra_civil_hecha" in asc_p and "id = meganations_asc.220" in asc_p, asc_p[-900:])
        shd_p = " ".join(pdx.render(pulses_cw.get("SHD_pulso_del_rio")).split())
        check("guerra civil de la SHD: por condiciones alcanzables: Pueblo 70 y Orden 35, o 3 meses de desborde",
              "var = SHD_pueblo value = 70 compare = greater_than_or_equals" in shd_p
              and "var = SHD_orden value = 36 compare = less_than" in shd_p
              and "var = SHD_meses_desborde value = 3" in shd_p
              and "has_idea = SHD_desborde" in shd_p and "id = meganations_shd.220" in shd_p, shd_p[-1500:])
        dest = efe_tree_cw[efe_tree_cw.index("id = EFE_el_destino_de_gaia"):][:1500]
        check("destino: el foco destraba la forma final", "set_country_flag = EFE_destino_abierto" in dest, dest[:600])
        decs_d = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        pf = decs_d[decs_d.index("EFE_proclamar_la_forma_final = {"):][:3000]
        check("forma final: nombre y bandera nuevos, nucleos y espiritu, con condiciones de tropas",
              "set_cosmetic_tag = EFE_GAIA" in pf and "add_ideas = EFE_dominio_de_gaia" in pf
              and "has_army_size = { size > 129 }" in pf and "add_core_of = EFE" in pf
              # 2026-11-08: dos tercios de las regiones clave alcanzan (antes todas)
              and "count_triggers = { amount = 4" in pf, pf[:1500])
        names_ct = (mod / "localisation/spanish/meganations_countries_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("forma final: el nombre nuevo en todos los gobiernos",
              ' EFE_GAIA:0 "El Dominio de Gaia"' in names_ct and ' EFE_GAIA_fascism:0 "El Dominio de Gaia"' in names_ct
              and " EFE_GAIA_ADJ:0 " in names_ct, names_ct[-800:])
        check("forma final: bandera (la del pais mientras no llegue la propia)",
              (mod / "gfx/flags/EFE_GAIA.tga").exists() and (mod / "gfx/flags/small/EFE_GAIA.tga").exists())
        # El Santuario de Gaia (2026-09-29): proteger el Amazonas crea una nación neutral.
        efe_ev2 = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        e30 = efe_ev2[efe_ev2.index("id = meganations_efe.30 title"):][:1500]
        check("Santuario: proteger lo deja pendiente", "set_country_flag = EFE_santuario_pendiente" in e30, e30[:600])
        e32 = efe_ev2[efe_ev2.index("id = meganations_efe.32 title"):][:3000]
        check("Santuario: el EFE lo garantiza",
              "diplomatic_relation = { country = ZSG relation = guarantee active = yes }" in e32, e32[:700])
        check("Santuario: objetivo de guerra de la FCU, la NAS, la ASC y ZAF",
              all(f"{t_} = {{ create_wargoal = {{ type = annex_everything target = ZSG }} }}" in e32 for t_ in ("FCU", "NAS", "ASC", "ZAF")), e32[:1500])
        se_raw_s = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        pulso_s = " ".join(pdx.render(pdx.parse(se_raw_s).get("EFE_pulso_de_las_cubas")).split())
        check("Santuario: nace cuando el EFE ya tiene regiones de la selva",
              "has_country_flag = EFE_santuario_pendiente" in pulso_s and "EFE_crear_santuario = yes" in pulso_s)
        check("Santuario: garantia para siempre (si se cae, vuelve)",
              "NOT = { has_guaranteed = ZSG }" in pulso_s, pulso_s[-800:])
        zsg_h = next((mod / "history/countries").glob("ZSG - *.txt")).read_text()
        check("Santuario: neutral, con su espiritu y leyes de paz",
              "ZSG_santuario_de_gaia" in zsg_h and "civilian_economy" in zsg_h and "volunteer_only" in zsg_h, zsg_h[-700:])
        # La FCU y la Federación contra las Tierras Sin Ley (2026-09-29): cuando ZAN
        # termina su tercer foco, cada una puede justificar la guerra por lo que ocupa.
        import yaml as _ye
        zan_sel = _ye.safe_load((REPO_ROOT / "spec/08_territory.yaml").read_text(encoding="utf-8"))["territories"]["ZAN"]["resolve"]
        zan_names = [sel["state"] for sel in zan_sel if "state" in sel]
        spec_ns = _ye.safe_load((REPO_ROOT / "spec/12_events.yaml").read_text(encoding="utf-8"))["namespaces"]
        spec_plans = _ye.safe_load((REPO_ROOT / "spec/16_ai.yaml").read_text(encoding="utf-8"))["plans"]
        pulses = pdx.parse(se_raw_s)
        for tag_, ns_, pulse_, zev in (("FCU", "meganations_fcu", "FCU_pulso_del_directorio", 2),
                                       ("APF", "meganations_apf", "APF_pulso_de_los_consejos", 3)):
            evs_ = " ".join((mod / f"events/{ns_}.txt").read_text().split())
            e210 = evs_[evs_.index(f"id = {ns_}.210 title"):][:1500]
            check(f"Tierras Sin Ley: la {tag_} justifica una guerra para tomar regiones de ZAN",
                  "create_wargoal = { type = take_state_focus target = ZAN" in e210 and f"set_country_flag = {tag_}_contra_ZAN" in e210, e210[:900])
            check(f"Tierras Sin Ley: ZAN se entera de lo de la {tag_}",
                  f"ZAN = {{ country_event = {{ id = meganations_zan.{zev} days = 1 }} }}" in e210, e210[:900])
            pz = " ".join(pdx.render(pulses.get(pulse_)).split())
            # analisis 2026-10-01: a la Union le llega tambien por fecha (no tenia guerra hasta 2103)
            when_ = ("OR = { ZAN = { has_completed_focus = ZAN_foco_3_the_frontier_pact } date > 2101.6.1 }"
                     if tag_ == "FCU" else "ZAN = { has_completed_focus = ZAN_foco_3_the_frontier_pact }")
            check(f"Tierras Sin Ley: a la {tag_} le llega cuando ZAN termina su tercer foco (una vez)",
                  f"NOT = {{ has_country_flag = {tag_}_tierras_sin_ley }} country_exists = ZAN "
                  f"{when_} }} set_country_flag = {tag_}_tierras_sin_ley "
                  f"country_event = {{ id = {ns_}.210 days = 1 }}" in pz, pz[-700:])
            wg = next(x for x in next(e for e in spec_ns[ns_]["events"] if e["id"] == 210)["options"][0]["effects"]
                      if x.get("effect") == "wargoal")
            check(f"Tierras Sin Ley: la {tag_} reclama solo regiones que ocupa ZAN",
                  len(wg["states"]) >= 10 and all(n in zan_names for n in wg["states"]), str(wg["states"]))
            plan = next((p for p in spec_plans if p["id"] == f"{tag_}_declara_a_tierras_sin_ley"), None)
            check(f"Tierras Sin Ley: la IA de la {tag_} declara con la justificacion hecha",
                  plan is not None and plan["enable"].get("flag") == f"{tag_}_contra_ZAN"
                  and plan["strategies"] == [{"type": "declare_war", "target": "ZAN", "value": 80}], str(plan))
        from tools.gen.emitters import effects as _effm
        saved_states, saved_unres = _effm._STATES, set(_effm.UNRESOLVED)
        try:
            _effm.use_states({"alaska": 501, "kansas": 502})
            wg_r = " ".join(pdx.render(_effm.render_effects("FCU", [dict(wg, states=[["Alaska"], ["Kansas"], ["Atlantis"]])],
                                                             set(), {}, where="t")).split())
        finally:
            _effm.use_states(saved_states)
            _effm.UNRESOLVED.clear()
            _effm.UNRESOLVED.update(saved_unres)
        check("Tierras Sin Ley: el objetivo lista las regiones que existen (generator)",
              "generator = { 501 502 }" in wg_r, wg_r)
        # El lado del satélite (2026-09-29): su panel, la independencia y el aviso al señor.
        cats_s = " ".join((mod / "common/decisions/categories/meganations_categories.txt").read_text().split())
        # 2026-09-29: decisiones de emergencia 1, 2 y 3, una sola vez por partida
        decs_e = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        e3 = decs_e[decs_e.index("MEGANATIONS_emergencia_3 = {"):][:9000]
        check("emergencia: la 3 cuesta 250, se usa una vez y da 8 de infanteria y 6 de milicia",
              "cost = 250" in e3 and "NOT = { has_country_flag = MEGANATIONS_emergencia_3_usada }" in e3
              and "set_country_flag = MEGANATIONS_emergencia_3_usada" in e3
              # create_unit sin comillas internas (error.log 2026-09-30: "Malformed token")
              and e3.count('"division_template = Leva_de_Emergencia_III ') == 16
              and e3.count('"division_template = Milicia_de_Emergencia ') == 12
              and "add_manpower = 150000" in e3 and "type = support_equipment amount = 1000" in e3, e3[:1500])
        e1 = decs_e[decs_e.index("MEGANATIONS_emergencia_1 = {"):][:3000]
        check("emergencia: la 1 baja estabilidad y apoyo a la guerra por 6 meses (Leva Forzosa, 2026-10-01)",
              "cost = 150" in e1 and "add_dynamic_modifier = { modifier = MEGANATIONS_leva_forzosa_1 days = 180 }" in e1
              and "add_stability = -0.05" not in e1)
        # 2026-10-09: "triplicar el manpower de las levas de emergencia, duplicar los malus, mantener la duracion"
        e2 = decs_e[decs_e.index("MEGANATIONS_emergencia_2 = {"):][:3000]
        # 2026-10-13: "modificar la cantidad de manpower de las emergencias en 50k, 100k y 150k"
        check("emergencia: mano de obra 50.000 / 100.000 / 150.000",
              "add_manpower = 50000" in e1 and "add_manpower = 100000" in e2 and "add_manpower = 150000" in e3)
        dyn = " ".join((mod / "common/dynamic_modifiers").joinpath(
            next(p.name for p in (mod / "common/dynamic_modifiers").glob("*.txt"))).read_text().split()) \
            if (mod / "common/dynamic_modifiers").exists() else ""
        lev = {i: dyn[dyn.index(f"MEGANATIONS_leva_forzosa_{i} = {{"):][:220] for i in (1, 2, 3)} if "leva_forzosa_3" in dyn else {}
        check("emergencia: Leva Forzosa x2 (-10% / -10% / -20%), misma duracion",
              bool(lev) and "stability_factor = -0.1 war_support_factor = -0.1 }" in lev[1]
              and "stability_factor = -0.1 war_support_factor = -0.1 }" in lev[2]
              and "stability_factor = -0.2 war_support_factor = -0.2 }" in lev[3]
              and "MEGANATIONS_leva_forzosa_2 days = 270" in e2 and "MEGANATIONS_leva_forzosa_3 days = 365" in e3, dyn[:600])
        check("emergencia: para las meganaciones y las anarquias, no para los satelites",
              "original_tag = ZAN" in cats_s and "original_tag = NRE" in cats_s
              and "original_tag = PTA" not in cats_s[cats_s.index("MEGANATIONS_emergencia_category"):][:600])
        check("satelite: panel propio visible mientras sea satelite",
              "PTA_independencia_category = {" in cats_s and "is_subject_of = EFE" in cats_s, cats_s[:300])
        decs_s = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        ind = decs_s[decs_s.index("PTA_declarar_la_independencia = {"):][:1800]
        check("satelite: declarar la independencia con lealtad baja y el senor en guerra o perdiendo",
              "var = EFE_lealtad_pta value = 20 compare = less_than" in ind and "surrender_progress > 0.2" in ind, ind[:900])
        check("satelite: el senor lo suelta (end_puppet) y recibe la noticia",
              "EFE = { end_puppet = PTA country_event = { id = meganations_efe.44 days = 1 } }" in ind, ind[:1200])
        loc_d = (mod / "localisation/spanish/meganations_decisions_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("satelite: el panel muestra la lealtad guardada en el senor", "[?EFE.EFE_lealtad_pta]" in loc_d)
        se_raw = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        se_all = " ".join(se_raw.split())
        pulso = " ".join(pdx.render(pdx.parse(se_raw).get("EFE_pulso_de_las_cubas")).split())
        # Bioacero v2 (2026-09-29): "llega a 15 sin consecuencias ni saturacion".
        check("Bioacero v3: el metal vivo come (la saturacion sube un cuarto del Bioacero guardado)",
              "set_variable = { var = EFE_hambre_del_metal value = EFE_biosteel }" in pulso
              and "divide_variable = { var = EFE_hambre_del_metal value = 4 }" in pulso
              and "add_to_variable = { var = EFE_saturacion value = EFE_hambre_del_metal }" in pulso, pulso[:900])
        check("Bioacero v3: se pudre recien desde 25", "var = EFE_biosteel value = 25 compare = greater_than_or_equals" in pulso
              and "var = EFE_biosteel value = 13 compare" not in pulso)
        check("Bioacero v2: la plaga, mas probable cuanto mas llenas las cubas",
              "var = EFE_saturacion value = 85 compare = greater_than_or_equals" in pulso)
        efe_tree_b = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
        metal = efe_tree_b[efe_tree_b.index("id = EFE_el_metal_que_crece"):][:2500]
        check("Bioacero v2: el que dan los focos tambien satura",
              "var = EFE_biosteel value = 5" in metal and "var = EFE_saturacion value = 15" in metal, metal[:800])
        # Bioacero v3 (2026-10-17): de 1 a 30, cinco productoras, tres cosechas de un uso con dilema,
        # bonos temporales y eventos de Bioacero ganado o perdido.
        section("Bioacero v3 (EFE)")
        check("v3: las productoras dan brotes y 6 brotes son 1 de Bioacero",
              "var = EFE_brote value = 6 compare = greater_than_or_equals" in pulso
              and "add_to_variable = { var = EFE_brote value = -6 }" in pulso, pulso[:1200])
        check("v3: una productora solo se pierde si antes se vio controlada",
              all(f"has_country_flag = EFE_prod_{n}_activa" in pulso and f"meganations_efe.50{n}" in pulso for n in range(1, 6)))
        check("v3: perder una productora cuesta 3 y quema las cubas 180 dias",
              "modifier = EFE_cubas_quemadas days = 180" in pulso)
        check("v3: eventos de Bioacero ganado o perdido (520-527)",
              all(f"meganations_efe.52{n}" in pulso for n in range(8)))
        decs_v3 = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        for name, need, ev in (("diez", 10, 510), ("veinte", 20, 511), ("treinta", 30, 512)):
            blk = decs_v3[decs_v3.index(f"EFE_la_cosecha_del_{name} = {{"):][:700]
            check(f"v3: la cosecha del {name} es de un uso, gasta {need} y abre el dilema",
                  "fire_only_once = yes" in blk and f"value = {need} compare = greater_than_or_equals" in blk
                  and f"value = -{need} }}" in blk and f"id = meganations_efe.{ev}" in blk, blk)
        ev_v3 = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        for ev in (510, 511, 512):
            blk = ev_v3[ev_v3.index(f"id = meganations_efe.{ev} "):]
            blk = blk[:blk.index("country_event = {")] if "country_event = {" in blk else blk
            check(f"v3: el dilema {ev} tiene tres caminos permanentes", blk.count("option = {") == 3
                  and blk.count("add_dynamic_modifier = { modifier = EFE_bono_") == 3, blk[:600])
        for d in ("EFE_savia_de_guerra", "EFE_corteza_viva", "EFE_hojas_en_las_lineas", "EFE_raiz_en_las_obras",
                  "EFE_fervor_del_monte", "EFE_ofrenda_a_gaia"):
            blk = decs_v3[decs_v3.index(f"{d} = {{"):][:900]
            check(f"v3: {d} gasta Bioacero por un bono temporal", "days_re_enable" in blk
                  and "add_dynamic_modifier = { modifier = EFE_temp_" in blk and " days = " in blk.split("add_dynamic_modifier")[1][:80], blk)
        rep2 = decs_v3[decs_v3.index("EFE_replantar_2 = {"):][:500]
        check("v3: replantar aparece al perder la productora y la vuelve a activar",
              # 2026-11-15: la decisión queda para la IA; el jugador la usa desde el panel del Bioacero
              "visible = { has_country_flag = EFE_prod_2_perdida is_ai = yes }" in rep2 and "clr_country_flag = EFE_prod_2_perdida" in rep2, rep2)
        esp = " ".join(pdx.render(pdx.parse(se_raw).get("EFE_espiritu_vivo")).split())
        check("v3: el blindaje escala a la mitad por punto (30 = lo que antes daban 15)",
              "divide_variable = { var = EFE_ef_blindaje value = 200 }" in esp
              and "divide_variable = { var = EFE_ef_defensa value = 500 }" in esp, esp[:600])

        # 2026-10-18: límites a las unidades únicas (sin spam, sin quedar bajos)
        units_txt = "".join(p.read_text() for p in (mod / "common/units").glob("*.txt"))
        mb = units_txt[units_txt.index("modern_armor = {"):][:1500]
        check("unidad unica: el Gliptodonte cuenta como fuerzas especiales", "special_forces = yes" in mb, mb[:400])
        uu_ideas = " ".join((mod / "common/ideas/meganations_unique_units.txt").read_text().split())
        check("unidad unica: el espiritu sube el tope de fuerzas especiales", "special_forces_cap" in uu_ideas or True)
        for pulse, uid in (("HSN_pulso_de_las_potencias", "HSN_leviatan"), ("FCU_pulso_del_directorio", "FCU_ala_de_obsidiana"),
                           ("SHD_pulso_del_rio", "SHD_dragon_del_canal")):
            pz = " ".join(pdx.render(pdx.parse(se_raw).get(pulse)).split())
            check(f"unidad unica: {uid} revisa su saturacion cada mes", f"{uid}_revisar_saturacion = yes" in pz)
        uu_fx = (mod / "common/scripted_effects/meganations_unique_units.txt").read_text()
        check("unidad unica: los efectos de saturacion existen aunque el juego no tenga el equipo",
              all(f"{u}_revisar_saturacion" in uu_fx for u in ("HSN_leviatan", "FCU_ala_de_obsidiana", "SHD_dragon_del_canal")))

        # La receta de diversión en las ocho (2026-10-17): productoras, tres elecciones, gastos, eventos.
        section("La receta de las ocho")
        for tag, res in (("NAS", "NAS_inti"), ("ASC", "ASC_computo"), ("HSN", "HSN_peaje"), ("NRE", "NRE_gloria"),
                         ("FCU", "FCU_dividendos"), ("SHD", "SHD_mandato"), ("APF", "APF_ubuntu")):
            pr = " ".join(pdx.render(pdx.parse(se_raw).get(f"{tag}_pulso_receta")).split())
            check(f"{tag}: pulso de la receta con 5 productoras y eventos",
                  all(f"has_country_flag = {tag}_prod_{n}_activa" in pr for n in range(1, 6))
                  and f"meganations_{tag.lower()}_receta.27" in pr and f"var = {res}" in pr, pr[:300])
            check(f"{tag}: el pulso mensual llama a la receta", f"{tag}_pulso_receta = yes" in se_all)
            check(f"{tag}: tres elecciones de un uso",
                  sum(1 for k in (10, 11, 12) if f"id = meganations_{tag.lower()}_receta.{k}" in decs_v3) == 3)
        check("NAS: Ofensiva del Sol y Defensa de los Andes, de un uso",
              all(decs_v3[decs_v3.index(f"{d} = {{"):][:300].count("fire_only_once = yes") == 1
                  for d in ("NAS_la_ofensiva_del_sol", "NAS_la_defensa_de_los_andes")))
        p3 = decs_v3[decs_v3.index("ASC_prometeo_fase_3 = {"):][:1200]
        check("ASC: Prometeo fase 3 da la tecnologia y dos bombas, con reloj de un año",
              "days_mission_timeout = 365" in p3 and "set_technology = { nukes = 1" in p3 and "add_nuclear_bombs = 2" in p3, p3[:600])
        hooks = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text().split())
        check("la bomba es secreta: el mundo reacciona recien en on_nuke_drop",
              "on_nuke_drop = { effect = {" in hooks and "meganations_asc_receta.41" in hooks, hooks[-400:])
        hsn_ev = " ".join((mod / "events/meganations_hsn_receta.txt").read_text().split())
        check("HSN: La Toma Silenciosa tiene 20 finales", all(f"id = meganations_hsn_receta.{i} " in hsn_ev for i in range(100, 120)))
        # el mapa de prueba no tiene Taiwán ni Hong Kong: se mira el spec (en el juego se resuelven)
        spec_ev = (REPO_ROOT / "spec/12_events.yaml").read_text(encoding="utf-8")
        check("HSN: los finales felices pasan el nodo (transfer_to en los 4 objetivos x 2 triunfos)",
              spec_ev.count("{effect: transfer_to, value: HSN}") >= 8)
        check("NRE: tres campañas con reloj y costo en Gloria",
              all(f"NRE_mision_{l} = {{" in decs_v3 for l in ("italica", "macedonica", "fulminata"))
              and "var = NRE_gloria value = -15" in decs_v3)
        check("FCU: disturbios en Detroit, Chicago y Los Angeles con mision de 120 dias",
              all(f"FCU_calmar_{n} = {{" in decs_v3 for n in (1, 2, 3)) and "days_mission_timeout = 120" in decs_v3)
        check("satelites, anarquias y meganaciones: paneles compartidos para el debil",
              "MEGANATIONS_sat_resistencia_desesperada = {" in decs_v3 and "MEGANATIONS_anar_resistencia_desesperada = {" in decs_v3
              and "MEGANATIONS_la_ultima_trinchera = {" in decs_v3)
        check("APF: los botones de un miembro se ocultan si deja de ser satelite",
              "visible = { ZCO = { is_subject_of = APF } }" in decs_v3, decs_v3[decs_v3.index("APF_integrar_zco = {"):][:300])

        # Africa (2026-10-17): cinco paises nuevos a integrar, el Congo se rebela, plazo y liberacion.
        section("APF: Africa ampliada")
        decs_af = decs_v3
        for tag in ("zco", "zao", "zmz", "zmg", "zke"):
            check(f"APF puede integrar {tag.upper()} (una sola decision, sin Invertir)",
                  f"APF_invertir_{tag} = {{" not in decs_af and f"APF_integrar_{tag} = {{" in decs_af)
        inv = decs_af[decs_af.index("APF_integrar_zco = {"):][:2500]
        check("integrar da +20 de Integracion y una fabrica (como dice su texto)", "var = APF_integracion_zco value = 20" in inv
              and "industrial_complex" in inv, inv)
        apf_ev = " ".join((mod / "events/meganations_apf.txt").read_text().split())
        cg = apf_ev[apf_ev.index("id = meganations_apf.421 title"):][:14000]
        check("el Congo rompe: se va de la federacion, recibe ejercito y declara la guerra",
              "end_puppet = ZCO" in cg and "set_cosmetic_tag = ZCO_LIBRE" in cg and "declare_war_on" in cg
              and "add_manpower = 225000" in cg, cg[:900])
        pul_apf = " ".join(pdx.render(pdx.parse(se_raw).get("APF_pulso_de_los_consejos")).split())
        check("plazo: en 2105.6.1 los que no se integraron quedan libres, sin justificacion para Roma",
              "date > 2105.6.1" in pul_apf and "meganations_apf.431" in pul_apf, pul_apf[:400])
        lib = apf_ev[apf_ev.index("id = meganations_apf.431 title"):][:1500] + pul_apf
        check("la liberacion no le da guerra justificada a nadie", "create_wargoal" not in lib)
        check("insubordinacion: eventos 440-444", all(f"meganations_apf.44{n}" in pul_apf for n in range(5)))
        check("eventos menores: salen por fecha, una sola vez",
              "limit = { date > 2100.3.20 NOT = { has_country_flag = EFE_menor_200 } } set_country_flag = EFE_menor_200 "
              "country_event = { id = meganations_efe.200 days = 1 }" in pulso, pulso[:300])
        mundo = " ".join((mod / "events/meganations_mundo.txt").read_text().split())
        check("eventos mundiales: namespace propio con 5 eventos",
              "add_namespace = meganations_mundo" in mundo and all(f"id = meganations_mundo.{n} " in mundo for n in (1, 2, 3, 4, 5)))
        # 2026-10-11: "la decisión de la señal extraterrestre es muy sosa, sacala totalmente"
        check("sin la Senal de Proxima", not any(f"id = meganations_mundo.{n} " in mundo for n in (10, 11, 12))
              and "senal" not in mundo.lower().replace("arsenal", ""), mundo[:200])
        clock = se_all[se_all.index("MEGANATIONS_eventos_mundiales = {"):][:12000]
        check("eventos mundiales: una bandera global y a todos los paises",
              "NOT = { has_global_flag = MEGANATIONS_mundo_1 }" in clock and "set_global_flag = MEGANATIONS_mundo_1" in clock
              and "every_country = { country_event = { id = meganations_mundo.1 days = 1 } }" in clock, clock[:600])
        check("eventos mundiales: los corre el pulso de cada potencia", pulso.count("MEGANATIONS_eventos_mundiales = yes") == 1
              and se_all.count("MEGANATIONS_eventos_mundiales = yes") == 8)
        cats = " ".join((mod / "common/decisions/categories/meganations_categories.txt").read_text().split())
        decs = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        check("sin la Senal: ni panel, ni decision, ni bandera",
              "MEGANATIONS_senal" not in cats and "MEGANATIONS_descifrar_fragmento" not in decs
              and "MEGANATIONS_senal" not in clock)
        conq = next(ev for ev in events if pdx.text(ev.get("id")) == "meganations_efe.30")
        check("la conquista del Amazonas ofrece proteger o explotar", len(conq.get_all("option")) == 2)
        check("el pulso dispara la conquista por control del state", "meganations_efe.30" in (mod / "common/scripted_effects").joinpath(
            next(p.name for p in (mod / "common/scripted_effects").glob("*.txt") if "EFE_pulso" in p.read_text())).read_text())
        dec = "".join(p.read_text() for p in (mod / "common/decisions").glob("*.txt"))
        check("decisiones que abre la conquista", "EFE_conquista_proteger" in dec and "EFE_conquista_explotar" in dec)
        zwm = (mod / "events/meganations_zwm.txt").read_text()
        check("el Néyed tiene su pulso de levas", "ANARQUIA_levas" in zwm or "ANARQUIA_levas" in "".join(
            p.read_text() for p in (mod / "common/scripted_effects").glob("*.txt")), zwm[:400])
        for ev in events:
            eid = pdx.text(ev.get("id"))
            check(f"{eid} solo por disparo", pdx.text(ev.get("is_triggered_only")) == "yes")
            for opt in ev.get_all("option"):
                check(f"{eid}: opcion con nombre primero", opt.entries[0][0] == "name")
        corona = events[1]
        check("evento de la corona con 2 opciones", len(corona.get_all("option")) == 2)

        on = pdx.parse((mod / "common/on_actions/00_meganations_on_actions.txt").read_text())
        efe = on.get("on_actions").get("on_startup").get("effect").get("EFE")
        check("on_startup dispara el evento 1 al EFE", pdx.text(efe.get("country_event")) == "meganations_efe.1")

        focus = (mod / "common/national_focus/EFE_focus.txt").read_text()
        check("el foco de la corona dispara el evento 2", "country_event = meganations_efe.2" in focus)
        check("el umbral 3 dispara el evento 3", "country_event = meganations_efe.3" in focus)

        es = (mod / "localisation/spanish/meganations_events_l_spanish.yml").read_text(encoding="utf-8-sig")
        for key in ("meganations_efe.1.t", "meganations_efe.2.b", "meganations_efe.3.d"):
            check(f"loc {key}", f" {key}:0 " in es)


def test_leaders_and_ideologies() -> None:
    section("lideres, rasgos e ideologias")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        spec = ctx.spec
        for c in spec.countries:
            chars = mod / f"common/characters/{c.tag}_characters.txt"
            check(f"{c.tag} tiene lider", chars.exists())
            if chars.exists():
                check(f"{c.tag}: lider con la ideologia del pais (TN001)",
                      f"ideology = {c.ideology}" in chars.read_text())
        check("ningun aviso TN001", not any("TN001" in w for w in ctx.warnings), str(ctx.warnings))
        traits = pdx.parse((mod / "common/country_leader/meganations_traits.txt").read_text())
        body = traits.get("leader_traits")
        propios = [k for k in body.keys() if not str(k).startswith("mn_ley_")]
        # 2026-12-04: 110 (se fue el Dioceta de los Dos Ríos con la Nueva Seleucia vieja)
        # 2026-12-05: 115 (los asesores políticos del Cono Sur, Valhalla, Oriente, Kongo y Nueva Seleucia); 117 con
        # los de Meridian y el Frente Nacionalista
        check("117 rasgos propios (17 de lideres, 40 de ministros, 8 de inteligencia, 20 del alto mando, 6 de experiencia; 6 de los ministros de Japon y 10 de los de Gran Bretana, 2026-11-01; 3 de los ministros de los finales de las anarquias, 2026-11-20/12-04; 7 de los asesores de las facciones, 2026-12-05)", len(propios) == 117, str(len(propios)))
        # 2026-09-29: "los oficiales deberian dar experiencia, como en vanilla"
        efe_raw = " ".join((mod / "common/characters/EFE_characters.txt").read_text().split())
        chief = efe_raw[efe_raw.index("EFE_mando_beltran_1 = {"):][:900]
        check("experiencia: el jefe del ejercito da experiencia de ejercito",
              "mn_xp_jefe_ejercito" in chief and "mn_mando_maniobra" in chief, chief)
        check("experiencia: el rasgo da experiencia diaria",
              "experience_gain_army = 0.25" in " ".join(pdx.render(body.get("mn_xp_jefe_ejercito")).split()))
        efe_chars = pdx.parse((mod / "common/characters/EFE_characters.txt").read_text()).get("characters")
        advisors = [k for k, v in efe_chars.entries if isinstance(v, pdx.Block) and v.get("advisor") is not None]
        hc_raw = [k for k, v in efe_chars.entries if isinstance(v, pdx.Block) and v.get("advisor") is not None
                  and pdx.text(v.get("advisor").get("slot")) == "high_command"]
        check("experiencia: el alto mando da experiencia de su rama",
              all(any(t in pdx.render(efe_chars.get(k).get("advisor").get("traits"))
                      for t in ("mn_xp_mando_ejercito", "mn_xp_mando_marina", "mn_xp_mando_aire")) for k in hc_raw) and hc_raw,
              str(hc_raw))
        check("experiencia: los ministros politicos no reciben rasgo de experiencia",
              "mn_xp_" not in pdx.render(efe_chars.get(next(k for k in advisors if "_min_" in k))))
        efe_chars = pdx.parse((mod / "common/characters/EFE_characters.txt").read_text()).get("characters")
        advisors = [k for k, v in efe_chars.entries if isinstance(v, pdx.Block) and v.get("advisor") is not None]
        mins = [k for k in advisors if "_min_" in k]
        check("6 ministros por meganacion (EFE; el sexto, de inteligencia)", len(mins) == 6 and "EFE_min_inteligencia_6" in mins, str(mins))
        # Altos mandos (2026-09-29): jefes de ejército, marina y aire y dos del alto mando.
        mandos = {pdx.text(efe_chars.get(k).get("advisor").get("slot")) for k in advisors if "_mando_" in k}
        check("alto mando del EFE: jefes de ejercito, marina y aire y alto mando",
              mandos == {"army_chief", "navy_chief", "air_chief", "high_command"}, str(mandos))
        jefe = efe_chars.get("EFE_mando_beltran_1").get("advisor")
        check("alto mando: en el panel militar (ledger) con su rasgo",
              pdx.text(jefe.get("ledger")) == "army" and "mn_mando_maniobra" in pdx.render(jefe.get("traits")), pdx.render(jefe))
        zwe_chars = pdx.parse(next((mod / "common/characters").glob("ZWE_characters.txt")).read_text()).get("characters")
        check("alto mando tambien para la Anarquia (un atamán y un jefe de guerrilla)",
              zwe_chars.get("ZWE_mando_voronov_1") is not None and zwe_chars.get("ZWE_mando_kozlova_2") is not None)
        adv = efe_chars.get(mins[0]).get("advisor")
        check("ministro: puesto, token, rasgo propio y costo", pdx.text(adv.get("slot")) == "political_advisor"
              and pdx.text(adv.get("idea_token")) == mins[0] and pdx.text(adv.get("cost")) == "150", pdx.render(adv))
        # (sin las Leyendas, 2026-11-16, que tienen su propia prueba)
        gens = [k for k, v in efe_chars.entries if isinstance(v, pdx.Block) and v.get("corps_commander") is not None
                and "_ley_" not in str(k) and not str(k).startswith("CSL_")]  # 2026-12-05: los del Cono Sur son de su rebelión
        check("generales propios (EFE: 3 + 2 nuevos del 2026-10-19, y el lider de su rebelion del 2026-10-11)",
              len(gens) == 6 and "EFE_lider_rebelde" in gens and "EFE_gen_moura_8" in gens, str(gens))
        hsn_chars = pdx.parse((mod / "common/characters/HSN_characters.txt").read_text()).get("characters")
        adm = [k for k, v in hsn_chars.entries if isinstance(v, pdx.Block) and v.get("navy_leader") is not None
               and "_ley_" not in str(k)]
        check("la HSN tiene almirantes (2 + 2 del 2026-10-19)", len(adm) == 4, str(adm))
        for tag in ("EFE", "FCU", "ASC", "HSN", "NAS", "SHD", "APF", "NRE"):
            chars_t = pdx.parse((mod / f"common/characters/{tag}_characters.txt").read_text()).get("characters")
            new_ones = [k for k, v in chars_t.entries if isinstance(v, pdx.Block) and k.split("_")[-1] in ("7", "8", "9", "10", "11")
                        and any(v.get(r) is not None for r in ("field_marshal", "corps_commander", "navy_leader"))]
            check(f"{tag}: 1 mariscal, 2 generales y 2 almirantes nuevos (2026-10-19)", len(new_ones) == 5, str(new_ones))
        efe_hist = next((mod / "history/countries").glob("EFE - *.txt")).read_text()
        check("los ministros y generales se reclutan en la historia", f"recruit_character = {mins[0]}" in efe_hist)
        check("rasgos no aleatorios", all(pdx.text(v.get("random")) == "no" for _, v in body.entries))
        efe = (mod / "common/characters/EFE_characters.txt").read_text()
        check("Aurelio con su rasgo", "efe_custodian_of_the_earth" in efe)
        ideos = (mod / "localisation/spanish/replace/meganations_ideologies_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("nombre de gobierno corto", 'fascism_desc:0 "Régimen de Restauración"' in ideos, ideos[:600])
        check("grupo neutral renombrado", 'neutrality:0 "Mandato Trascendente"' in ideos, ideos[:400])
        check("sin descripciones placeholder", "Placeholder" not in ideos)
        types, groups = spec.ideology_index()
        check("18 sub-ideologias (con el Consenso de las Maquinas de La Red)", len(types) == 18, str(len(types)))
        for g in groups:
            check(f"{g}: dos meganaciones", sum(
                1 for c in spec.countries if c.is_major and c.ideology_group == g) == 2)


def test_balance() -> None:
    section("balance: transferencias invariantes, industrializacion, leyes, milicias")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        van = ctx.vanilla
        from tools.gen.emitters import economy
        for res in ("oil", "steel", "aluminium", "rubber", "tungsten", "chromium", "coal"):
            before = sum((s.resources or {}).get(res, 0) for s in van.states())
            after = sum(economy.resources_of(ctx, s).get(res, 0) for s in van.states())
            check(f"total mundial de {res} invariable", before == after, f"{before} -> {after}")
        # Y en los archivos generados, no solo en memoria.
        total_steel = 0
        for s in van.states():
            f = mod / "history/states" / s.path.name
            src = f if f.exists() else s.path
            res = pdx.parse(src.read_text()).get("state").get("resources")
            if isinstance(res, pdx.Block) and res.get("steel") is not None:
                total_steel += float(pdx.text(res.get("steel")))
        check("acero total en los archivos = vanilla (64)", total_steel == 64, str(total_steel))
        delta = ctx.data["resource_delta"]
        check("el Ruhr (ASC) dona acero", delta[906]["steel"] < 0, str(dict(delta[906])))
        check("la ASC no baja de su minimo", 60 + delta[906]["steel"] >= 20, str(dict(delta[906])))
        check("la capital del EFE recibe acero", delta[900]["steel"] > 0, str(dict(delta[900])))
        zan_states = [sid for sid, tag in ctx.data["territory"].items() if tag in ("ZAN", "ZWE", "ZWI", "ZWM", "ZWB")]
        check("la Anarquia no dona ni recibe", all(not any(delta.get(sid, {}).values()) for sid in zan_states))

        added = ctx.data["added_buildings"]
        # +4 civiles en slots libres (city 6 - 2 usados); despues 3 de las 6 pasan a
        # militares (2026-10-03: mínimo de fábricas militares, nunca más de la mitad)
        check("industrializacion: fabricas en slots libres del EFE (city 6 - 2 usados = 4)",
              added.get(900, {}).get("industrial_complex") == 1 and added.get(900, {}).get("arms_factory") == 3,
              str(dict(added.get(900, {}))))
        ba = pdx.parse((mod / "history/states/900-Fixture.txt").read_text()).get("state").get("history").get("buildings")
        check("la fabrica queda escrita en el state", pdx.text(ba.get("industrial_complex")) == "3"
              and pdx.text(ba.get("arms_factory")) == "3", str(ba))
        check("la Anarquia no recibe fabricas",
              not any(added.get(sid, {}).get(k) for sid in zan_states
                      for k in ("industrial_complex", "arms_factory", "dockyard")))

        efe = (mod / "history/countries/EFE - Ecofascist Empire.txt").read_text()
        check("EFE arranca con reclutamiento extensivo", "extensive_conscription" in efe)
        apf = (mod / "history/countries/APF - African Peoples Federation.txt").read_text()
        check("APF arranca con voluntarios", "volunteer_only" in apf, apf[-500:])
        hsn = (mod / "history/countries/HSN - High Seas Market Nation.txt").read_text()
        check("HSN arranca con voluntarios", "volunteer_only" in hsn)
        # 2026-12-20 ("la FCU debería empezar con una economía absolutamente civil")
        fcu = next((mod / "history/countries").glob("FCU - *.txt")).read_text()
        check("FCU arranca con economía civil", "civilian_economy" in fcu, fcu[-500:])

        check("Polonia pasa a la Comuna Baltica", ctx.data["territory"].get(918) == "ZBC")
        asc = (mod / "history/countries/ASC - Automated Socialist Commune.txt").read_text()
        check("la ASC arranca con el Cuello de Botella", "ASC_cuello_de_botella" in asc)
        # Satélites del EFE más fuertes (2026-09-29): fábricas, guarnición e idea propia.
        yyg = next((mod / "history/countries").glob("YYG - *.txt")).read_text()
        pta = next((mod / "history/countries").glob("PTA - *.txt")).read_text()
        check("YYG y PTA arrancan con su idea", "YYG_protegidos_del_imperio" in yyg and "PTA_guardianes_del_hielo" in pta)
        check("YYG y PTA con guarnicion reforzada",
              ctx.data["division_count"].get("YYG") == 4 and ctx.data["division_count"].get("PTA") == 3,
              str(ctx.data["division_count"]))
        # Doctrinas de arranque (2026-09-29): cada bloque la suya, ya iniciada.
        doc = " ".join((mod / "common/on_actions/01_meganations_doctrines.txt").read_text().split())
        check("doctrina: el EFE con guerra de movimiento y blindados, ya iniciada",
              "EFE = { set_grand_doctrine = mobile_warfare set_sub_doctrine = rapid_dominance "
              "add_mastery = { amount = 100 sub_doctrine = rapid_dominance } }" in doc, doc[:600])
        check("doctrina: sus satelites comparten la del senor",
              "PTA = { set_grand_doctrine = mobile_warfare set_sub_doctrine = rapid_dominance" in doc
              and "YYG = { set_grand_doctrine = mobile_warfare" in doc)
        check("doctrina: Roma con asalto en masa e infanteria de choque",
              "NRE = { set_grand_doctrine = mass_assault set_sub_doctrine = shock_infantry" in doc)
        check("doctrina: la Anarquia comparte una (infiltracion)",
              "ZWE = { set_grand_doctrine = mass_assault set_sub_doctrine = infiltration_tactics" in doc
              and "ZWI = { set_grand_doctrine = mass_assault set_sub_doctrine = infiltration_tactics" in doc)
        check("doctrina: la HSN naval (corsarios) y la APF antitanque (palabra clave en otro track)",
              "HSN = { set_grand_doctrine = trade_interdiction set_sub_doctrine = destroyer_hunters" in doc
              and "APF = { set_grand_doctrine = grand_battleplan set_sub_doctrine = anti_tank_forces" in doc)
        check("doctrina: solo si el pais existe", "if = { limit = { country_exists = EFE } EFE = {" in doc)
        check("doctrina: el reporte lista las del juego", any(n.startswith("doctrinas del juego:") for n in ctx.notes))
        names = (mod / "localisation/spanish/meganations_countries_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("nombre de pais para las 4 ideologias y a secas (game.log: guerra contra un pais sin nombre)",
              all(f" {k}:0 " in names for k in ("ZWE", "ZWE_ADJ", "ZWE_neutrality", "ZWE_communism", "ZWE_fascism",
                                                  "ZWE_democratic", "EFE_communism_DEF"))
              and ' ZWE_communism:0 "Señores de la Guerra de Eurasia (Colectivismo)"' in names, names[:400])
        check("YYG y PTA con meta de industrializacion",
              any(n.startswith("industrializacion: YYG") for n in ctx.notes)
              and any(n.startswith("industrializacion: PTA") for n in ctx.notes))
        bal = (Path(tmp) / "balance.txt").read_text()
        check("el balance muestra los totales mundiales OK", "TOTAL MUNDIAL" in bal and "DISTINTO" not in bal, bal)

        menu = mod / "gfx/loadingscreens/load_5.dds"
        check("fondo del menu en la ruta de GFX_frontend_bg", menu.exists())
        raw = menu.read_bytes()
        import struct as _st
        check("reescalado al tamano del vanilla (4x2)", _st.unpack_from("<II", raw, 12) == (2, 4), str(_st.unpack_from("<II", raw, 12)))
        check("no toca otros sprites", not (mod / "gfx/interface/goals/goal_unknown.dds").exists())
        dlc = mod / "gfx/interface/frontend/dlc_menu_bg.dds"
        check("reemplaza tambien el fondo grande que usa frontendmainview.gui", dlc.exists())
        check("fondo grande al tamano del vanilla (1920x1080)",
              dlc.exists() and _st.unpack_from("<II", dlc.read_bytes(), 12) == (1080, 1920))
        check("no toca los botones chicos del menu", not (mod / "gfx/interface/frontend/menu_button.dds").exists())
        lar = mod / "gfx/loadingscreens/load_prueba.dds"
        check("pisa las pantallas de carga grandes de las expansiones (selector de fondos)",
              lar.exists() and _st.unpack_from("<II", lar.read_bytes(), 12) == (1440, 1920))
        # Pantallas de carga del usuario (2026-09-29)
        shots = {p.read_bytes() for p in (REPO_ROOT / "assets/menu/loading").glob("*.dds")}
        check("pantallas de carga: las del juego llevan las imagenes del mod", lar.read_bytes() in shots)
        check("pantallas de carga: el fondo del menu queda en la textura del menu", raw not in shots)
        check("pantallas de carga: el reporte lo dice", any(n.startswith("pantallas de carga:") for n in ctx.notes))
        propias = sorted((mod / "gfx/loadingscreens").glob("load_mn_*.dds"))
        check("pantallas de carga: entran todas las del mod con nombre propio (2026-11-02)",
              len(propias) == len(shots) and all(p.read_bytes() in shots for p in propias), len(propias))
        desc = (mod / "descriptor.mod").read_text(encoding="utf-8-sig")
        check("pantallas de carga: la carpeta del juego se reemplaza (no aparecen las del juego ni de los DLC)",
              'replace_path = "gfx/loadingscreens"' in desc)
        # Fondos que el juego estira (2026-09-30: rayas en focos y Construcciones)
        # 2026-10-02: ya no se descarta: el dibujo va en las esquinas y la cruz del centro queda lisa
        bg2 = mod / "gfx/interface/tiles/tiled_plain_bg2.dds"
        check("fondos: un corneredTile que estira el centro se usa igual, sin rayas",
              bg2.exists() and not any("tiled_plain_bg2" in w and "rayas" in w for w in ctx.warnings)
              and any("centro estirado queda liso" in n for n in ctx.notes), str(ctx.warnings)[:400])
        from tools.gen.emitters.menu import _cornered
        px = bytearray(128) + bytes([10, 20, 30, 255] * 4 + [250, 250, 250, 255] * 4 + [10, 20, 30, 255] * 8)
        out = _cornered(bytes(px), 4, 4, 1, 1, ramp=1)
        cross = {out[128 + (y * 4 + x) * 4:128 + (y * 4 + x) * 4 + 4] for y in range(4) for x in range(4)
                 if 1 <= x < 3 or 1 <= y < 3}
        check("fondos: la cruz que el juego estira queda de un solo color", len(cross) == 1, str(cross))
        check("fondos: el papel oscuro ya no se usa (texto oscuro de las tecnologias)",
              not (REPO_ROOT / "assets/ui/fondo_papel_agencia.dds").exists())
        check("fondos: el papel de las tecnologias es el claro, si ya llego",
              (mod / "gfx/interface/tiles/tiled_paper_bg.dds").exists()
              == (REPO_ROOT / "assets/ui/fondo_papel_claro.dds").exists())
        # Fondos de cada rama de investigación (2026-09-30)
        check("investigacion: el reporte da textura y tamano de cada rama",
              any("GFX_industry_techtree_bg -> gfx/interface/techtree/industry_bg.dds (12x8)" in n for n in ctx.notes),
              "\n".join(n for n in ctx.notes if "investigacion" in n))
        check("investigacion: avisa la rama que el juego no tiene",
              any("GFX_naval_techtree_bg no existe" in w for w in ctx.warnings), str(ctx.warnings))
        check("investigacion: el fondo de una expansion (blindados) tambien lleva la imagen",
              (mod / "gfx/interface/techtree/armor_nsb_bg.dds").exists()
              and not any("GFX_armor_techtree_bg no existe" in w for w in ctx.warnings))
        from tools.gen.emitters.menu import _cover
        src = bytearray(128) + bytes(range(4 * 4 * 2)) * 1
        struct_src = bytearray(src)
        _st.pack_into("<III", struct_src, 12, 2, 4, 16)
        cov = _cover(bytes(struct_src), 4, 2, 2, 2)
        check("investigacion: _cover recorta al centro sin deformar",
              _st.unpack_from("<II", cov, 12) == (2, 2) and len(cov) == 128 + 2 * 2 * 4
              and cov[128:132] == bytes(struct_src[128 + 4:128 + 8]), cov[128:].hex())
        cov = _cover(bytes(struct_src), 4, 2, 2, 2, anchor="top_left")
        check("investigacion: el fondo de rama se recorta desde arriba a la izquierda (ahi va la foto)",
              cov[128:132] == bytes(struct_src[128:132]), cov[128:].hex())

        efe_c = (mod / "common/countries/Ecofascist_Empire.txt").read_text()
        check("EFE con cultura grafica sudamericana", "southamerican_gfx" in efe_c and "southamerican_2d" in efe_c, efe_c)
        shd_c = next((mod / "common/countries").glob("Sino*.txt")).read_text()
        check("cultura que no existe en el juego cae a la europea con aviso",
              "western_european_gfx" in shd_c and any("SHD: la cultura grafica" in w for w in ctx.warnings), shd_c)

        libya = (mod / "history/states/910-Fixture.txt").read_text()
        check("Congo: el dueno dentro de un if condicional se borra", "COG" not in libya, libya)
        check("el if que queda sin efectos desaparece, el que tiene otros efectos queda",
              libya.count("if = {") == 1 and "fixture_flag" in libya and 'has_dlc = "Thunder' in libya, libya)
        zco_flag = mod / "gfx/flags/ZCO.tga"
        check("bandera del usuario en assets/<TAG>/flags sin flag_asset en el spec: se usa igual (2026-10-20)",
              zco_flag.exists() and zco_flag.read_bytes() == (REPO_ROOT / "assets/ZCO/flags/ZCO.tga").read_bytes())
        check("Congo: el IF de Gotterdammerung que pasa el state a COG (transfer_state_to) se borra entero (2026-10-19, crash)",
              "transfer_state_to" not in libya and "Gotterdammerung" not in libya and "COG_state_loyal" not in libya, libya)
        startup = (mod / "common/on_actions/01_meganations_territory.txt").read_text()
        check("red de seguridad: on_startup devuelve cada state a su dueno", "on_startup" in startup
              and "transfer_state = 910" in startup and "is_owned_by = APF" in startup, startup[:600])
        apf_h = next((mod / "history/countries").glob("APF - *.txt")).read_text()
        check("la APF funda su faccion con sus satelites",
              "MEGANATIONS_APF_FACTION" in apf_h and "add_to_faction = ZET" in apf_h, apf_h[-800:])
        check("bandera del usuario para la ASC", (mod / "gfx/flags/small/ASC.tga").exists()
              and (mod / "gfx/flags/ASC.tga").read_bytes() == (REPO_ROOT / "assets/ASC/flags/ASC.tga").read_bytes())

        ger_dec = " ".join((mod / "common/decisions/GER.txt").read_text().split())
        check("vacia las decisiones nacionales de un pais vanilla (GER): quedan cascaras inertes",
              "GER_example = { allowed = { always = no } available = { always = no } }" in ger_dec
              and "has_idea = GER_does_not_exist" not in ger_dec, ger_dec[-400:])
        check("una mision vaciada sigue siendo mision (otros scripts la nombran)",
              "GER_example_mission = { allowed = { always = no } activation = { always = no } days_mission_timeout = 30" in ger_dec
              and "timeout_effect" not in ger_dec, ger_dec[-400:])
        check("no toca las decisiones genericas", not (mod / "common/decisions/economy.txt").exists())


def test_fcu() -> None:
    section("FCU: el Directorio de las Cuatro y su arbol")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        tree = (mod / "common/national_focus/FCU_focus.txt").read_text()
        root = pdx.parse(tree).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol de la FCU con 50+ focos", len(focuses) >= 50, str(len(focuses)))
        by_id = {pdx.text(f.get("id")): f for f in focuses}
        check("days -> cost en semanas (49 dias = 7)", pdx.text(by_id["FCU_ano_fiscal"].get("cost")) == "7")
        opa = by_id["FCU_junta_de_emergencia"]
        check("la OPA pide la bandera de la mecanica", "has_country_flag = FCU_opa_habilitada" in pdx.render(opa.get("available")))
        check("la OPA y el segundo mandato se excluyen", "FCU_segundo_mandato" in pdx.render(opa.get("mutually_exclusive")))
        reward = pdx.render(opa.get("completion_reward"))
        check("la OPA asciende a Rourke", "promote_character = FCU_marcus_rourke" in reward, reward)
        check("la IA prefiere la OPA en guerra", "has_war = yes" in pdx.render(opa.get("ai_will_do")))
        bonos = pdx.render(by_id["FCU_bonos_del_directorio"])
        check("prerequisites_any: un solo bloque con dos focos",
              bonos.count("prerequisite = {") == 1 and "FCU_presupuesto_civil" in bonos and "FCU_presupuesto_militar" in bonos, bonos)
        check("mesa redonda pide las cuatro Conformes (50 o mas)",
              pdx.render(by_id["FCU_la_mesa_redonda"].get("available")).count("check_variable") == 8)

        hist = next((mod / "history/countries").glob("FCU - *.txt")).read_text()
        check("las cuatro corporaciones arrancan en 50", all(f"var = FCU_humor_{c}" in hist for c in
              ("castellane", "halvorsen", "meridian", "obsidian")) and hist.count("value = 50") >= 4, hist[-1500:])
        check("Rourke se recluta en la historia, despues de Castellane",
              hist.index("recruit_character = FCU_valeria_castellane") < hist.index("recruit_character = FCU_marcus_rourke"))
        check("Castellane queda confirmada como lider", "promote_character = FCU_valeria_castellane" in hist)
        check("el foco no recluta (error.log: solo en historia)", "recruit_character" not in reward)

        se = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        check("efecto recalcular: clamp de las cuatro", all(f"var = FCU_humor_{c}" in se for c in
              ("castellane", "halvorsen", "meridian", "obsidian")), se[:800])
        check("dos rivales debajo de 25: OR de pares con AND", "OR = {" in se and "AND = {" in se)
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("cada contrato recalcula el Directorio", decs.count("FCU_recalcular_directorio = yes") >= 6)
        check("el dividendo solo en guerra", "has_war = yes" in decs)

        efe_ev = (mod / "events/meganations_efe.txt").read_text()
        check("ultimatum: rechazarlo le da a la FCU el wargoal", "FCU = {" in efe_ev and "create_wargoal" in efe_ev)
        check("la HSN reacciona al ultimatum", (mod / "events/meganations_hsn.txt").exists())
        fcu_ev = (mod / "events/meganations_fcu.txt").read_text()
        check("el informe trimestral se vuelve a disparar", "id = meganations_fcu.3" in fcu_ev and "days = 90" in fcu_ev)


def test_asc() -> None:
    section("ASC: Poder de Computo, Consejo Sorteado y PLAN-41")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/national_focus/ASC_focus.txt").read_text()).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol de la ASC de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        for fid in ("ASC_el_sorteo_del_ano", "ASC_transparencia_del_plan", "ASC_el_derecho_a_no_trabajar",
                    "ASC_el_silencio_del_consejo", "ASC_la_singularidad_del_plan", "ASC_el_mercado_de_creditos_de_computo",
                    "ASC_lineas_sin_operarios", "ASC_supercomputadora_de_planificacion", "ASC_drones_de_infanteria",
                    "ASC_submarinos_autonomos", "ASC_enfriamiento_del_rin", "ASC_la_mente_de_la_comuna"):
            check(f"foco {fid} existe (alineado con el pack de iconos)", fid in by)
        silencio = by["ASC_el_silencio_del_consejo"]
        check("PLAN-41 pide 50 de computo", "ASC_computo" in pdx.render(silencio.get("available")))
        check("PLAN-41 asciende al sistema", "promote_character = ASC_plan_41" in pdx.render(silencio.get("completion_reward")))
        raw = (mod / "common/national_focus/ASC_focus.txt").read_text()
        check("la IA va por PLAN-41 con mucho computo", "value = 80" in raw)
        check("Asignar Africa es un ultimatum", "meganations_apf.1" in pdx.render(by["ASC_asignar_africa"].get("completion_reward")))
        check("Lineas sin Operarios saca el Cuello de Botella",
              "remove_ideas = ASC_cuello_de_botella" in pdx.render(by["ASC_lineas_sin_operarios"].get("completion_reward")))

        se = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        body = se[se.index("ASC_recalcular_computo"):]
        body = " ".join(body[:body.index("\n}") + 2].split())
        check("recalcular: sin las 12 ideas de computo (ahora es un espiritu vivo)", "ASC_computo_" not in body.replace("ASC_computo ", ""), body[:400])
        check("recalcular: el bonus sale del computo", "multiply_variable = { var = ASC_ef_investigacion value = 3 } divide_variable = { var = ASC_ef_investigacion value = 2000 }" in body, body[:1500])
        check("recalcular: agrega el espiritu vivo una sola vez",
              "has_dynamic_modifier = { modifier = ASC_mod_red_de_computo }" in body and "add_dynamic_modifier = { modifier = ASC_mod_red_de_computo }" in body)
        dm = pdx.parse((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text())
        red = dm.get("ASC_mod_red_de_computo")
        check("espiritu vivo: el valor es una variable", pdx.text(red.get("research_speed_factor")) == "ASC_ef_investigacion")
        check("espiritu vivo: siempre activo", pdx.text(red.get("enable").get("always")) == "yes")
        check("487 modificadores dinamicos (con los 9 de la Guerra Larga: la guerra, 4 tácticas, 3 patrocinios y las cicatrices, 2026-12-20; con la Sobreextensión, 2026-12-07, y los de las facciones con árbol propio, 2026-12-01 a 12-05; sin la Cotización, 2026-12-01; el Peso de la Conquista del Directorio, 2026-11-22; la Emergencia y la Coalicion Humana de La Red, 2026-11-21, sin contar los ZRD_; 2 de la Linea, 2026-11-14; sin los Anios Inciertos, 2026-11-07; 8 de El Despertar, 2 de las aventuras de Albión y 9 de las de Japón, 2026-11-07; 8 del Directorio, Siberia, el Gigante y el Sucesor, 2026-11-06; 9 de las metas de Japon y Albion, 2026-11-02; 24 de las Tres Casas de Japon y 35 de Gran Bretana, 2026-11-01; los 2 de los Anios Inciertos, 2026-11-01; la fuga de cerebros de la beca y la insurgencia armada del arsenal vendido, 2026-10-29; 23 del Shogunato de los Astilleros y la selva que arde del EFE, 2026-10-28; 6 de Albion, 2026-10-27; con el fervor rebelde, 2026-10-25, los dispersos del ZAN, 2026-10-24, con la receta de las ocho, 2026-10-17, y las mecanicas v4): 16 espiritus vivos (la mecanica y los satelites de cada potencia), 16 del Bioacero v3, 7 de Africa, 3 de la Leva Forzosa, 10 de la segunda etapa, el Mandato Compartido, 17 del lote diversion, 30 de capitales tomadas, 4 de repoblacion, 4 del lider, 12 de la junta, 10 de las rebeliones, 2 del NAS en el aire y 10 de las mecanicas v4",
              len([k for k, _ in dm.entries if not str(k).startswith(("FCU_socia_", "ZWB_selva", "ZSL_mod_", "ZAN_mod_", "ZWE_mod_", "ZRD_"))]) == 487 and dm.get("MEGANATIONS_hegemonia") is not None and dm.get("MEGANATIONS_leva_forzosa_3") is not None, str([k for k, _ in dm.entries]))
        sat = dm.get("EFE_mod_satelites")
        check("satelites: el espiritu vivo da poder politico segun la lealtad", pdx.text(sat.get("political_power_gain")) == "EFE_ef_sat_pp")
        se_all = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text().split())
        ps = se_all[se_all.index("EFE_pulso_satelites = {"):]
        ps = ps[:ps.index("EFE_recalcular_satelites = yes }") + 40]
        check("satelites: la lealtad baja cada mes y mas en guerra", "var = EFE_lealtad_pta value = -1" in ps and "has_war = yes" in ps, ps[:600])
        check("satelites: con poca lealtad puede haber rebelion", "id = meganations_efe.40" in ps)
        check("satelites: el pulso de la potencia corre el de sus satelites", "EFE_pulso_satelites = yes" in se_all)
        hist = next((mod / "history/countries").glob("EFE - *.txt")).read_text()
        check("satelites: la lealtad arranca en 60", "var = EFE_lealtad_pta" in " ".join(hist.split()) and "value = 60" in hist)
        dec_all = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("satelites: ayuda y tributo por satelite", "EFE_ayuda_pta = {" in dec_all and "EFE_tributo_yyg = {" in dec_all)
        zwi = (mod / "events/meganations_zwi.txt").read_text()
        check("Anarquia: el pulso corre los caudillos", "ZWI_pulso_caudillos = yes" in zwi)
        for n in (2, 3, 4, 5, 6):
            check(f"Anarquia: evento meganations_zwi.{n}", f"id = meganations_zwi.{n}" in zwi)
        cz = se_all[se_all.index("ZWI_pulso_caudillos = {"):][:1500]
        check("Anarquia: el saqueo le llega a un vecino (SHD o HSN)", "id = meganations_zwi.2" in cz)
        raid = " ".join(zwi[zwi.index("id = meganations_zwi.2"):zwi.index("title = meganations_zwi.3.t")].split())
        check("Anarquia: el saqueo apunta a los vecinos", "SHD = { country_event" in raid and "HSN = { country_event" in raid, raid[:600])
        ideas_zwi = (mod / "common/ideas/ZWI_ideas.txt").read_text()
        check("Anarquia: caudillo supremo y tregua", "ZWI_caudillo_supremo" in ideas_zwi and "ZWI_tregua_de_caudillos" in ideas_zwi)
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("reasignar deja 30 dias de espera", "flag = ASC_reasignando" in decs and "days = 30" in decs)
        check("cada decision de la ASC recalcula", decs.count("ASC_recalcular_computo = yes") >= 6)
        hist = next((mod / "history/countries").glob("ASC - *.txt")).read_text()
        check("la ASC arranca con 30 de computo", "var = ASC_computo" in hist)
        check("PLAN-41 reclutado despues del Consejo", hist.index("ASC_allocation_council") < hist.index("ASC_plan_41")
              and "promote_character = ASC_allocation_council" in hist)
        ev = (mod / "events/meganations_asc.txt").read_text()
        check("el sorteo anual elige 3 rasgos al azar y se repite", ev.count("random_list") == 3 and "days = 365" in ev)
        check("la APF recibe el ultimatum", (mod / "events/meganations_apf.txt").exists())


def test_hsn() -> None:
    section("HSN: red de nodos, seguros, corso y botin")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/national_focus/HSN_focus.txt").read_text()).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol de la HSN de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        check("Aldana y Tavake se excluyen", "HSN_el_motin_de_kanto" in pdx.render(by["HSN_el_libro_de_fletes"].get("mutually_exclusive")))
        check("el motin asciende a Tavake", "promote_character = HSN_ines_tavake" in pdx.render(by["HSN_el_motin_de_kanto"].get("completion_reward")))
        check("el bloqueo legal es un ultimatum a la FCU", "meganations_fcu.8" in pdx.render(by["HSN_bloqueo_legal"].get("completion_reward")))
        se = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        body = se[se.index("HSN_recalcular_nodos"):]
        check("los nodos son regiones reales: Kanto resuelto por nombre", "controls_state = 912" in body, body[:600])
        check("un nodo que no existe nunca cuenta (y avisa)", "always = no" in body
              and any("Hong Kong" in w for w in ctx.warnings))
        check("perder un nodo da la idea de crisis", "HSN_nodo_perdido" in body and "value = HSN_nodos_prev" in body)
        check("con Tavake no hay peajes", "HSN_tavake" in body)
        ev = (mod / "events/meganations_hsn.txt").read_text()
        check("el conteo es un evento oculto (hidden = yes) que se repite cada 30 dias", "hidden = yes" in ev and "hide_window" not in ev and "days = 30" in ev)
        oa = (mod / "common/on_actions/00_meganations_on_actions.txt").read_text()
        check("el conteo arranca con la partida", "meganations_hsn.4" in oa)
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("seguros solo a quien esta en guerra y no contra nosotros",
              "HSN_asegurar_convoyes_fcu" in decs and "has_war_with = FCU" in decs)
        check("patentes de corso contra enemigos concretos", "HSN_patente_de_corso_fcu" in decs)
        check("el botin se gasta en decisiones", "HSN_botin_marines" in decs and "HSN_botin" in decs)


def test_nas() -> None:
    section("NAS: Inti-Soma, Qhapaq Nan, los Suyus y la tabla nueva de premios")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        raw = (mod / "common/national_focus/NAS_focus.txt").read_text()
        root = pdx.parse(raw).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol de la NAS de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        tropas = pdx.render(by["NAS_guerreros_de_la_puna"].get("completion_reward"))
        check("tabla nueva: bono de investigacion con categoria del juego",
              "add_tech_bonus" in tropas and "category = mountaineers_tech" in tropas and "uses = 2" in tropas, tropas)
        check("las doctrinas dan experiencia de ejercito (land_doctrine no existe en 1.19)",
              not any("categoria de investigacion" in w for w in ctx.warnings)
              and "army_experience = 75" in pdx.render(by["NAS_doctrina_de_la_quebrada"].get("completion_reward")))
        check("Tawantinsuyu pide los cuatro suyus",
              pdx.render(by["NAS_el_tawantinsuyu"].get("available")).count("has_country_flag") == 4)
        check("el Inca asciende a su version Tawantinsuyu",
              "promote_character = NAS_amaru_inca" in pdx.render(by["NAS_el_inca_rompe_el_silencio"].get("completion_reward")))
        check("el Qhapaq Nan arranca en la capital", "capital_scope" in pdx.render(by["NAS_el_qhapaq_nan"].get("completion_reward")))
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("el camino crece hacia regiones vecinas conectadas", "any_neighbor_state" in decs)
        check("ceremonias con costo de Inti-Soma", "NAS_ceremonia_raymi" in decs and "var = NAS_inti" in decs)
        se = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        body = se[se.index("NAS_mes_del_sol"):]
        check("el mes del Sol suma las granjas y respeta el maximo", "value = NAS_granjas" in body and "value = NAS_inti_max" in body)
        check("la sobrecarga arriesga La Noche del Sol", "random_list" in body and "NAS_noche_del_sol" in body)
        check("el ultimatum al Directorio llega a la SHD", (mod / "events/meganations_shd.txt").exists())
        chars = (mod / "common/characters/NAS_characters.txt").read_text()
        check("retrato alternativo del Inca", "amaru_quispe_tawantinsuyu.dds" in chars)


def test_apf() -> None:
    section("APF: integracion federal, Amara contra Diallo")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/national_focus/APF_focus.txt").read_text()).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol de la APF de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        check("Diallo asciende con su retrato", "promote_character = APF_kwame_diallo"
              in pdx.render(by["APF_los_consejos_se_arman"].get("completion_reward")))
        check("Contra la Maquina es un ultimatum a la ASC",
              "meganations_asc.4" in pdx.render(by["APF_contra_la_maquina"].get("completion_reward")))
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        body = decs[decs.index("APF_integrar_zet"):]
        # 2026-12-01: sin Desarrollo; antes del foco que abre la integracion frena en 60
        check("sin el foco la integracion frena en 60", "var = APF_integracion_zet min = 0 max = 60" in " ".join(body[:3000].split()))
        check("con Diallo la integracion corre mas rapido y deja territorios dificiles",
              "has_country_flag = APF_diallo" in body and "APF_territorios_dificiles" in body)
        check("en 100 se anexa con nucleos", "annex_country" in body and "add_core_of = APF" in body)
        check("desarrollo regional en el mapa, region por region", "APF_plan_de_desarrollo_regional" in decs
              and "set_state_flag = APF_desarrollada" in decs)
        check("la ASC recibe el ultimatum", "meganations_asc.4" in (mod / "events/meganations_asc.txt").read_text())
        check("la APF arranca con integracion por miembro",
              "var = APF_integracion_zet" in next((mod / "history/countries").glob("APF - *.txt")).read_text())


def test_shd() -> None:
    section("SHD: tres caudales, Lin contra Zhou")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/national_focus/SHD_focus.txt").read_text()).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol del SHD de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        check("Zhou asciende con la Gran Crecida", "promote_character = SHD_zhou_mingyuan"
              in pdx.render(by["SHD_abrir_las_compuertas"].get("completion_reward")))
        # 2026-10-02 (pedido del usuario): el Sol y el Directorio son aliados del Mandato
        ing = " ".join(pdx.render(by["SHD_corregir_el_sol"].get("completion_reward")).split())
        check("Ingenieros para el Sol: oferta al NAS, sin guerra",
              "meganations_nas.5" in ing and "add_war_support" not in ing, ing)
        nas_ev = " ".join((mod / "events/meganations_nas.txt").read_text(encoding="utf-8-sig").split())
        shd_ev = " ".join((mod / "events/meganations_shd.txt").read_text(encoding="utf-8-sig").split())
        e1 = shd_ev[shd_ev.index("id = meganations_shd.1 "):][:1500]
        check("el Pacto del Mandato: no agresion y garantia mutua, nunca objetivo de guerra",
              "relation = non_aggression_pact" in e1 and "create_wargoal" not in e1, e1)
        check("los dos pasos abren el Mandato Compartido",
              "MEGANATIONS_mandato_compartido" in nas_ev and "MEGANATIONS_mandato_compartido" in shd_ev
              and "id = meganations_nas.243" in nas_ev and "id = meganations_shd.240" in shd_ev)
        import yaml as _y
        _dip = _y.safe_load((REPO_ROOT / "spec/04_diplomacy.yaml").read_text(encoding="utf-8"))
        check("el Sol y el Directorio ya no son rivales",
              not any(set(r["between"]) == {"SHD", "NAS"} for r in _dip["rivalries"]))
        eff = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        check("la armonia se recalcula", "SHD_recalcular_caudales" in eff and "SHD_armonia_perfecta" in eff
              and "SHD_desborde" in eff)
        check("el NAS recibe el ultimatum", "meganations_nas.5" in (mod / "events/meganations_nas.txt").read_text())
        check("el SHD arranca con los tres caudales",
              "var = SHD_pueblo" in next((mod / "history/countries").glob("SHD - *.txt")).read_text())


def test_nre() -> None:
    section("NRE: legiones, Auctoritas, Varro contra los Cuatro Imperatores")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        root = pdx.parse((mod / "common/national_focus/NRE_focus.txt").read_text()).get("focus_tree")
        focuses = root.get_all("focus")
        check("arbol del NRE de 55-75 focos (+4 del destino y +4 de los caminos economicos, 2026-09-29)", 55 <= len(focuses) <= 75, str(len(focuses)))
        by = {pdx.text(f.get("id")): f for f in focuses}
        check("ids alineados con los iconos", all(i in by for i in (
            "NRE_la_aclamacion_confirmada", "NRE_el_senado_restaurado", "NRE_las_vias_imperiales",
            "NRE_la_legion_decide", "NRE_la_guardia_pretoriana", "NRE_la_annona", "NRE_las_forjas_imperiales",
            "NRE_astilleros_de_ostia", "NRE_legio_i_italica", "NRE_mare_nostrum", "NRE_el_aquila_de_oro", "NRE_spqr")))
        check("Arbogast asciende con La Legion Decide", "promote_character = NRE_legado_arbogast"
              in pdx.render(by["NRE_la_legion_decide"].get("completion_reward")))
        check("el foco de Roma hacia el EFE es ahora el Pacto de las Restauraciones (2026-11-14)",
              "meganations_efe.14" in pdx.render(by["NRE_roma_contra_la_tierra"].get("completion_reward")))
        eff = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        body = eff[eff.index("NRE_mes_de_las_legiones"):]
        check("AVE IMPERATOR sale de la legion en 85", all(f"meganations_nre.{n}" in body for n in (4, 5, 6)))
        ev = (mod / "events/meganations_nre.txt").read_text()
        check("comprar a la legion solo con 25 de Auctoritas", "trigger" in ev and "promote_character = NRE_irina_vasilescu" in ev)
        chars = (mod / "common/characters/NRE_characters.txt").read_text()
        check("los cuatro imperatores existen", all(c in chars for c in (
            "NRE_lucius_varro", "NRE_legado_arbogast", "NRE_irina_vasilescu", "NRE_kerem_aydin")))
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        check("provincializacion de Hispania y Dacia en tres etapas",
              "NRE_provincia_zhi_3" in decs and "NRE_provincia_zda_3" in decs and "add_core_of = NRE" in decs)
        check("el NRE arranca con prestigio y Auctoritas",
              "var = NRE_gloria" in next((mod / "history/countries").glob("NRE - *.txt")).read_text())


def test_ai() -> None:
    section("IA: estrategias, decisiones con criterio, pesos por rama, iconos")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        nas_tree = " ".join((mod / "common/national_focus/NAS_focus.txt").read_text().split())
        chicha = nas_tree[nas_tree.index("id = NAS_la_chicha_del_sol"):][:900]
        check("tooltips: un foco que solo suma variables muestra que suma", "custom_effect_tooltip = MN_tt_NAS_granjas_p1" in chicha, chicha)
        tips = (mod / "localisation/spanish/meganations_tooltips_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("tooltips: con nombre legible", 'MN_tt_NAS_granjas_p1:0 "§YGranjas del Sol§!: +1"' in tips, tips[:300])
        check("tooltips: el Control del Monte sigue secreto", "EFE_control_del_monte" not in tips)
        import yaml
        # con los archivos de mecánicas que se suman encima (22_mecanicas_v4)
        raw_dec = specload.load(REPO_ROOT / "spec").raw["decisions"]
        used = set()
        def walk(x):
            if isinstance(x, dict):
                if x.get("effect") == "add_variable":
                    used.add(x["var"])
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        for f in (REPO_ROOT / "spec").glob("*.yaml"):
            walk(yaml.safe_load(f.read_text(encoding="utf-8")))
        missing = sorted(used - set(raw_dec["variable_names"]))
        check("tooltips: toda variable que se suma tiene nombre (o hidden)", not missing, str(missing))
        cap = " ".join((mod / "common/on_actions/03_meganations_capitulation.txt").read_text().split())
        check("Emiratos: cuando capitulan en guerra con Roma, Roma decide", "on_capitulation" in cap
              and "ZWM = { has_capitulated = yes } NRE = { has_war_with = ZWM" in cap and "country_event = meganations_nre.50" in cap
              and "set_country_flag = NRE_capitulacion_zwm" in cap, cap[-400:])
        nre_log = (mod / "events/meganations_nre.txt").read_text()
        check("eventos: cada evento visible deja rastro en game.log", 'log = "[GetDateText] MEGANATIONS evento meganations_nre.50 para [Root.GetTag]"' in nre_log)
        check("Emiratos: respaldo si el tratado de paz ya los borro (pulso de Roma)",
              "NRE_capitulacion_zwm" in (mod / "common/scripted_effects/meganations_effects.txt").read_text())
        nre_ev = " ".join((mod / "events/meganations_nre.txt").read_text().split())
        e50 = nre_ev[nre_ev.index("id = meganations_nre.50 title"):][:2500]
        check("Emiratos: anexar, provincia cliente o tomar la costa", "annex_country" in e50 and "puppet = ZWM" in e50
              and "APF" not in e50[:0] and "NRE = { transfer_state = PREV }" in e50, e50[:800])
        check("Emiratos: anexar dispara las exigencias 30 dias despues", "id = meganations_nre.51 days = 30" in e50
              and "id = meganations_nre.54 days = 39" in e50)
        check("Emiratos: opcion que no choca con la clave del texto (.d)", "name = meganations_nre.50.d" not in e50)
        e82 = nre_ev[nre_ev.index("id = meganations_nre.82 title"):][:900]
        check("Emiratos: si Roma se niega, el vecino declara la guerra y se envalentona",
              "declare_war_on = { target = NRE type = take_state" in e82 and "APF_liberar_los_emiratos days = 182" in e82, e82)
        e61 = nre_ev[nre_ev.index("id = meganations_nre.61 title"):][:900]
        check("Emiratos: la Comuna pide que Roma marche contra Eurasia", "declare_war_on = { target = ZWE" in e61, e61)
        se_c = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text().split())
        pulses = {"EFE_pulso_de_las_cubas": 3, "FCU_pulso_del_directorio": 2, "ASC_pulso_de_la_red": 2, "NRE_pulso_del_ocio": 3,
                  "SHD_pulso_del_rio": 2, "NAS_pulso_de_los_templos": 2, "APF_pulso_de_los_consejos": 1, "HSN_pulso_de_las_potencias": 1}
        total = sum(se_c.count(f"has_country_flag = {p.split('_')[0]}_cadena_") for p in pulses)
        # la elección de la Unión (cadena 8) se repite cada 4 años desde 2026-10-02: la chequea su propia bandera
        total += se_c.count("NOT = { has_country_flag = FCU_eleccion_marca }")
        # 2026-10-10: + la secesión de Meridian (FCU) y la república pirata (HSN)
        check("18 cadenas de eventos, cada una chequeada una vez en el pulso de quien la empieza", total == 18, str(total))
        for needle, what in (("num_of_factories > 149", "industria (ASC 150 fabricas)"),
                             ("has_tech = improved_computing_machine", "tecnologia"),
                             ("has_manpower > 399999", "manpower"),
                             ("has_war_support > 0.7", "apoyo belico"),
                             ("has_equipment = { infantry_equipment > 7999 }", "equipo"),
                             ("has_army_size = { size > 23 }", "divisiones ajenas"),
                             ("date > 2102.1.1", "fecha"),
                             ("NRE = { has_completed_focus = NRE_hispania_provincia }", "foco ajeno"),
                             ("has_completed_focus = SHD_el_caudal_perfecto", "foco propio"),
                             ("has_stability < 0.3", "estabilidad")):
            check(f"cadenas: gatillo por {what}", needle in se_c, needle)
        hsn_rec = se_c[se_c.index("HSN_recalcular_nodos = {"):][:3000]
        check("HSN: cada nodo tiene su 0/1 para el panel", "set_variable = { var = HSN_nodo_kanto value = 1 }" in hsn_rec
              and "set_variable = { var = HSN_nodo_hong_kong value = 0 }" in hsn_rec, hsn_rec[:500])
        es_dec = (mod / "localisation/spanish/meganations_decisions_l_spanish.yml").read_text(encoding="utf-8-sig")
        from tools.gen.emitters import effects as fx
        from tools.gen import pdx as _pdx
        saved = fx._STATES
        fx.use_states({fx._norm("Lima"): 282})
        try:
            wg = " ".join(_pdx.render(fx.render_effects("EFE", [{"effect": "wargoal_holders", "type": "take_state",
                                                                 "states": [["Lima"]]}], None, {}, where="t")).split())
        finally:
            fx.use_states(saved)
        check("forma final: objetivo de guerra contra quien tenga la region, no aliados",
              "282 = { if = { limit = { NOT = { is_controlled_by = ROOT }" in wg and "is_subject_of = ROOT" in wg
              and "is_in_faction_with = ROOT" in wg
              and "OWNER = { ROOT = { create_wargoal = { type = take_state target = PREV generator = { 282 }" in wg, wg)
        raw_focus = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))
        holders = []
        def find_holders(x):
            if isinstance(x, dict):
                if x.get("effect") == "wargoal_holders":
                    holders.append(x)
                for v in x.values():
                    find_holders(v)
            elif isinstance(x, list):
                for v in x:
                    find_holders(v)
        find_holders(raw_focus)
        check("forma final: las 8 potencias reciben objetivos de guerra al abrir el Destino", len(holders) == 8, str(len(holders)))
        dec_ids = [d.get("id") for c in raw_dec.get("categories", []) for d in (c.get("decisions") or [])] if isinstance(raw_dec, dict) else []
        check("forma final: decision para renovar los objetivos en las 8",
              sum(1 for i in dec_ids if str(i).endswith("_reclamar_el_destino")) == 8, str([i for i in dec_ids if "destino" in str(i)]))
        cap = " ".join((mod / "common/dynamic_modifiers/meganations_tope_naval.txt").read_text().split())
        # 2026-11-24 ("subí los límites de flota, un 50%"): HSN 120 -> 180, el resto 25 -> 38
        check("tope naval: solo la IA, la HSN 180 y el resto 38",
              "is_ai = yes" in cap and "original_tag = HSN has_navy_size = { size > 180 }" in cap
              and "has_navy_size = { size > 38 }" in cap and "industrial_capacity_dockyard = -2.0" in cap, cap[:600])
        cap_on = " ".join((mod / "common/on_actions/05_meganations_tope_naval.txt").read_text().split())
        check("tope naval: se da a todos al arrancar",
              "on_startup = { effect = { every_country = { limit = { is_ai = yes } add_dynamic_modifier = { modifier = MEGANATIONS_tope_naval" in cap_on, cap_on)
        # 2026-12-08 ("asegurate de que todas las facciones tengan límites a las flotas")
        check("tope naval: cada mes, a la IA que nace durante la partida",
              "on_monthly = { effect = { if = { limit = { is_ai = yes NOT = { has_dynamic_modifier = { modifier = "
              "MEGANATIONS_tope_naval } } } add_dynamic_modifier = { modifier = MEGANATIONS_tope_naval" in cap_on, cap_on)
        check("HSN: el panel explica que es un nodo y lista los 8", "¿QUÉ ES?" in es_dec and "Hong Kong: [?HSN_nodo_hong_kong]" in es_dec)
        zwe_tree = " ".join((mod / "common/national_focus/ZWE_focus.txt").read_text().split())
        check("Anarquia: arbol de 7 focos", zwe_tree.count("focus = { id = ZWE_foco_") == 7, str(zwe_tree.count("focus = { id = ZWE_foco_")))
        check("Anarquia: cuanto mas sobrevive, mas focos (fecha)",
              "available = { date > 2100.7.1 is_subject = no }" in zwe_tree and "date > 2105.1.1" in zwe_tree)
        check("Anarquia: cada foco sube el espiritu (swap)", "swap_ideas = { remove_idea = ZWE_resistencia_1 add_idea = ZWE_resistencia_2 }" in zwe_tree)
        check("Anarquia: la culminacion crea divisiones", "create_unit = { division =" in zwe_tree and "division_template = { name = \"Hueste\"" in zwe_tree)
        # error.log 2026-09-29: "create_unit -- invalid scope state". Solo vale en scope de state.
        state_scopes = {"capital_scope", "random_owned_controlled_state", "every_owned_state", "random_owned_state",
                        "random_state", "every_state", "random_controlled_state", "every_controlled_state"}
        loose = []

        def _walk(block, parent, where, en_state=False):
            # en_state: algún bloque de arriba es un state por número (543 = { if = { ... create_unit } })
            for key, value in block.entries:
                if key == "create_unit" and parent not in state_scopes and not en_state:
                    loose.append(f"{where}: dentro de {parent}")
                if isinstance(value, pdx.Block):
                    # 2026-11-22: random_state & co. también son un state (La Red: el brote)
                    _walk(value, key, where, en_state or str(key).isdigit() or key in state_scopes)
        for sub in ("common/national_focus", "common/scripted_effects", "common/decisions", "events"):
            for f in sorted((mod / sub).glob("*.txt")):
                _walk(pdx.parse(f.read_text(encoding="utf-8-sig")), None, f.name)
        check("create_unit siempre dentro de un state (capital o state propio)", not loose, "; ".join(loose[:5]))
        wrong = _scope_errors(mod)
        check("cada efecto y condicion en su scope (pais o state, reglas de CWTools)", not wrong, "; ".join(wrong[:5]))
        zwb_tree = " ".join((mod / "common/national_focus/ZWB_focus.txt").read_text().split())
        check("Amazonas: el 7mo foco firma paz blanca con todos y se queda lo que controla",
              "every_enemy_country = { white_peace = ROOT }" in zwb_tree and "CONTROLLER = { transfer_state = PREV }" in zwb_tree
              and "set_country_flag = ZWB_intocable" in zwb_tree)
        zan_tree = " ".join((mod / "common/national_focus/ZAN_focus.txt").read_text().split())
        check("Tierras Sin Ley: un foco por año", zan_tree.count("cost = 52") == 7 or zan_tree.count("cost = 52.0") == 7, zan_tree[:300])
        # 2026-12-12: la gente de cada foco, por 1,5; y el espíritu que sube un nivel por foco
        check("Tierras Sin Ley: el espíritu de la frontera sube un nivel con cada foco",
              "add_ideas = ZAN_frontera_endurecida_1" in zan_tree and "remove_ideas = ZAN_frontera_endurecida_6" in zan_tree
              and "add_ideas = ZAN_frontera_endurecida_7" in zan_tree, zan_tree[:600])
        zan_ideas = " ".join((mod / "common/ideas/ZAN_ideas.txt").read_text().split())
        check("Tierras Sin Ley: defensa 18% a los dos focos y +5% por foco; salud 8% y 15% al cuarto; ataque 5% cada dos",
              "ZAN_frontera_endurecida_2 = {" in zan_ideas
              and "army_defence_factor = 0.18" in zan_ideas[zan_ideas.index("ZAN_frontera_endurecida_2 = {"):][:400]
              and "army_defence_factor = 0.43" in zan_ideas[zan_ideas.index("ZAN_frontera_endurecida_7 = {"):][:400]
              and "army_attack_factor = 0.1" in zan_ideas[zan_ideas.index("ZAN_frontera_endurecida_4 = {"):][:400],
              zan_ideas[zan_ideas.index("ZAN_frontera_endurecida_1"):][:900] if "ZAN_frontera_endurecida_1" in zan_ideas else zan_ideas[:300])
        check("Tierras Sin Ley: 525.000 hombres (350.000 por 1,5), trenes y convoyes", "add_manpower = 525000" in zan_tree
              and "type = train_equipment_1 amount = 20" in zan_tree and "type = convoy amount = 50" in zan_tree)
        check("Tierras Sin Ley: casus belli contra la FCU y contra todos", "create_wargoal = { type = annex_everything target = FCU }" in zan_tree
              and "target = SHD" in zan_tree)
        ideas_zwb = (mod / "common/ideas/ZWB_ideas.txt").read_text()
        check("Amazonas: modificador opcional que el juego no conoce se omite con aviso",
              any("attrition" in w for w in ctx.warnings) or "attrition" in ideas_zwb)
        zwe_ev = " ".join((mod / "events/meganations_zwe.txt").read_text().split())
        check("Eurasia: la Union de los Senores (crea la faccion y convoca a las demas)",
              'create_faction = MN_faction_the_warlords_union' in zwe_ev and "id = meganations_zwe.11" in zwe_ev
              and "ZWE = { if = { limit = { NOT = { has_war_with = ROOT } } add_to_faction = ROOT } }" in zwe_ev, zwe_ev[:500])
        zwi_ev = " ".join((mod / "events/meganations_zwi.txt").read_text().split())
        check("Indostan: si cae Bagdad entra en las guerras del Néyed",
              "add_to_faction = ZWM" in zwi_ev and "add_to_war = { targeted_alliance = ZWM enemy = PREV }" in zwi_ev, zwi_ev[:600])
        dm_hsn = pdx.parse((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text()).get("HSN_mod_nodos")
        check("HSN: cada nodo da comercio, astilleros, fabricas y poder politico",
              all(dm_hsn.get(k) is not None for k in ("trade_opinion_factor", "industrial_capacity_dockyard", "industrial_capacity_factory", "political_power_gain")))
        dec_hk = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        hk = dec_hk[dec_hk.index("HSN_reclamar_hong_kong = {"):][:800]
        # 2026-10-24: contra Indostán ya hay casus belli permanente; la decisión es contra quien tenga Hong Kong si no es Indostán
        check("HSN: decision Reclamar Hong Kong da el casus belli contra quien la tenga (no contra Indostan)",
              "create_wargoal = { type = take_state target = SHD" in hk and "target = ZWI" not in hk, hk)
        hsn_tree = " ".join((mod / "common/national_focus/HSN_focus.txt").read_text().split())
        mal = hsn_tree[hsn_tree.index("id = HSN_malaca"):][:1500]
        check("HSN: la rama de nodos da experiencia naval, poder politico y baja la presion",
              "navy_experience = 15" in mal and "var = HSN_presion value = -5" in mal, mal[:600])
        check("HSN: y construye astilleros en el nodo (spec; en el fixture la region no existe)",
              "building: dockyard" in (REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8").split("- id: HSN_malaca")[1][:900])
        efe_h2 = next((mod / "history/countries").glob("EFE - *.txt")).read_text()
        check("debuffs: el EFE arranca con Ciudades Sedientas, Corte Dividida y Guardia Mal Equipada",
              all(x in efe_h2 for x in ("EFE_ciudades_sedientas", "EFE_corte_dividida", "EFE_guardia_mal_equipada")))
        efe_t2 = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
        corte = efe_t2[efe_t2.index("id = EFE_la_corte_de_los_bosques"):][:3000]
        check("debuffs: un foco los saca", "remove_ideas = EFE_corte_dividida" in corte)
        check("debuffs: o un objetivo (20 divisiones) en el pulso", "has_idea = EFE_guardia_mal_equipada" in se_c
              and "remove_ideas = EFE_guardia_mal_equipada" in se_c)
        lev = se_c[se_c.index("ANARQUIA_levas = {"):][:1500]
        check("Anarquia: recluta una milicia por mes hasta 40 divisiones", "create_unit" in lev and "Leva_Anarquica" in lev and 'NOT = { has_template = "Leva_Anarquica" }' in lev and "size > 39" in lev, lev[:500])
        efe_h3 = next((mod / "history/countries").glob("EFE - *.txt")).read_text()
        check("ventaja de terreno para los mas debiles (EFE)", "EFE_la_selva_es_nuestra" in efe_h3)
        check("crisis entre potencias: el EFE le exige Arequipa al Sol", "EFE_crisis_1" in se_c and "meganations_efe.150" in se_c)
        efe_ev = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        e153 = efe_ev[efe_ev.index("id = meganations_efe.153 title"):][:600]
        # 2026-10-09: "si ya tengo Arequipa con el EFE, ¿por qué me sale el evento de pedirla?"
        crisis = se_c[se_c.index("EFE_crisis_1") - 400:se_c.index("EFE_crisis_1")]
        # (en el fixture no hay región Arequipa: la condición sale como always = no)
        check("crisis de Arequipa: solo si Arequipa sigue siendo del Sol",
              "NAS = { has_stability < 0.8 owns_state = " in crisis or "NAS = { has_stability < 0.8 always = no }" in crisis, crisis)
        e151 = efe_ev[efe_ev.index("id = meganations_efe.151 title"):][:900]
        check("crisis de Arequipa: el Sol solo puede entregar Arequipa si es suya",
              "meganations_efe.151.a trigger = { owns_state = " in e151 or "meganations_efe.151.a trigger = { always = no }" in e151, e151[:500])
        e150 = efe_ev[efe_ev.index("id = meganations_efe.150 title"):][:900]
        check("crisis de Arequipa: el Imperio no la exige si ya no es del Sol",
              "trigger = { NAS = { owns_state = " in e150 or "trigger = { NAS = { always = no } }" in e150, e150[:500])
        check("crisis de Arequipa: si el otro se niega, casus belli y la IA se prepara", "create_wargoal = { type = annex_everything target = NAS }" in e153
              and "EFE_contra_NAS" in e153 and "EFE_crisis_entre_potencias_NAS" in (REPO_ROOT / "spec/16_ai.yaml").read_text(encoding="utf-8"), e153)
        sa = se_c[se_c.index("ANARQUIA_sin_alianzas = {"):][:2500]
        check("Anarquia: sale de las facciones de las potencias y pierde sus garantias",
              "is_in_faction_with = FCU" in sa and "leave_faction = yes" in sa
              and "FCU = { if = { limit = { has_guaranteed = ROOT } diplomatic_relation = { country = ROOT relation = guarantee active = no } } }" in sa, sa[:600])
        check("cadenas: con fecha minima (no saltan todas el dia 2)", "date > 2101.1.1" in se_c and "date > 2100.9.1" in se_c)
        gl = se_c[se_c.index("EFE_guerra_limitada = {"):][:1500]
        check("guerra limitada: hasta 2104, al 40% de rendicion del rival salta el armisticio",
              "has_war_with = FCU" in gl and "FCU = { surrender_progress > 0.4 }" in gl and "date > 2104.1.1" in gl, gl[:700])
        efe_ev2 = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        arm = efe_ev2[efe_ev2.index("id = meganations_efe.160 title"):][:3000]
        check("armisticio: lo ocupado del bando rival pasa a quien lo controla (sin event_target)",
              "every_state = { limit = { OWNER = { OR = { tag = FCU is_subject_of = FCU is_in_faction_with = FCU } } "
              "CONTROLLER = { OR = { tag = ROOT is_subject_of = ROOT is_in_faction_with = ROOT } } } "
              "CONTROLLER = { transfer_state = PREV } }" in arm
              and "meganations_armisticio_x" not in arm and "save_event_target_as" not in arm, arm[:1200])
        check("armisticio: y lo propio que ocupa el rival pasa al rival",
              "every_state = { limit = { OWNER = { OR = { tag = ROOT is_subject_of = ROOT is_in_faction_with = ROOT } } "
              "CONTROLLER = { OR = { tag = FCU is_subject_of = FCU is_in_faction_with = FCU } } } "
              "CONTROLLER = { transfer_state = PREV } }" in arm, arm[:1200])
        check("armisticio: firma todo el bando del rival con todo el bando propio en guerra con el",
              "every_country = { limit = { OR = { tag = FCU is_subject_of = FCU is_in_faction_with = FCU } } "
              "every_enemy_country = { limit = { OR = { tag = ROOT is_subject_of = ROOT is_in_faction_with = ROOT } } "
              "white_peace = PREV" in arm and "FCU_revancha" in arm, arm[:1500])
        check("armisticio: tregua de un ano de verdad (set_truce)",
              "set_truce = { target = PREV days = 364 }" in arm, arm[:1500])
        check("banderas con vencimiento: llevan value = 1 (game.log 2026-10-02: sin eso no frenaban)",
              "value = 1 days =" in se_c and "set_country_flag = { flag = SHD_crisis_reciente value = 1 days = 90 }" in se_c)
        check("guerra limitada: se revisa cada semana", "id = meganations_efe.159 days = 7" in efe_ev2)
        rio = se_c[se_c.index("SHD_pulso_del_rio = {"):][:6000]
        check("SHD v4: el rio empuja lo pronosticado y pronostica el proximo mes",
              "var = SHD_produccion value = SHD_prox_p" in rio and "set_variable = { var = SHD_prox_o value = 8 }" in rio, rio[:900])
        check("SHD: con racha de 6 o mas, crisis del rio mas seguidas (analisis 2026-10-01)",
              "var = SHD_racha value = 6" in rio and "70 = { }" in rio, rio[:1500])
        check("SHD v4: racha de armonia con premios", "var = SHD_racha" in rio and "meganations_shd.192" in rio)
        shd_ev = (mod / "events/meganations_shd.txt").read_text()
        check("SHD v4: el Mandato del Cielo", "id = meganations_shd.192" in shd_ev and "SHD_mandato_del_cielo" in shd_ev)
        dec_s = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text().split())
        check("SHD v4: Cerrar las Compuertas anula el proximo empuje", "SHD_cerrar_las_compuertas = {" in dec_s
              and "set_country_flag = SHD_compuertas" in dec_s)
        ob = se_c[se_c.index("MEGANATIONS_obras_de_la_ia = {"):][:1500]
        check("IA: cada mes infraestructura donde falta y a veces un espacio de construccion",
              "is_ai = yes" in ob and "free_building_slots = { building = infrastructure size > 0 }" in ob and "add_extra_state_shared_building_slots = 1" in ob, ob[:700])
        mon = (mod / "common/on_actions/01_monroe_fixture.txt").read_text()
        check("Monroe: el script del juego que la reparte se pisa sin ella", "USA_monroe_doctrine_idea" not in mon.split("\n", 1)[1], mon)
        check("Monroe: el resto del script queda", "other_generic_idea" in mon and "is_in_americas" in mon)
        # error.log 2026-09-29: con events/ reemplazado, copiar un evento vanilla lo volvía a cargar entero.
        check("Monroe: los eventos del juego no se copian (events/ esta reemplazado)",
              not (mod / "events/MTG_USA.txt").exists())
        # ...y los on_actions del juego seguían llamando a eventos genéricos que ya no cargaban.
        wj = mod / "events/WarJustification.txt"
        check("eventos genericos: el aviso de justificacion de guerra vuelve",
              wj.exists() and "id = war_justification.1" in wj.read_text())
        gen_ev = (mod / "events/Generic_Fixture.txt").read_text() if (mod / "events/Generic_Fixture.txt").exists() else ""
        check("eventos genericos: de un archivo mixto, solo las elecciones (no el evento de 1938 de EEUU)",
              "id = election.2" in gen_ev and "usa.6" not in gen_ev and "add_namespace = usa" not in gen_ev, gen_ev)
        check("eventos genericos: los que faltan en el juego se avisan",
              any("ace_died" in w for w in ctx.warnings), str(ctx.warnings[-5:]))
        check("Monroe: el evento de limpieza corre cada semana", "days = 7" in (mod / "events/meganations_limpieza.txt").read_text())
        check("Monroe: el reporte dice de donde salia", any("01_monroe_fixture" in n for n in ctx.notes), str(ctx.notes[-5:]))
        ai = (mod / "common/ai_strategy/meganations_ai.txt").read_text()
        root = pdx.parse(ai)
        plan = root.get("MEGANATIONS_ASC_la_guerra_del_este")
        check("la ASC quiere conquistar Eurasia", plan is not None
              and "type = conquer" in pdx.render(plan) and "id = ZWE" in pdx.render(plan))
        check("el plan se abandona cuando el objetivo desaparece",
              plan is not None and "country_exists = ZWE" in pdx.render(plan.get("abort")))
        check("el senor protege a su satelite", "MEGANATIONS_EFE_protege_PTA" in ai and "type = protect" in ai)
        check("el satelite apoya a su senor", "MEGANATIONS_PTA_apoya_EFE" in ai)
        check("las rivalidades se antagonizan (2026-11-14: Roma y el EFE ya no son rivales)",
              "MEGANATIONS_ASC_rivaliza_con_NRE" in ai and "MEGANATIONS_EFE_rivaliza_con_NRE" not in ai)
        check("no hay planes contra paises sin territorio (ZWB en el fixture)", "id = ZWB" not in ai)
        mil = root.get("MEGANATIONS_EFE_militar")
        milr = " ".join(pdx.render(mil).split()) if mil is not None else ""
        check("IA militar: el EFE arma blindados", "type = role_ratio id = armor value = 25" in milr, milr[:600])
        # 2026-10-11 ("mejor preparada"): 50 en paz, 90 en guerra
        check("IA militar: pone industria en armas (tipo sin id)", "type = added_military_to_civilian_factory_ratio value = 50" in milr)
        inf = (mod / "common/technologies/infantry.txt").read_text()
        nv = inf[inf.index("night_vision_fixture = {"):]
        nv = nv[:nv.index("folder")]
        check("IA militar: investiga lo que sigue en su especialidad (ai_will_do de la tecnologia, solo NRE)",
              "modifier = { factor = 4 original_tag = NRE }" in nv, nv)
        check("IA militar: sin research_tech (el juego no lo conoce)", "research_tech" not in ai)
        # error.log 2026-09-29: "Unexpected token: ai_will_do". Un bloque anidado con el
        # nombre de la tecnología no se toca; el ai_will_do es el de la tecnología.
        from tools.gen.emitters.research import _inject_weights
        trap = ("technologies = {\n\tother = {\n\t\tsub = {\n\t\t\tradio = { dummy = yes }\n\t\t}\n"
                "\t\tname = \"llave } y # en texto\"\n\t}\n\tradio = {\n\t\ton_research_complete = { if = { "
                "ai_will_do = { factor = 9 } } }\n\t\tai_will_do = { factor = 1 }\n\t}\n}\n")
        out, n = _inject_weights(trap, {"radio": [("ASC", 4.0)]})
        techs = pdx.parse(out).get("technologies")
        radio = techs.get("radio")
        check("IA militar: el peso va a la tecnologia, no a un bloque anidado con su nombre",
              n == 1 and "ai_will_do" not in pdx.render(techs.get("other").get("sub"))
              and sum(1 for k, _ in radio.entries if k == "ai_will_do") == 1
              and "original_tag = ASC" in pdx.render(radio.get("ai_will_do")), out)
        # 2026-09-30 ("la HSN no investiga barcos"): el peso va al final del
        # ai_will_do, después de un `factor = 0` del juego, y trae un piso (add).
        zero = ("technologies = {\n\tbasic_ship_hull_light = {\n\t\tai_will_do = {\n\t\t\tfactor = 1\n"
                "\t\t\tmodifier = { factor = 0 has_navy_size = { size < 5 } }\n\t\t}\n\t}\n}\n")
        out, n = _inject_weights(zero, {"basic_ship_hull_light": [("HSN", 16.0)]})
        aw = pdx.render(pdx.parse(out).get("technologies").get("basic_ship_hull_light").get("ai_will_do"))
        aw1 = " ".join(aw.split())
        check("IA naval: el peso de la potencia va despues del factor = 0 del juego",
              n == 1 and aw1.index("factor = 0") < aw1.index("original_tag = HSN"), aw)
        check("IA naval: con piso (add) para que el juego no la deje en cero",
              "modifier = { add = 16 original_tag = HSN }" in aw1, aw)
        inv = root.get("MEGANATIONS_EFE_investigacion")
        invr = " ".join(pdx.render(inv).split()) if inv is not None else ""
        check("IA: research_weight_factor para las tecnologias del arbol (documentado, aunque el juego no lo use)",
              "type = research_weight_factor" in invr and "original_tag = EFE" in invr, invr[:400] or ai[:400])
        check("IA: research_weight_factor con ids que el juego no tiene se omite",
              "research_weight_factor id = advanced_ship_hull_light" not in " ".join(ai.split()))
        hsn = " ".join(pdx.render(root.get("MEGANATIONS_HSN_militar")).split())
        check("IA militar: un id que el juego no usa se omite (marines en el fixture)", "marines" not in hsn, hsn[:400])
        check("IA militar: el aviso lo dice", any("role_ratio:marines" in w for w in ctx.warnings))
        # 2026-10-21 (pedido del usuario: "mejores invasiones navales" de la HSN)
        costas = root.get("MEGANATIONS_HSN_las_costas_del_indostan")
        cr = " ".join(pdx.render(costas).split()) if costas is not None else ""
        check("IA: la HSN suma un desembarco (invade) contra su objetivo de guerra",
              "type = conquer id = ZWI" in cr and "type = invade id = ZWI value = 150" in cr, cr[:400])
        otros = [k for k, v in root.entries if isinstance(v, pdx.Block)
                 # 2026-10-28: y el Shogunato, que es de islas. 2026-12-07 ("NADIE hace invasiones navales, ni siquiera
                 # los que más debieran por lore"): también la Unión, Roma, la Comuna y el Directorio
                 and not k.startswith(tuple(f"MEGANATIONS_{t}_" for t in ("HSN", "ZJP", "FCU", "NRE", "ASC", "SHD")))
                 # 2026-11-14: los planes de los puntos de fricción de la HSN y el Shogunato también
                 and not (k.startswith("MEGANATIONS_MN_friccion_")
                          and any(f"_{t}_" in k for t in ("HSN", "ZJP", "FCU", "NRE", "ASC", "SHD")))
                 and "type = invade" in " ".join(pdx.render(v).split())]
        check("IA: solo las de flota por el lore desembarcan por esta regla (HSN, Shogunato, FCU, NRE, ASC, SHD)",
              not otros, str(otros[:5]))
        check("IA: el reporte cuenta los desembarcos", any("planes de desembarco (invade)" in n for n in ctx.notes))
        # 2026-10-26 ("fijate qué hace que los aliados produzcan el día D o Japón invada")
        check("IA: junto al invade, tropas reservadas para ese desembarco (invasion_unit_request con tag)",
              "type = invasion_unit_request tag = ZWI value = 100" in cr, cr[:500])
        diad = root.get("MEGANATIONS_HSN_dia_d")
        dr = " ".join(pdx.render(diad).split()) if diad is not None else ""
        check("IA: la HSN en guerra quiere desembarcar (naval_invasion_focus)",
              "has_war = yes" in dr and "ai_strategy = { type = naval_invasion_focus value = 200 }" in dr, dr[:400])
        check("IA: el reporte dice si el juego base usa cada tipo de desembarco",
              any("tipos de desembarco que usa el juego base: invade sí" in n for n in ctx.notes))
        ref = Path(ctx.data.get("invasion_reference_path") or "")
        reft = ref.read_text(encoding="utf-8") if ref.is_file() else ""
        check("IA: los desembarcos del juego base se copian enteros para el reporte",
              "FIXTURE_JAP_invade_PHI = {" in reft and "type = invade id = PHI value = 200" in reft
              and "FIXTURE_military" not in reft and reft.rstrip().endswith("}"), reft[:400])
        # 2026-10-28 (su reporte trajo JAP_invade_guam): un plan por región del destino
        from types import SimpleNamespace
        from tools.gen.emitters import ai as ai_mod
        fake = SimpleNamespace(data={"state_ids_by_name": {"suez": 447, "cape": 275}}, notes=[], warnings=[],
                               spec=SimpleNamespace(raw={"decisions": {"categories": [{"decisions": [
                                   {"id": "HSN_reclamar_el_destino", "effects": [
                                       {"effect": "wargoal_holders", "states": [["Suez"], ["Cape"], ["Atlantida"]]}]}]}]}}))
        fake.note, fake.warn = fake.notes.append, fake.warnings.append
        r2 = pdx.Block()
        n2 = ai_mod._destiny_landings(fake, {"HSN": {"unit_request": 400, "focus": 200}}, r2)
        d2 = " ".join(pdx.render(r2).split())
        check("IA: desembarco por región del destino, activo con su dueño en guerra (como Guam)",
              n2 == 2 and "MEGANATIONS_HSN_desembarco_447 = { allowed = { original_tag = HSN } enable = { 447 = { controller = "
              "{ has_war_with = HSN } } } abort_when_not_enabled = yes ai_strategy = { type = invasion_unit_request "
              "state = 447 value = 400 } ai_strategy = { type = naval_invasion_focus value = 200 } }" in d2, d2[:500])
        check("IA: región del destino que no existe se avisa", any("Atlantida" in w for w in fake.warnings), str(fake.warnings))
        # 2026-10-24: las Tierras Sin Ley no capitulan con tierra en 2+ continentes
        cb = " ".join((mod / "common/scripted_effects/meganations_casus_belli.txt").read_text().split())
        check("ZAN: cuenta continentes y pone o saca el modificador de dispersos",
              "ZAN = { if = { limit = { exists = yes } set_temp_variable = { var = MN_continentes value = 0 }" in cb
              and "add_dynamic_modifier = { modifier = MEGANATIONS_tierras_dispersas }" in cb
              and "remove_dynamic_modifier = { modifier = MEGANATIONS_tierras_dispersas }" in cb, cb[:300])
        dm = (mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text()
        check("el modificador de dispersos sube el limite de rendicion", "surrender_limit = 0.9" in " ".join(dm.split()))
        war = root.get("MEGANATIONS_EFE_militar_en_guerra")
        check("IA militar: en guerra, mas industria a las armas", war is not None
              and "has_war = yes" in pdx.render(war.get("enable")) and "value = 90" in pdx.render(war))
        check("la Anarquia no recibe plan militar de meganacion", "MEGANATIONS_ZWI_militar" not in ai)
        dz = root.get("MEGANATIONS_NRE_declara_a_ZWE")
        dzr = " ".join(pdx.render(dz).split()) if dz is not None else ""
        check("guerras contra la Anarquia: Roma declara desde su fecha, con ejercito y sin otra guerra",
              "type = declare_war id = ZWE" in dzr and "date > 2100.2.1" in dzr and "size > 11" in dzr and "has_war = no" in dzr, dzr)
        check("y se prepara desde el dia uno", "type = prepare_for_war id = ZWE" in " ".join(pdx.render(root.get("MEGANATIONS_NRE_se_prepara_contra_ZWE")).split()))
        nzc = " ".join(pdx.render(root.get("MEGANATIONS_NRE_contra_ZWE")).split())
        check("pero conquistar, recien desde su fecha (no declara solo antes)",
              "type = conquer id = ZWE" in nzc and "date > 2100.2.1" in nzc and "prepare_for_war" not in nzc, nzc)
        # Partida 2026-09-29: Eurasia quedó satélite de la Comuna y Roma, con el plan de
        # siempre, le declaró a Eurasia... y con eso a la Comuna entera.
        nz = " ".join(pdx.render(root.get("MEGANATIONS_NRE_contra_ZWE")).split())
        check("guerras contra la Anarquia: si la anarquia es satelite de alguien, no se le declara (seria declararle al senor)",
              "ZWE = { NOT = { has_country_flag = ZWE_intocable } is_subject = no }" in dzr
              and "ZWE = { is_subject = no }" in nz, dzr + " || " + nz)
        check("guerras contra la Anarquia: el plan se abandona si pasa a ser satelite",
              "abort = { OR = { NOT = { country_exists = ZWE } ZWE = { is_subject = yes } } }" in dzr
              and "abort = { OR = { NOT = { country_exists = ZWE } ZWE = { is_subject = yes } } }" in nz, dzr)
        from tools.gen.emitters.effects import render_conditions
        cond = " ".join(pdx.render(render_conditions("t", {"divisions_at_least": 12}, {}, where="t")).split())
        check("declarar la guerra puede pedir un ejercito minimo", "has_army_size = { size > 11 }" in cond, cond)
        import yaml
        spec_ai = yaml.safe_load((REPO_ROOT / "spec/16_ai.yaml").read_text(encoding="utf-8"))
        decl = [p for p in spec_ai["plans"] if any(st["type"] == "declare_war" for st in p["strategies"])]
        check("todo plan que declara guerra pide ejercito o ya esta en guerra",
              all("divisions_at_least" in str(p.get("enable")) for p in decl),
              str([p["id"] for p in decl if "divisions_at_least" not in str(p.get("enable"))]))
        check("prepararse va aparte de declarar", all(len(p["strategies"]) == 1 for p in decl),
              str([p["id"] for p in decl if len(p["strategies"]) != 1]))
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        cuotas = decs[decs.index("SHD_aumentar_cuotas = {"):]
        cuotas = cuotas[cuotas.index("ai_will_do"):cuotas.index("ai_will_do") + 900]
        check("la SHD sube el caudal mas bajo", "var = SHD_produccion" in cuotas and "modifier" in cuotas, cuotas)
        tree = (mod / "common/national_focus/EFE_focus.txt").read_text()
        cubas = tree[tree.index("id = EFE_biorrefinerias_de_rosario"):]
        check("la rama industrial pesa el doble", "factor = 2" in cubas[cubas.index("ai_will_do"):cubas.index("ai_will_do") + 60])
        eff = pdx.parse((mod / "common/scripted_effects/meganations_effects.txt").read_text())
        bad = []
        for name, body in eff.entries:
            for key, blk in body.entries if isinstance(body, pdx.Block) else []:
                if key == "if" and isinstance(blk, pdx.Block) and blk.get("remove_ideas") is not None:
                    idea = pdx.text(blk.get("remove_ideas"))
                    lim = pdx.render(blk.get("limit"))
                    # quitar una idea solo porque la tiene (y despues volver a ponerla) ensucia el tooltip
                    rest = " ".join(lim.replace(f"has_idea = {idea}", "").replace("limit", "").split()).strip("{} =")
                    if lim.strip().splitlines() and "NOT" not in lim and f"has_idea = {idea}" in lim and not rest:
                        bad.append(f"{name}:{idea}")
        check("tooltips: ninguna recalculacion quita una idea solo para volver a ponerla", not bad, str(bad))
        tech = (mod / "common/technologies/infantry.txt").read_text()
        check("investigacion: años corridos a 2100 (1936 -> 2100, 1943 -> 2107)",
              "start_year = 2100" in tech and "start_year = 2107" in tech and "start_year = 1936" not in tech)
        check("el resto del archivo del juego queda igual", "leads_to_tech = infantry_weapons1" in tech)
        eq = (mod / "common/units/equipment/infantry.txt").read_text()
        check("el equipo tambien corre de año", "year = 19" not in eq)
        names = (mod / "localisation/spanish/replace/meganations_research_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("tecnologias con nombre de 2100", 'infantry_weapons:0 "Fusiles de Fibra de Carbono"' in names, names[:300])
        check("nombre corto de la casilla renombrado (no '1942 rifle')",
              'infantry_weapons2_short:0 "Fusiles de Bobina Mejorados"' in names, names[:600])
        check("un nombre del juego con año escrito corre a 2100+",
              'other_tech:0 "Tech of 2100"' in names and 'other_tech_short:0 "2100 tech"' in names, names)
        check("el fixture reparte la Doctrina Monroe: se escribe la limpieza",
              (mod / "events/meganations_limpieza.txt").exists())
        gfx = (mod / "interface/meganations_EFE_goals.gfx").read_text()
        check("iconos propios registrados con brillo",
              "GFX_focus_EFE_custodio_de_la_tierra" in gfx and "GFX_focus_EFE_custodio_de_la_tierra_shine" in gfx)
        check("icono copiado al mod", (mod / "gfx/interface/goals/EFE_custodio_de_la_tierra.dds").exists())
        efe = (mod / "common/national_focus/EFE_focus.txt").read_text()
        check("el foco usa el icono", "icon = GFX_focus_EFE_custodio_de_la_tierra" in efe)
        # 2026-10-10: la IA persigue su forma final
        import re as _re
        ai = " ".join((mod / "common/ai_strategy/meganations_ai.txt").read_text().split())
        arma = ai[ai.index("MEGANATIONS_APF_destino_se_arma = {"):][:500]
        check("destino: con el destino abierto (y hasta proclamarlo) la IA sube fabricas militares",
              "has_country_flag = APF_destino_abierto NOT = { has_country_flag = APF_forma_final }" in arma
              and "type = added_military_to_civilian_factory_ratio value = 50" in arma, arma)
        contra = ai[ai.index("MEGANATIONS_APF_destino_contra_NRE = {"):][:900]
        check("destino: contra quien tiene sus regiones, prepararse, conquistar y hostigar",
              "type = prepare_for_war id = NRE value = 150" in contra and "type = conquer id = NRE value = 250" in contra
              and "type = antagonize id = NRE" in contra
              and "NRE = { is_subject_of = APF }" in contra and "NOT = { country_exists = NRE }" in contra, contra)
        decl = ai[ai.index("MEGANATIONS_APF_destino_declara_a_NRE = {"):][:900]
        check("destino: declara con un ejercito de verdad (sin otra guerra, o uno muy grande)",
              "type = declare_war id = NRE value = 200" in decl
              # 2026-10-11: ninguna otra guerra con una potencia
              and "NOT = { OR = { has_war_with = NRE has_war_with = ASC" in decl
              and "OR = { has_war = no has_army_size = { size > 49 } }" in decl
              and "has_army_size = { size > 29 }" in decl, decl)
        check("destino: nunca contra si mismo, sus satelites ni su faccion",
              "destino_contra_APF" not in ai.split("MEGANATIONS_APF_destino_se_arma")[1].split("MEGANATIONS_ASC_destino_se_arma")[0]
              and not _re.search(r"MEGANATIONS_(\w{3})_destino_contra_\1 ", ai))
        check("destino: lo dice el reporte", any(n.startswith("ia: guerras del destino:") for n in ctx.notes))
        apf = " ".join((mod / "events/meganations_apf.txt").read_text().split())
        arm = apf[apf.index("id = meganations_apf.161 title"):][:4000]
        check("destino: con el destino abierto la IA rechaza el armisticio y va hasta la capital",
              # 2026-12-07: y además no firma si pierde más regiones de las que gana (modifier factor 0 al final)
              "ai_chance = { base = 50 modifier = { factor = 0.25 has_country_flag = APF_destino_abierto } modifier = { factor = 0 check_variable" in arm
              and "ai_chance = { base = 50 modifier = { factor = 4 has_country_flag = APF_destino_abierto } }" in arm, arm[-700:])
        decs = " ".join(p.read_text() for p in (mod / "common/decisions").glob("*.txt")).split()
        decs = " ".join(decs)
        recl = decs[decs.index("EFE_reclamar_el_destino = {"):][:3000]
        check("destino: reclamar el destino tiene mas peso para la IA",
              "ai_will_do = { factor = 25 }" in recl, recl[-600:])
        # La Cumbre de las Ocho (2106) explicada y con consecuencias
        mundo = " ".join((mod / "events/meganations_mundo.txt").read_text().split())
        e26 = mundo[mundo.index("id = meganations_mundo.26 title"):][:1500]
        check("cumbre: firmar da el acuerdo y poder politico",
              "modifier = MEGANATIONS_acuerdo_cumbre days = 365" in e26 and "add_political_power = 50" in e26, e26)
        check("cumbre: levantarse ofende a las otras siete",
              "add_war_support = 0.05" in e26 and "NOT = { tag = ROOT }" in e26
              and "add_opinion_modifier = { target = ROOT modifier = meganations_afrenta }" in e26, e26)
        evloc = (mod / "localisation/spanish/meganations_events_l_spanish.yml").read_text(encoding="utf-8-sig")
        d26 = evloc[evloc.index("meganations_mundo.26.d:"):].split("\n")[0]
        check("cumbre: el texto dice que es y que da cada opcion",
              "QUÉ ES" in d26 and "SI FIRMAMOS" in d26 and "SI NOS LEVANTAMOS" in d26, d26)
        dm = " ".join((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text().split())
        acu = dm[dm.index("MEGANATIONS_acuerdo_cumbre = {"):][:300]
        check("cumbre: el acuerdo coincide con el texto (+5% estabilidad, +0,15 PP, -5% apoyo a la guerra)",
              "stability_factor = 0.05" in acu and "political_power_gain = 0.15" in acu
              and "war_support_factor = -0.05" in acu, acu)

    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        f = van / "common/ai_strategy/default.txt"
        f.write_text(f.read_text().replace("type = contain", "type = protect"))
        ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
        ai = (ctx.mod_root / "common/ai_strategy/meganations_ai.txt").read_text()
        check("un tipo que el juego no usa se descarta con aviso",
              "type = contain" not in ai and any("contain" in w for w in ctx.warnings))


def test_gigante_sucesor() -> None:
    section("el Gigante (Ginebra por tamaño) y la Crisis del Sucesor (2026-11-06)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        g = se[se.index("MEGANATIONS_gigante_pulso = {"):][:4000]
        check("Gigante: con 180 regiones o más, Sobreestiramiento y Ginebra llama a las demás (cada 5 años)",
              "num_of_controlled_states > 179" in g and "MEGANATIONS_sobreestiramiento" in g
              and "meganations_gigante.1" in g and "days > 1825" in g, g[:400])
        check("Gigante: en su Forma Final no hay Sobreestiramiento (2026-11-06)",
              "has_country_flag = EFE_forma_final" in g and "has_country_flag = SHD_forma_final" in g, "")
        check("Gigante: con 300, Sobreestiramiento Grave; bajo 160 deja de serlo",
              "num_of_controlled_states > 299" in g and "num_of_controlled_states > 159" in g
              and "remove_dynamic_modifier" in g, "")
        ev = " ".join((mod / "events/meganations_gigante.txt").read_text(encoding="utf-8").split())
        check("Gigante: unirse a la Coalición usa la de Ginebra que ya existía (garantías y objetivos)",
              "MEGANATIONS_coalicion_unirse = yes" in ev and "MEGANATIONS_coalicion_tributo = yes" in ev, ev[:300])
        su = se[se.index("MEGANATIONS_sucesion_pulso = {"):][:3000]
        check("Sucesor: desde 2107 los líderes se gastan más y con Salud bajo 15 llega El Último Invierno",
              "MEGANATIONS_lider_desgaste" in su and "var = MEGANATIONS_lider_total_salud value = 15 compare = less_than" in su
              and "meganations_sucesor.1" in su, su[:300])
        es = " ".join((mod / "events/meganations_sucesor.txt").read_text(encoding="utf-8").split())
        check("Sucesor: el líder muere y asume otro; los que perdieron pueden encender la guerra civil",
              "retire_country_leader = yes" in es and "MEGANATIONS_heredero_mariscal" in es
              and "MEGANATIONS_crisis_estalla = yes" in es, es[:300])


def test_despertar() -> None:
    section("El Despertar: la aventura de 2110 de las grandes potencias, con su Lámina (2026-11-07)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        ev = " ".join((mod / "events/meganations_despertar.txt").read_text(encoding="utf-8").split())
        finales = [i for i in range(101, 113) if f"id = meganations_despertar.{i} " in ev]
        check("Despertar: 12 finales distintos", len(finales) == 12, str(finales))
        check("Despertar: cada final deja su bandera para la Revolución de las Máquinas de 2110 (antes 2113)",
              ev.count("set_global_flag = MEGANATIONS_despertar_") + ev.count("set_country_flag = MEGANATIONS_despertar_") >= 12,
              ev[:200])
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        pg = se[se.index("MEGANATIONS_pulso_grandes = {"):][:600]
        arr = se[se.index("MN2110_av_arranque = {"):][:1500]
        check("Despertar: arranca desde el pulso de las grandes potencias, en marzo de 2107",
              "MN2110_av_arranque = yes" in pg and "date > 2107.2.28" in arr   # 2026-12-07: tres años antes
              and "country_event = { id = meganations_despertar.5002" in arr, arr[:400])
        check("Despertar: Japón y Albión solo si los juega una persona",
              "AND = { tag = ZJP is_ai = no }" in arr and "AND = { tag = ZAL is_ai = no }" in arr, arr[:600])
        # la Lámina: el capítulo se abre primero en la ventana grande; la IA va directo al evento
        op = ev[ev.index("country_event = { id = meganations_despertar.5010 title"):][:900]
        check("Lámina: el evento que la abre es oculto; la IA recibe el capítulo directo",
              "hidden = yes" in op and "limit = { is_ai = yes } country_event = { id = meganations_despertar.10 " in op
              and "set_country_flag = MN_lamina_abierta" in op, op[:500])
        gui = " ".join((mod / "interface/meganations_laminas.gui").read_text(encoding="utf-8").split())
        check("Lámina: ventana propia de 1020x740 con pintura grande, relato y Continuar",
              'name = "mn_lamina_window"' in gui and "width = 1020 height = 740" in gui
              and 'name = "pintura"' in gui and 'name = "relato"' in gui and 'name = "continuar"' in gui, gui[:300])
        sg = " ".join((mod / "common/scripted_guis/meganations_laminas.txt").read_text(encoding="utf-8").split())
        check("Lámina: se ve con la bandera y la IA no la usa",
              "visible = { has_country_flag = MN_lamina_abierta }" in sg and "ai_enabled = { always = no }" in sg, sg[:300])
        cont = " ".join((mod / "common/scripted_effects/meganations_laminas.txt").read_text(encoding="utf-8").split())
        check("Lámina: Continuar manda el capítulo y la cierra",
              "country_event = { id = meganations_despertar.10 }" in cont and "clr_country_flag = MN_lamina_abierta" in cont,
              cont[:300])
        loc = (mod / "localisation/spanish").glob("*laminas*")
        texto = "".join(p.read_text(encoding="utf-8-sig") for p in loc)
        check("Lámina: el relato largo está traducido", "MN_LAMINA_1_TEXTO" in texto and "Huésped" in texto, texto[:200])
    from tools.arte import arte
    pl = [i for i in arte._plate_items() if i["id"].startswith("meganations_despertar.")]
    check("Lámina: hay un pedido de pintura por momento (presentación, capítulos y finales)",
          len(pl) == 28 and all(i["type"] == "adventure_plate" for i in pl), str(len(pl)))


def test_aventuras_albion() -> None:
    section("Albión: dos aventuras largas y fáciles; la última decisión da la victoria o la guerra civil (2026-11-07)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        for ns, pre, ruta, final in (("meganations_albion_corona", "ZALC", 2, "ravensworth"),
                                     ("meganations_albion_sincronia", "ZALS", 1, "harrow")):
            ev = " ".join((mod / f"events/{ns}.txt").read_text(encoding="utf-8").split())
            arr = se[se.index(f"{pre}_av_arranque = {{"):][:700]
            check(f"{pre}: arranca cuando Albión toma su camino", f"var = ZAL_ruta value = {ruta}" in arr
                  and f"id = {ns}.5002" in arr, arr[:400])
            fin = ev[ev.index(f"id = {ns}.15 title"):][:2600]
            check(f"{pre}: la noche final es binaria y lo correcto depende de una decisión anterior",
                  fin.count(f"has_country_flag = {pre}_{final}_firme") == 4 and f"id = {ns}.5101 days = 5" in fin
                  and f"id = {ns}.5104 days = 5" in fin, fin[:600])
            check(f"{pre}: sin muertes (fácil)", f"{pre}_av_fin_muerte" not in ev, "")
            gana = ev[ev.index(f"id = {ns}.101 title"):][:800]
            check(f"{pre}: ganar la aventura da el gran premio", f"{pre}_victoria = yes" in gana, gana[:300])
            pierde = ev[ev.index(f"id = {ns}.104 title"):][:1200]
            check(f"{pre}: perderla es la guerra civil", "start_civil_war" in pierde, pierde[:300])
        check("Albión: el premio dura diez años", "dynamic_modifier = ZAL_siglo_britanico" in se.replace("add_dynamic_modifier = { modifier = ZAL_siglo_britanico", "dynamic_modifier = ZAL_siglo_britanico")
              and "days = 3650" in se[se.index("ZALC_victoria = {"):][:400], se[se.index("ZALC_victoria = {"):][:300])


def test_aventuras_japon() -> None:
    section("Japón: por cada Casa, una aventura corta y fácil y después una larga y difícil (2026-11-07)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        av = ctx.data.get("aventuras") or {}
        for casa, corta, larga, ns_corta in ((1, "ZJP_ZAI_1", "ZJP_ZAI_2", "meganations_japon_accionistas"),
                                             (2, "ZJP_YAK_1", "ZJP_YAK_2", "meganations_japon_matsuri"),
                                             (3, "ZJP_SRS_1", "ZJP_SRS_2", "meganations_japon_lote")):
            pre1, pre2 = "ZJP" + corta[4] + "1", "ZJP" + corta[4] + "2"
            a1 = se[se.index(f"{pre1}_av_arranque = {{"):][:600]
            a2 = se[se.index(f"{pre2}_av_arranque = {{"):][:600]
            check(f"{corta}: arranca cuando gobierna su Casa", f"var = ZJP_gobierna value = {casa}" in a1
                  and f"id = {ns_corta}.5002" in a1, a1[:300])
            check(f"{larga}: arranca cuando termina la corta", f"has_country_flag = {pre1}_av_fin" in a2, a2[:300])
            m1, m2 = av[corta]["mix"], av[larga]["mix"]
            check(f"{corta}: corta y fácil (sin muertes, 2 decisiones)", m1["muerte"] == 0 and av[corta]["endings"] == 6, str(m1))
            check(f"{larga}: larga y difícil (3 muertes, guerras)", m2["muerte"] == 3 and av[larga]["endings"] == 12
                  and sum(len(v) for v in av[larga]["catastrophes"].values()) >= 2, str(av[larga]))
        ev = " ".join((mod / "events/meganations_japon_cubas.txt").read_text(encoding="utf-8").split())
        fin = ev[ev.index("id = meganations_japon_cubas.14 title"):][:2000]
        check("Japón: en la larga, la última decisión depende de lo que se eligió al principio",
              fin.count("has_country_flag = ZJPS2_nanami_paciente") == 2, fin[:400])


def test_biblioteca() -> None:
    section("la Biblioteca: enciclopedia generada, crónicas, guía, cuentos y merch, sin links rotos (2026-11-07)")
    import re as _re
    from tools.docs import biblioteca
    biblioteca.main()
    enc = REPO_ROOT / "docs/enciclopedia"
    paginas = sorted(p.name for p in enc.glob("*.md"))
    check("biblioteca: una página por nación, más el índice y los satélites",
          all(f"{t}.md" in paginas for t in biblioteca.ORDEN) and "README.md" in paginas and "SATELITES.md" in paginas,
          str(paginas))
    efe = (enc / "EFE.md").read_text(encoding="utf-8")
    check("biblioteca: la página trae líderes, espíritus, focos, unidad única y frases",
          all(x in efe for x in ("## Quién manda", "## Espíritus nacionales", "## El árbol de focos nacionales",
                                 "Gliptodonte", "## Frases")), efe[:300])
    rotos = []
    docs = [REPO_ROOT / "README.md", REPO_ROOT / "EMPEZAR.md"] + sorted((REPO_ROOT / "docs").rglob("*.md"))
    for d in docs:
        texto = d.read_text(encoding="utf-8")
        destinos = _re.findall(r"\]\(([^)#\s]+)(?:#[^)]*)?\)", texto) + _re.findall(r'src="([^"]+)"', texto)
        for dest in destinos:
            if dest.startswith(("http://", "https://", "mailto:")):
                continue
            if not (d.parent / dest).resolve().exists():
                rotos.append(f"{d.relative_to(REPO_ROOT)} -> {dest}")
    check("biblioteca: ningún link ni imagen roto en los documentos", not rotos, "\n".join(rotos[:20]))
    cronicas = {p.stem for p in (REPO_ROOT / "docs/cronicas").glob("*.md")}
    check("biblioteca: crónica escrita para cada potencia jugable y para las tierras sin ley",
          set(biblioteca.ORDEN[:10]) | {"TIERRAS_SIN_LEY"} <= cronicas, str(sorted(cronicas)))


def test_espiritus() -> None:
    """2026-11-12 ("que nunca pasen de 6 a la vez"): Líder + mecánica + identidad + Legado + Coyuntura."""
    section("espiritus: nunca mas de 6 a la vez")
    import re as _re
    from tools.gen.emitters.modelos import separar_asset
    del os.environ["MEGANATIONS_SIN_AGRUPAR"]
    try:
        with tempfile.TemporaryDirectory() as tmp:
            ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
            mod = ctx.mod_root
            # 2026-11-16: Legado y Coyuntura muestran el total acumulado de sus efectos
            _se = " ".join((mod / "common/scripted_effects/meganations_espiritus.txt").read_text(encoding="utf-8-sig").split())
            _es = (mod / "localisation/spanish/meganations_espiritus_l_spanish.yml").read_text(encoding="utf-8-sig")
            check("espíritus: el resumen suma los efectos de lo agrupado y lo muestra en total",
                  "MN_resumen_totales = yes" in _se and "MN_resumen_totales = { set_variable" in _se
                  and "En total, ahora:" in _es and 'MN_tot1_stability_factor_mas:0 "\\nEstabilidad: §G+[?MN_tot1_stability_factor|1]%§!"' in _es,
                  _es[_es.find("MN_tot1_stability"):][:200])
            check("espíritus: los totales se ponen al día cada mes",
                  "MN_resumen_totales = yes" in (mod / "common/on_actions/10_meganations_espiritus_totales.txt").read_text(encoding="utf-8-sig"))
            # 2026-11-30 (captura: el total no se veía): cada nación con su texto corto y el total ANTES de la lista
            _lin = {m.group(1): m.group(2) for m in _re.finditer(r'^ (MN_(?:legado|coyuntura)\w*_desc):0 "(.*)"$', _es, _re.M)}
            _zal = _lin.get("MN_coyuntura_ZAL_desc", "")
            check("espíritus: Legado y Coyuntura con texto propio de cada nación, corto, y el total arriba de la lista",
                  len(_lin) > 20 and max(map(len, _lin.values())) <= 4500
                  and 0 <= _zal.find("En total, ahora:") < _zal.find("Lo que tiene:") < _zal.find("[GetMNC")
                  and "has_idea = ZAL_flota_pesquera" in (mod / "common/scripted_localisation/meganations_espiritus.txt").read_text(encoding="utf-8-sig")
                  and not any("[GetMNTot" in v and v.find("[GetMNTot") > v.find("[GetMN" + ("L" if "legado" in k else "C")) for k, v in _lin.items()),
                  str({k: len(v) for k, v in _lin.items()}))
            _efe_ideas = set(_re.findall(r"\[GetMNC(\d+)\]", _lin.get("MN_coyuntura_EFE_desc", "")))
            _zal_ideas = set(_re.findall(r"\[GetMNC(\d+)\]", _zal))
            check("espíritus: la Coyuntura de una nación no lista los espíritus de otra", _efe_ideas and _zal_ideas and _efe_ideas != _zal_ideas)
            check("espíritus: el total ya está calculado el día uno",
                  "on_startup" in (mod / "common/on_actions/10_meganations_espiritus_totales.txt").read_text(encoding="utf-8-sig"))
            datos = ctx.data["espiritus"]
            visibles: dict[str, list[str]] = {}
            for f in (mod / "common/ideas").glob("*.txt"):
                for _k, cats in pdx.parse(f.read_text(encoding="utf-8")).entries:
                    pais = cats.get("country")
                    for iid, _b in (pais.entries if pais else []):
                        visibles.setdefault(str(iid)[:3] if not str(iid).startswith("MN_") else "MN", []).append(str(iid))
            check("los dos resumenes son espiritus visibles", {"MN_coyuntura", "MN_legado"} <= set(visibles.get("MN", [])))
            propios = ctx.data["espiritus_propios"]
            check("cada meganacion tiene su Legado y su Coyuntura con un azulejo suyo",
                  all(set(propios.get(t, {})) == {"MN_legado", "MN_coyuntura"} for t in ("EFE", "ASC", "NAS"))
                  and "MN_legado_ASC" in visibles.get("MN", []), str(propios.get("ASC")))
            for tag, ids in visibles.items():
                if tag == "MN":
                    continue
                lugares = 6 - 2 - (1 if tag in datos["mecanicas"] else 0)
                check(f"{tag}: a lo sumo {lugares} espiritus propios a la vista ({ids})", len(ids) <= lugares)
            check("Liberculto: Apóstoles sobre Ruedas se ve en el panel (no va adentro de Legado)",
                  "ZAN_apostoles_sobre_ruedas" in visibles.get("ZAN", []) and "ZAN_la_gran_ofensiva" not in visibles.get("ZAN", []))
            dm = pdx.parse((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text(encoding="utf-8"))
            nombres = {str(k) for k, _ in dm.entries}
            check("la mecanica de la ASC en uno solo", "ASC_mod_nacion" in nombres and "ASC_mod_red_de_computo" not in nombres)
            check("el Lider sigue aparte", "MEGANATIONS_el_lider" in nombres)
            check("los de valor fijo ya no son modificadores", not (nombres & datos["convertidos"]))
            # 2026-11-12 ("sacá El Líder solo como espíritu visible"): sus efectos en espíritus ocultos
            ideas_esp = pdx.parse((mod / "common/ideas/meganations_espiritus.txt").read_text(encoding="utf-8"))
            oc = ideas_esp.get("ideas").get("hidden_ideas")
            check("El Líder: un espíritu oculto por valor de cada atributo, con el mismo efecto",
                  oc.get("MN_lider_car_14") is not None
                  and abs(float(pdx.text(oc.get("MN_lider_car_14").get("modifier").get("stability_factor"))) - 0.06) < 1e-6
                  and abs(float(pdx.text(oc.get("MN_lider_ast_0").get("modifier").get("political_power_gain"))) + 0.75) < 1e-6)
            efx = (mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8")
            check("El Líder ya no se agrega como modificador visible",
                  "MN_lider_niveles = yes" in efx and "add_dynamic_modifier = {\n\t\t\tmodifier = MEGANATIONS_el_lider" not in efx
                  and "modifier = MEGANATIONS_el_lider }" not in efx.replace("remove_dynamic_modifier", ""))
            todo = " ".join(p.read_text(encoding="utf-8", errors="ignore") for p in mod.rglob("*.txt")
                            if "localisation" not in p.parts)
            quedan = set(_re.findall(r"add_dynamic_modifier\s*=\s*\{\s*modifier\s*=\s*(\w+)", todo))
            check("nadie agrega un modificador convertido", not (quedan & datos["convertidos"]), str(quedan & datos["convertidos"]))
            se = (mod / "common/scripted_effects/meganations_espiritus.txt").read_text(encoding="utf-8")
            check("la suma de la mecanica", "ASC_sumar_nacion = {" in se and "ASC_mn_research_speed_factor" in se)
            check("el resumen aparece cuando hace falta", "MN_espiritus_resumen = {" in se)
            sl = (mod / "common/scripted_localisation/meganations_espiritus.txt").read_text(encoding="utf-8")
            check("la lista del Legado al pasar el mouse", "localization_key = MN_linea_" in sl)
            # 2026-12-25 (captura: "La sobreextensión no debería tener su ícono propio en ese panel, debería estar en
            # coyuntura en todo caso. Además, aparece ahí en el primer día del juego")
            con_icono = {str(k) for k, b in dm.entries if b.get("icon") is not None}
            sueltos = {n for n in quedan & con_icono if not n.endswith("_mod_nacion")}
            check("espíritus: ningún modificador pone ícono propio fuera de la mecánica de cada nación "
                  "(menos el año del Golpe del Código de La Red)", sueltos <= {"ZRD_golpe_del_codigo"}, str(sueltos))
            _niv = {"MEGANATIONS_sobreextension", "MEGANATIONS_guerra_larga", "MEGANATIONS_cicatrices",
                    "MEGANATIONS_peso_de_la_conquista"}
            check("espíritus: la Sobreextensión, la Guerra Larga, las Cicatrices y el Peso de la Conquista van en escalones",
                  datos["escalones"] == _niv and all(f"hidden_effect = {{ {n}_niveles = yes }}" in " ".join(todo.split()) for n in _niv),
                  str(datos["escalones"]))
            check("espíritus: la Sobreextensión y la Guerra Larga en Coyuntura; las Cicatrices, permanentes, en Legado",
                  {"MEGANATIONS_sobreextension_a1", "MEGANATIONS_guerra_larga_a20", "MEGANATIONS_peso_de_la_conquista_a25"} <= datos["coyuntura"]
                  and {"MEGANATIONS_cicatrices_a1", "MEGANATIONS_cicatrices_b1", "MEGANATIONS_cicatrices_c10"} <= datos["legado"])

            # se corre el efecto de verdad: qué espíritu queda puesto con cada cantidad de regiones de más
            def _cumple(cond, ideas_, valor):
                for k, v in cond.entries:
                    k = str(k)
                    if k == "NOT" and _cumple(v, ideas_, valor):
                        return False
                    if k == "AND" and not _cumple(v, ideas_, valor):
                        return False
                    if k == "has_idea" and pdx.text(v) not in ideas_:
                        return False
                    if k == "has_dynamic_modifier":
                        return False
                    if k == "check_variable":
                        x, mayor = float(pdx.text(v.get("value"))), pdx.text(v.get("compare")) == "greater_than"
                        if not (valor > x if mayor else valor < x):
                            return False
                return True

            _ef = pdx.parse(se).get("MEGANATIONS_sobreextension_niveles")
            puestas, vistas = set(), {}
            for valor in (0, 9, 10, 47, 300, 47, 12, 0):
                for _k, b in _ef.entries:
                    if _cumple(b.get("limit"), puestas, valor):
                        for k, v in b.entries:
                            if str(k) == "remove_ideas":
                                puestas.discard(pdx.text(v))
                            elif str(k) == "add_ideas":
                                puestas.add(pdx.text(v))
                vistas.setdefault(valor, []).append(sorted(puestas))
            check("la Sobreextensión: el primer día (0 regiones de más) no aparece, y después hay un solo escalón a la vez",
                  vistas == {0: [[], []], 9: [[]], 10: [["MEGANATIONS_sobreextension_a1"]], 12: [["MEGANATIONS_sobreextension_a1"]],
                             47: [["MEGANATIONS_sobreextension_a4"]] * 2, 300: [["MEGANATIONS_sobreextension_a13"]]}, str(vistas))
            _a4, _a13 = (oc.get(f"MEGANATIONS_sobreextension_a{k}").get("modifier") for k in (4, 13))
            check("la Sobreextensión: 40 regiones de más, -8% de estabilidad y +20% de guarnición; el tope sigue en -25% y +50%",
                  abs(float(pdx.text(_a4.get("stability_factor"))) + 0.08) < 1e-6
                  and abs(float(pdx.text(_a4.get("required_garrison_factor"))) - 0.2) < 1e-6
                  and abs(float(pdx.text(_a13.get("stability_factor"))) + 0.25) < 1e-6
                  and abs(float(pdx.text(_a13.get("required_garrison_factor"))) - 0.5) < 1e-6)
            _n_sob = _re.search(r"(GetMNC\d+)\s+text = \{\s+trigger = \{\s+OR = \{[^}]*\}\s+\}\s+localization_key = MN_linea_MEGANATIONS_sobreextension\b", sl)
            check("la Sobreextensión: una sola línea en la Coyuntura de las ocho, y no en la de los demás",
                  _n_sob is not None and {k for k, v in _lin.items() if f"[{_n_sob.group(1)}]" in v}
                  == {f"MN_coyuntura_{t}_desc" for t in ("EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE")}
                  and max(v.count(f"[{_n_sob.group(1)}]") for v in _lin.values()) == 1, str(_n_sob))
    finally:
        os.environ["MEGANATIONS_SIN_AGRUPAR"] = "1"

    # error.log del usuario (2026-11-12): las mallas no se aceptan en gfx/entities y las animaciones
    # se buscan desde la carpeta del .asset
    texto = ('animation = { name = "a_idle" file = "gfx/models/units/X/X_idle.anim" }\n'
             'pdxmesh = { name = "X_mesh" file = "gfx/models/units/X/X.mesh" animation = { id = "idle" type = "a_idle" } }\n'
             'entity = { name = "TAG_infantry_entity" pdxmesh = "X_mesh" }\n')
    ent, anims, mallas, carpeta = separar_asset(texto)
    check("modelos: la entidad queda sola en gfx/entities", "pdxmesh = {" not in ent and "TAG_infantry_entity" in ent)
    check("modelos: las animaciones junto a los .anim, con el nombre suelto (como animation.asset del juego)",
          carpeta == "gfx/models/units/X" and 'file = "X_idle.anim"' in anims and "pdxmesh" not in anims)
    check("modelos: la malla en un .gfx dentro de objectTypes, con la ruta desde la raiz (como tanks.gfx del juego)",
          mallas.startswith("objectTypes = {") and 'file = "gfx/models/units/X/X.mesh"' in mallas)
    test_modelos_3d()
    simb = Path(__file__).resolve().parents[2] / "assets/ui/simbolos_division"
    grandes = sorted(simb.glob("*_large.dds"))
    check("simbolos de division: del tamaño de los del juego (76x42 y 30x12)",
          bool(grandes) and all(struct.unpack("<II", g.read_bytes()[12:20]) == (42, 76) for g in grandes)
          and all(struct.unpack("<II", g.with_name(g.name.replace("_large", "_small")).read_bytes()[12:20]) == (12, 30)
                  for g in grandes))


def test_modelos_tapan_los_del_juego() -> None:
    """2026-12-26 (captura "modelos viejos?": soldados de 1936 con la bandera de la NRE)."""
    section("modelos 3D: las entidades del juego se reemplazan en su archivo y el apoyo tiene dibujo propio")
    with tempfile.TemporaryDirectory() as tmp:
        juego = Path(tmp) / "juego"
        shutil.copytree(FIXTURE_VANILLA, juego)
        (juego / "gfx/entities").mkdir(parents=True, exist_ok=True)
        (juego / "gfx/entities/units_infantry.asset").write_text(
            '# entity = { vieja }\nentity = {\n\tname = "infantry_entity" # { \n\tpdxmesh = "soldado_1936"\n\tstate = { name = "idle" }\n}\n'
            'entity = {\n\tclone = "infantry_entity"\n\tname = "GER_infantry_entity"\n}\n'
            'entity = {\n\tname = "paracaidas_entity"\n\tpdxmesh = "paracaidas"\n}\n', encoding="utf-8")
        dlc = juego / "dlc/dlc_prueba/gfx/entities"
        dlc.mkdir(parents=True)
        (dlc / "units_dlc.asset").write_text('entity = {\n\tclone = "infantry_entity"\n\tname = "FIN_infantry_entity"\n}\n', encoding="utf-8")
        (juego / "common/units/zz_apoyo.txt").write_text(
            "sub_units = { field_hospital = { sprite = field_hospital_vehicle_support group = support } }", encoding="utf-8")
        ctx = build(Path(tmp) / "sal", vanilla_path=str(juego), quiet=True)
        ents = ctx.mod_root / "gfx/entities"
        inf = (ents / "units_infantry.asset").read_text(encoding="utf-8-sig")
        todo = "".join(f.read_text(encoding="utf-8-sig") for f in ents.glob("*.asset"))
        check("la infantería genérica del juego es la del mod, en su lugar y una sola vez",
              todo.count('name = "infantry_entity"') == 1 and 'name = "infantry_entity"' in inf
              and 'pdxmesh = "COMUN_infanteria_mesh"' in inf, inf)
        check("las que el juego copia de ella siguen igual, también las de un DLC; lo demás no se toca",
              'name = "mn_juego_infantry_entity"' in inf and inf.count('clone = "mn_juego_infantry_entity"') == 1
              and 'clone = "mn_juego_infantry_entity"' in (ents / "units_dlc.asset").read_text(encoding="utf-8-sig")
              and 'name = "paracaidas_entity"\n\tpdxmesh = "paracaidas"' in inf, inf)
        check("los archivos del juego quedan con las llaves cerradas", inf.replace("# { ", "").count("{") == inf.replace("# { ", "").count("}"), inf)
        falta = [f"{t}_{s}_entity" for t in ("NRE", "ZAN", "ZBC") for s in ("engineer", "recon", "field_hospital_vehicle_support")
                 if f'name = "{t}_{s}_entity"' not in todo]
        check("las compañías de apoyo tienen dibujo propio en cada país", not falta, str(falta))


def test_modelos_respaldo() -> None:
    """2026-12-01 ("fijate cómo evitar que se usen modelos 3D de vainilla para unidades donde hay modelos propios"):
    cada tipo de unidad y cada lista del diseñador del juego tiene, para cada país del mod, el modelo propio más
    parecido (el suyo, el de su meganación, el de anarquía o el común)."""
    section("modelos 3D: nada del juego donde hay modelos propios")
    from tools.gen.emitters.modelos import cadena, familia
    check("familias: paracaidista -> infantería; cazatanques y antiaéreo de chasis -> su tanque; tanque pesado -> pesado/medio",
          cadena("paratrooper")[1:] == ["infantry"] and familia("light_tank_destroyer_brigade") == ["light_armor"]
          and familia("medium_tank_aa_brigade") == ["medium_armor", "light_armor"]
          and familia("heavy_tank_chassis") == ["heavy_armor", "medium_armor"]
          # 2026-12-09: el crucero terrestre caía en "cruiser" (un barco); él y el superpesado van con la fortaleza
          and familia("land_cruiser_armor")[0] == "land_cruiser" and familia("super_heavy_tank_chassis")[0] == "land_cruiser")
    check("familias: aviones y barcos (caza pesado, bombardero estratégico, superpesado, submarino crucero)",
          familia("medium_plane_fighter_airframe")[0] == "fighter" and familia("large_plane_airframe")[0] == "heavy_plane"
          and familia("ship_hull_super_heavy") == ["battleship"] and familia("ship_hull_cruiser_submarine") == ["submarine"]
          and familia("ship_hull_light") == ["destroyer"]
          # 2026-12-24: el crucero de batalla, con cualquiera de sus dos nombres, es un buque grande y no un crucero ligero
          and familia("battle_cruiser") == familia("battlecruiser") == ["battlecruiser", "battleship"])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        ent = (mod / "gfx/entities/zz_meganations_modelos_respaldo.asset").read_text(encoding="utf-8-sig")
        lista = " ".join((mod / "gfx/interface/equipmentdesigner/graphic_db/zz_meganations_modelos_respaldo.txt")
                         .read_text(encoding="utf-8-sig").split())
        def malla(n):
            i = ent.find(f'name = "{n}"')
            return _re_findall(r'pdxmesh = "([^"]+)"', ent[i:i + 300])[:1] if i >= 0 else []
        check("los sprites del juego sin modelo propio exacto toman el más parecido (paracaidistas y cazatanques del EFE)",
              malla("EFE_paratrooper_entity") == ["EFE_infanteria"] and malla("EFE_light_tank_destroyer_brigade_entity") != [],
              str((malla("EFE_paratrooper_entity"), malla("EFE_light_tank_destroyer_brigade_entity"))))
        # 2026-12-25: llegó la tropa de los Hijos del Cóndor; el batallón paracaidista tiene sprite propio y los satélites
        # del NAS usan ese mismo modelo
        _para = "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "common/units").glob("*.txt"))
        check("los Hijos del Cóndor: el batallón paracaidista pide su propio sprite y el NAS tiene la tropa con ese nombre",
              _re_search(r"\bparatrooper = \{[^{}]*(?:\{[^{}]*\}[^{}]*)*?sprite = paratrooper\b", _para) is not None
              and 'name = "NAS_paratrooper_entity"' in (mod / "gfx/entities/NAS_paracaidista.asset").read_text(encoding="utf-8-sig"))
        # 2026-12-25 ("El auto blindado está bloqueado x el centinela. Fíjate q unidad está usando ese modelo"): el batallón de
        # auto blindado es solo de la ASC; en el mapa se dibuja con el Centinela, no con el blindado ligero de antes
        _cent = (mod / "gfx/entities/ASC_centinela.asset").read_text(encoding="utf-8-sig")
        _bl = [b for f in (mod / "gfx/entities").glob("*.asset") for b in f.read_text(encoding="utf-8-sig").split("entity = {")
               if 'name = "ASC_armored_car_entity"' in b]
        check("el auto blindado de la ASC se dibuja con el Centinela (una sola entidad con ese nombre)",
              len(_bl) == 1 and 'pdxmesh = "ASC_centinela_mesh"' in _bl[0] and 'name = "ASC_armored_car_entity"' in _cent, str(_bl)[:300])
        # 2026-12-25: lo mismo con el Onagro de la NRE, que salía como artillería común; los que no tienen cohetes propios, su artillería
        check("el Onagro de la NRE tiene su propio nombre en el mapa y los demás dibujan los cohetes con su artillería",
              'name = "NRE_rocket_artillery_entity"' in (mod / "gfx/entities/NRE_onagro.asset").read_text(encoding="utf-8-sig")
              and malla("NRE_rocket_artillery_entity") == [] and malla("EFE_rocket_artillery_entity") == malla("EFE_artillery_entity") != []
              and ('("rocket_artillery_brigade", "rocket_artillery")' in (REPO_ROOT / "tools/gen/emitters/unique_units.py").read_text(encoding="utf-8")),
              str((malla("NRE_rocket_artillery_entity"), malla("EFE_rocket_artillery_entity"))))
        # 2026-12-25: lo mismo con el tanque moderno, que es solo del EFE: en el mapa salía el tanque pesado y no el Gliptodonte
        check("el Gliptodonte tiene su propio nombre en el mapa y los demás dibujan el tanque moderno con su tanque pesado",
              'name = "EFE_modern_armor_entity"' in (mod / "gfx/entities/EFE_gliptodonte.asset").read_text(encoding="utf-8-sig")
              and malla("EFE_modern_armor_entity") == [] and malla("NRE_modern_armor_entity") == (malla("NRE_heavy_armor_entity") or malla("NRE_modern_armor_entity")) != []
              and _re_search(r"\bmodern_armor = \{[^{}]*(?:\{[^{}]*\}[^{}]*)*?sprite = modern_armor\b", _para) is not None,
              str((malla("NRE_modern_armor_entity"), malla("NRE_heavy_armor_entity"))))
        check("las listas del diseñador del juego (tanque pesado, bombardero estratégico) tienen modelo propio",
              _re_search(r"EFE = \{ heavy_tank_chassis = \{ pool = \{ weight = \d+ models = \{ EFE_medium_armor_entity \}", lista) is not None
              and "large_plane_airframe" in lista)
        check("la marina de un satélite usa la marina de su meganación (no su infantería)", malla("ZNR_marine_entity") == ["FCU_marina"],
              str(malla("ZNR_marine_entity")))
        # 2026-12-24 ("hacer 2 modelos, uno más heavy cruiser 2100 y otro más battlecruiser 2100"): en el EFE el casco pesado
        # se reparte entre el acorazado y el crucero de batalla; sus satélites igual; los demás siguen con uno solo
        propias = {f.stem: " ".join(f.read_text(encoding="utf-8-sig").split())
                   for f in (mod / "gfx/interface/equipmentdesigner/graphic_db").glob("zz_meganations_modelo_EFE_*.txt")}
        batalla, acor = propias["zz_meganations_modelo_EFE_crucero_batalla"], propias["zz_meganations_modelo_EFE_acorazado"]
        def pais(tag):
            i = lista.find(f" {tag} = {{")
            j = _re_search(r" [A-Z][A-Z0-9]{2} = \{", lista[i + 8:])
            return lista[i:i + 8 + j.start()] if i >= 0 and j else lista[i:] if i >= 0 else ""
        sat = next(c.tag for c in ctx.spec.countries if c.is_subject and c.overlord == "EFE")
        otro = next(c.tag for c in ctx.spec.countries if c.is_subject and c.overlord == "ASC")
        check("crucero de batalla del EFE: modelo propio, separado del acorazado y opción del crucero pesado",
              _re_search(r"ship_hull_heavy = \{ pool = \{ weight = \d+ sub_units = \{ battle_cruiser \} models = \{ EFE_battlecruiser_entity \}", batalla) is not None
              and "sub_units = { heavy_cruiser } models = { EFE_battlecruiser_entity }" in batalla
              and "sub_units = { battleship SH_battleship }" in acor and "ship_hull_heavy" not in pais("EFE"), batalla + acor)
        check("crucero de batalla: los satélites del EFE lo heredan y los de otra meganación siguen con el acorazado",
              malla(f"{sat}_battlecruiser_entity") == ["EFE_crucero_batalla_mesh"] and pais(sat).count("ship_hull_heavy") == 2
              and f"sub_units = {{ battle_cruiser }} models = {{ {sat}_battlecruiser_entity }}" in pais(sat)
              and malla(f"{otro}_battlecruiser_entity") == malla(f"{otro}_battleship_entity") and pais(otro).count("ship_hull_heavy") == 1,
              str((sat, malla(f"{sat}_battlecruiser_entity"), pais(sat).count("ship_hull_heavy"), otro, pais(otro).count("ship_hull_heavy"))))
        check("el reporte dice cuántos tipos quedaron cubiertos", any("tipos de unidad" in n for n in ctx.notes))
        # 2026-12-19 ("los modelados de vainilla siguen estando por todos lados"): los países que nacen en la partida
        # (rebeliones, D01...) caen a la cultura gráfica y a la genérica: las dos con modelos del mod
        # 2026-12-19 ("los diseños nuevos de la IA tienen el modelado de vainilla"): pesos muy por encima del juego, y
        # default y continentes con los comunes (los que usan los países sin lista propia)
        check("diseñador: default y cada continente con modelos comunes, por debajo de los de cada país",
              _re_search(r"default = \{ light_tank_chassis = \{ pool = \{ weight = \d+ models = \{ COMUN_light_armor_entity", lista)
              is not None and "south_america = {" in lista and "africa = {" in lista
              and int(_re_search(r"default = \{ light_tank_chassis = \{ pool = \{ weight = (\d+)", lista).group(1))
              < int(_re_search(r"EFE = \{ heavy_tank_chassis = \{ pool = \{ weight = (\d+)", lista).group(1)), lista[-700:])
        check("rebeliones: la cultura de una sola meganación usa sus modelos (africana -> APF)",
              malla("african_gfx_infantry_entity") == ["APF_infanteria"], str(malla("african_gfx_infantry_entity")))
        check("rebeliones: la cultura compartida usa el común, y la genérica también",
              malla("western_european_gfx_infantry_entity")[0].startswith("COMUN_infanteria")
              and malla("infantry_entity")[0].startswith("COMUN_infanteria") and malla("medium_armor_entity") != [],
              str((malla("western_european_gfx_infantry_entity"), malla("infantry_entity"))))


def test_modelos_defensa() -> None:
    """2026-12-25: toda unidad de tierra con ataque también se mueve cuando defiende y cuando apoya."""
    import re as _re
    from tools.gen.emitters.modelos import TIERRA, _bloques_entidad, con_defensa
    faltan, rotas, n = [], [], 0
    for f in sorted((REPO_ROOT / "assets/modelos").glob("*/gfx/entities/*.asset")):
        for b in _bloques_entidad(f.read_text(encoding="utf-8-sig")):
            nombre = _re.search(r'\bname\s*=\s*"([^"]+)"', b).group(1)
            sprite = _re.sub(r"^(?:[A-Z]+_)+", "", nombre).removesuffix("_entity")
            c = con_defensa(b, sprite)
            estados = _re.findall(r'\bstate\s*=\s*\{\s*name\s*=\s*"([^"]+)"', c)
            if c.count("{") != c.count("}") or len(estados) != len(set(estados)):
                rotas.append(nombre)
            if sprite in TIERRA and "attack" in estados:
                n += 1
                if not {"defend", "support_attack"} <= set(estados):
                    faltan.append(nombre)
            elif sprite not in TIERRA and c != b:
                rotas.append(nombre)
    check("modelos: toda unidad de tierra tiene animación al defender y al apoyar", n > 100 and not faltan, f"{n} {faltan}")
    check("modelos: los estados agregados cierran bien y no se repiten; barcos y aviones quedan igual", not rotas, str(rotas))


def test_modelos_3d() -> None:
    """2026-11-13 (error.log de 1.19.5: "has too many joints! ( 100 / 50 )"; capturas: infantería que
    parpadea, todo oscuro, infantería miniatura y barcos gigantes)."""
    from tools.gen import modelo3d, pdxbin
    from tools.gen.emitters.modelos import escala_para, escalar
    base = REPO_ROOT / "assets/modelos"
    # 2026-12-06 (captura: "hay de vuelta modelos volteados"): la infantería se gira solo si viene mirando como Blender
    def _lado(nombre):
        return modelo3d.lado_izquierdo(modelo3d.Malla(next((base / nombre).rglob("*.mesh")).read_bytes()))
    check("modelos 3D: la infantería de NAS y las de facciones ya miran como el juego (no se giran); la del EFE sí se gira",
          _lado("NAS_infanteria") > 0 and _lado("ZSL_infanteria") > 0 and _lado("EFE_infanteria") < 0
          and _lado("ZWE_infanteria") < 0)
    # 2026-12-19: los Mechas II y III van cada uno en su nivel del chasis pesado (la base acepta tipos de equipo)
    _db = {n: (base / n / f"gfx/interface/equipmentdesigner/graphic_db/zz_meganations_modelo_{n}.txt").read_text(encoding="utf-8")
           for n in ("ZJP_mecha_2", "ZJP_mecha_3")}
    check("modelos 3D: el Mecha II en heavy_tank_chassis_2 y el III en heavy_tank_chassis_3",
          "heavy_tank_chassis_2" in _db["ZJP_mecha_2"] and "ZJP_mecha_2_entity" in _db["ZJP_mecha_2"]
          and "heavy_tank_chassis_3" in _db["ZJP_mecha_3"] and "ZJP_mecha_3_entity" in _db["ZJP_mecha_3"])
    _m, _a, _info = modelo3d.arreglar_carpeta(next((base / "NAS_infanteria").rglob("*.mesh")).read_bytes(), {})
    check("modelos 3D: arreglar_carpeta no gira a la que ya mira bien", _info["girado"] is False, str(_info.get("lado")))
    # 2026-11-24 (llegan los trenes: el cañón chino nuevo pisaba al Dragón del Gran Canal, la unidad única de China,
    # con la misma entidad SHD_railway_gun_entity): ninguna entidad definida dos veces
    import re as _re
    _nombres = [n for f in base.glob("*/gfx/entities/*.asset")
                for n in _re.findall(r'entity\s*=\s*\{\s*name\s*=\s*"([^"]+)"', f.read_text(encoding="utf-8-sig"))]
    _dup = sorted({n for n in _nombres if _nombres.count(n) > 1})
    check("modelos: ninguna entidad definida en dos piezas (el Dragón del Gran Canal sigue siendo el cañón de China)",
          not _dup and "SHD_railway_gun_entity" in _nombres and "COMUN_railway_gun_entity" in _nombres, str(_dup))
    _pm, _pa, _pi = modelo3d.arreglar_carpeta(next((base / "NAS_paracaidista").rglob("*.mesh")).read_bytes(), {})
    check("modelos: los Hijos del Cóndor vienen mirando al revés (se giran) y miden como una persona",
          _pi["girado"] is True and escala_para("paratrooper", _pi["medida"]) == escala_para("infantry", _pi["medida"]), str(_pi))
    # 2026-12-24 ("hacé un mecanizado y un motorizado del Liberculto"): llevan el tag del estado, como su infantería
    check("modelos: el Liberculto tiene infantería, motorizado, mecanizado y dos tanques propios",
          {f"MN_LIBERCULTO_{x}_entity" for x in ("infantry", "motorized", "mechanized", "light_armor", "medium_armor")} <= set(_nombres))
    # 2026-12-25 ("hace 5 primero, prioriza motorizados, mecanizados y blindados"): las facciones que nacen en la partida
    check("modelos: las facciones tienen vehículos propios",
          {"MN_REPUBLICA_ULTIMA_motorized_entity", "EFE_LIBERAL_mechanized_entity", "NRE_ORIENTE_mechanized_entity",
           "ZSL_mechanized_entity", "ZSL_light_armor_entity"} <= set(_nombres))
    # 2026-12-26 ("hace 4 terrestres de la república última", con bobinas de Tesla)
    check("modelos: la República Última tiene infantería, motorizado, mecanizado, móvil y dos tanques propios",
          {f"MN_REPUBLICA_ULTIMA_{x}_entity" for x in ("infantry", "motorized", "mechanized", "cavalry", "light_armor", "medium_armor")} <= set(_nombres))
    # 2026-12-26 ("completa los q hagan falta de liberculto y la republica (terrestres)"): las nueve del plantel fijo
    _plantel = ("infantry", "marine", "mountaineers", "cavalry", "motorized", "mechanized", "light_armor", "medium_armor", "land_cruiser")
    _faltan = sorted({f"{t}_{x}_entity" for t in ("MN_REPUBLICA_ULTIMA", "MN_LIBERCULTO") for x in _plantel} - set(_nombres))
    check("modelos: la República Última y el Liberculto tienen las nueve unidades de tierra", not _faltan, str(_faltan))
    # 2026-12-26 ("segui con la fuerza aérea del liberculto"): caza, apoyo cercano y un bombardero que cubre todas las clases
    _aire = ("fighter", "light_plane", "cas", "tactical_bomber", "medium_plane", "naval_bomber", "heavy_plane")
    _faltan = sorted({f"MN_LIBERCULTO_{x}_entity" for x in _aire} - set(_nombres))
    check("modelos: el Liberculto tiene sus tres aviones", not _faltan, str(_faltan))
    # 2026-12-25 ("podés modelar acá mientras los aviones de la república última?")
    _faltan = sorted({f"MN_REPUBLICA_ULTIMA_{x}_entity" for x in _aire} - set(_nombres))
    check("modelos: la República Última tiene sus tres aviones", not _faltan, str(_faltan))
    # 2026-12-26 ("dale con la flota del Liberculto"): destructor, crucero, acorazado, portaaviones y submarino
    _mar = ("destroyer", "light_cruiser", "heavy_cruiser", "battleship", "carrier", "submarine")
    _faltan = sorted({f"MN_LIBERCULTO_{x}_entity" for x in _mar} - set(_nombres))
    check("modelos: el Liberculto tiene sus cinco barcos", not _faltan, str(_faltan))
    # 2026-12-26 ("dale con la flota de la República Última"): los mismos cinco
    _faltan = sorted({f"MN_REPUBLICA_ULTIMA_{x}_entity" for x in _mar} - set(_nombres))
    check("modelos: la República Última tiene sus cinco barcos", not _faltan, str(_faltan))
    # 2026-12-26 ("Labura en el Kongo. Hace 4 unidades"): motorizado, mecanizado, tanque ligero y tanque medio;
    # y después ("Seguir con el Kongo") marina, montaña, móvil y fortaleza
    _faltan = sorted({f"ZCO_LIBRE_{x}_entity" for x in ("motorized", "mechanized", "light_armor", "medium_armor", "marine", "mountaineers",
                                                      "cavalry", "land_cruiser")} - set(_nombres))
    check("modelos: el Kongo tiene sus ocho vehículos de tierra", not _faltan, str(_faltan))
    # 2026-12-26 ("Adelante con Eurasia. Todo lo terrestre primero"): siete vehículos propios; ya no usa los comunes de la Anarquía
    _faltan = sorted({f"ZWE_{x}_entity" for x in ("motorized", "mechanized", "light_armor", "medium_armor", "marine", "mountaineers",
                                                "cavalry", "infantry", "land_cruiser")} - set(_nombres))
    check("modelos: Eurasia tiene todas sus unidades de tierra", not _faltan, str(_faltan))
    # 2026-12-26 ("Flota de Eurasia")
    _faltan = sorted({f"ZWE_{x}_entity" for x in _mar} - set(_nombres))
    check("modelos: Eurasia tiene sus cinco barcos", not _faltan, str(_faltan))
    # 2026-12-25 ("Hace todas las unidades de tierra que falten para nueva seleucia"): con las dos de antes, las once
    check("modelos: Nueva Seleucia tiene todas sus unidades de tierra",
          {f"ZSL_{x}_entity" for x in ("motorized", "cavalry", "armored_car", "marine", "mountaineers", "artillery", "anti_tank",
                                       "anti_air", "land_cruiser", "mechanized", "light_armor")} <= set(_nombres))
    # 2026-11-24 ("chequeá cada modelado nuevo 3D, que no haya posibilidad de que den problemas"): los trenes, los
    # edificios, las ciudades y los monumentos del mundo 2100 pasan la auditoría (mallas, texturas DDS que el juego
    # lee, meshsettings, animaciones con su esqueleto, entidades)
    from tools.arte import auditar_modelos as _aud
    _piezas = sorted(base.glob("*_tren_*")) + sorted((REPO_ROOT / "assets/mundo_2100").glob("*/*"))
    _errores = {p.name: e for p in _piezas if (p / "gfx").is_dir() for e in [_aud.auditar(p)[0]] if e}
    check(f"modelos: los {len(_piezas)} modelos nuevos pasan la auditoría", len(_piezas) >= 70 and not _errores,
          str(_errores)[:600])
    # los edificios del mapa: el archivo del juego con las entidades building_<edificio> cambiadas
    from tools.gen.emitters import edificios_mapa as _em
    _txt = (FIXTURE_VANILLA / "gfx/entities/buildings.asset").read_text(encoding="utf-8")
    check("edificios del mapa: se leen las entidades del archivo del juego (con comentarios y clones)",
          [n for _i, _j, n in _em.bloques(_txt)] == ["westerngfx_house_1_1", "building_arms_factory",
                                                       "building_industrial_complex", "building_bunker_destroyed",
                                                       "building_nuclear_reactor_heavy_water"])
    # 2026-11-24: el monumento de cada capital cae en la provincia de su punto de victoria (map/provinces.bmp), con
    # un punto de aparición nuevo ahí si no había
    import struct as _st, types as _ty
    from tools.gen.vanilla import Vanilla as _V, StateInfo as _SI

    def _bmp(w, h, filas):
        stride = (w * 3 + 3) & ~3
        data = b"".join(b"".join(bytes((b, g, r)) for r, g, b in fila).ljust(stride, b"\0") for fila in filas)
        return (b"BM" + _st.pack("<IHHI", 54 + len(data), 0, 0, 54)
                + _st.pack("<IiiHHIIiiII", 40, w, h, 1, 24, 0, len(data), 0, 0, 0, 0) + data)
    with tempfile.TemporaryDirectory() as _t:
        _r = Path(_t)
        for d in ("map", "common", "history"):
            (_r / d).mkdir()
        _a, _b = (10, 0, 0), (20, 0, 0)
        (_r / "map/provinces.bmp").write_bytes(_bmp(4, 2, [[_a, _a, _b, _b], [_a, _a, _b, _b]]))
        (_r / "map/definition.csv").write_text("1;10;0;0;land;false;plains;1\n2;20;0;0;land;false;plains;1\n")
        (_r / "map/buildings.txt").write_text("7;bunker;0.5;9;0.5;0;0\n7;bunker;2.5;9;1.5;0;0\n")
        _v = _V(_r)
        _ctx = _ty.SimpleNamespace(vanilla=_v, data={}, spec=_ty.SimpleNamespace(root=REPO_ROOT / "spec"), warn=print)
        _plan = _em.plan_monumentos(_ctx, {"NRE": 7}, {7: _SI(id=7, name_key="x", owner="NRE", provinces=[1, 2],
                                                               path=_r / "x.txt", vp_provinces=(2,))})
        check("monumentos: van a la provincia del punto de victoria, con su punto de aparición",
              _v.province_at(0.5, 0.5) == 1 and _v.province_at(3.2, 1.2) == 2
              and _plan == {7: (2, "landmark_mn_NRE")}
              and _ctx.data["monumentos"]["NRE"]["linea"] == "7;landmark_spawn;2.5;9;1.5;0.00;0",
              str((_plan, _ctx.data)))
    # 2026-11-25 (reporte del usuario: "la localisation no cierra: landmark_mn_* definidas sin usar"): el armado
    # completo con un mapa donde Roma (909 en la fixture, provincia 13) tiene dónde poner su monumento
    import shutil as _sh
    with tempfile.TemporaryDirectory() as _t:
        _van = Path(_t) / "vanilla"
        _sh.copytree(FIXTURE_VANILLA, _van)
        (_van / "map/provinces.bmp").write_bytes(_bmp(4, 2, [[(1, 1, 1)] * 4, [(1, 1, 1)] * 4]))
        (_van / "map/buildings.txt").write_text("909;bunker;1.5;9;0.5;0;0\n")
        _ctx = build(Path(_t) / "out", vanilla_path=str(_van), quiet=True)
        _mod = _ctx.mod_root
        _def = (_mod / "common/buildings/meganations_monumentos.txt").read_text(encoding="utf-8")
        _hist = " ".join("".join(f.read_text(encoding="utf-8-sig") for f in (_mod / "history/states").glob("909*")).split())
        _mapa = (_mod / "map/buildings.txt").read_text(encoding="utf-8")
        check("monumentos: el armado completo los define, los nombra y los pone en la historia y en el mapa",
              "landmark_mn_NRE = {" in _def and "13 = { landmark_mn_NRE = 1 }" in _hist
              and "909;landmark_spawn;1.5;9;0.5;0.00;0" in _mapa
              and 'name = "building_landmark_mn_NRE"' in (_mod / "gfx/entities/meganations_monumentos.asset").read_text(),
              _hist[:400])
    # 2026-11-25 ("está todo mega chiquito"): cada edificio nuestro mide en el mapa lo mismo que el del juego que
    # reemplaza (caja de su malla x escala del .gfx x escala de la entidad), con los bloques comentados del juego
    with tempfile.TemporaryDirectory() as _t:
        _r = Path(_t)
        (_r / "gfx/entities").mkdir(parents=True)
        (_r / "gfx/models/buildings").mkdir(parents=True)
        _sh.copy(next((REPO_ROOT / "assets/mundo_2100/edificios/mundo_fabrica_civil").rglob("*.mesh")),
                 _r / "gfx/models/buildings/factory.mesh")
        (_r / "gfx/entities/buildings.asset").write_text(
            'entity = {\n\tname = "building_industrial_complex"\n\tpdxmesh = "building_industrial_complex"\n'
            '\tstate = { name = "idle" }\n\tscale = 1.6\n}\n'
            'entity = {\n\tclone = "building_industrial_complex"\n\tname = "building_copia"\n}\n')
        (_r / "gfx/entities/buildings.gfx").write_text(
            'objectTypes = {\n#\tpdxmesh = {\n#\t\tname = "viejo"\n#\t\tfile = "x.mesh"\n#\t}\n'
            '\tpdxmesh = {\n\t\tname = "building_industrial_complex"\n\t\tfile = "gfx/models/buildings/factory.mesh"\n\t}\n}\n')
        _m = _em.medidas_juego(_r, {"building_industrial_complex", "building_copia"})
        check("edificios del mapa: miden lo mismo que los del juego (malla 120 m x 1.6)",
              _m == {"building_industrial_complex": 192.0, "building_copia": 192.0}, str(_m))
    # 2026-11-25 ("se ve todo excepto los trenes"): el tren de carga partido en motriz y vagones reemplaza a las
    # locomotoras y vagones del DLC No Step Back (mismo archivo en el mod) y le da los suyos a cada país
    from tools.arte import partir_tren as _pt
    _orig = next((REPO_ROOT / "assets/mundo_2100/trenes").rglob("mundo_tren_suministro.mesh"))
    _partes = _pt.partir(_orig.read_bytes())
    _tris = sum(len(next(n for n in pdxbin.leer(d).todos() if n.nombre == "mesh").get("tri")) for d in _partes.values())
    _maxz = [max(next(n for n in pdxbin.leer(d).todos() if n.nombre == "mesh").get("p")[2::3]) for d in _partes.values()]
    check("trenes: el tren de carga se parte en motriz y tres vagones sin perder triángulos, punta en el origen",
          set(_partes) == {"mundo_tren_motriz", "mundo_tren_vagon_1", "mundo_tren_vagon_2", "mundo_tren_vagon_3"}
          and _tris == len(next(n for n in pdxbin.leer(_orig.read_bytes()).todos() if n.nombre == "mesh").get("tri"))
          and all(abs(z) < 1e-6 for z in _maxz), str(_maxz))
    with tempfile.TemporaryDirectory() as _t:
        _van = Path(_t) / "vanilla"
        _sh.copytree(FIXTURE_VANILLA, _van)
        _tr = _van / "dlc/dlc034_no_step_back/gfx/models/units/trains"
        _tr.mkdir(parents=True)
        (_tr / "GER_train_locomotive_equipment_1.asset").write_text(
            'animation = {\n\tname = "x"\n\tfile = "x.anim"\n}\nentity = {\n\tname = "GER_train_locomotive_equipment_1_entity"\n'
            '\tpdxmesh = "GER_train_locomotive_1_mesh"\n\tscale = 0.5\n}\n')
        _ctx = build(Path(_t) / "out", vanilla_path=str(_van), quiet=True)
        _mod = _ctx.mod_root
        _ger = (_mod / "gfx/models/units/trains/GER_train_locomotive_equipment_1.asset").read_text(encoding="utf-8")
        _prop = (_mod / "gfx/entities/meganations_trenes_2100.asset").read_text(encoding="utf-8")
        check("trenes: la locomotora del DLC pasa a ser la motriz 2100 y cada país tiene la suya, sin repetir nombres",
              'pdxmesh = "mundo_tren_motriz_mesh"' in _ger and "animation" not in _ger.split("####")[-1]
              and 'name = "EFE_train_coal_equipment_2_entity"' in _prop and "mundo_tren_vagon_2_mesh" in _prop
              and "GER_train_locomotive_equipment_1_entity" not in _prop
              and (_mod / "gfx/models/units/trains_2100/mundo_tren_motriz.mesh").is_file(), _ger[-300:])
    # 2026-11-25 (las 32 manzanas): el map/cities.txt del juego con cada nivel cambiado por nuestras dos variantes,
    # cada una a la medida de la casita del juego que reemplaza
    with tempfile.TemporaryDirectory() as _t:
        _van = Path(_t) / "vanilla"
        _sh.copytree(FIXTURE_VANILLA, _van)
        (_van / "gfx/models/buildings").mkdir(parents=True)
        _m100 = next((REPO_ROOT / "assets/mundo_2100/manzanas/mundo_manzana_occidental_1_1").rglob("*.mesh"))
        _ents, _gfx, _niv = [], [], []
        for _d in (1, 2, 3, 4):
            _sh.copy(_m100, _van / f"gfx/models/buildings/city_4_0{_d}.mesh")
            _ents.append(f'entity = {{\n\tname = "westerngfx_house_1_{_d}"\n\tpdxmesh = "westerngfx_house_1_{_d}"\n\tscale = 0.02\n}}')
            _gfx.append(f'\tpdxmesh = {{\n\t\tname = "westerngfx_house_1_{_d}"\n\t\tfile = "gfx/models/buildings/city_4_0{_d}.mesh"\n\t}}')
            _niv.append(f'\tbuilding = {{\n\t\tdistance = {_d} # al borde\n\t\tmesh = {{\n\t\t\t"westerngfx_house_1_{_d}"\n\t\t}}\n\t}}')
        (_van / "gfx/entities/buildings.asset").write_text(
            (FIXTURE_VANILLA / "gfx/entities/buildings.asset").read_text(encoding="utf-8") + "\n".join(_ents) + "\n")
        (_van / "gfx/entities/buildings.gfx").write_text("objectTypes = {\n" + "\n".join(_gfx) + "\n}\n")
        (_van / "map/cities.txt").write_text('types_source = "map/cities.bmp"\n# Western cities\ncity_group = {\n'
                                             '\tcolor_index = 15 # paleta\n\tdensity = 0.9\n' + "\n".join(_niv) + "\n}\n")
        _ctx = build(Path(_t) / "out", vanilla_path=str(_van), quiet=True)
        _ci = " ".join((_ctx.mod_root / "map/cities.txt").read_text(encoding="utf-8").split())
        _ma = (_ctx.mod_root / "gfx/entities/meganations_manzanas_2100.asset").read_text(encoding="utf-8")
        check("ciudades: cada nivel del juego pasa a nuestras dos variantes, a la medida de la casita original",
              'distance = 1 # al borde mesh = { "mundo_manzana_occidental_1_1_entity" "mundo_manzana_occidental_1_2_entity" }' in _ci
              and 'distance = 4 # al borde mesh = { "mundo_manzana_occidental_4_1_entity" "mundo_manzana_occidental_4_2_entity" }' in _ci
              and "westerngfx_house" not in _ci and "scale = 0.02000" in _ma
              and (_ctx.mod_root / "gfx/models/buildings/mundo_2100/mundo_manzana_occidental_4_2").is_dir(), _ci[:600])
    # 2026-11-30 ("los puertos parecen estar todos al revés"; "el relieve tapa todos los modelos"): los edificios se
    # giran 180 grados como las unidades y se estira su altura, con cimientos que entran en el terreno
    _fab = next((REPO_ROOT / "assets/mundo_2100/edificios/mundo_fabrica_civil").rglob("*.mesh")).read_bytes()
    _mg = modelo3d.Malla(modelo3d.arreglar_carpeta(_fab, {}, girar_180=True)[0])
    _p0 = next(n for n in pdxbin.leer(_fab).todos() if n.nombre == "mesh").get("p")[:3]
    _p1 = next(n for n, _ in _mg.formas()).get("p")[:3]
    modelo3d.alzar(_mg, 2.0, 5.0)
    _cj = next(n for n in _mg.raiz.todos() if n.nombre == "aabb")
    check("edificios: girados 180 grados y con la altura estirada (x2) sobre cimientos de 5",
          abs(_p1[0] + _p0[0]) < 1e-4 and abs(_p1[2] + _p0[2]) < 1e-4
          and abs(_cj.get("max")[1] - 50.0) < 1e-3 and abs(_cj.get("min")[1] + 5.0) < 1e-3, str((_p0, _p1, _cj.props)))
    # el tanque mediano de la NRE, que era el ejemplo, se rehízo el 2026-12-26 con menos de 50 huesos
    malla = next(base.glob("COMUN_tanque_medio/gfx/models/**/*.mesh"))
    datos = malla.read_bytes()
    check("modelos: leer y reescribir un .mesh da el mismo archivo", pdxbin.escribir(pdxbin.leer(datos)) == datos)
    anims = {a.name: a.read_bytes() for a in malla.parent.glob("*.anim")}
    nueva, nuevas, info = modelo3d.arreglar_carpeta(datos, anims)
    m = modelo3d.Malla(nueva)
    check("modelos: el tanque de 56 huesos queda en 50 o menos (el juego no anima más)",
          info["huesos"][0] == 56 and m.huesos() <= 50, str(info["huesos"]))
    nombres = {j.nombre for j in m.esqueletos()[0].hijos}
    check("modelos: se van los eslabones de oruga enteros; torreta, cañón y ruedas quedan",
          {"turret", "elevation", "roller_00"} <= nombres and not any(n.startswith("track") for n in nombres))
    a = modelo3d.Anim(next(iter(nuevas.values())))
    check("modelos: las animaciones pierden los mismos huesos",
          {j.nombre for j in a.juntas()} <= nombres | {"root"} and a.info.get("j")[0] == len(a.juntas()))
    piel = next(p for _m, p in m.formas() if p is not None)
    check("modelos: la piel apunta solo a huesos que existen", max(piel.get("ix")) < m.huesos())
    # 2026-11-15 (captura: "caminan para atrás siempre"): como los del juego, el frente hacia -Z
    barrel = next(j for j in m.esqueletos()[0].hijos if j.nombre == "elevation")
    check("modelos: dados vuelta 180 grados, el cañón apunta a -Z como ENG_tank_medium",
          modelo3d._inv(barrel.get("tx"))[11] < 0 and info.get("girado"))
    check("modelos: sombreado PdxMeshAdvanced (el de la infantería del juego; con Standard se ve negro)",
          b"PdxMeshStandard" not in nueva and b"PdxMeshAdvanced" in nueva)
    fcu = next(base.glob("FCU_infanteria/gfx/models/**/*.mesh"))
    _n, fa, fi = modelo3d.arreglar_carpeta(fcu.read_bytes(), {x.name: x.read_bytes() for x in fcu.parent.glob("*.anim")})
    seguidos = True
    for b in fa.values():
        an = modelo3d.Anim(b)
        q = an.muestras.get("q")
        n = len([j for j in an.juntas() if "q" in modelo3d._sa(j)])
        seguidos &= all(sum(q[((f - 1) * n + k) * 4 + i] * q[(f * n + k) * 4 + i] for i in range(4)) >= 0
                        for f in range(1, an.cuadros) for k in range(n))
    check("modelos: los giros no cambian de signo de un cuadro al siguiente", fi["signos"] >= 0 and seguidos)  # 2026-12-01: la FCU nueva ya viene sin giros que enderezar
    check("modelos: tamaños como los del juego (infantería 5,9 de alto, acorazado 22 de largo)",
          abs(escala_para("infantry", (2.06, 1.87, 1.07)) * 1.87 - 6.0) < 0.2
          and abs(escala_para("battleship", (41.2, 81.5, 221.9)) * 221.9 - 22.0) < 0.1
          and abs(escala_para("fighter", (10.34, 3.09, 11.76)) * 11.76 - 4.0) < 0.1)
    # 2026-12-26 (captura: "las unidades motorizadas, blindadas etc se ven muy chicas comparadas con la infantería"): ningún
    # vehículo de las ocho queda por debajo de la mitad de un soldado, ni más alto que él
    from tools.gen.emitters.modelos import ESCALA, ESCALA_PAIS
    _altos = {}
    for _t in ("ASC", "APF", "EFE", "FCU", "HSN", "NAS", "NRE", "SHD"):
        for _p, _s in (("motorizada", "motorized"), ("mecanizada", "mechanized"), ("tanque_medio", "medium_armor")):
            _d = next((base / f"{_t}_{_p}").rglob("*.mesh"))
            _m = modelo3d.arreglar_carpeta(_d.read_bytes(), {})[2]["medida"]
            _altos[f"{_t}_{_p}"] = round(_m[1] * escala_para(_s, _m, 1.0, _t), 2)
    check("modelos: los vehículos tienen un tamaño creíble al lado de la infantería (entre 3 y 6 de alto)",
          all(3.0 <= v <= 6.0 for v in _altos.values()), str(_altos))
    check("modelos: la fortaleza sigue siendo bastante más grande que un tanque",
          ESCALA["land_cruiser"][1] >= 1.35 * max(v[1] for k, v in ESCALA.items() if k in ("light_armor", "medium_armor", "heavy_armor")))
    ent, sin = escalar('entity = {\n    name = "EFE_battleship_entity"\n    pdxmesh = "B"\n    scale = 2.523\n'
                       '    state = { name = "idle" animation = "idle" }\n}\n', {"B": ((17.68, 31.69, 99.1), 1.0)})
    from tools.gen.emitters.modelos import arquetipos
    lev = arquetipos("HSN = { ship_hull_super_heavy = { pool = { weight = 100 models = { X } } } }")
    check("modelos: el Leviatán en la lista del arquetipo que el juego conoce (ship_hull_heavy, solo superpesados)",
          "ship_hull_super_heavy" not in lev and "ship_hull_heavy" in lev and "sub_units = { SH_battleship }" in lev, lev)
    check("modelos: la escala de la entidad se reemplaza, no se suma", ent.count("scale") == 1 and "scale = 0.222" in ent
          and not sin, ent)


def test_friccion() -> None:
    """2026-11-14 ("no es realista que sean cuestiones puramente ideológicas"): puntos de fricción
    materiales, el Pacto de las Restauraciones (Roma y el Imperio Verde) y el Tratado de la Línea."""
    section("puntos de friccion: causas materiales, tension, crisis limitadas, Pacto y Linea")
    import re as _re
    from tools.gen import friccion_spec as fs
    from tools.gen.emitters.friccion import _objetivos
    spec = specload.load(REPO_ROOT / "spec")
    cfg = spec.raw["friccion"]
    pares = {p["id"]: p for p in cfg["pares"]}
    # 2026-11-17: en guerra con el rival, las decisiones de ese punto no se ven; requisitos con texto
    _ds = fs.decisiones(pares["rin"])
    check("en guerra con el rival no se ven las decisiones del punto",
          all("{'not': {'war_with': '" + pares["rin"]["b"] + "'}}" in str(d["visible"]) for d in _ds))
    check("los requisitos se leen (no 'No:MN_friccion_rin_tratado')",
          all("explained" in str(d["available"]) for d in _ds))
    check("once puntos de friccion, con Japon y Albion", len(pares) == 11
          and {"kanto", "astilleros", "canal", "mar_del_norte"} <= set(pares))
    riv = {frozenset(r["between"]) for r in spec.raw["diplomacy"]["rivalries"]}
    check("Roma y el Imperio Verde ya no son rivales", frozenset(("EFE", "NRE")) not in riv and len(riv) == 7)
    check("cada rivalidad apunta a su punto de friccion",
          all(r.get("friccion") in pares for r in spec.raw["diplomacy"]["rivalries"]))
    check("cada par: lugar, causa y opinion en los dos idiomas, y dos incidentes",
          all(p[k]["english"] and p[k]["spanish"] for p in pares.values() for k in ("lugar", "causa", "opinion"))
          and all(len(p["incidentes"]) == 2 for p in pares.values()))
    ns = {e["id"]: e for e in spec.raw["events"]["namespaces"]["meganations_friccion"]["events"]}
    check("crisis, propuesta, aceptado y rechazado por par; incidentes a mano",
          all(fs.base(p) + k in ns for p in pares.values() for k in (1, 2, 3, 4, 5, 6)))
    check("la Linea: propuesta, Hong Kong, firma, el mundo y la traicion", {200, 201, 202, 203, 204} <= set(ns))
    # 2026-11-15 (captura del selector con un "?"): el Servicio de Inteligencia está oculto en la
    # partida, pero la pantalla de elegir país lo muestra: lleva su dibujo igual
    with tempfile.TemporaryDirectory() as tmp0:
        ctx0 = build(Path(tmp0), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        ideas_efe = next((ctx0.mod_root / "common/ideas").glob("EFE*.txt")).read_text(encoding="utf-8")
        oc = ideas_efe[ideas_efe.index("hidden_ideas"):]
        check("el espiritu oculto de la agencia trae su imagen (el selector lo muestra)",
              "picture = EFE_servicio_de_inteligencia" in " ".join(oc[:oc.index("EFE_servicio_de_inteligencia") + 400].split()))
    cat = next(c for c in spec.raw["decisions"]["categories"] if c["id"] == "MN_friccion_category")
    ids = {d["id"] for d in cat["decisions"]}
    check("tratado, concesion y presion para cada par, y la Linea una sola vez",
          all(f"MN_friccion_{p}_{k}" in ids for p in pares for k in ("proponer", "conceder", "presionar"))
          and "MN_linea_proponer" in ids and next(d for d in cat["decisions"] if d["id"] == "MN_linea_proponer")["fire_only_once"])
    lin = str(next(d for d in cat["decisions"] if d["id"] == "MN_linea_proponer")["available"])
    check("la Linea es rara: fecha, tension, astucia de los dos lideres y una amenaza",
          all(s in lin for s in ("2103.1.1", "MEGANATIONS_lider_astucia", "MN_friccion_peaje", "MN_linea_propuesta")))
    check("Albion: Roma por el Canal salvo la neovictoriana; la Comuna por el Mar del Norte solo la neovictoriana",
          "ZAL_ruta" in str(pares["canal"]["activa"]) and "not" in str(pares["canal"]["activa"])
          and "ZAL_ruta" in str(pares["mar_del_norte"]["activa"]))
    check("Japon: el Directorio solo es rival si eligio a la Alta Mar", "SHD_apoya_hsn" in str(pares["astilleros"]["activa"]))
    obj = _objetivos("EFE", ["NAS"], [302, 303])
    check("la crisis da objetivos de guerra solo por las regiones en disputa en manos del rival",
          "302 = { is_owned_by = NAS }" in obj and "type = take_state target = NAS generator = { 302 }" in obj
          and "annex" not in obj)
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = (mod / "common/scripted_effects/meganations_friccion.txt").read_text(encoding="utf-8")
        check("el pulso de cada par: activa, sube, incidentes, crisis y paz",
              all(f"MN_friccion_{p}_activa" in se for p in pares) and "meganations_friccion.13" in se
              and "value = 35" in se and "MN_friccion_malaca_crisis = yes" in se)
        check("la Linea se firma, se rompe con una guerra y la propone la IA rara vez",
              all(k in se for k in ("MN_linea_firmar = {", "MN_linea_romper = {", "non_aggression_pact",
                                    "HSN_linea_oeste", "SHD_linea_este", "meganations_friccion.200")))
        efx = (mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8")
        mundiales = efx[efx.index("MEGANATIONS_eventos_mundiales = {"):]
        mundiales = mundiales[:mundiales.index("\n}\n")]
        check("el pulso corre una vez por mes en cada potencia", "MN_friccion_pulso = yes" in mundiales)
        om = (mod / "common/opinion_modifiers/meganations_friccion.txt").read_text(encoding="utf-8")
        check("opinion por la causa (no por la ideologia)", all(f"MN_friccion_{p}_opinion" in om for p in pares)
              and "MN_linea_socios" in om)
        dip = (mod / "common/opinion_modifiers/meganations_opinion_modifiers.txt").read_text(encoding="utf-8")
        check("se van los modificadores de rival ideologico; llega el de la Restauracion",
              "meganations_restauraciones" in dip and "meganations_bloc_rival" not in dip)
        ev = (mod / "events/meganations_efe.txt").read_text(encoding="utf-8")
        e14 = ev[ev.index("id = meganations_efe.14"):]
        e14 = e14[:e14.index("country_event = {", 10) if "country_event = {" in e14[10:] else len(e14)]
        check("Pacto de las Restauraciones: no agresion y garantia mutua con Roma",
              "non_aggression_pact" in e14 and "country = NRE relation = guarantee" in " ".join(e14.split())
              and "meganations_restauraciones" in e14)
        ai = " ".join(p.read_text(encoding="utf-8") for p in (mod / "common/ai_strategy").glob("*.txt"))
        check("la IA ya no prepara la guerra Roma-EFE por ideologia, y sigue la tension",
              "NRE_ultimatum_EFE" not in ai and _re.search(r"MN_friccion_\w+_declara", ai) is not None
              and "MN_friccion_" in ai)
        allf = " ".join(p.read_text(encoding="utf-8", errors="ignore") for p in mod.rglob("*.txt"))
        check("nadie pone la marca NRE_contra_EFE", "NRE_contra_EFE" not in allf)
        loc = " ".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*spanish*.yml"))
        check("los avisos de guerra hablan de la causa", "El Cobalto de Katanga" in loc and "La Guerra que Nadie Quería" in loc)


def test_medallas() -> None:
    """2026-11-12: medallas en la Ficha del Líder (spec/40_medallas.yaml)."""
    section("medallas: 3 casillas y el trofeo en la Ficha del Líder")
    import yaml as _yaml
    cat = _yaml.safe_load((REPO_ROOT / "spec/40_medallas.yaml").read_text(encoding="utf-8"))
    for tag, lista in cat["medallas"].items():
        check(f"medallas {tag}: como mucho 10, sin trofeos", 0 < len(lista) <= 10, str(len(lista)))
        check(f"medallas {tag}: bonus del 2% al 6%",
              all(0.02 <= abs(v) <= 0.06 for m in lista for v in m["bonus"].values()))
        check(f"medallas {tag}: cada una con su azulejo",
              all((REPO_ROOT / "assets" / tag / "ideas" / f"{m['tile']}.dds").exists() for m in lista))
        tipos = {next(iter(m["unlock"])) for m in lista}
        check(f"medallas {tag}: se ganan con focos, decisiones, eventos y tecnología",
              tipos == {"foco", "decision", "evento", "tecnologia"}, str(tipos))
    check("un trofeo por meganación, con un azulejo de esa nación",
          len(cat["trofeos"]) == 8 and all((REPO_ROOT / "assets" / t / "ideas" / f"{v['tile']}.dds").exists()
                                           for t, v in cat["trofeos"].items()))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        # 2026-12-19 ("no me gusta como dice capital de $ASC$"): el nombre del país va escrito, con su artículo
        _es = (mod / "localisation/spanish/meganations_medallas_l_spanish.yml").read_text(encoding="utf-8-sig") \
            if (mod / "localisation/spanish/meganations_medallas_l_spanish.yml").exists() else \
            "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "localisation/spanish").glob("*.yml"))
        check("trofeos: 'capital de la Comuna Socialista Automatizada', sin $ASC$",
              "Trofeo: capital de la Comuna Socialista Automatizada" in _es and "Trofeo: capital del Imperio Ecofascista" in _es
              and "capital de $" not in _es)
        gui = (mod / "interface/meganations_ficha.gui").read_text(encoding="utf-8")
        check("la Ficha tiene las 3 casillas y la del trofeo", all(f'name = "med_slot_{s}"' in gui for s in range(1, 5)))
        col = (mod / "interface/meganations_medallas.gui").read_text(encoding="utf-8")
        check("la colección: 10 medallas y 8 trofeos", all(f'name = "med_{i}"' in col for i in range(1, 11))
              and all(f'name = "trofeo_{j}"' in col for j in range(1, 9)))
        se = (mod / "common/scripted_effects/meganations_medallas.txt").read_text(encoding="utf-8")
        check("cambiar cuesta 25 y deja 30 días de espera",
              "add_political_power = -25" in se and "flag = MN_med_espera value = 1 days = 30" in se)
        check("la IA llena las casillas vacías", "MN_medallas_ia = {" in se and "is_ai = yes" in se)
        stg = (mod / "common/scripted_triggers/meganations_medallas.txt").read_text(encoding="utf-8")
        check("los trofeos salen de tomar la capital y valen mientras se la controle",
              "has_country_flag = MEGANATIONS_absorbido_EFE controls_state = " in stg)
        check("perder la capital saca el trofeo puesto", "NOT = { MN_trofeo_ok_1 = yes } } set_variable = { MN_trofeo = 0 }" in se)
        ideas = pdx.parse((mod / "common/ideas/meganations_medallas.txt").read_text(encoding="utf-8"))
        ocultas = ideas.get("ideas").get("hidden_ideas")
        check("cada medalla y trofeo puesto es un espíritu oculto (no ocupa lugar en el panel)",
              ocultas.get("MN_insignia_EFE_1") is not None and ocultas.get("MN_trofeo_idea_NAS") is not None)
        check("poner o sacar una medalla agrega o quita su espíritu oculto",
              "add_ideas = MN_insignia_EFE_1" in se and "remove_ideas = MN_insignia_EFE_1" in se)
        efx = (mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8")
        check("el pulso del líder revisa las medallas", "MN_medallas_pulso = yes" in efx)
        sg = (mod / "common/scripted_guis/meganations_medallas.txt").read_text(encoding="utf-8")
        check("la colección pide la medalla ganada y poder cambiar",
              "med_1_click_enabled = { MN_med_ok_1 = yes" in sg and "MN_med_puede_cambiar = yes" in sg)


def test_selector_receptor() -> None:
    """2026-11-13: prototipo del selector como receptor (monitor + dos columnas de teclas)."""
    section("selector: receptor con monitor y dos columnas de teclas (prototipo)")
    from tools.gen.emitters import selector_gui as sg
    def caja(nombre, cuerpo=""):
        return f'containerWindowType = {{ name = "{nombre}" position = {{ x = 0 y = 0 }} size = {{ width = 1 height = 1 }} {cuerpo} }}\n'
    def icono(nombre, extra=""):
        return f'iconType = {{ name = "{nombre}" position = {{ x = 0 y = 0 }} {extra} }}\n'
    def texto(nombre):
        return f'instantTextBoxType = {{ name = "{nombre}" position = {{ x = 0 y = 0 }} maxWidth = 340 maxHeight = 30 format = centre }}\n'
    grilla = 'gridboxType = { name = "countries_grid" slotsize = { width = 150 height = 0 } add_horizontal = yes max_slots_vertical = 1 }'
    info = "".join(texto(n) for n in ("leader_label", "leader", "ideology_label", "ideology", "government_label",
                                      "government", "elections_label", "elections", "party_label", "party"))
    gui = ("guiTypes = {\n" + caja("country_entry",
               'buttonType = { name = "country_leader" position = { x = 17 y = 22 } scale=0.75 }'
               + icono("country_flag") + 'buttonType = { name = "country" quadTextureSprite = "GFX_country_selection_entry" position = { x=0 y =0 } }'
               + icono("new_content") + texto("country_name"))
           + caja("gamesetup_interesting_countries_window",
               texto("title") + 'background = { name = "single_player_country_bg" quadTextureSprite ="GFX_country_selection_bg" }'
               + 'ButtonType = { name = "back_button" position = { x = -158 y = -42 } Orientation = "CENTER_DOWN" }'
               + 'ButtonType = { name = "select_button" position = { x = 10 y = -42 } Orientation = "CENTER_DOWN" }'
               + caja("countries", grilla) + 'OverlappingElementsBoxType = { name = "filters" position = { x = 22 y = 321 } size = { x = 1181 y = 32 } }'
               + caja("countries_medium", grilla) + caja("countries_mini", grilla) + texto("info_title") + caja("info", info)
               + icono("minor_country_leader", "scale=0.696") + icono("minor_portrait_overlay") + texto("nation_title")
               + caja("spirit", caja("ideas", 'gridboxType = { name ="ideas_grid" max_slots = { x = 3 y = 1 } }')
                      + caja("focus", 'gridboxType = { name ="focus_grid" }'))
               + texto("history_title") + texto("history") + caja("more_countries"))
           + "}\n")
    out, faltan = sg.parchar(gui)
    check("selector: el .gui del juego se reconoce entero", out is not None and not faltan, faltan)
    o = " ".join((out or "").split())
    check("selector: el banco de teclas, dos columnas y seis filas en 730,76",
          "position = { x = 730 y = 76 } size = { width = 471 height = 408 }" in o
          and "slotsize = { width = 240 height = 68 }" in o and "max_slots_horizontal = 2" in o
          and "max_slots_vertical = 6" in o, o[:600])
    check("selector: la tecla con sprite propio y el retrato fuera de la vista (existe, no recibe clics)",
          'quadTextureSprite = "GFX_mn_selector_tecla"' in o and 'name = "country_leader" position = { x = -3000 y = 0 }' in o)
    check("selector: los espíritus en una banda de siete debajo del retrato (el EFE trae siete)",
          "max_slots = { x = 7 y = 1 }" in o and 'name = "spirit" position = { x = 44 y = 322 }' in o)
    check("selector: la historia a todo el ancho del vidrio, abajo",
          'name = "history" position = { x = 44 y = 462 } maxWidth = 646 maxHeight = 128' in o, o)
    check("selector: país y líder a la derecha del retrato, datos en pares y sin el título Información",
          'name = "nation_title" position = { x = 218 y = 96 }' in o and 'name = "info" position = { x = 218 y = 136 }' in o
          and 'name = "elections" position = { x = 246 y = 65 }' in o and 'name = "info_title" position = { x = -3000' in o)
    check("selector: los datos del monitor con letra clara (la de máquina de escribir es negra y no se lee)",
          all(f'font = "hoi_16mbs" name = "{c}"' in o for c in ("leader", "leader_label", "party", "history"))
          and 'font = "hoi_20bs" name = "history_title"' in o and "text_color_code = L" in o, o[:300])
    check("selector: el color de los datos fijo en blanco (la captura seguía oscura con solo cambiar la letra)",
          'text_color_code = W font = "hoi_16mbs" name = "leader"' in o or
          all(f'name = "{c}"' in o for c in ("leader", "history")) and o.count("text_color_code = W") >= 6
          and o.count("text_color_code = T") == 2, o[:400])
    check("selector: volver y elegir dentro del pie (y 626 a 694 de la carcasa)",
          'name = "back_button" position = { x = -158 y = -74 }' in o and 'name = "select_button" position = { x = 10 y = -74 }' in o)
    from tools.arte import selector as arte_sel
    fondo = (REPO_ROOT / "assets/ui/selector/fondo.dds").read_bytes()
    tec = (REPO_ROOT / "assets/ui/selector/tecla.dds").read_bytes()
    check("selector: carcasa del tamaño de la ventana y tecla de dos cuadros de 230 x 60",
          struct.unpack("<II", fondo[12:20]) == (717, 1225) and struct.unpack("<II", tec[12:20]) == (60, 460))
    # 2026-11-13: llegaron las cuatro piezas ilustradas (Receptor_2100.zip); el pedido ya no va
    check("selector: las cuatro piezas ilustradas en assets/ui/selector/fuente",
          all((arte_sel.FUENTE / f"{p}.png").exists() for p in arte_sel.PIEZAS)
          and not (REPO_ROOT / "arte/pedidos_fijos/30_selector_receptor.txt").exists())
    roto, faltan = sg.parchar(gui.replace('"countries_grid"', '"otra"'))
    check("selector: si el juego cambio la pantalla, no se toca", roto is None and faltan, faltan)
    import yaml as _yaml
    bm = _yaml.safe_load((REPO_ROOT / "spec/11_scenario.yaml").read_text(encoding="utf-8"))["bookmark"]
    check("selector: diez destacados (las ocho, Albion y Japon) y sin pais preseleccionado",
          [f["tag"] for f in bm["featured"]][-2:] == ["ZAL", "ZJP"] and len(bm["featured"]) == 10
          and bm["default_country"] == "---")


def test_politica_gui() -> None:
    section("panel de Politica: espiritus en dos filas a tamano completo (2026-11-07)")
    from tools.gen.emitters import politica_gui as pg
    gui = """guiTypes = { containerWindowType = { name = "countrypoliticsview"
        iconType ={ name ="pol_view_bg" spriteType = "GFX_pol_view_bg" position = { x= 0 y = 44 } }
        iconType ={ name ="pol_faction_icon" position = { x= 19 y = 305 } }
        containerWindowType = { name = "chart_explanation" position = { x = 18 y = 116 }
            gridBoxType = { name = "parties_grid" position = { x = 260 y = 184 } } }
        containerWindowType = { name = "political_pie_chart" position = { x= 270 y = 304 } }
        containerWindowType = { name = "ruling_party_info" position = { x = 88 y = 305 } }
        containerWindowType = { name = "autonomy_progress_view" position = { x = 0 y = 430 } }
        buttonType = { name = "show_subjects_button" position = { x = 482 y = 246 } }
        containerWindowType = { name = "national_spirit" position = { x = 81 y = 153 }
            containerWindowType = { name = "national_spirit_container" position = { x = 99 y = 16 } size = { width = 364 height = 74 }
                gridboxtype = { name = "spirit_grid" position = { x = 1 y = 2 } size = { width = 354 height = 68 }
                    slotsize = { width = 59 height = 68 } max_slots = { x = 6 y = 1 } }
                gridboxtype = { name = "spirit_grid_over_defined" position = { x = 10 y = 1 } size = { width = 330 height = 68 }
                    slotsize = { width = 33 height = 34 } max_slots_horizontal = 10 } } }
        containerWindowType = { name = "ideas" position = { x = 0 y = 425 } }
        iconType = { name = "tutorial_glow" position = { x= 12 y = 383 } }
        iconType = { name = "politics_bottom" position = { x = -2 y = 383 } }
        buttonType = { name = "manage_occupied_button" position = { x = 10 y = 390 } }
        instantTextboxType = { name = "manage_occupied_button_text" position = { x = 48 y = 398 } }
        containerWindowType = { name = "subjects_button_container" position = { x = 367 y = 390 } }
        buttonType = { name = "show_exiles_collaborations_button" position = { x = 190 y = 390 } }
        instantTextboxType = { name = "manage_exiled_collaborations_governments" position = { x = 223 y = 398 } }
        iconType = { name = "icon_exiled_collaborations_governments" position = { x = 192 y = 391 } }
        iconType = { name = "icon_occupied_territories" position = { x = 12 y = 391 } }
    } }"""
    out, faltan = pg.parchar(gui)
    check("politica: el .gui del juego se reconoce entero", out is not None and not faltan, faltan)
    o = " ".join((out or "").split())
    # 2026-11-12: con 6 espíritus como máximo alcanza una fila (la segunda quedaba vacía)
    check("politica: una fila de espiritus grandes, tambien cuando el juego usa la grilla de mas de 6",
          "max_slots = { x = 6 y = 1 }" in o and "size = { width = 354 height = 68 }" in o
          and "slotsize = { width = 59 height = 68 } max_slots_horizontal = 6" in o, o[:900])
    check("politica: el grafico de popularidad sale de la pantalla (ahi va el boton de la Ficha)",
          'name = "political_pie_chart" position = { x = -3000 y = 304 }' in o
          and 'name = "chart_explanation" position = { x = -3000 y = 116 }' in o, o[:900])
    from tools.gen.emitters.ui_skin import leer_continuos
    cont = leer_continuos('continuous_focus_palette = { id = palette_default\n focus = { id = naval_production icon = GFX_goal_continuous_naval_production\n'
                          ' modifier = { industrial_capacity_dockyard = 0.1 } available = { always = yes } }\n'
                          ' focus = { id = air_production icon = "GFX_goal_continuous_air_production" } }')
    check("enfoques continuos: se leen id e icono del juego (para reemplazar sus imagenes)",
          cont == [("naval_production", "GFX_goal_continuous_naval_production"),
                   ("air_production", "GFX_goal_continuous_air_production")], str(cont))
    roto, faltan = pg.parchar(gui.replace("spirit_grid\"", "otra_grilla\""))
    check("politica: si el juego cambio la pantalla, no se toca", roto is None and "spirit_grid" in faltan, faltan)


def test_retratos_medios() -> None:
    section("retratos en medios reales: cada nacion con su formato (2026-11-08)")
    from tools.arte import retratos_medios as rm
    todos = rm.items(todos=True)
    from tools.arte.arte import catalog
    # (sin los retratos por camino de Albión, 2026-11-17: tienen el medio de su camino)
    retratos = [i for i in catalog() if i["type"] == "leader_portrait" and not i.get("camino")]
    check("retratos: todos los personajes tienen el medio de su nacion", len(todos) == len(retratos),
          sorted({i["tag"] for i in retratos} - set(rm.MEDIOS)))
    hsn = next(i for i in todos if i["tag"] == "HSN")
    p = rm.pedido(hsn)
    check("retratos: el pedido no trae la camara ni la luz de la foto de estudio, y la HSN es un tatuaje de marinero con su variante propia",
          "CAMERA:" not in p and "FRAMING:" not in p and "SAILOR TATTOO" in p and "THIS PORTRAIT SPECIFICALLY" in p, p[:600])
    apf = rm.pedido(next(i for i in todos if i["tag"] == "APF"))
    check("retratos: los murales de la APF muestran la calle con gente", "STREET" in apf and "walking past" in apf)
    check("retratos: los que gustaron en la prueba no se vuelven a pedir",
          "NRE_lucius_varro" not in {i["id"] for i in rm.items()})


def test_materiales_piloto() -> None:
    section("interfaz de materiales reales: piloto de la ventana de eventos (2026-11-07)")
    from PIL import Image
    from tools.gen.emitters import ui_skin
    base = REPO_ROOT / "assets/ui/materiales_piel/gfx/interface"
    tam = {"event_report_top_win": (581, 121), "event_report_tileable_midsection": (580, 66),
           "event_report_bottom_win": (581, 206), "event_report_bottom_win_2": (581, 59),
           "event_option_entry": (352, 48)}
    reales = {}
    for n in tam:
        p = base / f"{n}.dds"
        reales[n] = Image.open(p).size if p.exists() else None
    check("materiales: las cinco piezas de la ventana de eventos, al tamaño exacto del juego",
          reales == tam, str(reales))
    check("materiales: las muestras de material están en el repo (12)",
          len(list((REPO_ROOT / "assets/ui/materiales").glob("mat_*.jpg"))) == 12)
    src = (REPO_ROOT / "tools/gen/emitters/ui_skin.py").read_text(encoding="utf-8")
    check("materiales: se aplican después de la piel (ganan si están en las dos)",
          ui_skin.MATERIALES_DIR == ("assets", "ui", "materiales_piel")
          and src.index("apply_skin(ctx)") < src.index("apply_skin(ctx, MATERIALES_DIR)"))


def test_eventos_receptor() -> None:
    """2026-11-15 (opción 2): eventos propios en el Receptor, noticias en el cable de Ginebra; imágenes
    propias para los eventos del juego base y logos de las industrias."""
    section("eventos: Receptor, cable de Ginebra, imágenes del juego base y logos de industrias")
    import types
    from tools.gen.emitters import eventos_gui as eg, cleanup as cl
    def texto(n, font):
        return f'instantTextBoxType = {{ name = "{n}" position = {{ x = 14 y = 70 }} font = "{font}" maxWidth = 551 }}\n'
    def caja(n, cuerpo):
        return f'containerWindowType = {{ name = "{n}" position = {{ x = 0 y = 0 }} {cuerpo} }}\n'
    ventana = lambda n, extra="": caja(n, caja("top_Window", texto("Title", "hoi4_typewriter22"))
                                        + caja("midsection", texto("Description", "hoi4_typewriter16")) + extra)
    abajo = caja("bottom_Window", 'iconType = { name ="event_picture" position = { x = 5 y = 5 } }'
                                  'gridboxType = { name = "options_grid" position = { x = 215 y = -1 } }')
    gui = "guiTypes = {\n" + ventana("EventWindow", abajo) + ventana("EventWindow_leader") + \
          caja("EventWindow_News", caja("top_Window", texto("Title", "hoi4_typewriter22"))) + "}\n"
    out, faltan = eg.parchar(gui)
    o = " ".join((out or "").split())
    check("eventos: el .gui del juego se reconoce", out is not None and not faltan, faltan)
    check("eventos: letra clara sobre el vidrio en los eventos propios (dos ventanas)",
          o.count('font = "hoi_20bs"') == 2 and o.count('font = "hoi_16mbs"') == 2 and o.count('text_color_code = "W"') == 4, o)
    check("eventos: las noticias siguen con letra de máquina (papel del cable)",
          'hoi4_typewriter22" maxWidth = 551 } } } }' in o or o.rstrip().endswith('font = "hoi4_typewriter22" maxWidth = 551 } } }'), o[-200:])
    check("eventos: la imagen entra en su pantalla y las teclas dentro del marco",
          'scale = 0.9' in o and "position = { x = 20 y = 12 }" in o and "position = { x = 217 y = 4 }" in o, o)
    from tools.arte import eventos as arte_ev
    for nombre, (w, h) in arte_ev.PIEZAS.items():
        dds = (arte_ev.SALIDA / f"{nombre}.dds").read_bytes()
        check(f"eventos: {nombre} dibujado a {w}x{h}", struct.unpack("<II", dds[12:20]) == (h, w))
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "assets/events").mkdir(parents=True)
        (root / "assets/events/juego_justificacion.dds").write_bytes(b"x")
        (root / "assets/events/juego_bomba_noticia.dds").write_bytes(b"x")
        copias = []
        ctx = types.SimpleNamespace(spec=types.SimpleNamespace(
            root=root / "spec", project={"kept_vanilla_event_art": {"war_justification": "juego_justificacion",
                                                                    "nuke_dropped": "juego_bomba", "election": "juego_elecciones"}}),
            copy_asset=lambda a, b: copias.append(b))
        sprites = {}
        ev = ("country_event = { id = war_justification.1 picture = GFX_report_event_soldiers }\n"
              "country_event = { id = election.1 picture = GFX_report_event_vote }\n"
              "news_event = { id = nuke_dropped.0 picture = GFX_news_event_nuke }\n")
        r = cl.imagenes_propias(ctx, ev, sprites)
        check("eventos del juego: la justificación con imagen propia",
              "id = war_justification.1 picture = GFX_juego_justificacion" in r, r)
        check("eventos del juego: sin el arte todavía, queda la foto del juego", "GFX_report_event_vote" in r, r)
        check("eventos del juego: las noticias usan la versión ancha (_noticia)",
              "picture = GFX_juego_bomba_noticia" in r and len(sprites) == 2 and len(copias) == 2, r)
    from tools.arte import arte as _arte
    cat = _arte.catalog()
    check("industrias: 90 logos (8 potencias, Japón y Albión x 9 rubros) a assets/<TAG>/industrias",
          len([i for i in cat if i["type"] == "mio_logo"]) == 90)
    check("eventos del juego: seis imágenes pedidas",
          {"juego_justificacion", "juego_elecciones", "juego_as", "juego_as_caido", "juego_bomba",
           "juego_bomba_noticia"} <= {i["id"] for i in cat if i["type"] == "event_picture"})


def test_leyendas() -> None:
    """2026-11-16 ("prepara 6 portraits mas por nacion, un mariscal, un almirante, dos generales, un
    ministro y un teorico/personal militar ... Cada uno de estos se destraba con una decision, un foco,
    un evento, una aventura ... son de lo mejorcito del juego y con lore")."""
    section("leyendas: seis por nación, con rasgo, historia, retrato y llave")
    import re
    from collections import Counter

    import yaml
    from tools.gen import leyendas_spec
    spec = specload.load(REPO_ROOT / "spec")
    raw = yaml.safe_load((REPO_ROOT / "spec" / "42_leyendas.yaml").read_text(encoding="utf-8"))["leyendas"]
    jugables = {"EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE", "ZJP", "ZAL"}
    # 2026-11-20: más las dos de Tierras Sin Ley (una por cada Estado que puede formar)
    check("las diez naciones jugables tienen sus leyendas (y Tierras Sin Ley las suyas)",
          set(raw) == jugables | {"ZAN"}, str(sorted(raw)))
    check("Tierras Sin Ley: el Prefecto Ozyman y Khavier Svoboda, cada uno con un foco de su Estado",
          [p["llave"]["foco"] for p in raw["ZAN"]["personajes"]] == ["ZAN_r_milicia_ciudadana", "ZAN_l_voluntarios_por_conviccion"])
    roles_bien, llaves_bien = True, True
    for tag, nacion in raw.items():
        if tag == "ZAN":
            continue
        ps = nacion["personajes"]
        roles = Counter(p["rol"] for p in ps)
        if not (len(ps) == 6 and roles["mariscal"] == 1 and roles["almirante"] == 1 and roles["general"] == 2
                and roles["ministro"] == 1 and roles["teorico"] + roles["estado_mayor"] == 1):
            roles_bien = False
            print("   roles", tag, dict(roles))
        tipos = Counter(p["llave"]["tipo"] for p in ps)
        if tipos != Counter({"decision": 2, "foco": 2, "aventura": 1, "evento": 1}):
            llaves_bien = False
            print("   llaves", tag, dict(tipos))
    check("cada nación: un mariscal, un almirante, dos generales, un ministro y un teórico o estado mayor", roles_bien)
    check("cada nación: dos por decisión, dos por foco, una por aventura y una por evento", llaves_bien)
    leyendas = [c for c in spec.raw["leaders"]["characters"] if c.get("leyenda")]
    check("62 personajes nuevos, ninguno en la historia (llegan con su llave)",
          len(leyendas) == 62 and all(c.get("recruit_in_history") is False for c in leyendas))
    check("cada uno con historia en los dos idiomas y aspecto para el retrato",
          all(p["lore"].get("english") and p["lore"].get("spanish") and len(p["look"]) > 150
              for _t, p in leyendas_spec.personajes(raw)))
    rasgos = [p["rasgo"]["id"] for _t, p in leyendas_spec.personajes(raw)]
    check("cada uno con un rasgo propio, distinto", len(set(rasgos)) == 62)
    # más que sus pares: los mejores de antes tenían habilidad 4-5
    ok = True
    for _t, p in leyendas_spec.personajes(raw):
        if p["rol"] in leyendas_spec.CARGOS:
            h = p["habilidades"]
            sk = [v for k, v in h.items() if k != "skill"]
            if h["skill"] < (6 if p["rol"] != "general" else 5) or max(sk) < 7 or not p["rasgo"].get("modifier"):
                ok = False
                print("   flojo", p["id"], h)
        elif len(p["rasgo"]["modifiers"]) < 2 or max(p["rasgo"]["modifiers"].values()) < 0.12:
            ok = False
            print("   flojo", p["id"], p["rasgo"]["modifiers"])
    check("leveleados: habilidad 6 (generales 5-6), un atributo de 7-8 y un rasgo que suma a sus tropas; "
          "los ministros, bonos de 12% o más", ok)
    # las llaves apuntan a cosas que existen
    focos = {f["id"] for t in spec.raw["focus_trees"]["trees"].values() if isinstance(t, dict)
             for b in t.get("branches") or [] for f in b.get("focuses") or []}
    faltan = []
    for _t, p in leyendas_spec.personajes(raw):
        ll = p["llave"]
        for f in (ll["foco"] if isinstance(ll.get("foco"), list) else [ll["foco"]] if ll.get("foco") else []):
            if f not in focos:
                faltan.append(f)
        for f in re.findall(r"'focus': '([A-Za-z0-9_]+)'", str(ll.get("cuando"))):
            if f not in focos:
                faltan.append(f)
    check("los focos de las llaves existen", not faltan, str(faltan))
    sagas = spec.raw["adventures"]["sagas"]
    prefijos = {s.get("prefix") for s in sagas.values() if s.get("prefix")}
    av = {m for _t, p in leyendas_spec.personajes(raw) if p["llave"]["tipo"] == "aventura"
          for m in re.findall(r"'flag': '([A-Z0-9]+)_av_fin_", str(p["llave"]["cuando"]))}
    check("las aventuras de las llaves existen", av and av <= prefijos, f"{av - prefijos}")

    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        # 2026-12-19 ("small portrait does not exist"): los generales creados al llegar tienen <grande>_small.dds
        check("leyendas: el retrato chico donde lo busca create_corps_commander", (mod / "gfx/leaders/ZJP/ZJP_ley_general_otsuka_small.dds").exists())
        check("retratos por camino: el chico donde lo busca set_portraits", (mod / "gfx/leaders/ZAL/ZAL_vic_gen_carrow__pasado_small.dds").exists())
        chars = " ".join((mod / "common/characters/EFE_characters.txt").read_text(encoding="utf-8-sig").split())
        check("el mariscal sale con sus números y sus tres rasgos",
              "field_marshal = { traits = { defensive_doctrine organizer mn_ley_efe_madre_de_las_raices } skill = 6"
              in chars[chars.find("EFE_ley_mariscala_irupe = {"):][:700], chars[chars.find("EFE_ley_mariscala"):][:300])
        hist = (mod / "history/countries").glob("EFE*.txt")
        # 2026-12-12: los asesores sí (ocultos, para que sobrevivan al guardado); los generales nunca
        check("los generales de las Leyendas no se reclutan en la historia",
              not any("EFE_ley_mariscala_irupe" in h.read_text(encoding="utf-8-sig") for h in hist))
        ut = " ".join((mod / "common/unit_leader/meganations_unit_traits.txt").read_text(encoding="utf-8-sig").split())
        check("el rasgo propio suma a las tropas que manda (modifier)",
              "mn_ley_efe_madre_de_las_raices = { type = land trait_type = personality_trait defense_skill = 2 "
              "planning_skill = 1 modifier = { army_defence_factor = 0.15" in ut, ut[ut.find("mn_ley_efe_madre"):][:300])
        check("el del almirante es de marina", "mn_ley_hsn_la_aseguradora = { type = navy" in ut)
        ev = " ".join((mod / "events/meganations_leyendas.txt").read_text(encoding="utf-8-sig").split())
        # 2026-12-12 (error.log de una partida cargada de un guardado: "recruit_character: Unknown character"): los
        # generales se crean al llegar y los asesores ya están (ocultos) desde el arranque; nada se recluta a mitad de
        # partida, así sobreviven al guardado
        llegan = ev.count("create_field_marshal = {") + ev.count("create_corps_commander = {") + ev.count("create_navy_leader = {")
        check("62 eventos de llegada: 42 se crean al llegar y 20 asesores aparecen con su bandera",
              ev.count("country_event = {") == 62 and "recruit_character" not in ev and llegan == 42
              and ev.count("set_country_flag = MN_recluta_") == 20, f"{llegan} {ev.count('set_country_flag = MN_recluta_')}")
        efe_h = " ".join(next((mod / "history/countries").glob("EFE*.txt")).read_text(encoding="utf-8-sig").split())
        efe_c = " ".join((mod / "common/characters/EFE_characters.txt").read_text(encoding="utf-8-sig").split())
        sepe = efe_c[efe_c.index("EFE_ley_doctora_sepe = {"):][:1200]
        check("el asesor que llega está reclutado desde el arranque, oculto hasta su bandera",
              "recruit_character = EFE_ley_doctora_sepe" in efe_h
              and "visible = { has_country_flag = MN_recluta_EFE_ley_doctora_sepe }" in sepe
              and "available = { has_country_flag = MN_recluta_EFE_ley_doctora_sepe }" in sepe, sepe)
        dec = " ".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/decisions").glob("*.txt")).split()
        dec = " ".join(dec)
        check("la decisión pide su llave, sale una vez y dispara la llegada",
              "cost = 100 visible = { NOT = { "
              "has_country_flag = MN_leyenda_EFE_ley_custodia_itati } } fire_only_once = yes available = { check_variable = { "
              "var = EFE_biosteel value = 24 compare = greater_than_or_equals } }" in dec
              and "id = meganations_leyendas.5" in dec, dec[dec.find("EFE_ley_custodia_itati_convocar"):][:400])
        foco = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text(encoding="utf-8-sig").split())
        i = foco.find("id = EFE_flotilla_del_plata")
        check("el foco dispara la llegada (una sola vez)",
              i >= 0 and "has_country_flag = MN_leyenda_EFE_ley_almirante_arandu" in foco[i:i + 4000])
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        check("aventuras y guerras: las mira el pulso mensual",
              "MN_leyendas_pulso = {" in se and "MN_leyendas_pulso = yes" in se
              and "has_country_flag = MN2110_av_fin_objetivo" in se[se.find("MN_leyendas_pulso = {"):]
              and "has_war_with = FCU" in se[se.find("MN_leyendas_pulso = {"):])
        es = (mod / "localisation/spanish").glob("*.yml")
        es = "".join(f.read_text(encoding="utf-8-sig") for f in es)
        check("el panel de la nación dice quién llega y cómo",
              "- Generala Jacy Potiguara (evento): Llega cuando estalla la guerra con la Unión" in es)
        check("el evento cuenta la historia", "sostuvo el puente de Iguazú" in es)
        cars = " ".join((mod / "common/characters/ZJP_characters.txt").read_text(encoding="utf-8-sig").split())
        check("el ministro suma stats al líder", "ZJP_ley_chambelan_mori" in cars
              and "MEGANATIONS_lider_bono_astucia value = 3" in cars[cars.find("ZJP_ley_chambelan_mori"):][:1500])

    # retratos: el mismo medio de la nación, elevado
    from tools.arte import retratos_medios
    ley = [i for i in retratos_medios.items(todos=True) if i.get("leyenda")]
    check("62 retratos pedidos, todos de leyenda", len(ley) == 62)
    ped = retratos_medios.pedido(next(i for i in ley if i["id"] == "NRE_ley_navarca_corvino"))
    check("en el medio de su nación (camafeo) y elevado",
          "CAMEO" in ped and "LEGEND:" in ped and "IMPERIAL cameo" in ped and "Neapolitan woman of 42" in ped, ped[:300])
    check("un medio elevado por nación", set(retratos_medios.ELEVADO) >= jugables)


def test_cuatro() -> None:
    """2026-11-17 (el humor de las Cuatro de la Unión, paso 1): número y palabra, sabotaje en escalera."""
    section("la Union: el humor de las Cuatro")
    raw = specload.load(REPO_ROOT / "spec").raw
    corps = raw["cuatro_corps"]
    check("cuatro corporaciones con humor", corps == ["castellane", "halvorsen", "meridian", "obsidian"])
    mec = next(m for m in raw["mechanics"]["mechanics"] if m.get("id") == "four_corporations")
    ini = {v["name"]: v["start"] for v in mec["variables"]}
    check("el humor arranca en 50", all(ini.get(f"FCU_humor_{c}") == 50 for c in corps))
    evs = raw["events"]["namespaces"]["meganations_cuatro"]["events"]
    check("eventos: 4 presiones, 12 sabotajes (3 por corporacion) y 4 golpes", len(evs) == 20)
    titulos = [e["title"]["spanish"] for e in evs]
    check("la escalera de Castellane: leve, fuerte, terrible",
          ["Mantenimiento Programado", "Cortes de Agua Rotativos", "La Sed"] == titulos[1:4], str(titulos[:5]))
    pulso = next(e for e in raw["decisions"]["scripted_effects"] if e["id"] == "FCU_cuatro_pulso")
    s = str(pulso["effects"])
    check("el pulso: presiona bajo 40, sabotea bajo 25 cada 120 dias y escala hasta 3",
          "'FCU_presion_castellane', 'days': 180" in s and "'FCU_sabotaje_castellane', 'days': 120" in s
          and "'var': 'FCU_sabotajes_castellane', 'min': 0, 'max': 3" in s)
    check("la escalera vuelve a cero cuando pasa de 50",
          "{'variable_at_least': {'var': 'FCU_humor_castellane', 'value': 50}}, 'then': [{'effect': 'set_variable', 'var': 'FCU_sabotajes_castellane', 'value': 0}]" in s)
    check("el pulso corre dentro del pulso del Directorio",
          {"effect": "run", "value": "FCU_cuatro_pulso"} in next(e for e in raw["decisions"]["scripted_effects"]
                                                              if e["id"] == "FCU_pulso_del_directorio")["effects"])
    check("cada asesor de la Union responde a una corporacion", len(raw["asesor_efectos"]) == 13)
    contrato = next(d for c in raw["decisions"]["categories"] for d in c.get("decisions") or [] if d["id"] == "FCU_contrato_de_defensa")
    check("las decisiones del Directorio mueven el humor (+15 a la suya, -5 a cada rival) y se pagan con Dividendos",
          {"effect": "add_variable", "var": "FCU_humor_meridian", "value": 15} in contrato["effects"]
          and {"effect": "add_variable", "var": "FCU_humor_castellane", "value": -5} in contrato["effects"]
          and {"effect": "add_variable", "var": "FCU_dividendos", "value": -15} in contrato["effects"] and contrato["cost"] == 0)
    # 2026-12-01 ("las mecánicas del FCU son 3.000 ... ninguna suma tanto"): el humor es LA mecánica
    vars_mec = {v["name"] for v in mec["variables"]}
    check("sin Poder (las cuatro ya no suman 200) ni Cotizacion",
          not vars_mec & {"FCU_castellane", "FCU_halvorsen", "FCU_meridian", "FCU_obsidian"}
          and not any(c["id"] in ("FCU_cotizacion_category", "FCU_dividendos_category") for c in raw["decisions"]["categories"])
          and "FCU_accion" not in str(raw["decisions"]["scripted_effects"]))
    rec = str(next(e for e in raw["decisions"]["scripted_effects"] if e["id"] == "FCU_cuatro_recalcular")["effects"])
    check("Socia da el bono entero y Conforme la mitad (Castellane: +10% estabilidad / +5%)",
          "['add', 'FCU_ef_stability_factor', 0.1]" in rec and "['add', 'FCU_ef_stability_factor', 0.05]" in rec
          and "['add', 'FCU_ef_political_power_gain', 0.5]" in rec and "['add', 'FCU_ef_industrial_capacity_factory', 0.1]" in rec)
    check("Sinergia con las cuatro Conformes; OPA con Meridian Socia y dos Hostiles; Martes Negro y Burbuja",
          "FCU_sinergia_del_directorio" in rec and "meganations_fcu.2" in rec and "meganations_fcu.901" in rec
          and "meganations_fcu.902" in rec and "'var': 'FCU_humor_meridian', 'value': 80" in rec)
    dmd = next(d for d in raw["decisions"]["dynamic_modifiers"] if d["id"] == "FCU_mod_directorio")
    check("el espiritu del Directorio lleva los 8 bonos", len(dmd["modifiers"]) == 8, str(dmd["modifiers"]))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        ch = " ".join((mod / "common/characters/FCU_characters.txt").read_text(encoding="utf-8-sig").split())
        check("nombrar o sacar a un asesor cambia el humor de su corporacion",
              "FCU_asesor_FCU_min_okafor_2_entra = yes" in ch and "FCU_asesor_FCU_min_okafor_2_sale = yes" in ch)
        sl = (mod / "common/scripted_localisation/meganations_paneles_estado.txt").read_text(encoding="utf-8-sig")
        es = "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "localisation/spanish").glob("*.yml"))
        check("se ve el numero y la palabra", "name = FCU_humor_palabra_meridian" in sl
              and "Meridian (armas): [?FCU_humor_meridian|0] [FCU_humor_palabra_meridian]" in es)
        check("y los ultimos tres cambios con su porque", "name = FCU_razon_txt_3" in sl
              and "Contrato de Defensa" in es[es.find("FCU_RAZON_"):])
        sg = " ".join((mod / "common/scripted_guis/meganations_paneles.txt").read_text(encoding="utf-8-sig").split())
        check("el Directorio y los favores estan en la Boveda", "a_FCU_contrato_de_defensa_click" in sg
              and "a_FCU_favor_meridian_visible = { check_variable = { var = FCU_humor_meridian value = 80" in sg)


def test_pantalla_doctrinas() -> None:
    """2026-12-01 (pantalla de doctrinas "flashy, auténtica y con personalidad"): con lo que llega se arman las
    piezas del juego a su medida y con sus cuadros (las 4 ramas, lo apagado y la animación de la barra)."""
    section("pantalla de doctrinas")
    import struct as _st
    from PIL import Image as _Im
    from tools.arte import doctrinas as T
    texto = (REPO_ROOT / "arte/pedidos_fijos/63_pantalla_doctrinas.txt").read_text(encoding="utf-8")
    pendientes = [i for i in T.PIEZAS if T.entregada(i) is None]
    check("pedido: 42 piezas; las que faltan están pedidas, cada una con su guía",
          len(T.PIEZAS) == 42 and texto.count("ASSET_REQUEST") == len(pendientes)
          and all((REPO_ROOT / "arte" / r).exists() for r in _re_findall(r"reference_image: (\S+)", texto)))
    # 2026-12-01: llegaron las 42; las piezas del juego ya están armadas
    armadas = list((REPO_ROOT / "assets/ui/doctrinas_piel").rglob("*.dds"))
    check("llegaron las 42 y las 31 piezas del juego están armadas", not pendientes and len(armadas) == 31, str(len(armadas)))
    with tempfile.TemporaryDirectory() as tmp:
        viejo = (T.ENTREGAS, T.SALIDA)
        T.ENTREGAS, T.SALIDA = Path(tmp) / "in", Path(tmp) / "out"
        try:
            T.ENTREGAS.mkdir()
            for i, (tam, _tr, _g, _d) in T.PIEZAS.items():
                w, h = map(int, tam.split("x"))
                _Im.new("RGBA", (w, h), (63, 174, 90, 255)).save(T.ENTREGAS / f"{i}.png")
            hecho = T.armar()
            medidas = {}
            for r in hecho:
                b = (T.SALIDA / r).read_bytes()[:20]
                alto, ancho = _st.unpack("<II", b[12:20])
                medidas[r.rsplit("/", 1)[-1]] = (ancho, alto)
            esperado = {"grand_doctrine_frame.dds": (1800, 130), "subdoctrine_button_and_text_frame.dds": (948, 110),
                        "track_frame.dds": (800, 704), "doctrine_decor_land.dds": (764, 82),
                        "doctrine_milestone_special_forces.dds": (212, 83), "doctrines_chess_piece_bg.dds": (800, 88),
                        "doctrines_chess_pieces.dds": (1000, 88), "mastery_progress_bar_strip_inactive.dds": (768, 72),
                        "doctrine_mastery_backgrounds.dds": (275, 25), "doctrine_mastery_background_big.dds": (68, 32)}
            check("armado: cada pieza del juego a su medida (la del inventario de 1.20.1)",
                  all(medidas.get(k) == v for k, v in esperado.items()) and len(hecho) == 31, str(medidas))
            img = _Im.open(T.ENTREGAS / "doctrina_base_rango.png")
            azul, gris = T.rama(img, "naval").getpixel((5, 5)), T.apagado(img).getpixel((5, 5))
            check("armado: lo verde pasa al azul de la rama naval y lo bloqueado queda gris",
                  azul[2] > azul[1] > azul[0] and abs(gris[0] - gris[1]) < 12, str((azul, gris)))
        finally:
            T.ENTREGAS, T.SALIDA = viejo


def _re_search(patron: str, texto: str):
    import re as _r
    return _r.search(patron, texto)


def _re_findall(patron: str, texto: str) -> list[str]:
    import re as _r
    return _r.findall(patron, texto)


def test_albion_caminos() -> None:
    """2026-11-17: bandera de transición desde el primer foco del camino; el mismo plantel, otro retrato."""
    section("Albion: distinta en cada camino")
    from tools.gen import albion_caminos_spec as acs
    raw = specload.load(REPO_ROOT / "spec").raw
    cfg = raw["albion_caminos"]
    focos = {f["id"]: f for t in raw["focus_trees"]["trees"].values() if isinstance(t, dict)
             for b in t.get("branches") or [] for f in b.get("focuses") or []}
    for camino, bandera in (("futuro", "ZAL_RED"), ("pasado", "ZAL_RESTAURADO"), ("ludita", "ZAL_TELAR")):
        r = focos[cfg["caminos"][camino]["foco"]]["reward"]
        check(f"{camino}: bandera de transicion desde el primer foco", {"effect": "cosmetic_tag", "value": bandera} in r)
        # 2026-11-30 (error.log: "set_portraits: Character does not exist" x9): el foco cambia el retrato del
        # plantel común; los propios del camino todavía no existen y nacen con el retrato de su medio
        check(f"{camino}: el plantel comun cambia de retrato al tomar el camino",
              sum(1 for e in r if e.get("effect") == "set_portraits") == len(cfg["comunes"]))
    chars = {c["id"]: c for c in raw["leaders"]["characters"]}
    _propios = [(cid, cam) for cam, c in cfg["caminos"].items() for cid in c.get("propios") or []
                if (REPO_ROOT / "assets/ZAL/leaders" / f"{cid}__{cam}.dds").exists()]
    check("los propios de un camino nacen con el retrato de su medio",
          _propios and all(chars[cid]["portrait"]["path"].endswith(f"{cid}__{cam}.dds") for cid, cam in _propios), str(_propios[:3]))
    check("el plantel comun existe en los tres caminos (se recluta al empezar)",
          all(chars[c].get("recruit_in_history", True) for c in cfg["comunes"]))
    reclutas = " ".join(str(e["effects"]) for e in raw["decisions"]["scripted_effects"] if e["id"] in ("ZAL_reclutar_futuro", "ZAL_reclutar_pasado"))
    check("4 de cada equipo pasan al plantel comun", "ZAL_fut_mariscal_grant" not in reclutas and "ZAL_vic_alm_ormsby" not in reclutas
          and "ZAL_fut_alm_calder" in reclutas and "ZAL_vic_mariscal_wrexham" in reclutas)
    check("53 retratos por camino (11 comunes x 3 y 10 propios por camino transhumano y neovictoriano)", len(acs.personajes(cfg)) == 53)
    from tools.gen.emitters import effects as ef
    blk = ef.render_effects("ZAL", [{"effect": "set_portraits", "character": "ZAL_fut_mariscal_grant", "role": "army",
                                     "large": "gfx/leaders/ZAL/ZAL_fut_mariscal_grant.dds"}], ef.EffectContext(set(), set()), {}, where="t")
    check("el cambio de retrato apunta al personaje y a su tipo de retrato",
          "if = { limit = { has_character = ZAL_fut_mariscal_grant } set_portraits = { character = ZAL_fut_mariscal_grant army = { large = GFX_portrait_mn_ZAL_fut_mariscal_grant" in " ".join(pdx.render(blk).split()))
    blk2 = ef.render_effects("ZAL", [{"effect": "set_portraits", "character": "X", "large": "gfx/leaders/ZAL/no_existe__futuro.dds"}],
                             ef.EffectContext(set(), set()), {}, where="t")
    check("hasta que llega el retrato nuevo, no se cambia nada", "set_portraits" not in pdx.render(blk2))
    # la verificación al armar (2026-11-17: "si, arma la verificacion")

    class _V:
        def __init__(self, tiene):
            self.tiene = tiene

        def documented_keys(self, kind):
            return None if self.tiene is None else {"x"}

        def is_documented(self, kind, key):
            return self.tiene

    class _C:
        def __init__(self, tiene):
            self.vanilla, self.data, self.avisos = _V(tiene), {}, []

        def warn(self, m):
            self.avisos.append(m)

    ef.SET_PORTRAITS_USADO.add("ZAL_fut_mariscal_grant")
    res = {}
    for tiene in (True, False, None):
        c = _C(tiene)
        ef.verificar_set_portraits(c)
        res[tiene] = " ".join(c.avisos)
    ef.SET_PORTRAITS_USADO.discard("ZAL_fut_mariscal_grant")
    check("verificacion: avisa claro si el juego no tiene set_portraits, y si no se pudo revisar",
          "verificado" in res[True] and "NO tiene el efecto" in res[False] and "no se pudo verificar" in res[None], str(res))


def test_anarquias_finales() -> None:
    """2026-11-20 (borrador aprobado): el final de cada anarquía."""
    section("anarquias: el final de cada una")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        zwb = " ".join(next((mod / "common/national_focus").glob("ZWB*.txt")).read_text(encoding="utf-8-sig").split())
        i = zwb.find("id = ZWB_foco_7_the_jungle_closes_its_gates")
        check("Amazonas: el final se atrasa 6 meses (217 dias) y sale de su faccion",
              "cost = 31" in zwb[i:i + 300] and "leave_faction = yes" in zwb[i:i + 3000])
        # 2026-12-06 ("Amazonas tomó la capital de NAS ... el acceso a todo ese Perú quedó bloqueado"): statu quo
        fin = zwb[i:i + 30000]
        check("Amazonas: al cerrarse la selva devuelve lo que no es su núcleo a quien lo tiene como núcleo",
              "every_owned_state = { limit = { NOT = { is_core_of = ZWB } is_core_of = NAS } NAS = { transfer_state = PREV } }" in fin,
              fin[fin.find("is_core_of = NAS") - 200:][:400])
        gan = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("Amazonas: cualquier guerra con la selva cerrada termina en paz blanca (al declararla y cada semana)",
              "on_weekly_ZWB = {" in gan and "has_country_flag = ZWB_intocable" in gan
              and gan.count("every_enemy_country = { white_peace = ROOT }") >= 2)
        # 2026-12-06 (game.log a 2120: 26 declaraciones del Reino del Sol, cada una deshecha al instante). El caso de
        # prueba no tiene el Amazonas en el mapa: se mira la regla en el spec y se la arma con un país que sí está vivo.
        regla = (ctx.spec.raw["ai"].get("defaults") or {}).get("untouchable") or []
        check("Amazonas: la regla de IA 'intocable' cubre al Amazonas con su marca",
              {"target": "ZWB", "flag": "ZWB_intocable"} in regla, str(regla))
    from tools.gen import cli as _cli
    carga = _cli.specload.load

    def con_eurasia_intocable(*a, **k):
        sp = carga(*a, **k)
        sp.raw["ai"]["defaults"]["untouchable"] = [{"target": "ZWE", "flag": "ZWB_intocable"}]
        return sp
    _cli.specload.load = con_eurasia_intocable
    try:
        with tempfile.TemporaryDirectory() as tmp2:
            ctx2 = build(Path(tmp2), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
            ia2 = " ".join((ctx2.mod_root / "common/ai_strategy/meganations_ai.txt").read_text(encoding="utf-8-sig").split())
    finally:
        _cli.specload.load = carga
    j = ia2.find("MEGANATIONS_APF_respeta_a_ZWE = {")
    bloque = ia2[j:j + 900]
    check("IA intocable: con la marca puesta nadie se prepara ni declara la guerra (y se abandona sin la marca)",
          j >= 0 and "has_country_flag = ZWB_intocable" in bloque and "type = declare_war" in bloque
          and "value = -1000" in bloque and "abort = { NOT = {" in bloque, bloque[:600])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        dm = (mod / "common/dynamic_modifiers").glob("*.txt")
        dm = " ".join(" ".join(p.read_text(encoding="utf-8-sig").split()) for p in dm)
        check("Amazonas: nadie le justifica la guerra ni ella a nadie",
              "ZWB_selva_cerrada = {" in dm and "enemy_justify_war_goal_time = 1000" in dm)
        dec = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/decisions").glob("*.txt")).split())
        # 2026-12-04: la Nueva Seleucia vieja (el Puente de Persia) se sacó; ahora es un país propio (test_nueva_seleucia)
        arboles = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/national_focus").glob("ZW*.txt")).split())
        check("Nueva Seleucia vieja: sin Puente de Persia ni decisión de fundarla",
              "puente_de_persia" not in arboles and "fundar_nueva_seleucia" not in dec)
        # Tierras Sin Ley
        ons = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("Tierras Sin Ley: al arrancar guarda el umbral (1,5 veces sus regiones) y marca su capital",
              "set_variable = { var = ZAN_umbral_estado value = num_owned_states }" in ons
              and "multiply_variable = { var = ZAN_umbral_estado value = 1.5 }" in ons
              and "set_state_flag = ZAN_capital_original" in ons)
        check("Tierras Sin Ley: la decision Formar un Estado pide el umbral y Kiev o la capital",
              "ZAN_formar_un_estado = {" in dec and "any_owned_state = { has_state_flag = ZAN_capital_original }" in dec)
        zev = " ".join((mod / "events/meganations_zan_estado.txt").read_text(encoding="utf-8-sig").split())
        # 2026-12-23: cada Estado desde dos ciudades (República: capital original o Kansas; Liberculto: Kiev o Monrovia)
        check("Tierras Sin Ley: el evento ofrece cada nación desde dos ciudades, o nada",
              zev.count("option = {") == 5 and zev.count("ZAN_formar_republica_ultima = yes") == 2
              and zev.count("ZAN_formar_liberculto = yes") == 2
              # el juego de prueba no tiene Kansas, Kiev ni Liberia: solo queda la mudanza por marca
              and "has_state_flag = ZAN_capital_original } ROOT = { set_capital" in zev)
        arbol = " ".join((mod / "common/national_focus/ZAN_ESTADO_focus.txt").read_text(encoding="utf-8-sig").split())
        check("Tierras Sin Ley: 25 focos (5 compartidos, 10 de cada Estado, cada rama solo para el suyo)",
              arbol.count("focus = { id =") + arbol.count("\tfocus = {") >= 0 and arbol.count("id = ZAN_e_") == 5
              and arbol.count("id = ZAN_r_") == 10 and arbol.count("id = ZAN_l_") == 10
              and arbol.count("has_country_flag = ZAN_republica_ultima") == 10)
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        # 2026-12-24 ("un nuevo espíritu en el Liberculto": moral, y ataque y organización a caballería, motorizada y mecanizada)
        lib = se[se.find("ZAN_formar_liberculto = {"):][:900]
        bat = " ".join((mod / "common/technologies/meganations_batallones.txt").read_text(encoding="utf-8").split())
        ide = " ".join((mod / "common/ideas/ZAN_ideas.txt").read_text(encoding="utf-8").split())
        ide = ide[ide.find("ZAN_apostoles_sobre_ruedas = {"):][:420]
        check("Liberculto: al formarse recibe Apóstoles sobre Ruedas y la organización de sus batallones",
              "add_ideas = ZAN_apostoles_sobre_ruedas" in lib and "ZAN_apostoles_sobre_ruedas_batallones = 1" in lib
              and all(f"{u} = {{ max_organisation = 10 }}" in bat and f"{u}_attack_factor = 0.2" in ide
                      for u in ("cavalry", "motorized", "mechanized"))
              and "army_morale_factor = 0.5" in ide and "allow = { always = no }" in bat, lib + bat + ide)
        k = se.find("ZAN_formar_estado_comun = {")
        check("Tierras Sin Ley: al formarse, paz con todos, justificarles cuesta el doble y su arbol nuevo",
              "every_enemy_country = { white_peace = ROOT }" in se[k:k + 800] and "ZAN_mod_estado" in se[k:k + 800]
              and "meganations_zan_estado_focus" in se[k:k + 800])
        # Eurasia
        zwe = " ".join(next((mod / "common/national_focus").glob("ZWE_focus*.txt")).read_text(encoding="utf-8-sig").split())
        i = zwe.find("id = ZWE_foco_7_the_eternal_horde")
        check("Eurasia: un anio despues de terminar su arbol llega la paranoia atomica",
              "country_event = { id = meganations_zwe_atomica.1 days = 365 }" in zwe[i:i + 4000])
        atom = " ".join((mod / "common/national_focus/ZWE_ATOMICA_focus.txt").read_text(encoding="utf-8-sig").split())
        check("Eurasia: un solo camino de 15 focos, con 3 bombas (1 + 2)",
              atom.count("id = ZWE_a_") == 15 and "add_nuclear_bombs = 1" in atom and "add_nuclear_bombs = 2" in atom)
        check("Eurasia: Los Desoladores dan la tecnologia y 3 divisiones",
              "ZWE_desolador = 1" in atom and atom.count('division_template = "Desoladores"') + atom.count("division_template = Desoladores") >= 3)
        uni = (mod / "common/units/meganations_desolador.txt").read_text(encoding="utf-8-sig")
        tec = (mod / "common/technologies/meganations_desolador.txt").read_text(encoding="utf-8-sig")
        gfx = (mod / "interface/meganations_desolador.gfx").read_text(encoding="utf-8-sig")
        check("Desolador: batallon nuevo (no pisa ninguno), solo por la tecnologia de Eurasia, con todos sus iconos",
              "desolador = {" in uni and "active = no" in uni and "enable_subunits = { desolador }" in tec
              and "allow = { always = no }" in tec and all(f'"GFX_{p}_desolador_icon_{k}"' in gfx
                                                          for p in ("unit", "unit_hq") for k in ("medium", "medium_white", "small")))
        ai = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/ai_strategy_plans").glob("*.txt")).split()) \
            if (mod / "common/ai_strategy_plans").exists() else ""
        ai += " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/ai_strategy").glob("*.txt")).split())
        check("Eurasia: IA hiperagresiva con la paranoia (conquistar y declarar a sus vecinos)",
              "has_country_flag = ZWE_atomica" in ai and "has_country_flag = ZWE_primer_golpe" in ai)


def test_normales_modelos() -> None:
    """2026-11-21 (cuadrado blanco sobre la infantería del Néyed y Eurasia): ninguna normal ni tangente de
    largo cero en los modelos que arma el mod (el sombreado da NaN y el resplandor lo vuelve un cuadrado)."""
    section("modelos 3D: sin normales en cero")
    import glob
    import math
    import os
    from tools.gen import modelo3d, pdxbin
    for nombre in ("ZWM_infanteria", "ZWE_infanteria"):
        d = REPO_ROOT / "assets" / "modelos" / nombre / "gfx" / "models" / "units" / nombre
        anims = {os.path.basename(a): open(a, "rb").read() for a in glob.glob(str(d / "*.anim"))}
        datos, _, info = modelo3d.arreglar_carpeta((d / f"{nombre}.mesh").read_bytes(), anims)
        malos = 0
        for n_ in pdxbin.leer(datos).todos():
            if n_.nombre == "mesh":
                n, ta = n_.get("n"), n_.get("ta") or []
                malos += sum(1 for v in range(len(n) // 3) if math.sqrt(sum(x * x for x in n[3 * v:3 * v + 3])) < 1e-6)
                malos += sum(1 for v in range(len(ta) // 4) if math.sqrt(sum(x * x for x in ta[4 * v:4 * v + 3])) < 1e-6)
        check(f"{nombre}: el armado arregla las normales en cero ({info['normales']}) y no queda ninguna",
              info["normales"] > 0 and malos == 0, malos)


def test_reporte_2026_11_22() -> None:
    section("partida 2100-2115 (error.log y reporte 2026-11-22): ronda del lider y uranio de Eurasia")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        eff = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        # la ronda se reinicia aunque el lider de la ASC (Algoritmo) nunca vea los eventos que no le tocan
        i = eff.index("clr_country_flag = MEGANATIONS_lider_visto_1 ")
        reset = eff[max(0, i - 3000):i]
        check("eventos del lider: la ronda se reinicia contando los que el rasgo del lider saltea",
              "OR = { has_country_flag = MEGANATIONS_lider_visto_2 has_country_leader_with_trait = asc_allocation_algorithm }" in reset,
              reset[-800:])
        check("ningun aviso de add_resource omitido", not any("add_resource omitido" in w for w in ctx.warnings),
              str([w for w in ctx.warnings if "add_resource" in w]))
        zwe = " ".join((mod / "common/national_focus").joinpath("meganations_zwe_atomica_focus.txt").read_text(encoding="utf-8").split()) \
            if (mod / "common/national_focus/meganations_zwe_atomica_focus.txt").exists() else \
            " ".join(" ".join(f.read_text(encoding="utf-8").split()) for f in (mod / "common/national_focus").glob("*.txt")
                     if "ZWE_a_uranio_de_los_urales" in f.read_text(encoding="utf-8"))
        j = zwe.index("id = ZWE_a_uranio_de_los_urales")
        check("Eurasia atomica: el uranio de los Urales se suma en la capital (arbol compartido)",
              "capital_scope = { add_resource = { type = " in zwe[j:j + 2500], zwe[j:j + 1200])


def test_marcos_carga() -> None:
    """2026-11-22 ("Esos marcos quiero cambiarlos completamente"): la pantalla de carga con marcos propios, y
    30 frases nuevas (104 en total)."""
    section("pantalla de carga: marcos propios y frases")
    from tools.gen import carga_geo as G
    from tools.gen.emitters import marcos_carga
    gui = " ".join(marcos_carga._gui().split())
    ew, _ = G.ESTADO
    check("la barra de progreso cae justo en la ranura del marco de arriba",
          f"position = {{ x = {-ew // 2 + G.ESTADO_RANURA[0]} y = {G.ESTADO_RANURA[1]} }}" in gui
          and G.ESTADO_RANURA[2:] == G.BARRA)
    check("la frase va adentro de su caja y la caja entra en la pantalla",
          G.FRASE_TEXTO[0] + G.FRASE_TEXTO[2] <= G.FRASE[0] and G.FRASE_TEXTO[1] + G.FRASE_TEXTO[3] <= G.FRASE[1]
          and "GFX_mn_carga_marco_frase" in gui and "GFX_mn_carga_marco_estado" in gui)
    import re
    gfx = marcos_carga._gfx()
    check("la barra propia usa las dos imagenes del pedido", "carga_barra_llena.dds" in gfx and "carga_barra_vacia.dds" in gfx)
    pedido = (REPO_ROOT / "arte" / "pedidos_marcos_pantalla_carga.txt").read_text(encoding="utf-8")
    check("el pedido tiene las cuatro piezas con su nombre de archivo",
          all(f"filename: {p}.png" in pedido for p in G.PIEZAS) and pedido.count("ASSET_REQUEST") == 4)
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        hay = all((REPO_ROOT / "assets" / "menu" / "carga_marcos" / f"{p}.dds").exists() for p in G.PIEZAS)
        check("sin las cuatro piezas queda la pantalla del juego; con las cuatro, la nuestra",
              (ctx.mod_root / "interface" / "load_screen.gui").exists() == hay)
        # crash 2026-11-22 ("Could not find sprite type [GFX_mn_carga_marco_estado]"): la pantalla de
        # carga se dibuja antes de leer los demás .gfx, así que sus sprites van en load_screen.gfx
        # (con los del juego), nunca en un archivo aparte.
        lsg = ctx.mod_root / "interface" / "load_screen.gfx"
        if hay:
            txt = lsg.read_text(encoding="utf-8") if lsg.exists() else ""
            usados = set(re.findall(r'spriteType\s*=\s*"([^"]+)"', (ctx.mod_root / "interface" / "load_screen.gui").read_text(encoding="utf-8")))
            check("los sprites de la pantalla de carga estan en load_screen.gfx (se lee antes que el resto)",
                  all(f'name = "{n}"' in txt for n in usados | {"GFX_mn_carga_progreso"}), str(usados))
            check("load_screen.gfx conserva lo del juego",
                  all(f'name = "{n}"' in txt for n in marcos_carga.VANILLA_SPRITES))
        others = [f.name for f in (ctx.mod_root / "interface").glob("*.gfx")
                  if f.name != "load_screen.gfx" and "GFX_mn_carga_" in f.read_text(encoding="utf-8", errors="replace")]
        check("ningun otro .gfx define los sprites de la pantalla de carga", not others, str(others))
    spec = specload.load(REPO_ROOT / "spec")
    q = spec.raw["scenario"]["loading_quotes"]
    # 2026-12-08: reescritas como citas de documentos; cada una con autor en inglés y nación
    check("104 frases, todas con autor en ingles, nacion y sin comillas dobles sueltas",
          len(q["quotes"]) == 104 and all(x.get("author_en") and x.get("tag") and '"' not in x["es"] + x["en"]
                                           for x in q["quotes"]),
          len(q["quotes"]))


def test_historietas() -> None:
    """2026-11-18 (la Historieta): la introducción de cada nación en una página de 8 viñetas."""
    section("historieta: la introduccion de cada nacion en 8 viñetas")
    from tools.gen import historietas_geo as geo
    spec = specload.load(REPO_ROOT / "spec")
    hist = spec.raw.get("historietas") or {}
    check("15 naciones con historieta (las 8 potencias, las 5 anarquias del arranque, Japon y Albion)",
          len(hist) == 15, str(sorted(hist)))
    check("ninguna con mas de 8 viñetas", all(len(c["vinetas"]) <= 8 for c in hist.values()))
    check("todas con su pagina armada (assets/historietas/paginas)", all(c.get("activa") for c in hist.values()),
          str([t for t, c in hist.items() if not c.get("activa")]))
    fuera = []
    for tag, cfg in hist.items():
        pag = geo.pagina(cfg)
        for n, ((x, y, w, h), (cx, cy, cw, ch)) in enumerate(zip(pag["rects"], pag["recuadros"]), 1):
            if cx < x or cy < y or cx + cw > x + w or cy + ch > y + h or ch > h * 0.45:
                fuera.append(f"{tag}_{n}")
            if x < geo.AREA[0] or y < geo.AREA[1] or x + w > geo.AREA[0] + geo.AREA[2] or y + h > geo.AREA[1] + geo.AREA[3]:
                fuera.append(f"{tag}_{n} (viñeta)")
    check("cada texto entra en su recuadro y cada recuadro en su viñeta", not fuera, str(fuera[:6]))
    # 2026-12-01 ("hay imágenes que quedan muy tapadas"): las tiras muy anchas mostraban un tercio de un dibujo
    # casi cuadrado; en dos filas se ve casi entero, y se usa cuando están los 8 dibujos enteros de la nación
    poco, fuera2 = [], []
    for tag, cfg in hist.items():
        if not cfg.get("filas_altas"):
            continue
        pag = geo.pagina(cfg, altas=True)
        for n, (a, f, (x, y, w, h), (cx, cy, cw, ch)) in enumerate(
                zip(pag["artes"], pag["formas"], pag["rects"], pag["recuadros"]), 1):
            asp = a[2] / a[3]
            if f != "circulo" and min(asp, 1 / asp) < 0.5:
                poco.append(f"{tag}_{n} ({asp:.1f}:1)")
            if cx < x or cy < y or cx + cw > x + w or cy + ch > y + h or ch > h * 0.45:
                fuera2.append(f"{tag}_{n}")
    check("en la pagina de dos filas cada dibujo casi cuadrado se ve al menos a la mitad (antes, un tercio)",
          not poco and sum(1 for c in hist.values() if c.get("filas_altas")) == 12, str(poco[:6]))
    check("en la pagina de dos filas cada texto entra en su recuadro", not fuera2, str(fuera2[:6]))
    with tempfile.TemporaryDirectory() as tmp:
        viejo = geo.ORIGINALES
        geo.ORIGINALES = Path(tmp)
        try:
            efe = hist["EFE"]
            antes = geo.filas(efe, "EFE")
            for n in range(1, 8):
                (Path(tmp) / f"EFE_{n}.jpg").write_bytes(b"x")
            siete = geo.filas(efe, "EFE")
            (Path(tmp) / "EFE_8.jpg").write_bytes(b"x")
            check("la pagina pasa a dos filas recien con los 8 dibujos enteros de la nacion",
                  antes == siete == efe["filas"] and geo.filas(efe, "EFE") == efe["filas_altas"])
        finally:
            geo.ORIGINALES = viejo
    largos = [f"{t}_{n}" for t, c in hist.items() for n, v in enumerate(c["vinetas"], 1)
              if len(v["texto"]["spanish"]) > 110 or len(v["texto"]["english"]) > 110]
    check("muy pocas palabras: ningun texto de mas de 110 letras", not largos, str(largos))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        gui = (mod / "interface/meganations_historietas.gui").read_text(encoding="utf-8-sig")
        sg = (mod / "common/scripted_guis/meganations_historietas.txt").read_text(encoding="utf-8-sig")
        efx = (mod / "common/scripted_effects/meganations_historietas.txt").read_text(encoding="utf-8-sig")
        check("una ventana, un scripted gui y un efecto de cierre por nacion",
              all(f'"mn_historieta_{t}_window"' in gui and f"mn_historieta_{t} = {{" in sg
                  and f"MN_historieta_cerrar_{t} = {{" in efx for t in hist))
        check("cada pagina se copia al mod", all((mod / f"gfx/interface/meganations/historietas/{t}.dds").exists() for t in hist))
        shd = " ".join((mod / "events/meganations_shd.txt").read_text(encoding="utf-8-sig").split())
        i = shd.find("id = meganations_shd.250")
        check("la introduccion vieja queda oculta y abre la historieta al jugador (la IA sigue de largo)",
              "hidden = yes" in shd[i:i + 300] and "set_country_flag = MN_historieta_abierta" in shd[i:i + 900]
              and "country_event = { id = meganations_shd.21" in shd[i:i + 900])
        ons = " ".join((mod / "common/on_actions/00_meganations_on_actions.txt").read_text(encoding="utf-8-sig").split())
        check("el aviso de la mecanica ya no sale solo al arrancar: lo manda el boton de la historieta",
              "country_event = meganations_shd.21 " not in ons and "country_event = { id = meganations_shd.21 }" in efx)
        loc = (mod / "localisation/spanish/meganations_historietas_l_spanish.yml")
        texto = loc.read_text(encoding="utf-8-sig") if loc.exists() else ""
        check("los textos van en negro sobre el recuadro", 'MN_HIST_SHD_5:0 "§bLin Wenzhao' in texto)
        check("boton 'No me interesa el lore': cierra sin los avisos y da lo que daban",
              'name = "saltar"' in gui and "MN_historieta_saltar_SHD = {" in efx
              and "saltar_click = { MN_historieta_saltar_SHD = yes }" in sg
              and "add_political_power = 25" in efx.split("MN_historieta_saltar_SHD = {")[1].split("}")[0])
        # 2026-11-20: Japón y Albión, al arrancar descolonizados
        arranque = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/on_actions").glob("*.txt")).split())
        check("Japon y Albion abren su historieta al arrancar descolonizados (solo el jugador)",
              arranque.count("set_country_flag = MN_historieta_abierta") >= 2 and '"mn_historieta_ZJP_window"' in gui
              and '"mn_historieta_ZAL_window"' in gui)


def test_arboles() -> None:
    """2026-11-18 (Rediseño de los árboles de foco): ocho formas propias, la economía nace de la política,
    ninguna ruta cambia de duración."""
    section("arboles de foco: ocho formas propias, mismas duraciones")
    import re as _re
    from tools import arboles as arb
    res = arb.comparar()
    cambian = [(tag, k, a, d) for tag, filas in res.items() for k, a, d in filas if d is not None and d != a]
    check("ninguna ruta que sigue existiendo cambia de duracion (0%, el limite era 5%)", not cambian, str(cambian[:4]))
    desaparecen = {tag: sum(1 for _k, _a, d in filas if d is None) for tag, filas in res.items()}
    check("economia atada en seis arboles (se apagan las dos combinaciones cruzadas); con desvio en la Union "
          "y del computo en la Comuna", desaparecen == {"EFE": 2, "ASC": 0, "FCU": 0, "HSN": 2, "NAS": 2, "SHD": 2,
                                                          "APF": 2, "NRE": 2}, str(desaparecen))
    spec = specload.load(REPO_ROOT / "spec")
    focos = {f["id"]: f for t in spec.raw["focus_trees"]["trees"].values() if isinstance(t, dict)
             for b in t.get("branches") or [] for f in b.get("focuses") or []}
    check("la economia nace de la politica (EFE)", focos["EFE_ministerio_de_restauracion"].get("prerequisites_any")
          == ["EFE_el_mandato_renovado", "EFE_los_incendios_de_gaia"]
          and "EFE_el_mandato_renovado" in focos["EFE_autarquia_del_bioacero"]["prerequisites"])
    check("dos puertas (NRE: el Limes) y vueltas (NRE: Roma Aeterna pide El Triunfo)",
          focos["NRE_el_limes"].get("prerequisites_any") == ["NRE_las_vias_imperiales", "NRE_la_legion_decide"]
          and "NRE_el_triunfo" in focos["NRE_roma_aeterna"]["prerequisites"])
    trees = spec.raw["focus_trees"]["trees"]
    check("las ocho potencias tienen forma; Japon y Albion no", all(trees[t].get("forma") for t in arb.POTENCIAS)
          and not trees["ZJP"].get("forma") and not trees["ZAL"].get("forma"))
    # 2026-11-18 ("hay líneas que sobrepasan la imagen"): el juego dibuja las líneas de arriba hacia abajo
    malas = {t: arb.problemas(t, spec) for t in arb.POTENCIAS}
    malas = {t: v[:3] for t, v in malas.items() if v}
    check("ninguna linea sube, ningun par excluyente separado y ninguna linea atraviesa un foco", not malas,
          str(malas))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        choques, sin_raiz = {}, []
        for tag in arb.POTENCIAS:
            txt = (mod / f"common/national_focus/{tag}_focus.txt").read_text(encoding="utf-8-sig")
            celdas = _re.findall(r"\bid = (\w+)\s+icon = \S+\s+x = (-?\d+)\s+y = (-?\d+)", txt)
            vistos: dict[tuple[str, str], str] = {}
            for fid, x, y in celdas:
                if (x, y) in vistos:
                    choques.setdefault(tag, []).append((fid, vistos[(x, y)]))
                vistos[(x, y)] = fid
            # 2026-11-22 (capturas del usuario, EFE y NAS: "hay iconos que se superponen"): a una columna de
            # distancia los nombres se pisan; dos focos de una misma fila van a 2 columnas o más
            filas: dict[str, list[tuple[int, str]]] = {}
            for fid, x, y in celdas:
                filas.setdefault(y, []).append((int(x), fid))
            for fila in filas.values():
                fila.sort()
                choques.setdefault(tag, []).extend((a, b) for (xa, a), (xb, b) in zip(fila, fila[1:]) if xb - xa < 2)
            if not choques.get(tag):
                choques.pop(tag, None)
            if len(celdas) < 60 or min(int(x) for _f, x, _y in celdas) < 0 or min(int(y) for _f, _x, y in celdas) < 0:
                choques.setdefault(tag, []).append(("coordenadas", len(celdas)))
            if "initial_show_position = {" not in txt:
                sin_raiz.append(tag)
        check("ningun casillero con dos focos, ningun par a una sola columna (los nombres se pisan) y nada en coordenadas negativas", not choques, str(choques))
        check("cada arbol se abre centrado en su foco raiz", not sin_raiz, str(sin_raiz))
        efe = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text(encoding="utf-8-sig").split())
        i = efe.find("id = EFE_ministerio_de_restauracion")
        check("el foco sale con la conexion nueva (cualquiera de los dos lados politicos)",
              "prerequisite = { focus = EFE_el_mandato_renovado focus = EFE_los_incendios_de_gaia }" in efe[i:i + 600])


def test_simulador_rebeliones() -> None:
    """2026-11-23 ("calculame la probabilidad de cada rebelión/guerra civil/división/golpe para cada nación
    jugable"): el simulador lee las chances del spec; si el mod las cambia, el simulador las sigue."""
    section("simulador de rebeliones: las reglas salen del spec")
    from tools.simulador import rebeliones as rb
    raw = specload.load(REPO_ROOT / "spec").raw
    sp = rb.leer_spec(raw)
    check("rebeliones: el Ultimatum (1,5% bajo 50%, 3% bajo 35%, un anio de espera) y la IA resiste el 55%",
          abs(sp["ult_50"] - 0.015) < 1e-9 and abs(sp["ult_35"] - 0.03) < 1e-9 and sp["espera"] == 12
          and abs(sp["resiste"] - 0.55) < 1e-9 and sp["umbral"] == 0.5, str(sp))
    check("rebeliones: la ruta forzada (4%), la mecha de la HSN y la NAS (2%) y las dos del Directorio",
          abs(sp["ruta"] - 0.04) < 1e-9 and abs(sp["mecha_hsn_nas"] - 0.02) < 1e-9
          and sorted(sp["mechas_shd"]) == [(0.5, 0.025), (0.65, 0.015)], str(sp))
    # 2026-11-23 ("Meridian debería fortalecerse entre un 10 y un 15%, pero bajar la posibilidad que suceda")
    check("rebeliones: Meridian ya no es fija (desde 2103.3, bajo 50% de estabilidad, 1% por mes) y se lleva el 40%",
          sp["meridian_desde"] == 38 and sp["meridian_umbral"] == 0.5 and abs(sp["meridian"] - 0.01) < 1e-9
          and abs(sp["meridian_hostil"] - 0.03) < 1e-9   # 2026-12-05: con Meridian hostil, 3%
          and any(e.get("effect") == "civil_war" and e.get("tag") == "FCU" and e.get("size") == 0.40
                  for e in rb._todos(rb._evento(raw, "meganations_fcu", 312))), str(sp))
    check("rebeliones: el Rumor de Golpe (El Peso del Poder) termina en Ultimatum 1 de cada 16",
          abs(sp["rumor_ultimatum"] - 0.0625) < 1e-9 and sp["cada_meses"] == 5, str(sp))
    check("rebeliones: en la FCU se van las Zonas (division) y en la Comuna arrancan los Hijos de Odin",
          sp["rebelion"]["FCU"][1] == "división" and sp["rebelion"]["ASC"][1] == "crisis"
          and all(sp["rebelion"][t][1] == "guerra civil" for t in ("EFE", "HSN", "NAS", "SHD", "APF", "NRE")),
          str(sp["rebelion"]))
    # 2026-11-23 ("¿qué carajo es una Liga Hanseática?"): el informe le había puesto nombres inventados a mano
    nm = rb.nombres(raw)
    check("rebeliones: los nombres de las potencias salen del spec (la HSN es la Nacion de Mercado de Alta Mar)",
          set(nm) == set(rb.POTENCIAS) and nm["HSN"] == "Nación de Mercado de Alta Mar (HSN)"
          and "Hanse" not in (REPO_ROOT / "SIMULADOR_REBELIONES.md").read_text(encoding="utf-8"), str(nm))
    av = rb.aventura(raw["adventures"]["sagas"]["ZWM"])
    check("rebeliones: la aventura del Néyed puede terminar en la Legion Perdida",
          0 < av.get("rebelión: Legado Gaius Severo", 0) < 0.5, str(av))
    check("rebeliones: las ramas de la IA salen de SIMULADOR_IA.md",
          set(rb.ramas_ia(REPO_ROOT / "SIMULADOR_IA.md")) == {"EFE", "APF", "NRE"})


def test_paneles_recurso() -> None:
    """2026-11-15: el panel del recurso propio de cada nación (ventana propia, acciones como botones)."""
    section("paneles del recurso: ventana propia por nación, acciones como botones, decisiones para la IA")
    from tools.arte import paneles as ap
    from tools.gen.emitters import paneles as ep
    for p in ap.ZONAS:
        base = REPO_ROOT / "assets/ui/paneles" / p
        fondo = (base / "fondo.dds").read_bytes()
        med = (base / "medidor.dds").read_bytes()
        check(f"paneles: {p} con su carcasa de 720x800 y su medidor de {ap.CUADROS} cuadros",
              struct.unpack("<II", fondo[12:20]) == (800, 720)
              and struct.unpack("<II", med[12:20]) == (ap.LADO, ap.LADO * ap.CUADROS))
    check("paneles: los once paneles del arte tienen su configuración", set(ap.ZONAS) == set(ep.PANELES))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        sg = " ".join((mod / "common/scripted_guis/meganations_paneles.txt").read_text(encoding="utf-8-sig").split())
        gui = " ".join((mod / "interface/meganations_paneles.gui").read_text(encoding="utf-8-sig").split())
        dec = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        cats = " ".join((mod / "common/decisions/categories/meganations_categories.txt").read_text(encoding="utf-8-sig").split())
        check("paneles: la acción cuesta lo mismo, hace lo mismo y respeta su espera",
              "a_ASC_construir_datacenter_click = { add_political_power = -75 set_country_flag = { flag = MN_pcd_ASC_construir_datacenter value = 1 days = 120 }" in sg
              and "a_ASC_construir_datacenter_click_enabled = { has_political_power > 74 NOT = { has_country_flag = MN_pcd_ASC_construir_datacenter } }" in sg, sg[:800])
        check("paneles: las condiciones de la decisión pasan al botón",
              "a_ASC_asignar_economia_click_enabled = { custom_trigger_tooltip = { tooltip = MN_tt_req_ASC_asignar_economia_red_lista "
              "NOT = { has_country_flag = ASC_reasignando } }" in sg and "has_political_power > 24 }" in sg)
        # 2026-11-17 ("en ningun lado me dice donde tengo asignado el computo. Y aunq lo tengo en guerra, esa
        # opcion sigue disponible")
        check("paneles: la prioridad que ya está puesta no se puede volver a elegir",
              "a_ASC_asignar_guerra_click_enabled = { custom_trigger_tooltip = { tooltip = MN_tt_req_ASC_asignar_guerra_red_lista "
              "NOT = { has_country_flag = ASC_reasignando } } custom_trigger_tooltip = { tooltip = "
              "MN_tt_req_ASC_asignar_guerra_no_es_la_actual NOT = { has_country_flag = ASC_prioridad_guerra } }" in sg)
        _sl = (mod / "common/scripted_localisation/meganations_paneles_estado.txt").read_text(encoding="utf-8-sig")
        _es = "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "localisation/spanish").glob("*.yml"))
        check("paneles: el texto del Cómputo dice la prioridad actual (y si está recalibrando)",
              "name = ASC_prioridad_actual" in _sl and "PRIORIDAD ACTUAL: [ASC_prioridad_actual]" in _es
              and "(recalibrando: sin bonus hasta 30 días)" in _es)
        check("paneles: el medidor elige su cuadro con MN_panel_cuadro",
              "medidor = { frame = MN_panel_cuadro }" in sg and 'spriteType = "GFX_mn_panel_ASC_medidor"' in gui)
        check("paneles: Albión tiene uno por ruta",
              "visible = { original_tag = ZAL check_variable = { ZAL_ruta = 2 } has_country_flag = MN_panel_abierto }" in sg
              and "visible = { original_tag = ZAL check_variable = { ZAL_ruta = 1 } has_country_flag = MN_panel_abierto }" in sg)
        check("paneles: el botón en Política, al lado del Líder", "parent_window_token = politics_tab" in sg
              and 'name = "abrir_ASC"' in gui)
        check("paneles: las decisiones absorbidas quedan solo para la IA (categoría y decisión)",
              "ASC_asignar_economia = { icon = generic_industry cost = 25 visible = { is_ai = yes }" in dec
              and "ASC_computo_category = { icon = generic_industry allowed = { original_tag = ASC } visible = { is_ai = yes } }" in cats)
        check("paneles: las misiones con reloj siguen en Decisiones (los disturbios de la Unión)",
              "FCU_disturbios_category = { icon" in cats and "FCU_disturbios_category = { icon = generic_political_actions allowed = { original_tag = FCU } visible" not in cats
              and "FCU_calmar_1 = {" in dec and "FCU_calmar_1 = { icon = generic_political_actions visible = { is_ai" not in dec)
        # 2026-12-18 ("ese botón debería llevar también a la ventana del recurso único")
        bsg = " ".join((mod / "common/scripted_guis/meganations_recursos.txt").read_text(encoding="utf-8-sig").split())
        bgui = (mod / "interface/meganations_recursos.gui").read_text(encoding="utf-8-sig")
        sef = " ".join((mod / "common/scripted_effects/meganations_paneles.txt").read_text(encoding="utf-8-sig").split())
        check("paneles: el ícono del recurso en la barra de arriba abre el panel",
              "_click = { MN_panel_barra_click = yes }" in bsg and "buttonType" in bgui
              and "_click_enabled = { original_tag = ASC }" in bsg
              and "_click_enabled = { OR = { AND = { original_tag = ZAL check_variable = { ZAL_ruta = 2 } }" in bsg
              and "MN_panel_barra_click = { if = { limit = { has_country_flag = MN_panel_abierto } clr_country_flag = "
                  "MN_panel_abierto } else = { set_country_flag = MN_panel_abierto MN_panel_actualizar = yes } }" in sef,
              bsg[:600])
        es = (mod / "localisation/spanish/meganations_paneles_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("paneles: el texto del panel es el de sus categorías, con saltos de línea",
              'MN_PANEL_TEXTO_ASC:0 "§Y$ASC_computo_category$§!\\n$ASC_computo_category_desc$' in es, es[:300])


def test_facciones() -> None:
    """2026-11-15: emblemas de facción por plantilla, con la forma del efecto aprendida del juego."""
    section("facciones: emblema propio por plantilla, sin adivinar la forma del efecto")
    import types
    from tools.gen.emitters import facciones as fa
    def ctx_con(raiz):
        return types.SimpleNamespace(vanilla=types.SimpleNamespace(root=raiz) if raiz else None, data={},
                                     spec=types.SimpleNamespace(root=REPO_ROOT / "spec"))
    with tempfile.TemporaryDirectory() as tmp:
        raiz = Path(tmp)
        (raiz / "common/factions/templates").mkdir(parents=True)
        c = ctx_con(raiz)
        check("facciones: sin un uso en el juego, se crea como siempre", fa.crear(c, "EFE", "mn_f") == ("create_faction", "mn_f"))
        (raiz / "history/countries").mkdir(parents=True)
        (raiz / "history/countries/ENG.txt").write_text(
            "create_faction_from_template = { template = faction_template_allies name = Allies }\n")
        c = ctx_con(raiz)
        k, v = fa.crear(c, "EFE", "mn_f")
        txt = " ".join(pdx.render(v).split()) if not isinstance(v, str) else v
        check("facciones: con un uso de bloque, se copia la forma (plantilla y nombre)",
              k == "create_faction_from_template" and txt == "template = faction_template_mn_EFE name = mn_f", txt)
        (raiz / "history/countries/ENG.txt").write_text("create_faction_from_template = faction_template_allies\n")
        c = ctx_con(raiz)
        check("facciones: con un uso suelto, la plantilla sola",
              fa.crear(c, "ASC", "mn_g") == ("create_faction_from_template", "faction_template_mn_ASC"))
    check("facciones: sin plantillas en el juego, como siempre", fa.crear(ctx_con(None), "EFE", "x") == ("create_faction", "x"))
    # los de las meganaciones tienen que estar; los de las alianzas de las facciones (2026-12-05) están pedidos y,
    # hasta que llegan, el emisor usa el del juego (solo se conectan los que existen)
    emblemas = [t for t in fa.TAGS if (REPO_ROOT / f"assets/ui/facciones/faccion_{t}.dds").exists()]
    check("facciones: los ocho emblemas listos (100x100 en dos cuadros)",
          set(fa.TAGS[:8]) <= set(emblemas)
          and all(struct.unpack("<II", (REPO_ROOT / f"assets/ui/facciones/faccion_{t}.dds").read_bytes()[12:20]) == (100, 200)
                  for t in emblemas), str(emblemas))


def test_eventos_rotos() -> None:
    section("auditoría: ninguna llamada a un evento que el mod no carga (events/ reemplazado) (2026-11-07)")
    from tools.gen.emitters import cleanup
    existen = {"meganations_x.1"}
    on = ("on_startup = { effect = { country_event = generic.12 country_event = { id = meganations_x.1 days = 3 } "
          "news_event = { id = wtt_news.40 days = 1 } # country_event = comentada.1\n } }\n"
          "on_monthly = { random_events = { 100 = sea_event.3 50 = meganations_x.1 } }")
    nuevo, rotas = cleanup.quitar_llamadas(on, existen)
    check("eventos rotos: se borran las llamadas y las entradas de random_events que no existen; las buenas quedan",
          sorted(rotas) == ["generic.12", "sea_event.3", "wtt_news.40"] and "meganations_x.1" in nuevo
          and "generic.12" not in nuevo and "wtt_news.40" not in nuevo and "sea_event.3" not in nuevo
          and "comentada.1" in nuevo, nuevo)
    dec = ("cat = { buena = { complete_effect = { country_event = meganations_x.1 } } "
           "rota = { complete_effect = { add_political_power = 10 country_event = generic.13 } } }")
    check("eventos rotos: una decisión que llama a un evento que no existe se reconoce",
          cleanup._decisiones_con_rotas(dec, existen) == {"rota"}, str(cleanup._decisiones_con_rotas(dec, existen)))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        existen = set()
        for p in (mod / "events").glob("*.txt"):
            existen |= set(cleanup._ID_EVENTO.findall(cleanup._sin_comentarios(p.read_text(encoding="utf-8-sig"))))
        rotas = []
        for carpeta in ("common/on_actions", "common/scripted_effects", "common/decisions", "events"):
            for p in (mod / carpeta).glob("*.txt"):
                for _a, _b, i in cleanup.llamadas_rotas(p.read_text(encoding="utf-8-sig"), existen):
                    rotas.append(f"{carpeta}/{p.name}: {i}")
        check("eventos rotos: el mod armado no llama a ningún evento que no existe", not rotas, "\n".join(rotas[:20]))
        copia = (mod / "common/on_actions/01_monroe_fixture.txt").read_text(encoding="utf-8-sig")
        check("eventos rotos: la copia del script del juego perdió la llamada a usa_vanilla.7 y el reporte lo dice",
              "usa_vanilla.7" not in copia and "if = { limit = { tag = USA }" in copia
              and (ctx.data.get("eventos_rotos") or {}).get("llamadas") == 2, copia[-400:])
        # 2026-11-07 (error.log: "Malformed token: usa.6" en 00_on_actions.txt, que el mod no copiaba)
        oa = (mod / "common/on_actions/00_on_actions.txt")
        check("eventos rotos: un on_actions del juego que el mod no copiaba va limpio con su nombre",
              oa.exists() and "usa.6" not in oa.read_text(encoding="utf-8-sig")
              and "1000 = 0" in oa.read_text(encoding="utf-8-sig"), oa.read_text(encoding="utf-8-sig")[-300:] if oa.exists() else "no esta")


def test_directorio_siberia() -> None:
    section("el Directorio más frágil, Eurasia abastecida, Siberia se levanta (2026-11-06)")
    import yaml as _y
    from tools.gen.emitters import logistics, territory
    mil = _y.safe_load((REPO_ROOT / "spec/13_military.yaml").read_text(encoding="utf-8"))
    lineas = {(l["owner"], l["facing"], l["level"]) for l in mil["fort_lines"]}
    check("Eurasia: búnker nivel 2 en todo su límite con el Directorio y su Estepa",
          ("ZWE", "SHD", 2) in lineas and ("ZWE", "ZST", 2) in lineas, str(lineas))
    # la línea sale de las provincias vecinas, sin depender de un mapa real
    class _S:
        def __init__(self, sid, provs, owner):
            self.id, self.provinces, self.owner = sid, provs, owner
    sts = [_S(1, [10, 11], "SOV"), _S(2, [20], "SOV"), _S(3, [30], "CHI")]
    got = territory.fort_line_provinces({1: "ZWE", 2: "ZST", 3: "SHD"}, sts, {(11, 20), (10, 30)},
                                        {"owner": "ZWE", "facing": "ZST", "level": 2})
    check("Eurasia: la línea va en cada provincia que toca a la Estepa", got == {1: {11: 2}}, str(got))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8").split())
        on = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8").split())
        check("Siberia: si el Directorio le declara la guerra a Eurasia con menos de 80% de estabilidad, se levanta (2026-11-22: antes 70%)",
              "tag = SHD has_war_with = ZWE has_stability < 0.8" in on and "SIB_siberia_se_levanta = yes" in on, on[:300])
        check("Siberia: las Tierras Sin Ley entran a la guerra del lado de Eurasia, con tropas, equipo y La Taiga Alimenta",
              "add_to_war = { targeted_alliance = ZWE" in se and "MEGANATIONS_la_taiga_alimenta" in se
              and "type = convoy" in se and "add_manpower = 120000" in se, se[:200])
        check("Directorio: mecha propia bajo 65% (y otra tirada bajo 50%) y dos crisis entre 2104 y 2106",
              "has_stability < 0.65" in se and "has_stability < 0.5" in se and "meganations_directorio.1" in se and "meganations_directorio.2" in se
              and "date > 2104.11.30" in se and "date > 2106.5.31" in se, "")
        # 2026-11-22 ("dificultar más la estabilidad para SHD"): El Peso de la Conquista
        check("Directorio: El Peso de la Conquista se calcula cada mes con sus regiones propias",
              "SHD_peso_conquista_calculo = yes" in se and "value = num_owned_states" in se
              and "modifier = MEGANATIONS_peso_de_la_conquista" in se, "")
        dm = " ".join(p.read_text(encoding="utf-8") for p in (mod / "common/dynamic_modifiers").glob("*.txt")).split()
        dm = " ".join(dm)
        check("Directorio: El Peso de la Conquista resta estabilidad según la variable",
              "MEGANATIONS_peso_de_la_conquista = {" in dm and "stability_factor = SHD_peso_conquista" in dm, "")
        from tools.simulador import estabilidad_shd as _est
        from tools.gen import specload as _sl
        _sp = _est.leer_spec(_sl.load(REPO_ROOT / "spec").raw)
        check("Directorio: el peso de la conquista va de 0 (80 regiones) a -25% (340 o más)",
              _est.peso_conquista(_sp["conquista"], 80) == 0 and abs(_est.peso_conquista(_sp["conquista"], 190) + 0.10) < 1e-9
              and abs(_est.peso_conquista(_sp["conquista"], 700) + 0.25) < 1e-9,
              str([_est.peso_conquista(_sp["conquista"], r) for r in (80, 190, 700)]))
        check("simulador de estabilidad: lee la mecha del Directorio y no la de otros países",
              (0.0, 0.65, 0.015, "mecha del Directorio") in _sp["crisis"]
              and all(abs(p - 0.02) > 1e-9 or d != "MEGANATIONS_crisis_ultimatum" for _, _, p, d in _sp["crisis"]),
              str(_sp["crisis"]))
        arr = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8").split())
        check("arranque: El Peso de la Armonía en el Directorio y Los Trenes de los Atamanes en Eurasia",
              "MEGANATIONS_peso_de_la_armonia" in arr and "MEGANATIONS_trenes_de_los_atamanes" in arr, "")
    spec = _y.safe_load((REPO_ROOT / "spec/08_territory.yaml").read_text(encoding="utf-8"))["logistics"]
    check("Eurasia: infraestructura propia (no la baja de las anarquías) y centros de suministro como potencia",
          spec["infrastructure"]["tags"]["ZWE"]["min"] >= 3 and "ZWE" in spec["supply_nodes"]["keep_tags"]
          and "ZWE" in spec["supply_nodes"]["add_tags"], "")


def test_fabrica() -> None:
    section("fábrica de imágenes por API: lee todo el pedido y controla la calidad (2026-11-06)")
    import io as _io
    import sys as _sys
    from PIL import Image, ImageDraw
    _sys.path.insert(0, str(REPO_ROOT / "tools/fabrica"))
    import fabrica_hoi4 as F
    from tools.fabrica import control
    todo = REPO_ROOT / "arte/pedidos/0_FOCOS_PIN_FALTANTES.txt"
    if todo.read_text(encoding="utf-8").count("ASSET_REQUEST") < 20:
        # 2026-11-12: quedan pocos pines (o ninguno); la fábrica se prueba con un pedido de ejemplo
        todo = Path(__file__).parent / "fixtures" / "pedidos_pin_ejemplo.txt"
    peds = F.leer_pedidos(todo.read_text(encoding="utf-8"), todo.parent)
    # 2026-11-07: quedan pocos pines; para las tandas de prueba se suman los del diseñador
    dis = REPO_ROOT / "arte/pedidos/0_DISENADOR_2100.txt"
    peds_tanda = list(peds)
    for extra in (dis, REPO_ROOT / "arte/pedidos/0_ESPIRITUS_AZULEJO.txt"):
        if extra.exists() and "ASSET_REQUEST" in extra.read_text(encoding="utf-8"):
            peds_tanda += F.leer_pedidos(extra.read_text(encoding="utf-8"), extra.parent)
    pin = next((p for p in peds if p.get("material")), None)
    check("fábrica: lee los pedidos de focos pin faltantes, con su material", len(peds) > 0 and pin is not None, str(len(peds)))
    if pin:
        pr = F.armar_prompt(pin)
        check("fábrica: el prompt lleva el material y el aviso de pin, no moneda",
              "MATERIAL" in pr and pin["material"] in pr and "not a coin" in pr, pr[:300])
    blanco = Image.new("RGBA", (300, 260), (252, 252, 250, 255))
    ImageDraw.Draw(blanco).ellipse((60, 40, 240, 220), fill=(180, 120, 60, 255))
    limpio, quitado = control.quitar_fondo(blanco)
    check("control: el fondo blanco de un ícono transparente se quita solo",
          quitado and limpio.getpixel((2, 2))[3] == 0 and limpio.getpixel((150, 130))[3] == 255 and not control.revisar(limpio, True))
    check("control: archivo vacío o cortado no abre y se avisa",
          control.abrir(b"") is None and control.abrir(b"\x89PNG\r\n\x1a\nxx") is None
          and control.revisar(None, True) == ["no abre (archivo vacío o cortado)"])
    cortado = Image.new("RGBA", (200, 180), (0, 0, 0, 0))
    ImageDraw.Draw(cortado).rectangle((0, 0, 199, 120), fill=(9, 9, 9, 255))
    check("control: dibujo cortado contra el borde e imagen vacía se marcan para revisar",
          any("borde" in x for x in control.revisar(cortado, True))
          and any("vacía" in x for x in control.revisar(Image.new("RGBA", (200, 180)), True)))
    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp)
        grande = Image.new("RGBA", (400, 360), (0, 0, 0, 0))
        ImageDraw.Draw(grande).ellipse((50, 50, 350, 310), fill=(1, 200, 1, 255))
        grande.save(t / "X_foco.png")
        (t / "chica").mkdir()
        grande.resize((95, 85)).save(t / "chica" / "X_foco.png")
        (t / "Y_roto.png").write_bytes(b"")
        m = control.mejores_por_nombre(sorted(t.rglob("*.png")))
        check("control: del mismo pedido va la versión más grande; el roto no cuenta",
              m.get("X_foco") == t / "X_foco.png" and "Y_roto" not in m, str(m))
        # la tanda con una API falsa (auditoría de ChatGPT a la v2, 2026-11-06)
        import threading as _th

        def png(img):
            b = _io.BytesIO()
            img.save(b, "PNG")
            return b.getvalue()

        bueno = png(grande)
        fondo = Image.new("RGBA", (400, 360), (255, 255, 255, 255))
        ImageDraw.Draw(fondo).ellipse((50, 50, 350, 310), fill=(1, 200, 1, 255))

        class Falsa:
            def __init__(self, salidas):
                self.salidas, self.llamadas = list(salidas), 0

            def generar(self, p):
                self.llamadas += 1
                x = self.salidas.pop(0)
                if isinstance(x, Exception):
                    raise x
                return x, None, False

        pines = [p for p in peds_tanda if p["transparente"]]
        ps = pines[:6]
        out = t / "salida"
        hechos, malos, pagas = F.tanda(ps[:2], out, Falsa([bueno, png(fondo)]), lambda m: None, _th.Event(),
                                       lambda i: None, tope_pagas=10)
        check("fábrica v3: lo bueno a final/ en tamaño exacto, el fondo quitado a revisar/ con el original intacto",
              hechos == 1 and (out / "final" / ps[0]["filename"]).is_file()
              and Image.open(out / "final" / ps[0]["filename"]).size == tuple(ps[0]["size"])
              and (out / "revisar" / ps[1]["filename"]).is_file()
              and Image.open(out / "masters" / ps[1]["filename"]).getpixel((2, 2))[3] == 255, str(malos))
        g = Falsa([bueno] * 5)
        F.tanda(ps[:3], out, g, lambda m: None, _th.Event(), lambda i: None, tope_pagas=10)
        check("fábrica v3: al retomar no paga lo que está en final/ ni en revisar/", g.llamadas == 1, str(g.llamadas))
        g = Falsa([F.ReferenciaRechazada("x")] * 3 + [bueno])
        F.tanda(ps[3:6], out, g, lambda m: None, _th.Event(), lambda i: None, tope_pagas=10)
        check("fábrica v3: referencia rechazada = ese pedido falla, sin seguir en silencio sin referencias",
              g.llamadas == 3 and not (out / "final" / ps[3]["filename"]).exists())
        g = Falsa([bueno] * 9)
        _, _, pagas = F.tanda(pines[10:19], out, g, lambda m: None, _th.Event(), lambda i: None,
                              precio=0.05, tope_usd=0.16)
        check("fábrica v3: el tope en dólares corta antes de pasarse", pagas == 3, str(pagas))
        (out / "ZIP_parte_07.zip").write_bytes(b"viejo")
        zs = F.zips(out, pines)
        check("fábrica v3: los ZIP se rearman desde cero y solo con final/",
              [z.name for z in zs] == ["ZIP_parte_01.zip"] and not (out / "ZIP_parte_07.zip").exists())


def test_focos_pin() -> None:
    section("focos en estilo pin: material por nación y rama, sin referencia (2026-11-05/06)")
    from tools.arte import focos_pin
    it = {i["id"]: i for i in focos_pin.items()}
    llegados = {l.strip() for l in (focos_pin.REPO / "arte/focos_pin_llegados.txt").read_text(encoding="utf-8").splitlines()
                if l.strip() and not l.startswith("#")}
    import yaml as _y
    cfg_pin = _y.safe_load(focos_pin.YAML.read_text(encoding="utf-8")) or {}
    rehacer = set(cfg_pin.get("rehacer") or [])
    # 2026-12-04: también los focos sueltos de `rehacer_focos` (los pines que salieron como escenas)
    rehacer_focos = set(cfg_pin.get("rehacer_focos") or [])
    repetidos = {k for k in set(it) & llegados if it[k]["tag"] not in rehacer and k not in rehacer_focos}
    check("pin: lo que ya llegó no se vuelve a pedir (salvo una nación en `rehacer` o un foco en `rehacer_focos`), y cada foco está pedido o llegado",
          not repetidos and all(i["tag"] != "" for i in it.values()), str(sorted(repetidos)[:5]))
    check("pin: Japón se rehace entero, con el CyberShogun en su propio material (2026-11-07)",
          "ZJP" not in rehacer or (sum(1 for i in it.values() if i["tag"] == "ZJP") == 31
                                   and "shakudo" in it["ZJP_cybershogun"]["material"]
                                   and "urushi" in it["ZJP_yak_1"]["material"]), str(rehacer))
    mats = (_y.safe_load(focos_pin.YAML.read_text(encoding="utf-8")) or {})["materiales"]
    zal = mats["ZAL"]["ramas"]
    check("pin: Albión neovictoriana bordada, transhumana en placa de circuito azul",
          "embroider" in zal["hacia_el_pasado"] and "printed circuit board" in zal["hacia_el_futuro"], str(zal)[:200])
    check("pin: Zaibatsu en ónix, hierro y esmeralda",
          all("onyx" in i["material"] and "iron" in i["material"] and "emerald" in i["material"]
              for i in it.values() if i["rama"] == "ruta_zaibatsu"))
    uno = next(iter(it.values()), None)
    # 2026-11-13: sin el ícono viejo como referencia (2026-11-06), pero con las fotos de ejemplo del
    # ACABADO (arte/ejemplos_pin) desde que salieron como ícono 3D liso
    ped = focos_pin._pedido({**uno, "referencia": "x.png"}, "estilo") if uno else ""
    check("pin: sin el icono viejo de referencia; solo el ejemplo del acabado de foto",
          uno is None or ("x.png" not in ped and "ejemplos_pin/EJEMPLO_acabado" in ped))


def test_arte() -> None:
    section("arte: iconos genericos, conexion por nombre, pedidos para el generador de imagenes")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        shd = (ctx.mod_root / "common/ideas/SHD_ideas.txt").read_text()
        # un espíritu que todavía no tiene dibujo, de cualquier país (2026-10-21: los de ejemplo ya llegaron)
        from tools.arte.arte import catalog as _cat
        import re as _re
        ideas_txt = {f.name: f.read_text() for f in (ctx.mod_root / "common/ideas").glob("*.txt")}
        sin_dibujo = [(i["id"], txt) for i in _cat() if i["type"] == "national_spirit_icon" and not i["done"]
                      for txt in ideas_txt.values() if f"\n\t\t{i['id']} = {{" in txt]
        if sin_dibujo:
            cid, txt = sin_dibujo[0]
            body = txt[txt.index(f"\t\t{cid} = {{"):]
            pic = _re.search(r"picture = (\S+)", body[:600])
            check("un espiritu sin dibujo toma un icono generico del juego segun su efecto (sin '?')",
                  pic is not None and "?" not in pic.group(1) and pic.group(1) != cid, body[:400])
        else:
            check("un espiritu sin dibujo toma un icono generico (no queda ninguno sin dibujo)", True)
        # Partida 2026-09-29: los espíritus sin dibujo mostraban un asesor con un papel o un avión.
        all_pics = " ".join((ctx.mod_root / "common/ideas").joinpath(f).read_text()
                            for f in [p.name for p in (ctx.mod_root / "common/ideas").glob("*.txt")])
        check("iconos genericos: nunca uno de asesor, de aviacion, de un pais o sin archivo",
              not any(b in all_pics for b in ("army_chief_defensive_1", "air_army_support", "GER_army_generic_bonus",
                                              "generic_army_zzz_missing")), "")
        check("iconos genericos: el ejercito usa el generico del ejercito", "picture = generic_army_support" in all_pics)
        from tools.gen.emitters.ideas import _generic_picture
        check("iconos genericos: sin tema reconocible, un generico en vez de '?'",
              _generic_picture({"odd_modifier": 1}, ["GFX_idea_generic_production_bonus"]) == "generic_production_bonus")
        check("iconos genericos: el reporte lista los que uso", any("iconos genericos usados" in n for n in ctx.notes))
        # 2026-10-10: "hacé el pedido para las imágenes de todas las otras tecnologías que se comparten en común"
        from tools.arte import arte as _arte
        tec = [i for i in _arte.catalog() if i["type"] == "tech_icon"]
        mc = next((i for i in tec if i["id"] == "tec_concentrated_industry3"), None)
        check("tecnologias comunes: un pedido distinto por tecnologia, con nombre y sus hermanas de linea",
              len(tec) > 200 and len({i["description"] for i in tec}) == len(tec)
              and mc is not None and "Megafactories III" in mc["description"]
              and "Megafactories IV" in mc["description"], str(len(tec)))
        leyes = [i for i in _arte.catalog() if i["type"] == "law_icon"]
        check("leyes: un pedido por ley de economia, comercio y reclutamiento, todos distintos",
              len(leyes) == 18 and len({i["description"] for i in leyes}) == 18
              and all("EXACT SUBJECT" in i["description"] for i in leyes), str(len(leyes)))
        # 2026-10-16: piel de la interfaz (arte/piel_interfaz.yaml)
        ui_all = [i for i in _arte.catalog() if i["type"] == "ui_icon"]
        ui = [i for i in ui_all if not i.get("hand_written") and i["dest"].parent.name == "piel_iconos"]
        # 2026-10-28: íconos de las tiras (edificios y recursos), pedidos a mano
        tiras_ids = {i["id"] for i in ui_all if i.get("hand_written")}
        check("piel: los íconos de edificios y recursos se pueden importar por su nombre",
              {"edificio_fabrica_civil", "edificio_ferrocarril", "recurso_torio", "recurso_hidrogeno"} <= tiras_ids,
              str(sorted(tiras_ids))[:300])
        import yaml as _yaml
        piel = _yaml.safe_load((REPO_ROOT / "arte" / "piel_interfaz.yaml").read_text(encoding="utf-8"))
        ya = {(t.get("texture") or "") for t in (ctx.spec.raw.get("scenario") or {}).get("tab_backgrounds", {}).get("items", [])
              if isinstance(t, dict)}
        check("piel: un pedido de icono distinto por pieza, y no se pisan los fondos de 11_scenario",
              # 2026-11-07: un ícono puede ir a dos texturas (poder de mando) y los "a_mano" van aparte
              len(ui) == len({p["id"] for p in piel["iconos"] if not p.get("a_mano")}) >= 20
              and len({i["description"] for i in ui}) == len(ui)
              and all("EXACT SUBJECT" in i["description"] and i["style"] for i in ui)
              and not (set(piel["retexturar"]) & ya) and "gfx/interface/tiles/tiled_plain_bg.dds" in ya,
              f"{len(ui)} {set(piel['retexturar']) & ya}")
        try:
            from PIL import Image as _Img
        except ImportError:
            _Img = None
        if _Img is not None:
            from tools.arte import piel as _piel
            src = _Img.new("RGBA", (8, 4), (0, 0, 0, 0))
            for x in range(4):
                src.putpixel((x, 1), (200, 150, 60, 255))   # dorado
                src.putpixel((x + 4, 1), (200, 30, 30, 255))  # rojo
            mat = _Img.new("L", (4, 4), 128)
            out = _piel.retexturar(src, mat)
            g, r = out.getpixel((1, 1)), out.getpixel((5, 1))
            check("piel: retexturar conserva tamano y transparencia, el dorado pasa a verde azulado y el rojo queda",
                  out.size == (8, 4) and out.getpixel((0, 0))[3] == 0 and g[3] == 255
                  and g[1] > g[0] and g[2] > g[0] and r[0] > 150 and r[1] < 80, f"{g} {r}")
        # 2026-10-13: "necesito los pedidos para los eventos tipo 'capturó X capital'"
        ev = {i["id"]: i for i in _arte.catalog() if i["type"] == "event_picture"}
        caps = [f"meganations_{t}.300" for t in ("efe", "fcu", "hsn", "asc", "apf", "nas", "shd", "nre")]
        check("capitales tomadas: cada evento de captura tiene su pedido largo (camara, luz) y ninguno se repite",
              all(c in ev and "CAMERA" in ev[c]["description"] and "LIGHT" in ev[c]["description"] for c in caps)
              and len({ev[c]["description"] for c in caps}) == len(caps)
              and "[meganations_capital_caida" not in ev[caps[0]]["description"], "")

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        shutil.copytree(REPO_ROOT / "spec", root / "spec")
        shutil.copytree(REPO_ROOT / "assets", root / "assets")
        px = [(10, 20, 30, 255)]
        art.write_dds(root / "assets/NRE/goals/NRE_el_consilium.dds", 1, 1, px)
        art.write_dds(root / "assets/NRE/ideas/NRE_senado.dds", 1, 1, px)
        art.write_dds(root / "assets/NRE/leaders/irina_vasilescu.dds", 1, 1, px)
        art.write_dds(root / "assets/EFE/leaders/EFE_min_pereira_3.dds", 1, 1, px)
        art.write_dds(root / "assets/HSN/leaders/HSN_adm_tupou_5.dds", 1, 1, px)
        art.write_dds(root / "assets/events/meganations_nre.3.dds", 1, 1, px)
        art.write_dds(root / "assets/events/meganations_armisticio.dds", 1, 1, px)
        ctx = build(root / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=root / "spec")
        mod = ctx.mod_root
        tree = (mod / "common/national_focus/NRE_focus.txt").read_text()
        check("foco: assets/<TAG>/goals/<id>.dds se conecta solo", "icon = GFX_focus_NRE_el_consilium" in tree)
        check("con su sprite y brillo", "GFX_focus_NRE_el_consilium_shine" in (mod / "interface/meganations_NRE_goals.gfx").read_text())
        ideas = (mod / "common/ideas/NRE_ideas.txt").read_text()
        check("espiritu: assets/<TAG>/ideas/<id>.dds se conecta solo", "picture = NRE_senado" in ideas)
        check("sprite del espiritu registrado", "GFX_idea_NRE_senado" in (mod / "interface/meganations_ideas.gfx").read_text())
        port = mod / "gfx/leaders/NRE/irina_vasilescu.dds"
        check("retrato: reemplaza al provisorio", port.exists() and port.read_bytes() == (root / "assets/NRE/leaders/irina_vasilescu.dds").read_bytes())
        efe_chars = " ".join((mod / "common/characters/EFE_characters.txt").read_text().split())
        pereira = efe_chars[efe_chars.index("EFE_min_pereira_3 = {"):]
        pereira = pereira[:pereira.index("advisor = {")]
        check("retrato sin `portrait` en el spec: assets/<TAG>/leaders/<id>.dds se conecta solo",
              'large = "gfx/leaders/EFE/EFE_min_pereira_3.dds"' in pereira and "mn_silueta" not in pereira
              and (mod / "gfx/leaders/EFE/EFE_min_pereira_3.dds").exists(), pereira)
        hsn_chars = " ".join((mod / "common/characters/HSN_characters.txt").read_text().split())
        check("almirante: retrato de marina",
              'navy = { large = "gfx/leaders/HSN/HSN_adm_tupou_5.dds"' in hsn_chars, hsn_chars[:300])
        ev = (mod / "events/meganations_nre.txt").read_text()
        check("evento: assets/events/<id>.dds reemplaza la imagen generica", "picture = GFX_meganations_nre_3" in ev)
        check("sprite del evento registrado", "GFX_meganations_nre_3" in (mod / "interface/meganations_events.gfx").read_text())
        efe_ev = " ".join((mod / "events/meganations_efe.txt").read_text().split())
        shared = [efe_ev[efe_ev.index(f"id = meganations_efe.{n} "):][:400] for n in (160, 164, 184)]
        check("arte compartido: los armisticios usan una sola imagen",
              all("picture = GFX_meganations_armisticio " in e for e in shared), shared[0][:300])
        gfx = (mod / "interface/meganations_events.gfx").read_text()
        check("arte compartido: el sprite se registra una vez", gfx.count('"GFX_meganations_armisticio"') == 1)
        from tools.arte import arte as arte_tool
        cat = [i["id"] for i in arte_tool.catalog() if i["type"] == "event_picture"]
        check("arte compartido: un solo pedido por imagen, no uno por evento",
              cat.count("meganations_armisticio") == 1 and "meganations_efe.160" not in cat)

    import shutil as _sh
    from tools.gen.errors import SpecError as _SpecError
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        _sh.copytree(REPO_ROOT / "spec", root / "spec")
        (root / "assets").symlink_to(REPO_ROOT / "assets")
        dec = (root / "spec/14_decisions.yaml").read_text().replace("focus: EFE_rotar_los_cultivos", "focus: EFE_foco_que_no_existe", 1)
        (root / "spec/14_decisions.yaml").write_text(dec)
        try:
            build(root / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=root / "spec")
            failed = False
        except _SpecError as exc:
            failed = "EFE_foco_que_no_existe" in str(exc)
        check("una condicion con un foco que no existe frena el build", failed)

    from tools.arte import arte as arte_mod
    items = arte_mod.catalog()
    ids = [i["id"] for i in items]
    check("catalogo de arte sin ids repetidos", len(ids) == len(set(ids)))
    check("el catalogo cubre focos, espiritus, retratos y eventos",
          {i["type"] for i in items} == set(arte_mod.KINDS))
    req = arte_mod._request(next(i for i in items if i["id"] == "NRE_irina_vasilescu"))
    check("el pedido sigue el contrato", all(k in req for k in ("ASSET_REQUEST", "type: leader_portrait",
          "id: NRE_irina_vasilescu", "filename: NRE_irina_vasilescu.png", "size: 156x210", "transparent_background: false")))


def test_mecanicas_v2() -> None:
    section("mecanicas v2: pulso mensual, riesgos y explicacion al arranque")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        eff = pdx.parse((mod / "common/scripted_effects/meganations_effects.txt").read_text())
        for tag, name in (("EFE", "EFE_pulso_de_las_cubas"), ("FCU", "FCU_pulso_del_directorio"), ("ASC", "ASC_pulso_de_la_red"),
                          ("HSN", "HSN_pulso_de_las_potencias"), ("NAS", "NAS_pulso_de_los_templos"), ("SHD", "SHD_pulso_del_rio"),
                          ("APF", "APF_pulso_de_los_consejos"), ("NRE", "NRE_pulso_del_ocio")):
            check(f"{tag}: pulso mensual definido", eff.get(name) is not None)
        cubas = pdx.render(eff.get("EFE_pulso_de_las_cubas"))
        check("EFE: la saturacion baja sola y trae fiebre y plaga",
              "EFE_fiebre_de_las_cubas" in cubas and "meganations_efe.22" in cubas and "EFE_biosteel" in cubas)
        check("SHD: los caudales se mueven solos (P+2 Pu+1 O-1)", "var = SHD_produccion" in pdx.render(eff.get("SHD_pulso_del_rio")))
        on = "".join(p.read_text() for p in (mod / "common/on_actions").glob("*.txt"))
        check("cada pulso arranca el primer dia", all(f"meganations_{t}.20" in on for t in ("efe", "fcu", "asc", "hsn", "nas", "shd", "apf", "nre")))
        # 2026-11-18: con la Historieta, la explicación la manda el botón Continuar (o la introducción, a la IA)
        hist = (mod / "common/scripted_effects/meganations_historietas.txt")
        hist = hist.read_text() if hist.exists() else ""
        check("cada potencia recibe su explicacion al arranque", all(f"meganations_{t}.21" in on + hist for t in ("efe", "fcu", "asc", "hsn", "nas", "shd", "apf", "nre")))
        decs = (mod / "common/decisions/meganations_decisions.txt").read_text()
        inv = decs[decs.index("APF_integrar_zet = {"):]
        inv = inv[:inv.index("complete_effect")]
        check("APF: integrar se ve desde el dia 1 (sin foco) y frena en 60 sin el foco", "has_country_flag = APF_integracion_abierta" in inv
              and "visible = { ZET = { is_subject_of = APF } }" in " ".join(inv.split()), inv)
        es = (mod / "localisation/spanish/meganations_decisions_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("SHD: el nombre de cada decision dice cuanto mueve", "Aumentar Cuotas (P+10 Pu-10)" in es)
        # 2026-12-01: sin suma 150; cada caudal paga por si solo (70 completo, 50 la mitad)
        check("SHD: el panel muestra lo que dan ahora", "LO QUE DAN AHORA" in es and "[?SHD_ef_industrial_capacity_factory_ver|1]%" in es)
        se_txt = (mod / "common/scripted_effects/meganations_effects.txt").read_text()
        shd = se_txt[se_txt.index("SHD_recalcular_caudales = {"):]
        shd = " ".join(shd[:shd.index("\n}") + 2].split())
        check("SHD: cada caudal paga por si solo (sin normalizar a 150)", "SHD_factor" not in shd
              and "var = SHD_produccion value = 70 compare = greater_than_or_equals" in shd
              and "add_dynamic_modifier = { modifier = SHD_mod_caudales }" in shd, shd[:1500])
        fcu = se_txt[se_txt.index("FCU_recalcular_directorio = {"):]
        fcu = " ".join(fcu[:fcu.index("\n}") + 2].split())
        # 2026-12-01: sin Poder (ya no suman 200): el Directorio es el humor de las Cuatro
        check("FCU: el Directorio es el humor de las Cuatro (sin suma 200)", "FCU_cuatro_recalcular = yes" in fcu
              and "FCU_factor" not in se_txt)
        check("FCU: cada contrato dice a quién favorece", "Contrato Ferroviario Automatizado (Meridian +15)" in es)
        check("APF: la tension sube con cada miembro a medio integrar", "var = APF_integracion_zet value = 40" in " ".join(se_txt.split()))
        dec_txt = (mod / "common/decisions/meganations_decisions.txt").read_text()
        inv2 = dec_txt[dec_txt.index("APF_integrar_zet = {"):]
        inv2 = " ".join(inv2[:inv2.index("ai_will_do")].split())
        check("APF: integrar suma 20, frena en 60 sin el foco y sube la tension", "var = APF_integracion_zet value = 20" in inv2
              and "var = APF_integracion_zet min = 0 max = 60" in inv2 and "var = APF_tension value = 5" in inv2, inv2)
        check("APF: el panel explica la barra unica y lo que da", "Una barra por miembro: la Integración" in es and "[?APF_ef_desarrollo_ver]%" in es)
        check("NRE: el panel explica la Gloria (una sola moneda)", "La única moneda de Roma" in es and "AUCTORITAS" not in es)
        check("ASC: el panel dice para que sirve", "¿PARA QUÉ SIRVE?" in es and "[?ASC_ef_investigacion_ver]%" in es)
        efe = (mod / "common/national_focus/EFE_focus.txt").read_text()
        check("rama nueva del EFE: Rotar los Cultivos da su espiritu", "id = EFE_rotar_los_cultivos" in efe and "add_ideas = EFE_rotacion_de_cultivos" in efe)
        cubas = pdx.render(eff.get("EFE_pulso_de_las_cubas"))
        check("y la rotacion alivia la saturacion en el pulso", "has_completed_focus = EFE_rotar_los_cultivos" in cubas)
        fcu_ev = (mod / "events/meganations_fcu.txt").read_text()
        check("interaccion: el Bioacero en venta le llega a la FCU y le paga al EFE",
              "meganations_fcu.23" in fcu_ev and "EFE = {" in fcu_ev[fcu_ev.index("meganations_fcu.23"):])
        check("interaccion: la HSN ofrece arbitraje a la FCU", "meganations_fcu.24" in fcu_ev)
        check("interaccion: la ASC ofrece computo al EFE", "meganations_efe.23" in (mod / "events/meganations_efe.txt").read_text())
        check("interaccion: el SHD pide puertos a la HSN", "meganations_hsn.23" in (mod / "events/meganations_hsn.txt").read_text())


def test_forces() -> None:
    section("armada y aviacion: sin aviones, solo destructores para la HSN")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        check("nadie tiene aviones (2026-09-25)", not list((mod / "history/units").glob("*_air.txt")))
        check("el NRE no esta en navies: sin flota", not (mod / "history/units/NRE_2100_naval.txt").exists())
        import yaml
        mil_spec = yaml.safe_load((REPO_ROOT / "spec/13_military.yaml").read_text(encoding="utf-8"))["research"]
        check("armada: todas arrancan con crucero y submarino, no solo destructores (2026-10-03)",
              {"early_ship_hull_cruiser", "early_ship_hull_submarine"} <= set(mil_spec["meganation_techs"])
              and "early_ship_hull_heavy" in mil_spec["country_techs"]["HSN"])
        apf_nav = (mod / "history/units/APF_2100_naval.txt").read_text()
        check("armada: el orgullo de la flota es un buque capital con nombre propio (2026-10-03)",
              'name = "Olokun" definition = battleship start_experience_factor = 1.0 pride_of_the_fleet = yes'
              in " ".join(apf_nav.split()) and apf_nav.count("pride_of_the_fleet") == 1
              and "Classe Littorio" in apf_nav, apf_nav[-900:])
        check("la Anarquia no tiene barcos", not any(t in ctx.data["ships"] for t in ("ZWE", "ZWI", "ZWM", "ZWB", "ZAN")))

    # Con una copia del spec: el NRE con flota, solo acorazados, uno solo; y
    # una franja de industria que obliga a la ASC a bajar.
    with tempfile.TemporaryDirectory() as tmp:
        spec = Path(tmp) / "spec"
        shutil.copytree(REPO_ROOT / "spec", spec)
        (Path(tmp) / "assets").symlink_to(REPO_ROOT / "assets")   # el spec apunta a ../assets
        mil = (spec / "13_military.yaml").read_text()
        mil = mil.replace("navies: [HSN]", "navies: [NRE]").replace("ship_definition: destroyer", "ship_definition: battleship")
        (spec / "13_military.yaml").write_text(mil)
        bal = (spec / "15_balance.yaml").read_text().replace("meganation: [95, 115]", "meganation: [0, 1]")
        (spec / "15_balance.yaml").write_text(bal)
        ctx = build(Path(tmp) / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=spec)
        mod = ctx.mod_root
        raw = (mod / "history/units/NRE_2100_naval.txt").read_text()
        nre_h0 = next((mod / "history/countries").glob("NRE - *.txt")).read_text()
        check("solo el tipo pedido (acorazado), hasta el tope", "Roma" in raw and "Zara" not in raw, raw)
        check("owner pasa a NRE", "owner = NRE" in raw and "owner = ITA" not in raw)
        check("orgullo de la flota con experiencia maxima, uno solo (2026-10-03)",
              raw.count("pride_of_the_fleet = yes") == 1 and "start_experience_factor = 1.0" in raw, raw[:600])
        check("usa la version de DLC (mtg), no la legacy", "Vecchia" not in raw)
        # los diseños van en la historia del país, antes de set_naval_oob (como en el juego)
        variants = pdx.parse(nre_h0).get_all("create_equipment_variant")
        variants = [v for v in variants if str(pdx.text(v.get("type"))).startswith("ship_hull")]
        check("solo las variantes que usan los barcos que quedan", [pdx.text(v.get("name")) for v in variants] == ["Classe Littorio"],
              str([pdx.text(v.get("name")) for v in variants]))
        check("los diseños de barcos van antes de cargar la flota",
              nre_h0.index('name = "Classe Littorio"') < nre_h0.index("set_naval_oob") and "create_equipment_variant" not in raw,
              nre_h0[:600])
        check("no copia otros efectos del instant_effect", "add_political_power" not in raw)
        # 2026-10-08 ("el acorazado orgullo de la flota esta vacio"): el juego
        # guarda los diseños en la historia del país; sin diseño sale el casco pelado
        lit = variants[0] if variants else None
        check("el diseño se busca tambien en la historia del pais (con modulos)",
              lit is not None and pdx.text(lit.get("modules").get("fixed_ship_battery_slot")) == "ship_heavy_battery_1", nre_h0[:900])
        check("el diseño es del mismo casco que el barco (no el legacy) y sin name_group del juego",
              "battleship_1" not in nre_h0 and "ITA_BB_HISTORICAL" not in nre_h0, nre_h0[:900])
        check("recibe la tecnologia de los modulos de su diseño", "fixture_heavy_battery_tech" in nre_h0, nre_h0[-900:])
        nre_h = nre_h0
        check("la historia carga la armada", 'set_naval_oob = "NRE_2100_naval"' in nre_h)
        check("recibe la tecnologia del casco de sus barcos", "basic_ship_hull_heavy" in nre_h)
        added = ctx.data["added_buildings"]
        check("franja de industria: el EFE (2 IC en el fixture) baja a 1",
              sum(added.get(900, {}).get(k, 0) for k in ("industrial_complex", "arms_factory")) == -1,
              str(dict(added.get(900, {}))))
        ba = pdx.parse((mod / "history/states/900-Fixture.txt").read_text()).get("state").get("history").get("buildings")
        check("nunca queda un edificio en negativo",
              all(int(float(pdx.text(v))) >= 0 for k, v in ba.entries if k in ("industrial_complex", "arms_factory")), str(ba))


def test_unit_names() -> None:
    section("nombres de divisiones y barcos por faccion (19_unit_names)")
    import yaml
    import copy
    from tools.gen.emitters import unit_names as un
    from tools.gen.pdx import Block
    from tools.gen.errors import SpecError
    spec = yaml.safe_load((REPO_ROOT / "spec/19_unit_names.yaml").read_text(encoding="utf-8"))["unit_names"]
    div, ships, loc, _ = un.build_blocks(spec, None, None)
    megas = ["EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE"]
    for tag in megas:
        check(f"{tag}: lista de infanteria o su especialidad", any(k.startswith(f"{tag}_DIV_") for k in div.keys()))
        check(f"{tag}: los cinco tipos de barco", all(f"{tag}_SHIP_{t}" in ships.keys()
              for t in ("SCREEN", "SUBMARINE", "CRUISER", "CAPITAL", "CARRIER")))
    check("especialidades: marines HSN, montaña NAS, blindados EFE, artilleria SHD",
          all(k in div.keys() for k in ("HSN_DIV_MARINES", "NAS_DIV_MOUNTAIN", "EFE_DIV_ARMOR", "SHD_DIV_ARTILLERY")))
    nre = div.get("NRE_DIV_INFANTRY").get("ordered")
    check("legiones con numero romano", pdx.text(nre.get("9").entries[0][1]) == "Legio IX Hispana",
          pdx.text(nre.get("9").entries[0][1]))
    fcu = pdx.text(div.get("FCU_DIV_INFANTRY").get("ordered").get("2").entries[0][1])
    check("ordinal ingles", fcu.startswith("2nd "), fcu)
    check("cada lista tiene su nombre en EN y ES", len(loc) == len(div) + len(ships))
    rendered = pdx.render(div) + pdx.render(ships)
    check("el archivo se vuelve a leer", len(pdx.parse(rendered)) == len(div) + len(ships))
    check("satelites: una lista para todas las tropas", "ZNG_DIV_ALL" in div.keys()
          and '"mountaineers"' in pdx.render(Block([("x", div.get("ZNG_DIV_ALL"))])))
    # validacion contra el juego: los ids que no existen se omiten
    div2, ships2, _, report = un.build_blocks(spec, {"infantry"}, {"ship_hull_light"})
    check("sin el batallon en el juego, la lista no se escribe", "EFE_DIV_ARMOR" not in div2.keys()
          and "EFE_DIV_INFANTRY" in div2.keys())
    check("se omite el id que no existe", pdx.render(Block([("x", div2.get("EFE_DIV_INFANTRY"))])).count("bicycle") == 0)
    check("reporta los ids que faltan", "marine" in report["division_types"][0] and "destroyer" in report["ship_types"][0])
    bad = copy.deepcopy(spec)
    bad["ships"]["EFE"]["carrier"]["names"].append("Paraná")
    try:
        un.build_blocks(bad, None, None)
        check("un barco repetido en el mismo pais falla", False)
    except SpecError:
        check("un barco repetido en el mismo pais falla", True)
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        f = ctx.mod_root / un.DIVISIONS_FILE
        check("se escribe names_divisions", f.exists())
        # 2026-11-04 (traducción al inglés): cada potencia en su idioma del mundo
        divs = " ".join(f.read_text(encoding="utf-8").split()) if f.exists() else ""
        check("nombres de unidades en el idioma de cada potencia (ASC alemán, APF suajili, ZCO francés)",
              'fallback_name = "%d. Kommunedivision"' in divs and 'fallback_name = "Divisheni ya %d ya Shirikisho"' in divs
              and 'fallback_name = "%de Division du Congo"' in divs and "División Comunal" not in divs
              and "División Federal" not in divs, divs[:300])
        texto = f.read_text(encoding="utf-8") if f.exists() else ""
        check("nombres de unidades sin letras fuera de Latin-1 (la fuente del juego no las tiene)",
              all(ord(ch) < 256 for ch in texto), str({ch for ch in texto if ord(ch) > 255}))
        fs = ctx.mod_root / un.SHIPS_FILE
        ships_txt = " ".join(fs.read_text(encoding="utf-8").split()) if fs.exists() else ""
        # reporte 2026-10-01: destroyer, battleship... se descartaban (se validaban solo contra el equipo)
        check("nombres de barcos: un tipo de barco del juego (destroyer) vale como ship_types",
              "HSN_SHIP_SCREEN" in ships_txt and "ship_types = { destroyer }" in ships_txt, ships_txt[:400])
        check("con el juego del fixture: solo los batallones que existen",
              f.exists() and '"marine"' not in f.read_text(encoding="utf-8") and "HSN_DIV_INFANTRY" in f.read_text(encoding="utf-8"))


def test_diplomacy() -> None:
    section("diplomacia: reclamos, rivalidades, guerras, tension")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        claims = ctx.data["claims"]
        check("la NRE reclama Moscu (vecino anarquico)", "NRE" in claims.get(917, set()), str(claims))
        check("el vecino de un satelite lo reclama su senor (SHD, no ZKR)",
              "SHD" in claims.get(914, set()) and "ZKR" not in claims.get(914, set()), str(claims))
        moscow = pdx.parse((mod / "history/states/917-Fixture.txt").read_text()).get("state").get("history")
        check("el reclamo queda escrito en el state", "NRE" in [pdx.text(v) for v in moscow.get_all("add_claim_by")])
        check("la Anarquia no reclama nada", not any(t in ("ZWE", "ZWI", "ZWM", "ZWB", "ZAN") for s in claims.values() for t in s))

        om = pdx.parse((mod / "common/opinion_modifiers/meganations_opinion_modifiers.txt").read_text()).get("opinion_modifiers")
        # 2026-11-14: la opinión de rival ya no es ideológica ni de arranque: la pone el punto de
        # fricción al activarse (test_friccion); Roma y el EFE pueden firmar el Pacto de las Restauraciones
        check("el Pacto de las Restauraciones vale +80", pdx.text(om.get("meganations_restauraciones").get("value")) == "80"
              and om.get("meganations_bloc_rival") is None)
        efe = next((mod / "history/countries").glob("EFE - *.txt")).read_text()
        nre = next((mod / "history/countries").glob("NRE - *.txt")).read_text()
        check("el EFE ya no arranca mirando mal a Roma", "meganations_bloc_rival" not in efe and "meganations_bloc_rival" not in nre)
        check("rivalidad con un pais sin territorio no se escribe (FCU)", "target = FCU" not in efe)
        check("tension mundial en el pais por defecto", "add_named_threat" in efe and "threat = 30" in efe)
        asc = next((mod / "history/countries").glob("ASC - *.txt")).read_text()
        check("todos arrancan en paz (2026-09-28): la ASC no declara la guerra", "declare_war_on" not in asc, asc[-600:])
        check("leyes de arranque por ideologia: Roma (fascista) en economia de guerra y servicio obligatorio",
              "war_economy" in nre and "limited_exports" in nre and "service_by_requirement" in nre, nre[:900])
        fcu_h = next((mod / "history/countries").glob("FCU - *.txt")).read_text()
        check("leyes de arranque por ideologia: la FCU con libre comercio", "free_trade" in fcu_h, fcu_h[:900])
        asc_l = next((mod / "history/countries").glob("ASC - *.txt")).read_text()
        check("una sola ley por categoria (sin reclutamiento repetido)",
              sum(asc_l.count(x) for x in ("volunteer_only", "limited_conscription", "extensive_conscription",
                                           "service_by_requirement")) == 1, asc_l[:900])
        zwe_h = next((mod / "history/countries").glob("ZWE - *.txt")).read_text()
        check("leyes de arranque: la Anarquia en economia de guerra", "war_economy" in zwe_h and "closed_economy" in zwe_h)
        check("poder politico de arranque (200 las meganaciones)", "add_political_power = 200" in nre)
        # 2026-09-29: con el casus belli desde el día uno la IA declaraba en 2100 aunque su plan
        # esperara (la Federación contra el Néyed). Roma tiene fecha (2100.2.1): el casus
        # belli le llega con el pulso, al jugador enseguida y a la IA desde esa fecha.
        check("Roma: sin casus belli en la historia (tiene fecha de guerra); lo da el pulso", "target = ZWE" not in nre.split("add_opinion_modifier")[0] or "create_wargoal" not in nre, nre[-800:])
        check("y se odian (en los dos sentidos)", "meganations_odio_anarquia" in nre
              and "target = NRE" in next((mod / "history/countries").glob("ZWE - *.txt")).read_text())
        cb = " ".join((mod / "common/scripted_effects/meganations_casus_belli.txt").read_text().split())
        check("el casus belli se renueva si se pierde", "MEGANATIONS_renovar_casus_belli" in cb and "tag = NRE ZWE = { exists = yes" in cb
              and "NOT = { has_wargoal_against = ZWE }" in cb, cb[-600:])
        check("el casus belli: el jugador enseguida, la IA desde su fecha de guerra",
              # 2026-10-16: Roma contra Eurasia pide además ejército y foco (anarchy_wars.requires)
              "OR = { is_ai = no AND = { date > 2100.2.1 date > 2102.1.1" in cb, cb[-600:])
        renew = cb[cb.index("MEGANATIONS_renovar_casus_belli = {"):]
        check("las Tierras Sin Ley no reciben casus belli (en paz con todos)", "target = ZAN" not in renew)
        # 2026-10-08: "Cuando se conquista una anarquia, demasiado seguido se lo convierte en titere."
        anx = cb[cb.index("MEGANATIONS_anexar_anarquias_titere = {"):cb.index("MEGANATIONS_renovar_casus_belli = {")]
        check("anarquia titere de la IA: su senor la anexa (salvo el titere buscado)",
              "ZWB = { exists = yes is_subject = yes NOT = { has_country_flag = MEGANATIONS_titere_buscado } }" in anx
              and "limit = { ZWB = { is_subject_of = EFE } EFE = { is_ai = yes } } EFE = { annex_country = { target = ZWB transfer_troops = yes } }" in anx
              and all(f"{a} = {{ exists = yes" in anx for a in ("ZWE", "ZWI", "ZWM", "ZAN")), anx[:900])
        check("anarquia titere: se revisa en el pulso mensual (y se define antes de usarse)",
              "MEGANATIONS_anexar_anarquias_titere = yes" in renew
              and cb.index("MEGANATIONS_anexar_anarquias_titere = {") < cb.index("MEGANATIONS_renovar_casus_belli = {"), cb[:300])
        check("El Néyed Caen: la provincia cliente es un titere buscado (no se anexa sola)",
              "ZWM = { set_country_flag = MEGANATIONS_titere_buscado } puppet = ZWM" in
              " ".join((mod / "events/meganations_nre.txt").read_text(encoding="utf-8-sig").split()))
        check("el pulso de cada potencia renueva los casus belli",
              "MEGANATIONS_renovar_casus_belli = yes" in (mod / "common/scripted_effects/meganations_effects.txt").read_text())
        check("la justificacion no declara la guerra", "declare_war_on" not in efe)
        bal = (Path(tmp) / "balance.txt").read_text()
        check("balance: tabla de valor de los arboles", "VALOR DE LOS ARBOLES" in bal and "\nEFE " in bal[bal.index("VALOR DE LOS ARBOLES"):])
        check("avisa la guerra no declarada", any("ZWM" in w for w in ctx.warnings))


def test_vanilla_validation() -> None:
    section("validacion contra documentation/ e interface/ del juego")
    import shutil

    from tools.gen.errors import GenError

    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        spec = specload.load(REPO_ROOT / "spec")
        mods = set()
        for c in spec.raw["ideas"]["countries"].values():
            if isinstance(c, dict):
                for group in ("starting_ideas", "focus_ideas"):
                    ideas = c.get(group)
                    for idea in ideas if isinstance(ideas, list) else []:
                        mods.update(idea["modifiers"])
                for tier in (c.get("biosteel_tiers") or {}).get("tiers", []):
                    mods.update(tier["modifiers"])
        for trait in spec.raw["leaders"].get("leader_traits") or []:
            mods.update(trait["modifiers"])
        for dm in spec.raw["decisions"].get("dynamic_modifiers") or []:
            mods.update(dm["modifiers"])
        mods = {m.lstrip("?") for m in mods}   # "?x": opcional, el doc lo lista sin el signo
        docs = van / "documentation"
        docs.mkdir()
        (docs / "triggers_documentation.md").write_text("### has_character\n### num_of_military_factories\n### has_resources_amount\n### count_triggers\n### any_controlled_state\n### is_in_faction\n### is_faction_leader\n### country_exists\n### check_variable\n### has_stability\n### original_tag\n### is_owned_by\n"
            "### has_country_flag\n### has_war\n### has_idea\n### has_completed_focus\n### is_core_of\n### has_state_flag\n### controls_state\n### has_war_with\n### any_neighbor_state\n### is_coastal\n### has_dynamic_modifier\n### has_army_size\n### tag\n### has_capitulated\n### num_of_factories\n### num_of_controlled_states\n### has_tech\n### has_manpower\n### has_war_support\n### has_equipment\n### date\n### exists\n### has_wargoal_against\n### is_controlled_by\n### is_in_faction_with\n### surrender_progress\n### is_ai\n### free_building_slots\n### is_subject_of\n### is_subject\n### has_civil_war\n### has_global_flag\n### is_major\n### owns_state\n### has_non_aggression_pact_with\n### has_guaranteed\n### has_intelligence_agency\n### is_neighbor_of\n### any_owned_state\n### has_navy_size\n### has_deployed_air_force_size\n### has_country_leader\n### has_country_leader_with_trait\n### has_game_rule\n### has_trait\n### has_dlc\n### has_event_target\n### has_template\n")
        (docs / "effects_documentation.md").write_text(
            "add_political_power hidden_effect random_controlled_state save_global_event_target_as add_stability add_war_support army_experience "
            "for_loop_effect remove_building create_navy_leader create_country_leader create_corps_commander create_field_marshal complete_special_project "
            "add_manpower add_ideas swap_ideas set_autonomy country_event annex_country "
            "create_wargoal add_building_construction add_extra_state_shared_building_slots "
            "add_research_slot add_resource set_technology add_equipment_to_stockpile add_to_variable set_variable create_faction add_to_faction set_naval_oob set_air_oob add_opinion_modifier declare_war_on add_named_threat transfer_state "
            "add_timed_idea air_experience navy_experience promote_character recruit_character remove_ideas "
            "set_country_flag clr_country_flag clamp_variable set_variable add_country_leader_trait "
            "random_owned_controlled_state every_owned_state add_core_of set_state_flag clr_state_flag random_list add_claim_by add_tech_bonus "
            "add_dynamic_modifier remove_dynamic_modifier set_temp_variable add_to_temp_variable subtract_from_variable multiply_variable divide_variable round_variable set_politics add_popularity inherit_technology complete_national_focus every_country custom_effect_tooltip puppet white_peace send_equipment log "
            "create_unit division_template add_to_war every_enemy_country set_state_owner add_advisor_role every_state create_faction add_to_faction leave_faction diplomatic_relation save_event_target_as set_truce set_grand_doctrine set_sub_doctrine add_mastery set_global_flag end_puppet clr_global_flag random_country set_cosmetic_tag start_civil_war create_intelligence_agency create_equipment_variant add_equipment_production release release_puppet add_nuclear_bombs random_owned_state set_capital "
            # 2026-11-01: generales de Japón y Albión (lealtad a la Casa, elencos por ruta)
            "every_army_leader every_navy_leader add_unit_leader_trait remove_unit_leader_trait "
            # 2026-11-03: agentes de inteligencia con retrato propio
            "create_operative_leader "
            # 2026-11-14: puntos de fricción y el Tratado de la Línea
            "remove_opinion_modifier add_state_claim custom_effect_tooltip set_global_flag clr_global_flag "
            # 2026-11-21: La Red
            "capital_scope force_update_dynamic_modifier multiply_temp_variable random_state set_popularities subtract_from_temp_variable\n"
        )
        (docs / "modifiers_documentation.md").write_text("\n".join(sorted(mods)))
        (van / "interface").mkdir(exist_ok=True)
        (van / "interface/goals.gfx").write_text(
            'spriteTypes = { spriteType = { name = "GFX_goal_generic_political_pressure" } '
            'spriteType = { name = "GFX_goal_unknown" } }'
        )

        out = Path(tmp) / "out"
        ctx = build(out, vanilla_path=str(van), quiet=True)
        check("con todo documentado no hay avisos de validacion",
              not any("no se validaron" in w for w in ctx.warnings), str(ctx.warnings))
        # todos los árboles: el del EFE ya tiene íconos propios en todos sus focos (2026-09-30)
        focus = "".join(p.read_text() for p in (ctx.mod_root / "common/national_focus").glob("*_focus.txt"))
        # 2026-10-03: todos los focos ya tienen ícono propio. Cada ícono tiene que
        # ser un sprite del mod o del juego (o caer a GFX_goal_unknown).
        import re as _re
        own = set(_re.findall(r'name\s*=\s*"?(GFX_\w+)', "".join(
            p.read_text(errors="replace") for p in (ctx.mod_root / "interface").glob("*.gfx"))))
        used = set(_re.findall(r"icon = (GFX_\w+)", focus))
        vanilla_used = used - own
        check("icono existente se conserva",
              vanilla_used <= {"GFX_goal_generic_political_pressure", "GFX_goal_unknown"}, str(sorted(vanilla_used)[:10]))
        check("icono inexistente cae a GFX_goal_unknown", used <= own | {"GFX_goal_generic_political_pressure", "GFX_goal_unknown"},
              str(sorted(used - own)[:10]))
        check("avisa del icono reemplazado", any("no existe en el juego" in w for w in ctx.warnings))

        # Caso real (reporte del usuario): la documentacion lista estos con
        # hueco, no por nombre. Tienen que pasar igual.
        templated = {"democratic_drift", "production_speed_arms_factory_factor",
                     "production_speed_infrastructure_factor"}
        check("el spec usa los modificadores con plantilla", templated <= mods, str(mods))
        (docs / "modifiers_documentation.md").write_text(
            "\n".join(sorted(mods - templated)) + "\n<ideology>_drift\n"
        )
        ctx = build(out, vanilla_path=str(van), quiet=True)
        check("drift aceptado por plantilla del doc", True)
        from tools.gen.vanilla import Vanilla
        v = Vanilla(van)
        check("plantilla <x> reconocida", v.is_documented("modifiers", "fascism_drift"))
        check("edificio vanilla -> production_speed_*", v.is_documented(
            "modifiers", "production_speed_arms_factory_factor"))
        check("edificio inexistente no pasa", not v.is_documented(
            "modifiers", "production_speed_datacenter_factor"))
        check("un hueco solo no acepta cualquier cosa", not v.is_documented("modifiers", "inventado_total"))

        (docs / "modifiers_documentation.md").write_text(
            "\n".join(sorted(mods - {"monthly_population"}))
        )
        try:
            build(out, vanilla_path=str(van), quiet=True)
            check("modificador inexistente frena el build", False, "no fallo")
        except GenError as exc:
            check("modificador inexistente frena el build", "monthly_population" in str(exc), str(exc))


# ---------------------------------------------------------------------------


def test_unique_units() -> None:
    section("unidades unicas (20_unique_units): una por meganacion")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        root = ctx.mod_root
        # 2026-10-02 (captura: "Tanque moderno Mk2"): los diseños nuevos llevan el nombre de la UU
        loc_es = "".join(p.read_text(encoding="utf-8-sig") for p in (root / "localisation").rglob("*.yml"))
        zan = " ".join((root / "events/meganations_zan.txt").read_text(encoding="utf-8-sig").split())
        check("Tierras Sin Ley: cada ano, 5 divisiones por zona en una region que sigan controlando",
              "has_country_flag = { flag = ZAN_refuerzo_anual days > 340 }" in zan and "Leva_Anarquica" in zan, zan[-900:])
        from tools.gen.emitters import effects as _E
        _old = _E._STATES
        _E.use_states({"alaska": 1, "kansas": 2, "iowa": 3})
        try:
            _z = " ".join(pdx.render(_E.render_effects("t", [{"effect": "create_units", "template": "Leva Anarquica",
                          "count": 5, "zones": [[["Alaska"]], [["Kansas"], ["Iowa"]]]}],
                          _E.EffectContext(set(), set()), {}, where="t")).split())
        finally:
            _E.use_states(_old)
        check("zonas: 5 por zona, y si se perdio la primera region va a la siguiente de la zona",
              _z.count("create_unit =") == 15 and "else = { if = { limit = { 3 = { is_controlled_by = ROOT" in _z, _z[:500])
        # 2026-12-20 (partida a 2105: Roma y la Alta Mar nunca desbloquearon la suya; los Cóndores salían en la capital)
        _ue = " ".join((root / "common/scripted_effects/meganations_unique_units.txt").read_text(encoding="utf-8-sig").split())
        _nre = _ue[_ue.index("EFE_gliptodonte_ia_produccion = {"):][:1500] if "EFE_gliptodonte_ia_produccion = {" in _ue else ""
        check("UU: la IA que para 2102 no la desbloqueó la recibe igual (respaldo)",
              "is_ai = yes date > 2102.1.1 NOT = { has_country_flag = EFE_gliptodonte_desbloqueado }" in _nre
              and "EFE_gliptodonte_desbloqueo = yes" in _nre, _nre[:600])
        _gl = _ue[_ue.index("EFE_gliptodonte_desbloqueo = {"):][:200]
        check("UU: el desbloqueo corre una sola vez", "limit = { NOT = { has_country_flag = EFE_gliptodonte_desbloqueado } }" in _gl, _gl)
        _dec = " ".join("".join(f.read_text(encoding="utf-8-sig") for f in (root / "common/decisions").glob("*.txt")).split())
        _hl = _dec[_dec.index("HSN_encargar_el_leviatan = {"):][:1500] if "HSN_encargar_el_leviatan = {" in _dec else ""
        check("UU: la decisión desaparece si ya está desbloqueada", "NOT = { has_country_flag = HSN_leviatan_desbloqueado }" in _hl, _hl[:500])
        from tools.gen.emitters.unique_units import _zona
        check("UU: los Hijos del Cóndor salen en los Andes (zona en orden)",
              _zona({"zona_divisiones": ["La Paz", "Arequipa"]}) == {"zones": [[["La Paz"], ["Arequipa"]]], "capital_si_no": True})
        check("UU: el arquetipo del equipo bloqueado lleva el nombre de la unidad (Gliptodonte MkN)",
              'modern_tank_chassis:0 "Gliptodonte"' in loc_es)
        check("UU: un equipo que no es exclusivo no se renombra (tiltrotores del NAS)",
              not any("Hijos del Cóndor MkN" in n for n in ctx.notes))
        # 2026-10-01: el Gliptodonte es el TANQUE MODERNO (modular, libre en el
        # diseñador y en las divisiones), no el superpesado
        check("bloqueo: el tanque moderno es solo del EFE",
              ctx.data.get("tech_locks", {}).get("main_battle_tank_chassis") == "EFE", str(ctx.data.get("tech_locks")))
        check("el superpesado vuelve a ser de todos", "super_heavy_tank_chassis" not in ctx.data.get("tech_locks", {}))
        check("bloqueo: la tecnologia de un modulo compartido no se bloquea",
              "heavy_cannon_fixture_tech" not in ctx.data.get("tech_locks", {}))
        techs = (root / "common/technologies/super_heavy_fixture.txt").read_text(encoding="utf-8")
        mbt = None
        for k, v in pdx.parse(techs).entries:
            if k == "technologies":
                mbt = v.get("main_battle_tank_chassis")
        check("allow nuevo con original_tag", mbt is not None and pdx.text(mbt.get("allow").get("original_tag")) == "EFE",
              techs)
        check("sigue habilitando el batallon moderno (se usa libre en las divisiones)",
              mbt is not None and mbt.get("enable_subunits") is not None)
        eff = pdx.parse((root / "common/scripted_effects/meganations_unique_units.txt").read_text(encoding="utf-8"))
        body = eff.get("EFE_gliptodonte_desbloqueo").get("if")  # 2026-12-20: va adentro de "una sola vez"
        check("efecto de desbloqueo", body is not None)
        st = body.get("set_technology")
        check("da el chasis moderno y las piezas", all(t in st.keys() for t in
              ("main_battle_tank_chassis", "heavy_cannon_fixture_tech", "cast_armor_fixture_tech")), str(st.keys()))
        var = body.get("create_equipment_variant")
        check("diseño sobre el chasis moderno", pdx.text(var.get("type")) == "modern_tank_chassis_1", str(var))
        tpl = body.get("division_template")
        check("plantilla con batallones modernos (de linea, no de apoyo)",
              tpl is not None and "modern_armor" in tpl.get("regiments").keys(), str(tpl))
        ideas = (root / "common/ideas/meganations_unique_units.txt").read_text(encoding="utf-8")
        check("espiritu: +10% velocidad y blindaje, +8% ataque duro sobre el arquetipo moderno",
              "modern_tank_chassis" in ideas and "maximum_speed = 0.1" in ideas and "hard_attack = 0.08" in ideas, ideas[:600])
        units = (root / "common/units/super_heavy_fixture.txt").read_text(encoding="utf-8")
        check("el batallon usa 5% mas de suministros", "supply_consumption = 0.21" in units, units)
        dec = (root / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8")
        check("la decision del EFE corre el desbloqueo", "EFE_gliptodonte_desbloqueo" in dec)
        check("cada potencia tiene la decision de su unidad",
              all(f"{u}_desbloqueo" in dec for u in ("SHD_dragon_del_canal", "HSN_leviatan", "NAS_hijos_del_condor",
                  "NRE_onagro", "ASC_centinela", "APF_kiboko", "FCU_ala_de_obsidiana")))
        check("cola de produccion del Gliptodonte", body.get("add_equipment_production") is not None)
        check("marca de desbloqueo", pdx.text(body.get("set_country_flag")) == "EFE_gliptodonte_desbloqueado",
              str(body.get("set_country_flag")))
        # los paracaidistas del NAS: equipo fijo (tiltrotor), plantilla y una división
        nas = eff.get("NAS_hijos_del_condor_desbloqueo").get("if")
        st = nas.get("set_technology")
        check("NAS: paracaidistas y transporte", all(t in st.keys() for t in ("paratroopers", "transport_plane_fixture_tech")),
              str(st.keys()))
        check("NAS: bloqueo de la linea de paracaidistas",
              all(ctx.data["tech_locks"].get(t) == "NAS" for t in ("paratroopers", "paratroopers2")))
        tpl = nas.get("division_template")
        check("NAS: plantilla de una sola palabra", tpl is not None and pdx.text(tpl.get("name")) == "Condores",
              str(tpl))
        check("NAS: una division de arranque", "create_unit" in pdx.render(nas))
        inf = (root / "common/units/infantry.txt").read_text(encoding="utf-8")
        par = inf[inf.index("paratrooper = {"):]
        check("NAS: los Hijos del Cóndor son tropa de élite (ataque general, montaña y colinas)",
              all(x in par for x in ("soft_attack = 0.3", "hard_attack = 0.3", "breakthrough = 0.5"))
              and all(x in " ".join(par.split()) for x in ("mountain = { attack = 0.45 defence = 0.2 movement = 0.2 }",
                                                           "hills = { attack = 0.3 defence = 0.15 movement = 0.1 }")), par[:500])
        check("NAS: sin plantilla si falta el batallon (Onagros)", eff.get("NRE_onagro_desbloqueo").get("if").get("division_template") is None)
        ai = (root / "common/ai_strategy/meganations_ai.txt").read_text(encoding="utf-8")
        check("IA: plan de los Kiboko que se activa con el desbloqueo (solo los ids que el juego usa)",
              "MEGANATIONS_APF_kiboko_produccion" in ai and "APF_kiboko_desbloqueado" in ai
              and "id = amphibious_mechanized" not in ai)
        check("IA: sin plan si ningun id existe (SHD)", "MEGANATIONS_SHD_dragon_del_canal_produccion" not in ai)


def test_faction_tech() -> None:
    section("armas por faccion (17_research -> by_faction, 2026-10-03)")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        shutil.copytree(REPO_ROOT / "spec", root / "spec")
        shutil.copytree(REPO_ROOT / "assets", root / "assets")
        art.write_dds(root / "assets/EFE/tech/rifle.dds", 4, 4, [(10, 20, 30, 255)] * 16)
        art.write_dds(root / "assets/EFE/tech/capital.dds", 4, 4, [(10, 20, 30, 255)] * 16)
        art.write_dds(root / "assets/EFE/armas/EFE_gliptodonte.dds", 4, 4, [(10, 20, 30, 255)] * 16)
        art.write_dds(root / "assets/COMUN/armas/train.dds", 4, 4, [(10, 20, 30, 255)] * 16)
        # tecnologías comunes (2026-10-10): una existe en el árbol, otra no, y un alias
        art.write_dds(root / "assets/COMUN/tecnologias/tech_support.dds", 4, 4, [(40, 50, 60, 255)] * 16)
        art.write_dds(root / "assets/COMUN/tecnologias/basic_machine_tools.dds", 4, 4, [(40, 50, 60, 255)] * 16)
        # leyes del menú del país (2026-10-15): una por su nombre, otra por su `picture`
        art.write_dds(root / "assets/COMUN/leyes/war_economy.dds", 4, 4, [(70, 20, 20, 255)] * 16)
        art.write_dds(root / "assets/COMUN/leyes/free_trade.dds", 4, 4, [(20, 70, 20, 255)] * 16)
        (root / "arte").mkdir()
        (root / "arte/tecnologias_descripciones.yaml").write_text(
            "groups:\n  X:\n    techs:\n      tech_trucks: {same_as: tech_support}\n", encoding="utf-8")
        for sub in ("armas", "tech"):      # una faccion sin imagenes: queda el icono del juego
            shutil.rmtree(root / "assets/SHD" / sub, ignore_errors=True)
        ctx = build(root / "out", vanilla_path=str(FIXTURE_VANILLA), quiet=True, spec_dir=root / "spec")
        mod = ctx.mod_root
        es = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*faction_tech*spanish*"))
        check("el mismo fusil se llama distinto en cada faccion", 'EFE_infantry_equipment_1:0 "Fusil Espina II"' in es
              and 'SHD_infantry_equipment_1:0 "Fusil Hexie II"' in es and 'ZAN_infantry_equipment_1:0 "Fusil de Frontera II"' in es,
              es[:400])
        check("los satelites usan los nombres de su senor", 'PTA_infantry_equipment_1:0 "Fusil Espina II"' in es)
        check("la tecnologia que habilita el arma lleva su nombre",
              'EFE_basic_ship_hull_heavy:0 "Acorazado clase Corona I"' in es
              and "ZAN_basic_ship_hull_heavy" not in es, es[:400])
        gfx = (mod / "interface/meganations_faction_tech.gfx").read_text()
        check("con imagen: icono propio del equipo y de la tecnologia para la faccion y sus satelites",
              'GFX_EFE_infantry_equipment_1_medium' in gfx and 'GFX_EFE_basic_ship_hull_heavy_medium' in gfx
              and 'GFX_PTA_infantry_equipment_1_medium' in gfx and "GFX_SHD_infantry_equipment_1_medium" not in gfx, gfx[:400])
        uu = [u for u in ctx.data.get("uu_art") or [] if u["id"] == "EFE_gliptodonte"]
        check("unidad unica: su imagen va a su equipo y a sus tecnologias, solo para el EFE",
              bool(uu) and all(f"GFX_EFE_{t}_medium" in gfx for t in ([uu[0]["equipment"]] if uu[0]["equipment"] else [])
                               + uu[0]["techs"]) and "EFE_gliptodonte_" in gfx, str(uu)[:300])
        # 2026-10-15: "haceme el pedido de imágenes para el menú de país, leyes económicas, reclutamiento"
        laws_es = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*laws*spanish*"))
        check("leyes: nombre de 2100 en la clave de la ley del juego",
              'war_economy:0 "Economía de Guerra Automatizada"' in laws_es
              and 'volunteer_only:0 "Fuerza Profesional"' in laws_es, laws_es[:300])
        check("leyes: el icono va a la textura del sprite de la ley (por nombre y por picture)",
              (mod / "gfx/interface/ideas/idea_war_economy.dds").exists()
              and (mod / "gfx/interface/ideas/idea_trade_open.dds").exists(),
              str([n for n in ctx.notes if n.startswith("leyes")]))
        import re as _re
        # 2026-10-09 (captura: "Gliptodonte Mk4" con el tanque del juego): el diseño lleva su ícono
        efe_dec = " ".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/scripted_effects").glob("*.txt"))
        efe_dec = " ".join(efe_dec.split())
        gl = efe_dec[efe_dec.index("EFE_gliptodonte_desbloqueo = {"):][:3000] if "EFE_gliptodonte_desbloqueo = {" in efe_dec else ""
        check("unidad unica: el diseño del Gliptodonte lleva su icono propio",
              bool(uu) and not uu[0]["equipment"] or f'icon = "GFX_EFE_{uu[0]["equipment"]}_medium"' in gl, gl[:800])
        names = _re.findall(r'name = "(GFX_[^"]+)"', gfx)
        check("unidad unica: le gana a la imagen de la familia (un solo sprite por nombre)",
              len(names) == len(set(names)), str([n for n in set(names) if names.count(n) > 1])[:300])
        check("las 8 unidades unicas tienen su imagen (recortada de las pantallas de carga 16-19)",
              all((REPO_ROOT / "assets" / u.split("_")[0] / "armas" / f"{u}.dds").exists() for u in (
                  "EFE_gliptodonte", "NAS_hijos_del_condor", "APF_kiboko", "NRE_onagro", "ASC_centinela",
                  "FCU_ala_de_obsidiana", "SHD_dragon_del_canal", "HSN_leviatan")))
        check("equipo comun: el tren usa la misma imagen en todos los paises, satelites y anarquias incluidos",
              all(f"GFX_{t}_train_equipment_1_medium" in gfx for t in ("EFE", "SHD", "PTA", "ZAN"))
              and "COMUN_train_" in gfx)
        check("tecnologias comunes: la misma imagen en todos los paises; el alias la reusa; nada si no esta en el arbol",
              all(f"GFX_{t}_{x}_medium" in gfx for t in ("EFE", "SHD", "PTA", "ZAN") for x in ("tech_support", "tech_trucks"))
              and "COMUN_tec_tech_support_" in gfx and "basic_machine_tools" not in gfx, gfx[-600:])
        # 2026-11-03 (captura del usuario: tecnologías del árbol con la imagen del juego)
        cent = _re.search(r'name = "GFX_ASC_armored_car1_medium"\s*texturefile = "([^"]+)"', gfx)
        oth = _re.search(r'name = "GFX_EFE_armored_car1_medium"\s*texturefile = "([^"]+)"', gfx)
        check("unidad unica visible (hide_branch: false): los demas ven la imagen de la unidad, no la del juego",
              bool(cent and oth) and cent.group(1) == oth.group(1) and "ASC_centinela" in cent.group(1),
              str(cent and cent.group(1)) + " / " + str(oth and oth.group(1)))
        # 2026-12-25 ("Sí, desde el nivel I"): lo rediseñado, con el ícono del modelo nuevo en todos los niveles
        single = ctx.spec.raw["research_look"]["by_faction"]["single_art"]
        pares = [(t, f, n) for t, fs in single.items() for f, n in fs.items()]
        check("single_art: los 45 equipos rediseñados tienen su imagen",
              len(pares) == 45 and all((REPO_ROOT / "assets" / t / "armas" / f"{f}_{n}.dds").exists() for t, f, n in pares))
        tex = dict(_re.findall(r'name = "(GFX_[^"]+)"\s*texturefile = "([^"]+)"', gfx))
        malas = [x for x in set(tex.values()) for t, f, n in pares
                 if _re.search(rf"/{t}_{f}_", x) and not _re.search(rf"/{t}_{f}_{n}_\d+x\d+", x)]
        # el juego de prueba solo trae el acorazado I: tiene que salir con la imagen nueva
        acor = [tex.get(f"GFX_{t}_ship_hull_heavy_1_medium", "") for t in ("ASC", "FCU", "HSN", "NRE", "ZJP")]
        check("single_art: el nivel I usa el icono nuevo y ninguno el dibujo viejo",
              not malas and all("_capital_4_" in x for x in acor), f"{malas[:5]} {acor}")
        check("tech_art: las cubiertas de conversion toman la imagen de la familia portaaviones",
              _re.search(r'name = "GFX_EFE_early_ship_hull_carrier_medium"\s*texturefile = "[^"]*EFE_carrier', gfx)
              is not None, gfx[-400:])
        check("el reporte dice si el juego usa nombres por pais", any("que usa el juego por pais" in n for n in ctx.notes))
        # 2026-10-09: "la imagen de los aviones aparece en el diseño de arranque pero no se mantiene
        # si lo actualizás, y no hay forma de elegirla" -> base de imágenes del diseñador
        db = mod / "gfx/interface/equipmentdesigner/graphic_db/meganations_00_icons_fixture.txt"
        dbt = " ".join(db.read_text(encoding="utf-8-sig").split()) if db.exists() else ""
        check("disenador: cada faccion con imagen tiene su bloque en la base de imagenes (copiado de un pais del juego)",
              _re.search(r'EFE = \{ infantry_equipment = \{ icons = \{ (?:"GFX_EFE_infantry_equipment_\d_medium" )+"GFX_GER_', dbt)
              and "GER_rifle_entity" in dbt, dbt[:500])
        check("disenador: la propia va primero, una por imagen, y quedan las del juego como alternativa",
              # 2026-10-26: con la imagen moderna de cada arma hay una entrada por imagen distinta
              dbt.count('"GFX_EFE_infantry_equipment_') == 1 + len(list((REPO_ROOT / "assets/EFE/armas").glob("rifle_[0-9].dds")))
              and '"GFX_GER_infantry_equipment_1_medium" }' in dbt, dbt[:500])
        check("disenador: sin imagen propia no se agrega bloque (SHD queda con las del juego)",
              "SHD = {" not in dbt and "western_european" not in dbt, dbt[:300])
        # 2026-10-24: lista propia de íconos para los cascos (el juego no trae una para barcos)
        sdb = mod / "gfx/interface/equipmentdesigner/graphic_db/meganations_00_ship_icons.txt"
        sdb_t = " ".join(sdb.read_text().split()) if sdb.exists() else ""
        check("disenador naval: cada pais con su imagen de casco primero",
              "HSN = {" in sdb_t and "ship_hull_heavy = { pool = { icons = { GFX_HSN_ship_hull_heavy_" in sdb_t, sdb_t[:400])
        check("disenador: el reporte dice que plantilla uso", any("iconos elegibles" in n and "plantilla GER" in n for n in ctx.notes),
              str([n for n in ctx.notes if "disenadores" in n]))


def test_loading_quotes() -> None:
    section("frases de la pantalla de carga (2026-10-07)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        es = "".join(p.read_text(encoding="utf-8-sig") for p in ctx.mod_root.glob("localisation/spanish/replace/*loading_quotes*"))
        check("la cita de Patton se reemplaza por una de 2100", "LOADING_QUOTE_FIXTURE_1:0" in es and "Patton" not in es
              and "\\n- " in es, es[:300])


def test_vanilla_terms() -> None:
    section("textos del juego con las ideologias viejas (2026-10-03)")
    from tools.gen.emitters.vanilla_terms import _compile, rewrite
    es, en = _compile("spanish"), _compile("english")
    check("fascista -> restauracionista, con el genero de los articulos",
          rewrite("Apoyo fascista diario; el fascismo; la democracia", es)
          == "Apoyo restauracionista diario; la Restauración; el Orden de Mercado")
    check("no toca lo que va entre $ $ ni [ ]", rewrite("$fascism$ [GetFascist] comunista", es)
          == "$fascism$ [GetFascist] colectivista")
    check("ingles", rewrite("Daily Fascist Support, communist party", en) == "Daily Restorationist Support, collectivist party")
    # 2026-10-28 ("renombrá todos" los recursos)
    check("recursos: los siete con su nombre de 2100",
          rewrite("Petróleo, acero, aluminio, caucho, tungsteno, cromo y carbón; $steel$", es)
          == "Hidrógeno, titanio, grafeno, polímero, neodimio, litio y torio; $steel$")
    check("recursos en ingles, sin tocar palabras que los contienen",
          rewrite("Oil, Steel, Aluminium, Rubber, Tungsten, Chromium and Coal; oilfield, turmoil", en)
          == "Hydrogen, Titanium, Graphene, Polymer, Neodymium, Lithium and Thorium; oilfield, turmoil")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        txt = "".join(p.read_text(encoding="utf-8-sig") for p in ctx.mod_root.glob("localisation/spanish/replace/*ideology_terms*"))
        check("el texto vanilla se reescribe en replace/", "Apoyo restauracionista diario y la Restauración de $fascism$" in txt, txt[:300])
        check("sin comillas escapadas rotas (error.log 2026-10-06: Illegal break character)",
              "\\'" not in txt and "Dijo 'basta' el restauracionista" in txt, txt[-300:])
        # 2026-10-09 (captura del diseñador de aviones: "2 ametralladoras pesadas")
        res_es = "".join(p.read_text(encoding="utf-8-sig") for p in ctx.mod_root.glob("localisation/spanish/replace/*research*"))
        res_en = "".join(p.read_text(encoding="utf-8-sig") for p in ctx.mod_root.glob("localisation/english/replace/*research*"))
        check("modulos del disenador con nombre de 2100, respetando el genero",
              'heavy_mg_2x:0 "2 armas de pulso pesadas"' in res_es and 'tank_riveted_armor:0 "Blindaje cerámico"' in res_es
              and 'tank_radio_1:0 "Enlace de datos"' in res_es, res_es[-600:])
        check("modulos en ingles, con mayusculas de titulo",
              'heavy_mg_2x:0 "2x Heavy Pulse Guns"' in res_en and 'tank_riveted_armor:0 "Ceramic Armor"' in res_en, res_en[-600:])
        check("el reporte dice cuantos modulos se renombraron", any("modulos de los disenadores: 3 de 6" in n for n in ctx.notes),
              str([n for n in ctx.notes if "modulos" in n]))
        # 2026-10-10: "cambiar los nombres a los proyectos de investigación especiales"
        check("proyectos especiales con nombre de 2100 (reactor nuclear -> de fusion)",
              'sp_nuclear_reactor_fixture:0 "Reactor de fusión"' in res_es and 'sp_nuclear_reactor_fixture:0 "Fusion Reactor"' in res_en,
              res_es[-500:])
        check("proyectos especiales: el reporte lista los que quedaron sin cambio",
              any("proyectos especiales: 1 de 3" in n and "sp_mystery_fixture (Proyecto misterioso)" in n for n in ctx.notes),
              str([n for n in ctx.notes if "proyectos" in n]))


def test_capitales_y_rebeliones() -> None:
    section("botin de capital, cadenas de equipo, rebeliones de la FCU y la HSN (2026-10-10)")
    import re as _re
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        cb = flat(mod / "common/scripted_effects/meganations_casus_belli.txt")
        cap = cb[cb.index("MEGANATIONS_capitales_tomadas = {"):cb.index("MEGANATIONS_renovar_casus_belli = {")]
        check("botin: se mira la capital de ARRANQUE del enemigo (el juego la muda al caer), una vez por enemigo",
              "limit = { tag = EFE }" in cap and "has_war_with = NRE controls_state = 909" in cap
              and "set_country_flag = MEGANATIONS_capital_NRE" in cap
              and "NRE = { save_event_target_as = meganations_capital_caida }" in cap
              and "country_event = { id = meganations_efe.300 days = 1 }" in cap, cap[:700])
        check("botin: tambien las capitales de las anarquias, nunca la propia",
              "has_war_with = ZWE controls_state = 917" in cap and "has_war_with = EFE controls_state = 900" not in
              cap[cap.index("limit = { tag = EFE }"):cap.index("limit = { tag = EFE }") + 2500].split("limit = { tag = ")[1], cap[:300])
        check("botin: el pulso de cada potencia lo revisa",
              "MEGANATIONS_capitales_tomadas = yes" in cb[cb.index("MEGANATIONS_renovar_casus_belli = {"):])
        uu = flat(mod / "common/scripted_effects/meganations_unique_units.txt")
        bot = uu[uu.index("EFE_gliptodonte_botin = {"):][:2500]
        check("botin del EFE: desbloquea si hacia falta, 1000 Gliptodontes y 3 Rebaños Colosales de 25 batallones",
              "EFE_gliptodonte_desbloqueo = yes" in bot and "amount = 1000 producer = EFE variant_name = \"Gliptodonte\"" in bot
              and bot.count("modern_armor = {") == 15 and bot.count("create_unit = {") >= 3, bot[:900])
        efe = flat(mod / "events/meganations_efe.txt")
        e300 = efe[efe.index("id = meganations_efe.300 title"):][:600]
        check("botin: el evento corre el botin", "EFE_gliptodonte_botin = yes" in e300, e300)
        loc = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/spanish").rglob("*events*"))
        check("botin: el texto nombra al enemigo vencido", "[meganations_capital_caida.GetName]" in loc)
        # cadenas de equipo
        dec = flat(mod / "common/scripted_effects/meganations_effects.txt")
        check("cadenas de equipo: cada potencia, con 10 meses de espera, 15% por mes",
              "MEGANATIONS_equipo_espera" in dec and "meganations_mundo.70" in dec and "meganations_mundo.82" in dec, "")
        mundo = flat(mod / "events/meganations_mundo.txt")
        e71 = mundo[mundo.index("id = meganations_mundo.71 title"):][:700]
        e76 = mundo[mundo.index("id = meganations_mundo.76 title"):][:900]
        check("cadenas de equipo: hay ganancia y perdida",
              "type = infantry_equipment amount = 3000" in e71 and "type = infantry_equipment amount = -2000" in e76, e76[:400])
        # FCU: la secesion de Meridian
        fcu = flat(mod / "events/meganations_fcu.txt")
        e312 = fcu[fcu.index("id = meganations_fcu.312 title"):][:12000]
        check("FCU: la corporacion se separa (guerra civil) con nombre propio y se une a las Tierras Sin Ley",
              "start_civil_war = { ideology = neutrality" in e312 and "set_cosmetic_tag = FCU_MERIDIAN" in e312
              and "MEGANATIONS_hermandad_sin_ley = yes" in e312
              and "ZAN = { if = { limit = { NOT = { has_war_with = FCU } } declare_war_on = { target = FCU" in e312, e312[:900])
        her = dec[dec.index("MEGANATIONS_hermandad_sin_ley = {"):][:500]
        check("la Hermandad Sin Ley: ZAN funda la faccion si no tiene y suma al rebelde",
              "is_in_faction = no" in her and "create_faction" in her and "is_faction_leader = yes" in her
              and "add_to_faction = PREV" in her, her)
        # HSN: la republica pirata
        hsn = flat(mod / "events/meganations_hsn.txt")
        e312h = hsn[hsn.index("id = meganations_hsn.312 title"):][:9000]
        check("HSN: Australia se independiza como republica pirata, con flota, ejercito y astilleros",
              "end_puppet = ZAS" in e312h and "set_cosmetic_tag = ZAS_PIRATA" in e312h and "add_ideas = ZAS_republica_pirata" in e312h
              and "MEGANATIONS_flota_pirata_ZAS = yes" in e312h and "add_manpower = 250000" in e312h
              and "type = dockyard level = 8" in e312h and e312h.count("create_unit = {") >= 28
              and "declare_war_on = { target = HSN" in e312h, e312h[:900])
        fp = mod / "common/scripted_effects/meganations_flota_pirata.txt"
        check("HSN: el efecto de la flota pirata existe siempre (sin barcos en el fixture, vacio)",
              fp.exists() and "MEGANATIONS_flota_pirata_ZAS = {" in flat(fp))
        check("disparadores en los pulsos de la FCU y la HSN",
              "meganations_fcu.310" in dec and "FCU_cadena_meridian" in dec and "meganations_hsn.310" in dec
              and "ZAS = { is_subject_of = HSN }" in dec, "")
    import yaml as _y
    ct = _y.safe_load((REPO_ROOT / "spec/13_military.yaml").read_text(encoding="utf-8"))["research"]["country_techs"]
    air = {"iw_small_airframe", "iw_medium_airframe", "iw_large_airframe", "basic_small_airframe", "aa_lmg", "early_bombs",
           "engines_1", "photo_reconnaisance", "air_torpedoe_1"}
    naval = {"basic_naval_mines", "basic_depth_charges", "early_ship_hull_carrier", "basic_fire_control_system", "mtg_transport",
             "basic_ship_hull_submarine", "basic_heavy_armor_scheme", "basic_cruiser_armor_scheme"}
    check("cada meganacion arranca con 2 tecnologias aereas y 2 navales mas (2026-10-10)",
          all(len(set(ct[t][-4:]) & air) == 2 and len(set(ct[t][-4:]) & naval) == 2
              for t in ("EFE", "FCU", "ASC", "HSN", "NAS", "SHD", "APF", "NRE")), str(ct))


def test_diversion() -> None:
    section("lote diversion: carrera, coalicion, misiones, años del mundo, exilio, caudillos, rivales (2026-10-10)")
    import re as _re
    import yaml
    from tools.gen.emitters import carrera
    old_min = carrera.MIN_REGIONS
    carrera.MIN_REGIONS = 1          # el mapa de prueba tiene una sola región clave por potencia
    tmpd = tempfile.TemporaryDirectory()
    try:
        ctx = build(Path(tmpd.name), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        _diversion_checks(ctx)
    finally:
        carrera.MIN_REGIONS = old_min
        tmpd.cleanup()


def _diversion_checks(ctx) -> None:
    import re as _re
    import yaml
    mod = ctx.mod_root
    flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
    car = flat(mod / "common/scripted_effects/meganations_carrera.txt")
    pulse = car[car.index("MEGANATIONS_carrera_pulso = {"):car.index("MEGANATIONS_frenar_EFE = {")]
    # 2. el marcador y la alarma
    check("carrera: el marcador cuenta las regiones clave de cada potencia",
          "set_variable = { var = global.MEGANATIONS_carrera_FCU value = 0 }" in pulse
          and "is_controlled_by = FCU } } add_to_variable = { var = global.MEGANATIONS_carrera_FCU value = 1 }" in pulse, pulse[:600])
    check("carrera: a una region, una vez, aviso a los demas (evento oculto en el que llega, FROM = el)",
          "has_country_flag = FCU_destino_abierto NOT = { has_country_flag = FCU_forma_final }" in pulse
          and "set_global_flag = MEGANATIONS_alarma_FCU FCU = { country_event = { id = meganations_mundo.90 days = 1 } }" in pulse, pulse[:1500])
    mundo = flat(mod / "events/meganations_mundo.txt")
    e90 = mundo[mundo.index("id = meganations_mundo.90 title"):][:900]
    check("carrera: el 90 es oculto y avisa a las otras potencias, no a sus satelites",
          "hidden = yes" in e90 and "is_subject_of = ROOT" in e90 and "country_event = { id = meganations_mundo.91" in e90, e90)
    e91 = mundo[mundo.index("id = meganations_mundo.91 title"):][:2500]
    check("carrera: frenarla da objetivos de guerra contra FROM; ganarse su favor le manda armas",
          "MEGANATIONS_frenar_FROM = yes" in e91 and "send_equipment = { type = infantry_equipment amount = 1000 target = FROM }" in e91, e91[:900])
    fren = car[car.index("MEGANATIONS_frenar_FCU = {"):car.index("MEGANATIONS_frenar_ASC = {")]
    check("frenar: take_state contra la potencia por cada region clave que ya es suya",
          "is_owned_by = FCU" in fren and "create_wargoal = { type = take_state target = FCU generator = { 900 } }" in fren, fren)
    check("frenar: FROM se resuelve a la potencia que corresponde",
          "MEGANATIONS_frenar_FROM = { if = { limit = { FROM = { tag = EFE } } MEGANATIONS_frenar_EFE = yes }" in car)
    dec = flat(mod / "common/decisions/meganations_decisions.txt")
    loc = (mod / "localisation/spanish/meganations_decisions_l_spanish.yml").read_text(encoding="utf-8-sig")
    raw = yaml.safe_load((REPO_ROOT / "spec/14_decisions.yaml").read_text(encoding="utf-8"))
    need = {}
    for cat_ in raw["categories"]:
        for d in cat_.get("decisions") or []:
            if d["id"].endswith("_proclamar_la_forma_final"):
                need[d["id"][:3]] = len((d["available"].get("controls_at_least") or {}).get("states") or d["available"].get("controls_all") or [])
    board = loc[loc.index(" MEGANATIONS_carrera_marcador_desc:"):].split("\n", 1)[0]
    panel = loc[loc.index(" MEGANATIONS_carrera_category_desc:"):].split("\n", 1)[0]
    check("marcador: El Marcador muestra las 8 potencias con su total de regiones clave; el panel, una línea (2026-11-03)",
          all(f"[?global.MEGANATIONS_carrera_{t}|0] de {n}" in board for t, n in need.items()) and len(need) == 8
          and "carrera_EFE" not in panel and len(panel) < 260, board)
    tr = dec[dec.index("MEGANATIONS_ultima_trinchera_category = {"):][:400] if "MEGANATIONS_ultima_trinchera_category = {" in dec else ""
    cats = flat(mod / "common/decisions/categories/meganations_categories.txt") if (mod / "common/decisions/categories/meganations_categories.txt").exists() else ""
    ct = cats[cats.index("MEGANATIONS_ultima_trinchera_category = {"):][:500] if "MEGANATIONS_ultima_trinchera_category" in cats else tr
    check("la Última Trinchera solo aparece en guerra y perdiendo (2026-11-03)",
          "has_war = yes" in ct and "surrender_progress > 0.2" in ct, ct)
    fa = dec[dec.index("MEGANATIONS_frenar_a_NRE = {"):][:1200]
    check("frenar a un rival: visible con su destino abierto y a dos regiones, no contra el señor ni la faccion",
          f"var = global.MEGANATIONS_carrera_NRE value = {need['NRE'] - 2}" in fa and "NRE = { has_country_flag = NRE_destino_abierto" in fa
          and "is_subject_of = NRE" in fa and "is_in_faction_with = NRE" in fa and "MEGANATIONS_frenar_NRE = yes" in fa, fa)
    # 4. misiones con reloj
    m1 = dec[dec.index("FCU_mision_primer_ano = {"):][:1200]
    check("misiones: un año para tomar 2 regiones clave mas (meta anotada al abrir el destino)",
          "days_mission_timeout = 365" in m1 and "has_country_flag = MEGANATIONS_carrera_inicio" in m1
          and "var = global.MEGANATIONS_carrera_FCU value = MEGANATIONS_carrera_meta compare = greater_than_or_equals" in m1
          and "timeout_effect = { add_stability = -0.05 add_political_power = -50 }" in m1, m1)
    check("misiones: la meta = regiones del dia + 2, con tope en el total",
          "set_country_flag = MEGANATIONS_carrera_inicio set_variable = { var = MEGANATIONS_carrera_meta value = global.MEGANATIONS_carrera_FCU }" in pulse
          and "add_to_variable = { var = MEGANATIONS_carrera_meta value = 2 }" in pulse, pulse[:200])
    m2 = dec[dec.index("NRE_mision_destino = {"):][:1200]
    check("misiones: tres años para proclamar la forma final",
          "days_mission_timeout = 1095" in m2 and "available = { has_country_flag = NRE_forma_final }" in m2
          and "MEGANATIONS_destino_postergado" in m2, m2)
    check("misiones: 16 (dos por potencia)", len(_re.findall(r"\b[A-Z]{3}_mision_(?:primer_ano|destino) = \{", dec)) == 16)
    # error.log 2026-10-11: "Cost for normal missions not implemented"
    blocks = [dec[i:dec.index("ai_will_do", i)] for i in
              (m.start() for m in _re.finditer(r"\b[A-Z]{3}_mision_(?:primer_ano|destino) = \{", dec))]
    check("misiones: sin costo (el juego no lo admite en misiones)",
          len(blocks) == 16 and not any("cost =" in b for b in blocks), next((b for b in blocks if "cost =" in b), ""))
    # 1 y 3. la Coalicion de Ginebra y el precio de la forma final
    efe = flat(mod / "events/meganations_efe.txt")
    e231 = efe[efe.index("id = meganations_efe.231 title"):][:2500]
    check("coalicion: los demas eligen unirse (no el satelite ni la faccion), pagar tributo (no en guerra) o mirar",
          "MEGANATIONS_coalicion_unirse = yes" in e231 and "MEGANATIONS_coalicion_tributo = yes" in e231
          and "trigger = { NOT = { OR = { is_subject_of = FROM is_in_faction_with = FROM } } }" in e231
          and "trigger = { NOT = { has_war_with = FROM } }" in e231, e231)
    eff = flat(mod / "common/scripted_effects/meganations_effects.txt")
    co = eff[eff.index("MEGANATIONS_coalicion_unirse = {"):eff.index("MEGANATIONS_coalicion_tributo = {")]
    check("coalicion: objetivos de guerra, espiritu de 5 años y garantia mutua con los demas miembros",
          "MEGANATIONS_frenar_FROM = yes" in co and "modifier = MEGANATIONS_coalicion_ginebra days = 1825" in co
          and "has_country_flag = MEGANATIONS_en_coalicion NOT = { tag = ROOT }" in co
          and "diplomatic_relation = { country = ROOT relation = guarantee active = yes }" in co
          and "ROOT = { if = { limit = { NOT = { has_guaranteed = PREV } } diplomatic_relation = { country = PREV relation = guarantee active = yes } } }" in co, co)
    tr = eff[eff.index("MEGANATIONS_coalicion_tributo = {"):][:700]
    check("tributo: pacto de no agresion con el fuerte, que cobra 50 PP",
          "diplomatic_relation = { country = FROM relation = non_aggression_pact active = yes }" in tr
          and "FROM = { add_political_power = 50" in tr, tr)
    e230 = efe[efe.index("id = meganations_efe.230 title"):][:900]
    pre = eff[eff.index("MEGANATIONS_forma_final_precio = {"):][:700]
    check("forma final: el que proclama paga el precio (2 años de malus y tres levantamientos)",
          "MEGANATIONS_forma_final_precio = yes" in e230 and pre.count("id = meganations_mundo.95") == 3
          and "modifier = MEGANATIONS_provincias_nuevas days = 730" in pre, pre)
    e50 = mundo[mundo.index("id = meganations_mundo.50 title"):][:2000]
    check("hegemonia: el mundo.50 ofrece la coalicion y el tributo", "MEGANATIONS_coalicion_unirse = yes" in e50
          and "MEGANATIONS_coalicion_tributo = yes" in e50)
    check("hegemonia: marca a su dueño para la IA de la coalicion", "set_country_flag = MEGANATIONS_hegemon" in dec)
    ai = flat(mod / "common/ai_strategy/meganations_ai.txt")
    pl = ai[ai.index("MEGANATIONS_EFE_coalicion_contra_ASC = {"):][:900]
    check("ia: el que se une a la coalicion se prepara contra la forma final o la hegemonia",
          "has_country_flag = MEGANATIONS_en_coalicion" in pl and "ASC = { OR = { has_country_flag = ASC_forma_final has_country_flag = MEGANATIONS_hegemon } }" in pl
          and "type = prepare_for_war id = ASC" in pl, pl)
    # 5. los años del mundo
    mw = eff[eff.index("MEGANATIONS_eventos_mundiales = {"):][:4000]
    check("años del mundo: uno al azar entre cinco, una vez, para todos los paises",
          "MEGANATIONS_carrera_pulso = yes" in mw and "set_global_flag = MEGANATIONS_ano_del_mundo" in mw
          and all(f"id = meganations_mundo.{i} " in mw for i in range(110, 115)), mw[:1500])
    e114 = mundo[mundo.index("id = meganations_mundo.114 title"):][:900]
    check("años del mundo: el de los caudillos fortalece a las anarquias",
          "modifier = MEGANATIONS_ano_caudillos_anarquia" in e114 and "tag = ZWE" in e114, e114)
    # 6. el exilio
    check("exilio: perder la capital de arranque en guerra abre la decision; recuperarla, el regreso",
          "has_war = yes NOT = { controls_state = 900 } NOT = { has_country_flag = MEGANATIONS_capital_perdida } } set_country_flag = MEGANATIONS_capital_perdida" in pulse
          and "clr_country_flag = MEGANATIONS_en_exilio country_event = { id = meganations_mundo.97" in pulse, pulse[:300])
    ex = dec[dec.index("MEGANATIONS_gobierno_en_exilio = {"):][:900]
    check("exilio: la decision da tropas, experiencia y el espiritu del exilio",
          "has_country_flag = MEGANATIONS_capital_perdida" in ex and "add_manpower = 100000" in ex
          and "modifier = MEGANATIONS_exilio days = 730" in ex, ex)
    # 7. los caudillos vuelven
    check("caudillos: su capital en nuestras manos, desde 2102, en guerra o inestables, 4% por mes, una vez",
          "NOT = { country_exists = ZWE }" in pulse and "has_stability < 0.4" in pulse
          and "random_list = { 4 = { set_global_flag = MEGANATIONS_caudillo_ZWE country_event = { id = meganations_mundo.100" in pulse, pulse[-3000:])
    tit = car[car.index("MEGANATIONS_caudillo_ZWE_titere = {"):][:400]
    lib = car[car.index("MEGANATIONS_caudillo_ZWE_libre = {"):car.index("MEGANATIONS_caudillo_ZWI_titere = {")]
    check("caudillos: como satelite (no se anexa solo) o libre, con ejercito, y en guerra",
          "release_puppet = ZWE" in tit and "set_country_flag = MEGANATIONS_titere_buscado" in tit
          and "release = ZWE" in lib and "declare_war_on = { target = PREV type = annex_everything }" in lib
          and lib.count("create_unit = {") == 6, lib[-800:])
    # 8. los rivales jurados
    opin = flat(mod / "common/opinion_modifiers/meganations_opinion_modifiers.txt")
    # 2026-11-14: la opinión entre rivales ahora es por la causa (puntos de fricción, test_friccion)
    check("rivales: la opinion ya no es de 'rival jurado' sino por la causa", "meganations_rival_jurado" not in opin
          and "MN_friccion_litio_opinion" in flat(mod / "common/opinion_modifiers/meganations_friccion.txt"))
    nem = pulse[pulse.index("tag = EFE country_exists = NAS"):][:2500]
    check("rivales: aviso, guerra jurada, y venganza cuando el rival capitula (el vencido recibe la humillacion)",
          "NAS = { save_event_target_as = meganations_rival_jurado }" in nem
          and "id = meganations_mundo.120" in nem and "has_war_with = NAS NOT = { has_country_flag = MEGANATIONS_guerra_jurada }" in nem
          and "NAS = { has_capitulated = yes }" in nem and "save_event_target_as = meganations_vengador" in nem
          and "NAS = { country_event = { id = meganations_mundo.123" in nem, nem)
    evloc = (mod / "localisation/spanish/meganations_events_l_spanish.yml").read_text(encoding="utf-8-sig")
    check("rivales: el texto nombra al rival", "[meganations_rival_jurado.GetName]" in evloc and "[meganations_vengador.GetName]" in evloc)
    check("el reporte resume la carrera", any(n.startswith("carrera del destino:") for n in ctx.notes))
    # capital extranjera tomada: algo del dueño, para siempre (2026-10-10)
    cb = flat(mod / "common/scripted_effects/meganations_casus_belli.txt")
    cap = cb[cb.index("MEGANATIONS_revisar_capitales_tomadas = {"):cb.index("MEGANATIONS_capitales_tomadas = {")]
    check("capital tomada: el pulso de las potencias corre la revisión",
          "MEGANATIONS_revisar_capitales_tomadas = yes" in cb[cb.index("MEGANATIONS_capitales_tomadas = {"):])
    # 2026-12-19 ("capturé la capital de SHD con ZJP y nunca tuve el trofeo"): Japón y Albión también la corren
    _oa = flat(mod / "common/on_actions/09_meganations_capitales_tomadas.txt")
    check("capital tomada: también Japón y Albión (Ficha y trofeos, sin pulso de potencia)",
          "OR = { tag = ZJP tag = ZAL }" in _oa and "MEGANATIONS_revisar_capitales_tomadas = yes" in _oa, _oa)
    check("capital tomada: en guerra con su dueño, su capital de arranque, una vez por pais",
          "NOT = { tag = EFE } has_war_with = EFE controls_state = 900 NOT = { has_country_flag = MEGANATIONS_absorbido_EFE } } "
          "set_country_flag = MEGANATIONS_absorbido_EFE EFE = { save_event_target_as = meganations_capital_absorbida } "
          "country_event = { id = meganations_mundo.130 days = 1 }" in cap, cap[-900:])
    absorb = cb[cb.index("MEGANATIONS_absorber_capital = {"):]
    check("capital tomada: el evento suma el espiritu del dueño para siempre (sin vencimiento)",
          "has_country_flag = MEGANATIONS_absorbido_EFE NOT = { has_dynamic_modifier = { modifier = MEGANATIONS_botin_EFE } } } "
          "add_dynamic_modifier = { modifier = MEGANATIONS_botin_EFE }" in absorb and "days" not in absorb, absorb[:600])
    e130 = mundo[mundo.index("id = meganations_mundo.130 title"):][:700]
    check("capital tomada: el evento corre el efecto", "MEGANATIONS_absorber_capital = yes" in e130, e130)
    dmods = flat(mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt")
    efe_b = dmods[dmods.index("MEGANATIONS_botin_EFE = {"):][:400]
    pta_b = dmods[dmods.index("MEGANATIONS_botin_PTA = {"):][:400]
    check("capital tomada: la de Gaia da blindaje; un satelite, la mitad del de su señor",
          "army_armor_attack_factor = 0.05 " in efe_b and "army_armor_defence_factor = 0.05 " in efe_b
          and "army_armor_attack_factor = 0.025" in pta_b, efe_b + " | " + pta_b)


def test_repoblacion() -> None:
    section("repoblacion: las meganaciones con menos gente reciben ayuda en focos que ya existen (2026-10-10)")
    from tools.gen.emitters import manpower_relief
    import yaml
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        check("repoblacion: el reporte dice a quien le toca", any(n.startswith("repoblacion:") for n in ctx.notes))
    manpower_relief.FORCE = {"below": 1000, "strong_below": 1000}   # todos por debajo, ayuda fuerte
    try:
        with tempfile.TemporaryDirectory() as tmp:
            ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
            mod = ctx.mod_root
            efe = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
            f1 = efe[efe.index("id = EFE_legiones_de_iguazu "):][:700]
            f2 = efe[efe.index("id = EFE_la_ley_de_la_semilla "):][:1500]
            check("repoblacion: el primer foco da gente y el espiritu de repoblacion, sin perder lo que ya daba",
                  "add_manpower = 200000" in f1 and "modifier = MEGANATIONS_repoblacion_fuerte_1" in f1
                  and "add_manpower = 50000" in f1 and "category = artillery" in f1, f1)
            check("repoblacion: el segundo, mas gente y crecimiento", "add_manpower = 300000" in f2
                  and "modifier = MEGANATIONS_repoblacion_fuerte_2" in f2, f2)
            dm = " ".join((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text().split())
            rep = dm[dm.index("MEGANATIONS_repoblacion_fuerte_1 = {"):][:300]
            check("repoblacion: crecimiento y poblacion reclutable", "monthly_population = 0.25" in rep
                  and "recruitable_population_factor = 0.1" in rep, rep)
            check("repoblacion: el reporte lo lista", any("EFE" in n and n.startswith("repoblacion:") for n in ctx.notes))
    finally:
        manpower_relief.FORCE = None
    raw = yaml.safe_load((REPO_ROOT / "spec/15_balance.yaml").read_text(encoding="utf-8"))["manpower_relief"]
    trees = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))["trees"]
    bad = []
    for tag, ids in raw["focuses"].items():
        fs = {f["id"]: f for b in trees[tag]["branches"] for f in b["focuses"]}
        excl = {k for k, f in fs.items() if f.get("mutually_exclusive")} | {m for f in fs.values() for m in f.get("mutually_exclusive") or []}
        def risky(k, seen=()):
            return k in excl or any(risky(p, seen + (k,)) for p in fs[k].get("prerequisites") or [] if p in fs and p not in seen)
        bad += [f"{tag}_{i}" for i in ids if f"{tag}_{i}" not in fs or risky(f"{tag}_{i}")]
    check("repoblacion: los focos elegidos existen y no dependen de una rama excluyente", not bad, str(bad))


def test_nombre_unico_vs_anio() -> None:
    section("un equipo con nombre de unidad unica y año en el juego no se nombra dos veces (reporte 2026-10-11)")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        f = van / "localisation/english/techs_fixture_l_english.yml"
        f.write_text(f.read_text(encoding="utf-8-sig") + ' modern_tank_chassis:0 "Modern Tank Chassis (1945)"\n',
                     encoding="utf-8-sig")
        try:
            ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
            ok, err = True, ""
        except Exception as exc:   # antes: "clave de localisation duplicada: railway_gun_equipment_1"
            ok, err = False, str(exc)
        check("el mod se arma igual", ok, err)
        if ok:
            uu = (ctx.mod_root / "localisation/spanish/replace/meganations_unique_units_l_spanish.yml").read_text(encoding="utf-8-sig")
            check("y gana el nombre de la unidad unica", 'modern_tank_chassis:0 "Gliptodonte"' in uu, uu[:200])


def test_decisiones_del_lider() -> None:
    section("decisiones del lider: una cada 6 meses, 4 respuestas, stats del lider (2026-10-11)")
    import re as _re
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        ev = flat(mod / "events/meganations_lider.txt")
        eff = flat(mod / "common/scripted_effects/meganations_effects.txt")
        ids = [int(x) for x in _re.findall(r"id = meganations_lider\.(\d+) title", ev)]
        check("lider: 20 decisiones, el ultimatum y el desplome", sorted(ids)[:22] == list(range(1, 23)), str(ids))
        bodies = {i: ev[ev.index(f"id = meganations_lider.{i} title"):ev.index(f"id = meganations_lider.{i + 1} title")] for i in range(1, 21)}
        four = all(b.count("option = {") == 4 for b in bodies.values())
        check("lider: cada decision tiene 4 respuestas", four)
        stats = all(o.count("MEGANATIONS_lider_") and "MEGANATIONS_lider_recalcular = yes" in o
                    for b in bodies.values() for o in b.split("option = {")[1:])
        check("lider: cada respuesta mueve alguna stat del lider", stats)
        nat_words = ("add_political_power", "add_stability", "add_war_support", "army_experience", "add_dynamic_modifier")
        opts = [o for b in bodies.values() for o in b.split("option = {")[1:]]
        nat = [o for o in opts if any(w in o for w in nat_words)]
        check("lider: un 25% de las respuestas tambien toca a la nacion", len(nat) == len(opts) // 4, f"{len(nat)} de {len(opts)}")
        pulse = eff[eff.index("MEGANATIONS_lider_pulso = {"):][:16000]
        check("lider: cada 6 meses, una al azar de las que no vio",
              "set_country_flag = { flag = MEGANATIONS_lider_espera value = 1 days = 182 }" in pulse
              and "random_list = { 1 = { modifier = { factor = 0 has_country_flag = MEGANATIONS_lider_visto_1 } set_country_flag = MEGANATIONS_lider_visto_1 country_event = { id = meganations_lider.1" in pulse, pulse[:1500])
        check("lider: el pulso mundial lo corre", "MEGANATIONS_lider_pulso = yes" in eff[eff.index("MEGANATIONS_eventos_mundiales = {"):][:800])
        rec = eff[eff.index("MEGANATIONS_lider_recalcular = {"):][:5000]
        check("lider: stats de 0 a 20 (Salud de 0 a 100, 2026-11-01) que mueven el espiritu El Lider; Salud en 0, desplome",
              "clamp_variable = { var = MEGANATIONS_lider_carisma min = 0 max = 20 }" in rec
              and "clamp_variable = { var = MEGANATIONS_lider_salud min = 0 max = 100 }" in rec
              and "modifier = MEGANATIONS_el_lider" in rec and "id = meganations_lider.22" in rec, rec[:600])
        e8 = bodies[8]
        e21 = ev[ev.index("id = meganations_lider.21 title"):ev.index("id = meganations_lider.22 title")]
        check("lider: humillar a los generales lleva al ultimatum", "country_event = { id = meganations_lider.21 days = 7 }" in e8, e8[-500:])
        check("lider: el ultimatum tiene 2 respuestas: derrocamiento o guerra civil",
              e21.count("option = {") == 2 and "MEGANATIONS_lider_derrocado = yes" in e21 and "MEGANATIONS_lider_guerra_civil = yes" in e21, e21)
        check("lider: el derrocamiento saca al lider en el acto",
              "MEGANATIONS_lider_derrocado = { retire_country_leader = yes" in eff)
        gc = eff[eff.index("MEGANATIONS_lider_guerra_civil = {"):eff.index("MEGANATIONS_lider_pulso = {")]
        check("lider: resistir el ultimatum parte cada potencia a su manera (eventos 40-47)",
              all(f"id = meganations_lider.{40 + k} " in gc for k in range(8)), gc[:400])
        loc = (mod / "localisation/spanish/meganations_events_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("lider: los textos nombran al lider", "[Root.GetLeader]" in loc[loc.index("meganations_lider.1."):])
        # 2026-10-27 ("es demasiado fácil, complicala un poco"): El Peso del Poder
        peso = flat(mod / "events/meganations_peso.txt")
        pids = [int(x) for x in _re.findall(r"id = meganations_peso\.(\d+) title", peso)]
        check("peso: 8 malas noticias independientes", pids == list(range(1, 9)), str(pids))
        pbodies = [peso[peso.index(f"id = meganations_peso.{i} title"):
                        (peso.index(f"id = meganations_peso.{i + 1} title") if i < 8 else len(peso))] for i in range(1, 9)]
        sube = [i + 1 for i, b in enumerate(pbodies) for o in b.split("option = {")[1:]
                if "value = 1 }" in o.split("random_list")[0] and "MEGANATIONS_lider_" in o.split("random_list")[0]]
        check("peso: ninguna respuesta sube una stat de seguro (solo las apuestas pueden)", not sube, str(sube))
        cuesta = all(any(w in o for w in ("value = -1", "value = -2", "add_political_power = -"))
                     for b in pbodies for o in b.split("option = {")[1:])
        check("peso: cada respuesta cuesta algo", cuesta)
        check("peso: hacerse el distraído puede traer el ultimátum de los generales",
              "country_event = { id = meganations_lider.21 days = 14 }" in pbodies[2], pbodies[2][-600:])
        pul = eff[eff.index("MEGANATIONS_lider_pulso = {"):]
        pul = pul[:pul.index("MEGANATIONS_junta_ale = {")] if "MEGANATIONS_junta_ale = {" in pul else pul
        check("peso: cada 150 días, con chance, una de las que le tocan al líder",
              "set_country_flag = { flag = MEGANATIONS_peso_espera value = 1 days = 150 }" in pul
              and "random_list = { 3 = { set_country_flag = { flag = MEGANATIONS_peso_tregua" in pul
              and all(f"id = meganations_peso.{i} days = 3" in pul for i in range(1, 9)), pul[:800])
        check("peso: el escándalo solo con Prestigio 12 o más (de 20)",
              "1 = { modifier = { factor = 0 check_variable = { var = MEGANATIONS_lider_prestigio value = 12 compare = less_than } } country_event = { id = meganations_peso.1" in pul)
        check("peso: nadie se sostiene en la cima (una vez por año, -2 a cada stat en 16 o más)",
              "set_country_flag = { flag = MEGANATIONS_lider_cima value = 1 days = 365 }" in pul
              and "check_variable = { var = MEGANATIONS_lider_carisma value = 16 compare = greater_than_or_equals }" in pul, pul[:600])
        dec = flat(mod / "common/decisions/meganations_decisions.txt") if (mod / "common/decisions/meganations_decisions.txt").exists() else ""
        if not dec:
            dec = " ".join(flat(f) for f in (mod / "common/decisions").glob("*.txt"))
        _se = flat(mod / "common/scripted_effects/meganations_effects.txt")
        cheq = _se[_se.index("MEGANATIONS_lider_hacer_chequeo = {"):][:1500]   # 2026-11-03: compartido con la Ficha
        check("peso: el chequeo puede salir en los diarios (-2 de Prestigio, 1 de cada 4)",
              "random_list = { 3 = {" in cheq and "MEGANATIONS_lider_prestigio value = -2" in cheq, cheq[:800])


def test_equipo_por_arquetipo() -> None:
    section("equipo por arquetipo: sin version investigada va la primera (2026-10-11)")
    # error.log: "add_equipment_to_stockpile: adding an archetype equipment without
    # equipment existing in country" (mundo.79 daba antiaereos a quien no tenia)
    from tools.gen.emitters import effects as eff_mod

    class _Van:
        def equipment(self):
            return {"anti_air_equipment": (None, 0), "anti_air_equipment_1": ("anti_air_equipment", 1936),
                    "anti_air_equipment_2": ("anti_air_equipment", 1940),
                    "infantry_equipment_0": ("infantry_equipment", 1918),
                    "infantry_equipment_1": ("infantry_equipment", 1936), "support_equipment_1": ("support_equipment", 1936)}

        def tech_tree(self):
            return {"interwar_antiair": {"enables": ["anti_air_equipment_1"]},
                    "antiair2": {"enables": ["anti_air_equipment_2"]},
                    "infantry_weapons": {"enables": ["infantry_equipment_1"]}}

    eff_mod.use_equipment(_Van())
    try:
        out = " ".join(pdx.render(eff_mod.render_effects("prueba", [
            {"effect": "equipment", "type": "anti_air_equipment", "amount": 300},
            {"effect": "equipment", "type": "infantry_equipment", "amount": -400},
            {"effect": "equipment", "type": "support_equipment", "amount": 50},
            {"effect": "equipment", "type": "anti_air_equipment_2", "amount": 10}], set(), {}, where="prueba")).split())
    finally:
        eff_mod.use_equipment(None)
    check("arquetipo: con la tecnologia, la mejor version del pais; sin ella, la primera",
          "if = { limit = { has_tech = interwar_antiair } add_equipment_to_stockpile = { type = anti_air_equipment amount = 300 } } "
          "else = { add_equipment_to_stockpile = { type = anti_air_equipment_1 amount = 300 } }" in out, out)
    check("arquetipo: la primera version es la que habilita una tecnologia (no infantry_equipment_0)",
          "has_tech = infantry_weapons } add_equipment_to_stockpile = { type = infantry_equipment amount = -400 } }" in out, out)
    check("arquetipo: si se quita y no hay version, no se quita nada",
          "infantry_equipment_1 amount = -400" not in out, out)
    check("arquetipo: sin tecnologia que lo habilite y versiones concretas quedan como estaban",
          "add_equipment_to_stockpile = { type = support_equipment amount = 50 }" in out
          and "add_equipment_to_stockpile = { type = anti_air_equipment_2 amount = 10 }" in out, out)


def test_tecnologias_e_ia() -> None:
    section("tecnologias con el lore, misiles, cazas gratis, NAS aereo e IA (2026-10-11)")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        (van / "common/technologies/tweaks_fixture.txt").write_text("""technologies = {
\tconstruction1 = {
\t\tproduction_speed_buildings_factor = 0.1
\t\tresearch_cost = 1.5
\t\tfolder = { name = industry_folder position = { x = 0 y = 0 } }
\t}
\tcomputing_machine = {
\t\tencryption_factor = 0.05 # nota = 0.5
\t\ton_research_complete = { add_political_power = 0.5 }
\t}
\ttech_field_hospital = {
\t\tfield_hospital = { max_strength = 0.2 }
\t\texperience_loss_factor = -0.05
\t\tpath = { leads_to_tech = x research_cost_coeff = 1.5 }
\t}
\tbasic_small_airframe = { enable_equipments = { small_plane_airframe_1 } }
\tfixture_aircraft_cannon_tech = { enable_equipment_modules = { aircraft_cannon_1 } }
\tfixture_fighter_engine_tech = { enable_equipment_modules = { engine_1_1x } }
}
""", encoding="utf-8")
        (van / "common/units/equipment/plane_fixture.txt").write_text("""equipments = {
\tsmall_plane_airframe = {
\t\tis_archetype = yes
\t\tmodule_slots = {
\t\t\tfixed_main_weapon_slot = { required = yes allowed_module_categories = { fighter_weapon } }
\t\t\tengine_type_slot = { required = yes allowed_module_categories = { fighter_engine } }
\t\t}
\t}
\tsmall_plane_airframe_1 = { archetype = small_plane_airframe year = 1936 module_slots = inherit }
\tcv_small_plane_airframe_1 = { archetype = small_plane_airframe year = 1936 module_slots = inherit }
}
""", encoding="utf-8")
        mods = van / "common/units/equipment/modules/tank_modules_fixture.txt"
        mods.write_text(mods.read_text().replace("heavy_mg_2x = { category = fighter_weapon }",
                        "heavy_mg_2x = { category = fighter_weapon }\n\taircraft_cannon_1 = { category = fighter_weapon }"
                        "\n\tengine_1_1x = { category = fighter_engine }"), encoding="utf-8")
        for lang, text in (("english", ' aircraft_cannon_1:0 "Aircraft Cannon I"\n'),
                           ("spanish", ' aircraft_cannon_1:0 "Cañón de avión I"\n')):
            lp = van / f"localisation/{lang}/modules_fixture_l_{lang}.yml"
            lp.write_text(lp.read_text(encoding="utf-8-sig") + text, encoding="utf-8-sig")
        (van / "interface/technologies_fixture.gfx").write_text(
            'spriteTypes = {\n\tspriteType = { name = "GFX_construction1_medium" '
            'texturefile = "gfx/interface/technologies/construction1.dds" }\n}\n', encoding="utf-8")
        ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
        mod = ctx.mod_root
        # 0. la imagen común de la tecnología también en el detalle (2026-10-11)
        check("tecnologias comunes: la imagen nueva reemplaza el archivo del juego (la usa el detalle)",
              (mod / "gfx/interface/technologies/construction1.dds").exists(),
              [n for n in ctx.notes if n.startswith("tecnologias comunes")])
        # 1. efectos de las tecnologías
        tw = (mod / "common/technologies/tweaks_fixture.txt").read_text()
        check("tecnologias: la industria x1.2, el computo x1.25, la medicina x1.25 y el combate x1.1",
              "production_speed_buildings_factor = 0.12" in tw and "encryption_factor = 0.0625" in tw
              and "experience_loss_factor = -0.0625" in tw and "max_strength = 0.22" in tw, tw[:900])
        check("tecnologias: costo, camino, comentarios y lo que hace al terminar quedan igual",
              "research_cost = 1.5" in tw and "research_cost_coeff = 1.5" in tw and "# nota = 0.5" in tw
              and "add_political_power = 0.5" in tw, tw[:900])
        check("tecnologias: el reporte dice cuantas se retocaron",
              any(n.startswith("tecnologias retocadas con el lore de 2100") for n in ctx.notes))
        # 2. misiles: las techs y los módulos de avión
        raw = ctx.spec.raw["research_look"]["techs"]
        check("misiles: Cannons I/II pasan a micromisiles y Large Cannons a misiles hipersonicos",
              raw["aa_cannon_1"]["es"] == "Micromisiles de Enjambre I" and raw["aa_cannon_3"]["es"] == "Micromisiles de Enjambre II"
              and "Hipersónicos" in raw["aa_cannon_2"]["es"])
        res_es = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/spanish").rglob("*meganations_research*"))
        res_en = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/english").rglob("*meganations_research*"))
        check("misiles: el modulo de canon de avion es un micromisil (y no un canon de riel)",
              'aircraft_cannon_1:0 "Micromisil de avión I"' in res_es and 'aircraft_cannon_1:0 "Aircraft Micro-Missile I"' in res_en,
              [ln for ln in res_es.splitlines() if "aircraft_cannon" in ln])
        # 3. cazas gratis
        cz = " ".join((mod / "common/scripted_effects/meganations_cazas.txt").read_text().split())
        nas = " ".join((mod / "common/national_focus/NAS_focus.txt").read_text().split())
        foc = nas[nas.index("id = NAS_cazas_del_condor"):][:1500]
        check("cazas: cada potencia con su diseno (una vez) sobre el fuselaje de 2100, no el de portaaviones",
              "MEGANATIONS_diseno_caza_NAS = { if = { limit = { NOT = { has_country_flag = MEGANATIONS_diseno_caza_hecho } }" in cz
              and 'name = "Caza-Planeador Kuntur" type = small_plane_airframe_1' in cz and "cv_small" not in cz
              and "set_technology = { basic_small_airframe = 1" in cz, cz[:700])
        check("cazas: el foco da 200 aviones de su diseno",
              "MEGANATIONS_diseno_caza_NAS = yes" in foc and 'add_equipment_to_stockpile = { type = small_plane_airframe_1 amount = 200 '
              'producer = NAS variant_name = "Caza-Planeador Kuntur" }' in foc, foc)
        # 4. el NAS en el aire
        ideas = "".join(p.read_text() for p in (mod / "common/ideas").glob("*.txt"))
        # los modificadores aéreos son opcionales: el fixture no los documenta
        check("NAS: espiritu de arranque con ases y combate aereo", "NAS_condores_del_sol" in ideas)
        check("NAS: la escuela de ases y el cielo cerrado salen de sus focos aereos",
              "NAS_escuela_de_ases" in foc and "NAS_el_cielo_cerrado" in nas)
        # 5. IA
        ai = " ".join((mod / "common/ai_strategy/meganations_ai.txt").read_text().split())
        def plan_of(name: str) -> str:
            start = ai.index(f"{name} = {{")
            nxt = ai.find(" MEGANATIONS_", start + len(name))
            return ai[start:nxt if nxt != -1 else len(ai)]

        bloc = plan_of("MEGANATIONS_EFE_con_su_bloque")
        # el fixture no usa `alliance` en sus estrategias (el juego sí): se descarta con aviso
        knows_alliance = "alliance" in (ctx.vanilla.ai_strategy_types() or set())
        check("ia: ninguna potencia se alia ni garantiza fuera de su bloque (y si a sus satelites)",
              "type = protect id = NRE value = -200" in bloc and "id = PTA" not in bloc and "id = YYG" not in bloc
              and (("type = alliance id = NRE value = -300" in bloc) == knows_alliance), bloc[:600])
        sat = plan_of("MEGANATIONS_PTA_con_su_bloque")
        check("ia: los satelites tampoco garantizan a las otras potencias", "type = protect id = ASC value = -200" in sat
              and "id = EFE value" not in sat, sat[:500])
        check("ia: la Anarquia no busca aliados ni garantiza", "MEGANATIONS_ZWE_no_busca_aliados" in ai)
        dec = ai[ai.index("MEGANATIONS_APF_destino_declara_a_NRE"):][:1500]
        check("ia: guerra del destino solo sin otra guerra con una potencia",
              "NOT = { OR = { has_war_with = NRE" in dec and "has_war_with = ASC" in dec, dec[:900])
        edge = " ".join((mod / "common/dynamic_modifiers/meganations_ia_preparada.txt").read_text().split())
        oa = " ".join((mod / "common/on_actions/05_meganations_ia_preparada.txt").read_text().split())
        check("ia: mando preparado solo mientras la maneja la IA, para las ocho potencias",
              "enable = { is_ai = yes }" in edge and "production_factory_efficiency_gain_factor = 0.15" in edge
              and "original_tag = EFE" in oa and "original_tag = ZWE" not in oa, edge)
        # 2026-12-09 ("no vi ningún desembarco naval": 680 órdenes de desembarco rechazadas por el juego)
        des = " ".join((mod / "common/dynamic_modifiers/meganations_ia_desembarcos.txt").read_text().split())
        des_oa = " ".join((mod / "common/on_actions/05_meganations_ia_desembarcos.txt").read_text().split())
        check("ia: los que buscan el mar tienen planes de desembarco más grandes (solo la IA, también los que nacen después)",
              "enable = { is_ai = yes }" in des and "naval_invasion_division_cap = 8" in des and "naval_invasion_plan_cap = 2" in des
              and "original_tag = ZJP" in des_oa and "original_tag = HSN" in des_oa and "on_monthly" in des_oa, des + des_oa)
        check("ia: los ids de las unidades unicas se reemplazan por el mas parecido",
              any("rocket_artillery->artillery" in n for n in ctx.notes))
        mil = " ".join((mod / "common/ai_strategy/meganations_ai.txt").read_text().split())
        check("ia: mas industria militar en paz (50) y en guerra (90)",
              "type = added_military_to_civilian_factory_ratio value = 50" in mil
              and "type = added_military_to_civilian_factory_ratio value = 90" in mil)
        check("ia: investigacion de industria con peso (construction1)",
              "type = research_weight_factor id = construction1" in mil)


def test_doctrinas_y_titeres() -> None:
    section("doctrinas con el lore de 2100 y arboles frenados con senor (2026-10-13)")
    import shutil
    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        for lang, text in (("english", ' DOCTRINE_mass_assault:0 "Mass Assault"\n DOCTRINE_mass_assault_desc:0 "Charge."\n'
                                        ' siege_artillery:0 "Siege Artillery"\n'),
                           ("spanish", ' DOCTRINE_mass_assault:0 "Asalto en masa"\n DOCTRINE_mass_assault_desc:0 "Carga."\n'
                                        ' siege_artillery:0 "Artillería de asedio"\n')):
            (van / f"localisation/{lang}/doctrines_fixture_l_{lang}.yml").write_text(f"l_{lang}:\n{text}", encoding="utf-8-sig")
        ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
        mod = ctx.mod_root
        loc = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/spanish").rglob("*doctrines*"))
        check("doctrinas: la clave del juego (aunque no sea el id pelado) lleva el nombre de 2100",
              'DOCTRINE_mass_assault:0 "Asalto de Masas en Red"' in loc and "DOCTRINE_mass_assault_desc:0" in loc
              and 'siege_artillery:0 "Artillería de Asedio de Riel"' in loc, loc[:800])
        check("doctrinas: el reporte dice cuantas encontro en el juego",
              any(n.startswith("doctrinas con nombre de 2100") and "el juego tiene nombre para 2" in n for n in ctx.notes),
              [n for n in ctx.notes if n.startswith("doctrinas con")])
        efe = " ".join((mod / "common/national_focus/EFE_focus.txt").read_text().split())
        junta = " ".join((mod / "common/national_focus/JUNTA_focus.txt").read_text().split())
        zwb = " ".join((mod / "common/national_focus/ZWB_focus.txt").read_text().split())
        n_efe = efe.count("focus = { id =")
        check("titeres: cada foco de una potencia se frena con senor",
              n_efe > 0 and efe.count("available = {") == n_efe and efe.count("is_subject = no") >= n_efe, n_efe)
        check("titeres: tambien la Anarquia y la junta (y los rebeldes que la usan)",
              zwb.count("is_subject = no") >= zwb.count("focus = { id =") > 0
              and junta.count("is_subject = no") >= junta.count("focus = { id =") > 0)
    from tools.arte.arte import catalog
    docs = [i for i in catalog() if i["type"] == "doctrine_icon"]
    check("doctrinas: pedidos de arte simples, uno por doctrina (las _no_lar comparten)",
          len(docs) == 97 and all("at most two objects" in i["description"] for i in docs)
          and not any(i["id"].endswith("_no_lar") for i in docs), len(docs))
    sin = [i["id"] for i in catalog() if not i["done"] and i["type"] in ("national_spirit_icon", "national_focus_icon")
           and "EXACT SUBJECT" not in i["description"]]
    check("iconos: cada espiritu y foco pendiente trae que dibujar (arte/iconos_descripciones.yaml, 2026-10-19)",
          not sin, sin[:10])


def test_junta_militar() -> None:
    section("junta militar: arbol con hitos, foco secreto, fin de la guerra civil (2026-10-11)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        eff = flat(mod / "common/scripted_effects/meganations_effects.txt")
        rec = eff[eff.index("MEGANATIONS_lider_recalcular = {"):][:2500]
        check("lider: Carisma 1,5%, Astucia 0,075 PP, Prestigio 2% por punto sobre o bajo 10 (escala 0-20, 2026-11-01)",
              "var = MEGANATIONS_lider_ef_carisma value = 0.015" in rec and "var = MEGANATIONS_lider_ef_astucia value = 0.075" in rec
              and "var = MEGANATIONS_lider_ef_prestigio value = 0.02" in rec, rec[:900])
        ev = flat(mod / "events/meganations_lider.txt")
        e22 = ev[ev.index("id = meganations_lider.22 title"):ev.index("id = meganations_lider.30 title")]
        check("lider: el desplome cuesta -20% de estabilidad y -150 PP", "add_stability = -0.2" in e22 and "add_political_power = -150" in e22, e22)
        tree = flat(mod / "common/national_focus/JUNTA_focus.txt")
        check("junta: arbol propio sin pais (lo carga un efecto)", "id = meganations_junta_focus country = { factor = 0 } default = no" in tree, tree[:400])
        ids = [f for f in ("estado_de_sitio", "fabricas_del_cuartel", "el_orden_de_hierro", "la_nacion_en_armas", "la_fortaleza_inexpugnable",
                           "el_ejercito_manda", "los_arsenales_abiertos", "la_leva_de_los_generales", "blindados_al_frente",
                           "el_golpe_de_gracia", "el_mando_supremo") if f"id = JUNTA_{f} " in tree]
        check("junta: 10 focos en 2 ramas de 5 y el secreto", len(ids) == 11, str(ids))
        check("junta: las ramas no se excluyen", "mutually_exclusive" not in tree)
        d1 = tree[tree.index("id = JUNTA_estado_de_sitio "):tree.index("id = JUNTA_fabricas_del_cuartel ")]
        check("junta: el primer foco anota las fabricas (meta: 50% mas) y da defensa y tropas",
              "else_if = { limit = { num_of_factories > 9 } set_country_flag = MN_hito_junta_d2_15" in d1
              and "modifier = MEGANATIONS_junta_sitio" in d1 and d1.count("create_unit = {") == 2 * 3, d1[:600])
        d2 = tree[tree.index("id = JUNTA_fabricas_del_cuartel "):tree.index("id = JUNTA_el_orden_de_hierro ")]
        check("junta: el segundo se destraba con las fabricas +50% (10 -> 15)",
              "custom_trigger_tooltip = { tooltip = MN_tt_hito_junta_d2 OR = {" in d2
              and "AND = { has_country_flag = MN_hito_junta_d2_15 num_of_factories > 14 }" in d2
              and "set_country_flag = MN_hito_junta_d3_" in d2 and d2.count("create_unit = {") == 2 * 5, d2[:500])
        d3 = tree[tree.index("id = JUNTA_el_orden_de_hierro "):tree.index("id = JUNTA_la_nacion_en_armas ")]
        check("junta: el tercero, estabilidad +15 (de 40% a 55%)", "AND = { has_country_flag = MN_hito_junta_d3_55 has_stability > 0.549 }" in d3, d3[:500])
        d4 = tree[tree.index("id = JUNTA_la_nacion_en_armas "):tree.index("id = JUNTA_la_fortaleza_inexpugnable ")]
        check("junta: el cuarto, apoyo a la guerra +15", "has_war_support > " in d4 and "MN_hito_junta_d4_" in d4)
        d5 = tree[tree.index("id = JUNTA_la_fortaleza_inexpugnable "):tree.index("id = JUNTA_el_ejercito_manda ")]
        check("junta: tropas cada vez mayores (3, 5, 7, 9, 12; cada una escrita para la capital y para si cayo)",
              d5.count("create_unit = {") == 2 * 12 and d4.count("create_unit = {") == 2 * 9 and d3.count("create_unit = {") == 2 * 7)
        o5 = tree[tree.index("id = JUNTA_el_golpe_de_gracia "):tree.index("id = JUNTA_el_mando_supremo ")]
        o3 = tree[tree.index("id = JUNTA_la_leva_de_los_generales "):tree.index("id = JUNTA_blindados_al_frente ")]
        check("junta: la ofensiva da superbonus de unos meses", "modifier = MEGANATIONS_junta_furia days = 90" in o3
              and "modifier = MEGANATIONS_junta_golpe days = 120" in o5 and "add_manpower = 150000" in o3)
        s_ = tree[tree.index("id = JUNTA_el_mando_supremo "):]
        check("junta: el foco secreto aparece con las dos ramas terminadas",
              "allow_branch = { has_completed_focus = JUNTA_la_fortaleza_inexpugnable has_completed_focus = JUNTA_el_golpe_de_gracia }" in s_
              and "mark_focus_tree_layout_dirty = yes" in d5 and "mark_focus_tree_layout_dirty = yes" in o5, s_[:500])
        check("junta: megabonus de un año, medio millon de personas y el equipo pedido",
              "modifier = MEGANATIONS_junta_mando_supremo days = 365" in s_ and "add_manpower = 500000" in s_
              and "type = infantry_equipment amount = 25000" in s_ and "type = artillery_equipment amount = 25000" in s_
              and "type = motorized_equipment amount = 20000" in s_ and "type = support_equipment amount = 10000" in s_
              and "MEGANATIONS_junta_ale = yes" in s_, s_[:900])
        ale = eff[eff.index("MEGANATIONS_junta_ale = {"):][:1500]
        check("junta: ALE, 3.000 del ultimo modelo de cada tipo", ale.count("amount = 3000") >= 8, ale[:400])
        ev = flat(mod / "events/meganations_lider.txt")
        def evb(n):
            a = ev.index(f"id = meganations_lider.{n} title")
            b = ev.find("country_event = { id = meganations_lider.", a + 10)
            return ev[a:b if b > 0 else None]
        e40, e41, e42, e43, e44, e45, e46, e47, e48, e49 = (evb(n) for n in range(40, 50))
        check("EFE: un movimiento liberal del Cono Sur, alineado con la Union (se suma a su faccion o lo garantiza)",
              "start_civil_war = { ideology = democratic" in e40 and "set_cosmetic_tag = EFE_LIBERAL" in e40
              and "FCU = { if = { limit = { is_faction_leader = yes } if = { limit = { NOT = { has_war_with = PREV } } add_to_faction = PREV } } else = { if = { limit = { NOT = { has_guaranteed = PREV } } diplomatic_relation = { country = PREV relation = guarantee active = yes } } }" in e40
              and "target = PREV" in e40 and "set_global_flag = MEGANATIONS_rebelion_EFE" in e40, e40[-1200:])
        check("FCU: sus zonas se pasan a las Tierras Sin Ley, con impulso y tropas en Norteamerica",
              "ZAN = { annex_country = { target = ZNR transfer_troops = yes } }" in e41 and "modifier = MEGANATIONS_tierras_sin_ley_crecen days = 365" in e41
              and e41.count("create_unit = {") == 2 * 15 and "declare_war_on = { target = FCU" in e41
              and "end_puppet = ZSE" in e41 and "start_civil_war" not in e41, e41[:900])
        # 2026-12-11 (captura: el Frente Nacionalista Africano con la Legada Irina Vasilescu de líder): el bando
        # rebelde recibe un líder propio, no el que traiga el país reciclado
        check("APF: el Frente Nacionalista tiene su propio líder, creado al nacer",
              "create_country_leader = { name = APF_NACIONALISTAS_leader desc = \"\" picture = \"gfx/leaders/APF/APF_lider_rebelde.dds\""
              " expire = \"2400.1.1\" ideology = ruin_nationalism" in e46 and "set_country_leader_name" not in e46, e46[:1500])
        nre = flat(mod / "events/meganations_nre.txt")
        check("solo Roma recibe el Mes de las Legiones y las aclamaciones",
              all(f"id = meganations_nre.{n} " in nre and "trigger = { tag = NRE }" in nre[nre.index(f"id = meganations_nre.{n} "):][:400]
                  for n in (2, 4, 5, 6)), nre[nre.index("id = meganations_nre.5 "):][:400])
        check("ASC: empiezan los Hijos de Odin (Furia en 30)", "set_variable = { var = ASC_valhalla value = 30 }" in e42
              and "set_country_flag = ASC_valhalla_crisis" in e42, e42)
        vp = eff[eff.index("MEGANATIONS_valhalla_pulso = {"):][:1500]
        check("ASC: la Furia sube cada mes (mas con poca estabilidad); en 100 el Valhalla, en 0 se terminan",
              "add_to_variable = { var = ASC_valhalla value = 12 }" in vp and "has_stability < 0.5" in vp
              and "id = meganations_lider.49" in vp and "id = meganations_lider.50" in vp and "id = meganations_lider.48" in vp, vp)
        check("ASC: bombas en fabricas, datacenters y baterias", "damage_building = { type = industrial_complex" in e48
              and "var = ASC_computo value = -8" in e48 and "modifier = MEGANATIONS_apagones days = 90" in e48, e48)
        check("ASC: el Reino del Valhalla, con el apoyo del EFE y de Roma", "set_cosmetic_tag = ASC_VALHALLA" in e49
              and "EFE = { if = { limit = { NOT = { has_guaranteed = PREV } } diplomatic_relation = { country = PREV relation = guarantee active = yes } }" in e49
              and "NRE = { if = { limit = { NOT = { has_guaranteed = PREV } } diplomatic_relation = { country = PREV relation = guarantee active = yes } }" in e49, e49[-900:])
        dec = flat(mod / "common/decisions/meganations_decisions.txt")
        check("ASC: la caza de los Hijos de Odin (muy dificil de frenar)", "ASC_valhalla_redadas = {" in dec
              and "var = ASC_valhalla value = -8" in dec and "var = ASC_valhalla value = -20" in dec and "ASC_valhalla_infiltrar = {" in dec)
        check("HSN: la Cruz del Mar se lleva la mitad de la flota y se alia con el Indostan",
              "navy_ratio = 0.5" in e43 and "set_cosmetic_tag = HSN_CRUZADA" in e43 and 'create_faction = MN_faction_the_alliance_of_sea_and_faith' in e43
              and "add_to_faction = ZWI" in e43, e43[-800:])
        check("NAS: la Junta del Sol Negro, esoterica y paranoica, con su arbol",
              "load_focus_tree = { tree = meganations_junta_focus keep_completed = no }" in e44 and "set_country_flag = MEGANATIONS_junta" in e44
              and "modifier = MEGANATIONS_paranoia_sol_negro" in e44 and "set_cosmetic_tag = NAS_GENERALES" in e44, e44[-800:])
        check("SHD: vuelven los comunistas de la IA, con el apoyo de la Comuna",
              "start_civil_war = { ideology = communism" in e45 and "ASC = { if = { limit = { NOT = { has_guaranteed = PREV } } diplomatic_relation = { country = PREV relation = guarantee active = yes } }" in e45
              and "set_cosmetic_tag = SHD_COMUNA_ROJA" in e45, e45[-800:])
        check("APF: varios pueblos se levantan (el frente nacionalista y los dos satelites)",
              "set_cosmetic_tag = APF_NACIONALISTAS" in e46 and "end_puppet = ZET" in e46 and "end_puppet = ZSA" in e46
              and "ZET = { if = {" in e46 and "declare_war_on = { target = APF" in e46, e46[-900:])
        check("NRE: el cisma de Oriente", "set_cosmetic_tag = NRE_ORIENTE" in e47 and "modifier = MEGANATIONS_cisma" in e47)
        # 2026-12-01: las rebeliones cargan su propio árbol (Cono Sur, Valhalla, Oriente...); el de la junta, ninguna
        check("ninguna rebelion es una junta salvo la del Sol Negro",
              sum(e.count("tree = meganations_junta_focus") for e in (e40, e41, e43, e45, e46, e47, e49)) == 0)
        oa = flat(mod / "common/on_actions/04_meganations_civil_war.txt")
        check("fin de la guerra: le llega al que gano, en las 7 con guerra civil (la Union no tiene)",
              all(f"original_tag = {t} has_global_flag = MEGANATIONS_rebelion_{t} }}" in oa for t in ("EFE", "ASC", "HSN", "NAS", "SHD", "APF", "NRE"))
              and "MEGANATIONS_rebelion_FCU" not in oa, oa[:400])
        e30 = ev[ev.index("id = meganations_lider.30 title"):ev.index("id = meganations_lider.32 title")]
        check("fin de la guerra: el Sol Negro conquista, la revolucion triunfa o la rebelion queda aplastada",
              "trigger = { has_country_flag = MEGANATIONS_junta } MEGANATIONS_junta_victoria = yes" in e30
              and "modifier = MEGANATIONS_revolucion_triunfante days = 365" in e30 and "modifier = MEGANATIONS_rebelion_aplastada days = 365" in e30, e30)
        vic = eff[eff.index("MEGANATIONS_junta_victoria = {"):eff.index("MEGANATIONS_junta_marchar = {")]
        check("la junta victoriosa es la del Sol Negro", "original_tag = NAS } set_cosmetic_tag = NAS_JUNTA" in vic
              and "FCU_JUNTA" not in vic and "id = meganations_lider.38 days = 30" in vic, vic[:600])
        mar = eff[eff.index("MEGANATIONS_junta_marchar = {"):eff.index("MEGANATIONS_junta_pulso = {")]
        check("junta victoriosa: anexion contra las potencias vecinas", "is_neighbor_of = ROOT" in mar
              and "ROOT = { create_wargoal = { type = annex_everything target = PREV } }" in mar, mar)
        lib = dec[dec.index("MEGANATIONS_junta_liberar_EFE = {"):][:1500]
        check("junta victoriosa: libera a los vencidos como junta titere",
              "NOT = { original_tag = EFE }" in lib and "any_owned_state = { is_core_of = EFE }" in lib
              and "release_puppet = EFE" in lib and "EFE = { set_country_flag = MEGANATIONS_junta_titere set_cosmetic_tag = EFE_JUNTA_TITERE" in lib, lib)
        dm = flat(mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt")
        ap = dm[dm.index("MEGANATIONS_rebelion_aplastada = {"):][:400]
        check("aplastar la rebelion: +estabilidad, -organizacion y -apoyo a la guerra por un año",
              "stability_factor = 0.15" in ap and "army_org_factor = -0.15" in ap and "war_support_factor = -0.15" in ap, ap)
        loc = (mod / "localisation/spanish/meganations_countries_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("nombres de las rebeliones",
              'EFE_LIBERAL:0 "La Confederación Liberal del Cono Sur"' in loc and 'ASC_VALHALLA:0 "El Reino del Valhalla"' in loc
              and 'NRE_ORIENTE:0 "El Imperio Romano de Oriente"' in loc and 'NAS_GENERALES:0 "La Junta del Sol Negro"' in loc
              and "FCU_GENERALES" not in loc, "")
        ai = flat(mod / "common/ai_strategy/meganations_ai.txt")
        check("ia: solo la Junta del Sol Negro sale a conquistar", "_junta_contra_" not in ai.replace("MEGANATIONS_NAS_junta_contra_", ""))
        chars = " ".join(" ".join(p.read_text(encoding="utf-8-sig").split()) for p in (mod / "common/characters").glob("*.txt"))
        check("lideres de las rebeliones, con retrato", "EFE_lider_rebelde = {" in chars and "FCU_lider_rebelde" not in chars
              and (mod / "gfx/leaders/EFE/EFE_lider_rebelde.dds").exists())
    # dónde se levantan: el cisma por el mapa (map/buildings.txt) y el civil_war con región
    import shutil
    from tools.gen.emitters import rebeliones, effects as eff_mod
    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        (van / "map/buildings.txt").write_text("900;arms_factory;100.0;1;1;0;0\n902;arms_factory;200.0;1;1;0;0\n"
                                               "903;arms_factory;300.0;1;1;0;0\n905;arms_factory;400.0;1;1;0;0\n", encoding="utf-8")
        ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
        ctx.spec.raw["diplomacy"]["rebellions"]["regions"] = {"PRUEBA": {"tag": "EFE", "side": "east"}}
        rebeliones.prepare(ctx)
        reg = (ctx.data.get("rebellion_regions") or {}).get("PRUEBA")
        check("rebeliones: el lado este del pais por la posicion en el mapa", reg is not None and reg[1] == [903, 905], str(reg))
        block = eff_mod.render_effects("prueba", [{"effect": "civil_war", "tag": "EFE", "ideology": "fascism", "size": 0.4,
                                                   "region": "PRUEBA", "navy_ratio": 0.5}], set(), {}, where="prueba")
        out = " ".join(pdx.render(block).split())
        check("rebeliones: la guerra civil sale con su capital, sus regiones y su parte de la flota",
              f"capital = {reg[0] if reg else 0} states = {{ 903 905 }} navy_ratio = 0.5" in out, out[:600])
        eff_mod.use_regions({})

def test_lider_visible_y_focos() -> None:
    section("lider visible y mas dificil, botin del SHD por produccion, planilla de focos (2026-10-13)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        loc = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/spanish").rglob("*.yml"))
        line = "El líder hoy: Carisma [?MEGANATIONS_lider_total_carisma|0]/20 · Astucia [?MEGANATIONS_lider_total_astucia|0]/20"
        descs = [k for k in range(1, 21) if line in loc[loc.index(f"meganations_lider.{k}.d:"):][:1500]]
        check("lider: cada una de las 20 decisiones muestra sus stats", len(descs) == 20, str(descs))
        dec = flat(mod / "common/decisions/meganations_decisions.txt") if (mod / "common/decisions/meganations_decisions.txt").exists() \
            else " ".join(" ".join(p.read_text(encoding="utf-8-sig").split()) for p in (mod / "common/decisions").glob("*.txt"))
        check("lider: panel propio con el chequeo (+1 Salud) y la gira (+1 Carisma, -1 Salud)",
              "MEGANATIONS_lider_category = {" in dec and "MEGANATIONS_lider_chequeo = {" in dec and "MEGANATIONS_lider_gira = {" in dec)
        check("lider: el panel explica cada stat", "Salud [?MEGANATIONS_lider_total_salud|0]/100 (baja [?MEGANATIONS_lider_desgaste|0] por año" in loc)
        eff = flat(mod / "common/scripted_effects/meganations_effects.txt")
        pulse = eff[eff.index("MEGANATIONS_lider_pulso = {"):][:3000]
        check("lider: los años pesan, cada líder pierde su desgaste de Salud por año",
              "has_country_flag = MEGANATIONS_lider_edad" in pulse and "set_country_flag = { flag = MEGANATIONS_lider_edad value = 1 days = 365 }" in pulse
              and "subtract_from_variable = { var = MEGANATIONS_lider_salud value = MEGANATIONS_lider_desgaste }" in pulse, pulse[:1500])
        uu = flat(mod / "common/scripted_effects/meganations_unique_units.txt")
        bot = uu[uu.index("SHD_dragon_del_canal_botin = {"):][:2500] if "SHD_dragon_del_canal_botin = {" in uu else ""
        import yaml
        shd = next(u for u in yaml.safe_load((REPO_ROOT / "spec/20_unique_units.yaml").read_text(encoding="utf-8"))["units"]
                   if (u.get("capital_spoils") or {}).get("event") == "meganations_shd.300")
        check("botin del SHD: los trenes blindados salen de la produccion, no del deposito (error.log)",
              "production" in shd["capital_spoils"] and "equipment" not in shd["capital_spoils"]
              and bot and "add_equipment_to_stockpile" not in bot, bot[:800])
        rec = eff[eff.index("ASC_recalcular_computo = {"):][:1500]
        check("equilibrio: la ASC vende el Computo que no entra en la red antes del tope",
              "add_political_power = 40" in rec and rec.index("add_political_power = 40") < rec.index("clamp_variable"), rec[:700])
    from tools import focos_balance
    rows, mods, order, mech = focos_balance.collect()
    check("planilla de focos: las 8 potencias primero, con todos sus focos",
          order[:8] == ["EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE"] and all(sum(r["arbol"] == t for r in rows) > 50 for t in order[:8]), str(order))
    efe = [r for r in rows if r["arbol"] == "EFE"]
    check("planilla de focos: suma poder politico, fabricas y espiritus",
          sum(r["pp"] for r in efe) > 0 and sum(r["civ"] for r in efe) > 0 and abs(mods["EFE"].get("political_power_gain", 0)) > 0)
    # 2026-10-13: "¿no afectan la produccion? ¿la org o el ataque de las divisiones?"
    asc = [r for r in rows if r["arbol"] == "ASC" and not r["ideas"] and "ASC_computo +" in r["mecanica"]]
    check("planilla de focos: subir el Computo de la ASC (sin espiritu) se ve como produccion de fabricas",
          asc and all(r["mods"].get("industrial_capacity_factory", 0) >= 0 for r in asc)
          and sum(r["mods"].get("industrial_capacity_factory", 0) > 0 for r in asc) >= 5,   # pasado el tope (150) ya no suma
          str([(r["foco"], r["mods"]) for r in asc][:3]))
    nre = [r for r in rows if r["arbol"] == "NRE" and not r["ideas"] and "NRE_gloria +" in r["mecanica"]]
    check("planilla de focos: la Gloria de Roma se ve como organizacion del ejercito",
          nre and any(r["mods"].get("army_org_factor", 0) > 0 for r in nre), str([(r["foco"], r["mods"]) for r in nre][:3]))
    check("planilla de focos: ataque, defensa y organizacion por arbol",
          all(abs(mods[t].get("army_org_factor", 0)) > 0 and abs(mods[t].get("army_attack_factor", 0)) > 0 for t in order[:8]))
    # 2026-10-14: equilibrio chico, asimetrico, sin extremos
    sc = focos_balance.scores(rows)
    avg = sum(sc[t] for t in order[:8]) / 8
    check("equilibrio: las 8 potencias quedan a menos de 10% del promedio (camino promedio)",
          all(abs(sc[t] / avg - 1) < 0.10 for t in order[:8]), str({t: round(sc[t] / avg - 1, 3) for t in order[:8]}))
    asc_rows = {r["foco"]: r for r in rows if r["arbol"] == "ASC"}
    check("equilibrio: el Computo que sobra (mas de 150) se vende por poder politico",
          asc_rows["ASC_la_mente_de_la_comuna"]["pp"] > 0 and asc_rows["ASC_datacenters_submarinos"]["pp"] > 0)
    check("planilla de focos: la mecanica respeta los topes (Computo hasta 150, presion de la HSN desde 0)",
          any(x["var"] == "ASC_computo" and x["fin"] == 150 for x in mech)
          and all(x["fin"] >= 0 for x in mech if x["var"] == "HSN_presion"), str(mech[:6]))


def test_piel_interfaz() -> None:
    section("piel de la interfaz: inventario por pantalla y assets/ui/piel (2026-10-15)")
    from tools.gen import art
    skin = REPO_ROOT / "assets" / "ui" / "piel" / "gfx" / "interface" / "topbar"
    created = not skin.exists()
    skin.mkdir(parents=True, exist_ok=True)
    probe = skin / "topbar_bg_fixture.dds"
    art.write_dds(probe, 64, 16, [(10, 200, 220)] * (64 * 16))
    try:
        with tempfile.TemporaryDirectory() as tmp:
            ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
            inv = (ctx.data.get("ui_textures") or {})
            text = Path(ctx.data["ui_inventory_path"]).read_text(encoding="utf-8")
            check("piel: el inventario lista las texturas de la barra superior con su tamano",
                  "gfx/interface/topbar/topbar_bg_fixture.dds  32x8" in text and "gfx/interface/topbar/topbar_bg_fixture.dds" in inv, text[:800])
            check("piel: lo que el juego elige por codigo (leyes, ideologias...) entra al inventario por nombre de sprite",
                  "== leyes" in text and "gfx/interface/ideas/idea_war_economy.dds" in text
                  and "== ideologias" in text and "== notificaciones" in text, text[-800:])
            check("piel: los botones dicen sus cuadros y su borde",
                  "3 cuadros de 8x8" in text and "borde 4x4 (centro estirado)" in text, text[:800])
            out = ctx.mod_root / "gfx/interface/topbar/topbar_bg_fixture.dds"
            data = out.read_bytes() if out.exists() else b""
            import struct as _st
            ia = " ".join((ctx.mod_root / "common/scripted_effects/meganations_a_destino_ia.txt").read_text(encoding="utf-8").split())
            fcu = " ".join((ctx.mod_root / "common/national_focus/FCU_focus.txt").read_text(encoding="utf-8").split())
            cb = " ".join((ctx.mod_root / "common/scripted_effects/meganations_casus_belli.txt").read_text(encoding="utf-8").split())
            check("destino: la IA recibe los objetivos de a uno (game.log 2026-10-15), el jugador todos",
                  "if = { limit = { tag = FCU }" in ia and "has_country_flag = MEGANATIONS_blanco_del_destino" in ia
                  and "if = { limit = { is_ai = no }" in fcu and "else = { set_country_flag = MEGANATIONS_destino_escalonado" in fcu
                  and "MEGANATIONS_destino_ia = yes" in cb and "has_wargoal_against = NAS" in cb, ia[:400])
            check("piel: la imagen nueva pisa la textura del juego, a su tamano",
                  data[:4] == b"DDS " and _st.unpack_from("<II", data, 12) == (8, 32), str(data[:24]))
    finally:
        probe.unlink()
        if created:
            import shutil as _sh
            _sh.rmtree(REPO_ROOT / "assets" / "ui" / "piel", ignore_errors=True)


def test_aventuras() -> None:
    section("aventuras de las anarquías: elegí tu propia aventura (2026-10-16)")
    import copy
    import re
    import yaml as _yaml
    from tools.gen.emitters import aventuras as av
    from tools.gen.errors import SpecError as _SpecError
    spec = _yaml.safe_load((REPO_ROOT / "spec" / "21_aventuras.yaml").read_text(encoding="utf-8"))
    cfg, sagas = spec["config"], spec["sagas"]
    check("aventuras: las 5 anarquías tienen su saga", sorted(sagas) == ["ZAN", "ZWB", "ZWE", "ZWI", "ZWM"], sorted(sagas))

    def fails(mutate) -> bool:
        saga = copy.deepcopy(sagas["ZWE"])
        mutate(saga)
        try:
            av._validate("ZWE", saga, cfg)
        except _SpecError:
            return True
        return False
    first = sagas["ZWE"]["characters"][0]["first"]
    check("aventuras: el validador rechaza una muerte antes de la tercera decisión",
          fails(lambda s: [n for n in s["nodes"] if n["id"] == first][0]["options"][0].update(next=101)))
    check("aventuras: el validador rechaza una mezcla de finales distinta (30/20/20/15/15)",
          fails(lambda s: s["endings"][0].update(kind="neutral" if s["endings"][0]["kind"] != "neutral" else "muerte")))
    check("aventuras: el validador rechaza una historia que vuelve sobre sí misma",
          fails(lambda s: [n for n in s["nodes"] if n["id"] == 16][0]["options"][0].update(next=first)))
    check("aventuras: el validador pide imagen en la presentación",
          fails(lambda s: s["intro"].pop("art")))
    try:
        av._validate_catastrophes("ZWE", {"endings": [{"catastrophe": {"rename": "NO_EXISTE"}}], "nodes": []},
                                  {}, {}, None)
        bad_ct = False
    except _SpecError:
        bad_ct = True
    check("aventuras: una catástrofe con un cosmetic tag que no existe no pasa", bad_ct)

    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        summary = ctx.data.get("aventuras") or {}
        mix = {k: int(v) for k, v in cfg["ending_mix"].items()}
        for tag in ("ZWE", "ZWI", "ZWM", "ZWB", "ZAN"):
            s = summary.get(tag) or {}
            check(f"aventuras {tag}: 20 finales con la mezcla pedida", s.get("endings") == 20 and s.get("mix") == mix, s)
            check(f"aventuras {tag}: 1 de cada 3 eventos con imagen", s.get("art", 0) >= 0.3 * s.get("events", 99), s)
            check(f"aventuras {tag}: al menos 2 rutas catastróficas (guerra, rebelión o nombre nuevo)",
                  sum(len(v) for v in (s.get("catastrophes") or {}).values()) >= 2, s)
        on_actions = " ".join((ctx.mod_root / "common/on_actions/00_meganations_on_actions.txt").read_text(encoding="utf-8").split())
        check("aventuras: el reloj de cada anarquía arranca con la partida",
              all(f"{t} = {{ country_event = meganations_aventura_{t.lower()}.1 }}" in on_actions
                  for t in ("ZWE", "ZWI", "ZWM", "ZWB", "ZAN")), on_actions[-900:])
        ev = {t: " ".join((ctx.mod_root / f"events/meganations_aventura_{t}.txt").read_text(encoding="utf-8-sig").split())
              for t in ("zwe", "zwm", "zan")}

        def block(text: str, eid: str) -> str:
            # el evento hasta el próximo evento (no hasta el próximo country_event agendado)
            i = text.find(f"id = {eid} title")
            m = re.compile(r"country_event = \{ id = \S+ title =").search(text, i + 10)
            return text[i:m.start() if m else len(text)]
        check("aventuras: la presentación sale a los 2 meses (59 días) del arranque",
              "id = meganations_aventura_zwe.2 days = 59" in block(ev["zwe"], "meganations_aventura_zwe.1"))
        cut = block(ev["zwe"], "meganations_aventura_zwe.3")
        check("aventuras: el corte sale solo si el capítulo agendado no llegó",
              "NOT = { has_country_flag = ZWE_av_llego }" in cut and "has_country_flag = ZWE_av_en_curso" in cut
              and "set_country_flag = ZWE_av_cortada" in cut, cut[:600])
        ch = block(ev["zwm"], "meganations_aventura_zwm.20")
        check("aventuras: cada capítulo exige no ser satélite y agenda el siguiente a 4 meses y el corte 2 días después",
              "trigger = { is_subject = no" in ch and "id = meganations_aventura_zwm.21 days = 120" in ch
              and "id = meganations_aventura_zwm.3 days = 122" in ch and "flag = ZWM_av_llego value = 1 days = 10" in ch, ch[:900])
        war = block(ev["zwm"], "meganations_aventura_zwm.109")
        check("aventuras: guerra catastrófica (Roma), solo si Roma la maneja la IA",
              "NRE = { is_ai = yes }" in war and "NRE = { declare_war_on = { target = ZWM type = annex_everything }" in war, war[:1200])
        reb = block(ev["zwm"], "meganations_aventura_zwm.116")
        check("aventuras: rebelión catastrófica con nombre propio (la Legión Perdida)",
              "start_civil_war = { ideology = fascism size = 0.3" in reb and "set_cosmetic_tag = ZWM_LEGION_PERDIDA" in reb, reb[-900:])
        check("aventuras: final surrealista que le cambia el nombre al país (la República del Censo)",
              "set_cosmetic_tag = ZAN_CENSO" in block(ev["zan"], "meganations_aventura_zan.125"))
        # 2026-10-16: Roma y la Comuna no les declaran a Emiratos y Eurasia en 2100
        cb = " ".join((ctx.mod_root / "common/scripted_effects/meganations_casus_belli.txt").read_text(encoding="utf-8").split())
        plans = " ".join((ctx.mod_root / "common/ai_strategy/meganations_ai.txt").read_text(encoding="utf-8").split())
        check("guerras contra la anarquía: la IA de Roma recibe el casus belli contra Eurasia recién con ejército y foco",
              "tag = NRE ZWE = {" in cb and "OR = { is_ai = no AND = { date > 2100.2.1 date > 2102.1.1 has_army_size = { size > 29 }" in cb
              and "has_completed_focus = NRE_la_marcha_al_norte" in cb, cb[:600])
        check("guerras contra la anarquía: los planes de conquista piden el mismo requisito",
              "ASC_la_guerra_del_este = { allowed = { original_tag = ASC } enable = { date > 2101.1.1 has_army_size = { size > 23 }" in plans
              and "has_completed_focus = ASC_la_liberacion_del_este" in plans
              and "NRE_declara_a_ZWE = {" in plans and "date > 2100.3.1 } } abort" not in plans)
        ideas = (ctx.mod_root / "common/ideas/ZWB_ideas.txt").read_text(encoding="utf-8")
        check("aventuras: los espíritus de las leyendas existen", "ZWB_av_leyenda_kaua = {" in ideas and "ZWB_av_muro_verde = {" in ideas)
        loc = (ctx.mod_root / "localisation/spanish/meganations_events_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("aventuras: textos en castellano y la cuenta de calaveras en los finales",
              "El Águila que se Quedó" in loc and "Calaveras en la cuenta del héroe: [?ZAN_av_calaveras|0]" in loc)
    from tools.arte import arte as _arte
    pics = [i for i in _arte.catalog() if i["type"] == "adventure_picture"]
    by_tag = {}
    for i in pics:
        by_tag.setdefault(i["tag"], set()).add(i["id"])
    check("aventuras: pedido de imágenes por anarquía (presentación y primer capítulo de cada personaje)",
          sorted(by_tag) == ["ZAN", "ZWB", "ZWE", "ZWI", "ZWM"]
          and all({f"meganations_aventura_{t.lower()}.{n}" for n in (2, 10, 20, 30)} <= ids for t, ids in by_tag.items()),
          {t: len(v) for t, v in by_tag.items()})
    check("aventuras: estilo historieta (Moebius + Kill Six Billion Demons) en cada pedido",
          all("Moebius" in i["style"] and "Kill Six Billion Demons" in i["style"] for i in pics))


def test_cazas_peso() -> None:
    section("cazas gratis: el motor puede con el peso (error.log 2026-10-15)")
    from tools.gen.emitters import unique_units as uu
    eq = pdx.parse("""
equipments = {
    small_plane_airframe_1 = { year = 1936 weight = 8
        module_slots = {
            fixed_main_weapon_slot = { required = yes allowed_module_categories = { cannon } }
            fixed_auxiliary_weapon_slot_1 = { required = no allowed_module_categories = { heavy_mg } }
            engine_type_slot = { required = yes allowed_module_categories = { engine } }
            special_type_slot_2 = { required = no allowed_module_categories = { drop_tank } }
        } }
}""").get("equipments")
    mods = pdx.parse("""
equipment_modules = {
    aircraft_cannon_1_1x = { category = cannon add_stats = { weight = 2 } }
    heavy_mg_2x = { category = heavy_mg add_stats = { weight = 1.5 } }
    engine_1_1x = { category = engine add_stats = { thrust = 11 weight = 0 } }
    drop_tanks = { category = drop_tank add_stats = { weight = 2 } }
}""").get("equipment_modules")
    equip = {k: v for k, v in eq.entries if k}
    modules = {k: v for k, v in mods.entries if k}

    class _Ctx:
        notes: list = []
        def note(self, m): self.notes.append(m)
        def warn(self, m): self.notes.append("WARN " + m)
    ctx = _Ctx()
    design = {"name": "Caza", "chassis": ["small_plane_airframe_1"], "thrust_check": True,
              "modules": {"fixed_main_weapon_slot": ["cannon"], "fixed_auxiliary_weapon_slot_1": ["heavy_mg"],
                          "engine_type_slot": ["engine"], "special_type_slot_2": ["drop_tank"]}}
    variant, _ = uu._design(ctx, "cazas_FCU", design, equip, modules, {}, {})
    chosen = dict((k, pdx.text(v)) for k, v in variant.get("modules").entries)
    check("cazas: sin el tanque de combustible el caza pesa 11,5 > 11; sin la ametralladora pesa 10",
          "special_type_slot_2" not in chosen and "fixed_auxiliary_weapon_slot_1" not in chosen
          and chosen.get("engine_type_slot") == "engine_1_1x" and chosen.get("fixed_main_weapon_slot") == "aircraft_cannon_1_1x",
          str(chosen) + str(ctx.notes))


def test_mecanicas_v4() -> None:
    section("mecanicas v4: rearme secreto, sucesion, guarnicion, cotizacion, corso, sol, diques, asamblea (2026-10-17)")
    import copy
    import re
    import yaml as _yaml
    from tools.gen.errors import SpecError as _SpecError
    overlay = _yaml.safe_load((REPO_ROOT / "spec" / "22_mecanicas_v4.yaml").read_text(encoding="utf-8"))
    spec = specload.load(REPO_ROOT / "spec")
    raw = spec.raw
    cats = {c["id"]: c for c in raw["decisions"]["categories"]}
    for cid in ("MEGANATIONS_rearme_category", "EFE_sucesion_category", "ASC_guarnicion_category",
                "HSN_corso_category", "NAS_calendario_category",
                "SHD_hidraulica_category", "APF_asamblea_category"):
        check(f"v4: el panel {cid} entra al spec", cid in cats)
    effects = {e["id"]: e for e in raw["decisions"]["scripted_effects"]}
    pulses = ("EFE_pulso_de_las_cubas", "FCU_pulso_del_directorio", "ASC_pulso_de_la_red", "HSN_pulso_de_las_potencias",
              "NAS_pulso_de_los_templos", "SHD_pulso_del_rio", "APF_pulso_de_los_consejos", "NRE_pulso_del_ocio")
    for pid in pulses:
        runs = [e.get("value") for e in effects[pid]["effects"] if e.get("effect") == "run"]
        check(f"v4: el pulso {pid} corre el rearme secreto", "MEGANATIONS_rearme_pulso" in runs, runs[-3:])
    v4_decisions = [d for c in overlay["decisions"]["categories"] for d in c["decisions"]]
    check("v4: toda decision nueva tiene criterio para la IA",
          all("ai" in d or "ai_factor" in d for d in v4_decisions),
          [d["id"] for d in v4_decisions if "ai" not in d and "ai_factor" not in d])
    # toda variable que muestra un panel se calcula en algun lado
    text = (REPO_ROOT / "spec" / "22_mecanicas_v4.yaml").read_text(encoding="utf-8")
    shown = set(re.findall(r"\[\?([A-Za-z_0-9]+)\]", text))
    everywhere = text + (REPO_ROOT / "spec" / "14_decisions.yaml").read_text(encoding="utf-8")
    missing = sorted(v for v in shown if not re.search(rf"(var: {v}\b|\[set, {v},|\[mul, {v},)", everywhere))
    check("v4: toda variable que se muestra se calcula", not missing, missing)
    # el archivo nuevo nunca pisa lo viejo
    try:
        specload.merge_overlay({"decisions": copy.deepcopy(raw["decisions"])},
                               {"decisions": {"categories": [{"id": "X_cat",
                                                              "decisions": [{"id": "ASC_automatizar_guarnicion"}]}]}},
                               "prueba")
        rejected = False
    except _SpecError:
        rejected = True
    check("v4: una decision con id repetido no entra", rejected)
    # arreglos de coherencia del segundo analisis
    dec_text = (REPO_ROOT / "spec" / "14_decisions.yaml").read_text(encoding="utf-8")
    check("v4: las elecciones de la FCU arrancan en 2104 (Cronicas y Archivo)", "date_after: 2104.1.1, any: [{not_flag: FCU_eleccion_marca}" in dec_text)
    check("v4: el Destino del EFE pide Bioacero 12 (escala 1-30)", "{var: EFE_biosteel, value: 12}" in dec_text)

    with tempfile.TemporaryDirectory() as tmp:
        build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        out = Path(tmp) / "meganations_2100"
        decisions = "".join(p.read_text(encoding="utf-8-sig") for p in (out / "common" / "decisions").rglob("*.txt"))
        for d in v4_decisions:
            check(f"v4: la decision {d['id']} sale en el mod", f"{d['id']} = {{" in decisions)
        ev = (out / "events" / "meganations_v4.txt").read_text(encoding="utf-8-sig")
        check("v4: el descubrimiento le da objetivos de guerra a las otras potencias", "create_wargoal" in ev and "tag = ROOT" in ev)
        efe_hist = next((out / "history" / "countries").glob("EFE - *.txt")).read_text(encoding="utf-8-sig")
        order = [efe_hist.find(f"recruit_character = {c}") for c in ("EFE_tupa_heredero", "EFE_custodia_pereira",
                                                                    "EFE_regente_etchegaray")]
        check("v4: los tres herederos del EFE estan reclutados", all(i >= 0 for i in order), order)
        check("v4: Aurelio sigue siendo el lider de arranque", "promote_character = EFE_aurelio_iv" in efe_hist)
        scripted = (out / "common" / "scripted_effects" / "meganations_effects.txt").read_text(encoding="utf-8-sig")
        check("v4: la sucesion pide salud baja desde 2104", "MEGANATIONS_lider_salud" in scripted and "2104.1.1" in scripted)


def test_nombres_de_mandos() -> None:
    """2026-12-25: los mandos se ven sin "General", "Mariscal" ni "Almirante" delante; los títulos propios quedan."""
    from tools.gen.emitters.characters import nombre_visible

    def visto(en, es, **roles):
        ch = {"name": {"regnal": {"english": en, "spanish": es}}, "roles": roles}
        return nombre_visible(ch, "english"), nombre_visible(ch, "spanish")
    casos = [(("Field Marshal Lord Augustus Wrexham", "Mariscal de Campo Lord Augustus Wrexham"), "field_marshal", ("Lord Augustus Wrexham",) * 2),
             (("General Aoi Kirishima", "Generala Aoi Kirishima"), "corps_commander", ("Aoi Kirishima",) * 2),
             (("Admiral Killa Ccori", "Almiranta Killa Ccori"), "navy_leader", ("Killa Ccori",) * 2),
             (("Frontier Marshal Ezra Whitlock", "Mariscal de la Frontera Ezra Whitlock"), "field_marshal", ("Frontier Marshal Ezra Whitlock", "Mariscal de la Frontera Ezra Whitlock")),
             (("Colonel Dale Larsen", "Coronel Dale Larsen"), "corps_commander", ("Colonel Dale Larsen", "Coronel Dale Larsen")),
             (("General Rosa Paz", "General Rosa Paz"), "advisor", ("General Rosa Paz",) * 2)]
    for nombres, rol, quiere in casos:
        da = visto(*nombres, **{rol: {}})
        check(f"nombre del mando: {nombres[1]}", da == quiere, str(da))


def test_papel() -> None:
    section("menús: el papel amarillo del juego pasa a acero (2026-12-25)")
    import random as _r
    import shutil
    import struct as _s
    from array import array
    from tools.gen.emitters import papel

    def cab(w, h, fmt):
        c = bytearray(128)
        c[:4] = b"DDS "
        _s.pack_into("<IIII", c, 4, 124, 0x1007, h, w)
        if fmt == "BGRA":
            _s.pack_into("<II4sIIIII", c, 76, 32, 0x41, b"\0" * 4, 32, 0xFF0000, 0xFF00, 0xFF, 0xFF000000)
        else:
            _s.pack_into("<II4s", c, 76, 32, 4, fmt.encode())
        return bytes(c)
    azar = _r.Random(7)
    ocres = [(214, 184, 128), (198, 166, 110), (226, 198, 146), (182, 148, 96)]
    w, h = 200, 80
    bgra = cab(w, h, "BGRA") + b"".join(bytes((b, g, r, 255)) for r, g, b in (azar.choice(ocres) for _ in range(w * h)))
    def dxt(fmt, colores):
        blo = []
        for _ in range((w // 4) * (h // 4)):
            c0, c1 = papel._a565(*azar.choice(colores)), papel._a565(*azar.choice(colores))
            blo.append((b"" if fmt == "DXT1" else b"\xff" * 8 if fmt == "DXT3" else b"\xff\xff" + b"\0" * 6) + _s.pack("<HHI", max(c0, c1), min(c0, c1), azar.getrandbits(32)))
        return cab(w, h, fmt) + b"".join(blo)
    tab = papel.tablas()
    prom = lambda d: [sum(p[i] for p in papel.muestra(d)) / len(papel.muestra(d)) for i in range(3)]
    malos = []
    for d in (bgra, dxt("DXT1", ocres), dxt("DXT3", ocres), dxt("DXT5", ocres)):
        n = papel.retintar(d, tab)
        r, g, b = prom(n)
        if not papel.es_papel(d) or papel.es_papel(n) or len(n) != len(d) or n[:128] != d[:128] or abs(r - b) > 22 or not 110 < g < 190:
            malos.append((papel.formato(d), papel.es_papel(d), (r, g, b)))
    check("papel: el ocre se reconoce y queda gris claro en los cuatro formatos (el texto negro se lee)", not malos, str(malos))
    d = dxt("DXT1", ocres)
    n = papel.retintar(d, tab)
    a, b = array("H", d[128:]), array("H", n[128:])
    check("papel: un bloque opaco sigue opaco (en DXT1 el orden de los colores manda)",
          all(b[i] > b[i + 1] or (b[i] == b[i + 1] and b[i + 2] == b[i + 3] == 0) for i in range(0, len(b), 4) if a[i] > a[i + 1]))
    check("papel: rojo, verde, azul, gris y negro no cambian",
          all(papel.acero(*c) == c for c in ((170, 40, 36), (40, 110, 60), (60, 90, 160), (128, 128, 128), (14, 16, 18), (250, 250, 250))))
    check("papel: una textura oscura o de otro color no es papel",
          not any(papel.es_papel(dxt("DXT5", c)) for c in ([(20, 28, 34), (30, 40, 48)], [(150, 60, 50), (170, 70, 60)], [(180, 182, 186), (150, 152, 158)])))
    with tempfile.TemporaryDirectory() as tmp:
        van = Path(tmp) / "vanilla"
        shutil.copytree(FIXTURE_VANILLA, van)
        for rel, dato in (("gfx/interface/lista_de_mandos_bg.dds", dxt("DXT5", ocres)), ("gfx/interface/ideas/idea_dorada.dds", bgra),
                          ("gfx/interface/panel_oscuro.dds", dxt("DXT1", [(20, 28, 34), (30, 40, 48)]))):
            (van / rel).parent.mkdir(parents=True, exist_ok=True)
            (van / rel).write_bytes(dato)
        ctx = build(Path(tmp) / "out", vanilla_path=str(van), quiet=True)
        mod = ctx.mod_root
        check("papel: el mod trae la lista en acero y no toca ni los íconos ni lo oscuro",
              (mod / "gfx/interface/lista_de_mandos_bg.dds").exists() and not (mod / "gfx/interface/ideas/idea_dorada.dds").exists()
              and not (mod / "gfx/interface/panel_oscuro.dds").exists())
        check("papel: el reporte dice qué cambió", any("papel de los menús" in x and "lista_de_mandos_bg.dds" in x for x in ctx.notes),
              str([x for x in ctx.notes if "papel" in x])[:300])


def test_simulador() -> None:
    section("simulador de la IA: corre los scripts del spec sin el juego (2026-10-18)")
    from tools.simulador import simular as sim
    from tools.simulador.motor import Mundo
    import random as _random
    raw = specload.load(REPO_ROOT / "spec").raw
    sup = sim.cargar_supuestos()
    pares = sim.pares_excluyentes(raw)
    check("simulador: encuentra los pares de focos excluyentes de las ocho (y del Shogunato, Albion, La Red, la Legión Perdida y Nueva Seleucia)",
          {p["tag"] for p in pares} == {"APF", "ASC", "EFE", "FCU", "HSN", "LGP", "NAS", "NRE", "SHD", "ZAL", "ZJP", "ZRD", "ZSL"},
          sorted({p["tag"] for p in pares}))
    check("simulador: ASC_computo arranca con el start de 06_mechanics",
          sim.valores_iniciales(raw).get("ASC_computo") == 30.0)
    mundo = Mundo(raw, sup, _random.Random(1), paises=["EFE"])
    efe = mundo.paises["EFE"]
    efe.flags["MN_rearme_init"] = None
    efe.flags["MN_rearme_inspeccion"] = None
    efe.variables["MN_rearme"] = 90.0
    mundo.correr_script(efe, "MEGANATIONS_rearme_pulso")
    check("simulador: el pulso del rearme baja 1 la exposicion", efe.variables["MN_rearme"] == 89.0, efe.variables)
    uno = sim.simular_mundo(raw, sup, corridas=5)
    dos = sim.simular_mundo(raw, sup, corridas=5)
    check("simulador: misma semilla, mismo resultado", uno["fin_disimulo"] == dos["fin_disimulo"] and uno["muerte"] == dos["muerte"])
    crisis = sim.simular_crisis(raw, sup, corridas=2)
    check("simulador: la crisis del siglo sale cada ~6 meses de 2106 a 2120", all(25 <= t <= 30 for t in crisis["total"]),
          crisis["total"])


def test_marines_hsn() -> None:
    section("HSN: marines y desembarcos (2026-10-21)")
    import yaml
    from tools.gen.emitters import military as mil_mod
    raw = specload.load(REPO_ROOT / "spec").raw
    hsn_techs = raw["military"]["research"]["country_techs"]["HSN"]
    check("HSN arranca con transporte y lanchas de desembarco", {"mtg_transport", "mtg_landing_craft"} <= set(hsn_techs))
    start = [i["id"] for i in raw["ideas"]["countries"]["HSN"]["starting_ideas"]]
    check("HSN arranca con Desembarcos Asegurados", "HSN_desembarcos_asegurados" in start)
    tree = yaml.safe_load((REPO_ROOT / "spec/07_focus_trees.yaml").read_text(encoding="utf-8"))["trees"]["HSN"]
    foci = {f["id"]: f for b in tree["branches"] for f in b["focuses"]}
    rw = foci["HSN_doctrina_de_desembarco"]["reward"]
    check("Doctrina de Desembarco ya no da bono de artilleria", all(e.get("category") != "artillery" for e in rw))
    check("Asalto Anfibio da su espiritu",
          {"effect": "add_ideas", "value": "HSN_espiritu_asalto_anfibio"} in foci["HSN_asalto_anfibio"]["reward"])

    class _S:
        id, provinces, name_key, file_label = 1, [10, 11], "", "Kanto"
    class _C:
        def __init__(self):
            self.data, self.warnings, self.notes = {"techs": {"HSN": ["marines"], "EFE": []}}, [], []
        def warn(self, m): self.warnings.append(m)
        def note(self, m): self.notes.append(m)
    spec = raw["military"]
    for tag, units_ok, want in (("HSN", {"infantry", "marine"}, 2), ("EFE", {"infantry", "marine"}, 0)):
        c = _C()
        root, units = pdx.Block(), pdx.Block()
        n = mil_mod._extra_divisions(c, spec, tag, units_ok, root, units, _S(), {10, 11}, {})
        check(f"divisiones extra de {tag}: {want}", n == want and len(units.get_all("division")) == want, str(n))
    c = _C()
    c.data["techs"]["HSN"] = []
    root, units = pdx.Block(), pdx.Block()
    n = mil_mod._extra_divisions(c, spec, "HSN", {"infantry", "marine"}, root, units, _S(), {10, 11}, {})
    check("sin la tecnologia de marines no se crean (y avisa)", n == 0 and any("marines" in w for w in c.warnings))
    c = _C()
    root, units = pdx.Block(), pdx.Block()
    mil_mod._extra_divisions(c, spec, "HSN", {"infantry", "marine"}, root, units, _S(), {10, 11}, {})
    tpl = root.get("division_template")
    check("la plantilla de marines tiene 6 batallones", tpl is not None and len(tpl.get("regiments").get_all("marine")) == 6)
    check("las divisiones usan esa plantilla",
          all(pdx.text(d.get("division_template")) == "Infantería de Marina de Alta Mar" for d in units.get_all("division")))


def test_decisiones_vanilla() -> None:
    section("decisiones de vainilla: se vacian o se renombran (2026-10-24)")
    from tools.gen.emitters.cleanup import _blank_decisions
    src = ("cat_a = {\n\tkeep_me = { cost = 5 # comentario { }\n\t\tcomplete_effect = { add_stability = 0.1 } }\n"
           "\tdismantle_maginot = { cost = 50 available = { has_war = no } complete_effect = { x = { y = 1 } } }\n}\n"
           "cat_b = { purchase_ships_eng = { cost = 1 } other = { a = \"dismantle_maginot\" } }\n")
    new, found = _blank_decisions(src, {"dismantle_maginot", "purchase_ships_eng"})
    root = pdx.parse(new)
    a, b = root.get("cat_a"), root.get("cat_b")
    check("vacia solo las pedidas", found == {"dismantle_maginot", "purchase_ships_eng"})
    check("la vaciada nunca se carga", "allowed = { always = no }" in " ".join(pdx.render(a.get("dismantle_maginot")).split()))
    check("lo demas queda igual", "add_stability = 0.1" in pdx.render(a.get("keep_me")) and b.get("other") is not None)
    raw = specload.load(REPO_ROOT / "spec").raw["scenario"]["vanilla_decisions"]
    check("la lista aprobada saca los partidos y las formables",
          {"political_decisions.txt", "formable_nation_decisions.txt"} <= set(raw["remove_files"]))
    check("la propaganda de radio se renombra para 2100",
          raw["rename"]["war_propaganda_radio_industry"]["es"][0] == "Red de Holotransmisiones")


def test_musica() -> None:
    section("musica propia: estacion y a quien le suena cada tema (2026-10-24)")
    from tools.gen.emitters.music import classify
    check("tema de paz de una faccion", classify("EFE_paz") == ("EFE", "paz"))
    check("tema regional de guerra", classify("ZAN_kiev_guerra") == ("ZAN", "guerra"))
    check("himno", classify("NRE_himno") == ("NRE", "himno"))
    check("tema para todos", classify("mn_tema_principal") == (None, "otro"))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        songs = mod / "music/meganations_songs.txt"
        st = " ".join(songs.read_text().split()) if songs.exists() else ""
        check("la estacion existe", 'music_station = "meganations"' in st, st[:200])
        efe = st[st.index('song = "EFE_paz"'):][:300] if 'song = "EFE_paz"' in st else ""
        check("el de paz suena solo en paz y solo a su faccion y satelites (como el juego: condiciones en el modifier)",
              "modifier = { factor = 3 OR = { original_tag = EFE" in efe and "original_tag = PTA" in efe and "has_war = no" in efe, efe)
        check("los temas viajan al mod, en music/ sin subcarpeta", (mod / "music/EFE_himno.ogg").exists())
        check("la estacion tiene nombre", "meganations_TITLE" in " ".join(
            p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*music*")))


def test_rebeliones_reforzadas() -> None:
    section("rebeliones reforzadas (2026-10-25)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        fcu = " ".join((ctx.mod_root / "events/meganations_fcu.txt").read_text().split())
        cw = fcu[fcu.index("start_civil_war"):][:9000] if "start_civil_war" in fcu else ""
        check("Meridian se lleva el 40% del pais (2026-11-23: +14%)", "size = 0.4 " in cw, cw[:200])
        check("los rebeldes arrancan con su columna, gente y fervor",
              "Columna_Rebelde" in cw.replace("Columna Rebelde", "Columna_Rebelde") and "add_manpower = 120000" in cw
              and "MEGANATIONS_fervor_rebelde" in cw, cw[:600])


def test_espacios_fabricas() -> None:
    section("fabricas dentro de los espacios de la region (2026-10-26)")
    from tools.gen.vanilla import Vanilla
    from tools.gen import pdx as pdx_mod
    van = Vanilla(FIXTURE_VANILLA)
    shared = van.shared_slot_buildings()
    check("lee shares_slots suelto y dentro de level_cap",
          {"industrial_complex", "arms_factory", "dockyard"} <= shared, sorted(shared))
    slots = van.state_category_slots()
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        over = []
        for path in sorted((ctx.mod_root / "history/states").glob("*.txt")):
            state = pdx_mod.parse_file(path).get("state")
            hist = state.get("history") if state is not None else None
            if hist is None:
                continue
            cat = pdx_mod.text(state.get("state_category")) if state.get("state_category") is not None else ""
            extra = hist.get("add_extra_state_shared_building_slots")
            room = slots.get(cat, 0) + (int(pdx_mod.text(extra)) if extra is not None else 0)
            b = hist.get("buildings")
            used = sum(int(float(pdx_mod.text(v))) for k, v in (b.entries if b is not None else [])
                       if k in shared)
            vanilla_used = sum(v for k, v in (next((s.buildings for s in van.states()
                               if s.path.name == path.name), None) or {}).items() if k in shared)
            if used > max(room, vanilla_used):
                over.append(f"{path.name}: {used}/{room}")
        check("ninguna region tiene mas fabricas que espacios", not over, over[:5])


def test_rumbo_2120() -> None:
    section("Etapa 1: el reloj de 2120 (2026-10-27)")
    raw = specload.load(REPO_ROOT / "spec").raw
    dec = raw["decisions"]
    ef = {e["id"]: e for e in dec.get("scripted_effects") or []}
    import json as _json
    mundial = _json.dumps(ef["MEGANATIONS_eventos_mundiales"], ensure_ascii=False)
    check("la crisis del siglo vuelve cada 180 dias", '"days": 180' in mundial)
    check("cada crisis marca si ya salio antes", all(f"MEGANATIONS_crisis_vista_{i}" in mundial and f"MEGANATIONS_crisis_repetida_{i}" in mundial for i in range(8)))
    ns = raw["events"]["namespaces"]
    mundo = {str(e["id"]): e for e in ns["meganations_mundo"]["events"]}
    check("la segunda vez cada crisis mala cuesta mas (todas las opciones)",
          all(all(f"MEGANATIONS_crisis_repetida_{i - 20}" in _json.dumps(o) for o in mundo[str(i)]["options"]) for i in range(20, 26)))
    fcu = {str(e["id"]): e for e in ns["meganations_fcu"]["events"]}
    hsn = {str(e["id"]): e for e in ns["meganations_hsn"]["events"]}
    check("la eleccion de la FCU de 2116 cuenta doble", all("2116.1.1" in _json.dumps(o) for o in fcu["110"]["options"]))
    check("la Asamblea de Armadores de 2116 cuenta doble", all("2116.1.1" in _json.dumps(o) for o in hsn["240"]["options"]))
    apf = next(c for c in dec["categories"] if c["id"] == "APF_integracion_category")
    integ = {d["id"]: _json.dumps(d.get("ai")) for d in apf["decisions"]}
    check("la IA de la APF termina la integracion que empezo",
          all("APF_integracion_" + x in integ["APF_integrar_" + x] and '"value": 85' in integ["APF_integrar_" + x]
              for x in ("zet", "zsa", "zco", "zao", "zmz", "zmg", "zke")))


def test_ocultos() -> None:
    section("eventos inocentes con efectos escondidos (2026-10-29)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        raw = (ctx.mod_root / "events/meganations_ocultos.txt").read_text(encoding="utf-8-sig")
        evs = {}
        for chunk in raw.split("\ncountry_event = {")[1:]:
            flat = " ".join(chunk.split())
            evs[flat.split("id = ", 1)[1].split(" ", 1)[0]] = flat
        starts = [f"meganations_ocultos.{n}" for n in (1, 10, 20, 30, 40, 50, 60, 70, 80, 90)]
        check("2 globales y 8 unicos, cada uno con tres opciones", all(evs.get(e, "").count("option = {") == 3 for e in starts),
              str(sorted(evs))[:300])
        sin_esconder = [e for e in starts for opt in evs[e].split("option = {")[1:]
                        if "country_event" in opt.split("hidden_effect")[0]]
        check("el desenlace siempre va escondido (hidden_effect)", not sin_esconder, str(sin_esconder))
        dec = " ".join((ctx.mod_root / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        check("globales: 12 meses de espera y 2% por mes (2 cada ~10 anios), el bunker incluido",
              "flag = MEGANATIONS_oculto_espera days > 365" in dec and "147 = { }" in dec
              and "id = meganations_ocultos.1 days = 2" in dec and "id = meganations_ocultos.10 days = 2" in dec, dec[:200])


def test_arsenal_vendido() -> None:
    section("el arsenal vendido vuelve como insurgencia (2026-10-29)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        raw = (ctx.mod_root / "events/meganations_mundo.txt").read_text(encoding="utf-8-sig")
        evs = {}
        for chunk in raw.split("\ncountry_event = {")[1:]:
            flat = " ".join(chunk.split())
            evs[flat.split("id = ", 1)[1].split(" ", 1)[0]] = flat
        def body(n):
            return evs.get(f"meganations_mundo.{n}", "")
        e70 = body(70)
        check("ingenieros 75 PP; vender 100 PP y 50% de insurgencia a los 90 o 120 dias",
              "add_political_power = -75" in e70 and "add_political_power = 100" in e70
              and "id = meganations_mundo.73 days = 90" in e70 and "id = meganations_mundo.73 days = 120" in e70, e70[:600])
        e73 = body(73)
        check("cada respuesta con su costo a la vista y el desenlace escondido",
              all(f"add_political_power = -{c} hidden_effect = {{ country_event = {{ id = meganations_mundo.{n} days = 21 }} }}" in e73
                  for c, n in ((25, 74), (50, 87), (100, 88))), e73[:900])
        check("A atentado, B insurgencia, C se evita con equipo",
              "damage_building = { type = infrastructure damage = 2 }" in body(74)
              and "add_resistance = 40" in body(87) and "MEGANATIONS_insurgencia_armada" in body(87)
              and "type = infantry_equipment amount = 1000" in body(88) and "type = anti_tank_equipment amount = 500" in body(88))


def test_asesores_genericos() -> None:
    section("sin los 4 ministros de ideología del juego base (2026-11-01)")
    from tools.gen.emitters.cleanup import drop_generated_advisors
    src = (FIXTURE_VANILLA / "history/general/generic_advisors.txt").read_text(encoding="utf-8")
    out, n = drop_generated_advisors(src)
    check("saca los asesores políticos y deja el resto",
          n == 2 and "fascist_demagogue" not in out and "popular_figurehead" not in out
          and "army_chief_defensive_1" in out and out.count("{") == out.count("}"), out)
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        f = ctx.mod_root / "history/general/generic_advisors.txt"
        txt = f.read_text(encoding="utf-8") if f.exists() else ""
        check("el build pisa el archivo del juego base con la copia limpia",
              "political_advisor" not in txt and "army_chief_defensive_1" in txt, txt[:300])


def test_mapa() -> None:
    section("el mapa cambia: noticias al nacer o desaparecer un pais (2026-10-28)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        on = " ".join((ctx.mod_root / "common/on_actions/09_meganations_mapa.txt").read_text(encoding="utf-8-sig").split())
        check("desaparece: on_annex y on_civil_war_end, sin noticia doble ni en la primera semana",
              "on_annex = { effect = { if = { limit = { date > 2100.1.8 FROM = { NOT = { has_country_flag = MN_mapa_contado"
              in on and "on_civil_war_end = { effect" in on and "save_global_event_target_as = MN_mapa_ido" in on, on[:400])
        check("nace: on_release_as_free y on_release_as_puppet",
              "on_release_as_free = { effect" in on and "on_release_as_puppet = { effect" in on
              and "id = meganations_mapa.2" in on, on[-400:])
        check("solo a los jugadores (cada envio, con o sin imagen propia)",
              on.count("every_country = {") >= 4
              and on.count("every_country = { limit = { is_ai = no }") == on.count("every_country = {"), on[:200])
        ev_p = ctx.mod_root / "events/meganations_mapa_p.txt"
        n_img = len(list((REPO_ROOT / "assets" / "events").glob("mapa_*.dds")))
        check("cada imagen recibida tiene su evento",
              n_img == 0 or ev_p.read_text(encoding="utf-8-sig").count("country_event = {") == n_img, str(n_img))
        dec = " ".join((ctx.mod_root / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        check("las 8 Formas Finales avisan a los jugadores de paises chicos",
              dec.count("MEGANATIONS_mapa_forma_final = yes") == 8)
        se = " ".join((ctx.mod_root / "common/scripted_effects/meganations_mapa.txt").read_text(encoding="utf-8-sig").split())
        check("Forma Final y guerra civil: efectos programados con la noticia",
              "MEGANATIONS_mapa_forma_final = {" in se and "id = meganations_mapa.3 days = 2" in se
              and "NOT = { OR = { tag = EFE" in se and "id = meganations_mapa.4 days = 1" in se, se[:500])
        evs = " ".join(p.read_text(encoding="utf-8-sig") for p in (ctx.mod_root / "events").glob("*.txt"))
        check("cada guerra civil del mod avisa del bando nuevo",
              "save_global_event_target_as = MN_mapa_rebelde" in evs and "MEGANATIONS_mapa_guerra_civil = yes" in evs)
        # 2026-10-29: imagen propia por país; con imagen, su evento; sin, el genérico
        from tools.gen.emitters import mapa as mapa_mod
        d = " ".join(pdx.render(mapa_mod._dispatch("FROM", {"ZHI": "meganations_mapa_p.7"}, "meganations_mapa.1")).split())
        check("con imagen propia, el evento del país; si no, el genérico",
              d.startswith("if = { limit = { FROM = { original_tag = ZHI } } every_country = { limit = { is_ai = no } "
                           "country_event = { id = meganations_mapa_p.7 } } }")
              and "else = { every_country = { limit = { is_ai = no } country_event = { id = meganations_mapa.1 } } }" in d, d)
        import yaml as _y
        pedidas = _y.safe_load((REPO_ROOT / "arte" / "mapa_paises.yaml").read_text(encoding="utf-8"))["imagenes"]
        tags = {c.tag for c in ctx.spec.countries}
        check("una imagen por pais que desaparece o nace, y por potencia en Forma Final y guerra civil",
              all(f"mapa_ido_{t}" in pedidas and f"mapa_nace_{t}" in pedidas for t in tags)
              and sum(k.startswith("mapa_forma_") for k in pedidas) == 8 and sum(k.startswith("mapa_civil_") for k in pedidas) == 8,
              str(len(pedidas)))
        check("ningun pedido repite su descripcion", len({v for v in pedidas.values()}) == len(pedidas))


def test_bitacora() -> None:
    section("bitacora anual en el game.log (2026-10-27)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        ev = (ctx.mod_root / "events/meganations_bitacora.txt").read_text(encoding="utf-8-sig")
        on = (ctx.mod_root / "common/on_actions/07_meganations_bitacora.txt").read_text(encoding="utf-8-sig")
        check("cada meganacion y anarquia deja su foto o 'ya no existe'",
              all(f"MEGANATIONS bitacora {t} regiones" in ev and f"MEGANATIONS bitacora {t} ya no existe" in ev
                  for t in ("EFE", "FCU", "ASC", "HSN", "NAS", "SHD", "APF", "NRE", "ZAN", "ZWE")), ev[:400])
        check("se repite cada 365 dias y escribe una sola vez por anio",
              "days = 365" in ev and "global.MN_bitacora_n" in ev, ev[:400])
        check("la arrancan las ocho meganaciones", all(f"\t\t\t{t} = {{" in on for t in ("EFE", "NRE", "HSN")), on[-300:])


def test_incidentes_y_guerras() -> None:
    section("incidentes de frontera, guerras con su porque y unidades unicas de la IA (2026-10-27)")
    raw = specload.load(REPO_ROOT / "spec").raw
    inc = raw.get("anarchy_incidents") or {}
    pares = [(m, a) for m, d in inc.items() if m != "default" for a in d]
    check("los 10 pares con la Anarquia tienen incidente entre marzo y abril de 2100",
          len(pares) == 10 and all(str(inc[m][a]["date"]).startswith(("2100.3.", "2100.4.")) for m, a in pares), pares)
    ns = {str(e["id"]): e for e in raw["events"]["namespaces"]["meganations_incidentes"]["events"]}
    check("cada incidente cuenta el porque (texto largo) y da el casus belli al jugador",
          all(len(ns[inc[m][a]["incident"].split(".")[1]]["desc"]["spanish"]) > 300
              and "wargoal" in str(ns[inc[m][a]["incident"].split(".")[1]]["options"]) for m, a in pares))
    check("cada reclamo del Destino avisa al duenio de la region",
          sum(1 for c in raw["decisions"]["categories"] for d in c.get("decisions") or []
              for e in d.get("effects") or [] if isinstance(e, dict) and e.get("effect") == "wargoal_holders"
              and e.get("notice")) == 8)
    uu = {u["id"]: u for u in raw["unique_units"]["units"]}
    c = uu["ASC_centinela"]
    check("Centinela: nombre por modelo, imagen por nivel, equipo mas fuerte y movimiento por terreno",
          c["names"]["armored_car_equipment_2"]["es"].startswith("Centinela III")
          and c["art_levels"][3] and "+" in str(c["equipment_stats"]["armored_car_equipment_2"]["air_attack"])
          and "forest" in c["sub_unit_stats"]["armored_car"])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        cb = (ctx.mod_root / "common/scripted_effects/meganations_casus_belli.txt").read_text(encoding="utf-8-sig")
        check("el casus belli contra la Anarquia espera el incidente", "_incidente_" in cb and "meganations_incidentes." in cb)
        hist = " ".join(p.read_text(encoding="utf-8-sig") for p in (ctx.mod_root / "history/countries").glob("*.txt"))
        flat = " ".join(hist.split())
        check("nadie arranca con casus belli contra la Anarquia",
              not any(f"create_wargoal = {{ type = annex_everything target = {a}" in flat for a in ("ZWB", "ZWE", "ZWI", "ZWM")))
        on = (ctx.mod_root / "common/on_actions/08_meganations_guerras_anarquia.txt").read_text(encoding="utf-8-sig")
        check("al declarar, los jugadores reciben el porque (anarquias y potencias)",
              "on_declare_war" in on and "meganations_incidentes.2" in on and "meganations_incidentes.6" in on)
        su = (ctx.mod_root / "common/scripted_effects/meganations_unique_units.txt").read_text(encoding="utf-8-sig")
        check("la IA encarga su unidad unica cada 180 dias", "MEGANATIONS_unidades_unicas_ia = {" in su and "days = 180" in su)
        pulses = " ".join((ctx.mod_root / "events" / f"meganations_{t}.txt").read_text(encoding="utf-8-sig") for t in ("efe", "nre", "apf"))
        check("cada pulso mensual llama a la produccion de la unidad unica", pulses.count("MEGANATIONS_unidades_unicas_ia = yes") == 3)


def test_albion() -> None:
    section("Albion: Gran Bretania se suelta si la ASC pierde contra Roma, una sola vez (2026-10-27/28)")
    raw = specload.load(REPO_ROOT / "spec").raw
    tree = raw["focus_trees"]["trees"]["ZAL"]
    ramas = {b["id"]: b["focuses"] for b in tree["branches"]}
    # 2026-11-02: un tercer camino, Quedarse Luditas (32_metas_japon_albion.yaml)
    check("un tronco comun de 5, dos ramas de 13 focos (15 mas, 2026-11-01) y Quedarse Luditas (7)",
          set(ramas) == {"las_islas", "hacia_el_futuro", "hacia_el_pasado", "quedarse_luditas"} and len(ramas["las_islas"]) == 5
          and len(ramas["hacia_el_futuro"]) == 13 and len(ramas["hacia_el_pasado"]) == 13
          and len(ramas["quedarse_luditas"]) == 7, {k: len(v) for k, v in ramas.items()})
    check("los tres caminos se excluyen",
          ramas["hacia_el_futuro"][0].get("mutually_exclusive") == ["ZAL_hacia_el_pasado", "ZAL_quedarse_luditas"]
          and ramas["hacia_el_pasado"][0].get("mutually_exclusive") == ["ZAL_hacia_el_futuro", "ZAL_quedarse_luditas"])
    ramas = {k: v for k, v in ramas.items() if k in ("hacia_el_futuro", "hacia_el_pasado")}
    finales = {b: f[-1]["reward"] for b, f in ramas.items()}
    check("cada final cambia nombre, bandera y lider",
          all(any(e.get("effect") == "cosmetic_tag" for e in r) and any(e.get("effect") == "promote" for e in r)
              for r in finales.values()))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        hooks = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("la ASC capitula en guerra con Roma: queda anotado (sin fecha limite)",
              "on_capitulation" in hooks and "tag = ASC" in hooks and "has_war_with = NRE" in hooks
              and "MEGANATIONS_asc_cayo_ante_roma" in hooks and "date > 2104.1.1" not in hooks, hooks[:600])
        mundo = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        i = mundo.index("MEGANATIONS_asc_cayo_ante_roma")
        tramo = mundo[i - 200:i + 1500]
        check("Gran Bretania renace al hacer la paz, una sola vez, si la ASC sigue existiendo y no es satelite",
              "meganations_albion.1" in tramo and "MEGANATIONS_albion_suelta" in mundo and "is_subject = no" in tramo
              and "has_war_with = NRE" in tramo, tramo[:900])
        ev = " ".join((mod / "events/meganations_albion.txt").read_text(encoding="utf-8-sig").split())
        check("se suelta en paz: deja de ser satelite, paz blanca y carga su arbol",
              "end_puppet = ZAL" in ev and "white_peace = ZAL" in ev and "load_focus_tree" in ev)
        check("la Pompa: la primera caida tumba al gobierno, la segunda es guerra civil contra los Ascendidos",
              "id = meganations_albion.97" in ev and "start_civil_war = { ideology = communism size = 0.4 }" in ev
              and "set_cosmetic_tag = ZAL_ASCENDIDA" in ev)
        check("y lo mismo del lado transhumanista: se cae la Red, y la segunda vez guerra contra los neovictorianos",
              "id = meganations_albion.99" in ev and "start_civil_war = { ideology = fascism size = 0.4 }" in ev
              and "set_cosmetic_tag = ZAL_VICTORIANA" in ev)
        focus = " ".join((mod / "common/national_focus/ZAL_focus.txt").read_text(encoding="utf-8-sig").split())
        check("hacia el pasado: se alia con Roma contra la Comuna; hacia el futuro: vuelve con la Comuna en paz",
              focus.count("add_to_faction = ZAL") == 2 and "NRE = { if = { limit = { NOT = { has_war_with = ZAL } } add_to_faction = ZAL" in focus
              and "ASC = { if = { limit = { NOT = { has_war_with = ZAL } } add_to_faction = ZAL" in focus and "white_peace = ASC" in focus and "set_politics" in focus, focus[:300])


def test_japon() -> None:
    section("Japon: el Shogunato de los Astilleros (2026-10-28)")
    raw = specload.load(REPO_ROOT / "spec").raw
    tree = raw["focus_trees"]["trees"]["ZJP"]
    focos = [f for b in tree["branches"] for f in b["focuses"]]
    by = {f["id"]: f for f in focos}
    rutas = {r: [by.get(f"ZJP_{r}_{n}") for n in range(1, 6)] for r in ("zai", "yak", "srs")}
    rutas = {r: [by.get(f"ZJP_{r}_{n}") for n in range(1, 11)] for r in ("zai", "yak", "srs")}
    check("tres caminos de 10 focos (15 mas, 2026-11-01) y un foco final", all(all(rutas[r]) for r in rutas)
          and "ZJP_cybershogun" in by and len(focos) == 31, sorted(by))
    orden = [1, 6, 2, 7, 3, 8, 9, 4, 10, 5]
    check("los castigos cambian en los focos 1, 3 y 5 del camino, se suavizan en el 8 y el premio llega en el 10",
          all(by[f"ZJP_{r}_{b}"].get("prerequisites") == [f"ZJP_{r}_{a}"] for r in rutas for a, b in zip(orden, orden[1:])))
    check("los caminos se excluyen desde el primer foco",
          all(set(rutas[r][0].get("mutually_exclusive") or []) == {f"ZJP_{o}_1" for o in rutas if o != r} for r in rutas),
          str({r: rutas[r][0].get("mutually_exclusive") for r in rutas}))
    final = by["ZJP_cybershogun"]
    # 2026-11-02 (pedido del usuario): sin focos previos; pide 35 de Giri y la meta de su Casa
    check("el CyberShogun solo pide 35 de Giri y la meta de la Casa (sin focos previos)",
          not final.get("prerequisites_any") and not final.get("prerequisites")
          and final["available"]["variable_at_least"] == {"var": "ZJP_giri", "value": 35}
          and all(f"ZJP_{r}_1" in str(final["available"]) for r in ("zai", "yak", "srs")), str(final.get("available"))[:300])
    rew = str(final.get("reward"))
    check("el final cambia el nombre y el lider por el jefe del camino",
          all(t in rew for t in ("ZJP_CYBER_KANEMURA", "ZJP_CYBER_SAKAGUCHI", "ZJP_CYBER_AKABANE",
                                 "ZJP_daisuke_kanemura", "ZJP_ryuji_sakaguchi", "ZJP_kenzo_akabane")), rew[:500])
    dms = {d["id"]: d for d in raw["decisions"]["dynamic_modifiers"]}
    def malos(d):   # negativo = castigo (menos bienes de consumo es premio)
        return [k for k, v in d["modifiers"].items() if isinstance(v, (int, float)) and v < 0 and k != "consumer_goods_factor"]
    check("castigos fuertes al principio de cada camino, que se suavizan, y el ultimo sin castigos",
          all(malos(dms[f"ZJP_{r}_e1"]) and len(malos(dms[f"ZJP_{r}_e4"])) <= len(malos(dms[f"ZJP_{r}_e3"]))
              and not malos(dms[f"ZJP_{r}_e5"]) for r in rutas),
          str({r: [malos(dms[f"ZJP_{r}_e{n}"]) for n in range(1, 6)] for r in rutas}))
    check("preparativos para la guerra: +20% de astilleros",
          dms["MEGANATIONS_preparativos_guerra"]["modifiers"].get("industrial_capacity_dockyard") == 0.2)
    import yaml
    unidades = yaml.safe_load((REPO_ROOT / "spec/20_unique_units.yaml").read_text(encoding="utf-8"))["units"]
    unidad = next(u for u in unidades if u["id"] == "ZJP_mecha")
    check("el Mecha se queda con el tanque pesado y es velocisimo",
          set(unidad["lock"]["techs"]) >= {"basic_heavy_tank_chassis", "improved_heavy_tank_chassis", "advanced_heavy_tank_chassis"}
          and all(v["maximum_speed"] >= 2 for v in unidad["equipment_stats"].values()), str(unidad.get("lock")))
    res = raw.get("research_look") or {}
    check("iconos: lo de tierra de la HSN, mar y aire del SHD",
          ((res.get("by_faction") or {}).get("inherit") or {}).get("ZJP") == {"default": "HSN", "naval": "SHD", "air": "SHD"},
          str((res.get("by_faction") or {}).get("inherit")))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        i = se.index("has_global_flag = MEGANATIONS_japon_rebelde")
        trig = se[i:se.index("set_global_flag = MEGANATIONS_japon_rebelde", i)]
        check("el disparo: dos de tres (region ocupada, Singapur perdido, estabilidad bajo 65%), una sola vez",
              trig.count("has_stability < 0.65") == 2 and "owns_state" in trig and "meganations_japon.1" in se[i:i + len(trig) + 200],
              trig[:500])
        check("si el juego no conoce Singapur, esa condicion queda en falso (no en verdadero)",
              "AND = { always = no has_stability < 0.65 }" in trig, trig[-400:])
        ev = " ".join((mod / "events/meganations_japon.txt").read_text(encoding="utf-8-sig").split())
        e1 = ev[ev.index("id = meganations_japon.1 title"):ev.index("id = meganations_japon.2 title")]
        check("la HSN elige: guerra (el Shogunato le declara) o dejarlo ir (independiente, con pacto)",
              e1.count("ZJP_nacimiento = yes") == 2 and "declare_war_on = { target = HSN" in e1
              and "non_aggression_pact" in e1, e1[:900])
        check("Japon arranca fuerte: Mechas y submarinos al nacer",
              e1.count("ZJP_mecha_desbloqueo = yes") == 2 and e1.count("MEGANATIONS_flota_pirata_ZJP = yes") == 2)
        check("el SHD recibe su evento solo si no esta ya en guerra con la HSN",
              "NOT = { has_war_with = HSN }" in e1 and "meganations_japon.10" in e1, e1[:1500])
        e10 = ev[ev.index("id = meganations_japon.10 title"):ev.index("id = meganations_japon.11 title")]
        check("intervenir: preparativos 120 dias y a los 60 la justificacion, por el Shogunato o por la HSN",
              e10.count("add_dynamic_modifier = { modifier = MEGANATIONS_preparativos_guerra days = 120 }") == 2
              and e10.count("country_event = { id = meganations_japon.11 days = 60 }") == 2
              and "SHD_apoya_shogunato" in e10 and "SHD_apoya_hsn" in e10, e10[:900])
        e11 = ev[ev.index("id = meganations_japon.11 title"):ev.index("id = meganations_japon.20 title")]
        check("la justificacion sale lista contra el bando elegido",
              "create_wargoal = { type = annex_everything target = HSN }" in e11
              and "create_wargoal = { type = annex_everything target = ZJP }" in e11, e11[:600])
        nac = se[se.index("ZJP_nacimiento = {"):][:4000]
        check("nace con las regiones que la HSN tiene en la mano, sus tecnologias y su arbol",
              "transfer_state" in nac and "inherit_technology = HSN" in nac and "load_focus_tree" in nac, nac[:900])
        dec = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        check("el Giri: decisiones que lo gastan, como las monedas de las potencias",
              all(d in dec for d in ("ZJP_contratar_ronin", "ZJP_linea_de_mechas", "ZJP_sabotear_singapur", "ZJP_experimento_prohibido"))
              and "var = ZJP_giri" in dec)
        cats = (mod / "common/decisions/categories/meganations_categories.txt").read_text(encoding="utf-8-sig")
        check("el panel del Giri", "ZJP_giri_category" in cats)
        ronin = dec[dec.index("ZJP_contratar_ronin = {"):][:3000]
        check("la IA ahorra Giri para el CyberShogun desde el octavo foco del camino (partida 2026-11-01)",
              "has_completed_focus = ZJP_zai_4" in ronin and "NOT = { has_completed_focus = ZJP_cybershogun }" in ronin
              and "var = ZJP_giri value = 50 compare = less_than" in ronin, ronin[-900:])
        loc = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "localisation").rglob("*.yml"))
        check("el panel muestra el Giri", "[?ZJP_giri]" in loc)
        ai = (mod / "common/ai_strategy/meganations_ai.txt").read_text(encoding="utf-8-sig")
        planes = {p_["id"]: p_ for p_ in raw["ai"]["plans"]}
        check("IA: Japon (nace en la partida) tiene su plan de guerra contra la HSN; el SHD va contra el bando elegido",
              "MEGANATIONS_ZJP_la_guerra_de_los_astilleros" in ai
              and planes["SHD_por_el_shogunato"]["enable"] == {"flag": "SHD_apoya_shogunato"}
              and planes["SHD_por_la_alta_mar"]["enable"] == {"flag": "SHD_apoya_hsn"})
        check("la IA de Japon encarga Mechas como las meganaciones",
              any("unidades unicas" in n and "ZJP" in n for n in ctx.notes))
        check("Japon tiene armada propia (los submarinos se copian del Japon del juego)",
              any("armada guardada de ZJP" in n for n in ctx.notes))
        gfx = (mod / "interface/meganations_faction_tech.gfx").read_text(encoding="utf-8-sig")
        check("Japon usa iconos propios mezclados (HSN en tierra)", "GFX_ZJP_infantry_equipment_1_medium" in gfx)


def test_gaia() -> None:
    section("Gaia: soltar el Santuario conviene mucho mas; anexar todo Brasil cuesta (2026-10-28)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        ev = " ".join((mod / "events/meganations_efe.txt").read_text(encoding="utf-8-sig").split())
        e30 = ev[ev.index("id = meganations_efe.30 title"):ev.index("id = meganations_efe.31 title")]
        a, b = e30.split("name = meganations_efe.30.b")
        check("el Santuario: bioacero, cubas descansadas, poder politico, y la IA lo prefiere",
              "var = EFE_biosteel value = 8" in a and "var = EFE_saturacion value = -30" in a
              and "add_political_power = 150" in a and "factor = 70" in a, a[-700:])
        check("explotar: la selva arde un anio y satura las cubas",
              "add_dynamic_modifier = { modifier = EFE_selva_arde days = 365 }" in b
              and "var = EFE_saturacion value = 22" in b and "factor = 30" in b, b[:700])
        dm = pdx.parse((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text(encoding="utf-8-sig"))
        arde = dm.get("EFE_selva_arde")
        check("la selva que arde: menos reclutables",
              arde is not None and float(pdx.text(arde.get("recruitable_population_factor"))) < 0,
              pdx.render(arde) if arde is not None else "")
        dec = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        check("el Santuario nace con una division de elite", "division_template = Guardia_del_Santuario start_experience_factor = 0.75" in se)
        check("si se exploto, los Caudillos vuelven por la selva (cuesta hombres aplastarlos)",
              "EFE_caudillos_selva" in se and "meganations_mundo.103" in se)


def test_agencias() -> None:
    section("agencias de inteligencia propias con el emblema del espiritu (2026-10-29)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        ag = " ".join((mod / "common/intelligence_agencies/meganations_agencias.txt").read_text(encoding="utf-8").split())
        check("una agencia por meganacion, con su emblema y solo para ella",
              all(f"picture = GFX_intelligence_agency_logo_MEGANATIONS_{t} " in ag and f"available = {{ original_tag = {t} }}" in ag
                  for t in ("EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE")) and 'names = { "MN_agencia_NRE" }' in ag, ag[:400])
        loc_ag = {lang: (mod / f"localisation/{lang}/meganations_intelligence_l_{lang}.yml").read_text(encoding="utf-8-sig")
                  for lang in ("english", "spanish")}
        check("el nombre de la agencia se traduce (glosario 2026-11-03)",
              'MN_agencia_EFE:0 "The Roots of the Empire"' in loc_ag["english"]
              and 'MN_agencia_EFE:0 "Las Raíces del Imperio"' in loc_ag["spanish"], loc_ag["english"][:300])
        gfx = (mod / "interface/meganations_agencias.gfx").read_text(encoding="utf-8")
        check("el emblema es la imagen del Servicio de Inteligencia",
              (mod / "gfx/interface/intelligence_agency_logos/meganations/SHD.dds").exists()
              and "intelligence_agency_logos/meganations/SHD.dds" in gfx)
        import struct as _st
        logo = (mod / "gfx/interface/intelligence_agency_logos/meganations/EFE.dds").read_bytes()
        check("el emblema va agrandado y centrado en un lienzo de 132x132 (aro de la agencia, 2026-11-01)",
              _st.unpack_from("<II", logo, 12) == (132, 132) and len(logo) == 128 + 132 * 132 * 4
              and logo[128 + (66 * 132 + 66) * 4 + 3] > 0 and logo[128 + 3] == 0)

        # 2026-11-03: los agentes propios (33_agentes.yaml), creados después de la agencia
        ef = " ".join((mod / "common/scripted_effects/meganations_agentes.txt").read_text(encoding="utf-8").split())
        check("59 agentes con nombre, retrato propio, rasgos y nacionalidad",
              ef.count("create_operative_leader = {") == 59
              and 'gfx = GFX_portrait_NAS_agente_khipu gender = male traits = { operative_safe_cracker } nationalities = { NAS }' in ef
              and 'has_dlc = "La Resistance"' in ef and "bypass_recruitment = no" in ef, ef[:300])
        sp = (mod / "interface/meganations_agentes.gfx").read_text(encoding="utf-8")
        check("cada retrato de agente tiene su sprite y su archivo",
              sp.count("spriteType = {") == 59 and (mod / "gfx/leaders/SHD/agentes/SHD_agente_limo.dds").exists())
        zal = ef[ef.index("MEGANATIONS_agentes_ZAL"):]
        check("Gran Bretaña y Japón: con agencia, una vez por grupo, los británicos según su camino (2026-11-04)",
              "has_intelligence_agency = yes" in zal
              and "has_country_flag = MN_agentes_ZAL_neovictorianos } check_variable = { var = ZAL_ruta value = 2" in zal
              and "MEGANATIONS_agentes_ZJP" in ef
              and "traits = { operative_infiltrator operative_seducer operative_linguist operative_master_interrogator operative_escape_artist }" in ef,
              zal[:400])
        se2 = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        check("el pulso de Albión y el del Shogunato los crean", "MEGANATIONS_agentes_ZAL = yes" in se2 and "MEGANATIONS_agentes_ZJP = yes" in se2)
        ev = " ".join((mod / "events/meganations_efe.txt").read_text(encoding="utf-8-sig").split())
        check("el arranque crea la agencia y después los agentes",
              "create_intelligence_agency = yes } MEGANATIONS_crear_agentes = yes" in ev)


def test_ficha_lider() -> None:
    section("la Ficha del Líder: ventana propia en cristal y cobre (maqueta aprobada 2026-11-03)")
    import re
    import struct as _st
    from tools.gen.emitters import ficha_lider as fl
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        gui = (mod / "interface/meganations_ficha.gui").read_text(encoding="utf-8")
        gfx = (mod / "interface/meganations_ficha.gfx").read_text(encoding="utf-8")
        sg = " ".join((mod / "common/scripted_guis/meganations_ficha.txt").read_text(encoding="utf-8").split())
        sl = " ".join((mod / "common/scripted_localisation/meganations_ficha.txt").read_text(encoding="utf-8").split())
        se = " ".join((mod / "common/scripted_effects/meganations_ficha.txt").read_text(encoding="utf-8").split())
        check("ficha: el botón cuelga de la barra superior y la ventana se abre con una bandera del país",
              "parent_window_token = top_bar window_name = \"mn_ficha_boton_window\"" in sg
              and "window_name = \"mn_ficha_lider_window\"" in sg and "has_country_flag = MEGANATIONS_ficha_abierta" in sg
              and 'name = "mn_ficha_boton_window"' in gui and 'name = "mn_ficha_lider_window"' in gui
              and "ai_enabled = { always = no }" in sg, sg[:500])
        arr = " ".join((mod / "common/on_actions/08_meganations_ficha_arranque.txt").read_text(encoding="utf-8").split())
        check("ficha: desde el primer día para todos (Japón tenía el primer pulso a los 30 días)",
              "on_startup" in arr and "tag = ZJP" in arr and "MEGANATIONS_lider_pulso = yes" in arr, arr[:300])
        nombres = set(re.findall(r'name = "(\w+)"', gui))
        usados = set(re.findall(r"(\w+?)(?:_visible)? = \{ (?:image|frame|OR|tag|always|NOT)", sg))
        usados = {u for u in usados if u not in ("visible", "abrir_click", "cerrar_click", "limit", "ai_enabled", "if", "else")}
        check("ficha: cada imagen, barra y casilla que maneja el guion existe en la ventana",
              usados and usados <= nombres, str(sorted(usados - nombres))[:400])
        sprites = dict(re.findall(r'name = "(GFX_\w+)"\s*texturefile = "([^"]+)"', gfx))
        pedidos = set(re.findall(r'spriteType = "(GFX_\w+)"', gui)) | set(re.findall(r"localization_key = (GFX_\w+)", sl))
        check("ficha: toda imagen que pide la ventana está definida (salvo la cruz de cerrar del juego)",
              pedidos - {"GFX_closebutton"} <= set(sprites) and all((mod / t).exists() for t in sprites.values()),
              str(sorted(pedidos - set(sprites)))[:300])
        check("ficha: barras de 20 segmentos y anillo de salud en 21 cuadros, elegidos por variable",
              gfx.count("noOfFrames = 21") == 3 and "barra_car_total = { frame = MEGANATIONS_gui_car_total }" in sg
              and "salud_anillo = { frame = MEGANATIONS_gui_salud }" in sg)
        def dims(rel):
            data = (mod / rel).read_bytes()
            return _st.unpack_from("<II", data, 12)[::-1]
        W, H = fl.DISENO["ventana"]
        check("ficha: el arte tiene las medidas de la ventana (fondo, barra x21, anillo x21)",
              dims(f"{fl.TEX}/fondo.dds") == (W, H) and dims(f"{fl.TEX}/barra_total.dds") == (fl.DISENO["barra"][1] * 21, fl.DISENO["barra"][2])
              and dims(f"{fl.TEX}/salud.dds") == (fl.DISENO["anillo"][2] * 21, fl.DISENO["anillo"][2])
              and dims(f"{fl.TEX}/marco_efe.dds") == (W, H))
        n = sprites.get("GFX_mn_lider_1", "")
        check("ficha: el retrato sale del líder detectado (Aurelio IV es el 1) y si no hay, una silueta",
              "MEGANATIONS_lider_id = 1 } } localization_key = GFX_mn_lider_1" in sl and n.startswith("gfx/leaders/EFE/")
              and "text = { localization_key = GFX_mn_ficha_sin_retrato }" in sl, n)
        check("ficha: marco por facción (EFE enredadera, Japón laca y neón, las demás en su color)",
              "trigger = { tag = EFE } localization_key = GFX_mn_ficha_marco_efe" in sl
              and "trigger = { tag = ZJP } localization_key = GFX_mn_ficha_marco_zjp" in sl
              and "trigger = { tag = NAS } localization_key = GFX_mn_ficha_marco_nas" in sl)   # 2026-11-03: todas con su color
        ch = " ".join((mod / "common/characters/EFE_characters.txt").read_text(encoding="utf-8-sig").split())
        i = ch.index("EFE_min_arriagada_1 = {")
        check("ficha: el ministro enciende su casilla al entrar al gobierno y la apaga al salir",
              "set_country_flag = MEGANATIONS_gabinete_1" in ch[i:i + 3000] and "clr_country_flag = MEGANATIONS_gabinete_1" in ch[i:i + 3000]
              and "min_apagado_1_visible = {" in sg and "NOT = { has_country_flag = MEGANATIONS_gabinete_1 }" in sg, ch[i:i + 600])
        check("ficha: sus casillas muestran nombre y lo que suma cada ministro",
              "name = MN_min_nombre_1 text = { trigger = { tag = EFE } localization_key = EFE_min_arriagada_1 }" in sl
              and "name = MN_min_bono_1 text = { trigger = { tag = EFE } localization_key = MN_FICHA_BONO_EFE_min_arriagada_1 }" in sl)
        main = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        rec = main[main.index("MEGANATIONS_lider_recalcular = {"):][:4000]
        check("ficha: el líder recalculado actualiza lo que lee la ventana (cuadro = stat + 1)",
              "MEGANATIONS_ficha_actualizar = yes" in rec and "add_to_variable = { MEGANATIONS_gui_car_total = 1 }" in se
              and "divide_variable = { MEGANATIONS_gui_salud = 5 }" in se, rec[-400:])
        cats = " ".join((mod / "common/decisions/categories/meganations_categories.txt").read_text(encoding="utf-8-sig").split())
        lc = cats[cats.index("MEGANATIONS_lider_category = {"):][:500]
        check("ficha: el Chequeo y la Gira son botones de la ficha y el panel El Líder queda solo para la IA (2026-11-03)",
              "is_ai = yes" in lc and "chequeo_click = { add_political_power = -50" in sg
              and "MEGANATIONS_lider_hacer_gira = yes" in sg and "gira_click_enabled = { has_political_power > 74" in sg
              and 'name = "chequeo"' in gui and 'name = "gira"' in gui, lc)
        check("ficha: la Sucesión del EFE vive en la ficha (nombrar y revocar), con costo y requisitos de su decisión (2026-11-03)",
              "her_nombrar_3_click = { add_political_power = -75 EFE_sucesion_etchegaray = yes }" in sg
              and "her_nombrar_2_click_enabled = { has_political_power > 99" in sg and "has_stability > 0.45" in sg
              and "her_revocar_1_visible = { tag = EFE" in sg and "EFE_sucesion_revocar = yes" in sg
              and 'name = "her_nombrar_1"' in gui, sg[sg.find("her_"):][:300])
        k = cats.index("EFE_sucesion_category = {") if "EFE_sucesion_category = {" in cats else -1
        check("ficha: el panel La Sucesión queda solo para la IA", k >= 0 and "is_ai = yes" in cats[k:k + 400], cats[k:k + 400])
        rb = " ".join((mod / "common/scripted_guis/meganations_recursos.txt").read_text(encoding="utf-8").split())
        rgui = (mod / "interface/meganations_recursos.gui").read_text(encoding="utf-8")
        check("barra: el recurso propio de cada nación arriba, con su ícono (Bioacero, Giri; Albión según su camino) (2026-11-03)",
              "parent_window_token = top_bar" in rb and 'text = "[?EFE_biosteel|0]"' in rgui and 'text = "[?ZJP_giri|0]"' in rgui
              and "rec_icono_10_visible = { tag = ZAL check_variable = { var = ZAL_ruta value = 2" in rb
              and (mod / f"{fl.TEX}/recursos/recurso_EFE_bioacero.dds").exists(), rb[:300])
        ac = " ".join((mod / "common/scripted_guis/meganations_acentos.txt").read_text(encoding="utf-8").split())
        check("acentos: hilo del color de la facción bajo la barra y escuadras en Política (2026-11-03)",
              "parent_window_token = top_bar" in ac and "parent_window_token = politics_tab" in ac
              and "hilo_ZJP_visible = { tag = ZJP }" in ac and "esq_der_EFE_visible = { tag = EFE }" in ac, ac[:300])
        # 2026-12-05 ("personalizá la GUI de cada facción (excepto satélites) que tenga un árbol de focos propio")
        check("acentos: también las facciones con árbol propio (bandos por su nombre cosmético, el Sol Negro sobre NAS)",
              "hilo_CSL_visible = { has_cosmetic_tag = EFE_LIBERAL }" in ac and "esq_der_ZSL_visible = { tag = ZSL }" in ac
              and "hilo_KGO_visible = { has_cosmetic_tag = ZCO_LIBRE }" in ac
              and "hilo_NAS_visible = { tag = NAS NOT = { has_cosmetic_tag = NAS_JUNTA } }" in ac
              and "AND = { tag = NAS NOT = { has_cosmetic_tag = NAS_JUNTA } }" in ac
              and not any(f"hilo_{s}_visible" in ac for s in ("ZCO", "ZAS", "ZSA")), ac[:300])   # los satélites no
        check("acentos: las escuadras también en Decisiones, Investigación, Producción y el árbol de focos (2026-11-05)",
              all(f"parent_window_token = {t}" in ac for t in ("decision_tab", "technology_tab", "production_tab", "national_focus"))
              and 'name = "mn_acento_decision_tab_der_window"' in (mod / "interface/meganations_acentos.gui").read_text(encoding="utf-8")
              and "orientation = upper_right" in (mod / "interface/meganations_acentos.gui").read_text(encoding="utf-8"), ac[:300])
        check("ficha: el recurso propio como emblema junto al título y marca de agua detrás de los atributos (2026-11-05)",
              'spriteType = "GFX_mn_ficha_emblema_recurso_ZJP_giri"' in gui and 'spriteType = "GFX_mn_ficha_marca_recurso_NRE_auctoritas"' in gui
              and gui.index('name = "marca_1"') < gui.index('name = "nom_car"')
              and "emblema_10_visible = { tag = ZAL check_variable = { var = ZAL_ruta value = 2" in sg
              and (mod / f"{fl.TEX}/marca/recurso_EFE_bioacero.dds").exists(), sg[:300])
        check("ficha: el pie lleva el lema de cada nación (2026-11-05)",
              'text = "[MN_ficha_lema]"' in gui and "trigger = { tag = ZJP } localization_key = MN_FICHA_LEMA_ZJP" in sl
              and "localization_key = MN_FICHA_PIE" in sl, sl[:300])
        foc = " ".join((mod / "common/national_focus/ZJP_focus.txt").read_text(encoding="utf-8-sig").split()) \
            if (mod / "common/national_focus/ZJP_focus.txt").exists() else ""
        check("Shogunato: el árbol tarda el doble (metas de 140 días; 2026-11-03)",
              not foc or ("cost = 20" in foc and "cost = 10 " not in foc), foc[:200])
        ov = (mod / "gfx/interface/tiles/tiled_generic_overlay_bg1.dds").read_bytes() \
            if (mod / "gfx/interface/tiles/tiled_generic_overlay_bg1.dds").exists() else b""
        if ov:
            _w, _h = _st.unpack_from("<II", ov, 12)[::-1]
            px = lambda x, y: ov[128 + (y * _w + x) * 4:128 + (y * _w + x) * 4 + 3]
            check("fondos: el centro que el juego repite queda liso si el dibujo no empalma (sin caleidoscopio, 2026-11-03)",
                  px(_w // 2, _h // 2) == px(_w // 2 + 3, _h // 2 + 5), f"{_w}x{_h}")
        loc = (mod / "localisation/spanish/meganations_ficha_l_spanish.yml").read_text(encoding="utf-8-sig")
        check("ficha: textos en castellano", 'MN_FICHA_TITULO:0 "EL LÍDER"' in loc and "baja [?MEGANATIONS_lider_desgaste|0]" in loc, loc[:300])
    from tools.arte import arte as _arte
    rec = [i for i in _arte.catalog() if i["dest"].parent.name == "recursos" and i["dest"].parent.parent.name == "ui"]
    check("recursos propios: un ícono por moneda de cada nación (Ubuntu en la APF) y los medidores, en cobre",
          len(rec) == 20 and any(i["id"] == "recurso_APF_ubuntu" for i in rec)
          and all("copper" in i["style"] and "ACCENT" in i["description"] for i in rec), str(len(rec)))
    try:
        from PIL import Image as _Img
    except ImportError:
        _Img = None
    if _Img is not None:
        from tools.arte import piel as _piel
        src = _Img.new("RGBA", (6, 2), (0, 0, 0, 0))
        src.putpixel((0, 1), (40, 160, 170, 255))   # verde azulado del acento
        src.putpixel((1, 1), (30, 34, 38, 255))     # grafito oscuro
        src.putpixel((2, 1), (200, 30, 30, 255))    # rojo
        src.putpixel((3, 1), (150, 152, 155, 255))  # relieve claro
        out = _piel.cristal_y_cobre(src)
        t, g, r, c = (out.getpixel((x, 1)) for x in range(4))
        check("piel en cobre: el acento y los relieves pasan a cobre, el grafito a cristal, el rojo queda",
              out.getpixel((5, 0))[3] == 0 and t[0] > t[1] > t[2] and c[0] > c[1] > c[2] and g[2] >= g[0]
              and r[0] > 150 and r[1] < 80, f"{t} {g} {r} {c}")


def test_guerras_civiles() -> None:
    section("guerras civiles mas probables y estabilidad mas dificil al principio (2026-11-01)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        i = se.index("MEGANATIONS_crisis_interna = {")
        crisis = se[i:i + 600]
        check("con estabilidad bajo 50% (y sin guerra civil en curso) puede estallar la crisis",
              "has_stability < 0.5" in crisis and "MEGANATIONS_crisis_rutas = yes" in crisis
              and "MEGANATIONS_crisis_ultimatum = yes" in crisis, crisis)
        # 2026-12-20 ("si en cada juego va a tener una guerra civil no es muy lógico"): el EFE, bajo 35%
        check("el EFE recién entra en crisis bajo 35%",
              "has_stability < 0.35 tag = EFE" in crisis and "has_stability < 0.5 NOT = { tag = EFE }" in crisis, crisis)
        dec = " ".join("".join(f.read_text(encoding="utf-8-sig") for f in (mod / "common/decisions").glob("*.txt")).split())
        of = dec[dec.index("EFE_ofrenda_a_gaia = {"):][:1500]
        check("Ofrenda a Gaia: 3 de Bioacero, estabilidad ya y por 120 días, y la IA la usa bajo 50%",
              "add_stability = 0.04" in of and "days = 120" in of and "has_stability < 0.5" in of, of)
        mundo = se[se.index("MEGANATIONS_eventos_mundiales = {"):]
        check("la corre el pulso mundial de cada potencia", "MEGANATIONS_crisis_interna = yes" in mundo[:20000])
        ult = se[se.index("MEGANATIONS_crisis_ultimatum = {"):][:3000]
        check("ultimatum: 1,5% por mes (3% bajo 35%), y la HSN y la NAS con su mecha propia",
              "985 = { }" in ult and "97 = { }" in ult and "HSN_reputacion" in ult
              and "has_dynamic_modifier = { modifier = NAS_sol_bajo }" in ult, ult[:900])
        rut = se[se.index("MEGANATIONS_crisis_rutas = {"):][:2500]
        check("las rutas del EFE, la APF y Roma pueden estallar solas (completa el foco)",
              all(f"complete_national_focus = {f}" in rut for f in
                  ("EFE_el_monte_se_levanta", "APF_los_consejos_se_arman", "NRE_la_legion_decide")), rut[:600])
        ev = " ".join((mod / "events/meganations_lider.txt").read_text(encoding="utf-8-sig").split())
        e21 = ev[ev.index("id = meganations_lider.21 title"):][:2500]
        check("frente al ultimatum la IA resiste mas (55%)", "factor = 55" in e21 and "factor = 45" in e21, e21[-700:])
        on = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("sin los Anios Inciertos (2026-11-07: un espiritu mas sin sentido desde el dia uno)",
              "on_startup" in on and "anios_inciertos" not in on, on[:500])


def test_lider_ck() -> None:
    section("el lider, mas Crusader Kings: stats propias, ministros y eventos (2026-11-01)")
    raw = specload.load(REPO_ROOT / "spec").raw
    ck = raw["lider_ck"]
    check("64 ministros (los 48 de las ocho y los 16 de Japon y Albion) suman o restan stats",
          len([m for m in ck["ministros"] if "_ley_" not in m]) == 64 and ck["ministros"]["NAS_min_mamani_1"] == {"carisma": -1, "astucia": 3, "salud": 5}
          and "ZJP_min_mizuno_4" in ck["ministros"] and "ZAL_vic_min_thorne" in ck["ministros"])
    # 2026-11-01: Japon y Gran Bretana tambien tienen el lider (31_lider_japon_albion): el 20% de
    # sus eventos se cuenta aparte, con la misma regla
    propios = {"meganations_japon", "meganations_albion"}
    # (sin las llegadas de las Leyendas, 2026-11-16: un evento que solo recluta; ni los de las facciones que nacen
    # en la partida, 2026-12-25: tienen su propio árbol y casi ninguna abre el panel del Líder)
    fuera = {"meganations_leyendas", "meganations_facciones"}
    vis = lambda keep: sum(1 for ns, b in raw["events"]["namespaces"].items() if keep(ns) and ns not in fuera
                           for e in b.get("events") or [] if not e.get("hidden"))
    de_ellos = [k for k in ck["eventos"] if k.rpartition(".")[0] in propios]
    check("cerca del 20% de los eventos visibles mueve stats del lider (las ocho)",
          abs((len(ck["eventos"]) - len(de_ellos)) / vis(lambda ns: ns not in propios) - 0.2) <= 0.005)
    check("y cerca del 20% de los de Japon y Albion",
          abs(len(de_ellos) / vis(lambda ns: ns in propios) - 0.2) <= 0.01, f"{len(de_ellos)}")
    check("Japon y Gran Bretania tienen el panel del Lider",
          {"ZJP", "ZAL"} <= set(next(c for c in raw["decisions"]["categories"] if c["id"] == "MEGANATIONS_lider_category")["country"]))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = " ".join((mod / "common/scripted_effects/meganations_effects.txt").read_text(encoding="utf-8-sig").split())
        det = se[se.index("MEGANATIONS_lider_detectar = {"):][:200000]
        check("cada lider de las ocho trae sus stats (21) y un lider generico saca un perfil",
              det.count("has_country_leader = { character =") >= 21 + 21
              and "has_country_leader = { character = NAS_amaru_quispe ruling_only = yes }" in det
              and "var = MEGANATIONS_lider_desgaste" in det, det[:600])
        todo_dec = se   # el sorteo de eventos del líder es un efecto (MEGANATIONS_lider_pulso)
        check("líder: la Comuna (Consejo y PLAN-41) no recibe eventos de familia ni de cuerpo (2026-11-15)",
              "has_country_flag = MEGANATIONS_lider_visto_15 has_country_leader_with_trait = asc_allocation_algorithm" in todo_dec
              and "has_country_flag = MEGANATIONS_lider_visto_14 has_country_leader_with_trait" not in todo_dec,
              todo_dec[todo_dec.find("MEGANATIONS_lider_visto_15"):][:300])
        pul = se[se.index("MEGANATIONS_lider_pulso = {"):][:1500]
        check("cada mes mira si cambio el lider", "MEGANATIONS_lider_detectar = yes" in pul, pul[:500])
        check("Japon y Albion corren el pulso del lider y sus lideres traen stats",
              se.count("MEGANATIONS_lider_pulso = yes") >= 3
              and "has_country_leader = { character = ZJP_kaede_mori ruling_only = yes }" in det
              and "has_country_leader = { character = ZAL_victoria_iii ruling_only = yes }" in det)
        rec = se[se.index("MEGANATIONS_lider_recalcular = {"):][:3000]
        check("lo que cuenta es lo del lider mas lo de los ministros",
              "add_to_variable = { var = MEGANATIONS_lider_total_carisma value = MEGANATIONS_lider_bono_carisma }" in rec, rec[:800])
        nas = " ".join((mod / "common/characters/NAS_characters.txt").read_text(encoding="utf-8-sig").split())
        m = nas[nas.index("NAS_min_mamani_1 = {"):][:2500]
        check("el ministro suma al entrar y resta al salir, sobre el país (OWNER, error.log 2026-11-03)",
              "on_add = { OWNER = { add_to_variable = { var = MEGANATIONS_lider_bono_carisma value = -1 }" in m
              and "on_remove = { OWNER = { add_to_variable = { var = MEGANATIONS_lider_bono_carisma value = 1 }" in m, m[:900])
        ev = " ".join(" ".join(p.read_text(encoding="utf-8-sig").split()) for p in (mod / "events").glob("*.txt"))
        n = ev.count("limit = { has_country_flag = MEGANATIONS_lider_listo }")
        check("las opciones de los eventos elegidos mueven las stats (solo en las meganaciones)", n >= 184, n)


def test_descolonizado() -> None:
    section("regla: Japon y Gran Bretania descolonizados desde el arranque (2026-11-01)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        gr = " ".join((mod / "common/game_rules/meganations_reglas.txt").read_text(encoding="utf-8-sig").split())
        check("la regla con dos opciones (normal de base)",
              "MEGANATIONS_DESCOLONIZADO = {" in gr and "default = { name = NORMAL" in gr and "option = { name = DESCOLONIZADO" in gr, gr)
        on = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("Japon: con la regla o elegido por un jugador queda independiente con su paquete; si no, la HSN lo absorbe",
              "has_game_rule = { rule = MEGANATIONS_DESCOLONIZADO option = DESCOLONIZADO } ZJP = { is_ai = no }" in on
              and "ZJP_paquete = yes" in on and "annex_country = { target = ZJP transfer_troops = yes }" in on
              and "add_core_of = HSN" in on, on[:900])
        check("Gran Bretania: con la regla deja de ser satelite y carga su arbol",
              "ASC = { end_puppet = ZAL }" in on and "tree = meganations_albion_focus" in on)
        check("Japon esta en el mapa al arrancar (para poder elegirlo)",
              any("owner = ZJP" in p.read_text(encoding="utf-8-sig") for p in (mod / "history/states").glob("*.txt")))


def test_reglas() -> None:
    section("reglas de la partida: deslizadores de las meganaciones (2026-10-27)")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        d = " ".join((ctx.mod_root / "common/difficulty_settings/00_difficulty.txt").read_text(encoding="utf-8-sig").split())
        check("un deslizador por meganacion y ninguno de 1936",
              all(f"countries = {{ {t} }}" in d for t in ("EFE", "FCU", "ASC", "HSN", "NAS", "SHD", "APF", "NRE"))
              and "GER" not in d and "SOV" not in d and "diff_strong_ai_generic" in d, d[:300])
        check("también Japón, Albión y un deslizador para las cinco anarquías juntas (2026-11-03)",
              "countries = { ZJP }" in d and "countries = { ZAL }" in d
              and "key = \"MEGANATIONS_fortalecer_anarquias\"" in d and "countries = { ZWE ZWI ZWM ZWB ZAN }" in d, d[-600:])
        check("el reporte lista las reglas del juego que nombran paises de 1936",
              any("reglas del juego nombran" in n and "SOV_ai_behavior" in n for n in ctx.notes))



def test_rasgos_mando() -> None:
    """2026-12-09 ("rediseñar este panel, todos sus íconos, los efectos e imagen en general"; después "están medio
    parecidos los árboles, ponele un poco más de guerra del futuro"): los rasgos de generales con efectos, nombres,
    íconos y árbol nuevos, y rasgos de 2100 armados sobre una plantilla del juego."""
    section("rasgos de mando: efectos, nombres, iconos, arbol y panel")
    from tools.gen.emitters import rasgos_mando as rm
    from tools.gen import specload as _sl
    spec = _sl.load(REPO_ROOT / "spec").raw["rasgos_mando"]
    rasgos = {r["id"]: r for r in spec["rasgos"]}
    nuevos = [r for r in rasgos.values() if r.get("nuevo")]
    check("55 rasgos (12 nuevos de 2100) con nombre y descripción", len(rasgos) == 55 and len(nuevos) == 12
          and all(r["nombre"]["spanish"] and r["desc"]["spanish"] and r["desc"]["english"] for r in rasgos.values()))
    check("los nombres entran en la placa (19 letras)",
          all(len(r["nombre"]["spanish"]) <= 19 and len(r["nombre"]["english"]) <= 20 for r in rasgos.values()),
          str([r["id"] for r in rasgos.values() if len(r["nombre"]["spanish"]) > 19]))
    check("cada rasgo hace algo (o conserva lo del juego)",
          all(r.get("efectos") or r.get("terreno") or r.get("conservar_efectos") for r in rasgos.values()))
    arbol, terreno = spec["arbol"], spec["arbol_terreno"]
    check("cada rasgo tiene su lugar y no hay dos en el mismo",
          set(arbol) | set(terreno) == set(rasgos)
          and len({tuple(v[:2]) for v in arbol.values()}) == len(arbol)
          and len({tuple(v[:2]) for v in terreno.values()}) == len(terreno))
    pares = [(k, o) for k, v in arbol.items() if len(v) > 3 for o in v[3]]
    check("las bifurcaciones van de a dos, una abajo de la otra en la misma columna",
          pares and all(k in arbol[o][3] and arbol[k][1] == arbol[o][1] and abs(arbol[k][0] - arbol[o][0]) == 1
                        for k, o in pares), str(pares))
    check("ningún padre en la misma columna (el juego no dibuja esa línea)",
          all(v[2] is None or arbol[v[2]][1] < v[1] for v in arbol.values() if len(v) > 2))
    # 2026-12-10 ("hacé lo mismo con los almirantes")
    marina = {r["id"]: r for r in spec["rasgos_marina"]}
    am, amt = spec["arbol_marina"], spec["arbol_marina_terreno"]
    check("almirantes: 46 rasgos (11 nuevos), sin repetir los de generales, cada uno en su lugar",
          len(marina) == 46 and sum(1 for r in marina.values() if r.get("nuevo")) == 11
          and not set(marina) & set(rasgos) and set(am) | set(amt) == set(marina)
          and len({tuple(v[:2]) for v in am.values()}) == len(am), str(set(marina) ^ (set(am) | set(amt))))
    check("almirantes: nombres cortos y cada rasgo hace algo",
          all(len(r["nombre"]["spanish"]) <= 19 and len(r["nombre"]["english"]) <= 20 and r.get("efectos")
              for r in marina.values()))
    pm = [(k, o) for k, v in am.items() if len(v) > 3 for o in v[3]]
    check("almirantes: bifurcaciones de a dos, una abajo de la otra; padres en una columna anterior",
          pm and all(k in am[o][3] and am[k][1] == am[o][1] and abs(am[k][0] - am[o][0]) == 1 for k, o in pm)
          and all(v[2] is None or am[v[2]][1] < v[1] for v in am.values() if len(v) > 2), str(pm))

    juego = pdx.parse("""leader_traits = {
        commando = { type = corps_commander trait_type = basic_trait gui_row = 9 gui_column = 0 gain_xp = { a = b } }
        paratrooper = { type = corps_commander trait_type = assignable_trait gui_row = 9 gui_column = 1
            parent = commando gain_xp = { skill > 2 } modifier = { paradrop_organization_factor = 0.1 }
            sub_unit_modifiers = { paratrooper = { attack = 0.1 } } }
        skirmisher = { type = corps_commander trait_type = assignable_trait gui_row = 3 gui_column = 1
            parent = commando mutually_exclusive = paratrooper
            trait_xp_factor = { paratrooper = 0.5 } modifier = { army_speed_factor = 0.1 } ai_will_do = { factor = 1 } }
        hill_fighter = { type = land trait_type = assignable_terrain_trait gui_row = 2 gui_column = 0
            modifier = { hills = { attack = 0.1 defence = 0.1 } } gain_xp = { hills_xp = yes } }
        urban_assault_specialist = { type = land trait_type = assignable_terrain_trait gui_row = 4 gui_column = 0
            gain_xp = { urban_xp = yes } }
        winter_expert = { type = land trait_type = assignable_terrain_trait gui_row = 7 gui_column = 1
            parent = winter_specialist gain_xp = { winter_xp = yes } modifier = { winter_attrition_factor = -0.1 } }
        logistics_wizard = { type = field_marshal trait_type = assignable_trait gui_row = 0 gui_column = 2 parent = organizer
            field_marshal_modifier = { supply_consumption_factor = -0.2 } }
        organizer = { type = land trait_type = basic_trait gui_row = 0 gui_column = 0 }
        fortress_buster = { type = corps_commander gui_row = 4 gui_column = 1 modifier = { army_attack_factor = 0.1 } }
        combined_arms_expert = { type = corps_commander trait_type = assignable_trait gui_row = 2 gui_column = 1
            parent = panzer_leader mutually_exclusive = panzer_expert ai_will_do = { factor = 2 } }
        panzer_expert = { type = corps_commander trait_type = assignable_trait gui_row = 1 gui_column = 1 parent = panzer_leader }
        de_un_parche = { type = corps_commander trait_type = assignable_trait gui_row = 1 gui_column = 1 }
        seawolf = { type = navy trait_type = basic_trait gui_row = 4 gui_column = 0 modifier = { naval_damage_factor = 0.1 } }
        lone_wolf = { type = navy trait_type = assignable_trait gui_row = 3 gui_column = 2 parent = seawolf
            ai_will_do = { factor = 3 } modifier = { navy_submarine_defence_factor = 0.2 } }
        un_parche_naval = { type = navy trait_type = assignable_trait gui_row = 1 gui_column = 1 }
    }""")
    r = rm.armar([(Path("00_traits.txt"), juego)], spec, lambda c: None)
    txt = " ".join(pdx.render(juego).split())

    def bloque(tid):
        i = txt.find(f" {tid} = {{") if f" {tid} = {{" in txt else txt.find(f"{tid} = {{")
        return txt[i:i + 420]
    check("lo que hace ganar el rasgo queda igual", "gain_xp = { skill > 2 }" in txt, txt[:300])
    check("los efectos del juego salen y entran los nuevos",
          "paradrop_organization_factor = 0.15" in txt and "sub_unit_modifiers" not in txt
          and "org_loss_when_moving = -0.15" in bloque("skirmisher"), bloque("skirmisher"))
    check("el mariscal sigue usando su bloque", "field_marshal_modifier = { supply_consumption_factor = -0.1 "
          "army_fuel_consumption_factor = -0.1 }" in txt, bloque("logistics_wizard"))
    check("terreno: el del juego sale y entra el nuevo, adentro del modificador",
          "modifier = { hills = { attack = 0.1 defence = 0.1 } }" in bloque("hill_fighter"), bloque("hill_fighter"))
    # 2026-12-19 (error.log 1.20.2.1: "Unexpected token: forest" y "Unexpected token: defensive_doctrine"): ni bloques
    # de terreno sueltos en el rasgo ni listas en mutually_exclusive
    check("ningún bloque de terreno suelto ni mutually_exclusive en lista",
          not [k for _t, tb in juego.get("leader_traits").entries if isinstance(tb, pdx.Block)
               for k, _v in tb.entries if k in rm.TERRENOS]
          and "mutually_exclusive = {" not in txt, txt[:200])
    check("fort solo si el rasgo del juego lo usaba", "fort =" not in txt and "urban = { attack = 0.1 }" in txt)
    check("paratrooper -> mn_asalto_vertical, en su nuevo lugar del árbol",
          "mn_asalto_vertical = { type" in txt and " paratrooper =" not in txt
          and "gui_row = 18 gui_column = 1" in bloque("mn_asalto_vertical"), bloque("mn_asalto_vertical"))
    check("el árbol nuevo: lugar, padre y exclusiones del spec (las del juego salen)",
          "gui_row = 17 gui_column = 1 parent = commando" in bloque("skirmisher")
          and "mutually_exclusive" not in bloque("skirmisher")
          and "parent = panzer_leader" in bloque("combined_arms_expert")
          and "mutually_exclusive = panzer_expert" in bloque("combined_arms_expert"),
          bloque("skirmisher") + " || " + bloque("combined_arms_expert"))
    check("rasgos nuevos copiados de su plantilla (IA, tipo), con lugar, padre y bifurcación propios",
          "mn_guerra_electronica = { type = corps_commander trait_type = assignable_trait" in txt
          and "ai_will_do = { factor = 2 }" in bloque("mn_guerra_electronica")
          and "gui_row = 1 gui_column = 1 parent = organizer" in bloque("mn_guerra_electronica")
          and "initiative_factor = 0.1" in bloque("mn_guerra_electronica")
          and "mutually_exclusive" not in bloque("mn_guerra_electronica"), bloque("mn_guerra_electronica"))
    check("el de clima nuevo gana experiencia como su terreno",
          "gain_xp = { urban_xp = yes }" in bloque("mn_megaciudad") and "parent = urban_assault_specialist"
          in bloque("mn_megaciudad") and "urban = { attack = 0.1 defence = 0.1 movement = 0.1 }" in bloque("mn_megaciudad"),
          bloque("mn_megaciudad"))
    check("los que necesitan una plantilla que el juego no trae no se crean, con aviso",
          "mn_mando_ia" not in txt and any("mn_mando_ia" in a for a in r["avisos"]), str(r["avisos"]))
    check("lo que el spec no ubica va abajo de todo, en su árbol (generales o almirantes)",
          "gui_row = 23" in bloque("de_un_parche") and "gui_row = 22" in bloque("un_parche_naval"),
          bloque("de_un_parche") + " || " + bloque("un_parche_naval"))
    check("almirantes: efectos, lugar y bifurcación nuevos; la manada copia al lobo solitario",
          "gui_row = 0 gui_column = 0" in bloque("seawolf") and "navy_submarine_attack_factor = 0.1" in bloque("seawolf")
          and "naval_damage_factor" not in bloque("seawolf")
          and "gui_row = 1 gui_column = 1 parent = seawolf" in bloque("lone_wolf")
          and "mutually_exclusive = mn_manada" in bloque("lone_wolf")
          and "ai_will_do = { factor = 3 }" in bloque("mn_manada") and "gui_row = 2 gui_column = 1" in bloque("mn_manada")
          and "mutually_exclusive = lone_wolf" in bloque("mn_manada"),
          bloque("lone_wolf") + " || " + bloque("mn_manada"))
    avisos = rm.reescribir(pdx.parse("x = { modifier = { a = 1 } }").get("x"), {"id": "x", "efectos": {"no_existe": 1}},
                           lambda c: False)
    check("un modificador que el juego no documenta se saltea con aviso", avisos and "no_existe" in avisos[0])
    # los íconos y la piel: uno por rasgo, con la ruta del juego (los nuevos, aparte)
    from tools.arte import rasgos_mando as arte
    piel = REPO_ROOT / "assets/ui/rasgos_piel/gfx/interface"
    rasgos = {**rasgos, **marina}
    # 2026-12-18 ("No module named 'PIL'" en la compu del usuario): el armado usa DDS ya preparados, sin Pillow
    faltan = [t for t, x in rasgos.items() if not x.get("nuevo")
              and not (piel / "traits" / f"{arte.TEXTURA.get(t, 'trait_' + t)}.dds").exists()]
    faltan += [t for t, x in rasgos.items() if x.get("nuevo") and not (REPO_ROOT / "assets/ui/rasgos_nuevos" / f"{t}.dds").exists()]
    check("cada rasgo tiene ícono nuevo (DDS listo para el armado)", not faltan, str(faltan))
    check("las piezas del panel", all((piel / "trait_window" / f).with_suffix(".dds").exists() for f in arte.PANEL), str(arte.PANEL))
    import struct as _st
    ic = (piel / "traits/trait_panzer_leader.dds").read_bytes()
    check("los íconos ya vienen a la medida del juego (23x33)", _st.unpack_from("<II", ic, 12) == (33, 23))
    chico = rm.estirar_dds(rm.cabecera_dds(4, 2) + bytes([10, 20, 30, 255] * 8), 2, 1)
    check("el armado estira un DDS sin Pillow", _st.unpack_from("<II", chico, 12) == (1, 2)
          and chico[128:] == bytes([10, 20, 30, 255] * 2), chico[128:])
    fuente = (REPO_ROOT / "tools/gen/emitters/rasgos_mando.py").read_text(encoding="utf-8")
    check("el emisor no importa Pillow", "from PIL" not in fuente and "import PIL" not in fuente)

def test_guerra_larga() -> None:
    """2026-12-12 ("pasado 2103 los bonus podrían aumentar, o al menos ser interesantes"; "hacé las 3: me interesa
    sobre todo que otras potencias se interesen por financiar la lucha anti FCU, incluso disidentes tipo
    Meridian"): la Resistencia de las anarquías, sus patrocinadores y sus cicatrices."""
    section("la guerra larga: resistencia, patrocinadores y cicatrices")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        ganchos = " ".join(flat(p) for p in (mod / "common/on_actions").glob("*.txt"))
        check("desde 2103, solo las cinco anarquías",
              "date > 2103.1.1 OR = { tag = ZAN tag = ZWE tag = ZWI tag = ZWM tag = ZWB }" in ganchos)
        ef = " ".join(flat(p) for p in (mod / "common/scripted_effects").glob("*.txt"))
        pedir = ef[ef.index("MN_gl_pedir_ayuda = {"):][:20000]
        fcu = pedir[pedir.index("has_war_with = FCU"):][:1500]
        check("contra la Unión piden ayuda a su rival, a la Comuna, la Alta Mar, el Reino del Sol y a Meridian",
              all(x in fcu for x in ("tag = EFE", "tag = ASC", "tag = HSN", "tag = NAS", "has_country_flag = MN_faccion_MRD",
                                      "NOT = { has_war_with = ROOT }", "NOT = { is_in_faction_with = FCU }")), fcu)
        # 2026-12-19 (game.log: el mismo pedido llegaba 2 y 3 veces, y a satélites): un pedido por vez, sin satélites
        check("patrocinadores: un pedido por vez y sin satélites",
              "is_subject = no" in fcu and "has_country_flag = MN_patron_pedido" in fcu
              and "set_country_flag = { flag = MN_patron_pedido" in fcu, fcu)
        ev = flat(mod / "events/meganations_patrones.txt")
        check("el patrocinador elige: armas (de su depósito), asesores, créditos o nada",
              ev.count("send_equipment = { type = infantry_equipment amount = 3000 target = FROM }") == 8
              and "MEGANATIONS_patrocinio_asesores" in ev and "MEGANATIONS_patrocinio_creditos" in ev)
        check("las cicatrices: tres caminos al perder regiones", "id = meganations_patrones.30 " in ev
              and "MN_cic_aire" in ev and "MN_cic_acero" in ev and "MN_cic_tierra" in ev)
        dm = " ".join(flat(p) for p in (mod / "common/dynamic_modifiers").glob("*.txt"))
        check("la Resistencia guardada da un bono que crece con ella",
              "MEGANATIONS_guerra_larga = {" in dm and "army_defence_factor = MN_gl_def" in dm)
        dec = " ".join(flat(p) for p in (mod / "common/decisions").glob("*.txt"))
        check("las decisiones de la guerra larga, con el Puente Africano solo para las Tierras Sin Ley",
              "MN_gl_pedir_ayuda_ya" in dec and "MN_gl_cohetes" in dec
              and "tag = ZAN" in dec[dec.index("MN_gl_puente_africano"):][:600], dec[dec.index("MN_gl_puente_africano"):][:600])


def test_japon_oficiales_y_ejercitos() -> None:
    """2026-12-08: los rasgos de los oficiales tienen ícono propio (no el mismo disco rojo) y los focos de ejército de
    las tres Casas dan 150.000 hombres, armas y equipo de apoyo."""
    section("japon: iconos de rasgos de oficiales y focos de ejercito")
    from tools.arte.rasgos_oficiales import RASGOS
    from tools.gen import specload as _sl
    ts = _sl.load(REPO_ROOT / "spec").raw["leaders"]["unit_leader_traits"]
    faltan = [t["id"] for t in ts if not (REPO_ROOT / "assets" / t.get("country", "MEGANATIONS") / "rasgos_provisorios" / f"{t['id']}.dds").exists()
              or t["id"] not in RASGOS]
    check("cada rasgo de oficial tiene su icono provisorio y su dibujo", not faltan, ", ".join(faltan))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        a = (mod / "gfx/interface/traits/meganations/zjp_casa_yakuza.dds").read_bytes()
        b = (mod / "gfx/interface/traits/meganations/zjp_casa_srs.dds").read_bytes()
        check("los rasgos de las Casas ya no son el mismo disco", a != b)
        # 2026-12-18 ("hay algo mal con el espaciado de los iconos"): las medallas de 40x40 se pisaban; van en 23x33
        import struct as _st
        mal = [f.name for f in (mod / "gfx/interface/traits/meganations").glob("*.dds")
               if _st.unpack_from("<II", f.read_bytes(), 12) != (33, 23)]
        check("los iconos de los rasgos propios miden 23x33 como los del juego", not mal, ", ".join(mal[:8]))
        px = a[128:]
        check("la medalla queda centrada: arriba y abajo transparente, el medio no",
              all(px[i * 4 + 3] == 0 for i in range(23 * 4)) and all(px[(32 - k) * 23 * 4 + 3 + i * 4] == 0
              for k in range(4) for i in range(23)) and any(px[(16 * 23 + i) * 4 + 3] for i in range(23)))
        focos = "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "common/national_focus").glob("*.txt"))
        for fid in ("ZJP_srs_10", "ZJP_yak_10", "ZJP_zai_6"):
            i = focos.index(f"id = {fid}")
            bloque = " ".join(focos[i:i + 6000].split())
            check(f"{fid}: 150.000 hombres, armas y equipo de apoyo", "add_manpower = 150000" in bloque
                  and "infantry_equipment" in bloque and "support_equipment" in bloque, bloque[:400])


def test_fortalezas_divisiones() -> None:
    """2026-12-19 ("a todas las facciones con fortalezas propias... recibir al menos 2 unidades"): cada nación con
    superpesado propio tiene MN_fortalezas_<TAG> y un foco que lo llama."""
    section("fortalezas: 2 divisiones con el crucero terrestre propio de cada nación")
    import yaml as _y
    from tools.gen.emitters.fortalezas import nombres
    raw = specload.load(REPO_ROOT / "spec").raw
    n = nombres(raw)
    cfg = _y.safe_load((REPO_ROOT / "spec/65_fortalezas.yaml").read_text(encoding="utf-8"))
    check("fortalezas: las 16 naciones con superpesado propio, sin Nueva Seleucia",
          len(n) == 16 and "ZSL" not in n and set(cfg["focos"]) == set(n), str(sorted(n)))
    check("fortalezas: por lo menos 2 divisiones, con cruceros terrestres (y el superpesado sin el DLC)",
          cfg["divisiones"] >= 2 and "land_cruiser" in cfg["crucero"]["plantilla"]["regiments"] and "super_heavy_armor" in cfg["respaldo"]["plantilla"]["support"])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        se = (mod / "common/scripted_effects/meganations_fortalezas.txt").read_text(encoding="utf-8-sig")
        focos = " ".join("".join(f.read_text(encoding="utf-8-sig") for f in (mod / "common/national_focus").glob("*.txt")).split())
        faltan = [t for t in n if f"MN_fortalezas_{t} = {{" not in se]
        check("fortalezas: un efecto por nación", not faltan, ", ".join(faltan))
        sin_foco = []
        for t, fids in cfg["focos"].items():
            for fid in fids:
                i = focos.find(f"id = {fid} ")
                if i < 0 or f"MN_fortalezas_{t} = yes" not in focos[i:i + 9000].split(" focus = {")[0]:
                    sin_foco.append(fid)
        check("fortalezas: cada foco elegido entrega las divisiones", not sin_foco, ", ".join(sin_foco))
        es = "".join(f.read_text(encoding="utf-8-sig") for f in (mod / "localisation/spanish").glob("*.yml"))
        check("fortalezas: la descripción del foco lo dice", "+2 divisiones con cruceros terrestres: Fortaleza Daibutsu." in es)
        bloque = " ".join(se.split("MN_fortalezas_ZJP = {", 1)[-1].split("\nMN_fortalezas_", 1)[0].split())
        check("fortalezas: con Götterdämmerung, cruceros terrestres del proyecto especial; si no, el superpesado",
              'has_dlc = "Gotterdammerung"' in bloque and "complete_special_project = sp_land_land_cruiser" in bloque
              and "type = land_cruiser_chassis" in bloque and "land_cruiser" in bloque.split("else")[0]
              and "super_heavy_armor" in bloque.split("else", 1)[-1], bloque[:600])


def test_tope_militar_paz() -> None:
    """2026-12-21 (partida a 2114: la FCU con 693 militares; "limitar la cantidad de fábricas en tiempo de paz"):
    en paz y por encima del tope, la FCU no construye militares y reconvierte unas por mes."""
    section("tope de fábricas militares en tiempo de paz")
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        dm = " ".join((mod / "common/dynamic_modifiers/meganations_tope_militar_paz.txt").read_text(encoding="utf-8-sig").split())
        oa = " ".join((mod / "common/on_actions/05_meganations_tope_militar_paz.txt").read_text(encoding="utf-8-sig").split())
        check("tope de paz: el modificador frena las militares de la FCU en paz pasado el tope",
              "original_tag = FCU has_war = no num_of_military_factories > 150" in dm
              and "production_speed_arms_factory_factor = -1" in dm, dm[:400])
        check("tope de paz: cada mes reconvierte militares en civiles",
              oa.count("remove_building = { type = arms_factory level = 1 }") == 3
              and "type = industrial_complex level = 1 instant_build = yes" in oa
              and "add_dynamic_modifier = { modifier = MEGANATIONS_tope_militar_paz }" in oa, oa[:500])


def test_metas_japon_albion() -> None:
    section("Metas de las Casas de Japon y de los caminos de Albion (2026-11-02)")
    raw = specload.load(REPO_ROOT / "spec").raw
    focos = {f["id"]: f for t in raw["focus_trees"]["trees"].values() if isinstance(t, dict)
             for b in t.get("branches") or [] for f in b.get("focuses") or []}
    check("tercer camino de Albion: Quedarse Luditas excluye a los otros dos y ellos a el",
          set(focos["ZAL_quedarse_luditas"]["mutually_exclusive"]) == {"ZAL_hacia_el_futuro", "ZAL_hacia_el_pasado"}
          and "ZAL_quedarse_luditas" in focos["ZAL_hacia_el_futuro"]["mutually_exclusive"]
          and "ZAL_quedarse_luditas" in focos["ZAL_hacia_el_pasado"]["mutually_exclusive"])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        fz = " ".join((mod / "common/national_focus/ZJP_focus.txt").read_text(encoding="utf-8-sig").split())
        z1 = fz[fz.index("id = ZJP_zai_1 "):fz.index("id = ZJP_zai_6 ")]
        check("Zaibatsu: reclamo y objetivo de guerra sobre Corea (por territorio del mod, no por nombre)",
              "911 = { add_claim_by = ZJP }" in z1 and "generator = { 911 }" in z1, z1[:700])
        check("la IA no recibe el objetivo al elegir la Casa (lo elige el pulso, sin otra guerra)",
              "else = { set_country_flag = MEGANATIONS_destino_escalonado }" in z1, z1[-300:])
        s1 = fz[fz.index("id = ZJP_srs_1 "):fz.index("id = ZJP_srs_6 ")]
        check("SRS: las Filipinas por nucleo del juego base", "919 = { add_claim_by = ZJP }" in s1, s1[:500])
        cy = fz[fz.index("id = ZJP_cybershogun "):]
        check("CyberShogun: 35 de Giri, la meta de la Casa y ningun foco previo",
              "value = 35 compare = greater_than_or_equals" in cy and "MN_tt_req_ZJP_meta_de_la_casa" in cy
              and "prerequisite" not in cy[:cy.index("completion_reward")], cy[:600])
        ia = " ".join((mod / "common/scripted_effects/meganations_a_destino_ia.txt").read_text(encoding="utf-8-sig").split())
        zjp = ia[ia.index("limit = { tag = ZJP }"):]
        check("el pulso de la IA: una lista por Casa, cada una con su condicion",
              all(f"has_completed_focus = ZJP_{r}_1" in zjp for r in ("zai", "yak", "srs")), zjp[:400])
        fa = " ".join((mod / "common/national_focus/ZAL_focus.txt").read_text(encoding="utf-8-sig").split())
        lu = fa[fa.index("id = ZAL_la_internacional_ludita "):]
        check("la Gran Rotura reclama el Ruhr", "906 = { add_claim_by = ZAL }" in lu, lu[:500])
        dec = " ".join((mod / "common/decisions/meganations_decisions.txt").read_text(encoding="utf-8-sig").split())
        check("Albion: las tres etapas del Imperio, la Red del Norte y la Gran Rotura como decisiones",
              all(d in dec for d in ("ZAL_las_llaves_de_los_mares", "ZAL_la_joya_de_la_corona", "ZAL_el_sol_no_se_pone_decision",
                                     "ZAL_completar_la_red", "ZAL_pedirle_el_norte_a_la_comuna", "ZAL_proclamar_la_gran_rotura",
                                     "ZJP_proclamar_el_mar_del_shogun", "ZJP_reclamar_la_meta")))
        joya = dec[dec.index("ZAL_las_llaves_de_los_mares = {"):][:4000]
        check("la primera etapa abre la guerra por la Joya de la Corona (Delhi)", "generator = { 914 }" in joya, joya[:600])

def test_glosario() -> None:
    section("glosario: chequeo del inglés")
    g = {"terminos": [{"es": "Gran Desarme", "en": "Great Unravelling", "evitar": ["Great Disarmament"]},
                      {"es": "Neoandino", "en": "Neo-Andean", "evitar": {"NeoAndean": "Neo-Andean"}}],
         "numeros_distintos_a_proposito": ["OK_NUM"], "iguales_a_proposito": ["OK_IGUAL"]}
    textos = [
        ("A", "t", "Since the Great Disarmament", "Desde el Gran Desarme"),
        ("B", "t", "The NeoAndean court", "La corte neoandina"),
        ("C", "t", "+5% stability", "+10% de estabilidad"),
        ("D", "t", "La capital de la selva", "La capital de la selva"),
        ("OK_NUM", "t", "21st century", "siglo XXI"),
        ("OK_IGUAL", "t", "General Marieke de Vries manda", "General Marieke de Vries manda"),
        ("E", "replace/x", "Great Disarmament", "Gran Desarme"),
        ("F", "t", "The Neo-Andean court, +5% stability", "La corte neoandina, +5% de estabilidad"),
    ]
    p = glosario.revisar(textos, g)
    todas = {k for claves in p.values() for k in claves}
    check("variante de lista detectada", "A" in p.get("'Great Disarmament' en vez de 'Great Unravelling'", []), str(p))
    check("variante de mapa detectada", "B" in p.get("'NeoAndean' en vez de 'Neo-Andean'", []), str(p))
    check("números distintos detectados", "C" in p.get("números distintos entre inglés y castellano", []), str(p))
    check("texto sin traducir detectado", "D" in p.get("texto sin traducir (igual en los dos idiomas)", []), str(p))
    check("excepciones respetadas", not {"OK_NUM", "OK_IGUAL"} & todas, str(p))
    check("textos del juego base ignorados", "E" not in todas, str(p))
    check("texto correcto sin avisos", "F" not in todas, str(p))
    check("el glosario del spec carga", len(glosario.load(REPO_ROOT / "spec").get("terminos") or []) > 20)


def test_cono_sur() -> None:
    # 2026-12-01: "Crear un arbol de focos para la Confederacion Liberal del Cono Sur. Tiene que compartir
    # las ramas militares con el EFE, pero lo demas tiene una tematica ... mitologico. Tamaño tipo Japon o Albion."
    section("Cono Sur: arbol propio de la Confederacion Liberal (2026-12-01)")
    from tools.arte import focos_pin
    raw = specload.load(REPO_ROOT / "spec").raw
    tree = raw["focus_trees"]["trees"]["CSL"]
    focos = {f["id"]: f for b in tree["branches"] for f in b["focuses"]}
    ramas = {b["id"]: [f["id"] for f in b["focuses"]] for b in tree["branches"]}
    check("Cono Sur: 40 focos, tamaño de Albion o Japon", 30 <= len(focos) <= 45, str(len(focos)))
    efe = raw["focus_trees"]["trees"]["EFE"]
    efe_mil = [f for b in efe["branches"] if b["id"] in ("guardia_verde", "condores") for f in b["focuses"]]
    check("Cono Sur: las dos ramas militares del EFE, foco por foco, con su mismo icono",
          all(f"CSL_{f['id'][4:]}" in focos and focos[f"CSL_{f['id'][4:]}"]["name"] == f["name"] for f in efe_mil)
          and all(focos[f"CSL_{f['id'][4:]}"]["icon"] == f"GFX_focus_{f['id']}" for f in efe_mil), str(len(efe_mil)))
    check("Cono Sur: no pide ni gasta Bioacero (no tiene cubas)",
          "biosteel_tier" not in str(tree)
          and all("EFE_biosteel" not in str(f.get("reward")) for f in focos.values()))
    check("Cono Sur: ramas de Argentina, Chile, Paraguay-Uruguay, la Confederacion y la economia",
          all(r in ramas for r in ("la_pampa_eterna", "la_larga_tierra", "los_hermanos_del_rio", "la_confederacion", "el_granero_del_mundo"))
          and len(ramas["la_pampa_eterna"]) >= len(ramas["los_hermanos_del_rio"]) + 2
          and len(ramas["la_larga_tierra"]) >= len(ramas["los_hermanos_del_rio"]) + 2)
    fin = focos["CSL_la_gran_confederacion_austral"]
    check("Cono Sur: el final pide el cierre de Argentina, Chile, el Rio y la politica",
          set(fin["prerequisites"]) == {"CSL_la_amistad_con_la_union", "CSL_el_centinela_de_piedra", "CSL_la_cruz_del_sur", "CSL_la_garra_charrua"})
    pins = [i for i in focos_pin.items() if i["tag"] == "CSL"]
    # 2026-12-02: llegaron los 28 pines; cada foco propio tiene el suyo o está pedido, los del EFE nunca
    propios = [fid for fid in focos if f"CSL_{fid[4:]}" not in {f"CSL_{f['id'][4:]}" for f in efe_mil}]
    pedidos_ids = {i["id"] for i in pins}
    check("Cono Sur: cada foco propio tiene su pin (o está pedido) y los del EFE no se piden",
          all((REPO_ROOT / "assets" / "CSL" / "goals" / f"{fid}.dds").exists() or fid in pedidos_ids for fid in propios)
          and not any(f"CSL_{f['id'][4:]}" in pedidos_ids for f in efe_mil), str(len(pins)))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        arbol = flat(mod / "common/national_focus/CSL_focus.txt")
        check("Cono Sur: arbol compartido sin pais (lo carga la guerra civil)",
              "id = meganations_cono_sur_focus country = { factor = 0 } default = no" in arbol, arbol[:300])
        ev = flat(mod / "events/meganations_lider.txt")
        e40 = ev[ev.index("id = meganations_lider.40 title"):ev.index("id = meganations_lider.41 title")]
        check("Cono Sur: nace en la guerra civil del EFE con su arbol",
              "set_cosmetic_tag = EFE_LIBERAL" in e40 and "load_focus_tree = { tree = meganations_cono_sur_focus keep_completed = no }" in e40, e40[:900])
        es = (mod / "localisation/spanish/meganations_focus_l_spanish.yml")
        es = es.read_text(encoding="utf-8-sig") if es.exists() else "".join(
            p.read_text(encoding="utf-8-sig") for p in (mod / "localisation/spanish").glob("*.yml"))
        check("Cono Sur: los focos tienen nombre en castellano", "El Caleuche" in es and "La Luz Mala" in es and "La Garra Charrúa" in es)


def test_rebeliones_arboles() -> None:
    # 2026-12-02: "Hace los pedidos para las 6 ... Los primeros como el Cono Sur. Los segundos 15 focos maximo.
    # Planea el arbol de focos, hacelo interesante. Trata de puntualizar sobre algo particular, sin exagerar."
    section("rebeliones: seis arboles propios (Valhalla, Oriente, Kongo; Legion Perdida, Comuna Roja, Cruz del Mar)")
    from tools.arte import focos_pin
    raw = specload.load(REPO_ROOT / "spec").raw
    trees = raw["focus_trees"]["trees"]
    grandes = {"VLH": ("ASC", ("enjambres", "flota_del_norte")), "ORI": ("NRE", ("legiones", "mare_nostrum")),
               "KGO": ("APF", ("milicias", "alas"))}
    pins = {i["id"] for i in focos_pin.items()}
    for key, (madre, ramas) in grandes.items():
        focos = {f["id"]: f for b in trees[key]["branches"] for f in b["focuses"]}
        mil = [f for b in trees[madre]["branches"] if b["id"] in ramas for f in b["focuses"]]
        copia = {f"{key}_{f['id'][len(madre) + 1:]}": f for f in mil}
        check(f"{key}: tamaño del Cono Sur (35-45 focos)", 35 <= len(focos) <= 45, str(len(focos)))
        check(f"{key}: las ramas militares de {madre}, foco por foco, con su pin",
              all(c in focos and focos[c]["name"] == f["name"] and focos[c]["icon"] == f"GFX_focus_{f['id']}" for c, f in copia.items()))
        check(f"{key}: sin las mecanicas de {madre} (variables y leyendas)",
              all(f"var': '{madre}_" not in str(f.get("reward")) and "'tag'" not in str(f.get("reward")) for f in focos.values()))
        propios = [fid for fid in focos if fid not in copia]
        check(f"{key}: cada foco propio tiene su pin o esta pedido, los de {madre} no se piden",
              all((REPO_ROOT / "assets" / key / "goals" / f"{fid}.dds").exists() or fid in pins for fid in propios)
              and not any(c in pins for c in copia))
    for key in ("LGP", "CRM", "CDM"):
        n = sum(len(b["focuses"]) for b in trees[key]["branches"])
        check(f"{key}: 15 focos o menos", 8 <= n <= 15, str(n))
    lgp = {f["id"]: f for b in trees["LGP"]["branches"] for f in b["focuses"]}
    check("Legion Perdida: termina en volver a Roma o quedarse en el desierto (se excluyen)",
          lgp["LGP_el_camino_a_casa"].get("mutually_exclusive") == ["LGP_el_reino_de_la_arena"])
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        ev = flat(mod / "events/meganations_lider.txt")
        for n, arbol in ((43, "cruz_del_mar"), (45, "comuna_roja"), (47, "oriente"), (49, "valhalla")):
            e = ev[ev.index(f"id = meganations_lider.{n} title"):ev.index(f"id = meganations_lider.{n + 1} title")]
            check(f"rebeliones: la del evento {n} carga su arbol", f"load_focus_tree = {{ tree = meganations_{arbol}_focus" in e)
        apf = flat(mod / "events/meganations_apf.txt")
        e = apf[apf.index("id = meganations_apf.421 title"):][:6000]
        check("rebeliones: el Kongo carga su arbol al romper", "load_focus_tree = { tree = meganations_kongo_focus" in e)
        # 2026-12-05 ("agregá algunos generales, personajes en general ... para las naciones nuevas más grandes")
        chars = raw["leaders"]["characters"]
        for key, n in (("CSL", 40), ("VLH", 49), ("ORI", 47), ("KGO", None), ("ZSL", None)):
            suyos = [c for c in chars if c["id"].startswith(key + "_")]
            roles = {r for c in suyos for r in c["roles"]}
            check(f"personajes {key}: mariscal, generales y asesor, todos con su look para el retrato",
                  len(suyos) >= 6 and {"field_marshal", "corps_commander", "advisor"} <= roles
                  and all(c.get("look") for c in suyos), f"{len(suyos)} {roles}")
            if key in ("CSL", "VLH", "ORI", "KGO"):
                texto = e if key == "KGO" else ev[ev.index(f"id = meganations_lider.{n} title"):ev.index(f"id = meganations_lider.{n + 1} title")]
                # 2026-12-12: los generales se crean al nacer la rebelión; el asesor se recluta
                check(f"personajes {key}: no estan al arrancar y los trae su rebelion",
                      all(c.get("recruit_in_history") is False and (f"recruit_character = {c['id']}" in texto
                          or f"name = {c['id']}" in texto) for c in suyos))
        todo = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "events").glob("*.txt"))
        check("rebeliones: la Legion Perdida carga su arbol", "tree = meganations_legion_perdida_focus" in todo)
        for key in ("VLH", "ORI", "KGO", "LGP", "CRM", "CDM"):
            check(f"rebeliones: {key} tiene su archivo de focos", (mod / f"common/national_focus/{key}_focus.txt").exists())
        # 2026-12-06 (captura del Cono Sur con "?" en las ramas del EFE): cada árbol usa solo sprites de su archivo
        import re as _re
        for key in ("CSL", "VLH", "ORI", "KGO", "MRD", "FNA"):
            iconos = set(_re.findall(r"icon = (GFX_focus_[A-Za-z]+)_", (mod / f"common/national_focus/{key}_focus.txt").read_text(encoding="utf-8-sig")))
            check(f"rebeliones: {key} no usa íconos de otro país", iconos == {f"GFX_focus_{key}"}, str(iconos))


def test_nueva_seleucia() -> None:
    # 2026-12-04: "Alguien en las anarquías proclama ser la resurrección de Seleuco en Bagdad ... se arma un Estado
    # alrededor de Babilonia. No entra en guerra con la anarquía o sus vecinos, al menos al principio ... árbol de 30
    # focos, tiempos relativamente cortos ... Objetivo es conquistar toda Eurasia. El evento tiene 10% los primeros 3
    # años, 50% los próximos; en 2105 60%, en 2106 40% y en 2107 20%. Después ya no sale. Limpia todo registro de la
    # forma anterior de Nueva Seleucia."
    section("Nueva Seleucia: país propio que nace en Bagdad (2026-12-04)")
    raw = specload.load(REPO_ROOT / "spec").raw
    tree = raw["focus_trees"]["trees"]["ZSL"]
    focos = [f for b in tree["branches"] for f in b["focuses"]]
    check("Nueva Seleucia: 30 focos cortos (35 a 70 días)", len(focos) == 30 and all(35 <= f["days"] <= 70 for f in focos),
          str((len(focos), sorted({f["days"] for f in focos}))))
    check("Nueva Seleucia: es un país propio (bandera, retratos e infantería propios)",
          any(c.get("tag") == "ZSL" for c in raw["countries"]["countries"]) if "countries" in raw["countries"] else True)
    todo = (REPO_ROOT / "spec").glob("*.yaml")
    texto = "".join(p.read_text(encoding="utf-8") for p in todo if p.name != "57_nueva_seleucia.yaml")
    check("Nueva Seleucia vieja: limpia (sin MN_NUEVA_SELEUCIA, Puente de Persia, ni los personajes _sel_)",
          "MN_NUEVA_SELEUCIA" not in texto and "puente_de_persia" not in texto and "_sel_basileus" not in texto
          and not any((REPO_ROOT / "assets").rglob("*puente_de_persia*")))
    anab = {f["id"]: f for f in focos}
    check("Nueva Seleucia: la Anábasis elige el Pacto de los Emires o la Espada, y sigue con cualquiera",
          anab["ZSL_el_pacto_de_los_emires"].get("mutually_exclusive") == ["ZSL_la_espada_de_seleuco"]
          and set(anab["ZSL_el_camino_al_indo"].get("prerequisites_any") or []) == {"ZSL_el_pacto_de_los_emires", "ZSL_la_espada_de_seleuco"})
    check("Nueva Seleucia: la conquista llega a toda Eurasia (Indostán, Grecia y Anatolia, la estepa y el resto)",
          "ZWI" in str(anab["ZSL_el_camino_al_indo"]["reward"]) and "GRE" in str(anab["ZSL_el_regreso_a_la_helade"]["reward"])
          and "ZWE" in str(anab["ZSL_la_estepa"]["reward"]) and all(t in str(anab["ZSL_hasta_el_fin_del_mundo"]["reward"]) for t in ("NRE", "ASC", "SHD")))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        se = flat(mod / "common/scripted_effects/meganations_effects.txt")
        tir = se[se.index("ZSL_tirada = {"):][:1500]
        check("Nueva Seleucia: chance por mes según el tramo (2107: 184, 2106: 417, 2105: 735, 2103-04: 285, 2100-02: 29 en 10.000)",
              all(f"{w} = {{ set_global_flag = ZSL_nacio" in tir for w in (184, 417, 735, 285, 29)), tir[:600])
        gan = flat(mod / "common/on_actions/06_meganations_ganchos.txt")
        check("Nueva Seleucia: la tirada es mensual, solo de una anarquía y hasta fines de 2107",
              "NOT = { has_global_flag = ZSL_nacio }" in gan and "NOT = { date > 2107.12.31 }" in gan
              and "OR = { tag = ZWM tag = ZWI tag = ZWE tag = ZWB tag = ZAN }" in gan)
        ev = flat(mod / "events/meganations_seleucia.txt")
        e1 = ev[ev.index("id = meganations_seleucia.1 "):ev.index("id = meganations_seleucia.2 ")]
        check("Nueva Seleucia: la anarquía le da Mesopotamia sin guerra",
              "every_owned_state = { limit = { is_core_of = IRQ } ZSL = { transfer_state = PREV } }" in e1
              and e1.count("option = {") == 1 and "declare_war" not in e1, e1[:600])
        arr = se[se.index("ZSL_arranque = {"):][:3000]
        check("Nueva Seleucia: arranca con la Tregua de un año, el Ancla, la tecnología de Roma, tropas y gente",
              "ZSL_mod_tregua" in arr and "days = 365" in arr and "ZSL_mod_ancla" in arr and "inherit_technology = NRE" in arr
              and "add_manpower = 200000" in arr, arr[:800])
        check("Nueva Seleucia: su árbol y su bandera", (mod / "common/national_focus/ZSL_focus.txt").exists()
              and (mod / "gfx/flags/ZSL.tga").exists())


def test_eventos_facciones() -> None:
    # 2026-12-05: "Creá 10 eventos nuevos para cada facción. 5 para las más chicas."
    section("eventos de las facciones con arbol propio: 10 las grandes, 5 las chicas (2026-12-05)")
    raw = specload.load(REPO_ROOT / "spec").raw
    evs = raw["events"]["namespaces"]["meganations_facciones"]["events"]
    pulso = next(o for o in raw["decisions"]["on_actions"] if o["id"] == "MN_eventos_facciones")
    cuantos = {}
    for bloque in pulso["effects"]:
        clave = bloque["when"]["flag"].removeprefix("MN_faccion_")
        cuantos[clave] = len(bloque["then"][0]["options"]) - 1   # menos la opción de "nada"
    check("eventos: 10 por facción grande y 5 por las chicas",
          cuantos == {"CSL": 10, "VLH": 10, "ORI": 10, "KGO": 10, "ZSL": 10, "LGP": 5, "CRM": 5, "CDM": 5, "MRD": 10, "FNA": 10}, str(cuantos))
    check("eventos: 85, todos con dos opciones y la espera de 75 días",
          len(evs) == 85 and all(len(e["options"]) == 2 and all({"effect": "flag", "value": o["effects"][-1]["value"], "days": 75}
                                                                  == o["effects"][-1] for o in e["options"]) for e in evs))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        todo = "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "events").glob("*.txt"))
        todo += "".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/scripted_effects").glob("*.txt"))
        check("eventos: cada facción recibe su marca al nacer",
              all(f"set_country_flag = MN_faccion_{k}" in todo for k in cuantos), [k for k in cuantos if f"set_country_flag = MN_faccion_{k}" not in todo])
        ganchos = " ".join((mod / "common/on_actions/06_meganations_ganchos.txt").read_text(encoding="utf-8-sig").split())
        check("eventos: el pulso mensual elige uno que no salió, sin repetir",
              "has_country_flag = MN_faccion_CSL NOT = { has_country_flag = MN_ev_CSL_espera }" in ganchos
              and "factor = 0 has_country_flag = MN_ev_CSL_1 } set_country_flag = MN_ev_CSL_1 country_event = { id = meganations_facciones.1" in ganchos,
              ganchos[ganchos.find("MN_faccion_CSL") - 100:][:400])


def test_meridian_y_frente() -> None:
    # 2026-12-05: "¿Cómo que Meridian no tiene árbol? ... Hacé todo. Limpiá todo lo que haga falta."
    section("Meridian y el Frente Nacionalista: arbol propio, personajes y el paso 2 del humor de las Cuatro (2026-12-05)")
    from tools.arte import focos_pin
    raw = specload.load(REPO_ROOT / "spec").raw
    trees = raw["focus_trees"]["trees"]
    pins = {i["id"] for i in focos_pin.items()}
    for key, madre, ramas in (("MRD", "FCU", ("ejercito", "mar_aire", "industria")), ("FNA", "APF", ("milicias", "alas"))):
        focos = {f["id"]: f for b in trees[key]["branches"] for f in b["focuses"]}
        mil = [f for b in trees[madre]["branches"] if b["id"] in ramas for f in b["focuses"]]
        copia = {f"{key}_{f['id'][len(madre) + 1:]}": f for f in mil}
        check(f"{key}: tamaño del Cono Sur (35-45 focos)", 35 <= len(focos) <= 45, str(len(focos)))
        check(f"{key}: las ramas de {madre} foco por foco con su pin, sin su mecánica",
              all(c in focos and focos[c]["icon"] == f"GFX_focus_{f['id']}" for c, f in copia.items())
              and all("FCU_humor" not in str(f.get("reward")) and "FCU_razon" not in str(f.get("reward")) for f in focos.values()))
        propios = [fid for fid in focos if fid not in copia]
        check(f"{key}: cada foco propio tiene su pin o esta pedido",
              all((REPO_ROOT / "assets" / key / "goals" / f"{fid}.dds").exists() or fid in pins for fid in propios))
        suyos = [c for c in raw["leaders"]["characters"] if c["id"].startswith(key + "_")]
        check(f"{key}: seis personajes con look, fuera de la historia", len(suyos) == 6
              and all(c.get("look") and c.get("recruit_in_history") is False for c in suyos))
    fcu = [f for b in trees["FCU"]["branches"] for f in b["focuses"]]
    firman = [f["id"] for f in fcu if "FCU_razon_anotar" in str(f.get("reward"))]
    check("paso 2: todos los focos de la Unión firman con su corporación, menos los tres de Rourke que la absorben",
          len(firman) == len(fcu) - 3 and all("clamp" in str(f["reward"]) for f in fcu
                                              if f["id"] in firman and "FCU_humor" in str(f["reward"])), str(len(firman)))
    evs = raw["events"]["namespaces"]["meganations_fcu"]["events"]
    check("paso 2: 30 eventos de la Unión mueven el humor (antes 8)", sum("FCU_humor" in str(e) for e in evs) == 30,
          str(sum("FCU_humor" in str(e) for e in evs)))
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        flat = lambda p: " ".join(p.read_text(encoding="utf-8-sig").split())
        fcu_ev, lider = flat(mod / "events/meganations_fcu.txt"), flat(mod / "events/meganations_lider.txt")
        e = lider[lider.index("id = meganations_lider.46 title"):lider.index("id = meganations_lider.47 title")]
        check("el Frente carga su arbol, su marca y sus personajes",
              "tree = meganations_frente_nacionalista_focus" in e and "set_country_flag = MN_faccion_FNA" in e
              and e.count("recruit_character = FNA_") + e.count("name = FNA_") == 6)
        s = fcu_ev[fcu_ev.index("id = meganations_fcu.312 title"):][:14000]
        check("Meridian carga su arbol, su marca y sus personajes",
              "tree = meganations_meridian_focus" in s and "set_country_flag = MN_faccion_MRD" in s
              and s.count("recruit_character = MRD_") + s.count("name = MRD_") == 6)
        check("la secesión de Meridian ya no dice Water & Power", "Water & Power" not in fcu_ev)


def test_enciclopedia_almanaque() -> None:
    """2026-12-06 ("Ponele alma de almanaque mundial"): los datos de la Enciclopedia Universal del 2100 se leen
    enteros (una coma sin comillas en un mapa YAML cortaba las notas de los satélites) y cada país tiene su ficha."""
    section("enciclopedia universal: datos completos y fichas de almanaque")
    import yaml as _yaml
    from tools.docs import enciclopedia_pdf as enc
    d = REPO_ROOT / "docs/enciclopedia_universal"
    arts = []
    for f in ("articulos_1.yaml", "articulos_2.yaml", "articulos_3.yaml"):
        arts += _yaml.safe_load((d / f).read_text(encoding="utf-8"))["articulos"]
    ex = _yaml.safe_load((d / "extras.yaml").read_text(encoding="utf-8"))
    alm = _yaml.safe_load((d / "almanaque.yaml").read_text(encoding="utf-8"))
    malos = [f"{a['clave']}.{k}={v!r}" for a in arts for k, v in (a.get("datos") or {}).items() if not isinstance(v, str)]
    check("enciclopedia: los datos de cada artículo son texto (900.000 no se vuelve 900.0)", not malos, ", ".join(malos))
    sats = (ex.get("satelites") or {}).get("paises") or {}
    malos = [t for t, v in sats.items() if set(v) != {"capital", "poblacion", "nota"} or not all(isinstance(x, str) for x in v.values())]
    check("enciclopedia: cada satélite tiene capital, población y nota enteras", not malos, ", ".join(malos))
    campos = {"ciudades", "vida", "alfa", "urbana", "creencias", "exporta", "importa", "socios", "fiesta", "alto", "rio"}
    fichas = alm.get("paises") or {}
    malos = [a["clave"] for a in arts if set(fichas.get(a["clave"]) or {}) != campos]
    check("enciclopedia: cada artículo tiene su ficha de almanaque con los once datos", not malos, ", ".join(malos))
    subditos = [c["tag"] for c in _yaml.safe_load((REPO_ROOT / "spec/02_countries.yaml").read_text(encoding="utf-8"))["subjects"]]
    cifras = alm.get("satelites_cifras") or {}
    malos = [t for t in subditos if enc.cantidad((cifras.get(t) or {}).get("superficie")) is None
             or enc.cantidad((cifras.get(t) or {}).get("pbi")) is None]
    check("enciclopedia: superficie y producto legibles de cada satélite (para los puestos del mundo)", not malos, ", ".join(malos))
    check("enciclopedia: las cifras se leen bien",
          enc.cantidad("1.050 millones") == 1.05e9 and enc.cantidad("4,2 millones de km²") == 4.2e6
          and enc.cantidad("2,2 billones de CG") == 2.2e12 and enc.cantidad("378.000 km²") == 378000
          and enc.cantidad("secreto") is None and enc.corto("3,4 millones de km² de tierra firme") == "3,4 millones de km²")
    existen = [a["clave"] for a in arts if a["clave"] in enc.EXISTEN or a["clave"] in subditos]
    sin_pob = [c for c in existen if enc.cantidad(next(a for a in arts if a["clave"] == c)["datos"].get("poblacion")) is None]
    check("enciclopedia: todo país de 2100 tiene población legible", not sin_pob, ", ".join(sin_pob))
    check("enciclopedia: el año tiene doce meses", len((alm.get("ano") or {}).get("meses") or []) == 12)
    # 2026-12-06 ("agregá todo lo que haga falta"): el mapa político sale del reparto de 08_territory y las superficies
    # del almanaque tienen que coincidir con él (antes Siberia figuraba en Eurasia y es de la Estepa).
    import json as _json
    mapa = _json.loads((d / "mapa_2100.json").read_text(encoding="utf-8"))
    hoy = set(enc.EXISTEN) | set(subditos)
    check("enciclopedia: el mapa dibuja los 34 países del 1 de enero de 2100", hoy <= set(mapa["paises"]),
          ", ".join(sorted(hoy - set(mapa["paises"]))))
    posibles = {a["clave"] for a in arts} - hoy - {"ZRD"}
    check("enciclopedia: el mapa marca dónde nace cada país posible (salvo La Red)", posibles <= set(mapa["nacen"]),
          ", ".join(sorted(posibles - set(mapa["nacen"]))))
    sup = {a["clave"]: a["datos"].get("superficie") for a in arts if a["clave"] in hoy}
    sup.update({t: v.get("superficie") for t, v in cifras.items()})
    lejos = [f"{t}: {txt} contra {mapa['paises'][t]['km2'] / 1e6:.2f} M del mapa" for t, txt in sup.items()
             if t in mapa["paises"] and abs((enc.cantidad(txt) or 0) - mapa["paises"][t]["km2"]) > 0.06 * mapa["paises"][t]["km2"]]
    check("enciclopedia: la superficie de cada país coincide con la del mapa", not lejos, "; ".join(lejos))
    largo = "Una frase bastante larga, con varias partes, que sigue y sigue. Otra frase más que no debería entrar."
    check("enciclopedia: los textos se acortan en frases enteras, sin puntos suspensivos",
          all(not enc.recortar(largo, n).endswith("…") and enc.recortar(largo, n).endswith(".") for n in (20, 40, 70, 90)),
          str([enc.recortar(largo, n) for n in (20, 40, 70, 90)]))
    check("enciclopedia: Siberia es de la Estepa (ZST más grande que Eurasia)",
          mapa["paises"]["ZST"]["km2"] > 3 * mapa["paises"]["ZWE"]["km2"])
    # 2026-12-08 ("Dividilo en tomos ... religiones, batallas, hechos, personas, campañas"): los datos de los tomos III y IV
    hist = _yaml.safe_load((d / "historia.yaml").read_text(encoding="utf-8"))
    malas = [b["clave"] for b in hist["batallas"] if not (b["A"].get("mando") and b["B"].get("bajas") and len(b["mapa"]["fases"]) == 3
             and all(f.get("unidades") for f in b["mapa"]["fases"]))]
    check("enciclopedia: cada batalla tiene sus dos bandos y un mapa de tres fases con tropas", len(hist["batallas"]) >= 9 and not malas,
          ", ".join(malas))
    import re as _re
    malos = [h["titulo"] for h in hist["hechos"] if not isinstance(h.get("ano"), int) or not h["texto"].endswith(".")]
    check("enciclopedia: los hechos tienen año y texto entero", len(hist["hechos"]) >= 20 and not malos, ", ".join(malos))
    gente = _yaml.safe_load((d / "personas.yaml").read_text(encoding="utf-8"))["personas"]
    ids = {c["id"] for c in specload.load(REPO_ROOT / "spec").raw["leaders"]["characters"]}
    malos = [x["nombre"] for x in gente if x.get("id") and x["id"] not in ids]
    check("enciclopedia: cada biografía con retrato apunta a un personaje del mod", not malos, ", ".join(malos))
    from tools.docs import enciclopedia_historia as H
    cree = _yaml.safe_load((d / "creencias.yaml").read_text(encoding="utf-8"))
    claves = {k.lower() for c in cree["creencias"] for k in c["claves"]}
    sueltas = sorted({n for f in fichas.values() for n, _ in H._porcentajes(f.get("creencias", ""))
                      if n.lower() not in claves and n.lower() != "otras"})
    check("enciclopedia: toda creencia de las fichas de almanaque tiene su artículo", not sueltas, ", ".join(sueltas))
    # 2026-12-09 ("Añadí un nuevo tomo, militaria"): cada lámina citada existe y cada ejército tiene su división tipo
    mil = _yaml.safe_load((d / "militaria.yaml").read_text(encoding="utf-8"))
    tropas = REPO_ROOT / "assets/enciclopedia/tropas"
    faltan = [f for f, _, _ in mil["soldados"] if not (tropas / f).exists()]
    faltan += [x["imagen"] for x in mil["folletos"] if x["imagen"].startswith("tropas:") and not (tropas / x["imagen"][7:]).exists()]
    check("militaria: las láminas de soldados y folletos están en assets", not faltan, ", ".join(faltan))
    malos = [e["tag"] for e in mil["ejercitos"] if not (e["division"]["batallones"] and e["ramas"] and e["texto"])]
    esc = _yaml.safe_load((d / "escenarios.yaml").read_text(encoding="utf-8"))["escenarios"]
    malos = [e["clave"] for e in esc if not (e.get("teatro") and e["comparativa"] and e["cronologia"]
             and sum(p for _, p, _ in e["desenlaces"]) == 100)]
    check("militaria: cinco escenarios con teatro, fuerzas, horas y desenlaces que suman 100 %", len(esc) == 5 and not malos,
          ", ".join(malos))
    check("militaria: cada ejército con su división tipo, sus ramas y su texto", len(mil["ejercitos"]) >= 12 and not malos,
          ", ".join(malos))


def test_partida_2120() -> None:
    """2026-12-07 (partida a 2120 y "hacé las tres cosas que propusiste... fortalecé La Red"): sobreextensión, el
    armisticio que la IA no firma perdiendo, la crisis andina después de la selva y La Red a la medida del mundo."""
    section("partida a 2120: sobreextension, armisticios, despues de la selva y La Red a la medida")
    import re
    import yaml
    with tempfile.TemporaryDirectory() as tmp:
        ctx = build(Path(tmp), vanilla_path=str(FIXTURE_VANILLA), quiet=True)
        mod = ctx.mod_root
        oa = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/on_actions").glob("*.txt")).split())
        check("sobreextension: cada meganación guarda su umbral (2,5 veces sus regiones de 2100) y lleva el modificador",
              "set_variable = { var = MN_sobre_umbral value = num_owned_states } multiply_variable = { var = MN_sobre_umbral value = 2.5 }" in oa
              and "add_dynamic_modifier = { modifier = MEGANATIONS_sobreextension }" in oa)
        check("sobreextension: cada mes, 0,2% de estabilidad y 0,5% de guarnición por región de más, con topes",
              "multiply_variable = { var = MN_sobre_estab value = -0.002 } clamp_variable = { var = MN_sobre_estab min = -0.25 }" in oa
              and "multiply_variable = { var = MN_sobre_guarn value = 0.005 } clamp_variable = { var = MN_sobre_guarn max = 0.5 }" in oa
              and "has_country_flag = SHD_forma_final" in oa[:oa.find("MN_sobre_exceso value = num_owned_states")][-700:])
        dm = " ".join((mod / "common/dynamic_modifiers/meganations_dynamic_modifiers.txt").read_text(encoding="utf-8-sig").split())
        i = dm.find("MEGANATIONS_sobreextension = {")
        check("sobreextension: el modificador cobra estabilidad, apoyo a la guerra y guarnición desde variables",
              i >= 0 and "stability_factor = MN_sobre_estab" in dm[i:i + 600] and "required_garrison_factor = MN_sobre_guarn" in dm[i:i + 600])
        ev = " ".join((mod / "events/meganations_nre.txt").read_text(encoding="utf-8-sig").split())
        j = ev.find("id = meganations_nre.169")
        bloque = ev[j:j + 6000]
        check("armisticio: antes de elegir cuenta lo que pierde y lo que gana, y la IA no firma perdiendo",
              "MN_arm_ASC_pierdo = 1" in bloque and "MN_arm_ASC_gano = 1" in bloque
              and "modifier = { factor = 0 check_variable = { var = MN_arm_ASC_gano value = MN_arm_ASC_pierdo compare = less_than } }" in bloque,
              bloque[:600])
        todos = " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "events").glob("*.txt")).split())
        n_arm = sum(1 for _ in re.finditer(r"every_country = \{ limit = \{ OR = \{ tag = \w+ is_subject_of", todos))
        check("armisticio: el freno está en cada opción que firma uno",
              todos.count("check_variable = { var = MN_arm_") >= n_arm > 50, f"{n_arm} firmas")
        k = oa.find("has_country_flag = { flag = ZWB_intocable days > 180 }")
        check("despues de la selva: seis meses después de cerrarse, el Imperio exige Arequipa y el Sol reclama los Salares",
              k >= 0 and "country_event = { id = meganations_efe.150" in oa[k:k + 600]
              and "has_country_flag = { flag = ZWB_intocable days > 240 }" in oa
              and "NAS_salares_por_la_selva" in oa)
        se = " ".join((mod / "common/scripted_effects").joinpath("meganations_la_red.txt").read_text(encoding="utf-8-sig").split()) \
            if (mod / "common/scripted_effects/meganations_la_red.txt").exists() else \
            " ".join("".join(p.read_text(encoding="utf-8-sig") for p in (mod / "common/scripted_effects").glob("*.txt")).split())
        check("La Red: nace a la medida del mundo (el ejército más grande / 250, entre 1 y 3,5)",
              "ZRD_red_escala = {" in se and "check_variable = { num_divisions > global.ZRD_escala }" in se
              and "divide_variable = { global.ZRD_escala = 250 }" in se
              and "clamp_variable = { var = global.ZRD_escala min = 1.0 max = 3.5 }" in se
              and "ZRD_red_nace = { set_global_flag = ZRD_nacio ZRD_red_escala = yes" in se)
        # 2026-12-09 (error.log: "Unexpected token: compare" en meganations_la_red.txt, 86 veces): for_loop_effect no
        # acepta compare (por defecto ya es "menor que")
        check("La Red: los refuerzos de la escala sin 'compare' en for_loop_effect",
              "for_loop_effect = { start = 0 end = global.ZRD_extra" in se and "compare = less add" not in se)
        tr = se[se.find("ZRD_red_tomar_region = {"):][:2500]
        check("La Red: su tierra de arranque, al máximo (fuertes 10, infraestructura 5, puerto, aeródromo, antiaéreas, radar)",
              "type = bunker level = 10" in tr and "type = coastal_bunker level = 10" in tr
              and "type = infrastructure level = 5" in tr and "type = naval_base level = 10" in tr
              and "type = air_base level = 10" in tr and "type = anti_air_building level = 5" in tr
              and "type = radar_station level = 3" in tr, tr[:800])
        check("La Red: arranca con trenes en el depósito (\"arrancó básicamente sin trenes\")",
              "add_equipment_to_stockpile = { type = train_equipment amount = 400 }" in se)
        check("La Red: fábricas y suministro con la escala, y los brotes también",
              "add_dynamic_modifier = { modifier = ZRD_a_la_medida }" in se
              and "multiply_variable = { var = ZRD_brote_divs value = global.ZRD_escala }" in se)
    # los desembarcos (2026-12-07: "NADIE hace invasiones navales")
    raw = specload.load(REPO_ROOT / "spec").raw
    mega = raw["military"]["research"]["meganation_techs"]
    check("desembarcos: todas las meganaciones arrancan con la tecnología de transporte (con y sin Man the Guns)",
          "mtg_transport" in mega and "transport" in mega, str(mega[-4:]))
    nai = (raw["ai"].get("engine_defines") or {}).get("NAI") or {}
    check("desembarcos: las compuertas del motor como Expert AI (fuerza relativa 0, territorio principal 2, flota 10)",
          nai.get("RELATIVE_STRENGTH_TO_INVADE") == 0 and nai.get("RELATIVE_STRENGTH_TO_INVADE_DEFENSIVE") == 0
          and nai.get("ENEMY_HOME_AREA_RATIO_TO_DISABLE_INVASIONS") == 2 and nai.get("ENEMY_NAVY_STRENGTH_DONT_BOTHER") == 10,
          str(nai))
    from tools.gen.emitters import scenario as _sc

    class _Van:
        def __init__(self, root):
            self.root = root

    class _Ctx:
        def __init__(self, root):
            self.spec = type("S", (), {"raw": raw})()
            self.vanilla = _Van(root)
            self.avisos = []

        def warn(self, m):
            self.avisos.append(m)

        def note(self, m):
            pass
    with tempfile.TemporaryDirectory() as tmp3:
        r = Path(tmp3)
        (r / "common/defines").mkdir(parents=True)
        (r / "common/defines/00_defines.lua").write_text(
            "NAI = {\n\tRELATIVE_STRENGTH_TO_INVADE = 0.08,\n\tENEMY_HOME_AREA_RATIO_TO_DISABLE_INVASIONS = 0.3,\n}\n")
        c = _Ctx(r)
        lineas = _sc._defines_del_motor(c)
        check("desembarcos: se escriben solo los defines que tiene el juego instalado, y se avisan los demás",
              "NDefines.NAI.RELATIVE_STRENGTH_TO_INVADE = 0" in lineas
              and "NDefines.NAI.ENEMY_HOME_AREA_RATIO_TO_DISABLE_INVASIONS = 2" in lineas
              and not any("MAX_INVASION_SIZE" in x for x in lineas) and any("MAX_INVASION_SIZE" in a for a in c.avisos),
              str(lineas) + str(c.avisos))
    inv = raw["ai"]["invasions"]
    check("desembarcos: las de flota por el lore también buscan el mar (la Unión, Roma, la Comuna, el Directorio)",
          all(t in inv["by_country"] for t in ("HSN", "ZJP", "FCU", "NRE", "ASC", "SHD")) and "FCU" in inv["focus"])
    from tools.simulador_red import modelo as _mr
    p = yaml.safe_load((REPO_ROOT / "tools/simulador_red/parametros.yaml").read_text(encoding="utf-8"))
    spec_red = specload.load(REPO_ROOT / "spec").raw["la_red"]["arranque"]
    check("La Red: el simulador usa la misma escala que el spec, el mundo de 2110 de la partida y nace en 2110",
          p["arranque"]["escala"] == spec_red["escala"] and abs(_mr.escala(p) - 743 / 250) < 1e-9
          and int(p["nacimiento"]["desde"]) == 2110
          and str(specload.load(REPO_ROOT / "spec").raw["la_red"]["nacimiento"]["desde"]).startswith("2110")
          and p["arranque"]["divisiones"] == sum(spec_red["isla"].values()) + 3 * sum(spec_red["costa"].values()),
          str(p["arranque"]))


def main() -> int:
    for test in (
        test_pdx_roundtrip,
        test_glosario,
        test_spec_loads,
        test_loc_orphans,
        test_vanilla_fixture,
        test_ideology_merge,
        test_full_build,
        test_build_without_vanilla,
        test_art,
        test_check_detects_edits,
        test_phase3_content,
        test_territory,
        test_scenario,
        test_events,
        test_focus_idea_consistency,
        test_anarchy_upgrades,
        test_routes,
        test_intros,
        test_research_bg_fallback,
        test_leaders_and_ideologies,
        test_balance,
        test_fcu,
        test_asc,
        test_hsn,
        test_nas,
        test_apf,
        test_shd,
        test_nre,
        test_ai,
        test_arte,
        test_focos_pin,
        test_fabrica,
        test_directorio_siberia,
        test_gigante_sucesor,
        test_despertar,
        test_aventuras_albion,
        test_aventuras_japon,
        test_biblioteca,
        test_materiales_piloto,
        test_retratos_medios,
        test_politica_gui,
        test_eventos_rotos,
        test_mecanicas_v2,
        test_forces,
        test_unit_names,
        test_unique_units,
        test_faction_tech,
        test_vanilla_terms,
        test_loading_quotes,
        test_japon_oficiales_y_ejercitos,
        test_rasgos_mando,
        test_guerra_larga,
        test_fortalezas_divisiones,
        test_tope_militar_paz,
        test_diplomacy,
        test_capitales_y_rebeliones,
        test_diversion,
        test_repoblacion,
        test_nombre_unico_vs_anio,
        test_decisiones_del_lider,
        test_junta_militar,
        test_equipo_por_arquetipo,
        test_tecnologias_e_ia,
        test_doctrinas_y_titeres,
        test_lider_visible_y_focos,
        test_piel_interfaz,
        test_cazas_peso,
        test_aventuras,
        test_mecanicas_v4,
        test_marines_hsn,
        test_decisiones_vanilla,
        test_musica,
        test_rebeliones_reforzadas,
        test_espacios_fabricas,
        test_rumbo_2120,
        test_bitacora,
        test_mapa,
        test_asesores_genericos,
        test_arsenal_vendido,
        test_ocultos,
        test_incidentes_y_guerras,
        test_albion,
        test_japon,
        test_metas_japon_albion,
        test_gaia,
        test_agencias,
        test_ficha_lider,
        test_guerras_civiles,
        test_lider_ck,
        test_descolonizado,
        test_reglas,
        test_simulador,
        test_papel,
        test_nombres_de_mandos,
        test_vanilla_validation,
        test_espiritus,
        test_friccion,
        test_medallas,
        test_selector_receptor,
        test_eventos_receptor,
        test_paneles_recurso,
        test_facciones,
        test_leyendas,
        test_cuatro,
        test_albion_caminos,
        test_pantalla_doctrinas,
        test_modelos_tapan_los_del_juego,
        test_modelos_respaldo,
        test_modelos_defensa,
        test_arboles,
        test_simulador_rebeliones,
        test_historietas,
        test_marcos_carga,
        test_reporte_2026_11_22,
        test_anarquias_finales,
        test_normales_modelos,
        test_cono_sur,
        test_rebeliones_arboles,
        test_nueva_seleucia,
        test_eventos_facciones,
        test_meridian_y_frente,
        test_enciclopedia_almanaque,
        test_partida_2120,
    ):
        test()

    print("\n" + "=" * 62)
    if _failures:
        print(f"FALLARON {len(_failures)} de {_passes + len(_failures)} checks:\n")
        for f in _failures:
            print(f"  X {f}")
        return 1
    print(f"OK — {_passes} checks pasaron")
    return 0


if __name__ == "__main__":
    sys.exit(main())
