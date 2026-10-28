"""
Zack como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`zack_monstruo`, talla L) junto al Zack perro, para compararlos. Para quitarlo del Laboratorio basta con borrar
este archivo y volver a correr `export_pack.py` (borra a mano los `pack-zack_monstruo-*.png` que queden). Todo el dibujo está en
`monster_zack.py`; ficha: `docs/personajes/zack-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` y `freeze` (su pose de poder), que el Laboratorio muestra como las demás.
"""
import monster_zack as monster

META = {'id': 'zack_monstruo', 'name': 'Zack (monstruo)', 'family': 'monstruo', 'size': 'L',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
