"""Regenerates public/stitch/: everything the page needs to replay the drone photo stitching.

    /projects/orthomosaic/.venv/bin/python scripts/export_stitch.py

Reads the finished run of the orthomosaic pipeline. Positions come from its camera poses, the
pieces from its seam map, and the pictures from the original photos.
"""
import json
from pathlib import Path

import cv2, numpy as np, pycolmap, rasterio
from rasterio.enums import Resampling

SRC = Path('/projects/orthomosaic')
RUN = 'run_20260907_184959_2812'
OUT = Path(__file__).resolve().parents[1] / 'public/stitch'
WIDTH, THUMB, COLS = 1360, (176, 132), 19

OUT.mkdir(parents=True, exist_ok=True)
out = SRC / 'output/custom' / RUN
seam = np.load(out / 'seam_labels.npz')
labels, gsd, xmin, ymax = seam['labels'], float(seam['gsd']), float(seam['xmin']), float(seam['ymax'])
scale = WIDTH / labels.shape[1]
size = (WIDTH, round(labels.shape[0] * scale))

# The finished map, in colour and in near-infrared (NIR, red, green)
with rasterio.open(out / 'orthomosaic_rgb.tif') as f:
    rgb = f.read(out_shape=(3, size[1], size[0]), resampling=Resampling.average).transpose(1, 2, 0)
small = cv2.resize(labels, size, interpolation=cv2.INTER_NEAREST)
small[rgb.max(2) == 0] = 0
with rasterio.open(out / 'orthomosaic_5band.tif') as f:
    names = [str(d).lower() for d in f.descriptions]
    print('bands', names)
    find = lambda k: next(i + 1 for i, n in enumerate(names) if k(n))
    ids = [find(lambda n: 'nir' in n), find(lambda n: 'red' in n and 'edge' not in n), find(lambda n: 'green' in n)]
    five = f.read(ids, out_shape=(3, size[1], size[0]), resampling=Resampling.average).astype(np.float32)
ir = np.zeros((*small.shape, 3), np.uint8)
for i, band in enumerate(five):
    on = band[(small > 0) & np.isfinite(band)]
    lo, hi = np.percentile(on, [1, 99])
    ir[..., i] = np.nan_to_num(np.clip((band - lo) / (hi - lo), 0, 1) ** (1 / 1.5) * 255)
cv2.imwrite(str(OUT / 'map.webp'), rgb[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 80])
cv2.imwrite(str(OUT / 'infrared.webp'), ir[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 76])
cv2.imwrite(str(OUT / 'pieces.png'), np.dstack([np.zeros_like(small), small >> 8, small & 255]).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])

# Where each photo landed
rec = pycolmap.Reconstruction(str(SRC / 'project_custom' / RUN / 'sparse/0'))
a = json.loads((out / 'alignment_report.json').read_text())
s, R, t = a['scale'], np.array(a['rotation']), np.array(a['translation'])
cam = next(iter(rec.cameras.values()))
fx, fy, cx, cy = cam.params[:4]
K, dist = np.array([[fx, 0, cx], [0, fy, cy], [0, 0, 1.]]), np.array(cam.params[4:8])
with rasterio.open(out / 'surface_elevation.tif') as f:
    z = f.read(1)
    ground = float(np.nanmedian(z[np.isfinite(z) & (z > 0)]))
views = sorted((im for im in rec.images.values() if im.has_pose), key=lambda im: im.name)
assert len(views) == 328 and labels.max() <= len(views)
corners = np.array([[0, 0, 1], [cam.width, 0, 1], [0, cam.height, 1], [cam.width, cam.height, 1.]]).T
rays = np.linalg.inv(K) @ corners

rows = -(-len(views) // COLS)
atlas = np.zeros((rows * THUMB[1], COLS * THUMB[0], 3), np.uint8)
bands = json.loads((out / 'band_registration.json').read_text())['bands']
photos, check = [], []
for i, im in enumerate(views):
    C = s * R @ im.projection_center() + t
    d = (R @ im.cam_from_world().rotation.matrix().T) @ rays
    xy = C[:2, None] + (ground - C[2]) / d[2] * d[:2]
    q = np.stack([(xy[0] - xmin) / gsd * scale, (ymax - xy[1]) / gsd * scale], 1)
    photos.append([round(float(v), 1) for v in q.ravel()])
    cap = Path(im.name).stem.removeprefix('IMG_')
    path = next(SRC.glob(f'input/RedEdgeImageSet/0000SET/*/IMG_{cap}_2.tif')).parent
    planes = []
    for name, k in (('red', 3), ('green', 2), ('blue', 1)):
        raw = cv2.imread(str(path / f'IMG_{cap}_{k}.tif'), cv2.IMREAD_UNCHANGED).astype(np.float32)
        if name != 'green':
            raw = cv2.warpPerspective(raw, np.array(bands[name]['green_to_band']), raw.shape[::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        planes.append(cv2.resize(cv2.undistort(raw, K, dist), THUMB, interpolation=cv2.INTER_AREA))
    photo = np.dstack(planes)
    # Tone-match each photo to the finished map underneath it, so only the stitching is on show
    H = cv2.getPerspectiveTransform(q.astype(np.float32), np.float32([[0, 0], [THUMB[0], 0], [0, THUMB[1]], list(THUMB)]))
    under = cv2.warpPerspective(rgb, H, THUMB, flags=cv2.INTER_AREA).astype(np.float32)
    on = under.max(2) > 0
    tone = np.zeros_like(photo)
    for b in range(3):
        g = np.sqrt(np.maximum(photo[..., b], 0))
        ref = under[..., b][on] if on.sum() > 500 else rgb[..., b][small > 0]
        src = g[on] if on.sum() > 500 else g
        tone[..., b] = (g - src.mean()) / (src.std() + 1e-6) * ref.std() + ref.mean()
    r, c = divmod(i, COLS)
    atlas[r * THUMB[1]:(r + 1) * THUMB[1], c * THUMB[0]:(c + 1) * THUMB[0]] = np.clip(tone, 0, 255)
    if on.mean() > .95:
        check.append(np.corrcoef(cv2.GaussianBlur(tone, (0, 0), 1.5).mean(2)[on], cv2.GaussianBlur(under, (0, 0), 1.5).mean(2)[on])[0, 1])
print('photo against map, median correlation', round(float(np.median(check)), 3), 'over', len(check))
cv2.imwrite(str(OUT / 'photos.webp'), atlas[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 68])
(OUT / 'stitch.json').write_text(json.dumps({'size': size, 'thumb': THUMB, 'cols': COLS, 'photos': photos}, separators=(',', ':')))
print('ground', round(ground, 1), 'size', size, 'covered MP', round((labels > 0).mean() * 7220 * 8825 / 1e6, 1), 'photos with a piece', len(np.unique(small)) - 1)
