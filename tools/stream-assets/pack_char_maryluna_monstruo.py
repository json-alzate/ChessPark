"""
Maryluna como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verla y probarla; el juego no la usa).

Es un personaje más del pack (`maryluna_monstruo`, talla S) junto a la Maryluna perra, para compararlas. Para quitarla del Laboratorio
basta con borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-maryluna_monstruo-*.png` que queden). Todo el
dibujo está en `monster_maryluna.py`; ficha: `docs/personajes/maryluna-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `listen` (su pose de poder: «oído fino») y `scared` (el susto del trueno), que
el Laboratorio muestra como las demás.
"""
import monster_maryluna as monster

META = {'id': 'maryluna_monstruo', 'name': 'Maryluna (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
