import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonIcon, ModalController } from '@ionic/angular/standalone';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { cameraOutline, closeOutline, checkmarkCircle, alertCircleOutline } from 'ionicons/icons';

import { ProfileService } from '@core/account/profile.service';
import { NicknameTakenError } from '@core/account/profile.repository';
import { LanguageService } from '@core/app/language.service';
import { AnalyticsService } from '@core/analytics/analytics.service';
import { toAvatarJpeg } from '@core/account/avatar-image.util';
import { CountryOption, countryOptions, guessCountryFromDevice } from '@core/account/countries.util';

addIcons({ cameraOutline, closeOutline, checkmarkCircle, alertCircleOutline });

/** Apodo válido: 3 a 20 letras sin tilde, números o guion bajo. */
const NICKNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

type NicknameStatus = 'empty' | 'invalid' | 'checking' | 'available' | 'taken' | 'same' | 'error';

/**
 * Ventanita para armar o editar el perfil: foto, apodo (nickname) y país.
 *
 * Se abre sola una vez tras iniciar sesión si el usuario no tiene apodo
 * (`firstTime`, con «Ahora no»), y desde Ajustes cuando quiera cambiarlo.
 * Todo se guarda en el perfil de Firestore con `ProfileService`; la foto va a
 * Firebase Storage ya recortada a 256 px.
 *
 * Se cierra con `dismiss(true)` si guardó algo y `dismiss(false)` si no.
 */
@Component({
  selector: 'app-profile-modal',
  templateUrl: './profile-modal.component.html',
  standalone: true,
  imports: [FormsModule, IonIcon, TranslocoPipe],
})
export class ProfileModalComponent implements OnInit, OnDestroy {
  /** Primera vez tras iniciar sesión: saludo y opción de dejarlo para después. */
  @Input() firstTime = false;

  @ViewChild('photoInput') photoInput?: ElementRef<HTMLInputElement>;

  private modalController = inject(ModalController);
  private profileService = inject(ProfileService);
  private languageService = inject(LanguageService);
  private analyticsService = inject(AnalyticsService);

  readonly countries: CountryOption[] = countryOptions(this.languageService.getCurrentLang());

  nickname = '';
  country = '';
  /** Lo que se ve en el círculo: la foto nueva (sin subir) o la del perfil. */
  photoPreview = '';
  initial = '';

  nicknameStatus: NicknameStatus = 'empty';
  saving = false;
  /** Clave de traducción del error al guardar o al leer la foto. */
  errorKey = '';

  private originalNickname = '';
  private originalCountry = '';
  private pendingPhoto: Blob | null = null;
  private checkTimer?: ReturnType<typeof setTimeout>;
  /** Para descartar respuestas de una revisión vieja si el usuario siguió escribiendo. */
  private checkSeq = 0;

  ngOnInit(): void {
    const profile = this.profileService.getProfile;
    this.originalNickname = profile?.name ?? '';
    this.originalCountry = profile?.country ?? '';
    this.nickname = this.originalNickname;
    this.country = this.originalCountry || (this.firstTime ? guessCountryFromDevice() ?? '' : '');
    this.photoPreview = profile?.photoURL ?? '';
    this.initial = (profile?.name || profile?.email || '?').charAt(0).toUpperCase();
    this.nicknameStatus = this.nickname ? 'same' : 'empty';
  }

  ngOnDestroy(): void {
    clearTimeout(this.checkTimer);
    if (this.photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(this.photoPreview);
    }
  }

  /** Revisa el apodo mientras se escribe, con una pausa para no consultar en cada tecla. */
  onNicknameChange(value: string): void {
    this.nickname = value;
    this.errorKey = '';
    clearTimeout(this.checkTimer);
    const seq = ++this.checkSeq;
    const trimmed = value.trim();

    if (!trimmed) {
      this.nicknameStatus = 'empty';
      return;
    }
    if (!NICKNAME_PATTERN.test(trimmed)) {
      this.nicknameStatus = 'invalid';
      return;
    }
    if (trimmed === this.originalNickname) {
      this.nicknameStatus = 'same';
      return;
    }

    this.nicknameStatus = 'checking';
    this.checkTimer = setTimeout(async () => {
      try {
        const available = await this.profileService.isNicknameAvailable(trimmed);
        if (seq === this.checkSeq) {
          this.nicknameStatus = available ? 'available' : 'taken';
        }
      } catch (error) {
        console.warn('[ProfileModal] No se pudo revisar el apodo:', error);
        if (seq === this.checkSeq) {
          this.nicknameStatus = 'error';
        }
      }
    }, 400);
  }

  pickPhoto(): void {
    this.photoInput?.nativeElement.click();
  }

  async onPhotoSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.errorKey = '';
    try {
      const jpeg = await toAvatarJpeg(file);
      if (this.photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(this.photoPreview);
      }
      this.pendingPhoto = jpeg;
      this.photoPreview = URL.createObjectURL(jpeg);
    } catch (error) {
      console.warn('[ProfileModal] No se pudo leer la foto:', error);
      this.errorKey = 'USER_PROFILE.errors.photoUnreadable';
    }
  }

  /** Sin foto (o si la de Google deja de cargar) se muestra la inicial. */
  onPhotoError(): void {
    this.photoPreview = '';
  }

  /** Color de la línea de ayuda bajo el apodo. */
  get nicknameHintClass(): string {
    switch (this.nicknameStatus) {
      case 'invalid':
      case 'taken':
      case 'error':
        return 'text-error';
      case 'available':
        return 'text-success';
      default:
        return 'text-base-content/60';
    }
  }

  get nicknameChanged(): boolean {
    return this.nickname.trim() !== this.originalNickname;
  }

  get canSave(): boolean {
    if (this.saving) {
      return false;
    }
    const nicknameOk = this.nicknameStatus === 'available' || this.nicknameStatus === 'same';
    const hasChanges = this.nicknameChanged || this.country !== this.originalCountry || !!this.pendingPhoto;
    return nicknameOk && hasChanges;
  }

  async save(): Promise<void> {
    if (!this.canSave) {
      return;
    }
    this.saving = true;
    this.errorKey = '';
    try {
      // El apodo primero: es lo único que puede fallar porque otro lo tomó
      if (this.nicknameChanged) {
        await this.profileService.setNickname(this.nickname);
        this.originalNickname = this.nickname.trim();
      }
      if (this.pendingPhoto) {
        await this.profileService.setPhoto(this.pendingPhoto);
        this.pendingPhoto = null;
      }
      const changes: { country?: string; profileSetupSeen?: boolean } = {};
      if (this.country !== this.originalCountry) {
        changes.country = this.country;
      }
      if (this.firstTime) {
        changes.profileSetupSeen = true;
      }
      if (Object.keys(changes).length) {
        this.profileService.requestUpdateProfile(changes);
      }
      void this.analyticsService.logEvent('profile_updated', {
        first_time: this.firstTime,
        has_country: !!this.country,
      });
      await this.modalController.dismiss(true);
    } catch (error) {
      if (error instanceof NicknameTakenError) {
        this.nicknameStatus = 'taken';
      } else {
        console.warn('[ProfileModal] No se pudo guardar el perfil:', error);
        this.errorKey = 'USER_PROFILE.errors.saveFailed';
      }
    } finally {
      this.saving = false;
    }
  }

  /** «Ahora no» o la X: no se vuelve a abrir sola; queda en Ajustes. */
  async close(): Promise<void> {
    if (this.firstTime) {
      this.profileService.requestUpdateProfile({ profileSetupSeen: true });
    }
    await this.modalController.dismiss(false);
  }
}
