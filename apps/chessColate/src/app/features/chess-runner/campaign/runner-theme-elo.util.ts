/**
 * El ELO propio de cada tema táctico del juego (ver `docs/personajes/NIVELES.md`, «El ELO por tema»). Se calcula como en las rutinas
 * (`ProfileService.calculateEloPuzzlePlan`): la misma fórmula y el mismo K de `EloCalculatorService`, y cada ejercicio mueve su tema
 * y el general. Sin Angular ni almacenamiento: recibe un `RunnerCampaign` y devuelve otro nuevo.
 */

import { EloCalculatorService } from '@chesspark/common-utils';

import { RunnerCampaign } from './runner-campaign.model';
import { MAX_RATING } from './runner-curriculum';

const eloCalculator = new EloCalculatorService();

/** Para decir «te cuesta» hace falta haber jugado el tema unas veces y fallar al menos una de cada tres o cuatro. */
const WEAK_MIN_PLAYED = 2;
const WEAK_MIN_FAIL_RATE = 0.3;
/** Por debajo de esto no baja ningún ELO del juego. */
const MIN_RATING = 100;

/** Qué parte de los ejercicios de un tema se falló (0 si aún no se ha jugado). */
export function failRate(campaign: RunnerCampaign, theme: string): number {
  const stat = campaign.mastery[theme];
  const played = stat ? stat.solved + stat.failed : 0;
  return played > 0 ? stat.failed / played : 0;
}

/** Un tema cuesta si se ha jugado al menos dos veces y se falla el 30 % o más (no basta con que haga tiempo que no se ve). */
export function isWeak(campaign: RunnerCampaign, theme: string): boolean {
  const stat = campaign.mastery[theme];
  const played = stat ? stat.solved + stat.failed : 0;
  return played >= WEAK_MIN_PLAYED && failRate(campaign, theme) >= WEAK_MIN_FAIL_RATE;
}

/**
 * El «ELO de ahora» de un tema, con el que se piden sus ejercicios. La primera vez, el general. Si cuesta, el suyo, para que
 * repasarlo no frustre. Si no cuesta y se quedó atrás (se jugó hace mucho, cuando se sabía menos), se pone al día con el general:
 * superar el ataque doble a 800 y repetirlo a 1600 da ejercicios de 1600.
 */
export function themeRating(campaign: RunnerCampaign, theme: string): number {
  const own = campaign.themeElos[theme];
  if (!own) {
    return campaign.rating;
  }
  return isWeak(campaign, theme) ? own : Math.max(own, campaign.rating);
}

/** Un ELO tras un ejercicio, con la fórmula y el K de las rutinas. */
export function eloAfterPuzzle(elo: number, puzzleRating: number, solved: boolean): number {
  const { newElo } = eloCalculator.calculateElo(elo, puzzleRating, solved ? 1 : 0);
  return Math.min(Math.max(newElo, MIN_RATING), MAX_RATING);
}

/** Apunta un ejercicio al ELO de su tema; sin el ELO del ejercicio, o antes de tener ELO general, no cambia nada. */
export function withThemeElo(campaign: RunnerCampaign, theme: string, solved: boolean, puzzleRating?: number): RunnerCampaign {
  if (puzzleRating === undefined || !Number.isFinite(puzzleRating) || campaign.rating <= 0) {
    return campaign;
  }
  const elo = eloAfterPuzzle(themeRating(campaign, theme), puzzleRating, solved);
  return { ...campaign, themeElos: { ...campaign.themeElos, [theme]: elo } };
}
