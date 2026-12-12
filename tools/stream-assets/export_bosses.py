#!/usr/bin/env python3
"""
Genera los assets de los seis jefes de zona (M11) y su `bosses.json`: sprites, retrato, lo que tiran y su escudo de armas.

    ./.venv/bin/python export_bosses.py              # escribe en apps/chessColate/src/assets/images/bosses
    ./.venv/bin/python export_bosses.py --out DIR    # escribe en otra carpeta
    ./.venv/bin/python export_bosses.py --check      # no escribe: falla si lo versionado no coincide píxel a píxel

Descubre solo los módulos `boss_*.py` que declaran `META` (`boss_kit.py` es el kit común); los seis jefes de zona y el Rey
de las Sombras (`boss_rey.py`, zona 7). Por jefe (con su `META['id']`) escribe:
  - `boss-<id>-<animación>.png`: una tira horizontal por animación (`idle` 2, `throw` 3, `hurt` 2, `defeated` 2, y las que
    traiga de más, como `fly`, `shush` y `happy` del Rey), todas con la misma celda (`META['cell']`), mirando a la derecha y
    con los pies en la última fila;
  - `boss-<animal>-portrait.png` (48×48) y `boss-<animal>-projectile.png` (lo que tira, 2 cuadros que giran);
  - `crest-<animal>.png` (64×72) y `crest-<animal>-sm.png` (32×36): su escudo de armas;
  - si el jefe lleva armadura de hojalata (`ARMOR`, ver `boss_kit`): `boss-<id>-<idle|throw|hurt>-a<n>.png` con 3, 2 y 1 piezas
    (las de siempre llevan las 4; `defeated`, ninguna) y `boss-<id>-armor.png`, las piezas sueltas en el orden en que se pierden.
Los iconos de los planes (`plan-icons/`) no se tocan: el Home los sigue usando hasta que se decida integrar los escudos.
"""
import argparse
import sys
from pathlib import Path

from PIL import Image

import boss_kit
from pack_common import APP_IMAGES, check, discover, write_json

DEFAULT_OUT = APP_IMAGES / 'bosses'
ORDER = ('idle', 'throw', 'hurt', 'defeated')
PORTRAIT = (48, 48)


def bosses():
    """Los módulos de jefe, ordenados por zona."""
    mods = [m for m in discover('boss_') if hasattr(m, 'META')]
    return sorted(mods, key=lambda m: m.META['zone'])


def projectile_strip(mod):
    frames = [mod.projectile(0), mod.projectile(1)]
    w, h = frames[0].size
    out = Image.new('RGBA', (w * 2, h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f, (i * w, 0))
    return out


def crests(mod):
    m = mod.META
    return (boss_kit.crest(m['zone'], m['minutes'], mod.emblem_large()),
            boss_kit.crest(m['zone'], m['minutes'], mod.emblem_small(), small=True))


def build(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    manifest = {'version': 1, 'crest': {'w': boss_kit.LARGE[0], 'h': boss_kit.LARGE[1],
                                        'smW': boss_kit.SMALL[0], 'smH': boss_kit.SMALL[1]},
                'portrait': {'w': PORTRAIT[0], 'h': PORTRAIT[1]}, 'bosses': {}}
    for mod in bosses():
        m = mod.META
        a = m['id']
        cw, ch = m['cell']
        armored = hasattr(mod, 'ARMOR')
        if armored:
            if len(mod.ARMOR) != boss_kit.ARMOR_PIECES or mod.ARMOR[-1] != 'core':
                raise ValueError(f'{a}: ARMOR debe tener {boss_kit.ARMOR_PIECES} piezas y acabar en «core»')
            anims, levels = mod.armored_animations() if hasattr(mod, 'armored_animations') else boss_kit.armored_animations(mod.frame)
        else:
            anims, levels = mod.animations(), {}
        if list(anims)[:len(ORDER)] != list(ORDER):
            raise ValueError(f'{a}: las animaciones deben empezar por {ORDER}')
        entry = {'name': m['name'], 'animal': m['animal'], 'zone': m['zone'], 'plan': m['plan'], 'minutes': m['minutes'],
                 'throws': m['throws'], 'cellW': cw, 'cellH': ch, 'animations': {}}
        def strip(name, frames, fname):
            tira = Image.new('RGBA', (cw * len(frames), ch), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                if f.size != (cw, ch):
                    raise ValueError(f'{a} {name}: el cuadro mide {f.size} y la celda {cw}×{ch}')
                tira.paste(f, (i * cw, 0))
            tira.save(out / fname)

        for name in anims:
            frames, fps = anims[name]
            fname = f'boss-{a}-{name}.png'
            strip(name, frames, fname)
            entry['animations'][name] = {'file': fname, 'frames': len(frames), 'fps': fps}
        if armored:
            pieces = [boss_kit.piece_cell(mod.armor_piece(name)) for name in mod.ARMOR]
            pw, ph = boss_kit.PIECE_CELL
            tira = Image.new('RGBA', (pw * len(pieces), ph), (0, 0, 0, 0))
            for i, piece in enumerate(pieces):
                tira.paste(piece, (i * pw, 0))
            tira.save(out / f'boss-{a}-armor.png')
            entry['armor'] = {'order': list(mod.ARMOR), 'file': f'boss-{a}-armor.png', 'frameW': pw, 'frameH': ph, 'levels': {}}
            for n, level in levels.items():
                entry['armor']['levels'][str(n)] = {}
                for name, (frames, fps) in level.items():
                    fname = f'boss-{a}-{name}-a{n}.png'
                    strip(name, frames, fname)
                    entry['armor']['levels'][str(n)][name] = {'file': fname, 'frames': len(frames), 'fps': fps}
        portrait = mod.portrait()
        if portrait.size != PORTRAIT:
            raise ValueError(f'{a}: el retrato mide {portrait.size}')
        portrait.save(out / f'boss-{a}-portrait.png')
        entry['portrait'] = f'boss-{a}-portrait.png'
        proj = projectile_strip(mod)
        proj.save(out / f'boss-{a}-projectile.png')
        entry['projectile'] = {'file': f'boss-{a}-projectile.png', 'frames': 2, 'fps': 8,
                               'frameW': proj.size[0] // 2, 'frameH': proj.size[1]}
        big, small = crests(mod)
        big.save(out / f'crest-{a}.png')
        small.save(out / f'crest-{a}-sm.png')
        entry['crest'] = {'large': f'crest-{a}.png', 'small': f'crest-{a}-sm.png'}
        manifest['bosses'][a] = entry
    write_json(out / 'bosses.json', manifest)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        sys.exit(check(build, args.out))
    manifest = build(args.out)
    print(f'{len(manifest["bosses"])} jefes escritos en {args.out}')


if __name__ == '__main__':
    main()
