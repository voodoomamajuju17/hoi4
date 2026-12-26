"""Modelos 3D propios (2026-11-08: el Gliptodonte del EFE, hecho por el usuario en Blender).

Cada carpeta de assets/modelos/<pieza>/ trae su árbol gfx/ (gfx/models/..., gfx/entities/*.asset,
gfx/interface/equipmentdesigner/graphic_db/*.txt) tal como va en el mod: se copia igual. El
.blend y la vista previa quedan en assets/ (son para editar, el juego no los usa).
"""

from __future__ import annotations

import re

from .. import modelo3d
from ..context import BuildContext
from ..pdx import Block, banner_for

CARPETA = ("assets", "modelos")

# 2026-11-13 (captura del usuario: "la infanteria es miniatura y los barcos gigantescos"): las mallas
# vienen en metros y el juego no dibuja a escala real. Medida final en el mapa, tomada de las unidades
# del juego (malla x escala de la malla x escala de la entidad, gfx/entities/*.gfx y *.asset de 1.19):
# infantería GER 5,9 de alto; tanques GER 3,0 / 4,2 / 5,1 de largo; mecanizada 5,4; aviones ENG 4,0 /
# 5,7 / 8,1 de envergadura; barcos: destructor 13,3, crucero ligero 17,4, pesado 17,6, acorazado 21,9,
# portaaviones 25,1, submarino 12,5. (eje, medida): "alto" = Y, "largo" = Z, "ancho" = el mayor de X y Z.
HUMANO = 3.2        # la gente a 3,2 veces el tamaño real: 1,85 m -> 5,9 como el juego
# 2026-12-26 (captura: "las unidades motorizadas, blindadas etc se ven muy chicas comparadas con la infanteria"): con los
# largos del juego, un tanque quedaba de 1,7 de alto al lado de soldados de 5,9, porque el caño cuenta como largo y nuestros
# cascos son bajos. Los vehículos de tierra van al doble (1 a 1,1 por metro real); las fortalezas, a 1,7, y los mechas, a 1,4.
ESCALA = {
    "infantry": ("humano", 0), "marine": ("humano", 0), "mountaineers": ("humano", 0), "paratrooper": ("humano", 0),
    "cavalry": ("largo", 8.8),     # las nuestras son motos y bestias de 3 a 5 m: a 3,2x pasaban de 15; desde el 2026-12-26, 8,8
    "light_armor": ("largo", 7.2), "medium_armor": ("largo", 8.8), "heavy_armor": ("largo", 10.4),
    # 2026-12-09: las fortalezas terrestres (superpesados y cruceros terrestres), el doble de un tanque pesado
    "land_cruiser": ("largo", 14.5),
    "mecha": ("largo", 7.3),
    # 2026-12-19: los Mechas II y III por el alto (el cañón y la katana alargan la medida de "largo"): el Mecha I
    # queda de 11 de alto; el II, 11,8 y el III, 12,5, cada nivel un poco más grande
    "mecha_2": ("alto", 11.8), "mecha_3": ("alto", 12.5),
    "gliptodonte": ("largo", 11.6), "modern_armor": ("largo", 11.6), "onagro": ("largo", 10.4), "rocket_artillery": ("largo", 10.4),
    "armored_car": ("largo", 6.8), "mechanized": ("largo", 9.2), "amphibious_mechanized": ("largo", 9.2),
    "kiboko": ("largo", 9.2), "motorized": ("largo", 9.2), "centinela": ("largo", 6.6),
    "centinela_2": ("largo", 6.6), "centinela_3": ("largo", 7.2), "blindado_ligero": ("largo", 6.8), "artillery": ("largo", 8.0),
    "anti_tank": ("largo", 7.2), "anti_air": ("largo", 6.8), "railway_gun": ("largo", 12.5), "armored_train": ("largo", 14.0),
    "dragon_del_canal": ("largo", 12.5),
    "fighter": ("ancho", 4.0), "light_plane": ("ancho", 4.0), "cas": ("ancho", 4.3),
    "naval_bomber": ("ancho", 4.6), "medium_plane": ("ancho", 5.7), "tactical_bomber": ("ancho", 5.7),
    "heavy_plane": ("ancho", 8.1), "ala_de_obsidiana": ("ancho", 8.1), "transport_plane": ("ancho", 6.0),
    "hijos_del_condor": ("ancho", 5.0),
    "destroyer": ("largo", 13.3), "light_cruiser": ("largo", 17.4), "heavy_cruiser": ("largo", 18.5),
    "battleship": ("largo", 22.0), "battlecruiser": ("largo", 20.8), "battle_cruiser": ("largo", 20.8), "carrier": ("largo", 25.0), "submarine": ("largo", 12.5),
    "convoy": ("largo", 13.0), "leviatan": ("largo", 28.0),
}


# 2026-11-20: La Red no tiene gente: su infantería son enjambres de bichos de máquina bajos y anchos
# (0,4 a 1,7 m de alto y 2,7 a 4,8 de ancho). A 3,2x como humanos, los montañeros pasaban de 15 de ancho
# contra 6,4 a 8,3 de las otras naciones; van por el ancho del grupo, como un vehículo.
ESCALA_PAIS = {
    # el Porteador (motorizada) es un cangrejo más ancho que largo: por el ancho, como los demás de largo
    "ZRD": {"infantry": ("ancho", 8.0), "marine": ("ancho", 7.5), "mountaineers": ("ancho", 8.0),
            "motorized": ("ancho", 9.2), "land_cruiser": ("largo", 13.0)},
    # 2026-12-25 ("q no se vean personas"): la marina de Nueva Seleucia es un aerodeslizador y la montaña, tres
    # robots de cuatro patas: van por el tamaño del vehículo, no por la altura de una persona. Los demás están modelados a la
    # misma escala entre sí, y con estos largos la mantienen en el mapa (el caño de la artillería cuenta como largo)
    "ZSL": {"marine": ("largo", 12.4), "mountaineers": ("largo", 10.0), "cavalry": ("largo", 9.6), "armored_car": ("largo", 7.6),
            "artillery": ("largo", 11.0), "anti_tank": ("largo", 8.8), "anti_air": ("largo", 9.4), "light_armor": ("largo", 8.6),
            "medium_armor": ("largo", 7.0)},      # más alto y ancho que los demás para el mismo largo
    # los vehículos nuevos del EFE (2026-12-25) también están a la misma escala entre sí y el caño cuenta como largo
    "EFE": {"light_armor": ("largo", 7.6), "medium_armor": ("largo", 9.8), "mechanized": ("largo", 8.4), "motorized": ("largo", 8.0),
            "cavalry": ("largo", 10.0)},          # montas de pie, con jinete: con el largo común quedaban más chicas que las motos de los demás
    # el caño del tanque medio del Liberculto cuenta como largo: con estos dos, el ligero y el mediano guardan su proporción
    "MN_LIBERCULTO": {"light_armor": ("largo", 6.8), "medium_armor": ("largo", 10.4),
                      "marine": ("largo", 10.8), "mountaineers": ("largo", 8.0),    # el Bautismo y el Peregrino, vehículos
                      # la Mano Invisible es su único bombardero: en el mapa mide lo mismo haga lo que haga, y un poco más si es estratégico
                      "naval_bomber": ("ancho", 5.7), "heavy_plane": ("ancho", 6.8)},
    # la República Última: el rayo del tanque ligero y el caño del mediano cuentan como largo; así todos quedan a la misma escala
    "MN_REPUBLICA_ULTIMA": {"light_armor": ("largo", 10.4), "medium_armor": ("largo", 10.8),
                            # la Barcaza y el Pararrayos son vehículos, no gente
                            "marine": ("largo", 12.4), "mountaineers": ("largo", 9.4),
                            # el Gorgojo es más largo que ancho y el rayo de la trompa cuenta en la medida: con esto el avión queda en 4,5 de largo
                            "fighter": ("ancho", 6.0), "light_plane": ("ancho", 6.0),
                            # la Cosechadora es su único bombardero: como la Mano Invisible
                            "naval_bomber": ("ancho", 5.7), "heavy_plane": ("ancho", 6.8)},
    # el auto blindado es solo de la ASC y es el Centinela: del tamaño del Centinela
    "ASC": {"armored_car": ("largo", 6.6), "mechanized": ("largo", 7.6), "land_cruiser": ("largo", 13.0)},
    # el Amazonas (2026-12-26): el Toreiro es articulado, los Queixada son tres
    "ZWB": {"land_cruiser": ("largo", 12.0), "cavalry": ("largo", 8.4), "light_armor": ("largo", 8.8), "medium_armor": ("largo", 9.8),
            "mechanized": ("largo", 9.4), "motorized": ("largo", 10.2)},
    # los cuatro de tierra rehechos de la NRE (2026-12-26): a una sola escala, con el caño contado como largo; las Bigas son tres máquinas
    "NRE": {"light_armor": ("largo", 7.6), "medium_armor": ("largo", 10.4), "motorized": ("largo", 8.7), "cavalry": ("largo", 9.2), "mechanized": ("largo", 8.5),
            "rocket_artillery": ("largo", 9.2), "onagro": ("largo", 9.2)},     # el Onagro, a la misma escala y sin caño
    # camión corto y alto: con el largo común quedaba de más de 6 de alto
    "ZJP": {"motorized": ("largo", 7.6), "heavy_armor": ("largo", 7.3)},   # su blindado pesado es el Mecha I
    # el Kongo libre: todos a la misma escala (el caño, el balde y la proa cuentan como largo). El Pousseur y el Nyiragongo son
    # vehículos, no gente; en el Mokele-Mbembe cuentan el cuello y la cola, y con el largo común el cuerpo quedaba chico
    "ZCO_LIBRE": {"marine": ("largo", 10.2), "mountaineers": ("largo", 9.0), "land_cruiser": ("largo", 17.0),
                  "light_armor": ("largo", 9.2), "medium_armor": ("largo", 9.6), "mechanized": ("largo", 9.2), "motorized": ("largo", 9.0)},
    # Eurasia (2026-12-26): también a una sola escala. El Burlak y el Vitiaz son vehículos, no gente; la Troika son tres máquinas
    "ZWE": {"marine": ("largo", 9.0), "mountaineers": ("largo", 9.2), "cavalry": ("largo", 8.0), "light_armor": ("largo", 8.6),
            "medium_armor": ("largo", 9.9), "mechanized": ("largo", 8.8), "motorized": ("largo", 9.3),
            # aviones: el Halcón es un tubo largo, en la Baba Yagá el ancho son los rotores, y el Cuervo es su único bombardero
            "fighter": ("ancho", 5.0), "light_plane": ("ancho", 5.0), "cas": ("ancho", 6.0),
            "tactical_bomber": ("ancho", 6.6), "medium_plane": ("ancho", 6.6), "naval_bomber": ("ancho", 6.2), "heavy_plane": ("ancho", 7.6)},
    "ZWI": {"marine": ("largo", 9.2), "mountaineers": ("largo", 8.6), "cavalry": ("largo", 8.2), "light_armor": ("largo", 8.6),
            "medium_armor": ("largo", 10.2), "mechanized": ("largo", 8.7), "motorized": ("largo", 8.4),
            # aviones: el Talwar es delta y angosto; el Vimana es su único bombardero
            "fighter": ("ancho", 5.0), "light_plane": ("ancho", 5.0), "cas": ("ancho", 6.0),
            "tactical_bomber": ("ancho", 6.6), "medium_plane": ("ancho", 6.6), "naval_bomber": ("ancho", 6.2), "heavy_plane": ("ancho", 7.6)},
    # el Néyed (2026-12-26): la misma escala para todos; la Qafila son dos cuerpos, el Sanbuk es un aerodeslizador y los Wanit son tres
    "ZWM": {"marine": ("largo", 9.6), "mountaineers": ("largo", 7.6), "cavalry": ("largo", 8.2), "light_armor": ("largo", 8.4),
            "medium_armor": ("largo", 10.0), "mechanized": ("largo", 9.6), "motorized": ("largo", 9.0)},
}


def escala_para(sprite: str, medida: tuple[float, float, float], escala_malla: float = 1.0,
                tag: str | None = None) -> float | None:
    regla = ESCALA_PAIS.get(tag or "", {}).get(sprite) or ESCALA.get(sprite)
    if regla is None or not any(medida):
        return None
    eje, objetivo = regla
    x, y, z = (v * escala_malla for v in medida)
    if eje == "humano":
        return round(HUMANO / escala_malla, 4)
    base = {"alto": y, "largo": z, "ancho": max(x, z)}[eje]
    return round(objetivo / base, 4) if base else None


def _sin_escala_propia(bloque: str) -> str:
    """El bloque de entidad sin su `scale` de primer nivel (los de los estados quedan)."""
    out, d, i = [], 0, 0
    for m in re.finditer(r"[{}]|\bscale\s*=\s*[-\d.]+", bloque):
        if m.group(0) == "{":
            d += 1
        elif m.group(0) == "}":
            d -= 1
        elif d == 1:
            out.append(bloque[i:m.start()])
            i = m.end()
    out.append(bloque[i:])
    return "".join(out)


# 2026-12-25: una unidad de tierra sin estado `defend` se queda en reposo cuando la atacan (visto con los tanques del EFE el
# 2026-11-23, que lo arreglaron a mano). Acá se completa para todas: al defender y al apoyar usan el ataque, con sus fogonazos.
TIERRA = {"infantry", "marine", "mountaineers", "paratrooper", "cavalry", "light_armor", "medium_armor", "heavy_armor", "land_cruiser", "mecha",
          "mecha_2", "mecha_3", "gliptodonte", "modern_armor", "onagro", "rocket_artillery", "armored_car", "mechanized", "amphibious_mechanized", "kiboko", "motorized", "centinela",
          "centinela_2", "centinela_3", "artillery", "anti_tank", "anti_air", "railway_gun", "dragon_del_canal", "hijos_del_condor"}


def con_defensa(bloque: str, sprite: str) -> str:
    """Agrega los estados `defend` y `support_attack` (copias del de ataque) a la entidad de tierra que no los tenga."""
    if sprite not in TIERRA:
        return bloque
    estados = {}
    for m in re.finditer(r"\bstate\s*=\s*\{", bloque):
        d, j = 1, m.end()
        while d and j < len(bloque):
            d += {"{": 1, "}": -1}.get(bloque[j], 0)
            j += 1
        n = re.search(r'\bname\s*=\s*"([^"]+)"', bloque[m.end():j])
        if n:
            estados[n.group(1)] = (bloque[m.start():j], j)
    if "attack" not in estados:
        return bloque
    copia, fin = estados["attack"]
    nuevos = [re.sub(r'(\bname\s*=\s*)"attack"', rf'\g<1>"{n}"', copia, count=1) for n in ("defend", "support_attack") if n not in estados]
    return bloque[:fin] + "".join("\n    " + x for x in nuevos) + bloque[fin:]


def escalar(entidades: str, medidas: dict[str, tuple[tuple[float, float, float], float]]) -> tuple[str, list[str]]:
    """Pone a cada entidad la escala de su tipo (por el nombre, <TAG>_<sprite>_entity) según la
    medida de su malla. Devuelve el texto y las entidades que quedaron sin tocar."""
    sin = []

    def una(b: str) -> str:
        m = re.match(r'entity\s*=\s*\{\s*name\s*=\s*"([^"]+)"', b)
        pm = re.search(r'\bpdxmesh\s*=\s*"([^"]+)"', b)
        if not m or not pm or pm.group(1) not in medidas:
            return b
        # 2026-12-04: las facciones llevan un nombre de varias partes en mayúscula (ASC_VALHALLA_infantry_entity)
        # (2026-12-26: primero manda la escala de la facción, si tiene; si no, la de su país)
        tag = re.match(r"^((?:[A-Z]+_)*[A-Z]+)_", m.group(1))
        sprite = re.sub(r"^(?:[A-Z]+_)+", "", m.group(1)).removesuffix("_entity")
        medida, escala_malla = medidas[pm.group(1)]
        b = con_defensa(b, sprite)
        pais = tag.group(1) if tag else None
        if pais and sprite not in ESCALA_PAIS.get(pais, {}):
            pais = pais.split("_")[0]
        e = escala_para(sprite, medida, escala_malla, pais)
        if e is None:
            sin.append(m.group(1))
            return b
        b = _sin_escala_propia(b)
        return b[:pm.end()] + f"\n    scale = {e}" + b[pm.end():]
    return "\n".join(una(b) for b in _bloques_entidad(entidades)) + "\n", sin


def emit(ctx: BuildContext) -> None:
    base = ctx.spec.root.parent.joinpath(*CARPETA)
    if not base.is_dir():
        return
    piezas = []
    ESCALADAS.clear()
    resumen = {"huesos": [], "signos": 0, "sombreado": 0, "sin_escala": []}
    for pieza in sorted(p for p in base.iterdir() if p.is_dir()):
        gfx = pieza / "gfx"
        if not gfx.is_dir():
            continue
        n = 0
        medidas = arreglar_mallas(ctx, pieza, resumen)
        for f in sorted(gfx.rglob("*")):
            if f.is_file():
                rel = f.relative_to(pieza).as_posix()
                if f.suffix in (".mesh", ".anim"):
                    n += 1          # ya escritos por arreglar_mallas
                    continue
                if f.suffix == ".asset" and rel.startswith("gfx/entities/"):
                    # 2026-11-12 (error.log del usuario: "Unexpected token: pdxmesh" en gfx/entities/ y
                    # "Could not load animation file gfx/entities/gfx/models/..."): el juego solo acepta
                    # entidades en gfx/entities/; mallas y animaciones van en un .asset junto a la malla,
                    # con los archivos nombrados desde esa carpeta (como el juego)
                    fuente = banner_for(f"assets/modelos/{pieza.name} (modelo 3D propio)")
                    # 2026-11-13 (captura: "siguen sin haber modelos"; mirado en los archivos del juego,
                    # gfx/entities/tanks.gfx y gfx/models/units/animation.asset): las mallas van en un .gfx
                    # dentro de objectTypes, con la ruta desde la raíz; las animaciones, en un .asset junto
                    # a los .anim con el nombre suelto; las entidades, en gfx/entities/*.asset
                    entidades, animaciones, mallas, carpeta = separar_asset(f.read_text(encoding="utf-8-sig"))
                    entidades, sin = escalar(entidades, medidas)
                    resumen["sin_escala"] += sin
                    for b in _bloques_entidad(entidades):
                        m = _ENTIDAD.match(b)
                        if m:
                            ESCALADAS[m.group(1)] = b
                    ctx.write_text(rel, fuente + entidades)
                    if animaciones:
                        ctx.write_text(f"{carpeta}/{f.name}", fuente + animaciones)
                    if mallas:
                        ctx.write_text(rel[:-len(".asset")] + ".gfx", fuente + mallas)
                    n += 1
                    continue
                if rel.startswith("gfx/interface/equipmentdesigner/graphic_db/") and pieza.name.startswith("COMUN_"):
                    # "COMUN" no es un país ("Expected 'default', a continent name or a country tag");
                    # la lista de los que usan el común la arma respaldo()
                    continue
                if f.suffix in (".txt", ".asset", ".gfx"):
                    # los de texto llevan el encabezado de archivo generado, como todo el mod
                    texto = f.read_text(encoding="utf-8-sig")
                    if rel.startswith("gfx/interface/equipmentdesigner/graphic_db/"):
                        texto = escalar_pesos(arquetipos(texto), factor_pesos(ctx))
                    ctx.write_text(rel, banner_for(f"assets/modelos/{pieza.name} (modelo 3D propio)") + texto)
                else:
                    ctx.copy_asset(f.relative_to(ctx.spec.root.parent).as_posix(), rel)
                n += 1
        piezas.append(f"{pieza.name} ({n} archivos)")
    if piezas:
        ctx.note(f"modelos 3D propios: {len(piezas)} piezas")
        if resumen.get("sin_girar"):
            ctx.note(f"modelos 3D: {len(resumen['sin_girar'])} de infantería ya miraban como los del juego y no se giran "
                     f"({', '.join(sorted(set(resumen['sin_girar'])))})")
        ctx.note(f"modelos 3D: {resumen['sombreado']} mallas pasadas a PdxMeshAdvanced, "
                 f"{resumen['signos']} giros de animación enderezados, "
                 f"{len(resumen['huesos'])} mallas recortadas a {modelo3d.MAX_HUESOS} huesos"
                 + (f" ({', '.join(resumen['huesos'])})" if resumen["huesos"] else ""))
        if resumen["sin_escala"]:
            ctx.warn(f"modelos 3D sin tamaño de referencia (quedan como vinieron): {', '.join(resumen['sin_escala'])}")
    respaldo(ctx)


# 2026-11-13 (error.log 1.19.5: "Unknown equipment type: ship_hull_super_heavy"): la lista del
# diseñador va por arquetipo, y el casco superpesado (ship_hull_super_heavy_1) es del arquetipo
# ship_hull_heavy; se separa de los acorazados por el tipo de barco, como los cruceros.
ARQUETIPOS = {"ship_hull_super_heavy": ("ship_hull_heavy", "SH_battleship")}


def arquetipos(texto: str) -> str:
    for viejo, (nuevo, sub) in ARQUETIPOS.items():
        texto = re.sub(r"\b%s(\s*=\s*\{\s*pool\s*=\s*\{)(\s*)weight\s*=\s*\d+" % viejo,
                       lambda m: f"{nuevo}{m.group(1)}{m.group(2)}weight = 1000{m.group(2)}sub_units = {{ {sub} }}",
                       texto)
    return texto


ESCALADAS: dict[str, str] = {}      # entidad -> bloque ya escalado (respaldo copia estos)


def arreglar_mallas(ctx: BuildContext, pieza, resumen: dict) -> dict[str, tuple[tuple[float, float, float], float]]:
    """Escribe los .mesh y .anim de la pieza arreglados (modelo3d) y devuelve la medida de cada
    pdxmesh (por su nombre en el .asset) con la escala que ya trae la malla."""
    import posixpath
    hechos: dict[str, tuple[float, float, float]] = {}
    for malla in sorted(pieza.joinpath("gfx").rglob("*.mesh")):
        anims = {a: a.read_bytes() for a in sorted(malla.parent.glob("*.anim"))}
        # 2026-12-06: en la infantería (y marina, montaña y paracaidistas) se mide para dónde mira cada una antes de girarla
        # (modelo3d.lado_izquierdo); lo demás se gira como siempre
        a_pie = bool(re.search(r"_(infanteria|marina|montana|paracaidista)$", pieza.name))
        datos, nuevas, info = modelo3d.arreglar_carpeta(malla.read_bytes(), {a.name: b for a, b in anims.items()},
                                                        girar_180=None if a_pie else True)
        if a_pie and not info["girado"]:
            resumen.setdefault("sin_girar", []).append(pieza.name)
        for ruta, contenido in [(malla, datos)] + [(malla.parent / k, v) for k, v in nuevas.items()]:
            dest = ctx.mod_root / ruta.relative_to(pieza)
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(contenido)
            ctx.track(dest)
        antes, despues = info["huesos"]
        if antes != despues:
            resumen["huesos"].append(f"{malla.stem} {antes}->{despues}")
        resumen["signos"] += info["signos"]
        resumen["sombreado"] += int(info["sombreado"])
        hechos[malla.relative_to(pieza).as_posix()] = info["medida"]
    # las anim sueltas (sin malla en su carpeta) van tal cual
    for a in sorted(pieza.joinpath("gfx").rglob("*.anim")):
        if not any(a.parent.glob("*.mesh")):
            ctx.copy_asset(a.relative_to(ctx.spec.root.parent).as_posix(), a.relative_to(pieza).as_posix())
    medidas = {}
    for f in pieza.joinpath("gfx", "entities").glob("*.asset"):
        texto = re.sub(r"#[^\n]*", "", f.read_text(encoding="utf-8-sig"))
        for k, b in _bloques(texto):
            if k != "pdxmesh":
                continue
            nombre = re.search(r'name\s*=\s*"([^"]+)"', b)
            archivo = re.search(r'file\s*=\s*"([^"]+)"', b)
            escala = re.search(r"\bscale\s*=\s*([\d.]+)", b)
            if not nombre or not archivo:
                continue
            ruta = archivo.group(1)
            if "/" not in ruta:     # suelta: en la carpeta de la malla (como separar_asset)
                ruta = next((r for r in hechos if posixpath.basename(r) == ruta), ruta)
            if ruta in hechos:
                medidas[nombre.group(1)] = (hechos[ruta], float(escala.group(1)) if escala else 1.0)
    return medidas


# ---------------------------------------------------------------------------
# 2026-11-11: modelos de respaldo. Cada país usa su modelo propio; si no tiene, el de su
# meganación (los satélites) o, si tampoco, el juego COMÚN (assets/modelos/COMUN_*). Se escriben
# entidades con el nombre que busca el juego (<TAG>_<sprite>_entity) y, para tanques, aviones y
# barcos, la lista del diseñador (peso alto, archivo al final: gana a las copiadas del juego).
# ---------------------------------------------------------------------------

# sprite del juego -> nombres de entidad propios que lo cubren (en orden)
SPRITES = {
    "infantry": ["infantry"], "cavalry": ["cavalry"], "motorized": ["motorized"],
    # la marina y los montañeros tienen sprite propio (unique_units); sin modelo, su infantería
    "marine": ["marine", "infantry"], "mountaineers": ["mountaineers", "infantry"],
    # 2026-12-25: los Hijos del Cóndor (NAS) tienen tropa propia; los demás paracaidistas, su infantería
    "paratrooper": ["paratrooper", "infantry"],
    "mechanized": ["mechanized"], "armored_car": ["armored_car"], "light_armor": ["light_armor"],
    # 2026-12-25: los cohetes tienen sprite propio (el Onagro de la NRE); los demás, su artillería
    "rocket_artillery": ["rocket_artillery", "artillery"],
    # 2026-12-25: el tanque moderno es solo del EFE y es el Gliptodonte; en los demás, su tanque pesado
    "modern_armor": ["modern_armor", "heavy_armor", "medium_armor"],
    "medium_armor": ["medium_armor"], "artillery": ["artillery"], "anti_tank": ["anti_tank"],
    "anti_air": ["anti_air"], "light_plane": ["light_plane", "fighter"],
    "medium_plane": ["medium_plane", "tactical_bomber"], "cas": ["cas"], "naval_bomber": ["naval_bomber"],
    "fighter": ["fighter"], "tactical_bomber": ["tactical_bomber"],
    "destroyer": ["destroyer"], "light_cruiser": ["light_cruiser"], "heavy_cruiser": ["heavy_cruiser"],
    # 2026-12-24 ("hacer 2 modelos, uno más heavy cruiser 2100 y otro más battlecruiser 2100"): el crucero de batalla tiene
    # modelo propio en el EFE; los demás países, su acorazado
    "battlecruiser": ["battlecruiser", "battleship"],
    "battleship": ["battleship"], "carrier": ["carrier"], "submarine": ["submarine"], "convoy": ["convoy"],
    # 2026-11-24: los trenes del mundo 2100 (arte/pedidos_fijos/60_modelos_3d_mundo_2100.txt, parte C)
    "railway_gun": ["railway_gun"], "armored_train": ["armored_train"],
    # 2026-12-09 ("nos faltan los modelos 3D de los superpesados... me refiero a los land cruiser"): la fortaleza
    # terrestre de cada nación (arte/pedidos_fijos/69_modelos_3d_fortalezas.txt); sin modelo, su tanque pesado
    "land_cruiser": ["land_cruiser", "heavy_armor", "medium_armor"],
}
# lista del diseñador -> (sprite, filtro de batallón)
DISENADOR = [
    ("light_tank_chassis", "light_armor", None), ("medium_tank_chassis", "medium_armor", None),
    ("small_plane_airframe", "fighter", None), ("cv_small_plane_airframe", "fighter", None),
    ("small_plane_cas_airframe", "cas", None), ("cv_small_plane_cas_airframe", "cas", None),
    ("small_plane_naval_bomber_airframe", "naval_bomber", None),
    ("cv_small_plane_naval_bomber_airframe", "naval_bomber", None),
    ("medium_plane_airframe", "tactical_bomber", None), ("ship_hull_light", "destroyer", None),
    ("ship_hull_cruiser", "light_cruiser", "light_cruiser"), ("ship_hull_cruiser", "heavy_cruiser", "heavy_cruiser"),
    ("ship_hull_heavy", "battleship", None), ("ship_hull_heavy", "battlecruiser", "battle_cruiser"), ("ship_hull_carrier", "carrier", None),
    ("ship_hull_submarine", "submarine", None),
]
ANARQUIAS = ("ZWE", "ZWI", "ZWM", "ZWB", "ZAN")

# 2026-12-01 ("fijate cómo evitar que se usen modelos 3D de vainilla para unidades donde hay modelos propios"):
# el juego busca <TAG>_<sprite>_entity y, si no está, cae al de la cultura gráfica (el del juego); los tanques,
# aviones y barcos salen además de la lista del diseñador por arquetipo. Antes se cubrían 26 sprites y 15
# arquetipos; ahora se leen TODOS los del juego instalado y a cada uno se le da el modelo propio más parecido.
# (palabras del nombre -> nuestros sprites, en orden). La primera regla que coincide gana.
FAMILIAS: list[tuple[tuple[str, ...], list[str]]] = [
    # las variantes de un chasis de tanque (cazatanques, autopropulsada, antiaérea) se ven como su tanque
    # 2026-12-09: el crucero terrestre (land_cruiser_armor, Götterdämmerung) caía en la regla de "cruiser" y se
    # dibujaba con el crucero ligero (un barco); él y el superpesado usan la fortaleza terrestre de cada nación
    (("land_cruiser", "super_heavy_tank", "super_heavy_armor"), ["land_cruiser", "heavy_armor", "medium_armor"]),
    (("modern_tank", "modern_armor", "modern_sp"), ["modern_armor", "heavy_armor", "medium_armor"]),
    (("heavy_tank", "heavy_armor"), ["heavy_armor", "medium_armor"]),
    (("amphibious_tank", "amphibious_armor"), ["amphibious_mechanized", "light_armor"]),
    (("light_tank", "light_armor"), ["light_armor"]),
    (("medium_tank", "medium_armor"), ["medium_armor", "light_armor"]),
    (("tank_destroyer", "_td", "anti_tank"), ["anti_tank", "light_armor"]),
    (("train",), ["armored_train"]),
    (("railway",), ["railway_gun"]),
    (("convoy", "transport_ship"), ["convoy"]),
    (("submarine",), ["submarine"]),
    (("carrier",), ["carrier"]),
    (("battlecruiser", "battle_cruiser"), ["battlecruiser", "battleship"]),
    (("battleship", "dreadnought", "ship_hull_heavy", "super_heavy_ship", "ship_hull_super_heavy"), ["battleship"]),
    (("heavy_cruiser",), ["heavy_cruiser", "light_cruiser"]),
    (("cruiser",), ["light_cruiser"]),
    (("destroyer_ship", "ship_hull_light", "destroyer", "frigate", "corvette", "torpedo_boat", "ship_hull_coastal"), ["destroyer"]),
    (("naval_bomber", "naval_strike"), ["naval_bomber", "cas"]),
    (("cas", "attack_plane", "dive"), ["cas", "fighter"]),
    (("transport_plane", "air_transport"), ["transport_plane", "medium_plane", "tactical_bomber"]),
    (("large_plane", "heavy_plane", "strategic", "heavy_bomber"), ["heavy_plane", "tactical_bomber"]),
    (("fighter", "interceptor"), ["fighter", "light_plane"]),
    (("medium_plane", "tactical", "bomber"), ["medium_plane", "tactical_bomber"]),
    (("small_plane", "light_plane", "jet", "scout_plane", "helicopter"), ["fighter", "light_plane"]),
    (("anti_air", "_aa"), ["anti_air", "artillery"]),
    (("super_heavy",), ["land_cruiser", "heavy_armor", "medium_armor"]),
    (("amphibious",), ["amphibious_mechanized", "mechanized"]),
    (("armored_car",), ["armored_car", "light_armor"]),
    (("armor", "tank"), ["medium_armor", "light_armor"]),
    (("mechanized", "apc", "ifv", "half_track"), ["mechanized", "motorized"]),
    (("motorized", "truck", "motor"), ["motorized"]),
    (("rocket", "artillery", "howitzer", "mortar", "_sp_", "self_propelled"), ["artillery"]),
    (("marine",), ["marine", "infantry"]),
    (("mountain",), ["mountaineers", "infantry"]),
    (("cavalry", "camel", "horse", "bicycle", "moto"), ["cavalry", "infantry"]),
    (("infantry", "militia", "paratrooper", "engineer", "recon", "ranger", "commando", "special", "police", "guard", "garrison", "irregular",
      # 2026-12-26: las compañías de apoyo que no son un vehículo ni un cañón
      "support", "company", "signal", "hospital", "logistic", "maintenance", "medic", "bridge"), ["infantry"]),
]


def familia(nombre: str) -> list[str]:
    """Los sprites propios que pueden mostrar un sprite o arquetipo del juego, del más parecido al menos."""
    n = nombre.lower()
    for palabras, nuestros in FAMILIAS:
        if any(p in n for p in palabras):
            return nuestros
    return []


def cadena(sprite: str) -> list[str]:
    """El sprite mismo, lo que ya decía SPRITES y su familia, sin repetir."""
    out: list[str] = []
    for s in SPRITES.get(sprite, []) + [sprite] + familia(sprite):
        if s not in out:
            out.append(s)
    return out


def sprites_del_juego(root) -> set[str]:
    """Los sprites de todos los batallones y compañías del juego instalado (common/units).
    2026-12-26 (captura: soldados de 1936 con la bandera de la NRE): antes se salteaban las compañías de apoyo por creer
    que no se veían; una división con ingenieros o exploradores podía pedir ese sprite, que ningún país del mod tenía."""
    out: set[str] = set()
    for path in sorted((root / "common" / "units").glob("*.txt")):
        texto = re.sub(r"#[^\n]*", "", path.read_text(encoding="utf-8-sig", errors="replace"))
        for k, b in _bloques(texto):
            if k != "sub_units":
                continue
            for _u, cuerpo in _bloques(b[b.index("{") + 1:]):
                sp = re.search(r"\bsprite\s*=\s*\"?(\w+)", cuerpo)
                if sp:
                    out.add(sp.group(1))
    return out


_ENTIDAD_JUEGO = re.compile(r"(?m)^[ \t]*entity\s*=\s*\{")
_CLON = re.compile(r'(\bclone\s*=\s*")([^"]+)(")')
DEL_JUEGO = "mn_juego_"      # así pasan a llamarse las entidades del juego que otras copian con clone


def _entidades_juego(texto: str) -> list[tuple[int, int, str | None]]:
    """(inicio, fin, nombre) de cada entidad de un .asset del juego, contando llaves fuera de comentarios."""
    limpio = re.sub(r"#[^\n]*", lambda m: " " * len(m.group(0)), texto)      # mismas posiciones, sin comentarios
    out = []
    for m in _ENTIDAD_JUEGO.finditer(limpio):
        d, j = 0, m.end() - 1
        while j < len(limpio):
            d += {"{": 1, "}": -1}.get(limpio[j], 0)
            if d == 0:
                break
            j += 1
        n = re.search(r'\bname\s*=\s*"([^"]+)"', limpio[m.start():j + 1])
        out.append((m.start(), j + 1, n.group(1) if n else None))
    return out


def tapar_las_del_juego(ctx: BuildContext, nuestras: dict[str, str]) -> set[str]:
    """2026-12-26 (captura con soldados de 1936; en el error.log, "Duplicate of infantry_entity added to entity system" y 50
    más): el juego carga primero sus entidades y las nuestras con el mismo nombre llegaban repetidas. Ahora se escribe
    el archivo del juego con el mismo nombre (el mod lo reemplaza) y la nuestra en el lugar de la suya. Las que otra
    entidad del juego copia (clone) quedan con otro nombre, para que esa copia siga igual. Devuelve las que tapó."""
    if ctx.vanilla is None:
        return set()
    root = ctx.vanilla.root
    archivos: dict[str, str] = {}
    for carpeta in [root / "gfx/entities"] + sorted((root / "dlc").glob("*/gfx/entities")):
        for f in sorted(carpeta.glob("*.asset")) if carpeta.is_dir() else []:
            archivos.setdefault(f.name, f.read_text(encoding="utf-8-sig", errors="replace"))
    hay = {n: _entidades_juego(t) for n, t in archivos.items()}
    tapadas = {e for l in hay.values() for _i, _j, e in l if e in nuestras}
    clonadas = {c.group(2) for t in archivos.values() for c in _CLON.finditer(t)} & tapadas
    puestas: set[str] = set()
    for nombre, texto in archivos.items():
        if not any(e in tapadas for _i, _j, e in hay[nombre]) and not any(c.group(2) in clonadas for c in _CLON.finditer(texto)):
            continue
        partes, ultimo = [], 0
        for i, j, e in hay[nombre]:
            if e not in tapadas:
                continue
            partes.append(texto[ultimo:i])
            if e in clonadas:
                partes.append(re.sub(r'(\bname\s*=\s*")' + re.escape(e) + '"', lambda m: m.group(1) + DEL_JUEGO + e + '"',
                                     texto[i:j], count=1) + "\n")
            if e not in puestas:
                partes.append(nuestras[e])
                puestas.add(e)
            ultimo = j
        partes.append(texto[ultimo:])
        nuevo = _CLON.sub(lambda c: c.group(1) + (DEL_JUEGO if c.group(2) in clonadas else "") + c.group(2) + c.group(3),
                          "".join(partes))
        ctx.write_text(f"gfx/entities/{nombre}",
                       banner_for(f"gfx/entities/{nombre} del juego con los modelos del mod (assets/modelos)") + nuevo)
    if tapadas:
        ctx.note(f"modelos de respaldo: {len(tapadas)} entidades del juego reemplazadas en su propio archivo "
                 f"(ya no quedan repetidas): {', '.join(sorted(tapadas))}")
    return tapadas


def arquetipos_del_juego(root) -> set[str]:
    """Los arquetipos con modelo de las listas del diseñador del juego (tanques, aviones, barcos)."""
    out: set[str] = set()
    carpetas = [root / "gfx/interface/equipmentdesigner/graphic_db"] + sorted(
        (root / "dlc").glob("*/gfx/interface/equipmentdesigner/graphic_db"))
    for c in carpetas:
        for path in sorted(c.glob("*.txt")) if c.is_dir() else []:
            texto = path.read_text(encoding="utf-8-sig", errors="replace")
            for _pais, b in _bloques(texto):
                for k, cuerpo in _bloques(b[b.index("{") + 1:]):
                    if re.search(r"\bmodels\s*=", cuerpo) and re.search(r"chassis|airframe|hull", k):
                        out.add(k)
    return out
_ENTIDAD = re.compile(r'entity\s*=\s*\{\s*name\s*=\s*"([^"]+)"')


def _bloques(texto: str) -> list[tuple[str, str]]:
    """Bloques de primer nivel (clave, texto) de un .asset, sin comentarios."""
    texto = re.sub(r"#[^\n]*", "", texto)
    out, i = [], 0
    for m in re.finditer(r"(\w+)\s*=\s*\{", texto):
        if m.start() < i:
            continue
        d = 0
        for p in range(m.end() - 1, len(texto)):
            d += {"{": 1, "}": -1}.get(texto[p], 0)
            if d == 0:
                break
        out.append((m.group(1), texto[m.start():p + 1]))
        i = p + 1
    return out


def separar_asset(texto: str) -> tuple[str, str, str, str | None]:
    """(entidades, animaciones con el nombre suelto del .anim, mallas en objectTypes con la ruta
    desde la raíz, carpeta de la malla). Como el juego: gfx/entities/tanks.gfx tiene
    `objectTypes = { pdxmesh = { file = "gfx/models/units/tanks/ENG_tank_light.mesh" ... } }` y
    gfx/models/units/animation.asset tiene `animation = { name file = "GER_infantry_idle_rifle.anim" }`."""
    import posixpath
    bloques = _bloques(texto)
    archivos = re.findall(r'file\s*=\s*"([^"]+)"', texto)
    mesh = [a for a in archivos if a.endswith(".mesh")]
    carpeta = posixpath.dirname((mesh or archivos)[0]) if archivos else None
    entidades = [b for k, b in bloques if k == "entity"]
    animaciones, mallas = [], []
    for k, b in bloques:
        if k == "animation" and carpeta:
            animaciones.append(re.sub(r'(file\s*=\s*")([^"]+)"',
                                      lambda m: m.group(1) + posixpath.relpath(m.group(2), carpeta) + '"', b))
        elif k == "pdxmesh":
            # la ruta del .mesh desde la raíz del mod (si vino suelta, se completa con su carpeta)
            mallas.append(re.sub(r'(file\s*=\s*")([^"/]+)"',
                                 lambda m: m.group(1) + (f"{carpeta}/" if carpeta else "") + m.group(2) + '"', b))
    gfx = ("objectTypes = {\n" + "\n\n".join(mallas) + "\n}\n") if mallas else ""
    return ("\n".join(entidades) + "\n", ("\n\n".join(animaciones) + "\n") if animaciones else "", gfx, carpeta)


def _bloques_entidad(texto: str) -> list[str]:
    out, i = [], 0
    while True:
        j = texto.find("entity", i)
        if j < 0:
            return out
        m = re.match(r'entity\s*=\s*\{', texto[j:])
        if not m:
            i = j + 6
            continue
        d, k = 0, j + m.end() - 1
        for p in range(k, len(texto)):
            d += {"{": 1, "}": -1}.get(texto[p], 0)
            if d == 0:
                break
        out.append(texto[j:p + 1])
        i = p + 1


def definidas_nombre(nombre: str, definidas: dict[str, str]) -> str | None:
    return nombre if nombre in definidas else None


# 2026-12-19 ("la IA cambia el diseño cada año y los diseños nuevos tienen el modelado de vainilla"): un diseño nuevo
# toma su modelo de las listas del diseñador por peso, y las del mod competían con las del juego (peso 100 contra lo
# que traiga el juego). Ahora los pesos del mod se escalan sobre el más alto del juego instalado, y "default" y los
# continentes (lo que usan los países sin lista propia, como las rebeliones) también tienen modelos del mod.
CONTINENTES = ("europe", "north_america", "south_america", "australia", "africa", "asia", "middle_east")


def peso_del_juego(root) -> int:
    """El peso más alto de las listas del diseñador del juego (1 si no hay)."""
    if root is None:
        return 1
    alto = 1
    carpetas = [root / "gfx/interface/equipmentdesigner/graphic_db"] + sorted(
        (root / "dlc").glob("*/gfx/interface/equipmentdesigner/graphic_db"))
    for c in carpetas:
        for path in sorted(c.glob("*.txt")) if c.is_dir() else []:
            for m in re.finditer(r"\bweight\s*=\s*(\d+)", path.read_text(encoding="utf-8-sig", errors="replace")):
                alto = max(alto, int(m.group(1)))
    return alto


def factor_pesos(ctx: BuildContext) -> int:
    """Cuánto se multiplican los pesos del mod (100 en los archivos de cada pieza): 100 veces el más alto del juego."""
    if "modelos_factor" not in ctx.data:
        ctx.data["modelos_factor"] = max(1, peso_del_juego(ctx.vanilla.root if ctx.vanilla else None))
    return ctx.data["modelos_factor"]


def escalar_pesos(texto: str, factor: int) -> str:
    return re.sub(r"\bweight(\s*=\s*)(\d+)", lambda m: f"weight{m.group(1)}{int(m.group(2)) * factor * 100}", texto)


def continentes(ctx: BuildContext) -> list[str]:
    root = ctx.vanilla.root if ctx.vanilla else None
    if root is not None and (root / "map/continent.txt").exists():
        from ..pdx import parse_file
        try:
            b = parse_file(root / "map/continent.txt").get("continents")
            nombres = [str(v) for _k, v in b.entries] if b is not None else []
            if nombres:
                return nombres
        except ValueError:
            pass
    return list(CONTINENTES)


def _malla_de(bloque: str) -> str:
    m = re.search(r'\bpdxmesh\s*=\s*"([^"]+)"', bloque)
    return m.group(1) if m else ""


def respaldo(ctx: BuildContext) -> None:
    base = ctx.spec.root.parent.joinpath(*CARPETA)
    if not base.is_dir():
        return
    definidas: dict[str, str] = {}      # nombre de entidad -> su bloque
    for f in sorted(base.glob("*/gfx/entities/*.asset")):
        for b in _bloques_entidad(f.read_text(encoding="utf-8-sig")):
            m = _ENTIDAD.match(b)
            if m:
                definidas.setdefault(m.group(1), ESCALADAS.get(m.group(1), b))
    if not any(n.startswith("COMUN_") for n in definidas) and not definidas:
        return

    def propia(tag: str, sprite: str) -> str | None:
        for s in cadena(sprite):
            if f"{tag}_{s}_entity" in definidas:
                return f"{tag}_{s}_entity"
        return None

    originales = set(definidas)     # las que trae cada pieza (no las que se copian acá)
    juego = ctx.vanilla.root if ctx.vanilla else None
    todos_sprites = list(SPRITES) + sorted((sprites_del_juego(juego) if juego else set()) - set(SPRITES))
    # lo que cada pieza ya lista en el diseñador (país, arquetipo, filtro de batallón)
    ya: set[tuple[str, str, str | None]] = set()
    for f in sorted(base.glob("*/gfx/interface/equipmentdesigner/graphic_db/*.txt")):
        for pais, b in _bloques(f.read_text(encoding="utf-8-sig")):
            for eq, cuerpo in _bloques(b[b.index("{") + 1:]):
                for sub in re.finditer(r"sub_units\s*=\s*\{([^}]*)\}", cuerpo):
                    ya |= {(pais, eq, x) for x in sub.group(1).split()}
                if "sub_units" not in cuerpo:
                    ya.add((pais, eq, None))
    disenador = list(DISENADOR) + [(eq, familia(eq)[0], None)
                                   for eq in sorted((arquetipos_del_juego(juego) if juego else set())
                                                    - {d[0] for d in DISENADOR}) if familia(eq)]
    cubiertos: set[str] = set()

    salida, lista, usos = [], Block(), {"propia": 0, "meganación": 0, "anarquía": 0, "común": 0}
    prestadas: set[str] = set()     # entidades que un país toma de otro (meganación, anarquía, común)
    for c in ctx.spec.countries:
        bloque_pais = Block()
        for sprite in todos_sprites:
            nombre = f"{c.tag}_{sprite}_entity"
            fuente, de = None, None
            if nombre in originales:
                cubiertos.add(sprite)
                continue
            # 2026-12-01: primero el modelo más parecido y después quién lo presta (antes, la marina de un
            # satélite salía con la infantería de su meganación en vez de con su marina)
            duenos = [(c.tag, "propia")]
            if c.is_subject and c.overlord:
                duenos.append((c.overlord, "meganación"))
            if c.tag in ANARQUIAS:
                duenos.append(("ANARQUIA", "anarquía"))
            duenos.append(("COMUN", "común"))
            for s_ in cadena(sprite):
                hallado = next(((f"{d}_{s_}_entity", tipo) for d, tipo in duenos if f"{d}_{s_}_entity" in originales), None)
                if hallado:
                    fuente, de = hallado
                    break
            if fuente:
                cubiertos.add(sprite)
            if fuente and nombre not in definidas:
                b = definidas[fuente].replace(f'"{fuente}"', f'"{nombre}"', 1)
                salida.append(b)
                definidas[nombre] = b
                prestadas.add(nombre)
                if de in usos:
                    usos[de] += 1
        for eq, sprite, sub in disenador:
            ent = definidas_nombre(f"{c.tag}_{sprite}_entity", definidas) or propia(c.tag, sprite)
            # lo que la pieza ya lista queda como está; el resto (prestado o de otra familia) va acá
            if not ent or (c.tag, eq, sub) in ya or (sub is None and (c.tag, eq, sprite) in ya):
                continue
            subs = [sub] if sub else []
            if eq == "ship_hull_heavy":
                # el casco pesado es de acorazados y de cruceros de batalla: solo se separan donde hay un modelo para cada uno
                otro = definidas.get(f"{c.tag}_battlecruiser_entity", "")
                aparte = _malla_de(otro) != _malla_de(definidas.get(f"{c.tag}_battleship_entity", ""))
                if sub and not aparte:
                    continue
                if not sub and aparte:
                    subs = ["battleship", "SH_battleship"]
            pool = Block([("weight", 100 * factor_pesos(ctx) * 100)])
            if subs:
                pool.add("sub_units", Block([(None, x) for x in subs]))
            pool.add("models", Block([(None, ent)]))
            bloque_pais.add(eq, Block([("pool", pool)]))
        if bloque_pais.entries:
            lista.add(c.tag, bloque_pais)
    # 2026-12-19 (captura: "los modelados de vainilla siguen estando por todos lados y molestan"): los países que nacen
    # en una partida (las rebeliones con árbol propio y cualquier guerra civil: D01, D02...) no tienen entidades con su
    # tag, y el juego cae a <cultura>_gfx_<sprite>_entity y después a <sprite>_entity, que son las del juego. Se
    # tapan las dos con modelos del mod: la cultura con la meganación cuyas rebeliones la usan (si la comparte con
    # otra, el común), y la genérica con el común. Van en el archivo zz_, que el juego lee último.
    culturas: dict[str, list[str]] = {}
    for c in ctx.spec.countries:
        cult = (c.raw.get("graphics") or "western_european")
        if c.is_major:
            culturas.setdefault(cult, []).append(c.tag)
        else:
            culturas.setdefault(cult, [])
    por_cultura = 0
    for cult, majors in sorted(culturas.items()):
        duenos = ([majors[0]] if len(majors) == 1 else []) + (["ANARQUIA"] if not majors else []) + ["COMUN"]
        for sprite in todos_sprites:
            nombre = f"{cult}_gfx_{sprite}_entity"
            fuente = next((f"{d}_{s_}_entity" for s_ in cadena(sprite) for d in duenos
                           if f"{d}_{s_}_entity" in originales), None)
            if fuente and nombre not in definidas:
                b = definidas[fuente].replace(f'"{fuente}"', f'"{nombre}"', 1)
                salida.append(b)
                definidas[nombre] = b
                por_cultura += 1
    for sprite in todos_sprites:
        nombre = f"{sprite}_entity"
        fuente = next((f"COMUN_{s_}_entity" for s_ in cadena(sprite) if f"COMUN_{s_}_entity" in originales), None)
        if fuente and nombre not in definidas:
            b = definidas[fuente].replace(f'"{fuente}"', f'"{nombre}"', 1)
            salida.append(b)
            definidas[nombre] = b
            por_cultura += 1
    if por_cultura:
        ctx.note(f"modelos de respaldo: {por_cultura} entidades por cultura gráfica y genéricas (los países que nacen "
                 f"en la partida, como las rebeliones, ya no usan los del juego)")
    tapadas = tapar_las_del_juego(ctx, {n: b for n, b in definidas.items() if n not in originales})
    salida = [b for b in salida if _ENTIDAD.match(b).group(1) not in tapadas]
    if salida:
        ctx.write_text("gfx/entities/zz_meganations_modelos_respaldo.asset",
                       banner_for("assets/modelos (respaldo: meganación o común)") + "\n".join(salida) + "\n")
    # default y continentes: los modelos comunes, 100 veces por encima del juego y 100 por debajo de los de cada país
    generico = Block()
    for eq, sprite, sub in disenador:
        ent = next((f"COMUN_{s_}_entity" for s_ in cadena(sprite) if f"COMUN_{s_}_entity" in originales), None)
        if not ent or (sprite == "battlecruiser" and "COMUN_battlecruiser_entity" not in originales):
            continue
        pool = Block([("weight", factor_pesos(ctx) * 100)])
        if sub:
            pool.add("sub_units", Block([(None, sub)]))
        pool.add("models", Block([(None, ent)]))
        generico.add(eq, Block([("pool", pool)]))
    if generico.entries:
        import copy as _copy
        for clave in ["default"] + continentes(ctx):
            lista.add(clave, _copy.deepcopy(generico))
    if lista.entries:
        ctx.write_script("gfx/interface/equipmentdesigner/graphic_db/zz_meganations_modelos_respaldo.txt",
                         lista, source="assets/modelos")
    if juego:
        ctx.note(f"modelos 3D: {len(todos_sprites)} tipos de unidad y {len(disenador)} listas del diseñador cubiertos "
                 f"con modelos propios (los del juego no se usan para los países del mod)")
        sin_modelo = sorted(set(todos_sprites) - cubiertos)
        if sin_modelo:
            ctx.warn("modelos 3D: tipos de unidad del juego sin ningún modelo propio parecido (siguen con el del juego): "
                     + ", ".join(sin_modelo))
    if salida:
        ctx.note(f"modelos de respaldo: {usos['propia']} con el modelo propio más parecido del mismo país, "
                 f"{usos['meganación']} entidades de satélites con el modelo de su meganación, "
                 f"{usos['anarquía']} de anarquías con el de anarquía, {usos['común']} con el común")
