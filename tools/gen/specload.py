"""Carga y valida spec/.

La validación es agresiva a propósito. El spec es la única fuente editable a
mano, así que es el único lugar donde puede entrar un error humano. Todo lo que
se detecte acá es un error que no llega a error.log.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml

from .errors import SpecError

SPEC_FILES = {
    "project": "00_project.yaml",
    "ideologies": "01_ideologies.yaml",
    "countries": "02_countries.yaml",
    "leaders": "03_leaders.yaml",
    "diplomacy": "04_diplomacy.yaml",
    "ideas": "05_ideas.yaml",
    "mechanics": "06_mechanics.yaml",
    "focus_trees": "07_focus_trees.yaml",
    "territory": "08_territory.yaml",
    "free_countries": "09_free_countries.yaml",
    "legacy": "10_legacy_lore.yaml",
    "scenario": "11_scenario.yaml",
    "events": "12_events.yaml",
    "military": "13_military.yaml",
    "decisions": "14_decisions.yaml",
    "balance": "15_balance.yaml",
    "ai": "16_ai.yaml",
    "research_look": "17_research.yaml",
    "intelligence": "18_intelligence.yaml",
    "unit_names": "19_unit_names.yaml",
    "unique_units": "20_unique_units.yaml",
    "medallas": "40_medallas.yaml",   # 2026-11-12: medallas de la Ficha del Líder
    "adventures": "21_aventuras.yaml",
    # 2026-12-09: los rasgos de mando (nombres, efectos e íconos del árbol de generales)
    "rasgos_mando": "63_rasgos_mando.yaml",
    "fortalezas": "65_fortalezas.yaml",   # 2026-12-19: las fortalezas terrestres como divisiones
    "questions": "99_open_questions.yaml",
}

# Archivos que se suman encima de los anteriores (2026-10-17, segundo análisis
# de rutas): las mecánicas nuevas viven en su propio archivo para no chocar con
# los cambios que se hacen al mismo tiempo en 12_events y 14_decisions.
OVERLAY_FILES = ["22_mecanicas_v4.yaml", "23_rumbo_2120.yaml", "24_japon.yaml", "25_ocultos.yaml", "26_guerras_civiles.yaml", "27_lider_ck.yaml", "28_descolonizado.yaml",
                 # 2026-11-01: Japón y Gran Bretaña al 65% de una meganación (sin tocar focos)
                 "29_japon_ampliado.yaml", "30_albion_ampliada.yaml", "31_lider_japon_albion.yaml",
                 # 2026-11-02: lo que persigue cada Casa de Japón y cada camino de Albión
                 "32_metas_japon_albion.yaml",
                 # 2026-11-03: agentes de inteligencia propios de cada potencia
                 "33_agentes.yaml",
                 # 2026-11-06: el Directorio más frágil, Eurasia mejor abastecida, Siberia se levanta
                 "35_directorio_siberia.yaml",
                 # 2026-11-06: el Gigante (la Coalición de Ginebra por tamaño) y la Crisis del Sucesor
                 "36_gigante_sucesor.yaml", "37_el_despertar.yaml", "38_aventuras_albion.yaml", "39_aventuras_japon.yaml",
                 # 2026-11-14: puntos de fricción entre potencias, el Pacto de las Restauraciones y la Línea
                 "41_friccion.yaml",
                 # 2026-11-20: Tierras Sin Ley forma un Estado (La República Última o Liberculto); va antes
                 # que las Leyendas porque dos de ellas llegan con focos de este árbol
                 "48_tierras_sin_ley.yaml",
                 # 2026-11-16: las Leyendas, seis personajes legendarios por nación
                 "42_leyendas.yaml",
                 # 2026-11-17: el humor de las Cuatro de la Unión
                 "43_las_cuatro.yaml",
                 # 2026-11-17: Albión distinta en cada camino
                 "44_albion_caminos.yaml",
                 # 2026-11-18: el rediseño de los árboles de foco de las ocho potencias
                 "45_arboles.yaml",
                 # 2026-11-18: la Historieta, la introducción de cada nación en 8 viñetas
                 "46_historietas.yaml",
                 # 2026-11-20: el final de cada anarquía (Amazonas en paz, Nueva Seleucia, ...)
                 "47_anarquias_finales.yaml",
                 # 2026-11-20: La Red, la Revolución de las Máquinas de 2110
                 "49_la_red.yaml",
                 # 2026-12-01: el árbol propio de la Confederación Liberal del Cono Sur
                 "50_cono_sur.yaml",
                 # 2026-12-02: los árboles de seis rebeliones (tres grandes y tres de 15 focos o menos)
                 "51_valhalla.yaml", "52_oriente.yaml", "53_kongo.yaml",
                 "54_legion_perdida.yaml", "55_comuna_roja.yaml", "56_cruz_del_mar.yaml",
                 # 2026-12-04: Nueva Seleucia, país propio que nace en Bagdad (reemplaza el Puente de Persia)
                 "57_nueva_seleucia.yaml",
                 "58_eventos_facciones.yaml",
                 # 2026-12-05: Meridian y el Frente Nacionalista Africano con árbol propio
                 "59_meridian.yaml", "60_frente_nacionalista.yaml", "61_sobreextension.yaml", "62_despues_de_la_selva.yaml",
                 # 2026-12-12: La Guerra Larga de las anarquías (Resistencia, patrocinadores contra la FCU y los demás, cicatrices)
                 "64_guerra_larga.yaml"]


def merge_overlay(raw: dict[str, Any], overlay: dict[str, Any], filename: str) -> None:
    """Suma un archivo de mecánicas a lo ya cargado.

    Claves que entiende (todas opcionales):
      decisions: {categories, scripted_effects, dynamic_modifiers} -> se agregan
                 a 14_decisions; variable_names se mezcla.
      extend_scripted_effects: {id: [efectos]} -> se agregan al final de un
                 efecto que ya existe (los pulsos mensuales).
      events: {namespaces: {ns: {country, events}}} -> eventos nuevos en un
                 espacio que ya existe (mismo país) o en uno nuevo.
      leaders: {characters, leader_traits} -> se agregan a 03_leaders.
      adventures: {sagas: {clave: saga}} -> sagas nuevas junto a las de 21_aventuras.
    Un id repetido es un error: el archivo nuevo nunca pisa lo viejo.
    """
    where = filename

    def add_unique(target: list, items: list, what: str) -> None:
        seen = {x.get("id") for x in target}
        for item in items or []:
            if item.get("id") in seen:
                raise SpecError(f"{what} '{item.get('id')}' ya existe", where=where)
            seen.add(item.get("id"))
            target.append(item)

    # 2026-11-16: las Leyendas (42_leyendas.yaml) vienen compactas; tools/gen/leyendas_spec.py arma
    # el personaje, su rasgo, su evento de llegada y su llave, y eso entra como un overlay más
    if overlay.get("leyendas"):
        from . import leyendas_spec
        overlay = dict(overlay)
        merge_overlay(raw, leyendas_spec.expandir(overlay.pop("leyendas")), filename)

    # 2026-11-18: Rediseño de los árboles de foco (45_arboles.yaml): conexiones nuevas y forma de cada árbol
    if overlay.get("arboles"):
        overlay = dict(overlay)
        arboles = overlay.pop("arboles")
        raw["arboles"] = arboles
        ext = dict(overlay.get("extend_focuses") or {})
        for tag, cfg in arboles.items():
            for fid, patch in (cfg.get("conexiones") or {}).items():
                ext[fid] = {**ext.get(fid, {}), **{k: (v if v else None) for k, v in patch.items()}}
            if cfg.get("forma"):
                (raw.get("focus_trees") or {}).get("trees", {})[tag]["forma"] = cfg["forma"]
        overlay["extend_focuses"] = ext
    # 2026-11-18: la Historieta (46_historietas.yaml): la introducción se vuelve una página de historieta
    if overlay.get("historietas"):
        from . import historietas_spec
        overlay = dict(overlay)
        raw["historietas"] = historietas_spec.expandir(raw, overlay.pop("historietas"))
    # 2026-11-17: Albión distinta en cada camino (44_albion_caminos.yaml): banderas de transición y retratos
    if overlay.get("albion_caminos"):
        from . import albion_caminos_spec
        raw["albion_caminos"] = overlay["albion_caminos"]
        overlay = dict(overlay)
        extra = albion_caminos_spec.expandir(raw, overlay.pop("albion_caminos"))
        overlay["extend_focuses"] = {**(overlay.get("extend_focuses") or {}), **extra["extend_focuses"]}

    dec_new = overlay.get("decisions") or {}
    dec = raw.setdefault("decisions", {})
    all_decisions = [d for c in dec.get("categories") or [] for d in c.get("decisions") or []]
    for cat in dec_new.get("categories") or []:
        add_unique(all_decisions, cat.get("decisions") or [], "decision")
    add_unique(dec.setdefault("categories", []), dec_new.get("categories"), "categoria")
    add_unique(dec.setdefault("scripted_effects", []), dec_new.get("scripted_effects"), "scripted_effect")
    add_unique(dec.setdefault("dynamic_modifiers", []), dec_new.get("dynamic_modifiers"), "dynamic_modifier")
    names = dec.setdefault("variable_names", {})
    for key, value in (dec_new.get("variable_names") or {}).items():
        if key in names:
            raise SpecError(f"variable_names '{key}' ya existe", where=where)
        names[key] = value

    by_id = {e["id"]: e for e in dec.get("scripted_effects") or []}
    for sid, effects in (overlay.get("extend_scripted_effects") or {}).items():
        if sid not in by_id:
            raise SpecError(f"extend_scripted_effects: '{sid}' no existe en 14_decisions", where=where)
        by_id[sid]["effects"] = list(by_id[sid].get("effects") or []) + list(effects or [])

    namespaces = raw.setdefault("events", {}).setdefault("namespaces", {})
    for ns, block in ((overlay.get("events") or {}).get("namespaces") or {}).items():
        if ns in namespaces:
            if namespaces[ns].get("country") != block.get("country"):
                raise SpecError(f"{ns}: el pais no coincide con 12_events", where=where)
            add_unique(namespaces[ns].setdefault("events", []), block.get("events"), f"evento {ns}")
        else:
            namespaces[ns] = block

    # 2026-11-01 ("volverlo más Crusader Kings"): las stats del líder. `lider_ck.eventos`
    # suma a opciones de eventos ya existentes cambios de Carisma, Astucia, Prestigio
    # y Salud ({"ns.id": [ {carisma: 2}, {}, ... ] }, una entrada por opción).
    if overlay.get("lider_ck"):
        # 2026-11-01: un archivo posterior puede sumar ministros y eventos (Japón y Albión
        # ampliados viven en 29/30; sus stats, en 31)
        ck = raw.setdefault("lider_ck", {})
        ministros = ck.setdefault("ministros", {})
        for cid, cambios in (overlay["lider_ck"].get("ministros") or {}).items():
            if cid in ministros:
                raise SpecError(f"lider_ck: el ministro '{cid}' ya tiene stats", where=where)
            ministros[cid] = cambios
        eventos = ck.setdefault("eventos", {})
        for key in overlay["lider_ck"].get("eventos") or {}:
            if key in eventos:
                raise SpecError(f"lider_ck: el evento '{key}' ya tiene stats", where=where)
        eventos.update(overlay["lider_ck"].get("eventos") or {})
        _lider_ck_eventos(namespaces, overlay["lider_ck"].get("eventos") or {}, where)

    # 2026-11-01: reglas propias de la partida (Custom Game Rules)
    if overlay.get("game_rules"):
        add_unique(raw.setdefault("game_rules", []), overlay["game_rules"], "regla")

    # 2026-10-27 (Rumbo a 2120): los incidentes de frontera con la Anarquía
    if overlay.get("anarchy_incidents"):
        if raw.get("anarchy_incidents"):
            raise SpecError("anarchy_incidents ya existe", where=where)
        raw["anarchy_incidents"] = overlay["anarchy_incidents"]
    # 2026-11-03: agentes de inteligencia con retrato propio
    if overlay.get("agentes"):
        if raw.get("agentes"):
            raise SpecError("agentes ya existe", where=where)
        raw["agentes"] = overlay["agentes"]
        raw["agentes_grupos"] = overlay.get("agentes_grupos") or {}
    # 2026-11-20: La Red (la mecánica la escribe tools/gen/emitters/la_red.py)
    if overlay.get("la_red"):
        if raw.get("la_red"):
            raise SpecError("la_red ya existe", where=where)
        raw["la_red"] = overlay["la_red"]
    if overlay.get("power_wars"):
        if raw.get("power_wars"):
            raise SpecError("power_wars ya existe", where=where)
        raw["power_wars"] = overlay["power_wars"]

    # 2026-10-27 (Albión): árboles de focos, nombres cosméticos y ganchos del juego
    trees_new = (overlay.get("focus_trees") or {}).get("trees") or {}
    trees = raw.setdefault("focus_trees", {}).setdefault("trees", {})
    for key, tree in trees_new.items():
        if key in trees:
            raise SpecError(f"arbol de focos '{key}' ya existe", where=where)
        trees[key] = tree
    # 2026-11-02 (metas de Japón y Albión): ramas nuevas en un árbol que ya existe
    # (`add_branches: {árbol: [ramas]}`) y cambios a focos ya escritos
    # (`extend_focuses: {foco: {reward_append: [..], clave: valor}}`; valor null borra la clave)
    by_tree = {t.get("id", k): t for k, t in trees.items() if isinstance(t, dict)}
    by_tree.update({k: t for k, t in trees.items() if isinstance(t, dict)})
    for key, branches in (overlay.get("add_branches") or {}).items():
        if key not in by_tree:
            raise SpecError(f"add_branches: el arbol '{key}' no existe", where=where)
        by_tree[key].setdefault("branches", []).extend(branches or [])
    focus_by_id = {f["id"]: f for t in trees.values() if isinstance(t, dict)
                   for b in t.get("branches") or [] for f in b.get("focuses") or []}
    for fid, patch in (overlay.get("extend_focuses") or {}).items():
        if fid not in focus_by_id:
            raise SpecError(f"extend_focuses: el foco '{fid}' no existe", where=where)
        focus = focus_by_id[fid]
        for k, v in (patch or {}).items():
            if k == "reward_append":
                focus["reward"] = list(focus.get("reward") or []) + list(v or [])
            elif k == "mutually_exclusive_append":
                focus["mutually_exclusive"] = list(focus.get("mutually_exclusive") or []) + list(v or [])
            elif v is None:
                focus.pop(k, None)
            else:
                focus[k] = v
    countries = raw.setdefault("countries", {})
    add_unique(countries.setdefault("cosmetic_tags", []), overlay.get("cosmetic_tags"), "cosmetic_tag")
    # 2026-11-06: aventuras nuevas (2110, Japón, Albión) en su propio archivo: sagas que se suman
    # a las de 21_aventuras (misma clave = error)
    sagas_new = (overlay.get("adventures") or {}).get("sagas") or {}
    if sagas_new:
        sagas = raw.setdefault("adventures", {}).setdefault("sagas", {})
        for key, saga in sagas_new.items():
            if key in sagas:
                raise SpecError(f"aventura '{key}' repetida", where=where)
            sagas[key] = saga
    hooks = dec_new.get("on_actions") or []
    add_unique(dec.setdefault("on_actions", []), hooks, "on_action")

    # 2026-11-14: los puntos de fricción (41_friccion.yaml); lo igual para todos los pares
    # (crisis, tratado, decisiones) se arma en tools/gen/friccion_spec.py
    # 2026-11-17: el humor de las Cuatro de la Unión (43_las_cuatro.yaml, tools/gen/cuatro_spec.py)
    if overlay.get("cuatro"):
        from . import cuatro_spec
        raw["cuatro"] = overlay["cuatro"]
        cuatro_spec.expandir(raw, overlay["cuatro"])
        # 2026-12-25: estos eventos nacen recién acá, así que sus stats del Líder se anotan ahora (como 27_lider_ck)
        lider = overlay["cuatro"].get("lider") or {}
        raw.setdefault("lider_ck", {}).setdefault("eventos", {}).update(lider)
        _lider_ck_eventos(namespaces, lider, where)
    if overlay.get("friccion"):
        if raw.get("friccion"):
            raise SpecError("friccion ya existe", where=where)
        raw["friccion"] = overlay["friccion"]
        from . import friccion_spec
        friccion_spec.expandir(raw, overlay["friccion"])

    leaders_new = overlay.get("leaders") or {}
    leaders = raw.setdefault("leaders", {})
    add_unique(leaders.setdefault("characters", []), leaders_new.get("characters"), "personaje")
    add_unique(leaders.setdefault("leader_traits", []), leaders_new.get("leader_traits"), "rasgo")
    # 2026-11-01 (las Casas de Japón): rasgos propios de generales y almirantes
    add_unique(leaders.setdefault("unit_leader_traits", []), leaders_new.get("unit_leader_traits"), "rasgo de general")


# Marcadores de "todavía no lo sabemos". Un emisor que se topa con esto debe
# levantar BlockedError con la Qxxx correspondiente, nunca inventar un default.
UNKNOWN = {"unknown", "not_started", None}


@dataclass
class Country:
    tag: str
    name_en: str
    name_es: str
    adj_en: str
    adj_es: str
    ideology: str
    ideology_group: str
    color: tuple[int, int, int]
    is_major: bool
    is_subject: bool
    overlord: str | None
    capital: str | None
    raw: dict[str, Any]

    @property
    def map_color(self) -> tuple[int, int, int]:
        """Color del MAPA (2026-11-15, prueba del Pacífico): `map_color_rgb` si está; si no, el de
        identidad (`color_rgb`), que siguen usando la interfaz, las banderas y los retratos provisorios."""
        c = self.raw.get("map_color_rgb")
        return tuple(c) if c and len(c) == 3 else self.color  # type: ignore[return-value]

    @property
    def filename(self) -> str:
        """Nombre del archivo en common/countries/. Sin espacios: los espacios
        en rutas de Paradox funcionan pero complican los scripts."""
        return self.name_en.replace(" ", "_").replace("'", "")


class Spec:
    def __init__(self, root: Path):
        self.root = root
        self.raw: dict[str, Any] = {}
        for name, filename in SPEC_FILES.items():
            path = root / filename
            if not path.exists():
                raise SpecError(f"falta spec/{filename}", where="specload")
            try:
                self.raw[name] = yaml.safe_load(path.read_text(encoding="utf-8"))
            except yaml.YAMLError as exc:
                raise SpecError(f"spec/{filename} no parsea: {exc}", where="specload") from exc
        for filename in OVERLAY_FILES:
            path = root / filename
            if path.exists():
                try:
                    overlay = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
                except yaml.YAMLError as exc:
                    raise SpecError(f"spec/{filename} no parsea: {exc}", where="specload") from exc
                merge_overlay(self.raw, overlay, filename)
        self.countries: list[Country] = []
        self._build_countries()
        self.validate()

    # -- construcción -------------------------------------------------------

    def _build_countries(self) -> None:
        data = self.raw["countries"]
        for entry in data.get("major_powers", []) or []:
            self.countries.append(self._country(entry, subject=False))
        for entry in data.get("subjects", []) or []:
            self.countries.append(self._country(entry, subject=True))
        for entry in data.get("independents", []) or []:
            self.countries.append(self._country(entry, subject=False))

    def _country(self, entry: dict, *, subject: bool) -> Country:
        tag = entry["tag"]
        name = entry.get("name") or {}
        adj = entry.get("adjective") or {}
        color = entry.get("color_rgb")
        if not color or len(color) != 3:
            raise SpecError(f"{tag}: color_rgb invalido o ausente", where="02_countries.yaml")
        capital = entry.get("capital")
        return Country(
            tag=tag,
            name_en=name.get("english", ""),
            name_es=name.get("spanish", ""),
            adj_en=adj.get("english", ""),
            adj_es=adj.get("spanish", ""),
            ideology=entry.get("ideology", ""),
            ideology_group=entry.get("ideology_group", ""),
            color=tuple(color),  # type: ignore[arg-type]
            is_major=bool(entry.get("is_major")),
            is_subject=subject,
            overlord=entry.get("overlord"),
            capital=None if capital in UNKNOWN else capital,
            raw=entry,
        )

    # -- validación ---------------------------------------------------------

    def validate(self) -> None:
        problems: list[str] = []

        # TAGs
        seen: set[str] = set()
        for c in self.countries:
            if len(c.tag) != 3 or not c.tag.isalpha() or not c.tag.isupper():
                problems.append(
                    f"{c.tag}: los TAG de HOI4 son exactamente 3 letras mayusculas. "
                    f"Ver 00_project.yaml -> AD001"
                )
            if c.tag in seen:
                problems.append(f"{c.tag}: TAG duplicado")
            seen.add(c.tag)
            for field_name, value in (
                ("name.english", c.name_en),
                ("name.spanish", c.name_es),
                ("adjective.english", c.adj_en),
                ("adjective.spanish", c.adj_es),
            ):
                if not value:
                    problems.append(f"{c.tag}: falta {field_name}")
            for channel, value in zip("rgb", c.color):
                if not isinstance(value, int) or not 0 <= value <= 255:
                    problems.append(f"{c.tag}: componente {channel} de color fuera de rango: {value}")

        # Ideologías: todo país tiene que apuntar a un type que exista
        types, groups = self.ideology_index()
        for c in self.countries:
            if c.ideology not in types:
                problems.append(
                    f"{c.tag}: ideologia '{c.ideology}' no definida en 01_ideologies.yaml"
                )
            elif types[c.ideology] != c.ideology_group:
                problems.append(
                    f"{c.tag}: declara ideology_group '{c.ideology_group}' pero "
                    f"'{c.ideology}' vive en el grupo '{types[c.ideology]}'"
                )
            if c.ideology_group not in groups:
                problems.append(f"{c.tag}: grupo ideologico desconocido '{c.ideology_group}'")

        # Overlords
        tags = {c.tag for c in self.countries}
        for c in self.countries:
            if c.is_subject and c.overlord not in tags:
                problems.append(f"{c.tag}: overlord '{c.overlord}' no existe")

        # Diplomacia contra el roster
        for rel in self.raw["diplomacy"].get("subject_relations", []) or []:
            for role in ("overlord", "subject"):
                if rel.get(role) not in tags:
                    problems.append(
                        f"04_diplomacy.yaml: {role} '{rel.get(role)}' no esta en 02_countries.yaml"
                    )

        # Líderes contra el roster
        for ch in self.raw["leaders"].get("characters", []) or []:
            if ch.get("country") not in tags:
                problems.append(f"03_leaders.yaml: pais '{ch.get('country')}' no existe")

        # Coherencia interna del archivo de preguntas
        qids = {q["id"] for q in self.raw["questions"].get("questions", []) or []}
        declared = self.raw["questions"].get("summary", {}).get("total")
        if declared is not None and declared != len(qids):
            problems.append(
                f"99_open_questions.yaml: summary.total dice {declared} pero hay {len(qids)}"
            )

        if problems:
            raise SpecError(
                "el spec tiene " + str(len(problems)) + " problema(s):\n  - " + "\n  - ".join(problems),
                where="specload",
            )

    # -- accesores ----------------------------------------------------------

    def ideology_index(self) -> tuple[dict[str, str], dict[str, dict]]:
        """(type -> grupo, grupo -> definición del grupo)."""
        types: dict[str, str] = {}
        groups: dict[str, dict] = {}
        for group in self.raw["ideologies"].get("groups", []) or []:
            groups[group["key"]] = group
            for t in group.get("types", []) or []:
                if t["key"] in types:
                    raise SpecError(
                        f"01_ideologies.yaml: sub-ideologia duplicada '{t['key']}'", where="specload"
                    )
                types[t["key"]] = group["key"]
        return types, groups

    def country(self, tag: str) -> Country:
        for c in self.countries:
            if c.tag == tag:
                return c
        raise SpecError(f"TAG desconocido: {tag}", where="specload")

    @property
    def project(self) -> dict:
        return self.raw["project"]["project"]

    @property
    def mod_folder(self) -> str:
        return self.project["mod_folder_name"]

    def question(self, qid: str) -> dict | None:
        for q in self.raw["questions"].get("questions", []) or []:
            if q["id"] == qid:
                return q
        return None


def load(root: Path | str = "spec") -> Spec:
    return Spec(Path(root))


LIDER_VARS = {"carisma": "MEGANATIONS_lider_carisma", "astucia": "MEGANATIONS_lider_astucia",
              "prestigio": "MEGANATIONS_lider_prestigio", "salud": "MEGANATIONS_lider_salud"}


def _lider_ck_eventos(namespaces: dict, eventos: dict, where: str) -> None:
    """Agrega a cada opción el cambio de stats del líder (solo en las meganaciones,
    las que tienen la mecánica: bandera MEGANATIONS_lider_listo)."""
    for key, por_opcion in eventos.items():
        ns, _, eid = key.rpartition(".")
        block = namespaces.get(ns)
        event = next((e for e in (block or {}).get("events") or [] if str(e.get("id")) == eid), None)
        if event is None:
            raise SpecError(f"lider_ck: el evento '{key}' no existe", where=where)
        options = event.get("options") or []
        if len(por_opcion) > len(options):
            raise SpecError(f"lider_ck: '{key}' tiene {len(options)} opciones y se piden {len(por_opcion)}", where=where)
        for opt, cambios in zip(options, por_opcion):
            if not cambios:
                continue
            efectos = []
            for stat, valor in cambios.items():
                if stat not in LIDER_VARS:
                    raise SpecError(f"lider_ck: '{key}': stat '{stat}' desconocida", where=where)
                efectos.append({"effect": "add_variable", "var": LIDER_VARS[stat], "value": valor})
            efectos.append({"effect": "run", "value": "MEGANATIONS_lider_recalcular"})
            opt.setdefault("effects", []).append(
                {"effect": "if", "when": {"flag": "MEGANATIONS_lider_listo"}, "then": efectos})

