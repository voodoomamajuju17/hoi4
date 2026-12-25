"""Íconos de los rasgos de generales y piel del panel "Detalles de líder" (2026-12-09).

Pedido (captura del panel de Sila Kuptana): "Hay que rediseñar este panel, todos sus íconos, los efectos e imagen
en general. No tengas miedo de intentar algo medio radical." Los efectos y nombres están en spec/63_rasgos_mando.yaml.

La idea: el legajo de un oficial de 2100 sobre una pantalla de mando. Fondo grafito con curvas de nivel, el
costado izquierdo como carpeta de acero con borde de cobre, y los rasgos como insignias de hombro:
  - rasgos del árbol: una pestaña de 23x33 (el tamaño de los íconos del juego) con la banda de arriba del color de
    su columna y una marca (Trayectoria: una barra de cobre; Especialidad: dos barras azul acero; Alto mando: una
    estrella sobre rojo; Teatro y clima: una onda del color del terreno) y abajo el dibujo, en marfil;
  - rasgos personales (los que no están en el árbol): escudo pizarra; los malos (herido, enfermo, degradado), con
    borde rojo; los buenos (héroe, ascendido), con borde dorado;
  - las placas del árbol: grafito apagado (no disponible), borde celeste con una flecha (se puede elegir) y cobre
    encendido (elegido).

Todo se dibuja en SVG y se pasa a PNG con el Chromium de Playwright (tools/arte/svg_png.js), al cuádruple del
tamaño del juego. Va a assets/ui/rasgos_piel/<ruta del juego>.png; el armado (tools/gen/emitters/rasgos_mando.py)
lo escribe sobre la textura del juego, a su tamaño.

    python -m tools.arte.rasgos_mando            -> dibuja todo
    python -m tools.arte.rasgos_mando maqueta X  -> además, una maqueta del panel en X.png
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
# 2026-12-18 ("No module named 'PIL'" en la compu del usuario): los originales grandes (PNG, 4x) quedan en
# assets/ui/rasgos_fuentes/; el armado usa los DDS de assets/ui/rasgos_piel/ y assets/ui/rasgos_nuevos/, ya a la medida
# (íconos 23x33) o cerca (piezas del panel), que exportar() escribe acá con Pillow. El armado no necesita Pillow.
FUENTES = REPO / "assets" / "ui" / "rasgos_fuentes"
SALIDA = FUENTES / "gfx" / "interface"
PIEL_DDS = REPO / "assets" / "ui" / "rasgos_piel" / "gfx" / "interface"
# los rasgos nuevos (mn_*) no pisan una textura del juego: van aparte, con su propio sprite
NUEVOS = FUENTES / "nuevos"
NUEVOS_DDS = REPO / "assets" / "ui" / "rasgos_nuevos"
# medida de cada DDS que va al armado (el armado la ajusta a la del juego): los íconos, exacta
MEDIDA_DDS = {"icono": (23, 33), "trait_tree_bg.png": (1340, 778), "admiral_trait_tree_bg.png": (1340, 778),
              "trait_new.png": (46, 66), "trait_separator.png": (480, 40)}
MEDIDA_PLACA = (328, 68)

# --- colores -------------------------------------------------------------------------------------------------
MARFIL = "#efe6cf"
CAMPO_A, CAMPO_B = "#222a31", "#0e1216"
SOMBRA = "#07090b"
COBRE = ("#e0a066", "#a8642e", "#6b3a17")
ACERO = ("#9fd0d8", "#3f8f9a", "#1c4a52")
ROJO = ("#e07a6e", "#a8373a", "#5a1418")
ORO = ("#f3d98a", "#c9a24a", "#6e521c")
PIZARRA = ("#a9b4bd", "#66727c", "#2c343b")
TERRENO = {"arctic": "#bfe3f2", "inshore": "#6fa8a0", "green": "#4f9a8a", "blue": "#4f7fc0",
           "desert": "#d6ad5f", "marsh": "#7f9a52", "hills": "#9aa65a", "mountain": "#9bb2c6", "urban": "#a59b91",
           "forest": "#5f9a58", "jungle": "#3f9a5e", "cold": "#a9d3ec", "all": "#c3c9b0"}

# --- dibujos (caja de 100x100, en marfil; "F" es el color del campo para huecos) --------------------------------
S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'
F = "#141a20"   # los huecos del dibujo, del color del campo


def _arrow(x1, y1, x2, y2, w=9, head=16):
    import math
    a = math.atan2(y2 - y1, x2 - x1)
    bx, by = x2 - head * math.cos(a), y2 - head * math.sin(a)
    px, py = -math.sin(a) * head * 0.7, math.cos(a) * head * 0.7
    return (f'<path d="M{x1} {y1} L{bx:.1f} {by:.1f}" {S} stroke-width="{w}"/>'
            f'<path d="M{x2} {y2} L{bx + px:.1f} {by + py:.1f} L{bx - px:.1f} {by - py:.1f} Z" fill="currentColor"/>')


def _copo(cx, cy, r, w=8):
    import math
    out = []
    for k in range(3):
        a = math.radians(90 + k * 60)
        dx, dy = r * math.cos(a), r * math.sin(a)
        out.append(f'<path d="M{cx - dx:.1f} {cy - dy:.1f} L{cx + dx:.1f} {cy + dy:.1f}" {S} stroke-width="{w}"/>')
        for sgn in (1, -1):
            ex, ey = cx + sgn * dx, cy + sgn * dy
            mx, my = cx + sgn * dx * 0.62, cy + sgn * dy * 0.62
            for t in (30, -30):
                b = a + math.radians(t) + (0 if sgn == 1 else math.pi)
                out.append(f'<path d="M{mx:.1f} {my:.1f} L{mx + r * 0.3 * math.cos(b):.1f} '
                           f'{my + r * 0.3 * math.sin(b):.1f}" {S} stroke-width="{w * 0.7:.1f}"/>')
            del ex, ey
    return "".join(out)


def _olas(y, w=6):
    return f'<path d="M6 {y} q11 -8 22 0 t22 0 t22 0 t22 0" {S} stroke-width="{w}"/>'


SUBMARINO = ('<path d="M6 58 Q6 46 20 46 H76 Q94 46 94 56 Q94 66 76 66 H20 Q6 66 6 58 Z"/>'
             '<path d="M38 46 V30 H56 L60 46 Z"/>')
CAZA = ('<path d="M50 6 L56 36 L90 56 V64 L56 56 L54 80 L64 90 V94 L50 90 L36 94 V90 L46 80 L44 56 L10 64 V56 L44 36 Z"')

DIBUJOS: dict[str, str] = {
    "tanque": '<path d="M10 62 H90 L82 80 H18 Z"/><path d="M16 48 H76 L86 62 H10 Z"/><path d="M30 32 H58 L66 48 H26 Z"/>'
              '<rect x="60" y="36" width="34" height="6" rx="2"/>',
    "casco": '<path d="M14 66 C14 38 32 22 52 22 C74 22 88 40 88 60 L94 64 V70 H10 Z"/>'
             f'<path d="M40 70 L50 86" {S} stroke-width="6"/>',
    "dron": f'<g {S} stroke-width="8"><path d="M26 26 L74 74 M74 26 L26 74"/></g>'
            f'<g {S} stroke-width="6"><circle cx="24" cy="24" r="14"/><circle cx="76" cy="24" r="14"/>'
            f'<circle cx="24" cy="76" r="14"/><circle cx="76" cy="76" r="14"/></g><rect x="38" y="38" width="24" height="24" rx="5"/>',
    "puente": f'<path d="M6 40 H94" {S} stroke-width="9"/><path d="M16 76 Q50 26 84 76" {S} stroke-width="8"/>'
              f'<path d="M30 40 V56 M50 40 V48 M70 40 V56" {S} stroke-width="5"/>' + _olas(90, 5),
    "planilla": f'<rect x="22" y="18" width="56" height="74" rx="6" {S} stroke-width="8"/>'
                '<rect x="36" y="10" width="28" height="16" rx="4"/>'
                f'<path d="M36 44 H64 M36 58 H64 M36 72 H54" {S} stroke-width="6"/>',
    "lancha": '<path d="M6 52 H66 L92 32 V52 L82 72 H14 Z"/><rect x="18" y="38" width="20" height="14" rx="2"/>' + _olas(88, 5),
    "daga": '<path d="M50 94 L40 44 H60 Z"/><rect x="26" y="36" width="48" height="9" rx="3"/>'
            '<rect x="45" y="14" width="10" height="24" rx="2"/><circle cx="50" cy="11" r="7"/>',
    "ruptura": '<rect x="42" y="6" width="16" height="30" rx="2"/><rect x="42" y="64" width="16" height="30" rx="2"/>'
               + _arrow(6, 50, 94, 50, 11, 22),
    "red": f'<path d="M50 22 L24 72 H76 Z" {S} stroke-width="6"/><circle cx="50" cy="22" r="13"/>'
           '<circle cx="24" cy="72" r="13"/><circle cx="76" cy="72" r="13"/>',
    "prismaticos": '<circle cx="28" cy="64" r="20"/><circle cx="72" cy="64" r="20"/><rect x="40" y="44" width="20" height="18" rx="3"/>'
                   '<rect x="16" y="22" width="22" height="34" rx="6"/><rect x="62" y="22" width="22" height="34" rx="6"/>'
                   f'<circle cx="28" cy="64" r="9" fill="{F}"/><circle cx="72" cy="64" r="9" fill="{F}"/>',
    "torre_rota": '<path d="M20 92 V32 H30 V20 H42 V32 H58 V20 H70 V32 H80 V92 Z"/>'
                  f'<path d="M50 18 L42 44 L56 60 L46 94" fill="none" stroke="{F}" stroke-width="8" stroke-linejoin="round"/>',
    "llave": '<circle cx="66" cy="34" r="20"/>'
             f'<path d="M66 34 L90 10" stroke="{F}" stroke-width="13" stroke-linecap="square"/>'
             f'<path d="M62 38 L18 82" {S} stroke-width="15"/>',
    "bolsas": '<ellipse cx="22" cy="80" rx="16" ry="10"/><ellipse cx="50" cy="80" rx="16" ry="10"/><ellipse cx="78" cy="80" rx="16" ry="10"/>'
              '<ellipse cx="36" cy="60" rx="16" ry="10"/><ellipse cx="64" cy="60" rx="16" ry="10"/><ellipse cx="50" cy="40" rx="16" ry="10"/>',
    "mira": f'<circle cx="50" cy="50" r="30" {S} stroke-width="8"/>'
            f'<path d="M50 6 V28 M50 72 V94 M6 50 H28 M72 50 H94" {S} stroke-width="8"/><circle cx="50" cy="50" r="7"/>',
    "anfibio": _olas(78, 6) + _olas(92, 6) + _arrow(22, 66, 80, 14, 10, 22),
    "ancla": f'<circle cx="50" cy="16" r="9" {S} stroke-width="6"/><path d="M50 25 V88 M32 38 H68" {S} stroke-width="8"/>'
             f'<path d="M16 60 Q20 88 50 88 Q80 88 84 60" {S} stroke-width="8"/>'
             '<path d="M8 64 L16 52 L24 64 Z"/><path d="M76 64 L84 52 L92 64 Z"/>',
    "zigzag": f'<path d="M8 76 L32 44 L52 66 L78 30" {S} stroke-width="9"/>' + _arrow(66, 44, 90, 14, 0.1, 24),
    "paracaidas": '<path d="M8 48 Q50 -4 92 48 Q71 38 50 48 Q29 38 8 48 Z"/>'
                  f'<path d="M10 48 L50 80 M36 44 L50 80 M64 44 L50 80 M90 48 L50 80" {S} stroke-width="4"/>'
                  '<rect x="42" y="76" width="16" height="18" rx="4"/>',
    "ojo_tachado": f'<path d="M6 50 Q50 10 94 50 Q50 90 6 50 Z" {S} stroke-width="7"/><circle cx="50" cy="50" r="12"/>'
                   f'<path d="M14 88 L86 12" stroke="{F}" stroke-width="18" stroke-linecap="round"/>'
                   f'<path d="M16 86 L84 14" {S} stroke-width="8"/>',
    "bidon": '<path d="M26 20 H60 L76 36 V90 H26 Z"/><rect x="62" y="10" width="12" height="14" rx="2"/>'
             f'<rect x="32" y="26" width="18" height="8" rx="3" fill="{F}"/>'
             f'<path d="M36 46 L66 80 M66 46 L36 80" stroke="{F}" stroke-width="6" stroke-linecap="round"/>',
    "fusil": '<path d="M4 58 L20 48 H66 V43 H96 V50 H66 V56 H46 L52 74 H40 L34 58 H22 L12 66 Z"/>',
    "abeto": '<path d="M50 6 L72 36 H62 L80 60 H64 L84 84 H16 L36 60 H20 L38 36 H28 Z"/><rect x="44" y="82" width="12" height="12"/>',
    "camion": '<rect x="6" y="28" width="56" height="42" rx="3"/><path d="M64 42 H80 L94 58 V70 H64 Z"/>'
              f'<circle cx="24" cy="76" r="11"/><circle cx="78" cy="76" r="11"/>'
              f'<circle cx="24" cy="76" r="4" fill="{F}"/><circle cx="78" cy="76" r="4" fill="{F}"/>',
    "reloj": f'<circle cx="50" cy="56" r="34" {S} stroke-width="8"/><rect x="42" y="6" width="16" height="12" rx="3"/>'
             f'<path d="M50 56 L68 36" {S} stroke-width="7"/><circle cx="50" cy="56" r="6"/>',
    "plano": f'<path d="M12 22 H88 V88 H12 Z M12 44 H88 M12 66 H88 M34 22 V88 M56 22 V88" {S} stroke-width="5"/>'
             f'<path d="M66 6 a16 16 0 0 1 16 16 c0 14 -16 30 -16 30 s-16 -16 -16 -30 a16 16 0 0 1 16 -16 z" stroke="{F}" stroke-width="5"/>'
             f'<circle cx="66" cy="22" r="6" fill="{F}"/>',
    "escudo": '<path d="M50 6 L88 20 V48 C88 72 70 88 50 96 C30 88 12 72 12 48 V20 Z"/>'
              f'<path d="M50 20 L74 30 V50 C74 66 62 76 50 82" fill="none" stroke="{F}" stroke-width="6"/>',
    "chevrones": f'<path d="M12 16 L46 50 L12 84 M50 16 L84 50 L50 84" {S} stroke-width="13"/>',
    "flanco": '<rect x="38" y="40" width="24" height="24" rx="3"/>'
              f'<path d="M14 84 Q14 18 50 18 Q86 18 86 58" {S} stroke-width="8"/><path d="M74 56 L86 78 L98 56 Z"/>',
    "lineas": f'<path d="M12 50 H88 M22 68 H78 M32 86 H68" {S} stroke-width="9"/>' + _arrow(50, 4, 50, 34, 8, 16),
    "organigrama": '<rect x="36" y="8" width="28" height="22" rx="3"/>'
                   f'<path d="M50 30 V44 M20 44 H80 M20 44 V56 M50 44 V56 M80 44 V56" {S} stroke-width="5"/>'
                   '<rect x="8" y="56" width="24" height="22" rx="3"/><rect x="38" y="56" width="24" height="22" rx="3"/>'
                   '<rect x="68" y="56" width="24" height="22" rx="3"/>',
    "bandera": f'<path d="M24 8 V94" {S} stroke-width="7"/><path d="M28 12 H86 L74 30 L86 48 H28 Z"/>',
    "delegar": '<circle cx="20" cy="50" r="12"/>' + _arrow(30, 44, 86, 14, 6, 16) + _arrow(32, 50, 92, 50, 6, 16)
               + _arrow(30, 56, 86, 86, 6, 16),
    "columnas": '<path d="M8 30 L50 8 L92 30 Z"/><rect x="8" y="84" width="84" height="10" rx="2"/>'
                '<rect x="16" y="36" width="11" height="44"/><rect x="35" y="36" width="11" height="44"/>'
                '<rect x="54" y="36" width="11" height="44"/><rect x="73" y="36" width="11" height="44"/>',
    "dunas": '<circle cx="70" cy="26" r="11"/>'
             f'<path d="M70 6 V10 M70 42 V46 M50 26 H54 M86 26 H90 M56 12 L59 15 M81 37 L84 40 M84 12 L81 15 M59 37 L56 40" '
             f'{S} stroke-width="4"/>'
             '<path d="M2 66 Q26 50 52 62 Q76 74 98 58 V94 H2 Z"/>'
             f'<path d="M6 80 Q36 64 66 80 Q82 88 96 80" fill="none" stroke="{F}" stroke-width="4"/>',
    "juncos": f'<path d="M30 74 L26 26 M46 74 L48 18 M62 74 L68 28" {S} stroke-width="5"/>'
              '<ellipse cx="26" cy="26" rx="5" ry="11"/><ellipse cx="48" cy="18" rx="5" ry="11"/><ellipse cx="68" cy="28" rx="5" ry="11"/>'
              + _olas(80, 6) + _olas(93, 6),
    "colinas": '<path d="M2 90 Q26 34 52 68 Q72 40 98 90 Z"/>',
    "picos": '<path d="M2 90 L36 22 L52 52 L66 32 L98 90 Z"/>'
             f'<path d="M36 22 L27 40 L36 35 L44 42 Z M66 32 L59 44 L66 41 L72 46 Z" fill="{F}" opacity="0.55"/>',
    "ciudad": '<rect x="6" y="52" width="16" height="42"/><rect x="24" y="28" width="18" height="66"/>'
              '<rect x="44" y="10" width="14" height="84"/><rect x="60" y="38" width="16" height="56"/>'
              '<rect x="78" y="58" width="16" height="36"/>'
              f'<path d="M29 40 H37 M29 54 H37 M29 68 H37 M48 24 H54 M48 40 H54 M48 56 H54 M64 50 H72 M64 66 H72" '
              f'stroke="{F}" stroke-width="4"/>',
    "bosque": '<circle cx="34" cy="38" r="22"/><circle cx="68" cy="50" r="19"/>'
              '<rect x="30" y="56" width="9" height="36"/><rect x="64" y="64" width="8" height="28"/>',
    "palmera": f'<path d="M52 94 Q44 64 54 38" {S} stroke-width="8"/>'
               '<path d="M54 38 Q30 18 6 34 Q30 30 54 38 Z"/><path d="M54 38 Q78 14 96 30 Q74 28 54 38 Z"/>'
               '<path d="M54 38 Q40 44 26 70 Q46 50 54 38 Z"/><path d="M54 38 Q70 46 82 70 Q64 50 54 38 Z"/>'
               '<path d="M54 38 Q52 18 62 6 Q58 24 54 38 Z"/>',
    "copo": _copo(50, 50, 42, 8),
    "termometro": f'<rect x="20" y="10" width="20" height="62" rx="10" {S} stroke-width="7"/><circle cx="30" cy="78" r="15"/>'
                  '<rect x="26" y="40" width="8" height="34"/>' + _copo(70, 36, 24, 6),
    "rosa": f'<circle cx="50" cy="50" r="30" {S} stroke-width="6"/>'
            '<path d="M50 4 L59 41 L96 50 L59 59 L50 96 L41 59 L4 50 L41 41 Z"/>',
    # rasgos nuevos de 2100
    "interferencia": '<path d="M30 92 L40 30 H48 L58 92 Z M34 66 H54" fill="none" stroke="currentColor" stroke-width="6" '
                     'stroke-linejoin="round"/><circle cx="44" cy="24" r="7"/>'
                     f'<path d="M62 16 Q74 26 62 40 M70 8 Q90 26 70 48" {S} stroke-width="6"/>'
                     f'<path d="M84 52 L70 64 L82 70 L66 86" {S} stroke-width="7"/>',
    "sensores": f'<path d="M18 26 L50 14 L82 26 L74 64 L50 88 L26 64 Z M50 14 L50 50 L18 26 M50 50 L82 26 M50 50 L26 64 '
                f'M50 50 L74 64 M50 50 L50 88" {S} stroke-width="4"/>'
                + "".join(f'<circle cx="{x}" cy="{y}" r="8"/>' for x, y in
                          ((18, 26), (50, 14), (82, 26), (74, 64), (50, 88), (26, 64)))
                + f'<circle cx="50" cy="50" r="12"/><circle cx="50" cy="50" r="5" fill="{F}"/>',
    "enjambre": "".join(f'<path d="M{x} {y} l18 6 l-12 4 l-4 12 Z"/>' for x, y in
                        ((10, 10), (40, 6), (24, 34), (56, 30), (8, 58), (40, 58), (70, 54), (58, 80)))
                + _arrow(70, 20, 92, 42, 5, 12),
    "escolta": '<path d="M10 76 H90 L82 92 H18 Z"/><path d="M18 64 H74 L84 76 H10 Z"/><path d="M32 52 H56 L62 64 H28 Z"/>'
               + "".join(f'<g transform="translate({x} {y})"><path d="M-9 -9 L9 9 M9 -9 L-9 9" {S} stroke-width="4"/>'
                         f'<circle cx="-9" cy="-9" r="5"/><circle cx="9" cy="-9" r="5"/><circle cx="-9" cy="9" r="5"/>'
                         f'<circle cx="9" cy="9" r="5"/></g>' for x, y in ((22, 22), (50, 14), (78, 22))),
    "alambrado": f'<path d="M4 60 H96" {S} stroke-width="5"/>'
                 + "".join(f'<circle cx="{x}" cy="50" r="14" {S} stroke-width="5"/>' for x in (18, 40, 62, 84))
                 + f'<path d="M10 90 L18 78 L26 90 M42 90 L50 78 L58 90 M74 90 L82 78 L90 90" {S} stroke-width="5"/>'
                 + '<circle cx="50" cy="18" r="10"/>'
                 + f'<path d="M50 4 V8 M36 18 H40 M60 18 H64" {S} stroke-width="4"/>',
    "exo": '<circle cx="50" cy="12" r="9"/><rect x="38" y="24" width="24" height="30" rx="5"/>'
           f'<path d="M40 30 L24 50 L30 66 M60 30 L76 50 L70 66 M44 54 L36 74 L38 94 M56 54 L64 74 L62 94" {S} stroke-width="7"/>'
           + "".join(f'<circle cx="{x}" cy="{y}" r="5" fill="{F}" stroke="currentColor" stroke-width="3"/>'
                     for x, y in ((24, 50), (76, 50), (36, 74), (64, 74))),
    "dron_carga": f'<path d="M20 20 L80 20 M50 20 V36" {S} stroke-width="6"/>'
                  '<ellipse cx="20" cy="14" rx="16" ry="5"/><ellipse cx="80" cy="14" rx="16" ry="5"/>'
                  '<rect x="38" y="30" width="24" height="12" rx="4"/>'
                  f'<path d="M42 42 L34 56 M58 42 L66 56" {S} stroke-width="4"/>'
                  '<rect x="26" y="56" width="48" height="36" rx="3"/>'
                  f'<path d="M26 70 H74 M50 56 V92" stroke="{F}" stroke-width="4"/>',
    "chip": '<rect x="24" y="24" width="52" height="52" rx="6"/>'
            + "".join(f'<path d="M{x} 6 V22 M{x} 78 V94 M6 {x} H22 M78 {x} H94" {S} stroke-width="5"/>' for x in (36, 50, 64))
            + f'<circle cx="50" cy="50" r="12" fill="{F}"/><circle cx="50" cy="50" r="5"/>',
    "mision": f'<path d="M74 10 V54" {S} stroke-width="6"/><path d="M78 12 H96 L90 22 L96 32 H78 Z"/>'
              f'<path d="M10 90 C20 60 44 76 52 56" {S} stroke-width="7" stroke-dasharray="1 12"/>'
              + _arrow(44, 66, 66, 48, 7, 16),
    "calor": f'<rect x="20" y="10" width="20" height="62" rx="10" {S} stroke-width="7"/><circle cx="30" cy="78" r="15"/>'
             '<rect x="26" y="22" width="8" height="52"/><circle cx="72" cy="38" r="14"/>'
             f'<path d="M72 10 V16 M72 60 V66 M44 38 H50 M94 38 H100 M53 19 L57 23 M87 53 L91 57 M91 19 L87 23 M57 53 L53 57" '
             f'{S} stroke-width="5"/>',
    "anegado": '<path d="M14 46 L50 16 L86 46 Z"/><rect x="24" y="44" width="52" height="22"/>'
               f'<rect x="44" y="50" width="12" height="16" fill="{F}"/>' + _olas(70, 7) + _olas(86, 7),
    "megaciudad": '<rect x="6" y="34" width="14" height="44"/><rect x="22" y="12" width="14" height="66"/>'
                  '<rect x="38" y="2" width="12" height="76"/><rect x="52" y="20" width="14" height="58"/>'
                  '<rect x="68" y="8" width="12" height="70"/><rect x="82" y="40" width="14" height="38"/>'
                  f'<path d="M4 84 H96" {S} stroke-width="4"/><rect x="14" y="88" width="72" height="10" rx="5"/>'
                  f'<rect x="22" y="91" width="56" height="4" fill="{F}"/>',
    # marina
    "submarino": SUBMARINO + f'<path d="M46 30 V16 H54" {S} stroke-width="5"/>',
    "rompebloqueos": '<path d="M24 56 H92 L84 70 H30 Z"/><path d="M50 44 H74 V56 H50 Z"/><rect x="60" y="34" width="6" height="10"/>'
                     f'<path d="M4 52 H20 M2 62 H22 M8 72 H26" {S} stroke-width="5"/>' + _olas(86, 5),
    "formacion": "".join(f'<path d="M{x} {y} l10 -16 l10 16 Z"/>' for x, y in ((40, 26), (18, 52), (62, 52), (6, 80), (40, 80), (74, 80))),
    "radar": '<path d="M22 70 Q14 34 50 18 Q60 52 22 70 Z"/>' + f'<path d="M36 44 L72 22" {S} stroke-width="5"/>'
             f'<circle cx="74" cy="20" r="5"/><path d="M80 34 Q90 22 84 8 M88 44 Q102 24 92 2" {S} stroke-width="5"/>'
             '<path d="M30 64 L22 92 H50 L42 64 Z"/>',
    "acorazado": '<path d="M2 58 H98 L88 76 H12 Z"/><rect x="34" y="40" width="30" height="18"/><rect x="44" y="24" width="10" height="16"/>'
                 '<rect x="14" y="48" width="14" height="10" rx="2"/><rect x="70" y="48" width="14" height="10" rx="2"/>'
                 f'<path d="M28 50 H40 M84 50 H96" {S} stroke-width="4"/>',
    "antiaereo": '<path d="M2 66 H98 L90 80 H10 Z"/><rect x="40" y="54" width="22" height="12"/>'
                 f'<path d="M50 54 L66 22" {S} stroke-width="6"/>'
                 '<path d="M78 4 L82 14 L92 12 L86 20 L94 28 L84 28 L82 38 L76 30 L66 34 L70 24 L62 18 L72 16 Z"/>',
    "portaaviones": '<path d="M2 58 H98 L90 74 H12 Z"/><rect x="70" y="40" width="12" height="18"/>'
                    + CAZA + ' transform="translate(2 -8) scale(0.55)"/>',
    "sub_ondas": SUBMARINO + f'<path d="M64 26 Q72 18 64 10 M72 32 Q86 18 72 4" {S} stroke-width="4"/>'
                 '<path d="M10 84 H90" stroke="currentColor" stroke-width="4" stroke-dasharray="4 8"/>',
    "lobo": '<g transform="translate(0 -6)">' + SUBMARINO + '</g><circle cx="74" cy="22" r="10"/>'
            f'<circle cx="74" cy="22" r="4" fill="{F}"/>' + _olas(82, 5),
    "torpedo": '<path d="M6 46 H72 Q92 46 94 52 Q92 58 72 58 H6 Z"/><path d="M6 40 L16 46 V58 L6 64 Z"/>'
               f'<path d="M30 70 H70" {S} stroke-width="4" stroke-dasharray="6 6"/>',
    "humo": '<path d="M14 50 C4 50 4 34 16 32 C14 16 36 12 42 24 C48 8 72 10 74 28 C92 26 96 50 80 50 Z"/>'
            '<path d="M24 70 H92 L84 84 H30 Z"/><rect x="50" y="58" width="22" height="12"/>',
    "furtivo": '<path d="M4 60 L30 46 H70 L96 60 L84 76 H16 Z"/><path d="M34 46 L44 26 H58 L66 46 Z"/>',
    "retirada": '<path d="M30 58 H96 L88 72 H36 Z"/><rect x="58" y="46" width="20" height="12"/>' + _arrow(26, 34, 4, 34, 7, 14),
    "timon": f'<circle cx="50" cy="50" r="26" {S} stroke-width="8"/><circle cx="50" cy="50" r="8"/>'
             f'<path d="M50 6 V94 M6 50 H94 M19 19 L81 81 M81 19 L19 81" {S} stroke-width="6"/>',
    "escudo_nave": '<path d="M50 4 L84 14 V36 C84 54 68 64 50 70 C32 64 16 54 16 36 V14 Z"/><path d="M4 80 H96 L88 92 H12 Z"/>',
    "barrido": f'<path d="M10 10 H90 V90 H10 Z M10 36 H90 M10 63 H90 M36 10 V90 M63 10 V90" {S} stroke-width="3" opacity="0.6"/>'
               f'<circle cx="46" cy="46" r="22" {S} stroke-width="7"/><path d="M62 62 L86 86" {S} stroke-width="10"/>',
    "cazasub": '<g transform="translate(0 10)">' + SUBMARINO + '</g>' + f'<circle cx="50" cy="62" r="32" {S} stroke-width="5"/>'
               f'<path d="M50 22 V34 M50 90 V98 M10 62 H20 M80 62 H92" {S} stroke-width="5"/>',
    "mina": '<circle cx="50" cy="46" r="24"/>' + f'<path d="M50 10 V22 M50 70 V82 M14 46 H26 M74 46 H86 M24 20 L32 28 M76 20 L68 28 '
            f'M24 72 L32 64 M76 72 L68 64" {S} stroke-width="7"/>' + f'<path d="M50 82 V96" {S} stroke-width="4" stroke-dasharray="4 4"/>',
    "barreminas": '<circle cx="50" cy="50" r="22"/>' + f'<path d="M50 16 V26 M50 74 V84 M16 50 H26 M74 50 H84" {S} stroke-width="7"/>'
                  f'<path d="M12 88 L88 12" stroke="{F}" stroke-width="16" stroke-linecap="round"/><path d="M14 86 L86 14" {S} stroke-width="8"/>',
    "minas": '<circle cx="30" cy="40" r="16"/><circle cx="70" cy="60" r="16"/>'
             f'<path d="M30 16 V24 M30 56 V64 M6 40 H14 M46 40 H54 M70 36 V44 M70 76 V84 M46 60 H54 M86 60 H94" {S} stroke-width="6"/>',
    "torreta": '<path d="M18 52 Q18 34 40 34 H62 Q78 34 80 52 Z"/><rect x="8" y="52" width="84" height="12" rx="2"/>'
               f'<path d="M62 40 H96 M62 48 H96" {S} stroke-width="5"/>' + _olas(82, 5),
    "cadencia": "".join(f'<path d="M{x} 88 V44 C{x} 32 {x + 6} 22 {x + 10} 14 C{x + 14} 22 {x + 20} 32 {x + 20} 44 V88 Z"/>'
                        for x in (8, 40, 72)),
    "precision": '<path d="M10 66 H90 L82 80 H18 Z"/><rect x="38" y="54" width="20" height="12"/>'
                 f'<circle cx="48" cy="40" r="24" {S} stroke-width="5"/><path d="M48 6 V22 M12 40 H30 M66 40 H84" {S} stroke-width="5"/>',
    "costa": '<path d="M2 56 H50 L44 68 H8 Z"/><rect x="18" y="44" width="16" height="12"/>'
             f'<path d="M30 40 Q50 4 80 46" {S} stroke-width="5" stroke-dasharray="7 6"/>'
             '<path d="M56 96 L68 60 L82 66 L98 54 V96 Z"/>',
    "crucero": '<path d="M4 60 H96 L88 74 H12 Z"/><path d="M34 46 H66 V60 H34 Z"/><rect x="46" y="32" width="8" height="14"/>'
               '<rect x="16" y="52" width="12" height="8"/><rect x="72" y="52" width="12" height="8"/>',
    "destructor": '<path d="M2 62 H98 L92 72 H10 Z"/><path d="M42 50 H62 V62 H42 Z"/><rect x="50" y="38" width="5" height="12"/>'
                  '<rect x="20" y="56" width="10" height="6"/>' + _olas(86, 5),
    "ataque_escolta": '<path d="M2 64 H62 L56 76 H8 Z"/><path d="M24 54 H40 V64 H24 Z"/>'
                      f'<path d="M62 30 L80 48 L62 66 M78 30 L96 48 L78 66" {S} stroke-width="9"/>',
    "cubierta": '<path d="M28 6 H72 L80 94 H20 Z"/>'
                f'<path d="M50 14 V86" stroke="{F}" stroke-width="3" stroke-dasharray="6 6"/><rect x="66" y="40" width="10" height="20" fill="{F}"/>'
                f'<path d="M34 20 L64 80" stroke="{F}" stroke-width="3"/>',
    "caza": CAZA + '/>',
    "picada": CAZA + ' transform="rotate(160 50 50) scale(0.75) translate(16 10)"/>' + _arrow(10, 8, 30, 50, 5, 12),
    "rasante": CAZA + ' transform="rotate(90 50 50) scale(0.66) translate(26 6)"/>' + _olas(78, 6) + _olas(92, 6),
    "dron_sub": '<path d="M10 50 Q10 40 26 40 H70 L92 50 L70 60 H26 Q10 60 10 50 Z"/><path d="M14 40 L6 28 H16 L24 40 Z M14 60 L6 72 H16 L24 60 Z"/>'
                f'<path d="M50 40 V20" {S} stroke-width="4"/><circle cx="50" cy="16" r="5"/><circle cx="62" cy="50" r="5" fill="{F}"/>',
    "manada": "".join(f'<g transform="translate({x} {y}) scale(0.5)">' + SUBMARINO + '</g>' for x, y in ((2, -2), (48, 20), (6, 46))),
    "lancha_dron": '<path d="M8 60 H74 L94 48 V60 L86 72 H14 Z"/>' + f'<path d="M40 52 V34" {S} stroke-width="4"/>'
                   '<path d="M56 6 L40 30 H52 L46 48 L68 22 H56 Z"/>' + _olas(86, 5),
    "red_naval": f'<path d="M20 30 L50 74 L80 30 Z" {S} stroke-width="4" stroke-dasharray="5 5"/>'
                 '<path d="M4 30 H36 L32 38 H8 Z"/><path d="M64 30 H96 L92 38 H68 Z"/><path d="M34 74 H66 L62 82 H38 Z"/>'
                 '<rect x="14" y="22" width="10" height="8"/><rect x="76" y="22" width="10" height="8"/><rect x="45" y="66" width="10" height="8"/>',
    "sonar_fondo": _olas(14, 5) + f'<path d="M4 86 Q30 76 50 84 Q74 92 96 80" {S} stroke-width="6"/>'
                   + "".join(f'<circle cx="{x}" cy="{y}" r="6"/>' for x, y in ((20, 80), (50, 84), (80, 84)))
                   + f'<path d="M36 66 Q50 52 64 66 M24 56 Q50 30 76 56" {S} stroke-width="5"/>',
    "hipersonico": '<path d="M22 44 H76 L96 50 L76 56 H22 Z"/><path d="M22 44 L12 34 V66 L22 56 Z"/>'
                   f'<path d="M2 32 H18 M2 50 H10 M2 68 H18" {S} stroke-width="4"/>',
    "cupula": f'<path d="M6 70 Q50 -4 94 70" {S} stroke-width="7"/>'
              '<path d="M14 72 H86 L80 84 H20 Z"/><rect x="40" y="62" width="16" height="10"/>',
    "ala_drones": CAZA + ' transform="translate(10 8) scale(0.8)"/>'
                  + "".join(f'<path d="M{x} {y} l7 -10 l7 10 Z"/>' for x, y in ((4, 18), (78, 18), (4, 94), (78, 94))),
    "iceberg": '<path d="M28 50 L42 18 L56 30 L68 14 L80 50 Z"/><path d="M14 52 H92" stroke="currentColor" stroke-width="5"/>'
               '<path d="M24 56 L80 56 L70 88 L38 92 Z" opacity="0.45"/>',
    "estrecho": '<path d="M2 2 H40 Q30 30 40 50 Q48 70 34 98 H2 Z"/><path d="M98 2 H62 Q72 34 62 52 Q54 72 68 98 H98 Z"/>'
                '<path d="M50 8 V92" stroke="currentColor" stroke-width="4" stroke-dasharray="6 6"/>',
    "mar_cerrado": '<path d="M2 2 H98 V98 H2 Z M50 22 C78 22 86 40 80 56 C74 74 56 80 40 76 C22 72 14 56 20 40 C26 26 36 22 50 22 Z" '
                   'fill-rule="evenodd"/>',
    "olas_altas": f'<path d="M4 60 Q20 30 36 52 Q48 22 66 48 Q80 28 96 52" {S} stroke-width="8"/>' + _olas(76, 6) + _olas(90, 6),
    "deshielo": '<path d="M6 30 L24 22 L36 32 L22 42 Z"/><path d="M60 14 L80 10 L92 24 L74 30 Z"/><path d="M8 72 L28 64 L40 76 L20 84 Z"/>'
                '<path d="M66 70 L86 66 L94 82 L74 88 Z"/>' + _arrow(10, 54, 92, 46, 7, 16),
    "huracan": f'<path d="M50 50 C70 40 70 16 48 10 M50 50 C30 60 30 84 52 90 M50 50 C60 70 84 70 90 48 M50 50 C40 30 16 30 10 52" '
               f'{S} stroke-width="8"/><circle cx="50" cy="50" r="8"/>',
    "bandera_blanca": f'<path d="M24 8 V94" {S} stroke-width="7"/><path d="M28 12 H84 V48 H28 Z" fill="none" stroke="currentColor" stroke-width="7"/>',
    "audaz": _arrow(10, 80, 86, 14, 12, 26),
    "veneno": '<path d="M50 6 C60 30 78 46 78 64 A28 28 0 0 1 22 64 C22 46 40 30 50 6 Z"/>'
              f'<path d="M38 60 L62 80 M62 60 L38 80" stroke="{F}" stroke-width="6" stroke-linecap="round"/>',
    "atajo": f'<path d="M14 86 V14 H86" {S} stroke-width="6" stroke-dasharray="8 8"/>' + _arrow(14, 86, 86, 14, 9, 20),
    "monio": '<path d="M8 50 L44 30 V70 Z M92 50 L56 30 V70 Z"/><rect x="42" y="40" width="16" height="20" rx="4"/>',
    "linaje": f'<circle cx="50" cy="20" r="8" {S} stroke-width="5"/><path d="M50 28 V78 M38 40 H62" {S} stroke-width="7"/>'
              f'<path d="M28 62 Q32 80 50 80 Q68 80 72 62" {S} stroke-width="6"/>'
              f'<path d="M20 92 C6 80 4 56 10 34 M80 92 C94 80 96 56 90 34" {S} stroke-width="5"/>',
    # personales
    "caballo": '<path d="M28 92 H76 V82 H70 C70 62 76 50 74 34 C72 20 60 10 46 10 L42 2 L36 14 C28 20 20 32 18 46 '
               'L30 54 L42 46 C44 54 36 64 34 82 H28 Z"/><circle cx="46" cy="24" r="4" fill="var(--campo)"/>',
    "torre": '<path d="M24 92 H76 V80 H70 L66 40 H72 V12 H62 V22 H55 V12 H45 V22 H38 V12 H28 V40 H34 L30 80 H24 Z"/>',
    "anillos": f'<circle cx="36" cy="50" r="22" {S} stroke-width="9"/><circle cx="64" cy="50" r="22" {S} stroke-width="9"/>',
    "estrella": '<path d="M50 4 L61 37 L96 37 L68 58 L79 92 L50 71 L21 92 L32 58 L4 37 L39 37 Z"/>',
    "galones": f'<path d="M12 22 L50 44 L88 22 M12 46 L50 68 L88 46 M12 70 L50 92 L88 70" {S} stroke-width="10"/>',
    "reloj_arena": '<path d="M22 8 H78 L54 50 L78 92 H22 L46 50 Z"/>'
                   f'<path d="M36 82 H64 L50 64 Z" fill="{F}"/>',
    "llama": '<path d="M50 4 C64 26 80 40 76 64 C72 86 58 96 50 96 C42 96 24 86 24 64 C24 50 34 42 38 28 '
             'C44 42 46 48 52 52 C58 36 56 20 50 4 Z"/>',
    "microfono": '<rect x="36" y="6" width="28" height="50" rx="14"/>'
                 f'<path d="M22 44 Q22 72 50 72 Q78 72 78 44 M50 72 V90 M32 92 H68" {S} stroke-width="7"/>',
    "rayo": '<path d="M60 4 L18 56 H46 L36 96 L84 38 H56 Z"/>',
    "espada": '<path d="M50 4 L59 18 V64 H41 V18 Z"/><rect x="26" y="62" width="48" height="9" rx="3"/>'
              '<rect x="45" y="70" width="10" height="18"/><circle cx="50" cy="92" r="6"/>',
    "laurel": f'<path d="M46 92 C18 80 10 50 22 14 M54 92 C82 80 90 50 78 14" {S} stroke-width="6"/>'
              '<ellipse cx="14" cy="34" rx="6" ry="11" transform="rotate(-20 14 34)"/>'
              '<ellipse cx="16" cy="56" rx="6" ry="11" transform="rotate(-40 16 56)"/>'
              '<ellipse cx="28" cy="76" rx="6" ry="11" transform="rotate(-60 28 76)"/>'
              '<ellipse cx="86" cy="34" rx="6" ry="11" transform="rotate(20 86 34)"/>'
              '<ellipse cx="84" cy="56" rx="6" ry="11" transform="rotate(40 84 56)"/>'
              '<ellipse cx="72" cy="76" rx="6" ry="11" transform="rotate(60 72 76)"/>',
    "brazalete": '<rect x="10" y="30" width="80" height="40" rx="6"/>'
                 f'<rect x="10" y="44" width="80" height="12" fill="{F}"/>',
    "mascara": '<path d="M14 18 H86 V48 C86 74 68 92 50 92 C32 92 14 74 14 48 Z"/>'
               f'<path d="M26 42 Q34 34 42 42 Q34 48 26 42 Z M58 42 Q66 34 74 42 Q66 48 58 42 Z" fill="{F}"/>'
               f'<path d="M34 68 Q50 58 66 68" fill="none" stroke="{F}" stroke-width="6" stroke-linecap="round"/>',
    "cruz": '<path d="M36 8 H64 V36 H92 V64 H64 V92 H36 V64 H8 V36 H36 Z"/>',
    "pastilla": '<rect x="10" y="34" width="80" height="32" rx="16" transform="rotate(-40 50 50)"/>'
                f'<path d="M50 50 L36 34" stroke="{F}" stroke-width="5" transform="rotate(5 50 50)"/>',
    "nube": '<path d="M22 72 C8 72 6 52 20 48 C18 30 40 24 48 36 C54 22 78 24 80 42 C96 44 96 72 80 72 Z"/>'
            '<path d="M48 74 L38 92 H50 L44 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>',
    "baja": f'<path d="M14 30 L50 62 L86 30" {S} stroke-width="14"/><path d="M30 80 H70" {S} stroke-width="8"/>',
    "sube": f'<path d="M14 70 L50 38 L86 70" {S} stroke-width="14"/>'
            '<path d="M50 4 L55 16 L68 16 L58 24 L62 36 L50 29 L38 36 L42 24 L32 16 L45 16 Z"/>',
    "botella": '<path d="M42 6 H58 V26 C70 32 72 42 72 52 V92 H28 V52 C28 42 30 32 42 26 Z"/>'
               f'<rect x="34" y="56" width="32" height="20" fill="{F}"/>',
    "cambio": _arrow(10, 34, 90, 34, 8, 18) + _arrow(90, 66, 10, 66, 8, 18),
    "globo": f'<circle cx="50" cy="50" r="38" {S} stroke-width="7"/><ellipse cx="50" cy="50" rx="16" ry="38" {S} stroke-width="5"/>'
             f'<path d="M12 50 H88 M18 30 H82 M18 70 H82" {S} stroke-width="4"/>',
    "obus": '<path d="M38 92 V40 C38 24 44 12 50 4 C56 12 62 24 62 40 V92 Z"/>'
            f'<rect x="38" y="62" width="24" height="7" fill="{F}"/><rect x="34" y="86" width="32" height="8" rx="2"/>',
    "trigo": f'<path d="M50 96 V20" {S} stroke-width="5"/>'
             + "".join(f'<ellipse cx="{50 + s * 10}" cy="{y}" rx="6" ry="11" transform="rotate({s * 35} {50 + s * 10} {y})"/>'
                       for y in (28, 46, 64) for s in (-1, 1)) + '<ellipse cx="50" cy="14" rx="6" ry="11"/>',
    "engranaje": f'<circle cx="50" cy="50" r="31" {S} stroke-width="16" stroke-dasharray="10.2 9.3" stroke-linecap="butt"/>'
                 f'<circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="10" fill="{F}"/>',
    "mas": f'<path d="M50 14 V86 M14 50 H86" {S} stroke-width="16"/>',
}

# rasgo -> (columna, dibujo, terreno). Las columnas: trayectoria, especialidad, alto_mando, terreno, personal,
# personal_malo, personal_bueno
ICONOS: dict[str, tuple[str, str, str | None]] = {
    "organizer": ("trayectoria", "planilla", None), "panzer_leader": ("trayectoria", "tanque", None),
    "cavalry_leader": ("trayectoria", "dron", None), "trait_engineer": ("trayectoria", "puente", None),
    "infantry_leader": ("trayectoria", "casco", None), "naval_invader": ("trayectoria", "lancha", None),
    "commando": ("trayectoria", "daga", None),
    "panzer_expert": ("especialidad", "ruptura", None), "combined_arms_expert": ("especialidad", "red", None),
    "cavalry_expert": ("especialidad", "prismaticos", None), "fortress_buster": ("especialidad", "torre_rota", None),
    "scavenger": ("especialidad", "llave", None), "infantry_expert": ("especialidad", "bolsas", None),
    "ambusher": ("especialidad", "mira", None), "invader_ii": ("especialidad", "anfibio", None),
    "naval_liason": ("especialidad", "ancla", None), "skirmisher": ("especialidad", "zigzag", None),
    "paratrooper": ("especialidad", "paracaidas", None), "camouflage_expert": ("especialidad", "ojo_tachado", None),
    "expert_improviser": ("especialidad", "bidon", None), "guerilla_fighter": ("especialidad", "fusil", None),
    "jaeger": ("especialidad", "abeto", None),
    "logistics_wizard": ("alto_mando", "camion", None), "fast_planner": ("alto_mando", "reloj", None),
    "thorough_planner": ("alto_mando", "plano", None), "unyielding_defender": ("alto_mando", "escudo", None),
    "aggressive_assaulter": ("alto_mando", "chevrones", None), "offensive_doctrine": ("alto_mando", "flanco", None),
    "defensive_doctrine": ("alto_mando", "lineas", None), "organisational_leader": ("alto_mando", "organigrama", None),
    "inspirational_leader": ("alto_mando", "bandera", None), "expert_delegator": ("alto_mando", "delegar", None),
    "skilled_staffer": ("alto_mando", "columnas", None),
    "desert_fox": ("terreno", "dunas", "desert"), "swamp_fox": ("terreno", "juncos", "marsh"),
    "hill_fighter": ("terreno", "colinas", "hills"), "trait_mountaineer": ("terreno", "picos", "mountain"),
    "urban_assault_specialist": ("terreno", "ciudad", "urban"), "ranger": ("terreno", "bosque", "forest"),
    "jungle_rat": ("terreno", "palmera", "jungle"), "winter_specialist": ("terreno", "copo", "cold"),
    "winter_expert": ("terreno", "termometro", "cold"), "adaptable": ("terreno", "rosa", "all"),
    "mn_guerra_electronica": ("especialidad", "interferencia", None), "mn_red_de_sensores": ("especialidad", "sensores", None),
    "mn_enjambre_ataque": ("especialidad", "enjambre", None), "mn_escolta_drones": ("especialidad", "escolta", None),
    "mn_barreras": ("especialidad", "alambrado", None), "mn_exoesqueleto": ("especialidad", "exo", None),
    "mn_logistica_autonoma": ("alto_mando", "dron_carga", None), "mn_mando_ia": ("alto_mando", "chip", None),
    "mn_mando_mision": ("alto_mando", "mision", None), "mn_calor_extremo": ("terreno", "calor", "desert"),
    "mn_costas_anegadas": ("terreno", "anegado", "marsh"), "mn_megaciudad": ("terreno", "megaciudad", "urban"),
    # personales (no están en el árbol: salen en la lista de rasgos del costado)
    "brilliant_strategist": ("personal", "caballo", None), "inflexible_strategist": ("personal", "torre", None),
    "politically_connected": ("personal", "anillos", None), "war_hero": ("personal_bueno", "estrella", None),
    "career_officer": ("personal", "galones", None), "trait_cautious": ("personal", "reloj_arena", None),
    "trait_reckless": ("personal", "llama", None), "media_personality": ("personal", "microfono", None),
    "harsh_leader": ("personal", "rayo", None), "brave": ("personal", "espada", None),
    "old_guard": ("personal", "laurel", None), "infantry_officer": ("personal", "casco", None),
    "cavalry_officer": ("personal", "dron", None), "armor_officer": ("personal", "tanque", None),
    "engineer_officer": ("personal", "puente", None), "officer_engineer": ("personal", "engranaje", None),
    "irregulars_officer": ("personal", "fusil", None), "militias_officer": ("personal", "brazalete", None),
    "hidden_sympathies": ("personal", "mascara", None), "wounded": ("personal_malo", "cruz", None),
    "sick": ("personal_malo", "pastilla", None), "disgruntled": ("personal_malo", "nube", None),
    "demoted": ("personal_malo", "baja", None), "recently_promoted": ("personal_bueno", "sube", None),
    "substance_abuser": ("personal_malo", "botella", None), "substance_addict": ("personal_malo", "botella", None),
    "reassigned": ("personal", "cambio", None), "expeditionary_leader_trait": ("personal", "globo", None),
    "bearer_of_artillery": ("personal", "obus", None), "peasant_sympathiser": ("personal", "trigo", None),
    "add_new": ("personal", "mas", None),
    # marina: trayectoria y especialidades
    "seawolf": ("trayectoria", "submarino", None), "blockade_runner": ("trayectoria", "rompebloqueos", None),
    "superior_tactician": ("trayectoria", "formacion", None), "spotter": ("trayectoria", "radar", None),
    "ironside": ("trayectoria", "acorazado", None), "fly_swatter": ("trayectoria", "antiaereo", None),
    "air_controller": ("trayectoria", "portaaviones", None),
    "silent_hunter": ("especialidad", "sub_ondas", None), "lone_wolf": ("especialidad", "lobo", None),
    "torpedo_expert": ("especialidad", "torpedo", None), "smoke_screen_expert": ("especialidad", "humo", None),
    "concealment_expert": ("especialidad", "furtivo", None), "safety_first": ("especialidad", "retirada", None),
    "crisis_magician": ("especialidad", "timon", None), "fleet_protector": ("especialidad", "escudo_nave", None),
    "search_pattern_expert": ("especialidad", "barrido", None), "hunter_killer": ("especialidad", "cazasub", None),
    "mine_layer": ("especialidad", "mina", None), "mine_sweeper": ("especialidad", "barreminas", None),
    "mine_craft": ("especialidad", "minas", None), "big_guns_expert": ("especialidad", "torreta", None),
    "loading_drill_master": ("especialidad", "cadencia", None), "marksman": ("especialidad", "precision", None),
    "ground_pounder": ("especialidad", "costa", None), "cruiser_captain": ("especialidad", "crucero", None),
    "destroyer_leader": ("especialidad", "destructor", None), "lancer": ("especialidad", "ataque_escolta", None),
    "flight_deck_manager": ("especialidad", "cubierta", None), "fighter_director": ("especialidad", "caza", None),
    "dive_bomber": ("especialidad", "picada", None), "torpedo_bomber": ("especialidad", "rasante", None),
    "mn_drones_submarinos": ("especialidad", "dron_sub", None), "mn_manada": ("especialidad", "manada", None),
    "mn_corso_drones": ("especialidad", "lancha_dron", None), "mn_red_naval": ("especialidad", "red_naval", None),
    "mn_ge_naval": ("especialidad", "interferencia", None), "mn_sonar_fijo": ("especialidad", "sonar_fondo", None),
    "mn_misil_hipersonico": ("especialidad", "hipersonico", None), "mn_escudo_antimisil": ("especialidad", "cupula", None),
    "mn_ala_drones": ("especialidad", "ala_drones", None),
    "arctic_water_expert": ("terreno", "iceberg", "arctic"), "inshore_fighter": ("terreno", "estrecho", "inshore"),
    "green_water_expert": ("terreno", "mar_cerrado", "green"), "blue_water_expert": ("terreno", "olas_altas", "blue"),
    "mn_rutas_deshielo": ("terreno", "deshielo", "arctic"), "mn_mares_tormenta": ("terreno", "huracan", "blue"),
    # personales de la marina
    "craven": ("personal_malo", "bandera_blanca", None), "bold": ("personal", "audaz", None),
    "caustic_personality": ("personal", "veneno", None), "chief_engineer": ("personal", "engranaje", None),
    "aviation_enthusiast": ("personal", "caza", None), "cuts_corners": ("personal", "atajo", None),
    "gentlemanly": ("personal", "monio", None), "gunnery_expert": ("personal", "obus", None),
    "battleship_adherent": ("personal", "acorazado", None), "naval_lineage": ("personal", "linaje", None),
    "submarine_officer": ("personal", "submarino", None), "destroyer_officer": ("personal", "destructor", None),
    "cruiser_officer": ("personal", "crucero", None), "heavy_ship_officer": ("personal", "acorazado", None),
    "carrier_officer": ("personal", "portaaviones", None),
}

# rasgo -> nombre del archivo del juego (gfx/interface/traits/<nombre>.dds), cuando no es trait_<id>
# (sacado de interface/unitleaderwindow.gfx, nsb_traits.gfx, bba_traits.gfx y aat_traits.gfx del juego 1.20.1)
TEXTURA = {
    "trait_mountaineer": "trait_mountaineer", "trait_engineer": "trait_engineer", "paratrooper": "trait_paratroopers",
    "expert_improviser": "trait_improvisation_expert", "invader_ii": "trait_amphibious",
    "trait_cautious": "personal/trait_cautious", "trait_reckless": "personal/trait_reckless",
}
MTG = {"fleet_protector": "screening_master", "arctic_water_expert": "arctic_waters_expert"}
for _t in ("fleet_protector silent_hunter lancer torpedo_expert loading_drill_master destroyer_leader hunter_killer "
           "cruiser_captain lone_wolf smoke_screen_expert concealment_expert mine_layer mine_sweeper mine_craft "
           "flight_deck_manager fighter_director dive_bomber torpedo_bomber search_pattern_expert big_guns_expert "
           "safety_first ground_pounder marksman crisis_magician arctic_water_expert inshore_fighter blue_water_expert "
           "green_water_expert").split():
    TEXTURA[_t] = f"trait_admiral_{MTG.get(_t, _t)}"
PERSONALES_EN_CARPETA = {
    "craven", "bold", "caustic_personality", "chief_engineer", "aviation_enthusiast", "cuts_corners", "gentlemanly",
    "gunnery_expert", "battleship_adherent", "naval_lineage", "submarine_officer", "destroyer_officer",
    "cruiser_officer", "heavy_ship_officer", "carrier_officer",
    "old_guard", "wounded", "sick", "disgruntled", "demoted", "recently_promoted", "substance_abuser", "substance_addict",
    "brilliant_strategist", "inflexible_strategist", "politically_connected", "infantry_officer", "cavalry_officer",
    "armor_officer", "engineer_officer", "war_hero", "career_officer", "media_personality", "harsh_leader", "brave",
    "reassigned",
}
for _t in PERSONALES_EN_CARPETA:
    TEXTURA.setdefault(_t, f"personal/trait_{_t}")

# las piezas del panel (gfx/interface/trait_window/<pieza>.png del juego)
PANEL = ["trait_tree_bg.png", "admiral_trait_tree_bg.png", "trait_disabled.png", "trait_pickable.png", "trait_picked.png",
         "trait_adviser_disabled.png", "trait_adviser_pickable.png", "trait_adviser_picked.png", "trait_new.png",
         "trait_separator.png"]

COLUMNA = {"trayectoria": COBRE, "especialidad": ACERO, "alto_mando": ROJO, "terreno": None,
           "personal": PIZARRA, "personal_malo": ROJO, "personal_bueno": ORO}

W, H = 92, 132   # 4 veces 23x33


def _grad(i: str, c: tuple[str, str, str], vertical=True) -> str:
    x2, y2 = ("0", "1") if vertical else ("1", "0")
    return (f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{c[0]}"/>'
            f'<stop offset="0.55" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></linearGradient>')


def _dibujo(nombre: str, x: float, y: float, lado: float) -> str:
    """El dibujo en marfil con un contorno oscuro (para que se lea a 23 píxeles)."""
    k = lado / 100
    return (f'<defs><filter id="o" x="-20%" y="-20%" width="140%" height="140%">'
            f'<feMorphology in="SourceAlpha" operator="dilate" radius="{1.6 / k:.1f}" result="d"/>'
            f'<feFlood flood-color="{SOMBRA}" flood-opacity="0.9"/><feComposite in2="d" operator="in" result="s"/>'
            f'<feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
            f'<g filter="url(#o)" transform="translate({x} {y}) scale({k})" color="{MARFIL}" fill="{MARFIL}">'
            f'{DIBUJOS[nombre]}</g>')


def icono(tid: str) -> str:
    col, dib, ter = ICONOS[tid]
    if col.startswith("personal"):
        metal = COLUMNA[col]
        forma = "M8 6 H84 V58 C84 94 62 114 46 126 C30 114 8 94 8 58 Z"
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>'
                f'{_grad("m", metal)}<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{CAMPO_A}"/>'
                f'<stop offset="1" stop-color="{CAMPO_B}"/></linearGradient></defs>'
                f'<path d="{forma}" fill="url(#c)" stroke="url(#m)" stroke-width="7"/>'
                f'<path d="M15 13 H77 V56" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="3"/>'
                f'{_dibujo(dib, 16, 24, 60)}</svg>')
    metal = COLUMNA[col] or (TERRENO[ter], TERRENO[ter], "#26302a")
    banda = metal[1]
    forma = "M12 4 H80 L88 12 V110 L46 128 L4 110 V12 Z"
    marca = {
        "trayectoria": '<rect x="28" y="13" width="36" height="7" rx="2" fill="#1a0e06"/>',
        "especialidad": '<rect x="24" y="10" width="44" height="5" rx="2" fill="#081a1e"/>'
                        '<rect x="24" y="19" width="44" height="5" rx="2" fill="#081a1e"/>',
        "alto_mando": f'<path d="M46 6 L49.5 13 L57 13.5 L51 18.5 L53 26 L46 22 L39 26 L41 18.5 L35 13.5 L42.5 13 Z" fill="{ORO[0]}"/>',
        "terreno": '<path d="M22 17 q6 -6 12 0 t12 0 t12 0 t12 0" fill="none" stroke="#10160f" stroke-width="4" '
                   'stroke-linecap="round"/>',
    }[col]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>'
            f'{_grad("m", metal)}<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{CAMPO_A}"/>'
            f'<stop offset="1" stop-color="{CAMPO_B}"/></linearGradient><clipPath id="k"><path d="{forma}"/></clipPath></defs>'
            f'<path d="{forma}" fill="url(#c)"/>'
            f'<g clip-path="url(#k)"><rect x="0" y="0" width="{W}" height="30" fill="{banda}"/>'
            f'<rect x="0" y="28" width="{W}" height="3" fill="#000" opacity="0.45"/></g>{marca}'
            f'<path d="{forma}" fill="none" stroke="url(#m)" stroke-width="6"/>'
            f'{_dibujo(dib, 14, 38, 64)}</svg>')


# --- el panel ------------------------------------------------------------------------------------------------
# 2026-12-18 (captura de "Funciones de los cuerpos de oficiales": "¿acá no hay íconos?"): en esa pestaña el juego pone
# los íconos de los roles de consejero, que son siluetas NEGRAS; sobre el hueco oscuro de los rasgos no se veían.
# Las placas de consejero llevan el hueco claro (acero, y cobre claro la elegida).
HUECO_CLARO = {"disabled": ("#8c969d", "#6c757c"), "pickable": ("#c3ccd1", "#97a3aa"), "picked": ("#f0cfa3", "#c99a66")}


def _placa(estado: str, w=656, h=136) -> str:
    """Placa de un rasgo (164x34 en el juego): hueco para la insignia a la izquierda y el nombre a la derecha."""
    if estado == "disabled":
        cuerpo, borde, hueco, extra = ("#1b2026", "#12161a"), "#2d353d", "#101418", ""
    elif estado == "pickable":
        cuerpo, borde, hueco = ("#1f2a31", "#141b20"), "#5fb6c8", "#0f1519"
        extra = (f'<path d="M{w - 52} 44 L{w - 24} 68 L{w - 52} 92 Z" fill="#5fb6c8"/>'
                 f'<rect x="150" y="{h - 14}" width="{w - 230}" height="4" fill="#5fb6c8" opacity="0.5"/>')
    else:
        cuerpo, borde, hueco = ("#7a4a22", "#3e220c"), "#f0b070", "#2a170a"
        extra = (f'<rect x="150" y="10" width="{w - 180}" height="5" fill="#ffd9a8" opacity="0.35"/>'
                 f'<path d="M{w - 58} 50 L{w - 36} 68 L{w - 58} 86" fill="none" stroke="#ffd9a8" stroke-width="7"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>'
            f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{cuerpo[0]}"/>'
            f'<stop offset="1" stop-color="{cuerpo[1]}"/></linearGradient></defs>'
            f'<path d="M80 8 H{w - 14} L{w - 4} 18 V{h - 18} L{w - 14} {h - 8} H80 Z" fill="url(#g)" stroke="{borde}" stroke-width="5"/>'
            f'<path d="M24 0 H120 L140 20 V{h - 20} L120 {h} H24 L4 {h - 20} V20 Z" fill="{hueco}" stroke="{borde}" stroke-width="6"/>'
            f'{extra}</svg>')


# 2026-12-25 (captura: "esos íconos no están bien"): en la placa de consejero el juego pone el ícono con el centro a 17 px
# del borde y a 27 de arriba, y el nombre desde los 48 px (la placa se ve de 242x50). El hueco de los rasgos (51 px de
# ancho) dejaba el ícono en un rincón y el nombre montado en el borde: esta placa lleva una lengüeta angosta, a la medida.
def _placa_consejero(estado: str, w=656, h=136) -> str:
    cuerpo, borde, canto = {"disabled": (("#20262c", "#151a1f"), "#39434c", "#59646d"),
                            "pickable": (("#24323a", "#172026"), "#5fb6c8", "#5fb6c8"),
                            "picked": (("#7a4a22", "#3e220c"), "#f0b070", "#ffd9a8")}[estado]
    a, b = HUECO_CLARO[estado]
    y0, y1, x1 = 8, h - 2, 93                                       # la lengüeta va de 2 a 93: el centro del ícono cae en 46, 73
    flecha = {"disabled": "", "pickable": f'<path d="M{w - 40} 50 L{w - 20} 71 L{w - 40} 92 Z" fill="#5fb6c8"/>',
              "picked": f'<path d="M{w - 46} 52 L{w - 26} 71 L{w - 46} 90" fill="none" stroke="#ffd9a8" stroke-width="7"/>'}[estado]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>'
            f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{cuerpo[0]}"/><stop offset="1" stop-color="{cuerpo[1]}"/></linearGradient>'
            f'<linearGradient id="hc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
            f'<clipPath id="k"><path d="M16 {y0} H{w - 14} L{w - 3} {y0 + 11} V{y1 - 11} L{w - 14} {y1} H16 L3 {y1 - 13} V{y0 + 13} Z"/></clipPath></defs>'
            f'<g clip-path="url(#k)"><rect x="0" y="0" width="{w}" height="{h}" fill="url(#g)"/>'
            f'<rect x="{x1}" y="{y0}" width="{w}" height="9" fill="#fff" opacity="0.05"/>'
            f'<rect x="0" y="0" width="{x1}" height="{h}" fill="url(#hc)"/><rect x="0" y="{y0}" width="{x1}" height="9" fill="#fff" opacity="0.28"/>'
            f'<rect x="{x1}" y="0" width="5" height="{h}" fill="{canto}"/><rect x="{x1 + 5}" y="0" width="9" height="{h}" fill="#000" opacity="0.35"/></g>'
            f'<path d="M16 {y0} H{w - 14} L{w - 3} {y0 + 11} V{y1 - 11} L{w - 14} {y1} H16 L3 {y1 - 13} V{y0 + 13} Z" fill="none" stroke="{borde}" stroke-width="5"/>'
            f'{flecha}</svg>')


def _curvas(w: int, h: int, x0: int, semilla: int = 7) -> str:
    """Curvas de nivel suaves (un mapa topográfico apenas visible)."""
    import math
    import random
    rnd = random.Random(semilla)
    out = []
    centros = [(rnd.uniform(x0, w), rnd.uniform(0, h), rnd.uniform(0.6, 1.4)) for _ in range(5)]
    for cx, cy, esc in centros:
        fase = [rnd.uniform(0, 6.28) for _ in range(3)]
        for r in range(40, 520, 34):
            pts = []
            for k in range(73):
                a = k / 72 * 2 * math.pi
                rr = r * esc * (1 + 0.16 * math.sin(3 * a + fase[0]) + 0.08 * math.sin(5 * a + fase[1])
                                + 0.05 * math.sin(7 * a + fase[2]))
                pts.append(f"{cx + rr * math.cos(a):.0f},{cy + rr * 0.72 * math.sin(a):.0f}")
            out.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="#6f8fa3" stroke-opacity="0.07" '
                       f'stroke-width="1.4"/>')
    return "".join(out)


def fondo(almirante: bool = False) -> str:
    w, h = 1340, 778
    lx = 286
    reja = "".join(f'<path d="M{x} 0 V{h}" stroke="#7fa0b4" stroke-opacity="0.035"/>' for x in range(lx, w, 40))
    reja += "".join(f'<path d="M{lx} {y} H{w}" stroke="#7fa0b4" stroke-opacity="0.035"/>' for y in range(0, h, 40))
    divisor = "" if almirante else (f'<path d="M930 98 V{h - 18}" stroke="#c07a3e" stroke-opacity="0.35" stroke-width="2"/>'
                                    f'<path d="M926 98 H934" stroke="#c07a3e" stroke-width="2"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>'
            f'<radialGradient id="r" cx="0.62" cy="0.45" r="0.75"><stop offset="0" stop-color="#1a232b"/>'
            f'<stop offset="1" stop-color="#0a0e12"/></radialGradient>'
            f'<linearGradient id="l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b4bcc2"/>'
            f'<stop offset="1" stop-color="#9ba4ab"/></linearGradient>'
            f'<linearGradient id="cu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c07a3e" stop-opacity="0"/>'
            f'<stop offset="0.15" stop-color="#d89058"/><stop offset="0.85" stop-color="#d89058"/>'
            f'<stop offset="1" stop-color="#c07a3e" stop-opacity="0"/></linearGradient></defs>'
            f'<rect width="{w}" height="{h}" fill="url(#r)"/>{_curvas(w, h, lx)}{reja}'
            # la carpeta del costado: papel acero, como el de los demás menús (2026-12-25), porque el juego escribe ahí en negro
            f'<rect x="8" y="52" width="{lx - 12}" height="{h - 60}" fill="url(#l)" stroke="#11161a" stroke-width="2"/>'
            f'<path d="M{lx - 4} 52 V{h - 8}" stroke="#c07a3e" stroke-width="3"/>'
            f'<rect x="8" y="52" width="{lx - 12}" height="112" fill="#8b959c"/><rect x="8" y="52" width="{lx - 12}" height="3" fill="#fff" opacity="0.25"/>'
            f'<path d="M8 164 H{lx - 4}" stroke="#8a4f22" stroke-width="2"/>'
            + "".join(f'<path d="M22 {y} H{lx - 20}" stroke="#2a2418" stroke-opacity="0.07"/>' for y in range(196, h - 110, 26))
            + f'<rect x="8" y="{h - 104}" width="{lx - 12}" height="96" fill="#14191d"/>'
            f'<path d="M8 {h - 104} H{lx - 4}" stroke="#c07a3e" stroke-width="2" stroke-opacity="0.8"/>'
            # la franja de los títulos de las columnas
            f'<rect x="{lx + 2}" y="58" width="{w - lx - 10}" height="38" fill="#0b0f13" fill-opacity="0.75"/>'
            f'<rect x="{lx + 2}" y="96" width="{w - lx - 10}" height="2" fill="url(#cu)"/>{divisor}'
            f'<path d="M{lx + 2} {h - 10} H{w - 8}" stroke="#c07a3e" stroke-opacity="0.25" stroke-width="2"/></svg>')


def nuevo() -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            f'<path d="M12 4 H80 L88 12 V110 L46 128 L4 110 V12 Z" fill="#0e1216" fill-opacity="0.7" stroke="#5fb6c8" '
            f'stroke-width="5" stroke-dasharray="12 8"/>{_dibujo("mas", 22, 40, 48)}</svg>')


def separador() -> str:
    w, h = 960, 80
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>'
            f'<linearGradient id="cu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d89058"/>'
            f'<stop offset="1" stop-color="#d89058" stop-opacity="0"/></linearGradient></defs>'
            f'<rect x="0" y="6" width="{w}" height="{h - 12}" fill="#7c776a" fill-opacity="0.3"/>'      # va sobre el papel, con letra negra
            f'<rect x="0" y="{h - 10}" width="{w}" height="5" fill="url(#cu)"/>'
            f'<rect x="0" y="6" width="10" height="{h - 12}" fill="#d89058"/></svg>')


def archivo_icono(tid: str) -> Path:
    if tid.startswith("mn_"):
        return NUEVOS / f"{tid}.png"
    return SALIDA / "traits" / f"{TEXTURA.get(tid, 'trait_' + tid)}.png"


def trabajos() -> list[dict]:
    t = []
    for tid in ICONOS:
        t.append({"svg": icono(tid), "out": str(archivo_icono(tid)), "w": W, "h": H})
    ven = SALIDA / "trait_window"
    t.append({"svg": fondo(), "out": str(ven / "trait_tree_bg.png"), "w": 1340, "h": 778})
    t.append({"svg": fondo(True), "out": str(ven / "admiral_trait_tree_bg.png"), "w": 1340, "h": 778})
    for estado in ("disabled", "pickable", "picked"):
        t.append({"svg": _placa(estado), "out": str(ven / f"trait_{estado}.png"), "w": 656, "h": 136})
        t.append({"svg": _placa_consejero(estado), "out": str(ven / f"trait_adviser_{estado}.png"), "w": 656, "h": 136})
    t.append({"svg": nuevo(), "out": str(ven / "trait_new.png"), "w": W, "h": H})
    t.append({"svg": separador(), "out": str(ven / "trait_separator.png"), "w": 960, "h": 80})
    return t


def rasterizar(lista: list[dict]) -> None:
    for item in lista:
        Path(item["out"]).parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as fh:
        json.dump(lista, fh)
    subprocess.run(["node", str(REPO / "tools" / "arte" / "svg_png.js"), fh.name], check=True)
    Path(fh.name).unlink()


def maqueta(destino: Path, marina: bool = False) -> None:
    """El panel armado como lo pondría el juego (posiciones de interface/armytraittreewindow.gui y de
    navytraittreewindow.gui), para mirarlo."""
    import yaml
    spec = yaml.safe_load((REPO / "spec" / "63_rasgos_mando.yaml").read_text(encoding="utf-8"))
    nombres = {r["id"]: r["nombre"]["spanish"] for r in spec["rasgos"] + spec.get("rasgos_marina", [])}
    clave = "arbol_marina" if marina else "arbol"
    cols = spec["columnas"]
    ven = SALIDA / "trait_window"
    import base64

    def uri(p: Path) -> str:
        return "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()

    def ico(tid):
        return uri(archivo_icono(tid))
    # el árbol del spec (columnas del juego: 3 en el árbol, 2 en el de terreno), con algunos ya elegidos
    X = {0: 298, 1: 508, 2: 718}
    XT = {0: 943, 1: 1153}
    elegidos = {"seawolf": "picked", "mn_manada": "picked", "lone_wolf": "disabled", "silent_hunter": "pickable",
                "spotter": "picked", "search_pattern_expert": "pickable", "hunter_killer": "pickable",
                "mine_layer": "pickable", "mine_sweeper": "pickable", "arctic_water_expert": "picked",
                "mn_rutas_deshielo": "pickable"} if marina else {"organizer": "picked", "mn_guerra_electronica": "picked", "mn_red_de_sensores": "pickable",
                "cavalry_leader": "picked", "cavalry_expert": "pickable", "mn_enjambre_ataque": "pickable",
                "winter_specialist": "picked", "winter_expert": "pickable", "logistics_wizard": "pickable"}
    arbol = [(X[v[1]], v[0], tid) for tid, v in spec[clave].items()]
    arbol += [(XT[v[1]], v[0], tid) for tid, v in spec[f"{clave}_terreno"].items()]
    color = {"picked": "#fff1dc", "pickable": "#e8f4f6", "disabled": "#8d979f"}
    items = []
    for x, f, tid in arbol:
        est = elegidos.get(tid, "disabled")
        y = 113 + f * 55
        if y > 740:
            continue
        items.append(f'<div class="t" style="left:{x}px;top:{y}px"><img class="p" src="{uri(ven / f"trait_{est}.png")}">'
                     f'<img class="i" src="{ico(tid)}"><span style="color:{color[est]}">{nombres[tid]}</span></div>')
    # las líneas de padre a hijo y las flechas de las bifurcaciones (las dibuja el juego; acá, para mirar)
    lugar = {tid: (x, 113 + f * 55) for x, f, tid in arbol}
    lineas = []
    for tid, v in list(spec[clave].items()) + list(spec[f"{clave}_terreno"].items()):
        padre = v[2] if len(v) > 2 else None
        if padre and padre in lugar and tid in lugar:
            (px, py), (cx, cy) = lugar[padre], lugar[tid]
            gx = cx - 16
            if max(py, cy) > 740:
                continue
            lineas.append(f'<path d="M{px + 164} {py + 17} H{gx} V{cy + 17} H{cx}" fill="none" stroke="#7f9fb4" '
                          f'stroke-width="2" stroke-opacity="0.8"/>')
        for otro in (v[3] if len(v) > 3 else []):
            if tid < otro and tid in lugar and otro in lugar:
                (ax, ay), (bx, by) = lugar[tid], lugar[otro]
                if max(ay, by) > 740:
                    continue
                my = (ay + by) / 2 + 17
                lineas.append(f'<g transform="translate({ax + 82} {my})"><circle r="8" fill="#0b0f13" stroke="#e07a6e" '
                              f'stroke-width="1.5"/><path d="M-3 -1 L0 -5 L3 -1 M-3 1 L0 5 L3 1" fill="none" '
                              f'stroke="#e07a6e" stroke-width="1.6"/></g>')
    svg_lineas = ('<svg style="position:absolute;left:0;top:0" width="1340" height="778">'
                  + "".join(x for x in lineas if x.startswith("<path")) + "</svg>")
    svg_excl = ('<svg style="position:absolute;left:0;top:0" width="1340" height="778">'
                + "".join(x for x in lineas if x.startswith("<g")) + "</svg>")
    lista = ([("arctic_water_expert", "", "Velocidad naval +5%"), ("naval_lineage", "Linaje naval", "Ataque +1"),
              ("caustic_personality", "Carácter cáustico", "Coordinación -1")] if marina else
             [("winter_specialist", "", "Desgaste invernal: -40%"), ("brilliant_strategist", "Estratega brillante",
              "Planificación +1"), ("war_hero", "Héroe de guerra", "Moral +5%")])
    izq = "".join(f'<div class="li"><img src="{ico(t)}"><b>{nombres.get(t, n)}</b><br><small>{d}</small></div>'
                  for t, n, d in lista)
    cabeceras = (f'<div class="h" style="left:560px">{cols["ASSIGNABLE_ADMIRAL_TRAITS"]["spanish"]}</div>' if marina else
                 f'<div class="h" style="left:540px">{cols["assignable_traits"]["spanish"]}</div>'
                 f'<div class="h" style="left:745px">{cols["field_marshal_traits"]["spanish"]}</div>')
    html = f"""<html><head><meta charset="utf-8"><style>
    body{{margin:0;background:#000;font-family:'DejaVu Sans',sans-serif}}
    .w{{position:relative;width:1340px;height:778px;background:url({uri(ven / 'trait_tree_bg.png')})}}
    .t{{position:absolute;width:164px;height:34px}} .t .p{{position:absolute;left:0;top:0;width:164px;height:34px}}
    .t .i{{position:absolute;left:10px;top:0px;width:23px;height:33px}}
    .t span{{position:absolute;left:42px;top:9px;font-size:12px;font-weight:bold;white-space:nowrap}}
    .h{{position:absolute;top:70px;color:#e8c9a0;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase}}
    .tt{{position:absolute;left:35px;top:10px;color:#e9dfc9;font-size:26px;letter-spacing:4px}}
    .li{{position:relative;margin:6px 0 10px 20px;color:#e9dfc9;font-size:12px;padding-left:34px;min-height:36px}}
    .li img{{position:absolute;left:0;top:0;width:23px;height:33px}} .li small{{color:#9fb0bb}}
    .sep{{position:absolute;left:20px;width:240px;height:20px;background:url({uri(ven / 'trait_separator.png')});background-size:100% 100%;
          color:#f0d8b8;font-size:14px;font-weight:bold;padding:1px 0 0 14px;box-sizing:border-box}}
    .nm{{position:absolute;left:125px;top:69px;color:#e9dfc9;font-size:15px;font-weight:bold}}
    .nm small{{display:block;color:#9fb0bb;font-size:12px;font-weight:normal;margin-top:3px}}
    .ret{{position:absolute;left:11px;top:65px;width:62px;height:88px;background:#3a444c;border:2px solid #c07a3e}}
    </style></head><body><div class="w">
    <div class="tt">{cols['LEADER_DETAILS_TITLE']['spanish'].upper()}</div>
    <div class="ret"></div><div class="nm">{"Almirante" if marina else "General"}<small>{"Ejemplo" if marina else "Sila Kuptana"}</small></div>
    <div class="sep" style="top:205px">Rasgos</div><div style="position:absolute;top:232px;left:0">{izq}</div>
    <div class="t" style="left:20px;top:395px"><img class="i" src="{uri(ven / 'trait_new.png')}" style="left:0">
    <span style="left:32px;color:#9fd0d8">{cols['PICK_TRAIT']['spanish']}</span></div>
    <div class="h" style="left:330px">{cols['basic_traits']['spanish']}</div>
    {cabeceras}
    <div class="h" style="left:1050px">{cols['terrain_traits']['spanish']}</div>
    {svg_lineas}{''.join(items)}{svg_excl}</div></body></html>"""
    tmp = destino.with_suffix(".html")
    tmp.write_text(html, encoding="utf-8")
    js = (f"const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();"
          f"const p=await b.newPage({{viewport:{{width:1340,height:778}},deviceScaleFactor:1}});"
          f"await p.goto('file://{tmp}');await p.screenshot({{path:'{destino}'}});await b.close();}})();")
    subprocess.run(["node", "-e", js], check=True, cwd=str(REPO))
    tmp.unlink()


def hoja(destino: Path) -> None:
    """Todos los íconos juntos, grandes, con su nombre (para revisar)."""
    from PIL import Image, ImageDraw, ImageFont
    ids = list(ICONOS)
    cols = 12
    cw, ch = 110, 170
    img = Image.new("RGB", (cols * cw, ((len(ids) + cols - 1) // cols) * ch), "#101418")
    d = ImageDraw.Draw(img)
    fuente = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 10)
    for n, tid in enumerate(ids):
        x, y = (n % cols) * cw, (n // cols) * ch
        ic = Image.open(archivo_icono(tid)).convert("RGBA")
        img.paste(ic, (x + 9, y + 6), ic)
        chico = ic.resize((23, 33), Image.LANCZOS)
        img.paste(chico, (x + 9 + 30, y + 140 - 2), chico)
        d.text((x + 4, y + 154), tid[:18], fill="#9fb0bb", font=fuente)
    img.save(destino)


def exportar() -> int:
    """Los PNG grandes -> DDS sin comprimir a la medida del juego (íconos) o cerca (panel)."""
    from PIL import Image
    import struct
    n = 0

    def dds(img, dest: Path) -> None:
        img = img.convert("RGBA")
        w, h = img.size
        flags = 0x1 | 0x2 | 0x4 | 0x1000 | 0x8
        cab = b"DDS " + struct.pack("<IIIIIII", 124, flags, h, w, w * 4, 0, 0) + b"\0" * 44
        cab += struct.pack("<IIIIIIII", 32, 0x41, 0, 32, 0x00FF0000, 0x0000FF00, 0x000000FF, 0xFF000000)
        cab += struct.pack("<IIIII", 0x1000, 0, 0, 0, 0)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(cab + img.tobytes("raw", "BGRA"))
    for png in sorted(SALIDA.glob("**/*.png")):
        rel = png.relative_to(SALIDA)
        if rel.parts[0] == "traits":
            medida = MEDIDA_DDS["icono"]
        else:
            medida = MEDIDA_DDS.get(png.name, MEDIDA_PLACA)
        dds(Image.open(png).resize(medida, Image.LANCZOS), (PIEL_DDS / rel).with_suffix(".dds"))
        n += 1
    for png in sorted(NUEVOS.glob("*.png")):
        dds(Image.open(png).resize(MEDIDA_DDS["icono"], Image.LANCZOS), NUEVOS_DDS / f"{png.stem}.dds")
        n += 1
    return n


if __name__ == "__main__":
    rasterizar(trabajos())
    print(f"{exportar()} DDS para el armado")
    print(f"{len(ICONOS)} íconos y {len(PANEL)} piezas del panel en {SALIDA}")
    if len(sys.argv) > 2 and sys.argv[1] == "maqueta":
        maqueta(Path(sys.argv[2]))
        maqueta(Path(sys.argv[2]).with_name("rasgos_maqueta_marina.png"), marina=True)
        hoja(Path(sys.argv[2]).with_name("rasgos_hoja.png"))
