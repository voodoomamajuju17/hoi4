"""Pantalla de doctrinas rediseñada (2026-12-01).

Pedido: "genera el pedido para cambiar menús y marcos y template en general de esta pantalla: hacerla un poco
flashy, auténtica y con mucha personalidad". Con ui_para_claude.zip (inventario de la interfaz del juego 1.20.1)
se conocen las piezas reales de la pantalla (interface/doctrines/doctrines.gfx):

  UI/grand_doctrine_frame.dds            4 cuadros 450x130: placa + cresta + hueco del ícono de la doctrina grande
  UI/subdoctrine_button_and_text_frame   4 cuadros 237x110: hueco del ícono + placa del nombre de cada subdoctrina
  window/track_frame.dds                 2 cuadros 400x704: el marco de cada columna
  window/doctrine_decor_<rama>.dds       2 cuadros 382x82: la cresta de arriba de la columna (encendida y apagada)
  window/doctrine_milestone_<col>.dds    2 cuadros 106x83: el emblema de cada una de las 13 columnas
  UI/doctrines_chess_piece_bg.dds        8 cuadros 100x88: la base de los rangos (4 ramas, ganado y bloqueado)
  UI/doctrines_chess_pieces.dds          10 cuadros 100x88: los 5 rangos (peón, caballo, torre, alfil, rey), ganados y bloqueados
  UI/doctrine_mastery_backgrounds.dds    5 cuadros 55x25 (negro y las 4 ramas) y la grande de 68x32
  UI/mastery_progress_bar_*              la barra de maestría: canal, canal lleno y las tiras animadas de 24 cuadros
Los números romanos (UI/mastery_grade_number.dds) son una pieza aparte: quedan los del juego.

Los colores significan la rama (como en el juego): verde tierra, azul naval, rojo aire, amarillo fuerzas
especiales; el gris es lo bloqueado o apagado. Se pide UNA imagen por forma, con los acentos en verde (tierra), y
acá se arman las otras ramas (cambiando el tono de lo verde), lo apagado (en gris) y la animación de la barra
(la misma tira corrida 3 píxeles por cuadro): así las cuatro ramas quedan iguales entre sí.

    python -m tools.arte.doctrinas guias <carpeta originales/ de ui_para_claude.zip>
        las guías de posición (arte/referencias/doctrina_guia_*.png) que van adjuntas al pedido
    python -m tools.arte.doctrinas pedido
        escribe arte/pedidos_fijos/63_pantalla_doctrinas.txt
    python -m tools.arte.doctrinas armar
        con lo que llegó en assets/ui/doctrinas/<id>.png arma assets/ui/doctrinas_piel/<ruta del juego>.dds
        (el armado del mod las pone en su lugar, a la medida del juego: tools/gen/emitters/ui_skin.py)
"""

from __future__ import annotations

import colorsys
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
ENTREGAS = REPO / "assets" / "ui" / "doctrinas"
SALIDA = REPO / "assets" / "ui" / "doctrinas_piel"
GUIAS = REPO / "arte" / "referencias"
PEDIDO = REPO / "arte" / "pedidos_fijos" / "63_pantalla_doctrinas.txt"
D = "gfx/interface/doctrines"

# rama -> tono (grados) de sus acentos; la base que se pide es la de tierra (verde)
RAMAS = {"land": 125, "naval": 215, "air": 357, "special_forces": 46}
# las 13 columnas (doctrine_milestone_<col>.dds) -> (rama, símbolo de su emblema, escena de su fondo)
COLUMNAS = {
    "infantry_land": ("land", "two crossed pulse rifles",
                      "a line of 2100 infantry in light armour advancing through a ruined, overgrown city at dawn, recon drones above"),
    "artillery_land": ("land", "a single upright railgun shell with a flame-shaped tip",
                       "a self-propelled railgun battery firing at dusk, engineers and a mobile radar truck beside it"),
    "armored_land": ("land", "the front view of a low angular tank",
                     "a column of low angular tanks with ceramic armour crossing a dusty plain, drones above"),
    "operations_land": ("land", "a five-pointed star over a compass rose",
                        "officers around a holographic map table in a dark command bunker, faces lit by the map's glow"),
    "ships_naval": ("naval", "a fortress-like warship bow between two crossed anchors",
                    "a railgun battleship ploughing through a grey storm sea, spray over the bow"),
    "screens_naval": ("naval", "the tall angular mast of a destroyer over a small shield",
                      "a screen of sleek stealth destroyers in line abreast at sunrise, wakes on calm water"),
    "carriers_naval": ("naval", "a flat carrier deck seen from the side with a small drone taking off",
                       "a drone carrier at sea launching swarms of combat drones from its deck at sunset"),
    "submarine_naval": ("naval", "a trident crossed over a submarine hull",
                        "a submarine surfacing at night in an icy sea, its hull lit by a pale searchlight"),
    "fighter_air": ("air", "an eagle with spread wings over a small delta-wing fighter",
                    "a pair of delta-wing fighters climbing through clouds above a mountain range"),
    "medium_air": ("air", "an owl's head (the night bomber) with glowing eyes",
                   "twin-engine strike aircraft flying low over a dark coast at night, lights of a city below"),
    "heavy_air": ("air", "a bursting bomb with jagged rays",
                  "a huge flying-wing bomber over a burning industrial city, searchlights in the smoke"),
    "striker_air": ("air", "a small attack plane diving with a bomb falling ahead of it",
                    "ground-attack aircraft diving on a tank column in a desert valley, dust and smoke"),
    "special_forces": ("special_forces", "an upright dagger with two wings",
                       "commandos in dark gear rappelling from a tiltrotor onto a cliff at night"),
}

STYLE = ("Hearts of Iron IV doctrine screen of a mod set in the year 2100, a bold 'war-room reliquary' look that "
         "matches the mod's glass-and-copper interface but with much more personality: blackened gunmetal and "
         "hammered copper, polished brass edges that catch the light, inset smoked glass, engraved laurels, "
         "chevrons and rivets, a little battle wear but well kept; rich, gleaming, a bit flashy, authentic military "
         "craftsmanship, crisp at small size. The ONLY colour accent is LAND GREEN (#3fae5a: coloured glass and "
         "thin glowing lines); no other green, teal or blue anywhere (the game recolours the green for the other "
         "branches). No text, no letters, no numbers, no logos, no watermark, no national flags")
STYLE_FOTO = ("faded war photograph of the year 2100 for a Hearts of Iron IV doctrine column: desaturated, low "
              "contrast, mostly dark, slight sepia-and-steel tint, film grain; no text, no letters, no logos, no "
              "watermark, no frame")

# id del pedido -> (tamaño pedido, transparente, guía de posición (archivo original, cuadro, factor) o None, descripción)
GUIA_TXT = (" The attached guide shows the EXACT LAYOUT of the game piece it replaces (grey silhouette): keep "
            "every part in the same place and size, because the game puts the icon and the text on top at fixed "
            "positions.")
PIEZAS: dict[str, tuple[str, bool, tuple[str, int, int] | None, str]] = {
    "doctrina_marco_grande": ("1800x520", True, (f"{D}/UI/grand_doctrine_frame.dds", 4, 4),
        "WHAT: the frame of the GRAND doctrine at the top of the screen, in one piece. At the BOTTOM a long horizontal "
        "name plate across the whole width (about the lower half): a gunmetal frame with brass edges and copper rivets "
        "at both ends, its CENTRE a flat green glass panel, even and EMPTY (the game writes the doctrine name there in "
        "light letters). Above the middle of the plate a ROUND socket with a brass rim filled with green glass, EMPTY "
        "(the doctrine icon goes on it), held by a sculpted crest of hammered copper: a broken concrete-and-rebar "
        "skyline of 2100 with laurel branches curving up around the socket. Everything else transparent." + GUIA_TXT),
    "doctrina_marco_sub": ("948x440", True, (f"{D}/UI/subdoctrine_button_and_text_frame.dds", 4, 4),
        "WHAT: the frame of each sub-doctrine, in one piece: a ROUND socket at the top centre (brass rim, green glass "
        "inside, EMPTY: the icon goes on it) sitting on a horizontal name plate with rounded ends below it (gunmetal "
        "frame, brass edges, two copper rivets at each end, the CENTRE flat green glass, even and EMPTY: the game "
        "writes the name there). Everything else transparent." + GUIA_TXT),
    "doctrina_marco_columna": ("800x1408", True, (f"{D}/window/track_frame.dds", 2, 2),
        "WHAT: the frame of one doctrine column (a tall vertical panel; several stand side by side). A frame of "
        "blackened gunmetal with brass inner and outer edges, hammered copper corner brackets with rivets, a thin "
        "glowing green line along the inside edge. Keep the frame as THIN as in the guide. The INSIDE is fully "
        "TRANSPARENT (a picture goes there). Decorate the four corners; keep the straight sides plain." + GUIA_TXT),
    "doctrina_cresta_land": ("1528x328", True, (f"{D}/window/doctrine_decor_land.dds", 2, 4),
        "WHAT: the crest on top of a LAND doctrine column. Two small bronze statues of 2100 soldiers in light armour "
        "kneeling with pulse rifles, one on each side, on a low base of sandbags, rubble and grass; between them, in "
        "the CENTRE, an EMPTY gap (the column emblem goes there). Transparent background." + GUIA_TXT),
    "doctrina_cresta_naval": ("1528x328", True, (f"{D}/window/doctrine_decor_land.dds", 2, 4),
        "WHAT: the crest on top of a NAVAL doctrine column. Two small bronze statues of 2100 marines in deck gear, one "
        "on each side, on a low base of breaking waves, an anchor chain and a bollard; between them, in the CENTRE, an "
        "EMPTY gap (the column emblem goes there). Transparent background." + GUIA_TXT),
    "doctrina_cresta_air": ("1528x328", True, (f"{D}/window/doctrine_decor_land.dds", 2, 4),
        "WHAT: the crest on top of an AIR doctrine column. Two small bronze statues of 2100 pilots in flight suits "
        "with helmets under the arm, one on each side, on a low base of stylised clouds and swept wings; between them, "
        "in the CENTRE, an EMPTY gap (the column emblem goes there). Transparent background." + GUIA_TXT),
    "doctrina_cresta_special_forces": ("1528x328", True, (f"{D}/window/doctrine_decor_land.dds", 2, 4),
        "WHAT: the crest on top of the SPECIAL FORCES column. Two small bronze statues of 2100 commandos crouching "
        "with masks and short carbines, one on each side, on a low base of rocks, rope and a parachute canopy; between "
        "them, in the CENTRE, an EMPTY gap (the column emblem goes there). Transparent background." + GUIA_TXT),
    **{f"doctrina_emblema_{c}": ("424x332", True, (f"{D}/window/doctrine_milestone_infantry_land.dds", 2, 4),
        f"WHAT: the round emblem of a doctrine column: {sym}, embossed in polished copper and brass on a disc of green "
        "glass, framed by a wreath of laurel leaves in brass that closes at the bottom. Round, centred, the same size "
        "and wreath as in the guide. Transparent outside." + GUIA_TXT) for c, (_r, sym, _f) in COLUMNAS.items()},
    "doctrina_base_rango": ("400x352", True, (f"{D}/UI/doctrines_chess_piece_bg.dds", 8, 4),
        "WHAT: the small base behind a mastery reward: a round disc of green glass with a brass rim, framed by a "
        "small open wreath of brass laurel leaves; EMPTY in the centre (a chess-piece token goes on it). Transparent "
        "outside." + GUIA_TXT),
    **{f"doctrina_rango_{n}": ("400x352", True, (f"{D}/UI/doctrines_chess_pieces.dds", 10, 4),
        f"WHAT: mastery reward rank {n} of 5: {pieza} chess piece reimagined as a 2100 command token, machined from "
        "polished brass and copper with thin glowing green circuit lines, standing upright, gleaming and proud. No "
        "number. Same size and position as the piece in the guide. Transparent background." + GUIA_TXT)
       for n, pieza in (("1", "a PAWN"), ("2", "a KNIGHT (horse head)"), ("3", "a ROOK (tower)"),
                        ("4", "a BISHOP"), ("5", "a KING with a small cross on top"))},
    "doctrina_barra_relleno": ("128x288", True, None,
        "WHAT: a short piece of the FILLED mastery track, to be repeated vertically: glowing green chevrons pointing "
        "DOWN, one under the other, on a narrow strip of dark green glass between two thin gunmetal rails. It must "
        "TILE SEAMLESSLY top to bottom (the bottom edge continues into the top edge). Transparent outside the strip."),
    "doctrina_barra_canal": ("128x288", True, None,
        "WHAT: a short piece of the EMPTY mastery track, to be repeated vertically: a narrow recessed groove of black "
        "glass between two thin gunmetal rails, with one small brass rivet on each rail. It must TILE SEAMLESSLY top "
        "to bottom. Transparent outside the strip."),
    "doctrina_pastilla": ("272x128", True, (f"{D}/UI/doctrine_mastery_background_big.dds", 1, 4),
        "WHAT: the small badge where the game writes the mastery points: a horizontal capsule with round ends, black "
        "glass inside a thin gunmetal rim with a hair-thin brass edge; the inside dark, even and EMPTY. Transparent "
        "outside." + GUIA_TXT),
    **{f"doctrina_fondo_{c}": ("720x1320", False, None,
        f"WHAT: the background picture inside a doctrine column: {escena}. The main subject in the UPPER third; the "
        "rest calmer and darker (icons and a progress bar go on top). Full rectangle.")
       for c, (_r, _s, escena) in COLUMNAS.items()},
}


# -- color ---------------------------------------------------------------------------------------------------

def tono(img, grados: float, mas_sat: float = 1.0):
    """Lo verde (los acentos de la rama de tierra) pasa al tono de otra rama; el metal queda."""
    from PIL import Image
    img = img.convert("RGBA")
    px = img.load()
    out = Image.new("RGBA", img.size)
    po = out.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and s > 0.18 and v > 0.08 and 70 / 360 <= h <= 175 / 360:
                r2, g2, b2 = colorsys.hsv_to_rgb(grados / 360, min(1.0, s * mas_sat), v)
                po[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
            else:
                po[x, y] = (r, g, b, a)
    return out


def apagado(img, brillo: float = 0.72, frio: bool = True):
    """Lo bloqueado: gris, más oscuro y apenas frío (como el del juego)."""
    from PIL import Image, ImageEnhance
    img = img.convert("RGBA")
    a = img.getchannel("A")
    gris = ImageEnhance.Brightness(img.convert("L").convert("RGB")).enhance(brillo)
    if frio:
        r, g, b = gris.split()
        gris = Image.merge("RGB", (r.point(lambda v: v * 0.94), g, b.point(lambda v: min(255, v * 1.06))))
    gris.putalpha(a)
    return gris


def rama(img, nombre: str):
    return img.convert("RGBA") if nombre == "land" else tono(img, RAMAS[nombre], 1.15 if nombre == "special_forces" else 1.0)


# -- armado --------------------------------------------------------------------------------------------------

def entregada(ident: str) -> Path | None:
    """La imagen que llegó (PNG; los fondos, sin transparencia, se guardan en JPG)."""
    for ext in ("png", "jpg"):
        p = ENTREGAS / f"{ident}.{ext}"
        if p.exists():
            return p
    return None


def _cargar(ident: str):
    from PIL import Image
    p = entregada(ident)
    return Image.open(p).convert("RGBA") if p else None


def _a(img, w: int, h: int):
    from PIL import Image
    return img.resize((w, h), Image.Resampling.LANCZOS)


def _tira(cuadros):
    from PIL import Image
    w, h = cuadros[0].size
    out = Image.new("RGBA", (w * len(cuadros), h), (0, 0, 0, 0))
    for i, c in enumerate(cuadros):
        out.alpha_composite(c, (i * w, 0))
    return out


def _dds(img, rel: str) -> None:
    sys.path.insert(0, str(REPO))
    from tools.gen import art
    img = img.convert("RGBA")
    raw = img.tobytes()
    art.write_dds(SALIDA / rel, img.width, img.height, [tuple(raw[k:k + 4]) for k in range(0, len(raw), 4)])


def _corrida(tile, n: int = 24):
    """La animación de la barra: la misma tira corrida hacia abajo un poco en cada cuadro."""
    from PIL import ImageChops
    h = tile.height
    return [ImageChops.offset(tile, 0, round(i * h / n)) for i in range(n)]


def armar() -> list[str]:
    """Las piezas del juego, a su medida, con lo que ya llegó. Devuelve lo que armó."""
    from PIL import Image
    hecho = []
    ramas = list(RAMAS)

    def poner(img, rel):
        _dds(img, rel)
        hecho.append(rel)

    g = _cargar("doctrina_marco_grande")
    if g:
        poner(_tira([rama(_a(g, 450, 130), r) for r in ramas]), f"{D}/UI/grand_doctrine_frame.dds")
    s = _cargar("doctrina_marco_sub")
    if s:
        poner(_tira([rama(_a(s, 237, 110), r) for r in ramas]), f"{D}/UI/subdoctrine_button_and_text_frame.dds")
    m = _cargar("doctrina_marco_columna")
    if m:
        c = _a(m, 400, 704)
        poner(_tira([c, apagado(c, 0.9)]), f"{D}/window/track_frame.dds")
    for r in ramas:
        c = _cargar(f"doctrina_cresta_{r}")
        if c:
            c = _a(c, 382, 82)
            poner(_tira([c, apagado(c)]), f"{D}/window/doctrine_decor_{r}.dds")
    for col, (r, _s, _f) in COLUMNAS.items():
        e = _cargar(f"doctrina_emblema_{col}")
        if e:
            e = rama(_a(e, 106, 83), r)
            poner(_tira([e, apagado(e)]), f"{D}/window/doctrine_milestone_{col}.dds")
    b = _cargar("doctrina_base_rango")
    if b:
        b = _a(b, 100, 88)
        cuadros = []
        for r in ramas:
            cr = rama(b, r)
            cuadros += [cr, apagado(cr)]
        poner(_tira(cuadros), f"{D}/UI/doctrines_chess_piece_bg.dds")
    piezas = [_cargar(f"doctrina_rango_{n}") for n in range(1, 6)]
    if all(piezas):
        p = [_a(x, 100, 88) for x in piezas]
        poner(_tira(p + [apagado(x, 0.6) for x in p]), f"{D}/UI/doctrines_chess_pieces.dds")
    t = _cargar("doctrina_barra_relleno")
    if t:
        t = _a(t, 32, 72)
        for r, archivo in (("land", "land"), ("naval", "navy"), ("air", "air"), ("special_forces", "special_forces")):
            poner(_tira(_corrida(rama(t, r))), f"{D}/UI/mastery_progress_bar_strip_{archivo}.dds")
        poner(_tira(_corrida(apagado(t))), f"{D}/UI/mastery_progress_bar_strip_inactive.dds")
    k = _cargar("doctrina_barra_canal")
    if k:
        k = _a(k, 32, 72)
        poner(k, f"{D}/UI/mastery_progress_bar_bg.dds")
        from PIL import ImageEnhance
        poner(ImageEnhance.Brightness(k).enhance(1.35), f"{D}/UI/mastery_progress_bar_bg_filled.dds")
    p = _cargar("doctrina_pastilla")
    if p:
        poner(_a(apagado(p, 1.0, False), 68, 32), f"{D}/UI/doctrine_mastery_background_big.dds")
        chica = _a(p, 55, 25)
        cuadros = [apagado(chica, 1.0, False)]
        for r in ramas:
            color = Image.new("RGBA", chica.size, rama(Image.new("RGBA", (1, 1), (63, 174, 90, 255)), r).getpixel((0, 0)))
            cuadros.append(Image.composite(Image.blend(chica, color, 0.5), chica, chica.getchannel("A")))
        poner(_tira(cuadros), f"{D}/UI/doctrine_mastery_backgrounds.dds")
    return hecho


# -- guías y pedido ------------------------------------------------------------------------------------------

def guias(originales: Path) -> list[str]:
    """El primer cuadro de cada pieza original, agrandado y en gris sobre fondo oscuro: dónde va cada cosa."""
    from PIL import Image
    out = []
    for ident, (_t, _tr, guia, _d) in PIEZAS.items():
        if not guia:
            continue
        archivo, cuadros, k = guia
        src = originales / archivo
        if not src.exists():
            continue
        im = Image.open(src).convert("RGBA")
        w = im.width // cuadros
        cuadro = im.crop((0, 0, w, im.height)).resize((w * k, im.height * k), Image.Resampling.LANCZOS)
        gris = cuadro.convert("L").convert("RGBA")
        gris.putalpha(cuadro.getchannel("A"))
        fondo = Image.new("RGBA", gris.size, (34, 34, 38, 255))
        fondo.alpha_composite(gris)
        dest = GUIAS / f"doctrina_guia_{Path(archivo).stem}.png"
        if not dest.exists():
            dest.parent.mkdir(parents=True, exist_ok=True)
            fondo.convert("RGB").save(dest)
            out.append(dest.name)
    return out


def guia_de(ident: str) -> str | None:
    g = PIEZAS[ident][2]
    if not g:
        return None
    rel = f"referencias/doctrina_guia_{Path(g[0]).stem}.png"
    return rel if (REPO / "arte" / rel).exists() else None


def pedido() -> str:
    faltan = [i for i in PIEZAS if entregada(i) is None]
    cab = f"""# {len(faltan)} PEDIDOS - PANTALLA DE DOCTRINAS (2026-12-01, con las piezas reales del juego 1.20.1)
# Pedido: "genera el pedido para cambiar menús y marcos y template en general de esta pantalla: hacerla un poco
# flashy, auténtica y con mucha personalidad". Estilo: el cristal y cobre del mod con más carácter ("relicario de
# sala de guerra": metal pavonado, cobre martillado, bordes de latón, vidrio y filetes que brillan).
#
# Cada pieza va UNA vez, en VERDE (la rama de tierra). Yo armo el azul (naval), el rojo (aire), el amarillo (fuerzas
# especiales), lo apagado en gris y la animación de la barra: así quedan todas iguales. Las que llevan
# reference_image traen una GUÍA (la pieza del juego en gris): respetar la posición y el tamaño de cada parte,
# porque el juego pone el ícono y el texto encima en lugares fijos. Los huecos van VACÍOS; sin letras ni números
# (los números romanos de los rangos los pone el juego).
#
# Son: el marco de la doctrina grande, el de cada subdoctrina, el marco de columna, la cresta de cada rama (4), el
# emblema de cada una de las 13 columnas, la base y las 5 fichas de los rangos (peón, caballo, torre, alfil, rey),
# la barra de maestría (llena y vacía), la pastilla de los puntos y el fondo de cada columna (13).
# Entregar los PNG con el nombre de `filename`; yo los paso a assets/ui/doctrinas/ y los armo.

"""
    bloques = []
    for ident in faltan:
        tam, transp, _g, desc = PIEZAS[ident]
        es_foto = ident.startswith("doctrina_fondo_")
        lineas = ["ASSET_REQUEST", f"type: {'ui_background' if es_foto else 'ui_frame'}", f"id: {ident}",
                  f"filename: {ident}.png", f"size: {tam} (más grande con la misma proporción está bien)",
                  f"style: {STYLE_FOTO if es_foto else STYLE}", f"description: {desc}"]
        ref = guia_de(ident)
        if ref:
            lineas.append(f"reference_image: {ref}")
        lineas.append(f"transparent_background: {'true' if transp else 'false'}")
        bloques.append("\n".join(lineas) + "\n")
    texto = cab + "\n".join(bloques)
    PEDIDO.write_text(texto, encoding="utf-8")
    return texto


def main(argv: list[str]) -> int:
    if argv[:1] == ["guias"] and len(argv) == 2:
        print("\n".join(guias(Path(argv[1]))) or "(ya estaban)")
    elif argv[:1] == ["pedido"]:
        t = pedido()
        print(f"{t.count('ASSET_REQUEST')} pedidos en {PEDIDO.relative_to(REPO)}")
    elif argv[:1] == ["armar"]:
        hecho = armar()
        print(f"{len(hecho)} piezas armadas en {SALIDA.relative_to(REPO)}")
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
