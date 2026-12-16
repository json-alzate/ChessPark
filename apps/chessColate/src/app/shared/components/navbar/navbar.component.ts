import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IonIcon, ModalController, MenuController, ToastController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logoApple, logoGooglePlaystore } from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { LoginComponent } from '../login/login.component';
import { ProfileModalComponent } from '../profile-modal/profile-modal.component';
import { ProfileService } from '@core/account/profile.service';
import { Capacitor } from '@capacitor/core';
import { AuthService } from '@core/account/auth.service';
import { Profile } from '@chesspark/models';
import { Store, select } from '@ngrx/store';
import { AuthState, getIsInitialized } from '@chesspark/state';
import { STORE_LINKS } from '@core/app/store-links';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, IonIcon, RouterLink, TranslocoPipe],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit, OnDestroy {

  router = inject(Router);
  modalController = inject(ModalController);
  menuController = inject(MenuController);
  profileService = inject(ProfileService);
  authService = inject(AuthService);
  store = inject(Store<AuthState>);
  private toastController = inject(ToastController);
  private transloco = inject(TranslocoService);

  readonly isNativePlatform = Capacitor.isNativePlatform();

  constructor() {
    addIcons({ logoApple, logoGooglePlaystore });
  }

  profile: Profile | null = null;
  isAuthenticated = false;
  isInitialized = false;
  displayName = '';
  displayEmail = '';
  photoURL = '';

  private profileSubscription?: Subscription;
  private initSubscription?: Subscription;

  ngOnInit(): void {
    // Suscribirse al estado de inicialización desde Redux
    this.initSubscription = this.store.pipe(select(getIsInitialized)).subscribe(initialized => {
      this.isInitialized = initialized;
    });

    // Suscribirse al perfil del usuario
    this.profileSubscription = this.profileService.profile$.subscribe(profile => {
      this.profile = profile;
      this.isAuthenticated = !!profile;
      
      if (profile) {
        this.displayName = profile.name || '';
        this.displayEmail = this.truncateEmail(profile.email);
        this.photoURL = profile.photoURL || '';
      } else {
        this.displayName = '';
        this.displayEmail = '';
        this.photoURL = '';
      }
    });
  }

  ngOnDestroy(): void {
    this.profileSubscription?.unsubscribe();
    this.initSubscription?.unsubscribe();
  }

  /**
   * Trunca el email si es muy largo
   */
  truncateEmail(email: string): string {
    if (!email) return '';
    if (email.length > 20) {
      return email.substring(0, 17) + '...';
    }
    return email;
  }

  /** La foto del perfil no cargó (p. ej. la de Google caducó): se muestran las iniciales. */
  onPhotoError(): void {
    this.photoURL = '';
  }

  /**
   * Obtiene las iniciales del nombre o email
   */
  getInitials(): string {
    if (this.displayName) {
      return this.displayName.charAt(0).toUpperCase();
    }
    if (this.displayEmail) {
      return this.displayEmail.charAt(0).toUpperCase();
    }
    return '?';
  }

  openLoginModal() {
    this.modalController.create({
      component: LoginComponent,
      cssClass: 'login-modal',
      componentProps: {
        segmentEmailPassword: 'login'
      }
    }).then(modal => modal.present());
  }


  /** La foto y el nombre de la barra abren el perfil: foto, apodo y país. */
  async openProfile(): Promise<void> {
    const modal = await this.modalController.create({
      component: ProfileModalComponent,
      cssClass: 'profile-modal',
    });
    await modal.present();
  }

  /**
   * Abre el menú lateral
   */
  openSideMenu() {
    this.menuController.open('side-menu');
  }

  /**
   * Abre el menú de notificaciones
   */
  openNotificationsMenu() {
    this.menuController.open('notifications-menu');
  }

  /**
   * Navega a la página de donación
   */
  navigateToDonation() {
    this.router.navigate(['/donation']);
  }

  /**
   * Abre la ficha de la app en la tienda; si aún no está publicada, avisa «Próximamente».
   */
  async openStore(store: 'playStore' | 'appStore'): Promise<void> {
    const url = STORE_LINKS[store];
    if (url) {
      window.open(url, '_blank', 'noopener');
      return;
    }
    const toast = await this.toastController.create({
      message: this.transloco.translate('DOWNLOAD.stores.comingSoon'),
      duration: 2000,
      position: 'bottom',
    });
    await toast.present();
  }
}
