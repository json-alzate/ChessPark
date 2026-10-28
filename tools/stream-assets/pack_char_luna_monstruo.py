"""
Luna como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verla y probarla; el juego no la usa).

Es un personaje más del pack (`luna_monstruo`, talla S) junto a la Luna perra, para compararlas. Para quitarla del Laboratorio
basta con borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-luna_monstruo-*.png` que queden). Todo el
dibujo está en `monster_luna.py`; ficha: `docs/personajes/luna-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` y `bite` (su pose de poder: el mordisco de piraña, aquí
a una galletita), que el Laboratorio muestra como las demás.
"""
import monster_luna as monster

META = {'id': 'luna_monstruo', 'name': 'Luna (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
