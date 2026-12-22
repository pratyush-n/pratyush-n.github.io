"""Regenerates public/krishi/: real Sentinel-2 passes and weather for Krishi-Sathi's six pilot sites.

    /projects/orthomosaic/.venv/bin/python scripts/export_krishi.py path/to/krishi-sathi earth.jpg

Bands come from the public Sentinel-2 L2A archive on AWS, weather from Open-Meteo's archive, and crops,
sowing dates and irrigation from the project's own config.py. Tiles sit on farmland near each site,
because two of the configured points fall inside cities.
earth.jpg   https://commons.wikimedia.org/wiki/File:Land_ocean_ice_2048.jpg (NASA, public domain)
"""
import datetime as dt, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2, numpy as np, rasterio
from rasterio.warp import transform

sys.path.insert(0, sys.argv[1])
from config import CROP_PROFILES, PILOT_SITES  # noqa: E402

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES')
OUT = Path(__file__).resolve().parents[1] / 'public/krishi'
COGS = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
BANDS = ['B02', 'B03', 'B04', 'B05', 'B08', 'B8A', 'B11', 'B12']
SIDE = 6400  # metres
# key: (label, config site, field id, lon, lat, scene)
SITES = {
    'nashik': ('Nashik', 'nashik', 'NSK-F01', 73.925, 19.965, '43/Q/CC/2026/10/S2A_43QCC_20261002_0_L2A'),
    'ludhiana': ('Ludhiana', 'ludhiana', 'LDH-F01', 75.931, 30.992, '43/R/EQ/2026/2/S2C_43REQ_20260215_0_L2A'),
    'varanasi': ('Varanasi', 'varanasi', 'VNS-F01', 82.897, 25.380, '44/R/PP/2026/2/S2B_44RPP_20260218_0_L2A'),
    'bhopal': ('Bhopal', 'bhopal', 'BPL-F01', 77.557, 23.186, '43/Q/GF/2026/11/S2C_43QGF_20261126_0_L2A'),
    'hyderabad': ('Hyderabad', 'icrisat', 'ICR-F01', 78.124, 17.270, '43/Q/HV/2026/10/S2B_43QHV_20261009_0_L2A'),
    'coimbatore': ('Coimbatore', 'coimbatore', 'CBE-F01', 76.868, 10.993, '43/P/GN/2026/8/S2B_43PGN_20260830_0_L2A'),
}


def read(job):
    key, band, size = job
    *_, lon, lat, scene = SITES[key]
    with rasterio.open(f'{COGS}{scene}/{band}.tif') as f:
        x, y = (v[0] for v in transform('EPSG:4326', f.crs, [lon], [lat]))
        x, y = round(x / 20) * 20, round(y / 20) * 20
        w = rasterio.windows.from_bounds(x - SIDE / 2, y - SIDE / 2, x + SIDE / 2, y + SIDE / 2, f.transform)
        return job, f.read(1, window=w, out_shape=(size, size), resampling=rasterio.enums.Resampling.average).astype(np.float32)


def weather(key):
    *_, lon, lat, scene = SITES[key]
    end = dt.datetime.strptime(scene.split('_')[2], '%Y%m%d').date()
    url = (f'https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date={end - dt.timedelta(days=6)}&end_date={end}'
           '&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum,wind_speed_10m_max,et0_fao_evapotranspiration&timezone=Asia%2FKolkata')
    d = json.loads(subprocess.run(['curl', '-s', '-m', '30', url], capture_output=True, text=True, check=True).stdout)['daily']
    mean = lambda n: round(float(np.mean(d[n])), 1)
    return key, {'rain': round(sum(d['precipitation_sum']), 1), 'et0': round(sum(d['et0_fao_evapotranspiration']), 1), 'tmax': mean('temperature_2m_max'),
                 'tmin': mean('temperature_2m_min'), 'humidity': mean('relative_humidity_2m_mean'), 'wind': mean('wind_speed_10m_max')}


OUT.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(12) as pool:
    skies = dict(pool.map(weather, SITES))
    jobs = [(k, b, 320) for k in SITES for b in BANDS] + [(k, b, 640) for k in SITES for b in ('B02', 'B03', 'B04')]
    got = {j: a for j, a in pool.map(read, jobs)}

sites = []
for key, (label, site, field, lon, lat, scene) in SITES.items():
    cfg = PILOT_SITES[site]
    f = next(f for f in cfg['fields'] if f['id'] == field)
    name = scene.rsplit('/', 1)[1]
    date = dt.datetime.strptime(name.split('_')[2], '%Y%m%d')
    age = (date - dt.datetime.fromisoformat(f['sowing_date'])).days
    kc = next((s['kc'] for s in CROP_PROFILES[f['crop']]['growth_stages'].values() if s['days'][0] <= age <= s['days'][1]), .3)
    # reflectance 0..0.7, stored as its square root so dark bands keep their detail
    stack = [np.clip(got[key, b, 320] / 1e4, 0, .7) for b in BANDS]
    sheet = np.vstack([np.hstack(stack[:4]), np.hstack(stack[4:])])
    path = OUT / f'{key}-bands.webp'
    cv2.imwrite(str(path), np.round(np.sqrt(sheet / .7) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 93])
    back = (cv2.imread(str(path), 0).astype(np.float32) / 255) ** 2 * .7
    r, n = back[:320, 640:960], back[320:, :320]
    err = np.abs((n - r) / (n + r) - (stack[4] - stack[2]) / (stack[4] + stack[2]))
    rgb = np.dstack([got[key, b, 640] for b in ('B02', 'B03', 'B04')])
    lo, hi = np.percentile(rgb, 1, axis=(0, 1)) * .8, np.percentile(rgb, 98.5)
    look = np.clip((rgb - lo) / (hi - lo), 0, 1) ** .62
    cv2.imwrite(str(OUT / f'{key}.webp'), (look * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
    sites.append({'key': key, 'name': label, 'state': cfg['name'].split('(')[-1].rstrip(')') if site != 'icrisat' and site != 'coimbatore' else {'icrisat': 'Telangana', 'coimbatore': 'Tamil Nadu'}[site],
                  'lon': lon, 'lat': lat, 'date': date.strftime('%-d %B %Y'), 'satellite': f'Sentinel-{name[1:3]}', 'zone': cfg['agro_zone'],
                  'crop': f['crop'], 'irrigation': f['irrigation'], 'days': age, 'kc': kc, **skies[key]})
    print(key, sites[-1], 'ndvi error p50/p95', np.percentile(err, [50, 95]).round(4), path.stat().st_size // 1024, 'KB')
earth = cv2.imread(sys.argv[2])
cv2.imwrite(str(OUT / 'earth.webp'), earth, [cv2.IMWRITE_WEBP_QUALITY, 78])
(OUT / 'sites.json').write_text(json.dumps(sites, separators=(',', ':')))
