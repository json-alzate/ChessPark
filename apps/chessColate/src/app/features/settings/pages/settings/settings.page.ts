import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { IonContent, IonIcon, ModalController } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import {
  languageOutline,
  checkmarkOutline,
  settingsOutline,
  colorPaletteOutline,
  gridOutline,
  homeOutline,
  notificationsOutline,
  chevronForwardOutline,
  serverOutline,
  starOutline,
  informationCircleOutline,
  personCircleOutline,
  createOutline,
  logOutOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { NavbarComponent } from '@shared/components/navbar/navbar.component';
import { BoardOptionsPanelComponent } from '@shared/components/board-options/board-options-panel.component';
import { ProfileService } from '@core/account/profile.service';
import { LanguageService, SupportedLang } from '@core/app/language.service';
import { AnalyticsService } from '@core/analytics/analytics.service';
import { PuzzleStorageService } from '@features/training/services/puzzle-storage.service';
import { AppReviewService } from '@features/app-review/services/app-review.service';
import { GamesService } from '@features/games/services/games.service';
import { ProfileModalComponent } from '@shared/components/profile-modal/profile-modal.component';
import { countryFlag, countryName } from '@core/account/countries.util';
import { LogoutConfirmService } from '@core/account/logout-confirm.service';
import { Profile } from '@chesspark/models';

addIcons({
  languageOutline,
  checkmarkOutline,
  settingsOutline,
  colorPaletteOutline,
  gridOutline,
  homeOutline,
  notificationsOutline,
  chevronForwardOutline,
  serverOutline,
  starOutline,
  informationCircleOutline,
  personCircleOutline,
  createOutline,
  logOutOutline,
});

interface LanguageOption {
  code: SupportedLang;
  labelKey: string;
}

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: true,
  imports: [
    RouterLink,
    CommonModule,
    TranslocoPipe,
    IonContent,
    IonIcon,
    NavbarComponent,
    BoardOptionsPanelComponent,
  ],
})
export class SettingsPage implements OnInit, OnDestroy {
  private languageService = inject(LanguageService);
  private profileService = inject(ProfileService);
  private router = inject(Router);
  private analyticsService = inject(AnalyticsService);
  private puzzleStorageService = inject(PuzzleStorageService);
  private appReviewService = inject(AppReviewService);
  private gamesService = inject(GamesService);
  private modalController = inject(ModalController);
  private logoutConfirm = inject(LogoutConfirmService);

  readonly isNativePlatform = Capacitor.isNativePlatform();
  /** «Califícanos» solo con la app instalada (en web no hay ficha de tienda que abrir). */
  readonly canRateApp = this.appReviewService.canRateApp;

  currentLang: SupportedLang = this.languageService.getCurrentLang();
  isAuthenticated = false;
  /** Perfil con sesión, para la tarjeta de foto, apodo y país. */
  profile: Profile | null = null;
  /** La foto no cargó (p. ej. la de Google caducó): se muestra la inicial. */
  photoFailed = false;
  /**
   * Resumen de lo descargado ("124 archivos · 18,3 MB"), ya formateado para
   * interpolarlo en la traducción. `null` mientras se calcula.
   */
  storageSummary: { files: number; size: string } | null = null;

  // Mapea cada idioma disponible con su clave de traducción en COMMON.languages
  readonly languages: LanguageOption[] = [
    { code: 'en', labelKey: 'COMMON.languages.english' },
    { code: 'es', labelKey: 'COMMON.languages.spanish' },
  ];

  private profileSub?: Subscription;

  ngOnInit(): void {
    this.profileSub = this.profileService.profile$.subscribe((profile) => {
      this.isAuthenticated = !!profile;
      if (profile?.photoURL !== this.profile?.photoURL) {
        this.photoFailed = false;
      }
      this.profile = profile;
      // Mantener sincronizado el idioma activo con el del perfil cargado
      this.currentLang = this.languageService.getCurrentLang();
    });

    void this.loadStorageSummary();
  }

  /**
   * Calcula el resumen de almacenamiento sin bloquear la pantalla: si falla
   * (p. ej. sin IndexedDB) la fila se queda con el texto de carga en vez de
   * romper Ajustes.
   */
  private async loadStorageSummary(): Promise<void> {
    try {
      // Los paquetes de partidas ocupan tanto como los puzzles, así que el
      // resumen los cuenta juntos: si no, el número mentiría.
      const [puzzles, games] = await Promise.all([
        this.puzzleStorageService.getSummary(),
        this.gamesService.getStorageSummary(),
      ]);

      this.storageSummary = {
        files: puzzles.files + games.packs,
        size: this.puzzleStorageService.formatBytes(
          puzzles.sizeBytes + games.sizeBytes
        ),
      };
    } catch (error) {
      console.warn('[SettingsPage] No se pudo calcular el almacenamiento:', error);
    }
  }

  ngOnDestroy(): void {
    this.profileSub?.unsubscribe();
  }

  get profileInitial(): string {
    return (this.profile?.name || this.profile?.email || '?').charAt(0).toUpperCase();
  }

  get profileFlag(): string {
    return countryFlag(this.profile?.country);
  }

  get profileCountryName(): string {
    return this.profile?.country ? countryName(this.profile.country, this.currentLang) : '';
  }

  /** Abre la ventanita para cambiar foto, apodo y país. */
  async editProfile(): Promise<void> {
    const modal = await this.modalController.create({
      component: ProfileModalComponent,
      cssClass: 'profile-modal',
    });
    await modal.present();
  }

  goToHome(): void {
    this.router.navigate(['/home']);
  }

  goToReminders(): void {
    this.router.navigate(['/reminders']);
  }

  goToStorage(): void {
    this.router.navigate(['/settings/storage']);
  }

  goToCredits(): void {
    this.router.navigate(['/settings/credits']);
  }

  /**
   * Abre la ficha de la tienda para calificar. Es la vía manual: no pasa por
   * la tarjeta nativa, así que no tiene cuota ni espera de 90 días.
   */
  rateApp(): void {
    this.appReviewService.openStoreListing();
  }

  /** «Cerrar sesión», con la misma confirmación que el menú lateral. */
  logout(): void {
    void this.logoutConfirm.confirmAndLogout();
  }

  /**
   * Cambia el idioma de la app. Aplica al instante para todos (incl. invitados);
   * si hay sesión, además persiste el cambio en el perfil (Firestore + store).
   */
  async changeLanguage(lang: SupportedLang): Promise<void> {
    if (lang === this.currentLang) {
      return;
    }
    const from = this.currentLang;
    await this.languageService.setLanguage(lang);
    this.currentLang = lang;

    void this.analyticsService.logEvent('language_changed', { from, to: lang });

    if (this.isAuthenticated) {
      this.profileService.requestUpdateProfile({ lang });
    }
  }
}
