import { RunnerCampaign } from '@features/chess-runner/campaign/runner-campaign.model';
import { newCampaign } from '@features/chess-runner/campaign/runner-campaign.util';
import { CHAPTERS } from '@features/chess-runner/campaign/runner-curriculum';
import { isMastered, isWeak, startReviews, todayGoal } from '@features/chess-runner/campaign/runner-start.util';

/** Una campaña en el capítulo 5 (vencidos los cuatro primeros) con estadísticas por tema. */
const enCapitulo5 = (cambios: Partial<RunnerCampaign> = {}): RunnerCampaign => ({
  ...newCampaign(),
  chapter: 4,
  puzzles: 30,
  stars: [3, 2, 1, 2],
  mastery: {
    hangingPiece: { solved: 6, failed: 0, lastSeen: 5 },
    mateIn1: { solved: 5, failed: 1, lastSeen: 12 },
    fork: { solved: 5, failed: 4, lastSeen: 20 },
    pin: { solved: 5, failed: 1, lastSeen: 28 },
  },
  ...cambios,
});

describe('runner-start.util', () => {
  describe('isMastered', () => {
    it('un capítulo cerrado con 3 estrellas está dominado', () => {
      expect(isMastered(enCapitulo5(), 'hangingPiece')).toBe(true);
    });

    it('también lo está un tema que se acierta casi siempre (3 o más resueltos, 80 % o más)', () => {
      expect(isMastered(enCapitulo5(), 'mateIn1')).toBe(true);
      expect(isMastered(enCapitulo5(), 'pin')).toBe(true);
      expect(isMastered(enCapitulo5(), 'fork')).toBe(false);
    });

    it('sin ejercicios jugados no hay nada dominado', () => {
      expect(isMastered(newCampaign(), 'fork')).toBe(false);
    });

    it('en la segunda ronda las estrellas son de la ronda nueva: solo cuenta el acierto', () => {
      const campana = enCapitulo5({ round: 1, chapter: 0, stars: [3], mastery: { hangingPiece: { solved: 1, failed: 0, lastSeen: 1 } } });
      expect(isMastered(campana, 'hangingPiece')).toBe(false);
    });
  });

  describe('isWeak', () => {
    it('cuesta si se falla el 30 % o más de lo jugado', () => {
      expect(isWeak(enCapitulo5(), 'fork')).toBe(true);
      expect(isWeak(enCapitulo5({ mastery: { fork: { solved: 7, failed: 3, lastSeen: 1 } } }), 'fork')).toBe(true);
      expect(isWeak(enCapitulo5({ mastery: { fork: { solved: 8, failed: 2, lastSeen: 1 } } }), 'fork')).toBe(false);
    });

    it('sin datos, o con un solo ejercicio, todavía no se sabe: no cuesta', () => {
      expect(isWeak(enCapitulo5({ mastery: {} }), 'fork')).toBe(false);
      expect(isWeak(enCapitulo5({ mastery: { fork: { solved: 0, failed: 1, lastSeen: 1 } } }), 'fork')).toBe(false);
      expect(isWeak(enCapitulo5({ mastery: { fork: { solved: 0, failed: 2, lastSeen: 1 } } }), 'fork')).toBe(true);
    });
  });

  describe('startReviews', () => {
    it('al principio (ningún tema aprendido) no sugiere nada', () => {
      expect(startReviews(newCampaign())).toEqual([]);
    });

    it('sugiere el tema que más se falla y el dominado que hace más que no se ve', () => {
      expect(startReviews(enCapitulo5(), CHAPTERS[4].theme)).toEqual([
        { theme: 'fork', kind: 'weak' },
        { theme: 'hangingPiece', kind: 'mastered' },
      ]);
    });

    it('un tema que solo hace tiempo que no se ve (o sin datos) no sale como «te cuesta»', () => {
      // Nada se falla, mateIn1 lleva mucho sin verse y fork no tiene datos: el repaso espaciado elegiría uno de ellos
      const campana = enCapitulo5({
        puzzles: 200,
        mastery: { hangingPiece: { solved: 6, failed: 0, lastSeen: 150 }, mateIn1: { solved: 2, failed: 0, lastSeen: 1 }, pin: { solved: 4, failed: 0, lastSeen: 190 } },
      });
      expect(startReviews(campana, CHAPTERS[4].theme).some((r) => r.kind === 'weak')).toBe(false);
    });

    it('de los que cuestan, sugiere el que más se falla aunque se haya visto hace poco', () => {
      const campana = enCapitulo5({
        puzzles: 200,
        mastery: { mateIn1: { solved: 3, failed: 0, lastSeen: 1 }, fork: { solved: 6, failed: 4, lastSeen: 199 }, pin: { solved: 7, failed: 3, lastSeen: 10 } },
      });
      expect(startReviews(campana, CHAPTERS[4].theme)[0]).toEqual({ theme: 'fork', kind: 'weak' });
    });

    it('deja fuera el tema que ya toca jugar', () => {
      const temas = startReviews(enCapitulo5(), 'fork').map((r) => r.theme);
      expect(temas).not.toContain('fork');
      expect(temas.length).toBeLessThanOrEqual(2);
    });

    it('si todo lo aprendido está dominado, solo sugiere uno dominado', () => {
      const campana = enCapitulo5({ stars: [3, 3, 3, 3], mastery: {} });
      const sugeridos = startReviews(campana);
      expect(sugeridos).toHaveLength(1);
      expect(sugeridos[0].kind).toBe('mastered');
    });

    it('nunca sugiere más de dos ni repite tema', () => {
      const sugeridos = startReviews(enCapitulo5({ chapter: 19, stars: Array(19).fill(3) }));
      expect(sugeridos.length).toBeLessThanOrEqual(2);
      expect(new Set(sugeridos.map((r) => r.theme)).size).toBe(sugeridos.length);
    });
  });

  describe('todayGoal', () => {
    it('cumplida si ya se resolvió algo hoy', () => {
      expect(todayGoal({ ...newCampaign(), lastDay: '2026-10-27', days: 3 }, '2026-10-27', 3)).toBe('done');
    });

    it('con la racha viva de ayer, resolver uno hoy la mantiene', () => {
      expect(todayGoal({ ...newCampaign(), lastDay: '2026-10-26', days: 3 }, '2026-10-27', 3)).toBe('keep');
    });

    it('sin racha (o rota), resolver uno hoy la empieza', () => {
      expect(todayGoal({ ...newCampaign(), lastDay: '2026-10-20', days: 3 }, '2026-10-27', 0)).toBe('start');
      expect(todayGoal(newCampaign(), '2026-10-27', 0)).toBe('start');
    });
  });
});
