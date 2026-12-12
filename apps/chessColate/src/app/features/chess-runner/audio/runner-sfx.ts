/**
 * Los efectos y los jingles del Chess Runner, como **datos**: cada efecto es una lista de capas (un tono que se desliza o un ruido
 * filtrado) y cada jingle, unas voces escritas como las canciones (un símbolo por semicorchea). `RunnerAudio` (`runner-synth.ts`)
 * los toca con WebAudio; aquí no hay audio, solo qué suena.
 */

/** Una capa de un efecto: un tono (con su forma de onda) o un ruido filtrado, que empieza `at` segundos después y dura `dur`. */
export type SfxLayer =
  | {
      kind: 'tone';
      wave: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'pulse12' | 'pulse25';
      /** Frecuencia al empezar y al acabar (Hz); sin `to`, fija. */
      from: number;
      to?: number;
      at?: number;
      dur: number;
      vol: number;
      /** Vibrato: velocidad (Hz) y profundidad (cents). */
      vibrato?: readonly [number, number];
    }
  | {
      kind: 'noise';
      filter: 'lowpass' | 'highpass' | 'bandpass';
      /** Frecuencia del filtro al empezar y al acabar (Hz). */
      from: number;
      to?: number;
      q?: number;
      at?: number;
      dur: number;
      vol: number;
      /** Segundos que tarda en subir (un «shhh» entra despacio); por defecto, de golpe. */
      attack?: number;
    };

/** Frecuencia de una nota MIDI. */
export const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

/** Un arpegio: las notas una tras otra cada `step` segundos. */
function arp(notes: readonly number[], step: number, wave: 'pulse12' | 'pulse25' | 'square' | 'triangle', dur: number, vol: number, at = 0): SfxLayer[] {
  return notes.map((midi, i) => ({ kind: 'tone', wave, from: hz(midi), at: at + i * step, dur, vol }));
}

export type SfxId =
  // la carrera
  | 'jump'
  | 'doubleJump'
  | 'spring'
  | 'coin'
  | 'perfect'
  | 'powerUp'
  | 'starEnd'
  | 'smash'
  | 'shield'
  | 'hurt'
  | 'fall'
  | 'knocked'
  /** El menú de pausa se abre: el «bip-bop» de las consolas. */
  | 'pause'
  // las cinemáticas
  | 'whoosh'
  | 'swoop'
  | 'thunder'
  | 'thunderSoft'
  /** Antirex se posa: golpe de hierro, trinquete de engranajes y un silbido de vapor. */
  | 'gears'
  /** Al jefe se le cae una pieza de armadura: un «clang» de lata que vibra y rebota en el suelo. */
  | 'clang'
  | 'shush'
  | 'cageSlam'
  | 'cookiePop'
  | 'sparkle'
  | 'rumble'
  | 'alert'
  | 'question'
  | 'think'
  | 'knock'
  | 'unlock'
  | 'creak'
  | 'hit'
  | 'bigHit'
  | 'poof'
  | 'powerRise'
  | 'starDing1'
  | 'starDing2'
  | 'starDing3'
  | 'starEmpty'
  | 'howl'
  | 'meow'
  | 'scurry'
  | 'pawnHop'
  | 'land'
  | 'shrink'
  | 'skid';

export const SFX: Readonly<Record<SfxId, readonly SfxLayer[]>> = {
  jump: [{ kind: 'tone', wave: 'pulse25', from: 330, to: 700, dur: 0.12, vol: 0.28 }],
  doubleJump: [{ kind: 'tone', wave: 'pulse25', from: 520, to: 1100, dur: 0.12, vol: 0.26 }],
  spring: [
    { kind: 'tone', wave: 'square', from: 180, to: 900, dur: 0.28, vol: 0.22, vibrato: [14, 80] },
    { kind: 'tone', wave: 'triangle', from: 140, to: 620, dur: 0.3, vol: 0.4 },
  ],
  coin: [
    { kind: 'tone', wave: 'pulse25', from: hz(83), dur: 0.05, vol: 0.22 },
    { kind: 'tone', wave: 'pulse25', from: hz(88), at: 0.05, dur: 0.16, vol: 0.22 },
  ],
  perfect: arp([84, 88, 91, 96], 0.04, 'pulse12', 0.1, 0.2),
  powerUp: [...arp([72, 76, 79, 84, 88, 91, 96], 0.045, 'square', 0.09, 0.2), { kind: 'noise', filter: 'highpass', from: 6000, at: 0.3, dur: 0.25, vol: 0.06 }],
  starEnd: arp([84, 79, 76], 0.08, 'pulse25', 0.12, 0.18),
  smash: [
    { kind: 'noise', filter: 'lowpass', from: 2400, to: 300, dur: 0.16, vol: 0.5 },
    { kind: 'tone', wave: 'square', from: 200, to: 60, dur: 0.12, vol: 0.25 },
  ],
  shield: [
    { kind: 'tone', wave: 'triangle', from: 1760, dur: 0.35, vol: 0.4 },
    { kind: 'tone', wave: 'triangle', from: 2637, dur: 0.28, vol: 0.25 },
    { kind: 'noise', filter: 'highpass', from: 5000, dur: 0.05, vol: 0.2 },
  ],
  hurt: [
    { kind: 'tone', wave: 'square', from: 420, to: 110, dur: 0.24, vol: 0.28 },
    { kind: 'noise', filter: 'bandpass', from: 1200, to: 400, dur: 0.1, vol: 0.3 },
  ],
  pause: arp([88, 81, 88, 81], 0.06, 'pulse25', 0.06, 0.18),
  fall: [{ kind: 'tone', wave: 'square', from: 900, to: 100, dur: 0.95, vol: 0.22, vibrato: [9, 40] }],
  knocked: [
    { kind: 'noise', filter: 'lowpass', from: 3000, to: 200, dur: 0.25, vol: 0.6 },
    { kind: 'tone', wave: 'square', from: 160, to: 45, dur: 0.25, vol: 0.3 },
    { kind: 'tone', wave: 'square', from: 900, to: 100, at: 0.2, dur: 0.9, vol: 0.2, vibrato: [9, 40] },
  ],

  whoosh: [{ kind: 'noise', filter: 'bandpass', from: 500, to: 2600, q: 1.2, dur: 0.45, vol: 0.35, attack: 0.15 }],
  swoop: [
    { kind: 'noise', filter: 'bandpass', from: 700, to: 2800, q: 1.4, dur: 1.3, vol: 0.4, attack: 0.5 },
    { kind: 'tone', wave: 'triangle', from: 700, to: 180, dur: 1.3, vol: 0.18 },
  ],
  thunder: [
    { kind: 'noise', filter: 'highpass', from: 2500, dur: 0.12, vol: 0.45 },
    { kind: 'noise', filter: 'lowpass', from: 900, to: 80, dur: 1.8, vol: 0.8 },
  ],
  thunderSoft: [{ kind: 'noise', filter: 'lowpass', from: 500, to: 70, dur: 1.4, vol: 0.45, attack: 0.1 }],
  clang: [
    { kind: 'tone', wave: 'square', from: 1480, to: 1320, dur: 0.22, vol: 0.16, vibrato: [32, 30] },
    { kind: 'tone', wave: 'triangle', from: 2350, dur: 0.3, vol: 0.2 },
    { kind: 'noise', filter: 'bandpass', from: 3200, to: 1800, dur: 0.08, vol: 0.32 },
    { kind: 'tone', wave: 'square', from: 900, to: 760, at: 0.26, dur: 0.07, vol: 0.12 },
    { kind: 'noise', filter: 'bandpass', from: 2600, at: 0.26, dur: 0.05, vol: 0.18 },
    { kind: 'tone', wave: 'square', from: 820, to: 700, at: 0.38, dur: 0.05, vol: 0.08 },
  ],
  gears: [
    { kind: 'tone', wave: 'square', from: 140, to: 60, dur: 0.18, vol: 0.3 },
    { kind: 'tone', wave: 'pulse12', from: 1900, at: 0.12, dur: 0.03, vol: 0.12 },
    { kind: 'tone', wave: 'pulse12', from: 1700, at: 0.2, dur: 0.03, vol: 0.12 },
    { kind: 'tone', wave: 'pulse12', from: 1900, at: 0.28, dur: 0.03, vol: 0.12 },
    { kind: 'tone', wave: 'pulse12', from: 1700, at: 0.36, dur: 0.03, vol: 0.12 },
    { kind: 'noise', filter: 'highpass', from: 5000, at: 0.42, dur: 0.6, vol: 0.28, attack: 0.08 },
  ],
  shush: [{ kind: 'noise', filter: 'bandpass', from: 4200, to: 3600, q: 1.6, dur: 1.0, vol: 0.4, attack: 0.25 }],
  cageSlam: [
    { kind: 'tone', wave: 'square', from: 120, to: 50, dur: 0.22, vol: 0.32 },
    { kind: 'noise', filter: 'bandpass', from: 2500, to: 900, q: 2, dur: 0.25, vol: 0.4 },
    { kind: 'tone', wave: 'square', from: 1400, dur: 0.08, vol: 0.1 },
    { kind: 'tone', wave: 'square', from: 1870, at: 0.03, dur: 0.12, vol: 0.08 },
  ],
  cookiePop: [{ kind: 'tone', wave: 'pulse25', from: 780, to: 1560, dur: 0.08, vol: 0.18 }],
  sparkle: arp([96, 100, 103, 108], 0.05, 'pulse12', 0.12, 0.13),
  rumble: [
    { kind: 'noise', filter: 'lowpass', from: 180, to: 260, dur: 1.0, vol: 0.7, attack: 0.4 },
    { kind: 'tone', wave: 'triangle', from: 55, to: 70, dur: 1.0, vol: 0.5 },
  ],
  alert: [
    { kind: 'tone', wave: 'pulse25', from: hz(88), dur: 0.06, vol: 0.22 },
    { kind: 'tone', wave: 'pulse25', from: hz(93), at: 0.07, dur: 0.12, vol: 0.22 },
  ],
  question: [{ kind: 'tone', wave: 'pulse25', from: hz(72), to: hz(79), dur: 0.28, vol: 0.2 }],
  think: arp([76, 79, 76, 81], 0.12, 'triangle', 0.08, 0.4),
  knock: [
    { kind: 'tone', wave: 'sine', from: 170, to: 90, dur: 0.12, vol: 0.9 },
    { kind: 'noise', filter: 'lowpass', from: 900, dur: 0.05, vol: 0.4 },
  ],
  unlock: [{ kind: 'noise', filter: 'highpass', from: 4000, dur: 0.03, vol: 0.4 }, ...arp([79, 84, 88], 0.06, 'pulse25', 0.1, 0.2, 0.05)],
  creak: [{ kind: 'tone', wave: 'sawtooth', from: 85, to: 150, dur: 0.85, vol: 0.12, vibrato: [13, 60] }],
  hit: [
    { kind: 'noise', filter: 'lowpass', from: 3000, to: 200, dur: 0.25, vol: 0.7 },
    { kind: 'tone', wave: 'square', from: 150, to: 40, dur: 0.25, vol: 0.3 },
  ],
  bigHit: [
    { kind: 'noise', filter: 'highpass', from: 2500, dur: 0.1, vol: 0.5 },
    { kind: 'noise', filter: 'lowpass', from: 3000, to: 100, dur: 0.6, vol: 0.9 },
    { kind: 'tone', wave: 'square', from: 180, to: 35, dur: 0.5, vol: 0.35 },
  ],
  poof: [{ kind: 'noise', filter: 'bandpass', from: 1600, to: 200, q: 0.8, dur: 0.55, vol: 0.5 }],
  powerRise: [{ kind: 'tone', wave: 'triangle', from: 300, to: 1200, dur: 0.6, vol: 0.35, vibrato: [10, 30] }],
  starDing1: [{ kind: 'tone', wave: 'pulse25', from: hz(84), dur: 0.3, vol: 0.24 }, { kind: 'tone', wave: 'pulse12', from: hz(96), dur: 0.2, vol: 0.1 }],
  starDing2: [{ kind: 'tone', wave: 'pulse25', from: hz(88), dur: 0.3, vol: 0.24 }, { kind: 'tone', wave: 'pulse12', from: hz(100), dur: 0.2, vol: 0.1 }],
  starDing3: [{ kind: 'tone', wave: 'pulse25', from: hz(91), dur: 0.4, vol: 0.26 }, { kind: 'tone', wave: 'pulse12', from: hz(103), dur: 0.3, vol: 0.12 }],
  starEmpty: [{ kind: 'tone', wave: 'triangle', from: hz(55), dur: 0.16, vol: 0.4 }],
  howl: [
    { kind: 'tone', wave: 'triangle', from: 480, to: 820, dur: 0.35, vol: 0.5, vibrato: [6, 30] },
    { kind: 'tone', wave: 'triangle', from: 820, to: 560, at: 0.35, dur: 0.45, vol: 0.5, vibrato: [6, 45] },
  ],
  meow: [
    { kind: 'tone', wave: 'triangle', from: 680, to: 1050, dur: 0.14, vol: 0.45 },
    { kind: 'tone', wave: 'triangle', from: 1050, to: 620, at: 0.14, dur: 0.3, vol: 0.45, vibrato: [8, 30] },
  ],
  scurry: [{ kind: 'tone', wave: 'square', from: 260, to: 200, dur: 0.04, vol: 0.08 }],
  pawnHop: [{ kind: 'tone', wave: 'square', from: 520, to: 820, dur: 0.05, vol: 0.09 }],
  land: [{ kind: 'tone', wave: 'sine', from: 130, to: 60, dur: 0.1, vol: 0.6 }],
  shrink: [{ kind: 'tone', wave: 'square', from: 640, to: 70, dur: 1.5, vol: 0.18, vibrato: [11, 70] }],
  skid: [{ kind: 'noise', filter: 'bandpass', from: 2200, to: 1200, q: 1.5, dur: 0.25, vol: 0.25 }],
};

/** Un jingle: unas voces escritas nota a nota (un símbolo por semicorchea, `-` alarga, `.` calla) que suenan una sola vez. */
export interface Jingle {
  bpm: number;
  voices: readonly { wave: 'pulse12' | 'pulse25' | 'square' | 'triangle' | 'sine'; volume: number; vibrato?: number; notes: string }[];
}

export type JingleId = 'goal' | 'levelClear' | 'sad' | 'rescue' | 'heart' | 'bossHit' | 'soft' | 'guardian' | 'happy' | 'gameOver' | 'fanfare';

export const JINGLES: Readonly<Record<JingleId, Jingle>> = {
  /** Se acabaron los obstáculos: ¡llegó! */
  goal: {
    bpm: 150,
    voices: [
      { wave: 'pulse25', volume: 0.6, notes: 'G5 C6 E6 G6 - - E6 - G6 - - - - - - -' },
      { wave: 'triangle', volume: 0.9, notes: 'C4 - - - - - - - G3 - - - C4 - - -' },
    ],
  },
  /** La bandera de un nivel. */
  levelClear: {
    bpm: 150,
    voices: [
      { wave: 'square', volume: 0.42, notes: 'C5 - E5 - G5 - C6 - - - B5 A5 B5 - G5 - | A5 - - - F5 - A5 - C6 - - - - - - -' },
      { wave: 'pulse12', volume: 0.3, notes: 'E4 - G4 - C5 - E5 - - - D5 C5 D5 - B4 - | C5 - - - A4 - C5 - E5 - - - - - - -' },
      { wave: 'triangle', volume: 0.9, notes: 'C3 - - - - - - - G3 - - - - - - - | F3 - - - - - - - C3 - - - - - - -' },
    ],
  },
  /** La gran fanfarria: el panadero libre. */
  fanfare: {
    bpm: 132,
    voices: [
      { wave: 'square', volume: 0.42, notes: 'G4 - C5 - E5 - G5 - - - E5 - G5 - - - | A5 - - - F5 - A5 - C6 - - - - - - - | B5 - - - G5 - D6 - C6 - - - - - - -' },
      { wave: 'triangle', volume: 0.9, notes: 'C3 - - - - - - - C3 - - - - - - - | F3 - - - - - - - F3 - - - - - - - | G3 - - - - - - - C3 - - - - - - -' },
    ],
  },
  /** Algo salió mal (una caída, un examen perdido): «uá, uá, uááá». */
  sad: {
    bpm: 90,
    voices: [
      { wave: 'square', volume: 0.38, vibrato: 0.3, notes: 'G4 - - - F#4 - - - F4 - - - E4 - - - - - - - - - -' },
      { wave: 'triangle', volume: 0.8, notes: 'C4 - - - B3 - - - Bb3 - - - A3 - - - - - - - - - -' },
    ],
  },
  /** Se acabó la partida. */
  gameOver: {
    bpm: 96,
    voices: [
      { wave: 'pulse25', volume: 0.5, vibrato: 0.2, notes: 'C5 - B4 - Bb4 - A4 - - - Ab4 - - - G4 - - - - - - - - -' },
      { wave: 'triangle', volume: 0.8, notes: 'F3 - - - - - - - E3 - - - - - - - C3 - - - - - - - - -' },
    ],
  },
  /** Se abrió una jaula. */
  rescue: {
    bpm: 160,
    voices: [
      { wave: 'pulse25', volume: 0.55, notes: 'C6 E6 G6 C7 - - G6 C7 - - - -' },
      { wave: 'triangle', volume: 0.9, notes: 'C4 - - - G3 - - - C3 - - -' },
    ],
  },
  /** Se recuperó un corazón. */
  heart: { bpm: 180, voices: [{ wave: 'pulse25', volume: 0.5, notes: 'E6 G6 C7 - G6 C7 E7 - - -' }] },
  /** Un golpe al jefe. */
  bossHit: {
    bpm: 160,
    voices: [
      { wave: 'square', volume: 0.4, notes: 'B4 E5 B5 - - - G5 B5 E6 - - - - -' },
      { wave: 'triangle', volume: 0.9, notes: 'E3 - - - - - E3 - - - - - - -' },
    ],
  },
  /** Algo tranquilo: la tarjeta de un poder, una despedida, una casilla del castillo. */
  soft: { bpm: 120, voices: [{ wave: 'triangle', volume: 0.8, notes: 'E5 - G5 - C6 - - - - - -' }, { wave: 'pulse12', volume: 0.2, notes: '. . . . . . E6 - - - -' }] },
  /** El guardián se planta: «tan, tan, taaán». */
  guardian: {
    bpm: 120,
    voices: [
      { wave: 'square', volume: 0.35, vibrato: 0.15, notes: 'G4 - - . G4 - - . Eb4 - - - - - - - - - -' },
      { wave: 'triangle', volume: 1, notes: 'G2 - - . G2 - - . Eb2 - - - - - - - - - -' },
    ],
  },
  /** Una alegría corta (la puerta abierta). */
  happy: { bpm: 170, voices: [{ wave: 'pulse25', volume: 0.5, notes: 'C6 E6 G6 E6 C7 - - -' }] },
};
