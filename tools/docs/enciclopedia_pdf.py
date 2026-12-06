"""La Enciclopedia Universal del 2100 en PDF (2026-12-06).

Pedido: "una gran enciclopedia universal, con formato de referencias, con el lore que tenemos y todo los datos que
te vas a inventar vos, población, GDP, lo que haga falta. Muy completa, en formato PDF ... cada meganación, cada
anarquía, cada país posible en un artículo de 2 páginas. Los satélites todos aglomerados en un solo artículo. Y las
unidades únicas en otro artículo. Otras 10 páginas para que pongas lo que te parezca pertinente." (con fotos de
referencia: una enciclopedia visual de carpeta, de las de fascículos, con recortes y epígrafes). Después: "Ponele alma
de almanaque mundial" (cifras con fecha, puestos en el mundo, banderas, los diez primeros, quién es quién, el año mes
a mes con sus fiestas, récords, deportes y pestañas por sección).

Los textos y los datos inventados están en docs/enciclopedia_universal/*.yaml; lo demás sale del mod (personajes,
focos, unidades, ideologías, banderas) y las imágenes, del arte que ya llegó. Las láminas en alta que faltan se
piden en arte/pedidos_fijos/67_enciclopedia.txt y, al llegar, van a assets/enciclopedia/<id>.png y se usan solas.

    python -m tools.docs.enciclopedia_pdf      -> docs/enciclopedia_universal/Enciclopedia_Universal_2100.pdf
"""

from __future__ import annotations

import html
import re
import sys
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO))
DOCS = REPO / "docs" / "enciclopedia_universal"
SALIDA = REPO / "build" / "enciclopedia"
IMG = SALIDA / "img"
PDF = DOCS / "Enciclopedia_Universal_2100.pdf"
HD = REPO / "assets" / "enciclopedia"
PEDIDO = REPO / "arte" / "pedidos_fijos" / "67_enciclopedia.txt"

E = html.escape

# bandera de cada artículo que no es un país fijo (la del nombre cosmético)
BANDERA = {"CSL": "EFE/flags/EFE_LIBERAL.tga", "VLH": "ASC/flags/ASC_VALHALLA.tga", "MRD": "FCU/flags/FCU_MERIDIAN.tga",
           "CDM": "HSN/flags/HSN_CRUZADA.tga", "JUNTA": "NAS/flags/NAS_GENERALES.tga",
           "CRM": "SHD/flags/SHD_COMUNA_ROJA.tga", "FNA": "APF/flags/APF_NACIONALISTAS.tga",
           "KGO": "ZCO/flags/ZCO_LIBRE.tga", "ORI": "NRE/flags/NRE_ORIENTE.tga", "LGP": "ZWM/flags/ZWM_LEGION_PERDIDA.tga",
           "ZWE_ATOMICA": "ZWE/flags/ZWE.tga", "ZAN_REPUBLICA": "ZAN/flags/MN_REPUBLICA_ULTIMA.tga",
           "ZAN_LIBERCULTO": "ZAN/flags/MN_LIBERCULTO.tga"}
# color de la franja de cada artículo que no es un país (el resto sale de color_rgb)
COLOR = {"CSL": (117, 170, 219), "VLH": (120, 150, 175), "MRD": (230, 120, 20), "CDM": (40, 110, 220),
         "JUNTA": (60, 50, 45), "CRM": (200, 30, 30), "FNA": (40, 150, 80), "KGO": (110, 160, 40),
         "ORI": (150, 40, 110), "LGP": (176, 110, 60), "ZWE_ATOMICA": (120, 140, 40), "ZAN_REPUBLICA": (90, 110, 130),
         "ZAN_LIBERCULTO": (200, 160, 20)}
# cómo se ve cada uno, en inglés, para los pedidos de láminas
ASPECTO = {
    "EFE": "the Ecofascist Empire of the Southern Cone: living bio-steel armour, green uniforms, jaguars, forest and pampa",
    "ASC": "the Automated Socialist Commune of northern Europe: red and white, robotic factories, data centres, Baltic ports",
    "FCU": "the Corporate Union of North America: silver and navy, corporate towers, contractors, logos without letters",
    "HSN": "the High Seas Market Nation of Southeast Asia: turquoise and white, container ports, floating shipyards, warships",
    "NAS": "the Celestial Neo-Andean Kingdom: gold and red, solar temples on Andean terraces, condors, llamas, mountains",
    "SHD": "the Sino-Harmonic Directorate of China: jade green and steel grey, giant dams, canals, engineers",
    "APF": "the African Peoples' Federation: ochre, cobalt and green, village councils, rivers, solar farms, Lagos",
    "NRE": "the Neo-Roman Empire of the Mediterranean: crimson and gold, legions with modern armour, eagles, marble",
    "ZWE": "the warlords of Eurasia: armoured trains, grain silos, fur hats, frozen steppe and birch forests",
    "ZWI": "the warlords of Hindustan: saffron and dust, palaces of Rajputana, militias on motorbikes, crowded rivers",
    "ZWM": "the Desert Emirates: sand, empty glass towers, dead oil wells, technical trucks, caravans",
    "ZWB": "the Amazon warlords: rivers, gunboats, jungle villages, mist and green",
    "ZAN": "the Lawless Lands: walled prairie towns, grain silos turned into forts, pickup trucks, frontier",
    "ZJP": "the Shipyard Shogunate of Japan: navy steel, dock cranes, crimson rising-sun accents, Yokosuka",
    "ZAL": "the Albion Workers' Republic: red brick, tweed, coal smoke, brass, Manchester mills",
    "ZSG": "the Gaia Sanctuary: deep Amazon rainforest, mist, park rangers, shamans, rivers",
    "ZRD": "the Network, machines of 2113: black chrome, cyan light, frost, silos under an island",
    "ZSL": "New Seleucia in Babylon: royal purple and old gold, the anchor emblem, sand uniforms, date palms, canals",
    "CSL": "the Southern Cone Confederation: sky blue and white, ponchos over olive uniforms, pampas, Andes, River Plate",
    "VLH": "the Kingdom of Valhalla: Nordic pagan revival, grey wool, furs, rune knotwork on modern gear, fjords, burnt data centres",
    "MRD": "the Meridian Free Company: black and safety orange corporate security, factories, drones, Chicago",
    "CDM": "the Sea Cross: crusader navy of the Strait of Malacca, white crosses on grey warships, monks on deck",
    "JUNTA": "the Black Sun Junta: black uniforms, eclipse orange, an esoteric military order in the high Andes",
    "CRM": "the Red Commune of the Machine: red banners, code printed on walls, server rooms, the Yangtze",
    "FNA": "the African Nationalist Front: olive uniforms with many small national flags, the Sahel and the Nigerian delta",
    "KGO": "the Free Republic of Kongo: the Congo river, the Inga dams, militias with leopard-print scarves",
    "ORI": "the Eastern Roman Empire: Byzantine crimson and gold, Constantinople, Orthodox icons, Varangian guard",
    "LGP": "the Lost Legion: Roman deserters in the Arabian desert, red scarves, scutum shields, a frying pan standard",
    "ZWE_ATOMICA": "Atomic Eurasia: steppe under grey sky, old reactors, gas masks, bunkers",
    "ZAN_REPUBLICA": "the Last Republic: stoic walled prairie towns, plain wool coats, grain silos, citizens' militia",
    "ZAN_LIBERCULTO": "Liberculto in Kyiv: a church of the free market, neon, cyber-preachers on trams, drone factories",
}


# ------------------------------------------------------------------------------------------- imágenes
_HECHAS: dict[tuple, str | None] = {}


def imagen(rel: str | Path | None, ancho: int = 900, nombre: str | None = None, fondo_blanco: bool = False) -> str | None:
    """Convierte una imagen del mod (dds, tga, png, webp) a png/jpg en build/enciclopedia/img y devuelve su ruta
    relativa al html. None si no existe."""
    if not rel:
        return None
    clave = (str(rel), ancho, fondo_blanco)
    if clave in _HECHAS:
        return _HECHAS[clave]
    from PIL import Image
    src = Path(rel)
    if not src.is_absolute():
        src = REPO / "assets" / rel
    if not src.exists():
        _HECHAS[clave] = None
        return None
    try:
        im = Image.open(src)
        im.load()
    except Exception:   # noqa: BLE001 — una imagen rota no frena la enciclopedia
        _HECHAS[clave] = None
        return None
    im = im.convert("RGBA")
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    IMG.mkdir(parents=True, exist_ok=True)
    base = nombre or re.sub(r"[^A-Za-z0-9_.-]", "_", str(rel)).rsplit(".", 1)[0]
    transparente = im.getextrema()[3][0] < 250
    if transparente and not fondo_blanco:
        out = IMG / f"{base}_{ancho}.png"
        im.save(out, optimize=True)
    else:
        lienzo = Image.new("RGB", im.size, (255, 255, 255))
        lienzo.paste(im, mask=im.getchannel("A"))
        out = IMG / f"{base}_{ancho}.jpg"
        lienzo.save(out, quality=84, optimize=True)
    _HECHAS[clave] = f"img/{out.name}"
    return _HECHAS[clave]


def ancho_de(rel: str | None) -> int:
    from PIL import Image
    if not rel:
        return 0
    p = REPO / "assets" / rel
    try:
        return Image.open(p).width if p.exists() else 0
    except Exception:   # noqa: BLE001
        return 0


def hd(nombre: str) -> Path | None:
    for ext in ("png", "jpg", "jpeg", "webp"):
        p = HD / f"{nombre}.{ext}"
        if p.exists():
            return p
    return None


# ------------------------------------------------------------------------------------------- datos del mod
class Mod:
    def __init__(self) -> None:
        from tools.gen import specload
        self.raw = specload.load(REPO / "spec").raw
        self.chars = {c["id"]: c for c in self.raw["leaders"]["characters"]}
        self.trees = self.raw["focus_trees"]["trees"]
        paises = yaml.safe_load((REPO / "spec" / "02_countries.yaml").read_text(encoding="utf-8"))
        self.paises = {c["tag"]: c for g in paises.values() if isinstance(g, list) for c in g if isinstance(c, dict) and "tag" in c}
        self.subditos = [c["tag"] for c in paises.get("subjects") or []]
        dib = yaml.safe_load((REPO / "arte" / "iconos_descripciones.yaml").read_text(encoding="utf-8")) or {}
        self.dibujos = dib.get("iconos") or {}
        # espíritus: id -> (nombre, imagen relativa a assets)
        self.espiritus: dict[str, list[tuple[str, str]]] = {}
        ideas = yaml.safe_load((REPO / "spec" / "05_ideas.yaml").read_text(encoding="utf-8"))["countries"]
        for tag, e in ideas.items():
            if not isinstance(e, dict):
                continue
            for grupo in ("starting_ideas", "focus_ideas"):
                for i in e.get(grupo) or []:
                    if isinstance(i, dict) and not i.get("hidden") and "inteligencia" not in i["id"]:
                        rel = f"{tag}/ideas/{i['id']}.dds"
                        if (REPO / "assets" / rel).exists():
                            self.espiritus.setdefault(tag, []).append(((i.get("name") or {}).get("spanish", i["id"]), rel))
        for dm in (self.raw.get("decisions") or {}).get("dynamic_modifiers") or []:
            m = re.match(r"MEGANATIONS_([a-z]{3})_", dm["id"])
            clave = m.group(1).upper() if m else (dm.get("country") if dm["id"].startswith(f"{dm.get('country')}_mod_") else None)
            if not clave:
                continue
            rel = f"{dm.get('country') or 'MEGANATIONS'}/ideas/{dm['id']}.dds"
            if (REPO / "assets" / rel).exists():
                self.espiritus.setdefault(clave, []).append(((dm.get("name") or {}).get("spanish", dm["id"]), rel))

    def nombre(self, cid: str) -> str:
        c = self.chars.get(cid) or {}
        return (c.get("name") or {}).get("regnal", {}).get("spanish") or cid

    def retrato(self, ref: str) -> tuple[str | None, str, str]:
        """(imagen, nombre, epígrafe) de un personaje o de un retrato suelto (EFE/leaders/x.dds)."""
        if "/" in ref:
            return imagen(ref, 300), "", ""
        c = self.chars.get(ref)
        if not c:
            return None, ref, ""
        p = (c.get("portrait") or {}).get("path")
        base = Path(p).name if p else f"{ref}.dds"
        img = imagen(f"{c['country']}/leaders/{base}", 300)
        if img is None and (c.get("portrait") or {}).get("asset"):
            img = imagen(REPO / c["portrait"]["asset"], 300)
        roles = c.get("roles") or {}
        cargo = ("Jefe de Estado" if "country_leader" in roles else "Mariscal de campo" if "field_marshal" in roles
                 else "Almirante" if "navy_leader" in roles else "General" if "corps_commander" in roles
                 else "Asesor" if "advisor" in roles else "")
        if c.get("leyenda"):
            cargo = "Leyenda" + (f" · {cargo}" if cargo else "")
        lore = " ".join(str(c.get("lore") or "").split())
        return img, self.nombre(ref), (cargo + (". " if cargo and lore else "") + recortar(lore, 120))

    def retratos_auto(self, tag: str) -> list[str]:
        cs = [c for c in self.chars.values() if c.get("country") == tag and not c.get("leyenda")]
        lideres = [c["id"] for c in cs if "country_leader" in c.get("roles", {}) and c.get("recruit_in_history", True) is not False]
        resto = [c["id"] for c in cs for r in ("field_marshal", "navy_leader", "corps_commander") if r in c.get("roles", {})]
        ley = [c["id"] for c in self.chars.values() if c.get("country") == tag and c.get("leyenda")]
        orden = lideres[:2] + ley[:1] + resto
        vistos, out = set(), []
        for cid in orden:
            if cid not in vistos and self.retrato(cid)[0]:
                vistos.add(cid)
                out.append(cid)
        return out[:4]

    def focos(self, arbol: str | None, prefijos: list[str] | None = None, n: int = 6) -> list[dict]:
        """Los focos con pin propio de ese árbol, repartidos entre sus ramas (no los copiados de otra potencia)."""
        t = self.trees.get(arbol or "") or {}
        ramas = []
        for b in t.get("branches") or []:
            propios = [f for f in b["focuses"] if (REPO / "assets" / arbol / "goals" / f"{f['id']}.dds").exists()
                       and (not prefijos or f["id"].startswith(tuple(prefijos)))]
            if propios:
                ramas.append(propios)
        out, i = [], 0
        while len(out) < n and any(ramas):
            r = ramas[i % len(ramas)]
            if r:
                out.append(r.pop(0))
            i += 1
            if i > 200:
                break
        return out


def recortar(texto: str, n: int) -> str:
    texto = " ".join(str(texto or "").split())
    if len(texto) <= n:
        return texto
    corte = texto[:n].rsplit(" ", 1)[0].rstrip(",;:")
    return corte + "…"


def sin_numeros(desc: str) -> str:
    """La primera frase de la descripción de un foco, sin la parte de los bonos (+5% de esto...)."""
    frases = re.split(r"(?<=[.!?])\s+", " ".join(str(desc or "").split()))
    buenas = [f for f in frases if not re.search(r"[+\-]\d|\d+%|\d\.\d{3}|\bpoder político\b", f)]
    return recortar(" ".join(buenas[:2]) or (frases[0] if frases else ""), 105)


def color(mod: Mod, clave: str) -> tuple[int, int, int]:
    if clave in COLOR:
        c = COLOR[clave]
    else:
        c = tuple((mod.paises.get(clave) or {}).get("color_rgb") or (90, 90, 90))
    # oscurecido para que el blanco se lea encima
    lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
    f = 0.55 if lum > 150 else 0.75 if lum > 90 else 1.0
    return tuple(int(x * f) for x in c)


# ------------------------------------------------------------------------------------------- páginas
# las pestañas del canto (índice de uñero, como en las enciclopedias de referencia): un color por sección
COLOR_PESTANA = ("#7a1f1f", "#8a5a14", "#1f5a3a", "#1f3f7a", "#5a2a6a", "#444444")


class Libro:
    def __init__(self) -> None:
        self.paginas: list[str] = []
        self.indice: list[tuple[str, str, int]] = []
        self.secciones: list[str] = []          # orden de las pestañas

    def pagina(self, cuerpo: str, clase: str = "", cabecera: str = "", pestana: str | None = None) -> int:
        n = len(self.paginas) + 1
        pie = "" if "portada" in clase else (f'<div class="pie"><span>{E(cabecera)}</span>'
                                             f'<span>Enciclopedia Universal del 2100 · Almanaque mundial</span><b>{n}</b></div>')
        tab = ""
        if pestana:
            if pestana not in self.secciones:
                self.secciones.append(pestana)
            i = self.secciones.index(pestana)
            texto = re.sub(r"^(Las|Los) ", "", pestana)
            tab = (f'<div class="pestana {"izq" if n % 2 == 0 else "der"}" style="top:{48 + i * 38}mm;'
                   f'background:{COLOR_PESTANA[i % len(COLOR_PESTANA)]}">{E(texto[:1].upper() + texto[1:])}</div>')
        self.paginas.append(f'<section class="pagina {clase}">{tab}{cuerpo}{pie}</section>')
        return n


def datos_html(d: dict, bandera: str | None) -> str:
    etiquetas = [("capital", "Capital"), ("poblacion", "Población"), ("superficie", "Superficie"), ("pbi", "PBI"),
                 ("pbi_hab", "PBI por habitante"), ("moneda", "Moneda"), ("idiomas", "Lenguas"), ("gobierno", "Gobierno"),
                 ("jefe", "Jefe de Estado"), ("jefa", "Jefa de Estado"), ("fundacion", "Fundación"), ("lema", "Lema"),
                 ("fuerzas", "Fuerzas armadas")]
    filas = "".join(f"<tr><th>{E(et)}</th><td>{E(str(d[k]))}</td></tr>" for k, et in etiquetas if d.get(k))
    band = f'<img class="bandera" src="{bandera}">' if bandera else ""
    return f'<div class="datos">{band}<h4>Datos</h4><table>{filas}</table></div>'


def articulo(libro: Libro, mod: Mod, a: dict, pedidos: list[dict], almanaque: str = "", nivel: int = 0) -> int:
    """Las dos páginas de un país. nivel > 0 aprieta la página 2 cuando no entra (1: epígrafes de los retratos sin
    la biografía; 2: sin la fila de espíritus; 3: los focos sin descripción). Devuelve el número de la página 2."""
    clave = a["clave"]
    r, g, b = color(mod, clave)
    tag = clave if clave in mod.paises else None
    band_rel = BANDERA.get(clave) or (f"{clave}/flags/{clave}.tga" if tag else None)
    bandera = imagen(band_rel, 240, fondo_blanco=True)
    # portada: la lámina en alta si llegó; si no, la imagen del mod
    lam = hd(f"{clave}_portada")
    portada_rel = a.get("portada")
    grande = lam is not None or ancho_de(portada_rel) >= 900
    portada = imagen(lam, 1500) if lam else imagen(portada_rel, 1500 if grande else 420)
    if lam is None and not grande:
        pedidos.append({"id": f"{clave}_portada", "tipo": "portada", "art": a})
    for obj in ("objeto_moneda", "objeto_uniforme"):
        if hd(f"{clave}_{obj}") is None:
            pedidos.append({"id": f"{clave}_{obj}", "tipo": obj, "art": a})
    estilo = f"--c:rgb({r},{g},{b})"
    historia = "".join(f"<p>{E(' '.join(p.split()))}</p>" for p in a.get("historia") or [])
    fig = (f'<figure class="heroe{" grande" if grande else " chica"}"><img src="{portada}">'
           f'<figcaption>{E(a["titulo"])}: {E(a.get("subtitulo", ""))}.</figcaption></figure>') if portada else ""
    p1 = (f'<header class="franja"><div class="seccion">{E(a["seccion"])}</div><h1>{E(a["titulo"])}</h1>'
          f'<div class="sub">{E(a.get("subtitulo", ""))}</div></header>'
          + (f'{fig}<p class="lede">{E(" ".join(a["lede"].split()))}</p>' if grande else
             f'<div class="lede-fila"><p class="lede">{E(" ".join(a["lede"].split()))}</p>{fig}</div>')
          + f'<div class="dos"><div class="historia"><h3>Historia</h3>{historia}</div>{datos_html(a.get("datos") or {}, bandera)}</div>')
    n = libro.pagina(p1, "art", a["titulo"], a["seccion"])
    libro.paginas[-1] = libro.paginas[-1].replace('<section class="pagina art">', f'<section class="pagina art" style="{estilo}">')
    libro.indice.append((a["seccion"], a["titulo"], n))
    # página 2: quién manda, sus focos, cómo pelea, sabías que
    refs = a.get("retratos") or (mod.retratos_auto(tag) if tag else [])
    tarjetas = ""
    for ref in refs[:4]:
        img, nom, epi = mod.retrato(ref)
        if not img:
            continue
        if not nom and "/" in ref:
            nom = (a.get("datos") or {}).get("jefe") or (a.get("datos") or {}).get("jefa") or ""
            epi = "Líder de la rebelión."
        cargo, _, lore = epi.partition(". ")
        tarjetas += (f'<figure class="retrato"><img src="{img}"><figcaption><b>{E(nom)}</b>{E(cargo)}'
                     + (f'<span class="lore">. {E(lore)}</span>' if lore else "") + '</figcaption></figure>')
    focos = mod.focos(a.get("arbol"), a.get("prefijo"))
    pines = ""
    for f in focos:
        img = imagen(f"{a['arbol']}/goals/{f['id']}.dds", 220)
        pines += (f'<figure class="pin"><img src="{img}"><figcaption><b>{E(f["name"]["spanish"])}</b>'
                  f'<span class="desc">{E(sin_numeros((f.get("desc") or {}).get("spanish", "")))}</span></figcaption></figure>')
    modelos = ""
    for m in a.get("modelos") or []:
        img = imagen(f"modelos/{m}/vista.png", 700)
        if img:
            modelos += f'<figure class="modelo"><img src="{img}"><figcaption>{E(nombre_modelo(m))}</figcaption></figure>'
    espiritus = ""
    for nom, rel in (mod.espiritus.get(clave) or [])[:6]:
        img = imagen(rel, 160)
        if img:
            espiritus += f'<figure class="espiritu"><img src="{img}"><figcaption>{E(nom)}</figcaption></figure>'
    objetos = ""
    for obj, epi in (("objeto_moneda", (a.get("datos") or {}).get("moneda", "")), ("objeto_uniforme", "El uniforme")):
        p = hd(f"{clave}_{obj}")
        if p:
            objetos += f'<figure class="objeto"><img src="{imagen(p, 500)}"><figcaption>{E(str(epi))}</figcaption></figure>'
    p2 = ((f'<h3>Quién manda</h3><div class="retratos">{tarjetas}</div>' if tarjetas else "")
          + (f'<h3>Los momentos que lo definen</h3><div class="pines">{pines}</div>' if pines else "")
          + (f'<div class="caracter"><h3>Su carácter</h3><div class="espiritus">{espiritus}</div></div>' if espiritus else "")
          + almanaque
          + (f'<div class="fila-baja"><div><h3>Cómo pelea</h3><div class="modelos">{modelos}</div></div>'
             if modelos else '<div class="fila-baja"><div></div>')
          + (f'<div class="objetos">{objetos}</div>' if objetos else "")
          + f'<aside class="sabias"><b>¿Sabías que…?</b> {E(" ".join(a.get("sabias", "").split()))}</aside></div>')
    apretada = " ".join(f"apretada{i}" for i in range(1, nivel + 1))
    n2 = libro.pagina(p2, f"art b {apretada}".strip(), a["titulo"], a["seccion"])
    libro.paginas[-1] = libro.paginas[-1].replace(f'<section class="pagina art b {apretada}'.rstrip() + '">',
                                                  f'<section class="pagina art b {apretada}'.rstrip() + f'" style="{estilo}">')
    return n2


def nombre_modelo(m: str) -> str:
    tipo = m.split("_", 1)[1] if "_" in m else m
    tipo = re.sub(r"^(LIBERAL|VALHALLA|MERIDIAN|CRUZADA|GENERALES|COMUNA_ROJA|NACIONALISTAS|LIBRE|ORIENTE|LEGION_PERDIDA|"
                  r"REPUBLICA_ULTIMA|LIBERCULTO)_", "", tipo)
    nombres = {"infanteria": "Infantería", "tanque_medio": "Tanque medio", "caza": "Caza", "destructor": "Destructor",
               "acorazado": "Acorazado", "crucero_pesado": "Crucero pesado", "technical": "Camioneta artillada",
               "tanque_chatarra": "Tanque de chatarra", "movil": "Infantería móvil", "artilleria": "Artillería",
               "gliptodonte": "Gliptodonte", "centinela_3": "Centinela III", "ala_de_obsidiana": "Ala de Obsidiana",
               "leviatan": "Leviatán de Malaca", "hijos_del_condor": "Hijos del Cóndor", "dragon_del_canal": "Dragón del Gran Canal",
               "kiboko": "Kiboko", "onagro": "Onagro", "mecha": "Mecha"}
    return nombres.get(tipo, tipo.replace("_", " ").capitalize())


# ------------------------------------------------------------------------------------------- páginas extra
def portada(libro: Libro, ex: dict, cuentas: dict) -> None:
    """La tapa de almanaque: el año grande arriba, el sello de la fecha de los datos y el sumario de la edición."""
    p = ex["portada"]
    tapa = hd("portada_libro")
    img = imagen(tapa, 1600) if tapa else imagen(p["imagen"], 1600)
    sumario = "".join(f"<li>{E(str(t).format(**cuentas))}</li>" for t in p.get("sumario") or [])
    libro.pagina(f'<div class="tapa"><img src="{img}">'
                 f'<div class="tapa-arriba"><div class="marca">{E(p.get("marca", ""))}</div><div class="ano">2100</div></div>'
                 f'<div class="sello">Datos al<b>1.º de enero</b>de 2100</div>'
                 f'<div class="tapa-texto"><div class="ed">{E(p["edicion"])}</div>'
                 f'<h1>{E(p["titulo"])}</h1><p>{E(p["subtitulo"])}</p><ul class="sumario">{sumario}</ul></div></div>', "portada")


def presentacion(libro: Libro, ex: dict, indice: list[tuple[str, str, int]], cuentas: dict) -> None:
    p = ex["presentacion"]
    texto = "".join(f"<p>{E(' '.join(t.format(**cuentas).split()))}</p>" for t in p["texto"])
    secciones: dict[str, list] = {}
    for sec, tit, n in indice:
        secciones.setdefault(sec, []).append((tit, n))
    ind = "".join(f'<h4>{E(s)}</h4><ul>' + "".join(f'<li><span>{E(t)}</span><b>{n}</b></li>' for t, n in lst) + "</ul>"
                  for s, lst in secciones.items())
    libro.pagina(f'<h2 class="extra">{E(p["titulo"])}</h2><div class="presenta">{texto}</div>'
                 f'<div class="indice">{ind}</div>', "extra", "Presentación")


def mundo(libro: Libro, ex: dict) -> None:
    m = ex["mundo"]
    secs = m["secciones"]
    img = imagen(m["imagen"], 1500)
    s1 = "".join(f'<h3>{E(s["titulo"])}</h3><p>{E(" ".join(s["texto"].split()))}</p>' for s in secs[:2])
    s2 = "".join(f'<h3>{E(s["titulo"])}</h3><p>{E(" ".join(s["texto"].split()))}</p>' for s in secs[2:])
    libro.pagina(f'<h2 class="extra">{E(m["titulo"])}</h2><div class="sub-extra">{E(m["subtitulo"])}</div>'
                 f'<figure class="heroe grande"><img src="{img}"><figcaption>Centinelas de la Comuna contra un Ala de '
                 f'Obsidiana de la Unión: la clase de choque que el siglo temía.</figcaption></figure><div class="cols2">{s1}</div>',
                 "extra", "El mundo en 2100")
    ocho = "".join(f'<figure class="mini"><img src="{imagen(f"{t}/flags/{t}.tga", 200, fondo_blanco=True)}">'
                   f'<figcaption>{E(n)}</figcaption></figure>'
                   for t, n in (("ASC", "2058 · Brandeburgo"), ("FCU", "2063 · Nueva York"), ("NAS", "2068 · Cusco"),
                                ("HSN", "2070 · Malaca"), ("EFE", "2072 · Iguazú"), ("SHD", "2074 · Yangtsé"),
                                ("NRE", "2084 · Ostia"), ("APF", "2093 · Lagos")))
    img2 = imagen("menu/loading/02_ASC_baltic_port.dds", 1500)
    libro.pagina(f'<div class="cols2">{s2}</div><h3>Las ocho cartas fundacionales</h3><div class="ocho">{ocho}</div>'
                 f'<figure class="heroe grande" style="margin-top:5mm"><img src="{img2}"><figcaption>Un puerto báltico de la '
                 f'Comuna en 2100: grúas automáticas, barcos sin tripulación y un continente que se planifica.</figcaption></figure>',
                 "extra", "El mundo en 2100")


def cronologia(libro: Libro, ex: dict) -> None:
    filas = "".join(f'<li><b>{E(str(a))}</b><span>{E(t)}</span></li>' for a, t in ex["cronologia"])
    libro.pagina(f'<h2 class="extra">Cronología</h2><div class="sub-extra">Del Gran Deshilachamiento al fin del siglo</div>'
                 f'<ol class="crono">{filas}</ol>', "extra", "Cronología")


def ideologias(libro: Libro, mod: Mod) -> None:
    grupos = {"fascism": "Las restauraciones", "communism": "Los colectivismos", "democratic": "Los mercados",
              "neutrality": "Los mandatos"}
    out = ""
    for g in mod.raw["ideologies"]["groups"]:
        items = ""
        for t in g.get("types") or []:
            nom = ((t.get("loc") or {}).get("spanish") or (t.get("loc") or {}).get("name", {}).get("spanish")
                   if isinstance(t.get("loc"), dict) else None) or t["key"].replace("_", " ").capitalize()
            if isinstance(nom, dict):
                nom = nom.get("spanish") or t["key"]
            desc = (t.get("desc") or {}).get("spanish", "")
            quienes = [tg for tg, p in mod.paises.items() if p.get("ideology") == t["key"]]
            bands = "".join(f'<img class="mini-b" src="{imagen(f"{tg}/flags/{tg}.tga", 90, fondo_blanco=True)}" title="{E(tg)}">'
                            for tg in quienes[:9] if imagen(f"{tg}/flags/{tg}.tga", 90, fondo_blanco=True))
            items += f'<li><b>{E(str(nom))}.</b> {E(recortar(desc, 190))}<div class="usan">{bands}</div></li>'
        out += f'<div class="ideo"><h3>{E(grupos.get(g["key"], g["key"]))}</h3><ul>{items}</ul></div>'
    libro.pagina(f'<h2 class="extra">Las ideas del siglo</h2><div class="sub-extra">Las ideologías de 2100, por familia</div>'
                 '<p class="lede">Los viejos nombres (fascismo, comunismo, democracia) siguen en los manuales, pero en 2100 '
                 'nadie los usa: cada nación se armó alrededor de una idea propia. Las banderas muestran quién la profesa al '
                 'empezar el siglo.</p>'
                 f'<div class="ideologias">{out}</div>', "extra", "Ideologías")


def recursos(libro: Libro, ex: dict) -> None:
    r = ex["recursos"]
    panel = {"Bioacero": "EFE", "Cómputo": "ASC", "Dividendos": "FCU", "Peaje": "HSN", "Luz sagrada": "NAS",
             "Mandato del Cielo": "SHD", "Ubuntu": "APF", "Gloria": "NRE", "Giri": "ZJP"}
    filas = ""
    for n, q, d in r["lista"]:
        img = imagen(f"ui/paneles/{panel[n]}/fuente/medidor_lleno.png", 260) if n in panel else None
        filas += (f'<div class="recurso">' + (f'<img src="{img}">' if img else '<div></div>')
                  + f'<div><h4>{E(n)}</h4><div class="quien">{E(q)}</div><p>{E(d)}</p></div></div>')
    libro.pagina(f'<h2 class="extra">{E(r["titulo"])}</h2><p class="lede">{E(" ".join(r["intro"].split()))}</p>'
                 f'<div class="recursos">{filas}</div>', "extra", "Recursos")


def guerra(libro: Libro, ex: dict, mod: Mod) -> None:
    gu = ex["guerra"]
    img = imagen(gu["imagen"], 1500)
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in gu["texto"])
    libro.pagina(f'<h2 class="extra">{E(gu["titulo"])}</h2><figure class="heroe grande"><img src="{img}"><figcaption>'
                 f'Un Gliptodonte del Imperio contra los cóndores del Reino del Sol.</figcaption></figure>'
                 f'<div class="cols2">{texto}</div>', "extra", "La guerra en 2100")


def satelites(libro: Libro, ex: dict, mod: Mod) -> None:
    s = ex["satelites"]
    prot = {}
    md = (REPO / "docs" / "enciclopedia" / "SATELITES.md").read_text(encoding="utf-8")
    for tag, quien in re.findall(r"banderas/(\w+)\.png.*?\|[^|]*\|[^|]*\|\s*([^|]+?)\s*\|", md):
        prot[tag] = quien
    lider = {}
    for c in mod.chars.values():
        if "country_leader" in c.get("roles", {}) and c.get("recruit_in_history", True) is not False:
            lider.setdefault(c["country"], mod.nombre(c["id"]))
    fichas = []
    for tag in mod.subditos:
        p = mod.paises[tag]
        d = (s.get("paises") or {}).get(tag) or {}
        nota = d.get("nota") or ("Ver su artículo: República Obrera de Albión." if tag == "ZAL" else "")
        band = imagen(f"{tag}/flags/{tag}.tga", 160, fondo_blanco=True)
        fichas.append(f'<div class="sat"><img src="{band}"><div><h4>{E(p["name"]["spanish"])}</h4>'
                      f'<div class="quien">Protector: {E(prot.get(tag, "—"))}'
                      + (f' · Capital: {E(d["capital"])}' if d.get("capital") else "")
                      + (f' · {E(str(d["poblacion"]))}' if d.get("poblacion") else "") + "</div>"
                      + (f'<div class="quien">Gobierna: {E(lider[tag])}</div>' if tag in lider else "")
                      + f'<p>{E(nota)}</p></div></div>')
    mitad = (len(fichas) + 1) // 2
    n = libro.pagina(f'<header class="franja" style="--c:#444"><div class="seccion">Artículo de conjunto</div>'
                     f'<h1>Los satélites</h1><div class="sub">Veintiún países a la sombra de las meganaciones</div></header>'
                     f'<p class="lede">{E(" ".join(s["intro"].split()))}</p><div class="sats">{"".join(fichas[:mitad - 2])}</div>',
                     "art", "Los satélites", "Artículos de conjunto")
    libro.indice.append(("Artículos de conjunto", "Los satélites", n))
    libro.pagina(f'<div class="sats">{"".join(fichas[mitad - 2:])}</div>', "art b", "Los satélites", "Artículos de conjunto")


def unidades(libro: Libro, mod: Mod) -> None:
    us = (mod.raw.get("unique_units") or {}).get("units") or []
    fichas = []
    for u in us:
        img = imagen(f"modelos/{u['id']}/vista.png", 700)
        pais = mod.paises.get(u["country"], {}).get("name", {}).get("spanish", u["country"])
        lore = " ".join(str((u.get("lore") or {}).get("spanish", "")).split())
        fichas.append(f'<div class="unidad">' + (f'<img src="{img}">' if img else "")
                      + f'<div><h4>{E(u["name"]["spanish"])}</h4><div class="quien">{E(pais)}</div>'
                        f'<p>{E(recortar(lore, 330))}</p></div></div>')
    n = libro.pagina('<header class="franja" style="--c:#5a4630"><div class="seccion">Artículo de conjunto</div>'
                     '<h1>Las unidades únicas</h1><div class="sub">Las armas que solo una nación sabe fabricar</div></header>'
                     '<p class="lede">Cada meganación, y el Shogunato, tiene una unidad que nadie más puede investigar: solo se '
                     'la puede capturar. Son el orgullo de sus fábricas y el blanco preferido de los espías.</p>'
                     f'<div class="unidades">{"".join(fichas[:4])}</div>', "art", "Las unidades únicas",
                     "Artículos de conjunto")
    libro.indice.append(("Artículos de conjunto", "Las unidades únicas", n))
    libro.pagina(f'<div class="unidades">{"".join(fichas[4:])}</div>', "art b", "Las unidades únicas",
                 "Artículos de conjunto")


def cifras(libro: Libro, mundo: list[dict]) -> None:
    """La tabla de todos los países, por orden alfabético; los que pueden nacer, marcados."""
    filas = "".join(f'<tr{"" if p["existe"] else " class=nace"}><td>{E(p["nombre"])}{"" if p["existe"] else " †"}</td>'
                    f'<td>{E(capital_corta(p["capital"]))}</td><td class="n">{E(corto(p["pob_txt"]))}</td>'
                    f'<td class="n">{E(corto(p["sup_txt"]))}</td><td class="n">{E(corto(p["pbi_txt"]))}</td>'
                    f'<td class="n">{E(corto(p["hab_txt"]))}</td></tr>' for p in sorted(mundo, key=alfa))
    libro.pagina('<h2 class="extra">Las naciones en cifras</h2><div class="sub-extra">Todos los países, por orden alfabético. '
                 'Producto en créditos de Ginebra (CG). † País que puede nacer: datos del año en que nace.</div>'
                 '<div class="tabla"><table class="cifras todo"><thead><tr><th>País</th><th>Capital</th><th>Población</th>'
                 f'<th>Superficie</th><th>PBI</th><th>Por habitante</th></tr></thead><tbody>{filas}</tbody></table></div>',
                 "extra", "Las naciones en cifras")


def leyendas(libro: Libro, mod: Mod) -> None:
    vistos, tarjetas = set(), ""
    for c in mod.chars.values():
        if not c.get("leyenda") or c["country"] in vistos:
            continue
        img, nom, epi = mod.retrato(c["id"])
        if not img:
            continue
        vistos.add(c["country"])
        pais = mod.paises.get(c["country"], {}).get("name", {}).get("spanish", c["country"])
        tarjetas += f'<figure class="retrato ley"><img src="{img}"><figcaption><b>{E(nom)}</b><i>{E(pais)}</i>{E(recortar(epi, 120))}</figcaption></figure>'
    libro.pagina('<h2 class="extra">Las Leyendas</h2><div class="sub-extra">Una de cada nación: los personajes que solo llegan '
                 'cuando su país está a su altura</div>' f'<div class="leyendas">{tarjetas}</div>', "extra", "Las Leyendas")


def glosario(libro: Libro, ex: dict) -> None:
    items = "".join(f'<dt>{E(t)}</dt><dd>{E(d)}</dd>' for t, d in ex["glosario"])
    libro.pagina(f'<h2 class="extra">Glosario</h2><dl class="glosario">{items}</dl>', "extra", "Glosario")


# ------------------------------------------------------------------------------------------- almanaque
# "Ponele alma de almanaque mundial" (2026-12-06): cifras con fecha, puestos en el mundo, tablas, el año mes a
# mes, récords, quién es quién. Los datos de almanaque están en docs/enciclopedia_universal/almanaque.yaml.
MESES = ("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
         "noviembre", "diciembre")
# los países que existen al 1 de enero de 2100 (además de los satélites)
EXISTEN = ("EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE", "ZWE", "ZWI", "ZWM", "ZWB", "ZAN")
# en qué país de 2100 están hoy las ciudades de un país que todavía no nació
PADRE = {"ZJP": "HSN", "ZSG": "ZWB", "ZSL": "ZWM", "CSL": "EFE", "VLH": "ASC", "MRD": "FCU", "CDM": "HSN",
         "JUNTA": "NAS", "CRM": "SHD", "FNA": "APF", "KGO": "ZCO", "ORI": "NRE", "LGP": "ZWM", "ZWE_ATOMICA": "ZWE",
         "ZAN_REPUBLICA": "ZAN", "ZAN_LIBERCULTO": "ZWE"}
# la misma ciudad con otro nombre en el país que nace
MISMA_CIUDAD = {"Constantinopla": "Estambul", "Babilonia-Bagdad": "Bagdad"}


def cantidad(texto: str | None) -> float | None:
    """'1.050 millones' -> 1.05e9; '4,2 millones de km²' -> 4.2e6; '2,2 billones de CG' -> 2.2e12; None si no se mide."""
    t = str(texto or "")
    if not t or re.search(r"ningún|secreto|no medible|variable|no corresponde", t):
        return None
    m = re.search(r"(\d+(?:\.\d{3})*(?:,\d+)?)\s*(billones|billón|millones|millón|mil\b)?", t)
    if not m:
        return None
    n = float(m.group(1).replace(".", "").replace(",", "."))
    return n * {"billones": 1e12, "billón": 1e12, "millones": 1e6, "millón": 1e6, "mil": 1e3}.get(m.group(2) or "", 1)


def miles(n: float) -> str:
    return f"{round(n):,}".replace(",", ".")


def capital_corta(c: str) -> str:
    return str(c or "").split(" (")[0]


def corto(t: str) -> str:
    """Una cifra sin la aclaración de después ('3,4 millones de km² de tierra firme' -> '3,4 millones de km²')."""
    t = str(t or "")
    if t.startswith("ningún"):
        return "sin humanos"
    m = re.match(r"(.*?(?:km²|CG))(?=\s|$)", t)
    return m.group(1) if m else t


def alfa(p: dict) -> str:
    import unicodedata
    n = re.sub(r"^(El|La|Los|Las)\s+", "", p["nombre"])
    return unicodedata.normalize("NFD", n).encode("ascii", "ignore").decode().lower()


def bandera_rel(mod: Mod, clave: str) -> str | None:
    return BANDERA.get(clave) or (f"{clave}/flags/{clave}.tga" if clave in mod.paises else None)


def mini_bandera(p: dict, alto: str = "") -> str:
    img = imagen(p.get("bandera"), 90, fondo_blanco=True)
    return f'<img class="mini-b{alto}" src="{img}">' if img else ""


def protectores() -> dict[str, str]:
    md = (REPO / "docs" / "enciclopedia" / "SATELITES.md").read_text(encoding="utf-8")
    return dict(re.findall(r"banderas/(\w+)\.png.*?\|[^|]*\|[^|]*\|\s*([^|]+?)\s*\|", md))


def lideres(mod: Mod) -> dict[str, str]:
    out: dict[str, str] = {}
    for c in mod.chars.values():
        if "country_leader" in c.get("roles", {}) and c.get("recruit_in_history", True) is not False and not c.get("leyenda"):
            out.setdefault(c["country"], mod.nombre(c["id"]))
    return out


def mundo_almanaque(mod: Mod, arts: list[dict], ex: dict, alm: dict) -> list[dict]:
    """Todos los países del libro (los del 1 de enero de 2100 y los que pueden nacer) con sus cifras leídas."""
    paises = []
    for a in arts:
        d, c = a.get("datos") or {}, a["clave"]
        paises.append({"clave": c, "nombre": a["titulo"], "capital": d.get("capital", ""),
                       "existe": c in EXISTEN or c in mod.subditos, "pob_txt": d.get("poblacion", ""),
                       "sup_txt": d.get("superficie", ""), "pbi_txt": d.get("pbi", ""), "hab_txt": d.get("pbi_hab", ""),
                       "jefe": d.get("jefe") or d.get("jefa") or "—", "gobierno": d.get("gobierno", ""),
                       "bandera": bandera_rel(mod, c), "ficha": (alm.get("paises") or {}).get(c)})
    prot, jefes, vistos = protectores(), lideres(mod), {p["clave"] for p in paises}
    for tag in mod.subditos:
        if tag in vistos:
            continue
        sat = ((ex.get("satelites") or {}).get("paises") or {}).get(tag) or {}
        cf = (alm.get("satelites_cifras") or {}).get(tag) or {}
        paises.append({"clave": tag, "nombre": mod.paises[tag]["name"]["spanish"], "capital": sat.get("capital", ""),
                       "existe": True, "pob_txt": sat.get("poblacion", ""), "sup_txt": cf.get("superficie", ""),
                       "pbi_txt": cf.get("pbi", ""), "hab_txt": "", "jefe": jefes.get(tag, "—"),
                       "gobierno": f"Satélite · {prot.get(tag, '—')}", "bandera": f"{tag}/flags/{tag}.tga", "ficha": None})
    for p in paises:
        p["pob"], p["sup"], p["pbi"] = cantidad(p["pob_txt"]), cantidad(p["sup_txt"]), cantidad(p["pbi_txt"])
        if not p["hab_txt"] and p["pob"] and p["pbi"]:
            p["hab_txt"] = f"{miles(round(p['pbi'] / p['pob'] / 500) * 500)} CG"
        p["hab"] = cantidad(p["hab_txt"])
        vida = re.match(r"(\d+) años", str((p["ficha"] or {}).get("vida", "")))
        p["vida"] = float(vida.group(1)) if vida else None
    return paises


def puestos(mundo: list[dict], campo: str) -> dict[str, int | None]:
    """El puesto de cada país en el mundo del 1 de enero de 2100; para los que pueden nacer, el que tendrían."""
    existen = sorted((p for p in mundo if p["existe"] and p[campo] is not None), key=lambda p: -p[campo])
    out: dict[str, int | None] = {}
    for p in mundo:
        if p[campo] is None:
            out[p["clave"]] = None
        elif p["existe"]:
            out[p["clave"]] = existen.index(p) + 1
        else:
            out[p["clave"]] = 1 + sum(1 for q in existen if q[campo] > p[campo])
    return out


def almanaque_html(p: dict, rk: dict, total: int) -> str:
    """La ficha de almanaque de la página 2 de cada artículo."""
    f = p.get("ficha")
    if not f:
        return ""
    celdas = ""
    for campo, et in (("pob", "en población"), ("sup", "en superficie"), ("pbi", "en producto")):
        n = rk[campo].get(p["clave"])
        celdas += f'<div class="t"><b>{"N.º " + str(n) if n else "—"}</b><span>{et}</span></div>'
    for k, et in (("vida", "esperanza de vida"), ("alfa", "alfabetización"), ("urbana", "población urbana")):
        v, extra = str(f.get(k, "—")), ""
        m = re.match(r"(.*?) \((.*)\)$", v)
        if m:
            v, extra = m.group(1), f" ({m.group(2)})"
        celdas += f'<div class="t"><b>{E("—" if v == "no corresponde" else v)}</b><span>{E(et + extra)}</span></div>'
    cab = (f"Datos al 1 de enero de 2100 · puesto entre los {total} países del mundo" if p["existe"] else
           f"País por nacer: datos del año en que nace · el puesto que tendría entre los {total} de 2100")
    filas = (("Ciudades principales", "ciudades"), ("Creencias", "creencias"), ("Exporta", "exporta"), ("Importa", "importa"),
             ("Socios", "socios"), ("Fiesta nacional", "fiesta"), ("Punto más alto", "alto"), ("Río principal", "rio"))
    dl = "".join(f'<div><dt>{E(et)}</dt><dd>{E(str(f.get(k, "—")))}</dd></div>' for et, k in filas)
    return (f'<div class="alm"><div class="alm-cab"><b>Almanaque</b><span>{E(cab)} · Fuente: OEG</span></div>'
            f'<div class="alm-t">{celdas}</div><dl class="alm-dl">{dl}</dl></div>')


def ano_mes_a_mes(libro: Libro, alm: dict, mundo: list[dict]) -> None:
    """El año 2100 mes a mes, con las fiestas nacionales de cada mes al costado."""
    fiestas: dict[str, list] = {m: [] for m in MESES}
    sin_fecha = []
    for p in mundo:
        fi = str((p.get("ficha") or {}).get("fiesta", ""))
        m = re.match(r"(\d{1,2}) de (\w+), (.+)", fi)
        if m and m.group(2) in fiestas:
            fiestas[m.group(2)].append((int(m.group(1)), m.group(3), p))
        elif fi and fi != "no tiene":
            sin_fecha.append(f'{mini_bandera(p)}<b>{E(p["nombre"])}:</b> {E(fi)}')
    for dia, mes, texto in alm.get("dias_mundiales") or []:
        fiestas[mes].append((int(dia), texto, None))
    filas = ""
    for i, (mes, texto) in enumerate(alm["ano"]["meses"]):
        lis = "".join(f'<li><b>{d}</b>{mini_bandera(p) if p else "<span class=mundo>◉</span>"}{E(t)}'
                      + (f' <i>{E(p["nombre"])}</i>' if p else "") + "</li>"
                      for d, t, p in sorted(fiestas[MESES[i]], key=lambda x: x[0]))
        filas += (f'<div class="mes"><h4>{E(mes)}</h4><p>{E(texto)}</p>'
                  f'<ul>{lis or "<li class=nada>Sin fiestas nacionales.</li>"}</ul></div>')
    libro.pagina(f'<h2 class="extra">{E(alm["ano"]["titulo"])}</h2><div class="sub-extra">Lo que pasó y lo que se festeja, '
                 'del 1 de enero al 31 de diciembre. A la derecha, las fiestas nacionales de cada mes y los días '
                 '<span class="mundo">◉</span> mundiales.</div>'
                 f'<div class="meses">{filas}</div><div class="sin-fecha"><b>Fiestas sin fecha fija.</b> '
                 + " · ".join(sin_fecha) + "</div>", "extra", "El año 2100")


def banderas(libro: Libro, mundo: list[dict]) -> None:
    def grilla(lst: list[dict]) -> str:
        return "".join(f'<figure class="bnd"><img src="{imagen(p["bandera"], 200, fondo_blanco=True)}"><figcaption>'
                       f'<b>{E(p["nombre"])}</b>{E(capital_corta(p["capital"]))}</figcaption></figure>'
                       for p in sorted(lst, key=alfa) if imagen(p["bandera"], 200, fondo_blanco=True))
    existen = [p for p in mundo if p["existe"]]
    nacen = [p for p in mundo if not p["existe"]]
    libro.pagina('<h2 class="extra">Banderas del mundo</h2><div class="sub-extra">Por orden alfabético, con su capital</div>'
                 f'<h3>Los {len(existen)} países del 1 de enero de 2100</h3><div class="bnds">{grilla(existen)}</div>'
                 f'<h3>Los {len(nacen)} que pueden nacer</h3><div class="bnds">{grilla(nacen)}</div>',
                 "extra", "Banderas del mundo")


def diez_primeros(libro: Libro, mundo: list[dict]) -> None:
    existen = [p for p in mundo if p["existe"]]
    nombre = {p["clave"]: p for p in mundo}

    def tabla(titulo: str, filas: list[tuple[dict, str]]) -> str:
        lis = "".join(f'<li><b>{i}</b>{mini_bandera(p)}<span>{E(p["nombre"])}</span><em>{E(v)}</em></li>'
                      for i, (p, v) in enumerate(filas[:10], 1))
        return f'<div class="top"><h4>{E(titulo)}</h4><ol>{lis}</ol></div>'

    def por(campo: str, texto) -> list[tuple[dict, str]]:
        return [(p, texto(p)) for p in sorted((p for p in existen if p[campo]), key=lambda p: -p[campo])]

    # las ciudades: las de los países de hoy, más las de los que pueden nacer (en el país que las tiene hoy)
    ciudades: dict[str, tuple[float, dict]] = {}
    for p in mundo:
        dueno = p if p["existe"] else nombre.get(PADRE.get(p["clave"], ""))
        if not dueno or not p.get("ficha"):
            continue
        for item in str(p["ficha"].get("ciudades", "")).split("·"):
            m = re.match(r"\s*([A-ZÁÉÍÓÚÑ][^·]*?) (\d+(?:,\d+)?) M\s*$", item)
            if m:
                c = MISMA_CIUDAD.get(m.group(1), m.group(1))
                n = float(m.group(2).replace(",", "."))
                if n > ciudades.get(c, (0, None))[0]:
                    ciudades[c] = (n, dueno)
    top_c = sorted(ciudades.items(), key=lambda kv: -kv[1][0])[:10]
    lis_c = "".join(f'<li><b>{i}</b>{mini_bandera(d)}<span>{E(c)} <i>{E(d["nombre"])}</i></span>'
                    f'<em>{str(n).replace(".", ",").removesuffix(",0")} M</em></li>'
                    for i, (c, (n, d)) in enumerate(top_c, 1))
    cajas = (tabla("Los más poblados", por("pob", lambda p: corto(p["pob_txt"])))
             + tabla("Los más extensos", por("sup", lambda p: corto(p["sup_txt"])))
             + tabla("Las economías más grandes", por("pbi", lambda p: corto(p["pbi_txt"])))
             + tabla("Los más ricos por habitante", por("hab", lambda p: corto(p["hab_txt"])))
             + tabla("Donde más se vive", por("vida", lambda p: f'{p["vida"]:.0f} años'))
             + f'<div class="top"><h4>Las ciudades más grandes</h4><ol>{lis_c}</ol></div>')
    libro.pagina('<h2 class="extra">Los diez primeros</h2><div class="sub-extra">Los récords de los países al 1 de enero '
                 'de 2100. Fuente: Oficina de Estadística de Ginebra (OEG).</div>'
                 f'<div class="tops">{cajas}</div>', "extra", "Los diez primeros")


def quien_es_quien(libro: Libro, mundo: list[dict], mod: Mod) -> None:
    """Dos páginas: los países de 2100, y los que pueden nacer con las caras de los ocho que mandan en el mundo."""
    def tabla(titulo: str, lst: list[dict]) -> str:
        filas = "".join(f'<tr><td>{mini_bandera(p)}</td><td>{E(p["nombre"])}</td><td>{E(p["jefe"])}</td>'
                        f'<td>{E(capital_corta(p["capital"]))}</td><td>{E(p["gobierno"])}</td></tr>'
                        for p in sorted(lst, key=alfa))
        return (f'<table class="cifras quien"><caption>{E(titulo)}</caption><thead><tr><th></th><th>País</th>'
                f'<th>Jefe o jefa de Estado</th><th>Capital</th><th>Gobierno</th></tr></thead><tbody>{filas}</tbody></table>')
    existen = [p for p in mundo if p["existe"]]
    nacen = [p for p in mundo if not p["existe"]]
    libro.pagina('<h2 class="extra">Quién es quién</h2><div class="sub-extra">Quién manda en cada país al 1 de enero de 2100, '
                 'por orden alfabético</div>' + tabla(f"Los {len(existen)} países de 2100", existen), "extra", "Quién es quién")
    caras = ""
    for tag in EXISTEN[:8]:
        ids = mod.retratos_auto(tag)
        if not ids:
            continue
        img, nom, epi = mod.retrato(ids[0])
        pais = next((p["nombre"] for p in mundo if p["clave"] == tag), tag)
        caras += f'<figure class="retrato"><img src="{img}"><figcaption><b>{E(nom)}</b>{E(pais)}</figcaption></figure>'
    libro.pagina(tabla(f"Los {len(nacen)} que pueden nacer (quién manda el día que nacen)", nacen)
                 + f'<h3 class="ocho-t">Los ocho que mandan en el mundo</h3><div class="ocho-jefes">{caras}</div>',
                 "extra", "Quién es quién")


def records(libro: Libro, alm: dict) -> None:
    r = alm["records"]
    tarjetas = ""
    for fila in r["lista"]:
        titulo, quien, detalle = fila[:3]
        img = imagen(f"modelos/{fila[3]}/vista.png", 500) if len(fila) > 3 else None
        tarjetas += (f'<div class="rec">' + (f'<img src="{img}">' if img else "")
                     + f'<h4>{E(titulo)}</h4><div class="quien">{E(quien)}</div><p>{E(detalle)}</p></div>')
    libro.pagina(f'<h2 class="extra">{E(r["titulo"])}</h2><div class="sub-extra">Lo más grande, lo más caro, lo más raro '
                 f'del mundo en 2100</div><div class="recs">{tarjetas}</div>', "extra", "Récords del siglo")


def deportes(libro: Libro, alm: dict) -> None:
    d = alm["deportes"]
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in d["texto"])
    camp = "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in d["campeones"])
    visto = "".join(f"<tr><td>{i}. {E(t)} <i>({E(q)})</i></td><td>{E(x)}</td></tr>"
                    for i, (t, q, x) in enumerate(d.get("mas_visto") or [], 1))
    libro.pagina(f'<h2 class="extra">{E(d["titulo"])}</h2><div class="dep-fotos">'
                 f'<figure><img src="{imagen(d["imagen"], 900)}"><figcaption>La final de la Copa de las Malvinas, vista desde una casa del Imperio.</figcaption></figure>'
                 f'<figure><img src="{imagen(d["imagen2"], 900)}"><figcaption>Rock pirata en la cubierta de un '
                 f'portacontenedores, frente a Sídney.</figcaption></figure></div><div class="cols2">{texto}</div>'
                 f'<h3>Los campeones del año</h3><table class="cifras campeones"><tbody>{camp}</tbody></table>'
                 + (f'<h3>Lo más visto del año en las pantallas</h3><table class="cifras campeones"><tbody>{visto}</tbody></table>'
                    if visto else ""), "extra", "Deportes y espectáculos")


# ------------------------------------------------------------------------------------------- pedidos de láminas
ESTILO_LAMINA = ("encyclopedia plate in the style of a 1990s visual reference encyclopedia: a crisp, realistic, "
                 "well-lit documentary photograph of the year 2100, rich detail, natural colours, no text, no letters, "
                 "no logos, no watermark; plausible near-future technology extrapolated from today's")
ESTILO_OBJETO = ("cut-out studio photograph of ONE real object for a visual encyclopedia: the object alone, centred, "
                 "lit from the top left with a soft shadow, on a fully transparent background, photographed straight on, "
                 "true materials and wear; no text, no readable letters or numbers, no watermark")


def escribir_pedidos(pedidos: list[dict]) -> None:
    bloques = []
    if hd("portada_libro") is None:
        bloques.append("ASSET_REQUEST\ntype: encyclopedia_plate\nid: portada_libro\nfilename: portada_libro.png\n"
                       "size: 1240x1754 (vertical, proporción A4)\n"
                       f"style: {ESTILO_LAMINA}\n"
                       "description: The cover of a visual encyclopedia of the world in 2100. A dramatic montage in one "
                       "believable scene: a globe or a world map table in the foreground, behind it the symbols of the eight "
                       "megastates of 2100 (a living green armoured tank, a robotic factory, corporate towers, a giant "
                       "warship, an Andean solar temple, a huge dam, a council in an African stadium, a Roman legion with "
                       "modern armour), under a dusk sky. Leave the lower third darker and calm for the title.\n"
                       "transparent_background: false\n")
    for p in pedidos:
        a, d = p["art"], p["art"].get("datos") or {}
        aspecto = ASPECTO.get(a["clave"], a["titulo"])
        if p["tipo"] == "portada":
            desc = (f"A wide establishing view that sums up {a['titulo']} ({aspecto}). Show its capital "
                    f"({d.get('capital', '')}) or its most typical landscape with people and the machines of 2100.")
            size, estilo, transp = "1600x1000", ESTILO_LAMINA, "false"
        elif p["tipo"] == "objeto_moneda":
            desc = (f"The money of {a['titulo']}: {d.get('moneda', '')}. A banknote, coin or token as it really "
                    f"circulates there in 2100, with the nation's emblems and colours ({aspecto}).")
            size, estilo, transp = "1024x1024", ESTILO_OBJETO, "true"
        else:
            desc = (f"The soldier's headgear and insignia of {a['titulo']} ({aspecto}): one helmet, cap or beret with "
                    f"its badge, as an object, believable and specific to this nation.")
            size, estilo, transp = "1024x1024", ESTILO_OBJETO, "true"
        bloques.append(f"ASSET_REQUEST\ntype: encyclopedia_plate\nid: {p['id']}\nfilename: {p['id']}.png\nsize: {size}\n"
                       f"style: {estilo}\ndescription: {desc}\ntransparent_background: {transp}\n")
    if not bloques:
        PEDIDO.unlink(missing_ok=True)
        return
    PEDIDO.write_text(
        f"# {len(bloques)} PEDIDOS - LÁMINAS DE LA ENCICLOPEDIA UNIVERSAL DEL 2100 (2026-12-06)\n"
        "# La enciclopedia ya está armada con el arte del mod; estas láminas la mejoran: una foto grande para los\n"
        "# artículos que solo tenían una imagen chica (portada), y dos objetos recortados por país, como en las\n"
        "# enciclopedias visuales de fascículos: su moneda y el casco o gorra de sus soldados.\n"
        "# Mandámelas con el nombre de 'filename'; van a assets/enciclopedia/ y el PDF las usa solo.\n\n"
        + "\n".join(bloques), encoding="utf-8")


# ------------------------------------------------------------------------------------------- armado
CSS = (DOCS / "estilo.css")


def armar(niveles: dict[str, int] | None = None) -> tuple[Path, dict[int, str]]:
    """Arma el html. Devuelve la ruta y, para apretar lo que no entra, qué artículo está en cada página 2."""
    niveles = niveles or {}
    mod = Mod()
    arts = []
    for f in ("articulos_1.yaml", "articulos_2.yaml", "articulos_3.yaml"):
        arts += yaml.safe_load((DOCS / f).read_text(encoding="utf-8"))["articulos"]
    ex = yaml.safe_load((DOCS / "extras.yaml").read_text(encoding="utf-8"))
    alm = yaml.safe_load((DOCS / "almanaque.yaml").read_text(encoding="utf-8"))
    mundo_ = mundo_almanaque(mod, arts, ex, alm)
    por_clave = {p["clave"]: p for p in mundo_}
    rk = {c: puestos(mundo_, c) for c in ("pob", "sup", "pbi")}
    cuentas = {"existen": sum(p["existe"] for p in mundo_),
               "nacen": sum(not p["existe"] for p in mundo_)}
    libro = Libro()
    libro.secciones = list(dict.fromkeys(a["seccion"] for a in arts)) + ["Artículos de conjunto"]
    ALM = "El mundo y el almanaque"

    def extra(titulo: str, f, *args) -> None:
        libro.indice.append((ALM, titulo, len(libro.paginas) + 1))
        f(libro, *args)

    portada(libro, ex, cuentas)
    libro.pagina("", "reservada")                      # la presentación con el índice se escribe al final
    extra("El mundo en 2100", mundo, ex)
    extra("Cronología", cronologia, ex)
    extra("El año 2100, mes a mes", ano_mes_a_mes, alm, mundo_)
    extra("Las ideas del siglo", ideologias, mod)
    extra("Lo que mueve el mundo", recursos, ex)
    extra("Banderas del mundo", banderas, mundo_)
    pedidos: list[dict] = []
    total = cuentas["existen"]
    paginas_2: dict[int, str] = {}
    for a in arts:
        n2 = articulo(libro, mod, a, pedidos, almanaque_html(por_clave[a["clave"]], rk, total), niveles.get(a["clave"], 0))
        paginas_2[n2] = a["clave"]
    satelites(libro, ex, mod)
    unidades(libro, mod)
    extra("La guerra en 2100", guerra, ex, mod)
    extra("Los diez primeros", diez_primeros, mundo_)
    extra("Las naciones en cifras", cifras, mundo_)
    extra("Quién es quién", quien_es_quien, mundo_, mod)
    extra("Récords del siglo", records, alm)
    extra("Deportes y espectáculos", deportes, alm)
    extra("Las Leyendas", leyendas, mod)
    extra("Glosario", glosario, ex)
    hoja = Libro()
    presentacion(hoja, ex, libro.indice, cuentas)
    libro.paginas[1] = hoja.paginas[0].replace("<b>1</b></div>", "<b>2</b></div>")
    html_txt = ('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Enciclopedia Universal del 2100</title>'
                f'<style>{CSS.read_text(encoding="utf-8")}</style></head><body>' + "".join(libro.paginas) + "</body></html>")
    SALIDA.mkdir(parents=True, exist_ok=True)
    pagina = SALIDA / "enciclopedia.html"
    pagina.write_text(html_txt, encoding="utf-8")
    escribir_pedidos(pedidos)
    print(f"{len(libro.paginas)} páginas, {len(arts)} artículos de país, {len(pedidos)} láminas pedidas, "
          f"{cuentas['existen']} países en 2100 y {cuentas['nacen']} por nacer")
    return pagina, paginas_2


def pdf(pagina: Path, solo_medir: bool = False) -> list[str]:
    """Imprime con el Chromium de Playwright (el de Node, tools/docs/imprimir_pdf.js). Devuelve las páginas que
    desbordan (número:píxeles). solo_medir: no escribe el PDF."""
    import json
    import subprocess
    r = subprocess.run(["node", str(REPO / "tools" / "docs" / "imprimir_pdf.js"), str(pagina), str(PDF)]
                       + (["--medir"] if solo_medir else []), capture_output=True, text=True, check=True)
    return json.loads(r.stdout.strip().splitlines()[-1])


if __name__ == "__main__":
    niv: dict[str, int] = {}
    for _ in range(4):                                  # aprieta la página 2 de los artículos que no entran
        pag, segundas = armar(niv)
        apretar = [segundas[int(m.split(":")[0])] for m in pdf(pag, solo_medir=True) if int(m.split(":")[0]) in segundas]
        apretar = [c for c in apretar if niv.get(c, 0) < 3]
        if not apretar:
            break
        for c in apretar:
            niv[c] = niv.get(c, 0) + 1
        print("aprieto:", ", ".join(f"{c}={niv[c]}" for c in apretar))
    malos = pdf(pag)
    print(f"PDF: {PDF.relative_to(REPO)} ({PDF.stat().st_size // 1024} KB)")
    if malos:
        print("páginas que desbordan:", ", ".join(malos))
