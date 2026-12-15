import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
} from '@angular/core';

import { PackAnimation, PackCharacter } from '../../models/pack.model';
import { PackAssetsService } from '../../services/pack-assets.service';
import { RunnerWardrobeService } from '../../services/runner-wardrobe.service';
import { frameAt } from '../../utils/pack-lab.util';
import { PackSpriteComponent } from '../pack-sprite/pack-sprite.component';

/** Cada cuánto avanza el reloj de la animación (ms): las tiras de reposo van a 3 fps. */
const TICK_MS = 125;

/**
 * El monstruo que guía la manada, pequeño y respirando (su tira `idle` de `pack.json`, leída con `PackAssetsService`). Si el
 * sistema pide menos movimiento se queda quieto en el primer cuadro. Si el manifiesto no carga o no trae al personaje, enseña
 * en su lugar `fallback` (el perrito con su pelaje) o nada: nunca un hueco vacío. Lleva puestos sus accesorios de la tienda
 * (`RunnerWardrobeService`) y se cambia solo cuando se los cambian. Es decorativo: no se anuncia.
 */
@Component({
  selector: 'app-runner-leader',
  standalone: true,
  imports: [PackSpriteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Un fondo suave del tema detrás: sin él, el pelaje oscuro de Nannukk se funde con la tarjeta en los temas oscuros
  host: { class: 'block shrink-0 rounded-2xl bg-base-content/10 p-1', 'aria-hidden': 'true' },
  template: `
    @if (idle; as anim) {
    <app-pack-sprite data-testid="leader" [attr.data-character]="character?.id" [src]="dressedSrc ?? url(anim.file)"
      [frameW]="character!.cellW" [frameH]="character!.cellH" [frames]="anim.frames" [frame]="frame(anim)" [zoom]="zoom" />
    } @else if (!loading && fallback) {
    <img [src]="fallback" alt="" class="h-14 w-auto [image-rendering:pixelated]" data-testid="leader-fallback" />
    }
  `,
})
export class RunnerLeaderComponent implements OnInit, OnDestroy {
  private readonly assetsService = inject(PackAssetsService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);
  private timer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;
  private clock = 0;
  private readonly wardrobe = inject(RunnerWardrobeService);
  /** La tira de reposo con sus accesorios pintados (URL de datos), o `null` si no lleva nada. */
  dressedSrc: string | null = null;

  constructor() {
    // Cuando le cambian lo que lleva puesto (en la tienda), se vuelve a vestir
    effect(() => {
      this.wardrobe.outfits();
      void this.dress();
    });
  }

  /** El personaje de `pack.json` que guía (por defecto, Nannukk en monstruo). */
  @Input() characterId = 'nannukk_monstruo';
  /** Lo que se enseña si no hay personaje (una imagen; vacía = nada). */
  @Input() fallback: string | null = null;
  @Input() zoom = 1;

  loading = true;
  character: PackCharacter | null = null;
  /** Sin animación si el sistema pide menos movimiento. */
  reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  ngOnInit(): void {
    void this.load();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private async load(): Promise<void> {
    try {
      const { characters } = await this.assetsService.load();
      this.character = characters.find((c) => c.id === this.characterId) ?? null;
      // Si su tira no carga (falta el PNG), mejor el respaldo que un cuadro vacío
      const idle = this.idle;
      if (idle && (await this.assetsService.brokenImages([this.url(idle.file)])).length > 0) this.character = null;
    } catch {
      this.character = null;
    }
    if (this.destroyed) return;
    await this.dress();
    if (this.destroyed) return;
    this.loading = false;
    if (this.idle && this.idle.frames > 1 && !this.reduceMotion) {
      // Fuera de Angular: el reloj solo repinta este componente
      this.timer = this.ngZone.runOutsideAngular(() =>
        setInterval(() => {
          this.clock += TICK_MS;
          this.cdr.detectChanges();
        }, TICK_MS),
      );
    }
    this.cdr.markForCheck();
  }

  /** La tira de reposo del personaje (o la primera que tenga), si se pudo leer. */
  get idle(): PackAnimation | null {
    const animations = this.character?.animations;
    if (!animations || !this.character?.cellW || !this.character.cellH) return null;
    return animations['idle'] ?? Object.values(animations)[0] ?? null;
  }

  /** Pinta sus accesorios sobre la tira de reposo (si lleva alguno y la tira trae sus partes). */
  private async dress(): Promise<void> {
    const idle = this.idle;
    const character = this.character;
    if (!idle || !character) return;
    const outfit = this.wardrobe.outfitOf(this.characterId);
    const parts = idle.parts ? this.url(idle.parts) : null;
    const src = await this.wardrobe.dressedUrl(this.url(idle.file), parts, character.cellW, outfit);
    if (this.destroyed || src === this.dressedSrc) return;
    this.dressedSrc = src;
    this.cdr.markForCheck();
  }

  frame(anim: PackAnimation): number {
    return this.reduceMotion ? 0 : frameAt(this.clock, anim.fps, anim.frames);
  }

  url(file: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, file);
  }
}
