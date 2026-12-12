import { Injectable, inject } from '@angular/core';

/** Firebase Modules **/
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { FirestoreConnection } from '@core/firestore/firestore-connection.service';

import { RunnerCampaign } from '../campaign/runner-campaign.model';
import { sanitizeCampaign } from '../campaign/runner-campaign.util';

/**
 * La **partida del Chess Runner en la nube**, una por usuario, como subcolección de su perfil:
 *
 *   Users/{uid}/runner/campaign   `{ campaign, puzzles, version, updatedAt }`
 *
 * La campaña va como texto JSON (`campaign`): así Firestore no se queja de campos `undefined` y se lee igual que la del
 * dispositivo (pasa por `sanitizeCampaign`). `puzzles` va aparte para poder mirarlo en la consola (cuánto ha jugado). Borrar el
 * documento reinicia al jugador. Las reglas de `Users/{document=**}` ya lo cubren.
 *
 * Consumido por: RunnerRecordService.
 */
@Injectable({ providedIn: 'root' })
export class RunnerCloudRepository {
  private readonly connection = inject(FirestoreConnection);

  private ref(uid: string) {
    return doc(this.connection.db, 'Users', uid, 'runner', 'campaign');
  }

  /** La partida guardada en la nube, o `null` si aún no tiene. */
  async load(uid: string): Promise<RunnerCampaign | null> {
    const snap = await getDoc(this.ref(uid));
    if (!snap.exists()) return null;
    const raw = snap.data()['campaign'];
    return typeof raw === 'string' ? sanitizeCampaign(JSON.parse(raw)) : null;
  }

  save(uid: string, campaign: RunnerCampaign): Promise<void> {
    return setDoc(this.ref(uid), {
      campaign: JSON.stringify(campaign),
      puzzles: campaign.puzzles,
      version: campaign.version,
      updatedAt: serverTimestamp(),
    });
  }

  remove(uid: string): Promise<void> {
    return deleteDoc(this.ref(uid));
  }
}
