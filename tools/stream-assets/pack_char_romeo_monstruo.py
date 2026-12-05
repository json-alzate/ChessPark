"""
Romeo como monstruo: la versión minimalista (`monster_romeo_min.py`, la receta de Nannukk, Zack, Kiana y Chocolate). La primera versión, de capas, sigue en
`monster_romeo.py` (y en git) pero ya no se exporta. Ficha: `docs/personajes/romeo-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `bark` (el ladrido) y `brave` (su pose de poder: valiente ante todo), que el Laboratorio muestra como las demás.
"""
import monster_romeo_min as monster

META = {'id': 'romeo_monstruo', 'name': 'Romeo (monstruo)', 'family': 'monstruo', 'size': 'S–M',
        'collar': monster.COLLAR, 'notes': monster.META['notes'], 'style': monster.META['style']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
