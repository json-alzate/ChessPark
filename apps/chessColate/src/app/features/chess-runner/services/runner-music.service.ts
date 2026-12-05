import { Injectable, OnDestroy, signal } from '@angular/core';

import { expandCues, SceneCue, SceneSound } from '../audio/runner-scene-sound';
import { JingleId, SfxId } from '../audio/runner-sfx';
import { BOSS_SONG, MAP_SONG, RunnerSong, SCENE_BEDS, SceneBed, zoneSong } from '../audio/runner-songs';
import { RunnerAudio } from '../audio/runner-synth';
import { STAR_SPEEDUP } from '../config/runner.config';

/** Qué música pide la pantalla: la del mapa, la de una zona, la del jefe o nada (el ejercicio, las cinemáticas). */
export type RunnerMusicCue = { kind: 'map' } | { kind: 'zone'; zone: number } | { kind: 'boss' } | { kind: 'none' };

/** Cuánto se adelanta la estrella: la canción corre lo mismo que el suelo (`STAR_SPEEDUP`). */
const STAR_TEMPO = STAR_SPEEDUP;
/** El tramo final de la carrera también aprieta un poco. */
const FINAL_TEMPO = 1.05;

/** Una cinemática sonando: su reloj, sus señales y lo que ya se programó. */
interface PlayingScene {
  owner: object;
  startedAt: number;
  cues: SceneCue[];
  next: number;
  bus: GainNode | null;
  bed: SceneBed | null | undefined;
  beds: SceneSound['beds'];
  timer: ReturnType<typeof setInterval>;
}

/**
 * El sonido del Chess Runner, todo sintetizado (`audio/`): la música, los efectos de la carrera y la banda sonora de las cinemáticas.
 *
 * - **Música** (`cue`): la del mapa en la pantalla inicial, el viaje y la tienda; nada en el ejercicio, la lección, las tarjetas y las
 *   cinemáticas. La de la carrera la arranca `raceStart` cuando el lienzo empieza a correr, siempre desde el principio, y **sigue a
 *   la carrera**: entra suave y gana capas con el avance (`raceProgress`), acelera con la estrella, se encoge en un choque, se corta
 *   al caer y remata con un jingle al llegar (`raceEvent`).
 * - **Cinemáticas** (`playScene`): cada escena trae su `SceneSound` (fondo y efectos por segundo) y se toca con el reloj de la escena;
 *   cambiar de escena o salir la corta.
 *
 * Lo único que guarda es si el jugador apagó el sonido (`localStorage` `chessColate_runner_music`, `'off'`); por defecto suena.
 * Al irse la app a segundo plano se congela y al volver sigue.
 */
@Injectable({ providedIn: 'root' })
export class RunnerMusicService implements OnDestroy {
  private readonly STORAGE_KEY = 'chessColate_runner_music';
  private audio = new RunnerAudio();
  /** La canción que pide la pantalla (`null`, ninguna). */
  private wanted: RunnerSong | null = null;
  /** La carrera en curso: su canción ya arrancó (las pantallas que no son la carrera la paran). */
  private racing = false;
  private star = false;
  private finalStretch = false;
  private lastCoin = 0;
  private scene: PlayingScene | null = null;

  /** Si el sonido está encendido (el botón del altavoz). */
  readonly enabled = signal(this.readEnabled());

  private onVisibility = (): void => {
    if (document.hidden) this.audio.suspend();
    else if (this.enabled()) this.audio.resume();
  };

  constructor() {
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    this.stop();
  }

  // ------------------------------------------------------------------ la música de cada pantalla

  /** La música que pide la pantalla. La misma canción no se corta; `none` la apaga con un fundido. */
  cue(cue: RunnerMusicCue): void {
    this.racing = false;
    this.wanted = cue.kind === 'map' ? MAP_SONG : cue.kind === 'zone' ? zoneSong(cue.zone) : cue.kind === 'boss' ? BOSS_SONG : null;
    this.applyMusic(false);
  }

  /** Apaga todo (al salir del Chess Runner). */
  stop(): void {
    this.wanted = null;
    this.racing = false;
    this.audio.music?.stop(0.3);
    this.stopScene();
  }

  /** Enciende o apaga el sonido y lo recuerda. */
  toggle(): void {
    const next = !this.enabled();
    this.enabled.set(next);
    try {
      localStorage.setItem(this.STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // sin almacenamiento, vale solo para esta sesión
    }
    if (!next) {
      this.audio.music?.stop(0.2);
      this.stopScene();
    } else {
      this.applyMusic(this.racing);
    }
  }

  // ------------------------------------------------------------------ la carrera

  /** Empieza la carrera (el lienzo ya corre): su canción desde el principio, suave, y crece con el avance. */
  raceStart(cue: RunnerMusicCue): void {
    this.wanted = cue.kind === 'zone' ? zoneSong(cue.zone) : cue.kind === 'boss' ? BOSS_SONG : null;
    this.racing = true;
    this.star = false;
    this.finalStretch = false;
    this.applyMusic(true);
  }

  /** Cuánto lleva la carrera (0–1): entra suave, a la cuarta parte suena entera y en el último tramo aprieta. */
  raceProgress(fraction: number): void {
    if (!this.racing) return;
    const music = this.audio.music;
    if (!music) return;
    const level = fraction >= 0.75 ? 2 : fraction >= 0.25 ? 1 : 0;
    this.finalStretch = level === 2;
    if (!this.star) {
      music.setIntensity(level);
      music.setTempo(this.finalStretch ? FINAL_TEMPO : 1);
    }
  }

  /** Lo que pasa en la carrera, con su efecto y lo que le hace a la música. */
  raceEvent(event: 'jump' | 'doubleJump' | 'spring' | 'cookie' | 'perfect' | 'star' | 'starEnd' | 'smash' | 'shield' | 'stumble' | 'fell' | 'knocked' | 'finishing'): void {
    if (!this.enabled()) return;
    const music = this.audio.music;
    switch (event) {
      case 'cookie': {
        // Una fila de galletas son varias seguidas: no suena cada una
        const now = Date.now();
        if (now - this.lastCoin < 70) return;
        this.lastCoin = now;
        this.audio.sfx('coin');
        return;
      }
      case 'star':
        this.audio.sfx('powerUp');
        this.star = true;
        music?.setTempo(STAR_TEMPO);
        music?.setIntensity(2);
        return;
      case 'starEnd':
        this.audio.sfx('starEnd');
        this.star = false;
        music?.setTempo(this.finalStretch ? FINAL_TEMPO : 1);
        return;
      case 'stumble':
        this.audio.sfx('hurt');
        music?.dip();
        return;
      case 'fell':
      case 'knocked':
        // Morir corta la música en seco; la carrera se repite y la canción vuelve a empezar
        this.racing = false;
        music?.stop(0.12);
        this.audio.sfx(event === 'fell' ? 'fall' : 'knocked');
        return;
      case 'finishing':
        // Se acabaron los obstáculos: la canción se despide y suena la llegada
        this.racing = false;
        music?.stop(0.6);
        this.audio.jingle('goal', this.audio.now + 0.15);
        return;
      default:
        this.audio.sfx(event);
    }
  }

  /** Un efecto suelto. */
  sfx(id: SfxId): void {
    if (this.enabled()) this.audio.sfx(id);
  }

  /** Un jingle (una tarjeta, el final de la partida). */
  jingle(id: JingleId): void {
    if (this.enabled()) this.audio.jingle(id);
  }

  // ------------------------------------------------------------------ las cinemáticas

  /**
   * Toca la banda sonora de una escena que empieza **ahora** (la llama la escena al arrancar su animación, `owner` es quien la
   * dibuja). Las señales se programan por adelantado con el reloj de la escena, no con el del audio: si el audio se congeló un rato,
   * lo que ya pasó no suena tarde.
   */
  playScene(owner: object, sound: SceneSound | undefined): void {
    this.stopScene();
    if (!this.enabled() || !sound) return;
    this.audio.resume();
    const scene: PlayingScene = {
      owner,
      startedAt: performance.now(),
      cues: expandCues(sound.cues),
      next: 0,
      bus: this.audio.scratchBus(),
      bed: undefined,
      beds: sound.beds,
      timer: setInterval(() => this.sceneTick(), 60),
    };
    this.scene = scene;
    this.sceneTick();
  }

  /** Corta la banda sonora de la escena (si es de `owner`; sin él, la que sea). */
  stopScene(owner?: object): void {
    const scene = this.scene;
    if (!scene || (owner && scene.owner !== owner)) return;
    clearInterval(scene.timer);
    if (scene.bus) this.audio.dropBus(scene.bus);
    this.audio.bed?.stop(0.4);
    this.scene = null;
  }

  private sceneTick(): void {
    const scene = this.scene;
    if (!scene) return;
    const elapsed = (performance.now() - scene.startedAt) / 1000;

    // El fondo: el último cuyo momento ya llegó
    const beds = scene.beds ?? [];
    let current: { bed: SceneBed | null; vol?: number } | undefined;
    for (const entry of beds) if (entry.at <= elapsed) current = entry;
    if (current && current.bed !== scene.bed) {
      scene.bed = current.bed;
      if (current.bed) this.audio.bed?.play(SCENE_BEDS[current.bed], { restart: true, fadeIn: 0.25 });
      else this.audio.bed?.stop(0.25);
    }

    // Los efectos que caen en los próximos 250 ms, con su hora exacta en el reloj de audio
    if (!this.audio.running) {
      // Sin audio corriendo (el navegador aún no deja sonar), lo que pasa ahora se pierde en vez de sonar tarde
      while (scene.next < scene.cues.length && scene.cues[scene.next].at < elapsed) scene.next++;
      return;
    }
    const now = this.audio.now;
    while (scene.next < scene.cues.length && scene.cues[scene.next].at < elapsed + 0.25) {
      const cue = scene.cues[scene.next++];
      if (cue.at < elapsed - 0.1) continue;
      const at = now + Math.max(0, cue.at - elapsed);
      if (cue.sfx) this.audio.sfx(cue.sfx, at, cue.vol ?? 1, scene.bus);
      if (cue.jingle) this.audio.jingle(cue.jingle, at, scene.bus);
    }
  }

  // ------------------------------------------------------------------ interno

  private applyMusic(restart: boolean): void {
    const music = this.audio.music;
    if (!this.enabled() || !this.wanted) {
      music?.stop(0.4);
      return;
    }
    this.audio.resume();
    if (restart) {
      music?.setTempo(1);
      music?.setIntensity(0);
    } else if (music?.current !== this.wanted.id) {
      music?.setTempo(1);
      music?.setIntensity(1);
    }
    music?.play(this.wanted, { restart, fadeIn: restart ? 0 : 0.4 });
  }

  private readEnabled(): boolean {
    try {
      return localStorage.getItem(this.STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  }
}
