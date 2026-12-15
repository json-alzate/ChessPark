import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RunnerLeaderComponent } from '@features/chess-runner/components/runner-leader/runner-leader.component';
import { PackAssetsService } from '@features/chess-runner/services/pack-assets.service';
import { normalizePack } from '@features/chess-runner/utils/pack-manifest.util';
import { PACK_VARIOS } from '@tests/support/pack-lab';

/** Lo que devuelve `PackAssetsService.load` con la manada dada (el mapa y el escenario no importan aquí). */
const assets = (pack: unknown) => ({ characters: normalizePack(pack), map: null, backdrop: {}, missing: [], version: '' });

describe('RunnerLeaderComponent', () => {
  let fixture: ComponentFixture<RunnerLeaderComponent>;
  const service = { load: jest.fn(), brokenImages: jest.fn() };
  const el = (id: string) => fixture.nativeElement.querySelector(`[data-testid=${id}]`) as HTMLElement | null;

  async function pintar(entradas: Partial<RunnerLeaderComponent> = {}) {
    fixture = TestBed.createComponent(RunnerLeaderComponent);
    Object.assign(fixture.componentInstance, { characterId: 'nannukk', ...entradas });
    fixture.detectChanges();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    jest.useFakeTimers();
    service.load.mockResolvedValue(assets(PACK_VARIOS));
    service.brokenImages.mockResolvedValue([]);
    await TestBed.configureTestingModule({
      imports: [RunnerLeaderComponent],
      providers: [{ provide: PackAssetsService, useValue: service }],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('pinta la tira de reposo del personaje con su celda y la va animando', async () => {
    await pintar();

    const sprite = el('leader')!;
    expect(sprite.getAttribute('data-character')).toBe('nannukk');
    expect(sprite.style.backgroundImage).toContain('assets/images/pack/pack-nannukk-idle.png');
    expect(sprite.style.width).toBe('70px');
    expect(sprite.style.height).toBe('57px');
    expect(sprite.getAttribute('data-frame')).toBe('0');

    // A 3 fps, pasado un tercio de segundo va por el segundo cuadro
    jest.advanceTimersByTime(375);
    expect(sprite.getAttribute('data-frame')).toBe('1');
  });

  it('con menos movimiento se queda quieto en el primer cuadro', async () => {
    fixture = TestBed.createComponent(RunnerLeaderComponent);
    Object.assign(fixture.componentInstance, { characterId: 'nannukk', reduceMotion: true });
    fixture.detectChanges();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    fixture.detectChanges();

    jest.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(el('leader')!.getAttribute('data-frame')).toBe('0');
  });

  it('si el manifiesto no trae al personaje, enseña el respaldo', async () => {
    await pintar({ characterId: 'nadie', fallback: 'data:perrito' });

    expect(el('leader')).toBeNull();
    expect(el('leader-fallback')!.getAttribute('src')).toBe('data:perrito');
  });

  it('si la tira no carga (falta el PNG), también el respaldo', async () => {
    service.brokenImages.mockResolvedValue(['assets/images/pack/pack-nannukk-idle.png']);
    await pintar({ fallback: 'data:perrito' });

    expect(el('leader')).toBeNull();
    expect(el('leader-fallback')).not.toBeNull();
  });

  it('si el manifiesto falla y no hay respaldo, no pinta nada (ningún hueco)', async () => {
    service.load.mockRejectedValue(new Error('sin red'));
    await pintar();

    expect(el('leader')).toBeNull();
    expect(el('leader-fallback')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).children).toHaveLength(0);
  });
});
