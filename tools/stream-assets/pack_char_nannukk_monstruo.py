"""
Nannukk como monstruo, en el Laboratorio de la manada (PROTOTIPO: solo para verlo y probarlo; el juego no lo usa).

Es un personaje más del pack (`nannukk_monstruo`, talla XL) junto al Nannukk perro, para compararlos. Para quitarlo del Laboratorio basta con borrar este archivo
y volver a correr `export_pack.py` (borra a mano los `pack-nannukk_monstruo-*.png` que queden). Todo el dibujo está en `monster_nannukk.py`;
ficha: `docs/personajes/nannukk-monstruo.md`.

Además de las cinco animaciones del contrato trae `howl`, `smash` y `land`, que el Laboratorio muestra como las demás.
"""
import monster_nannukk as monster

META = {'id': 'nannukk_monstruo', 'name': 'Nannukk (monstruo)', 'family': 'monstruo', 'size': 'XL',
        'collar': monster.COLLAR, 'notes': monster.META['notes']}


def animations():
    return monster.animations()


def portrait():
    return monster.portrait()
