import { SceneBed } from './runner-songs';
import { JingleId, SfxId } from './runner-sfx';

/**
 * La banda sonora de una cinemática, escrita junto a su animación (en `story/`) con los mismos segundos que el dibujo: así lo que
 * suena coincide con lo que se ve. `RunnerMusicService.playScene` la toca con el reloj de la escena.
 */
export interface SceneCue {
  /** Segundo de la escena en que suena. */
  at: number;
  sfx?: SfxId;
  jingle?: JingleId;
  /** Volumen relativo (1 normal). */
  vol?: number;
  /** Se repite cada `every` segundos hasta `until` (el correteo de unos pasos, los truenos de la espera). */
  every?: number;
  until?: number;
}

export interface SceneSound {
  /** La música de fondo y cuándo cambia (`null` la calla: Antirex manda callar). */
  beds?: readonly { at: number; bed: SceneBed | null; vol?: number }[];
  cues: readonly SceneCue[];
}

/** Lo máximo que se expande una señal que se repite (la espera de elegir dura una hora). */
const MAX_REPEATS = 900;

/** Las señales una a una, ordenadas por tiempo (las que se repiten, desplegadas). Puro. */
export function expandCues(cues: readonly SceneCue[]): SceneCue[] {
  const out: SceneCue[] = [];
  for (const cue of cues) {
    if (cue.every && cue.every > 0 && cue.until !== undefined) {
      for (let i = 0, at = cue.at; at <= cue.until && i < MAX_REPEATS; i++, at = cue.at + i * cue.every) {
        out.push({ at, sfx: cue.sfx, jingle: cue.jingle, vol: cue.vol });
      }
    } else {
      out.push(cue);
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
