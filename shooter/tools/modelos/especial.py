"""Arma especial y dron de compañía: un juego por facción (`<FAC>_especial`), con las piezas "arma.<parte>" y "dron.<parte>".
Cada facción tiene su módulo `especial_<fac>.py` con MATS, ESC y construir(); acá está lo común.

Metros, X derecha, Y frente (la boca), Z arriba. Cada pieza va en su propio espacio: el cuerpo del arma, con el origen en la mano que dispara
(como en armas.py); las que se mueven, con el origen en su eje; el dron, con el origen en su centro. Dónde va cada una lo dice
src/especiales/formas/<FAC>.js, ya en los ejes del juego (x, z, -y).
"""
import numpy as np
from base import V
from armas import Taller, ESC  # noqa: F401  (ESC se reexporta)


class Mesa(Taller):
    """El taller con lugar para cualquier pieza: `o = T.en("arma", "cuerpo")`."""
    def __init__(s): super().__init__("ESP"); s.lugar = {}
    def sitio(s, a, p): i = s.lugar.setdefault((a, p), len(s.lugar)); return V([(i % 4) * 2.4, -(i // 4) * 2.4, 0.])
