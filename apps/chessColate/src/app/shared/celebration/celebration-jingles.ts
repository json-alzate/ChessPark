/**
 * Los jingles cortos de las celebraciones, al estilo de los del Chess Runner: notas de onda cuadrada,
 * sintetizadas con WebAudio (no hay archivos de audio). Se describen como datos para poder leerlos y
 * cambiarlos sin tocar el reproductor.
 */

/** Una nota: número MIDI, en qué paso empieza y cuántos pasos dura. */
export interface JingleNote {
  midi: number;
  at: number;
  len: number;
}

export interface CelebrationJingle {
  /** Duración de un paso, en segundos. */
  step: number;
  volume: number;
  notes: readonly JingleNote[];
}

/** Notas seguidas, una por paso. */
function run(midis: number[], from = 0, len = 1): JingleNote[] {
  return midis.map((midi, i) => ({ midi, at: from + i, len }));
}

export type CelebrationSound = 'record' | 'goal' | 'improve';

export const CELEBRATION_JINGLES: Readonly<Record<CelebrationSound, CelebrationJingle>> = {
  /** Récord: una fanfarria corta que sube y se queda arriba. */
  record: {
    step: 0.085,
    volume: 0.09,
    notes: [...run([72, 76, 79], 0), { midi: 84, at: 3, len: 2 }, { midi: 79, at: 5, len: 1 }, { midi: 84, at: 6, len: 5 }, { midi: 88, at: 6, len: 5 }],
  },
  /** Meta cumplida (64/64, set terminado): un arpegio que sube y cierra. */
  goal: {
    step: 0.075,
    volume: 0.08,
    notes: [...run([67, 72, 76, 79], 0), { midi: 84, at: 4, len: 4 }],
  },
  /** Mejora sin récord: dos notas, un «¡bien!». */
  improve: {
    step: 0.09,
    volume: 0.07,
    notes: [
      { midi: 79, at: 0, len: 1 },
      { midi: 84, at: 1, len: 3 },
    ],
  },
};

export const midiToHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
