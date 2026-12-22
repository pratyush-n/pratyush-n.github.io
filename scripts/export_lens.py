"""Regenerates public/lens/: the street photo in the hero and what a neural network computes from it.

    /projects/computer_vision/.venv/bin/python scripts/export_lens.py street.jpg yolox_s.onnx yolox_nano.onnx

street.jpg  "Road in India" by Patrick Nouhailler, CC BY-SA 2.0
            https://commons.wikimedia.org/wiki/File:Road_in_India_(5472802655).jpg
yolox_*     YOLOX release 0.1.1rc0, Apache 2.0, https://github.com/Megvii-BaseDetection/YOLOX

The still picture uses YOLOX-S. The camera mode uses YOLOX-Nano, exported here with extra outputs
so the page can read the same kinds of layers live.
"""
import json, sys
from pathlib import Path

import cv2, numpy as np, onnx, onnxruntime as ort
from onnx import helper, numpy_helper, shape_inference

OUT = Path(__file__).resolve().parents[1] / 'public/lens'
STAGES = [('Edges', 4), ('Textures', 5), ('Patterns', 6), ('Parts', 5), ('Whole scene', 5), ('Putting it together', 4)]
NAMES = 'person|bicycle|car|motorcycle|airplane|bus|train|truck|boat|traffic light|fire hydrant|stop sign|parking meter|bench|bird|cat|dog|horse|sheep|cow|elephant|bear|zebra|giraffe|backpack|umbrella|handbag|tie|suitcase|frisbee|skis|snowboard|sports ball|kite|baseball bat|baseball glove|skateboard|surfboard|tennis racket|bottle|wine glass|cup|fork|knife|spoon|bowl|banana|apple|sandwich|orange|broccoli|carrot|hot dog|pizza|donut|cake|chair|couch|potted plant|bed|dining table|toilet|tv|laptop|mouse|remote|keyboard|phone|microwave|oven|toaster|sink|fridge|book|clock|vase|scissors|teddy bear|hair dryer|toothbrush'.split('|')


def taps(model):
    """Output of the first layer, of each backbone stage, and of the finest merged stage."""
    g = shape_inference.infer_shapes(model).graph
    shape = {v.name: [d.dim_value for d in v.type.tensor_type.shape.dim] for v in g.value_info}
    size = g.input[0].type.tensor_type.shape.dim[2].dim_value
    acts, ups, seen = [], 0, 0
    for n in g.node:
        if n.op_type == 'Resize': ups += 1
        s = shape.get(n.output[0], [])
        if n.op_type == 'Mul' and len(s) == 4 and s[2] > 1: acts.append((n.output[0], size // s[2], ups))
    last = lambda stride, up: [a for a in acts if a[1] == stride and a[2] == up]
    # after the second Resize the network merges at stride 8, then starts downsampling again
    merged = []
    for a in [a for a in acts if a[2] == 2]:
        if a[1] != 8: break
        merged.append(a)
    return [last(2, 0)[0][0], last(4, 0)[-1][0], last(8, 0)[-1][0], last(16, 0)[-1][0], last(32, 0)[-1][0], merged[-1][0]]


def prepare(img, n):
    r = min(n / img.shape[0], n / img.shape[1])
    small = cv2.resize(img, (round(img.shape[1] * r), round(img.shape[0] * r)), interpolation=cv2.INTER_AREA)
    x = np.full((n, n, 3), 114, np.uint8); x[:small.shape[0], :small.shape[1]] = small
    return x.transpose(2, 0, 1)[None].astype(np.float32), r, small.shape[0] / n


def normal(a):
    lo, hi = np.percentile(a, 2, axis=(1, 2)), np.percentile(a, 99.7, axis=(1, 2))
    n = np.clip((a - lo[:, None, None]) / np.maximum(hi - lo, 1e-6)[:, None, None], 0, 1)
    flip = np.median(n, axis=(1, 2)) > .5
    n[flip] = 1 - n[flip]
    return n, flip, hi - lo


def choose(a, count):
    n, flip, reach = normal(a)
    good = n.std((1, 2)) * (reach > .05 * reach.max())
    v = (n - n.mean((1, 2), keepdims=True)).reshape(len(n), -1); v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-9
    picked = [int(good.argmax())]
    while len(picked) < count:  # strong channels that don't repeat each other
        picked.append(int((good * (1 - np.abs(v @ v[picked].T).max(1))).argmax()))
    return picked, [bool(flip[c]) for c in picked], n[picked]


street = cv2.imread(sys.argv[1])
h, w = street.shape[:2]
street = cv2.resize(street[int(h * .105):int(h * .105) + round(w / 1.5)], (1536, 1024), interpolation=cv2.INTER_AREA)
for x, y, a, b in ((435, 842, 540, 948), (796, 634, 878, 668)):  # two readable number plates
    street[y:b, x:a] = cv2.GaussianBlur(street[y:b, x:a], (0, 0), 9)

model = onnx.load(sys.argv[2])
names = taps(model); print('s   ', names)
model.graph.output.extend(onnx.ValueInfoProto(name=v) for v in names)
s = ort.InferenceSession(model.SerializeToString(), providers=['CPUExecutionProvider'])
x, r, part = prepare(street, 640)
out = s.run(None, {'images': x})
p = out[0][0]
grid = np.concatenate([np.stack([*np.meshgrid(np.arange(640 // k), np.arange(640 // k)), np.full((640 // k,) * 2, k)], 2).reshape(-1, 3) for k in (8, 16, 32)])
score = p[:, 4:5] * p[:, 5:]
keep = score.max(1) > .4
mid, wh = (p[keep, :2] + grid[keep, :2]) * grid[keep, 2:], np.exp(p[keep, 2:4]) * grid[keep, 2:]
box = np.concatenate([mid - wh / 2, wh], 1) / r / street.shape[1]  # in units of photo width
cls, top = score[keep].argmax(1), score[keep].max(1)
found = [[NAMES[cls[i]], round(float(top[i]), 2), [round(float(v), 4) for v in box[i]]] for i in cv2.dnn.NMSBoxesBatched(box.tolist(), top.tolist(), cls.tolist(), .4, .45)]
print([(a, b) for a, b, _ in found])

CELL, COLS = (480, 320), 6
cells, sheets = [], []
crop = lambda m: m[:max(1, round(m.shape[0] * part))]
for (label, count), a in zip(STAGES, out[1:]):
    _, _, maps = choose(np.stack([crop(c) for c in a[0]]), count)
    for m in maps: cells.append(m); sheets.append([label, m.shape[1], m.shape[0]])
best = score.max(1)
heat = np.zeros((80, 80), np.float32)
for k, a, b in ((8, 0, 6400), (16, 6400, 8000), (32, 8000, 8400)):
    heat = np.maximum(heat, np.kron(best[a:b].reshape(640 // k, -1), np.ones((k // 8,) * 2)))
heat = crop(heat); cells.append(np.clip(heat * 1.1, 0, 1)); sheets.append(['Where it’s sure', heat.shape[1], heat.shape[0]])
atlas = np.zeros((CELL[1] * -(-len(cells) // COLS), CELL[0] * COLS), np.uint8)
for i, m in enumerate(cells):
    r0, c0 = divmod(i, COLS)
    atlas[r0 * CELL[1]:(r0 + 1) * CELL[1], c0 * CELL[0]:(c0 + 1) * CELL[0]] = cv2.resize((m * 255).astype(np.uint8), CELL, interpolation=cv2.INTER_NEAREST)
OUT.mkdir(parents=True, exist_ok=True)
cv2.imwrite(str(OUT / 'layers.webp'), atlas, [cv2.IMWRITE_WEBP_QUALITY, 80])
cv2.imwrite(str(OUT / 'street.webp'), street, [cv2.IMWRITE_WEBP_QUALITY, 82])

# Camera model: YOLOX-Nano plus the chosen channels of the same stages
nano = onnx.load(sys.argv[3])
names = taps(nano); print('nano', names)
probe = onnx.load(sys.argv[3]); probe.graph.output.extend(onnx.ValueInfoProto(name=v) for v in names)
x, _, part = prepare(street, 416)
out = ort.InferenceSession(probe.SerializeToString(), providers=['CPUExecutionProvider']).run(None, {'images': x})
flips = []
for i, ((_, count), a, name) in enumerate(zip(STAGES, out[1:], names)):
    picked, flip, _ = choose(np.stack([crop(c) for c in a[0]]), count)
    flips += [int(f) for f in flip]
    nano.graph.initializer.append(numpy_helper.from_array(np.array(picked, np.int64), f'pick{i}'))
    nano.graph.node.append(helper.make_node('Gather', [name, f'pick{i}'], [f'stage{i}'], axis=1))
    nano.graph.output.append(helper.make_tensor_value_info(f'stage{i}', onnx.TensorProto.FLOAT, [1, count, *a.shape[2:]]))
onnx.checker.check_model(nano)
onnx.save(nano, str(OUT / 'nano.onnx'))
(OUT / 'lens.json').write_text(json.dumps({'cols': COLS, 'cell': CELL, 'sheets': sheets, 'found': found, 'flips': flips, 'names': NAMES}, ensure_ascii=False))
