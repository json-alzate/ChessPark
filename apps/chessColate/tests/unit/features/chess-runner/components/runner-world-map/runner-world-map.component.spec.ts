import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTranslocoTesting } from '@tests/support/transloco-testing';
import { MAP_VACIO, MAP_ZONA } from '@tests/support/pack-lab';

import { RunnerWorldMapComponent } from '@features/chess-runner/components/runner-world-map/runner-world-map.component';
import { PackAssetsService } from '@features/chess-runner/services/pack-assets.service';
import { normalizeMap } from '@features/chess-runner/utils/pack-manifest.util';

describe('RunnerWorldMapComponent', () => {
  let fixture: ComponentFixture<RunnerWorldMapComponent>;
  let mapa: RunnerWorldMapComponent;
  const service = { load: jest.fn() };
  const el = (id: string) => fixture.nativeElement.querySelector(`[data-testid=${id}]`) as HTMLElement | null;
  const todos = (id: string) => Array.from(fixture.nativeElement.querySelectorAll(`[data-testid=${id}]`)) as HTMLElement[];

  async function pintar(entradas: Partial<RunnerWorldMapComponent> = {}) {
    fixture = TestBed.createComponent(RunnerWorldMapComponent);
    mapa = fixture.componentInstance;
    Object.assign(mapa, { chapterCount: 3, ...entradas });
    fixture.detectChanges();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    service.load.mockResolvedValue({ characters: [], map: normalizeMap(MAP_ZONA), backdrop: {}, missing: [], version: '' });
    await TestBed.configureTestingModule({
      imports: [RunnerWorldMapComponent],
      providers: [provideTranslocoTesting({}), { provide: PackAssetsService, useValue: service }],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('completo: selector de zonas, nombre arriba, la escena entera y los puntos abiertos se tocan', async () => {
    await pintar({ chapter: 1 });

    expect(el('world-map')!.getAttribute('data-compact')).toBe('false');
    expect(todos('world-zone')).toHaveLength(1);
    expect(el('world-frame')!.style.height).toBe('420px');
    expect(mapa.offsetY).toBe(0);
    expect(todos('world-node').filter((n) => n.getAttribute('role') === 'button').length).toBeGreaterThan(0);
  });

  it('compacto: sin selector, una ventana del alto pedido centrada en el punto actual y sin puntos que se toquen', async () => {
    // Capítulo 1 de 3 con 3 puntos: el actual es el segundo (y = 220)
    await pintar({ chapter: 1, compact: true, compactHeight: 200 });

    expect(el('world-map')!.getAttribute('data-compact')).toBe('true');
    expect(todos('world-zone')).toHaveLength(0);
    expect(el('world-frame')!.style.height).toBe('200px');
    expect(el('world-zone-name')!.textContent).toContain('Bosque');
    expect(el('world-zone-name')!.textContent).toContain('world.zoneOf');
    // A escala 1 (sin medir el ancho): 220 - 200 / 2
    expect(mapa.offsetY).toBe(120);
    expect(el('world-stage')!.style.transform).toBe('scale(1) translateY(-120px)');
    expect(todos('world-node').every((n) => n.getAttribute('role') === null)).toBe(true);
  });

  it('compacto: la ventana no se sale de la escena (punto actual abajo del todo)', async () => {
    // Capítulo 0: el actual es el primero (y = 380); la ventana se queda pegada al fondo
    await pintar({ chapter: 0, compact: true, compactHeight: 200 });

    expect(mapa.offsetY).toBe(220);
  });

  it('compacto: mientras carga, el hueco tiene ya el alto de la ventana', async () => {
    service.load.mockReturnValue(new Promise(() => undefined));
    await pintar({ compact: true, compactHeight: 180 });

    expect(el('world-loading')!.style.height).toBe('180px');
  });

  it('sin zonas en el mapa enseña el camino de guardianes de siempre', async () => {
    service.load.mockResolvedValue({ characters: [], map: normalizeMap(MAP_VACIO), backdrop: {}, missing: [], version: '' });
    await pintar({ compact: true });

    expect(el('world-map')).toBeNull();
    expect(el('map')).not.toBeNull();
  });
});
