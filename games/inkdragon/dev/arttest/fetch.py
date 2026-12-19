"""Downloads finished art-test generations from a saved creative_get_flow_run_status result.
  python3 fetch.py <status.json>
Names: <sheet>-<n>.png, sheet from the session (cat, frog, parts, target)."""
import json, re, sys, urllib.request
from pathlib import Path

SHEETS = {
    'cat': ['MfU1JHrvilVesrZbUd7p', '5pDeB0hIG6rwUZuviOU2', '6V6dfOPSE87lWHTVLAZU', 'kshrLNtbLiqPWAxFYmfO'],
    'frog': ['wHh1wY6RBJ3E99r50MZ2', '5OLRbjAiqJTdt8u4duUH', 'Sf1G1zk3nmMXarwrOyq6', '1lND2k3VV18yPCRe3qFS'],
    'parts': ['Kc30vOFqaGQunIIbc6T0', 'NLUSkuO5XsauXGIZ706p', '19DFLtN2dW7q05lYGmhh', 'LCJ4eP3kXUkrEaTu3Cof'],
    'target': ['rQuvcFzKH6Q7ov7Bxg2c', 's86nYmCnGODC8pGJI3Fq', 'XrGHPWmHSdaa3TAaXRjd', 'nmknOFKg601DnPze9032'],
}
OUT = Path(__file__).parent / 'raw'
name_of = {s: f'{k}-{i + 1}' for k, v in SHEETS.items() for i, s in enumerate(v)}
for link in json.load(open(sys.argv[1]))['generation_links']:
    session = re.search(r'content_generation/([^/]+)/', link['download_url']).group(1)
    dest = OUT / f'{name_of[session]}.png'
    if dest.exists():
        continue
    try:
        urllib.request.urlretrieve(link['download_url'], dest)
    except Exception:
        urllib.request.urlretrieve(link['fallback_download_url'], dest)
    print('saved', dest.name)
