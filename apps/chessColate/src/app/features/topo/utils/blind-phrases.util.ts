import {
  BlindColor,
  BlindFact,
  BlindLang,
  BlindMoveInfo,
  BlindPhrase,
  BlindPieceType,
  BlindWhereMatch,
  PieceRef,
} from '../models/topo.model';
import { comparePieces } from './blind-position.util';

/**
 * Hechos del oráculo → frases en español o inglés (plantillas deterministas, siempre correctas).
 *
 * Cada frase sale en dos versiones: `text` para la pantalla («c5») y `speech` para la voz, con la
 * casilla dicha («ce cinco» / «see five»), porque los motores de voz leen mal «c5».
 * El modelo local, si está activo, solo reescribe algunas de estas frases y pasa por el verificador.
 *
 * Funciones puras, sin Angular.
 */

type Gender = 'm' | 'f';

const ES_NAMES: Record<BlindPieceType, { one: string; many: string; gender: Gender }> = {
  k: { one: 'rey', many: 'reyes', gender: 'm' },
  q: { one: 'dama', many: 'damas', gender: 'f' },
  r: { one: 'torre', many: 'torres', gender: 'f' },
  b: { one: 'alfil', many: 'alfiles', gender: 'm' },
  n: { one: 'caballo', many: 'caballos', gender: 'm' },
  p: { one: 'peón', many: 'peones', gender: 'm' },
};

const EN_NAMES: Record<BlindPieceType, { one: string; many: string }> = {
  k: { one: 'king', many: 'kings' },
  q: { one: 'queen', many: 'queens' },
  r: { one: 'rook', many: 'rooks' },
  b: { one: 'bishop', many: 'bishops' },
  n: { one: 'knight', many: 'knights' },
  p: { one: 'pawn', many: 'pawns' },
};

const TYPE_ORDER: BlindPieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

// ------------------------------------------------------------------ piezas

/** «rey blanco», «torres negras», «white king», «black rooks». */
export function pieceName(type: BlindPieceType, color: BlindColor | undefined, lang: BlindLang, plural = false): string {
  if (lang === 'en') {
    const name = plural ? EN_NAMES[type].many : EN_NAMES[type].one;
    return color ? `${color === 'w' ? 'white' : 'black'} ${name}` : name;
  }
  const n = ES_NAMES[type];
  const name = plural ? n.many : n.one;
  if (!color) return name;
  return `${name} ${colorAdjective(color, n.gender, plural)}`;
}

/** Con artículo: «el rey blanco», «la dama negra», «the white king». */
export function pieceWithArticle(type: BlindPieceType, color: BlindColor | undefined, lang: BlindLang): string {
  if (lang === 'en') return `the ${pieceName(type, color, lang)}`;
  return `${ES_NAMES[type].gender === 'f' ? 'la' : 'el'} ${pieceName(type, color, lang)}`;
}

function colorAdjective(color: BlindColor, gender: Gender, plural: boolean): string {
  const base = color === 'w' ? 'blanc' : 'negr';
  return base + (gender === 'f' ? 'a' : 'o') + (plural ? 's' : '');
}

/** «las blancas» / «White». */
export function sideName(color: BlindColor, lang: BlindLang): string {
  if (lang === 'en') return color === 'w' ? 'White' : 'Black';
  return color === 'w' ? 'las blancas' : 'las negras';
}

/** «a2, b2 y c3» / «a2, b2 and c3». */
export function joinList(items: string[], lang: BlindLang): string {
  if (items.length <= 1) return items.join('');
  const last = items[items.length - 1];
  return `${items.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'y'} ${last}`;
}

function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

// ------------------------------------------------------------------ jugadas

/**
 * Una jugada contada: «torre negra de a8 a a2», «caballo blanco de e5 toma en f7, jaque»,
 * «enroque corto de las blancas», «peón blanco de e7 a e8, corona dama».
 */
export function describeMove(move: BlindMoveInfo, lang: BlindLang): string {
  let text: string;
  if (move.castle) {
    text =
      lang === 'en'
        ? `${sideName(move.color, lang)} castles ${move.castle === 'k' ? 'kingside' : 'queenside'}`
        : `enroque ${move.castle === 'k' ? 'corto' : 'largo'} de ${sideName(move.color, lang)}`;
  } else {
    const piece = pieceName(move.piece, move.color, lang);
    if (move.enPassant) {
      // Al paso el peón capturado no está en la casilla de destino, sino al lado de la de origen.
      const victimSquare = move.to[0] + move.from[1];
      const victim = pieceName('p', move.color === 'w' ? 'b' : 'w', lang);
      text =
        lang === 'en'
          ? `${piece} from ${move.from} to ${move.to}, taking the ${victim} on ${victimSquare} en passant`
          : `${piece} de ${move.from} a ${move.to}, toma al paso el ${victim} de ${victimSquare}`;
    } else if (move.captured) {
      const victim = pieceName(move.captured, move.color === 'w' ? 'b' : 'w', lang);
      if (lang === 'en') {
        text = `${piece} from ${move.from} takes the ${victim} on ${move.to}`;
      } else {
        text = `${piece} de ${move.from} toma ${ES_NAMES[move.captured].gender === 'f' ? 'la' : 'el'} ${victim} en ${move.to}`;
      }
    } else {
      text = lang === 'en' ? `${piece} from ${move.from} to ${move.to}` : `${piece} de ${move.from} a ${move.to}`;
    }
    if (move.promotion) {
      text += lang === 'en' ? `, promotes to a ${EN_NAMES[move.promotion].one}` : `, corona ${ES_NAMES[move.promotion].one}`;
    }
  }
  if (move.checkmate) text += lang === 'en' ? ', checkmate' : ', jaque mate';
  else if (move.check) text += lang === 'en' ? ', check' : ', jaque';
  return text;
}

// ------------------------------------------------------------------ posición

type BoardPiece = { color: BlindColor; type: BlindPieceType; square: string };

/** Las piezas de un color, agrupadas: «rey en g1; torres en a1 y f1; peones en f2, g2 y h2». */
function describeSide(pieces: BoardPiece[], color: BlindColor, lang: BlindLang): string {
  const own = pieces.filter((p) => p.color === color).sort(comparePieces);
  const groups: string[] = [];
  for (const type of TYPE_ORDER) {
    const squares = own.filter((p) => p.type === type).map((p) => p.square);
    if (!squares.length) continue;
    const name = lang === 'en' ? (squares.length > 1 ? EN_NAMES[type].many : EN_NAMES[type].one) : squares.length > 1 ? ES_NAMES[type].many : ES_NAMES[type].one;
    groups.push(`${name} ${lang === 'en' ? 'on' : 'en'} ${joinList(squares, lang)}`);
  }
  return groups.join('; ');
}

/** El dictado completo de la posición. */
export function describePosition(pieces: BoardPiece[], lastMove: BlindMoveInfo | undefined, playerColor: BlindColor, lang: BlindLang): string {
  const parts: string[] = [];
  for (const color of ['w', 'b'] as BlindColor[]) {
    const side = describeSide(pieces, color, lang);
    if (!side) continue;
    const label = lang === 'en' ? (color === 'w' ? 'White' : 'Black') : color === 'w' ? 'Blancas' : 'Negras';
    parts.push(`${label}: ${side}.`);
  }
  if (lastMove) {
    parts.push(lang === 'en' ? `Last move: ${describeMove(lastMove, lang)}.` : `Se acaba de jugar: ${describeMove(lastMove, lang)}.`);
  }
  parts.push(lang === 'en' ? `You play ${sideName(playerColor, lang)}.` : `Juegas con ${sideName(playerColor, lang)}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ dónde está

function refName(ref: PieceRef, lang: BlindLang, plural: boolean): string {
  if (ref.type) return pieceName(ref.type, ref.color, lang, plural);
  if (lang === 'en') return ref.color ? `${ref.color === 'w' ? 'white' : 'black'} pieces` : 'pieces';
  return ref.color ? `piezas ${ref.color === 'w' ? 'blancas' : 'negras'}` : 'piezas';
}

function describeMatch(m: BlindWhereMatch, wasBefore: boolean, lang: BlindLang): string {
  const name = capitalize(pieceWithArticle(m.type, m.color, lang));
  const fem = lang === 'es' && ES_NAMES[m.type].gender === 'f';
  if (m.square === null) {
    if (wasBefore && m.capturedLastPly) {
      return lang === 'en'
        ? `${name} was on ${m.capturedAt} and has just been captured`
        : `${name} estaba en ${m.capturedAt} y ${fem ? 'la' : 'lo'} acaban de capturar`;
    }
    return lang === 'en' ? `${name} was captured on ${m.capturedAt}` : `${name} fue ${fem ? 'capturada' : 'capturado'} en ${m.capturedAt}`;
  }
  if (wasBefore && m.promotedOn && m.movedLastPly && m.promotedLastPly && m.previous) {
    const pawn = pieceName('p', m.color, lang);
    const piece = pieceName(m.type, undefined, lang);
    return lang === 'en'
      ? `The ${pawn} was on ${m.previous}; the last move promoted it to a ${piece} on ${m.square}`
      : `El ${pawn} estaba en ${m.previous}; la última jugada lo coronó ${piece} en ${m.square}`;
  }
  if (wasBefore) {
    if (m.movedLastPly && m.previous) {
      return lang === 'en'
        ? `${name} was on ${m.previous}; the last move took it to ${m.square}`
        : `${name} estaba en ${m.previous}; la última jugada ${fem ? 'la' : 'lo'} llevó a ${m.square}`;
    }
    return lang === 'en' ? `${name} was on ${m.square} and is still there` : `${name} estaba en ${m.square} y sigue ahí`;
  }
  if (m.promotedOn) {
    return lang === 'en'
      ? `${name} is on ${m.square} (a pawn that promoted on ${m.promotedOn})`
      : `${name} está en ${m.square} (es un peón que coronó en ${m.promotedOn})`;
  }
  return lang === 'en' ? `${name} is on ${m.square}` : `${name} está en ${m.square}`;
}

/** Varias piezas a la vez («¿dónde están los peones?»): agrupadas por color, y las capturadas aparte. */
function describeManyMatches(matches: BlindWhereMatch[], lang: BlindLang): string {
  const parts: string[] = [];
  for (const color of ['w', 'b'] as BlindColor[]) {
    for (const type of TYPE_ORDER) {
      const group = matches.filter((m) => m.color === color && m.type === type);
      const squares = group.filter((m) => m.square !== null).map((m) => m.square as string).sort();
      if (squares.length) {
        parts.push(`${capitalize(pieceName(type, color, lang, squares.length > 1))} ${lang === 'en' ? 'on' : 'en'} ${joinList(squares, lang)}.`);
      }
      for (const m of group.filter((g) => g.square === null)) {
        const fem = lang === 'es' && ES_NAMES[type].gender === 'f';
        parts.push(
          lang === 'en'
            ? `A ${pieceName(type, color, lang)} was captured on ${m.capturedAt}.`
            : `${fem ? 'Una' : 'Un'} ${pieceName(type, color, lang)} fue ${fem ? 'capturada' : 'capturado'} en ${m.capturedAt}.`
        );
      }
    }
  }
  return parts.join(' ');
}

// ------------------------------------------------------------------ hechos → frase

/** La frase de un hecho, en pantalla y para la voz. */
export function phraseFor(fact: BlindFact, lang: BlindLang): BlindPhrase {
  const text = factText(fact, lang);
  return { text, speech: toSpeech(text, lang) };
}

export function factText(fact: BlindFact, lang: BlindLang): string {
  const en = lang === 'en';
  switch (fact.kind) {
    case 'position':
      return describePosition(fact.pieces, fact.lastMove, fact.playerColor, lang);

    case 'whatAt':
      if (!fact.piece) return en ? `${fact.square} is empty.` : `La casilla ${fact.square} está vacía.`;
      return en
        ? `On ${fact.square} there is a ${pieceName(fact.piece.type, fact.piece.color, lang)}.`
        : `En ${fact.square} hay ${ES_NAMES[fact.piece.type].gender === 'f' ? 'una' : 'un'} ${pieceName(fact.piece.type, fact.piece.color, lang)}.`;

    case 'whereIs': {
      if (!fact.matches.length) {
        return en ? `There are no ${refName(fact.ref, lang, true)} in this position.` : `No hay ${refName(fact.ref, lang, true)} en esta posición.`;
      }
      // «¿el alfil de c4?» sin ninguno que esté o saliera de c4: se dice, y luego dónde están.
      const notFound = fact.notFoundOn
        ? en
          ? `No ${refName(fact.ref, lang, false)} is on ${fact.notFoundOn} or started there. `
          : `En ${fact.notFoundOn} no hay ${refName(fact.ref, lang, false)} ni salió de ahí. `
        : '';
      if (fact.wasBefore || fact.matches.length === 1) {
        return notFound + fact.matches.map((m) => describeMatch(m, fact.wasBefore, lang)).join('. ') + '.';
      }
      return notFound + describeManyMatches(fact.matches, lang);
    }

    case 'list': {
      if (!fact.pieces.length) {
        return en
          ? `There are no ${refName({ color: fact.color, type: fact.type }, lang, true)}.`
          : `No hay ${refName({ color: fact.color, type: fact.type }, lang, true)}.`;
      }
      if (fact.type) {
        const parts: string[] = [];
        for (const color of ['w', 'b'] as BlindColor[]) {
          const squares = fact.pieces.filter((p) => p.color === color).map((p) => p.square);
          if (!squares.length) continue;
          parts.push(`${capitalize(pieceName(fact.type, color, lang, squares.length > 1))} ${en ? 'on' : 'en'} ${joinList(squares, lang)}.`);
        }
        return parts.join(' ');
      }
      const parts: string[] = [];
      for (const color of ['w', 'b'] as BlindColor[]) {
        if (fact.color && fact.color !== color) continue;
        const side = describeSide(fact.pieces, color, lang);
        if (side) parts.push(`${en ? (color === 'w' ? 'White' : 'Black') : color === 'w' ? 'Blancas' : 'Negras'}: ${side}.`);
      }
      return parts.join(' ');
    }

    case 'lastMove':
      if (!fact.move) return en ? 'Nothing has been played yet.' : 'Todavía no se ha jugado nada.';
      return en ? `The last move was: ${describeMove(fact.move, lang)}.` : `La última jugada fue: ${describeMove(fact.move, lang)}.`;

    case 'moveAccepted': {
      const mine = capitalize(describeMove(fact.move, lang));
      if (!fact.reply) return `${mine}.`;
      return en
        ? `${mine}. ${sideName(fact.reply.color, lang)} replies: ${describeMove(fact.reply, lang)}. Your move.`
        : `${mine}. Responden ${sideName(fact.reply.color, lang)}: ${describeMove(fact.reply, lang)}. Te toca.`;
    }

    case 'moveAsk':
      return en
        ? `${capitalize(describeMove(fact.move, lang))}? Say "yes" or "no".`
        : `¿${capitalize(describeMove(fact.move, lang))}? Di «sí» o «no».`;

    case 'moveIllegal':
      // Un texto largo no se repite: podría llevar una afirmación falsa («…el rey está en a1») que la voz leería.
      if (fact.text.trim().length > 24) {
        return en
          ? "I can't find a legal move in what you said. Try again or ask about the position."
          : 'No encuentro una jugada legal en lo que dijiste. Prueba otra vez o pregunta por la posición.';
      }
      return en
        ? `I can't find a legal move for "${fact.text}". Try again or ask about the position.`
        : `No encuentro una jugada legal para «${fact.text}». Prueba otra vez o pregunta por la posición.`;

    case 'noHint':
      return en
        ? "I can't give hints, judge moves or tell you the solution: finding it is the exercise. Ask about the position, or say \"I give up\" to see it."
        : 'No puedo darte pistas, valorar jugadas ni decirte la solución: encontrarla es el ejercicio. Pregúntame por la posición o di «me rindo» para verla.';

    case 'moveAmbiguous': {
      const options = fact.options.map((m) => describeMove(m, lang));
      return en ? `Which one? ${capitalize(joinList(options, 'en').replace(/ and /g, ' or '))}.` : `¿Cuál? ${capitalize(options.join(' o '))}.`;
    }

    case 'moveWrong':
      return en ? `${capitalize(describeMove(fact.move, lang))}: that's not the move.` : `${capitalize(describeMove(fact.move, lang))}: esa no es la jugada.`;

    case 'solved':
      return en
        ? `${capitalize(describeMove(fact.move, lang))}. Solved!`
        : `${capitalize(describeMove(fact.move, lang))}. ¡Resuelto!`;

    case 'failed':
    case 'gaveUp': {
      const steps = fact.solution.map((m) => describeMove(m, lang));
      return en ? `The solution was: ${steps.join('; ')}.` : `La solución era: ${steps.join('; ')}.`;
    }

    case 'help':
      return en
        ? 'You can ask: "what is on c5?", "where is the white king?", "where was the black rook?", "black pieces", "where are the pawns?", "last move" or "repeat". Or say your move: "knight f3", "Nf3", "rook takes g4", "castle kingside". "I give up" shows the solution.'
        : 'Puedes preguntar: «¿qué hay en c5?», «¿dónde está el rey blanco?», «¿dónde estaba la torre negra?», «piezas negras», «¿dónde están los peones?», «última jugada» o «repite». O decir tu jugada: «caballo f3», «Cf3», «torre toma g4», «enroque corto». «Me rindo» muestra la solución.';

    case 'unknown':
      return en
        ? 'I did not understand. You can ask where a piece is, what is on a square, or tell me your move. Type "help" for examples.'
        : 'No te entendí. Puedes preguntar dónde está una pieza, qué hay en una casilla o decirme tu jugada. Escribe «ayuda» para ver ejemplos.';

    case 'nothingToConfirm':
      return en ? 'There is no move waiting to be confirmed.' : 'No hay ninguna jugada por confirmar.';

    case 'moveCancelled':
      return en ? 'Cancelled. Tell me your move again.' : 'Vale, cancelada. Dime otra vez tu jugada.';

    case 'finished':
      return en ? 'This exercise is over. Press "Next" for another one.' : 'Este ejercicio ya terminó. Pulsa «Siguiente» para otro.';
  }
}

// ------------------------------------------------------------------ voz

const ES_LETTERS: Record<string, string> = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache' };
const EN_LETTERS: Record<string, string> = { a: 'A', b: 'bee', c: 'see', d: 'dee', e: 'E', f: 'eff', g: 'gee', h: 'aitch' };
const ES_NUMBERS = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
const EN_NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

/** «c5» → «ce cinco» / «see five»: así lo lee bien cualquier motor de voz. */
export function spokenSquare(square: string, lang: BlindLang): string {
  const letters = lang === 'en' ? EN_LETTERS : ES_LETTERS;
  const numbers = lang === 'en' ? EN_NUMBERS : ES_NUMBERS;
  return `${letters[square[0]]} ${numbers[Number(square[1])]}`;
}

/** Versión para la voz: casillas dichas y sin comillas tipográficas. */
export function toSpeech(text: string, lang: BlindLang): string {
  return text.replace(/\b([a-h])([1-8])\b/g, (sq) => spokenSquare(sq, lang)).replace(/[«»"]/g, '');
}

/** Dónde se nombra una casilla en el texto que lee la voz: desde `at` (incluido) hasta `until` (excluido). */
export interface SpokenSquareCue {
  square: string;
  at: number;
  until: number;
}

/**
 * Como `toSpeech`, pero para varios mensajes seguidos (unidos con un espacio) y apuntando dónde queda cada casilla en el texto
 * hablado. Cada casilla «dura» hasta la siguiente casilla o el siguiente punto, punto y coma o dos puntos: así, al leer
 * «peones en ge dos y hache cinco», ge dos sigue resaltada hasta que se dice hache cinco.
 */
export function toSpeechWithSquares(texts: readonly string[], lang: BlindLang): { text: string; cues: SpokenSquareCue[] } {
  let spoken = '';
  const cues: SpokenSquareCue[] = [];
  for (const raw of texts) {
    if (spoken) spoken += ' ';
    const clean = raw.replace(/[«»"]/g, '');
    let cursor = 0;
    for (const match of clean.matchAll(/\b([a-h])([1-8])\b/g)) {
      const index = match.index ?? 0;
      spoken += clean.slice(cursor, index);
      cues.push({ square: match[0], at: spoken.length, until: -1 });
      spoken += spokenSquare(match[0], lang);
      cursor = index + match[0].length;
    }
    spoken += clean.slice(cursor);
  }
  for (let i = 0; i < cues.length; i++) {
    const nextCue = cues[i + 1]?.at ?? spoken.length;
    const rest = spoken.slice(cues[i].at);
    const stop = rest.search(/[.;:]/);
    cues[i].until = Math.min(nextCue, stop === -1 ? spoken.length : cues[i].at + stop);
  }
  return { text: spoken, cues };
}
