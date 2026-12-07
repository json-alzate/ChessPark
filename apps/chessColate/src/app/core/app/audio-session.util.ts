/** La sesión de audio de WebKit (Safari 17+, y Chrome en iPhone, que usa su motor). No viene en los tipos de TypeScript. */
interface WebAudioSession {
  type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
}

/**
 * Pide a iOS que trate el sonido de la página como el de un juego o un reproductor («playback») y no como sonido de fondo.
 *
 * Por defecto, una página que solo suena con WebAudio (el sintetizador del Chess Runner) o con la voz del navegador (topo) queda en
 * «ambient»: el interruptor de silencio del iPhone la calla aunque el volumen esté alto. Con «playback» suena igual que un vídeo.
 * Se llama justo antes de sonar; donde no existe la API (Android, escritorio, iOS antiguo), no hace nada. No toca la sesión si está
 * grabando (el micrófono de topo la pone en «play-and-record»).
 */
export function preferPlaybackAudioSession(): void {
  const session = (globalThis.navigator as (Navigator & { audioSession?: WebAudioSession }) | undefined)?.audioSession;
  if (!session || session.type === 'playback' || session.type === 'play-and-record') return;
  try {
    session.type = 'playback';
  } catch {
    /* el navegador no deja cambiarla: se queda como estaba */
  }
}

/** Devuelve la sesión de audio a «auto» (antes de usar el micrófono, para que iOS la pueda pasar a grabar). */
export function releaseAudioSession(): void {
  const session = (globalThis.navigator as (Navigator & { audioSession?: WebAudioSession }) | undefined)?.audioSession;
  if (!session || session.type !== 'playback') return;
  try {
    session.type = 'auto';
  } catch {
    /* se queda como estaba */
  }
}
