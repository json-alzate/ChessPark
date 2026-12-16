import { BlindColor, BlindFact, BlindLang, BlindMoveInfo, BlindPieceType, BlindQuery } from '../models/topo.model';
import { parseSpokenMove } from './blind-move-parser.util';
import { BlindPosition } from './blind-position.util';

/**
 * Una ronda de Topo: un puzzle jugado a ciegas.
 *
 * El primer movimiento del puzzle es «la jugada que se acaba de hacer» (la del rival); a partir de ahí el
 * usuario juega el color que mueve. Se acepta la jugada de la solución **o cualquier jaque mate**; si es
 * correcta, el rival responde con la siguiente jugada de la solución. Una jugada legal pero distinta, o
 * rendirse, termina la ronda y revela la solución. Preguntar no penaliza.
 *
 * Todas las respuestas son hechos (`BlindFact`) calculados aquí; las frases las pone `blind-phrases`.
 * Clase pura, sin Angular.
 */

export type BlindRoundState = 'playing' | 'solved' | 'failed' | 'gaveUp';

export interface BlindRoundOptions {
  /** Pedir «sí/no» antes de aplicar una jugada (para la voz, que confunde letras). */
  confirmMoves: boolean;
  lang: BlindLang;
}

export class BlindRound {
  readonly startFen: string;
  readonly playerColor: BlindColor;
  /** Piezas en la posición dictada. */
  readonly pieceCount: number;

  private position: BlindPosition;
  private solution: string[];
  private index = 1;
  private pending: BlindMoveInfo | null = null;
  private _state: BlindRoundState = 'playing';
  /** Preguntas hechas en la ronda (no penalizan; se muestran en el resumen). */
  questions = 0;

  constructor(fen: string, moves: string) {
    this.position = new BlindPosition(fen);
    this.solution = moves.trim().split(/\s+/);
    const first = this.position.playUci(this.solution[0]);
    if (!first) throw new Error(`Puzzle ilegal: ${this.solution[0]} en ${fen}`);
    this.startFen = this.position.fen;
    this.playerColor = this.position.turn;
    this.pieceCount = this.position.pieceCount();
  }

  get state(): BlindRoundState {
    return this._state;
  }

  get finished(): boolean {
    return this._state !== 'playing';
  }

  /** FEN actual (para revelar el tablero al terminar). */
  get fen(): string {
    return this.position.fen;
  }

  get history(): readonly BlindMoveInfo[] {
    return this.position.history;
  }

  get pendingMove(): BlindMoveInfo | null {
    return this.pending;
  }

  /** Piezas de la posición actual (solo para revelar el tablero al terminar). */
  pieces(): { color: BlindColor; type: BlindPieceType; square: string }[] {
    return this.position.onBoard();
  }

  /**
   * El dictado: la posición **final** (con la última jugada ya hecha) y, a lo último, esa jugada
   * («se acaba de jugar…») como información. Quien juega no tiene que aplicarla en su cabeza.
   */
  dictation(): BlindFact {
    return {
      kind: 'position',
      pieces: this.position.onBoard(),
      lastMove: this.position.lastMove ?? undefined,
      playerColor: this.playerColor,
    };
  }

  /** Responde a una consulta. Puede devolver varios hechos (p. ej. jugada equivocada + solución). */
  answer(query: BlindQuery, options: BlindRoundOptions): BlindFact[] {
    switch (query.kind) {
      case 'whatAt':
        this.questions++;
        return [{ kind: 'whatAt', square: query.square, piece: this.position.pieceAt(query.square) }];
      case 'whereIs': {
        this.questions++;
        let ref = query.piece;
        let matches = this.position.find(ref);
        let notFoundOn: string | undefined;
        // «¿dónde está el alfil de c4?» sin alfil que saliera de c4: se contesta dónde están los alfiles
        // (decir «no hay alfiles» sería falso).
        if (!matches.length && ref.square) {
          notFoundOn = ref.square;
          ref = { ...ref };
          delete ref.square;
          matches = this.position.find(ref);
        }
        return [{ kind: 'whereIs', wasBefore: query.wasBefore, ref, matches, ...(notFoundOn ? { notFoundOn } : {}) }];
      }
      case 'list': {
        this.questions++;
        const pieces = this.position
          .onBoard()
          .filter((p) => !query.color || p.color === query.color)
          .filter((p) => !query.type || p.type === query.type);
        return [{ kind: 'list', color: query.color, type: query.type, pieces }];
      }
      case 'lastMove':
        this.questions++;
        return [{ kind: 'lastMove', move: this.position.lastMove }];
      case 'repeat':
        this.questions++;
        return [this.dictation()];
      case 'help':
        return [{ kind: 'help' }];
      case 'noHint':
        return [{ kind: 'noHint' }];
      case 'unknown':
        return [{ kind: 'unknown' }];
      case 'giveUp':
        if (this.finished) return [{ kind: 'finished' }];
        this._state = 'gaveUp';
        this.pending = null;
        return [{ kind: 'gaveUp', solution: this.remainingSolution() }];
      case 'confirm':
        return this.confirm(query.yes);
      case 'move':
        return this.tryMove(query.text, options);
    }
  }

  /** Juega una jugada ya elegida (botón de una opción ambigua o confirmación). */
  play(move: BlindMoveInfo): BlindFact[] {
    if (this.finished) return [{ kind: 'finished' }];
    this.pending = null;
    const expected = this.solution[this.index];
    const correct = move.uci === expected || move.checkmate;
    if (!correct) {
      this._state = 'failed';
      return [{ kind: 'moveWrong', move }, { kind: 'failed', solution: this.remainingSolution() }];
    }

    const played = this.position.playUci(move.uci);
    if (!played) return [{ kind: 'moveIllegal', text: move.san }];
    this.index++;

    if (played.checkmate || this.index >= this.solution.length) {
      this._state = 'solved';
      return [{ kind: 'solved', move: played }];
    }

    const reply = this.position.playUci(this.solution[this.index]);
    this.index++;
    if (!reply || this.index >= this.solution.length) {
      // Un puzzle no debería acabar en jugada del rival; si pasa, cuenta como resuelto.
      this._state = 'solved';
      return [{ kind: 'solved', move: played }];
    }
    return [{ kind: 'moveAccepted', move: played, reply }];
  }

  private tryMove(text: string, options: BlindRoundOptions): BlindFact[] {
    if (this.finished) return [{ kind: 'finished' }];
    const parsed = parseSpokenMove(text, this.position.legalMoves(), options.lang);
    if (parsed.kind === 'illegal') return [{ kind: 'moveIllegal', text }];
    if (parsed.kind === 'ambiguous') return [{ kind: 'moveAmbiguous', options: parsed.options }];
    if (options.confirmMoves || parsed.guessed) {
      this.pending = parsed.move;
      return [{ kind: 'moveAsk', move: parsed.move }];
    }
    return this.play(parsed.move);
  }

  private confirm(yes: boolean): BlindFact[] {
    if (!this.pending) return [{ kind: 'nothingToConfirm' }];
    if (!yes) {
      this.pending = null;
      return [{ kind: 'moveCancelled' }];
    }
    return this.play(this.pending);
  }

  /**
   * Lo que quedaba de la solución desde la posición actual (jugadas del usuario y respuestas). Tras fallar o
   * rendirse la posición no cambia, así que es la solución que se revela.
   */
  remainingSolution(): BlindMoveInfo[] {
    const copy = new BlindPosition(this.position.fen);
    const out: BlindMoveInfo[] = [];
    for (const uci of this.solution.slice(this.index)) {
      const move = copy.playUci(uci);
      if (!move) break;
      out.push(move);
    }
    return out;
  }
}
