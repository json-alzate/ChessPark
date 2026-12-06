"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_kiana_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_kiana_min.py` y en git.

Kiana como monstruo: la versión minimalista (`monster_kiana_min.py`, la receta de Nannukk y Zack). La primera versión, una criatura-cojín de capas,
sigue en `monster_kiana.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/kiana-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `dig` (su pose de poder) y `sleep`, que el Laboratorio muestra como las demás.
"""
import monster_kiana_simple as monster

META = {'id': 'kiana_monstruo', 'name': 'Kiana (monstruo)', 'family': 'monstruo', 'size': 'L',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
