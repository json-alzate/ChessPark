/**
 * Posiciones del **conjunto aparte** de la Ronda 2 de T8b: las 14 del corpus principal más 5 nuevas, que las reglas
 * no han visto (enroque largo blanco con historia, subcoronación a torre, jugador con negras en jaque tras un
 * sacrificio, clavada, final de peones con historia larga). Mismo formato que `corpus-positions.mjs`.
 */
import { POSITION_DEFS as BASE } from './corpus-positions.mjs';

export const POSITION_DEFS = [
  ...BASE,
  {
    id: 'r2-enroque-largo-blancas',
    note: 'Las blancas enrocan largo, el usuario (negras) también y las blancas juegan e3: historia de 3 jugadas.',
    line: 'd4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7',
    moves: 'O-O-O O-O-O e3 e6',
    played: 1,
  },
  {
    id: 'r2-subcorona-torre',
    note: 'El peón blanco corona TORRE en b8 con jaque; juegan las negras (usuario). No hay dama en el tablero.',
    fen: '4k3/1P6/8/8/8/8/8/K7 w - - 0 1',
    moves: 'b8=R+ Kd7 Rb7+ Kc6',
    played: 0,
  },
  {
    id: 'r2-negras-en-jaque',
    note: 'Fried Liver: Cxf7 Rxf7 Df3+; el usuario lleva negras y está en jaque. Caballo blanco capturado en f7.',
    line: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5',
    moves: 'Nxf7 Kxf7 Qf3+ Ke6 Nc3',
    played: 1,
  },
  {
    id: 'r2-clavada',
    note: 'Nimzoindia: Ab4 clava el caballo de c3; juegan las blancas.',
    line: 'd4 Nf6 c4 e6 Nc3',
    moves: 'Bb4 Qc2 O-O a3 Bxc3+ Qxc3',
    played: 0,
  },
  {
    id: 'r2-final-peones',
    note: 'Final de peones con historia de 5 jugadas (dos del usuario con negras); reyes que se han movido dos veces.',
    fen: '8/5pk1/6p1/7p/7P/6P1/5PK1/8 w - - 0 1',
    moves: 'f4 f6 Kf3 Kf7 Ke4 Ke6 g4 hxg4',
    played: 2,
  },
];
