"""Íconos de los rasgos propios de generales y almirantes (2026-12-08).

Pedido del usuario (captura de los oficiales de Japón): "¿pasa algo ahí con ese ícono? Como que es el mismo círculo
rojo para todo. Debería ser algo tipo como tiene Bulgaria en sus oficiales."

Los 50 rasgos de spec (las Casas de Japón y los rasgos propios de las Leyendas) no tenían ícono y el generador ponía
un disco liso del color del país. Este módulo:
  - dibuja un ícono provisorio distinto para cada uno (medalla con un símbolo; las Leyendas con borde de oro, los
    rasgos de estado como placa verde o roja con flecha), en assets/<TAG>/rasgos_provisorios/<id>.dds;
  - define qué dibujar en la versión definitiva (DIBUJO), que se pide como arte (tipo unit_trait_icon) y, al llegar,
    va a assets/<TAG>/rasgos/<id>.dds y reemplaza al provisorio.

    python -m tools.arte.rasgos_oficiales          -> redibuja los provisorios
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]

# id -> (símbolo del provisorio, qué dibujar en el definitivo)
RASGOS: dict[str, tuple[str, str]] = {
    "zjp_casa_shogun": ("☀", "a red rising-sun disc behind a naval anchor, the badge of officers loyal to the Shogun admiral"),
    "zjp_casa_zaibatsu": ("⚙", "a brass company lapel pin of a Japanese conglomerate: a cogwheel inside a diamond"),
    "zjp_casa_yakuza": ("⚔", "a black-lacquered sake cup with a red family crest (kamon) painted on it"),
    "zjp_casa_srs": ("♥", "a mechanical heart with a blue glowing core, the badge of a biotech laboratory"),
    "zjp_su_casa_gobierna": ("▲", ""),
    "zjp_casa_relegada": ("▼", ""),
    "mn_ley_efe_madre_de_las_raices": ("☘", "tree roots gripping a field helmet"),
    "mn_ley_efe_casco_que_cicatriza": ("⚓", "a ship hull plate of living green metal closing over a shell hole"),
    "mn_ley_efe_el_gliptodonte": ("⬢", "the hexagonal shell plates of a glyptodont, seen from above"),
    "mn_ley_efe_la_selva_ve": ("◉", "an eye made of jungle leaves"),
    "mn_ley_asc_diez_mil_simulaciones": ("∞", "a glowing wireframe battle map on a dark screen"),
    "mn_ley_asc_hielo_del_baltico": ("❄", "a small dark drone submarine under a sheet of sea ice"),
    "mn_ley_asc_mando_del_enjambre": ("⁂", "a tight swarm of small drones forming an arrowhead"),
    "mn_ley_asc_la_linea_del_dique": ("≋", "a concrete sea dike holding back waves"),
    "mn_ley_fcu_resultados_garantizados": ("✔", "a rubber stamp marked with a tick on a supply contract"),
    "mn_ley_fcu_poliza_total": ("⚖", "a sealed insurance policy with a ship drawn on it"),
    "mn_ley_fcu_opa_hostil": ("⚡", "a black tank silhouette over a falling stock chart"),
    "mn_ley_fcu_fuerza_mayor": ("♜", "a concrete bunker with a legal seal on its door"),
    "mn_ley_hsn_hijo_de_la_marea": ("≈", "a landing craft riding a breaking wave"),
    "mn_ley_hsn_la_aseguradora": ("¤", "a brass ship's scale weighing a cargo ship against a coin"),
    "mn_ley_hsn_corsario_de_malaca": ("☠", "a fast boat cutting across a strait, seen from above"),
    "mn_ley_hsn_la_ciudad_que_no_cae": ("♜", "a harbour city wall with gantry cranes behind it"),
    "mn_ley_nas_el_puma_de_vilcabamba": ("▲", "a puma head in Andean stone carving"),
    "mn_ley_nas_hermana_de_la_luna": ("☾", "a crescent moon over a dark ship's bow"),
    "mn_ley_nas_la_serpiente_amaru": ("∿", "the Andean winged serpent Amaru in gold"),
    "mn_ley_nas_la_escalera_de_piedra": ("≡", "Inca stone terraces climbing a mountain"),
    "mn_ley_shd_la_compuerta": ("⊞", "a sluice gate opening with water rushing through"),
    "mn_ley_shd_la_flota_del_tesoro": ("⚓", "a giant junk-rigged treasure ship in profile"),
    "mn_ley_shd_la_caballeria_flotante": ("♞", "a horse head made of hover-tank armour plates"),
    "mn_ley_shd_la_muralla_de_agua": ("≋", "a wall of water rising in front of a valley"),
    "mn_ley_apf_la_leona_del_congreso": ("♛", "a lioness head wearing a council delegate's beads"),
    "mn_ley_apf_la_piragua_del_padre": ("≈", "a long war pirogue with an outboard motor"),
    "mn_ley_apf_la_marcha_sin_luces": ("✦", "a column of soldiers under a starry sky, no lights"),
    "mn_ley_apf_la_lluvia_larga": ("☂", "heavy rain falling on the savanna"),
    "mn_ley_nre_primus_pilus": ("Ⅰ", "a centurion's vine staff crossed with a modern rifle"),
    "mn_ley_nre_el_cuervo": ("⚔", "a Roman boarding bridge (corvus) with its iron spike"),
    "mn_ley_nre_el_rayo_de_jupiter": ("⚡", "the thunderbolt of Jupiter held by an eagle's claws"),
    "mn_ley_nre_la_basilissa_del_limes": ("♜", "a Roman frontier watchtower on a river bank"),
    "mn_ley_zjp_el_ultimo_daimyo": ("♚", "a samurai kabuto helmet with a golden crest"),
    "mn_ley_zjp_la_luciernaga_de_kure": ("✦", "a single firefly glowing over a dark harbour"),
    "mn_ley_zjp_el_mecha_rojo": ("⚙", "the head of a red mecha with one glowing eye"),
    "mn_ley_zjp_la_muralla_de_kanto": ("♜", "a fortified dry dock with naval guns"),
    "mn_ley_zal_la_duquesa_de_hierro": ("♛", "an iron coronet on a map of the British Isles"),
    "mn_ley_zal_el_coro_del_clyde": ("♫", "a ship's bell with a choir's hymn sheet"),
    "mn_ley_zal_la_carga_de_las_highlands": ("⚔", "bagpipes crossed with a claymore"),
    "mn_ley_zal_las_brigadas_del_martillo": ("⚒", "a sledgehammer over a smashed circuit board"),
    "mn_ley_zan_el_muro_del_estoico": ("Ω", "a dry-stone wall with a weathered helmet on top"),
    "mn_ley_zan_el_capitan": ("★", "a militia captain's star on a torn armband"),
    "zrd_mente_de_la_red": ("◎", "a lens-like machine eye inside a circuit ring"),
    "zsl_heredero_de_los_diadocos": ("⚓", "the anchor emblem of the Seleucid kings on a gold coin"),
}

ESTADO = {"zjp_su_casa_gobierna": (60, 140, 70), "zjp_casa_relegada": (170, 50, 45)}
FUENTE = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FUENTE_2 = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def _rasgos() -> list[dict]:
    sys.path.insert(0, str(REPO))
    from tools.gen import specload
    return specload.load(REPO / "spec").raw["leaders"].get("unit_leader_traits") or []


def _color(tag: str) -> tuple[int, int, int]:
    import yaml
    paises = yaml.safe_load((REPO / "spec" / "02_countries.yaml").read_text(encoding="utf-8"))
    for g in paises.values():
        if isinstance(g, list):
            for c in g:
                if isinstance(c, dict) and c.get("tag") == tag and c.get("color_rgb"):
                    return tuple(c["color_rgb"])
    return (90, 110, 120)


def dibujar(tid: str, tag: str, leyenda: bool):
    """El provisorio, a 4x y achicado a 40x40 (el tamaño del ícono de rasgo del juego)."""
    from PIL import Image, ImageDraw, ImageFont
    S = 160
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    simbolo = RASGOS.get(tid, ("✦", ""))[0]
    if tid in ESTADO:                                   # rasgo de estado: placa con flecha
        c = ESTADO[tid]
        d.rounded_rectangle((10, 22, 150, 138), 22, fill=(40, 40, 40, 255))
        d.rounded_rectangle((16, 28, 144, 132), 18, fill=c + (255,))
        d.rounded_rectangle((16, 28, 144, 70), 18, fill=tuple(min(255, x + 35) for x in c) + (255,))
        d.rectangle((16, 55, 144, 70), fill=tuple(min(255, x + 35) for x in c) + (255,))
        if simbolo == "▲":
            d.polygon([(80, 44), (120, 108), (40, 108)], fill=(245, 240, 220, 255))
        else:
            d.polygon([(40, 52), (120, 52), (80, 116)], fill=(245, 240, 220, 255))
    else:
        borde = (214, 178, 84) if leyenda else (166, 132, 86)
        oscuro = (110, 82, 30) if leyenda else (82, 62, 40)
        base = _color(tag)
        fondo = tuple(int(x * 0.55) for x in base)
        claro = tuple(min(255, int(x * 0.8) + 25) for x in base)
        d.ellipse((4, 4, 156, 156), fill=oscuro + (255,))
        d.ellipse((10, 10, 150, 150), fill=borde + (255,))
        d.ellipse((24, 24, 136, 136), fill=oscuro + (255,))
        d.ellipse((28, 28, 132, 132), fill=fondo + (255,))
        d.pieslice((28, 28, 132, 132), 180, 360, fill=claro + (255,))
        d.ellipse((34, 34, 126, 126), fill=fondo + (255,))
        if leyenda:                                     # las Leyendas: cuatro puntas de laurel en el borde
            for x, y in ((80, 7), (80, 153), (7, 80), (153, 80)):
                d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(250, 220, 120, 255))
        for f in (FUENTE, FUENTE_2):
            fuente = ImageFont.truetype(f, 66)
            if fuente.getmask(simbolo).getbbox():
                break
        caja = d.textbbox((0, 0), simbolo, font=fuente)
        x = 80 - (caja[0] + caja[2]) / 2
        y = 80 - (caja[1] + caja[3]) / 2
        d.text((x + 2, y + 3), simbolo, font=fuente, fill=(0, 0, 0, 150))
        d.text((x, y), simbolo, font=fuente, fill=(246, 238, 214, 255))
    return im.resize((40, 40), Image.LANCZOS)


def provisorios() -> list[Path]:
    sys.path.insert(0, str(REPO))
    from tools.gen.art import write_dds
    hechos = []
    for t in _rasgos():
        tid, tag = t["id"], t.get("country", "MEGANATIONS")
        im = dibujar(tid, tag, tid.startswith("mn_ley_") or tid.startswith(("zrd_", "zsl_")))
        dest = REPO / "assets" / tag / "rasgos_provisorios" / f"{tid}.dds"
        dest.parent.mkdir(parents=True, exist_ok=True)
        write_dds(dest, 40, 40, list(im.getdata()))
        hechos.append(dest)
    return hechos


def hoja(destino: Path) -> None:
    """Hoja de contacto de los 50, para revisar."""
    from PIL import Image
    ts = _rasgos()
    hoja = Image.new("RGBA", (10 * 48, ((len(ts) + 9) // 10) * 48), (60, 60, 60, 255))
    for i, t in enumerate(ts):
        im = dibujar(t["id"], t.get("country", "MEGANATIONS"), t["id"].startswith(("mn_ley_", "zrd_", "zsl_")))
        hoja.alpha_composite(im, ((i % 10) * 48 + 4, (i // 10) * 48 + 4))
    hoja.resize((hoja.width * 2, hoja.height * 2), Image.NEAREST).save(destino)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "hoja":
        hoja(Path(sys.argv[2]))
    else:
        print(f"{len(provisorios())} íconos provisorios de rasgos")
