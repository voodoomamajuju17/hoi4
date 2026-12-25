"""Las fortalezas terrestres de cada nación como divisiones (2026-12-19).

Pedido: "A todas las facciones con fortalezas (blindado superpesado) propias habría que agregar en algún foco o evento
existente el efecto de recibir al menos 2 unidades en cuestión."

Las naciones con fortaleza propia son las que tienen nombre para el superpesado en
17_research.yaml -> research_look.by_faction.names.<TAG>.super_heavy (16; Nueva Seleucia no tiene). Para cada una:

  common/scripted_effects/meganations_fortalezas.txt   MN_fortalezas_<TAG>

que da la tecnología del chasis superpesado, crea el diseño con el nombre de la fortaleza (las piezas se leen del juego
instalado, como las unidades únicas), suma unas fortalezas al depósito, arma la plantilla y crea 2 divisiones. El foco
que lo llama se elige en spec/65_fortalezas.yaml (cada foco lleva `{effect: run, value: MN_fortalezas_<TAG>}`).

2026-12-21 ("las unidades fortalezas no deberían ser superpesados sino land cruisers"): con Götterdämmerung la
división lleva cruceros terrestres (batallón land_cruiser, chasis del proyecto especial sp_land_land_cruiser, que el
efecto completa); sin el DLC, el superpesado de antes (super_heavy_armor, compañía de apoyo). El modelo 3D de la
fortaleza de cada nación sale solo (emitters/modelos.py dibuja los dos con <TAG>_land_cruiser_entity).
"""

from __future__ import annotations

from ..context import BuildContext
from ..pdx import Block, Quoted, text
from .effects import EffectContext, render_effects
from .unique_units import _design, _equipment_blocks, _fixed_equipment, _module_blocks

SOURCE = "spec/65_fortalezas.yaml"
PREFIJO = "MN_fortalezas_"


def nombres(spec_raw: dict) -> dict[str, dict]:
    """TAG -> {en, es} del superpesado propio."""
    names = (((spec_raw.get("research_look") or {}).get("by_faction") or {}).get("names") or {})
    return {t: n["super_heavy"] for t, n in names.items() if isinstance(n, dict) and n.get("super_heavy")}


def emit(ctx: BuildContext) -> None:
    cfg = ctx.spec.raw.get("fortalezas") or {}
    if not cfg:
        return
    por_tag = nombres(ctx.spec.raw)
    efectos = Block()
    if ctx.vanilla is None:
        # sin el juego no hay chasis ni piezas: el efecto existe igual (los focos lo llaman) y no hace nada
        for tag in por_tag:
            efectos.add(PREFIJO + tag, Block([("log", Quoted(f"MEGANATIONS fortalezas {tag}: sin juego instalado"))]))
        ctx.write_script("common/scripted_effects/meganations_fortalezas.txt", efectos, source=SOURCE)
        return
    tree = ctx.vanilla.tech_tree()
    equip = _equipment_blocks(ctx.vanilla.root)
    modules = _module_blocks(ctx.vanilla.root)
    sub_units = ctx.vanilla.sub_units()
    support_type = ctx.vanilla.support_sub_units()
    enabled_by: dict[str, str] = {}
    for t, info in sorted(tree.items(), key=lambda kv: (kv[1]["year"], kv[0])):
        for e in info["enables"]:
            enabled_by.setdefault(e, t)
    ec = EffectContext(set(), {c.tag for c in ctx.spec.countries})
    usados: dict[str, str] = {}
    divisiones = int(cfg.get("divisiones", 2))
    proyectos = set(ctx.vanilla.special_projects())

    def armar(uid: str, tag: str, nombre: dict, var: dict) -> Block | None:
        """Tecnología o proyecto, diseño, depósito, plantilla y divisiones de una variante (None si no se puede)."""
        plantilla = var.get("plantilla") or {}
        diseno = var.get("diseno") or {}
        deposito = var.get("deposito") or {}
        body = Block()
        proyecto = var.get("proyecto")
        if proyecto:
            if proyecto not in proyectos:
                ctx.warn(f"{uid}: el juego instalado no tiene el proyecto especial {proyecto}")
                return None
            # el chasis sale del proyecto especial, no de una tecnología (complete_special_project no mira el árbol)
            body.add("complete_special_project", proyecto)
        variant, grant = _design(ctx, uid, dict(diseno, name=nombre["es"]), equip, modules, tree, enabled_by)
        if variant is None:
            return None
        eq_type = text(variant.get("type"))
        if eq_type and eq_type in enabled_by:
            grant.insert(0, enabled_by[eq_type])
        grant = list(dict.fromkeys(grant))
        if grant:
            body.add("set_technology", Block([(t, 1) for t in grant] + [("popup", False)]))
        body.add("create_equipment_variant", variant)
        n = int(deposito.get("fortalezas", 0) or 0)
        if n:
            body.add("add_equipment_to_stockpile", Block([("type", eq_type), ("amount", n), ("producer", tag),
                                                          ("variant_name", Quoted(nombre["es"]))]))
        for extra in deposito.get("extra") or []:
            t = _fixed_equipment([extra["like"]], equip, enabled_by)
            if t:
                body.add("add_equipment_to_stockpile", Block([("type", t), ("amount", int(extra["amount"])),
                                                              ("producer", tag)]))
        todos = list(plantilla.get("support") or []) + list(plantilla.get("regiments") or [])
        faltan = [r for r in todos if r not in sub_units]
        if faltan:
            ctx.warn(f"{uid}: batallones que el juego no tiene ({', '.join(faltan)}): sin divisiones")
            return None
        regs = [r for r in plantilla.get("regiments") or [] if r not in support_type]
        sup = list(dict.fromkeys([r for r in todos if r in support_type]))[:5]
        nombre_tpl = f"{nombre['es']}"
        dsl = [{"effect": "division_template", "name": nombre_tpl, "regiments": regs or ["infantry"], "support": sup},
               {"effect": "create_units", "template": nombre_tpl, "count": divisiones,
                "experience": float(plantilla.get("experiencia", 0.5))}]
        body.entries.extend(render_effects(uid, dsl, ec, usados, where=SOURCE).entries)
        return body

    # 2026-12-21 ("las unidades fortalezas no deberían ser superpesados sino land cruisers"): el crucero terrestre
    # (Götterdämmerung) si el país tiene el DLC; sin él, el superpesado de antes
    crucero = cfg.get("crucero") or {}
    respaldo = cfg.get("respaldo") or {}
    hechos, sin, solo_respaldo = [], [], []
    for tag, nombre in sorted(por_tag.items()):
        uid = PREFIJO + tag
        lc = armar(uid, tag, nombre, crucero) if crucero else None
        sh = armar(uid, tag, nombre, respaldo) if respaldo else None
        if lc is not None and sh is not None:
            body = Block([("if", Block([("limit", Block([("has_dlc", Quoted(crucero.get("dlc", "Gotterdammerung")))]))]
                                       + lc.entries)),
                          ("else", sh)])
        else:
            body = lc or sh or Block()
            if lc is None:
                solo_respaldo.append(tag)
        if lc is None and sh is None:
            sin.append(tag)
        else:
            hechos.append(tag)
        body.add("log", Quoted(f"[GetDateText] MEGANATIONS fortalezas: [Root.GetTag] recibe {divisiones} divisiones "
                               f"de {nombre['en']}"))
        efectos.add(uid, body)
    if crucero:
        ctx.verify_keys("triggers", {"has_dlc": SOURCE})
        ctx.verify_keys("effects", {"complete_special_project": SOURCE})
    ctx.write_script("common/scripted_effects/meganations_fortalezas.txt", efectos, source=SOURCE)
    ctx.note(f"fortalezas: {len(hechos)} naciones reciben {divisiones} divisiones con su crucero terrestre"
             + (f"; sin crucero terrestre en el juego instalado (solo superpesado): {', '.join(solo_respaldo)}"
                if solo_respaldo and crucero else "")
             + (f"; sin diseño o sin batallones: {', '.join(sin)}" if sin else ""))
