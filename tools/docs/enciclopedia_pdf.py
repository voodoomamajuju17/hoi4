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

    python -m tools.docs.enciclopedia_pdf      -> docs/enciclopedia_universal/Enciclopedia_Universal_2100_Tomo_{I..IV}.pdf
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
PDF = DOCS / "Enciclopedia_Universal_2100.pdf"          # el tomo único de antes (se borra al armar los cuatro)
ROMANO = {1: "I", 2: "II", 3: "III", 4: "IV", 5: "V"}


def pdf_tomo(n: int) -> Path:
    return DOCS / f"Enciclopedia_Universal_2100_Tomo_{ROMANO[n]}.pdf"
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
    "ZWM": "the Nejd: sand, empty glass towers, dead oil wells, technical trucks, caravans",
    "ZWB": "the Amazon warlords: rivers, gunboats, jungle villages, mist and green",
    "ZAN": "the Lawless Lands: walled prairie towns, grain silos turned into forts, pickup trucks, frontier",
    "ZJP": "the Shipyard Shogunate of Japan: navy steel, dock cranes, crimson rising-sun accents, Yokosuka",
    "ZAL": "the Albion Workers' Republic: red brick, tweed, coal smoke, brass, Manchester mills",
    "ZSG": "the Gaia Sanctuary: deep Amazon rainforest, mist, park rangers, shamans, rivers",
    "ZRD": "the Network, machines of 2110: black chrome, cyan light, frost, silos under an island",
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
        return img, self.nombre(ref), (cargo + (". " if cargo and lore else "") + recortar(lore, 110))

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
    """Hasta n caracteres, en frases enteras: nunca corta una frase por la mitad ni deja puntos suspensivos
    (2026-12-06: "hay texto que se corta en varios lugares"). Si la primera frase sola es larga, entra entera
    hasta 1,7 veces n; más larga, se corta en la última coma o punto y coma antes de n y se cierra con punto."""
    texto = " ".join(str(texto or "").split())
    if len(texto) <= n:
        return texto
    frases = re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«])", texto)
    out = ""
    for f in frases:
        if len(out) + len(f) + 1 > n:
            break
        out = f"{out} {f}".strip()
    if out:
        return out
    primera = frases[0]
    if len(primera) <= n * 1.7:
        return primera
    cortes = [m.start() for m in re.finditer(r"[,;:]\s|\s(?:y|pero|que)\s", primera[:n])]
    corte = primera[:cortes[-1]] if cortes else primera[:n].rsplit(" ", 1)[0]
    return corte.rstrip(" ,;:") + "."


def sin_numeros(desc: str) -> str:
    """La primera frase de la descripción de un foco, sin la parte de los bonos (+5% de esto...)."""
    frases = re.split(r"(?<=[.!?])\s+", " ".join(str(desc or "").split()))
    buenas = [f for f in frases if not re.search(r"[+\-]\d|\d+%|\d\.\d{3}|\bpoder político\b", f)]
    return recortar(" ".join(buenas[:2]) or (frases[0] if frases else ""), 95)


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


class Obra:
    """Lo que comparten los cuatro tomos: referencias, índice alfabético y términos con artículo propio."""
    def __init__(self) -> None:
        self.refs: dict[str, tuple[int, int]] = {}            # clave -> (tomo, página)
        self.entradas: dict[str, set[tuple[int, int]]] = {}   # término -> {(tomo, página)}
        self.principales: set[str] = set()


class _Refs(dict):
    """libro.refs[clave] = página: se guarda en la obra con el tomo."""
    def __init__(self, obra: Obra, tomo: int) -> None:
        super().__init__()
        self.obra, self.tomo = obra, tomo

    def __setitem__(self, k: str, n: int) -> None:
        self.obra.refs[k] = (self.tomo, n)

    def get(self, k, d=None):
        return self.obra.refs.get(k, d)


class Libro:
    def __init__(self, tomo: int = 1, obra: Obra | None = None) -> None:
        self.tomo = tomo
        self.obra = obra or Obra()
        self.paginas: list[str] = []
        self.indice: list[tuple[str, str, int]] = []
        self.secciones: list[str] = []          # orden de las pestañas
        self.refs = _Refs(self.obra, tomo)      # clave de artículo o de página -> número (para "Véase también")
        self.entradas = self.obra.entradas      # índice alfabético: término -> páginas
        self.principales = self.obra.principales  # los términos que tienen artículo propio (en negrita)

    def registrar(self, termino: str, pagina: int, principal: bool = False) -> None:
        termino = " ".join(str(termino or "").split())
        if not termino or termino[0].islower() or termino in ("—", "-"):
            return
        self.entradas.setdefault(termino, set()).add((self.tomo, pagina))
        if principal:
            self.principales.add(termino)

    def referencias(self) -> None:
        """Pone el número real en "p. ⟦p:clave⟧" (y en "⟦p:clave⟧" suelto): "p. 48", o "t. II, p. 48" si es de otro tomo."""
        def fmt(m: re.Match) -> str:
            t, n = self.obra.refs.get(m.group(1), (self.tomo, "?"))
            return f"p. {n}" if t == self.tomo else f"t. {ROMANO[t]}, p. {n}"
        self.paginas = [re.sub(r"(?:p\. )?⟦p:([A-Za-z_]+)⟧", fmt, pg) for pg in self.paginas]

    def pagina(self, cuerpo: str, clase: str = "", cabecera: str = "", pestana: str | None = None) -> int:
        n = len(self.paginas) + 1
        pie = "" if "portada" in clase else (f'<div class="pie"><span>{E(cabecera)}</span>'
                                             f'<span>Enciclopedia Universal del 2100 · Tomo {ROMANO[self.tomo]}</span><b>{n}</b></div>')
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


def datos_html(d: dict, bandera: str | None, ubicacion: str = "") -> str:
    etiquetas = [("capital", "Capital"), ("poblacion", "Población"), ("superficie", "Superficie"), ("pbi", "PBI"),
                 ("pbi_hab", "PBI por habitante"), ("moneda", "Moneda"), ("idiomas", "Lenguas"), ("gobierno", "Gobierno"),
                 ("jefe", "Jefe de Estado"), ("jefa", "Jefa de Estado"), ("fundacion", "Fundación"), ("lema", "Lema"),
                 ("fuerzas", "Fuerzas armadas")]
    filas = "".join(f"<tr><th>{E(et)}</th><td>{E(str(d[k]))}</td></tr>" for k, et in etiquetas if d.get(k))
    band = f'<img class="bandera" src="{bandera}">' if bandera else ""
    if ubicacion:
        band = f'<div class="ubic">{band}{ubicacion}</div>'
    return f'<div class="datos">{band}<h4>Datos</h4><table>{filas}</table></div>'


def articulo(libro: Libro, mod: Mod, a: dict, pedidos: list[dict], almanaque: str = "", nivel: int = 0,
             ubicacion: str = "", vease: str = "") -> int:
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
    if lam is None:                     # 2026-12-06: todas las tapas, en foto documental (no escenas de batalla)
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
          + f'<div class="dos"><div class="historia"><h3>Historia</h3>{historia}</div>{datos_html(a.get("datos") or {}, bandera, ubicacion)}</div>')
    n = libro.pagina(p1, "art", a["titulo"], a["seccion"])
    libro.paginas[-1] = libro.paginas[-1].replace('<section class="pagina art">', f'<section class="pagina art" style="{estilo}">')
    libro.indice.append((a["seccion"], a["titulo"], n))
    libro.refs[clave] = n
    libro.registrar(a["titulo"], n, principal=True)
    libro.registrar(capital_corta((a.get("datos") or {}).get("capital", "")), n)
    # página 2: quién manda, sus focos, cómo pelea, sabías que
    refs = a.get("retratos") or (mod.retratos_auto(tag) if tag else [])
    tarjetas, nombres_p2 = "", []
    for ref in refs[:4]:
        img, nom, epi = mod.retrato(ref)
        if not img:
            continue
        if not nom and "/" in ref:
            nom = (a.get("datos") or {}).get("jefe") or (a.get("datos") or {}).get("jefa") or ""
            epi = "Líder de la rebelión."
        cargo, _, lore = epi.partition(". ")
        nombres_p2.append(nom)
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
        lu = hd(f"unidad_{m}")
        img = imagen(lu, 700) if lu else imagen(f"modelos/{m}/vista.png", 700)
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
          + f'<aside class="sabias"><b>¿Sabías que…?</b> {E(" ".join(a.get("sabias", "").split()))}</aside></div>'
          + (f'<div class="vease"><b>Véase también:</b> {vease}</div>' if vease else ""))
    apretada = " ".join(f"apretada{i}" for i in range(1, nivel + 1))
    n2 = libro.pagina(p2, f"art b {apretada}".strip(), a["titulo"], a["seccion"])
    libro.paginas[-1] = libro.paginas[-1].replace(f'<section class="pagina art b {apretada}'.rstrip() + '">',
                                                  f'<section class="pagina art b {apretada}'.rstrip() + f'" style="{estilo}">')
    for nom in nombres_p2:
        libro.registrar(nom, n2)
    return n2


def nombre_modelo(m: str) -> str:
    tipo = m.split("_", 1)[1] if "_" in m else m
    tipo = re.sub(r"^(LIBERAL|VALHALLA|MERIDIAN|CRUZADA|GENERALES|COMUNA_ROJA|NACIONALISTAS|LIBRE|ORIENTE|LEGION_PERDIDA|"
                  r"REPUBLICA_ULTIMA|LIBERCULTO)_", "", tipo)
    nombres = {"infanteria": "Infantería", "tanque_medio": "Tanque medio", "caza": "Caza", "destructor": "Destructor",
               "acorazado": "Acorazado", "crucero_pesado": "Crucero pesado", "crucero_batalla": "Crucero de batalla", "technical": "Camioneta artillada",
               "tanque_chatarra": "Tanque de chatarra", "movil": "Infantería móvil", "artilleria": "Artillería",
               "gliptodonte": "Gliptodonte", "centinela_3": "Centinela III", "ala_de_obsidiana": "Ala de Obsidiana",
               "leviatan": "Leviatán de Malaca", "hijos_del_condor": "Hijos del Cóndor", "dragon_del_canal": "Dragón del Gran Canal",
               "kiboko": "Kiboko", "onagro": "Onagro", "mecha": "Mecha", "motorizada": "Infantería motorizada", "mecanizada": "Infantería mecanizada"}
    return nombres.get(tipo, tipo.replace("_", " ").capitalize())


# ------------------------------------------------------------------------------------------- páginas extra
TAPA_PROVISORIA = {2: "ZAN_portada", 3: None, 4: "APF_portada", 5: "batalla_kremenchuk"}   # mientras no llega portada_tomo_N


def portada(libro: Libro, ex: dict, cuentas: dict, pedidos: list[dict] | None = None) -> None:
    """La tapa de almanaque: el año grande arriba, el sello de la fecha de los datos y el sumario del tomo."""
    p, n = ex["portada"], libro.tomo
    t = (ex.get("tomos") or {}).get(n) or {}
    if n == 1:
        tapa = hd("portada_libro")
        img = imagen(tapa, 1600) if tapa else imagen(p["imagen"], 1600)
        sumario, sub, ed = p.get("sumario") or [], p["subtitulo"], p["edicion"]
    else:
        tapa = hd(f"portada_tomo_{n}") or (hd(TAPA_PROVISORIA[n]) if TAPA_PROVISORIA.get(n) else None)
        img = imagen(tapa, 1600) if tapa else imagen(t.get("imagen"), 1600)
        if hd(f"portada_tomo_{n}") is None and pedidos is not None:
            pedidos.append({"id": f"portada_tomo_{n}", "tipo": "tapa_tomo", "tomo": n, "titulo": t.get("titulo", "")})
        sumario, sub = t.get("sumario") or [], t.get("subtitulo", "")
        ed = f"Edición de Ginebra · Tomo {ROMANO[n]} de IV · Datos al 1 de enero de 2100"
    lista = "".join(f"<li>{E(str(x).format(**cuentas))}</li>" for x in sumario)
    titulo_tomo = (f'<div class="tomo-n">Tomo {ROMANO[n]}</div><div class="tomo-t">{E(t.get("titulo", ""))}</div>')
    libro.pagina(f'<div class="tapa"><img src="{img}">'
                 f'<div class="tapa-arriba"><div class="marca">{E(p.get("marca", ""))}</div><div class="ano">2100</div></div>'
                 f'<div class="sello">Datos al<b>1.º de enero</b>de 2100</div>'
                 f'<div class="tapa-texto"><div class="ed">{E(ed)}</div>{titulo_tomo}'
                 f'<h1>{E(p["titulo"])}</h1><p>{E(sub)}</p><ul class="sumario">{lista}</ul></div></div>', "portada")


def presentacion(libro: Libro, ex: dict, indice: list[tuple[str, str, int]], cuentas: dict) -> None:
    p, n = ex["presentacion"], libro.tomo
    t = (ex.get("tomos") or {}).get(n) or {}
    if n == 1:
        texto = "".join(f"<p>{E(' '.join(x.format(**cuentas).split()))}</p>" for x in p["texto"])
        titulo = p["titulo"]
    else:
        texto = f"<p>{E(' '.join(str(t.get('intro', '')).split()))}</p>"
        titulo = f"Tomo {ROMANO[n]}: {t.get('titulo', '')}"
    obra = "".join(f'<li><b>Tomo {ROMANO[k]}</b> {E(v.get("titulo", ""))}{" (este tomo)" if k == n else ""}</li>'
                   for k, v in (ex.get("tomos") or {}).items())
    texto += f'<h4 class="obra-t">La obra</h4><ul class="obra">{obra}</ul>'

    secciones: dict[str, list] = {}
    for sec, tit, n in indice:
        secciones.setdefault(sec, []).append((tit, n))
    ind = "".join(f'<h4>{E(s)}</h4><ul>' + "".join(f'<li><span>{E(t)}</span><b>{n}</b></li>' for t, n in lst) + "</ul>"
                  for s, lst in secciones.items())
    libro.pagina(f'<h2 class="extra">{E(titulo)}</h2><div class="presenta">{texto}</div>'
                 f'<div class="indice">{ind}</div>', "extra", "Presentación")


def mundo(libro: Libro, ex: dict, pedidos: list[dict] | None = None) -> None:
    m = ex["mundo"]
    secs = m["secciones"]
    lam = hd("mundo_2100")
    img = imagen(lam, 1500) if lam else imagen(m["imagen"], 1500)
    if lam is None and pedidos is not None:
        pedidos.append({"id": "mundo_2100", "tipo": "mundo"})
    s1 = "".join(f'<h3>{E(s["titulo"])}</h3><p>{E(" ".join(s["texto"].split()))}</p>' for s in secs[:2])
    s2 = "".join(f'<h3>{E(s["titulo"])}</h3><p>{E(" ".join(s["texto"].split()))}</p>' for s in secs[2:])
    libro.pagina(f'<h2 class="extra">{E(m["titulo"])}</h2><div class="sub-extra">{E(m["subtitulo"])}</div>'
                 f'<figure class="heroe grande"><img src="{img}"><figcaption>'
                 + ("La Tierra en 2100: las ocho meganaciones vistas desde la órbita, una noche cualquiera." if lam else
                    "Centinelas de la Comuna contra un Ala de Obsidiana de la Unión: la clase de choque que el siglo temía.")
                 + f'</figcaption></figure><div class="cols2">{s1}</div>',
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
            libro.registrar(str(nom), len(libro.paginas) + 1)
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
        libro.registrar(n, len(libro.paginas) + 1)
        img = imagen(f"ui/paneles/{panel[n]}/fuente/medidor_lleno.png", 260) if n in panel else None
        filas += (f'<div class="recurso">' + (f'<img src="{img}">' if img else '<div></div>')
                  + f'<div><h4>{E(n)}</h4><div class="quien">{E(q)}</div><p>{E(d)}</p></div></div>')
    libro.pagina(f'<h2 class="extra">{E(r["titulo"])}</h2><p class="lede">{E(" ".join(r["intro"].split()))}</p>'
                 f'<div class="recursos">{filas}</div>', "extra", "Recursos")


def guerra(libro: Libro, ex: dict, mod: Mod, mundo: list[dict] | None = None, arts: list[dict] | None = None) -> None:
    gu = ex["guerra"]
    img = imagen(gu["imagen"], 1500)
    texto = "".join(f"<p>{E(' '.join(t.split()))}</p>" for t in gu["texto"])
    # los ejércitos del 1 de enero de 2100: las fuerzas de cada artículo de un país que ya existe, y su arma única
    tabla = ""
    if mundo and arts:
        por = {p["clave"]: p for p in mundo}
        unicas: dict[str, list[str]] = {}
        for u in (mod.raw.get("unique_units") or {}).get("units") or []:
            unicas.setdefault(u["country"], []).append(u["name"]["spanish"])
        filas = "".join(f'<tr><td>{mini_bandera(por[a["clave"]])}</td><td>{E(a["titulo"])}</td>'
                        f'<td>{E(str((a.get("datos") or {}).get("fuerzas", "")))}</td>'
                        f'<td>{E(", ".join(unicas.get(a["clave"], [])) or "—")}</td></tr>'
                        for a in arts if por[a["clave"]]["existe"])
        tabla = ('<h3>Los ejércitos del 1 de enero de 2100</h3><table class="cifras monedas ejercitos"><thead><tr><th></th>'
                 f'<th>País</th><th>Fuerzas</th><th>Arma única</th></tr></thead><tbody>{filas}</tbody></table>')
    libro.pagina(f'<h2 class="extra">{E(gu["titulo"])}</h2><figure class="heroe grande"><img src="{img}"><figcaption>'
                 f'Un Gliptodonte del Imperio contra los cóndores del Reino del Sol.</figcaption></figure>'
                 f'<div class="cols2">{texto}</div>{tabla}', "extra", "La guerra en 2100")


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
    libro.refs["satelites"] = n
    libro.pagina(f'<div class="sats">{"".join(fichas[mitad - 2:])}</div>', "art b", "Los satélites", "Artículos de conjunto")
    for i, tag in enumerate(mod.subditos):
        pag = n if i < mitad - 2 else n + 1
        libro.registrar(mod.paises[tag]["name"]["spanish"], pag, principal=True)
        libro.registrar(((s.get("paises") or {}).get(tag) or {}).get("capital", ""), pag)
        if tag in lider:
            libro.registrar(lider[tag], pag)


def unidades(libro: Libro, mod: Mod, pedidos: list[dict] | None = None) -> None:
    us = (mod.raw.get("unique_units") or {}).get("units") or []
    fichas = []
    for u in us:
        lu = hd(f"unidad_{u['id']}")
        img = imagen(lu, 700) if lu else imagen(f"modelos/{u['id']}/vista.png", 700)
        if lu is None and pedidos is not None:
            pedidos.append({"id": f"unidad_{u['id']}", "tipo": "unidad", "unidad": u})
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
    libro.refs["unidades"] = n
    for i, u in enumerate(us):
        libro.registrar(u["name"]["spanish"], n if i < 4 else n + 1)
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
    vistos, tarjetas, mostrados = set(), "", []
    for c in mod.chars.values():
        if not c.get("leyenda") or c["country"] in vistos:
            continue
        img, nom, epi = mod.retrato(c["id"])
        if not img:
            continue
        mostrados.append(c["id"])
        vistos.add(c["country"])
        pais = mod.paises.get(c["country"], {}).get("name", {}).get("spanish", c["country"])
        tarjetas += f'<figure class="retrato ley"><img src="{img}"><figcaption><b>{E(nom)}</b><i>{E(pais)}</i>{E(recortar(epi, 120))}</figcaption></figure>'
    for cid in mostrados:
        libro.registrar(mod.nombre(cid), len(libro.paginas) + 1)
    libro.pagina('<h2 class="extra">Las Leyendas</h2><div class="sub-extra">Una de cada nación: los personajes que solo llegan '
                 'cuando su país está a su altura</div>' f'<div class="leyendas">{tarjetas}</div>', "extra", "Las Leyendas")


def glosario(libro: Libro, ex: dict) -> None:
    items = "".join(f'<dt>{E(t)}</dt><dd>{E(d)}</dd>' for t, d in ex["glosario"])
    for t, _ in ex["glosario"]:
        libro.registrar(t, len(libro.paginas) + 1)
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
                       "fundacion": d.get("fundacion", ""),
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
    for p in existen:
        libro.registrar(p["jefe"], len(libro.paginas) + 1)
    for p in nacen:
        libro.registrar(p["jefe"], len(libro.paginas) + 2)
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
        lu = hd(f"unidad_{fila[3]}") if len(fila) > 3 else None
        img = (imagen(lu, 500) if lu else imagen(f"modelos/{fila[3]}/vista.png", 500)) if len(fila) > 3 else None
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


# ------------------------------------------------------------------------------------------- obra de consulta
# "Podés agregar todo lo que consideres que haga falta" (2026-12-06): el mapa político y el de las alianzas, el mapa
# de ubicación de cada país, "Véase también", de dónde nacen los países, monedas y precios, el índice alfabético,
# la página de notas y la contratapa. El mapa sale de docs/enciclopedia_universal/mapa_2100.json
# (tools/docs/mapa_2100.py).
CORTO = {"EFE": "Imperio Ecofascista", "ASC": "Comuna", "FCU": "Unión Corporativa", "HSN": "Alta Mar",
         "NAS": "Reino del Sol", "SHD": "Directorio", "APF": "Federación Africana", "NRE": "Imperio Romano",
         "ZWE": "Eurasia", "ZWI": "Indostán", "ZWM": "Néyed", "ZWB": "Amazonas", "ZAN": "Tierras Sin Ley"}
# de quién nace cada país posible (para el árbol y "Véase también"); ZRD nace de todos
NACE_DE = {"CSL": "EFE", "ZSG": "ZWB", "VLH": "ASC", "MRD": "FCU", "CDM": "HSN", "ZJP": "HSN", "JUNTA": "NAS",
           "CRM": "SHD", "FNA": "APF", "KGO": "APF", "ORI": "NRE", "LGP": "NRE", "ZSL": "ZWM", "ZWE_ATOMICA": "ZWE",
           "ZAN_REPUBLICA": "ZAN", "ZAN_LIBERCULTO": "ZAN"}
VEASE_PARES = [("EFE", "ZSG"), ("ZSL", "LGP"), ("ZWM", "LGP"), ("ASC", "ZAL"), ("ZWE", "ZAN_LIBERCULTO")]
GRIS_MAPA = "#dcd7cc"


def rgb_css(c) -> str:
    return f"rgb({c[0]},{c[1]},{c[2]})"


def aclarar(c, f: float = 0.45) -> tuple[int, int, int]:
    return tuple(int(x + (255 - x) * f) for x in c)


def svg_mapa(mapa: dict, colores: dict[str, str], vista: tuple[float, float, float, float], encima: str = "",
             trazo: float = 0.3, clase: str = "mapa") -> str:
    """Un mapa SVG: los países de 2100 que caen en la vista, con su color (o gris), y lo que vaya encima."""
    x, y, w, h = vista
    caminos = "".join(f'<path d="{v["d"]}" fill="{colores.get(t, GRIS_MAPA)}"/>' for t, v in mapa["paises"].items()
                      if not (v["limites"][2] < x or v["limites"][0] > x + w or v["limites"][3] < y or v["limites"][1] > y + h))
    return (f'<svg class="{clase}" viewBox="{x:.1f} {y:.1f} {w:.1f} {h:.1f}" preserveAspectRatio="xMidYMid slice">'
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="#eef3f6"/>'
            f'<g fill-rule="evenodd" stroke="#fff" stroke-width="{trazo:.3f}" stroke-linejoin="round">{caminos}</g>'
            f'{encima}</svg>')


def vista_mundo(mapa: dict) -> tuple[float, float, float, float]:
    xs = [v["limites"][i] for v in mapa["paises"].values() for i in (0, 2)]
    ys = [v["limites"][i] for v in mapa["paises"].values() for i in (1, 3)]
    return min(xs) - 2, min(ys) - 2, max(xs) - min(xs) + 4, max(ys) - min(ys) + 4


def ubicacion_html(mapa: dict, clave: str, color_css: str) -> str:
    """El mapita de ubicación del recuadro de datos: el país (o la región donde nace) sobre sus vecinos."""
    region = mapa["paises"].get(clave) or mapa["nacen"].get(clave)
    if not region:
        return ""
    x0, y0, x1, y1 = region["caja"]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w, h = max(x1 - x0, 16) * 1.7 + 8, max(y1 - y0, 10) * 1.7 + 6
    aspecto = 33 / 20
    if w / h < aspecto:
        w = h * aspecto
    else:
        h = w / aspecto
    mundo = vista_mundo(mapa)
    w, h = min(w, mundo[2]), min(h, mundo[2] / aspecto)
    vista = (cx - w / 2, cy - h / 2, w, h)
    encima = (f'<path d="{region["d"]}" fill="{color_css}" fill-rule="evenodd" stroke="#fff" stroke-width="{w / 260:.3f}"/>'
              if clave not in mapa["paises"] else "")
    cap = mapa["capitales"].get(clave)
    if cap:
        encima += (f'<circle cx="{cap[0]}" cy="{cap[1]}" r="{w / 55:.2f}" fill="#111" stroke="#fff" '
                   f'stroke-width="{w / 200:.3f}"/>')
    colores = {clave: color_css} if clave in mapa["paises"] else {}
    return svg_mapa(mapa, colores, vista, encima, trazo=w / 300, clase="ubica")


def distancia_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    import math
    (l1, f1), (l2, f2) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]
    h = math.sin((f2 - f1) / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin((l2 - l1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def mapa_politico(libro: Libro, mapa: dict, mundo: list[dict], mod: Mod) -> None:
    from tools.docs.mapa_2100 import CAPITAL
    existen = [p for p in mundo if p["existe"]]
    colores = {p["clave"]: rgb_css(tuple((mod.paises.get(p["clave"]) or {}).get("color_rgb") or (150, 150, 150)))
               for p in existen}
    sats = [p for p in sorted(existen, key=alfa) if p["clave"] not in CORTO]
    numero = {p["clave"]: i for i, p in enumerate(sats, 1)}
    rot = ""
    for tag, nombre in CORTO.items():
        x, y = mapa["paises"][tag]["punto"]
        rot += (f'<text x="{x}" y="{y}" class="rot">{E(nombre.upper())}</text>')
    for tag, i in numero.items():
        x, y = mapa["paises"][tag]["punto"]
        rot += f'<circle cx="{x}" cy="{y}" r="3.1" class="num"/><text x="{x}" y="{y + 1.25}" class="numt">{i}</text>'
    svg = svg_mapa(mapa, colores, vista_mundo(mapa), rot, trazo=0.28, clase="mapa-grande")
    ley = "".join(f'<li><i style="background:{colores[p["clave"]]}"></i>{E(p["nombre"])}</li>'
                  for p in sorted((p for p in existen if p["clave"] in CORTO), key=alfa))
    ley_s = "".join(f'<li><i style="background:{colores[p["clave"]]}"></i><b>{numero[p["clave"]]}</b> {E(p["nombre"])}</li>'
                    for p in sats)
    megas = ["EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE"]
    cab = "".join(f"<th>{E(capital_corta(next(p['capital'] for p in mundo if p['clave'] == t)))}</th>" for t in megas)
    cab = cab.replace("ninguna fija", "Singapur")
    filas = ""
    for a in megas:
        nom = capital_corta(next(p["capital"] for p in mundo if p["clave"] == a)).replace("ninguna fija", "Singapur")
        celdas = "".join("<td>—</td>" if a == b else f"<td>{miles(round(distancia_km(CAPITAL[a], CAPITAL[b]), -2))}</td>"
                         for b in megas)
        filas += f"<tr><th>{E(nom)}</th>{celdas}</tr>"
    n = libro.pagina('<h2 class="extra">Mapa político del mundo</h2><div class="sub-extra">Al 1 de enero de 2100. Mapa '
                     'simplificado: las fronteras de hoy, pintadas del color de quien las tiene en 2100. Contornos: Natural Earth.</div>'
                     f'{svg}<div class="leyenda"><div><h4>Meganaciones y anarquías</h4><ul>{ley}</ul></div>'
                     f'<div><h4>Los satélites</h4><ul class="dos-col">{ley_s}</ul></div></div>'
                     '<h3>Distancias entre las capitales de las meganaciones</h3><div class="sub-mini">En kilómetros, '
                     f'en línea recta sobre la Tierra.</div><table class="cifras dist"><thead><tr><th></th>{cab}</tr></thead>'
                     f'<tbody>{filas}</tbody></table>', "extra", "Mapa político")
    libro.refs["mapa"] = n


def alianzas(libro: Libro, mapa: dict, mundo: list[dict], mod: Mod, alm: dict) -> None:
    facs = mod.raw["diplomacy"]["factions"] if "diplomacy" in mod.raw else []
    por = {p["clave"]: p for p in mundo}
    colores, filas, rot = {}, "", ""
    for f in facs:
        base = tuple((mod.paises.get(f["leader"]) or {}).get("color_rgb") or (120, 120, 120))
        for m in f["members"]:
            colores[m] = rgb_css(base if m == f["leader"] else aclarar(base))
        x, y = mapa["paises"][f["leader"]]["punto"]
        rot += f'<text x="{x}" y="{y}" class="rot">{E(f["name"]["spanish"].upper())}</text>'
        pob = sum(por[m]["pob"] or 0 for m in f["members"] if m in por)
        sup = sum(por[m]["sup"] or 0 for m in f["members"] if m in por)
        pbi = sum(por[m]["pbi"] or 0 for m in f["members"] if m in por)
        banderas = "".join(mini_bandera(por[m]) for m in f["members"] if m in por)
        filas += (f'<tr><td><b>{E(f["name"]["spanish"])}</b><br><span class="gris">{E(por[f["leader"]]["nombre"])} y '
                  f'{len(f["members"]) - 1} satélites</span></td><td>{banderas}</td>'
                  f'<td class="n">{miles(pob / 1e6)} millones</td><td class="n">{str(round(sup / 1e6, 1)).replace(".", ",")} M km²</td>'
                  f'<td class="n">{str(round(pbi / 1e12, 1)).replace(".", ",")} billones de CG</td></tr>')
    svg = svg_mapa(mapa, colores, vista_mundo(mapa), rot, trazo=0.28, clase="mapa-grande bajo")
    posibles = "".join(f'<li>{mini_bandera(por[t]) if t in por else ""}<b>{E(n)}.</b> {E(q)}</li>'
                       for n, t, q in alm.get("alianzas_posibles") or [])
    orgs = "".join(f"<tr><td><b>{E(n)}</b></td><td>{E(sede)}</td><td>{E(str(an))}</td><td>{E(q)}</td></tr>"
                   for n, sede, an, q in alm.get("organismos") or [])
    n = libro.pagina('<h2 class="extra">Las alianzas</h2><div class="sub-extra">Cada meganación con sus satélites, en una '
                     'alianza del juego. Las anarquías (en gris) no forman parte de ninguna: pelean solas.</div>'
                     f'{svg}<table class="cifras alis"><thead><tr><th>Alianza</th><th>Miembros</th><th>Población</th>'
                     f'<th>Superficie</th><th>Producto</th></tr></thead><tbody>{filas}</tbody></table>'
                     f'<h3>Las alianzas que pueden nacer</h3><ul class="posibles">{posibles}</ul>'
                     f'<h3>Los organismos internacionales</h3><table class="cifras orgs"><tbody>{orgs}</tbody></table>',
                     "extra", "Las alianzas")
    libro.refs["alianzas"] = n
    for f in facs:
        libro.registrar(f["name"]["spanish"], n)
    for nom, *_ in alm.get("alianzas_posibles") or []:
        libro.registrar(nom, n)
    for nom, *_ in alm.get("organismos") or []:
        libro.registrar(nom, n)


def nacen(libro: Libro, mundo: list[dict]) -> None:
    """De dónde nace cada país posible: el árbol de las naciones."""
    por = {p["clave"]: p for p in mundo}
    padres = list(dict.fromkeys(NACE_DE.values()))
    filas = ""
    for padre in padres + ["ZRD"]:
        hijos = [c for c, p in NACE_DE.items() if p == padre] if padre != "ZRD" else ["ZRD"]
        if padre == "ZRD":
            origen = '<div class="origen"><b>El mundo entero</b><span>en 2110</span></div>'
        else:
            origen = f'<div class="origen">{mini_bandera(por[padre], " grande")}<b>{E(por[padre]["nombre"])}</b></div>'
        tarjetas = "".join(
            f'<div class="hijo">{mini_bandera(por[c], " grande")}<div><b>{E(por[c]["nombre"])}</b>'
            f'<span>{E(str((por[c].get("fundacion") or "")))}</span><em>⟦p:{c}⟧</em></div></div>' for c in hijos)
        filas += f'<div class="rama">{origen}<div class="flecha">→</div><div class="hijos">{tarjetas}</div></div>'
    n = libro.pagina('<h2 class="extra">De dónde nacen los países</h2><div class="sub-extra">Los diecisiete países que '
                     'no existen el 1 de enero de 2100 y pueden nacer en la partida: de quién se separan y cómo. El '
                     'número es la página de su artículo.</div>' f'<div class="arbol">{filas}</div>',
                     "extra", "De dónde nacen los países")
    libro.refs["nacen"] = n


def monedas(libro: Libro, mundo: list[dict], arts: list[dict], alm: dict) -> None:
    por = {p["clave"]: p for p in mundo}
    cambio = alm.get("cambio") or {}
    filas = "".join(f'<tr><td>{mini_bandera(por[a["clave"]])}</td><td>{E(a["titulo"])}</td>'
                    f'<td class="n">{E(cambio.get(a["clave"], ["—"])[0])}</td><td class="gris">{E(cambio.get(a["clave"], ["", ""])[1])}</td></tr>'
                    for a in sorted(arts, key=lambda a: alfa({"nombre": a["titulo"]})))
    c = alm.get("canasta") or {}
    cab = "".join(f"<th>{E(x)}</th>" for x in c.get("ciudades") or [])
    canasta = "".join(f"<tr><td>{E(f[0])}</td>" + "".join(f'<td class="n">{E(str(v))}</td>' for v in f[1:]) + "</tr>"
                      for f in c.get("filas") or [])
    libro.pagina('<h2 class="extra">Monedas y precios</h2><div class="sub-extra">Cuánto vale un crédito de Ginebra (CG) en '
                 'la moneda de cada país, el 1 de enero de 2100.</div>'
                 '<table class="cifras monedas"><thead><tr><th></th><th>País</th><th>1 CG =</th><th></th>'
                 f'</tr></thead><tbody>{filas}</tbody></table>'
                 '<h3>La canasta del 2100</h3><div class="sub-mini">Lo que cuestan las cosas de todos los días, en CG.</div>'
                 f'<table class="cifras canasta"><thead><tr><th></th>{cab}</tr></thead><tbody>{canasta}</tbody></table>'
                 f'<p class="nota">{E(" ".join(str(c.get("nota", "")).split()))}</p>', "extra", "Monedas y precios")


def vease_html(clave: str, arts: list[dict], mod: Mod) -> str:
    """Las referencias cruzadas de un artículo, con el número de página como marca que se resuelve al final."""
    titulos = {a["clave"]: a["titulo"] for a in arts}
    rel: list[str] = []
    for hijo, padre in NACE_DE.items():
        if clave == padre:
            rel.append(hijo)
        if clave == hijo:
            rel.append(padre)
    for a, b in VEASE_PARES:
        if clave == a:
            rel.append(b)
        if clave == b:
            rel.append(a)
    items = [f"{E(titulos[r])} (p. ⟦p:{r}⟧)" for r in dict.fromkeys(rel) if r in titulos]
    if clave in ("EFE", "ASC", "FCU", "HSN", "NAS", "SHD", "APF", "NRE"):
        items += ["Los satélites (p. ⟦p:satelites⟧)", "Las alianzas (p. ⟦p:alianzas⟧)"]
    if any(u["country"] == clave for u in (mod.raw.get("unique_units") or {}).get("units") or []):
        items.append("Las unidades únicas (p. ⟦p:unidades⟧)")
    if clave in NACE_DE or clave == "ZRD":
        items.append("De dónde nacen los países (p. ⟦p:nacen⟧)")
    if len(items) < 5:
        items.append("Mapa político (p. ⟦p:mapa⟧)")
    # que entre en una línea, sin cortar: unas 135 letras a ese tamaño
    out: list[str] = []
    for it in items:
        if len(re.sub(r"<[^>]+>|⟦p:\w+⟧", "00", " · ".join(out + [it]))) > 135:
            break
        out.append(it)
    return " · ".join(out)


CARGOS = ("Generala", "General", "Mariscala", "Mariscal", "Almirante", "Coronel", "Comandante", "Presidenta", "Presidente",
          "Directora", "Director", "Emir", "Atamán", "Capitán", "Capitana", "Canciller", "Comisaria", "Comisario", "Custodia",
          "Portavoz", "Emperador", "Emperatriz", "Imperator", "Basileus", "Legado", "Jarl", "Rani", "Shōgun", "Sapa Inti",
          "Profeta-Presidente", "Doctora", "Doctor", "Diácono", "Gobernadora", "Gobernador", "Primera Ministra",
          "Primer Ministro", "Administrador", "Administradora", "Guardiana", "Guardián", "Lector", "Lectora", "Escaldo",
          "Cónsul", "Comandanta", "Teniente", "Mayor", "Capitán General", "Alta Guardiana", "Custodia Mayor", "Ministra",
          "Ministro", "Jueza", "Juez", "Hermana", "Hermano", "Madre", "Padre", "Profeta", "Directora Residente")


def entrada_indice(t: str) -> str:
    """Cómo se lee un término en el índice: 'La Liga de los Puertos' -> 'Liga de los Puertos, La';
    'General Martín Arregui' -> 'Martín Arregui (general)'."""
    m = re.match(r"^(El|La|Los|Las)\s+(.*)$", t)
    if m:
        return f"{m.group(2)}, {m.group(1)}"
    for c in sorted(CARGOS, key=len, reverse=True):
        if t.startswith(c + " ") and len(t) > len(c) + 3:
            resto = t[len(c) + 1:]
            if resto[:1].islower():                    # "Director de la Armonía Lin Wenzhao": queda como está
                return t
            return f"{resto} ({c.lower()})"
    return t


def paginas_de(lugares: set[tuple[int, int]]) -> str:
    """{(1, 12), (1, 40), (3, 5)} -> "I 12, 40 · III 5"."""
    por: dict[int, list[int]] = {}
    for t, n in sorted(lugares):
        por.setdefault(t, []).append(n)
    return " · ".join(f"{ROMANO[t]} " + ", ".join(str(n) for n in ns) for t, ns in por.items())


def indice_alfabetico(libro: Libro) -> None:
    import unicodedata

    def llave(t: str) -> str:
        t = re.sub(r"^(El|La|Los|Las)\s+", "", t)
        return unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()
    vistas = {t: entrada_indice(t) for t in libro.entradas}
    terminos = sorted(libro.entradas, key=lambda t: llave(vistas[t]))
    grupos: dict[str, list[str]] = {}
    for t in terminos:
        grupos.setdefault(llave(vistas[t])[:1].upper(), []).append(t)
    bloques = []
    for letra, ts in grupos.items():
        lis = "".join(f'<li>{"<b>" if t in libro.principales else ""}{E(vistas[t])}{"</b>" if t in libro.principales else ""}'
                      f'<span>{paginas_de(libro.entradas[t])}</span></li>' for t in ts)
        bloques.append(f'<h4>{letra}</h4><ul>{lis}</ul>')
    # páginas de tres columnas: unas 185 líneas en la primera (lleva el título) y 215 en las demás
    paginas, actual, cupo, usadas = [], [], 185, 0
    for letra, ts in grupos.items():
        lineas = 2 + sum(1 + (len(vistas[t]) + len(paginas_de(libro.entradas[t]))) // 34 for t in ts)
        if actual and usadas + lineas > cupo:
            paginas.append(actual)
            actual, cupo, usadas = [], 215, 0
        actual.append(bloques[list(grupos).index(letra)])
        usadas += lineas
    if actual:
        paginas.append(actual)
    for i, bl in enumerate(paginas):
        cab = ('<h2 class="extra">Índice alfabético</h2><div class="sub-extra">Países, personas, capitales, armas, alianzas, '
               'batallas, hechos y creencias de los cuatro tomos, con el tomo (en romanos) y las páginas donde aparecen. '
               'En negrita, los que tienen artículo propio.</div>') if i == 0 else ""
        libro.pagina(f'{cab}<div class="alfabetico">{"".join(bl)}</div>', "extra", "Índice alfabético")


def notas(libro: Libro) -> None:
    libro.pagina('<h2 class="extra">Notas</h2><div class="sub-extra">Para lo que el almanaque no sabe todavía: lo que pase '
                 'en su partida.</div><div class="renglones"></div>', "extra", "Notas")


def contratapa(libro: Libro, alm: dict) -> None:
    c = alm.get("contratapa") or {}
    img = imagen(c.get("imagen"), 1600)
    barras = "".join(f'<rect x="{x}" y="0" width="{w}" height="40"/>' for x, w in
                     ((i * 3 + (i * 7) % 3, 1 + (i * 5) % 3) for i in range(30)))
    libro.pagina(f'<div class="tapa"><img src="{img}"><div class="tapa-texto contra"><div class="ed">Enciclopedia '
                 f'Universal del 2100 · Tomo {ROMANO[libro.tomo]}</div><p>{E(" ".join(str(c.get("texto", "")).split()))}</p>'
                 f'<div class="precio"><svg class="barras" viewBox="0 0 96 48"><rect width="96" height="48" fill="#fff"/>'
                 f'<g transform="translate(3 3)" fill="#111">{barras}</g></svg><span>{E(str(c.get("precio", "")))}</span>'
                 '</div></div></div>', "portada")


# ------------------------------------------------------------------------------------------- pedidos de láminas
ESTILO_LAMINA = ("encyclopedia plate in the style of a 1990s visual reference encyclopedia: a crisp, realistic, "
                 "well-lit documentary photograph of the year 2100, rich detail, natural colours, no text, no letters, "
                 "no logos, no watermark; plausible near-future technology extrapolated from today's")
ESTILO_UNIDAD = ("encyclopedia plate of a military unit in the manner of a 1990s visual reference book (an "
                 "'Eyewitness'-style photograph): the unit alone, complete, standing still, seen in three-quarter front view "
                 "(ships and aircraft in clean side or three-quarter profile), photographed on a plain light studio floor "
                 "with a soft shadow, then cut out on a fully transparent background; even neutral light, true materials, "
                 "wear and markings; no scenery, no smoke, no action, no text, no readable letters or numbers, no watermark")
UNIDAD_DESC = {
    "EFE_gliptodonte": "The Glyptodon: a modern main battle tank grown in one piece from living bio-steel, its hull a domed "
                       "carapace of hexagonal plates like a giant prehistoric armadillo, green-bronze, one long main gun",
    "ZJP_mecha": "The Shogunate Mecha: a ten-metre two-legged armoured combat walker built in the Kanto shipyards, cockpit "
                 "in the torso, navy steel with crimson accents",
    "SHD_dragon_del_canal": "The Dragon of the Grand Canal: a barge-length railgun on a magnetic-levitation carriage that "
                            "floats over a short section of maglev track, jade green and steel grey",
    "HSN_leviatan": "The Leviathan of Malacca: a colossal 600-metre warship that is also a free port, with rail-gun "
                    "turrets, container cranes and a customs tower on deck, turquoise and white hull",
    "NAS_hijos_del_condor": "The Sons of the Condor: three Andean high-altitude airborne troopers standing in a row, gold "
                            "and red mountain uniforms, oxygen masks, parachute and glide harnesses, rifles slung",
    "NRE_onagro": "The Onager: a wheeled rocket-artillery truck with a 120-tube box launcher raised, crimson and gold "
                  "Roman eagle markings",
    "ASC_centinela": "The Sentinel: an uncrewed robotic armoured car with no windows and no hatches, sensor clusters "
                     "instead of a cockpit, red and white",
    "APF_kiboko": "The Kiboko: a low, wide amphibious armoured vehicle shaped like a hippopotamus, built for rivers, ochre "
                  "and cobalt",
    "FCU_ala_de_obsidiana": "The Obsidian Wing: a four-engine black strategic transport-bomber aircraft with a huge cargo "
                            "hold, silver and navy corporate livery without letters",
}
ESTILO_OBJETO = ("cut-out studio photograph of ONE real object for a visual encyclopedia: the object alone, centred, "
                 "lit from the top left with a soft shadow, on a fully transparent background, photographed straight on, "
                 "true materials and wear; no text, no readable letters or numbers, no watermark")


LAMINA_BATALLA = {
    "iguazu": "a column of armoured security vehicles of a private military company stopped on a jungle road near the "
              "Iguazú falls, a blown culvert in front of it, a few volunteers with hunting rifles and green armbands "
              "among the trees, spray of the falls in the distance.",
    "desaguadero": "night on Lake Titicaca: Andean militiamen in ponchos and modern helmets crossing in totora reed boats, "
                   "a bridge with a small town and trenches on the far shore lit by flares, snowy Andes behind.",
    "batam": "dawn in the Singapore strait: grey frigates and a drone tender cutting off dozens of fast pirate boats "
             "between green islands, container ships of a convoy in the background, drones in the sky.",
    "rio_amarillo": "the Yellow River plain flooding after a dyke was blown: brown water spreading over fields and "
                    "villages, an army column with trucks and artillery stranded on a raised road, seen from a height.",
    "trafford": "night in a Manchester industrial park, 2086: thousands of workers with hammers and banners entering a "
                "modern data centre, security drones above, a canal with an open swing bridge in the foreground.",
    "kremenchuk": "January, deep frost on the Dnieper: an armoured train firing from a long dam with a hydroelectric "
                  "station, infantry in winter gear crossing the frozen reservoir, huge concrete grain silos on the far bank.",
    "ayorou": "the Niger river at Ayorou in the dry season: armed pickup trucks bogged in the sand of a dry river bed, "
              "village militiamen firing from both banks among mango trees, wells and a market island behind.",
    "bosforo": "night crossing of the Bosporus at its narrowest point: assault boats with modern Roman legionaries "
               "(eagle standards, modern armour) below the Rumeli Hisarı fortress, the great suspension bridge above lit "
               "by flares.",
    "tabuk": "the Arabian desert near Tabuk: a burning water convoy on the track of the old Hejaz railway, pickup trucks "
             "racing away into the dunes, Roman-styled armoured vehicles and drones arriving from the oasis.",
}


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
    orden = {"mundo": 0, "tapa_tomo": 0, "portada": 1, "unidad": 2, "objeto_moneda": 3, "objeto_uniforme": 4, "batalla": 5}
    for p in sorted(pedidos, key=lambda p: orden.get(p["tipo"], 9)):
        if p["tipo"] == "mundo":
            desc = ("The opening plate of the chapter 'The world in 2100': planet Earth seen from orbit at night, the "
                    "Americas, Europe, Africa and Asia lit by the city lights of the eight megastates, a few bright "
                    "solar farms and dams visible, a thin blue atmosphere. Realistic, like a famous satellite photograph.")
            size, estilo, transp = "1600x900", ESTILO_LAMINA, "false"
        elif p["tipo"] == "tapa_tomo":
            desc = {2: ("The cover of volume II of a visual encyclopedia of the world in 2100, 'The other nations': a wide, "
                        "believable scene of a place without a state in 2100, such as a steppe railway junction with an "
                        "armoured train, grain silos and a market of traders from many peoples under a winter sky."),
                    3: ("The cover of volume III of a visual encyclopedia of the world in 2100, 'History': a museum-like "
                        "still life of the century, lit like a history book cover: a lapacho-wood crown, a Roman legionary "
                        "eagle in aluminium, a broken server blade with a hammer, a quipu, a ship's insurance ledger, on a "
                        "map table with the Paraná and the Yellow River."),
                    4: ("The cover of volume IV of a visual encyclopedia of the world in 2100, 'People and beliefs': a "
                        "crowd of very different people of 2100 in one believable public square (a priest of the Sun, an "
                        "Andean farmer, a Roman legionary off duty, an African council delegate, a Berlin nurse, a dock "
                        "worker of Singapore), documentary photograph, natural light."),
                    5: ("The cover of volume V of a visual encyclopedia of the world in 2100, 'Militaria': a museum hall of "
                        "military history of the year 2100, lit like a reference book cover: a cut-away living-armour tank, a "
                        "six-legged robotic scout vehicle, a Roman-styled legionary mannequin with modern armour, an Andean "
                        "paratrooper's oxygen helmet, a railgun shell on a stand, ship models in glass cases.")}[p["tomo"]]
            desc += " Leave the lower third darker and calm for the title."
            size, estilo, transp = "1240x1754 (vertical, proporción A4)", ESTILO_LAMINA, "false"
        elif p["tipo"] == "batalla":
            b = p["batalla"]
            desc = (f"A historical painting for the encyclopedia article on the {b['titulo']} ({b['fecha']}, {b['lugar']}), "
                    f"in the manner of the battle paintings reproduced in history atlases, but realistic and set in the "
                    f"2070s-2090s: {LAMINA_BATALLA.get(b['clave'], '')} No gore; the scene must be readable at a glance.")
            size, estilo, transp = "1600x900", ESTILO_LAMINA, "false"
        elif p["tipo"] == "unidad":
            u = p["unidad"]
            aspecto = ASPECTO.get(u["country"], "")
            desc = (f"{UNIDAD_DESC.get(u['id'], u['name'].get('english', u['id']))}. Same design as the unit's in-game 3D "
                    f"model (reference picture in the mod: assets/modelos/{u['id']}/vista.png). Colours and markings of "
                    f"{aspecto}.")
            size, estilo, transp = "1400x900", ESTILO_UNIDAD, "true"
        else:
            a, d = p["art"], p["art"].get("datos") or {}
            aspecto = ASPECTO.get(a["clave"], a["titulo"])
            if p["tipo"] == "portada":
                desc = (f"The opening photograph of the encyclopedia article on {a['titulo']} ({aspecto}). A calm, wide, "
                        f"documentary establishing shot, as a reference encyclopedia or a geographic magazine would print "
                        f"it: its capital ({d.get('capital', '')}) or its most characteristic landscape, with ordinary "
                        f"people, buildings, streets, transport and the signature infrastructure of the nation in 2100. "
                        f"It must tell the reader what the country IS, not what it fights: no battle, no explosions, no "
                        f"weapons being fired; soldiers only on parade or on guard, if at all.")
                size, estilo, transp = "1600x900", ESTILO_LAMINA, "false"
            elif p["tipo"] == "objeto_moneda":
                desc = (f"The money of {a['titulo']}: {d.get('moneda', '')}. A banknote, coin or token as it really "
                        f"circulates there in 2100, with the nation's emblems and colours ({aspecto}).")
                size, estilo, transp = "1024x1024", ESTILO_OBJETO, "true"
            else:
                desc = (f"The soldier's headgear and insignia of {a['titulo']} ({aspecto}): one helmet, cap or beret "
                        f"with its badge, as an object, believable and specific to this nation.")
                size, estilo, transp = "1024x1024", ESTILO_OBJETO, "true"
        bloques.append(f"ASSET_REQUEST\ntype: encyclopedia_plate\nid: {p['id']}\nfilename: {p['id']}.png\nsize: {size}\n"
                       f"style: {estilo}\ndescription: {desc}\ntransparent_background: {transp}\n")
    if not bloques:
        PEDIDO.unlink(missing_ok=True)
        return
    PEDIDO.write_text(
        f"# {len(bloques)} PEDIDOS - LÁMINAS DE LA ENCICLOPEDIA UNIVERSAL DEL 2100 (2026-12-08, los cuatro tomos)\n"
        "# 2026-12-08: la obra pasa a cuatro tomos. Faltan las tapas de los tomos II, III y IV y una lámina por cada\n"
        "# batalla del tomo III. Lo anterior (104 láminas) ya llegó.\n"
        "# Pedido: \"hay algunas imágenes que podrían ser reemplazadas por algo más enciclopédico, como en las\n"
        "# referencias, especialmente las unidades... la imagen tipo la de la portada del FCU está buenísima, pero ¿es\n"
        "# eso lo que pondrías en su artículo de enciclopedia?\". Reemplaza al pedido anterior. Trae:\n"
        "#  - la tapa del libro y la foto de apertura de \"El mundo en 2100\" (la Tierra de noche desde la órbita);\n"
        "#  - la foto de apertura de los 31 artículos: documental, el país como es (capital, paisaje, gente), no batallas;\n"
        "#  - las 9 unidades únicas como láminas de enciclopedia: la unidad sola, quieta, recortada, vista de tres cuartos;\n"
        "#  - dos objetos recortados por país: su moneda y el casco o gorra de sus soldados.\n"
        "# Mandámelas con el nombre de 'filename'; van a assets/enciclopedia/ y el PDF las usa solo.\n\n"
        + "\n".join(bloques), encoding="utf-8")


# ------------------------------------------------------------------------------------------- armado
CSS = (DOCS / "estilo.css")


def armar(niveles: dict[str, int] | None = None) -> list[tuple[int, Path, dict[int, str]]]:
    """Arma el html de los cuatro tomos. Devuelve, por tomo, la ruta y, para apretar lo que no entra, qué artículo
    está en cada página 2."""
    from tools.docs import enciclopedia_historia as H
    from tools.docs.mapa_2100 import proyectar
    niveles = niveles or {}
    mod = Mod()
    arts = []
    for f in ("articulos_1.yaml", "articulos_2.yaml", "articulos_3.yaml"):
        arts += yaml.safe_load((DOCS / f).read_text(encoding="utf-8"))["articulos"]
    ex = yaml.safe_load((DOCS / "extras.yaml").read_text(encoding="utf-8"))
    alm = yaml.safe_load((DOCS / "almanaque.yaml").read_text(encoding="utf-8"))
    hist = yaml.safe_load((DOCS / "historia.yaml").read_text(encoding="utf-8"))
    gente = yaml.safe_load((DOCS / "personas.yaml").read_text(encoding="utf-8"))
    cree = yaml.safe_load((DOCS / "creencias.yaml").read_text(encoding="utf-8"))
    import json
    mapa = json.loads((DOCS / "mapa_2100.json").read_text(encoding="utf-8"))
    mundo_ = mundo_almanaque(mod, arts, ex, alm)
    por_clave = {p["clave"]: p for p in mundo_}
    rk = {c: puestos(mundo_, c) for c in ("pob", "sup", "pbi")}
    cuentas = {"existen": sum(p["existe"] for p in mundo_),
               "nacen": sum(not p["existe"] for p in mundo_)}
    obra = Obra()
    libros = {n: Libro(n, obra) for n in (1, 2, 3, 4, 5)}
    pedidos: list[dict] = []
    paginas_2: dict[int, dict[int, str]] = {n: {} for n in libros}
    megas = [a for a in arts if a["seccion"] == "Las meganaciones"]
    otros = [a for a in arts if a["seccion"] != "Las meganaciones"]
    ALM = "El mundo y el almanaque"

    def extra(libro: Libro, seccion: str, titulo: str, f, *args) -> None:
        libro.indice.append((seccion, titulo, len(libro.paginas) + 1))
        f(libro, *args)

    def paises(libro: Libro, lista: list[dict]) -> None:
        total = cuentas["existen"]
        for a in lista:
            c = a["clave"]
            n2 = articulo(libro, mod, a, pedidos, almanaque_html(por_clave[c], rk, total), niveles.get(c, 0),
                          ubicacion_html(mapa, c, rgb_css(color(mod, c))), vease_html(c, arts, mod))
            paginas_2[libro.tomo][n2] = c

    # ---------------------------------------------------------------- tomo I: el mundo y las meganaciones
    L = libros[1]
    L.secciones = ["Las meganaciones", "Artículos de conjunto"]
    portada(L, ex, cuentas)
    L.pagina("", "reservada")                          # la presentación con el índice se escribe al final
    extra(L, ALM, "El mundo en 2100", mundo, ex, pedidos)
    extra(L, ALM, "Mapa político del mundo", mapa_politico, mapa, mundo_, mod)
    extra(L, ALM, "Las alianzas", alianzas, mapa, mundo_, mod, alm)
    extra(L, ALM, "Cronología", cronologia, ex)
    extra(L, ALM, "El año 2100, mes a mes", ano_mes_a_mes, alm, mundo_)
    extra(L, ALM, "Las ideas del siglo", ideologias, mod)
    extra(L, ALM, "Lo que mueve el mundo", recursos, ex)
    extra(L, ALM, "Banderas del mundo", banderas, mundo_)
    paises(L, megas)
    extra(L, ALM, "Los diez primeros", diez_primeros, mundo_)
    extra(L, ALM, "Las naciones en cifras", cifras, mundo_)
    extra(L, ALM, "Monedas y precios", monedas, mundo_, arts, alm)
    extra(L, ALM, "Récords del siglo", records, alm)
    extra(L, ALM, "Deportes y espectáculos", deportes, alm)

    # ---------------------------------------------------------------- tomo II: las otras naciones
    L = libros[2]
    L.secciones = list(dict.fromkeys(a["seccion"] for a in otros)) + ["Artículos de conjunto"]
    portada(L, ex, cuentas, pedidos)
    L.pagina("", "reservada")
    paises(L, otros)
    satelites(L, ex, mod)
    unidades(L, mod, pedidos)
    extra(L, "Artículos de conjunto", "De dónde nacen los países", nacen, mundo_)
    extra(L, "Artículos de conjunto", "Quién es quién", quien_es_quien, mundo_, mod)
    extra(L, "Artículos de conjunto", "Las Leyendas", leyendas, mod)

    # ---------------------------------------------------------------- tomo III: historia
    L = libros[3]
    L.secciones = ["Historia", "Las batallas", "La guerra"]
    portada(L, ex, cuentas, pedidos)
    L.pagina("", "reservada")
    H.epocas(L, hist)
    H.hechos(L, hist)
    for c in hist["campanas"]:
        H.campana(L, c, mapa, svg_mapa, proyectar)
    for b in hist["batallas"]:
        lam = hd(f"batalla_{b['clave']}")
        if lam is None:
            pedidos.append({"id": f"batalla_{b['clave']}", "tipo": "batalla", "batalla": b})
        H.batalla(L, b, imagen(lam, 1500) if lam else None)
    extra(L, "La guerra", "La guerra en 2100", guerra, ex, mod, mundo_, arts)

    # ---------------------------------------------------------------- tomo IV: personas y creencias
    L = libros[4]
    L.secciones = ["Personas", "Creencias", "Referencia"]
    portada(L, ex, cuentas, pedidos)
    L.pagina("", "reservada")

    def mini_tag(tag: str | None) -> str:
        p = por_clave.get(tag or "")
        return mini_bandera(p, "") if p else ""
    H.personas(L, gente, mod, imagen, mini_tag)
    poblacion = {p["clave"]: p["pob"] for p in mundo_ if p.get("existe") and p.get("pob")}
    H.creencias(L, cree, alm, poblacion, lambda t: CORTO.get(t) or (por_clave.get(t) or {}).get("nombre", t))
    extra(L, "Referencia", "Glosario", glosario, ex)

    # ---------------------------------------------------------------- tomo V: militaria (2026-12-09)
    from tools.docs import enciclopedia_militaria as M
    mil = yaml.safe_load((DOCS / "militaria.yaml").read_text(encoding="utf-8"))
    by_f = yaml.safe_load((REPO / "spec" / "17_research.yaml").read_text(encoding="utf-8"))["by_faction"]
    nombres_armas, herencia = by_f.get("names") or {}, by_f.get("inherit") or {}
    EXTRA_NOMBRE = {"ZAN": "Las anarquías", "ZAN_REPUBLICA": "La República Última", "ZRD": "La Red"}

    def nombre_pais(t: str) -> str:
        return EXTRA_NOMBRE.get(t) or (por_clave.get(t) or {}).get("nombre") or t

    def bandera_de(t: str) -> str:
        p = por_clave.get(t)
        return mini_bandera(p, "") if p else ""

    def color_de(t: str) -> str:
        return rgb_css(color(mod, t if t in mod.paises or t in COLOR else "ZAN"))

    def hd_tropa(f: str) -> str | None:
        p = REPO / "assets" / "enciclopedia" / "tropas" / f
        return imagen(p, 900, fondo_blanco=True) if p.exists() else None

    def imagen_de(ref: str, ancho: int) -> str | None:
        tipo, _, val = ref.partition(":")
        if tipo == "hd":
            p = hd(val)
            return imagen(p, ancho) if p else None
        if tipo == "tropas":
            p = REPO / "assets" / "enciclopedia" / "tropas" / val
            return imagen(p, ancho, fondo_blanco=True) if p.exists() else None
        return imagen(f"modelos/{val}/vista.png", ancho)
    L = libros[5]
    L.secciones = ["Ejércitos", "Doctrinas", "Folletos", "Uniformes"]
    portada(L, ex, cuentas, pedidos)
    L.pagina("", "reservada")
    M.portadilla_intro(L, mil)
    M.doctrinas(L, mil, nombre_pais, bandera_de)
    for e in mil["ejercitos"]:
        M.ejercito(L, e, REPO, nombres_armas, herencia, imagen, color_de(e["tag"]), nombre_pais(e["tag"]),
                   imagen(bandera_rel(mod, e["tag"]), 240, fondo_blanco=True) and
                   f'<img class="bandera" src="{imagen(bandera_rel(mod, e["tag"]), 240, fondo_blanco=True)}">' or "",
                   mil["soldados"], hd_tropa)
    M.comparativa(L, nombres_armas, [e["tag"] for e in mil["ejercitos"] if e["tag"] in nombres_armas],
                  lambda t: CORTO.get(t) or nombre_pais(t))
    M.folletos(L, mil, nombres_armas, imagen_de, nombre_pais, color_de)
    M.despieces(L, mil, hd_tropa, nombre_pais)
    M.soldados(L, mil, hd_tropa, nombre_pais)
    esc = yaml.safe_load((DOCS / "escenarios.yaml").read_text(encoding="utf-8"))
    from tools.docs import enciclopedia_historia as H
    from tools.docs.mapa_2100 import proyectar
    L.secciones.append("Escenarios")
    M.escenarios(L, esc, mapa, svg_mapa, proyectar, H, bandera_de)

    # el índice alfabético va al final del tomo IV, cuando ya están los cinco tomos
    extra(libros[4], "Referencia", "Índice alfabético de la obra", indice_alfabetico)

    # ---------------------------------------------------------------- cierre de cada tomo
    salida = []
    SALIDA.mkdir(parents=True, exist_ok=True)
    for n, L in libros.items():
        if len(L.paginas) % 2 == 0:                    # la contratapa tiene que caer en página par
            notas(L)
        contratapa(L, alm)
    for n, L in libros.items():
        L.referencias()
        hoja = Libro(n, obra)
        presentacion(hoja, ex, L.indice, cuentas)
        L.paginas[1] = hoja.paginas[0].replace("<b>1</b></div>", "<b>2</b></div>")
        html_txt = ('<!doctype html><html lang="es"><head><meta charset="utf-8">'
                    f'<title>Enciclopedia Universal del 2100 · Tomo {ROMANO[n]}</title>'
                    f'<style>{CSS.read_text(encoding="utf-8")}</style></head><body>' + "".join(L.paginas) + "</body></html>")
        pagina = SALIDA / f"enciclopedia_tomo_{ROMANO[n]}.html"
        pagina.write_text(html_txt, encoding="utf-8")
        salida.append((n, pagina, paginas_2[n]))
    escribir_pedidos(pedidos)
    print(" · ".join(f"tomo {ROMANO[n]}: {len(L.paginas)} páginas" for n, L in libros.items())
          + f" · {len(arts)} artículos de país, {len(pedidos)} láminas pedidas")
    return salida


def pdf(pagina: Path, solo_medir: bool = False, destino: Path | None = None) -> list[str]:
    """Imprime con el Chromium de Playwright (el de Node, tools/docs/imprimir_pdf.js). Devuelve las páginas que
    desbordan (número:píxeles). solo_medir: no escribe el PDF."""
    import json
    import subprocess
    r = subprocess.run(["node", str(REPO / "tools" / "docs" / "imprimir_pdf.js"), str(pagina), str(destino or PDF)]
                       + (["--medir"] if solo_medir else []), capture_output=True, text=True, check=True)
    return json.loads(r.stdout.strip().splitlines()[-1])


if __name__ == "__main__":
    niv: dict[str, int] = {}
    for _ in range(4):                                  # aprieta la página 2 de los artículos que no entran
        tomos = armar(niv)
        apretar = []
        for n, pag, segundas in tomos:
            apretar += [segundas[int(m.split(":")[0])] for m in pdf(pag, solo_medir=True) if int(m.split(":")[0]) in segundas]
        apretar = [c for c in apretar if niv.get(c, 0) < 3]
        if not apretar:
            break
        for c in apretar:
            niv[c] = niv.get(c, 0) + 1
        print("aprieto:", ", ".join(f"{c}={niv[c]}" for c in apretar))
    for n, pag, _ in tomos:
        malos = pdf(pag, destino=pdf_tomo(n))
        print(f"PDF: {pdf_tomo(n).relative_to(REPO)} ({pdf_tomo(n).stat().st_size // 1024} KB)")
        if malos:
            print(f"  tomo {ROMANO[n]}, páginas que desbordan:", ", ".join(malos))
    PDF.unlink(missing_ok=True)                          # el tomo único de antes
