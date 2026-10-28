import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTranslocoTesting } from '@tests/support/transloco-testing';
import { MAP_ZONA, PACK_VARIOS } from '@tests/support/pack-lab';

import { CampaignStep } from '@features/chess-runner/campaign/runner-campaign.model';
import { newCampaign } from '@features/chess-runner/campaign/runner-campaign.util';
import { CHAPTERS } from '@features/chess-runner/campaign/runner-curriculum';
import { RunnerStartComponent, RunnerStartReview } from '@features/chess-runner/components/runner-start/runner-start.component';
import { PackAssetsService } from '@features/chess-runner/services/pack-assets.service';
import { normalizeMap, normalizePack } from '@features/chess-runner/utils/pack-manifest.util';

const PASO: CampaignStep = { kind: 'block', chapter: 4, theme: 'skewer', index: 2, total: 5, eloOffset: 0 };
const REPASOS: RunnerStartReview[] = [
  { theme: 'fork', kind: 'weak', name: 'Horquilla' },
  { theme: 'hangingPiece', kind: 'mastered', name: 'Pieza colgada' },
];

/** Solo lo que dice el armario al lector de pantalla; el resto de textos se pinta con su clave. */
const TEXTOS = {
  CHESS_RUNNER: {
    wardrobe: {
      aria: '{{name}}: {{state}}',
      skins: { choco: 'Chocolate', golden: 'Dorado' },
      state: { worn: 'puesto', owned: 'ponérselo', affordable: 'comprar por {{price}} galletas', locked: 'faltan galletas ({{price}})' },
    },
  },
};

describe('RunnerStartComponent', () => {
  let fixture: ComponentFixture<RunnerStartComponent>;
  const service = { load: jest.fn(), brokenImages: jest.fn() };
  const salidas = { play: 0, review: [] as string[], buy: [] as string[] };
  const el = (id: string) => fixture.nativeElement.querySelector(`[data-testid=${id}]`) as HTMLElement | null;
  const todos = (id: string) => Array.from(fixture.nativeElement.querySelectorAll(`[data-testid=${id}]`)) as HTMLElement[];

  async function pintar(cambios: Partial<RunnerStartComponent> = {}) {
    fixture = TestBed.createComponent(RunnerStartComponent);
    const pantalla = fixture.componentInstance;
    Object.assign(pantalla, {
      campaign: { ...newCampaign(), chapter: 4, powers: ['nose', 'spring'] },
      step: PASO,
      patternName: 'Enfilada',
      chapterCount: CHAPTERS.length,
      reviews: REPASOS,
      dayStreak: 4,
      goal: 'keep',
      wardrobe: [{ id: 'choco', price: 0, swatch: '#8c5a43', state: 'worn' }],
      wallet: 120,
      ...cambios,
    });
    pantalla.play.subscribe(() => salidas.play++);
    pantalla.review.subscribe((t) => salidas.review.push(t));
    pantalla.buy.subscribe((t) => salidas.buy.push(t));
    fixture.detectChanges();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    salidas.play = 0;
    salidas.review = [];
    salidas.buy = [];
    jest.useFakeTimers();
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    service.load.mockResolvedValue({ characters: normalizePack(PACK_VARIOS), map: normalizeMap(MAP_ZONA), backdrop: {}, missing: [], version: '' });
    service.brokenImages.mockResolvedValue([]);
    await TestBed.configureTestingModule({
      imports: [RunnerStartComponent],
      providers: [provideTranslocoTesting(TEXTOS), { provide: PackAssetsService, useValue: service }],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('enseña el siguiente tema táctico con su capítulo y lo que lleva del bloque', async () => {
    await pintar();

    expect(el('start-next-label')!.textContent).toContain('start.next');
    // El tema táctico es el título de la pantalla (h2) para el lector de pantalla
    expect(el('start-next-theme')!.tagName).toBe('H2');
    expect(el('start-next-theme')!.textContent).toBe('Enfilada');
    expect(el('start-chapter')!.textContent).toContain('start.chapter');
    expect(el('start-block')!.querySelectorAll('span')).toHaveLength(5);
    expect(el('start-boss')).toBeNull();
    expect(el('start-round')).toBeNull();
  });

  it('si toca un repaso o el guardián, lo dice', async () => {
    await pintar({ step: { ...PASO, kind: 'review', index: 0, total: 2 } });
    expect(el('start-next-label')!.textContent).toContain('start.nextReview');
    expect(el('start-block')).toBeNull();

    fixture.destroy();
    await pintar({ step: { ...PASO, index: 4 } });
    expect(el('start-boss')!.textContent).toContain('start.boss');
    // Es un aviso amable, no un error: el color va en el icono y el texto se queda legible en los temas claros
    expect(el('start-boss')!.querySelector('ion-icon')!.classList).toContain('text-warning');
    expect(el('start-boss')!.classList).not.toContain('text-warning');
    expect(el('start-boss')!.classList).not.toContain('text-error');
  });

  it('un solo botón para jugar', async () => {
    await pintar();

    expect(todos('start-play')).toHaveLength(1);
    el('start-play')!.click();
    expect(salidas.play).toBe(1);
  });

  it('el mapa va en su versión compacta y el monstruo líder al lado del tema', async () => {
    await pintar();

    expect(el('world-map')!.getAttribute('data-compact')).toBe('true');
    expect(el('world-zone')).toBeNull();
    expect(el('start-next')!.querySelector('app-runner-leader')).not.toBeNull();
  });

  it('las chips de repaso dicen por qué (flojo o dominado) y al tocarlas piden la lección', async () => {
    await pintar();

    const chips = todos('start-review') as HTMLButtonElement[];
    expect(chips.map((c) => c.getAttribute('data-kind'))).toEqual(['weak', 'mastered']);
    expect(chips[0].textContent).toContain('Horquilla');
    expect(chips[0].textContent).toContain('start.weak');
    expect(chips[1].textContent).toContain('start.mastered');
    expect(chips[0].getAttribute('aria-label')).toContain('start.reviewAria');
    expect(chips.every((c) => !c.disabled)).toBe(true);
    chips[1].click();
    expect(salidas.review).toEqual(['hangingPiece']);
  });

  it('un nombre de tema largo no se corta en una línea: la chip crece hacia abajo', async () => {
    await pintar({ reviews: [{ theme: 'discoveredAttack', kind: 'weak', name: 'Ataque a la descubierta' }] });
    const nombre = el('start-review-name')!;
    expect(nombre.textContent).toBe('Ataque a la descubierta');
    expect(nombre.classList).toContain('line-clamp-2');
    expect(nombre.classList).not.toContain('truncate');
  });

  it('sin temas aprendidos no hay sección de repaso', async () => {
    await pintar({ reviews: [] });
    expect(el('start-reviews')).toBeNull();
  });

  it('el hábito: la racha y la meta de hoy', async () => {
    await pintar();
    expect(el('start-streak')!.textContent).toContain('start.streakMany');
    expect(el('start-goal')!.getAttribute('data-state')).toBe('keep');
    expect(el('start-goal')!.textContent).toContain('start.goalKeep');

    // Con un solo día no hay racha que contar (la meta ya lo dice)
    fixture.destroy();
    await pintar({ dayStreak: 1, goal: 'keep' });
    expect(el('start-streak')).toBeNull();
    expect(el('start-goal')!.textContent).toContain('start.goalKeep');

    fixture.destroy();
    await pintar({ dayStreak: 0, goal: 'start' });
    expect(el('start-streak')).toBeNull();
    expect(el('start-goal')!.textContent).toContain('start.goalStart');
  });

  it('debajo van los poderes y el armario, con las galletas', async () => {
    await pintar();

    // Cada bloque con su título, sin uno común repetido encima
    expect(el('powers')!.querySelector('h3')!.textContent).toContain('powers.title');
    expect(el('wardrobe')!.querySelector('h3')!.textContent).toContain('wardrobe.title');
    expect(fixture.nativeElement.textContent).not.toContain('start.locker');
    expect(todos('power-item')).toHaveLength(2);
    expect(el('wallet')!.textContent).toContain('120');
    expect(todos('skin')).toHaveLength(1);
  });

  it('sin poderes, solo sale el armario (sin título de poderes)', async () => {
    await pintar({ campaign: { ...newCampaign(), chapter: 0, powers: [] } });

    expect(el('powers')).toBeNull();
    expect(el('wardrobe')).not.toBeNull();
  });

  it('cada pelaje del armario dice su nombre y su estado al lector de pantalla', async () => {
    await pintar({
      wardrobe: [
        { id: 'choco', price: 0, swatch: '#8c5a43', state: 'worn' },
        { id: 'golden', price: 300, swatch: '#e0b040', state: 'affordable' },
      ],
    });

    const [puesto, comprable] = todos('skin');
    expect(puesto.getAttribute('aria-label')).toBe('Chocolate: puesto');
    expect(comprable.getAttribute('aria-label')).toBe('Dorado: comprar por 300 galletas');
  });
});
