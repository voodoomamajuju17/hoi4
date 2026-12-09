"""Tomos III y IV de la Enciclopedia Universal del 2100 (2026-12-08): historia (épocas, hechos, campañas y
batallas con mapas por fases) y personas y creencias (biografías y religiones).

Pedido del usuario: "Dividilo en tomos ... Religiones, descripciones de batallas, hechos, personas, campañas, todo lo
que le faltaría a una buena enciclopedia", con el mapa de Cannas de la Britannica (tres fases) como modelo.

Los datos están en docs/enciclopedia_universal/historia.yaml, personas.yaml y creencias.yaml. Este módulo solo
dibuja; lo llama enciclopedia_pdf.armar().
"""

from __future__ import annotations

import html
import math
import re

E = html.escape
AZUL, ROJO = "#1f6fae", "#c0392b"
TIERRA, AGUA, RIO = "#f3ecdc", "#bfe0ee", "#7fbfdc"


def _c(b: str) -> str:
    return AZUL if b == "A" else ROJO


def _txt(t) -> str:
    return E(" ".join(str(t or "").split()))


# ------------------------------------------------------------------------------------------- curvas
def _curva(p: list[list[float]]) -> str:
    """Una curva suave que pasa por los puntos (Catmull-Rom pasada a Bézier)."""
    if len(p) < 2:
        return ""
    d = f"M{p[0][0]:.2f},{p[0][1]:.2f}"
    if len(p) == 2:
        return d + f" L{p[1][0]:.2f},{p[1][1]:.2f}"
    for i in range(len(p) - 1):
        p0 = p[i - 1] if i > 0 else p[i]
        p1, p2 = p[i], p[i + 1]
        p3 = p[i + 2] if i + 2 < len(p) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.2f},{c1[1]:.2f} {c2[0]:.2f},{c2[1]:.2f} {p2[0]:.2f},{p2[1]:.2f}"
    return d


def _poli(p: list[list[float]]) -> str:
    return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in p) + " Z"


def _centro(p: list[list[float]]) -> tuple[float, float]:
    return sum(x for x, _ in p) / len(p), sum(y for _, y in p) / len(p)


# ------------------------------------------------------------------------------------------- mapa de batalla
def _defs(k: str) -> str:
    """Tramas y puntas de flecha (con prefijo propio: hay muchos SVG en la misma página)."""
    puntas = "".join(
        f'<marker id="{k}-f{b}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" '
        f'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="{c}"/></marker>'
        for b, c in (("A", AZUL), ("B", ROJO), ("W", "#2f86b5")))
    return (f'<defs>{puntas}'
            f'<pattern id="{k}-bosque" width="3" height="3" patternUnits="userSpaceOnUse">'
            f'<rect width="3" height="3" fill="#e3ead3"/><circle cx="1.5" cy="1.5" r="0.45" fill="#a9bf8c"/></pattern>'
            f'<pattern id="{k}-alto" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">'
            f'<rect width="2.2" height="2.2" fill="#ece0c4"/><line x1="0" y1="0" x2="0" y2="2.2" stroke="#d2bf98" stroke-width="0.35"/></pattern>'
            f'<pattern id="{k}-arena" width="2.4" height="2.4" patternUnits="userSpaceOnUse">'
            f'<rect width="2.4" height="2.4" fill="#f1e6c6"/><circle cx="0.6" cy="0.6" r="0.22" fill="#cdb886"/>'
            f'<circle cx="1.8" cy="1.7" r="0.22" fill="#cdb886"/></pattern>'
            f'<pattern id="{k}-ind" width="3" height="3" patternUnits="userSpaceOnUse">'
            f'<rect width="3" height="3" fill="#e2ddd3"/><rect x="0.6" y="0.6" width="1.2" height="1.2" fill="#cfc8bb"/></pattern>'
            f'<pattern id="{k}-inund" width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">'
            f'<rect width="1.8" height="1.8" fill="#a9d3e8"/><line x1="0" y1="0" x2="0" y2="1.8" stroke="#6fb2d6" stroke-width="0.5"/></pattern>'
            + "".join(f'<pattern id="{k}-civ{b}" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
                      f'<rect width="1.6" height="1.6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="1.6" stroke="{c}" stroke-width="0.7"/></pattern>'
                      for b, c in (("A", AZUL), ("B", ROJO)))
            + '</defs>')


def _terreno(k: str, ter: list[dict]) -> tuple[str, str]:
    """(fondo y formas, rótulos): los rótulos van al final, encima de las tropas."""
    naval = any(t["tipo"] in ("tierra",) for t in ter)
    out = [f'<rect width="100" height="66" fill="{AGUA if naval else TIERRA}"/>']
    rot = []
    rellenos = {"arena": f"url(#{k}-arena)", "montes": f"url(#{k}-alto)", "industrial": f"url(#{k}-ind)",
                "huertos": f"url(#{k}-bosque)"}
    orden = {"tierra": 0, "agua": 1, "alto": 2, "bosque": 2, "inundado": 3, "rio": 4, "tierra_isla": 5, "camino": 6,
             "via": 6, "ciudad": 8, "punto": 8, "rotulo": 9}
    for t in sorted(ter, key=lambda t: orden.get(t["tipo"], 7)):
        tipo, p = t["tipo"], t.get("puntos")
        if tipo in ("tierra", "tierra_isla"):
            out.append(f'<path d="{_poli(p)}" fill="{TIERRA}" stroke="#d8cdb3" stroke-width="0.3"/>')
        elif tipo == "agua":
            out.append(f'<path d="{_poli(p)}" fill="{AGUA}" stroke="{RIO}" stroke-width="0.3"/>')
        elif tipo == "alto":
            out.append(f'<path d="{_poli(p)}" fill="{rellenos.get(t.get("relleno"), f"url(#{k}-alto)")}"/>')
        elif tipo == "bosque":
            out.append(f'<path d="{_poli(p)}" fill="{rellenos.get(t.get("relleno"), f"url(#{k}-bosque)")}"/>')
        elif tipo == "inundado":
            out.append(f'<path d="{_poli(p)}" fill="url(#{k}-inund)" opacity="0.9"/>')
        elif tipo == "rio":
            seco = t.get("seco")
            out.append(f'<path d="{_curva(p)}" fill="none" stroke="{"#d6c290" if seco else RIO}" stroke-width="{t.get("ancho", 2)}" '
                       f'stroke-linecap="round" stroke-linejoin="round"' + (' stroke-dasharray="1.4 0.9"' if seco else "") + '/>')
        elif tipo == "camino":
            out.append(f'<path d="{_curva(p)}" fill="none" stroke="#b5a68a" stroke-width="0.55" stroke-linecap="round"/>')
        elif tipo == "via":
            out.append(f'<path d="{_curva(p)}" fill="none" stroke="#6d6d6d" stroke-width="0.7"/>'
                       f'<path d="{_curva(p)}" fill="none" stroke="#fff" stroke-width="0.4" stroke-dasharray="1.2 1.2"/>')
        elif tipo == "ciudad":
            out.append(f'<rect x="{t["x"] - 1.1}" y="{t["y"] - 1.1}" width="2.2" height="2.2" fill="#333" stroke="#fff" stroke-width="0.35"/>')
            if t["x"] > 78:                             # cerca del borde derecho: el nombre a la izquierda
                rot.append(f'<text x="{t["x"] - 1.8}" y="{t["y"] - 1.4}" class="bm-ciudad" text-anchor="end">{E(t["n"])}</text>')
            else:
                rot.append(f'<text x="{t["x"] + 1.8}" y="{t["y"] - 1.4}" class="bm-ciudad">{E(t["n"])}</text>')
        elif tipo == "punto":
            out.append(f'<circle cx="{t["x"]}" cy="{t["y"]}" r="0.75" fill="#555" stroke="#fff" stroke-width="0.3"/>')
            if t["x"] > 72:
                rot.append(f'<text x="{t["x"] - 1.3}" y="{t["y"] + 2.6}" class="bm-punto" text-anchor="end">{E(t["n"])}</text>')
            else:
                rot.append(f'<text x="{t["x"] + 1.3}" y="{t["y"] + 2.6}" class="bm-punto">{E(t["n"])}</text>')
        elif tipo == "rotulo":
            rot.append(f'<text x="{t["x"]}" y="{t["y"]}" class="bm-rotulo" text-anchor="middle">{E(t["n"])}</text>')
        if t.get("nombre") and tipo in ("rio",) and t.get("en"):
            x, y, r = t["en"]
            rot.append(f'<text x="{x}" y="{y}" class="bm-agua" transform="rotate({r} {x} {y})">{E(t["nombre"])}</text>')
        elif t.get("nombre") and tipo in ("agua", "alto") and p:
            x, y = _centro(p)
            rot.append(f'<text x="{x:.1f}" y="{y:.1f}" class="{"bm-agua" if tipo == "agua" else "bm-punto"}" '
                       f'text-anchor="middle">{E(t["nombre"])}</text>')
    return "".join(out), "".join(rot)


def _unidad(k: str, u: dict) -> str:
    c, w, h = _c(u["b"]), float(u.get("w", 8)), float(u.get("h", 3))
    t = u.get("t", "inf")
    x0, y0 = -w / 2, -h / 2
    if t == "inf":
        f = f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="{c}" stroke="#fff" stroke-width="0.3"/>'
    elif t == "blind":
        f = (f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="#fff" stroke="{c}" stroke-width="0.5"/>'
             f'<path d="M{x0},{y0 + h} L{x0 + w},{y0} L{x0 + w},{y0 + h} Z" fill="{c}"/>')
    elif t == "ligera":
        largo, vertical = max(w, h), h > w
        n = max(2, int(largo / 1.3))
        f = "".join(f'<circle cx="{(0 if vertical else x0 + (i + 0.5) * largo / n):.2f}" '
                    f'cy="{(y0 + (i + 0.5) * largo / n if vertical else 0):.2f}" r="0.5" fill="{c}"/>' for i in range(n))
    elif t == "art":
        f = (f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="#fff" stroke="{c}" stroke-width="0.5"/>'
             f'<circle cx="0" cy="0" r="{min(w, h) / 3.2:.2f}" fill="{c}"/>')
    elif t == "flota":
        f = (f'<path d="M{x0},{y0 + h * 0.15} L{x0 + w * 0.82},{y0 + h * 0.15} L{x0 + w},{0} L{x0 + w * 0.82},{y0 + h * 0.85} '
             f'L{x0},{y0 + h * 0.85} Z" fill="{c}" stroke="#fff" stroke-width="0.3"/>')
    elif t == "lancha":
        n = max(2, int(w / 2.4))
        f = "".join(f'<path d="M{x0 + i * w / n:.2f},{y0 + 0.3:.2f} l{w / n * 0.8:.2f},{h / 2 - 0.3:.2f} '
                    f'l{-w / n * 0.8:.2f},{h / 2 - 0.3:.2f} Z" fill="{c}"/>' for i in range(n))
    elif t == "robot":
        f = (f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="0.8" fill="#fff" stroke="{c}" stroke-width="0.5"/>'
             + "".join(f'<circle cx="{x0 + (i + 0.5) * w / 4:.2f}" cy="0" r="{min(h, w / 4) / 3:.2f}" fill="{c}"/>' for i in range(4)))
    elif t == "aire":
        f = f'<path d="M0,{y0} L{w / 2},{-y0} L0,{-y0 * 0.4} L{-w / 2},{-y0} Z" fill="{c}" stroke="#fff" stroke-width="0.25"/>'
    else:  # civil: gente armada o no, población
        f = (f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="url(#{k}-civ{u["b"]})" stroke="{c}" stroke-width="0.4"/>')
    g = f'<g transform="translate({u["x"]} {u["y"]}) rotate({u.get("r", 0)})">{f}</g>'
    if u.get("n"):
        g += f'<text x="{u["x"]}" y="{u["y"] + max(w, h) / 2 * 0 + h / 2 + 3.2:.2f}" class="bm-u" fill="{c}" text-anchor="middle">{E(u["n"])}</text>'
    return g


def _flecha(k: str, f: dict) -> str:
    t, b = f.get("t", "avance"), f["b"]
    p = f["p"]
    if t == "agua":
        return (f'<path d="{_curva(p)}" fill="none" stroke="#2f86b5" stroke-width="1.4" stroke-linecap="round" '
                f'marker-end="url(#{k}-fW)"/>')
    estilo = {"avance": ('1', ""), "retirada": ('0.8', ' stroke-dasharray="2 1.2"'),
              "fuego": ('0.45', ' stroke-dasharray="0.8 0.8"'), "aire": ('0.45', ' stroke-dasharray="0.3 0.9"'),
              "secundaria": ('0.6', "")}
    ancho, dash = estilo.get(t, estilo["avance"])
    return (f'<path d="{_curva(p)}" fill="none" stroke="{_c(b)}" stroke-width="{ancho}" stroke-linecap="round"{dash} '
            f'marker-end="url(#{k}-f{b})"/>')


def _marca(m: dict) -> str:
    x, y, t = m["x"], m["y"], m.get("t", "choque")
    if t == "corte":
        f = (f'<path d="M{x - 1.4},{y - 1.4} L{x + 1.4},{y + 1.4} M{x + 1.4},{y - 1.4} L{x - 1.4},{y + 1.4}" '
             f'stroke="#111" stroke-width="0.7" stroke-linecap="round"/>')
    elif t == "rendicion":
        f = (f'<path d="M{x - 1},{y + 2} L{x - 1},{y - 2.2}" stroke="#333" stroke-width="0.35"/>'
             f'<path d="M{x - 1},{y - 2.2} L{x + 1.8},{y - 1.6} L{x - 1},{y - 0.6} Z" fill="#fff" stroke="#333" stroke-width="0.3"/>')
    else:  # choque: dos espadas cruzadas
        f = (f'<path d="M{x - 1.6},{y - 1.6} L{x + 1.6},{y + 1.6} M{x + 1.6},{y - 1.6} L{x - 1.6},{y + 1.6}" '
             f'stroke="#222" stroke-width="0.45"/><path d="M{x - 1.9},{y - 0.9} L{x - 0.9},{y - 1.9} M{x + 0.9},{y - 1.9} '
             f'L{x + 1.9},{y - 0.9}" stroke="#222" stroke-width="0.45"/>')
    if m.get("n"):
        f += f'<text x="{x + 2.4}" y="{y + 0.9}" class="bm-marca">{E(m["n"])}</text>'
    return f


def _escala(km_por_100: float) -> str:
    """Barra de escala para la esquina inferior derecha."""
    for paso in (0.5, 1, 2, 5, 10, 20, 50, 100, 200):
        if paso * 100 / km_por_100 >= 12:
            break
    largo = paso * 100 / km_por_100
    x1, y = 96, 62
    x0 = x1 - largo
    return (f'<rect x="{x0 - 1.5}" y="{y - 3.6}" width="{largo + 3}" height="5" fill="#fff" opacity="0.75"/>'
            f'<path d="M{x0},{y} L{x1},{y} M{x0},{y - 1} L{x0},{y} M{x1},{y - 1} L{x1},{y}" stroke="#222" stroke-width="0.35"/>'
            f'<text x="{(x0 + x1) / 2}" y="{y - 1.3}" class="bm-escala" text-anchor="middle">{paso:g} km</text>')


def _norte() -> str:
    return ('<g transform="translate(95 7)"><path d="M0,-4 L1.6,1.6 L0,0.6 L-1.6,1.6 Z" fill="#333"/>'
            '<text x="0" y="5" class="bm-escala" text-anchor="middle">N</text></g>')


def mapa_batalla(b: dict) -> str:
    """La lámina de la batalla: el cuadro del título con la leyenda y una viñeta por fase (como la de Cannas)."""
    m = b["mapa"]
    usados = {u.get("t", "inf") for f in m["fases"] for u in f.get("unidades") or []}
    nombres = {"inf": "Infantería", "blind": "Blindados y vehículos", "ligera": "Tiradores, milicias dispersas",
               "art": "Artillería", "flota": "Buques", "lancha": "Lanchas", "aire": "Drones y aviones",
               "civil": "Columnas de civiles o milicias", "robot": "Unidades robóticas"}
    ley = ""
    for b_, nom in (("A", b["A"]["nombre"]), ("B", b["B"]["nombre"])):
        ley += f'<li class="bando"><i style="background:{_c(b_)}"></i>{E(nom)}</li>'
    for t in ("inf", "blind", "robot", "ligera", "art", "flota", "lancha", "aire", "civil"):
        if t in usados:
            svg = _unidad("ley", {"b": "A", "t": t, "x": 6, "y": 3, "w": 9 if t not in ("aire",) else 4,
                                  "h": 3.2 if t not in ("ligera",) else 1})
            ley += f'<li><svg viewBox="0 0 12 6">{_defs("ley")}{svg}</svg>{nombres[t]}</li>'
    ley += ('<li><svg viewBox="0 0 12 6"><path d="M1,3 L10,3" stroke="#555" stroke-width="0.9"/></svg>Avance</li>'
            '<li><svg viewBox="0 0 12 6"><path d="M1,3 L10,3" stroke="#555" stroke-width="0.8" stroke-dasharray="2 1.2"/></svg>Retirada</li>'
            '<li><svg viewBox="0 0 12 6"><path d="M1,3 L10,3" stroke="#555" stroke-width="0.45" stroke-dasharray="0.8 0.8"/></svg>Fuego</li>')
    cuadro = (f'<div class="bm-cuadro"><h3>{E(b["titulo"].upper())}</h3><div class="bm-guerra">{E(b.get("guerra", ""))}</div>'
              f'<div class="bm-fecha">{E(b["fecha"])}</div><ul class="bm-ley">{ley}</ul></div>')
    vinetas = []
    for i, f in enumerate(m["fases"]):
        k = f"{b['clave']}{i}"
        fondo, rotulos = _terreno(k, list(m["terreno"]) + list(f.get("terreno_extra") or []))
        cuerpo = ("".join(_flecha(k, fl) for fl in f.get("flechas") or [])
                  + "".join(_unidad(k, u) for u in f.get("unidades") or [])
                  + "".join(_marca(mk) for mk in f.get("marcas") or []))
        extra = (_norte() if i == 0 else "") + (_escala(m.get("escala_km", 10)) if i == len(m["fases"]) - 1 else "")
        vinetas.append(f'<div class="bm-vineta"><svg viewBox="0 0 100 66">{_defs(k)}{fondo}{cuerpo}{rotulos}{extra}</svg>'
                       f'<div class="bm-fase">{i + 1}. {E(f["titulo"])}</div></div>')
    return f'<div class="bm-lamina">{cuadro}{"".join(vinetas)}</div>'


# ------------------------------------------------------------------------------------------- páginas
def batalla(libro, b: dict, imagen_hd=None) -> None:
    A, B = b["A"], b["B"]

    def fila(et: str, campo: str) -> str:
        return f'<tr><th>{E(et)}</th><td>{_txt(A.get(campo))}</td><td>{_txt(B.get(campo))}</td></tr>'
    ficha = (f'<table class="bm-ficha"><thead><tr><th></th><th><i style="background:{AZUL}"></i>{E(A["nombre"])}</th>'
             f'<th><i style="background:{ROJO}"></i>{E(B["nombre"])}</th></tr></thead><tbody>'
             + fila("Mando", "mando") + fila("Fuerzas", "fuerzas") + fila("Bajas", "bajas")
             + f'<tr class="res"><th>Resultado</th><td colspan="2">{_txt(b["resultado"])}</td></tr></tbody></table>')
    texto = "".join(f"<p>{_txt(p)}</p>" for p in b["texto"])
    otro = f' · también llamada {E(b["otro_nombre"])}' if b.get("otro_nombre") else ""
    lam = (f'<figure class="heroe grande bm-foto"><img src="{imagen_hd}"><figcaption>{E(b["titulo"])}, '
           f'{E(b["fecha"])}.</figcaption></figure>') if imagen_hd else ""
    n = libro.pagina(f'<h2 class="extra">{E(b["titulo"])}</h2><div class="sub-extra">{E(b["fecha"])} · {E(b["lugar"])}{otro}</div>'
                     f'{mapa_batalla(b)}<div class="bm-pie">Mapa esquemático: las posiciones y los recorridos son aproximados. '
                     f'En azul, el bando vencedor.</div>{ficha}', "extra bm", "Las batallas", "Las batallas")
    libro.refs[f"batalla_{b['clave']}"] = n
    libro.indice.append(("Las batallas", b["titulo"], n))
    libro.registrar(b["titulo"], n, principal=True)
    for x in (A, B):
        for nom in re.split(r";\s*|\s*\(", str(x.get("mando") or "")):
            nom = nom.strip(" )")
            if nom and nom[0].isupper() and "," not in nom and len(nom.split()) <= 4:
                libro.registrar(nom, n)
    fases = "".join(f'<li>{E(f["titulo"])}</li>' for f in b["mapa"]["fases"])
    libro.pagina(f'<h3 class="bm-h">{E(b["titulo"])}</h3>{lam}<div class="cols2 bm-texto">{texto}</div>'
                 f'<aside class="bm-conse"><b>Consecuencias.</b> {_txt(b["consecuencias"])}</aside>'
                 f'<div class="bm-fases"><h4>Fase por fase (véanse los mapas, p. ⟦p:batalla_{b["clave"]}⟧)</h4><ol>{fases}</ol></div>',
                 "extra", "Las batallas", "Las batallas")


def epocas(libro, h: dict) -> None:
    secs = "".join(f'<h3>{E(e["titulo"])}</h3><p>{_txt(e["texto"])}</p>' for e in h["eras"])
    n = libro.pagina(f'<h2 class="extra">Historia del mundo, 2040–2100</h2><div class="sub-extra">Las cuatro épocas del '
                     f'siglo, del Gran Deshilachamiento a las meganaciones</div><div class="cols2 epocas">{secs}</div>',
                     "extra", "Historia", "Historia")
    libro.indice.append(("Historia", "Las cuatro épocas", n))
    for e in h["eras"]:
        libro.registrar(re.sub(r"\s*\(.*$", "", e["titulo"]), n)


def hechos(libro, h: dict) -> None:
    import unicodedata

    def llave(t: str) -> str:
        t = re.sub(r"^(El|La|Los|Las)\s+", "", t)
        return unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()
    items = sorted(h["hechos"], key=lambda x: llave(x["titulo"]))
    bloques = [f'<div class="hecho"><h4>{E(x["titulo"])} <span>{x["ano"]}</span></h4><p>{_txt(x["texto"])}</p></div>'
               for x in items]
    # unas 26 líneas de 80 caracteres por columna y dos columnas por página: se reparte por largo
    paginas, actual, usado, cupo = [], [], 0, 5600       # caracteres por página a dos columnas (la primera, con título)
    for x, bl in zip(items, bloques):
        largo = len(x["texto"]) + 190
        if actual and usado + largo > cupo:
            paginas.append(actual)
            actual, usado, cupo = [], 0, 6600
        actual.append((x, bl))
        usado += largo
    if actual:
        paginas.append(actual)
    for i, pg in enumerate(paginas):
        cab = ('<h2 class="extra">Hechos del siglo</h2><div class="sub-extra">Los acontecimientos que hicieron el mundo de '
               '2100, por orden alfabético</div>') if i == 0 else ""
        n = libro.pagina(f'{cab}<div class="cols2 hechos">{"".join(bl for _, bl in pg)}</div>', "extra", "Hechos del siglo",
                         "Historia")
        if i == 0:
            libro.indice.append(("Historia", "Hechos del siglo", n))
            libro.refs["hechos"] = n
        for x, _ in pg:
            libro.registrar(x["titulo"], n, principal=True)


def campana(libro, c: dict, mapa: dict, svg_mapa, proyectar) -> None:
    svg, ley = mapa_campana(c, mapa, svg_mapa, proyectar)
    texto = "".join(f"<p>{_txt(p)}</p>" for p in c["texto"])
    n = libro.pagina(f'<h2 class="extra">{E(c["titulo"])}</h2><div class="sub-extra">Campaña</div>{svg}{ley}'
                     f'<div class="cols2">{texto}</div>', "extra", "Las campañas", "Historia")
    libro.refs[f"campana_{c['clave']}"] = n
    libro.indice.append(("Historia", c["titulo"], n))
    libro.registrar(re.sub(r"\s*\(.*$", "", c["titulo"]), n, principal=True)


def mapa_campana(c: dict, mapa: dict, svg_mapa, proyectar, clase: str = "cm-mapa", aspecto: float = 184 / 120,
                 nota: str = "Fronteras: las de 2100, como referencia") -> tuple[str, str]:
    """El mapa de una campaña o de un teatro de operaciones sobre el mapa de 2100: (svg, leyenda).
    `colores`: {TAG: A|B} pinta los países de cada bando; `zonas`: [[b, [[lon, lat], ...], rótulo]]."""
    lon0, lat0, lon1, lat1 = c["vista"]
    xs, ys = zip(*(proyectar(lo, la) for lo in (lon0, lon1) for la in (lat0, lat1)))
    x, y, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
    if w / h < aspecto:
        x -= (h * aspecto - w) / 2
        w = h * aspecto
    else:
        y -= (w / aspecto - h) / 2
        h = w / aspecto
    s = w / 100                                       # 1 unidad de la lámina de 100 de ancho
    enc = (f'<defs>' + "".join(f'<marker id="cm{c["clave"]}{b}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" '
                              f'markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{col}"/></marker>'
                              for b, col in (("A", AZUL), ("B", ROJO))) + '</defs>')
    numeros = []
    for f in c.get("flechas") or []:
        pts = [list(proyectar(lo, la)) for lo, la in f["p"]]
        t = f.get("t", "avance")
        ancho = {"avance": 0.75, "retirada": 0.6, "secundaria": 0.45}.get(t, 0.6) * s
        dash = f' stroke-dasharray="{1.6 * s:.2f} {1.0 * s:.2f}"' if t == "retirada" else ""
        enc += (f'<path d="{_curva(pts)}" fill="none" stroke="{_c(f["b"])}" stroke-width="{ancho:.3f}"{dash} '
                f'stroke-linecap="round" marker-end="url(#cm{c["clave"]}{f["b"]})"/>')
        if f.get("n"):
            numeros.append((f["b"], f["n"]))
            i = len(numeros)
            if len(pts) > 2:
                mx, my = pts[len(pts) // 2]
            else:
                mx, my = (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2
            enc += (f'<circle cx="{mx:.2f}" cy="{my:.2f}" r="{1.5 * s:.2f}" fill="#fff" stroke="{_c(f["b"])}" '
                    f'stroke-width="{0.35 * s:.2f}"/><text x="{mx:.2f}" y="{my + 0.75 * s:.2f}" font-size="{2.0 * s:.2f}" '
                    f'class="cm-flecha" fill="{_c(f["b"])}" text-anchor="middle">{i}</text>')
    for ci in c.get("ciudades") or []:
        cx, cy = proyectar(ci[1], ci[2])
        dx = -1.3 * s if len(ci) > 3 else 1.3 * s
        anc = "end" if len(ci) > 3 else "start"
        enc += (f'<rect x="{cx - 0.55 * s:.2f}" y="{cy - 0.55 * s:.2f}" width="{1.1 * s:.2f}" height="{1.1 * s:.2f}" fill="#222"/>'
                f'<text x="{cx + dx:.2f}" y="{cy + 0.7 * s:.2f}" font-size="{1.9 * s:.2f}" class="cm-ciudad" '
                f'text-anchor="{anc}">{E(ci[0])}</text>')
    for mk in c.get("marcas") or []:
        cx, cy = proyectar(mk[0], mk[1])
        enc += (f'<path d="M{cx - 1.2 * s:.2f},{cy - 1.2 * s:.2f} L{cx + 1.2 * s:.2f},{cy + 1.2 * s:.2f} M{cx + 1.2 * s:.2f},'
                f'{cy - 1.2 * s:.2f} L{cx - 1.2 * s:.2f},{cy + 1.2 * s:.2f}" stroke="#111" stroke-width="{0.35 * s:.2f}"/>'
                f'<text x="{cx:.2f}" y="{cy + 3.4 * s:.2f}" font-size="{1.8 * s:.2f}" class="cm-marca" '
                f'text-anchor="middle">{E(mk[3])}</text>')
    zonas = ""
    for b, pts, rot in c.get("zonas") or []:
        xy = [proyectar(lo, la) for lo, la in pts]
        zonas += (f'<path d="{_poli([list(p) for p in xy])}" fill="{_c(b)}" fill-opacity="0.16" stroke="{_c(b)}" '
                  f'stroke-width="{0.3 * s:.2f}" stroke-dasharray="{1.2 * s:.2f} {0.8 * s:.2f}"/>')
        if rot:
            zx, zy = _centro([list(p) for p in xy])
            zonas += (f'<text x="{zx:.2f}" y="{zy:.2f}" font-size="{1.9 * s:.2f}" class="cm-marca" text-anchor="middle" '
                      f'fill="{_c(b)}">{E(rot)}</text>')
    colores = {t: ("#bcd3e8" if b == "A" else "#ecc3bd") for t, b in (c.get("colores") or {}).items()}
    svg = svg_mapa(mapa, colores, (x, y, w, h), zonas + enc, trazo=0.25 * s, clase=clase)
    ley = (f'<div class="cm-ley"><span><i style="background:{AZUL}"></i>{E(c["bandos"][0])}</span>'
           f'<span><i style="background:{ROJO}"></i>{E(c["bandos"][1])}</span>'
           f'<span>{E(nota)}</span></div>'
           '<ol class="cm-etapas">' + "".join(f'<li style="color:{_c(b)}"><span>{E(n)}</span></li>' for b, n in numeros) + '</ol>')
    return svg, ley


def personas(libro, p: dict, mod, imagen, mini_bandera_tag) -> None:
    gente = sorted(p["personas"], key=lambda x: x["orden"].lower())
    tarjetas = []
    for x in gente:
        img = mod.retrato(x["id"])[0] if x.get("id") else None
        foto = f'<img src="{img}">' if img else '<div class="sin-foto"></div>'
        band = mini_bandera_tag(x.get("pais"))
        vida = f' <span class="vida">({E(x["vida"])})</span>' if x.get("vida") else ""
        tarjetas.append((x, f'<div class="bio">{foto}<div><h4>{E(x["nombre"])}{vida}</h4><div class="cargo">{band}'
                            f'{E(x["cargo"])}</div><p>{_txt(x["texto"])}</p></div></div>'))
    paginas, actual, usado, cupo = [], [], 0, 2 * 222       # mm de columna: la primera página lleva el título
    for x, t in tarjetas:
        lineas = math.ceil(len(x["texto"]) / 50) + math.ceil(len(x["cargo"]) / 34)
        largo = max(33.0, 9 + lineas * 3.75) + 4
        if actual and usado + largo > cupo:
            paginas.append(actual)
            actual, usado, cupo = [], 0, 2 * 250
        actual.append((x, t))
        usado += largo
    if actual:
        paginas.append(actual)
    for i, pg in enumerate(paginas):
        cab = ('<h2 class="extra">Personas</h2><div class="sub-extra">Quién es quién en 2100: los que gobiernan, los que '
               'mandan ejércitos y los que hicieron el siglo, por orden alfabético</div>') if i == 0 else ""
        n = libro.pagina(f'{cab}<div class="bios">{"".join(t for _, t in pg)}</div>', "extra", "Personas", "Personas")
        if i == 0:
            libro.indice.append(("Personas", "Biografías", n))
            libro.refs["personas"] = n
        for x, _ in pg:
            libro.registrar(re.sub(r"\s*\(.*$", "", x["nombre"]), n, principal=True)


def _porcentajes(txt: str) -> list[tuple[str, float]]:
    out = []
    for parte in re.split(r",\s*", txt or ""):
        m = re.match(r"(.+?)\s+(\d+(?:[.,]\d+)?)\s*%", parte.strip())
        if m:
            out.append((m.group(1).strip(), float(m.group(2).replace(",", "."))))
    return out


def fieles(cr: dict, alm: dict, poblacion: dict[str, float]) -> tuple[dict[str, float], float, dict[str, list[str]]]:
    """Fieles de cada creencia en el mundo (con los países que tienen ficha y población) y dónde es mayoría."""
    clave_de = {}
    for c in cr["creencias"]:
        for k in c["claves"]:
            clave_de[k.lower()] = c["nombre"]
    total, cuenta, mayoria = 0.0, {}, {}
    for tag, f in (alm.get("paises") or {}).items():
        pob = poblacion.get(tag)
        if not pob:
            continue
        partes = _porcentajes(f.get("creencias", ""))
        if not partes:
            continue
        total += pob
        for nombre, pct in partes:
            c = clave_de.get(nombre.lower(), "Otras")
            cuenta[c] = cuenta.get(c, 0) + pob * pct / 100
        top = max(partes, key=lambda x: x[1])
        if top[1] >= 50:
            mayoria.setdefault(clave_de.get(top[0].lower(), "Otras"), []).append(tag)
    return cuenta, total, mayoria


def creencias(libro, cr: dict, alm: dict, poblacion: dict[str, float], nombre_pais) -> None:
    cuenta, total, mayoria = fieles(cr, alm, poblacion)
    filas = ""
    orden = sorted(cuenta.items(), key=lambda x: -x[1])
    maximo = orden[0][1] if orden else 1
    for nom, n in orden:
        pct = 100 * n / total
        donde = ", ".join(nombre_pais(t) for t in mayoria.get(nom, [])[:4])
        filas += (f'<tr><td>{E(nom)}</td><td class="num">{n / 1e6:,.0f}</td><td class="num">{pct:.1f} %</td>'
                  f'<td><div class="barra" style="width:{60 * n / maximo:.1f}mm"></div></td><td>{E(donde) or "—"}</td></tr>')
    filas = filas.replace(",", ".")
    tabla = ('<table class="cifras creen"><thead><tr><th>Creencia</th><th>Fieles (millones)</th><th>% del total</th><th></th>'
             f'<th>Mayoritaria en</th></tr></thead><tbody>{filas}</tbody></table>'
             f'<div class="sub-mini">Sobre {total / 1e9:.1f} mil millones de personas de los países con datos al 1 de enero '
             'de 2100. Estimaciones de la Oficina de Estadística de Ginebra.</div>')
    n = libro.pagina(f'<h2 class="extra">Religiones y creencias</h2><div class="sub-extra">Las fes del mundo en 2100</div>'
                     f'<p class="lede">{_txt(cr["intro"])}</p>{tabla}', "extra", "Religiones y creencias", "Creencias")
    libro.indice.append(("Creencias", "Las creencias del mundo en cifras", n))
    libro.refs["creencias"] = n
    bloques = []
    for c in cr["creencias"]:
        meta = " · ".join(x for x in (c.get("ramas"), f'centros: {c["centros"]}' if c.get("centros") else "",
                                       f'desde {c["fundacion"]}' if c.get("fundacion") else "") if x)
        m = cuenta.get(c["nombre"])
        cifra = f' <span>{m / 1e6:,.0f} millones</span>'.replace(",", ".") if m and m >= 1e6 else ""
        bloques.append((c, f'<div class="creencia"><h4>{E(c["nombre"])}{cifra}</h4><div class="meta">{E(meta)}</div>'
                           + "".join(f"<p>{_txt(t)}</p>" for t in c["texto"]) + "</div>"))
    paginas, actual, usado, cupo = [], [], 0, 6300
    for c, bl in bloques:
        largo = sum(len(t) + 60 for t in c["texto"]) + 260
        if actual and usado + largo > cupo:
            paginas.append(actual)
            actual, usado = [], 0
        actual.append((c, bl))
        usado += largo
    if actual:
        paginas.append(actual)
    for pg in paginas:
        n = libro.pagina(f'<div class="cols2 creencias">{"".join(bl for _, bl in pg)}</div>', "extra",
                         "Religiones y creencias", "Creencias")
        for c, _ in pg:
            libro.registrar(c["nombre"], n, principal=True)
