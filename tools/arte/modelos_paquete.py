"""Modelos 3D que llegan en el formato del juego (2026-11-21, La Red 01 a 04).

El paquete trae gfx/models/units/<pieza>/ (malla, .anim, DDS, PNG sueltos, .blend, vista previa) y
gfx/entities/<pieza>.gfx (la malla en objectTypes) + <pieza>.asset (la entidad). Esto lo pasa al
formato de assets/modelos/<pieza>/ que usa el armado (tools/gen/emitters/modelos.py): un solo
gfx/entities/<pieza>.asset con animaciones, malla y entidad, para que el armado arregle huesos y
giro, y escale. Los PNG de color, metal, rugosidad y normal no van (el juego usa los DDS).

    python3 -m tools.arte.modelos_paquete <carpeta del zip descomprimido> [fecha]
"""
import datetime
import pathlib
import re
import shutil
import sys

from PIL import Image

REPO = pathlib.Path(__file__).resolve().parents[2]
src = pathlib.Path(sys.argv[1])
dst = REPO / "assets" / "modelos"
fecha = sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat()
hechas = []
avisos: list[str] = []


def revisar(pieza: str, carpeta: pathlib.Path, unidades: pathlib.Path) -> list[str]:
    """2026-12-04 ("fijate qué errores de ChatGPT podés corregir"): lo que siempre llega mal se arregla acá
    y lo que no tiene arreglo se avisa.
      - el relieve en el formato común (RGB, alfa vacía): pasa al del juego (R=G=X, B=0, A=Y) desde el PNG;
      - el relieve liso (un violeta parejo): se saca del dibujo de la textura;
      - más de 23.000 triángulos (lo pedido es hasta 17.000 en infantería, 22.000 en los complicados), o le falta alguna de las cuatro animaciones: aviso."""
    import numpy as np
    sys.path.insert(0, str(REPO))
    from tools.arte.materiales_modelos import _dds, normales
    from tools.gen import pdxbin
    out = []
    dds = unidades / f"{pieza}_normal.dds"
    n = np.asarray(Image.open(dds).convert("RGBA")).astype(float)
    sd = [n[..., i].std() for i in range(4)]
    if max(sd) < 3:
        rgb = normales(Image.open(unidades / f"{pieza}_diffuse.dds").convert("RGB"), 1.0)[0]
        r, g, _b = rgb.split()
        _dds(Image.merge("RGBA", (r, r, Image.new("L", rgb.size, 0), g)), dds)
        out.append(f"{pieza}: el relieve vino liso; se sacó del dibujo de la textura")
    elif sd[2] > 3 and sd[3] < 1:
        png = carpeta / f"{pieza}_normal.png"
        base = Image.open(png if png.exists() else dds).convert("RGB")
        r, g, _b = base.split()
        _dds(Image.merge("RGBA", (r, r, Image.new("L", base.size, 0), g)), dds)
        out.append(f"{pieza}: el relieve vino en el formato común; se pasó al del juego")
    malla = pdxbin.leer((unidades / f"{pieza}.mesh").read_bytes())
    tris = sum(len(x.get("tri") or []) // 3 for x in malla.todos() if x.nombre == "mesh")
    # 2026-12-05: lo pedido es hasta 17.000 en infantería y hasta 22.000 en los modelos complicados (vehículos
    # con patas, barcos grandes: los más pesados que andan bien rondan 24.000); se avisa desde 23.000
    # 2026-12-09 ("mayor cantidad de triángulos posibles, total no aparecen muchos"): las fortalezas terrestres, hasta 50.000
    tope = 52000 if pieza.endswith("_fortaleza") else 23000
    if tris > tope:
        out.append(f"{pieza}: {tris} triángulos (lo pedido es hasta 17.000 en infantería, 22.000 en los complicados y 50.000 "
                   f"en las fortalezas; pesa en el mapa)")
    faltan = [c for c in ("idle", "move", "attack", "die") if not (unidades / f"{pieza}_{c}.anim").exists()]
    if faltan:
        out.append(f"{pieza}: faltan las animaciones {', '.join(faltan)}")
    return out


for carpeta in sorted((src / "gfx/models/units").iterdir()):
    pieza = carpeta.name                      # ZRD_infanteria
    if not re.match(r"^[A-Z]{2,3}_", pieza):   # 2026-12-05: también MN_ (las formas)
        continue
    out = dst / pieza
    unidades = out / "gfx/models/units" / pieza
    # 2026-12-20 (Megaterio II, Pampa IV: el .asset ya trae malla, animaciones y entidad, y no hay .gfx; además
    # las texturas pueden llamarse _diff/_spec): se revisa todo ANTES de borrar la pieza vieja, así un paquete
    # con otro formato no deja la pieza a medias
    ent_txt = (src / "gfx/entities" / f"{pieza}.asset").read_text(encoding="utf-8-sig")
    gfx_path = src / "gfx/entities" / f"{pieza}.gfx"
    unificado = not gfx_path.exists() and "pdxmesh" in ent_txt
    anims = sorted(carpeta.glob("*.anim"))
    copiar = [carpeta / f"{pieza}.mesh", *anims, *sorted(carpeta.glob("*.dds"))]
    faltan = [f.name for f in copiar if not f.exists()] + ([] if unificado or gfx_path.exists() else [gfx_path.name])
    if faltan:
        avisos.append(f"{pieza}: el paquete no trae {', '.join(faltan)}; no se toca la pieza")
        continue
    # 2026-12-04 (infantería de las facciones): la vista puede venir suelta en la raíz (Vista_3-4_<nombre>.png)
    previa = carpeta / f"{pieza}_preview.png"
    if not previa.exists():
        # 2026-12-09 (fortalezas terrestres): o <pieza>_3-4.png en la raíz del zip; 2026-12-20: o en Vistas/
        previa = next(iter(sorted(src.glob("Vista*.png")) + sorted(carpeta.glob("*preview*.png"))
                           + sorted(src.glob(f"{pieza}_3-4.png")) + sorted(src.glob("Vistas/*.jpg"))
                           + sorted(src.glob("Vistas/*.png")) + sorted(src.glob("preview/*.png"))), None)
    if previa is None:
        avisos.append(f"{pieza}: el paquete no trae vista previa; no se toca la pieza")
        continue
    viejo_db = sorted((out / "gfx/interface").rglob("*.txt")) if out.exists() else []
    guardados = {f.relative_to(out): f.read_bytes() for f in viejo_db}
    if out.exists():
        shutil.rmtree(out)
    unidades.mkdir(parents=True)
    for f in copiar:
        shutil.copy2(f, unidades / f.name)
    for rel, data in guardados.items():     # la lista del diseñador de la pieza vieja se conserva
        (out / rel).parent.mkdir(parents=True, exist_ok=True)
        (out / rel).write_bytes(data)
    blend = carpeta / f"{pieza}.blend"
    if not blend.exists():                     # 2026-12-09 (fortalezas): el .blend en la raíz del zip
        blend = src / f"{pieza}.blend"
    if not blend.exists():                     # 2026-12-20 (Centinela 6x6): o en fuentes/, con otra mayúscula
        blend = next((b for b in src.rglob("*.blend") if b.stem.lower() == pieza.lower()), blend)
    if blend.exists():
        shutil.copy2(blend, out / f"{pieza}.blend")
    vista = Image.open(previa).convert("RGB")
    vista.thumbnail((800, 800))
    vista.save(out / "vista.png", optimize=True)
    if unificado:
        (out / "gfx/entities").mkdir(parents=True)
        (out / "gfx/entities" / f"{pieza}.asset").write_text(ent_txt, encoding="utf-8")
        hechas.append(pieza)
        if (unidades / f"{pieza}_normal.dds").exists() and (unidades / f"{pieza}_diffuse.dds").exists():
            avisos += revisar(pieza, carpeta, unidades)
        continue
    # la entidad tal como vino; la malla y las animaciones con la ruta desde la raíz
    gfx_txt = gfx_path.read_text(encoding="utf-8-sig")
    malla = re.search(r'name\s*=\s*"([^"]+)"', gfx_txt).group(1)
    ids = re.findall(r'animation\s*=\s*\{\s*id\s*=\s*"(\w+)"\s*type\s*=\s*"(\w+)"\s*\}', gfx_txt)
    nombres = {a.stem.removeprefix(pieza + "_"): a.name for a in anims}
    partes = [f"# {fecha}: modelo animado {pieza} ({', '.join(nombres)})"]
    for clip, archivo in nombres.items():
        partes.append(f'animation = {{\n    name = "{pieza}_{clip}_animation"\n'
                      f'    file = "gfx/models/units/{pieza}/{archivo}"\n}}\n')
    lineas = [f'pdxmesh = {{\n    name = "{malla}"\n    file = "gfx/models/units/{pieza}/{pieza}.mesh"\n    scale = 1.0']
    for i, _t in ids:
        # 2026-12-01 (NRE: "NRE_infanteria_detalle_idle_animation"): el nombre lo pone esto, sea cual sea el que vino
        assert i in nombres, (pieza, i, sorted(nombres))
        lineas.append(f'    animation = {{ id = "{i}" type = "{pieza}_{i}_animation" }}')
    lineas.append("}\n")
    partes.append("\n".join(lineas))
    partes.append(ent_txt.strip() + "\n")
    (out / "gfx/entities").mkdir(parents=True)
    (out / "gfx/entities" / f"{pieza}.asset").write_text("\n".join(partes), encoding="utf-8")
    hechas.append(pieza)
    avisos += revisar(pieza, carpeta, unidades)
print("piezas:", ", ".join(hechas))
for a in avisos:
    print("  !", a)
