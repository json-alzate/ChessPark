"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_nannukk_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_nannukk_min.py` y en git.

Nannukk como monstruo, en el Laboratorio de la manada: la versión minimalista (`monster_nannukk_min.py`). La primera versión, de capas, sigue
en `monster_nannukk.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/nannukk-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `land` y `eat`, que el Laboratorio muestra como las demás.
"""
import monster_nannukk_simple as monster

META = {'id': 'nannukk_monstruo', 'name': 'Nannukk (monstruo)', 'family': 'monstruo', 'size': 'XL',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
