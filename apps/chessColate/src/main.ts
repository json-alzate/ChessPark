import { bootstrapApplication } from '@angular/platform-browser';
import { provideAppInitializer, inject, isDevMode, ErrorHandler } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import {
  RouteReuseStrategy,
  provideRouter,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';
import {
  IonicRouteStrategy,
  provideIonicAngular,
} from '@ionic/angular/standalone';
import { provideHttpClient } from '@angular/common/http';

// NgRx
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';

// Transloco
import { TranslocoHttpLoader } from './transloco-loader';
import { provideTransloco } from '@jsverse/transloco';

// State
import {
  appReducers,
  EFFECTS,
  AUTH_SERVICE_TOKEN,
  PROFILE_SERVICE_TOKEN,
  FIRESTORE_SERVICE_TOKEN,
  CUSTOM_PLANS_FIRESTORE_TOKEN,
  PUBLIC_PLANS_FIRESTORE_TOKEN,
} from '@chesspark/state';

// Services
import { AuthService } from './app/core/account/auth.service';
import { ProfileService } from './app/core/account/profile.service';
import { CustomPlanRepository } from './app/features/training/data/custom-plan.repository';
import { PlanElosRepository } from './app/features/training/data/plan-elos.repository';
import { PublicPlansFirestoreAdapter } from './app/features/training/data/public-plans-firestore.adapter';
import { LanguageService } from './app/core/app/language.service';
import { AppService } from './app/core/app/app.service';
import { AppearanceService } from './app/core/app/appearance.service';
import { BoardSizeService } from './app/core/app/board-size.service';
import { SoundSettingsService } from './app/core/app/sound-settings.service';
import { CrashlyticsErrorHandler } from './app/core/analytics/crashlytics-error-handler';
import { PuzzlesProvider } from '@chesspark/puzzles-provider';

import { register } from 'swiper/element/bundle';
register();

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { environment } from './environments/environment';

// Función para inicializar el idioma y datos antes del bootstrap
async function initializeApp(): Promise<void> {
  const languageService = inject(LanguageService);
  const appService = inject(AppService);
  const puzzlesProvider = inject(PuzzlesProvider);

  // Estilo de piezas y tablero antes de que se dibuje el primer tablero
  inject(AppearanceService).init();
  // Tamaño del tablero que el usuario fijó en escritorio
  inject(BoardSizeService).init();
  // Ajuste global «Sonido» (jugadas, acierto, error y celebraciones)
  inject(SoundSettingsService).init();

  // Inicializar el idioma primero (esto cargará y esperará las traducciones)
  await languageService.initializeLanguage();

  // Cargar datos de temas y aperturas
  await appService.loadThemesPuzzle();
  await appService.loadOpenings();

  // Inicializar el proveedor de puzzles (caché)
  await puzzlesProvider.init();
}

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    // ErrorHandler global → reporta errores JS a Crashlytics (no-op en web)
    { provide: ErrorHandler, useClass: CrashlyticsErrorHandler },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(),

    // Transloco (antes de los servicios para que puedan usarlo)
    provideTransloco({
      config: {
        availableLangs: ['en', 'es'],
        defaultLang: 'en',
        reRenderOnLangChange: true,
        prodMode: environment.production
      },
      loader: TranslocoHttpLoader
    }),

    // Servicios de autenticación (DEBEN estar ANTES de los Effects)
    AuthService,
    ProfileService,
    LanguageService,
    AppService,
    { provide: AUTH_SERVICE_TOKEN, useExisting: AuthService },
    { provide: PROFILE_SERVICE_TOKEN, useExisting: ProfileService },
    { provide: FIRESTORE_SERVICE_TOKEN, useExisting: PlanElosRepository },
    { provide: CUSTOM_PLANS_FIRESTORE_TOKEN, useExisting: CustomPlanRepository },
    { provide: PUBLIC_PLANS_FIRESTORE_TOKEN, useExisting: PublicPlansFirestoreAdapter },
    // Puzzles Provider como singleton
    {
      provide: PuzzlesProvider,
      useFactory: () => new PuzzlesProvider()
    },
    // Inicializar idioma y datos antes del bootstrap
    provideAppInitializer(initializeApp),

    // NgRx Store
    provideStore(appReducers, {
      runtimeChecks: {
        strictStateImmutability: false, // Deshabilitar para evitar problemas con objetos complejos
        strictActionImmutability: false,
        strictStateSerializability: false, // Permitir objetos no serializables temporalmente
        strictActionSerializability: false,
        strictActionWithinNgZone: false,
        strictActionTypeUniqueness: false,
      },
      metaReducers: []
    }),

    // NgRx Effects (DESPUÉS de proveer los servicios)
    provideEffects(EFFECTS),

    // NgRx DevTools (solo en desarrollo)
    provideStoreDevtools({
      maxAge: 25,
      logOnly: environment.production,
      autoPause: true,
      trace: false,
      traceLimit: 75
    }),

    // PWA Service Worker
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
  ],
});
