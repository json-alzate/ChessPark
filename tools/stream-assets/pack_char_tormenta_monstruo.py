"""
**Desde la reforma del 2026-12-06 exporta la versión simple** (`monster_tormenta_simple.py`, plantilla común en `monster_simple.py`);
la minimalista sigue en `monster_tormenta_min.py` y en git.

Tormenta como monstruo: la versión minimalista (`monster_tormenta_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera, de capas, sigue en
`monster_tormenta.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/tormenta-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `spin` (su poder de estrella: se vuelve un torbellino) y `dizzy` (mareada al acabar), que el Laboratorio muestra como las demás.
"""
import monster_tormenta_simple as monster

META = {'id': 'tormenta_monstruo', 'name': 'Tormenta (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
