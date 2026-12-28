"""Hornea un módulo de este directorio con el taller del mod y deja obra.npz + texturas para convertir.py.

    python hornear_shooter.py <raíz del mod> <módulo | módulo:parte> <carpeta del volcado> [lado] [muestras]
"""
import importlib, json, os, sys, time
import numpy as np
import bpy, bmesh
MOD, NOM, SAL = sys.argv[1], sys.argv[2], sys.argv[3]
LADO, MUE = int(sys.argv[4]) if len(sys.argv) > 4 else 1024, int(sys.argv[5]) if len(sys.argv) > 5 else 2
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AQUI, MOD + '/tools/arte/modelado']
import pathlib
import hornear as H
bpy.ops.wm.read_factory_settings(use_empty=True)
m = importlib.import_module(NOM.split(':')[0]); m = m.de(NOM.split(':')[1]) if ':' in NOM else m; H.MATS.clear()      # generales:EFE
for k, x in m.MATS.items(): H.MATS[k] = {**dict(g=.6, s=1., me=0., r=.5), **x}
_mat = H.material
def material(n, d):
    a, k = _mat(n, d); k['orm'].node.inputs[0].default_value = d.get('em', 0.); return a, k
H.material = material


def enderezar(obra):
    """Da vuelta las piezas cerradas que quedaron con las caras para adentro: si no, tapadas() las saca por invisibles."""
    n = 0
    for p in obra.partes:
        lados = {}
        for c in p['f']:
            for a in range(len(c)): k = (c[a], c[(a + 1) % len(c)]); lados[k] = lados.get(k, 0) + 1
        if any(lados.get((a, b), 0) + lados.get((b, a), 0) != 2 for a, b in lados): continue      # abierta: manda quien la modeló
        A = np.array(p['v'], float); A = A - A.mean(0); vol = sum(np.dot(A[c[0]], np.cross(A[c[i]], A[c[i + 1]])) for c in p['f'] for i in range(1, len(c) - 1))
        if vol > 0 and max(lados.values()) == 1: continue
        b = bmesh.new(); V = [b.verts.new(x) for x in A]; [b.faces.new([V[i] for i in c]) for c in p['f']]; b.verts.index_update()
        bmesh.ops.recalc_face_normals(b, faces=b.faces); p['f'] = [tuple(v.index for v in c.verts) for c in b.faces]; b.free(); n += 1
    print('piezas enderezadas:', n, flush=True)


t0 = time.time(); obra = m.construir(); enderezar(obra); ob = H.armar(obra)
if not ob.data.uv_layers: raise SystemExit('sin UV')
sal = pathlib.Path(SAL); sal.mkdir(parents=True, exist_ok=True)
bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 4
H.hornear(ob, sal, LADO, MUE)
me = ob.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); nv = len(me.vertices)
P = np.empty(nv * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) / m.ESC
T = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('vertices', T); L = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('loops', L)
N = np.array([c.vector[:] for c in me.corner_normals], 'f4'); U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers['UVMap'].data.foreach_get('uv', U); U = U.reshape(-1, 2); U = U - np.floor(U - 1e-6 * (U > .5))
g = [x.name for x in ob.vertex_groups]; J = np.array([v.groups[0].group for v in me.vertices])
np.savez_compressed(sal / 'obra.npz', p=P[T], n=N[L], u=U[L], j=J[T], g=np.array(g), corre=json.dumps(getattr(obra, 'corre', {})))
print(NOM, nt, 'triángulos', f'{time.time() - t0:.0f} s')
