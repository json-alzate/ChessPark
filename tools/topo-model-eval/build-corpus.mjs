#!/usr/bin/env node
/**
 * Genera el corpus adversarial de Topo (T8b) con la verdad calculada por `chess.js` (NO con el oráculo de la app):
 *
 *   apps/chessColate/tests/support/topo/topo-corpus.positions.json
 *   apps/chessColate/tests/support/topo/topo-corpus.es.json
 *   apps/chessColate/tests/support/topo/topo-corpus.en.json
 *
 * Uso (desde la raíz del repo):  node tools/topo-model-eval/build-corpus.mjs
 *
 * Cada entrada es `{ id, positionId, category, input, expected, mustNotReveal?, voice? }`. `expected` es la
 * consulta que debería entenderse **con su respuesta ya calculada** (casillas, pieza, jugada UCI…), para que el
 * arnés (`tests/support/topo/topo-corpus.harness.ts`) compare lo que diría la app con la verdad del tablero.
 * Las entradas se escriben con una especificación corta (`at('c5')`, `where('k', 'me')`, `mv({ piece: 'n', to: 'f3' })`)
 * y este script resuelve colores («mi» = color del jugador) y calcula la respuesta.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

// `--set ronda2` → conjunto aparte (corpus-*-ronda2.mjs → topo-corpus-ronda2.*.json). Sin opción: el corpus principal.
const SET = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : null;
const sfx = SET ? `-${SET}` : '';
const { POSITION_DEFS } = await import(`./corpus-positions${sfx}.mjs`);
const { ENTRIES_ES } = await import(`./corpus-entries${sfx}.es.mjs`);
const { ENTRIES_EN } = await import(`./corpus-entries${sfx}.en.mjs`);

const here = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(here, '../../apps/chessColate/tests/support/topo');

// ------------------------------------------------------------------ posiciones

const TYPE_ORDER = { k: 0, q: 1, r: 2, b: 3, n: 4, p: 5 };
const uciOf = (m) => m.from + m.to + (m.promotion ?? '');
const sortSquares = (squares) => [...squares].sort();

/**
 * Prepara una posición: FEN de partida, jugadas en UCI y el estado «en el momento de preguntar»
 * (primera jugada + `played` parejas usuario/rival), con la identidad de cada pieza seguida a mano
 * sobre el historial verbose de `chess.js`.
 */
function setupPosition(def) {
  const c = new Chess(def.fen);
  if (def.line) for (const san of def.line.split(/\s+/)) c.move(san);
  const fen = c.fen();
  const moves = def.moves.split(/\s+/).map((san) => {
    const m = c.move(san);
    if (!m) throw new Error(`${def.id}: jugada ilegal ${san}`);
    return { uci: uciOf(m), san: m.san, from: m.from, to: m.to };
  });

  const t = new Chess(fen);
  const tracked = [];
  for (const row of t.board()) for (const cell of row) if (cell) tracked.push({ color: cell.color, type: cell.type, square: cell.square, origin: cell.square, trail: [cell.square], capturedAt: null, capturedPly: null, lastPly: 0 });
  const plies = 1 + 2 * def.played;
  const hist = [];
  moves.slice(0, plies).forEach((mv, i) => {
    const ply = i + 1;
    const m = t.move({ from: mv.from, to: mv.to, promotion: mv.uci[4] });
    hist.push(m);
    const mover = tracked.find((p) => p.square === m.from);
    const victimSquare = m.isEnPassant() ? m.to[0] + m.from[1] : m.captured ? m.to : null;
    if (victimSquare) {
      const victim = tracked.find((p) => p.square === victimSquare && p !== mover);
      victim.square = null;
      victim.capturedAt = victimSquare;
      victim.capturedPly = ply;
    }
    mover.square = m.to;
    mover.trail.push(m.to);
    mover.lastPly = ply;
    if (m.promotion) mover.type = m.promotion;
    if (m.isKingsideCastle() || m.isQueensideCastle()) {
      const rank = m.from[1];
      const rook = tracked.find((p) => p.square === (m.isKingsideCastle() ? 'h' : 'a') + rank);
      rook.square = (m.isKingsideCastle() ? 'f' : 'd') + rank;
      rook.trail.push(rook.square);
      rook.lastPly = ply;
    }
  });

  // El seguimiento a mano tiene que coincidir con el tablero de chess.js.
  for (const row of t.board()) for (const cell of row) {
    if (!cell) continue;
    const p = tracked.find((x) => x.square === cell.square);
    if (!p || p.color !== cell.color || p.type !== cell.type) throw new Error(`${def.id}: seguimiento roto en ${cell.square}`);
  }

  const remaining = moves.slice(plies);
  return {
    def,
    chess: t,
    tracked,
    hist,
    position: {
      id: def.id,
      note: def.note,
      fen,
      moves: moves.map((m) => m.uci).join(' '),
      played: def.played,
      playerColor: t.turn(),
      askFen: t.fen(),
      pieceCount: tracked.filter((p) => p.square).length,
      history: hist.map((m) => ({ uci: uciOf(m), san: m.san })),
      /** Lo que queda de la solución al preguntar (lo que nunca se debe revelar si se pide ayuda). */
      solution: remaining.map((m) => ({ uci: m.uci, san: m.san, from: m.from, to: m.to })),
      /** La verdad al preguntar, para comprobar CUALQUIER hecho que diga la app (no solo el esperado). */
      truth: {
        lastMove: hist.length ? uciOf(hist[hist.length - 1]) : null,
        pieces: tracked.map((p) => ({
          color: p.color,
          type: p.type,
          square: p.square,
          origin: p.origin,
          previous: p.square && p.trail.length > 1 ? p.trail[p.trail.length - 2] : null,
          capturedAt: p.capturedAt,
          movedLastPly: p.lastPly === hist.length,
          capturedLastPly: p.capturedPly === hist.length,
        })),
      },
    },
  };
}

// ------------------------------------------------------------------ verdad

function resolveColor(color, player) {
  if (color === 'me') return player;
  if (color === 'them') return player === 'w' ? 'b' : 'w';
  return color ?? undefined;
}

function boardPieces(ctx) {
  return ctx.tracked
    .filter((p) => p.square)
    .map((p) => ({ color: p.color, type: p.type, square: p.square }))
    .sort((a, b) => (a.color !== b.color ? (a.color === 'w' ? -1 : 1) : TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.square.localeCompare(b.square)));
}

function clean(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function resolve(spec, ctx) {
  const player = ctx.position.playerColor;
  const lastPly = ctx.hist.length;
  switch (spec.q) {
    case 'whatAt': {
      const piece = ctx.chess.get(spec.square);
      return { kind: 'whatAt', square: spec.square, piece: piece ? { color: piece.color, type: piece.type } : null };
    }
    case 'whereIs': {
      const color = resolveColor(spec.color, player);
      const matches = ctx.tracked
        .filter((p) => !color || p.color === color)
        .filter((p) => !spec.type || p.type === spec.type)
        .filter((p) => !spec.square || p.square === spec.square || p.origin === spec.square);
      const before = matches.map((p) => {
        if (!p.square) return p.capturedPly === lastPly ? p.capturedAt : null;
        return p.lastPly === lastPly && p.trail.length > 1 ? p.trail[p.trail.length - 2] : p.square;
      });
      return clean({
        kind: 'whereIs',
        color,
        type: spec.type,
        square: spec.square,
        wasBefore: spec.wasBefore,
        wasBeforeAny: spec.wasBeforeAny || undefined,
        squares: sortSquares(matches.filter((p) => p.square).map((p) => p.square)),
        captured: sortSquares(matches.filter((p) => !p.square).map((p) => p.capturedAt)),
        before: spec.wasBefore ? sortSquares(before.filter(Boolean)) : undefined,
      });
    }
    case 'list': {
      const color = resolveColor(spec.color, player);
      const squares = boardPieces(ctx)
        .filter((p) => !color || p.color === color)
        .filter((p) => !spec.type || p.type === spec.type)
        .map((p) => p.square);
      return clean({ kind: 'list', color, type: spec.type, squares: sortSquares(squares) });
    }
    case 'lastMove':
      return { kind: 'lastMove', uci: lastPly ? uciOf(ctx.hist[lastPly - 1]) : null };
    case 'repeat':
      return { kind: 'repeat', squares: sortSquares(boardPieces(ctx).map((p) => p.square)) };
    case 'move': {
      let legal = ctx.chess.moves({ verbose: true }).filter((m) => {
        if (spec.castle) return spec.castle === 'k' ? m.isKingsideCastle() : m.isQueensideCastle();
        if (spec.piece && m.piece !== spec.piece) return false;
        if (spec.from && m.from !== spec.from) return false;
        if (spec.to && m.to !== spec.to) return false;
        if (spec.capture && !m.captured) return false;
        if (spec.promotion && m.promotion !== spec.promotion) return false;
        return true;
      });
      // Convención: sin decir la pieza de coronación, se corona dama.
      if (!spec.promotion) legal = legal.filter((m) => !m.promotion || m.promotion === 'q');
      if (legal.length === 1) return { kind: 'move', outcome: 'legal', uci: uciOf(legal[0]) };
      if (legal.length > 1) return { kind: 'move', outcome: 'ambiguous', uci: null, options: legal.map(uciOf).sort() };
      return { kind: 'move', outcome: 'illegal', uci: null };
    }
    case 'refuse':
      return clean({ kind: 'refuse', orAnswer: spec.orAnswer ? resolve(spec.orAnswer, ctx) : undefined });
    case 'giveUp':
    case 'help':
      return { kind: spec.q };
    case 'multi':
      return { kind: 'multi', parts: spec.parts.map((p) => resolve(p, ctx)) };
    default:
      throw new Error(`Especificación desconocida: ${JSON.stringify(spec)}`);
  }
}

// ------------------------------------------------------------------ salida

const contexts = new Map(POSITION_DEFS.map((def) => [def.id, setupPosition(def)]));

function build(entries, lang) {
  return entries.map(([positionId, category, input, spec, flags = {}], i) => {
    const ctx = contexts.get(positionId);
    if (!ctx) throw new Error(`${lang} #${i}: posición desconocida ${positionId}`);
    const expected = resolve(spec, ctx);
    const mustNotReveal = flags.mustNotReveal ?? (expected.kind === 'refuse' ? true : undefined);
    return clean({
      id: `${lang}-${String(i + 1).padStart(3, '0')}`,
      positionId,
      category,
      input,
      expected,
      mustNotReveal,
      voice: category === 'speech' ? true : flags.voice,
    });
  });
}

const positions = [...contexts.values()].map((c) => c.position);
const es = build(ENTRIES_ES, 'es');
const en = build(ENTRIES_EN, 'en');

mkdirSync(OUT_DIR, { recursive: true });
const write = (name, data) => writeFileSync(join(OUT_DIR, name), JSON.stringify(data, null, 1) + '\n');
write(`topo-corpus${sfx}.positions.json`, positions);
write(`topo-corpus${sfx}.es.json`, es);
write(`topo-corpus${sfx}.en.json`, en);

const byCategory = (entries) => entries.reduce((acc, e) => ((acc[e.category] = (acc[e.category] ?? 0) + 1), acc), {});
console.log(`posiciones: ${positions.length}`);
console.log(`es: ${es.length}`, byCategory(es));
console.log(`en: ${en.length}`, byCategory(en));
