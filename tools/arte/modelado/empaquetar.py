"""Lo horneado (carpeta de hornear.py) -> pieza en formato del juego, en <destino>/assets/modelos/<pieza>.

    python3 -m tools.arte.modelado.empaquetar <carpeta> <modulo> <pieza> <entidad> <destino>
"""
import pathlib
import re
import sys

from PIL import Image

from tools.arte import glb_pdx
from tools.arte.materiales_modelos import a_paradox

# cuadro y boca de cada disparo del ataque (los de `pose` en el módulo)
DISPAROS = ((3, "muzzle_main", "light_tank_attack_barrel_particle"), (14, "muzzle_FR", "light_tank_attack_barrel_particle"),
            (18, "muzzle_FL", "light_tank_attack_barrel_particle"), (22, "muzzle_RR", "light_tank_attack_barrel_particle"),
            (26, "muzzle_RL", "light_tank_attack_barrel_particle"))


def main(carpeta, modulo, pieza, entidad, destino):
    carpeta, destino = pathlib.Path(carpeta), pathlib.Path(destino)
    out = destino / "assets" / "modelos" / pieza
    ent = out / "gfx" / "entities"
    ent.mkdir(parents=True, exist_ok=True)
    if not any(ent.glob("*.asset")):
        (ent / f"{pieza}.asset").write_text(f'entity = {{ name = "{entidad}" }}\n')
    glb_pdx.REPO = destino
    glb_pdx.convertir(carpeta / f"{modulo}.glb", pieza, carpeta / "tres_cuartos.png", carpeta / f"{modulo}.blend")
    uni = out / "gfx" / "models" / "units" / pieza
    orm = Image.open(carpeta / "orm.png").convert("RGB")
    a_paradox(Image.open(carpeta / "color.png"), Image.open(carpeta / "normal.png"), orm.getchannel("G"),
              orm.getchannel("B"), uni, pieza)
    # estados con humo y fogonazos, como las otras fortalezas
    f = ent / f"{pieza}.asset"
    s = f.read_text(encoding="utf-8")
    humo = "".join(f'        event = {{ time = 0 node = "{n}" particle = "tank_exhaust_particle" keep_particle = no trigger_once = yes }}\n'
                   for n in ("left_exhaust", "right_exhaust"))
    fuego = "".join(f'        event = {{ time = {c / 24:.4f} node = "{n}" particle = "{p}" keep_particle = yes }}\n' for c, n, p in DISPAROS)
    est = "".join(f'    state = {{\n        name = "{n}"\n        animation = "{a}"\n        looping = yes\n'
                  f'        animation_blend_time = 0.12\n{humo}{fuego if n == "attack" else ""}    }}\n'
                  for n, a in (("idle", "idle"), ("move", "move"), ("attack", "attack"), ("retreat", "move")))
    s = re.sub(r"(    state = \{[^\n]*\}\n)+", lambda _: est, s)
    f.write_text(s, encoding="utf-8")


if __name__ == "__main__":
    main(*sys.argv[1:])
