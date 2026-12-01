"""Piel de la interfaz (2026-10-15, pedido del usuario: "cambiar la UI, solo
piel"; "empecemos por la barra superior y el panel de Política").

Solo se cambian imágenes: los .gui (dónde va cada cosa) quedan los del juego,
así un parche no rompe nada. Dos partes:

  1. Inventario: por cada pantalla de SCREENS se leen sus .gui del juego
     instalado, los sprites que usan, su textura, su tamaño, cuántos cuadros
     tiene (los botones traen normal/encima/apretado uno al lado del otro) y
     el borde que el juego no estira. Va a build/ui_inventario.txt y
     empezar.py lo empaqueta con las texturas originales en
     ui_para_claude.zip: con eso se piden las imágenes nuevas a medida.

  2. Aplicar: cada assets/ui/piel/<ruta del juego>.dds se escribe sobre la
     textura del juego en esa misma ruta, llevada a su tamaño.
"""

from __future__ import annotations

import re
from pathlib import Path

from ..context import BuildContext

# pantalla -> nombres de los .gui del juego que la dibujan (se buscan en
# interface/ y sus subcarpetas; los que no existan en la versión instalada
# se informan y se saltean)
SCREENS: dict[str, list[str]] = {
    "barra_superior": ["topbar.gui"],
    "politica": ["countrypoliticsview.gui"],
    # la fila de pestañas debajo de la barra (captura del 2026-10-15): la
    # dibujan las ventanas de producción, despliegue y logística
    "pestanas_militares": ["countryproductionview.gui", "countrydeploymentview.gui",
                           "countrylogisticsview.gui"],
    # 2026-11-07 (captura de Producción: los botones de agregar línea y los filtros por tipo
    # de equipo siguen siendo los del juego)
    "produccion": ["countryproductionlineview.gui"],
    # 2026-11-03 (capturas del menú y de "Seleccionar país": "priorizar cambios en
    # pantalla principal y de elección de países"). Con * se toman todos los .gui
    # que coinciden (los nombres cambian entre versiones del juego).
    "menu_principal": ["frontendmainview.gui", "mainmenu*.gui", "frontend_main*.gui"],
    # 2026-11-05 ("fijate qué podés hacer con el marco, la parte del cuadrito que dice el
    # nombre del foco"): el árbol de focos, con la placa del nombre y sus estados
    "arbol_de_focos": ["nationalfocusview.gui", "*focus*.gui"],
    "eleccion_de_pais": ["frontend*.gui", "*bookmark*.gui", "*countryselect*.gui", "*gamesetup*.gui",
                         "*lobby*.gui"],
    # 2026-11-30 (captura de Doctrinas: "cambiar menús, marcos y template de esta pantalla"): sus piezas con
    # nombre y tamaño, para conectar el pedido arte/pedidos_fijos/63_pantalla_doctrinas.txt
    "doctrinas": ["*doctrine*.gui", "*mastery*.gui"],
}
# Pantallas armadas por nombre de sprite, para lo que el juego elige por
# código y no aparece en ningún .gui (2026-10-17, captura del usuario: "las
# leyes, los placeholders, las notificaciones y las imágenes de la ideología;
# falta el ícono de mercado internacional"). Se buscan en todos los .gfx de
# interface/, solo texturas de gfx/interface/.
PATTERNS: dict[str, list[str]] = {
    "ideologias": [r"ideology", r"ideologies", r"pol_.*party"],
    "notificaciones": [r"alert", r"notification"],
    "mercado": [r"market", r"trade"],
    "huecos_vacios": [r"empty", r"slot", r"placeholder", r"advisor", r"unknown"],
    # 2026-10-27 (captura del menú de construcción): los íconos de edificios,
    # para saber nombre, tamaño y cuadros de cada sprite antes de reemplazarlos
    "edificios": [r"building", r"facility"],
    # 2026-10-27: los recursos (petróleo, aluminio, caucho, tungsteno, acero, cromo y el carbón, que es Torio)
    "recursos": [r"resource", r"coal", r"oil", r"aluminium", r"rubber", r"tungsten", r"steel", r"chromium"],
    # 2026-11-03 (maquetas aprobadas: "cristal y cobre", "también rediseñar las
    # pantallas del juego"): la ventana de eventos, las decisiones, la
    # diplomacia y los cuadros de ayuda, para pasarlos a cobre
    "eventos": [r"event"],
    # 2026-11-03 (capturas del diseñador: "todos estos íconos de componentes van
    # reemplazados"): los módulos y los huecos del diseñador de tanques, barcos y aviones
    "disenador": [r"^GFX_EMI_", r"^GFX_EMSI_"],
    "decisiones": [r"decision"],
    "diplomacia": [r"diplomac"],
    "ayudas": [r"tooltip"],
    # 2026-11-07 (rediseño de las placas de nombre de los focos): el juego las elige
    # por código (disponible, se puede empezar, completo, en curso) y no salen en el .gui
    # 2026-11-08 (captura del diseñador de divisiones: "habría que generar los units icons y agregar
    # símbolos de división"): los íconos de cada batallón y los símbolos de plantilla del juego
    "unidades": [r"^GFX_unit_.*_icon_(?:medium|small)$", r"^GFX_group_.*_icon$"],
    "simbolos_division": [r"^GFX_div_templ_\d+_(?:large|small)$"],
    # 2026-11-30: las de la pantalla de doctrinas que el juego elige por código (maestría, rangos, hitos)
    "doctrinas_codigo": [r"mastery", r"doctrine.*(?:frame|_bg|background|slot|track|plate|header|milestone|reward|rank)"],
    "placas_de_focos": [r"^GFX_focus_(?:unavailable|can_start|completed|available|in_progress|"
                        r"ongoing|locked|bypassed|title|name)", r"titlebar"],
    "leyes": [r"^GFX_idea_(?:.*economic|.*mobilisation|.*conscription|.*export|.*trade|.*isolation|"
              r"civilian_economy|war_economy|free_trade|closed_economy|volunteer_only|disarmed_nation|"
              r"service_by_requirement|all_adults_serve|scraping_the_barrel)"],
}
# .gui que se suman a sus pantallas si existen (nombres no confirmados: los
# que no estén se informan y se saltean)
EXTRA_GUI: dict[str, list[str]] = {
    "notificaciones": ["alerts.gui", "topbar_alerts.gui", "alertsview.gui"],
    "eventos": ["eventwindow.gui", "event_window.gui", "eventview.gui", "newseventwindow.gui",
                "countryeventview.gui", "reportseventwindow.gui"],
    "decisiones": ["countrydecisionview.gui", "countrydecisionsview.gui", "decisionview.gui"],
    "diplomacia": ["countrydiplomacyview.gui", "diplomacyview.gui"],
    "mercado": ["internationalmarket.gui", "international_market.gui", "marketview.gui", "tradeview.gui"],
}
SKIN_DIR = ("assets", "ui", "piel")
# 2026-11-07: la interfaz de materiales reales (tools/arte/materiales_piloto.py) va encima de la
# piel de cristal y cobre: si una textura está en las dos, gana la de materiales
MATERIALES_DIR = ("assets", "ui", "materiales_piel")
# 2026-11-15: las ventanas de eventos (Receptor y cable de Ginebra, tools/arte/eventos.py) van encima de todo
EVENTOS_DIR = ("assets", "ui", "eventos_piel")
# 2026-12-01: la pantalla de doctrinas rediseñada (tools/arte/doctrinas.py), encima de todo
DOCTRINAS_DIR = ("assets", "ui", "doctrinas_piel")
SPRITE_KINDS = ("spriteType", "corneredTileSpriteType", "frameAnimatedSpriteType",
                "progressbartype", "textSpriteType", "maskedShieldType")
_GFX_REF = re.compile(r'"?(GFX_[A-Za-z0-9_]+)"?')
_TEX_REF = re.compile(r'"((?:gfx|GFX)/[^"]+\.(?:dds|tga|png))"')
_KEYVAL = re.compile(r'(\w+)\s*=\s*"?([^"\s{}]+)"?')


def _blocks(text: str, keys: tuple[str, ...]):
    """(clave, cuerpo) de cada `clave = { ... }` con llaves anidadas."""
    pat = re.compile(r'\b(' + "|".join(keys) + r')\s*=\s*\{', re.I)
    pos = 0
    while True:
        m = pat.search(text, pos)
        if not m:
            return
        depth, i = 1, m.end()
        while i < len(text) and depth:
            if text[i] == "{":
                depth += 1
            elif text[i] == "}":
                depth -= 1
            i += 1
        yield m.group(1), text[m.end():i - 1]
        pos = i


def sprite_table(root: Path) -> dict[str, dict]:
    """Sprite -> {tipo, texturas, cuadros, borde, mosaico} de interface/**/*.gfx."""
    out: dict[str, dict] = {}
    for path in sorted((root / "interface").glob("**/*.gfx")):
        try:
            text = path.read_text(encoding="utf-8-sig", errors="replace")
        except OSError:
            continue
        for kind, body in _blocks(text, SPRITE_KINDS):
            name = re.search(r'\bname\s*=\s*"?(GFX_[A-Za-z0-9_]+)', body)
            if not name or name.group(1) in out:
                continue
            texs = [t.replace("\\", "/") for t in re.findall(r'texture[Ff]ile\d?\s*=\s*"([^"]+)"', body)]
            frames = re.search(r'noOfFrames\s*=\s*(\d+)', body, re.I)
            border = re.search(r'borderSize\s*=\s*\{\s*x\s*=\s*(\d+)\s*y\s*=\s*(\d+)', body)
            tiling = re.search(r'tilingCenter\s*=\s*(yes|no)', body, re.I)
            out[name.group(1)] = {
                "kind": kind, "textures": texs, "frames": int(frames.group(1)) if frames else 1,
                "border": (int(border.group(1)), int(border.group(2))) if border else None,
                "tiling": bool(tiling and tiling.group(1).lower() == "yes"),
                "file": path.name,
            }
    return out


def _real(root, tex: str) -> str:
    """El juego nombra a veces .tga o .png y en el disco hay un .dds con el mismo nombre
    (2026-11-03: así faltaban los marcos de los retratos y los paneles de la elección de
    país). Devuelve la ruta que existe."""
    import re as _re
    tex = _re.sub("/+", "/", tex)
    if (root / tex).exists() or not tex.lower().endswith((".tga", ".png")):
        return tex
    dds = tex.rsplit(".", 1)[0] + ".dds"
    return dds if (root / dds).exists() else tex


def inventory(ctx: BuildContext) -> dict[str, list[dict]]:
    """Pantalla -> piezas (una por textura) con sprite, tamaño, cuadros y borde."""
    from .menu import _texture_dims
    root = ctx.vanilla.root
    sprites = sprite_table(root)
    guis = {p.name.lower(): p for p in (root / "interface").glob("**/*.gui")}
    out: dict[str, list[dict]] = {}
    for screen, names in SCREENS.items():
        seen: dict[str, dict] = {}
        paths = []
        for gname in names:
            if "*" in gname:
                import fnmatch
                paths += [p for n, p in sorted(guis.items()) if fnmatch.fnmatch(n, gname.lower())]
                continue
            path = guis.get(gname.lower())
            if path is None:
                ctx.note(f"piel: {screen}: el juego no trae {gname}")
                continue
            paths.append(path)
        for path in dict.fromkeys(paths):
            text = path.read_text(encoding="utf-8-sig", errors="replace")
            for sp in dict.fromkeys(_GFX_REF.findall(text)):
                info = sprites.get(sp)
                if not info:
                    continue
                for tex in info["textures"]:
                    tex = _real(root, tex)
                    piece = seen.setdefault(tex.lower(), {"texture": tex, "sprites": [], "gui": set(), **info})
                    piece["sprites"].append(sp)
                    piece["gui"].add(path.name)
            for tex in dict.fromkeys(_TEX_REF.findall(text)):
                tex = _real(root, tex.replace("\\", "/"))
                piece = seen.setdefault(tex.lower(), {"texture": tex, "sprites": [], "gui": set(), "kind": "directa",
                                                      "frames": 1, "border": None, "tiling": False})
                piece["gui"].add(path.name)
        pieces = []
        for piece in seen.values():
            w, h = _texture_dims(ctx, piece["texture"])
            piece["size"] = (w, h)
            piece["gui"] = sorted(piece["gui"])
            pieces.append(piece)
        out[screen] = sorted(pieces, key=lambda p: p["texture"].lower())
    for screen, pats in PATTERNS.items():
        seen = {}
        rx = re.compile("|".join(pats), re.I)
        for sp, info in sprites.items():
            if not rx.search(sp):
                continue
            for tex in info["textures"]:
                if not re.sub("/+", "/", tex).lower().startswith("gfx/interface/"):
                    continue
                tex = _real(root, tex)
                piece = seen.setdefault(tex.lower(), {"texture": tex, "sprites": [], "gui": {info["file"]}, **info})
                piece["sprites"].append(sp)
        for gname in EXTRA_GUI.get(screen, []):
            path = guis.get(gname.lower())
            if path is None:
                continue
            text = path.read_text(encoding="utf-8-sig", errors="replace")
            for sp in dict.fromkeys(_GFX_REF.findall(text)):
                info = sprites.get(sp)
                for tex in (info or {}).get("textures", []):
                    piece = seen.setdefault(tex.lower(), {"texture": tex, "sprites": [], "gui": set(), **info})
                    piece["sprites"].append(sp)
                    piece["gui"].add(path.name)
        pieces = []
        for piece in seen.values():
            piece["size"] = _texture_dims(ctx, piece["texture"])
            piece["gui"] = sorted(piece["gui"])
            pieces.append(piece)
        out[screen] = sorted(pieces, key=lambda p: p["texture"].lower())
    return out


def _line(p: dict) -> str:
    w, h = p["size"]
    extra = []
    if p["frames"] > 1:
        extra.append(f"{p['frames']} cuadros de {w // p['frames']}x{h}")
    if p["border"]:
        extra.append(f"borde {p['border'][0]}x{p['border'][1]} " + ("(centro en mosaico)" if p["tiling"] else "(centro estirado)"))
    size = f"{w}x{h}" if w else "tamaño ?"
    return f"  {p['texture']}  {size}  [{p['kind']}]  {', '.join(p['sprites'][:4])}" + \
        (f"  ({'; '.join(extra)})" if extra else "")


def apply_skin(ctx: BuildContext, carpeta: tuple[str, ...] = SKIN_DIR) -> int:
    """assets/ui/piel/<ruta del juego> -> la misma ruta en el mod, a su tamaño."""
    from .menu import _dims, _resize, _texture_dims
    base = ctx.spec.root.parent.joinpath(*carpeta)
    done = 0
    missing: list[str] = []
    for art in sorted(base.glob("**/*.dds")) if base.exists() else []:
        rel = art.relative_to(base).as_posix()
        vw, vh = _texture_dims(ctx, rel)
        if not (vw and vh):
            missing.append(rel)
            continue
        data = art.read_bytes()
        w, h = _dims(data)
        if (w, h) != (vw, vh):
            if not (w and h):
                ctx.warn(f"piel: {rel} no es un DDS válido; no se usa")
                continue
            data = _resize(data, w, h, vw, vh)
        dest = ctx.mod_root / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        ctx.track(dest)
        done += 1
    if missing:
        # una sola línea: con un parche que renombra texturas pueden ser muchas
        ctx.warn(f"piel: {len(missing)} texturas no existen en el juego instalado (¿cambiaron de nombre?), "
                 f"no se usan: {', '.join(missing[:12])}{' ...' if len(missing) > 12 else ''}")
    return done


def emit(ctx: BuildContext) -> None:
    if ctx.vanilla is None:
        return
    inv = inventory(ctx)
    lines = ["INVENTARIO DE LA INTERFAZ (piel) — generado por tools/gen/emitters/ui_skin.py",
             "Cada línea: textura del juego, tamaño en píxeles, tipo de sprite, sprites que la usan.",
             "Los botones con N cuadros traen los estados uno al lado del otro (normal, encima, apretado...).",
             "Los de borde: el juego no estira las esquinas; el resto se estira o se repite.", ""]
    files: dict[str, str] = {}
    for screen, pieces in inv.items():
        lines.append(f"== {screen} ({len(pieces)} texturas; {', '.join(sorted({g for p in pieces for g in p['gui']})) or 'sin .gui'})")
        lines += [_line(p) for p in pieces]
        lines.append("")
        for p in pieces:
            src = ctx.vanilla.root / p["texture"]
            if src.exists():
                files.setdefault(p["texture"], str(src))
        ctx.note(f"piel: {screen}: {len(pieces)} texturas")
    # 2026-11-12: los enfoques continuos (id, sprite y textura), para pedir sus íconos propios
    carpeta = ctx.vanilla.root / "common" / "continuous_focus"
    tex = ctx.vanilla.gfx_textures()
    cont = []
    for f in sorted(carpeta.glob("*.txt")) if carpeta.is_dir() else []:
        cont += leer_continuos(f.read_text(encoding="utf-8-sig", errors="replace"))
    if cont:
        lines.append(f"== enfoques_continuos ({len(cont)}; id  sprite  textura)")
        for fid, sprite in cont:
            lines.append(f"  {fid}  {sprite}  {tex.get(sprite, '?')}")
            if tex.get(sprite) and (ctx.vanilla.root / tex[sprite]).exists():
                files.setdefault(tex[sprite], str(ctx.vanilla.root / tex[sprite]))
        lines.append("")
    # 2026-12-01: qué imagen usa cada columna de la pantalla de doctrinas (el .gui dice "This sprite can be
    # scripted per track": está en common/doctrines/, no en la interfaz)
    pistas = doctrinas_pistas(ctx.vanilla.root)
    if pistas:
        lines.append(f"== doctrinas_pistas ({len(pistas)}; archivo  bloque  clave = sprite  textura)")
        for archivo, bloque, clave, sprite in pistas:
            lines.append(f"  {archivo}  {bloque}  {clave} = {sprite}  {tex.get(sprite, '?')}")
            if tex.get(sprite) and (ctx.vanilla.root / tex[sprite]).exists():
                files.setdefault(tex[sprite], str(ctx.vanilla.root / tex[sprite]))
        lines.append("")
        ctx.note(f"piel: doctrinas: {len(pistas)} imágenes elegidas por columna en common/doctrines/")
    path = ctx.out_root / "ui_inventario.txt"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    ctx.track(path)
    ctx.data["ui_inventory_path"] = str(path)
    ctx.data["ui_textures"] = files
    done = apply_skin(ctx)
    ctx.note(f"piel: {done} texturas de la interfaz reemplazadas (assets/ui/piel)")
    mat = apply_skin(ctx, MATERIALES_DIR)
    if mat:
        ctx.note(f"materiales: {mat} texturas de la interfaz de materiales reales (assets/ui/materiales_piel)")
    ev = apply_skin(ctx, EVENTOS_DIR)
    if ev:
        ctx.note(f"eventos: {ev} texturas de las ventanas de eventos (assets/ui/eventos_piel)")
    doc = apply_skin(ctx, DOCTRINAS_DIR)
    if doc:
        ctx.note(f"doctrinas: {doc} piezas de la pantalla de doctrinas (assets/ui/doctrinas_piel)")
    simbolos(ctx)
    continuos(ctx)


SIMBOLOS_DIR = ("assets", "ui", "simbolos_division")


CONTINUOS_DIR = ("assets", "ui", "continuos")


def leer_continuos(texto: str) -> list[tuple[str, str]]:
    """(id, sprite del ícono) de cada enfoque continuo de common/continuous_focus/*.txt del juego."""
    import re as _re
    out = []
    for m in _re.finditer(r"\bfocus\s*=\s*\{", texto):
        d, i = 1, m.end()
        while i < len(texto) and d:
            d += {"{": 1, "}": -1}.get(texto[i], 0)
            i += 1
        cuerpo = texto[m.end():i]
        fid = _re.search(r"\bid\s*=\s*([\w.]+)", cuerpo)
        ico = _re.search(r"\bicon\s*=\s*\"?(GFX_\w+)", cuerpo)
        if fid and ico:
            out.append((fid.group(1), ico.group(1)))
    return out


def continuos(ctx: BuildContext) -> int:
    """Íconos propios de los enfoques continuos (2026-11-12, captura de la pantalla: "ya que
    estás"): assets/ui/continuos/<id del enfoque>.dds reemplaza la textura del ícono del juego,
    en la misma ruta y al mismo tamaño (como la piel). Lo que no tiene arte propio queda igual."""
    from .menu import _dims, _resize, _texture_dims
    base = ctx.spec.root.parent.joinpath(*CONTINUOS_DIR)
    if not base.is_dir() or ctx.vanilla is None:
        return 0
    carpeta = ctx.vanilla.root / "common" / "continuous_focus"
    focos = []
    for f in sorted(carpeta.glob("*.txt")) if carpeta.is_dir() else []:
        focos += leer_continuos(f.read_text(encoding="utf-8-sig", errors="replace"))
    tex = ctx.vanilla.gfx_textures()
    hechos = 0
    for fid, sprite in focos:
        src = base / f"{fid}.dds"
        if not src.exists() or sprite not in tex:
            continue
        data = src.read_bytes()
        w, h = _dims(data)
        vw, vh = _texture_dims(ctx, tex[sprite])
        out = _resize(data, w, h, vw, vh) if vw and vh and (vw, vh) != (w, h) else data
        dest = ctx.mod_root / tex[sprite]
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(out)
        ctx.track(dest)
        hechos += 1
    if hechos:
        ctx.note(f"enfoques continuos: {hechos} íconos propios")
    return hechos


def simbolos(ctx: BuildContext) -> int:
    """Símbolos de división propios (2026-11-11): assets/ui/simbolos_division/*.dds pasan a ser
    GFX_div_templ_<N>_large/_small después del último del juego (el diseñador de divisiones los
    recorre por número), con el tamaño de los del juego."""
    import re as _re
    from .menu import _dims, _resize, _texture_dims
    base = ctx.spec.root.parent.joinpath(*SIMBOLOS_DIR)
    # 2026-11-12: cada símbolo trae su _large (76x42) y su _small (30x12), ya del tamaño del juego
    fuentes = sorted(f for f in base.glob("*.dds") if not f.stem.endswith("_small")) if base.is_dir() else []
    if not fuentes or ctx.vanilla is None:
        return 0
    tex = ctx.vanilla.gfx_textures()
    nums = [int(m.group(1)) for n in tex if (m := _re.match(r"^GFX_div_templ_(\d+)_large$", n))]
    if not nums:
        ctx.warn("símbolos de división: el juego no tiene GFX_div_templ_N_large; no se suman")
        return 0
    siguiente = max(nums) + 1
    lineas = ["spriteTypes = {"]
    for k, f in enumerate(fuentes):
        n = siguiente + k
        nombre = f.stem[:-len("_large")] if f.stem.endswith("_large") else f.stem
        for talla in ("large", "small"):
            g = f.with_name(f"{nombre}_{talla}.dds")
            data = (g if g.exists() else f).read_bytes()
            w, h = _dims(data)
            ref = tex.get(f"GFX_div_templ_1_{talla}") or tex.get(f"GFX_div_templ_0_{talla}")
            vw, vh = _texture_dims(ctx, ref) if ref else (0, 0)
            out = _resize(data, w, h, vw, vh) if vw and vh and (vw, vh) != (w, h) else data
            rel = f"gfx/interface/counters/division_templates_{talla}/meganations_{nombre}.dds"
            dest = ctx.mod_root / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(out)
            ctx.track(dest)
            lineas.append(f'\tspriteType = {{ name = "GFX_div_templ_{n}_{talla}" textureFile = "{rel}" }}')
    lineas.append("}")
    ctx.write_text("interface/meganations_simbolos_division.gfx",
                   "# Generado por tools/gen/emitters/ui_skin.py: símbolos de división propios\n" + "\n".join(lineas) + "\n")
    ctx.note(f"símbolos de división: {len(fuentes)} nuevos (GFX_div_templ_{siguiente} a {siguiente + len(fuentes) - 1})")
    return len(fuentes)


def doctrinas_pistas(root: Path) -> list[tuple[str, str, str, str]]:
    """(archivo, bloque de primer nivel, clave, sprite) de cada GFX_ que nombra common/doctrines/."""
    out = []
    carpeta = root / "common" / "doctrines"
    for f in sorted(carpeta.rglob("*.txt")) if carpeta.is_dir() else []:
        texto = re.sub(r"#[^\n]*", "", f.read_text(encoding="utf-8-sig", errors="replace"))
        prof, bloque = 0, ""
        for m in re.finditer(r"(\w+)\s*=\s*(\{|\"?(GFX_\w+)\"?)|\{|\}", texto):
            tok = m.group(0)
            if tok == "{":
                prof += 1
            elif tok == "}":
                prof -= 1
            elif m.group(2) == "{":
                if prof == 0:
                    bloque = m.group(1)
                prof += 1
            elif m.group(3):
                out.append((f.relative_to(root).as_posix(), bloque, m.group(1), m.group(3)))
    return out

