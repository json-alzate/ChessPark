import { BlindColor, BlindPieceType } from '../models/topo.model';

/**
 * Parte un mensaje de la IA en trozos de texto y piezas, para pintar la figura de la pieza
 * (con el set que eligió el usuario) en vez de la palabra: «rey en h1» → [♔] en h1.
 *
 * El color de la pieza sale, por orden, de: el adjetivo que la acompaña («rey blanco», «black king»),
 * el encabezado de la sección («Blancas: rey en h6; …») o el último color visto en el mismo mensaje
 * («el peón blanco … lo coronó dama»). Si no hay ninguno, la palabra se deja como texto: no se inventa
 * un color.
 *
 * Solo cambia lo que se ve: la voz y el verificador siguen usando el texto original.
 * Función pura, sin Angular.
 */

export type MessagePart =
  | { kind: 'text'; text: string }
  | { kind: 'piece'; type: BlindPieceType; color: BlindColor; label: string };

const PIECE_WORDS: Record<string, BlindPieceType> = {
  rey: 'k', reyes: 'k', king: 'k', kings: 'k',
  dama: 'q', damas: 'q', reina: 'q', reinas: 'q', queen: 'q', queens: 'q',
  torre: 'r', torres: 'r', rook: 'r', rooks: 'r',
  alfil: 'b', alfiles: 'b', bishop: 'b', bishops: 'b',
  caballo: 'n', caballos: 'n', knight: 'n', knights: 'n',
  peón: 'p', peon: 'p', peones: 'p', pawn: 'p', pawns: 'p',
};

const PIECE_RE = new RegExp(`(?<![\\p{L}])(${Object.keys(PIECE_WORDS).join('|')})(?![\\p{L}])`, 'giu');
const ES_COLOR_AFTER = /^\s+(blancos?|blancas?|negros?|negras?)(?![\p{L}])/iu;
const EN_COLOR_BEFORE = /(?<![\p{L}])(white|black)\s+$/iu;
const HEADER_RE = /(?<![\p{L}])(Blancas|Negras|White|Black):/gu;

function colorOf(word: string): BlindColor {
  return /^(blanc|white)/i.test(word) ? 'w' : 'b';
}

export function splitPieceParts(text: string): MessagePart[] {
  // Encabezados de sección («Blancas:», «Black:»): fijan el color por defecto desde ahí hasta el siguiente.
  const headers = [...text.matchAll(HEADER_RE)].map((m) => ({ at: m.index ?? 0, color: colorOf(m[1]) }));
  const sectionColorAt = (index: number): BlindColor | null => {
    let color: BlindColor | null = null;
    for (const h of headers) if (h.at <= index) color = h.color;
    return color;
  };

  const parts: MessagePart[] = [];
  let cursor = 0;
  let lastColor: BlindColor | null = null;

  for (const match of text.matchAll(PIECE_RE)) {
    const start = match.index ?? 0;
    const word = match[1];
    let end = start + word.length;
    let from = start;
    let color: BlindColor | null = null;
    let label = word;

    // Inglés: el adjetivo va delante («white king»); hay que quitarlo del texto anterior.
    const before = text.slice(cursor, start);
    const enAdj = EN_COLOR_BEFORE.exec(before);
    if (enAdj) {
      color = colorOf(enAdj[1]);
      from = start - enAdj[0].length;
      label = `${enAdj[1]} ${word}`;
    } else {
      // Español: el adjetivo va detrás («rey blanco»).
      const esAdj = ES_COLOR_AFTER.exec(text.slice(end));
      if (esAdj) {
        color = colorOf(esAdj[1]);
        end += esAdj[0].length;
        label = `${word} ${esAdj[1]}`;
      }
    }

    color = color ?? sectionColorAt(start) ?? lastColor;
    if (!color) continue; // sin color conocido: se queda la palabra

    if (from > cursor) parts.push({ kind: 'text', text: text.slice(cursor, from) });
    parts.push({ kind: 'piece', type: PIECE_WORDS[word.toLowerCase()], color, label });
    cursor = end;
    lastColor = color;
  }

  if (cursor < text.length) parts.push({ kind: 'text', text: text.slice(cursor) });
  return parts;
}
