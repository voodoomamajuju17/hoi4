"""El mapa político del 1 de enero de 2100, para la Enciclopedia Universal (2026-12-06).

Pedido: "Podés agregar todo lo que consideres que haga falta" — a un almanaque mundial le faltaba el mapa.

El mod no dibuja mapas: reparte los states del mapa vanilla con las reglas de spec/08_territory.yaml (dueño de
1936, continente y states con nombre; ver tools/gen/emitters/territory.py). Como acá no está el juego instalado,
este script reproduce ese reparto sobre los países de hoy (Natural Earth 1:50m, dominio público, del paquete npm
world-atlas 2.0.2) y corta a mano los que el mod parte: los estados de las Llanuras y Alaska (Tierras Sin Ley),
el norte de Canadá, el noroeste de México, el sur y el centro-oeste de Brasil, Magallanes, Siberia y Kiev. Es un
mapa simplificado: las fronteras son las de hoy, no las de los states del juego.

Escribe docs/enciclopedia_universal/mapa_2100.json: el contorno proyectado (Natural Earth I) de cada país de 2100,
de las regiones donde nacen los países posibles, su superficie en km² y las capitales. La enciclopedia solo lee
ese archivo; este script hace falta únicamente para regenerarlo:

    npm pack world-atlas@2.0.2  (y descomprimirlo)      pip install shapely
    python -m tools.docs.mapa_2100 <carpeta>/package/countries-50m.json
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SALIDA = REPO / "docs" / "enciclopedia_universal" / "mapa_2100.json"

# país de hoy (nombre de Natural Earth) -> dueño el 1 de enero de 2100. Los que el mod parte van en PARTIDOS.
DUENO = {
    # Cono Sur y Andes
    "Uruguay": "EFE", "S. Geo. and the Is.": "EFE", "Falkland Is.": "PTA", "Paraguay": "YYG",
    "Peru": "NAS", "Bolivia": "NAS", "Ecuador": "NAS", "Colombia": "ZNG", "Panama": "ZNG",
    "Venezuela": "ZLL", "Guyana": "ZLL", "Suriname": "ZLL",
    # América del Norte, Central y Caribe
    "Puerto Rico": "FCU", "U.S. Virgin Is.": "FCU",
    "Honduras": "ZSE", "El Salvador": "ZSE", "Costa Rica": "ZSE", "Guatemala": "ZAN", "Nicaragua": "ZAN",
    "Cuba": "ZAF", "Haiti": "ZAF", "Dominican Rep.": "ZAF", "Jamaica": "ZAF", "Bahamas": "ZAF", "Belize": "ZAF",
    "Trinidad and Tobago": "ZAF", "Barbados": "ZAF", "Grenada": "ZAF", "Saint Lucia": "ZAF", "St. Vin. and Gren.": "ZAF",
    "Dominica": "ZAF", "Antigua and Barb.": "ZAF", "St. Kitts and Nevis": "ZAF", "Anguilla": "ZAF", "Montserrat": "ZAF",
    "British Virgin Is.": "ZAF", "Cayman Is.": "ZAF", "Turks and Caicos Is.": "ZAF", "Bermuda": "ZAF", "Aruba": "ZAF",
    "Curaçao": "ZAF", "Sint Maarten": "ZAF", "St-Martin": "ZAF", "St-Barthélemy": "ZAF", "St. Pierre and Miquelon": "ZAF",
    # Europa
    "Austria": "ASC", "Switzerland": "ASC", "Germany": "ASC", "Denmark": "ASC", "Norway": "ASC", "Sweden": "ASC",
    "Luxembourg": "ASC", "Belgium": "ASC", "Czechia": "ASC", "Liechtenstein": "ASC", "Greenland": "ASC",
    "Iceland": "ASC", "Faeroe Is.": "ASC",
    "Poland": "ZBC", "Slovakia": "ZBC", "Finland": "ZBC", "Åland": "ZBC", "Estonia": "ZBC", "Latvia": "ZBC", "Lithuania": "ZBC",
    "United Kingdom": "ZAL", "Ireland": "ZAL", "Isle of Man": "ZAL", "Jersey": "ZAL", "Guernsey": "ZAL", "Malta": "ZAL",
    "Italy": "NRE", "Greece": "NRE", "Albania": "NRE", "Slovenia": "NRE", "Croatia": "NRE", "Bosnia and Herz.": "NRE",
    "Serbia": "NRE", "Montenegro": "NRE", "Macedonia": "NRE", "Kosovo": "NRE", "Turkey": "NRE", "Monaco": "NRE",
    "San Marino": "NRE", "Vatican": "NRE",
    "Spain": "ZHI", "Portugal": "ZHI", "Andorra": "ZHI", "W. Sahara": "ZHI", "Eq. Guinea": "ZHI", "Cabo Verde": "ZHI",
    "São Tomé and Principe": "ZHI", "Macao": "ZHI",
    "Romania": "ZDA", "Bulgaria": "ZDA", "Hungary": "ZDA", "Moldova": "ZDA",
    "Belarus": "ZWE", "Georgia": "ZWE", "Armenia": "ZWE", "Azerbaijan": "ZWE",
    # Asia
    "China": "SHD", "Taiwan": "SHD", "Hong Kong": "SHD", "North Korea": "ZKR", "South Korea": "ZKR",
    "Mongolia": "ZST", "Kazakhstan": "ZST", "Uzbekistan": "ZST", "Turkmenistan": "ZST", "Kyrgyzstan": "ZST",
    "Tajikistan": "ZST",
    "Japan": "HSN", "Thailand": "HSN", "Vietnam": "HSN", "Laos": "HSN", "Cambodia": "HSN", "Indonesia": "HSN",
    "Philippines": "HSN", "Malaysia": "HSN", "Singapore": "HSN", "Brunei": "HSN", "Timor-Leste": "HSN",
    "Micronesia": "HSN", "Marshall Is.": "HSN", "N. Mariana Is.": "HSN", "Guam": "HSN", "Palau": "HSN", "Kiribati": "HSN",
    "India": "ZWI", "Pakistan": "ZWI", "Bangladesh": "ZWI", "Sri Lanka": "ZWI", "Nepal": "ZWI", "Bhutan": "ZWI",
    "Myanmar": "ZWI", "Afghanistan": "ZWI", "Maldives": "ZWI", "Siachen Glacier": "ZWI", "Br. Indian Ocean Ter.": "ZWI",
    "Iran": "ZWM", "Iraq": "ZWM", "Saudi Arabia": "ZWM", "Yemen": "ZWM", "Oman": "ZWM", "United Arab Emirates": "ZWM",
    "Qatar": "ZWM", "Kuwait": "ZWM", "Bahrain": "ZWM", "Syria": "ZWM", "Lebanon": "ZWM", "Israel": "ZWM",
    "Palestine": "ZWM", "Jordan": "ZWM", "Cyprus": "ZWM", "N. Cyprus": "ZWM",
    # Oceanía
    "Australia": "ZAS", "New Zealand": "ZAS", "Papua New Guinea": "ZAS", "Solomon Is.": "ZAS", "Vanuatu": "ZAS",
    "New Caledonia": "ZAS", "Fiji": "ZAS", "Samoa": "ZAS", "American Samoa": "ZAS", "Tonga": "ZAS", "Nauru": "ZAS",
    "Fr. Polynesia": "ZAS", "Wallis and Futuna Is.": "ZAS", "Cook Is.": "ZAS", "Niue": "ZAS", "Pitcairn Is.": "ZAS",
    "Norfolk Island": "ZAS", "Ashmore and Cartier Is.": "ZAS", "Indian Ocean Ter.": "ZAS", "Heard I. and McDonald Is.": "ZAS",
    # África: la Federación, salvo sus satélites y la franja occidental de las Tierras Sin Ley
    "Ethiopia": "ZET", "South Africa": "ZSA", "Namibia": "ZSA", "Lesotho": "ZSA", "eSwatini": "ZSA",
    "Dem. Rep. Congo": "ZCO", "Angola": "ZAO", "Mozambique": "ZMZ", "Madagascar": "ZMG", "Comoros": "ZMG", "Kenya": "ZKE",
    "Senegal": "ZAN", "Gambia": "ZAN", "Guinea": "ZAN", "Guinea-Bissau": "ZAN", "Sierra Leone": "ZAN", "Liberia": "ZAN",
    "Côte d'Ivoire": "ZAN", "Mali": "ZAN", "Mauritania": "ZAN", "Burkina Faso": "ZAN",
}
AFRICA_APF = ("Algeria", "Morocco", "Tunisia", "Libya", "Egypt", "Sudan", "S. Sudan", "Chad", "Niger", "Nigeria",
              "Cameroon", "Central African Rep.", "Gabon", "Congo", "Uganda", "Rwanda", "Burundi", "Tanzania", "Zambia",
              "Malawi", "Zimbabwe", "Botswana", "Somalia", "Somaliland", "Djibouti", "Eritrea", "Ghana", "Togo", "Benin",
              "Mauritius", "Seychelles", "Saint Helena")
DUENO.update({n: "APF" for n in AFRICA_APF})
SIN_DUENO = ("Antarctica", "Fr. S. Antarctic Lands")

# las capitales (lon, lat); los que no tienen capital fija, sin punto
CAPITAL = {
    "EFE": (-58.4, -34.6), "ASC": (13.4, 52.5), "FCU": (-74.0, 40.7), "HSN": (103.8, 1.35), "NAS": (-72.0, -13.5),
    "SHD": (116.4, 39.9), "APF": (3.4, 6.5), "NRE": (12.5, 41.9), "ZWI": (75.8, 26.9), "ZWM": (46.7, 24.7),
    "ZWB": (-60.0, -3.1), "ZJP": (139.7, 35.3), "ZAL": (-2.24, 53.48), "ZSG": (-53.0, -12.0), "ZSL": (44.4, 33.3),
    "CSL": (-56.2, -34.9), "VLH": (17.6, 59.9), "MRD": (-87.6, 41.9), "CDM": (102.25, 2.2), "JUNTA": (-68.1, -16.5),
    "CRM": (114.3, 30.6), "FNA": (3.9, 7.4), "KGO": (15.3, -4.3), "ORI": (28.98, 41.0), "LGP": (41.0, 28.2),
    "ZWE_ATOMICA": (59.5, 55.0), "ZAN_LIBERCULTO": (30.5, 50.45),
    "PTA": (-70.9, -53.2), "YYG": (-57.6, -25.3), "ZNG": (-74.1, 4.7), "ZLL": (-63.55, 8.1), "ZNR": (-75.7, 45.4),
    "ZSE": (-100.3, 25.7), "ZAF": (-76.8, 18.0), "ZAS": (151.2, -33.9), "ZBC": (21.0, 52.2), "ZKR": (127.0, 37.6),
    "ZST": (106.9, 47.9), "ZET": (38.75, 9.0), "ZSA": (28.0, -26.2), "ZCO": (15.3, -4.3), "ZAO": (13.2, -8.8),
    "ZMZ": (32.6, -25.97), "ZMG": (47.5, -18.9), "ZKE": (36.8, -1.3), "ZHI": (-3.7, 40.4), "ZDA": (26.1, 44.4),
}


def proyectar(lon: float, lat: float) -> tuple[float, float]:
    """Natural Earth I (Šavrič et al.), en unidades de 100 = un radio; y crece hacia abajo como en SVG."""
    lam, phi = math.radians(lon), math.radians(lat)
    p2 = phi * phi
    p4 = p2 * p2
    x = lam * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return 100 * x, -100 * y


def km2(geom) -> float:
    """Superficie sobre la esfera (fórmula de Chamberlain y Duquette), en km²."""
    def anillo(coords) -> float:
        pts = list(coords)
        s = 0.0
        for (l1, f1), (l2, f2) in zip(pts, pts[1:]):
            s += math.radians(l2 - l1) * (2 + math.sin(math.radians(f1)) + math.sin(math.radians(f2)))
        return abs(s) * 6371.0 ** 2 / 2
    total = 0.0
    for p in getattr(geom, "geoms", [geom]):
        if p.geom_type != "Polygon":
            continue
        total += anillo(p.exterior.coords) - sum(anillo(i.coords) for i in p.interiors)
    return total


def cortar_antimeridiano(anillos: list[list[tuple[float, float]]]) -> list:
    """Un polígono cuyo anillo salta de 180° a -180° (Chukotka, las Aleutianas, Fiyi) se dibujaría como una franja
    que cruza el mundo: se lo corre a 0..360 y se lo corta en dos."""
    from shapely import make_valid
    from shapely.affinity import translate
    from shapely.geometry import Polygon, box
    cruza = any(abs(b[0] - a[0]) > 180 for r in anillos for a, b in zip(r, r[1:]))
    if not cruza:
        return [make_valid(Polygon(anillos[0], anillos[1:]))]
    corrido = [[(x + 360 if x < 0 else x, y) for x, y in r] for r in anillos]
    g = make_valid(Polygon(corrido[0], corrido[1:]))
    este = g.intersection(box(0, -90, 180, 90))
    oeste = translate(g.intersection(box(180, -90, 540, 90)), xoff=-360)
    return [x for x in (este, oeste) if not x.is_empty]


def leer_topojson(ruta: Path):
    from shapely.geometry import Polygon
    topo = json.loads(ruta.read_text(encoding="utf-8"))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcos = []
    for arco in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arco:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcos.append(pts)

    def anillo(idx: list[int]) -> list[tuple[float, float]]:
        pts: list[tuple[float, float]] = []
        for i in idx:
            a = arcos[i] if i >= 0 else arcos[~i][::-1]
            pts.extend(a if not pts else a[1:])
        return pts

    paises = {}
    for g in topo["objects"]["countries"]["geometries"]:
        nombre = g["properties"]["name"]
        if g["type"] == "Polygon":
            polys = [g["arcs"]]
        elif g["type"] == "MultiPolygon":
            polys = g["arcs"]
        else:
            continue
        from shapely import make_valid
        from shapely.ops import unary_union
        partes = [q for p in polys for q in cortar_antimeridiano([anillo(r) for r in p])]
        geom = solo_areas(unary_union(partes))
        if geom is None:
            continue
        paises[nombre] = solo_areas(paises[nombre].union(geom)) if nombre in paises else geom
    return paises


def solo_areas(geom):
    """Lo que queda de un corte, sin las líneas y puntos sueltos que deja tocar un borde."""
    from shapely.geometry import MultiPolygon
    if geom is None or geom.is_empty:
        return None
    polys = [g for g in getattr(geom, "geoms", [geom]) for g in getattr(g, "geoms", [g]) if g.geom_type == "Polygon"]
    return MultiPolygon(polys) if polys else None


def repartir(paises: dict):
    """{TAG: geometría} del 1 de enero de 2100, y {clave: región} donde nacen los países posibles."""
    from shapely.geometry import Polygon, box
    from shapely.ops import unary_union

    trozos: dict[str, list] = {}

    def dar(tag: str, geom) -> None:
        geom = solo_areas(geom)
        if geom is not None and not geom.is_empty:
            trozos.setdefault(tag, []).append(geom)

    # las Llanuras de las Tierras Sin Ley (Dakotas, Nebraska, Kansas, Iowa, Minnesota), dibujadas a mano
    llanuras = Polygon([(-104.05, 49.0), (-95.15, 49.4), (-89.5, 48.0), (-92.1, 46.7), (-92.9, 45.4), (-91.2, 43.5),
                        (-90.6, 42.5), (-91.4, 40.4), (-95.8, 40.6), (-94.6, 39.1), (-94.6, 37.0), (-102.05, 37.0),
                        (-102.05, 41.0), (-104.05, 41.0)])
    # Baja California, Sonora, Chihuahua y Sinaloa
    noroeste_mx = Polygon([(-120, 33.5), (-103.0, 33.5), (-103.3, 29.0), (-104.3, 26.8), (-107.2, 25.9), (-105.7, 22.5),
                           (-120, 22.5)])
    # Mato Grosso, Mato Grosso do Sul, Paraná y Santa Catarina (Yvytu Ykua Guasu); Rio Grande do Sul es del Imperio
    centro_oeste = Polygon([(-61.6, -7.3), (-50.3, -7.3), (-50.3, -15.0), (-50.9, -17.5), (-51.0, -19.5), (-53.0, -22.5),
                            (-49.8, -23.0), (-48.0, -25.0), (-47.5, -27.3), (-70.0, -27.3), (-70.0, -15.0), (-60.2, -15.0),
                            (-60.1, -13.5)])
    rio_grande = box(-60, -35, -45, -27.3)
    for nombre, geom in paises.items():
        if nombre in SIN_DUENO:
            continue
        if nombre == "United States of America":
            alaska = box(-180, 51, -129, 72)
            hawai = box(-162, 18, -154, 23)
            dar("ZAN", geom.intersection(alaska).union(geom.intersection(box(172, 50, 180, 56))))
            dar("HSN", geom.intersection(hawai))
            resto = geom.difference(alaska).difference(hawai).difference(box(172, 50, 180, 56))
            dar("ZAN", resto.intersection(llanuras))
            dar("FCU", resto.difference(llanuras))
        elif nombre == "Canada":
            norte = box(-142, 60, -50, 84).difference(box(-80, 55, -55, 62.3))
            dar("ZAN", geom.intersection(norte))
            dar("ZNR", geom.difference(norte))
        elif nombre == "Mexico":
            dar("ZAN", geom.intersection(noroeste_mx))
            dar("ZSE", geom.difference(noroeste_mx))
        elif nombre == "Brazil":
            dar("EFE", geom.intersection(rio_grande))
            dar("YYG", geom.intersection(centro_oeste).difference(rio_grande))
            dar("ZWB", geom.difference(rio_grande).difference(centro_oeste))
        elif nombre == "Chile":
            dar("PTA", geom.intersection(box(-80, -60, -60, -48.6)))
            dar("EFE", geom.difference(box(-80, -60, -60, -48.6)))
        elif nombre == "Argentina":
            fuego = box(-69.0, -56, -63, -52.6)
            dar("PTA", geom.intersection(fuego))
            dar("EFE", geom.difference(fuego))
        elif nombre == "Russia":
            kaliningrado = box(19, 54, 23, 55.5)
            europa = box(19, 40, 60, 82).difference(kaliningrado)
            dar("ASC", geom.intersection(kaliningrado))
            dar("ZWE", geom.intersection(europa))
            dar("ZST", geom.difference(europa).difference(kaliningrado))
        elif nombre == "Ukraine":
            kiev = box(29.3, 49.4, 32.2, 51.5)
            rutenia = box(22, 47.7, 24.6, 49.2)
            dar("ZAN", geom.intersection(kiev))
            dar("ZBC", geom.intersection(rutenia))
            dar("ZWE", geom.difference(kiev).difference(rutenia))
        elif nombre in ("France", "Netherlands"):
            europa = box(-10, 35, 30, 60)
            dar("NRE" if nombre == "France" else "ASC", geom.intersection(europa))
            resto = geom.difference(europa)
            dar("ZLL", resto.intersection(box(-56, 1, -50, 7)))                 # Guayana Francesa
            dar("ZAF", resto.intersection(box(-70, 10, -58, 19)))              # Antillas
            dar("APF", resto.intersection(box(40, -25, 60, -10)))              # Reunión
            dar("ZMG", resto.intersection(box(44.9, -13.2, 45.4, -12.5)))      # Mayotte
        elif nombre in DUENO:
            dar(DUENO[nombre], geom)
        else:
            print("sin dueño:", nombre)
    mundo = {t: unary_union(g) for t, g in trozos.items()}

    # donde nacen los países posibles (para el mapa de ubicación de su artículo)
    def u(*nombres):
        return unary_union([paises[n] for n in nombres])
    nacen = {
        "ZJP": paises["Japan"], "ZSG": paises["Brazil"].intersection(box(-56, -14, -50, -3)), "ZSL": paises["Iraq"],
        "CSL": unary_union([paises["Uruguay"], paises["Argentina"].intersection(box(-70, -40, -53, -27)),
                            paises["Chile"].intersection(box(-76, -38, -69, -30))]),
        "VLH": u("Sweden", "Norway"), "MRD": mundo["FCU"].intersection(box(-92, 37, -80, 47.5)),
        "CDM": u("Malaysia", "Singapore").intersection(box(99, 0.5, 105, 7.5)), "JUNTA": paises["Bolivia"],
        "CRM": paises["China"].intersection(box(108, 24, 122, 34)),
        "FNA": u("Nigeria", "Niger", "Mali", "Senegal", "Côte d'Ivoire", "Ghana", "Burkina Faso", "Guinea", "Togo", "Benin"),
        "KGO": paises["Dem. Rep. Congo"], "ORI": u("Greece", "Turkey", "Cyprus", "N. Cyprus"),
        "LGP": paises["Saudi Arabia"].intersection(box(39.5, 27, 42.5, 29.5)), "ZWE_ATOMICA": mundo["ZWE"],
        "ZAN_REPUBLICA": mundo["ZAN"], "ZAN_LIBERCULTO": paises["Ukraine"],
    }
    return mundo, nacen


def camino(geom, tolerancia: float = 0.1) -> str:
    """El contorno proyectado como 'd' de un path SVG (fill-rule evenodd)."""
    g = geom.simplify(tolerancia, preserve_topology=True)
    partes = []
    for p in getattr(g, "geoms", [g]):
        if p.geom_type != "Polygon" or p.is_empty:
            continue
        for anillo in [p.exterior, *p.interiors]:
            # en décimas, enteros: los saltos relativos salen de los puntos ya redondeados y no se acumula error
            pts = [tuple(round(v * 10) for v in proyectar(x, y)) for x, y in anillo.coords]
            pts = [q for i, q in enumerate(pts) if i == 0 or q != pts[i - 1]]
            if len(pts) < 4:
                continue
            saltos = " ".join(f"{(x1 - x0) / 10:g} {(y1 - y0) / 10:g}" for (x0, y0), (x1, y1) in zip(pts, pts[1:]))
            partes.append(f"M{pts[0][0] / 10:g} {pts[0][1] / 10:g}l{saltos}z")
    return "".join(partes)


def caja(geom) -> list[float]:
    """Caja proyectada de las partes principales (las que tienen al menos un décimo de la más grande): las islas y
    los enclaves lejanos no corren el centro ni agrandan el recorte del mapa de ubicación."""
    partes = sorted(getattr(geom, "geoms", [geom]), key=lambda p: -p.area)
    grandes = [p for p in partes if p.area >= partes[0].area * 0.1]
    pts = [proyectar(x, y) for p in grandes for x, y in p.exterior.coords]
    return [round(min(p[0] for p in pts), 1), round(min(p[1] for p in pts), 1),
            round(max(p[0] for p in pts), 1), round(max(p[1] for p in pts), 1)]


def datos(g) -> dict:
    """Contorno, caja principal, límites totales, punto para el rótulo y superficie."""
    partes = sorted(getattr(g, "geoms", [g]), key=lambda p: -p.area)
    px, py = proyectar(*partes[0].representative_point().coords[0])
    todo = [proyectar(x, y) for p in partes for x, y in p.exterior.coords]
    return {"d": camino(g), "caja": caja(g), "punto": [round(px, 1), round(py, 1)],
            "limites": [round(min(q[0] for q in todo), 1), round(min(q[1] for q in todo), 1),
                        round(max(q[0] for q in todo), 1), round(max(q[1] for q in todo), 1)],
            "km2": round(km2(g), -3)}


def main(argv: list[str]) -> int:
    paises = leer_topojson(Path(argv[0]))
    mundo, nacen = repartir(paises)
    out = {"fuente": "Natural Earth 1:50m (dominio público), vía world-atlas 2.0.2; reparto según spec/08_territory.yaml",
           "proyeccion": "Natural Earth I, 100 = un radio",
           "paises": {}, "nacen": {}, "capitales": {}}
    for tag, g in sorted(mundo.items()):
        out["paises"][tag] = datos(g)
    for clave, g in sorted(nacen.items()):
        out["nacen"][clave] = datos(solo_areas(g))
    for tag, (lon, lat) in CAPITAL.items():
        x, y = proyectar(lon, lat)
        out["capitales"][tag] = [round(x, 1), round(y, 1)]
    SALIDA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for tag in sorted(mundo, key=lambda t: -out["paises"][t]["km2"]):
        print(f"{tag:6} {out['paises'][tag]['km2'] / 1e6:6.2f} M km²")
    print(f"{SALIDA.relative_to(REPO)}: {SALIDA.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
