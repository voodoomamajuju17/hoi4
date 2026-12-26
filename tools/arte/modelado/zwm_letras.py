"""Genera `zwm_letras.json`: palabras en árabe pasadas a triángulos con la Noto Sans Arabic que trae Blender (licencia OFL). Se corre solo para agregar palabras.
Blender no une las letras ni escribe de derecha a izquierda, así que acá cada palabra va con las formas ya unidas (inicial, media, final) y se da vuelta."""
import json
import os

import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
F = bpy.data.fonts.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles/fonts/NotoSansArabic-VariableFont_wdth,wght.woff2'))
# letra: (aislada, final, inicial, media); las que no unen hacia adelante no tienen inicial ni media
FORMAS = {"ا": "\ufe8d\ufe8e", "ب": "\ufe8f\ufe90\ufe91\ufe92", "ة": "\ufe93\ufe94", "ت": "\ufe95\ufe96\ufe97\ufe98", "ج": "\ufe9d\ufe9e\ufe9f\ufea0", "ح": "\ufea1\ufea2\ufea3\ufea4", "د": "\ufea9\ufeaa", "ذ": "\ufeab\ufeac", "ر": "\ufead\ufeae", "ز": "\ufeaf\ufeb0",
          "س": "\ufeb1\ufeb2\ufeb3\ufeb4", "ش": "\ufeb5\ufeb6\ufeb7\ufeb8", "ص": "\ufeb9\ufeba\ufebb\ufebc", "ع": "\ufec9\ufeca\ufecb\ufecc", "ف": "\ufed1\ufed2\ufed3\ufed4", "ق": "\ufed5\ufed6\ufed7\ufed8", "ك": "\ufed9\ufeda\ufedb\ufedc", "ل": "\ufedd\ufede\ufedf\ufee0",
          "م": "\ufee1\ufee2\ufee3\ufee4", "ن": "\ufee5\ufee6\ufee7\ufee8", "ه": "\ufee9\ufeea\ufeeb\ufeec", "و": "\ufeed\ufeee", "ي": "\ufef1\ufef2\ufef3\ufef4"}
W = {"masmak": "المصمك", "dhib": "ذيب", "qafila": "قافلة", "jamal": "جمل", "sanbuk": "سنبوك", "waal": "وعل", "wanit": "وانيت", "najd": "نجد", **{str(i): chr(0x660 + i) for i in range(10)}}


def unida(t):
    out = []
    for i, c in enumerate(t):
        if c not in FORMAS:
            return t
        f = FORMAS[c]; antes = i > 0 and len(FORMAS[t[i - 1]]) == 4; desp = i + 1 < len(t) and len(f) == 4
        out.append(f[(3 if desp else 1) if antes else (2 if desp else 0)])
    return "".join(out[::-1])


if __name__ == "__main__":
    out = {}
    for k, t in W.items():
        c = bpy.data.curves.new(k, 'FONT'); c.body = unida(t); c.font = F; c.resolution_u = 2; c.fill_mode = 'FRONT'; c.offset = 0
        o = bpy.data.objects.new(k, c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
        m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles()
        P = [(v.co.x, v.co.y) for v in m.vertices]; T = [tuple(t.vertices) for t in m.loop_triangles]
        x0, x1 = min(p[0] for p in P), max(p[0] for p in P); y0, y1 = min(p[1] for p in P), max(p[1] for p in P); h = y1 - y0
        P = [(round((x - (x0 + x1) / 2) / h, 3), round((y - (y0 + y1) / 2) / h, 3)) for x, y in P]
        T = [t if (P[t[1]][0] - P[t[0]][0]) * (P[t[2]][1] - P[t[0]][1]) - (P[t[2]][0] - P[t[0]][0]) * (P[t[1]][1] - P[t[0]][1]) > 0 else t[::-1] for t in T]
        out[k] = {"p": P, "t": T}; print(k, len(T), round((x1 - x0) / h, 2))
    json.dump(out, open(os.path.join(AQUI, 'zwm_letras.json'), 'w'), separators=(',', ':'))
