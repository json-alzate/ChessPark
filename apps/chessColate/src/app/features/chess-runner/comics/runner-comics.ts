/**
 * **El cómic de la manada** (idea de Jheison, 2026-12-11): una introducción para todos («El invento» y «La última partida») y, después,
 * **una historia propia de cada personaje** en tiras cortas (dos o tres viñetas) que salen al terminar algunos puntos normales del mapa
 * con ese personaje (nunca en jefes ni campamentos, que ya tienen sus escenas). Guion: `docs/personajes/COMICS.md`. Puro: sin Angular
 * ni almacenamiento.
 */

import { RunnerPack } from '../campaign/runner-campaign.model';
import { cageOf, farewellOf, ROUTE } from '../campaign/runner-pack.util';
import { ComicPage } from './comic-kit';
import { INTRO_PAGES } from './pack-comic';
import { CHOCO_STRIPS } from './strips/choco.strips';
import { LUNA_STRIPS } from './strips/luna.strips';
import { NG_STRIPS } from './strips/ng.strips';
import { PLANNED_STRIPS } from './strips/planned.strips';

export type { ComicPage, ComicPanel, ComicSay, ComicSfx } from './comic-kit';

export interface Comic {
  id: string;
  pages: readonly ComicPage[];
}

/** Todas las páginas: la introducción y las tiras de cada uno (las dibujadas y las que aún son guion). */
export const PACK_COMIC: Comic = { id: 'pack', pages: [...INTRO_PAGES, ...LUNA_STRIPS, ...CHOCO_STRIPS, ...NG_STRIPS, ...PLANNED_STRIPS] };

/**
 * ¿El cómic se ve ya en el juego (el botón para releerlo y la tira al terminar su punto)? De momento no: vive solo en el laboratorio,
 * mientras se revisan las historias. Cuando se encienda, cada personaje verá su tira al terminar el punto donde vive.
 */
export const COMIC_IN_GAME = false as boolean;

/** ¿La tira aún no tiene viñetas? (se enseña su guion). */
export const isDraft = (page: ComicPage): boolean => page.panels.length === 0;

/** El tramo del camino que recorre cada uno: casi todos, del principio al rey; NG, de su jaula a su despedida. */
export function heroSpan(hero: string): { from: number; to: number } {
  const cage = cageOf(hero);
  const farewell = farewellOf(hero);
  return { from: cage ? ROUTE.indexOf(cage) : 0, to: farewell ? ROUTE.indexOf(farewell) : ROUTE.length - 1 };
}

/** El cómic tal como lo vive un personaje: la introducción y sus tiras, en el orden del camino (solo las de su tramo). */
export function heroComic(hero: string, comic: Comic = PACK_COMIC): Comic {
  const { from, to } = heroSpan(hero);
  const at = (page: ComicPage) => (page.point ? ROUTE.indexOf(page.point) : -1);
  const strips = comic.pages
    .filter((page) => page.point && page.heroes?.includes(hero) && at(page) >= from && at(page) <= to)
    .sort((a, b) => at(a) - at(b));
  return { id: `${comic.id}:${hero}`, pages: [...comic.pages.filter((page) => !page.point), ...strips] };
}

/** La tira de un personaje en un punto (su índice en `comic`, el de `heroComic`), o -1. */
export function stripAt(comic: Comic, point: string): number {
  return comic.pages.findIndex((page) => page.point === point);
}

/** ¿Se puede leer? La introducción, siempre; una tira, cuando su personaje ya terminó su punto (tiene medalla o va más allá). */
export function isPageUnlocked(pack: RunnerPack | null, page: ComicPage): boolean {
  if (!page.point) return true;
  const index = ROUTE.indexOf(page.point);
  return (page.heroes ?? []).some((id) => {
    const member = pack?.members[id];
    return !!member && ((member.medals[page.point as string] ?? 0) > 0 || ROUTE.indexOf(member.point) > index);
  });
}

/** Qué páginas se pueden leer (una por página, en orden). */
export function openPages(pack: RunnerPack | null, comic: Comic): boolean[] {
  return comic.pages.map((page) => isPageUnlocked(pack, page) && !isDraft(page));
}

/** La clave con que se recuerda que ya se leyó una página (en `campaign.seen`). */
export function comicSeenKey(page: ComicPage): string {
  return `comic:${page.id}`;
}
