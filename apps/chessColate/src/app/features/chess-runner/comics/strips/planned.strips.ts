/**
 * Las historias de los demás, **por dibujar**: cada tira ya tiene su punto, su título y su guion (`plan` en
 * `CHESS_RUNNER.comics.pages.<id>`), y el laboratorio la enseña así para revisarla antes de dibujarla. Guion completo:
 * `docs/personajes/COMICS.md`.
 */

import { ComicPage } from '../comic-kit';

/** Una tira por dibujar: sin viñetas todavía. */
const draft = (hero: string, n: number, point: string): ComicPage => ({ id: `${hero}${n}`, point, heroes: [hero], panels: [] });

const story = (hero: string, points: readonly string[]): ComicPage[] => points.map((point, i) => draft(hero, i + 1, point));

export const PLANNED_STRIPS: readonly ComicPage[] = [
  ...story('nannukk', ['1:2', '2:3', '3:6', '4:5', '6:4']),
  ...story('kiana', ['1:5', '2:6', '4:6', '5:5', '7:3']),
  ...story('romeo', ['1:6', '2:3', '4:3', '5:5', '6:4']),
  ...story('maryluna', ['1:6', '2:6', '4:2', '5:5', '7:3']),
  ...story('tony', ['1:5', '2:2', '4:5', '6:2', '7:6']),
  ...story('tormenta', ['1:3', '2:5', '3:3', '5:2', '6:5']),
  ...story('zack', ['1:3', '2:5', '4:3', '5:5', '7:6']),
];
