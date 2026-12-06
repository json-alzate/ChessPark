"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_maryluna_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_maryluna_min.py` y en git.

Maryluna como monstruo: la versión minimalista (`monster_maryluna_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera, de capas, sigue en
`monster_maryluna.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/maryluna-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `listen` (su pose de poder: «oído fino») y `scared` (el susto del trueno), que el Laboratorio muestra como las demás.
"""
import monster_maryluna_simple as monster

META = {'id': 'maryluna_monstruo', 'name': 'Maryluna (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
