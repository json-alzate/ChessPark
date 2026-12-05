import { Injectable, signal } from '@angular/core';

import { Capacitor, PluginListenerHandle } from '@capacitor/core';

import { BlindLang } from '../models/topo.model';
import { clampSpeechRate, pickVoice, TopoVoiceLike, voicesForLang } from '../utils/topo-voice.util';

/** Lo mínimo de la API web de voz que usamos (no viene en los tipos de TypeScript). */
interface WebRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type WebRecognitionCtor = new () => WebRecognition;

export type TopoSpeechError = 'unsupported' | 'denied' | 'failed';

/**
 * Voz de Topo, detrás de una interfaz común:
 * - **Entrada (STT):** plugin `@capacitor-community/speech-recognition` en el móvil; API web
 *   (`SpeechRecognition`) en el navegador. **Pulsar para hablar**: solo escucha entre `startListening()` y
 *   `stopListening()`; el micrófono no se abre mientras la IA habla (se corta la voz antes de escuchar).
 * - **Salida (TTS):** `speechSynthesis`, en el idioma de la app. Solo si el usuario activó la voz.
 *
 * El campo de texto siempre está disponible: esto es un atajo, no un requisito.
 */
@Injectable({ providedIn: 'root' })
export class TopoSpeechService {
  readonly listening = signal(false);
  readonly speaking = signal(false);
  /**
   * El navegador no dejó empezar la voz (en iOS, Safari y Chrome solo permiten hablar tras un toque del usuario).
   * Mientras sea `true`, la página ofrece «Toca para escuchar».
   */
  readonly blocked = signal(false);
  private unlocked = false;
  /** La frase que suena ahora (para ignorar los avisos de final de las frases ya canceladas). */
  private current: SpeechSynthesisUtterance | null = null;
  /** Lo que se va entendiendo mientras se habla (resultado parcial). */
  readonly partial = signal('');
  /** Voces de lectura del dispositivo (se rellenan al llegar `voiceschanged`; en Chrome llegan tarde). */
  readonly voices = signal<TopoVoiceLike[]>([]);

  private readonly native = Capacitor.isNativePlatform();
  private webRecognition: WebRecognition | null = null;
  private webTranscript = '';
  private webEnded: (() => void) | null = null;
  private nativeHandle: PluginListenerHandle | null = null;
  private nativeLast = '';

  // ---------------------------------------------------------------- entrada

  /** ¿Hay reconocimiento de voz en este dispositivo/navegador? */
  async canListen(): Promise<boolean> {
    if (this.native) {
      try {
        const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
        return (await SpeechRecognition.available()).available;
      } catch {
        return false;
      }
    }
    return !!this.webCtor();
  }

  /** Empieza a escuchar (al pulsar el botón). Corta la voz de la IA antes: sin eco. */
  async startListening(lang: BlindLang): Promise<TopoSpeechError | null> {
    if (this.listening()) return null;
    this.stopSpeaking();
    this.partial.set('');
    return this.native ? this.startNative(lang) : this.startWeb(lang);
  }

  /** Deja de escuchar (al soltar el botón) y devuelve lo entendido, o `null` si no se oyó nada. */
  async stopListening(): Promise<string | null> {
    if (!this.listening()) return null;
    const text = this.native ? await this.stopNative() : await this.stopWeb();
    this.listening.set(false);
    this.partial.set('');
    const clean = (text ?? '').trim();
    return clean || null;
  }

  private async startNative(lang: BlindLang): Promise<TopoSpeechError | null> {
    try {
      const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
      if (!(await SpeechRecognition.available()).available) return 'unsupported';
      let perm = await SpeechRecognition.checkPermissions();
      if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions();
      if (perm.speechRecognition !== 'granted') return 'denied';

      this.nativeLast = '';
      await this.nativeHandle?.remove();
      this.nativeHandle = await SpeechRecognition.addListener('partialResults', (data) => {
        const best = data.matches?.[0] ?? '';
        this.nativeLast = best;
        this.partial.set(best);
      });
      this.listening.set(true);
      // Con resultados parciales, `start` no espera al final: lo que se oye llega por el listener.
      void SpeechRecognition.start({ language: langCode(lang), maxResults: 3, partialResults: true, popup: false }).then((res) => {
        if (res?.matches?.[0]) this.nativeLast = res.matches[0];
      }).catch(() => undefined);
      return null;
    } catch {
      this.listening.set(false);
      return 'failed';
    }
  }

  private async stopNative(): Promise<string> {
    try {
      const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
      await SpeechRecognition.stop();
      // El último parcial puede llegar justo después de parar.
      await new Promise((resolve) => setTimeout(resolve, 250));
    } catch {
      // Parar algo que ya paró no es un error para el usuario.
    }
    await this.nativeHandle?.remove();
    this.nativeHandle = null;
    return this.nativeLast;
  }

  private startWeb(lang: BlindLang): TopoSpeechError | null {
    const Ctor = this.webCtor();
    if (!Ctor) return 'unsupported';
    try {
      const rec = new Ctor();
      rec.lang = langCode(lang);
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      this.webTranscript = '';
      rec.onresult = (event) => {
        let finalText = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript + ' ';
          else interim += result[0].transcript + ' ';
        }
        this.webTranscript = (finalText + interim).trim();
        this.partial.set(this.webTranscript);
      };
      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') this.listening.set(false);
      };
      rec.onend = () => {
        this.webEnded?.();
        this.webEnded = null;
      };
      rec.start();
      this.webRecognition = rec;
      this.listening.set(true);
      return null;
    } catch {
      return 'failed';
    }
  }

  private stopWeb(): Promise<string> {
    const rec = this.webRecognition;
    if (!rec) return Promise.resolve(this.webTranscript);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(this.webTranscript), 1500);
      this.webEnded = () => {
        clearTimeout(timer);
        resolve(this.webTranscript);
      };
      try {
        rec.stop();
      } catch {
        clearTimeout(timer);
        resolve(this.webTranscript);
      }
      this.webRecognition = null;
    });
  }

  private webCtor(): WebRecognitionCtor | null {
    const w = globalThis as unknown as { SpeechRecognition?: WebRecognitionCtor; webkitSpeechRecognition?: WebRecognitionCtor };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }

  // ---------------------------------------------------------------- salida

  get canSpeak(): boolean {
    return typeof globalThis.speechSynthesis !== 'undefined';
  }

  constructor() {
    if (!this.canSpeak) return;
    const refresh = () => this.voices.set(this.speechVoices());
    refresh();
    speechSynthesis.addEventListener?.('voiceschanged', refresh);
  }

  /** Voces del idioma, de la preferida (locales, es-CO/es-419… o en-US/en-GB) a la menos. */
  voicesFor(lang: BlindLang): TopoVoiceLike[] {
    return voicesForLang(this.voices(), lang);
  }

  private speechVoices(): SpeechSynthesisVoice[] {
    try {
      return speechSynthesis.getVoices();
    } catch {
      return [];
    }
  }

  /**
   * Lee una frase en voz alta. Si se está escuchando no habla (el micrófono manda). Resuelve al terminar.
   * Quien llama decide si la voz está activada: este servicio no la enciende por su cuenta.
   */
  speak(text: string, lang: BlindLang, rate = 1, voiceURI: string | null = null): Promise<void> {
    if (!this.canSpeak || this.listening() || !text) return Promise.resolve();
    this.stopSpeaking();
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickVoice(this.speechVoices(), lang, voiceURI);
      utterance.lang = voice?.lang ?? langCode(lang);
      utterance.rate = clampSpeechRate(rate);
      if (voice) utterance.voice = voice;
      // Al cancelar una frase, el navegador avisa de su final un instante DESPUÉS de que la siguiente haya
      // empezado. Sin esta comprobación, ese aviso viejo apagaba `speaking` con la voz nueva aún sonando
      // (y el botón de parar desaparecía). Cada frase solo puede apagar su propio estado.
      const done = () => {
        if (this.current === utterance) {
          this.current = null;
          this.speaking.set(false);
        }
        resolve();
      };
      let started = false;
      utterance.onstart = () => {
        started = true;
        this.unlocked = true;
        this.blocked.set(false);
      };
      utterance.onend = done;
      utterance.onerror = done;
      this.current = utterance;
      this.speaking.set(true);
      speechSynthesis.speak(utterance);
      // Si en un instante no ha empezado, el navegador la bloqueó (iOS exige un toque previo): se avisa para que
      // la página ofrezca un botón. Si luego empieza (voces de red lentas), `onstart` lo quita.
      setTimeout(() => {
        if (this.current === utterance && !started) this.blocked.set(true);
      }, BLOCKED_AFTER_MS);
    });
  }

  /**
   * Desbloquea la voz. Hay que llamarlo desde un toque del usuario: en iOS (Safari y Chrome, que usa su motor)
   * `speechSynthesis` no suena hasta que una frase haya empezado dentro de un gesto. Habla una frase muda.
   */
  unlock(): void {
    if (!this.canSpeak || this.unlocked) return;
    try {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      silent.onstart = () => {
        this.unlocked = true;
        this.blocked.set(false);
      };
      speechSynthesis.speak(silent);
    } catch {
      /* sin voz en este navegador */
    }
  }

  /** Prueba corta de la voz (desde un toque): sirve para saber si el dispositivo habla. */
  test(lang: BlindLang, rate = 1, voiceURI: string | null = null): Promise<void> {
    this.unlocked = false; // que esta frase cuente como el gesto que desbloquea
    return this.speak(lang === 'en' ? 'Voice test. Can you hear me?' : 'Prueba de voz. ¿Me oyes?', lang, rate, voiceURI);
  }

  stopSpeaking(): void {
    if (!this.canSpeak) return;
    this.current = null;
    speechSynthesis.cancel();
    this.speaking.set(false);
  }

  /** Cierra todo al salir de la página. */
  async dispose(): Promise<void> {
    this.stopSpeaking();
    if (this.listening()) await this.stopListening();
    this.webRecognition?.abort();
    this.webRecognition = null;
  }
}

/** Idioma de respaldo si el dispositivo no lista voces: variantes que iOS y Android siempre traen. */
function langCode(lang: BlindLang): string {
  return lang === 'en' ? 'en-US' : 'es-MX';
}

/** Tiempo tras el que una frase que no ha empezado se da por bloqueada. */
const BLOCKED_AFTER_MS = 1500;
