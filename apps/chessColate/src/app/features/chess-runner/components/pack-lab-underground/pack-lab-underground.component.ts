import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, Input, OnInit } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { frameAt } from '../../utils/pack-lab.util';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';
import { UNDERGROUND_BASE, UNDERGROUND_FINDS } from '../runner-underground/runner-underground.component';

interface LabFind {
  id: string;
  file: string;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
  /** Lo a menudo que sale (su peso, sobre el total). */
  weight: number;
}

/**
 * Los hallazgos del subsuelo en el Laboratorio: todo lo que puede salir enterrado bajo la carrera (`underground.json`), animado, con su
 * nombre y lo a menudo que sale. El reloj (`clock`, ms) lo da la página. No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-underground',
  standalone: true,
  imports: [TranslocoPipe, PackSpriteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-underground">
      <h3 class="text-xl font-semibold mb-2">{{ 'PACK_LAB.underground.title' | transloco }}</h3>
      <p class="text-sm text-base-content/60">{{ 'PACK_LAB.underground.hint' | transloco }}</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        @for (f of finds; track f.id) {
        <figure class="flex flex-col items-center gap-2 rounded-box p-3" style="background: #3d2716" data-testid="lab-find" [attr.data-id]="f.id">
          <div class="flex h-24 items-center justify-center">
            <app-pack-sprite [src]="url(f.file)" [frameW]="f.frameW" [frameH]="f.frameH" [frames]="f.frames"
              [frame]="frame(f)" [zoom]="zoomFor(f)" />
          </div>
          <figcaption class="text-center text-xs font-bold text-white/90">
            {{ 'PACK_LAB.underground.names.' + f.id | transloco }}
            <span class="block font-semibold text-white/60">{{ f.weight }} / {{ total }}</span>
          </figcaption>
        </figure>
        }
      </div>
    </section>
  `,
})
export class PackLabUndergroundComponent implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);

  /** Reloj en ms (lo lleva la página). */
  @Input() clock = 0;

  finds: LabFind[] = [];
  readonly total = UNDERGROUND_FINDS.reduce((sum, [, w]) => sum + w, 0);

  async ngOnInit(): Promise<void> {
    try {
      const response = await fetch(`${UNDERGROUND_BASE}underground.json?v=${Date.now()}`, { cache: 'no-store' });
      const manifest = (await response.json()) as { finds: Record<string, Omit<LabFind, 'id' | 'weight'>> };
      const weights = new Map(UNDERGROUND_FINDS);
      this.finds = Object.entries(manifest.finds).map(([id, f]) => ({ id, ...f, weight: weights.get(id) ?? 0 }));
    } catch {
      this.finds = [];
    }
    this.cdr.markForCheck();
  }

  url(file: string): string {
    return `${UNDERGROUND_BASE}${file}`;
  }

  frame(f: LabFind): number {
    return frameAt(this.clock, f.fps, f.frames);
  }

  /** Lo más grande que quepa en su tarjeta (hasta ×3). */
  zoomFor(f: LabFind): number {
    return Math.max(1, Math.min(3, Math.floor(160 / f.frameW), Math.floor(90 / f.frameH)));
  }
}
