import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { CASTLE_IDS, cageOf, farewellOf, PACK_IDS, PACK_NAMES, RESCUE_ONLY_IDS } from '../../campaign/runner-pack.util';
import { levelById } from '../../levels/runner-levels';
import { prologue, prologueEscape } from '../../story/prologue';
import { rescueScene } from '../../story/rescue-scene';
import { doorScene, StoryScene } from '../../story/story-scenes';
import { bakeryEpilogueScene, bossFreedScene, farewellScene, finaleScene, zoneIntroScene } from '../../story/zone-scenes';
import { RunnerStoryComponent } from '../runner-story/runner-story.component';

/** Una cinemática del menú: su nombre (clave de `PACK_LAB.scenes` y sus parámetros) y cómo se arma. */
interface LabScene {
  id: string;
  key: string;
  params?: Record<string, unknown>;
  /** Las zonas que se pueden elegir para esta escena (la llegada: las 7; el jefe liberado: las 6 con jefe); sin ellas, no hay selector. */
  zones?: readonly number[];
  build: (hero: string, zone: number) => StoryScene;
}

const ALL_ZONES = [1, 2, 3, 4, 5, 6, 7] as const;
const BOSS_ZONES = [1, 2, 3, 4, 5, 6] as const;

/**
 * Las **cinemáticas** del Chess Runner en el Laboratorio, en el orden de la historia, para verlas sin jugar hasta ellas: el prólogo y la
 * huida, la primera puerta, la llegada a una zona, el rescate de NG, el jefe que recupera su color, la despedida de NG, el final y el
 * epílogo en la panadería (con la revancha). Se
 * elige quién corre (el que sale en las escenas con personaje) y, en las de una zona, cuál. Se reproduce en el mismo `runner-story` de la
 * página, con su sonido. No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-scenes',
  standalone: true,
  imports: [TranslocoPipe, RunnerStoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-scenes">
      <h3 class="text-xl font-semibold mb-2">{{ 'PACK_LAB.scenes.title' | transloco }}</h3>
      <p class="text-sm text-base-content/60">{{ 'PACK_LAB.scenes.hint' | transloco }}</p>

      <div class="flex flex-wrap items-center gap-1" role="group" [attr.aria-label]="'PACK_LAB.scenes.hero' | transloco">
        <span class="mr-1 text-sm font-semibold">{{ 'PACK_LAB.scenes.hero' | transloco }}</span>
        @for (id of heroes; track id) {
        <button type="button" class="btn btn-xs" [class.btn-primary]="id === hero" [class.btn-ghost]="id !== hero" [attr.aria-pressed]="id === hero"
          data-testid="lab-scene-hero" [attr.data-id]="id" (click)="hero = id; replay()">{{ name(id) }}</button>
        }
      </div>

      <div class="flex flex-wrap gap-1" role="group" [attr.aria-label]="'PACK_LAB.scenes.title' | transloco">
        @for (s of scenes; track s.id) {
        <button type="button" class="btn btn-sm" [class.btn-primary]="s.id === selected?.id" [class.btn-ghost]="s.id !== selected?.id"
          [attr.aria-pressed]="s.id === selected?.id" data-testid="lab-scene" [attr.data-id]="s.id" (click)="play(s)">
          {{ s.key | transloco: s.params }}
        </button>
        }
      </div>

      @if (selected?.zones; as zones) {
      <div class="flex flex-wrap items-center gap-1" role="group" [attr.aria-label]="'PACK_LAB.scenes.zone' | transloco">
        <span class="mr-1 text-sm font-semibold">{{ 'PACK_LAB.scenes.zone' | transloco }}</span>
        @for (z of zones; track z) {
        <button type="button" class="btn btn-xs" [class.btn-primary]="z === zone" [class.btn-ghost]="z !== zone" [attr.aria-pressed]="z === zone"
          data-testid="lab-scene-zone" [attr.data-zone]="z" (click)="zone = z; replay()">
          {{ z }} · {{ 'CHESS_RUNNER.world.zoneNames.' + z | transloco }}
        </button>
        }
      </div>
      }

      @if (scene) {
      <div class="overflow-hidden rounded-box bg-base-300" data-testid="lab-scene-stage">
        <app-runner-story [scene]="scene" [character]="hero + '_monstruo'" (finished)="ended = true" (failed)="ended = true"></app-runner-story>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-sm" data-testid="lab-scene-replay" (click)="replay()">{{ 'PACK_LAB.scenes.replay' | transloco }}</button>
        @if (ended) { <span class="text-sm text-base-content/60">{{ 'PACK_LAB.scenes.ended' | transloco }}</span> }
      </div>
      }
    </section>
  `,
})
export class PackLabScenesComponent {
  readonly heroes = CASTLE_IDS;
  hero = CASTLE_IDS[0];
  /** La zona de las escenas que la usan (la llegada y el jefe liberado). */
  zone = 1;

  readonly scenes: LabScene[] = [
    { id: 'prologue', key: 'PACK_LAB.scenes.prologue', build: () => ({ ...prologue }) },
    { id: 'escape', key: 'PACK_LAB.scenes.escape', build: () => prologueEscape() },
    { id: 'door', key: 'PACK_LAB.scenes.door', build: () => doorScene(0) },
    { id: 'zoneIntro', key: 'PACK_LAB.scenes.zoneIntro', zones: ALL_ZONES, build: (hero, zone) => zoneIntroScene({ zone, hero }) },
    ...RESCUE_ONLY_IDS.map((id) => ({
      id: `rescue-${id}`,
      key: 'PACK_LAB.scenes.rescue',
      params: { name: PACK_NAMES[id] ?? id },
      build: (hero: string) => {
        const def = levelById(cageOf(id) ?? '');
        return rescueScene({ hero, rescued: [id], world: def?.world ?? 'day', chapter: def?.backdropChapter ?? 0 });
      },
    })),
    { id: 'bossFreed', key: 'PACK_LAB.scenes.bossFreed', zones: BOSS_ZONES, build: (hero, zone) => bossFreedScene({ zone, hero }) },
    ...RESCUE_ONLY_IDS.map((id) => ({
      id: `farewell-${id}`,
      key: 'PACK_LAB.scenes.farewell',
      params: { name: PACK_NAMES[id] ?? id },
      build: (hero: string) => {
        const zone = levelById(farewellOf(id) ?? '')?.zone ?? 6;
        // Quien corre, el primero junto al fuego; luego el resto de la manada
        const pack = [hero, ...PACK_IDS.filter((other) => other !== hero && other !== id)].filter((other) => other !== id);
        return farewellScene({ id, pack, zone });
      },
    })),
    { id: 'finale', key: 'PACK_LAB.scenes.finale', build: (hero) => finaleScene({ pack: [hero, ...CASTLE_IDS.filter((id) => id !== hero)], star: true }) },
    { id: 'bakery', key: 'PACK_LAB.scenes.bakery', build: (hero) => bakeryEpilogueScene({ pack: [hero, ...CASTLE_IDS.filter((id) => id !== hero)], star: true }) },
  ];

  selected: LabScene | null = null;
  scene: StoryScene | null = null;
  ended = false;

  name(id: string): string {
    return PACK_NAMES[id] ?? id;
  }

  play(entry: LabScene): void {
    this.selected = entry;
    if (entry.zones && !entry.zones.includes(this.zone)) {
      this.zone = entry.zones[0];
    }
    this.replay();
  }

  /** Vuelve a armar la escena (una nueva, para que `runner-story` la empiece de cero). */
  replay(): void {
    if (!this.selected) {
      return;
    }
    this.ended = false;
    this.scene = this.selected.build(this.hero, this.zone);
  }
}
