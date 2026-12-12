import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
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
  /** Distancia en px desde el borde derecho de la escena (lo que lanzan los jefes entra por la derecha). */
  right: number;
  /** Cuándo salta, en s dentro del ciclo del lanzamiento: justo cuando el proyectil le pasa por debajo. */
  jumpAt: number;
}

/** Un mundo del juego: capas en `assets/images/runner-zones/` y lo que lanza su jefe (que no sale en el banner). */
interface BannerZone {
  zone: number;
  boss: string;
}

/** Una zona en pantalla; `key` cambia cada vez que entra una, para que su cortina arranque de nuevo. */
interface ShownZone {
  key: number;
  zone: BannerZone;
}

type Phase = 'intro' | 'run';

/** Los 7 mundos en orden con su jefe (como `zones.json`). */
const ZONES: readonly BannerZone[] = [
  { zone: 1, boss: 'ardilla' },
  { zone: 2, boss: 'conejo' },
  { zone: 3, boss: 'mono' },
  { zone: 4, boss: 'caballo' },
  { zone: 5, boss: 'elefante' },
  { zone: 6, boss: 'tortuga' },
  { zone: 7, boss: 'rey' },
];

/** Portada («Chess Runner · ¡Salta con la manada!»). */
const INTRO_MS = 3600;
/** Cada zona dura dos lanzamientos (el ciclo del proyectil es de 2,8 s, ver el SCSS). */
const ZONE_MS = 5600;
/** Zonas que recorre la manada antes de volver a la portada. */
const ZONES_PER_RUN = 3;
/** Lo que tarda la cortina de una zona a la siguiente (igual que `zone-wipe` en el SCSS). */
const WIPE_MS = 900;

/**
 * Banner del Chess Runner en el home, en bucle: primero una portada de videojuego con «Jugar», luego la
 * manada de monstruos recorre las zonas del juego saltando lo que les lanzan los jefes (los jefes no se
 * ven), y vuelta a la portada. Solo visual: enlaza a `/chess-runner` y usa las imágenes del juego, sin
 * depender de su código.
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

  /** De atrás hacia adelante; Choco encabeza la manada (el primero en saltar). */
  readonly runners: readonly BannerRunner[] = [
    { id: 'gatita_monstruo', cellW: 35, cellH: 30, right: 296, jumpAt: 1.44 },
    { id: 'luna_monstruo', cellW: 38, cellH: 34, right: 250, jumpAt: 1.24 },
    { id: 'kiana_monstruo', cellW: 58, cellH: 47, right: 184, jumpAt: 1.0 },
    { id: 'choco_monstruo', cellW: 54, cellH: 44, right: 120, jumpAt: 0.71 },
  ];

  readonly phase = signal<Phase>('intro');
  /** Las zonas en pantalla: casi siempre una; dos mientras la nueva entra con la cortina. */
  readonly shown = signal<ShownZone[]>([{ key: 0, zone: ZONES[0] }]);
  /** La zona por la que va la manada (la última en entrar). */
  readonly current = computed(() => {
    const list = this.shown();
    return list[list.length - 1];
  });
  /** El rótulo «Zona 2 · Praderas» que aparece al entrar a cada zona. */
  readonly zonePop = signal<ShownZone | null>(null);

  private zoneIndex = 0;
  private key = 0;

  constructor() {
    addIcons({ play });
  }

  ngOnInit(): void {
    this.preload(ZONES[1]);
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let alive = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const t = setTimeout(() => {
          timers.delete(t);
          resolve();
        }, ms);
        timers.add(t);
      });
    this.destroyRef.onDestroy(() => {
      alive = false;
      timers.forEach(clearTimeout);
    });

    const loop = async () => {
      let first = true;
      while (alive) {
        this.phase.set('intro');
        this.zonePop.set(null);
        await wait(INTRO_MS);
        if (!alive) return;
        this.phase.set('run');
        for (let i = 0; i < ZONES_PER_RUN && alive; i++) {
          // La primera vez la manada arranca en la zona de la portada; después, cada tramo empieza en una nueva
          if (!(first && i === 0)) this.nextZone(wait);
          this.zonePop.set(this.current());
          await wait(ZONE_MS);
        }
        first = false;
      }
    };
    void loop();
  }

  layer(zone: BannerZone, name: 'sky' | 'far' | 'near' | 'ground'): string {
    return `url(assets/images/runner-zones/zone-${zone.zone}-${name}.png)`;
  }

  projectile(zone: BannerZone): string {
    return `url(assets/images/bosses/boss-${zone.boss}-projectile.png)`;
  }

  /** La siguiente zona entra con una cortina desde la derecha (hacia donde corre la manada). */
  private nextZone(wait: (ms: number) => Promise<void>): void {
    this.zoneIndex = (this.zoneIndex + 1) % ZONES.length;
    const entering: ShownZone = { key: ++this.key, zone: ZONES[this.zoneIndex] };
    this.shown.update((list) => [...list.slice(-1), entering]);
    this.preload(ZONES[(this.zoneIndex + 1) % ZONES.length]);
    void wait(WIPE_MS).then(() => this.shown.update((list) => list.filter((s) => s.key === entering.key)));
  }

  /** Baja de antemano la siguiente zona para que la cortina no descubra una escena a medio cargar. */
  private preload(zone: BannerZone): void {
    if (typeof Image === 'undefined') return;
    const files = [
      ...(['sky', 'far', 'near', 'ground'] as const).map((l) => `assets/images/runner-zones/zone-${zone.zone}-${l}.png`),
      `assets/images/bosses/boss-${zone.boss}-projectile.png`,
    ];
    for (const src of files) new Image().src = src;
  }
}
