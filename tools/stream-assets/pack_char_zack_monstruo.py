"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_zack_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_zack_min.py` y en git.

Zack como monstruo: la versión minimalista (`monster_zack_min.py`, la receta de Nannukk). La primera versión, un yeti de capas, sigue en
`monster_zack.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/zack-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` y `freeze` (su pose de poder), que el Laboratorio muestra como las demás.
"""
import monster_zack_simple as monster

META = {'id': 'zack_monstruo', 'name': 'Zack (monstruo)', 'family': 'monstruo', 'size': 'L',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
