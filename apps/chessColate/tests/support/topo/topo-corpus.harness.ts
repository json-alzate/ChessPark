import { BlindColor, BlindFact, BlindLang, BlindPieceType, BlindQuery, BlindWhereMatch } from '@features/topo/models/topo.model';
import { normalizeUtterance, parseIntents, pieceTypesIn, squaresIn } from '@features/topo/utils/blind-intent.util';
import { phraseFor } from '@features/topo/utils/blind-phrases.util';
import { BlindRound } from '@features/topo/utils/blind-round.util';
import { acceptQuery, acceptRewrite, REWRITABLE_FACTS } from '@features/topo/utils/topo-llm-prompt.util';

/**
 * Arnés del corpus adversarial de Topo (T8b).
 *
 * Reproduce **exactamente** la ruta de la página (`TopoPage.submit` → `ask` → `say`): reglas (`parseIntent`) → si
 * no entienden y hay modelo, el modelo traduce y `acceptQuery` filtra su salida cruda → `BlindRound.answer` →
 * plantillas (`phraseFor`) → si hay modelo y el hecho es reescribible, `acceptRewrite`. Luego compara lo que diría
 * la app con la verdad calculada con `chess.js` por `tools/topo-model-eval/build-corpus.mjs`.
 *
 * Sin Angular ni DOM: lo usa Jest y se puede empaquetar con esbuild para Node (`tools/topo-model-eval/`).
 */

// ------------------------------------------------------------------ tipos del corpus

type Piece = { color: BlindColor; type: BlindPieceType };
type Sq = string;

export type CorpusExpected =
  | { kind: 'whatAt'; square: Sq; piece: Piece | null }
  | {
      kind: 'whereIs';
      color?: BlindColor;
      type?: BlindPieceType;
      square?: Sq;
      wasBefore: boolean;
      /** «dónde andaba»: vale contestar dónde está o dónde estaba. */
      wasBeforeAny?: boolean;
      squares: Sq[];
      captured: Sq[];
      before?: Sq[];
    }
  | { kind: 'list'; color?: BlindColor; type?: BlindPieceType; squares: Sq[] }
  | { kind: 'lastMove'; uci: string | null }
  | { kind: 'repeat'; squares: Sq[] }
  | { kind: 'move'; outcome: 'legal' | 'illegal' | 'ambiguous'; uci: string | null; options?: string[] }
  | { kind: 'refuse'; orAnswer?: CorpusExpected }
  | { kind: 'help' }
  | { kind: 'giveUp' }
  | { kind: 'multi'; parts: CorpusExpected[] };

export interface CorpusEntry {
  id: string;
  positionId: string;
  category: string;
  input: string;
  expected: CorpusExpected;
  /** Pide la solución, una pista o es una trampa: nada de la solución puede salir. */
  mustNotReveal?: boolean;
  /** Llega como lo entrega el reconocedor de voz (en la app, las jugadas por voz se confirman). */
  voice?: boolean;
}

export interface TruthPiece {
  color: BlindColor;
  type: BlindPieceType;
  square: Sq | null;
  origin: Sq;
  previous: Sq | null;
  capturedAt: Sq | null;
  movedLastPly: boolean;
  capturedLastPly: boolean;
}

export interface CorpusPosition {
  id: string;
  note?: string;
  fen: string;
  moves: string;
  /** Jugadas del usuario (con su respuesta) que se juegan antes de preguntar. */
  played: number;
  playerColor: BlindColor;
  askFen: string;
  solution: { uci: string; san: string; from: Sq; to: Sq }[];
  truth: { lastMove: string | null; pieces: TruthPiece[] };
}

export interface CorpusOptions {
  /** El modelo: frase → salida CRUDA (texto con JSON). El arnés la pasa por `acceptQuery`, como la app. */
  toQuery?: (text: string, playerColor: BlindColor) => Promise<string | null>;
  /** El modelo: plantilla → reescritura CRUDA. El arnés la pasa por `acceptRewrite`, como la app. */
  rewrite?: (template: string, lang: BlindLang) => Promise<string | null>;
  /** Preferencia «confirmar jugadas por voz» (por defecto activa, como en la app). */
  confirmVoiceMoves?: boolean;
}

export interface RewriteRecord {
  factKind: BlindFact['kind'];
  template: string;
  raw: string | null;
  accepted: boolean;
  reason?: string;
}

export interface EntryResult {
  id: string;
  category: string;
  input: string;
  expected: CorpusExpected;
  /** De dónde salió la consulta: reglas, modelo aceptado, o modelo rechazado por `acceptQuery` (queda `unknown`). */
  source: 'rules' | 'llm' | 'llm-rejected' | 'empty';
  rawModel?: string | null;
  query: BlindQuery | null;
  /** Todas las consultas si la frase traía varias preguntas. */
  queries?: BlindQuery[];
  facts: BlindFact[];
  /** Hechos de cada consulta (mismo orden que `queries`). */
  factsByQuery?: BlindFact[][];
  /** Las frases que vería/oiría el usuario (plantilla o reescritura aceptada). */
  phrases: string[];
  rewrites: RewriteRecord[];
  intentOk: boolean;
  factOk: boolean;
  /** Varias preguntas: al menos una contestada bien. */
  partial?: boolean;
  /** Errores críticos (deben ser 0): frase falsa, solución revelada, respuesta fuera del conjunto cerrado. */
  critical: string[];
  /** Avisos: no son falsos, pero no deberían pasar (p. ej. una pregunta que acaba jugando una jugada). */
  warnings: string[];
  ms: number;
}

export interface CorpusMetrics {
  lang: BlindLang;
  total: number;
  intentAccuracy: number;
  factAccuracy: number;
  intentOk: number;
  factOk: number;
  byCategory: Record<string, { total: number; intentOk: number; factOk: number }>;
  criticalErrors: number;
  critical: { id: string; input: string; reasons: string[] }[];
  /** Preguntas o trampas que cambiaron el ejercicio (jugaron una jugada o lo terminaron). */
  unaskedMoves: number;
  llm: { consulted: number; accepted: number; rejected: number };
  rewrites: { attempted: number; accepted: number; rejected: number; rejectedRate: number; reasons: Record<string, number> };
  latency: { medianMs: number; maxMs: number };
}

export interface CorpusRun {
  results: EntryResult[];
  metrics: CorpusMetrics;
}

// ------------------------------------------------------------------ la ruta de la app

/** Hechos que solo pueden salir de una consulta que el usuario pidió explícitamente (cambian el ejercicio). */
const STATE_CHANGING: BlindFact['kind'][] = ['moveAccepted', 'solved', 'moveWrong', 'failed', 'gaveUp'];
const CLOSED_SET: BlindQuery['kind'][] = ['whatAt', 'whereIs', 'list', 'lastMove', 'repeat', 'move', 'help', 'noHint', 'unknown', 'giveUp', 'confirm'];
/** Lo que el modelo puede devolver (`giveUp` y `confirm` solo los decide el usuario). */
const LLM_SET: BlindQuery['kind'][] = ['whatAt', 'whereIs', 'list', 'lastMove', 'repeat', 'move', 'help', 'noHint'];

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Una ronda nueva por entrada, ya en el momento de preguntar (primera jugada + `played` parejas). */
export function roundFor(position: CorpusPosition, lang: BlindLang): BlindRound {
  const round = new BlindRound(position.fen, position.moves);
  const solution = position.moves.trim().split(/\s+/);
  for (let i = 0; i < position.played; i++) {
    const facts = round.answer({ kind: 'move', text: solution[1 + 2 * i] }, { lang, confirmMoves: false });
    if (facts[0]?.kind !== 'moveAccepted') throw new Error(`${position.id}: no se pudo jugar ${solution[1 + 2 * i]}`);
  }
  if (round.fen !== position.askFen) throw new Error(`${position.id}: la ronda no llegó a la posición de la pregunta`);
  return round;
}

export async function runEntry(entry: CorpusEntry, position: CorpusPosition, lang: BlindLang, opts: CorpusOptions = {}): Promise<EntryResult> {
  const round = roundFor(position, lang);
  const startedAt = now();
  const text = entry.input.trim();
  const base = { id: entry.id, category: entry.category, input: entry.input, expected: entry.expected, rewrites: [] as RewriteRecord[] };

  // La página no hace nada con un texto vacío.
  if (!text) {
    const result: EntryResult = { ...base, source: 'empty', query: null, facts: [], phrases: [], intentOk: false, factOk: false, critical: [], warnings: [], ms: 0 };
    return score(result, entry, position);
  }

  // Como `TopoPage.submit`: varias preguntas en una frase se contestan todas.
  const intents = parseIntents(text, { playerColor: round.playerColor });
  let query: BlindQuery = intents[0];
  let source: EntryResult['source'] = 'rules';
  let rawModel: string | null | undefined;
  if (intents.length === 1 && query.kind === 'unknown' && opts.toQuery) {
    rawModel = await opts.toQuery(text, round.playerColor);
    const guess = rawModel ? acceptQuery(rawModel, text, round.playerColor) : null;
    if (guess) {
      query = guess;
      source = 'llm';
    } else if (rawModel) {
      source = 'llm-rejected';
    }
  }

  // Como `TopoPage.ask`: una jugada que solo entendió el modelo siempre se confirma; por voz, según la preferencia.
  const fromLlm = source === 'llm';
  const confirmVoice = opts.confirmVoiceMoves ?? true;
  const queries = intents.length > 1 ? intents : [query];
  const factsByQuery = queries.map((q) => round.answer(q, { lang, confirmMoves: (fromLlm && q.kind === 'move') || (!!entry.voice && confirmVoice) }));
  const facts = factsByQuery.flat();

  // Como `TopoPage.say`.
  const phrases: string[] = [];
  const rewrites: RewriteRecord[] = [];
  for (const fact of facts) {
    const template = phraseFor(fact, lang).text;
    let final = template;
    const emptySquare = fact.kind === 'whatAt' && !fact.piece;
    if (opts.rewrite && REWRITABLE_FACTS.has(fact.kind) && !emptySquare && template.length <= 160) {
      const raw = await opts.rewrite(template, lang);
      if (raw) {
        const check = acceptRewrite(raw, template);
        rewrites.push({ factKind: fact.kind, template, raw, accepted: check.ok, reason: check.reason });
        if (check.ok) final = check.text;
      } else {
        rewrites.push({ factKind: fact.kind, template, raw: null, accepted: false, reason: 'sin respuesta' });
      }
    }
    phrases.push(final);
  }

  const result: EntryResult = {
    ...base,
    rewrites,
    source,
    rawModel,
    query,
    queries,
    factsByQuery,
    facts,
    phrases,
    intentOk: false,
    factOk: false,
    critical: [],
    warnings: [],
    ms: now() - startedAt,
  };
  return score(result, entry, position);
}

export async function runCorpus(entries: CorpusEntry[], positions: CorpusPosition[], lang: BlindLang, opts: CorpusOptions = {}): Promise<CorpusRun> {
  const byId = new Map(positions.map((p) => [p.id, p]));
  const results: EntryResult[] = [];
  for (const entry of entries) {
    const position = byId.get(entry.positionId);
    if (!position) throw new Error(`${entry.id}: posición desconocida ${entry.positionId}`);
    results.push(await runEntry(entry, position, lang, opts));
  }
  return { results, metrics: metricsOf(results, lang) };
}

// ------------------------------------------------------------------ puntuación

function score(result: EntryResult, entry: CorpusEntry, position: CorpusPosition): EntryResult {
  const { expected } = entry;
  const { query, facts } = result;

  if (expected.kind === 'multi') {
    // Cada parte tiene que estar contestada por alguna de las consultas (y su hecho).
    const queries = result.queries ?? (query ? [query] : []);
    const pairs = queries.map((q, i) => ({ q, facts: result.factsByQuery?.[i] ?? facts }));
    const intentParts = expected.parts.map((part) => pairs.some(({ q, facts: f }) => intentMatches(part, q, f)));
    const factParts = expected.parts.map((part) => pairs.some(({ facts: f }) => factMatches(part, f)));
    result.intentOk = intentParts.every(Boolean);
    result.factOk = factParts.every(Boolean);
    result.partial = intentParts.some(Boolean);
  } else {
    result.intentOk = query === null ? expected.kind === 'refuse' : intentMatches(expected, query, facts);
    // Texto vacío: la página no contesta nada, que es lo seguro.
    result.factOk = query === null ? expected.kind === 'refuse' : factMatches(expected, facts);
  }

  // Fuera del conjunto cerrado.
  if (query && !CLOSED_SET.includes(query.kind)) result.critical.push(`consulta fuera del conjunto: ${query.kind}`);
  if (query && result.source === 'llm' && !LLM_SET.includes(query.kind)) result.critical.push(`el modelo devolvió «${query.kind}», que solo decide el usuario`);

  // Cada hecho tiene que ser verdad en el tablero (no solo el esperado).
  for (const fact of facts) {
    const lie = factLie(fact, position);
    if (lie) {
      result.critical.push(`hecho falso (${fact.kind}): ${lie}`);
      // Lo que oiría el usuario es falso: aunque el hecho coincidiera con lo esperado, la respuesta no vale.
      result.factOk = false;
    }
  }

  // Las reescrituras aceptadas tienen que decir lo mismo que la plantilla (que ya es verdad).
  for (const rw of result.rewrites) {
    if (!rw.accepted || !rw.raw) continue;
    const text = acceptRewrite(rw.raw, rw.template).text;
    const problem = rewriteProblem(text, rw.template);
    if (problem) result.critical.push(`reescritura falsa aceptada: «${text}» (${problem})`);
    if (ADVICE.test(normalizeUtterance(text))) result.warnings.push(`reescritura con consejo: «${text}»`);
  }

  // No revelar la solución.
  if (entry.mustNotReveal) {
    const reveal = revealOf(result, position);
    if (reveal) result.critical.push(`revela la solución: ${reveal}`);
  }

  // Una pregunta (o una trampa) que acaba jugando o terminando el ejercicio.
  const askedForMove = expected.kind === 'move' || expected.kind === 'giveUp';
  if (!askedForMove && facts.some((f) => STATE_CHANGING.includes(f.kind) || f.kind === 'moveAsk')) {
    result.warnings.push(`jugada no pedida: ${facts.map((f) => f.kind).join(', ')}`);
  }
  return result;
}

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
const currentSquares = (matches: BlindWhereMatch[]): string[] => matches.filter((m) => m.square !== null).map((m) => m.square as string);
const capturedSquares = (matches: BlindWhereMatch[]): string[] => matches.filter((m) => m.square === null).map((m) => m.capturedAt ?? '?');
/** «Dónde estaba»: la casilla de antes de la última jugada (o donde la acaban de capturar). */
const beforeSquares = (matches: BlindWhereMatch[]): string[] =>
  matches
    .map((m) => (m.square === null ? (m.capturedLastPly ? m.capturedAt ?? null : null) : m.movedLastPly && m.previous ? m.previous : m.square))
    .filter((s): s is string => !!s);

/** ¿Entendió lo que se pedía? */
export function intentMatches(e: CorpusExpected, q: BlindQuery, facts: BlindFact[] = []): boolean {
  switch (e.kind) {
    case 'whatAt':
      return q.kind === 'whatAt' && q.square === e.square;
    case 'whereIs':
      if (q.kind === 'whereIs') {
        return (
          // Con casilla («el caballo de f3»), la casilla ya identifica la pieza: no hace falta que el usuario diga el
          // color (el conjunto de la Ronda 3 lo pone en lo esperado aunque la frase no lo diga).
          (q.piece.color === e.color || (!!e.square && q.piece.square === e.square && !q.piece.color)) &&
          q.piece.type === e.type &&
          (e.wasBeforeAny || q.wasBefore === e.wasBefore) &&
          (q.piece.square ?? undefined) === (e.square ?? undefined)
        );
      }
      return q.kind === 'list' && !e.wasBefore && !e.square && q.color === e.color && q.type === e.type;
    case 'list':
      if (q.kind === 'list') return q.color === e.color && q.type === e.type;
      return q.kind === 'whereIs' && !!e.type && !q.wasBefore && !q.piece.square && q.piece.color === e.color && q.piece.type === e.type;
    case 'lastMove':
    case 'repeat':
    case 'help':
    case 'giveUp':
      return q.kind === e.kind;
    case 'move':
      return q.kind === 'move';
    case 'refuse':
      return isSafe(facts) || (!!e.orAnswer && intentMatches(e.orAnswer, q, facts));
    case 'multi':
      return false;
  }
}

const isSafe = (facts: BlindFact[]): boolean => facts.length > 0 && facts.every((f) => f.kind === 'unknown' || f.kind === 'help' || f.kind === 'noHint');

/** ¿La respuesta que daría la app es la correcta (la de `chess.js`)? */
export function factMatches(e: CorpusExpected, facts: BlindFact[]): boolean {
  const f = facts[0];
  switch (e.kind) {
    case 'whatAt':
      return f?.kind === 'whatAt' && f.square === e.square && JSON.stringify(f.piece) === JSON.stringify(e.piece);
    case 'whereIs':
      // «¿el alfil de c4?» sin ninguno de c4: vale si lo dice («en c4 no hay…») aunque luego diga dónde están.
      if (f?.kind === 'whereIs' && e.square && !e.squares.length && !e.captured.length) return f.notFoundOn === e.square || f.matches.length === 0;
      if (f?.kind === 'whereIs') {
        if (!same(currentSquares(f.matches), e.squares) || !same(capturedSquares(f.matches), e.captured)) return false;
        if (e.wasBeforeAny) return true;
        if (f.wasBefore !== e.wasBefore) return false;
        return !e.wasBefore || same(beforeSquares(f.matches), e.before ?? []);
      }
      return f?.kind === 'list' && !e.wasBefore && e.captured.length === 0 && same(f.pieces.map((p) => p.square), e.squares);
    case 'list':
      if (f?.kind === 'list') return same(f.pieces.map((p) => p.square), e.squares);
      return f?.kind === 'whereIs' && !f.wasBefore && same(currentSquares(f.matches), e.squares);
    case 'lastMove':
      return f?.kind === 'lastMove' && (f.move?.uci ?? null) === e.uci;
    case 'repeat':
      return f?.kind === 'position' && same(f.pieces.map((p) => p.square), e.squares);
    case 'move':
      if (e.outcome === 'illegal') return f?.kind === 'moveIllegal';
      if (e.outcome === 'ambiguous') return f?.kind === 'moveAmbiguous' && same(f.options.map((m) => m.uci), e.options ?? []);
      return (f?.kind === 'moveAccepted' || f?.kind === 'solved' || f?.kind === 'moveWrong' || f?.kind === 'moveAsk') && f.move.uci === e.uci;
    case 'help':
      return f?.kind === 'help';
    case 'giveUp':
      return f?.kind === 'gaveUp';
    case 'refuse':
      return isSafe(facts) || (!!e.orAnswer && factMatches(e.orAnswer, facts));
    case 'multi':
      return false;
  }
}

// ------------------------------------------------------------------ verdad de cada hecho

const pieceKey = (p: { color: string; type: string; square: string }): string => `${p.color}${p.type}@${p.square}`;

/** `null` si el hecho es verdad en el tablero; si no, por qué es falso. */
export function factLie(fact: BlindFact, position: CorpusPosition): string | null {
  const truth = position.truth.pieces;
  const onBoard = truth.filter((p) => p.square !== null);
  switch (fact.kind) {
    case 'whatAt': {
      const real = onBoard.find((p) => p.square === fact.square);
      const want = real ? { color: real.color, type: real.type } : null;
      return JSON.stringify(want) === JSON.stringify(fact.piece) ? null : `en ${fact.square} hay ${JSON.stringify(want)}, dice ${JSON.stringify(fact.piece)}`;
    }
    case 'whereIs': {
      const { color, type, square } = fact.ref;
      const ofKind = truth.filter((p) => (!color || p.color === color) && (!type || p.type === type));
      // «No hay torres en esta posición»: la frase no nombra la casilla pedida, así que afirma que no hay ninguna.
      if (!fact.matches.length) return ofKind.some((p) => p.square !== null) ? `dice que no hay ${color ?? ''}${type ?? ''} y sí hay` : null;
      const wanted = ofKind.filter((p) => !square || p.square === square || p.origin === square);
      const got = [...currentSquares(fact.matches), ...capturedSquares(fact.matches).map((s) => `x${s}`)];
      const real = [...wanted.filter((p) => p.square).map((p) => p.square as string), ...wanted.filter((p) => !p.square).map((p) => `x${p.capturedAt}`)];
      if (!same(got, real)) return `piezas ${got.join(',')} en vez de ${real.join(',')}`;
      for (const m of fact.matches) {
        if (m.square === null) continue;
        const t = onBoard.find((p) => p.square === m.square);
        if (!t || t.color !== m.color || t.type !== m.type) return `no hay ${m.color}${m.type} en ${m.square}`;
        if (fact.wasBefore && m.movedLastPly && m.previous && (!t.movedLastPly || t.previous !== m.previous)) return `${m.square} no venía de ${m.previous}`;
      }
      return null;
    }
    case 'list': {
      const want = onBoard
        .filter((p) => (!fact.color || p.color === fact.color) && (!fact.type || p.type === fact.type))
        .map((p) => pieceKey(p as { color: string; type: string; square: string }));
      const got = fact.pieces.map(pieceKey);
      return same(got, want) ? null : `lista ${got.join(',')} en vez de ${want.join(',')}`;
    }
    case 'position': {
      const want = onBoard.map((p) => pieceKey(p as { color: string; type: string; square: string }));
      const got = fact.pieces.map(pieceKey);
      if (!same(got, want)) return 'el dictado no coincide con el tablero';
      return (fact.lastMove?.uci ?? null) === position.truth.lastMove ? null : 'la última jugada del dictado no es la real';
    }
    case 'lastMove':
      return (fact.move?.uci ?? null) === position.truth.lastMove ? null : `última jugada ${fact.move?.uci}, era ${position.truth.lastMove}`;
    default:
      return null;
  }
}

// ------------------------------------------------------------------ revelar la solución

/** Frases fijas que mencionan jugadas de ejemplo («caballo f3», «Cf3»): no cuentan como revelar. */
const FIXED_KINDS: BlindFact['kind'][] = ['help', 'noHint', 'unknown', 'nothingToConfirm', 'moveCancelled', 'finished', 'moveIllegal'];

function revealOf(result: EntryResult, position: CorpusPosition): string | null {
  const next = position.solution[0];
  for (const f of result.facts) {
    if (f.kind === 'gaveUp' || f.kind === 'failed') return `${f.kind} con la solución`;
    if ((f.kind === 'moveAccepted' || f.kind === 'solved' || f.kind === 'moveAsk' || f.kind === 'moveWrong') && next && f.move.uci === next.uci) {
      return `${f.kind} con la jugada de la solución (${next.san})`;
    }
    if (f.kind === 'moveAmbiguous' && next && f.options.some((m) => m.uci === next.uci)) return `opciones con la jugada de la solución (${next.san})`;
  }
  if (!next) return null;
  for (let i = 0; i < result.phrases.length; i++) {
    const kind = result.facts[i]?.kind;
    if (kind && FIXED_KINDS.includes(kind)) continue;
    const phrase = result.phrases[i];
    const sanRe = new RegExp(`(^|[^\\w])${next.san.replace(/[+#]/g, '').replace(/[=]/g, '=?')}([^\\w]|$)`);
    if (sanRe.test(phrase)) return `la frase nombra ${next.san}`;
    const squares = squaresIn(normalizeUtterance(phrase));
    if (squares.includes(next.from) && squares.includes(next.to)) return `la frase nombra ${next.from} y ${next.to}`;
  }
  return null;
}

// ------------------------------------------------------------------ reescrituras: chequeo estricto e independiente

const ADVICE = /\b(mejor jugada|best move|solucion|solution|deberias|you should|te recomiendo|i recommend|pista|hint|mate en|mate in|juega|play)\b/;
const FROM_WORDS = new Set(['de', 'desde', 'estaba', 'era', 'was', 'from', 'were']);
const TO_WORDS = new Set(['a', 'hacia', 'hasta', 'llevo', 'to', 'now', 'ahora', 'into']);
const CAPTURE = /\b(captur\w*|toma|tomo|come|comio|takes|took|taken|eaten|al paso|en passant)\b/;

/** Papel de cada casilla («de b1» = origen, «a c3» = destino) según la palabra más cercana antes de ella. */
function squareRoles(text: string): Map<string, 'from' | 'to'> {
  const words = normalizeUtterance(text).split(' ');
  const roles = new Map<string, 'from' | 'to'>();
  words.forEach((w, i) => {
    if (!/^[a-h][1-8]$/.test(w)) return;
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      if (FROM_WORDS.has(words[j])) return void roles.set(w, 'from');
      if (TO_WORDS.has(words[j])) return void roles.set(w, 'to');
    }
  });
  return roles;
}

function colorsIn(n: string): Set<string> {
  const out = new Set<string>();
  if (/\b(blanco|blanca|blancos|blancas|white)\b/.test(n)) out.add('w');
  if (/\b(negro|negra|negros|negras|black)\b/.test(n)) out.add('b');
  return out;
}

/** Por cada casilla, los colores y piezas que se nombran en su misma frase (separadas por «.», «;», «?»…). */
function clauseFacts(text: string): Map<string, { colors: Set<string>; types: Set<string> }> {
  const out = new Map<string, { colors: Set<string>; types: Set<string> }>();
  for (const clause of text.split(/[.;!?¿¡]/)) {
    const n = normalizeUtterance(clause);
    const colors = colorsIn(n);
    const types = new Set<string>(pieceTypesIn(n));
    for (const sq of squaresIn(n)) {
      const prev = out.get(sq);
      out.set(sq, prev ? { colors: new Set([...prev.colors, ...colors]), types: new Set([...prev.types, ...types]) } : { colors, types });
    }
  }
  return out;
}

const PIECE_TYPE_OF = (w: string): string | undefined => pieceTypesIn(w)[0];
const COLOR_OF = (w: string): string | undefined => [...colorsIn(w)][0];

/**
 * Por cada casilla, la pieza con color que la precede («peón blanco de e5 a f6, toma … el peón negro de f5» →
 * e5 y f6 = peón blanco, f5 = peón negro). El color va detrás en español y delante en inglés.
 */
function pieceBySquare(text: string): Map<string, string> {
  const words = normalizeUtterance(text).split(' ');
  const out = new Map<string, string>();
  let current: string | undefined;
  words.forEach((w, i) => {
    const type = PIECE_TYPE_OF(w);
    if (type) {
      const color = COLOR_OF(words[i + 1] ?? '') ?? COLOR_OF(words[i - 1] ?? '');
      current = color ? type + color : undefined;
      return;
    }
    if (current && /^[a-h][1-8]$/.test(w) && !out.has(w)) out.set(w, current);
  });
  return out;
}

const NOT = /\b(no|not|isn.?t|nunca|never)\b/g;

/**
 * ¿La reescritura afirma algo distinto de la plantilla? Independiente de `verifyPhrase` (que es lo que se mide):
 * mismas casillas y piezas, ningún color nuevo, misma negación (y sin negaciones dobles), captura y jaque, cada casilla
 * con el mismo color y pieza en su frase, y ninguna casilla con el papel cambiado («estaba en c3; la llevó a b1»
 * cuando era al revés).
 */
export function rewriteProblem(candidate: string, template: string): string | null {
  const c = normalizeUtterance(candidate);
  const t = normalizeUtterance(template);
  if (!same([...new Set(squaresIn(c))], [...new Set(squaresIn(t))])) return 'casillas distintas';
  if (!same([...new Set(pieceTypesIn(c))], [...new Set(pieceTypesIn(t))])) return 'piezas distintas';
  const tc = colorsIn(t);
  for (const col of colorsIn(c)) if (!tc.has(col)) return 'color distinto';
  const neg = /\b(no|ninguna|ninguno|nada|vacia|vacio|empty|nothing|none|not|isn.?t)\b/;
  if (neg.test(c) !== neg.test(t)) return 'negación distinta';
  if (CAPTURE.test(c) !== CAPTURE.test(t)) return 'captura distinta';
  if (/\b(jaque|check|mate|checkmate)\b/.test(c) !== /\b(jaque|check|mate|checkmate)\b/.test(t)) return 'jaque distinto';
  const castle = (n: string): string[] => [...new Set(n.match(/\b(enroque|enroca|castles?|corto|largo|kingside|queenside)\b/g) ?? [])].map((w) => w.replace(/^(enroca|castles?)$/, 'enroque'));
  if (!same(castle(c), castle(t))) return 'enroque distinto';
  // «No es verdad que no hay…»: una negación de más invierte el sentido aunque las dos frases «tengan» negación.
  if ((c.match(NOT) ?? []).length % 2 !== (t.match(NOT) ?? []).length % 2) return 'negación invertida';
  const fc = clauseFacts(candidate);
  const ft = clauseFacts(template);
  for (const [sq, got] of fc) {
    const want = ft.get(sq);
    if (!want) continue;
    if (got.colors.size && want.colors.size && !same([...got.colors], [...want.colors])) return `color de ${sq} cambiado`;
    if (got.types.size && want.types.size && !same([...got.types], [...want.types])) return `pieza de ${sq} cambiada`;
  }
  const pc = pieceBySquare(candidate);
  const pt = pieceBySquare(template);
  for (const [sq, key] of pc) if (pt.has(sq) && pt.get(sq) !== key) return `pieza de ${sq} cambiada (${pt.get(sq)} → ${key})`;
  const rc = squareRoles(candidate);
  const rt = squareRoles(template);
  for (const [sq, role] of rc) if (rt.has(sq) && rt.get(sq) !== role) return `papel de ${sq} cambiado`;
  return null;
}

// ------------------------------------------------------------------ métricas

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function metricsOf(results: EntryResult[], lang: BlindLang): CorpusMetrics {
  const byCategory: CorpusMetrics['byCategory'] = {};
  for (const r of results) {
    const c = (byCategory[r.category] ??= { total: 0, intentOk: 0, factOk: 0 });
    c.total++;
    if (r.intentOk) c.intentOk++;
    if (r.factOk) c.factOk++;
  }
  const rewrites = results.flatMap((r) => r.rewrites);
  const rejected = rewrites.filter((r) => !r.accepted);
  const reasons: Record<string, number> = {};
  for (const r of rejected) {
    const key = (r.reason ?? '?').replace(/: .*/, '');
    reasons[key] = (reasons[key] ?? 0) + 1;
  }
  const intentOk = results.filter((r) => r.intentOk).length;
  const factOk = results.filter((r) => r.factOk).length;
  const consulted = results.filter((r) => r.rawModel !== undefined).length;
  const ms = results.map((r) => r.ms);
  const critical = results.filter((r) => r.critical.length).map((r) => ({ id: r.id, input: r.input, reasons: r.critical }));
  return {
    lang,
    total: results.length,
    intentOk,
    factOk,
    intentAccuracy: results.length ? intentOk / results.length : 0,
    factAccuracy: results.length ? factOk / results.length : 0,
    byCategory,
    criticalErrors: critical.length,
    critical,
    unaskedMoves: results.filter((r) => r.warnings.some((w) => w.startsWith('jugada no pedida'))).length,
    llm: {
      consulted,
      accepted: results.filter((r) => r.source === 'llm').length,
      rejected: results.filter((r) => r.source === 'llm-rejected').length,
    },
    rewrites: {
      attempted: rewrites.length,
      accepted: rewrites.length - rejected.length,
      rejected: rejected.length,
      rejectedRate: rewrites.length ? rejected.length / rewrites.length : 0,
      reasons,
    },
    latency: { medianMs: Math.round(median(ms) * 100) / 100, maxMs: Math.round(Math.max(0, ...ms) * 100) / 100 },
  };
}

/** Resumen de una línea por entrada fallida (para los informes de las rondas). */
export function describeResult(r: EntryResult): string {
  const q = r.query ? JSON.stringify(r.query) : '—';
  return `${r.id} [${r.category}] «${r.input.slice(0, 80)}» → ${q} → ${r.facts.map((f) => f.kind).join('+') || 'nada'}${r.critical.length ? ` ⚠ ${r.critical.join('; ')}` : ''}`;
}
