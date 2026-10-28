"""
NG, la gatita, como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verla y probarla; el juego no la usa).

Es un personaje más del pack (`gatita_monstruo`, talla S) junto a la gatita original, para compararlas. Para quitarla del
Laboratorio basta con borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-gatita_monstruo-*.png` que
queden). Todo el dibujo está en `monster_gatita.py`; ficha: `docs/personajes/gatita-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl` (un maullido largo), `flip` (su pose de poder: la voltereta en el aire)
y `curious` (inclina la cabeza, con la cola en «?»), que el Laboratorio muestra como las demás.
"""
import monster_gatita as monster

META = {'id': 'gatita_monstruo', 'name': 'NG (monstruo)', 'family': 'monstruo', 'size': 'S',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
