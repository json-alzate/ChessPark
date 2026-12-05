"""
Tony como monstruo: la versión minimalista (`monster_tony_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera versión, de capas, sigue en
`monster_tony.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/tony-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `pounce` (su pose de poder: la cacería) y `scared` (los cohetes), que el Laboratorio muestra como las demás.
"""
import monster_tony_min as monster

META = {'id': 'tony_monstruo', 'name': 'Tony (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
