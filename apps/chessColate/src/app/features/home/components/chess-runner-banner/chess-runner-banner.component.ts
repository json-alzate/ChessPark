import {
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { play } from 'ionicons/icons';
import { TranslocoPipe } from '@jsverse/transloco';

import { AppearanceService } from '@core/app/appearance.service';
import { RunnerPiecesService } from '@features/chess-runner/services/runner-pieces.service';
import { RunnerRecordService } from '@features/chess-runner/services/runner-record.service';

/** Un monstruo de la manada: su hoja de «run» (4 cuadros) y el tamaño de cada cuadro (los de `pack.json`). */
interface PackMember {
  id: string;
  cellW: number;
  cellH: number;
}

/** Un monstruo en la pista. */
interface BannerRunner extends PackMember {
  /** Distancia en px desde el borde derecho de la pista hasta su borde derecho (las piezas entran por la derecha). */
  right: number;
  /** Lo mismo hasta su centro: ahí salta cuando le pasa una pieza. */
  center: number;
}

/** El piso del suelo: el de siempre del Runner, o las casillas del elegido en la tienda pintadas encima. */
interface BannerFloor {
  light: string;
  dark: string;
  /** El filo de luz de arriba: la casilla clara, más clara todavía (como `rendering/runner-floor.ts`). */
  edge: string;
}

/** Un mundo del juego: sus capas en `assets/images/runner-zones/`. */
interface BannerZone {
  zone: number;
}

/** Una zona en pantalla; `key` cambia cada vez que entra una, para que su cortina arranque de nuevo. */
interface ShownZone {
  key: number;
  zone: BannerZone;
}

type Phase = 'intro' | 'run';

/** Los 7 mundos en orden (como `zones.json`). */
const ZONES: readonly BannerZone[] = [1, 2, 3, 4, 5, 6, 7].map((zone) => ({ zone }));

/** Toda la manada en fila, de la que encabeza (a la derecha, Choco: el primero en saltar) a la última, alternando tamaños. */
const PACK: readonly PackMember[] = [
  { id: 'choco_monstruo', cellW: 54, cellH: 44 },
  { id: 'luna_monstruo', cellW: 38, cellH: 34 },
  { id: 'zack_monstruo', cellW: 58, cellH: 47 },
  { id: 'romeo_monstruo', cellW: 45, cellH: 39 },
  { id: 'nannukk_monstruo', cellW: 72, cellH: 58 },
  { id: 'gatita_monstruo', cellW: 35, cellH: 30 },
  { id: 'tony_monstruo', cellW: 54, cellH: 44 },
  { id: 'maryluna_monstruo', cellW: 41, cellH: 36 },
  { id: 'kiana_monstruo', cellW: 58, cellH: 47 },
  { id: 'tormenta_monstruo', cellW: 54, cellH: 44 },
];
const PACK_WIDTH = PACK.reduce((sum, member) => sum + member.cellW, 0);

/** Margen entre los bordes del banner y el primero y el último de la manada. */
const EDGE = 12;
/**
 * Lo mínimo libre entre dos monstruos. Si en el ancho no caben los diez a tamaño real con este hueco (un celular), la manada y las
 * piezas se achican lo justo; si sobra sitio, el hueco crece y se reparten a lo ancho.
 */
const MIN_GAP = 3;

/** Lado en px de cada pieza (como `PIECE_DRAW_SIZE` en la carrera). */
const PIECE_SIZE = 30;
/** Lo rápido que vienen las piezas: lo mismo que corre el suelo (un mosaico de 128 px en 0,91 s, ver el SCSS), como en la carrera. */
const PIECE_SPEED = 140;
/** Distancia entre una pieza y la siguiente, en px; se repite en bucle para que lleguen con ritmo y no como un metrónomo. */
const PIECE_GAPS = [230, 190, 290, 210, 330, 200];
const GAPS_TOTAL = PIECE_GAPS.reduce((sum, gap) => sum + gap, 0);
/** Las piezas que van saliendo, alternando colores como las del ejercicio. */
const PIECE_ORDER = ['wp', 'bn', 'wb', 'br', 'wq', 'bk', 'bp', 'wn', 'bb', 'wr', 'bq', 'wk'];

/** Medio salto, en s: la cumbre llega justo cuando la pieza le pasa por el centro. */
const JUMP_HALF_S = 0.3;
/** Alto del salto a tamaño real, en px: algo más que la pieza más alta del set. */
const JUMP_HEIGHT = 32;

/** Portada («Chess Runner · ¡Salta con la manada!»). */
const INTRO_MS = 3600;
/** Lo que dura cada zona. */
const ZONE_MS = 6400;
/** Zonas que recorre la manada antes de volver a la portada. */
const ZONES_PER_RUN = 3;
/** Lo que tarda la cortina de una zona a la siguiente (igual que `zone-wipe` en el SCSS). */
const WIPE_MS = 900;

/**
 * Banner del Chess Runner en el home, en bucle: primero una portada de videojuego con «Jugar», luego toda
 * la manada de monstruos, en fila sobre el suelo de tablero del juego, recorre las zonas saltando las piezas
 * que le salen al paso, como en la carrera, y vuelta a la portada. Las piezas son las del set elegido en la
 * tienda del Runner o, si nunca eligió uno, las de Ajustes; el piso, el de la tienda. Enlaza a `/chess-runner`.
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
  private readonly records = inject(RunnerRecordService);
  private readonly pieceSets = inject(RunnerPiecesService);
  private readonly appearance = inject(AppearanceService);

  private readonly zone = inject(NgZone);
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly runnerEls = viewChildren<ElementRef<HTMLElement>>('runner');
  private readonly pieceEls = viewChildren<ElementRef<HTMLImageElement>>('piece');

  /** Toda la manada repartida a lo ancho de la pista (se recalcula si cambia el ancho). Vacía hasta medirla. */
  readonly runners = signal<readonly BannerRunner[]>([]);
  /** El tamaño de la manada y las piezas: 1 (el del juego) salvo si no caben, ver `MIN_GAP`. */
  readonly scale = signal(1);
  /** Los huecos para piezas: los justos para las que caben a la vez en la pista; cada uno se reutiliza. */
  readonly pieceSlots = signal<readonly number[]>([]);
  readonly pieceSize = computed(() => Math.round(PIECE_SIZE * this.scale()));
  /** Las casillas del piso elegido en la tienda del Runner; `null`, el de siempre (la tira tal cual). */
  readonly floor = signal<BannerFloor | null>(null);

  /** Las doce piezas del set (el de la tienda del Runner o, si no eligió ninguno, el de Ajustes). Vacío mientras carga o si falla. */
  private pieceUrls: ReadonlyMap<string, string> = new Map();
  /** Ancho de la pista, en px. */
  private width = 0;
  /** Segundos de carrera (solo corren mientras el banner se ve). */
  private clock = 0;
  /** La primera pieza que aún no ha salido por la izquierda. */
  private firstPiece = 0;
  /** La pieza que muestra cada hueco y con qué set (para cambiar la imagen solo cuando hace falta). */
  private slotPiece: number[] = [];
  private slotUrls: (ReadonlyMap<string, string> | null)[] = [];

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
    afterNextRender(() => this.startTrack());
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
        // En cada vuelta, por si cambió el set en la tienda o en Ajustes (la primera espera la partida de la nube)
        void this.loadPieces(first);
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

  // ------------------------------------------------------------------ la pista

  /**
   * Mide la pista (y vuelve a medirla si cambia de ancho) y, con movimiento, arranca la carrera: las piezas vienen por el suelo a la
   * velocidad del camino y cada monstruo salta cuando una le pasa por debajo, como en el juego. Va fuera de Angular, cuadro a cuadro,
   * y se detiene mientras el banner no se ve (otra pantalla, o fuera del scroll).
   */
  private startTrack(): void {
    const element = this.track().nativeElement;
    const resize = new ResizeObserver(() => this.zone.run(() => this.layout(element.clientWidth)));
    resize.observe(element);
    this.destroyRef.onDestroy(() => resize.disconnect());
    this.layout(element.clientWidth);

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let visible = false;
    let frame: number | null = null;
    let last = 0;
    const tick = (now: number) => {
      // Un cuadro tardío (pestaña en segundo plano) no hace saltar la carrera
      this.clock += Math.min(0.05, (now - last) / 1000);
      last = now;
      this.step();
      frame = visible ? requestAnimationFrame(tick) : null;
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && frame === null) {
        last = performance.now();
        frame = this.zone.runOutsideAngular(() => requestAnimationFrame(tick));
      }
    });
    seen.observe(element);
    this.destroyRef.onDestroy(() => {
      seen.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      visible = false;
    });
  }

  /**
   * Pone la manada en fila a lo ancho, con el primero y el último a `EDGE` de los bordes y el mismo hueco entre todos (achicándola si
   * no cabe), y prepara los huecos para las piezas.
   */
  private layout(width: number): void {
    if (!width || width === this.width) return;
    this.width = width;
    const room = width - 2 * EDGE;
    const scale = Math.min(1, (room - (PACK.length - 1) * MIN_GAP) / PACK_WIDTH);
    const gap = (room - PACK_WIDTH * scale) / (PACK.length - 1);
    let right = EDGE;
    this.runners.set(
      PACK.map((member) => {
        const w = member.cellW * scale;
        const center = right + w / 2;
        right += w + gap;
        // La caja va a tamaño real centrada en su sitio; el dibujo se achica desde el centro de sus pies
        return { ...member, center, right: Math.round(center - member.cellW / 2) };
      })
    );
    this.scale.set(scale);
    const slots = Math.ceil((width + PIECE_SIZE) / Math.min(...PIECE_GAPS)) + 1;
    this.pieceSlots.set(Array.from({ length: slots }, (_, i) => i));
    this.slotPiece = [];
    this.slotUrls = [];
  }

  /** Dónde sale la pieza `k`: cuánto tiene que avanzar la carrera para que entre por la derecha. */
  private pieceStart(k: number): number {
    let offset = Math.floor(k / PIECE_GAPS.length) * GAPS_TOTAL;
    for (let i = 0; i < k % PIECE_GAPS.length; i++) offset += PIECE_GAPS[i];
    return offset;
  }

  /** Un cuadro: coloca las piezas que están en la pista y la altura de cada monstruo. */
  private step(): void {
    const pieces = this.pieceEls();
    const runners = this.runnerEls();
    const layout = this.runners();
    if (!pieces.length || runners.length !== layout.length) return;

    const run = this.clock * PIECE_SPEED;
    const scale = this.scale();
    const half = this.pieceSize() / 2;
    const jump = JUMP_HEIGHT * scale + 4 * (1 - scale);
    // Distancia del centro de la pieza `k` al borde derecho (negativa: aún no entra)
    const at = (k: number) => run - this.pieceStart(k) - half;
    while (at(this.firstPiece) > this.width + half) this.firstPiece++;

    const onTrack: number[] = [];
    for (let k = this.firstPiece; at(k) > -half && onTrack.length < pieces.length; k++) onTrack.push(at(k));

    pieces.forEach(({ nativeElement: img }, slot) => {
      const k = this.firstPiece + ((slot - this.firstPiece) % pieces.length + pieces.length) % pieces.length;
      const index = k - this.firstPiece;
      const url = this.pieceUrls.get(PIECE_ORDER[k % PIECE_ORDER.length]);
      if (index >= onTrack.length || !url) {
        img.style.visibility = 'hidden';
        return;
      }
      if (this.slotPiece[slot] !== k || this.slotUrls[slot] !== this.pieceUrls) {
        img.src = url;
        this.slotPiece[slot] = k;
        this.slotUrls[slot] = this.pieceUrls;
      }
      img.style.visibility = 'visible';
      img.style.transform = `translate3d(${-onTrack[index]}px, 0, 0)`;
    });

    // Cada uno salta si una pieza está a menos de medio salto de su centro: la cumbre, justo encima
    runners.forEach(({ nativeElement: el }, i) => {
      const center = layout[i].center;
      let lift = 0;
      for (const position of onTrack) {
        const t = (position - center) / PIECE_SPEED;
        if (Math.abs(t) < JUMP_HALF_S) lift = Math.max(lift, jump * (1 - (t / JUMP_HALF_S) ** 2));
      }
      el.style.transform = `translate3d(0, ${-lift.toFixed(1)}px, 0)`;
    });
  }

  /**
   * El set elegido en la tienda del Runner (si nunca compró ninguno, el de Ajustes) y el piso de la tienda. Sin red, sigue con el set
   * que tenía (o sin piezas).
   */
  private async loadPieces(waitCloud: boolean): Promise<void> {
    if (waitCloud) await this.records.ready();
    const floor = this.records.shopFloor();
    this.floor.set(floor && { light: floor.light, dark: floor.dark, edge: lighten(floor.light, 0.45) });
    const style = this.records.shopPieces() ?? this.appearance.pieces();
    try {
      const set = await this.pieceSets.load(style);
      this.pieceUrls = set.urls;
    } catch {
      // Sin piezas la manada sigue corriendo y saltando
    }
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
    for (const l of ['sky', 'far', 'near', 'ground'] as const) {
      new Image().src = `assets/images/runner-zones/zone-${zone.zone}-${l}.png`;
    }
  }
}

/** Un color `#rrggbb` mezclado con blanco en la proporción `amount` (0 a 1), como el filo del piso en la carrera. */
function lighten(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (value >> shift) & 0xff;
    return Math.round(c + (255 - c) * amount);
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}
