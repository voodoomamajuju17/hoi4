"""Albión distinta en cada camino (spec/44_albion_caminos.yaml, 2026-11-17).

El primer foco de cada camino pone la bandera de transición y cambia el retrato de cada personaje común
por el de su medio: assets/ZAL/leaders/<id>__<camino>.dds. El efecto set_portraits solo se escribe si el
retrato ya llegó (tools/gen/emitters/effects.py).

2026-11-30 (error.log del usuario: "ZAL_focus.txt: set_portraits: Character does not exist", nueve veces): los
propios de un camino todavía no existen cuando se completa el foco (llegan después). Como solo viven en ese
camino, nacen directamente con el retrato de su medio (su `portrait.path` pasa a <id>__<camino>.dds si ya
llegó) y el foco ya no los toca.
"""

from __future__ import annotations

from typing import Any


def ruta(cid: str, camino: str) -> str:
    return f"gfx/leaders/ZAL/{cid}__{camino}.dds"


def rol(ch: dict) -> str:
    """El tipo de retrato del personaje (army, navy o civilian), como lo arma characters.py."""
    p = (ch.get("portrait") or {}).get("role")
    if p:
        return p
    roles = {k for k, v in (ch.get("roles") or {}).items() if v}
    if "navy_leader" in roles:
        return "navy"
    if roles & {"field_marshal", "corps_commander"}:
        return "army"
    adv = (ch.get("roles") or {}).get("advisor")
    if isinstance(adv, dict) and adv.get("slot") in ("army_chief", "high_command", "air_chief"):
        return "army"
    if isinstance(adv, dict) and adv.get("slot") == "navy_chief":
        return "navy"
    return "civilian"


def personajes(cfg: dict) -> list[tuple[str, str]]:
    """(personaje, camino) de cada retrato que hace falta."""
    out = []
    for camino, c in cfg["caminos"].items():
        out += [(cid, camino) for cid in list(cfg.get("comunes") or []) + list(c.get("propios") or [])]
    return out


def _llego(path: str) -> bool:
    from .emitters.effects import _retrato_disponible
    return _retrato_disponible(path)


def expandir(raw: dict[str, Any], cfg: dict) -> dict[str, Any]:
    chars = {c["id"]: c for c in raw["leaders"]["characters"]}
    focos: dict[str, dict] = {}
    for camino, c in cfg["caminos"].items():
        efectos = [{"effect": "cosmetic_tag", "value": c["bandera"]}]
        for cid in list(cfg.get("comunes") or []) + list(c.get("propios") or []):
            if cid not in chars:
                raise ValueError(f"44_albion_caminos: '{cid}' no es un personaje")
        for cid in cfg.get("comunes") or []:
            efectos.append({"effect": "set_portraits", "character": cid, "role": rol(chars[cid]),
                            "large": ruta(cid, camino)})
        for cid in c.get("propios") or []:
            if _llego(ruta(cid, camino)):
                retrato = dict(chars[cid].get("portrait") or {})
                retrato.setdefault("role", rol(chars[cid]))
                retrato["path"] = ruta(cid, camino)
                chars[cid]["portrait"] = retrato
        focos[c["foco"]] = {"reward_append": efectos}
    return {"extend_focuses": focos}
