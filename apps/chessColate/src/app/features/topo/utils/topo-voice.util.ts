import { BlindLang } from '../models/topo.model';

/**
 * Elección de la voz de lectura (TTS) de Topo. Funciones puras, sin Angular.
 *
 * Por idioma de la app, entre las voces que ofrezca el dispositivo, se prefieren las **locales** (sin red)
 * y este orden de variantes: español `es-CO`, `es-419`, `es-MX`, `es-US`, luego `es-ES` (y cualquier otra `es-*`);
 * inglés `en-US`, luego `en-GB` (y cualquier otra `en-*`).
 */

/** Lo que usamos de `SpeechSynthesisVoice` (así se puede probar sin navegador). */
export interface TopoVoiceLike {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  default?: boolean;
}

export const TOPO_SPEECH_RATE_MIN = 0.7;
export const TOPO_SPEECH_RATE_MAX = 1.4;

const PREFERRED_LOCALES: Record<BlindLang, string[]> = {
  es: ['es-co', 'es-419', 'es-mx', 'es-us', 'es-es'],
  en: ['en-us', 'en-gb'],
};

/** Normaliza `es_CO`/`es-co` → `es-co`. */
function locale(lang: string): string {
  return lang.replace('_', '-').toLowerCase();
}

/** Puesto de una variante en la lista de preferidas (las que no están, al final). */
function localeRank(lang: string, appLang: BlindLang): number {
  const order = PREFERRED_LOCALES[appLang];
  const index = order.indexOf(locale(lang));
  return index === -1 ? order.length : index;
}

/** Voces del idioma de la app, de la preferida a la menos preferida: primero las locales, luego por variante. */
export function voicesForLang<T extends TopoVoiceLike>(voices: readonly T[], appLang: BlindLang): T[] {
  return voices
    .filter((v) => locale(v.lang).split('-')[0] === appLang)
    .map((voice, index) => ({ voice, index }))
    .sort(
      (a, b) =>
        Number(b.voice.localService) - Number(a.voice.localService) ||
        localeRank(a.voice.lang, appLang) - localeRank(b.voice.lang, appLang) ||
        a.index - b.index
    )
    .map(({ voice }) => voice);
}

/**
 * Voz con la que leer: la que eligió el usuario si existe y es del idioma; si no, la preferida.
 * `null` si el dispositivo no tiene ninguna voz del idioma (la página lo dice y sigue en texto).
 */
export function pickVoice<T extends TopoVoiceLike>(voices: readonly T[], appLang: BlindLang, chosenURI: string | null): T | null {
  const candidates = voicesForLang(voices, appLang);
  if (chosenURI) {
    const chosen = candidates.find((v) => v.voiceURI === chosenURI);
    if (chosen) return chosen;
  }
  return candidates[0] ?? null;
}

/** Velocidad dentro de 0,7–1,4 (1 si no es un número). */
export function clampSpeechRate(rate: unknown): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return 1;
  return Math.min(TOPO_SPEECH_RATE_MAX, Math.max(TOPO_SPEECH_RATE_MIN, Math.round(rate * 10) / 10));
}
