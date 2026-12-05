/**
 * La música del Chess Runner: **una canción original por zona del mapa**, una para las batallas con jefe, otra para el mapa y las
 * de fondo de las cinemáticas (`SCENE_BEDS`), en estilo chiptune
 * (pulso, triángulo y ruido, como las consolas de 8 bits). No hay archivos de audio: `RunnerSynth` las toca con WebAudio a partir
 * de estos datos.
 *
 * Cómo se escribe una canción:
 * - El **paso** es una corchea (dos por pulso de `bpm`); `stepsPerBar` es 8 (4/4) o 6 (6/8).
 * - `melody` lleva un símbolo por paso: una nota (`C5`, `F#4`, `Bb5`), `-` alarga la anterior y `.` es silencio. Las `|` son solo
 *   para leer (separan compases) y se ignoran.
 * - `chords` lleva un acorde por compás (`C`, `Am`, `G7`, `F#dim`, `Bbmaj7`…); dos en el mismo compás (`'F G'`) se reparten la mitad.
 * - El bajo y el arpegio repiten su patrón de un compás sobre el acorde que suene: `R` la fundamental, `3` la tercera, `5` la
 *   quinta, `7` la séptima (la del acorde o, si no la tiene, la menor), `8` la octava; `-` alarga y `.` calla.
 * - La batería repite su patrón de un compás: `k` bombo, `s` caja, `h` charles, `o` charles abierto, `t` tom; `.` nada.
 * - `order` es el orden de las secciones; al acabar vuelve a empezar.
 * - Si hay batería, el último medio compás de cada sección lleva un **redoble** que anuncia la siguiente (salvo `fills: false`).
 */

export type RunnerWave = 'pulse12' | 'pulse25' | 'square' | 'triangle' | 'sine';

export interface RunnerVoice {
  wave: RunnerWave;
  /** Volumen relativo de la voz (0–1). */
  volume: number;
  /** Cuánto se apaga cada nota: 0 la sostiene entera, 1 es un pellizco corto (marimba, banjo). */
  pluck?: number;
  /** Vibrato en semitonos (0 = sin vibrato). */
  vibrato?: number;
  /** Octavas que sube o baja respecto de lo escrito (los acordes se escriben en la octava 4: el bajo va con -1). */
  octave?: number;
}

export type RunnerLayer = 'lead' | 'bass' | 'arp' | 'drums';

export interface RunnerSongSection {
  /** Un acorde por compás (o dos separados por espacio). */
  chords: readonly string[];
  /** Un símbolo por paso; tantos compases como acordes. */
  melody: string;
  /** Otro patrón de batería para esta sección (p. ej. a medio tiempo en el puente). */
  drums?: string;
  /** Capas que callan en esta sección (para que la canción respire). */
  mute?: readonly RunnerLayer[];
}

export interface RunnerSong {
  id: string;
  bpm: number;
  /** Cuánto se retrasan los pasos pares para que «columpie» (0 recto, 0.33 tresillo). */
  swing: number;
  stepsPerBar: 6 | 8;
  lead: RunnerVoice;
  bass: RunnerVoice & { pattern: string };
  arp?: RunnerVoice & { pattern: string };
  drums: string;
  /** Volumen de la batería (0–1). */
  drumVolume: number;
  /** Redoble al final de cada sección (por defecto, sí si hay batería). */
  fills?: boolean;
  sections: readonly RunnerSongSection[];
  order: readonly number[];
}

/** Zona 1 · Bosque: brillante y saltarina, en Do mayor; la de «empieza la aventura». */
const BOSQUE: RunnerSong = {
  id: 'bosque',
  bpm: 150,
  swing: 0.08,
  stepsPerBar: 8,
  lead: { wave: 'pulse25', volume: 0.55, pluck: 0.35, vibrato: 0.08 },
  bass: { wave: 'triangle', volume: 0.9, octave: -1, pattern: 'R . 5 . 8 . 5 .' },
  arp: { wave: 'pulse12', volume: 0.14, pluck: 0.8, octave: 0, pattern: '. 3 . 5 . 3 . 5' },
  drums: 'k . h k s . h .',
  drumVolume: 0.5,
  sections: [
    {
      chords: ['C', 'C', 'F', 'C', 'G', 'Am', 'F G', 'C'],
      melody: `
        C5 . E5 G5 - . E5 . | A5 G5 E5 . C5 . D5 . | F5 . A5 . C6 - A5 . | G5 - E5 . C5 - . . |
        D5 . G5 . B5 . G5 . | A5 - G5 E5 C5 . E5 . | F5 E5 D5 . G5 . B4 . | C5 - - . . . G4 . `,
    },
    {
      chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm G', 'C G'],
      drums: 'k . h . s . h .',
      melody: `
        A4 . C5 . E5 . C5 . | F5 - E5 . D5 . C5 . | E5 . G5 . C6 . G5 . | B5 - A5 . G5 - D5 . |
        C5 . E5 A5 - . G5 . | F5 . A5 . F5 . C5 . | D5 F5 A5 . G5 F5 E5 D5 | E5 - C5 . D5 . G4 . `,
    },
  ],
  order: [0, 0, 1, 0],
};

/** Zona 2 · Praderas: brisa de atardecer en 6/8, Sol mayor, como ir en bici cuesta abajo. */
const PRADERAS: RunnerSong = {
  id: 'praderas',
  bpm: 176,
  swing: 0,
  stepsPerBar: 6,
  lead: { wave: 'square', volume: 0.38, pluck: 0.1, vibrato: 0.15 },
  bass: { wave: 'triangle', volume: 0.9, octave: -1, pattern: 'R . 5 8 . 5' },
  arp: { wave: 'pulse12', volume: 0.12, pluck: 0.85, pattern: '. 3 5 . 3 5' },
  drums: 'k . h s . h',
  drumVolume: 0.4,
  sections: [
    {
      chords: ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'],
      melody: `
        B4 - D5 G5 - D5 | E5 - G5 C6 - B5 | A5 - G5 D5 - B4 | A4 - F#5 A5 - F#5 |
        G5 - E5 B4 - E5 | G5 - A5 G5 - E5 | F#5 - A5 D5 - F#5 | G5 - - - . D5 `,
    },
    {
      chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'D7'],
      melody: `
        E5 - F#5 G5 - B5 | C6 - B5 A5 - G5 | B5 - A5 G5 - D5 | F#5 - G5 A5 - - |
        B5 - A5 G5 - E5 | C6 - - G5 - E5 | D5 - E5 F#5 - A5 | D6 - - . . D5 `,
    },
  ],
  order: [0, 0, 1, 0],
};

/** Zona 3 · Selva: marimba y tambores en Re dórico, sincopada y pegajosa. */
const SELVA: RunnerSong = {
  id: 'selva',
  bpm: 132,
  swing: 0.12,
  stepsPerBar: 8,
  lead: { wave: 'triangle', volume: 0.85, pluck: 0.75 },
  bass: { wave: 'triangle', volume: 0.9, octave: -1, pattern: 'R . . R 5 . R .' },
  arp: { wave: 'sine', volume: 0.22, pluck: 0.9, octave: 0, pattern: 'R . 5 . 8 5 . 3' },
  drums: 'k . t h k t s t',
  drumVolume: 0.55,
  sections: [
    {
      chords: ['Dm', 'G', 'Dm', 'G', 'Bb', 'C', 'Dm', 'Dm'],
      melody: `
        D5 . F5 . A5 . F5 G5 | . B5 . G5 D5 . B4 . | D5 . F5 . A5 . C6 A5 | B5 . G5 . D5 E5 F5 . |
        D5 . F5 . Bb5 - A5 . | G5 . E5 . C5 . E5 G5 | A5 . F5 D5 . A4 C5 . | D5 - - . . . . . `,
    },
    {
      chords: ['Dm', 'G', 'Dm', 'G', 'Bb', 'C', 'Dm', 'A7'],
      mute: ['arp'],
      melody: `
        A5 A5 . A5 G5 . F5 . | G5 G5 . G5 F5 . D5 . | A5 A5 . A5 C6 . A5 . | B5 - G5 . . . . . |
        F5 . D5 F5 . Bb5 . A5 | G5 . E5 G5 . C6 . B5 | A5 . F5 . D5 . F5 . | E5 . C#5 . A4 . . . `,
    },
  ],
  order: [0, 1, 0, 1],
};

/** Zona 4 · Cañón: un galope del oeste en La menor, con guitarra de cuerda tirante. */
const CANON: RunnerSong = {
  id: 'canon',
  bpm: 156,
  swing: 0,
  stepsPerBar: 8,
  lead: { wave: 'pulse12', volume: 0.5, pluck: 0.45, vibrato: 0.1 },
  bass: { wave: 'triangle', volume: 0.95, octave: -1, pattern: 'R . R 5 R . R 5' },
  drums: 'k . h k s . h h',
  drumVolume: 0.45,
  sections: [
    {
      chords: ['Am', 'Am', 'G', 'G', 'F', 'E', 'Am', 'E'],
      melody: `
        A4 . . E5 A5 . G5 . | E5 . C5 . D5 E5 . . | G4 . . D5 G5 . F5 . | D5 . B4 . C5 D5 . . |
        C5 . F5 . A5 . G5 F5 | E5 . G#5 . B5 - - . | A5 . E5 . C5 . B4 A4 | B4 - - . E5 . G#4 . `,
    },
    {
      chords: ['F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E7'],
      melody: `
        A5 - - G5 F5 - E5 . | G5 - - F5 E5 - D5 . | E5 - C5 . A4 . C5 E5 | A5 - - . . . . . |
        F5 . A5 . C6 . A5 . | G5 . B5 . D6 . B5 . | G#5 . B5 . E6 - D6 . | B5 - G#5 . E5 . . . `,
    },
  ],
  order: [0, 0, 1, 0],
};

/** Zona 5 · Sabana: cálida y con columpio, Fa mayor, metales al sol. */
const SABANA: RunnerSong = {
  id: 'sabana',
  bpm: 124,
  swing: 0.22,
  stepsPerBar: 8,
  lead: { wave: 'square', volume: 0.36, pluck: 0.25, vibrato: 0.12 },
  bass: { wave: 'triangle', volume: 0.9, octave: -1, pattern: 'R . 5 . R 8 5 .' },
  arp: { wave: 'pulse25', volume: 0.12, pluck: 0.7, pattern: '. . 3 5 . . 3 5' },
  drums: 'k . h . s . h h',
  drumVolume: 0.45,
  sections: [
    {
      chords: ['F', 'Bb', 'F', 'C', 'F', 'Bb', 'C', 'F'],
      melody: `
        F4 . A4 C5 . F5 . . | D5 - C5 . Bb4 . A4 . | C5 . A4 C5 . F5 . A5 | G5 - - . E5 . C5 . |
        F5 . A5 . C6 . A5 . | Bb5 - A5 . G5 . F5 . | E5 . G5 . C6 . Bb5 . | A5 - F5 . . . C5 . `,
    },
    {
      chords: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm C', 'F'],
      melody: `
        D5 . F5 . A5 - . . | Bb5 . A5 . F5 - . . | A5 . C6 . A5 . F5 . | G5 - - - . . . . |
        F5 . D5 . F5 . A5 . | D6 - C6 . Bb5 . A5 . | G5 . Bb5 . E5 . G5 . | F5 - - . . . . . `,
    },
  ],
  order: [0, 1, 0, 1],
};

/** Zona 6 · Pantano: a hurtadillas entre la niebla, Mi menor con cromatismos y un vibrato que se tambalea. */
const PANTANO: RunnerSong = {
  id: 'pantano',
  bpm: 104,
  swing: 0.25,
  stepsPerBar: 8,
  lead: { wave: 'pulse25', volume: 0.45, pluck: 0.3, vibrato: 0.35 },
  bass: { wave: 'triangle', volume: 1, octave: -1, pattern: 'R . . 5 . . R .' },
  arp: { wave: 'sine', volume: 0.18, pluck: 0.85, octave: 0, pattern: '. . 5 . . 3 . .' },
  drums: 'k . . h s . . h',
  drumVolume: 0.4,
  sections: [
    {
      chords: ['Em', 'Em', 'Am', 'Em', 'C', 'B7', 'Em', 'B7'],
      melody: `
        E4 . G4 . B4 . . A#4 | B4 - . . G4 . E4 . | A4 . C5 . E5 . . D#5 | E5 - . . B4 . . . |
        C5 . E5 . G5 . E5 . | D#5 . F#5 . A5 . F#5 . | G5 . E5 . B4 . G4 . | F#4 - - . B4 . . . `,
    },
    {
      chords: ['Am', 'Em', 'Am', 'B7', 'C', 'B7', 'Em', 'B7'],
      drums: 'k . . . s . . .',
      melody: `
        C5 . . C5 B4 . A4 . | B4 . . G4 E4 . . . | C5 . . E5 D5 . C5 . | B4 - - . . . . . |
        E5 . . G5 F#5 . E5 . | D#5 . . F#5 E5 . D#5 . | E5 . G5 . B5 . G5 . | F#5 . D#5 . B4 . . . `,
    },
  ],
  order: [0, 0, 1, 0],
};

/** Zona 7 · Guarida: el castillo del Rey de las Sombras, Do menor y a todo galope, tenso sin dar miedo. */
const GUARIDA: RunnerSong = {
  id: 'guarida',
  bpm: 168,
  swing: 0,
  stepsPerBar: 8,
  lead: { wave: 'pulse25', volume: 0.5, pluck: 0.3, vibrato: 0.12 },
  bass: { wave: 'triangle', volume: 0.95, octave: -1, pattern: 'R 8 R 8 R 8 R 8' },
  arp: { wave: 'pulse12', volume: 0.1, pluck: 0.85, pattern: 'R 3 5 8 R 3 5 8' },
  drums: 'k . h k s . h k',
  drumVolume: 0.5,
  sections: [
    {
      chords: ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'G'],
      melody: `
        C5 . . G5 . Eb5 . C5 | D5 Eb5 D5 C5 . G4 . . | Ab4 . C5 . Eb5 . Ab5 . | G5 . F5 . D5 . Bb4 . |
        C5 . Eb5 . G5 . C6 . | B5 . G5 . Eb5 . D5 . | F5 . Ab5 . C6 . Ab5 . | G5 - - . B4 . D5 . `,
    },
    {
      chords: ['Ab', 'Bb', 'Cm', 'Cm', 'Ab', 'Bb', 'G', 'G7'],
      melody: `
        Eb5 . Eb5 . Eb5 . F5 G5 | F5 . F5 . F5 . G5 Ab5 | G5 . G5 . C6 . G5 . | Eb5 - - . . . . . |
        C6 . Ab5 . Eb5 . Ab5 . | D6 . Bb5 . F5 . Bb5 . | B5 . G5 . D5 . F5 . | G5 . F5 . Eb5 . D5 . `,
    },
  ],
  order: [0, 0, 1, 0],
};

/** Batalla con jefe: urgente y rápida, Mi menor; la misma para todos los jefes. */
const JEFE: RunnerSong = {
  id: 'jefe',
  bpm: 176,
  swing: 0,
  stepsPerBar: 8,
  lead: { wave: 'pulse25', volume: 0.5, pluck: 0.25, vibrato: 0.1 },
  bass: { wave: 'triangle', volume: 1, octave: -1, pattern: 'R R 8 R R R 8 R' },
  arp: { wave: 'pulse12', volume: 0.1, pluck: 0.9, pattern: 'R 5 8 5 R 5 8 5' },
  drums: 'k h s h k k s h',
  drumVolume: 0.55,
  sections: [
    {
      chords: ['Em', 'C', 'D', 'B', 'Em', 'C', 'Am', 'B'],
      melody: `
        E5 . B4 E5 G5 . F#5 E5 | E5 . C5 E5 G5 . F#5 E5 | F#5 . D5 F#5 A5 . G5 F#5 | D#5 . B4 D#5 F#5 . . . |
        B5 . . G5 . . E5 . | C6 . . G5 . . E5 . | A5 . C6 . B5 . A5 . | B5 - - . F#5 . D#5 . `,
    },
  ],
  order: [0],
};

/** El mapa (la pantalla inicial, el viaje y la tienda): tranquila y con ganas de salir, Sol mayor, como una caja de música. */
export const MAP_SONG: RunnerSong = {
  id: 'mapa',
  bpm: 112,
  swing: 0.18,
  stepsPerBar: 8,
  lead: { wave: 'triangle', volume: 0.85, pluck: 0.55 },
  bass: { wave: 'triangle', volume: 0.7, octave: -1, pluck: 0.4, pattern: 'R . . 5 R . . 5' },
  arp: { wave: 'sine', volume: 0.2, pluck: 0.9, pattern: '. 5 . 3 . 5 . 8' },
  drums: '. . h . . . h .',
  drumVolume: 0.25,
  fills: false,
  sections: [
    {
      chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am D', 'G'],
      melody: `
        D5 . G5 . B5 - A5 G5 | E5 - - . G5 . E5 . | C5 . E5 . G5 - E5 C5 | D5 - - - . . . . |
        B4 . D5 . G5 - F#5 G5 | A5 - G5 . E5 . B4 . | C5 . E5 . F#5 . A5 . | G5 - - - . . . . `,
    },
    {
      chords: ['C', 'G', 'Am', 'D', 'C', 'G', 'Am D', 'G'],
      melody: `
        E5 . . E5 G5 . E5 . | D5 . . B4 D5 . G5 . | C5 . . A4 C5 . E5 . | F#5 - - . A5 . F#5 . |
        G5 . E5 . C6 . B5 . | B5 . G5 . D5 . G5 . | A5 . G5 . F#5 . D5 . | G5 - - - . . . . `,
    },
  ],
  order: [0, 1],
};

/** Las músicas de fondo de las cinemáticas (cada escena dice cuál y cuándo cambia, en `story/`). */
export type SceneBed = 'bakery' | 'tension' | 'suspense' | 'chase' | 'dawn' | 'curious';

export const SCENE_BEDS: Readonly<Record<SceneBed, RunnerSong>> = {
  /** La mañana en la panadería: un vals de caja de música, Do mayor. */
  bakery: {
    id: 'escena-panaderia',
    bpm: 150,
    swing: 0,
    stepsPerBar: 6,
    lead: { wave: 'sine', volume: 0.75, pluck: 0.6 },
    bass: { wave: 'triangle', volume: 0.6, octave: -1, pluck: 0.5, pattern: 'R . . 5 . .' },
    arp: { wave: 'triangle', volume: 0.25, pluck: 0.85, pattern: '. 3 5 . 3 5' },
    drums: '. . . . . .',
    drumVolume: 0,
    fills: false,
    sections: [
      {
        chords: ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'],
        melody: `
          E5 - G5 C6 - G5 | A5 - C6 F5 - A5 | G5 - F5 D5 - B4 | C5 - - E5 - - |
          A5 - C6 E5 - A5 | F5 - A5 C6 - A5 | G5 - D5 F5 - B4 | C5 - - - - . `,
      },
    ],
    order: [0],
  },
  /** La tormenta y el búho: un bajo que late y notas largas que suben, Do menor. */
  tension: {
    id: 'escena-tension',
    bpm: 112,
    swing: 0,
    stepsPerBar: 8,
    lead: { wave: 'square', volume: 0.3, vibrato: 0.2 },
    bass: { wave: 'triangle', volume: 0.95, octave: -1, pattern: 'R R R R R R R R' },
    drums: 't . . t . . t .',
    drumVolume: 0.45,
    fills: false,
    sections: [
      {
        chords: ['Cm', 'Cm', 'Ab', 'G', 'Cm', 'Cm', 'Db', 'G'],
        melody: `
          G4 - - - - - - - | Ab4 - - - G4 - - - | C5 - - - - - Bb4 - | B4 - - - - - - - |
          G4 - - - - - - - | Ab4 - - - Bb4 - - - | Db5 - - - C5 - - - | B4 - - - D5 - - - `,
      },
    ],
    order: [0],
  },
  /** La jaula en el aire mientras se elige: un latido y un tictac, Mi menor. */
  suspense: {
    id: 'escena-suspense',
    bpm: 84,
    swing: 0,
    stepsPerBar: 8,
    lead: { wave: 'pulse12', volume: 0.32, vibrato: 0.3 },
    bass: { wave: 'triangle', volume: 0.8, octave: -1, pattern: 'R . . . R . . .' },
    arp: { wave: 'sine', volume: 0.2, pluck: 0.9, pattern: 'R 5 8 5 R 5 8 5' },
    drums: 'k . k . . . . .',
    drumVolume: 0.5,
    fills: false,
    sections: [
      {
        chords: ['Em', 'C', 'Em', 'B'],
        melody: '. . . . B4 - - - | C5 - - - . . . . | . . . . G4 - A4 - | B4 - - - - - - - ',
      },
    ],
    order: [0],
  },
  /** ¡A correr tras el rastro! La Menor y a todo galope. */
  chase: {
    id: 'escena-persecucion',
    bpm: 168,
    swing: 0,
    stepsPerBar: 8,
    lead: { wave: 'pulse25', volume: 0.5, pluck: 0.3 },
    bass: { wave: 'triangle', volume: 0.95, octave: -1, pattern: 'R 8 R 8 R 8 R 8' },
    drums: 'k h s h k k s h',
    drumVolume: 0.5,
    fills: false,
    sections: [
      {
        chords: ['Am', 'F', 'G', 'E'],
        melody: 'A4 . C5 E5 A5 . E5 . | F5 . A5 . C6 . A5 . | G5 . B5 . D6 . B5 . | G#5 - - . E5 . . . ',
      },
    ],
    order: [0],
  },
  /** Amanece y el frasco vuelve: ancha y triunfal, Do mayor. */
  dawn: {
    id: 'escena-amanecer',
    bpm: 96,
    swing: 0,
    stepsPerBar: 8,
    lead: { wave: 'square', volume: 0.36, pluck: 0.1, vibrato: 0.15 },
    bass: { wave: 'triangle', volume: 0.9, octave: -1, pattern: 'R . . . 5 . . .' },
    arp: { wave: 'pulse25', volume: 0.12, pluck: 0.7, pattern: 'R 3 5 8 5 3 R 3' },
    drums: 'k . . . s . . .',
    drumVolume: 0.35,
    fills: false,
    sections: [
      {
        chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F G', 'C'],
        melody: `
          E5 - - - G5 - - - | D5 - - - B4 - - - | C5 - E5 - A5 - - - | F5 - - - - - - - |
          E5 - G5 - C6 - - - | B5 - - - G5 - - - | A5 - F5 - D5 - B4 - | C6 - - - - - - - `,
      },
    ],
    order: [0],
  },
  /** La puerta cerrada: pizzicato curioso, de puntillas, Fa mayor. */
  curious: {
    id: 'escena-curiosa',
    bpm: 120,
    swing: 0.15,
    stepsPerBar: 8,
    lead: { wave: 'triangle', volume: 0.8, pluck: 0.8 },
    bass: { wave: 'triangle', volume: 0.6, octave: -1, pluck: 0.6, pattern: 'R . 5 . R . 5 .' },
    drums: 'h . . h . h . .',
    drumVolume: 0.2,
    fills: false,
    sections: [
      {
        chords: ['F', 'C', 'Dm', 'C'],
        melody: 'F5 . . A5 . . C6 . | E5 . . G5 . . C6 . | D5 . F5 . A5 . F5 . | E5 . . . C5 . . . ',
      },
    ],
    order: [0],
  },
};

/** Las canciones de las zonas, en orden (la zona 1 es la primera). */
export const ZONE_SONGS: readonly RunnerSong[] = [BOSQUE, PRADERAS, SELVA, CANON, SABANA, PANTANO, GUARIDA];

/** La canción de las batallas con jefe. */
export const BOSS_SONG: RunnerSong = JEFE;

/** La canción de una zona del mapa (de la 1 a la 7); fuera de rango, la más cercana. */
export function zoneSong(zone: number): RunnerSong {
  const index = Math.min(ZONE_SONGS.length - 1, Math.max(0, Math.round(zone) - 1));
  return ZONE_SONGS[index];
}
