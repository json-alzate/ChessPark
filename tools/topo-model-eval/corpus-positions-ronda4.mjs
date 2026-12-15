/**
 * Posiciones del **conjunto aparte** de la Ronda 4 de T8b: las 23 de la Ronda 3 más 4 nuevas (peón negro que corona
 * alfil comiendo una torre con el usuario de blancas, enroque largo blanco en la historia con la torre en d1, captura
 * al paso dentro de la historia y jaque al usuario con dos torres y dos caballos por bando). Mismo formato que
 * `corpus-positions.mjs`.
 */
import { POSITION_DEFS as BASE } from './corpus-positions-ronda3.mjs';

export const POSITION_DEFS = [
  ...BASE,
  {
    id: 'r4-negras-corona-alfil',
    note: 'El peón negro de c2 come la torre de d1 y corona ALFIL: las negras tienen dos alfiles de casillas claras (d1, e6) y ninguna dama. Juega el usuario (blancas), con el caballo de b3 atacado por los dos.',
    fen: '6k1/5ppp/4b3/8/8/1N6/2p2PPP/3RR1K1 b - - 0 1',
    moves: 'cxd1=B Rxd1 Bxb3',
    played: 0,
  },
  {
    id: 'r4-enroque-largo-historia',
    note: 'El usuario (blancas) enrocó largo dos jugadas atrás: rey en c1, torre de a1 en d1. Historia de 5 jugadas; la última es c5 de las negras.',
    line: 'd4 d5 Nc3 Nf6 Bf4 e6 Qd2',
    moves: 'Be7 O-O-O O-O e3 c5 dxc5 Bxc5',
    played: 2,
  },
  {
    id: 'r4-al-paso-en-historia',
    note: 'Las blancas comieron al paso en d6 en la primera jugada (el peón negro estaba en d5) y el usuario (negras) recapturó con el peón de e7; la última es Cf3.',
    line: 'e4 Nf6 e5 d5',
    moves: 'exd6 exd6 d4 Be7 Nf3 O-O Be2',
    played: 2,
  },
  {
    id: 'r4-jaque-caballos-torres',
    note: 'Dos torres y dos caballos por bando; el caballo negro de d4 salta a e2 con jaque. El usuario (blancas) solo tiene Cxe2 y Rh1.',
    fen: '2r2rk1/ppp2ppp/5n2/8/3n4/2N2N2/PPP2PPP/R4RK1 b - - 0 1',
    moves: 'Ne2+ Nxe2 Rfe8',
    played: 0,
  },
];
