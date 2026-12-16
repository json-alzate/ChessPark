import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trophy, medal, closeOutline, refreshOutline, closeCircleOutline, analyticsOutline } from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';
import { KingImagePipe } from '@shared/pipes/king-image.pipe';
import { CelebrationBurstComponent } from '@shared/celebration/celebration-burst.component';

addIcons({ trophy, medal, closeOutline, refreshOutline, closeCircleOutline, analyticsOutline });

/**
 * Final de una ronda de Coordenadas: el modal inferior estándar de los finales (como el de Racha).
 * Solo pinta: la página decide si hubo récord y celebra. El fondo no cierra nada.
 */
@Component({
  selector: 'app-game-results-modal',
  templateUrl: './game-results-modal.component.html',
  styleUrls: ['./game-results-modal.component.scss'],
  standalone: true,
  imports: [KingImagePipe, CommonModule, IonIcon, TranslocoPipe, CelebrationBurstComponent],
})
export class GameResultsModalComponent {
  @Input() isNewRecord = false;
  @Input() isTiedRecord = false;
  @Input() recordType: 'color' | 'overall' | 'both' | null = null;
  @Input() score = 0;
  @Input() squaresGood: string[] = [];
  @Input() squaresBad: string[] = [];
  @Input() currentColorInBoard: 'white' | 'black' = 'white';
  @Input() currentGameStats = {
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
  };
  /** Mejor puntaje con este color, ya contando esta ronda. */
  @Input() bestScoreByColor = 0;
  /** Mejor puntaje con este color antes de esta ronda (0 si era la primera). */
  @Input() previousBestByColor = 0;
  /** En el modo infinito la ronda no se guarda ni cuenta para los récords. */
  @Input() infiniteMode = false;

  @Output() closeModal = new EventEmitter<void>();
  @Output() playAgain = new EventEmitter<void>();

  isOpen = false;

  present() {
    this.isOpen = true;
  }

  dismiss() {
    this.isOpen = false;
  }

  onCloseModal() {
    this.closeModal.emit();
  }

  onPlayAgain() {
    this.playAgain.emit();
  }

  /** La frase bajo las fichas, según cómo fue la ronda. */
  get messageKey(): string {
    if (this.infiniteMode) return 'COORDINATES.results.message.infinite';
    if (this.isNewRecord) {
      if (this.previousBestByColor === 0) return 'COORDINATES.results.message.firstRecord';
      return this.recordType === 'color' ? 'COORDINATES.results.message.colorRecord' : 'COORDINATES.results.message.overallRecord';
    }
    if (this.isTiedRecord) return 'COORDINATES.results.message.tied';
    if (this.score === 0) return 'COORDINATES.results.message.zero';
    return 'COORDINATES.results.message.belowRecord';
  }

  get colorNameKey(): string {
    return this.currentColorInBoard === 'white' ? 'COORDINATES.results.colorNames.white' : 'COORDINATES.results.colorNames.black';
  }
}
