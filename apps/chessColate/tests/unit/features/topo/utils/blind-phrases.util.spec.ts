import { BlindMoveInfo } from '@features/topo/models/topo.model';
import { BlindPosition } from '@features/topo/utils/blind-position.util';
import {
  describeMove,
  factText,
  joinList,
  phraseFor,
  pieceName,
  pieceWithArticle,
  spokenSquare,
  toSpeech,
} from '@features/topo/utils/blind-phrases.util';

const SCHOLAR = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

/** Juega las jugadas y devuelve la última (falla la prueba si alguna es ilegal). */
function play(fen: string, ...ucis: string[]): { pos: BlindPosition; move: BlindMoveInfo } {
  const pos = new BlindPosition(fen);
  let move: BlindMoveInfo | null = null;
  for (const uci of ucis) {
    move = pos.playUci(uci);
    if (!move) throw new Error(`ilegal: ${uci}`);
  }
  return { pos, move: move as BlindMoveInfo };
}

describe('blind-phrases', () => {
  describe('nombres de pieza', () => {
    it('concuerda el género en español', () => {
      expect(pieceWithArticle('q', 'w', 'es')).toBe('la dama blanca');
      expect(pieceWithArticle('n', 'b', 'es')).toBe('el caballo negro');
      expect(pieceWithArticle('r', 'b', 'es')).toBe('la torre negra');
      expect(pieceWithArticle('p', 'w', 'es')).toBe('el peón blanco');
      expect(pieceName('r', 'w', 'es', true)).toBe('torres blancas');
      expect(pieceName('b', 'b', 'es', true)).toBe('alfiles negros');
    });

    it('en inglés pone el color delante', () => {
      expect(pieceWithArticle('q', 'w', 'en')).toBe('the white queen');
      expect(pieceName('n', 'b', 'en', true)).toBe('black knights');
      expect(pieceName('k', undefined, 'en')).toBe('king');
    });

    it('une listas con «y» / «and»', () => {
      expect(joinList(['a2', 'b2', 'c3'], 'es')).toBe('a2, b2 y c3');
      expect(joinList(['a2', 'b2'], 'en')).toBe('a2 and b2');
      expect(joinList(['a2'], 'es')).toBe('a2');
    });
  });

  describe('describeMove', () => {
    it('una jugada simple', () => {
      const { move } = play('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g1f3');
      expect(describeMove(move, 'es')).toBe('caballo blanco de g1 a f3');
      expect(describeMove(move, 'en')).toBe('white knight from g1 to f3');
    });

    it('una captura con jaque mate', () => {
      const { move } = play(SCHOLAR, 'g8f6', 'h5f7');
      expect(describeMove(move, 'es')).toBe('dama blanca de h5 toma el peón negro en f7, jaque mate');
      expect(describeMove(move, 'en')).toBe('white queen from h5 takes the black pawn on f7, checkmate');
    });

    it('una captura de pieza femenina lleva «la»', () => {
      const { move } = play('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', 'd1d5');
      expect(describeMove(move, 'es')).toBe('torre blanca de d1 toma la dama negra en d5');
    });

    it('un jaque sin mate', () => {
      const { move } = play('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'h1h8');
      expect(describeMove(move, 'es')).toBe('torre blanca de h1 a h8, jaque');
      expect(describeMove(move, 'en')).toBe('white rook from h1 to h8, check');
    });

    it('al paso nombra la casilla del peón capturado', () => {
      const { move } = play('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6');
      expect(describeMove(move, 'es')).toBe('peón blanco de e5 a d6, toma al paso el peón negro de d5');
      expect(describeMove(move, 'en')).toBe('white pawn from e5 to d6, taking the black pawn on d5 en passant');
    });

    it('la coronación dice en qué pieza corona', () => {
      const queen = play('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8q').move;
      expect(describeMove(queen, 'es')).toBe('peón blanco de a7 a a8, corona dama, jaque');
      const knight = play('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8n').move;
      expect(describeMove(knight, 'en')).toBe('white pawn from a7 to a8, promotes to a knight');
    });

    it('el enroque se cuenta como enroque, no como jugada del rey', () => {
      const short = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1').move;
      expect(describeMove(short, 'es')).toBe('enroque corto de las blancas');
      expect(describeMove(short, 'en')).toBe('White castles kingside');
      const long = play('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1', 'e8c8').move;
      expect(describeMove(long, 'es')).toBe('enroque largo de las negras');
    });
  });

  describe('factText', () => {
    it('qué hay en una casilla, con el artículo indefinido según el género', () => {
      expect(factText({ kind: 'whatAt', square: 'c6', piece: { color: 'b', type: 'b' } }, 'es')).toBe('En c6 hay un alfil negro.');
      expect(factText({ kind: 'whatAt', square: 'd1', piece: { color: 'w', type: 'q' } }, 'es')).toBe('En d1 hay una dama blanca.');
      expect(factText({ kind: 'whatAt', square: 'd4', piece: null }, 'es')).toBe('La casilla d4 está vacía.');
      expect(factText({ kind: 'whatAt', square: 'c6', piece: { color: 'b', type: 'b' } }, 'en')).toBe('On c6 there is a black bishop.');
      expect(factText({ kind: 'whatAt', square: 'd4', piece: null }, 'en')).toBe('d4 is empty.');
    });

    it('dónde está una pieza', () => {
      const pos = new BlindPosition('6k1/5ppp/8/8/8/8/1R6/R5K1 w - - 0 1');
      const ref = { color: 'w' as const, type: 'k' as const };
      expect(factText({ kind: 'whereIs', wasBefore: false, ref, matches: pos.find(ref) }, 'es')).toBe('El rey blanco está en g1.');
      expect(factText({ kind: 'whereIs', wasBefore: false, ref, matches: pos.find(ref) }, 'en')).toBe('The white king is on g1.');
    });

    it('varias piezas a la vez se agrupan', () => {
      const pos = new BlindPosition('6k1/5ppp/8/8/8/8/1R6/R5K1 w - - 0 1');
      const ref = { color: 'w' as const, type: 'r' as const };
      expect(factText({ kind: 'whereIs', wasBefore: false, ref, matches: pos.find(ref) }, 'es')).toBe('Torres blancas en a1 y b2.');
    });

    it('dónde estaba: la casilla de antes de la última jugada, con el género bien', () => {
      const { pos } = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1');
      const king = { color: 'w' as const, type: 'k' as const };
      expect(factText({ kind: 'whereIs', wasBefore: true, ref: king, matches: pos.find(king) }, 'es')).toBe(
        'El rey blanco estaba en e1; la última jugada lo llevó a g1.'
      );
      const rook = { color: 'w' as const, type: 'r' as const, square: 'h1' };
      expect(factText({ kind: 'whereIs', wasBefore: true, ref: rook, matches: pos.find(rook) }, 'es')).toBe(
        'La torre blanca estaba en h1; la última jugada la llevó a f1.'
      );
      expect(factText({ kind: 'whereIs', wasBefore: true, ref: rook, matches: pos.find(rook) }, 'en')).toBe(
        'The white rook was on h1; the last move took it to f1.'
      );
    });

    it('dónde estaba una pieza que no se movió: sigue ahí', () => {
      const { pos } = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1');
      const ref = { color: 'b' as const, type: 'k' as const };
      expect(factText({ kind: 'whereIs', wasBefore: true, ref, matches: pos.find(ref) }, 'es')).toBe('El rey negro estaba en e8 y sigue ahí.');
    });

    it('dónde estaba una pieza recién capturada', () => {
      const { pos } = play('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6');
      const ref = { color: 'b' as const, type: 'p' as const };
      expect(factText({ kind: 'whereIs', wasBefore: true, ref, matches: pos.find(ref) }, 'es')).toBe(
        'El peón negro estaba en d5 y lo acaban de capturar.'
      );
      expect(factText({ kind: 'whereIs', wasBefore: false, ref, matches: pos.find(ref) }, 'es')).toBe('El peón negro fue capturado en d5.');
    });

    it('una pieza que no existe en la posición', () => {
      expect(factText({ kind: 'whereIs', wasBefore: false, ref: { color: 'b', type: 'q' }, matches: [] }, 'es')).toBe(
        'No hay damas negras en esta posición.'
      );
      expect(factText({ kind: 'whereIs', wasBefore: false, ref: { color: 'b', type: 'q' }, matches: [] }, 'en')).toBe(
        'There are no black queens in this position.'
      );
    });

    it('lista de piezas por color y por tipo', () => {
      const pos = new BlindPosition('6k1/5ppp/8/8/8/8/1R6/R5K1 w - - 0 1');
      const black = pos.onBoard().filter((p) => p.color === 'b');
      expect(factText({ kind: 'list', color: 'b', pieces: black }, 'es')).toBe('Negras: rey en g8; peones en f7, g7 y h7.');
      const pawns = pos.onBoard().filter((p) => p.type === 'p');
      expect(factText({ kind: 'list', type: 'p', pieces: pawns }, 'en')).toBe('Black pawns on f7, g7 and h7.');
      expect(factText({ kind: 'list', type: 'q', pieces: [] }, 'es')).toBe('No hay damas.');
    });

    it('el dictado de la posición termina diciendo con qué color juegas', () => {
      const { pos, move } = play('6k1/2p2ppp/8/8/8/8/1R6/R5K1 b - - 0 1', 'c7c6');
      const text = factText({ kind: 'position', pieces: pos.onBoard(), lastMove: move, playerColor: 'w' }, 'es');
      expect(text).toBe(
        'Blancas: rey en g1; torres en a1 y b2. Negras: rey en g8; peones en c6, f7, g7 y h7. Se acaba de jugar: peón negro de c7 a c6. Juegas con las blancas.'
      );
    });

    it('la última jugada, o que todavía no hay ninguna', () => {
      const { move } = play(SCHOLAR, 'g8f6');
      expect(factText({ kind: 'lastMove', move }, 'es')).toBe('La última jugada fue: caballo negro de g8 a f6.');
      expect(factText({ kind: 'lastMove', move: null }, 'es')).toBe('Todavía no se ha jugado nada.');
      expect(factText({ kind: 'lastMove', move: null }, 'en')).toBe('Nothing has been played yet.');
    });

    it('jugada aceptada con la respuesta del rival', () => {
      const pos = new BlindPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      pos.playUci('e2e4');
      const mine = pos.playUci('e7e5') as BlindMoveInfo;
      const reply = pos.playUci('g1f3') as BlindMoveInfo;
      expect(factText({ kind: 'moveAccepted', move: mine, reply }, 'es')).toBe(
        'Peón negro de e7 a e5. Responden las blancas: caballo blanco de g1 a f3. Te toca.'
      );
    });

    it('la solución revelada enumera las jugadas', () => {
      const { pos } = play(SCHOLAR, 'g8f6');
      const mate = pos.playUci('h5f7') as BlindMoveInfo;
      expect(factText({ kind: 'gaveUp', solution: [mate] }, 'es')).toBe('La solución era: dama blanca de h5 toma el peón negro en f7, jaque mate.');
      expect(factText({ kind: 'failed', solution: [mate] }, 'en')).toBe('The solution was: white queen from h5 takes the black pawn on f7, checkmate.');
    });

    it('una jugada ambigua pregunta cuál', () => {
      const pos = new BlindPosition('4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1');
      const options = pos.legalMoves().filter((m) => m.piece === 'n' && m.to === 'd2').sort((a, b) => a.from.localeCompare(b.from));
      expect(factText({ kind: 'moveAmbiguous', options }, 'es')).toBe('¿Cuál? Caballo blanco de b1 a d2 o caballo blanco de f3 a d2.');
    });
  });

  describe('voz', () => {
    it('dice las casillas con palabras', () => {
      expect(spokenSquare('c5', 'es')).toBe('ce cinco');
      expect(spokenSquare('h8', 'es')).toBe('hache ocho');
      expect(spokenSquare('c5', 'en')).toBe('see five');
      expect(spokenSquare('f1', 'en')).toBe('eff one');
    });

    it('toSpeech cambia cada casilla del texto y quita las comillas', () => {
      expect(toSpeech('La casilla c5 está vacía.', 'es')).toBe('La casilla ce cinco está vacía.');
      expect(toSpeech('caballo blanco de g1 a f3', 'es')).toBe('caballo blanco de ge uno a efe tres');
      expect(toSpeech('Di «sí» o «no».', 'es')).toBe('Di sí o no.');
    });

    it('phraseFor da el texto para la pantalla y la versión para la voz', () => {
      expect(phraseFor({ kind: 'whatAt', square: 'e4', piece: null }, 'en')).toEqual({ text: 'e4 is empty.', speech: 'E four is empty.' });
    });
  });
});
