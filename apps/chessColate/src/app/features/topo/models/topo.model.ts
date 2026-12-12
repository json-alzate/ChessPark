/** Modelos de Topo: ajedrez a ciegas con voz. Tipos puros, sin Angular. */

export type BlindColor = 'w' | 'b';
export type BlindPieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type BlindLang = 'es' | 'en';

/**
 * Una pieza con identidad: `chess.js` solo conoce la posición, no qué pieza es cuál.
 * Seguirla jugada a jugada permite responder «¿dónde estaba el rey blanco?».
 */
export interface TrackedPiece {
  /** Identificador estable: color + tipo original + casilla de origen (p. ej. `wn@g1`). */
  id: string;
  color: BlindColor;
  /** Tipo actual (cambia si corona). */
  type: BlindPieceType;
  /** Casilla actual; `null` si fue capturada. */
  square: string | null;
  /** Casillas que ocupó, de la primera a la última (la última es la actual o donde la capturaron). */
  trail: string[];
  /** Casilla donde la capturaron, si fue capturada. */
  capturedAt?: string;
  /** Ply en que la capturaron. */
  capturedPly?: number;
  /** Si era un peón que coronó: casilla donde coronó. */
  promotedOn?: string;
  /** Ply en que coronó. */
  promotedPly?: number;
  /** Número de jugada (ply) en que se movió por última vez; 0 si no se ha movido. */
  lastMovedPly: number;
}

/** Una jugada ya hecha, con lo necesario para contarla. */
export interface BlindMoveInfo {
  /** Jugada en notación algebraica (SAN), p. ej. `Nf3+`. */
  san: string;
  color: BlindColor;
  /** Tipo de la pieza que se movió (el original; un peón que corona sigue siendo `p`). */
  piece: BlindPieceType;
  from: string;
  to: string;
  /** Pieza capturada, si la hubo. */
  captured?: BlindPieceType;
  /** Tipo en que coronó, si coronó. */
  promotion?: BlindPieceType;
  castle?: 'k' | 'q';
  enPassant: boolean;
  check: boolean;
  checkmate: boolean;
  /** UCI, p. ej. `g1f3` o `e7e8q`. */
  uci: string;
}

/** A qué pieza(s) se refiere una pregunta. Los campos que faltan significan «cualquiera». */
export interface PieceRef {
  color?: BlindColor;
  type?: BlindPieceType;
  /** Casilla de origen o actual, si el usuario la dijo («el caballo de g1»). */
  square?: string;
}

/** Lo que el usuario puede pedirle al oráculo (conjunto cerrado: el modelo no inventa otras). */
export type BlindQuery =
  | { kind: 'whatAt'; square: string }
  | { kind: 'whereIs'; piece: PieceRef; wasBefore: boolean }
  | { kind: 'list'; color?: BlindColor; type?: BlindPieceType }
  | { kind: 'lastMove' }
  | { kind: 'repeat' }
  | { kind: 'move'; text: string }
  | { kind: 'help' }
  /** Pide una pista, la solución, la mejor jugada o que se valore una jugada: se niega sin revelar nada. */
  | { kind: 'noHint' }
  | { kind: 'giveUp' }
  | { kind: 'confirm'; yes: boolean }
  | { kind: 'unknown' };

/** Un hecho ya comprobado por el oráculo. Las frases se construyen SOLO a partir de esto. */
export type BlindFact =
  | { kind: 'position'; pieces: { color: BlindColor; type: BlindPieceType; square: string }[]; lastMove?: BlindMoveInfo; playerColor: BlindColor }
  | { kind: 'whatAt'; square: string; piece: { color: BlindColor; type: BlindPieceType } | null }
  | { kind: 'whereIs'; wasBefore: boolean; ref: PieceRef; matches: BlindWhereMatch[]; notFoundOn?: string }
  | { kind: 'list'; color?: BlindColor; type?: BlindPieceType; pieces: { color: BlindColor; type: BlindPieceType; square: string }[] }
  | { kind: 'lastMove'; move: BlindMoveInfo | null }
  | { kind: 'moveAccepted'; move: BlindMoveInfo; reply?: BlindMoveInfo }
  | { kind: 'moveAsk'; move: BlindMoveInfo }
  | { kind: 'moveIllegal'; text: string }
  | { kind: 'moveAmbiguous'; options: BlindMoveInfo[] }
  | { kind: 'moveWrong'; move: BlindMoveInfo }
  | { kind: 'solved'; move: BlindMoveInfo }
  | { kind: 'failed'; solution: BlindMoveInfo[] }
  | { kind: 'gaveUp'; solution: BlindMoveInfo[] }
  | { kind: 'help' }
  | { kind: 'noHint' }
  | { kind: 'unknown' }
  | { kind: 'nothingToConfirm' }
  | { kind: 'moveCancelled' }
  | { kind: 'finished' };

/** Una frase lista para mostrar (`text`) y para leer en voz alta (`speech`: casillas dichas, «ce cinco»). */
export interface BlindPhrase {
  text: string;
  speech: string;
}

export interface BlindWhereMatch {
  color: BlindColor;
  type: BlindPieceType;
  /** Casilla actual; `null` si ya no está en el tablero. */
  square: string | null;
  /** Casilla donde estaba antes de su última jugada, si se movió. */
  previous?: string;
  /** Casilla de origen en la posición inicial del ejercicio. */
  origin: string;
  /** Dónde fue capturada, si lo fue. */
  capturedAt?: string;
  /** Si se movió en la última jugada hecha. */
  movedLastPly: boolean;
  /** Si la capturaron en la última jugada hecha (antes de ella estaba en `capturedAt`). */
  capturedLastPly: boolean;
  /** Si era un peón que coronó: casilla donde coronó (su tipo actual es el de la pieza nueva). */
  promotedOn?: string;
  /** Si coronó en la última jugada hecha. */
  promotedLastPly?: boolean;
}

/** Estado de la sesión de Topo, que se guarda en el dispositivo. */
export interface TopoProgress {
  /** Ejercicios resueltos en total (marca cuántas piezas se aguantan al principio). */
  solved: number;
  attempts: number;
  /** Aciertos seguidos ahora mismo. */
  currentStreak: number;
  /** Mejor racha de aciertos seguidos. */
  bestStreak: number;
  /** ELO de Topo en el dispositivo (sin sesión no hay perfil donde guardarlo; con sesión manda el del perfil). */
  elo: number;
  /** Últimos ejercicios jugados, para no repetirlos entre sesiones (los más nuevos al final). */
  recentUids: string[];
  /** El usuario activó el modelo local de lenguaje. */
  llmEnabled: boolean;
  /** Voz hablada activada (el texto siempre se muestra). */
  voiceEnabled: boolean;
  /** Pedir confirmación antes de aplicar una jugada dicha por voz. */
  confirmVoiceMoves: boolean;
  /** Voz elegida (`SpeechSynthesisVoice.voiceURI`); `null` = la preferida para el idioma. */
  voiceURI: string | null;
  /** Velocidad de la voz, 0,7–1,4. */
  speechRate: number;
  /** Chat visible (ayuda de desarrollo: el producto final no lleva chat). */
  chatVisible: boolean;
}
