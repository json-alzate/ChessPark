import {
  clampTopoElo,
  lowerEloSteps,
  maxPiecesForElo,
  maxPiecesForExperience,
  pieceLimit,
  piecesInDictatedPosition,
  preferredPieceRange,
  themesForLimit,
} from '@features/topo/utils/topo-difficulty.util';

describe('topo-difficulty', () => {
  describe('maxPiecesForElo', () => {
    it.each([
      [400, 6],
      [800, 6],
      [1000, 9],
      [1200, 11],
      [1500, 15],
      [2000, 22],
      [2400, 27],
      [2800, 32],
    ])('con ELO %i permite hasta %i piezas', (elo, pieces) => {
      expect(maxPiecesForElo(elo)).toBe(pieces);
    });

    it('nunca baja de 6 ni pasa de 32', () => {
      expect(maxPiecesForElo(-1000)).toBe(6);
      expect(maxPiecesForElo(5000)).toBe(32);
    });

    it('crece con el ELO (nunca baja al subir)', () => {
      let previous = 0;
      for (let elo = 400; elo <= 2800; elo += 20) {
        const value = maxPiecesForElo(elo);
        expect(value).toBeGreaterThanOrEqual(previous);
        previous = value;
      }
    });
  });

  describe('clampTopoElo', () => {
    it('deja el ELO entre 400 y 2800 y lo redondea', () => {
      expect(clampTopoElo(100)).toBe(400);
      expect(clampTopoElo(3100)).toBe(2800);
      expect(clampTopoElo(1234.6)).toBe(1235);
    });

    it('un valor que no es un número vuelve al ELO inicial 800', () => {
      expect(clampTopoElo(NaN)).toBe(800);
      expect(clampTopoElo(Infinity)).toBe(800);
    });
  });

  describe('límite por experiencia', () => {
    it('quien empieza ve 6 piezas y suma una por ejercicio resuelto', () => {
      expect(maxPiecesForExperience(0)).toBe(6);
      expect(maxPiecesForExperience(3)).toBe(9);
      expect(maxPiecesForExperience(2.7)).toBe(8);
      expect(maxPiecesForExperience(-4)).toBe(6);
    });

    it('el límite efectivo es el menor de los dos topes', () => {
      expect(pieceLimit(2000, 0)).toBe(6);
      expect(pieceLimit(1000, 10)).toBe(9);
      expect(pieceLimit(2800, 100)).toBe(32);
      expect(pieceLimit(1500, 5)).toBe(11);
    });
  });

  describe('preferredPieceRange', () => {
    it('prefiere una ventana de 4 piezas por debajo del límite, nunca menos de 2', () => {
      expect(preferredPieceRange(15)).toEqual({ min: 11, max: 15 });
      expect(preferredPieceRange(6)).toEqual({ min: 2, max: 6 });
      expect(preferredPieceRange(3)).toEqual({ min: 2, max: 3 });
    });
  });

  describe('piecesInDictatedPosition', () => {
    it('cuenta las piezas después de la primera jugada, con reyes y peones', () => {
      expect(piecesInDictatedPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4 e7e5')).toBe(32);
    });

    it('si la primera jugada captura, cuenta una pieza menos', () => {
      expect(
        piecesInDictatedPosition('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'e4d5 d8d5 b1c3')
      ).toBe(31);
    });

    it('un final de pocas piezas da su número real', () => {
      expect(piecesInDictatedPosition('6k1/2p2ppp/8/8/8/8/1R6/R5K1 b - - 0 1', 'c7c6 a1a8')).toBe(8);
    });

    it('un FEN roto o una primera jugada ilegal dan null', () => {
      expect(piecesInDictatedPosition('esto no es un fen', 'e2e4')).toBeNull();
      expect(piecesInDictatedPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e5')).toBeNull();
    });
  });

  describe('themesForLimit', () => {
    it('con pocas piezas solo pide finales', () => {
      const themes = themesForLimit(9);
      expect(themes).toContain('pawnEndgame');
      expect(themes).toContain('rookEndgame');
      expect(themes).not.toContain('mateIn1');
      expect(themes).not.toContain('opening');
    });

    it('de 10 a 14 piezas suma mates cortos', () => {
      expect(themesForLimit(10)).toEqual(expect.arrayContaining(['pawnEndgame', 'queenRookEndgame', 'mateIn1', 'mateIn2']));
      expect(themesForLimit(14)).toContain('mateIn1');
    });

    it('de 15 a 24 piezas pasa a táctica de medio juego', () => {
      const themes = themesForLimit(20);
      expect(themes).toEqual(expect.arrayContaining(['fork', 'pin', 'mateIn1']));
      expect(themes).not.toContain('pawnEndgame');
      expect(themes).not.toContain('opening');
      expect(themesForLimit(24)).toEqual(themes);
    });

    it('con 25 o más piezas incluye aperturas', () => {
      expect(themesForLimit(25)).toContain('opening');
      expect(themesForLimit(32)).toContain('opening');
    });
  });

  describe('lowerEloSteps', () => {
    it('baja de 20 en 20, cinco pasos por defecto', () => {
      expect(lowerEloSteps(1000)).toEqual([980, 960, 940, 920, 900]);
    });

    it('nunca baja de 400', () => {
      expect(lowerEloSteps(450)).toEqual([430, 410]);
      expect(lowerEloSteps(400)).toEqual([]);
      expect(lowerEloSteps(500)).toEqual([480, 460, 440, 420, 400]);
    });
  });
});
