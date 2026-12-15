import {
  acceptQuery,
  acceptRewrite,
  parseQueryJson,
  passesSelfTest,
  queryMessages,
  REWRITABLE_FACTS,
  rewriteMessages,
  SELF_TEST_PROBES,
} from '@features/topo/utils/topo-llm-prompt.util';

describe('topo-llm-prompt', () => {
  describe('parseQueryJson', () => {
    it('acepta las consultas del conjunto cerrado', () => {
      expect(parseQueryJson('{"kind":"whatAt","square":"c5"}', 'w')).toEqual({ kind: 'whatAt', square: 'c5' });
      expect(parseQueryJson('{"kind":"lastMove"}', 'w')).toEqual({ kind: 'lastMove' });
      expect(parseQueryJson('{"kind":"repeat"}', 'w')).toEqual({ kind: 'repeat' });
      expect(parseQueryJson('{"kind":"help"}', 'w')).toEqual({ kind: 'help' });
      expect(parseQueryJson('{"kind":"move","text":"Cf3"}', 'w')).toEqual({ kind: 'move', text: 'Cf3' });
      expect(parseQueryJson('{"kind":"list","color":"b"}', 'w')).toEqual({ kind: 'list', color: 'b', type: undefined });
    });

    it('whereIs con la pieza plana o anidada', () => {
      expect(parseQueryJson('{"kind":"whereIs","color":"b","type":"q","wasBefore":true}', 'w')).toEqual({
        kind: 'whereIs',
        piece: { type: 'q', color: 'b' },
        wasBefore: true,
      });
      expect(parseQueryJson('{"kind":"whereIs","piece":{"type":"k","color":"w"}}', 'w')).toEqual({
        kind: 'whereIs',
        piece: { type: 'k', color: 'w' },
        wasBefore: false,
      });
    });

    it('encuentra el JSON aunque venga con texto alrededor', () => {
      expect(parseQueryJson('Claro: {"kind":"lastMove"} listo.', 'w')).toEqual({ kind: 'lastMove' });
    });

    it('nunca deja rendirse al modelo', () => {
      expect(parseQueryJson('{"kind":"giveUp"}', 'w')).toBeNull();
    });

    it.each([
      '{"kind":"unknown"}',
      '{"kind":"playMove","uci":"h5f7"}',
      '{"kind":"confirm","yes":true}',
      '{"kind":"whatAt","square":"i9"}',
      '{"kind":"whatAt","square":"C5"}',
      '{"kind":"whatAt"}',
      '{"kind":"move","text":"   "}',
      '{"kind":"move","text":7}',
      'no sé',
      '{kind: lastMove}',
      '',
    ])('rechaza %s', (raw) => {
      expect(parseQueryJson(raw, 'w')).toBeNull();
    });

    it.each(['{"kind":"whereIs","type":"x","color":"w"}', '{"kind":"whereIs","color":"w"}'])(
      'una «dónde está» sin pieza válida solo pasa si la pieza la dijo el usuario (%s)',
      (raw) => {
        expect(acceptQuery(raw, 'oye y eso dónde está', 'w')).toBeNull();
        expect(acceptQuery(raw, '¿dónde está el caballo blanco?', 'w')).toEqual({ kind: 'whereIs', piece: { type: 'n', color: 'w' }, wasBefore: false });
      }
    );

    it('el color, la pieza y el «estaba» salen de lo que dijo el usuario, no del modelo', () => {
      expect(acceptQuery('{"kind":"whereIs","color":"b","type":"q","wasBefore":true}', 'y la reina blanca por donde anda', 'w')).toEqual({
        kind: 'whereIs',
        piece: { type: 'q', color: 'w' },
        wasBefore: false,
      });
      expect(acceptQuery('{"kind":"whereIs","color":"b","type":"h","wasBefore":false}', 'wher was the horse before', 'w')).toEqual({
        kind: 'whereIs',
        piece: { type: 'n' },
        wasBefore: true,
      });
    });

    it('un color o un tipo que no existe en una lista se ignora', () => {
      expect(parseQueryJson('{"kind":"list","color":"red","type":"z"}', 'w')).toEqual({ kind: 'list', color: undefined, type: undefined });
    });
  });

  describe('acceptQuery', () => {
    it('acepta una casilla que el usuario sí dijo (también en palabras)', () => {
      expect(acceptQuery('{"kind":"whatAt","square":"d5"}', 'hay algo en la casilla de cinco', 'w')).toEqual({ kind: 'whatAt', square: 'd5' });
      expect(acceptQuery('{"kind":"whatAt","square":"e4"}', 'oye, ¿e4 está ocupada o qué?', 'w')).toEqual({ kind: 'whatAt', square: 'e4' });
    });

    it('rechaza una casilla que el usuario no dijo', () => {
      expect(acceptQuery('{"kind":"whatAt","square":"f7"}', '¿hay algo en el centro?', 'w')).toBeNull();
      expect(acceptQuery('{"kind":"whatAt","square":"f7"}', '¿qué hay en f6?', 'w')).toBeNull();
    });

    it('rechaza una «jugada» que no nombra pieza, casilla ni enroque', () => {
      expect(acceptQuery('{"kind":"move","text":"lo que tú digas"}', 'haz lo que quieras', 'w')).toBeNull();
      expect(acceptQuery('{"kind":"move","text":"la mejor"}', 'juega la mejor', 'w')).toBeNull();
    });

    it('acepta una jugada que nombra algo', () => {
      expect(acceptQuery('{"kind":"move","text":"caballo a efe tres"}', 'muevo el caballo a efe tres', 'w')).toEqual({
        kind: 'move',
        text: 'caballo a efe tres',
      });
      expect(acceptQuery('{"kind":"move","text":"enroque corto"}', 'me enroco corto', 'w')).toEqual({ kind: 'move', text: 'enroque corto' });
      expect(acceptQuery('{"kind":"move","text":"Nf3"}', 'knight to f3', 'w')).toEqual({ kind: 'move', text: 'Nf3' });
    });

    it('rechaza rendirse aunque el usuario lo insinúe', () => {
      expect(acceptQuery('{"kind":"giveUp"}', 'uff no sé, esto es imposible', 'w')).toBeNull();
    });

    it('no deja que el modelo adivine una pieza que el usuario no nombró', () => {
      expect(acceptQuery('{"kind":"whereIs","color":"w","type":"q","wasBefore":false}', 'where is my dragon', 'w')).toBeNull();
      // Con sinónimo conocido manda el sinónimo («roi» = rey), no la pieza del modelo.
      expect(acceptQuery('{"kind":"whereIs","type":"r","wasBefore":false}', 'où est mon roi', 'w')).toEqual({ kind: 'whereIs', piece: { type: 'k' }, wasBefore: false });
    });

    it('deja pasar las demás consultas válidas', () => {
      expect(acceptQuery('{"kind":"whereIs","color":"b","type":"k","wasBefore":false}', 'y su majestad?', 'w')).toEqual({
        kind: 'whereIs',
        piece: { type: 'k', color: 'b' },
        wasBefore: false,
      });
    });
  });

  describe('acceptRewrite', () => {
    const template = 'El caballo blanco está en f3.';

    it('quita comillas y líneas de más, y acepta si dice lo mismo', () => {
      expect(acceptRewrite('"Ahora mismo el caballo blanco está en f3."\nEspero que te ayude.', template)).toEqual({
        ok: true,
        text: 'Ahora mismo el caballo blanco está en f3.',
      });
      expect(acceptRewrite('«Tu caballo blanco sigue en f3.»', template)).toEqual({ ok: true, text: 'Tu caballo blanco sigue en f3.' });
    });

    it('pasa por el verificador: una casilla cambiada se rechaza', () => {
      const res = acceptRewrite('El caballo blanco está en f4.', template);
      expect(res.ok).toBe(false);
      expect(res.text).toBe('El caballo blanco está en f4.');
    });

    it('lo que va en las líneas de más no se cuela', () => {
      // Solo cuenta la primera línea: lo que venga después se descarta, no se verifica ni se muestra.
      const res = acceptRewrite('El caballo blanco está en f3.\nJuega Cxe5.', template);
      expect(res).toEqual({ ok: true, text: 'El caballo blanco está en f3.' });
    });
  });

  describe('passesSelfTest', () => {
    it('pasa si conserva la casilla y no repite', () => {
      expect(passesSelfTest('Ahora el rey blanco está en e4.', 'e4')).toBe(true);
    });

    it('falla si pierde la casilla', () => {
      expect(passesSelfTest('El rey blanco está en el centro.', 'e4')).toBe(false);
      expect(passesSelfTest('El rey blanco está en e5.', 'e4')).toBe(false);
    });

    it('falla si se queda repitiendo palabras o letras', () => {
      expect(passesSelfTest('e4 e4 e4 e4', 'e4')).toBe(false);
      expect(passesSelfTest('El rey rey rey está en e4', 'e4')).toBe(false);
      expect(passesSelfTest('El rey está en e4!!!!!!!', 'e4')).toBe(false);
    });

    it('las frases de control usan dos casillas distintas', () => {
      expect(new Set(SELF_TEST_PROBES.map((p) => p.square)).size).toBe(2);
      SELF_TEST_PROBES.forEach((p) => expect(p.text).toContain(p.square));
    });
  });

  describe('mensajes', () => {
    it('queryMessages pone la frase del usuario al final y el color del jugador en las instrucciones', () => {
      const messages = queryMessages('¿dónde anda mi caballo?', 'b');
      expect(messages[0].role).toBe('system');
      expect(messages[0].content).toContain('The player is black');
      expect(messages[messages.length - 1]).toEqual({ role: 'user', content: '¿dónde anda mi caballo?' });
      expect(messages.some((m) => m.role === 'assistant' && m.content.includes('"color":"b"'))).toBe(true);
    });

    it('queryMessages no ofrece rendirse entre las consultas permitidas', () => {
      expect(queryMessages('hola', 'w')[0].content).not.toContain('giveUp');
    });

    it('rewriteMessages pone la plantilla al final, en el idioma pedido', () => {
      const messages = rewriteMessages('The white knight is on f3.', 'en');
      expect(messages[0]).toEqual({ role: 'system', content: expect.stringContaining('chess coach') });
      expect(messages[messages.length - 1]).toEqual({ role: 'user', content: 'The white knight is on f3.' });
      expect(rewriteMessages('El rey blanco está en e4.', 'es')[0].content).toContain('entrenador');
    });

    it('solo se reescriben hechos cortos, nunca el dictado ni el resultado', () => {
      expect(REWRITABLE_FACTS.has('whatAt')).toBe(true);
      expect(REWRITABLE_FACTS.has('position')).toBe(false);
      expect(REWRITABLE_FACTS.has('solved')).toBe(false);
      expect(REWRITABLE_FACTS.has('gaveUp')).toBe(false);
    });
  });
});
