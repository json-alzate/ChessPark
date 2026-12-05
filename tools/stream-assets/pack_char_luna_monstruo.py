"""
Luna como monstruo: la versión minimalista (`monster_luna_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera, de capas (la
piraña con aleta), sigue en `monster_luna.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/luna-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` y `bite` (su pose de poder: el mordisco de piraña que rompe una cajita de madera),
que el Laboratorio muestra como las demás.
"""
import monster_luna_min as monster

META = {'id': 'luna_monstruo', 'name': 'Luna (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
