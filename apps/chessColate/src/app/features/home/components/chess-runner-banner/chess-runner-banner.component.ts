import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';

/** Un monstruo de la manada: su hoja de «run» (4 cuadros), el tamaño de cada cuadro y dónde corre. */
interface BannerRunner {
  id: string;
  cellW: number;
  cellH: number;
  /** Distancia en px desde el borde derecho de la escena (el jefe está a la derecha). */
  right: number;
  /** Cuándo salta, en s dentro del ciclo del lanzamiento: justo cuando el proyectil le pasa por debajo. */
  jumpAt: number;
}

/** Un mundo del juego con su jefe: capas en `assets/images/runner-zones/`, jefe en `assets/images/bosses/`. */
interface BannerWorld {
  zone: number;
  boss: string;
  /** Un cuadro de `boss-<id>-idle.png` (la hoja trae 2). */
  bossW: number;
  bossH: number;
  /** Lo que se hunde el jefe tras el pasto: el búho del Rey es alto y si no se le cortaría la corona. */
  bossSink: number;
}

/** Los 7 mundos en orden, cada uno con su jefe (como `zones.json`). */
const WORLDS: readonly BannerWorld[] = [
  { zone: 1, boss: 'ardilla', bossW: 100, bossH: 84, bossSink: 0 },
  { zone: 2, boss: 'conejo', bossW: 92, bossH: 88, bossSink: 2 },
  { zone: 3, boss: 'mono', bossW: 104, bossH: 80, bossSink: 0 },
  { zone: 4, boss: 'caballo', bossW: 96, bossH: 88, bossSink: 2 },
  { zone: 5, boss: 'elefante', bossW: 112, bossH: 84, bossSink: 0 },
  { zone: 6, boss: 'tortuga', bossW: 112, bossH: 76, bossSink: 0 },
  { zone: 7, boss: 'rey', bossW: 120, bossH: 104, bossSink: 10 },
];

/** Cada cuánto cambia de mundo: tres lanzamientos del jefe (el ciclo dura 2,8 s, ver el SCSS). */
const WORLD_MS = 8400;
const FADE_MS = 300;

/**
 * Banner del Chess Runner en el home. Es una escena del juego a escala real (pixel art 1:1): los monstruos
 * de la manada corren hacia el jefe del mundo y saltan lo que les lanza. Cada pocos segundos pasa al
 * siguiente mundo, para enseñar los 7. Solo visual: enlaza a `/chess-runner` y usa las imágenes del
 * juego, sin depender de su código.
 */
@Component({
  selector: 'app-chess-runner-banner',
  standalone: true,
  imports: [RouterLink, IonIcon, TranslocoPipe],
  templateUrl: './chess-runner-banner.component.html',
  styleUrls: ['./chess-runner-banner.component.scss'],
})
export class ChessRunnerBannerComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly totalWorlds = WORLDS.length;

  /** De atrás hacia adelante; Choco encabeza la manada, el más cerca del jefe. */
  readonly runners: readonly BannerRunner[] = [
    { id: 'gatita_monstruo', cellW: 35, cellH: 30, right: 326, jumpAt: 1.55 },
    { id: 'luna_monstruo', cellW: 38, cellH: 34, right: 280, jumpAt: 1.25 },
    { id: 'kiana_monstruo', cellW: 58, cellH: 47, right: 214, jumpAt: 0.87 },
    { id: 'choco_monstruo', cellW: 54, cellH: 44, right: 150, jumpAt: 0.42 },
  ];

  readonly world = signal<BannerWorld>(WORLDS[0]);
  readonly fading = signal(false);

  constructor() {
    addIcons({ play });
  }

  ngOnInit(): void {
    this.preload(WORLDS[1]);
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let index = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      index = (index + 1) % WORLDS.length;
      this.fading.set(true);
      fadeTimer = setTimeout(() => {
        this.world.set(WORLDS[index]);
        this.fading.set(false);
        this.preload(WORLDS[(index + 1) % WORLDS.length]);
      }, FADE_MS);
    }, WORLD_MS);
    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      clearTimeout(fadeTimer);
    });
  }

  layer(world: BannerWorld, name: 'sky' | 'far' | 'near' | 'ground'): string {
    return `url(assets/images/runner-zones/zone-${world.zone}-${name}.png)`;
  }

  bossImage(world: BannerWorld, kind: 'idle' | 'projectile'): string {
    return `url(assets/images/bosses/boss-${world.boss}-${kind}.png)`;
  }

  /** Baja de antemano el siguiente mundo para que al cambiar no se vea la escena a medio cargar. */
  private preload(world: BannerWorld): void {
    if (typeof Image === 'undefined') return;
    const files = [
      ...(['sky', 'far', 'near', 'ground'] as const).map((l) => `assets/images/runner-zones/zone-${world.zone}-${l}.png`),
      `assets/images/bosses/boss-${world.boss}-idle.png`,
      `assets/images/bosses/boss-${world.boss}-projectile.png`,
    ];
    for (const src of files) new Image().src = src;
  }
}
