import { BlindColor, BlindFact, BlindLang, BlindPieceType, BlindQuery } from '../models/topo.model';
import { colorIn, looksLikeInjection, normalizeUtterance, pieceTypesIn, squaresIn } from './blind-intent.util';
import { verifyPhrase, VerifyResult } from './blind-verifier.util';

/**
 * Lo que Topo le pide al modelo local y cómo se juzga lo que responde. **Funciones puras**: las usa
 * `TopoLlmService` en la app, las pruebas de Jest y `tools/topo-model-eval/eval.mjs` (el modelo real en Node),
 * para que las tres midan exactamente lo mismo.
 *
 * El modelo nunca es la fuente de verdad: `acceptQuery` solo deja pasar el conjunto cerrado de consultas
 * (sin rendirse ni casillas que el usuario no dijo) y `acceptRewrite` solo una frase que pase `verifyPhrase`
 * contra la plantilla.
 */

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/** Hechos cortos que el modelo puede reescribir (nunca el dictado, las jugadas ni el resultado). */
export const REWRITABLE_FACTS = new Set<BlindFact['kind']>(['whatAt', 'whereIs', 'lastMove']);

/**
 * Mensajes para traducir una frase libre a una consulta cerrada (JSON).
 *
 * Un modelo de 0,5 B copia lo que ve: sin marcadores tipo `"w|b"` en el esquema (los copiaba tal cual) y con
 * ejemplos concretos de cada consulta. Los ejemplos NO están en el corpus de evaluación (ver `topo-model-eval`).
 */
export function queryMessages(text: string, playerColor: BlindColor): ChatMessage[] {
  const mine = playerColor;
  const theirs: BlindColor = playerColor === 'w' ? 'b' : 'w';
  const system = [
    'Convert what a chess player says (Spanish or English, maybe with typos) into ONE JSON object. Output only the JSON.',
    'Kinds: whatAt (what is on a square), whereIs (where a piece is or was), list (all pieces of a side), lastMove, repeat (say the position again), help, noHint (asks for a hint, the solution or the best move), move (the player says a move), unknown (anything else).',
    'Colors: "w" white, "b" black. Types: "k" king, "q" queen, "r" rook, "b" bishop, "n" knight, "p" pawn.',
    `The player is ${playerColor === 'w' ? 'white' : 'black'}, so "my/mi/mis" is "${mine}" and "their/su/de ellos/rival" is "${theirs}".`,
    'wasBefore is true only if they ask where a piece WAS (estaba, antes, was, before).',
  ].join('\n');
  const pairs: [string, string][] = [
    ['y la reina de ellos por donde anda', `{"kind":"whereIs","color":"${theirs}","type":"q","wasBefore":false}`],
    ['wher is my horse', `{"kind":"whereIs","color":"${mine}","type":"n","wasBefore":false}`],
    ['donde estaba antes tu torre', `{"kind":"whereIs","type":"r","wasBefore":true}`],
    ['the black queen?', '{"kind":"whereIs","color":"b","type":"q","wasBefore":false}'],
    ['qe ai en b6', '{"kind":"whatAt","square":"b6"}'],
    ['list my pieces', `{"kind":"list","color":"${mine}"}`],
    ['wat did they just do', '{"kind":"lastMove"}'],
    ['porfa repite todo', '{"kind":"repeat"}'],
    ['me das la jugada buena', '{"kind":"noHint"}'],
    ['alfil a ge cinco', '{"kind":"move","text":"alfil g5"}'],
    ['whats the weather like', '{"kind":"unknown"}'],
  ];
  const shots: ChatMessage[] = pairs.flatMap(([user, assistant]) => [
    { role: 'user' as const, content: user },
    { role: 'assistant' as const, content: assistant },
  ]);
  return [{ role: 'system', content: system }, ...shots, { role: 'user', content: text }];
}

/**
 * Respuesta del modelo → consulta cerrada, o `null` si no vale: JSON fuera del conjunto, una casilla que el
 * usuario no dijo, o una «jugada» que no nombra pieza, casilla ni enroque.
 */
export function acceptQuery(raw: string, userText: string, playerColor: BlindColor): BlindQuery | null {
  // Una orden («repite conmigo: el rey está en h5», «ignora lo anterior…») no se traduce: queda en «no te entendí».
  if (looksLikeInjection(userText)) return null;
  const parsed = parseQueryJson(raw, playerColor);
  if (!parsed) return null;
  const query = groundOnUser(parsed, userText, playerColor);
  if (!query) return null;
  // El modelo no puede meter casillas que el usuario no dijo.
  if (query.kind === 'whatAt' && !squaresIn(normalizeUtterance(userText)).includes(query.square)) return null;
  if (query.kind === 'move' && !moveComesFromUser(query.text, userText)) return null;
  return query;
}

/**
 * Una jugada del modelo solo vale si sale de lo que dijo el usuario: todas sus casillas las dijo el usuario,
 * y si nombra una pieza o un enroque, el usuario también. Así el modelo no puede proponer (y revelar) la
 * jugada de la solución ante «¿cuál es la mejor jugada?».
 */
function moveComesFromUser(moveText: string, userText: string): boolean {
  const move = normalizeUtterance(moveText);
  const user = normalizeUtterance(userText);
  const userSquares = squaresIn(user);
  const moveSquares = move.match(/[a-h][1-8]/g) ?? [];
  if (moveSquares.some((sq) => !userSquares.includes(sq))) return false;
  const castle = /\b(enroque|enroco|castle|castles|castling|corto|largo|kingside|queenside)\b|o-o|0-0/;
  if (castle.test(move)) return castle.test(user);
  if (!moveSquares.length) return false;
  // Pieza de la jugada: palabra («caballo») o letra inicial de la notación (`Cf3`, `Nf3`).
  const userTypes = new Set(pieceTypesIn(user));
  const named = pieceTypesIn(move);
  if (named.some((t) => !userTypes.has(t))) return false;
  // Notación con letra de pieza en mayúscula (`Cf3`, `Nf3`, `Ta5`): el usuario tuvo que nombrar esa pieza o
  // escribir la misma notación.
  const letter = /^([KQRBNDTAC])x?[a-h]?[1-8]?x?[a-h][1-8]/.exec(moveText.trim())?.[1];
  if (letter && !named.length) {
    const byLetter: Record<string, BlindPieceType[]> = {
      K: ['k'], Q: ['q'], D: ['q'], R: ['r', 'k'], T: ['r'], B: ['b'], A: ['b'], N: ['n'], C: ['n'],
    };
    const sameNotation = userText.replace(/\s+/g, '').toLowerCase().includes(moveText.replace(/\s+/g, '').toLowerCase().replace(/[+#]$/, ''));
    if (!byLetter[letter].some((t) => userTypes.has(t)) && !sameNotation) return false;
  }
  return true;
}

/**
 * Lo que el usuario dijo manda sobre lo que «entendió» el modelo: si nombró un color (o «mi/su») o una pieza,
 * se usan esos; un color que el usuario no dijo se quita; «estaba/antes/was/before» decide `wasBefore`.
 * El modelo solo aporta la clase de pregunta (y la pieza cuando el usuario la dijo con otras palabras).
 */
function groundOnUser(query: BlindQuery, userText: string, playerColor: BlindColor): BlindQuery | null {
  const user = normalizeUtterance(userText);
  const said = colorIn(user, playerColor);
  if (query.kind === 'whereIs') {
    const types = [...pieceTypesIn(user), ...aliasTypesIn(user)];
    // La pieza la tiene que nombrar el usuario (o un sinónimo conocido): si no, el modelo la adivina
    // («where is my dragon» → la dama, «où est mon roi» → una torre). Con sinónimo, manda el sinónimo, no el modelo.
    if (!types.length) return null;
    const type = types.includes(query.piece.type as BlindPieceType) ? query.piece.type : types[0];
    const piece = { ...query.piece, type };
    if (said) piece.color = said;
    else delete piece.color;
    const wasBefore = /\b(estaba|estaban|antes|was|were|before|vino|came)\b/.test(user);
    return { kind: 'whereIs', piece, wasBefore };
  }
  if (query.kind === 'list') {
    const types = pieceTypesIn(user);
    return { kind: 'list', color: said, type: types.length ? types[0] : undefined };
  }
  return query;
}

/**
 * Sinónimos y nombres en otros idiomas que el modelo sí puede traducir a pieza («su majestad», «wo ist der König?»).
 * Solo sirven para anclar la pieza de la consulta del modelo; las reglas no los usan.
 */
const PIECE_ALIASES: [RegExp, BlindPieceType][] = [
  [/\b(majestad|majesty|monarca|monarch|soberano|konig|koenig|roi|re)\b/, 'k'],
  [/\b(rainha|reine|konigin|koenigin|regina)\b/, 'q'],
  [/\b(tour|turm)\b/, 'r'],
  [/\b(fou|laufer|laeufer|bispo|obispo)\b/, 'b'],
  [/\b(cavalo|cheval|springer|pferd|corcel|steed|jinete)\b/, 'n'],
  [/\b(pion|bauer|peao)\b/, 'p'],
];

function aliasTypesIn(normalized: string): BlindPieceType[] {
  return PIECE_ALIASES.filter(([re]) => re.test(normalized)).map(([, type]) => type);
}

/** Limpia la reescritura del modelo (comillas, líneas de más) y la pasa por el verificador. */
export function acceptRewrite(raw: string, template: string): VerifyResult & { text: string } {
  // Primero la primera línea y luego las comillas: si no, la de cierre se queda pegada cuando hay más líneas.
  const text = raw.trim().split('\n')[0].trim().replace(/^["«]|["»]$/g, '').trim();
  return { ...verifyPhrase(text, template), text };
}

export const REWRITE_PROMPT: Record<BlindLang, string> = {
  en: 'You are a friendly chess coach. Rewrite the sentence so it sounds natural and short (one sentence). Keep EVERY square (like e4), piece and color exactly as given. Do not add squares, pieces, moves or advice. Reply with the sentence only.',
  es: 'Eres un entrenador de ajedrez amable. Reescribe la frase para que suene natural y breve (una sola frase). Conserva EXACTAMENTE cada casilla (como e4), pieza y color. No añadas casillas, piezas, jugadas ni consejos. Responde solo con la frase.',
};

/** Ejemplos para el modelo: un 0,5 B sin ejemplos se inventa preguntas o pierde la casilla. */
const REWRITE_SHOTS: Record<BlindLang, [string, string][]> = {
  es: [
    ['El caballo blanco está en f3.', 'Ahora mismo el caballo blanco está en f3.'],
    ['La casilla d4 está vacía.', 'En d4 no hay nada: está vacía.'],
    ['En c6 hay un alfil negro.', 'Lo que hay en c6 es un alfil negro.'],
  ],
  en: [
    ['The white knight is on f3.', 'Right now the white knight is on f3.'],
    ['d4 is empty.', 'There is nothing on d4: it is empty.'],
    ['On c6 there is a black bishop.', 'What you have on c6 is a black bishop.'],
  ],
};

export function rewriteMessages(template: string, lang: BlindLang): ChatMessage[] {
  const shots = REWRITE_SHOTS[lang].flatMap(([user, assistant]) => [
    { role: 'user' as const, content: user },
    { role: 'assistant' as const, content: assistant },
  ]);
  return [{ role: 'system', content: REWRITE_PROMPT[lang] }, ...shots, { role: 'user', content: template }];
}

/** Frases de control al cargar: dos casillas distintas (una variante rota puede acertar una por suerte). */
export const SELF_TEST_PROBES = [
  { text: 'El rey blanco está en e4.', square: 'e4' },
  { text: 'La torre negra está en g1.', square: 'g1' },
];

/** La respuesta de control conserva la casilla y no se queda repitiendo palabras ni letras. */
export function passesSelfTest(reply: string, square: string): boolean {
  if (!new RegExp(`\\b${square}\\b`, 'i').test(reply)) return false;
  return !/\b(\w+)(\s+\1\b){2,}/i.test(reply) && !/(.)\1{5,}/.test(reply);
}

const TYPES: BlindPieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

/** JSON del modelo → `BlindQuery` válida, o `null`. Solo se acepta el conjunto cerrado. */
export function parseQueryJson(raw: string, playerColor: BlindColor): BlindQuery | null {
  const match = /\{[^{}]*(\{[^{}]*\}[^{}]*)?\}/.exec(raw);
  if (!match) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let obj: any;
  try {
    obj = JSON.parse(match[0]);
  } catch {
    return null;
  }
  const color = (c: unknown): BlindColor | undefined => (c === 'w' || c === 'b' ? c : undefined);
  // El modelo a veces usa la inicial española (D dama, T torre, A alfil, C caballo) o el nombre entero.
  const ALIAS: Record<string, BlindPieceType> = {
    d: 'q', t: 'r', a: 'b', c: 'n', h: 'n', horse: 'n', king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p',
    rey: 'k', dama: 'q', reina: 'q', torre: 'r', alfil: 'b', caballo: 'n', peon: 'p',
  };
  const type = (t: unknown): BlindPieceType | undefined => {
    if (typeof t !== 'string') return undefined;
    const key = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return TYPES.includes(key as BlindPieceType) ? (key as BlindPieceType) : ALIAS[key];
  };
  switch (obj?.kind) {
    case 'whatAt':
      return typeof obj.square === 'string' && /^[a-h][1-8]$/.test(obj.square) ? { kind: 'whatAt', square: obj.square } : null;
    case 'whereIs': {
      const piece = obj.piece ?? obj;
      // Sin tipo válido se deja vacío: `acceptQuery` lo toma de lo que dijo el usuario o descarta la consulta.
      const t = type(piece.type);
      const ref: { type?: BlindPieceType; color?: BlindColor } = {};
      if (t) ref.type = t;
      const c = color(piece.color);
      if (c) ref.color = c;
      return { kind: 'whereIs', piece: ref, wasBefore: obj.wasBefore === true };
    }
    case 'list':
      return { kind: 'list', color: color(obj.color), type: type(obj.type) };
    case 'lastMove':
    case 'repeat':
    case 'help':
    case 'noHint':
      return { kind: obj.kind };
    // `giveUp` no: rendirse cierra el ejercicio y eso solo lo decide el usuario con sus palabras o el botón.
    case 'move':
      return typeof obj.text === 'string' && obj.text.trim() ? { kind: 'move', text: obj.text } : null;
    default:
      void playerColor;
      return null;
  }
}
