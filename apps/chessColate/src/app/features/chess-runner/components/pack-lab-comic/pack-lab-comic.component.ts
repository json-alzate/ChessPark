import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { PACK_IDS, PACK_NAMES, ROUTE } from '../../campaign/runner-pack.util';
import { Comic, ComicPage, heroComic, heroSpan, isDraft, stripAt } from '../../comics/runner-comics';
import { LEVELS } from '../../levels/runner-levels';
import { PackAssetsService } from '../../services/pack-assets.service';
import { MapFace, RouteView } from '../../utils/runner-world.util';
import { RunnerComicComponent } from '../runner-comic/runner-comic.component';
import { RunnerWorldMapComponent } from '../runner-world-map/runner-world-map.component';

/** Todo el camino con sus tres medallas: en el laboratorio se ve entero, sin candados. */
const ALL_MEDALS: Readonly<Record<string, number>> = Object.fromEntries(ROUTE.map((point) => [point, 3]));
/** Los puntos que se pueden tocar en el mapa (todos, para llevar ahí la carita). */
const ALL_POINTS: readonly string[] = ROUTE;
/** Lo que tarda la carita en llegar al punto siguiente antes de que salga la tira. */
const ARRIVE_MS = 900;

const levelOf = (point: string) => LEVELS.find((level) => level.id === point);

/**
 * El **cómic de la manada** en el Laboratorio, tal como saldrá en el juego: se elige personaje, se lleva su carita a un punto del mapa
 * (tocándolo) y «Terminar el punto» hace lo que hará el juego: avanza al siguiente y, si en el que se terminó vive una tira suya, la
 * enseña. Abajo, su historia entera (las tiras dibujadas y las que aún son guion) y la introducción, para leerlas sin recorrer el mapa.
 * En el juego el cómic aún está apagado (`COMIC_IN_GAME`). No guarda nada.
 */
@Component({
  selector: 'app-pack-lab-comic',
  standalone: true,
  imports: [TranslocoPipe, RunnerWorldMapComponent, RunnerComicComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="space-y-3" data-testid="lab-comic">
      <h3 class="text-xl font-semibold">{{ 'PACK_LAB.comic.title' | transloco }}</h3>
      <p class="text-sm text-base-content/60">{{ 'PACK_LAB.comic.hint' | transloco }}</p>

      <div class="flex flex-wrap items-center gap-1" role="group" [attr.aria-label]="'PACK_LAB.comic.hero' | transloco">
        <span class="mr-1 text-sm font-semibold">{{ 'PACK_LAB.comic.hero' | transloco }}</span>
        @for (id of heroes; track id) {
        <button type="button" class="btn btn-xs gap-1" [class.btn-primary]="id === hero" [class.btn-ghost]="id !== hero" [attr.aria-pressed]="id === hero"
          data-testid="lab-comic-hero" [attr.data-id]="id" (click)="choose(id)">
          <img [src]="faceUrl(id)" alt="" width="14" height="14" class="[image-rendering:pixelated]" />{{ name(id) }}
        </button>
        }
      </div>

      <div class="flex justify-center">
        <app-runner-world-map [compact]="true" [route]="route" [faces]="faces" [gateOpen]="true" [compactHeight]="360" [chapterCount]="20"
          [playable]="points" (levelSelected)="moveTo($event)"></app-runner-world-map>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span class="min-w-0 flex-1 text-sm" data-testid="lab-comic-at">
          {{ 'PACK_LAB.comic.at' | transloco: { name: name(hero) } }}
          <b>{{ zoneKey(point) | transloco }} · {{ 'CHESS_RUNNER.comics.point' | transloco: { n: orderOf(point) } }}</b>
          @if (stripHere) {
          <span class="badge badge-warning badge-sm ml-1">{{ 'PACK_LAB.comic.hasStrip' | transloco }}</span>
          }
        </span>
        <button type="button" class="btn btn-primary btn-sm" [disabled]="atEnd || arriving" data-testid="lab-comic-finish" (click)="finish()">
          {{ 'PACK_LAB.comic.finish' | transloco }}
        </button>
      </div>
      @if (note; as n) {
      <p class="text-sm text-base-content/60" data-testid="lab-comic-note">{{ n | transloco }}</p>
      }

      <div class="space-y-1">
        <p class="text-sm font-semibold" data-testid="lab-comic-count">
          {{ 'PACK_LAB.comic.count' | transloco: { name: name(hero), count: strips.length, drawn: drawnCount } }}
        </p>
        <div class="flex flex-wrap gap-1">
          <button type="button" class="btn btn-sm" data-testid="lab-comic-intro" (click)="openIntro()">{{ 'CHESS_RUNNER.comics.atStart' | transloco }}</button>
          @for (s of strips; track s.id) {
          <button type="button" class="btn btn-sm" [class.btn-outline]="!draft(s)" [class.btn-ghost]="draft(s)" [class.opacity-70]="draft(s)"
            data-testid="lab-comic-strip" [attr.data-id]="s.id" [attr.data-draft]="draft(s)" (click)="show(s)">
            <span class="font-mono text-xs">{{ s.point }}</span> {{ 'CHESS_RUNNER.comics.pages.' + s.id + '.title' | transloco }}
            @if (draft(s)) { <span class="text-xs">✎</span> }
          </button>
          }
        </div>
      </div>
    </section>

    <!-- La tira, como saldrá en el juego al terminar su punto (o la introducción, como cómic) -->
    @if (shown; as comic) {
    <div class="fixed inset-0 z-[60] overflow-y-auto bg-black/70 py-6 backdrop-blur-sm" data-testid="lab-comic-overlay" (click)="close()">
      <div class="mx-auto w-full max-w-[720px] rounded-box bg-base-100" (click)="$event.stopPropagation()">
        <app-runner-comic [comic]="comic" [open]="shownOpen" [strip]="shownStrip" (back)="close()" />
      </div>
    </div>
    }
  `,
})
export class PackLabComicComponent implements OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);

  readonly heroes = PACK_IDS;
  readonly points = ALL_POINTS;
  hero = 'luna';
  comic: Comic = heroComic(this.hero);
  point = ROUTE[0];
  route: RouteView = this.routeAt(this.point);
  faces: MapFace[] = this.facesAt(this.point);
  /** Lo que se enseña encima: una tira sola o la introducción. */
  shown: Comic | null = null;
  shownOpen: boolean[] = [];
  shownStrip = false;
  /** Un aviso tras terminar un punto (no había tira, o llegó al final). */
  note: string | null = null;
  /** La carita va de camino al punto siguiente (la tira sale al llegar). */
  arriving = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** Sus tiras, en el orden del camino. */
  get strips(): readonly ComicPage[] {
    return this.comic.pages.filter((page) => !!page.point);
  }

  get drawnCount(): number {
    return this.strips.filter((page) => !isDraft(page)).length;
  }

  /** La tira que vive en el punto donde está (si hay). */
  get stripHere(): ComicPage | null {
    return this.comic.pages[stripAt(this.comic, this.point)] ?? null;
  }

  get atEnd(): boolean {
    return ROUTE.indexOf(this.point) >= heroSpan(this.hero).to;
  }

  name(id: string): string {
    return PACK_NAMES[id] ?? id;
  }

  faceUrl(id: string): string {
    return PackAssetsService.url(PackAssetsService.PACK_BASE, `pack-${id}-marker.png`);
  }

  zoneKey(point: string): string {
    return `CHESS_RUNNER.world.zoneNames.${levelOf(point)?.zone ?? 1}`;
  }

  orderOf(point: string): number | string {
    return levelOf(point)?.order ?? point;
  }

  draft(page: ComicPage): boolean {
    return isDraft(page);
  }

  /** Otro personaje: su historia, desde el principio de su tramo. */
  choose(id: string): void {
    this.hero = id;
    this.comic = heroComic(id);
    this.note = null;
    this.place(ROUTE[heroSpan(id).from]);
  }

  /** Se tocó un punto del mapa: la carita va ahí (solo dentro de su tramo). */
  moveTo(point: string): void {
    const { from, to } = heroSpan(this.hero);
    const index = ROUTE.indexOf(point);
    if (index < from || index > to) return;
    this.note = null;
    this.place(point);
  }

  /** Lo que hará el juego al terminar el punto: avanza al siguiente y, si aquí vivía una tira suya, la enseña al llegar. */
  finish(): void {
    const done = this.point;
    const strip = this.stripHere;
    this.place(this.nextPoint(done));
    this.note = strip ? null : this.atEnd ? 'PACK_LAB.comic.end' : 'PACK_LAB.comic.noStrip';
    if (!strip) return;
    this.arriving = true;
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.arriving = false;
      this.show(strip);
      this.cdr.markForCheck();
    }, ARRIVE_MS);
  }

  show(page: ComicPage): void {
    this.shown = { id: 'strip', pages: [page] };
    this.shownOpen = [true];
    this.shownStrip = true;
  }

  openIntro(): void {
    const intro = this.comic.pages.filter((page) => !page.point);
    this.shown = { id: 'intro', pages: intro };
    this.shownOpen = intro.map(() => true);
    this.shownStrip = false;
  }

  close(): void {
    this.shown = null;
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  /** El siguiente punto que se juega (los de rescate vacíos se pasan de largo, como en el juego). */
  private nextPoint(point: string): string {
    const { to } = heroSpan(this.hero);
    let index = ROUTE.indexOf(point) + 1;
    while (index < to && levelOf(ROUTE[index])?.kind === 'rescue') index++;
    return ROUTE[Math.min(index, to)];
  }

  private place(point: string): void {
    this.point = point;
    this.route = this.routeAt(point);
    this.faces = this.facesAt(point);
  }

  private routeAt(point: string): RouteView {
    return { point, medals: ALL_MEDALS, gated: false, open: true, cages: [], cageSpots: [] };
  }

  private facesAt(point: string): MapFace[] {
    return [{ id: this.hero, point, square: null, active: true }];
  }
}
