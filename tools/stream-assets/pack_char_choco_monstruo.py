"""
Chocolate como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`choco_monstruo`, talla M) junto al Choco perro, para compararlos. Para quitarlo del Laboratorio basta
con borrar este archivo y volver a correr `export_pack.py` (borra a mano los `pack-choco_monstruo-*.png` que queden). Todo el dibujo
está en `monster_choco.py`; ficha: `docs/personajes/chocolate-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `dash` (la carrerita de su poder, la Persecución de gatos) y `stare` (mira
embobado a un gato), que el Laboratorio muestra como las demás.
"""
import monster_choco as monster

META = {'id': 'choco_monstruo', 'name': 'Chocolate (monstruo)', 'family': 'monstruo', 'size': 'M',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
