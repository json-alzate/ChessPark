import {
  Component,
  OnInit,
  Output,
  EventEmitter,
  Input,
  ViewChild,
  ElementRef,
  AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { Chessboard, ChessboardConfig } from 'cm-chessboard';
import { Markers } from 'cm-chessboard/src/extensions/markers/Markers.js';
import { CheckHighlight } from '../check-highlight/check-highlight';
import { withChessboardAppearance } from '../chessboard-factory/create-chessboard';
import { Chess, Color, Move, Square } from 'chess.js';

/** Cómo está la partida en el tablero de Chess960 tras cada jugada. */
export interface Chess960PositionState {
  /** FEN de la posición actual, con los enroques que quedan (X-FEN: KQkq). */
  fen: string;
  /** A quién le toca. */
  turn: Color;
  inCheck: boolean;
  isCheckmate: boolean;
  /** Ahogado, material insuficiente o 50 jugadas. */
  isDraw: boolean;
  /** Jugadas hechas desde la posición inicial (medias jugadas). */
  plies: number;
}

type CastleSide = 'k' | 'q';

/** Casilla de origen de cada torre que aún puede enrocar, por color y flanco. */
type CastlingRooks = Record<Color, Record<CastleSide, Square | null>>;

const FILES = 'abcdefgh';

/**
 * Tablero de análisis para posiciones de Chess960.
 *
 * Las jugadas alternan colores y las valida chess.js. chess.js no sabe enrocar en Chess960 (supone el rey en e1
 * y las torres en a1/h1), así que se carga siempre sin derechos de enroque y el enroque lo resuelve este
 * componente: se lleva el rey sobre su torre (o a g1/c1 si no es una jugada normal) y acaban en g1/f1 o c1/d1.
 */
@Component({
  selector: 'lib-chess960-board',
  imports: [CommonModule],
  templateUrl: './chess960-board.html',
  styleUrl: './chess960-board.css',
})
export class Chess960Board implements OnInit, AfterViewInit {
  @ViewChild('boardContainer') boardContainer!: ElementRef;

  /** Cada jugada normal (no se emite en el enroque: ver `positionChange`). */
  @Output() moveMade = new EventEmitter<Move>();
  /** Tras cada jugada, enroque incluido: la posición y a quién le toca. */
  @Output() positionChange = new EventEmitter<Chess960PositionState>();

  @Input() set boardConfig(config: ChessboardConfig) {
    this.config = { ...this.config, ...config };
    if (this.board) {
      this.setPosition(this.config.position as string);
    } else if (this.boardContainer) {
      this.buildBoard();
    }
  }

  private config: ChessboardConfig = {
    coordinates: false,
    responsive: true,
    position: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    assetsUrl: 'assets/cm-chessboard/assets/',
    style: {
      cssClass: 'chessboard-js',
      showCoordinates: true,
      pieces: {
        file: 'pieces/standard.svg',
      },
    },
    extensions: [{ class: Markers }, { class: CheckHighlight }],
  };

  private board: any = null;
  private chess = new Chess();
  private castlingRooks: CastlingRooks = emptyCastlingRooks();
  private plies = 0;

  ngOnInit() {}

  ngAfterViewInit() {
    if (!this.board) {
      this.buildBoard();
    }
  }

  async buildBoard() {
    if (!this.boardContainer) return;

    this.board = await new Chessboard(
      this.boardContainer.nativeElement as HTMLElement,
      withChessboardAppearance(this.config)
    );
    this.loadGame(this.config.position as string);

    this.board.enableMoveInput((event: any) => {
      switch (event.type) {
        case 'moveInputStarted':
          // Solo se levantan las piezas del color al que le toca, y nada con la partida terminada
          return (
            typeof event.piece === 'string' &&
            event.piece.startsWith(this.chess.turn()) &&
            !this.chess.isGameOver()
          );
        case 'validateMoveInput':
          return this.validateMove(event.squareFrom, event.squareTo, event.piece);
        case 'moveInputCanceled':
          break;
      }
      return true;
    });
  }

  private validateMove(source: Square, target: Square, piece: string): boolean {
    const color = this.chess.turn();
    if (!piece.startsWith(color)) return false;

    if (piece === `${color}k`) {
      // Enroque de Chess960: el rey se suelta sobre su propia torre
      const side = this.castleSideForRook(color, target);
      if (side) return this.castle(color, side);
    }

    let move: Move | null = null;
    try {
      move = this.chess.move({ from: source, to: target });
    } catch {
      try {
        // Coronación: siempre dama, para no frenar el estudio
        move = this.chess.move({ from: source, to: target, promotion: 'q' });
      } catch {
        move = null;
      }
    }

    if (!move) {
      // También vale llevar el rey a g1/c1 (g8/c8) si no era una jugada normal
      if (piece === `${color}k`) {
        const side = this.castleSideForKingTarget(color, target);
        if (side) return this.castle(color, side);
      }
      return false;
    }

    this.updateCastlingRights(move);
    this.afterMove();
    const done = move;
    setTimeout(() => this.moveMade.emit(done), 100);
    return true;
  }

  /** Carga una posición inicial: deshace las jugadas y recalcula los enroques. */
  public setPosition(position: string) {
    this.config = { ...this.config, position };
    this.loadGame(position);

    if (this.board) {
      this.board.setPosition(position, true);
    }
  }

  public changeOrientation(orientation: 'w' | 'b') {
    if (this.board) {
      this.board.setOrientation(orientation);
    }
  }

  getOrientation(): 'w' | 'b' {
    return this.board ? this.board.getOrientation() : 'w';
  }

  /** Gira el tablero. */
  public flip() {
    this.changeOrientation(this.getOrientation() === 'w' ? 'b' : 'w');
  }

  public isBoardReady(): boolean {
    return this.board !== null;
  }

  /** La posición actual y a quién le toca. */
  public getState(): Chess960PositionState {
    return {
      fen: this.currentFen(),
      turn: this.chess.turn(),
      inCheck: this.chess.inCheck(),
      isCheckmate: this.chess.isCheckmate(),
      isDraw: this.chess.isDraw() || this.chess.isStalemate(),
      plies: this.plies,
    };
  }

  /** FEN de la posición actual con los enroques de Chess960 que aún quedan (KQkq). */
  public currentFen(): string {
    const fields = this.chess.fen().split(' ');
    fields[2] = this.castlingField();
    return fields.join(' ');
  }

  // ---------------------------------------------------------------------------------------------
  // Enroque de Chess960
  // ---------------------------------------------------------------------------------------------

  private loadGame(fen: string): void {
    const fields = fen.trim().split(/\s+/);
    const castling = fields[2] ?? '-';
    // chess.js, sin enroques: los de Chess960 los lleva este componente
    const withoutCastling = [...fields];
    if (withoutCastling.length >= 3) withoutCastling[2] = '-';
    try {
      this.chess.load(withoutCastling.join(' '));
    } catch {
      // FEN no válido: se queda la posición anterior
      return;
    }
    this.castlingRooks = this.parseCastling(castling);
    this.plies = 0;
  }

  /**
   * Lee los enroques del FEN. Acepta KQkq (la torre más alejada de cada lado, como en X-FEN) y la
   * columna de la torre (Shredder-FEN: «HAha»).
   */
  private parseCastling(castling: string): CastlingRooks {
    const rooks = emptyCastlingRooks();
    if (!castling || castling === '-') return rooks;
    for (const char of castling) {
      const color: Color = char === char.toUpperCase() ? 'w' : 'b';
      const rank = color === 'w' ? '1' : '8';
      const king = this.kingSquare(color);
      if (!king || king[1] !== rank) continue;
      const kingFile = FILES.indexOf(king[0]);
      const lower = char.toLowerCase();
      let rookFile = -1;
      if (lower === 'k' || lower === 'q') {
        const step = lower === 'k' ? 1 : -1;
        for (let f = kingFile + step; f >= 0 && f < 8; f += step) {
          if (this.isRook(color, `${FILES[f]}${rank}` as Square)) rookFile = f;
        }
      } else if (FILES.includes(lower)) {
        rookFile = FILES.indexOf(lower);
      }
      if (rookFile < 0 || rookFile === kingFile) continue;
      const square = `${FILES[rookFile]}${rank}` as Square;
      if (!this.isRook(color, square)) continue;
      rooks[color][rookFile > kingFile ? 'k' : 'q'] = square;
    }
    return rooks;
  }

  private castlingField(): string {
    let field = '';
    if (this.castlingRooks.w.k) field += 'K';
    if (this.castlingRooks.w.q) field += 'Q';
    if (this.castlingRooks.b.k) field += 'k';
    if (this.castlingRooks.b.q) field += 'q';
    return field || '-';
  }

  private castleSideForRook(color: Color, target: Square): CastleSide | null {
    const rooks = this.castlingRooks[color];
    if (rooks.k === target) return 'k';
    if (rooks.q === target) return 'q';
    return null;
  }

  private castleSideForKingTarget(color: Color, target: Square): CastleSide | null {
    const rank = color === 'w' ? '1' : '8';
    if (target === `g${rank}` && this.castlingRooks[color].k) return 'k';
    if (target === `c${rank}` && this.castlingRooks[color].q) return 'q';
    return null;
  }

  /** Enroca si es legal: casillas libres, rey sin jaque y sin pasar por casillas atacadas. */
  private castle(color: Color, side: CastleSide): boolean {
    const rookFrom = this.castlingRooks[color][side];
    const kingFrom = this.kingSquare(color);
    if (!rookFrom || !kingFrom || !this.isRook(color, rookFrom)) return false;

    const rank = color === 'w' ? '1' : '8';
    const kingTo = `${side === 'k' ? 'g' : 'c'}${rank}` as Square;
    const rookTo = `${side === 'k' ? 'f' : 'd'}${rank}` as Square;
    const kingFile = FILES.indexOf(kingFrom[0]);
    const rookFile = FILES.indexOf(rookFrom[0]);

    // Todo lo que recorren el rey y la torre debe estar libre (salvo ellos dos)
    const span = (a: number, b: number) => {
      const files: number[] = [];
      for (let f = Math.min(a, b); f <= Math.max(a, b); f++) files.push(f);
      return files;
    };
    const mustBeEmpty = new Set([
      ...span(kingFile, FILES.indexOf(kingTo[0])),
      ...span(rookFile, FILES.indexOf(rookTo[0])),
    ]);
    for (const f of mustBeEmpty) {
      const square = `${FILES[f]}${rank}` as Square;
      if (square === kingFrom || square === rookFrom) continue;
      if (this.chess.get(square)) return false;
    }

    // El rey no puede estar en jaque ni pasar por (o caer en) una casilla atacada
    const enemy: Color = color === 'w' ? 'b' : 'w';
    if (this.chess.inCheck()) return false;
    for (const f of span(kingFile, FILES.indexOf(kingTo[0]))) {
      if (this.chess.isAttacked(`${FILES[f]}${rank}` as Square, enemy)) return false;
    }

    // Se aplica a mano: se mueven rey y torre y se pasa el turno
    const fields = this.chess.fen().split(' ');
    const placement = new Chess(`${fields[0]} w - - 0 1`, { skipValidation: true });
    placement.remove(kingFrom);
    placement.remove(rookFrom);
    placement.put({ type: 'k', color }, kingTo);
    placement.put({ type: 'r', color }, rookTo);
    const halfMoves = Number(fields[4] ?? 0) + 1;
    const fullMoves = Number(fields[5] ?? 1) + (color === 'b' ? 1 : 0);
    const next = [placement.fen().split(' ')[0], enemy, '-', '-', String(halfMoves), String(fullMoves)].join(' ');
    try {
      this.chess.load(next);
    } catch {
      return false;
    }

    this.castlingRooks[color] = { k: null, q: null };
    this.afterMove();
    return true;
  }

  private updateCastlingRights(move: Move): void {
    const color = move.color;
    if (move.piece === 'k') {
      this.castlingRooks[color] = { k: null, q: null };
    }
    // La torre se movió o la capturaron: ese enroque se pierde
    for (const c of ['w', 'b'] as Color[]) {
      for (const side of ['k', 'q'] as CastleSide[]) {
        const square = this.castlingRooks[c][side];
        if (square && (square === move.from || square === move.to)) {
          this.castlingRooks[c][side] = null;
        }
      }
    }
  }

  private afterMove(): void {
    this.plies++;
    const state = this.getState();
    setTimeout(() => {
      // Con el enroque, el rey cae sobre la torre: se pinta la posición de verdad
      this.board?.setPosition(this.chess.fen(), true);
      this.positionChange.emit(state);
    }, 100);
  }

  private kingSquare(color: Color): Square | null {
    for (const row of this.chess.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === color) return cell.square;
      }
    }
    return null;
  }

  private isRook(color: Color, square: Square): boolean {
    const piece = this.chess.get(square);
    return !!piece && piece.type === 'r' && piece.color === color;
  }
}

function emptyCastlingRooks(): CastlingRooks {
  return { w: { k: null, q: null }, b: { k: null, q: null } };
}
