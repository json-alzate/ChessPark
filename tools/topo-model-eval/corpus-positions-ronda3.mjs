/**
 * Posiciones del **conjunto aparte** de la Ronda 3 de T8b: las 19 de la Ronda 2 más 4 nuevas (subcoronación a alfil
 * comiendo en la última jugada, alfiles contra caballos, Najdorf con historia larga y jaque a la descubierta como
 * primera jugada). Mismo formato que `corpus-positions.mjs`.
 */
import { POSITION_DEFS as BASE } from './corpus-positions-ronda2.mjs';

export const POSITION_DEFS = [
  ...BASE,
  {
    id: 'r3-subcorona-alfil',
    note: 'El peón blanco de c7 come el caballo de b8 y corona ALFIL; juegan las negras (usuario), que aún pueden enrocar corto.',
    fen: '1n2k2r/2P5/8/8/8/8/6PP/4K3 w k - 0 1',
    moves: 'cxb8=B O-O Bd6 Rd8',
    played: 0,
  },
  {
    id: 'r3-alfiles-vs-caballos',
    note: 'Final de dos alfiles blancos (c4, e3) contra dos caballos negros; el caballo de d7 acaba de ir a e5 y juegan las blancas.',
    fen: '6k1/pp1n1ppp/5n2/8/2B5/4B3/PP3PPP/6K1 b - - 0 1',
    moves: 'Ne5 Be2 Nd5 Bd4',
    played: 0,
  },
  {
    id: 'r3-najdorf-historia',
    note: 'Najdorf, ataque inglés: el usuario lleva negras y ya jugó 3 veces; la última fue Cb3 (el caballo venía de d4).',
    line: 'e4 c5 Nf3 d6 d4 cxd4',
    moves: 'Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3',
    played: 3,
  },
  {
    id: 'r3-jaque-descubierto',
    note: 'El caballo blanco de e5 salta a c6 con jaque a la descubierta de la torre de e1 y ataca la dama; el usuario (negras) está en jaque.',
    fen: '3qkb1r/ppp2ppp/5n2/4N3/8/8/PPP2PPP/R3R1K1 w k - 0 1',
    moves: 'Nc6+ Be7 Nxd8 Kxd8',
    played: 0,
  },
];
