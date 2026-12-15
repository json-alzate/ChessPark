/**
 * Lo que enseña la pantalla inicial del Chess Runner a partir de la campaña guardada: qué temas tácticos conviene repasar y
 * si ya se cumplió la meta de hoy. Pura (sin Angular ni almacenamiento): solo lee lo que la campaña ya lleva.
 */

import { RunnerCampaign } from './runner-campaign.model';
import { learnedThemes } from './runner-campaign.util';
import { CHAPTERS } from './runner-curriculum';
import { failRate, isWeak } from './runner-theme-elo.util';

export { isWeak };

/** Un tema táctico que conviene repasar: uno que de verdad se falla (`weak`) o uno ya dominado que hace tiempo que no se ve (`mastered`). */
export interface StartReview {
  theme: string;
  kind: 'weak' | 'mastered';
}

/** Ejercicios resueltos de un tema (con ese acierto o más) a partir de los cuales se da por dominado. */
const MASTERED_MIN_SOLVED = 3;
const MASTERED_MIN_ACCURACY = 0.8;
/** Un tema está dominado si su capítulo se cerró con 3 estrellas o si se acierta casi siempre. */
export function isMastered(campaign: RunnerCampaign, theme: string): boolean {
  const chapter = CHAPTERS.findIndex((c) => c.theme === theme);
  if (campaign.round === 0 && chapter >= 0 && (campaign.stars[chapter] ?? 0) >= 3) {
    return true;
  }
  const stat = campaign.mastery[theme];
  const played = stat ? stat.solved + stat.failed : 0;
  return !!stat && stat.solved >= MASTERED_MIN_SOLVED && stat.solved / played >= MASTERED_MIN_ACCURACY;
}

/**
 * Hasta dos temas para repasar, de los ya aprendidos en el nivel en que se va: el que más se falla (solo si de verdad cuesta,
 * ver `isWeak`) y el dominado que hace más tiempo que no se ve (para no olvidarlo). `exclude` deja fuera el tema que ya toca
 * jugar. Vacío al principio, cuando aún no se ha aprendido ninguno.
 */
export function startReviews(campaign: RunnerCampaign, exclude?: string): StartReview[] {
  const reviews: StartReview[] = [];
  // Lo aprendido por capítulos y lo jugado en los puntos del mapa
  const learned = [...new Set([...learnedThemes(campaign), ...Object.keys(campaign.mastery)])].filter((theme) => theme !== exclude);
  // El que más se falla; en un empate, el más antiguo del currículo (el orden se mantiene)
  const weak = learned
    .filter((theme) => isWeak(campaign, theme) && !isMastered(campaign, theme))
    .sort((a, b) => failRate(campaign, b) - failRate(campaign, a))[0];
  if (weak) {
    reviews.push({ theme: weak, kind: 'weak' });
  }
  const mastered = learned
    .filter((theme) => theme !== weak && isMastered(campaign, theme))
    // El que más tiempo lleva sin verse; en un empate, el más antiguo del currículo
    .sort((a, b) => (campaign.mastery[a]?.lastSeen ?? 0) - (campaign.mastery[b]?.lastSeen ?? 0));
  if (mastered.length > 0) {
    reviews.push({ theme: mastered[0], kind: 'mastered' });
  }
  return reviews;
}

/**
 * La meta de hoy, que sale sola de lo que ya se guarda (la campaña solo apunta el último día jugado, no cuántos ejercicios):
 * resolver uno hoy. `done` si ya se resolvió alguno; `keep` si hay racha viva que se mantiene resolviendo uno; `start` si no.
 */
export function todayGoal(campaign: RunnerCampaign, today: string, streak: number): 'done' | 'keep' | 'start' {
  if (campaign.lastDay === today) {
    return 'done';
  }
  return streak > 0 ? 'keep' : 'start';
}
