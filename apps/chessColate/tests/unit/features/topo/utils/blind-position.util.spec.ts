import { BlindPosition, comparePieces } from '@features/topo/utils/blind-position.util';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('BlindPosition', () => {
  describe('lectura', () => {
    it('dice qué pieza hay en una casilla y null si está vacía o no existe', () => {
      const pos = new BlindPosition(START);
      expect(pos.pieceAt('d1')).toEqual({ color: 'w', type: 'q' });
      expect(pos.pieceAt('g8')).toEqual({ color: 'b', type: 'n' });
      expect(pos.pieceAt('e4')).toBeNull();
      expect(pos.pieceAt('i9')).toBeNull();
      expect(pos.pieceAt('E2')).toBeNull();
    });

    it('cuenta las piezas y las ordena para dictarlas: blancas primero, rey, dama, torre, alfil, caballo, peón', () => {
      const pos = new BlindPosition('6k1/5ppp/8/8/8/8/1R6/R5K1 w - - 0 1');
      expect(pos.pieceCount()).toBe(7);
      expect(pos.onBoard()).toEqual([
        { color: 'w', type: 'k', square: 'g1' },
        { color: 'w', type: 'r', square: 'a1' },
        { color: 'w', type: 'r', square: 'b2' },
        { color: 'b', type: 'k', square: 'g8' },
        { color: 'b', type: 'p', square: 'f7' },
        { color: 'b', type: 'p', square: 'g7' },
        { color: 'b', type: 'p', square: 'h7' },
      ]);
    });

    it('sabe de quién es el turno y que todavía no hay última jugada', () => {
      const pos = new BlindPosition('6k1/5ppp/8/8/8/8/1R6/R5K1 b - - 0 1');
      expect(pos.turn).toBe('b');
      expect(pos.lastMove).toBeNull();
      expect(pos.history).toHaveLength(0);
    });

    it('find filtra por color, tipo y casilla (actual o de origen)', () => {
      const pos = new BlindPosition(START);
      expect(pos.find({ color: 'w', type: 'n' }).map((m) => m.square)).toEqual(['b1', 'g1']);
      expect(pos.find({ type: 'k' }).map((m) => `${m.color}${m.square}`)).toEqual(['we1', 'be8']);
      expect(pos.find({ color: 'b', type: 'n', square: 'g8' })).toHaveLength(1);
      expect(pos.find({ color: 'b', type: 'q', square: 'a1' })).toHaveLength(0);
    });

    it('lista las jugadas legales con su SAN y su UCI', () => {
      const pos = new BlindPosition(START);
      const legal = pos.legalMoves();
      expect(legal).toHaveLength(20);
      expect(legal.find((m) => m.uci === 'g1f3')).toMatchObject({ san: 'Nf3', piece: 'n', color: 'w', from: 'g1', to: 'f3' });
    });
  });

  describe('jugar', () => {
    it('devuelve null con una jugada ilegal y no cambia la posición', () => {
      const pos = new BlindPosition(START);
      expect(pos.playUci('e2e5')).toBeNull();
      expect(pos.playUci('g1g3')).toBeNull();
      expect(pos.playUci('zz')).toBeNull();
      expect(pos.fen).toBe(START);
      expect(pos.history).toHaveLength(0);
    });

    it('recuerda dónde estaba una pieza antes de su última jugada y su recorrido', () => {
      const pos = new BlindPosition(START);
      pos.playUci('g1f3');
      pos.playUci('e7e5');
      pos.playUci('f3e5');
      const [knight] = pos.find({ color: 'w', type: 'n', square: 'g1' });
      expect(knight).toMatchObject({ square: 'e5', previous: 'f3', origin: 'g1', movedLastPly: true });
      const [pawn] = pos.find({ color: 'b', type: 'p', square: 'e7' });
      expect(pawn).toMatchObject({ square: null, capturedAt: 'e5', capturedLastPly: true, movedLastPly: false });
    });

    it('una pieza que no se movió en la última jugada no está marcada como recién movida', () => {
      const pos = new BlindPosition(START);
      pos.playUci('g1f3');
      pos.playUci('e7e5');
      const [knight] = pos.find({ color: 'w', type: 'n', square: 'f3' });
      expect(knight.movedLastPly).toBe(false);
      expect(knight.previous).toBe('g1');
    });

    it('enroque corto blanco: el rey va a g1 y la torre de h1 a f1', () => {
      const pos = new BlindPosition('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
      const move = pos.playUci('e1g1');
      expect(move).toMatchObject({ san: 'O-O', castle: 'k', piece: 'k' });
      expect(pos.find({ color: 'w', type: 'k' })[0]).toMatchObject({ square: 'g1', previous: 'e1', movedLastPly: true });
      const [rook] = pos.find({ color: 'w', type: 'r', square: 'h1' });
      expect(rook).toMatchObject({ square: 'f1', previous: 'h1', origin: 'h1', movedLastPly: true });
      expect(pos.find({ color: 'w', type: 'r', square: 'a1' })[0]).toMatchObject({ square: 'a1', movedLastPly: false });
    });

    it('enroque largo negro: el rey va a c8 y la torre de a8 a d8', () => {
      const pos = new BlindPosition('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1');
      const move = pos.playUci('e8c8');
      expect(move).toMatchObject({ san: 'O-O-O', castle: 'q', color: 'b' });
      const [rook] = pos.find({ color: 'b', type: 'r', square: 'a8' });
      expect(rook).toMatchObject({ square: 'd8', previous: 'a8' });
      expect(pos.find({ color: 'b', type: 'r', square: 'h8' })[0].square).toBe('h8');
      expect(pos.pieceAt('d8')).toEqual({ color: 'b', type: 'r' });
    });

    it('enroque largo blanco y corto negro mueven la torre correcta', () => {
      const pos = new BlindPosition('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
      pos.playUci('e1c1');
      pos.playUci('e8g8');
      expect(pos.find({ color: 'w', type: 'r', square: 'a1' })[0].square).toBe('d1');
      expect(pos.find({ color: 'b', type: 'r', square: 'h8' })[0].square).toBe('f8');
      expect(pos.find({ color: 'b', type: 'k' })[0].square).toBe('g8');
    });

    it('al paso quita el peón capturado de su casilla (no de la de destino) y lo marca como capturado', () => {
      const pos = new BlindPosition('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
      const move = pos.playUci('e5d6');
      expect(move).toMatchObject({ san: 'exd6', enPassant: true, captured: 'p', from: 'e5', to: 'd6' });
      expect(pos.pieceAt('d5')).toBeNull();
      expect(pos.pieceAt('d6')).toEqual({ color: 'w', type: 'p' });
      const [victim] = pos.find({ color: 'b', type: 'p' });
      expect(victim).toMatchObject({ square: null, capturedAt: 'd5', capturedLastPly: true });
      expect(pos.pieceCount()).toBe(3);
    });

    it('coronación: el peón pasa a ser dama y «¿dónde está la dama blanca?» lo encuentra', () => {
      const pos = new BlindPosition('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
      const move = pos.playUci('a7a8q');
      expect(move).toMatchObject({ san: 'a8=Q+', piece: 'p', promotion: 'q', check: true, checkmate: false, uci: 'a7a8q' });
      const queens = pos.find({ color: 'w', type: 'q' });
      expect(queens).toHaveLength(1);
      expect(queens[0]).toMatchObject({ square: 'a8', previous: 'a7', origin: 'a7' });
      expect(pos.find({ color: 'w', type: 'p' })).toHaveLength(0);
    });

    it('subcoronación a caballo: la pieza es un caballo, no una dama', () => {
      const pos = new BlindPosition('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
      const move = pos.playUci('a7a8n');
      expect(move).toMatchObject({ san: 'a8=N', promotion: 'n', check: false, uci: 'a7a8n' });
      expect(pos.pieceAt('a8')).toEqual({ color: 'w', type: 'n' });
      expect(pos.find({ color: 'w', type: 'n' })[0].square).toBe('a8');
      expect(pos.find({ color: 'w', type: 'q' })).toHaveLength(0);
    });

    it('marca jaque mate en el SAN y en la jugada', () => {
      const pos = new BlindPosition('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3');
      pos.playUci('g8f6');
      const mate = pos.playUci('h5f7');
      expect(mate).toMatchObject({ san: 'Qxf7#', check: true, checkmate: true, captured: 'p' });
      expect(pos.isCheckmate).toBe(true);
      expect(pos.isGameOver).toBe(true);
      expect(pos.lastMove?.uci).toBe('h5f7');
      expect(pos.history.map((m) => m.san)).toEqual(['Nf6', 'Qxf7#']);
    });

    it('las jugadas legales también traen el jaque marcado', () => {
      const pos = new BlindPosition('4k3/8/8/8/8/8/8/4K2R w - - 0 1');
      const check = pos.legalMoves().find((m) => m.uci === 'h1h8');
      expect(check).toMatchObject({ san: 'Rh8+', check: true, checkmate: false });
      expect(pos.legalMoves().find((m) => m.uci === 'h1h2')?.check).toBe(false);
    });
  });

  describe('comparePieces', () => {
    it('pone las blancas antes que las negras y el rey antes que el peón', () => {
      expect(comparePieces({ color: 'w', type: 'p', square: 'a2' }, { color: 'b', type: 'k', square: 'e8' })).toBeLessThan(0);
      expect(comparePieces({ color: 'b', type: 'p', square: 'a7' }, { color: 'b', type: 'k', square: 'e8' })).toBeGreaterThan(0);
      expect(comparePieces({ color: 'w', type: 'r', square: 'a1' }, { color: 'w', type: 'r', square: 'h1' })).toBeLessThan(0);
    });
  });
});
