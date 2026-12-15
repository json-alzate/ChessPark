import { BlindLang, BlindMoveInfo, BlindPieceType } from '../models/topo.model';
import { fileLetter, normalizeUtterance, pieceTypesIn, squaresIn } from './blind-intent.util';

/**
 * Jugada dicha o escrita → jugada legal de `chess.js`.
 *
 * Entiende notación en español e inglés (`Cf3`/`Nf3`, `Tg4`/`Rg4`, `Dh5`/`Qh5`, `Ae2`/`Be2`, `exd5`,
 * `e8=D`, `O-O`, `g1f3`) y frases («caballo f tres», «torre toma g4», «alfil come caballo»,
 * «enroque corto», «peón a8 corona dama», «knight takes e5»). Nunca inventa una jugada: solo elige
 * entre las legales. Si caben varias, las devuelve todas para preguntar cuál.
 *
 * `R` es rey en español y torre en inglés: se prueban las dos lecturas y, si las dos son legales,
 * se pregunta.
 *
 * Funciones puras, sin Angular.
 */

export type MoveParseResult =
  /** `guessed`: la pieza no se dijo y no es un peón (p. ej. «e4» con solo un caballo que llega): conviene confirmar. */
  | { kind: 'single'; move: BlindMoveInfo; guessed?: boolean }
  | { kind: 'ambiguous'; options: BlindMoveInfo[] }
  | { kind: 'illegal' };

interface Constraint {
  piece?: BlindPieceType;
  from?: string;
  fromFile?: string;
  fromRank?: string;
  to?: string;
  capture?: boolean;
  captured?: BlindPieceType;
  promotion?: BlindPieceType;
  castle?: 'k' | 'q';
  /** Si es una sola casilla sin pieza, preferir el peón (convención SAN: `e4` es un peón). */
  preferPawn?: boolean;
  /** Lectura de `R` del otro idioma (torre en español, rey en inglés): solo si la del idioma no da jugada. */
  otherLang?: boolean;
}

/** Letras de pieza de la notación: español (R D T A C) e inglés (K Q R B N). */
const PIECE_LETTERS: Record<string, BlindPieceType[]> = {
  K: ['k'],
  Q: ['q'],
  R: ['k', 'r'], // rey (es) o torre (en)
  B: ['b'],
  N: ['n'],
  D: ['q'],
  T: ['r'],
  A: ['b'],
  C: ['n'],
  P: ['p'],
};

const PROMOTION_LETTERS: Record<string, BlindPieceType> = { Q: 'q', D: 'q', R: 'r', T: 'r', B: 'b', A: 'b', N: 'n', C: 'n' };

const PROMOTION_WORDS: Record<string, BlindPieceType> = {
  dama: 'q', reina: 'q', queen: 'q', torre: 'r', rook: 'r', alfil: 'b', bishop: 'b', caballo: 'n', knight: 'n',
};

export function parseSpokenMove(raw: string, legal: BlindMoveInfo[], lang: BlindLang = 'es'): MoveParseResult {
  // 1. Notación escrita: la frase entera sin espacios («Cf3», «N f3», «e2 e4») o, en una frase más
  //    larga, las palabras con pinta de notación («juego Cf3»). Una casilla suelta dentro de una frase
  //    no cuenta como jugada de peón: en «caballo f3» la pieza la dicen las palabras.
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  // «a e7»: la «a» suelta en minúscula es la preposición, no el alfil (`Ae7` sí lo es).
  const candidates = tokens.length > 1 && tokens[0] === 'a' ? [] : [tokens.join('')];
  if (tokens.length > 1) candidates.push(...tokens.filter((t) => !/^[a-h][1-8][!?+#]*$/i.test(t)));
  const notation = candidates
    .filter((token, i, all) => token && all.indexOf(token) === i)
    .flatMap((token) => notationConstraints(token, lang));
  // `R` en la lectura del idioma de la app (rey en español, torre en inglés) manda; la otra solo si esa no da nada.
  const primary = union(notation.filter((c) => !c.otherLang).map((c) => apply(c, legal)));
  if (primary.length) return result(primary);
  const byNotation = union(notation.map((c) => apply(c, legal)));
  if (byNotation.length) return result(byNotation);

  // 2. Frase con palabras.
  const words = wordConstraint(raw);
  if (words) {
    const byWords = apply(words, legal);
    if (byWords.length) {
      const res = result(byWords);
      if (res.kind === 'single' && words.preferPawn && res.move.piece !== 'p') return { ...res, guessed: true };
      if (res.kind === 'single' && !words.to && !words.castle) return { ...res, guessed: true };
      return res;
    }
    // Un «toma» mal oído no debe tumbar la jugada: se prueba sin él.
    if (words.capture && !words.captured) {
      const lenient = apply({ ...words, capture: undefined }, legal);
      if (lenient.length) return result(lenient);
    }
  }
  return { kind: 'illegal' };
}

function result(moves: BlindMoveInfo[]): MoveParseResult {
  return moves.length === 1 ? { kind: 'single', move: moves[0] } : { kind: 'ambiguous', options: moves };
}

// ------------------------------------------------------------------ notación

function notationConstraints(token: string, lang: BlindLang): Constraint[] {
  const t = token.replace(/[!?]+$/, '');

  const castle = /^(?:o-o-o|0-0-0|ooo|000)[+#]?$/i.test(t) ? 'q' : /^(?:o-o|0-0|oo|00)[+#]?$/i.test(t) ? 'k' : null;
  if (castle) return [{ castle }];

  const uci = /^([a-h][1-8])-?([a-h][1-8])=?([qrbnQRBNDTAC])?$/.exec(t);
  if (uci) {
    const promotion = uci[3] ? PROMOTION_LETTERS[uci[3].toUpperCase()] : undefined;
    return [{ from: uci[1].toLowerCase(), to: uci[2].toLowerCase(), promotion }];
  }

  const san = /^([KQRBNDTACP])?([a-h])?([1-8])?([x:])?([a-h][1-8])(?:=?([QRBNDTAC]))?[+#]?$/.exec(t);
  const out: Constraint[] = [];
  if (san) {
    const [, letter, fromFile, fromRank, capture, to, promo] = san;
    const pieces = letter ? orderByLang(PIECE_LETTERS[letter], letter, lang) : (['p'] as BlindPieceType[]);
    for (const piece of pieces) {
      out.push({
        piece,
        otherLang: letter === 'R' && piece !== (lang === 'en' ? 'r' : 'k') ? true : undefined,
        fromFile,
        fromRank,
        to,
        capture: capture ? true : undefined,
        promotion: promo ? PROMOTION_LETTERS[promo] : undefined,
      });
    }
  }

  // En minúsculas (teclado del móvil): «cf3», «nxe5», «txg4». La primera letra puede ser pieza o columna
  // (la lectura como peón ya la dio la regex de arriba si encajaba; las repetidas se funden en `union`).
  const lower = /^([kqrbndtac])([a-h])?([1-8])?([x:])?([a-h][1-8])(?:=?([qrbndtac]))?[+#]?$/.exec(t);
  if (lower) {
    const [, letter, fromFile, fromRank, capture, to, promo] = lower;
    for (const piece of PIECE_LETTERS[letter.toUpperCase()] ?? []) {
      const otherLang = letter === 'r' && piece !== (lang === 'en' ? 'r' : 'k') ? true : undefined;
      out.push({ piece, otherLang, fromFile, fromRank, to, capture: capture ? true : undefined, promotion: promo ? PROMOTION_LETTERS[promo.toUpperCase()] : undefined });
    }
    // «bxc4», «exd5», «dc4»: peón de esa columna.
    if (/[a-h]/.test(letter) && !fromFile && !fromRank) {
      out.push({ piece: 'p', fromFile: letter, to, capture: capture ? true : undefined, promotion: promo ? PROMOTION_LETTERS[promo.toUpperCase()] : undefined });
    }
  }
  return out;
}

/** `R` se lee primero como rey en español y como torre en inglés (se prueban ambas igualmente). */
function orderByLang(pieces: BlindPieceType[], letter: string, lang: BlindLang): BlindPieceType[] {
  if (letter !== 'R') return pieces;
  return lang === 'en' ? ['r', 'k'] : ['k', 'r'];
}

// ------------------------------------------------------------------ palabras

function wordConstraint(raw: string): Constraint | null {
  let text = normalizeUtterance(raw);
  if (!text) return null;

  if (/\b(enroque|enroco|enroca|enrocar|enroque|castle|castles|castling)\b|\bo-o/.test(text)) {
    if (/\b(largo|queenside|queen side|long)\b/.test(text)) return { castle: 'q' };
    if (/\b(corto|kingside|king side|short)\b/.test(text)) return { castle: 'k' };
    return null;
  }

  // Coronación: se quita de la frase antes de buscar la pieza que mueve («peón a8 corona dama»).
  let promotion: BlindPieceType | undefined;
  const promo = /\b(corona|coronar|corono|corone|promociona|promocionar|promociono|promote|promotes|promoting|and)\s+(?:a\s+|en\s+|to\s+|to\s+a\s+|a\s+una?\s+|an?\s+)?(dama|reina|torre|alfil|caballo|queen|rook|bishop|knight)\b/.exec(text);
  if (promo) {
    promotion = PROMOTION_WORDS[promo[2]];
    text = text.replace(promo[0], ' ');
  }

  // «e8 queen», «peón e8 dama», «b1 caballo»: casilla de coronación seguida de la pieza.
  const promoSquare = /^(?:(?:el |the )?(?:peon|pawn) (?:a |to )?)?([a-h][18])(?: =)? (dama|reina|queen|torre|rook|alfil|bishop|caballo|knight)$/.exec(text);
  if (promoSquare) return { piece: 'p', to: promoSquare[1], promotion: PROMOTION_WORDS[promoSquare[2]] };

  // «g por f6», «gee takes eff six», «ge toma f6»: columna del peón dicha y captura.
  const fileCapture = /^(?:(?:el |the )?(?:peon |pawn ))?(\w+) (?:por|toma|come|captura|takes|x|captures) (?:en |on )?([a-h][1-8])$/.exec(text);
  const capFile = fileCapture ? fileLetter(fileCapture[1]) : undefined;
  if (fileCapture && capFile) return { piece: 'p', fromFile: capFile, to: fileCapture[2], capture: true, promotion };

  const squares = squaresIn(text);
  let types = pieceTypesIn(text);
  const capture = /\b(toma|tomo|tomar|captura|capturo|capturar|come|como|comer|por|takes|take|captures|capture|grab|grabs|agarro|x)\b/.test(text);
  // «grab that pawn with my king», «como el peón con el rey»: la pieza tras «con/with» es la que mueve.
  const withPiece = /\b(?:con|with) (?:el |la |mi |my |the |su |your )?(rey|dama|reina|torre|alfil|caballo|peon|king|queen|rook|bishop|knight|pawn)\b/.exec(text);
  if (withPiece && types.length >= 2) {
    const mover = pieceTypesIn(withPiece[1])[0];
    const i = types.indexOf(mover, types[0] === mover ? 1 : 0);
    if (i >= 0) types = [mover, ...types.filter((_, j) => j !== i)];
  }

  const c: Constraint = { promotion };
  if (types.length) c.piece = types[0];
  const pawnFile = /\bpeon(?:es)? de (?:la )?(?:columna )?([a-h])\b(?![1-8])|\b([a-h]) pawn\b|\bpawn (?:on|from) the ([a-h])(?: file)?\b(?![1-8])|\bthe ([a-h]) (?:one|file)\b|\bel de (?:la )?([a-h])\b(?![1-8])/.exec(text);
  if (pawnFile && types[0] === 'p') c.fromFile = pawnFile[1] ?? pawnFile[2] ?? pawnFile[3] ?? pawnFile[4] ?? pawnFile[5];
  if (capture) {
    c.capture = true;
    if (types.length >= 2) c.captured = types[1];
  } else if (types.length >= 2 && types[0] === 'p' && !promotion && ['q', 'r', 'b', 'n'].includes(types[1])) {
    // «peón e8 dama»: coronación sin verbo.
    c.promotion = types[1];
  }

  if (squares.length >= 2) {
    c.from = squares[0];
    c.to = squares[squares.length - 1];
  } else if (squares.length === 1) {
    c.to = squares[0];
    if (!c.piece) c.preferPawn = true;
  } else if (!c.captured && !(capture && c.piece)) {
    // «torre toma» / «rook takes» sin casilla: vale si solo hay una captura (se confirma) o se pregunta cuál.
    return null;
  }
  return c;
}

// ------------------------------------------------------------------ filtro

function apply(c: Constraint, legal: BlindMoveInfo[]): BlindMoveInfo[] {
  let moves = legal.filter((m) => {
    if (c.castle) return m.castle === c.castle;
    if (c.piece && m.piece !== c.piece) return false;
    if (c.from && m.from !== c.from) return false;
    if (c.to && m.to !== c.to) return false;
    if (c.fromFile && m.from[0] !== c.fromFile) return false;
    if (c.fromRank && m.from[1] !== c.fromRank) return false;
    if (c.capture && !m.captured) return false;
    if (c.captured && m.captured !== c.captured) return false;
    if (c.promotion && m.promotion !== c.promotion) return false;
    return true;
  });
  if (c.preferPawn && moves.some((m) => m.piece === 'p')) moves = moves.filter((m) => m.piece === 'p');
  // Sin coronación dicha, se corona a dama (lo normal); las otras solo si se piden.
  if (!c.promotion) moves = moves.filter((m) => !m.promotion || m.promotion === 'q');
  return moves;
}

function union(groups: BlindMoveInfo[][]): BlindMoveInfo[] {
  const seen = new Map<string, BlindMoveInfo>();
  groups.flat().forEach((m) => seen.set(m.uci, m));
  return [...seen.values()];
}
