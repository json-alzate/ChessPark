"""
Tony como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`tony_monstruo`, talla M) junto al Tony perro, para compararlos. Para quitarlo del Laboratorio basta con
borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-tony_monstruo-*.png` que queden). Todo el dibujo está en
`monster_tony.py`; ficha: `docs/personajes/tony-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `pounce` (su pose de poder: la Cacería) y `scared` (los cohetes), que el
Laboratorio muestra como las demás.
"""
import monster_tony as monster

META = {'id': 'tony_monstruo', 'name': 'Tony (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
