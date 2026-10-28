"""
Romeo como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`romeo_monstruo`, talla S–M) junto al Romeo perro, para compararlos. Para quitarlo del Laboratorio basta con
borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-romeo_monstruo-*.png` que queden). Todo el dibujo está en
`monster_romeo.py`; ficha: `docs/personajes/romeo-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `bark` (el ladrido) y `brave` (su pose de poder: «valiente ante todo»), que el
Laboratorio muestra como las demás.
"""
import monster_romeo as monster

META = {'id': 'romeo_monstruo', 'name': 'Romeo (monstruo)', 'family': 'monstruo', 'size': 'S–M',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
