"""Balance económico de arranque (spec/15_balance.yaml).

Lo llama territory.py después del reparto y ANTES de reescribir los states:
devuelve cambios por state que _rewrite aplica.

  resource_delta[state][recurso]   transferencias (+ receptor, - donante)
  added_buildings[state][edificio] fábricas nuevas en slots libres

Reglas duras del usuario:
  - La Anarquía no dona ni recibe, ni recibe fábricas.
  - El total mundial de cada recurso es invariable: toda unidad que recibe
    un país sale de otro. Se verifica al final y el build falla si no cierra.
"""

from __future__ import annotations

from collections import defaultdict

from ..context import BuildContext
from ..errors import GenError
from ..vanilla import StateInfo


def plan(ctx: BuildContext, assignment: dict[int, str], capitals: dict[str, int]) -> tuple[dict, dict]:
    spec = ctx.spec.raw.get("balance") or {}
    by_state = {s.id: s for s in ctx.vanilla.states()}
    kinds = {c.tag: ("mega" if c.is_major else "sat" if c.is_subject else "anarchy") for c in ctx.spec.countries}
    resource_delta: dict[int, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    added: dict[int, dict[str, int]] = defaultdict(lambda: defaultdict(int))

    if spec.get("resource_floor"):
        _resource_floor(ctx, spec["resource_floor"], assignment, capitals, by_state, kinds, resource_delta)
    if spec.get("industrialization"):
        _industrialize(ctx, spec["industrialization"], assignment, by_state, added)
    if spec.get("construction"):
        _construction(ctx, spec["construction"], assignment, by_state, added)
    return resource_delta, added


def _construction(ctx, spec, assignment, by_state, added) -> None:
    """2026-09-29 (pedido del usuario): "casi no se puede construir" y "el NAS
    no tiene astilleros". Cada región de un país del mod arranca con espacios
    de construcción extra (extra_slots por tipo de país) y cada país tiene un
    mínimo de astilleros (dockyards_min) en sus regiones con costa: primero en
    los espacios libres, después en los extra."""
    kind = {c.tag: ("meganation" if c.is_major else "satellite" if c.is_subject else "anarchy")
            for c in ctx.spec.countries}
    slots_by_cat = ctx.vanilla.state_category_slots()
    shared = ctx.vanilla.shared_slot_buildings() or _shared_fallback(ctx)
    extra_by_kind = spec.get("extra_slots") or {}
    extra = _extra_slots(ctx, assignment, by_state)
    ctx.data["extra_slots"] = extra
    if extra:
        ctx.note(f"construccion: {sum(extra.values())} espacios extra en {len(extra)} regiones "
                 f"({', '.join(f'{k} +{v}' for k, v in sorted(extra_by_kind.items()))})")

    mins = spec.get("dockyards_min") or {}
    building = spec.get("dockyard", "dockyard")
    coastal = ctx.vanilla.coastal_provinces()
    for c in ctx.spec.countries:
        want = int(mins.get(kind[c.tag], 0))
        owned = [by_state[sid] for sid, t in assignment.items() if t == c.tag and sid in by_state]
        if want <= 0 or not owned:
            continue
        have = sum((s.buildings or {}).get(building, 0) + added[s.id].get(building, 0) for s in owned)
        need = want - have
        if need <= 0:
            continue
        shore = sorted((s for s in owned if any(p in coastal for p in s.provinces)), key=lambda s: (-s.manpower, s.id))
        if not shore:
            ctx.note(f"astilleros: {c.tag} no tiene regiones con costa")
            continue
        room = {s.id: (_free_slots(s, slots_by_cat, shared) - sum(added[s.id].values())
                       + extra.get(s.id, 0)) for s in shore}
        placed = 0
        while placed < need and any(v > 0 for v in room.values()):
            for s in shore:
                if placed >= need:
                    break
                if room[s.id] > 0:
                    added[s.id][building] += 1
                    room[s.id] -= 1
                    placed += 1
        ctx.note(f"astilleros: {c.tag} {have} -> {have + placed}"
                 + (f" (faltan {need - placed}: sin espacio en la costa)" if placed < need else ""))


# ---------------------------------------------------------------------------


def _resource_floor(ctx, spec, assignment, capitals, by_state, kinds, delta) -> None:
    base_floor = float(spec["per_meganation"])
    # 2026-10-21 (pedido del usuario: "un poco más de metal donde hace falta; es medio
    # básico y se usa para todo"): pisos propios por recurso y tipo de país, también
    # para los satélites (overrides.<recurso>.<meganation|satellite>). Van en una
    # segunda pasada, después del piso común: si no alcanza para todos, el reparto
    # de la primera queda como antes y la segunda solo mueve lo que sobra.
    overrides = spec.get("overrides") or {}
    kind_name = {"mega": "meganation", "sat": "satellite"}

    def stages_of(res: str) -> list[dict[str, float]]:
        out = [{"meganation": base_floor, "satellite": 0.0}]
        own = overrides.get(res) or {}
        if own:
            out.append({"meganation": float(own.get("meganation", base_floor)),
                        "satellite": float(own.get("satellite", 0.0))})
        return out

    moved_total = 0
    for res in spec["resources"]:
        # Stock actual por país y por state (solo países del mod, sin Anarquía).
        amount: dict[int, float] = {}
        for sid, tag in assignment.items():
            if kinds.get(tag) in ("mega", "sat"):
                amount[sid] = (by_state[sid].resources or {}).get(res, 0.0)

        def country_total(tag: str) -> float:
            return sum(v + delta[sid][res] for sid, v in amount.items() if assignment[sid] == tag)

        stages = stages_of(res)
        for n_stage, stage in enumerate(stages):
            last = n_stage == len(stages) - 1

            def floor_of(tag: str) -> float:
                return stage.get(kind_name.get(kinds.get(tag), ""), 0.0)

            receivers = ([t for t in sorted(kinds) if kinds[t] == "mega"]
                         + [t for t in sorted(kinds) if kinds[t] == "sat" and floor_of(t) > 0])
            for tag in receivers:
                floor = floor_of(tag)
                need = floor - country_total(tag)
                cap = capitals.get(tag)
                if need <= 0 or cap is None:
                    continue
                # Donantes: otros países del mod, el que más tiene primero.
                donors = sorted(
                    {assignment[sid] for sid in amount if assignment[sid] != tag},
                    key=lambda d: -country_total(d),
                )
                for donor in donors:
                    if need <= 0:
                        break
                    keep = floor_of(donor)
                    spare = country_total(donor) - keep
                    if spare <= 0:
                        continue
                    states = sorted((sid for sid in amount if assignment[sid] == donor),
                                    key=lambda sid: -(amount[sid] + delta[sid][res]))
                    for sid in states:
                        if need <= 0 or spare <= 0:
                            break
                        avail = amount[sid] + delta[sid][res]
                        take = min(avail, need, spare)
                        if take <= 0:
                            continue
                        take = int(take)
                        if take == 0:
                            continue
                        delta[sid][res] -= take
                        delta[cap][res] += take
                        need -= take
                        spare -= take
                        moved_total += take
                if need > 0 and last:
                    ctx.warn(f"recursos: {tag} queda con {floor - need:.0f} de {res} (no hay mas excedente fuera de la Anarquia).")

        # Invariante: lo que se sacó es exactamente lo que se puso.
        net = sum(d[res] for d in delta.values())
        if abs(net) > 1e-9:
            raise GenError(f"el total mundial de {res} cambio en {net}: la transferencia no cierra",
                           where="15_balance.yaml")
    if moved_total:
        ctx.note(f"recursos: {moved_total} unidades transferidas para los minimos; total mundial intacto")


def _industrialize(ctx, spec, assignment, by_state, added) -> None:
    slots_by_cat = ctx.vanilla.state_category_slots()
    shared = ctx.vanilla.shared_slot_buildings() or _shared_fallback(ctx)
    building = spec["building"]
    if not slots_by_cat:
        ctx.warn("industrializacion: no pude leer common/state_category/; se saltea.")
        return
    # Franja por tipo de país (2026-09-25): quien está por debajo del mínimo
    # recibe fábricas civiles; quien pasa el máximo pierde fábricas, primero
    # en sus states más industriales.
    band = spec.get("band") or {}
    kind = {c.tag: ("meganation" if c.is_major else "satellite" if c.is_subject else "anarchy")
            for c in ctx.spec.countries}
    targets = dict(spec.get("targets") or {})
    caps = spec.get("caps") or {}   # tope propio de un país (2026-09-30: la FCU)
    for tag, k in kind.items():
        if k not in band:
            continue
        low, high = band[k]
        high = min(high, caps.get(tag, high))
        owned = [by_state[sid] for sid, t in assignment.items() if t == tag and sid in by_state]
        if not owned:
            continue
        ic = sum(_ic(s) for s in owned)
        if ic < low:
            targets[tag] = max(int(low), int(targets.get(tag, 0)))
        elif ic > high:
            _deindustrialize(ctx, tag, owned, ic - int(high), added)
    for tag, target in targets.items():
        owned = [by_state[sid] for sid, t in assignment.items() if t == tag and sid in by_state]
        ic = sum(_ic(s) for s in owned)
        need = int(target) - ic
        if need <= 0:
            continue
        placed = 0
        for s in sorted(owned, key=lambda s: (-s.manpower, s.id)):
            free = _free_slots(s, slots_by_cat, shared) - sum(added[s.id].values())
            if free <= 0:
                continue
            n = min(free, need - placed)
            added[s.id][building] += n
            placed += n
            if placed >= need:
                break
        msg = f"industrializacion: {tag} {ic} -> {ic + placed} IC (+{placed} {building})"
        if placed < need:
            msg += f"; faltan {need - placed}: no hay mas slots libres"
        ctx.note(msg)
    _militarize(ctx, spec, assignment, by_state, added, kind)
    if spec.get("scale") is not None:
        _recortar(ctx, spec, assignment, by_state, added, kind)
    if spec.get("military_max"):
        _desmilitarizar(ctx, spec, assignment, by_state, added)


def _desmilitarizar(ctx, spec, assignment, by_state, added) -> None:
    """2026-12-20 ("la FCU debería empezar con una economía absolutamente civil"): un tope de fábricas militares por
    país; las que sobran pasan a civiles (misma IC), empezando por los states con más militares."""
    for tag, tope in (spec.get("military_max") or {}).items():
        owned = [by_state[sid] for sid, t in assignment.items() if t == tag and sid in by_state]

        def have(s, b):
            return (s.buildings or {}).get(b, 0) + added[s.id].get(b, 0)
        mil = sum(have(s, "arms_factory") for s in owned)
        sobra = mil - int(tope)
        movidas = 0
        while sobra > movidas:
            s = max(owned, key=lambda x: (have(x, "arms_factory"), -x.id))
            if have(s, "arms_factory") <= 0:
                break
            added[s.id]["arms_factory"] -= 1
            added[s.id]["industrial_complex"] += 1
            movidas += 1
        if movidas:
            ctx.note(f"industrializacion: {tag} {mil} -> {mil - movidas} fabricas militares "
                     f"({movidas} militares pasan a civiles, misma IC)")


def _recortar(ctx, spec, assignment, by_state, added, kind) -> None:
    """2026-11-08 ("sacale un 10% de las industrias iniciales", solo a la SHD): el país pierde la
    misma parte de sus civiles y de sus militares, sin bajar del mínimo de militares de su tipo."""
    escalas = spec["scale"] if isinstance(spec["scale"], dict) else {t: spec["scale"] for t in kind}
    mins = spec.get("military_min") or {}
    total_civ = total_mil = 0
    for tag, k in kind.items():
        if tag not in escalas:
            continue
        scale = float(escalas[tag])
        owned = [by_state[sid] for sid, t in assignment.items() if t == tag and sid in by_state]
        if not owned:
            continue

        def have(s, b):
            return (s.buildings or {}).get(b, 0) + added[s.id].get(b, 0)
        for b, piso in (("industrial_complex", 0), ("arms_factory", int(mins.get(k, 0)))):
            hay = sum(have(s, b) for s in owned)
            cortar = min(round(hay * (1 - scale)), max(0, hay - piso))
            while cortar > 0:
                s = max(owned, key=lambda x: (have(x, b), -x.id))   # siempre de la más industrial
                if have(s, b) <= 0:
                    break
                added[s.id][b] -= 1
                cortar -= 1
                if b == "arms_factory":
                    total_mil += 1
                else:
                    total_civ += 1
    ctx.note(f"industrializacion: menos industria inicial ({', '.join(f'{t} {round((1 - float(v)) * 100)}%' for t, v in escalas.items())}): "
             f"{total_civ} civiles y {total_mil} militares menos")


def _militarize(ctx, spec, assignment, by_state, added, kind) -> None:
    """2026-10-03 (la IA ponía divisiones a entrenar y las cancelaba): varias
    meganaciones arrancaban con 1 a 7 fábricas militares para equipar un
    ejército entero. Se pasan fábricas civiles a militares (misma IC) hasta el
    mínimo de su tipo, empezando por los states con más civiles."""
    mins = spec.get("military_min") or {}
    for tag, k in kind.items():
        need_total = int(mins.get(k, 0))
        if not need_total:
            continue
        owned = [by_state[sid] for sid, t in assignment.items() if t == tag and sid in by_state]
        if not owned:
            continue
        def have(s, b):
            return (s.buildings or {}).get(b, 0) + added[s.id].get(b, 0)
        mil = sum(have(s, "arms_factory") for s in owned)
        civ = sum(have(s, "industrial_complex") for s in owned)
        # nunca más de la mitad de las civiles: sin ellas no se construye nada
        need = min(need_total - mil, civ // 2)
        if need <= 0:
            continue
        moved = 0
        for s in sorted(owned, key=lambda s: (-have(s, "industrial_complex"), s.id)):
            while need > moved and have(s, "industrial_complex") > 0:
                added[s.id]["industrial_complex"] -= 1
                added[s.id]["arms_factory"] += 1
                moved += 1
            if moved >= need:
                break
        ctx.note(f"industrializacion: {tag} {mil} -> {mil + moved} fabricas militares "
                 f"({moved} civiles pasan a militares, misma IC)")


def _deindustrialize(ctx, tag, owned, excess, added) -> None:
    """Saca `excess` fábricas (civiles y militares, la que haya más en el
    state) empezando por los states más industriales."""
    removed = {"industrial_complex": 0, "arms_factory": 0}
    left = excess
    for s in sorted(owned, key=lambda s: (-_ic(s), s.id)):
        if left <= 0:
            break
        have = {k: (s.buildings or {}).get(k, 0) + added[s.id].get(k, 0) for k in removed}
        while left > 0 and (have["industrial_complex"] > 0 or have["arms_factory"] > 0):
            k = "industrial_complex" if have["industrial_complex"] >= have["arms_factory"] else "arms_factory"
            have[k] -= 1
            added[s.id][k] -= 1
            removed[k] += 1
            left -= 1
    total = sum(removed.values())
    ctx.note(f"industrializacion: {tag} baja {total} IC ({removed['industrial_complex']} civiles, "
             f"{removed['arms_factory']} militares) para quedar en la franja")


def _ic(s: StateInfo) -> int:
    b = s.buildings or {}
    return b.get("industrial_complex", 0) + b.get("arms_factory", 0)


def _extra_slots(ctx, assignment, by_state) -> dict[int, int]:
    """Espacios extra por región (15_balance -> construction.extra_slots)."""
    spec = ((ctx.spec.raw.get("balance") or {}).get("construction") or {}).get("extra_slots") or {}
    kind = {c.tag: ("meganation" if c.is_major else "satellite" if c.is_subject else "anarchy")
            for c in ctx.spec.countries}
    out: dict[int, int] = {}
    for sid, tag in assignment.items():
        n = int(spec.get(kind.get(tag), 0))
        if n > 0 and sid in by_state:
            out[sid] = n
    return out


def _shared_fallback(ctx) -> set[str]:
    """Si no se pudo leer common/buildings/, las fábricas de siempre: mejor
    contar de más que llenar una región por encima de sus espacios."""
    ctx.warn("edificios: no pude leer cuales comparten espacios (common/buildings/); uso la lista conocida.")
    return {"industrial_complex", "arms_factory", "dockyard", "synthetic_refinery",
            "fuel_silo", "rocket_site", "nuclear_reactor"}


def _free_slots(s: StateInfo, slots_by_cat: dict[str, int], shared: set[str]) -> int:
    total = slots_by_cat.get(s.category or "", 0)
    used = sum(v for k, v in (s.buildings or {}).items() if k in shared)
    return max(0, total - used)


def buildings_of(ctx: BuildContext, s: StateInfo) -> dict[str, int]:
    """Edificios del state después del balance (vanilla + industrialización)."""
    out = dict(s.buildings or {})
    for k, n in ((ctx.data.get("added_buildings") or {}).get(s.id) or {}).items():
        out[k] = out.get(k, 0) + n
    return out


def resources_of(ctx: BuildContext, s: StateInfo) -> dict[str, float]:
    """Recursos del state después de las transferencias."""
    out = dict(s.resources or {})
    for k, d in ((ctx.data.get("resource_delta") or {}).get(s.id) or {}).items():
        out[k] = out.get(k, 0.0) + d
    return {k: v for k, v in out.items() if v > 0}


def population_plan(ctx: BuildContext, assignment: dict[int, str]) -> dict[int, int]:
    """Población (manpower de los states) comprimida (15_balance.yaml -> population).

    Pedido del usuario (2026-09-26): bajar la población al ~15% y que crezca
    parejo ("que los chinos no tengan 500M y el Reino Celeste 5M"). Para cada
    país: objetivo = factor x T^c x R^(1-c), con T su total, R la mediana de
    su tipo (meganación, satélite, Anarquía) y c = compress (1 = mismas
    proporciones, 0 = todos iguales). Cada state se escala por objetivo/T.
    """
    spec = (ctx.spec.raw.get("balance") or {}).get("population")
    if not spec:
        return {}
    factor = float(spec.get("factor", 1.0))
    comp = float(spec.get("compress", 1.0))
    floor = int(spec.get("min_per_state", 1000))
    by_state = {s.id: s for s in ctx.vanilla.states()}
    kind = {c.tag: ("meganation" if c.is_major else "satellite" if c.is_subject else "anarchy") for c in ctx.spec.countries}
    totals: dict[str, int] = defaultdict(int)
    for sid, tag in assignment.items():
        if sid in by_state:
            totals[tag] += by_state[sid].manpower
    medians: dict[str, float] = {}
    for k in set(kind.values()):
        vals = sorted(v for t, v in totals.items() if kind.get(t) == k and v > 0)
        if vals:
            medians[k] = vals[len(vals) // 2]
    out: dict[int, int] = {}
    summary = []
    for tag, total in totals.items():
        if total <= 0 or tag not in kind:
            continue
        ref = medians.get(kind[tag], total)
        target = factor * (total ** comp) * (ref ** (1 - comp))
        scale = target / total
        for sid, t in assignment.items():
            if t == tag and sid in by_state:
                out[sid] = max(floor, int(by_state[sid].manpower * scale))
        if kind[tag] == "meganation":
            summary.append(f"{tag} {total / 1e6:.1f}M -> {target / 1e6:.1f}M")
    ctx.note("poblacion: " + ", ".join(sorted(summary)))
    return out


def manpower_of(ctx: BuildContext, s: StateInfo) -> int:
    """Población del state después del balance."""
    return (ctx.data.get("manpower_new") or {}).get(s.id, s.manpower)
