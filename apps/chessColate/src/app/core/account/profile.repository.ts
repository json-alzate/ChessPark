import { Injectable, inject } from '@angular/core';

/** Firebase Modules **/
import {
  DocumentReference,
  DocumentData,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  collection, query, where, getDocs,
} from 'firebase/firestore';

import { Profile } from '@chesspark/models';
import { FirestoreConnection } from '../firestore/firestore-connection.service';

/** El apodo pedido ya es de otro usuario. */
export class NicknameTakenError extends Error {
  constructor() {
    super('nickname-taken');
    this.name = 'NicknameTakenError';
  }
}

/** Clave con la que se reserva un apodo: sin espacios y en minúsculas («Carlos_7» → «carlos_7»). */
export function nicknameKey(nickname: string): string {
  return nickname.trim().toLowerCase();
}

/**
 * Repositorio del agregado Perfil: colección `Users` y la colección de
 * `nickNames` que reserva apodos únicos.
 *
 * Un apodo se reserva en `nickNames/{apodo en minúsculas}` con `{ nickname,
 * uidUser }`: al ser el id del documento, dos usuarios no pueden tener el mismo
 * (la transacción de `claimNickname` lo garantiza). La app vieja los guardaba
 * con id aleatorio; esos se siguen respetando al revisar si un apodo está libre.
 *
 * Métodos: getProfile, createProfile, updateProfile, isNicknameAvailable,
 * claimNickname, checkNickname y addNewNickName (estos dos, del flujo viejo).
 *
 * `updateProfile` escribe sobre el documento que dejó `getProfile` en la
 * última lectura; por eso el repositorio guarda la referencia. Es estado de
 * instancia y depende de que ProfileService (singleton) lea antes de escribir.
 *
 * Consumido por: ProfileService.
 */
@Injectable({
  providedIn: 'root'
})
export class ProfileRepository {

  private connection = inject(FirestoreConnection);
  private profileDocRef!: DocumentReference<DocumentData>;

  /**
   * Get a user from Firestore
   *
   * @param uid
   * @returns Promise<User>
   */
  async getProfile(uid: string): Promise<Profile> {

    this.profileDocRef = doc(this.connection.db, 'Users', uid);
    const docSnap = await getDoc(this.profileDocRef);
    if (docSnap.exists()) {
      return docSnap.data() as Profile;
    } else {
      console.log(`No user found with uid ${uid}`);
      return null as unknown as Profile;
    }

  }


  /**
   * Crea un nuevo perfil
   *
   * @param profile
   * @returns Promise<void>
   */
  createProfile(profile: Profile) {
    return setDoc(doc(this.connection.db, 'Users', profile.uid), profile);
  }

  /**
   * Update a User in firestore
   *
   * @param changes Partial<User>
   */
  async updateProfile(changes: Partial<Profile>): Promise<void> {
    // validate if profileDocRef exists
    if (!this.profileDocRef) {
      throw new Error('No profileDocRef');
    }
    return updateDoc(this.profileDocRef, changes);
  }


  async checkNickname(nickName: string): Promise<string[]> {
    const nicksToReturn: string[] = [];
    const q = query(
      collection(this.connection.db, 'nickNames'),
      where('nickname', '==', nickName)
    );
    const querySnapshot = await getDocs(q);

    querySnapshot.forEach((document) => {
      const nickToAdd = document.data();
      nicksToReturn.push(nickToAdd as unknown as string);
    });
    return nicksToReturn;

  }


  async addNewNickName(nickname: string, uidUser: string): Promise<string> {
    const docRef = await addDoc(collection(this.connection.db, 'nickNames'), {
      nickname,
      uidUser
    });
    return docRef.id;
  }


  /**
   * ¿Está libre el apodo para este usuario? Lo está si nadie lo reservó o si ya
   * es suyo. Mira la reserva nueva (id = apodo) y las de la app vieja (id
   * aleatorio, mismo campo `nickname`).
   */
  async isNicknameAvailable(nickname: string, uid: string): Promise<boolean> {
    const key = nicknameKey(nickname);
    const owners = await this.nicknameOwners(key);
    return owners.every((owner) => owner === uid);
  }

  /**
   * Reserva el apodo para el usuario, libera el que tenía y lo pone en su
   * perfil (`Users/{uid}.name`), todo en una transacción: si otro usuario lo
   * reservó un instante antes, falla con `NicknameTakenError` y no cambia nada.
   *
   * @param nickname apodo tal como lo escribió (se guarda así en el perfil)
   * @param previous apodo anterior del perfil, para soltar su reserva
   */
  async claimNickname(uid: string, nickname: string, previous?: string): Promise<void> {
    const key = nicknameKey(nickname);
    const previousKey = previous ? nicknameKey(previous) : '';

    // Reservas de la app vieja (id aleatorio): una consulta no puede ir dentro
    // de la transacción, así que se revisa antes.
    const legacyOwners = await this.legacyNicknameOwners(key);
    if (legacyOwners.some((owner) => owner !== uid)) {
      throw new NicknameTakenError();
    }

    const db = this.connection.db;
    const newRef = doc(db, 'nickNames', key);
    const previousRef = previousKey && previousKey !== key ? doc(db, 'nickNames', previousKey) : null;

    await runTransaction(db, async (tx) => {
      // En una transacción todas las lecturas van antes de cualquier escritura
      const newSnap = await tx.get(newRef);
      const previousSnap = previousRef ? await tx.get(previousRef) : null;

      if (newSnap.exists() && newSnap.data()['uidUser'] !== uid) {
        throw new NicknameTakenError();
      }

      tx.set(newRef, { nickname: key, uidUser: uid });
      if (previousRef && previousSnap?.exists() && previousSnap.data()['uidUser'] === uid) {
        tx.delete(previousRef);
      }
      tx.update(doc(db, 'Users', uid), { name: nickname.trim() });
    });

    // Reservas viejas del apodo anterior: se sueltan aparte y sin bloquear; si
    // fallan, el apodo viejo queda ocupado, que es lo menos grave.
    if (previousKey && previousKey !== key) {
      void this.releaseLegacyNickname(previousKey, uid);
    }
  }

  /** Dueños (uid) de un apodo, contando la reserva nueva y las viejas. */
  private async nicknameOwners(key: string): Promise<string[]> {
    const [snap, legacy] = await Promise.all([
      getDoc(doc(this.connection.db, 'nickNames', key)),
      this.legacyNicknameOwners(key),
    ]);
    const owners = [...legacy];
    if (snap.exists()) {
      owners.push(snap.data()['uidUser'] as string);
    }
    return owners;
  }

  /** Dueños según las reservas por campo (`where nickname == key`), viejas y nuevas. */
  private async legacyNicknameOwners(key: string): Promise<string[]> {
    const q = query(collection(this.connection.db, 'nickNames'), where('nickname', '==', key));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data()['uidUser'] as string);
  }

  private async releaseLegacyNickname(key: string, uid: string): Promise<void> {
    try {
      const q = query(
        collection(this.connection.db, 'nickNames'),
        where('nickname', '==', key),
        where('uidUser', '==', uid),
      );
      const snapshot = await getDocs(q);
      await Promise.all(snapshot.docs.filter((d) => d.id !== key).map((d) => deleteDoc(d.ref)));
    } catch (error) {
      console.warn('[ProfileRepository] No se pudo soltar el apodo anterior:', error);
    }
  }
}
