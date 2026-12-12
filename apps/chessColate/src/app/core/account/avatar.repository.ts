import { Injectable } from '@angular/core';

/** Firebase Modules **/
import { getApp } from 'firebase/app';
import {
  FirebaseStorage,
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

/**
 * Fotos de perfil en Firebase Storage, en `avatars/{uid}/{marca de tiempo}.jpg`.
 *
 * Cada foto nueva lleva un nombre distinto: así su URL nunca cambia de
 * contenido y se puede guardar en caché un año (una sola descarga por
 * dispositivo). Al subir una nueva se borra la anterior.
 *
 * Las reglas de Storage (`storage.rules`, en la raíz) solo dejan escribir en la
 * carpeta propia, imágenes de menos de 1 MB.
 *
 * Consumido por: ProfileService.
 */
@Injectable({
  providedIn: 'root'
})
export class AvatarRepository {

  private _storage?: FirebaseStorage;

  /** Se crea al primer uso: la app de Firebase ya está inicializada para entonces. */
  private get storage(): FirebaseStorage {
    if (!this._storage) {
      this._storage = getStorage(getApp());
    }
    return this._storage;
  }

  /**
   * Sube la foto (ya recortada y comprimida) y devuelve su URL pública.
   *
   * @param previousURL foto anterior del perfil; si era una subida por el
   *   usuario se borra (la de Google no se toca)
   */
  async upload(uid: string, image: Blob, previousURL?: string): Promise<string> {
    const fileRef = ref(this.storage, `avatars/${uid}/${Date.now()}.jpg`);
    await uploadBytes(fileRef, image, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000, immutable',
    });
    const url = await getDownloadURL(fileRef);

    if (previousURL && this.isOwnAvatar(previousURL, uid)) {
      void this.remove(previousURL);
    }
    return url;
  }

  /** ¿La URL es una foto subida por este usuario a nuestro Storage? */
  private isOwnAvatar(url: string, uid: string): boolean {
    return url.includes('firebasestorage.googleapis.com') && url.includes(encodeURIComponent(`avatars/${uid}/`));
  }

  private async remove(url: string): Promise<void> {
    try {
      await deleteObject(ref(this.storage, url));
    } catch (error) {
      console.warn('[AvatarRepository] No se pudo borrar la foto anterior:', error);
    }
  }
}
