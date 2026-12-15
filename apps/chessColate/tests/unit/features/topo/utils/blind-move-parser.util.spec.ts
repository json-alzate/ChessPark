import { BlindLang } from '@features/topo/models/topo.model';
import { BlindPosition } from '@features/topo/utils/blind-position.util';
import { MoveParseResult, parseSpokenMove } from '@features/topo/utils/blind-move-parser.util';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
/** 1.e4 e5: las blancas pueden sacar dama y alfil. */
const OPEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
const CASTLE = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
const TWO_KNIGHTS = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';
const PROMOTION = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';

function parse(fen: string, text: string, lang: BlindLang = 'es'): MoveParseResult {
  return parseSpokenMove(text, new BlindPosition(fen).legalMoves(), lang);
}

/** UCI de la jugada si es única; si no, el tipo de resultado. */
function uci(fen: string, text: string, lang: BlindLang = 'es'): string {
  const res = parse(fen, text, lang);
  return res.kind === 'single' ? res.move.uci : res.kind;
}

function options(res: MoveParseResult): string[] {
  return res.kind === 'ambiguous' ? res.options.map((m) => m.uci).sort() : [];
}

describe('parseSpokenMove', () => {
  describe('notación en español', () => {
    it.each([
      [START, 'Cf3', 'g1f3'],
      [OPEN, 'Dh5', 'd1h5'],
      [OPEN, 'Ae2', 'f1e2'],
      [OPEN, 'Ac4', 'f1c4'],
      ['4k3/8/8/8/8/8/8/4K1R1 w - - 0 1', 'Tg4', 'g1g4'],
      [START, 'e4', 'e2e4'],
      [OPEN, 'Re2', 'e1e2'],
    ])('en %s «%s» es %s', (fen, text, expected) => {
      expect(uci(fen, text)).toBe(expected);
    });

    it('«R» es rey en español y torre en inglés: si las dos pueden, manda la del idioma (Ronda 2 de T8b)', () => {
      expect(uci('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'Rf1', 'es')).toBe('e1f1');
      expect(uci('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'Rf1', 'en')).toBe('h1f1');
    });

    it('«R» solo con una lectura legal elige esa', () => {
      expect(uci('4k3/8/8/8/8/8/8/4K1R1 w - - 0 1', 'Rg4', 'en')).toBe('g1g4');
      expect(uci('4k3/8/8/8/8/8/8/4K1R1 w - - 0 1', 'Rg4', 'es')).toBe('g1g4');
      expect(uci('4k3/8/8/8/8/8/8/4K1R1 w - - 0 1', 'Rd2', 'es')).toBe('e1d2');
    });
  });

  describe('notación en inglés', () => {
    it.each([
      [START, 'Nf3', 'g1f3'],
      [OPEN, 'Qh5', 'd1h5'],
      [OPEN, 'Bc4', 'f1c4'],
      [OPEN, 'Ke2', 'e1e2'],
    ])('en %s «%s» es %s', (fen, text, expected) => {
      expect(uci(fen, text, 'en')).toBe(expected);
    });

    it('acepta captura de peón y jaque al final', () => {
      expect(uci('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'exd5')).toBe('e4d5');
      expect(uci('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'Th8+')).toBe('h1h8');
    });
  });

  describe('teclado del móvil y UCI', () => {
    it('entiende la notación en minúsculas', () => {
      const afterNc3 = 'rnbqkbnr/pppp1ppp/8/4p3/8/2N5/PPPPPPPP/R1BQKBNR w KQkq e6 0 2';
      expect(uci(afterNc3, 'cb5')).toBe('c3b5');
      expect(uci(START, 'cf3')).toBe('g1f3');
      expect(uci(START, 'nf3', 'en')).toBe('g1f3');
    });

    it('entiende UCI, con y sin guion', () => {
      expect(uci(START, 'g1f3')).toBe('g1f3');
      expect(uci(START, 'e2-e4')).toBe('e2e4');
      expect(uci(START, 'e2 e4')).toBe('e2e4');
    });
  });

  describe('enroque', () => {
    it.each([
      ['O-O', 'e1g1'],
      ['0-0', 'e1g1'],
      ['O-O-O', 'e1c1'],
      ['0-0-0', 'e1c1'],
      ['enroque corto', 'e1g1'],
      ['Enroque largo', 'e1c1'],
      ['castle kingside', 'e1g1'],
      ['castle queenside', 'e1c1'],
    ])('«%s» es %s', (text, expected) => {
      expect(uci(CASTLE, text)).toBe(expected);
    });

    it('«enroque» sin decir cuál no se adivina', () => {
      expect(parse(CASTLE, 'enroque').kind).toBe('illegal');
    });
  });

  describe('frases dichas', () => {
    it('«caballo f tres» y «caballo efe tres»', () => {
      expect(uci(START, 'caballo f tres')).toBe('g1f3');
      expect(uci(START, 'caballo efe tres')).toBe('g1f3');
      expect(uci(START, 'knight f three', 'en')).toBe('g1f3');
    });

    it('«torre toma g cuatro»', () => {
      expect(uci('4k3/8/8/8/6p1/8/8/4K1R1 w - - 0 1', 'torre toma g cuatro')).toBe('g1g4');
    });

    it('«alfil come caballo» sin casillas', () => {
      expect(uci('4k3/8/8/8/2n5/8/8/4KB2 w - - 0 1', 'alfil come caballo')).toBe('f1c4');
    });

    it('«caballo de g1 a f3» usa origen y destino', () => {
      expect(uci(START, 'caballo de g1 a f3')).toBe('g1f3');
    });

    it('una frase larga con la notación dentro («juego Cf3»)', () => {
      expect(uci(START, 'juego Cf3')).toBe('g1f3');
    });

    it('«toma» mal oído no tumba la jugada si no hay captura posible', () => {
      expect(uci(START, 'caballo toma f3')).toBe('g1f3');
    });

    it('una casilla sola que solo alcanza una pieza (no un peón) se adivina y pide confirmar', () => {
      const res = parse('4k3/8/8/8/8/8/8/4K1N1 w - - 0 1', 'f3');
      expect(res).toMatchObject({ kind: 'single', guessed: true, move: { uci: 'g1f3' } });
    });

    it('una casilla sola que alcanza un peón es jugada de peón, sin adivinar', () => {
      const res = parse(START, 'e cuatro');
      expect(res).toMatchObject({ kind: 'single', move: { uci: 'e2e4' } });
      expect((res as { guessed?: boolean }).guessed).toBeFalsy();
    });
  });

  describe('ambigüedad', () => {
    it('dos caballos que llegan a la misma casilla: devuelve las dos opciones', () => {
      const res = parse(TWO_KNIGHTS, 'Cd2');
      expect(res.kind).toBe('ambiguous');
      expect(options(res)).toEqual(['b1d2', 'f3d2']);
      expect(options(parse(TWO_KNIGHTS, 'caballo d dos'))).toEqual(['b1d2', 'f3d2']);
    });

    it('con la columna de origen ya no es ambigua', () => {
      expect(uci(TWO_KNIGHTS, 'Cbd2')).toBe('b1d2');
      expect(uci(TWO_KNIGHTS, 'Nfd2', 'en')).toBe('f3d2');
    });
  });

  describe('coronación', () => {
    it('sin decir la pieza corona a dama', () => {
      expect(uci(PROMOTION, 'a8')).toBe('a7a8q');
      expect(uci(PROMOTION, 'peón a ocho')).toBe('a7a8q');
    });

    it('se puede pedir otra pieza', () => {
      expect(uci(PROMOTION, 'a8=C')).toBe('a7a8n');
      expect(uci(PROMOTION, 'a8=N', 'en')).toBe('a7a8n');
      expect(uci(PROMOTION, 'a7a8r')).toBe('a7a8r');
      expect(uci(PROMOTION, 'peón a8 corona caballo')).toBe('a7a8n');
      expect(uci(PROMOTION, 'pawn a8 promotes to rook', 'en')).toBe('a7a8r');
    });
  });

  describe('Ronda 3 (conjunto ciego): voz y frases', () => {
    /** Negras juegan: el peón de g7 puede tomar en f6 (y el de e7 también). */
    const GXF6 = '4k3/4p1p1/5P2/8/8/8/8/4K3 b - - 0 1';
    it.each([
      [GXF6, 'g por f6', 'es', 'g7f6'],
      [GXF6, 'gee takes eff six', 'en', 'g7f6'],
      [GXF6, 'e por f6', 'es', 'e7f6'],
    ] as const)('en %s «%s» (%s) → %s', (fen, text, lang, move) => {
      expect(uci(fen, text, lang)).toBe(move);
    });

    it('«e8 queen» y «a8 dama» son coronaciones', () => {
      const fen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
      expect(uci(fen, 'a8 queen', 'en')).toBe('a7a8q');
      expect(uci(fen, 'a8 caballo', 'es')).toBe('a7a8n');
    });

    it('«grab that pawn with my king»: la pieza tras «with/con» es la que mueve', () => {
      const near = '8/8/8/8/3pk3/4P3/8/4K3 b - - 0 1';
      expect(uci(near, "alright I'm gonna grab that pawn with my king", 'en')).toBe('e4e3');
      expect(uci(near, 'me como el peón con el rey', 'es')).toBe('e4e3');
    });
  });

  describe('jugadas que no valen', () => {
    it.each([
      [START, 'Cf6'],
      [START, 'e5'],
      [START, 'Dh5'],
      [START, 'O-O'],
      [START, 'hola qué tal'],
      [START, ''],
      [START, 'alfil come dama'],
    ])('en %s «%s» es ilegal', (fen, text) => {
      expect(parse(fen, text).kind).toBe('illegal');
    });
  });
});
