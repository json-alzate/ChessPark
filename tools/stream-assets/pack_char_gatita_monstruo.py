"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_gatita_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_gatita_min.py` y en git.

NG, la gatita, como monstruo: la versión minimalista (`monster_gatita_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera, de
capas, sigue en `monster_gatita.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/gatita-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` (un maullido largo), `flip` (su pose de poder: la voltereta hecha bolita) y
`curious` (mira hacia arriba con una orejita caída y la cola en «?» más alta), que el Laboratorio muestra como las demás.
"""
import monster_gatita_simple as monster

META = {'id': 'gatita_monstruo', 'name': 'NG (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
