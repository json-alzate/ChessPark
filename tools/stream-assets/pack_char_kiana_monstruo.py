"""
Kiana como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verla y probarla; el juego no la usa).

Es un personaje más del pack (`kiana_monstruo`, talla L) junto a la Kiana perra, para compararlas. Para quitarla del Laboratorio basta con
borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-kiana_monstruo-*.png` que queden). Todo el dibujo está en
`monster_kiana.py`; ficha: `docs/personajes/kiana-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `dig` (su pose de poder: desentierra galletas) y `sleep`, que el Laboratorio
muestra como las demás.
"""
import monster_kiana as monster

META = {'id': 'kiana_monstruo', 'name': 'Kiana (monstruo)', 'family': 'monstruo', 'size': 'L',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
