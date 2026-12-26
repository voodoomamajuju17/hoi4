"""Lo horneado (carpeta de hornear.py) -> pieza en formato del juego, en <destino>/assets/modelos/<pieza>.

    python3 -m tools.arte.modelado.empaquetar <carpeta> <modulo> <pieza> <entidad> <destino>
"""
import importlib
import io
import pathlib
import re
import struct
import sys

from PIL import Image

from tools.arte import glb_pdx
from tools.arte.materiales_modelos import a_paradox

FUEGO = "light_tank_attack_barrel_particle"


def comprimir(dds: pathlib.Path, formato: str, lado: int = 0) -> None:
    """DDS sin comprimir -> DXT1/DXT5 con todos sus niveles (2048: 22 MB -> 2,8 o 5,6, como las otras fortalezas)."""
    img = Image.open(dds).convert("RGBA")
    if formato == "DXT1":
        img = img.convert("RGB")
    if lado and lado < img.width:
        img = img.resize((lado, lado), Image.BOX)
    cuerpo, n, a = b"", 0, img
    w, h = img.size
    while True:
        b = io.BytesIO()
        a.save(b, "DDS", pixel_format=formato)
        bloque = 8 if formato == "DXT1" else 16
        largo = max(1, (a.width + 3) // 4) * max(1, (a.height + 3) // 4) * bloque
        cuerpo += b.getvalue()[128:128 + largo]
        n += 1
        if a.width == 1 and a.height == 1:
            break
        a = a.resize((max(1, a.width // 2), max(1, a.height // 2)), Image.BOX)
    linea = max(1, (w + 3) // 4) * (8 if formato == "DXT1" else 16) * max(1, (h + 3) // 4)
    cab = b"DDS " + struct.pack("<IIIIIII", 124, 0x1 | 0x2 | 0x4 | 0x1000 | 0x80000 | 0x20000, h, w, linea, 0, n) + b"\0" * 44
    cab += struct.pack("<II4sIIIII", 32, 0x4, formato.encode(), 0, 0, 0, 0, 0)
    cab += struct.pack("<IIIII", 0x1000 | 0x8 | 0x400000, 0, 0, 0, 0)
    dds.write_bytes(cab + cuerpo)


def main(carpeta, modulo, pieza, entidad, destino):
    carpeta, destino = pathlib.Path(carpeta), pathlib.Path(destino)
    out = destino / "assets" / "modelos" / pieza
    ent = out / "gfx" / "entities"
    ent.mkdir(parents=True, exist_ok=True)
    if not any(ent.glob("*.asset")):
        (ent / f"{pieza}.asset").write_text("".join(f'entity = {{ name = "{e}" }}\n' for e in entidad.split(",")))   # varias, con coma: el mismo barco es crucero ligero y pesado
    glb_pdx.REPO = destino
    glb_pdx.convertir(carpeta / f"{modulo}.glb", pieza, carpeta / "tres_cuartos.png", carpeta / f"{modulo}.blend")
    uni = out / "gfx" / "models" / "units" / pieza
    orm = Image.open(carpeta / "orm.png").convert("RGB")
    a_paradox(Image.open(carpeta / "color.png"), Image.open(carpeta / "normal.png"), orm.getchannel("G"),
              orm.getchannel("B"), uni, pieza)
    sys.path.insert(0, str(pathlib.Path(__file__).parent))
    mod = importlib.import_module(modulo)
    lados = getattr(mod, "TEXTURAS", (0, 0, 0))       # los barcos: color a 2048 y relieve y brillo a 1024
    for suf, fmt, lado in zip(("diffuse", "normal", "specular"), ("DXT1", "DXT5", "DXT5"), lados):
        comprimir(uni / f"{pieza}_{suf}.dds", fmt, lado)
    # estados con humo y fogonazos, como las otras fortalezas
    f = ent / f"{pieza}.asset"
    s = f.read_text(encoding="utf-8")
    humo = "".join(f'        event = {{ time = 0 node = "{n}" particle = "tank_exhaust_particle" keep_particle = no trigger_once = yes }}\n'
                   for n in mod.ESCAPES)
    fuego = "".join(f'        event = {{ time = {c / 24:.4f} node = "{n}" particle = "{FUEGO}" keep_particle = yes }}\n'
                    for c, n in mod.DISPAROS)
    est = "".join(f'    state = {{\n        name = "{n}"\n        animation = "{a}"\n        looping = yes\n'
                  f'        animation_blend_time = 0.12\n{humo}{fuego if n == "attack" else ""}    }}\n'
                  for n, a in (("idle", "idle"), ("move", "move"), ("attack", "attack"), ("retreat", "move")))
    s = re.sub(r"(    state = \{[^\n]*\}\n)+", lambda _: est, s)
    f.write_text(s, encoding="utf-8")


if __name__ == "__main__":
    main(*sys.argv[1:])
