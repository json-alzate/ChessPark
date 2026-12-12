#!/usr/bin/env python3
"""
Genera los fondos por zona del Chess Runner (`runner_zones.py`) y su `zones.json`.

    ./.venv/bin/python export_runner_zones.py              # escribe en apps/chessColate/src/assets/images/runner-zones
    ./.venv/bin/python export_runner_zones.py --out DIR    # escribe en otra carpeta
    ./.venv/bin/python export_runner_zones.py --check      # no escribe: falla si lo versionado no coincide píxel a píxel

Van en su propia carpeta (no en `images/runner/`): el `--check` de `export_runner.py` avisa de cualquier archivo que no
genere él, y sus salidas no se tocan.

`zones.json`:

    {"version": 1, "base": 148,
     "zones": {"1": {"name": "Bosque", "boss": "ardilla", "darkness": 0, "points": 8, "clouds": true,
                     "layers": [{"name": "sky", "file": "zone-1-sky.png", "w": 256, "h": 148, "y": 0, "speed": 0.02},
                                {"name": "far", ...}, {"name": "near", ...}, {"name": "ground", ...}]}, ...}}

Las capas van en orden de dibujo; `y` es la fila del lienzo lógico del runner donde va el borde de arriba de la capa
(todas apoyan en `base`), `speed` el paralaje respecto al suelo y `w` el ancho del tile, que se repite. `points` son los
puntos de esa zona en el mapa (de los módulos `map_zone<n>.py`, la misma fuente que `map.json`): con ellos la app reparte
los capítulos entre las zonas igual que el mapa. `clouds` dice si pasan las nubes de `runner.json`.
"""
import argparse
import sys
from pathlib import Path

import runner_zones as rz
from pack_common import APP_IMAGES, check, write_json

DEFAULT_OUT = APP_IMAGES / 'runner-zones'


def build(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    info = rz.zone_info()
    zones = {}
    for n, layers in rz.zones().items():
        entry = dict(info[n], clouds=rz.CLOUDS[n], layers=[])
        for name in rz.LAYER_ORDER:
            img = layers[name]
            w, h = img.size
            file = f'zone-{n}-{name}.png'
            img.save(out / file)
            entry['layers'].append({'name': name, 'file': file, 'w': w, 'h': h, 'y': rz.BASE_Y - h,
                                    'speed': rz.LAYERS[name][2]})
        zones[str(n)] = entry
    manifest = {'version': 1, 'base': rz.BASE_Y, 'zones': zones}
    write_json(out / 'zones.json', manifest)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        sys.exit(check(build, args.out))
    manifest = build(args.out)
    print(f'{len(manifest["zones"])} zonas ({sum(len(z["layers"]) for z in manifest["zones"].values())} capas) '
          f'escritas en {args.out}')


if __name__ == '__main__':
    main()
