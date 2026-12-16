import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/standalone';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { AuthService } from './auth.service';

/**
 * «Cerrar sesión» con confirmación, el mismo desde el menú lateral y desde Ajustes. Cerrar la sesión
 * no borra nada, pero sacar a alguien de su cuenta por un toque sin querer tampoco es gratis.
 */
@Injectable({ providedIn: 'root' })
export class LogoutConfirmService {
  private alertController = inject(AlertController);
  private authService = inject(AuthService);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  /** Pregunta y, si confirma, cierra la sesión y vuelve al inicio. Devuelve si la cerró. */
  async confirmAndLogout(): Promise<boolean> {
    const alert = await this.alertController.create({
      header: this.transloco.translate('APP.logout.title'),
      message: this.transloco.translate('APP.logout.message'),
      buttons: [
        { text: this.transloco.translate('COMMON.actions.cancel'), role: 'cancel' },
        { text: this.transloco.translate('APP.logout.confirm'), role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'confirm') {
      return false;
    }
    await firstValueFrom(this.authService.logout());
    await this.router.navigate(['/home']);
    return true;
  }
}
