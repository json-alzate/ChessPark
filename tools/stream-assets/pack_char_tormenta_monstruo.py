"""
Tormenta como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`tormenta_monstruo`, talla M) junto a la Tormenta perra, para compararlas. Para quitarla del Laboratorio basta
con borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-tormenta_monstruo-*.png` que queden). Todo el dibujo está
en `monster_tormenta.py`; ficha: `docs/personajes/tormenta-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `spin` (su poder de estrella: se vuelve un torbellino) y `dizzy` (mareada al
acabar), que el Laboratorio muestra como las demás.
"""
import monster_tormenta as monster

META = {'id': 'tormenta_monstruo', 'name': 'Tormenta (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
