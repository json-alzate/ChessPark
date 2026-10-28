import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { BossStrip, PackBoss } from '../../models/pack.model';
import { frameAt } from '../../utils/pack-lab.util';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';

/** Cuánto se amplía como mucho cada cosa (el jefe es ancho: a 393 px de móvil solo cabe a ×2). */
const MAX_BOSS_ZOOM = 2;
const MAX_CREST_ZOOM = 3;
/** Alto al que se enseña el icono actual del plan (los iconos del Home son imágenes de 512 px). */
const PLAN_ICON_PX = 72;

/**
 * Los jefes de zona del Laboratorio de la manada, con su **escudo de armas** (para las tarjetas del Home): el escudo grande, el
 * pequeño a 1× y a 2×, el retrato y el jefe animado (con un selector de animación), y al lado el **icono actual del plan** para ver
 * cómo encajaría. Todo sale de `bosses.json` (ya normalizado): sin jefes muestra un estado vacío en vez de romperse. El reloj
 * (`clock`, ms) y el zoom los da la página. No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-bosses',
  standalone: true,
  imports: [TranslocoPipe, PackSpriteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-bosses">
      <h3 class="text-xl font-semibold mb-2">{{ 'PACK_LAB.bosses.title' | transloco }}</h3>

      @if (!bosses.length) {
      <div class="rounded-box border border-dashed border-base-content/20 bg-base-100 p-6 text-center" data-testid="lab-bosses-empty">
        <p class="font-semibold">{{ 'PACK_LAB.bosses.empty' | transloco }}</p>
        <p class="text-sm text-base-content/60">{{ 'PACK_LAB.bosses.emptyHint' | transloco }}</p>
      </div>
      } @else {
      <p class="text-sm text-base-content/60">{{ 'PACK_LAB.bosses.hint' | transloco }}</p>

      <div class="flex flex-wrap gap-1" role="group" [attr.aria-label]="'PACK_LAB.bosses.animation' | transloco">
        @for (name of animationOptions; track name) {
        <button type="button" class="btn btn-sm" data-testid="lab-boss-anim" [attr.data-anim]="name"
          [class.btn-primary]="name === anim" [class.btn-ghost]="name !== anim" [attr.aria-pressed]="name === anim"
          (click)="anim = name">{{ name }}</button>
        }
      </div>

      @for (b of bosses; track b.id) {
      <article class="card bg-base-100 shadow-sm" data-testid="lab-boss" [attr.data-id]="b.id">
        <div class="card-body gap-3 p-4">
          <header class="flex flex-wrap items-baseline justify-between gap-x-3">
            <h4 class="text-lg font-bold">{{ b.name }}</h4>
            <span class="text-sm text-base-content/70" data-testid="lab-boss-info">
              @if (b.zone !== null) { {{ 'PACK_LAB.bosses.zone' | transloco: { n: b.zone } }} }
              @if (b.plan) { · {{ 'PACK_LAB.bosses.plan' | transloco: { plan: b.plan, minutes: b.minutes ?? '?' } }} }
              @if (b.throws) { · {{ 'PACK_LAB.bosses.throws' | transloco: { what: b.throws } }} }
            </span>
          </header>

          <!-- Escudo de armas: grande, pequeño a 1× y 2×, y el icono del plan de hoy para comparar -->
          <div class="flex flex-wrap items-end gap-4" data-testid="lab-boss-crests">
            @if (b.crest.large; as file) {
            <figure class="flex flex-col items-center gap-1">
              <app-pack-sprite data-testid="lab-boss-crest" [src]="url(file)" [frameW]="b.crest.largeSize.w" [frameH]="b.crest.largeSize.h"
                [zoom]="crestZoom" />
              <figcaption class="text-xs text-base-content/60">{{ 'PACK_LAB.bosses.crestLarge' | transloco }}</figcaption>
            </figure>
            }
            @if (b.crest.small; as file) {
            <figure class="flex flex-col items-center gap-1">
              <div class="flex items-end gap-2">
                <app-pack-sprite data-testid="lab-boss-crest-small" [src]="url(file)" [frameW]="b.crest.smallSize.w" [frameH]="b.crest.smallSize.h" [zoom]="1" />
                <app-pack-sprite [src]="url(file)" [frameW]="b.crest.smallSize.w" [frameH]="b.crest.smallSize.h" [zoom]="2" />
              </div>
              <figcaption class="text-xs text-base-content/60">{{ 'PACK_LAB.bosses.crestSmall' | transloco }}</figcaption>
            </figure>
            }
            @if (planIcon(b); as icon) {
            <figure class="flex flex-col items-center gap-1">
              <img [src]="icon" alt="" class="rounded-box bg-base-200" data-testid="lab-boss-plan-icon"
                [style.width.px]="planIconPx" [style.height.px]="planIconPx" />
              <figcaption class="text-xs text-base-content/60">{{ 'PACK_LAB.bosses.planIcon' | transloco }}</figcaption>
            </figure>
            }
            @if (b.portrait; as file) {
            <figure class="flex flex-col items-center gap-1">
              <app-pack-sprite data-testid="lab-boss-portrait" [src]="url(file)" [frameW]="b.portraitSize.w" [frameH]="b.portraitSize.h" [zoom]="1" />
              <figcaption class="text-xs text-base-content/60">{{ 'PACK_LAB.bosses.portrait' | transloco }}</figcaption>
            </figure>
            }
          </div>

          <!-- El jefe animado y lo que tira -->
          <div class="flex items-end gap-3 overflow-x-auto rounded-box bg-base-200/60 p-2">
            @if (strip(b); as s) {
            <app-pack-sprite data-testid="lab-boss-sprite" [src]="url(s.file)" [frameW]="b.cellW" [frameH]="b.cellH" [frames]="s.frames"
              [frame]="frame(s)" [zoom]="bossZoom" />
            } @else {
            <p class="text-sm text-base-content/60">{{ 'PACK_LAB.bosses.noAnim' | transloco: { name: anim } }}</p>
            }
            @if (b.projectile; as p) {
            <app-pack-sprite data-testid="lab-boss-projectile" [src]="url(p.file)" [frameW]="p.frameW" [frameH]="p.frameH" [frames]="p.frames"
              [frame]="frame(p)" [zoom]="bossZoom" />
            }
          </div>
        </div>
      </article>
      }
      }
    </section>
  `,
})
export class PackLabBossesComponent {
  @Input({ required: true }) bosses: PackBoss[] = [];
  /** Reloj en ms (lo lleva la página). */
  @Input() clock = 0;
  @Input() zoom = 1;
  /** Cómo se forma la URL de un archivo de la carpeta de los jefes (con versión al recargar). */
  @Input() urlOf: (file: string) => string = (file) => file;
  /** La URL del icono actual del plan de un jefe, o `null` si no se sabe. */
  @Input() planIconOf: (boss: PackBoss) => string | null = () => null;

  /** La animación que se enseña en todos los jefes. */
  anim = 'idle';
  readonly planIconPx = PLAN_ICON_PX;

  get bossZoom(): number {
    return Math.max(1, Math.min(MAX_BOSS_ZOOM, Math.round(this.zoom) || 1));
  }

  get crestZoom(): number {
    return Math.max(1, Math.min(MAX_CREST_ZOOM, Math.round(this.zoom) || 1));
  }

  /** Las animaciones que tenga alguno de los jefes, en el orden en que aparecen (`idle` primero si existe). */
  get animationOptions(): string[] {
    const names: string[] = [];
    for (const b of this.bosses) for (const name of b.animationNames) if (!names.includes(name)) names.push(name);
    return names.includes('idle') ? ['idle', ...names.filter((n) => n !== 'idle')] : names;
  }

  url(file: string): string {
    return this.urlOf(file);
  }

  planIcon(boss: PackBoss): string | null {
    return this.planIconOf(boss);
  }

  /** La tira del jefe en la animación elegida (o la `idle`, y si tampoco, `null`). */
  strip(boss: PackBoss): BossStrip | null {
    return boss.animations[this.anim] ?? boss.animations['idle'] ?? null;
  }

  frame(strip: { fps: number; frames: number }): number {
    return frameAt(this.clock, strip.fps, strip.frames);
  }
}
