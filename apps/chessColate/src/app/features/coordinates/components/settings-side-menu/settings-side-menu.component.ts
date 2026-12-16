import { Component, Input, Output, EventEmitter, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { closeOutline, stopOutline, settingsOutline, lockClosedOutline } from 'ionicons/icons';

addIcons({ closeOutline, stopOutline, settingsOutline, lockClosedOutline });

export interface GameSettings {
  showCoordinates: boolean;
  showPieces: boolean;
  showRandomPieces: boolean;
  infiniteMode: boolean;
}

@Component({
  selector: 'app-settings-side-menu',
  templateUrl: './settings-side-menu.component.html',
  styleUrls: ['./settings-side-menu.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    TranslocoPipe,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
  ],
})
export class SettingsSideMenuComponent {
  @ViewChild(IonModal) modal!: IonModal;

  get isDesktop(): boolean {
    return window.innerWidth >= 1024;
  }
  
  @Input() settings: GameSettings = {
    showCoordinates: false,
    showPieces: false,
    showRandomPieces: false,
    infiniteMode: false,
  };
  @Input() appVersion = 'v1.0.2';
  /** Con una ronda en juego no se cambia nada: cambiaría las reglas a mitad de ronda (tablero y sonido van en «Opciones del tablero»). */
  @Input() isPlaying = false;

  @Output() settingsChange = new EventEmitter<GameSettings>();

  onSettingChange(setting: keyof GameSettings, value: boolean) {
    const newSettings = { ...this.settings, [setting]: value };
    
    // Si se desactiva mostrar piezas, también desactivar mostrar piezas aleatorias
    if (setting === 'showPieces' && !value) {
      newSettings.showRandomPieces = false;
    }
    
    // Si se activa mostrar piezas aleatorias, asegurar que mostrar piezas esté activado
    if (setting === 'showRandomPieces' && value) {
      newSettings.showPieces = true;
    }
    
    this.settingsChange.emit(newSettings);
  }

  onCheckboxChange(event: Event, setting: keyof GameSettings) {
    const target = event.target as HTMLInputElement;
    this.onSettingChange(setting, target?.checked || false);
  }



  dismiss() {
    this.modal.dismiss();
  }
}
