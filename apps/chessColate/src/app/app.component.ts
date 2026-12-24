import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, inject } from '@angular/core';
import { Router, NavigationEnd, RouterLink, RouterLinkActive } from '@angular/router';
import { isSwipeBackAllowed } from '@core/app/swipe-back.util';
import { splitPaneWhen } from '@core/app/split-pane.util';
import { SideMenuService } from '@core/app/side-menu.service';
import { initializeApp } from 'firebase/app';
import { Subscription } from 'rxjs';
import { FirebaseCrashlytics } from '@capacitor-firebase/crashlytics';

// Ionic imports
import { addIcons } from 'ionicons';
import {
  homeOutline,
  gridOutline,
  extensionPuzzleOutline,
  flameOutline,
  repeatOutline,
  footstepsOutline,
  shuffleOutline,
  timeOutline,
  heartOutline,
  logOutOutline,
  closeOutline,
  checkmarkDoneOutline,
  notificationsOffOutline,
  notificationsOutline,
  chevronForwardOutline,
  checkmarkOutline,
  createOutline,
  globeOutline,
  downloadOutline,
  libraryOutline,
  settingsOutline,
  statsChartOutline,
  flashOutline,
  eyeOffOutline,
  chevronBackOutline,
  logInOutline,
} from 'ionicons/icons';
import {
  IonMenu,
  IonIcon,
  IonRouterOutlet,
  IonSplitPane,
  IonMenuToggle,
  ModalController,
  MenuController,
} from '@ionic/angular/standalone';

// Transloco
import { TranslocoPipe } from '@jsverse/transloco';

// Services
import { AuthService } from '@core/account/auth.service';
import { ProfileService } from '@core/account/profile.service';
import { LanguageService } from '@core/app/language.service';
import { UserRecordsService } from '@features/records/services/user-records.service';
import { FirestoreConnection } from '@core/firestore/firestore-connection.service';
import { PwaService } from '@core/app/pwa.service';
import { AnalyticsService } from '@core/analytics/analytics.service';
import { eloBucket, screenNameFromUrl } from '@core/analytics/analytics-events.util';
import { TrainingReminderService } from '@features/reminders/services/training-reminder.service';
import { RevenueCatService, LogLevel } from '@chesspark/revenuecat';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

// Models
import { Profile } from '@chesspark/models';

// RxJS
import { switchMap, filter } from 'rxjs/operators';

// Environment
import { environment } from '@environments/environment';
import { LoginComponent } from '@shared/components/login/login.component';
import { ProfileModalComponent } from '@shared/components/profile-modal/profile-modal.component';
import { countryFlag } from '@core/account/countries.util';
import { LogoutConfirmService } from '@core/account/logout-confirm.service';
import { Reto333LauncherService } from '@features/home/services/reto333-launcher.service';

interface MenuOption {
  title: string;
  icon: string;
  /** Pantalla a la que lleva (enlace real, se llega con el teclado). */
  route?: string;
  /** Lo que hace si no tiene pantalla propia (el Reto 333 arranca directamente). */
  action?: 'reto333';
  enabled: boolean;
  hideOnWeb?: boolean;
  /** Renderiza un separador visual encima de esta opción (inicio de grupo) */
  divider?: boolean;
  /** Clave de traducción del título del grupo; se muestra encima de la opción */
  section?: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  icon: string;
  color: string;
  time: string;
  read: boolean;
}

/** Usuario que entrega la autenticación al arrancar. */
type SessionUser = Parameters<ProfileService['checkProfile']>[0];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    IonMenu,
    IonIcon,
    IonRouterOutlet,
    IonSplitPane,
    IonMenuToggle,
    RouterLink,
    RouterLinkActive,
    TranslocoPipe,
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit, AfterViewInit, OnDestroy {
  title = 'chess-colate';

  readonly isNativePlatform = Capacitor.isNativePlatform();

  /**
   * Cuándo el menú lateral se queda fijo a la izquierda (escritorio, ≥1280 px). `false` en las pantallas de
   * juego a pantalla completa (ver `core/app/split-pane.util.ts`).
   */
  splitPaneWhen: string | false = false;

  /** Menú fijo de escritorio contraído a solo iconos (se recuerda en el dispositivo). */
  readonly sideMenu = inject(SideMenuService);

  /** Salida de rutas principal: se le apaga el gesto de volver en las pantallas con tablero. */
  @ViewChild(IonRouterOutlet) private routerOutlet?: IonRouterOutlet;

  router = inject(Router);
  authService = inject(AuthService);
  profileService = inject(ProfileService);
  private languageService = inject(LanguageService);
  firestoreConnection = inject(FirestoreConnection);
  pwaService = inject(PwaService);
  revenueCat = inject(RevenueCatService);
  analyticsService = inject(AnalyticsService);
  trainingReminderService = inject(TrainingReminderService);
  userRecordsService = inject(UserRecordsService);
  modalController = inject(ModalController);
  menuController = inject(MenuController);
  private logoutConfirm = inject(LogoutConfirmService);
  private reto333Launcher = inject(Reto333LauncherService);
  // Datos del usuario
  profile: Profile | null = null;
  isAuthenticated = false;
  displayName = '';
  displayEmail = '';
  photoURL = '';
  /** Bandera emoji del país del perfil (vacía si no eligió). */
  countryFlag = '';
  version = environment.version;
  /** La ventanita de «arma tu perfil» ya se abrió en esta sesión. */
  private profilePromptShown = false;

  // Opciones del menú
  // Organizadas por grupos lógicos (separados por `divider`), los mismos que el inicio
  // (ver docs/decisions/0001-orden-menu-lateral.md):
  //  1. Inicio
  //  2. Entrenar (núcleo de la app): descubrir → crear → revisar
  //  3. Estudio
  //  4. Retos: todos los modos de juego sueltos
  //  5. App y cuenta
  menuOptions: MenuOption[] = [
    // --- Inicio ---
    {
      title: 'MENU.navigation.home',
      icon: 'home-outline',
      route: '/home',
      enabled: true,
    },

    // --- Entrenar ---
    {
      title: 'PUBLIC_PLANS.title',
      icon: 'globe-outline',
      route: '/puzzles/public-plans',
      enabled: true,
      divider: true,
      section: 'MENU.sections.train',
    },
    {
      title: 'CUSTOM_PLANS.listTitle',
      icon: 'create-outline',
      route: '/puzzles/custom-plans',
      enabled: true,
    },
    {
      title: 'PLANS_HISTORY.title',
      icon: 'time-outline',
      route: '/puzzles/plans-history',
      enabled: true,
    },

    // --- Estudio ---
    {
      title: 'MENU.navigation.analytics',
      icon: 'stats-chart-outline',
      route: '/analytics',
      enabled: true,
      divider: true,
      section: 'MENU.sections.study',
    },
    {
      title: 'GAMES.title',
      icon: 'library-outline',
      route: '/games',
      enabled: true,
    },

    // --- Retos ---
    {
      title: 'STREAK.title',
      icon: 'flame-outline',
      route: '/streak',
      enabled: true,
      divider: true,
      section: 'MENU.sections.challenges',
    },
    {
      title: 'WOODPECKER.title',
      icon: 'repeat-outline',
      route: '/woodpecker',
      enabled: true,
    },
    {
      title: 'CHESS_RUNNER.title',
      icon: 'footsteps-outline',
      route: '/chess-runner',
      enabled: true,
    },
    {
      title: 'MENU.navigation.reto333',
      icon: 'flash-outline',
      action: 'reto333',
      enabled: true,
    },
    {
      title: 'TOPO.title',
      icon: 'eye-off-outline',
      route: '/topo',
      enabled: true,
    },
    {
      title: 'MENU.navigation.coordinates',
      icon: 'grid-outline',
      route: '/coordinates',
      enabled: true,
    },
    {
      title: 'KNIGHT_TOUR.title',
      icon: 'extension-puzzle-outline',
      route: '/knight-tour',
      enabled: true,
    },
    {
      title: 'CHESS960.title',
      icon: 'shuffle-outline',
      route: '/chess960',
      enabled: true,
    },

    // --- App y cuenta ---
    {
      title: 'SETTINGS.title',
      icon: 'settings-outline',
      route: '/settings',
      enabled: true,
      divider: true,
      section: 'MENU.sections.account',
    },
    // Los recordatorios se acceden desde Ajustes (fila bajo Idioma), no desde
    // el menú lateral, para no cargar la navegación principal.
    {
      title: 'APP.components.donate',
      icon: 'heart-outline',
      route: '/donation',
      enabled: true,
      hideOnWeb: true,
    },
  ];

  // Notificaciones
  notifications: Notification[] = [
    // {
    //   id: '1',
    //   title: 'Nuevo puzzle disponible',
    //   message: 'Se ha agregado un nuevo puzzle de nivel intermedio',
    //   icon: 'extension-puzzle-outline',
    //   color: 'primary',
    //   time: 'Hace 2 horas',
    //   read: false
    // },
  ];

  private profileSubscription?: Subscription;
  private routerSubscription?: Subscription;

  constructor() {
    addIcons({
      'home-outline': homeOutline,
      'grid-outline': gridOutline,
      'library-outline': libraryOutline,
      'extension-puzzle-outline': extensionPuzzleOutline,
      'flame-outline': flameOutline,
      'repeat-outline': repeatOutline,
      'footsteps-outline': footstepsOutline,
      'shuffle-outline': shuffleOutline,
      'time-outline': timeOutline,
      'heart-outline': heartOutline,
      'log-out-outline': logOutOutline,
      'close-outline': closeOutline,
      'checkmark-done-outline': checkmarkDoneOutline,
      'notifications-off-outline': notificationsOffOutline,
      'notifications-outline': notificationsOutline,
      'chevron-forward-outline': chevronForwardOutline,
      'checkmark-outline': checkmarkOutline,
      'create-outline': createOutline,
      'globe-outline': globeOutline,
      'download-outline': downloadOutline,
      'settings-outline': settingsOutline,
      'stats-chart-outline': statsChartOutline,
      'flash-outline': flashOutline,
      'eye-off-outline': eyeOffOutline,
      'chevron-back-outline': chevronBackOutline,
      'log-in-outline': logInOutline,
    });
    this.initApp();
  }

  ngAfterViewInit(): void {
    // La primera navegación puede terminar antes de que exista la salida de rutas
    this.updateSwipeBack(this.router.url);
  }

  /** En las pantallas con tablero, deslizar desde el borde izquierdo no debe sacar al usuario de la partida. */
  private updateSwipeBack(url: string): void {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = isSwipeBackAllowed(url);
    }
  }

  ngOnInit(): void {
    this.splitPaneWhen = splitPaneWhen(this.router.url);

    // Screen tracking: registrar cada cambio de ruta como screen_view.
    // GA4 no capta la navegación SPA dentro de una sola Activity/ViewController.
    this.routerSubscription = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.analyticsService.logScreenView(screenNameFromUrl(e.urlAfterRedirects));
        this.updateSwipeBack(e.urlAfterRedirects);
        this.splitPaneWhen = splitPaneWhen(e.urlAfterRedirects);
      });

    // Suscribirse al perfil del usuario
    this.profileSubscription = this.profileService.profile$.subscribe(
      (profile) => {
        this.profile = profile;
        this.isAuthenticated = !!profile;
        // Segmentación de la analítica: con o sin sesión y tramo de elo (solo se envían si cambian)
        void this.analyticsService.setUserProperty('signed_in', profile ? 'yes' : 'no');
        void this.analyticsService.setUserProperty('elo_bucket', eloBucket(profile?.elo));

        if (profile) {
          this.displayName = profile.name || '';
          this.displayEmail = this.truncateEmail(profile.email);
          this.photoURL = profile.photoURL || '';
          this.countryFlag = countryFlag(profile.country);
        } else {
          this.displayName = '';
          this.displayEmail = '';
          this.photoURL = '';
          this.countryFlag = '';
          // Otro usuario que entre en esta sesión también debe ver la ventanita
          this.profilePromptShown = false;
        }
      }
    );
  }

  ngOnDestroy(): void {
    this.profileSubscription?.unsubscribe();
    this.routerSubscription?.unsubscribe();
    this.clearRetryListener();
  }

  async initApp() {
    // Inicializar Firebase
    await this.initFirebase();

    // Recordatorio de entrenamiento: listeners de tap/resume y reprogramación.
    // Temprano para capturar el tap de una notificación en arranque en frío.
    // (no-op en web)
    await this.trainingReminderService.init();

    // Hide splash screen after initialization
    if (Capacitor.isNativePlatform()) {
      await SplashScreen.hide();
    }
  }

  async initFirebase() {
    // Inicializar Firebase
    initializeApp(environment.firebase);

    // Observabilidad: habilitar Analytics/Crashlytics tras inicializar Firebase.
    // Analytics web necesita el firebase app ya inicializado.
    await this.analyticsService.setEnabled(environment.analyticsEnabled);
    // El idioma se fija antes que Firebase (main.ts): en web hay que reenviarlo ahora
    void this.analyticsService.setUserProperty('app_lang', this.languageService.getCurrentLang());
    if (Capacitor.isNativePlatform()) {
      try {
        await FirebaseCrashlytics.setEnabled({ enabled: environment.crashlyticsEnabled });
      } catch (error) {
        console.warn('[Crashlytics] setEnabled falló:', error);
      }
    }

    // Inicializar el servicio de autenticación
    await this.authService.init();

    // Inicializar Firestore
    await this.firestoreConnection.init();

    // Inicializar RevenueCat en segundo plano: no debe bloquear el ocultado
    // del splash ni la carga del home (el SDK nativo tarda en responder)
    this.initRevenueCat();

    // Escuchar el estado del usuario - login/logout
    this.authService
      .getAuthState()
      .pipe(
        switchMap(async (dataAuth) => {
          console.log('Auth state changed:', dataAuth);

          if (dataAuth) {
            // Usuario autenticado - cargar lo suyo sin dejar el inicio colgado de la red
            await this.waitForUserSession(dataAuth);
          } else {
            // Usuario no autenticado - limpiar perfil
            await this.profileService.clearProfile();
            // Desasociar la analítica del usuario anterior
            await this.analyticsService.setUserId(null);
            if (Capacitor.isNativePlatform()) {
              try { await FirebaseCrashlytics.setUserId({ userId: '' }); } catch { /* no-op */ }
            }
          }

          // Marcar como inicializado después de procesar el perfil
          this.authService.markAsInitialized();
          return dataAuth;
        })
      )
      .subscribe();
  }

  /**
   * Cuánto espera el arranque a la red para cargar al usuario. Pasado ese tiempo el inicio se pinta con lo
   * que haya en el dispositivo y lo que falte sigue cargando por detrás: una red lenta o caída no puede
   * dejar la pantalla en «Cargando…» para siempre.
   */
  private readonly SESSION_LOAD_WAIT_MS = 6_000;

  /** Escucha de `online` pendiente para reintentar la carga del usuario; una sola a la vez. */
  private retryOnlineListener: (() => void) | null = null;

  private async waitForUserSession(dataAuth: SessionUser): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, this.SESSION_LOAD_WAIT_MS);
    });
    await Promise.race([this.loadUserSession(dataAuth), timeout]);
    clearTimeout(timer);
  }

  /**
   * Perfil, récords, tienda y analítica del usuario, en ese orden. Un fallo (sin conexión, Firestore
   * caído) no se propaga: rechazar aquí mataría el flujo de sesión entero y la app no volvería a
   * inicializarse. Se avisa y se reintenta cuando vuelva la conexión.
   */
  private async loadUserSession(dataAuth: SessionUser): Promise<void> {
    try {
      // Usuario autenticado - obtener o crear perfil
      await this.profileService.checkProfile(dataAuth);
      // Sin apodo todavía: ofrecer armar el perfil (sin esperar, no frena el arranque)
      void this.maybeAskForProfile();
      // Récords del Reto 333 y de la Racha: fusionar lo del dispositivo
      // con lo del perfil antes de marcar la app como inicializada, para
      // que el inicio ya pinte las marcas buenas
      await this.userRecordsService.syncFromProfile();
      // Reconfigurar RevenueCat con el nuevo user ID
      await this.configureRevenueCatUser(dataAuth.uid);
      // Correlacionar analítica/crashes con el usuario (UID, nunca email)
      await this.analyticsService.setUserId(dataAuth.uid);
      if (Capacitor.isNativePlatform()) {
        try { await FirebaseCrashlytics.setUserId({ userId: dataAuth.uid }); } catch { /* no-op */ }
      }
    } catch (error) {
      console.warn('No se pudo cargar al usuario; se reintenta al volver la conexión:', error);
      this.retryUserSessionWhenOnline(dataAuth);
    }
  }

  private retryUserSessionWhenOnline(dataAuth: SessionUser): void {
    if (this.retryOnlineListener) {
      return;
    }
    this.retryOnlineListener = () => {
      this.clearRetryListener();
      void this.loadUserSession(dataAuth);
    };
    window.addEventListener('online', this.retryOnlineListener);
  }

  private clearRetryListener(): void {
    if (this.retryOnlineListener) {
      window.removeEventListener('online', this.retryOnlineListener);
      this.retryOnlineListener = null;
    }
  }

  /**
   * Inicializa RevenueCat
   */
  async initRevenueCat() {
    try {
      // Obtener API Key de RevenueCat dependiendo de la plataforma
      let revenueCatApiKey = '';

      if (!Capacitor.isNativePlatform()) {
        revenueCatApiKey = (environment as any).revenueCatApiKeyWeb || '';
      } else if (Capacitor.getPlatform() === 'ios') {
        revenueCatApiKey = (environment as any).revenueCatApiKeyIos || '';
      } else {
        revenueCatApiKey = (environment as any).revenueCatApiKeyAndroid || '';
      }

      if (!revenueCatApiKey) {
        console.warn('RevenueCat API Key no configurada en environment');
        return;
      }

      // Obtener el user ID del usuario autenticado si existe
      const userId = this.profile?.uid || undefined;

      // Inicializar RevenueCat (funciona tanto en web como móvil)
      // En web usará API REST, en móvil usará SDK nativo
      await this.revenueCat.initialize(revenueCatApiKey, userId);

      // Configurar logging en desarrollo (solo en móvil)
      if (!environment.production && Capacitor.isNativePlatform()) {
        this.revenueCat.setLogLevel(LogLevel.DEBUG);
      }

      if (Capacitor.isNativePlatform()) {
        console.log('RevenueCat inicializado correctamente (SDK nativo)');
      } else {
        console.log(
          'RevenueCat inicializado correctamente (API REST para web)'
        );
      }
    } catch (error: unknown) {
      console.error('Error al inicializar RevenueCat:', error);
    }
  }

  /**
   * Configura el usuario en RevenueCat cuando se autentica
   */
  async configureRevenueCatUser(userId: string) {
    try {
      if (this.revenueCat) {
        // Configurar usuario (funciona tanto en web como móvil)
        await this.revenueCat.configure(userId);
        console.log('RevenueCat configurado para usuario:', userId);

        // Verificar si el usuario tiene una suscripción activa (donación recurrente)
        // Usar el entitlement ID configurado en RevenueCat Dashboard
        // Por defecto usamos 'donation' pero puede ser cualquier ID configurado
        const entitlementId = 'donation'; // Cambiar según el entitlement ID configurado en RevenueCat

        try {
          const isSubscribed = await this.revenueCat.checkSubscriptionStatus(
            entitlementId
          );

          if (isSubscribed) {
            console.log('Usuario tiene suscripción activa:', entitlementId);
            // Aquí puedes actualizar el estado del usuario o el perfil si es necesario
            // Por ejemplo: this.profileService.updateSubscriptionStatus(true);
          } else {
            console.log('Usuario no tiene suscripción activa');
          }
        } catch (subscriptionError: unknown) {
          // No bloquear el flujo si hay error al verificar suscripción
          console.warn('Error al verificar suscripción:', subscriptionError);
        }
      }
    } catch (error: unknown) {
      console.error('Error al configurar usuario en RevenueCat:', error);
    }
  }

  /**
   * Trunca el email si es muy largo
   */
  truncateEmail(email: string): string {
    if (!email) return '';
    if (email.length > 25) {
      return email.substring(0, 22) + '...';
    }
    return email;
  }

  /**
   * Obtiene las iniciales del nombre o email
   */
  getInitials(): string {
    if (this.displayName) {
      const names = this.displayName.split(' ');
      if (names.length >= 2) {
        return (names[0].charAt(0) + names[1].charAt(0)).toUpperCase();
      }
      return this.displayName.charAt(0).toUpperCase();
    }
    if (this.displayEmail) {
      return this.displayEmail.charAt(0).toUpperCase();
    }
    return '?';
  }

  /**
   * Abre una vez la ventanita de foto, apodo y país si el usuario aún no tiene
   * apodo y no la ha visto (`profileSetupSeen`). Espera a que se cierre
   * cualquier otra ventanita abierta (el login cerrándose, el onboarding).
   */
  private async maybeAskForProfile(): Promise<void> {
    const needsProfile = () => {
      const profile = this.profileService.getProfile;
      return !!profile?.uid && !profile.name && !profile.profileSetupSeen;
    };
    if (this.profilePromptShown || !needsProfile()) {
      return;
    }
    this.profilePromptShown = true;

    let top = await this.modalController.getTop();
    while (top) {
      await top.onDidDismiss();
      top = await this.modalController.getTop();
    }
    if (!needsProfile()) {
      return;
    }

    const modal = await this.modalController.create({
      component: ProfileModalComponent,
      cssClass: 'profile-modal',
      componentProps: { firstTime: true },
      backdropDismiss: false,
    });
    await modal.present();
  }

  /** La cabecera del menú (foto y nombre) abre el perfil, como la de la barra (que se oculta con el menú fijo). */
  async openProfile(): Promise<void> {
    await this.menuController.close('side-menu');
    const modal = await this.modalController.create({
      component: ProfileModalComponent,
      cssClass: 'profile-modal',
    });
    await modal.present();
  }

  /** La foto del perfil no cargó (p. ej. la de Google caducó): se muestran las iniciales. */
  onPhotoError(): void {
    this.photoURL = '';
  }

  openLoginModal() {
    this.modalController
      .create({
        component: LoginComponent,
        cssClass: 'login-modal',
        componentProps: {
          segmentEmailPassword: 'login',
        },
      })
      .then((modal) => modal.present());
  }

  /** Tras tocar una opción con enlace: el enlace navega y el menú se cierra. */
  closeSideMenu() {
    void this.menuController.close('side-menu');
  }

  /** Una opción sin pantalla propia: cierra el menú y hace lo suyo. */
  async runMenuAction(action: MenuOption['action']) {
    await this.menuController.close('side-menu');
    if (action === 'reto333') {
      await this.reto333Launcher.start();
    }
  }

  /** «Cerrar sesión»: pide confirmación (la misma que en Ajustes) y cierra el menú. */
  async logout() {
    await this.menuController.close('side-menu');
    await this.logoutConfirm.confirmAndLogout();
  }

  /**
   * Marca una notificación como leída
   */
  markAsRead(notificationId: string) {
    const notification = this.notifications.find(
      (n) => n.id === notificationId
    );
    if (notification) {
      notification.read = true;
    }
  }

  /**
   * Marca todas las notificaciones como leídas
   */
  markAllAsRead() {
    this.notifications.forEach((notification) => {
      notification.read = true;
    });
  }

  /**
   * Cierra el menú de notificaciones
   */
  closeNotificationsMenu() {
    this.menuController.close('notifications-menu');
  }

  /** Abre la pantalla de Recordatorios desde el panel de notificaciones. */
  goToReminders() {
    this.router.navigate(['/reminders']).then(() => {
      this.menuController.close('notifications-menu');
    });
  }

  async installPwa() {
    await this.menuController.close('side-menu');
    await this.pwaService.promptInstall();
  }
}
