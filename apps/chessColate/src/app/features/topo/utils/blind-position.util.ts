import { Chess, Move, Square } from 'chess.js';

import {
  BlindColor,
  BlindMoveInfo,
  BlindPieceType,
  BlindWhereMatch,
  PieceRef,
  TrackedPiece,
} from '../models/topo.model';

/**
 * Oráculo de la posición: la única fuente de verdad de Topo.
 *
 * Envuelve `chess.js` y le añade lo que le falta: la **identidad** de cada pieza
 * (por dónde pasó, si la capturaron, cuándo se movió). Todo lo que la IA le diga al
 * usuario sale de aquí; el modelo de lenguaje nunca calcula posiciones.
 *
 * Sin Angular ni I/O: función pura sobre datos.
 */
export class BlindPosition {
  private chess: Chess;
  private pieces: TrackedPiece[] = [];
  private moves: BlindMoveInfo[] = [];

  constructor(fen: string) {
    this.chess = new Chess(fen);
    this.initPieces();
  }

  // ---------------------------------------------------------------- lectura

  get fen(): string {
    return this.chess.fen();
  }

  /** De quién es el turno. */
  get turn(): BlindColor {
    return this.chess.turn();
  }

  get isCheckmate(): boolean {
    return this.chess.isCheckmate();
  }

  get inCheck(): boolean {
    return this.chess.inCheck();
  }

  /** Tablas o mate: ya no hay jugadas. */
  get isGameOver(): boolean {
    return this.chess.isGameOver();
  }

  /** Jugadas hechas desde la posición inicial, en orden. */
  get history(): readonly BlindMoveInfo[] {
    return this.moves;
  }

  get lastMove(): BlindMoveInfo | null {
    return this.moves.length ? this.moves[this.moves.length - 1] : null;
  }

  /** Piezas que siguen en el tablero, ordenadas como se dictan: rey, dama, torre, alfil, caballo, peón. */
  onBoard(): { color: BlindColor; type: BlindPieceType; square: string }[] {
    return this.pieces
      .filter((p) => p.square !== null)
      .map((p) => ({ color: p.color, type: p.type, square: p.square as string }))
      .sort(comparePieces);
  }

  pieceAt(square: string): { color: BlindColor; type: BlindPieceType } | null {
    if (!/^[a-h][1-8]$/.test(square)) return null;
    const piece = this.chess.get(square as Square);
    return piece ? { color: piece.color, type: piece.type } : null;
  }

  pieceCount(): number {
    return this.pieces.filter((p) => p.square !== null).length;
  }

  /**
   * Piezas que encajan con una referencia, con su historia. Un rey o una dama
   * devuelven una sola; «la torre blanca» puede devolver dos.
   */
  find(ref: PieceRef): BlindWhereMatch[] {
    return this.pieces
      .filter((p) => !ref.color || p.color === ref.color)
      .filter((p) => !ref.type || p.type === ref.type)
      .filter((p) => !ref.square || p.square === ref.square || p.trail[0] === ref.square)
      .map((p) => this.toMatch(p))
      .sort((a, b) => comparePieces({ ...a, square: a.square ?? '' }, { ...b, square: b.square ?? '' }));
  }

  /** Jugadas legales en la posición actual. */
  legalMoves(): BlindMoveInfo[] {
    return this.chess.moves({ verbose: true }).map((m) => this.describe(m));
  }

  // ------------------------------------------------------------- escritura

  /**
   * Juega una jugada (UCI: `g1f3`, `e7e8q`). Devuelve su descripción o `null` si no es legal.
   * Actualiza la identidad de las piezas (captura, enroque, al paso, coronación).
   */
  playUci(uci: string): BlindMoveInfo | null {
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promotion = uci.length > 4 ? uci[4] : undefined;
    let move: Move;
    try {
      move = this.chess.move({ from, to, promotion });
    } catch {
      return null;
    }
    return this.afterMove(move);
  }

  // ------------------------------------------------------------- internos

  private initPieces(): void {
    const board = this.chess.board();
    board.forEach((row) =>
      row.forEach((cell) => {
        if (!cell) return;
        this.pieces.push({
          id: `${cell.color}${cell.type}@${cell.square}`,
          color: cell.color,
          type: cell.type,
          square: cell.square,
          trail: [cell.square],
          lastMovedPly: 0,
        });
      })
    );
  }

  private at(square: string): TrackedPiece | undefined {
    return this.pieces.find((p) => p.square === square);
  }

  private afterMove(move: Move): BlindMoveInfo {
    const ply = this.moves.length + 1;
    // Se busca antes de mover nada: en la casilla de origen solo está quien juega.
    const mover = this.at(move.from);

    // Captura: al paso, el peón capturado está en la columna de destino y la fila de origen.
    if (move.isEnPassant()) {
      const square = move.to[0] + move.from[1];
      const captured = this.at(square);
      if (captured) this.capture(captured, square, ply);
    } else if (move.captured) {
      const captured = this.at(move.to);
      if (captured) this.capture(captured, move.to, ply);
    }

    if (mover) {
      mover.square = move.to;
      mover.trail.push(move.to);
      mover.lastMovedPly = ply;
      if (move.promotion) {
        mover.type = move.promotion as BlindPieceType;
        mover.promotedOn = move.to;
        mover.promotedPly = ply;
      }
    }

    // Enroque: también se mueve la torre (ajedrez clásico: torre en la columna h o a).
    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const rank = move.from[1];
      const short = move.isKingsideCastle();
      const rook = this.at((short ? 'h' : 'a') + rank);
      if (rook) {
        const target = (short ? 'f' : 'd') + rank;
        rook.square = target;
        rook.trail.push(target);
        rook.lastMovedPly = ply;
      }
    }

    const info = this.describe(move);
    this.moves.push(info);
    return info;
  }

  private capture(piece: TrackedPiece, square: string, ply: number): void {
    piece.square = null;
    piece.capturedAt = square;
    piece.capturedPly = ply;
  }

  /** `chess.js` ya pone `+`/`#` en el SAN, también en las jugadas posibles (`moves({ verbose: true })`). */
  private describe(move: Move): BlindMoveInfo {
    return {
      san: move.san,
      color: move.color,
      piece: move.piece as BlindPieceType,
      from: move.from,
      to: move.to,
      captured: move.captured as BlindPieceType | undefined,
      promotion: move.promotion as BlindPieceType | undefined,
      castle: move.isKingsideCastle() ? 'k' : move.isQueensideCastle() ? 'q' : undefined,
      enPassant: move.isEnPassant(),
      check: /[+#]$/.test(move.san),
      checkmate: move.san.endsWith('#'),
      uci: move.from + move.to + (move.promotion ?? ''),
    };
  }

  private toMatch(p: TrackedPiece): BlindWhereMatch {
    // El recorrido solo guarda casillas ocupadas: la penúltima es la de antes de su última jugada.
    const previous = p.square !== null && p.trail.length > 1 ? p.trail[p.trail.length - 2] : undefined;
    const lastPly = this.moves.length;
    return {
      color: p.color,
      type: p.type,
      square: p.square,
      previous,
      origin: p.trail[0],
      capturedAt: p.capturedAt,
      movedLastPly: lastPly > 0 && p.lastMovedPly === lastPly,
      capturedLastPly: lastPly > 0 && p.capturedPly === lastPly,
      ...(p.promotedOn ? { promotedOn: p.promotedOn, promotedLastPly: lastPly > 0 && p.promotedPly === lastPly } : {}),
    };
  }
}

const TYPE_ORDER: Record<BlindPieceType, number> = { k: 0, q: 1, r: 2, b: 3, n: 4, p: 5 };

/** Orden de dictado: blancas primero, y dentro de cada color rey, dama, torre, alfil, caballo, peón. */
export function comparePieces(
  a: { color: BlindColor; type: BlindPieceType; square: string },
  b: { color: BlindColor; type: BlindPieceType; square: string }
): number {
  if (a.color !== b.color) return a.color === 'w' ? -1 : 1;
  if (a.type !== b.type) return TYPE_ORDER[a.type] - TYPE_ORDER[b.type];
  return a.square.localeCompare(b.square);
}
