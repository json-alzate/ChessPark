import { preferPlaybackAudioSession } from '@core/app/audio-session.util';

import { RunnerLayer, RunnerSong, RunnerVoice, RunnerWave } from './runner-songs';
import { JINGLES, JingleId, SFX, SfxId, SfxLayer } from './runner-sfx';

/**
 * El sintetizador chiptune del Chess Runner: toca canciones (`RunnerSong`), efectos (`SFX`) y jingles (`JINGLES`) con WebAudio
 * (pulso, triángulo y ruido), sin archivos. No sabe de Angular ni de pantallas: `RunnerMusicService` decide qué suena y cuándo.
 *
 * `RunnerAudio` es el único contexto de audio, con tres canales: `music` (la canción del mapa o de la carrera), `bed` (el fondo
 * de una cinemática) y los efectos. Cada canal de canción es un `SongPlayer`: compila la canción una vez a una línea de tiempo de
 * pasos (`compileSong`, puro) y un planificador con margen la toca en bucle; tiene una mezcla por capas (melodía, bajo, arpegio y
 * batería) para subir o bajar la **intensidad** y un factor de **tempo**.
 */

/** Una nota de la línea de tiempo: en qué paso empieza, cuántos dura y su altura MIDI. */
export interface SongNote {
  step: number;
  length: number;
  midi: number;
}

export type DrumHit = 'k' | 's' | 'h' | 'o' | 't';

/** La canción lista para tocar: las notas de cada voz y los golpes de batería, por paso, y cuántos pasos dura la vuelta. */
export interface CompiledSong {
  steps: number;
  lead: SongNote[][];
  bass: SongNote[][];
  arp: SongNote[][];
  drums: DrumHit[][];
}

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** `C5` → 72, `F#4` → 66, `Bb3` → 58; lo que no es una nota, `null`. */
export function noteToMidi(token: string): number | null {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(token);
  if (!match) return null;
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return 12 * (Number(match[3]) + 1) + NOTE_PC[match[1]] + accidental;
}

interface Chord {
  /** La fundamental en la octava 4 (de C4 a B4). */
  root: number;
  third: number;
  fifth: number;
  seventh: number;
}

/** `Am`, `G7`, `F#dim`, `Bbmaj7`, `Csus4`… → sus intervalos sobre la fundamental. Lo que no se entiende, un Do mayor. */
export function parseChord(name: string): Chord {
  const match = /^([A-G])(#|b)?(.*)$/.exec(name.trim());
  if (!match) return { root: 60, third: 4, fifth: 7, seventh: 10 };
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const root = 60 + ((NOTE_PC[match[1]] + accidental + 12) % 12);
  const quality = match[3];
  if (quality.startsWith('dim')) return { root, third: 3, fifth: 6, seventh: 9 };
  if (quality.startsWith('sus4')) return { root, third: 5, fifth: 7, seventh: 10 };
  if (quality.startsWith('maj7')) return { root, third: 4, fifth: 7, seventh: 11 };
  if (quality.startsWith('m')) return { root, third: 3, fifth: 7, seventh: 10 };
  return { root, third: 4, fifth: 7, seventh: 10 };
}

/** Los símbolos de una cadena de pasos (sin las `|` ni los espacios de sobra). */
function tokens(text: string): string[] {
  return text.split(/\s+/).filter((token) => token && token !== '|');
}

/** Alarga la última nota de una voz (un `-`). */
function hold(last: SongNote | null): void {
  if (last) last.length++;
}

/** El intervalo de un grado del patrón (`R`, `3`, `5`, `7`, `8`) sobre el acorde; lo demás, `null`. */
function degree(chord: Chord, token: string): number | null {
  switch (token) {
    case 'R':
      return 0;
    case '3':
      return chord.third;
    case '5':
      return chord.fifth;
    case '7':
      return chord.seventh;
    case '8':
      return 12;
    default:
      return null;
  }
}

/** El redoble del final de una sección: medio compás de caja y toms. */
const FILL_8: readonly DrumHit[][] = [['k', 's'], ['s'], ['t'], ['s', 'o']];
const FILL_6: readonly DrumHit[][] = [['s'], ['t'], ['s', 'o']];

/** Pasa una canción de texto a su línea de tiempo (puro: no toca el audio). */
export function compileSong(song: RunnerSong): CompiledSong {
  const bar = song.stepsPerBar;
  const sections = song.order.map((index) => song.sections[index]).filter((section) => !!section);
  const steps = sections.reduce((sum, section) => sum + section.chords.length * bar, 0);
  const empty = <T>(): T[][] => Array.from({ length: steps }, () => [] as T[]);
  const compiled: CompiledSong = { steps, lead: empty(), bass: empty(), arp: empty(), drums: empty() };

  const leadShift = 12 * (song.lead.octave ?? 0);
  const bassShift = 12 * (song.bass.octave ?? 0);
  const arpShift = 12 * (song.arp?.octave ?? 0);
  const bassPattern = tokens(song.bass.pattern);
  const arpPattern = song.arp ? tokens(song.arp.pattern) : [];
  const fills = (song.fills ?? true) && song.drumVolume > 0;
  const fill = bar === 6 ? FILL_6 : FILL_8;

  let offset = 0;
  let lastLead: SongNote | null = null;
  let lastBass: SongNote | null = null;
  let lastArp: SongNote | null = null;
  for (const section of sections) {
    const melody = tokens(section.melody);
    const drumPattern = tokens(section.drums ?? song.drums);
    const muted = new Set<RunnerLayer>(section.mute ?? []);
    const length = section.chords.length * bar;
    for (let i = 0; i < length; i++) {
      const step = offset + i;
      // La melodía
      const token = melody[i] ?? '.';
      const midi = noteToMidi(token);
      if (muted.has('lead')) {
        lastLead = null;
      } else if (midi !== null) {
        lastLead = { step, length: 1, midi: midi + leadShift };
        compiled.lead[step].push(lastLead);
      } else if (token === '-') {
        hold(lastLead);
      } else {
        lastLead = null;
      }

      // El acorde de este paso (uno o varios por compás, repartidos a partes iguales)
      const barChords = section.chords[Math.floor(i / bar)].split(/\s+/).filter(Boolean);
      const inBar = i % bar;
      const chord = parseChord(barChords[Math.min(barChords.length - 1, Math.floor((inBar * barChords.length) / bar))] ?? 'C');

      // El bajo y el arpegio repiten su patrón de un compás
      const bassToken = muted.has('bass') ? '.' : (bassPattern[inBar % Math.max(1, bassPattern.length)] ?? '.');
      const bassDegree = degree(chord, bassToken);
      if (bassDegree !== null) {
        lastBass = { step, length: 1, midi: chord.root + bassDegree + bassShift };
        compiled.bass[step].push(lastBass);
      } else if (bassToken === '-') {
        hold(lastBass);
      } else {
        lastBass = null;
      }
      if (arpPattern.length && !muted.has('arp')) {
        const arpToken = arpPattern[inBar % arpPattern.length] ?? '.';
        const arpDegree = degree(chord, arpToken);
        if (arpDegree !== null) {
          lastArp = { step, length: 1, midi: chord.root + arpDegree + arpShift };
          compiled.arp[step].push(lastArp);
        } else if (arpToken === '-') {
          hold(lastArp);
        } else {
          lastArp = null;
        }
      }

      // La batería: el patrón del compás o, en el último medio compás de la sección, el redoble
      if (!muted.has('drums')) {
        const fromEnd = length - i;
        if (fills && fromEnd <= fill.length) {
          compiled.drums[step].push(...fill[fill.length - fromEnd]);
        } else {
          const drumToken = drumPattern[inBar % Math.max(1, drumPattern.length)] ?? '.';
          for (const hit of drumToken) {
            if (hit === 'k' || hit === 's' || hit === 'h' || hit === 'o' || hit === 't') compiled.drums[step].push(hit);
          }
        }
      }
    }
    offset += length;
  }
  return compiled;
}

/** Frecuencia de una nota MIDI. */
function frequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Cuánto se programa por delante y cada cuánto se mira. */
const LOOKAHEAD_S = 0.12;
const TICK_MS = 25;
/**
 * El volumen general (lo demás son proporciones). Con 0,22 el efecto de prueba quedaba unas 40 veces por debajo de los sonidos de
 * las piezas (mp3 con Howler) y en el altavoz del iPhone casi no se oía; el compresor de la salida contiene los picos.
 */
const MASTER = 0.5;

/** Cuánto suena cada capa en cada intensidad (0 = arranque suave, 1 = completa, 2 = el tramo final). */
const INTENSITY_MIX: Readonly<Record<0 | 1 | 2, Readonly<Record<RunnerLayer, number>>>> = {
  0: { lead: 1, bass: 1, arp: 0, drums: 0.45 },
  1: { lead: 1, bass: 1, arp: 1, drums: 1 },
  2: { lead: 1, bass: 1.1, arp: 1.3, drums: 1.15 },
};

/** Lo que el reproductor de canciones necesita del contexto compartido. */
interface AudioKit {
  ctx: AudioContext;
  noise: AudioBuffer;
  wave(osc: OscillatorNode, wave: RunnerWave): void;
}

/** Lo que suena en un canal: la canción, su línea de tiempo, su mezcla y por dónde va. */
interface Playing {
  song: RunnerSong;
  compiled: CompiledSong;
  bus: GainNode;
  layers: Record<RunnerLayer, GainNode>;
  vibrato: GainNode | null;
  lfo: OscillatorNode | null;
  step: number;
  nextTime: number;
  loop: boolean;
}

/** Un canal que toca una canción en bucle (la música o el fondo de una escena). */
export class SongPlayer {
  private playing: Playing | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private tempo = 1;
  private intensity: 0 | 1 | 2 = 1;

  constructor(
    private kit: () => AudioKit | null,
    private out: GainNode
  ) {}

  /** El id de la canción que suena, si suena alguna. */
  get current(): string | null {
    return this.playing?.song.id ?? null;
  }

  /**
   * Toca `song`; si ya sonaba otra, la apaga con un fundido corto. Si es la misma, sigue donde iba (salvo `restart`, que la
   * empieza de nuevo: la carrera arranca siempre desde el principio de su canción).
   */
  play(song: RunnerSong, options: { restart?: boolean; loop?: boolean; fadeIn?: number } = {}): void {
    const kit = this.kit();
    if (!kit) return;
    if (this.playing?.song.id === song.id && !options.restart) return;
    const ctx = kit.ctx;
    this.fadeOut(options.restart ? 0.08 : 0.35);
    const bus = ctx.createGain();
    const fadeIn = options.fadeIn ?? 0.3;
    bus.gain.setValueAtTime(fadeIn > 0 ? 0 : 1, ctx.currentTime);
    if (fadeIn > 0) bus.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
    bus.connect(this.out);
    const layers = {} as Record<RunnerLayer, GainNode>;
    const mix = INTENSITY_MIX[this.intensity];
    for (const layer of ['lead', 'bass', 'arp', 'drums'] as const) {
      layers[layer] = ctx.createGain();
      layers[layer].gain.value = mix[layer];
      layers[layer].connect(bus);
    }
    let lfo: OscillatorNode | null = null;
    let vibrato: GainNode | null = null;
    if (song.lead.vibrato) {
      lfo = ctx.createOscillator();
      lfo.frequency.value = 5.5;
      vibrato = ctx.createGain();
      vibrato.gain.value = song.lead.vibrato * 100;
      lfo.connect(vibrato);
      lfo.start();
    }
    this.playing = {
      song,
      compiled: compileSong(song),
      bus,
      layers,
      vibrato,
      lfo,
      step: 0,
      nextTime: ctx.currentTime + 0.06,
      loop: options.loop ?? true,
    };
    if (!this.timer) {
      this.timer = setInterval(() => this.tick(), TICK_MS);
    }
  }

  /** Apaga la canción con un fundido (`seconds`). */
  stop(seconds = 0.5): void {
    this.fadeOut(seconds);
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Factor de tempo (1 normal; la estrella acelera). Cambia desde el paso siguiente. */
  setTempo(factor: number): void {
    this.tempo = Math.max(0.5, Math.min(2, factor));
  }

  /** La intensidad: qué capas suenan y cuánto (`INTENSITY_MIX`), con una rampa corta. */
  setIntensity(level: 0 | 1 | 2): void {
    this.intensity = level;
    const playing = this.playing;
    const kit = this.kit();
    if (!playing || !kit) return;
    const now = kit.ctx.currentTime;
    for (const layer of ['lead', 'bass', 'arp', 'drums'] as const) {
      const gain = playing.layers[layer].gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(INTENSITY_MIX[level][layer], now + 0.4);
    }
  }

  /** Un bajón momentáneo (un choque): la canción casi calla `seconds` y vuelve. */
  dip(seconds = 0.45): void {
    const playing = this.playing;
    const kit = this.kit();
    if (!playing || !kit) return;
    const gain = playing.bus.gain;
    const now = kit.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0.15, now + 0.04);
    gain.linearRampToValueAtTime(1, now + seconds);
  }

  private fadeOut(seconds: number): void {
    const playing = this.playing;
    const kit = this.kit();
    this.playing = null;
    if (!playing || !kit) return;
    const now = kit.ctx.currentTime;
    playing.bus.gain.cancelScheduledValues(now);
    playing.bus.gain.setValueAtTime(playing.bus.gain.value, now);
    playing.bus.gain.linearRampToValueAtTime(0, now + seconds);
    setTimeout(() => {
      playing.lfo?.stop();
      playing.bus.disconnect();
    }, (seconds + LOOKAHEAD_S + 0.3) * 1000);
  }

  /** Programa los pasos que caen dentro del margen. */
  private tick(): void {
    const kit = this.kit();
    const playing = this.playing;
    if (!kit || !playing || kit.ctx.state !== 'running') return;
    const ctx = kit.ctx;
    // Si el reloj se quedó atrás (la pestaña estuvo congelada), se retoma desde ahora en vez de soltar una ráfaga de notas
    if (playing.nextTime < ctx.currentTime - 0.2) playing.nextTime = ctx.currentTime + 0.05;
    while (playing.nextTime < ctx.currentTime + LOOKAHEAD_S) {
      const stepSeconds = 60 / (playing.song.bpm * this.tempo) / 2;
      const swing = playing.step % 2 === 1 ? playing.song.swing * stepSeconds : 0;
      this.scheduleStep(kit, playing, playing.step, playing.nextTime + swing, stepSeconds);
      playing.nextTime += stepSeconds;
      playing.step++;
      if (playing.step >= playing.compiled.steps) {
        if (!playing.loop) {
          this.stop(0.3);
          return;
        }
        playing.step = 0;
      }
    }
  }

  private scheduleStep(kit: AudioKit, playing: Playing, step: number, time: number, stepSeconds: number): void {
    const { song, compiled, layers } = playing;
    for (const note of compiled.lead[step]) playNote(kit, layers.lead, song.lead, note.midi, time, note.length * stepSeconds, playing.vibrato);
    for (const note of compiled.bass[step]) playNote(kit, layers.bass, song.bass, note.midi, time, note.length * stepSeconds, null);
    if (song.arp) for (const note of compiled.arp[step]) playNote(kit, layers.arp, song.arp, note.midi, time, note.length * stepSeconds, null);
    for (const hit of compiled.drums[step]) playDrum(kit, layers.drums, hit, time, song.drumVolume);
  }
}

/** Una nota de una voz (con su envolvente: ataque corto, el pellizco si lo tiene y una salida suave). */
function playNote(kit: AudioKit, out: AudioNode, voice: RunnerVoice, midi: number, time: number, length: number, vibrato: GainNode | null): void {
  const ctx = kit.ctx;
  const osc = ctx.createOscillator();
  kit.wave(osc, voice.wave);
  osc.frequency.setValueAtTime(frequency(midi), time);
  if (vibrato) vibrato.connect(osc.detune);
  const gain = ctx.createGain();
  // El triángulo y el seno suenan más bajos que el pulso: se compensan
  const peak = voice.volume * (voice.wave === 'triangle' || voice.wave === 'sine' ? 0.9 : 0.35);
  const duration = length * 0.92;
  const pluck = voice.pluck ?? 0;
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.006);
  if (pluck > 0) {
    gain.gain.setTargetAtTime(Math.max(0.0001, peak * (1 - pluck) * 0.6), time + 0.006, 0.04 + (1 - pluck) * 0.25);
  }
  gain.gain.setTargetAtTime(0, time + duration, 0.025);
  osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(time + duration + 0.2);
  osc.onended = () => {
    if (vibrato) {
      try {
        vibrato.disconnect(osc.detune);
      } catch {
        // ya estaba desconectado
      }
    }
    gain.disconnect();
  };
}

/** Un golpe de batería: bombo y tom con un seno que cae; caja y charles con ruido filtrado. */
function playDrum(kit: AudioKit, bus: AudioNode, hit: DrumHit, time: number, volume: number): void {
  const ctx = kit.ctx;
  const out = ctx.createGain();
  out.connect(bus);
  if (hit === 'k' || hit === 't') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const [from, to, length] = hit === 'k' ? [150, 45, 0.16] : [240, 120, 0.18];
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + length * 0.8);
    out.gain.setValueAtTime(volume * (hit === 'k' ? 1 : 0.6), time);
    out.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(out);
    osc.start(time);
    osc.stop(time + length + 0.02);
    osc.onended = () => out.disconnect();
    return;
  }
  const source = ctx.createBufferSource();
  source.buffer = kit.noise;
  const filter = ctx.createBiquadFilter();
  const length = hit === 's' ? 0.13 : hit === 'o' ? 0.2 : 0.04;
  if (hit === 's') {
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
  } else {
    filter.type = 'highpass';
    filter.frequency.value = 7000;
  }
  out.gain.setValueAtTime(volume * (hit === 's' ? 0.55 : 0.18), time);
  out.gain.exponentialRampToValueAtTime(0.0001, time + length);
  source.connect(filter);
  filter.connect(out);
  source.start(time, Math.random() * 0.5);
  source.stop(time + length + 0.02);
  source.onended = () => out.disconnect();
}

/** Una capa de un efecto, que empieza en `time`. */
function playLayer(kit: AudioKit, out: AudioNode, layer: SfxLayer, time: number, volume: number): void {
  const ctx = kit.ctx;
  const start = time + (layer.at ?? 0);
  const end = start + layer.dur;
  const gain = ctx.createGain();
  gain.connect(out);
  const peak = layer.vol * volume;
  if (layer.kind === 'tone') {
    const osc = ctx.createOscillator();
    if (layer.wave === 'sawtooth') osc.type = 'sawtooth';
    else kit.wave(osc, layer.wave);
    osc.frequency.setValueAtTime(layer.from, start);
    if (layer.to) osc.frequency.exponentialRampToValueAtTime(layer.to, end);
    let lfo: OscillatorNode | null = null;
    if (layer.vibrato) {
      lfo = ctx.createOscillator();
      lfo.frequency.value = layer.vibrato[0];
      const depth = ctx.createGain();
      depth.gain.value = layer.vibrato[1];
      lfo.connect(depth);
      depth.connect(osc.detune);
      lfo.start(start);
      lfo.stop(end + 0.05);
    }
    // El pulso y la sierra suenan mucho más fuerte que el triángulo y el seno
    const level = peak * (layer.wave === 'sine' || layer.wave === 'triangle' ? 1 : 0.45);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.005);
    gain.gain.setValueAtTime(level, Math.max(start + 0.005, end - layer.dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    osc.start(start);
    osc.stop(end + 0.05);
    osc.onended = () => gain.disconnect();
    return;
  }
  const source = ctx.createBufferSource();
  source.buffer = kit.noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = layer.filter;
  filter.Q.value = layer.q ?? 0.9;
  filter.frequency.setValueAtTime(layer.from, start);
  if (layer.to) filter.frequency.exponentialRampToValueAtTime(layer.to, end);
  const attack = layer.attack ?? 0.004;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  source.connect(filter);
  filter.connect(gain);
  source.start(start, Math.random() * 0.5);
  source.stop(end + 0.05);
  source.onended = () => gain.disconnect();
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;
}

/** El contexto de audio del Chess Runner y sus canales. */
export class RunnerAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  /** Los dos grupos que regula el jugador: la música (y el fondo de las cinemáticas) y los efectos (también los de las escenas). */
  private musicGroup: GainNode | null = null;
  private sfxGroup: GainNode | null = null;
  /** Los volúmenes pedidos (0–1); se guardan aunque el audio aún no exista y se aplican al crearlo. */
  private volumes = { music: 1, sfx: 1 };
  /** La música baja (en pausa) a esta parte de su volumen. */
  private duck = 1;
  private noise: AudioBuffer | null = null;
  private waves = new Map<RunnerWave, PeriodicWave>();
  private unlockListener: ((event?: Event) => void) | null = null;
  /** Si ya sonó un búfer mudo dentro de un gesto (lo que de verdad desbloquea el audio en iOS). */
  private primed = false;
  private readonly kitFn = (): AudioKit | null => this.kit();

  /** La música (el mapa o la carrera) y el fondo de las cinemáticas; se crean al primer uso. */
  private musicPlayer: SongPlayer | null = null;
  private bedPlayer: SongPlayer | null = null;

  get music(): SongPlayer | null {
    if (!this.musicPlayer && this.context() && this.master) this.musicPlayer = new SongPlayer(this.kitFn, this.channel(1, this.musicGroup));
    return this.musicPlayer;
  }

  get bed(): SongPlayer | null {
    if (!this.bedPlayer && this.context() && this.master) this.bedPlayer = new SongPlayer(this.kitFn, this.channel(0.8, this.musicGroup));
    return this.bedPlayer;
  }

  /** La hora del reloj de audio (segundos); sin audio, 0. */
  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** El estado del contexto de audio (`running`, `suspended`, `interrupted`…), o `none` si aún no existe; para diagnosticar. */
  get state(): string {
    return this.ctx?.state ?? 'none';
  }

  /** Si el audio está corriendo de verdad (con el navegador desbloqueado y la app al frente). */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Un efecto, ahora o en `time` (reloj de audio), por el bus de efectos o por `out` (el de una escena, que se puede cortar). */
  sfx(id: SfxId, time = 0, volume = 1, out: GainNode | null = null): void {
    const kit = this.kit();
    const bus = out ?? this.sfxBus;
    if (!kit || !bus) return;
    const at = Math.max(time, kit.ctx.currentTime);
    for (const layer of SFX[id]) playLayer(kit, bus, layer, at, volume);
  }

  /** Un jingle, ahora o en `time`. Devuelve cuánto dura (segundos). */
  jingle(id: JingleId, time = 0, out: GainNode | null = null): number {
    const kit = this.kit();
    const bus = out ?? this.sfxBus;
    const jingle = JINGLES[id];
    const step = 60 / jingle.bpm / 4;
    let longest = 0;
    for (const voice of jingle.voices) {
      const notes = tokens(voice.notes);
      longest = Math.max(longest, notes.length * step);
      if (!kit || !bus) continue;
      const start = Math.max(time, kit.ctx.currentTime);
      let vibrato: GainNode | null = null;
      if (voice.vibrato) {
        const lfo = kit.ctx.createOscillator();
        lfo.frequency.value = 5;
        vibrato = kit.ctx.createGain();
        vibrato.gain.value = voice.vibrato * 100;
        lfo.connect(vibrato);
        lfo.start(start);
        lfo.stop(start + notes.length * step + 0.3);
      }
      const v: RunnerVoice = { wave: voice.wave, volume: voice.volume, pluck: 0.15 };
      for (let i = 0; i < notes.length; i++) {
        const midi = noteToMidi(notes[i]);
        if (midi === null) continue;
        let length = 1;
        while (notes[i + length] === '-') length++;
        playNote(kit, bus, v, midi, start + i * step, length * step, vibrato);
      }
    }
    return longest;
  }

  /** Un bus aparte (para los efectos de una escena): al cortarlo, calla lo que tenía programado. */
  scratchBus(): GainNode | null {
    if (!this.context() || !this.ctx || !this.master) return null;
    const bus = this.ctx.createGain();
    bus.connect(this.sfxGroup ?? this.master);
    return bus;
  }

  /** Corta un bus de `scratchBus` con un fundido corto. */
  dropBus(bus: GainNode, seconds = 0.2): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0, now + seconds);
    setTimeout(() => bus.disconnect(), (seconds + 0.1) * 1000);
  }

  /** El volumen de la música y el de los efectos (0–1), con un fundido corto para que no chasquee. */
  setVolumes(music: number, sfx: number): void {
    this.volumes = { music: clamp01(music), sfx: clamp01(sfx) };
    this.applyVolumes();
  }

  /** Baja la música (la pausa) a `level` de su volumen; `1`, la deja como estaba. */
  duckMusic(level: number): void {
    this.duck = clamp01(level);
    this.applyVolumes();
  }

  private applyVolumes(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const set = (node: GainNode | null, value: number) => {
      if (!node) return;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      // El oído escucha en logaritmo: el cuadrado hace que la mitad del control suene a la mitad
      node.gain.linearRampToValueAtTime(value * value, now + 0.08);
    };
    set(this.musicGroup, this.volumes.music * this.duck);
    set(this.sfxGroup, this.volumes.sfx);
  }

  /** Congela el audio (la app se va a segundo plano). */
  suspend(): void {
    void this.ctx?.suspend().catch(() => undefined);
  }

  /** Lo reanuda. Si el navegador aún no deja sonar (sin un toque del usuario), espera al primer toque. */
  resume(): void {
    const ctx = this.context();
    if (!ctx) return;
    preferPlaybackAudioSession();
    // Si ya estamos dentro de un toque (un botón que llama aquí), se aprovecha para desbloquear
    if (!this.primed && (globalThis.navigator as Navigator & { userActivation?: { isActive: boolean } })?.userActivation?.isActive) {
      this.primeSilence(ctx);
    }
    if (ctx.state === 'running' && this.primed) return;
    void ctx.resume().catch(() => undefined);
    if (!this.unlockListener && typeof document !== 'undefined') {
      // Safari (iPhone) solo deja arrancar el audio en un gesto que «activa» la página: `touchend`, `click` o una tecla, no
      // `pointerdown`/`touchstart`. Se escucha todo y solo se deja de escuchar cuando el audio ya corre de verdad
      const events = ['pointerdown', 'touchend', 'click', 'keydown'] as const;
      const stop = () => {
        for (const name of events) document.removeEventListener(name, this.unlockListener as (event?: Event) => void, true);
        this.unlockListener = null;
      };
      // En iOS, `resume()` puede dejar el estado en «running» sin que salga sonido: hace falta además arrancar un nodo dentro de un
      // gesto que active la página (lo mismo que hace Howler). Por eso se toca un búfer mudo y no se deja de escuchar hasta un gesto válido
      this.unlockListener = (event?: Event) => {
        const current = this.ctx;
        if (!current) return stop();
        preferPlaybackAudioSession();
        const activating = event?.type !== 'pointerdown';
        if (activating) this.primeSilence(current);
        if (current.state === 'running' && this.primed) return stop();
        current
          .resume()
          .then(() => {
            if (current.state === 'running' && this.primed) stop();
          })
          .catch(() => undefined);
      };
      for (const name of events) document.addEventListener(name, this.unlockListener, true);
    }
  }

  // ------------------------------------------------------------------ interno

  /** Toca una muestra muda (dentro de un gesto): en iOS es lo que deja sonar al contexto de verdad. */
  private primeSilence(ctx: AudioContext): void {
    try {
      const source = ctx.createBufferSource();
      source.buffer = ctx.createBuffer(1, 1, 22050);
      source.connect(ctx.destination);
      source.start(0);
      source.onended = () => source.disconnect();
      this.primed = true;
    } catch {
      /* sin WebAudio utilizable */
    }
  }

  private kit(): AudioKit | null {
    const ctx = this.context();
    if (!ctx || !this.noise) return null;
    return { ctx, noise: this.noise, wave: (osc, wave) => this.setWave(osc, wave) };
  }

  private channel(level: number, to: GainNode | null = null): GainNode {
    const ctx = this.ctx as AudioContext;
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(to ?? (this.master as GainNode));
    return gain;
  }

  /** El contexto de audio, creado la primera vez; sin WebAudio, `null` (y no suena nada). */
  private context(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.noise = noise;
      this.musicGroup = this.channel((this.volumes.music * this.duck) ** 2);
      this.sfxGroup = this.channel(this.volumes.sfx ** 2);
      this.sfxBus = this.channel(1, this.sfxGroup);
      return ctx;
    } catch {
      return null;
    }
  }

  /** Pone la forma de onda: las nativas tal cual y los pulsos estrechos (12,5 % y 25 %, el sonido «8 bits») con su serie de Fourier. */
  private setWave(osc: OscillatorNode, wave: RunnerWave): void {
    if (wave === 'square' || wave === 'triangle' || wave === 'sine') {
      osc.type = wave;
      return;
    }
    let periodic = this.waves.get(wave);
    if (!periodic && this.ctx) {
      const duty = wave === 'pulse12' ? 0.125 : 0.25;
      const harmonics = 48;
      const real = new Float32Array(harmonics);
      const imag = new Float32Array(harmonics);
      for (let n = 1; n < harmonics; n++) {
        real[n] = (2 * Math.sin(Math.PI * n * duty)) / (Math.PI * n);
      }
      periodic = this.ctx.createPeriodicWave(real, imag);
      this.waves.set(wave, periodic);
    }
    if (periodic) osc.setPeriodicWave(periodic);
  }
}
