import { BlindFact } from '@features/topo/models/topo.model';
import { BlindRound, BlindRoundOptions } from '@features/topo/utils/blind-round.util';

/** Mate del pastor: las negras juegan …Cf6?? y las blancas dan mate con Dxf7#. */
const SCHOLAR = { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', moves: 'g8f6 h5f7' };
/** Mate en la última fila con dos torres: la solución es Ta8#, pero Tb8# también es mate. */
const BACK_RANK = { fen: '6k1/2p2ppp/8/8/8/8/1R6/R5K1 b - - 0 1', moves: 'c7c6 a1a8' };
/** Varias jugadas: las negras juegan y las blancas responden. */
const OPENING = { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: 'e2e4 e7e5 g1f3 b8c6' };
/** Las negras juegan …Rd8 y las blancas pueden llevar cualquiera de sus dos caballos a d2. */
const TWO_KNIGHTS = { fen: '4k3/8/8/8/8/5N2/8/1N2K3 b - - 0 1', moves: 'e8d8 f3d2' };

const ES: BlindRoundOptions = { confirmMoves: false, lang: 'es' };
const CONFIRM: BlindRoundOptions = { confirmMoves: true, lang: 'es' };

function round(p: { fen: string; moves: string }): BlindRound {
  return new BlindRound(p.fen, p.moves);
}

function kinds(facts: BlindFact[]): string[] {
  return facts.map((f) => f.kind);
}

describe('BlindRound', () => {
  describe('al empezar', () => {
    it('la primera jugada del puzzle ya está hecha y el usuario juega el color que mueve', () => {
      const r = round(SCHOLAR);
      expect(r.playerColor).toBe('w');
      expect(r.history.map((m) => m.uci)).toEqual(['g8f6']);
      expect(r.state).toBe('playing');
      expect(r.finished).toBe(false);
      expect(r.pieceCount).toBe(32);
      expect(r.startFen).toBe(r.fen);
    });

    it('el dictado incluye la jugada que se acaba de hacer y el color del jugador', () => {
      const fact = round(BACK_RANK).dictation();
      expect(fact).toMatchObject({ kind: 'position', playerColor: 'w', lastMove: { uci: 'c7c6' } });
      expect(fact.kind === 'position' && fact.pieces).toContainEqual({ color: 'b', type: 'p', square: 'c6' });
    });

    it('un puzzle cuya primera jugada es ilegal no se puede crear', () => {
      expect(() => new BlindRound(SCHOLAR.fen, 'e2e4 h5f7')).toThrow();
    });
  });

  describe('jugadas', () => {
    it('la jugada de la solución resuelve el ejercicio', () => {
      const r = round(SCHOLAR);
      const facts = r.answer({ kind: 'move', text: 'Dxf7' }, ES);
      expect(facts).toEqual([{ kind: 'solved', move: expect.objectContaining({ uci: 'h5f7', checkmate: true }) }]);
      expect(r.state).toBe('solved');
      expect(r.finished).toBe(true);
    });

    it('cualquier otro jaque mate también vale', () => {
      const r = round(BACK_RANK);
      const facts = r.answer({ kind: 'move', text: 'Tb8' }, ES);
      expect(facts).toEqual([{ kind: 'solved', move: expect.objectContaining({ uci: 'b2b8', checkmate: true }) }]);
      expect(r.state).toBe('solved');
    });

    it('si acierta, el rival responde con la siguiente jugada de la solución', () => {
      const r = round(OPENING);
      expect(r.playerColor).toBe('b');
      const facts = r.answer({ kind: 'move', text: 'e5' }, ES);
      expect(facts).toEqual([
        {
          kind: 'moveAccepted',
          move: expect.objectContaining({ uci: 'e7e5' }),
          reply: expect.objectContaining({ uci: 'g1f3', color: 'w' }),
        },
      ]);
      expect(r.state).toBe('playing');
      expect(r.history.map((m) => m.uci)).toEqual(['e2e4', 'e7e5', 'g1f3']);

      expect(kinds(r.answer({ kind: 'move', text: 'caballo c seis' }, ES))).toEqual(['solved']);
      expect(r.state).toBe('solved');
    });

    it('una jugada legal pero equivocada termina el ejercicio y revela la solución desde ahí', () => {
      const r = round(OPENING);
      const facts = r.answer({ kind: 'move', text: 'd5' }, ES);
      expect(kinds(facts)).toEqual(['moveWrong', 'failed']);
      expect(facts[0]).toMatchObject({ move: { uci: 'd7d5' } });
      const failed = facts[1];
      expect(failed.kind === 'failed' && failed.solution.map((m) => m.uci)).toEqual(['e7e5', 'g1f3', 'b8c6']);
      expect(r.state).toBe('failed');
      // La jugada equivocada no se aplica.
      expect(r.history.map((m) => m.uci)).toEqual(['e2e4']);
    });

    it('una jugada que no se entiende o es ilegal no penaliza', () => {
      const r = round(SCHOLAR);
      expect(r.answer({ kind: 'move', text: 'Cf6' }, ES)).toEqual([{ kind: 'moveIllegal', text: 'Cf6' }]);
      expect(r.state).toBe('playing');
    });

    it('una jugada ambigua pregunta cuál, y elegir la buena resuelve', () => {
      const r = round(TWO_KNIGHTS);
      const facts = r.answer({ kind: 'move', text: 'Cd2' }, ES);
      expect(kinds(facts)).toEqual(['moveAmbiguous']);
      const options = facts[0].kind === 'moveAmbiguous' ? facts[0].options : [];
      expect(options.map((m) => m.uci).sort()).toEqual(['b1d2', 'f3d2']);
      expect(r.state).toBe('playing');

      const good = options.find((m) => m.uci === 'f3d2');
      expect(good).toBeDefined();
      expect(kinds(r.play(good!))).toEqual(['solved']);
    });

    it('elegir la opción equivocada de una ambigua falla', () => {
      const r = round(TWO_KNIGHTS);
      const facts = r.answer({ kind: 'move', text: 'Cd2' }, ES);
      const wrong = facts[0].kind === 'moveAmbiguous' ? facts[0].options.find((m) => m.uci === 'b1d2') : undefined;
      expect(kinds(r.play(wrong!))).toEqual(['moveWrong', 'failed']);
      expect(r.state).toBe('failed');
    });

    it('tras terminar, otra jugada o rendirse solo dicen que ya terminó', () => {
      const r = round(SCHOLAR);
      r.answer({ kind: 'move', text: 'Dxf7' }, ES);
      expect(r.answer({ kind: 'move', text: 'Dxf7' }, ES)).toEqual([{ kind: 'finished' }]);
      expect(r.answer({ kind: 'giveUp' }, ES)).toEqual([{ kind: 'finished' }]);
      expect(r.state).toBe('solved');
    });
  });

  describe('rendirse', () => {
    it('termina con la solución completa', () => {
      const r = round(SCHOLAR);
      const facts = r.answer({ kind: 'giveUp' }, ES);
      expect(kinds(facts)).toEqual(['gaveUp']);
      expect(facts[0].kind === 'gaveUp' && facts[0].solution.map((m) => m.san)).toEqual(['Qxf7#']);
      expect(r.state).toBe('gaveUp');
    });

    it('a mitad de la solución revela solo lo que faltaba', () => {
      const r = round(OPENING);
      r.answer({ kind: 'move', text: 'e5' }, ES);
      const facts = r.answer({ kind: 'giveUp' }, ES);
      expect(facts[0].kind === 'gaveUp' && facts[0].solution.map((m) => m.uci)).toEqual(['b8c6']);
    });
  });

  describe('preguntas', () => {
    it('responden con el oráculo, cuentan como preguntas y no cambian el estado', () => {
      const r = round(SCHOLAR);
      const fen = r.fen;
      expect(r.answer({ kind: 'whatAt', square: 'h5' }, ES)).toEqual([{ kind: 'whatAt', square: 'h5', piece: { color: 'w', type: 'q' } }]);
      expect(r.answer({ kind: 'whatAt', square: 'g8' }, ES)).toEqual([{ kind: 'whatAt', square: 'g8', piece: null }]);
      const where = r.answer({ kind: 'whereIs', piece: { color: 'b', type: 'n' }, wasBefore: true }, ES)[0];
      expect(where.kind === 'whereIs' && where.matches.map((m) => m.square)).toEqual(['c6', 'f6']);
      expect(r.answer({ kind: 'list', color: 'w', type: 'b' }, ES)).toEqual([
        { kind: 'list', color: 'w', type: 'b', pieces: [{ color: 'w', type: 'b', square: 'c1' }, { color: 'w', type: 'b', square: 'c4' }] },
      ]);
      expect(r.answer({ kind: 'lastMove' }, ES)).toEqual([{ kind: 'lastMove', move: expect.objectContaining({ uci: 'g8f6' }) }]);
      expect(kinds(r.answer({ kind: 'repeat' }, ES))).toEqual(['position']);
      expect(r.questions).toBe(6);
      expect(r.state).toBe('playing');
      expect(r.fen).toBe(fen);
    });

    it('ayuda y frases no entendidas no cuentan como preguntas', () => {
      const r = round(SCHOLAR);
      expect(r.answer({ kind: 'help' }, ES)).toEqual([{ kind: 'help' }]);
      expect(r.answer({ kind: 'unknown' }, ES)).toEqual([{ kind: 'unknown' }]);
      expect(r.questions).toBe(0);
    });
  });

  describe('confirmación', () => {
    it('con confirmación activada la jugada espera un «sí»', () => {
      const r = round(SCHOLAR);
      const facts = r.answer({ kind: 'move', text: 'dama toma f7' }, CONFIRM);
      expect(facts).toEqual([{ kind: 'moveAsk', move: expect.objectContaining({ uci: 'h5f7' }) }]);
      expect(r.pendingMove?.uci).toBe('h5f7');
      expect(r.history).toHaveLength(1);

      expect(kinds(r.answer({ kind: 'confirm', yes: true }, CONFIRM))).toEqual(['solved']);
      expect(r.pendingMove).toBeNull();
      expect(r.state).toBe('solved');
    });

    it('un «no» cancela la jugada sin penalizar', () => {
      const r = round(SCHOLAR);
      r.answer({ kind: 'move', text: 'Dxf7' }, CONFIRM);
      expect(r.answer({ kind: 'confirm', yes: false }, CONFIRM)).toEqual([{ kind: 'moveCancelled' }]);
      expect(r.pendingMove).toBeNull();
      expect(r.state).toBe('playing');
      expect(r.answer({ kind: 'confirm', yes: true }, CONFIRM)).toEqual([{ kind: 'nothingToConfirm' }]);
    });

    it('confirmar sin jugada pendiente lo dice', () => {
      expect(round(SCHOLAR).answer({ kind: 'confirm', yes: true }, ES)).toEqual([{ kind: 'nothingToConfirm' }]);
    });

    it('una jugada adivinada (casilla sola, no de peón) pide confirmar aunque la confirmación esté apagada', () => {
      const r = new BlindRound('4k3/8/8/8/8/8/8/4K1N1 b - - 0 1', 'e8d8 g1f3');
      expect(r.answer({ kind: 'move', text: 'f3' }, ES)).toEqual([{ kind: 'moveAsk', move: expect.objectContaining({ uci: 'g1f3' }) }]);
      expect(kinds(r.answer({ kind: 'confirm', yes: true }, ES))).toEqual(['solved']);
    });

    it('rendirse con una jugada pendiente la descarta', () => {
      const r = round(SCHOLAR);
      r.answer({ kind: 'move', text: 'Dxf7' }, CONFIRM);
      expect(kinds(r.answer({ kind: 'giveUp' }, CONFIRM))).toEqual(['gaveUp']);
      expect(r.pendingMove).toBeNull();
    });
  });
});
