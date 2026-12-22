"""Packs the NeuroFly controller for the browser: public/fly/fly.bin and fly.json.

usage: python3 scripts/export_fly.py <flylilboy folder> <output folder>

Needs numpy and pyarrow. The folder must hold the male CNS annotations feather
file and the flappy_fly package with its trained theta_spike_real.npy.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pyarrow.feather as feather

root, out = Path(sys.argv[1]), Path(sys.argv[2])
sys.path.insert(0, str(root))
from flappy_fly.controllers import load_controller  # noqa: E402
from flappy_fly.reservoir import FLOW_TYPES, LOOM_TYPES, OBJECT_TYPES  # noqa: E402

CONTEXT_CELLS = 56000  # unsimulated cell bodies drawn faintly behind the network
MISSING = 32767  # marks a neuron with no mapped position

table = feather.read_table(root / "body-annotations-male-cns-v1.0-minconf-0.5.feather",
                           columns=["bodyId", "somaLocation", "tosomaLocation"])
row = {int(b): i for i, b in enumerate(table["bodyId"].to_numpy())}
soma, tosoma = table["somaLocation"].to_pylist(), table["tosomaLocation"].to_pylist()

z = np.load(root / "flappy_fly/reservoir.npz")
position = np.full((len(z["bodies"]), 3), np.nan)
for k, body in enumerate(z["bodies"]):
    i = row.get(int(body))
    if i is not None and (soma[i] or tosoma[i]):
        position[k] = soma[i] or tosoma[i]
everyone = np.array([s for s in soma if s], float)

controller = load_controller("spike", seed=20003)
net = controller.res
keep = z["Wraw"] >= net.wmin
order = np.argsort(z["J"][keep], kind="stable")
weight = z["Wraw"][keep][order]
assert (z["I"][keep][order] == net.I).all() and weight.max() < 65536

low, high = everyone.min(0), everyone.max(0)
centre, scale = (low + high) / 2, 30000 / ((high - low).max() / 2)
cells = np.where(np.isnan(position), MISSING, (position - centre) * scale).round().astype("<i2")
simulated = {tuple(p) for p in position[~np.isnan(position[:, 0])].astype(int)}
shuffled = everyone[np.random.default_rng(1).permutation(len(everyone))]
context = np.array([p for p in shuffled if tuple(p.astype(int)) not in simulated][:CONTEXT_CELLS])

group = np.zeros(net.N, "u1")
for g, types in enumerate((FLOW_TYPES, LOOM_TYPES, OBJECT_TYPES), 1):
    group[np.isin(net.types, types)] = g
pool = np.full(net.N, 255, "u1")
for k, members in enumerate(net.pools):
    pool[members] = k

by_source = np.argsort(net.I, kind="stable")
blobs = {
    "pos": cells, "grp": group, "inh": (net.sgn < 0).astype("u1"), "pool": pool,
    "wob": net._wob.astype("<f8"), "deg": np.bincount(net.I, minlength=net.N).astype("<u2"),
    "post": net.J[by_source].astype("<u2"), "w": weight[by_source].astype("<u2"),
    "ctx": ((context - centre) * scale).round().astype("<i2"),
}
meta = {"n": net.N, "edges": len(net.I), "theta": controller.theta.tolist(), "pools": controller.names,
        "poolN": [len(p) for p in net.pools], "at": {}}
data = b""
for name, blob in blobs.items():
    data += b"\0" * (-len(data) % 8)
    meta["at"][name] = [len(data), int(blob.size)]
    data += np.ascontiguousarray(blob).tobytes()
(out / "fly.bin").write_bytes(data)
(out / "fly.json").write_text(json.dumps(meta, separators=(",", ":")))
print(f"{net.N} neurons, {len(net.I)} connections, {len(data) / 1e6:.2f} MB")
