import { Injectable } from '@angular/core';

import { RunnerCampaign } from '../campaign/runner-campaign.model';
import { newCampaign, sanitizeCampaign } from '../campaign/runner-campaign.util';

/**
 * Lo único que el Chess Runner recuerda en el dispositivo (`localStorage`, sin sincronizar con el perfil): la **campaña**
 * (el capítulo en el que va, lo que domina de cada patrón, los poderes ganados, las galletas, los pelajes y lo que ya vio de
 * la historia). Sin acceso al almacenamiento el juego sigue, sin progreso guardado.
 *
 * Antes guardaba también un récord de distancia (`chessColate_runner_best_m`): ya no se usa, así que al crearse el servicio
 * se borra del dispositivo (la campaña no se toca).
 */
@Injectable({ providedIn: 'root' })
export class RunnerRecordService {
  private readonly CAMPAIGN_KEY = 'chessColate_runner_campaign';
  private readonly LEGACY_RECORD_KEY = 'chessColate_runner_best_m';

  constructor() {
    try {
      localStorage.removeItem(this.LEGACY_RECORD_KEY);
    } catch {
      // Sin acceso al almacenamiento no hay nada que borrar
    }
  }

  /** La campaña guardada, o una nueva si no hay o está rota. */
  loadCampaign(): RunnerCampaign {
    try {
      const raw = localStorage.getItem(this.CAMPAIGN_KEY);
      return raw ? sanitizeCampaign(JSON.parse(raw)) : newCampaign();
    } catch {
      return newCampaign();
    }
  }

  /** Borra todo el progreso del runner (para probarlo como alguien nuevo: el botón de desarrollo de la pantalla inicial). */
  clearCampaign(): void {
    try {
      localStorage.removeItem(this.CAMPAIGN_KEY);
    } catch {
      // Sin almacenamiento no hay nada que borrar
    }
  }

  saveCampaign(campaign: RunnerCampaign): void {
    try {
      localStorage.setItem(this.CAMPAIGN_KEY, JSON.stringify(campaign));
    } catch (error) {
      console.error('Error al guardar el progreso del runner:', error);
    }
  }
}
