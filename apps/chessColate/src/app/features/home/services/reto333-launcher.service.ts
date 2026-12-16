import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController } from '@ionic/angular/standalone';
import { TranslocoService } from '@jsverse/transloco';

import { Block } from '@chesspark/models';
import { BlockService } from '@features/training/services/block.service';
import { PlanService } from '@features/training/services/plan.service';

/**
 * Arranca el Reto 333: arma sus bloques, carga los primeros ejercicios y abre el entrenamiento.
 * Lo usan la fila «333» del inicio y la opción del menú lateral, que no tiene pantalla propia a la que ir.
 */
@Injectable({ providedIn: 'root' })
export class Reto333LauncherService {
  private blockService = inject(BlockService);
  private planService = inject(PlanService);
  private loadingController = inject(LoadingController);
  private router = inject(Router);
  private transloco = inject(TranslocoService);

  async start(): Promise<void> {
    const loader = await this.loadingController.create({
      message: this.transloco.translate('RETO_333.loading'),
    });
    await loader.present();

    try {
      const blocks: Block[] = await this.blockService.generateBlocksForPlan('reto333');

      // Cargar puzzles iniciales
      const puzzles = await this.blockService.getPuzzlesForBlock(blocks[0]);
      blocks[0].puzzles = puzzles;

      await this.planService.newPlan(blocks, 'reto333');

      await loader.dismiss();
      void this.router.navigate(['/puzzles/training']);
    } catch (error) {
      await loader.dismiss();
      console.error('Error al iniciar el reto 333:', error);
    }
  }
}
