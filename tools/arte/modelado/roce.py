"""Un misil en vuelo no puede atravesar al que lo tira: distancia de cada misil, en cada cuadro, a los puntos del propio vehículo o barco en esa misma pose."""
import pathlib, sys; sys.path.insert(0, str(pathlib.Path(__file__).parent))
import importlib, numpy as np


def mundo(H, p):
    """Matriz de cada hueso en la pose p, con la de sus padres."""
    M = {}
    def de(h):
        if h not in M:
            padre, c = H[h]; c = np.array(c, float); q = p.get(h, (np.eye(3), (0, 0, 0)))
            A = np.eye(4); A[:3, :3] = np.array(q[0]) * (q[2] if len(q) > 2 else 1); A[:3, 3] = c - A[:3, :3] @ c + np.array(q[1], float)
            M[h] = (de(padre) if padre else np.eye(4)) @ A
        return M[h]
    for h in H:
        de(h)
    return M


for n in sys.argv[1:]:
    m = importlib.import_module(n)
    if not hasattr(m, "SAL"):
        continue
    o, H = m.construir(), m.huesos()
    P = {}
    for p in o.partes:
        if p["juego"] in ("misil", "llama"):
            continue
        v = np.c_[p["v"], np.ones(len(p["v"]))]
        T = np.array([[q[0], q[i], q[i + 1]] for q in p["f"] for i in range(1, len(q) - 1)]); w = np.r_[v, v[T].mean(1), (v[T[:, 0]] + v[T[:, 1]]) / 2, (v[T[:, 1]] + v[T[:, 2]]) / 2]
        for M, fn in o.copias[p["juego"]]:
            P.setdefault(fn(p["hueso"]), []).append(w @ M.T)
    P = {h: np.concatenate(L) for h, L in P.items()}
    G = {}
    for it in m.SAL.lista:
        mal, h = [], "misil_" + it[0]
        for f in range(it[4] + 7, it[4] + m.SAL.vuelo - 2):
            if f not in G:
                q = m.pose("attack", f); M = mundo(H, q); G[f] = (M, np.concatenate([(L @ M[h].T)[:, :3] for h, L in P.items()]))
            M, Q = G[f]
            d = (M[h] @ np.r_[np.array(it[1], float), 1])[:3]
            k = np.linalg.norm(Q - d, axis=1).min()
            if k < .45:
                mal.append((f - it[4], np.round(d, 1).tolist(), round(float(k), 2)))
        if mal:
            print(n, it[0], mal[:3], len(mal))
print("fin")
