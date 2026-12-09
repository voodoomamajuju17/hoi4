"""Tomo V de la Enciclopedia Universal del 2100: Militaria (2026-12-09).

Pedido del usuario: "Añadí un nuevo tomo, militaria. Composición, organización y capacidades de cada ejército, con
folletos técnicos sobre distintas armas, tanques o aviones. Doctrinas. Lo que se te ocurra."

Datos: docs/enciclopedia_universal/militaria.yaml. Nombres de las armas: spec/17_research.yaml (by_faction.names).
Íconos: assets/<TAG>/armas/<familia>.dds. Láminas: assets/enciclopedia/ (hd:) y assets/enciclopedia/tropas/.
Lo llama enciclopedia_pdf.armar().
"""

from __future__ import annotations

import html

E = html.escape

FAMILIAS = [("rifle", "Fusil"), ("support", "Equipo de apoyo"), ("artillery", "Artillería"), ("anti_air", "Antiaérea"),
            ("anti_tank", "Antitanque"), ("rocket", "Cohetes"), ("motorized", "Transporte"), ("armored_car", "Blindado ligero"),
            ("mechanized", "Mecanizado"), ("amphibious", "Anfibio"), ("light_tank", "Tanque ligero"),
            ("medium_tank", "Tanque medio"), ("heavy_tank", "Tanque pesado"), ("modern_tank", "Tanque moderno"),
            ("super_heavy", "Superpesado"), ("light_plane", "Avión ligero"), ("medium_plane", "Avión mediano"),
            ("carrier_plane", "Avión embarcado"), ("destroyer", "Destructor"), ("cruiser", "Crucero"),
            ("capital", "Buque capital"), ("carrier", "Portaaviones"), ("submarine", "Submarino")]
TIERRA = {"rifle", "support", "artillery", "anti_air", "anti_tank", "rocket", "motorized", "armored_car", "mechanized",
          "amphibious", "light_tank", "medium_tank", "heavy_tank", "modern_tank", "super_heavy"}
AIRE = {"light_plane", "medium_plane", "carrier_plane"}
# los modelos 3D que se muestran en el arsenal, por orden de preferencia
MODELOS = ["tanque_medio", "caza", "destructor", "acorazado", "submarino", "bombardero_medio", "mecanizada",
           "portaaviones", "crucero_pesado", "apoyo_cercano", "tren_blindado", "artilleria", "tanque"]
NOMBRE_MODELO = {"tanque_medio": "tanque medio", "caza": "caza", "destructor": "destructor", "acorazado": "acorazado",
                 "submarino": "submarino", "bombardero_medio": "bombardero medio", "mecanizada": "mecanizado",
                 "portaaviones": "portaaviones", "crucero_pesado": "crucero pesado", "apoyo_cercano": "apoyo cercano",
                 "tren_blindado": "tren blindado", "artilleria": "artillería", "tanque": "tanque"}
BATALLON = {"inf": "Infantería", "mec": "Mecanizada", "mot": "Motorizada", "blind": "Blindados", "art": "Artillería",
            "cohetes": "Cohetes", "aa": "Antiaérea", "at": "Antitanque", "rec": "Reconocimiento", "ing": "Ingenieros",
            "log": "Logística", "sen": "Señales", "san": "Sanidad", "mont": "Montaña", "mar": "Inf. de marina",
            "para": "Paracaidistas", "mil": "Milicia", "robot": "Robóticos"}


def _simbolo(cod: str, color: str) -> str:
    """Símbolo de unidad al estilo de la OTAN (APP-6), en un marco de 30 x 20."""
    m = f'<rect x="1" y="1" width="28" height="18" fill="#fff" stroke="{color}" stroke-width="1.4"' + (
        ' stroke-dasharray="3 2"' if cod == "mil" else "") + "/>"
    x = '<path d="M1,1 L29,19 M29,1 L1,19" stroke="{c}" stroke-width="1.1"/>'.format(c=color)
    ovalo = f'<rect x="7" y="6" width="16" height="8" rx="4" fill="none" stroke="{color}" stroke-width="1.1"/>'
    punto = f'<circle cx="15" cy="10" r="2.4" fill="{color}"/>'
    s = {"inf": x, "mil": x, "blind": ovalo, "mec": x + ovalo,
         "mot": x + f'<circle cx="9" cy="16" r="1.3" fill="{color}"/><circle cx="21" cy="16" r="1.3" fill="{color}"/>',
         "art": punto, "cohetes": punto + f'<path d="M15,8 L15,3 M13,5 L15,3 L17,5" stroke="{color}" stroke-width="1" fill="none"/>',
         "aa": punto + f'<path d="M5,17 Q15,3 25,17" fill="none" stroke="{color}" stroke-width="1.1"/>',
         "at": f'<path d="M3,18 L15,3 L27,18" fill="none" stroke="{color}" stroke-width="1.1"/>',
         "rec": f'<path d="M1,19 L29,1" stroke="{color}" stroke-width="1.1"/>',
         "ing": f'<path d="M8,14 L8,7 L22,7 L22,14 M15,7 L15,14" fill="none" stroke="{color}" stroke-width="1.2"/>',
         "log": f'<path d="M1,14 L29,14" stroke="{color}" stroke-width="1.1"/>',
         "sen": f'<path d="M6,4 L13,12 L17,8 L24,16" fill="none" stroke="{color}" stroke-width="1.2"/>',
         "san": f'<path d="M15,4 L15,16 M9,10 L21,10" stroke="{color}" stroke-width="2"/>',
         "mont": x + f'<path d="M10,19 L15,13 L20,19 Z" fill="{color}"/>',
         "mar": x + f'<path d="M12,4 Q15,7 18,4" fill="none" stroke="{color}" stroke-width="1"/>',
         "para": x + f'<path d="M8,6 Q11,3 15,6 Q19,3 22,6" fill="none" stroke="{color}" stroke-width="1"/>',
         "robot": f'<rect x="9" y="5" width="12" height="10" rx="1.5" fill="none" stroke="{color}" stroke-width="1.1"/>'
                  f'<circle cx="12.5" cy="10" r="1.3" fill="{color}"/><circle cx="17.5" cy="10" r="1.3" fill="{color}"/>'}
    return m + s.get(cod, "")


def diagrama_division(d: dict, color: str) -> str:
    """La división tipo: el marco de la división arriba (XX) y sus batallones abajo, unidos por una barra."""
    bats = d["batallones"]
    n = len(bats)
    ancho = max(n * 40 + 16, 120)
    cx = ancho / 2
    cajas = ""
    for i, (cod, cant) in enumerate(bats):
        x = 5 + i * 40 + 5
        cajas += (f'<line x1="{x + 15}" y1="44" x2="{x + 15}" y2="52" stroke="#555" stroke-width="0.8"/>'
                  f'<g transform="translate({x} 52)">{_simbolo(cod, color)}</g>'
                  f'<text x="{x + 31}" y="58" class="org-n" text-anchor="start">{"" if cant == 1 else f"×{cant}"}</text>'
                  f'<text x="{x + 15}" y="80" class="org-t" text-anchor="middle">{E(BATALLON.get(cod, cod))}</text>')
    barra = f'<line x1="{5 + 5 + 15}" y1="44" x2="{5 + (n - 1) * 40 + 5 + 15}" y2="44" stroke="#555" stroke-width="0.8"/>'
    div = (f'<text x="{cx}" y="8" class="org-xx" text-anchor="middle">XX</text>'
           f'<rect x="{cx - 20}" y="11" width="40" height="24" fill="#fff" stroke="{color}" stroke-width="1.6"/>'
           f'<path d="M{cx - 20},11 L{cx + 20},35 M{cx + 20},11 L{cx - 20},35" stroke="{color}" stroke-width="1.1"/>'
           f'<line x1="{cx}" y1="35" x2="{cx}" y2="44" stroke="#555" stroke-width="0.8"/>')
    return (f'<figure class="org"><svg viewBox="0 0 {ancho} 86">{div}{barra}{cajas}</svg>'
            f'<figcaption><b>{E(d["nombre"])}</b> · {E(d["efectivos"])} efectivos. Símbolos al estilo de la OTAN; '
            f'×N: cantidad de batallones.</figcaption></figure>')


def _icono_arma(repo, tag: str, fam: str, inherit: dict) -> str | None:
    """Ruta (relativa a assets) del ícono de esa familia para el país, o de quien lo hereda."""
    cands = [tag]
    h = inherit.get(tag)
    if isinstance(h, dict):
        cands.append(h.get("air" if fam in AIRE else "naval" if fam not in TIERRA else "default") or h.get("default"))
    elif h:
        cands.append(h)
    for t in cands:
        if t and (repo / "assets" / t / "armas" / f"{fam}.dds").exists():
            return f"{t}/armas/{fam}.dds"
    return None


def arsenal_html(repo, tag: str, nombres: dict, inherit: dict, imagen) -> str:
    n = nombres.get(tag) or {}
    celdas = ""
    for fam, et in FAMILIAS:
        if fam not in n:
            continue
        rel = _icono_arma(repo, tag, fam, inherit)
        img = imagen(rel, 320) if rel else None
        celdas += (f'<figure class="arma">{f"<img src={chr(34)}{img}{chr(34)}>" if img else "<div></div>"}'
                   f'<figcaption><b>{E(n[fam]["es"])}</b>{E(et)}</figcaption></figure>')
    return f'<div class="arsenal">{celdas}</div>'


def modelos_html(repo, tag: str, imagen) -> str:
    out = ""
    for m in MODELOS:
        p = repo / "assets" / "modelos" / f"{tag}_{m}" / "vista.png"
        if p.exists():
            out += (f'<figure class="modelo3d"><img src="{imagen(f"modelos/{tag}_{m}/vista.png", 500)}">'
                    f'<figcaption>{E(NOMBRE_MODELO[m].capitalize())}</figcaption></figure>')
        if out.count("<figure") >= 6:
            break
    return f'<div class="modelos3d">{out}</div>' if out else ""


def portadilla_intro(libro, mil: dict) -> None:
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in mil["intro"])
    n = libro.pagina(f'<h2 class="extra">Los ejércitos de 2100</h2><div class="sub-extra">Cómo se organizan, con qué pelean y '
                     f'qué saben hacer</div><div class="cols2">{texto}</div>', "extra", "Introducción", "Ejércitos")
    libro.indice.append(("Ejércitos", "Los ejércitos de 2100", n))


def doctrinas(libro, mil: dict, nombre_de, bandera_de) -> None:
    bloques = []
    for d in mil["doctrinas"]:
        band = bandera_de(d["tag"])
        bloques.append(f'<div class="doctrina">{band}<h4>{E(nombre_de(d["tag"]))}</h4><div class="doc-n">{E(d["doctrina"])}</div>'
                       f'<p>{E(" ".join(d["texto"].split()))}</p></div>')
    mitad = (len(bloques) + 1) // 2
    for i, grupo in enumerate((bloques[:mitad], bloques[mitad:])):
        cab = ('<h2 class="extra">Las doctrinas</h2><div class="sub-extra">Cómo pelea cada ejército: la doctrina con la que '
               'arranca el siglo</div>') if i == 0 else ""
        n = libro.pagina(f'{cab}<div class="cols2 doctrinas">{"".join(grupo)}</div>', "extra", "Las doctrinas", "Doctrinas")
        if i == 0:
            libro.indice.append(("Doctrinas", "Las doctrinas", n))
            libro.refs["doctrinas"] = n
    libro.registrar("Doctrina", n)


def ejercito(libro, e: dict, repo, nombres: dict, inherit: dict, imagen, color_css: str, nombre_pais: str,
             bandera: str, soldados: list, hd_tropa) -> None:
    tag = e["tag"]
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in e["texto"])
    ramas = "".join(f"<tr><th>{E(r)}</th><td>{E(v)}</td></tr>" for r, v in e["ramas"])
    fotos = ""
    for f, t, cap in soldados:
        if t == tag:
            img = hd_tropa(f)
            if img:
                fotos += f'<figure class="tropa"><img src="{img}"><figcaption>{E(cap)}</figcaption></figure>'
    cab = (f'<header class="franja" style="background:{color_css}"><div class="seccion">Ejércitos</div><h1>{E(nombre_pais)}</h1>'
           f'<div class="sub">{E(e["nombre"])}</div></header>')
    n = libro.pagina(f'{cab}<div class="ej-uno"><div class="historia">{texto}</div><div class="datos ej-datos">{bandera}'
                     f'<h4>Fuerzas</h4><table>{ramas}</table><h4>Mando</h4><p>{E(e["mando"])}</p></div></div>'
                     f'<h3 style="color:{color_css}">La división tipo</h3>{diagrama_division(e["division"], color_css)}'
                     f'<div class="ej-fd"><div><b>Lo que hace mejor:</b> {E(e["fuerte"])}.</div>'
                     f'<div><b>Su punto débil:</b> {E(e["debil"])}.</div></div>{fotos[:1] and f"<div class=tropas-ej>{fotos}</div>"}',
                     "extra ej", nombre_pais, "Ejércitos")
    libro.refs[f"ejercito_{tag}"] = n
    libro.indice.append(("Ejércitos", nombre_pais, n))
    libro.registrar(e["nombre"], n, principal=True)
    ars = arsenal_html(repo, tag, nombres, inherit, imagen)
    mods = modelos_html(repo, tag, imagen)
    libro.pagina(f'<h3 class="bm-h" style="border-color:{color_css}">{E(nombre_pais)}: el arsenal</h3>'
                 f'<div class="sub-mini">El nombre de cada arma en servicio, por familia. Los íconos son los del registro de '
                 f'equipo de Ginebra.</div>{ars}'
                 + (f'<h3 style="color:{color_css}">Vistas de servicio</h3>{mods}' if mods else ""),
                 "extra ej", nombre_pais, "Ejércitos")
    for fam, _ in FAMILIAS:
        nom = (nombres.get(tag) or {}).get(fam)
        if nom:
            libro.registrar(nom["es"], n + 1)


def comparativa(libro, nombres: dict, tags: list[str], nombre_corto) -> None:
    fams = [("rifle", "Fusil"), ("medium_tank", "Tanque medio"), ("modern_tank", "Tanque moderno"),
            ("light_plane", "Caza"), ("destroyer", "Destructor"), ("capital", "Buque capital"), ("submarine", "Submarino")]
    cab = "".join(f"<th>{E(et)}</th>" for _, et in fams)
    filas = ""
    for t in tags:
        n = nombres.get(t) or {}
        filas += f"<tr><th>{E(nombre_corto(t))}</th>" + "".join(
            f"<td>{E(n[f]['es']) if f in n else '—'}</td>" for f, _ in fams) + "</tr>"
    n = libro.pagina('<h2 class="extra">El arsenal del mundo</h2><div class="sub-extra">Cómo se llama cada arma en cada '
                     'ejército: una tabla para reconocerlas en el campo y en los informes</div>'
                     f'<table class="cifras comparada"><thead><tr><th></th>{cab}</tr></thead><tbody>{filas}</tbody></table>',
                     "extra", "El arsenal del mundo", "Ejércitos")
    libro.indice.append(("Ejércitos", "El arsenal del mundo", n))


def folleto(libro, f: dict, nombres: dict, imagen_de, nombre_pais: str, color_css: str, grande: bool) -> str:
    """Un folleto técnico. Devuelve el html (las páginas las arma folletos())."""
    nombre = f.get("nombre") or ((nombres.get(f["pais"]) or {}).get(f.get("familia", "")) or {}).get("es") or f["tipo"]
    img = imagen_de(f["imagen"], 1400 if grande else 800)
    ficha = "".join(f"<tr><th>{E(k)}</th><td>{E(str(v))}</td></tr>" for k, v in f["ficha"].items())
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in f["texto"])
    f["_nombre"] = nombre
    return (f'<article class="folleto{" grande" if grande else ""}" style="--c:{color_css}">'
            f'<div class="fol-cab"><span class="fol-pais">{E(nombre_pais)}</span><h3>{E(nombre)}</h3>'
            f'<span class="fol-tipo">{E(f["tipo"])}</span></div>'
            + (f'<img class="fol-img" src="{img}">' if img else "")
            + f'<div class="fol-cuerpo"><table class="fol-ficha">{ficha}</table><div class="fol-texto">{texto}</div></div></article>')


def folletos(libro, mil: dict, nombres: dict, imagen_de, nombre_pais, color_de) -> None:
    unicos = [f for f in mil["folletos"] if f["imagen"].startswith("hd:") or f["clave"] == "centinela"]
    otros = [f for f in mil["folletos"] if f not in unicos]
    primero = True
    for f in unicos:
        cuerpo = folleto(libro, f, nombres, imagen_de, nombre_pais(f["pais"]), color_de(f["pais"]), True)
        cab = ('<h2 class="extra">Folletos técnicos</h2><div class="sub-extra">Las armas que definen a cada ejército, con sus '
               'datos de fábrica</div>') if primero else ""
        n = libro.pagina(cab + cuerpo, "extra", "Folletos técnicos", "Folletos")
        if primero:
            libro.indice.append(("Folletos", "Las armas únicas", n))
            libro.refs["folletos"] = n
            primero = False
        libro.registrar(f["_nombre"], n, principal=True)
    for i in range(0, len(otros), 2):
        par = otros[i:i + 2]
        cuerpo = "".join(folleto(libro, f, nombres, imagen_de, nombre_pais(f["pais"]), color_de(f["pais"]), False) for f in par)
        n = libro.pagina(f'<div class="folletos-par">{cuerpo}</div>', "extra", "Folletos técnicos", "Folletos")
        if i == 0:
            libro.indice.append(("Folletos", "Otros equipos", n))
        for f in par:
            libro.registrar(f["_nombre"], n, principal=True)


def soldados(libro, mil: dict, hd_tropa, nombre_pais) -> None:
    items = mil["soldados"]
    for i in range(0, len(items), 6):
        grupo = items[i:i + 6]
        figs = "".join(f'<figure class="soldado"><img src="{hd_tropa(f)}"><figcaption><b>{E(nombre_pais(t))}</b>{E(c)}'
                       f'</figcaption></figure>' for f, t, c in grupo if hd_tropa(f))
        cab = ('<h2 class="extra">Uniformes y soldados</h2><div class="sub-extra">El soldado de 2100, ejército por ejército, '
               'en láminas de campaña</div>') if i == 0 else ""
        n = libro.pagina(f'{cab}<div class="soldados">{figs}</div>', "extra", "Uniformes y soldados", "Uniformes")
        if i == 0:
            libro.indice.append(("Uniformes", "Uniformes y soldados", n))


def despieces(libro, mil: dict, hd_tropa, nombre_pais) -> None:
    """Láminas de despiece rotuladas, dos por página (2026-12-09)."""
    items = mil.get("despieces") or []
    for i in range(0, len(items), 2):
        figs = "".join(f'<figure class="despiece"><img src="{hd_tropa(f)}"><figcaption><b>{E(nom)}</b> '
                       f'<span class="desp-pais">{E(nombre_pais(t))}</span> {E(cap)}</figcaption></figure>'
                       for f, t, nom, cap in items[i:i + 2] if hd_tropa(f))
        cab = ('<h2 class="extra">Despieces</h2><div class="sub-extra">Cómo están hechos por dentro: láminas de despiece '
               'de los vehículos del siglo</div>') if i == 0 else ""
        n = libro.pagina(f'{cab}<div class="despieces">{figs}</div>', "extra", "Despieces", "Folletos")
        if i == 0:
            libro.indice.append(("Folletos", "Despieces", n))
        for _, _, nom, _ in items[i:i + 2]:
            libro.registrar(nom, n)


# ------------------------------------------------------------------------------------------- escenarios (2026-12-09)
AZUL_E, ROJO_E = "#1f6fae", "#c0392b"


def _linea(x) -> str:
    """Una línea del YAML que tenía "algo: otra cosa" y se leyó como mapa vuelve a ser texto."""
    if isinstance(x, dict):
        return "; ".join(f"{k}: {v}" for k, v in x.items())
    return str(x)


def _barras(filas: list) -> str:
    """La correlación de fuerzas: rubro, valor de cada bando y dos barras proporcionales."""
    out = ""
    for rubro, va, vb, na, nb in filas:
        m = max(float(na or 0), float(nb or 0)) or 1
        out += (f'<tr><th>{E(rubro)}</th><td class="va">{E(str(va))}<div class="bar a" style="width:{36 * float(na or 0) / m:.1f}mm"></div></td>'
                f'<td class="vb">{E(str(vb))}<div class="bar b" style="width:{36 * float(nb or 0) / m:.1f}mm"></div></td></tr>')
    return out


def escenario(libro, n_esc: int, e: dict, mapa: dict, svg_mapa, proyectar, H, bandera_de) -> None:
    A, B = e["A"], e["B"]
    premisa = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in e["premisa"])
    sup = "".join(f"<li>{E(_linea(s))}</li>" for s in e["supuestos"])
    fac = "".join(f"<li>{E(s)}</li>" for s in e["factores"])
    tabla = (f'<table class="esc-comp"><thead><tr><th></th><th class="va">{bandera_de(A["tag"])}{E(A["nombre"])}</th>'
             f'<th class="vb">{bandera_de(B["tag"])}{E(B["nombre"])}</th></tr></thead><tbody>{_barras(e["comparativa"])}</tbody></table>')
    n = libro.pagina(f'<div class="esc-n">Escenario {n_esc}</div><h2 class="extra">{E(e["titulo"])}</h2>'
                     f'<div class="sub-extra">{E(e["subtitulo"])}</div>'
                     f'<div class="esc-uno"><div class="cols-1">{premisa}</div><aside class="esc-sup"><h4>Supuestos de partida</h4>'
                     f'<ol>{sup}</ol></aside></div>'
                     f'<h3 class="esc-h">Correlación de fuerzas</h3>{tabla}<h3 class="esc-h">Factores que deciden</h3>'
                     f'<ul class="esc-fac">{fac}</ul>', "extra esc", "Escenarios hipotéticos", "Escenarios")
    libro.refs[f"escenario_{e['clave']}"] = n
    libro.indice.append(("Escenarios", e["titulo"], n))
    libro.registrar(e["titulo"], n, principal=True)
    # el teatro y las horas
    t = dict(e["teatro"], clave=f"esc{e['clave']}", bandos=[A["nombre"], B["nombre"]])
    svg, ley = H.mapa_campana(t, mapa, svg_mapa, proyectar, clase="cm-mapa esc-mapa", aspecto=184 / 105,
                              nota="Países pintados según su bando; fronteras de 2100")
    horas = "".join(f'<li><b>{E(h)}</b><span>{E(txt)}</span></li>' for h, txt in e["cronologia"])
    titulo_horas = "Las primeras 24 horas" if any(":" in h for h, _ in e["cronologia"]) else "Desarrollo de la campaña"
    libro.pagina(f'<h3 class="bm-h">{E(e["titulo"])}: el teatro de operaciones</h3>{svg}{ley}'
                 f'<h3 class="esc-h">{titulo_horas}</h3><ol class="esc-horas">{horas}</ol>',
                 "extra esc", "Escenarios hipotéticos", "Escenarios")
    # las fases (si hay) y los desenlaces
    lam = ""
    if e.get("fases"):
        b = {"clave": f"esc{e['clave']}", "titulo": e["titulo"], "guerra": "Escenario hipotético", "fecha": e["subtitulo"],
             "A": A, "B": B, "mapa": e["fases"]}
        lam = (H.mapa_batalla(b) + '<div class="bm-pie">Mapa esquemático del escenario: posiciones y recorridos aproximados. '
               f'En azul, {E(A["nombre"])}; en rojo, {E(B["nombre"])}.</div>')
    des = "".join(f'<div class="desenlace"><div class="pct"><b>{p} %</b><div class="pbar"><i style="width:{p}%"></i></div></div>'
                  f'<div><h4>{E(nom)}</h4><p>{E(txt)}</p></div></div>' for nom, p, txt in e["desenlaces"])
    cuerpo = (f'<h3 class="esc-h">Desenlaces posibles</h3><div class="desenlaces">{des}</div>'
              f'<aside class="bm-conse"><b>Conclusión de los analistas.</b> {E(" ".join(e["conclusion"].split()))}</aside>')
    if lam:
        libro.pagina(f'<h3 class="bm-h">{E(e["titulo"])}: fase por fase</h3>{lam}', "extra esc bm", "Escenarios hipotéticos",
                     "Escenarios")
    libro.pagina(f'<h3 class="bm-h">{E(e["titulo"])}: cómo podría terminar</h3>{cuerpo}', "extra esc", "Escenarios hipotéticos",
                 "Escenarios")


def escenarios(libro, esc: dict, mapa: dict, svg_mapa, proyectar, H, bandera_de) -> None:
    n = libro.pagina('<h2 class="extra">Escenarios hipotéticos</h2><div class="sub-extra">Cinco guerras que no ocurrieron, '
                     'como las ensayan los estados mayores</div>'
                     f'<p class="lede">{E(" ".join(esc["intro"].split()))}</p>'
                     '<ol class="esc-lista">' + "".join(f'<li><b>{E(e["titulo"])}</b>. {E(e["subtitulo"])}.</li>'
                                                        for e in esc["escenarios"]) + '</ol>',
                     "extra", "Escenarios hipotéticos", "Escenarios")
    libro.indice.append(("Escenarios", "Cómo leer un juego de guerra", n))
    for i, e in enumerate(esc["escenarios"], 1):
        escenario(libro, i, e, mapa, svg_mapa, proyectar, H, bandera_de)
