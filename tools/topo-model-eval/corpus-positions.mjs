/**
 * Posiciones del corpus de Topo (T8b). Cada una es un «puzzle»: `fen` antes de la primera jugada y `moves`
 * en UCI; la primera jugada es «la que se acaba de jugar» (la del rival). `played` = cuántas jugadas del
 * usuario (cada una con su respuesta) se juegan antes de preguntar, para tener historia larga.
 *
 * Se definen en SAN (más fácil de leer y de comprobar) y `chess.js` las pasa a UCI: si una no es legal,
 * el script revienta en vez de escribir un corpus falso.
 */
export const POSITION_DEFS = [
  {
    id: 'enroque-blancas',
    note: 'Las blancas acaban de enrocar corto; juegan las negras. 32 piezas, dos torres y dos caballos de cada color.',
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6',
    moves: 'O-O Nxe4 Re1 d5',
    played: 0,
  },
  {
    id: 'enroque-largo-negras',
    note: 'Las negras acaban de enrocar largo; juegan las blancas.',
    line: 'd4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7 e3',
    moves: 'O-O-O O-O-O e6',
    played: 0,
  },
  {
    id: 'al-paso-blancas',
    note: 'Las blancas acaban de comer al paso en f6 (el peón negro estaba en f5); juegan las negras.',
    line: 'e4 a6 e5 f5',
    moves: 'exf6 gxf6 d4 e6',
    played: 0,
  },
  {
    id: 'al-paso-negras',
    note: 'Las negras acaban de comer al paso en e3 (el peón blanco estaba en e4); juegan las blancas.',
    line: 'Nf3 d5 g3 d4 e4',
    moves: 'dxe3 fxe3 e5',
    played: 0,
  },
  {
    id: 'corona-dama-jaque',
    note: 'El peón blanco de b7 come en a8 y corona dama con jaque; la única dama blanca es la coronada. Juegan las negras.',
    fen: 'r5k1/1P3pp1/7p/8/8/8/5PPP/6K1 w - - 0 1',
    moves: 'bxa8=Q+ Kh7 Qe4+ Kg8',
    played: 0,
  },
  {
    id: 'subcorona-caballo',
    note: 'El peón negro de g2 come la torre de h1 y corona caballo; juegan las blancas. Pocas piezas.',
    fen: '8/8/8/8/8/2k5/6p1/4K2R b K - 0 1',
    moves: 'gxh1=N Kf1 Ng3+ Kf2',
    played: 0,
  },
  {
    id: 'jaque-primera',
    note: 'La primera jugada es un jaque (Ab4+); juegan las blancas.',
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4',
    moves: 'Bb4+ Bd2 Bxd2+ Nbxd2 d5',
    played: 0,
  },
  {
    id: 'jaque-primera-tras-2',
    note: 'La misma, tras Ad2 Axd2+: historia de 3 jugadas, alfil blanco recién capturado y «caballo toma d2» ambiguo.',
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4',
    moves: 'Bb4+ Bd2 Bxd2+ Nbxd2 d5',
    played: 1,
  },
  {
    id: 'rey-peon',
    note: 'Final de rey y peón: 3 piezas; juegan las negras.',
    fen: '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1',
    moves: 'e4 Kxe4',
    played: 0,
  },
  {
    id: 'apertura-llena',
    note: 'Ruy López cerrada, 32 piezas, los dos ya enrocados (fuera de la historia); juegan las negras.',
    line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
    moves: 'h3 Na5 Bc2 c5',
    played: 0,
  },
  {
    id: 'capturas-historia',
    note: 'El caballo blanco come en d4; tras Cf6 Cc3 hay historia de 3 jugadas y dos caballos blancos movidos.',
    line: 'e4 e5 Nf3 d6 d4 exd4',
    moves: 'Nxd4 Nf6 Nc3 Be7 Bc4 O-O',
    played: 1,
  },
  {
    id: 'dos-caballos-dos-torres',
    note: 'Dos torres y dos caballos blancos: «caballo e4» es ambiguo, «torre d1» no. Juegan las blancas.',
    fen: '4k3/p6p/8/8/8/2N3N1/8/R3K2R b KQ - 0 1',
    moves: 'Kd7 Rd1+ Ke7 Nd5+',
    played: 0,
  },
  {
    id: 'dos-damas',
    note: 'Corona una segunda dama blanca con jaque: hay dos damas blancas (d2 y b8). Juegan las negras.',
    fen: '6k1/1P3pp1/7p/8/8/8/3Q1PPP/6K1 w - - 0 1',
    moves: 'b8=Q+ Kh7 Qd3+ g6',
    played: 0,
  },
  {
    id: 'corona-jugador',
    note: 'El usuario (blancas) tiene un peón en e7 que puede coronar; la solución es subcoronar a caballo con jaque.',
    fen: '8/4P3/2k5/8/8/8/8/4K3 b - - 0 1',
    moves: 'Kd6 e8=N+ Ke7 Ng7',
    played: 0,
  },
];
