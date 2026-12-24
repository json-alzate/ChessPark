import { Injectable } from '@angular/core';
import { FirebaseAnalytics } from '@capacitor-firebase/analytics';

import { environment } from '@environments/environment';

/**
 * Nombres de eventos de negocio (GA4). Unión cerrada en snake_case para
 * mantener el catálogo consistente y evitar eventos duplicados/tipeados mal.
 */
export type AnalyticsEventName =
  | 'routine_started'
  | 'puzzle_started'
  | 'puzzle_completed'
  | 'reto333_finished'
  | 'streak_started'
  | 'streak_skip_used'
  | 'streak_new_record'
  | 'streak_ended'
  | 'woodpecker_plan_created'
  | 'woodpecker_set_short'
  | 'woodpecker_cycle_started'
  | 'woodpecker_cycle_completed'
  | 'woodpecker_plan_completed'
  | 'woodpecker_plan_abandoned'
  | 'custom_pgn_import_started'
  | 'custom_pgn_import_completed'
  | 'custom_pgn_import_failed'
  | 'chess_runner_started'
  | 'chess_runner_finished'
  | 'chess_runner_game_over'
  | 'chess_runner_level_started'
  | 'chess_runner_level_done'
  | 'chess_runner_skin'
  | 'chess_runner_pack'
  | 'chess_runner_gear'
  | 'chess_runner_look'
  | 'chess_runner_fell'
  | 'coordinates_started'
  | 'coordinates_completed'
  | 'knight_tour_started'
  | 'knight_tour_completed'
  | 'chess960_position_changed'
  | 'chess960_position_exported'
  | 'custom_plan_created'
  | 'custom_plan_updated'
  | 'public_plan_saved'
  | 'language_changed'
  | 'profile_updated'
  | 'donation_viewed'
  | 'donation_started'
  | 'donation_completed'
  | 'login'
  | 'sign_up'
  | 'training_reminder_prompt_shown'
  | 'training_reminder_enabled'
  | 'training_reminder_disabled'
  | 'training_reminder_scheduled'
  | 'training_reminder_time_changed'
  | 'training_reminder_tapped'
  | 'training_reminder_manual_created'
  | 'training_reminder_manual_deleted'
  | 'training_reminder_test_sent'
  | 'puzzle_storage_opened'
  | 'puzzle_storage_file_deleted'
  | 'puzzle_storage_theme_deleted'
  | 'puzzle_storage_cleared'
  | 'app_review_requested'
  | 'app_review_store_opened'
  | 'games_catalog_opened'
  | 'games_pack_downloaded'
  | 'games_pack_deleted'
  | 'game_opened'
  | 'games_tv_started'
  | 'games_tv_next'
  | 'games_speed_changed'
  | 'games_pgn_load_failed'
  | 'game_heatmap_opened'
  | 'game_review_opened'
  | 'game_review_completed'
  | 'game_analytics_opened'
  | 'game_analytics_connected'
  | 'game_analytics_synced'
  | 'game_analytics_disconnected'
  | 'game_analytics_filtered';

/**
 * User properties (GA4) para segmentar los informes. Hay que registrarlas
 * también como dimensiones personalizadas en la consola de GA4.
 * - `signed_in`: 'yes' | 'no'
 * - `app_lang`: idioma activo de la app
 * - `elo_bucket`: tramo del elo del perfil (ver `eloBucket`); vacío sin sesión
 */
export type UserPropertyName = 'signed_in' | 'app_lang' | 'elo_bucket';

/** Valores primitivos admitidos por GA4 como parámetros de evento. */
export type AnalyticsParams = Record<string, string | number | boolean>;

/**
 * Fachada única de analítica (Firebase Analytics / GA4).
 *
 * Toda la instrumentación de la app pasa por aquí — los componentes nunca
 * llaman al plugin directamente. Así se puede cambiar de proveedor sin tocar
 * el resto de la app.
 *
 * - Funciona igual en web y nativo (Analytics tiene implementación web vía
 *   el SDK de Firebase, que ya se inicializa en `AppComponent.initFirebase`).
 * - Todas las llamadas son defensivas (`try/catch`): la analítica nunca debe
 *   romper un flujo de usuario.
 * - Gateado por `environment.analyticsEnabled` (desactivado en dev).
 */
@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {

  /** Habilita/deshabilita la recolección a nivel del SDK. */
  async setEnabled(enabled: boolean): Promise<void> {
    try {
      await FirebaseAnalytics.setEnabled({ enabled });
    } catch (error) {
      console.warn('[Analytics] setEnabled falló:', error);
    }
  }

  /** Registra un evento de negocio con parámetros opcionales. */
  async logEvent(name: AnalyticsEventName, params?: AnalyticsParams): Promise<void> {
    if (!environment.analyticsEnabled) {
      return;
    }
    try {
      await FirebaseAnalytics.logEvent({ name, params });
    } catch (error) {
      console.warn(`[Analytics] logEvent(${name}) falló:`, error);
    }
  }

  /**
   * Registra la pantalla actual (nombre ya legible). Necesario en una SPA:
   * GA4 no capta los cambios de ruta dentro de una sola Activity/ViewController.
   */
  async logScreenView(screenName: string): Promise<void> {
    if (!environment.analyticsEnabled) {
      return;
    }
    try {
      await FirebaseAnalytics.setCurrentScreen({ screenName });
    } catch (error) {
      console.warn('[Analytics] setCurrentScreen falló:', error);
    }
  }

  /**
   * Asocia los eventos con el usuario. Usar SIEMPRE el UID de Firebase,
   * nunca el email u otro PII. `null` para desasociar al cerrar sesión.
   */
  async setUserId(userId: string | null): Promise<void> {
    try {
      await FirebaseAnalytics.setUserId({ userId });
    } catch (error) {
      console.warn('[Analytics] setUserId falló:', error);
    }
  }

  /** Último valor enviado por cada user property: no se reenvía si no cambió. */
  private readonly userProperties = new Map<UserPropertyName, string | null>();

  /** Define una user property para segmentación (solo la manda si cambió). */
  async setUserProperty(key: UserPropertyName, value: string | null): Promise<void> {
    if (!environment.analyticsEnabled) {
      return;
    }
    if (this.userProperties.has(key) && this.userProperties.get(key) === value) {
      return;
    }
    try {
      await FirebaseAnalytics.setUserProperty({ key, value });
      // Solo se recuerda si se envió: en web falla hasta que Firebase está inicializado
      this.userProperties.set(key, value);
    } catch (error) {
      console.warn(`[Analytics] setUserProperty(${key}) falló:`, error);
    }
  }
}
