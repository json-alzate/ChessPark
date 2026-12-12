"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_choco_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_choco_min.py` y en git.

Chocolate como monstruo: la versión minimalista (`monster_choco_min.py`, la receta de Nannukk, Zack y Kiana). La primera versión, de capas, sigue en
`monster_choco.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/chocolate-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `dash` (su pose de poder: la persecución de gatos) y `stare`, que el Laboratorio muestra como las demás.
"""
import monster_choco_simple as monster

META = {'id': 'choco_monstruo', 'name': 'Chocolate (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
