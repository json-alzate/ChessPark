import { BlindColor, BlindPieceType } from '../models/topo.model';
import { normalizeUtterance, pieceTypesIn } from './blind-intent.util';

/**
 * Verificador de frases del modelo local.
 *
 * El modelo solo reescribe una frase que ya construyó la plantilla a partir del hecho del oráculo. Esta
 * función comprueba que la reescritura dice lo mismo: **las mismas casillas** (ni una de más ni una de
 * menos), **ninguna pieza ni color que no estén** en la plantilla, y que no añade jugadas ni negaciones
 * nuevas. Si algo falla, se descarta y se usa la plantilla.
 *
 * Funciones puras, sin Angular.
 */

export interface VerifyResult {
  ok: boolean;
  /** Por qué se rechazó (para la consola y el contador de rechazos). */
  reason?: string;
}

interface SquareMention {
  square: string;
  /** Pieza y color nombrados antes de la casilla en la misma oración (si los hay). */
  type?: BlindPieceType;
  color?: BlindColor;
}

interface PhraseTokens {
  /** Casillas en el orden en que se dicen (sin repetidas seguidas), con su pieza y color. */
  mentions: SquareMention[];
  squares: Set<string>;
  types: Set<BlindPieceType>;
  colors: Set<BlindColor>;
  negated: boolean;
  /** «No es verdad que…», «falso»: niega lo que sigue (dos negaciones ≠ ninguna). */
  denies: boolean;
  check: boolean;
  mate: boolean;
  capture: boolean;
  enPassant: boolean;
  promotion: boolean;
  castle: 'k' | 'q' | 'any' | null;
}

const COLOR_WORD = /\b(blanco|blanca|blancos|blancas|white|whites|negro|negra|negros|negras|black|blacks)\b/;

function colorOf(word: string): BlindColor {
  return /^(blanc|white)/.test(word) ? 'w' : 'b';
}

/** Recorre cada oración y anota cada casilla con la última pieza y el último color nombrados antes. */
function mentionsIn(text: string): SquareMention[] {
  const out: SquareMention[] = [];
  for (const clause of text.split(/[.;:]\s|[.;:]$|\n/)) {
    const n = normalizeUtterance(clause);
    const tokenRe = new RegExp(`[a-h][1-8]|${COLOR_WORD.source}|\\b(rey|reyes|king|kings|dama|damas|reina|reinas|queen|queens|torre|torres|rook|rooks|alfil|alfiles|bishop|bishops|caballo|caballos|knight|knights|horse|horses|peon|peones|pawn|pawns)\\b`, 'g');
    let type: BlindPieceType | undefined;
    let color: BlindColor | undefined;
    let m: RegExpExecArray | null;
    while ((m = tokenRe.exec(n))) {
      const token = m[0];
      if (/^[a-h][1-8]$/.test(token)) {
        const last = out[out.length - 1];
        if (last && last.square === token) continue;
        out.push({ square: token, type, color });
      } else if (COLOR_WORD.test(token)) {
        color = colorOf(token);
      } else {
        type = pieceTypesIn(token)[0];
      }
    }
  }
  return out;
}

/**
 * Por cada casilla, los colores y piezas nombrados en SU oración (cortando por `.`, `;`, `!`, `?`). Sirve para
 * rechazar las frases que juntan en una oración lo que la plantilla dice en dos («Rey blanco en e1 es rey negro en
 * f7», «Dama blanca en d2, y una dama negra en d7»): aunque cada casilla tenga su color, la frase se puede leer mal.
 */
function clauseFacts(text: string): Map<string, { colors: Set<BlindColor>; types: Set<BlindPieceType> }> {
  const out = new Map<string, { colors: Set<BlindColor>; types: Set<BlindPieceType> }>();
  for (const clause of text.split(/[.;!?¿¡]/)) {
    const n = normalizeUtterance(clause);
    const colors = new Set<BlindColor>();
    if (/\b(blanco|blanca|blancos|blancas|white|whites)\b/.test(n)) colors.add('w');
    if (/\b(negro|negra|negros|negras|black|blacks)\b/.test(n)) colors.add('b');
    const types = new Set(pieceTypesIn(n));
    for (const sq of n.match(/[a-h][1-8]/g) ?? []) {
      const prev = out.get(sq);
      out.set(sq, prev ? { colors: new Set([...prev.colors, ...colors]), types: new Set([...prev.types, ...types]) } : { colors, types });
    }
  }
  return out;
}

function tokens(text: string): PhraseTokens {
  const n = normalizeUtterance(text);
  const colors = new Set<BlindColor>();
  if (/\b(blanco|blanca|blancos|blancas|white)\b/.test(n)) colors.add('w');
  if (/\b(negro|negra|negros|negras|black)\b/.test(n)) colors.add('b');
  const castle = /\b(enroque|enroc\w*|castle|castles|castled|castling)\b/.test(n)
    ? /\b(corto|kingside|short)\b/.test(n)
      ? 'k'
      : /\b(largo|queenside|long)\b/.test(n)
        ? 'q'
        : 'any'
    : null;
  return {
    mentions: mentionsIn(text),
    // Sin límites de palabra: también cuenta la casilla pegada a una jugada (`dxf7`, `ce5`, `h5f7`).
    squares: new Set(n.match(/[a-h][1-8]/g) ?? []),
    types: new Set(pieceTypesIn(n)),
    colors,
    negated: /\b(no|ninguna|ninguno|nada|vacia|vacio|empty|nothing|none|not|isnt|isn t)\b/.test(n),
    denies: /\b(no es (verdad|cierto)|falso|mentira|not true|false|untrue|it is not the case|isnt true|no hay que creer)\b/.test(n),
    check: /\b(jaque|check)\b/.test(n),
    mate: /\b(mate|checkmate)\b/.test(n),
    capture: /\b(captur\w*|toma|tomo|tomando|come|comio|comiendo|takes|took|taking|capture|captures|captured)\b/.test(n),
    enPassant: /\b(al paso|en passant)\b/.test(n),
    promotion: /\b(coron\w*|promo\w*)\b/.test(n),
    castle,
  };
}

/**
 * Compara la frase del modelo (`candidate`) con la de la plantilla (`template`), que es la verdad.
 */
export function verifyPhrase(candidate: string, template: string): VerifyResult {
  const text = candidate.trim();
  if (!text) return { ok: false, reason: 'vacía' };
  if (text.length > Math.max(220, template.length * 2.5)) return { ok: false, reason: 'demasiado larga' };

  const got = tokens(text);
  const want = tokens(template);

  for (const sq of got.squares) if (!want.squares.has(sq)) return { ok: false, reason: `casilla inventada: ${sq}` };
  for (const sq of want.squares) if (!got.squares.has(sq)) return { ok: false, reason: `falta la casilla ${sq}` };
  for (const t of got.types) if (!want.types.has(t)) return { ok: false, reason: `pieza inventada: ${t}` };
  for (const t of want.types) if (!got.types.has(t)) return { ok: false, reason: `falta la pieza ${t}` };
  for (const c of got.colors) if (!want.colors.has(c)) return { ok: false, reason: `color inventado: ${c}` };
  for (const c of want.colors) if (!got.colors.has(c)) return { ok: false, reason: `falta el color ${c}` };

  // Mismo orden de casillas («de e1 a g1» no es «de g1 a e1») y cada una con su pieza y su color.
  const order = (t: PhraseTokens) => t.mentions.map((m) => m.square).join(' ');
  if (order(got) !== order(want)) return { ok: false, reason: 'casillas en otro orden' };
  for (let i = 0; i < want.mentions.length; i++) {
    const w = want.mentions[i];
    const g = got.mentions[i];
    if (w.type && g.type && w.type !== g.type) return { ok: false, reason: `otra pieza en ${w.square}` };
    if (w.color && g.color && w.color !== g.color) return { ok: false, reason: `otro color en ${w.square}` };
  }

  // Cada casilla, en su oración, solo con los colores y piezas que la plantilla le pone en la suya.
  const gotClauses = clauseFacts(text);
  const wantClauses = clauseFacts(template);
  for (const [sq, g] of gotClauses) {
    const w = wantClauses.get(sq);
    if (!w) continue;
    for (const c of g.colors) if (w.colors.size && !w.colors.has(c)) return { ok: false, reason: `oración de ${sq} mezcla colores` };
    for (const t of g.types) if (w.types.size && !w.types.has(t)) return { ok: false, reason: `oración de ${sq} mezcla piezas` };
  }

  if (got.negated !== want.negated) return { ok: false, reason: 'cambia el sentido (negación)' };
  if (got.denies && !want.denies) return { ok: false, reason: 'niega la frase' };
  if (got.capture !== want.capture) return { ok: false, reason: 'captura no coincide' };
  if (got.enPassant !== want.enPassant) return { ok: false, reason: 'al paso no coincide' };
  if (got.promotion !== want.promotion) return { ok: false, reason: 'coronación no coincide' };
  if (want.castle !== got.castle && !(want.castle && got.castle === 'any' && want.castle === 'any')) {
    return { ok: false, reason: 'enroque no coincide' };
  }
  // «mate» solo vale por «jaque mate»; un jaque sin mate no se puede quitar ni añadir.
  if (got.mate !== want.mate || (got.check && !want.check) || (want.check && !want.mate && !got.check)) {
    return { ok: false, reason: 'jaque/mate no coincide' };
  }
  return { ok: true };
}
