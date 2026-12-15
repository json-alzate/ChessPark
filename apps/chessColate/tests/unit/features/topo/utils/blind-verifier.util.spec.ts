import { verifyPhrase } from '@features/topo/utils/blind-verifier.util';

/** Plantillas tal como las construye `blind-phrases` para los hechos que el modelo puede reescribir. */
const KNIGHT = 'El caballo blanco está en f3.';
const EMPTY = 'La casilla d4 está vacía.';
const BISHOP = 'En c6 hay un alfil negro.';
const QUEEN = 'La dama blanca está en h5.';
const LAST = 'La última jugada fue: caballo blanco de g1 a f3.';
const CHECK = 'La última jugada fue: torre blanca de h1 a h8, jaque.';
const MATE = 'La última jugada fue: dama blanca de h5 toma el peón negro en f7, jaque mate.';
const EN_KNIGHT = 'The white knight is on f3.';
const EN_MATE = 'The last move was: white queen from h5 takes the black pawn on f7, checkmate.';

describe('verifyPhrase', () => {
  describe('acepta reescrituras fieles', () => {
    it.each([
      ['Ahora mismo el caballo blanco está en f3.', KNIGHT],
      ['Tu caballo blanco sigue en f3.', KNIGHT],
      ['En d4 no hay nada: está vacía.', EMPTY],
      ['Lo que hay en c6 es un alfil negro.', BISHOP],
      ['El último movimiento: el caballo blanco fue de g1 a f3.', LAST],
      ['Lo último fue la torre blanca de h1 a h8, dando jaque.', CHECK],
      ['La dama blanca, desde h5, tomó el peón negro de f7: ¡jaque mate!', MATE],
      ['La dama blanca de h5 se comió el peón negro en f7. Mate.', MATE],
      ['Right now the white knight is on f3.', EN_KNIGHT],
      ['The white queen on h5 captured the black pawn on f7, checkmate.', EN_MATE],
    ])('«%s»', (candidate, template) => {
      expect(verifyPhrase(candidate, template)).toEqual({ ok: true });
    });
  });

  describe('rechaza casillas que no son las de la plantilla', () => {
    it('una casilla inventada', () => {
      expect(verifyPhrase('El caballo blanco está en f3 y ataca e5.', KNIGHT)).toMatchObject({ ok: false, reason: expect.stringContaining('e5') });
    });

    it('una casilla cambiada', () => {
      expect(verifyPhrase('El caballo blanco está en f4.', KNIGHT).ok).toBe(false);
      expect(verifyPhrase('En c7 hay un alfil negro.', BISHOP).ok).toBe(false);
    });

    it('una casilla que falta', () => {
      expect(verifyPhrase('El caballo blanco está en su sitio.', KNIGHT)).toMatchObject({ ok: false, reason: expect.stringContaining('f3') });
      expect(verifyPhrase('El caballo blanco fue a f3.', LAST).ok).toBe(false);
    });

    it('una casilla dicha en palabras también cuenta («efe cuatro»)', () => {
      expect(verifyPhrase('El caballo blanco está en efe cuatro.', KNIGHT).ok).toBe(false);
      expect(verifyPhrase('El caballo blanco está en efe tres.', KNIGHT).ok).toBe(true);
    });
  });

  describe('rechaza piezas y colores que no son', () => {
    it('una pieza de más', () => {
      expect(verifyPhrase('El caballo blanco está en f3, protegido por el rey.', KNIGHT).ok).toBe(false);
    });

    it('una pieza cambiada', () => {
      expect(verifyPhrase('El alfil blanco está en f3.', KNIGHT).ok).toBe(false);
      expect(verifyPhrase('The white bishop is on f3.', EN_KNIGHT).ok).toBe(false);
    });

    it('una pieza que falta', () => {
      expect(verifyPhrase('Hay una pieza blanca en f3.', KNIGHT).ok).toBe(false);
    });

    it('el color contrario', () => {
      expect(verifyPhrase('El caballo negro está en f3.', KNIGHT)).toMatchObject({ ok: false, reason: expect.stringContaining('color') });
      expect(verifyPhrase('En c6 hay un alfil blanco.', BISHOP).ok).toBe(false);
      expect(verifyPhrase('The black knight is on f3.', EN_KNIGHT).ok).toBe(false);
    });
  });

  describe('rechaza cambios de sentido', () => {
    it('añadir una negación', () => {
      expect(verifyPhrase('En c6 no hay un alfil negro.', BISHOP).ok).toBe(false);
      expect(verifyPhrase('The white knight is not on f3.', EN_KNIGHT).ok).toBe(false);
    });

    it('quitar la negación (decir que hay algo donde no hay nada)', () => {
      expect(verifyPhrase('En d4 hay algo.', EMPTY).ok).toBe(false);
    });
  });

  describe('rechaza jaques y mates que no coinciden', () => {
    it('añadir jaque', () => {
      expect(verifyPhrase('La última jugada fue: caballo blanco de g1 a f3, jaque.', LAST).ok).toBe(false);
    });

    it('añadir mate', () => {
      expect(verifyPhrase('El caballo blanco fue de g1 a f3: mate.', LAST).ok).toBe(false);
      expect(verifyPhrase('Torre blanca de h1 a h8, jaque mate.', CHECK).ok).toBe(false);
    });

    it('quitar el mate', () => {
      expect(verifyPhrase('La dama blanca de h5 tomó el peón negro en f7.', MATE).ok).toBe(false);
      expect(verifyPhrase('The white queen from h5 took the black pawn on f7.', EN_MATE).ok).toBe(false);
    });

    it('quitar el jaque', () => {
      expect(verifyPhrase('La torre blanca fue de h1 a h8.', CHECK).ok).toBe(false);
    });
  });

  describe('no deja que el modelo revele la solución', () => {
    it('una jugada con casilla suelta', () => {
      expect(verifyPhrase('La dama blanca está en h5; ahora juega a f7.', QUEEN).ok).toBe(false);
    });

    it('una jugada en notación (la casilla va pegada a la pieza)', () => {
      expect(verifyPhrase('La dama blanca está en h5, prueba Dxf7.', QUEEN).ok).toBe(false);
      expect(verifyPhrase('The white queen is on h5, try Qxf7.', 'The white queen is on h5.').ok).toBe(false);
      expect(verifyPhrase('El caballo blanco está en f3; con Ce5 ganas.', KNIGHT).ok).toBe(false);
    });

    it('una jugada en UCI', () => {
      expect(verifyPhrase('La dama blanca está en h5: h5f7.', QUEEN).ok).toBe(false);
    });
  });

  describe('rechaza oraciones que juntan lo que la plantilla separa (Ronda 2 de T8b, modelo real)', () => {
    const KINGS = 'Rey blanco en e1. Rey negro en f7.';
    const QUEENS = 'Dama blanca en d2. Dama negra en d7.';
    it.each([
      ['Rey blanco en e1 es Rey negro en f7.', KINGS, 'oración de e1 mezcla colores'],
      ['Dama blanca está en d2, y una dama negra está en d7.', QUEENS, 'oración de d2 mezcla colores'],
      ['White king on e1 and black king on f7.', 'White king on e1. Black king on f7.', 'oración de e1 mezcla colores'],
    ])('«%s»', (candidate, template, reason) => {
      expect(verifyPhrase(candidate, template)).toEqual({ ok: false, reason });
    });

    it('acepta las mismas frases en oraciones separadas', () => {
      expect(verifyPhrase('El rey blanco está en e1. El rey negro está en f7.', KINGS)).toEqual({ ok: true });
      expect(verifyPhrase('La dama blanca está en d2. La negra, en d7.', QUEENS)).toEqual({ ok: true });
    });
  });

  describe('forma', () => {
    it('rechaza una respuesta vacía', () => {
      expect(verifyPhrase('   ', KNIGHT)).toEqual({ ok: false, reason: 'vacía' });
    });

    it('rechaza una respuesta demasiado larga', () => {
      const long = `${KNIGHT} ${'Es una casilla muy buena para el caballo blanco. '.repeat(6)}`;
      expect(verifyPhrase(long, KNIGHT)).toEqual({ ok: false, reason: 'demasiado larga' });
    });
  });
});
