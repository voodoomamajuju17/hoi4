"""Caras repetidas en el mismo lugar (se hornean negras): python duplicadas.py <modulo> [<modulo> ...]

Pasa cuando una pieza centrada en x = 0 está en un juego que se copia espejado.
"""
import importlib
import sys
from collections import Counter

import numpy as np

for m in sys.argv[1:]:
    o = importlib.import_module(m).construir()
    vistas, C, D = {}, Counter(), {}
    for p in o.partes:
        for M, _ in o.copias.get(p["juego"], [(np.eye(4), None)]):
            v = p["v"] @ M[:3, :3].T + M[:3, 3]
            giro = -1 if np.linalg.det(M[:3, :3]) < 0 else 1
            for f in p["f"]:
                q = v[f]
                n = giro * np.cross(q[1] - q[0], q[2] - q[1])
                largo = np.linalg.norm(n)
                if largo < 1e-9:
                    continue
                k = (*np.round(q.mean(0), 2) + 0., *np.round(n / largo, 1) + 0.)
                if k in vistas:
                    C[(p["juego"], p["m"], p["linea"])] += 1
                    D.setdefault((p["juego"], p["m"]), []).append(k[:3])
                vistas[k] = f
    print(m, "caras repetidas:", sum(C.values()), {k[:2]: (n, [tuple(float(round(x, 1)) for x in np.min(D[k[:2]], 0)), tuple(float(round(x, 1)) for x in np.max(D[k[:2]], 0))]) for k, n in C.most_common(12)})
