import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';

import { ProfileService } from '@core/account/profile.service';
import { PiecesStyle } from '@chesspark/models';

import { RunnerCampaign } from '../campaign/runner-campaign.model';
import { newCampaign, sanitizeCampaign } from '../campaign/runner-campaign.util';
import { DEFAULT_FLOOR, RunnerFloor, floorById } from '../campaign/runner-looks';
import { RunnerCloudRepository } from './runner-cloud.repository';

/** Cuánto se espera tras un cambio antes de subirlo a la nube (se juntan los guardados seguidos de una carrera). */
const CLOUD_DEBOUNCE_MS = 2000;
/** Lo máximo que se espera a la nube al abrir el juego; si tarda más, se juega con lo del dispositivo y se sincroniza después. */
const READY_TIMEOUT_MS = 2500;

/** Cuánto ha avanzado una partida: los ejercicios jugados (solo suben). Con eso se elige entre la del dispositivo y la de la nube. */
const progressOf = (campaign: RunnerCampaign): number => campaign.puzzles;

/**
 * La **partida del Chess Runner** (la campaña: la manada y sus rutas, medallas, galletas, la tienda, lo dominado de cada tema y lo
 * que ya se vio de la historia).
 *
 * - En el **dispositivo** (`localStorage`, `chessColate_runner_campaign`) siempre: es la copia con la que se juega, y la única sin
 *   sesión.
 * - En la **nube** (`RunnerCloudRepository`, `Users/{uid}/runner/campaign`) con sesión: cada cambio se sube unos segundos después
 *   (y al ocultar la app).
 *
 * Al tener sesión (al abrir el juego, `ready`, o al iniciarla con el juego abierto, `remoteChange`) se **sincroniza** una vez: se
 * queda la partida más avanzada entre la del dispositivo y la de la nube. Así **la que había solo en el dispositivo pasa a la nube**
 * sin perderse, y en un dispositivo nuevo se recupera la de la nube. El dispositivo recuerda de quién es su copia
 * (`chessColate_runner_campaign_owner`): la de otro usuario no se mezcla con la tuya (se empieza con la tuya, o de cero).
 * Sin acceso al almacenamiento o a la red el juego sigue con lo que tenga.
 *
 * Antes guardaba también un récord de distancia (`chessColate_runner_best_m`): ya no se usa, así que al crearse se borra.
 */
@Injectable({ providedIn: 'root' })
export class RunnerRecordService {
  private readonly CAMPAIGN_KEY = 'chessColate_runner_campaign';
  private readonly OWNER_KEY = 'chessColate_runner_campaign_owner';
  private readonly LEGACY_RECORD_KEY = 'chessColate_runner_best_m';

  private readonly cloud = inject(RunnerCloudRepository);
  private readonly profiles = inject(ProfileService);

  /** El usuario con sesión (o `null`). */
  private uid: string | null = null;
  /** El usuario con quien ya se sincronizó en esta sesión de la app. */
  private syncedUid: string | null = null;
  private syncing: Promise<boolean> | null = null;
  /** Lo último por subir a la nube y su temporizador. */
  private pending: RunnerCampaign | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** La partida del dispositivo cambió por la de la nube (al iniciar sesión con el juego abierto): hay que volver a leerla. */
  readonly remoteChange = new Subject<void>();

  constructor() {
    try {
      localStorage.removeItem(this.LEGACY_RECORD_KEY);
    } catch {
      // Sin acceso al almacenamiento no hay nada que borrar
    }
    this.profiles.profile$.subscribe((profile) => {
      const uid = profile?.uid ?? null;
      if (uid === this.uid) return;
      this.flush();
      this.uid = uid;
      if (uid) {
        void this.sync().then((changed) => changed && this.remoteChange.next());
      }
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && this.flush());
      window.addEventListener('pagehide', () => this.flush());
    }
  }

  /** Espera (un rato como mucho) a que la partida esté sincronizada con la nube antes de leerla. */
  async ready(): Promise<void> {
    await Promise.race([this.sync(), new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT_MS))]);
  }

  /** La campaña guardada, o una nueva si no hay o está rota. */
  loadCampaign(): RunnerCampaign {
    return this.readLocal() ?? newCampaign();
  }

  /**
   * El set de piezas elegido en la tienda del Runner, o `null` si nunca compró ninguno (solo tiene el gratis, así que no eligió
   * nada). Lo usa el banner del home, que sin elección cae a las piezas de Ajustes.
   */
  shopPieces(): PiecesStyle | null {
    const { pieceSets, pieces } = this.loadCampaign();
    return pieceSets.length > 1 ? pieces : null;
  }

  /** El piso elegido en la tienda del Runner (sus casillas claras y oscuras), o `null` si es el de siempre. */
  shopFloor(): RunnerFloor | null {
    const { floor } = this.loadCampaign();
    return floor === DEFAULT_FLOOR ? null : floorById(floor);
  }

  /** Borra todo el progreso del runner, en el dispositivo y en la nube (el botón de desarrollo de la pantalla inicial). */
  clearCampaign(): void {
    this.cancelPending();
    try {
      localStorage.removeItem(this.CAMPAIGN_KEY);
    } catch {
      // Sin almacenamiento no hay nada que borrar
    }
    if (this.uid && this.syncedUid === this.uid) {
      this.cloud.remove(this.uid).catch((error) => console.error('Error al borrar el progreso del runner en la nube:', error));
    }
  }

  saveCampaign(campaign: RunnerCampaign): void {
    this.writeLocal(campaign);
    // Hasta sincronizar no se sube nada: la sincronización elegirá la más avanzada
    if (!this.uid || this.syncedUid !== this.uid) return;
    this.pending = campaign;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), CLOUD_DEBOUNCE_MS);
  }

  // ------------------------------------------------------------------ la nube

  /** Sincroniza con la nube una vez por usuario; `true` si cambió la partida del dispositivo. */
  private sync(): Promise<boolean> {
    const uid = this.uid;
    if (!uid || this.syncedUid === uid) return Promise.resolve(false);
    this.syncing ??= this.syncWith(uid).finally(() => (this.syncing = null));
    return this.syncing;
  }

  private async syncWith(uid: string): Promise<boolean> {
    let remote: RunnerCampaign | null;
    try {
      remote = await this.cloud.load(uid);
    } catch (error) {
      // Sin red: se sigue con lo del dispositivo y se vuelve a intentar al próximo cambio de sesión o al volver a entrar
      console.error('Error al leer el progreso del runner de la nube:', error);
      return false;
    }
    if (this.uid !== uid) return false;
    // Lo del dispositivo se lee ahora (y no antes de esperar a la red): pudo cambiar mientras tanto
    const local = this.readLocal();
    const owner = this.readOwner();
    const mine = local && (!owner || owner === uid) ? local : null;
    const winner = remote && mine ? (progressOf(mine) > progressOf(remote) ? mine : remote) : remote ?? mine;
    this.syncedUid = uid;
    this.writeOwner(uid);
    if (winner && winner !== remote) {
      // La del dispositivo es la buena (la que había antes de la nube, o más avanzada): se sube
      try {
        await this.cloud.save(uid, winner);
      } catch (error) {
        console.error('Error al subir el progreso del runner a la nube:', error);
      }
    }
    if (winner === local) return false;
    if (winner) {
      this.writeLocal(winner);
    } else {
      // Lo del dispositivo era de otro usuario y este aún no tiene partida: empieza de cero
      this.removeLocal();
    }
    return true;
  }

  /** Sube ya lo que esté pendiente. */
  private flush(): void {
    const campaign = this.pending;
    const uid = this.uid;
    this.cancelPending();
    if (!campaign || !uid || this.syncedUid !== uid) return;
    this.cloud.save(uid, campaign).catch((error) => console.error('Error al guardar el progreso del runner en la nube:', error));
  }

  private cancelPending(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.pending = null;
  }

  // ------------------------------------------------------------------ el dispositivo

  private readLocal(): RunnerCampaign | null {
    try {
      const raw = localStorage.getItem(this.CAMPAIGN_KEY);
      return raw ? sanitizeCampaign(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  private writeLocal(campaign: RunnerCampaign): void {
    try {
      localStorage.setItem(this.CAMPAIGN_KEY, JSON.stringify(campaign));
    } catch (error) {
      console.error('Error al guardar el progreso del runner:', error);
    }
  }

  private removeLocal(): void {
    try {
      localStorage.removeItem(this.CAMPAIGN_KEY);
    } catch {
      // Sin almacenamiento no hay nada que borrar
    }
  }

  private readOwner(): string | null {
    try {
      return localStorage.getItem(this.OWNER_KEY);
    } catch {
      return null;
    }
  }

  private writeOwner(uid: string): void {
    try {
      localStorage.setItem(this.OWNER_KEY, uid);
    } catch {
      // Sin almacenamiento no se recuerda de quién es
    }
  }
}
