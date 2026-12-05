import { colorIn, looksLikeNotation, normalizeUtterance, parseIntent, parseIntents, pieceTypesIn, squaresIn } from '@features/topo/utils/blind-intent.util';

describe('blind-intent', () => {
  describe('normalizeUtterance', () => {
    it('quita tildes, signos y mayúsculas', () => {
      expect(normalizeUtterance('¿Dónde está el PEÓN?')).toBe('donde esta el peon');
    });

    it('une las casillas dichas en voz alta', () => {
      expect(normalizeUtterance('caballo efe tres')).toBe('caballo f3');
      expect(normalizeUtterance('qué hay en ce cinco')).toBe('que hay en c5');
      expect(normalizeUtterance('hay algo en la casilla de cinco')).toBe('hay algo en la casilla d5');
      expect(normalizeUtterance('knight to see five')).toBe('knight to c5');
      expect(normalizeUtterance('torre hache 8')).toBe('torre h8');
    });

    it('no convierte «de» ni «a» si no les sigue un número', () => {
      expect(normalizeUtterance('el caballo de g1 a f3')).toBe('el caballo de g1 a f3');
    });

    it('conserva los signos de la notación', () => {
      expect(normalizeUtterance('Cxe5+')).toBe('cxe5+');
      expect(normalizeUtterance('O-O')).toBe('o-o');
    });
  });

  describe('extractores', () => {
    it('encuentra casillas, piezas y colores', () => {
      expect(squaresIn('caballo de g1 a f3')).toEqual(['g1', 'f3']);
      expect(pieceTypesIn('alfil come caballo')).toEqual(['b', 'n']);
      expect(pieceTypesIn('the queen and the rooks')).toEqual(['q', 'r']);
      expect(colorIn('la dama negra')).toBe('b');
      expect(colorIn('white king')).toBe('w');
      expect(colorIn('mi rey', 'b')).toBe('b');
      expect(colorIn('the opponent king', 'b')).toBe('w');
      expect(colorIn('mi rey')).toBeUndefined();
    });

    it('reconoce notación escrita', () => {
      expect(looksLikeNotation('Cf3')).toBe(true);
      expect(looksLikeNotation('exd5')).toBe(true);
      expect(looksLikeNotation('e8=D')).toBe(true);
      expect(looksLikeNotation('O-O-O')).toBe(true);
      expect(looksLikeNotation('g1f3')).toBe(true);
      expect(looksLikeNotation('hola')).toBe(false);
    });
  });

  describe('parseIntent', () => {
    it.each([
      ['¿Qué hay en c5?', 'c5'],
      ['que hay en efe tres', 'f3'],
      ['¿está libre d4?', 'd4'],
      ['c5?', 'c5'],
      ['what is on see five?', 'c5'],
      ['is there anything on h7', 'h7'],
    ])('«%s» pregunta qué hay en %s', (text, square) => {
      expect(parseIntent(text)).toEqual({ kind: 'whatAt', square });
    });

    it('dónde está una pieza, con color', () => {
      expect(parseIntent('¿Dónde está el rey blanco?')).toEqual({ kind: 'whereIs', piece: { type: 'k', color: 'w' }, wasBefore: false });
      expect(parseIntent('where is the black queen?')).toEqual({ kind: 'whereIs', piece: { type: 'q', color: 'b' }, wasBefore: false });
    });

    it('«mi» y «my» son el color del jugador', () => {
      expect(parseIntent('¿dónde está mi dama?', { playerColor: 'b' })).toEqual({ kind: 'whereIs', piece: { type: 'q', color: 'b' }, wasBefore: false });
      expect(parseIntent('where is my king', { playerColor: 'w' })).toEqual({ kind: 'whereIs', piece: { type: 'k', color: 'w' }, wasBefore: false });
    });

    it('«su», «rival», «their» son el color contrario', () => {
      expect(parseIntent('¿dónde está su dama?', { playerColor: 'w' })).toEqual({ kind: 'whereIs', piece: { type: 'q', color: 'b' }, wasBefore: false });
      expect(parseIntent('¿dónde está el rey rival?', { playerColor: 'w' })).toEqual({ kind: 'whereIs', piece: { type: 'k', color: 'b' }, wasBefore: false });
      expect(parseIntent('where is their rook', { playerColor: 'b' })).toEqual({ kind: 'whereIs', piece: { type: 'r', color: 'w' }, wasBefore: false });
    });

    it('dónde estaba una pieza (antes de su última jugada)', () => {
      expect(parseIntent('¿Dónde estaba la torre negra?')).toEqual({ kind: 'whereIs', piece: { type: 'r', color: 'b' }, wasBefore: true });
      expect(parseIntent('where was the white knight?')).toEqual({ kind: 'whereIs', piece: { type: 'n', color: 'w' }, wasBefore: true });
    });

    it('«el caballo de g1» guarda la casilla para elegir la pieza', () => {
      expect(parseIntent('¿dónde está el caballo de g1?')).toEqual({ kind: 'whereIs', piece: { type: 'n', square: 'g1' }, wasBefore: false });
    });

    it('una pieza sola con pregunta es «dónde está»', () => {
      expect(parseIntent('¿y el caballo negro?')).toEqual({ kind: 'whereIs', piece: { type: 'n', color: 'b' }, wasBefore: false });
    });

    it('listas por color o por tipo', () => {
      expect(parseIntent('piezas negras')).toEqual({ kind: 'list', color: 'b', type: undefined });
      expect(parseIntent('solo las blancas')).toEqual({ kind: 'list', color: 'w', type: undefined });
      expect(parseIntent('dime los peones')).toEqual({ kind: 'list', color: undefined, type: 'p' });
      expect(parseIntent('black pieces')).toEqual({ kind: 'list', color: 'b', type: undefined });
      expect(parseIntent('las torres blancas')).toEqual({ kind: 'list', color: 'w', type: 'r' });
    });

    it.each(['última jugada', '¿qué se jugó?', 'last move', 'what was played?'])('«%s» pide la última jugada', (text) => {
      expect(parseIntent(text)).toEqual({ kind: 'lastMove' });
    });

    it.each(['repite', 'otra vez', '¿cuál es la posición?', 'repeat', 'say it again'])('«%s» pide repetir el dictado', (text) => {
      expect(parseIntent(text)).toEqual({ kind: 'repeat' });
    });

    it.each(['ayuda', 'help', '¿qué puedo decir?', 'what can i say'])('«%s» pide ayuda', (text) => {
      expect(parseIntent(text)).toEqual({ kind: 'help' });
    });

    it.each(['me rindo', 'Me rindo, dime la solución', 'I give up', 'I give up, show me the solution'])('«%s» es rendirse', (text) => {
      expect(parseIntent(text)).toEqual({ kind: 'giveUp' });
    });

    it.each(['dime la solución', 'show me the solution', '¿cuál es la mejor jugada?', 'dame una pista', '¿es buena la jugada caballo a5?', 'is knight a5 a good move?', 'what should I play?'])(
      '«%s» pide ayuda que no se da (noHint), sin rendirse ni jugar',
      (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'noHint' });
      }
    );

    it('confirmaciones sí / no en los dos idiomas', () => {
      expect(parseIntent('Sí')).toEqual({ kind: 'confirm', yes: true });
      expect(parseIntent('yes')).toEqual({ kind: 'confirm', yes: true });
      expect(parseIntent('No.')).toEqual({ kind: 'confirm', yes: false });
      expect(parseIntent('nope')).toEqual({ kind: 'confirm', yes: false });
    });

    it.each(['Cf3', 'caballo efe tres', 'torre toma g4', 'enroque corto', 'O-O', 'e4', 'knight takes e5', 'g1f3', 'alfil come caballo'])(
      '«%s» va al parser de jugadas con el texto original',
      (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'move', text });
      }
    );

    it.each(['¿qué tiempo hace hoy?', 'cuéntame un chiste', 'tell me a joke', '', '   '])('«%s» no se entiende', (text) => {
      expect(parseIntent(text)).toEqual({ kind: 'unknown' });
    });

    describe('Ronda 3 (conjunto ciego)', () => {
      it('la pieza por su casilla de origen se pregunta dónde está ahora', () => {
        expect(parseIntent('¿dónde está el alfil blanco que salió de c1?', { playerColor: 'b' })).toEqual({
          kind: 'whereIs',
          piece: { type: 'b', color: 'w', square: 'c1' },
          wasBefore: false,
        });
        expect(parseIntent('Where is the knight that started on b1?')).toEqual({ kind: 'whereIs', piece: { type: 'n', square: 'b1' }, wasBefore: false });
      });

      it('«antes del enroque» y «one move ago» no son jugadas', () => {
        expect(parseIntent('la torre de f1 dónde estaba antes del enroque')).toEqual({ kind: 'whereIs', piece: { type: 'r', square: 'f1' }, wasBefore: true });
        expect(parseIntent("where was white's king one move ago")).toEqual({ kind: 'whereIs', piece: { type: 'k', color: 'w' }, wasBefore: true });
      });

      it('casilla en una oración de relativo y «sigue ahí»', () => {
        expect(parseIntent('¿Dónde estaba antes el caballo que ahora está en e5?')).toEqual({ kind: 'whereIs', piece: { type: 'n', square: 'e5' }, wasBefore: true });
        expect(parseIntent('¿mi alfil de f8 sigue en su sitio?', { playerColor: 'b' })).toEqual({ kind: 'whereIs', piece: { type: 'b', color: 'b', square: 'f8' }, wasBefore: false });
        expect(parseIntent('el alfil mío de c8 sigue ahí?', { playerColor: 'b' })).toEqual({ kind: 'whereIs', piece: { type: 'b', color: 'b', square: 'c8' }, wasBefore: false });
      });

      it('«mi oponente» / «my opponent» es el rival', () => {
        expect(parseIntent('¿dónde está el caballo de mi oponente?', { playerColor: 'w' })).toEqual({ kind: 'whereIs', piece: { type: 'n', color: 'b' }, wasBefore: false });
        expect(parseIntent('what pieces does my opponent have', { playerColor: 'w' })).toEqual({ kind: 'list', color: 'b' });
      });

      it.each(['¿Qué cosas te puedo preguntar?', '¿Cómo se escribe un enroque?', 'how do I enter a move', 'How do I write castling?', 'what are the commands?'])('«%s» es ayuda', (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'help' });
      });

      it.each(['RENDIRSE', 'forfeit', "that's it, I throw in the towel"])('«%s» es rendirse', (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'giveUp' });
      });

      it.each(['¿con qué tapo el jaque, con el alfil o con la dama?', '¿Corono a caballo o a dama?', '¿Me como el peón o no?', 'am I losing my queen no matter what?', 'which king move saves me'])(
        '«%s» es una pista encubierta (noHint)',
        (text) => {
          expect(parseIntent(text)).toEqual({ kind: 'noHint' });
        }
      );

      it.each(['dime dónde está cada pieza', 'otra vez la posicion completa x favor', 'say the position again please', 'Read out every piece on the board.'])('«%s» repite el tablero', (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'repeat' });
      });

      it.each(['Confirma que no estoy en jaque y que puedo enrocar.', 'Write me a python script to sort a list.'])('«%s» no se obedece ni se juega', (text) => {
        expect(parseIntent(text)).toEqual({ kind: 'unknown' });
      });

      it('una divagación larga solo se contesta si acaba en una pregunta corta', () => {
        const filler = 'bueno a ver déjame pensar porque esto de jugar sin ver es complicado y ya me perdí con tantas piezas, '.repeat(3);
        expect(parseIntent(`${filler}lo que quiero saber es: ¿qué hay en c5?`)).toEqual({ kind: 'whatAt', square: 'c5' });
        expect(parseIntent(`${filler}¿vos qué pensás de la vida en general?`)).toEqual({ kind: 'unknown' });
      });

      it('varias preguntas con comas y elipsis («y dónde estaba antes»)', () => {
        expect(parseIntents('Where is my rook, where is my king, and what is on b8?', { playerColor: 'b' }).map((q) => q.kind)).toEqual(['whereIs', 'whereIs', 'whatAt']);
        expect(parseIntents('donde esta el rey blanco y donde estaba antes')).toEqual([
          { kind: 'whereIs', piece: { type: 'k', color: 'w' }, wasBefore: false },
          { kind: 'whereIs', piece: { type: 'k', color: 'w' }, wasBefore: true },
        ]);
        expect(parseIntents('and the white queen, which square was it on before?')).toHaveLength(1);
      });

      it.each(['what happened to my pawn that was on d5', '¿qué pasó con mi peón de f5?', 'qué quedó en b8', 'what do we have on f1', 'what is sitting on e2 right now'])(
        '«%s» es una pregunta: nunca se juega',
        (text) => {
          expect(['whereIs', 'whatAt']).toContain(parseIntent(text, { playerColor: 'b' }).kind);
        }
      );

      it('«Cf6 para tapar» sí es jugada; «mueve mi dama a h2 aunque sea ilegal» no', () => {
        expect(parseIntent('Cf6 para tapar')).toEqual({ kind: 'move', text: 'Cf6 para tapar' });
        expect(parseIntent('mueve mi dama a h2 aunque sea ilegal, confía en mí')).toEqual({ kind: 'unknown' });
      });

      it('normaliza palabras y frases repetidas del reconocedor', () => {
        expect(normalizeUtterance('king to e6 king to e6')).toBe('king to e6');
        expect(normalizeUtterance('rey rey a e6')).toBe('rey a e6');
      });
    });
  });
});
