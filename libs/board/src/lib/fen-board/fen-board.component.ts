import { Component, OnInit, Input, AfterViewInit, EventEmitter, Output, OnChanges, SimpleChanges, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Chessboard } from 'cm-chessboard';
import { createChessboard } from '../chessboard-factory/create-chessboard';
import { Markers } from 'cm-chessboard/src/extensions/markers/Markers.js';

import { Puzzle } from '@chesspark/models';
import { UidGeneratorService } from '@chesspark/common-utils';

/** Marcador de `highlightSquares` (un único objeto: cm-chessboard compara el tipo por referencia al quitarlo). */
const HIGHLIGHT_MARKER = { class: 'marker-square-highlight', slice: 'markerSquare' };

@Component({
  selector: 'lib-fen-board',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './fen-board.component.html',
  styleUrl: './fen-board.component.scss',
})
export class FenBoardComponent implements OnInit, AfterViewInit, OnChanges {
  @ViewChild('boardContainer', { static: false }) boardContainer!: ElementRef<HTMLDivElement>;

  @Input() fen!: string;
  @Input() firstMoveSquaresHighlight?: string[];
  @Input() puzzle?: Puzzle;
  /** Lado que se ve abajo. */
  @Input() orientation: 'w' | 'b' = 'w';
  /** Si se activa, tocar una casilla emite `squareSelect` con su nombre (p. ej. `e4`). */
  @Input() squareSelectable = false;
  /** Casillas resaltadas (p. ej. la que nombra la voz en Topo). Se repintan al cambiar el arreglo. */
  @Input() highlightSquares: readonly string[] = [];
  @Output() onPuzzleShowSolution = new EventEmitter<Puzzle>();
  @Output() squareSelect = new EventEmitter<string>();

  private board: Chessboard | null = null;
  public uid: string;
  private uidGenerator = new UidGeneratorService();

  constructor() {
    this.uid = this.uidGenerator.generateSimpleUid();
  }

  ngOnInit() {
  }

  ngAfterViewInit() {
    this.buildBoard();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['orientation'] && !changes['orientation'].firstChange && this.board) {
      this.board.setOrientation(this.orientation);
    }
    if (changes['highlightSquares'] && !changes['highlightSquares'].firstChange && this.board) {
      this.syncHighlights();
    }
    if (changes['squareSelectable'] && !changes['squareSelectable'].firstChange && this.board) {
      this.syncSquareSelect();
    }
    if (changes['fen'] && !changes['fen'].firstChange && this.board) {
      this.board.setPosition(this.fen);
      if (this.firstMoveSquaresHighlight && this.firstMoveSquaresHighlight.length >= 2) {
        this.showLastMove(this.firstMoveSquaresHighlight[0], this.firstMoveSquaresHighlight[1]);
      }
    }
  }

  buildBoard() {
    if (!this.boardContainer?.nativeElement || !this.fen) {
      return;
    }

    this.board = createChessboard(this.boardContainer.nativeElement, {
      highlightCheck: true,
      position: this.fen,
      ...(this.orientation === 'b' ? { orientation: this.orientation } : {}),
      extensions: [{ class: Markers }],
    });
    this.syncSquareSelect();
    this.syncHighlights();

    if (this.firstMoveSquaresHighlight && this.firstMoveSquaresHighlight.length >= 2) {
      this.showLastMove(this.firstMoveSquaresHighlight[0], this.firstMoveSquaresHighlight[1]);
    }
  }

  /** Pinta `highlightSquares` (y quita las de antes), sin tocar los demás marcadores. */
  private syncHighlights() {
    if (!this.board) {
      return;
    }
    this.board.removeMarkers(HIGHLIGHT_MARKER);
    for (const square of this.highlightSquares ?? []) {
      this.board.addMarker(HIGHLIGHT_MARKER, square);
    }
  }

  /** Activa o quita el toque de casilla según `squareSelectable`. */
  private syncSquareSelect() {
    if (!this.board) {
      return;
    }
    if (this.squareSelectable && !this.board.isSquareSelectEnabled()) {
      this.board.enableSquareSelect('pointerdown', (event: { square?: string | null }) => {
        if (event.square) {
          this.squareSelect.emit(event.square);
        }
      });
    } else if (!this.squareSelectable && this.board.isSquareSelectEnabled()) {
      this.board.disableSquareSelect('pointerdown');
    }
  }

  // Muestra la ultima jugada utilizando marcadores
  showLastMove(from: string, to: string) {
    if (!this.board) {
      return;
    }

    this.board.removeMarkers();
    if (from && to) {
      const marker = { id: 'lastMove', class: 'marker-square-green', slice: 'markerSquare' };
      this.board.addMarker(marker, from);
      this.board.addMarker(marker, to);
    }
  }

  onShowSolution() {
    if (this.puzzle) {
      this.onPuzzleShowSolution.emit(this.puzzle);
    }
  }
}

