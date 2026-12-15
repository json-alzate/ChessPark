import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTranslocoTesting } from '@tests/support/transloco-testing';

import { RunnerStoryComponent, sceneChapter } from '@features/chess-runner/components/runner-story/runner-story.component';
import { StageFrame } from '@features/chess-runner/rendering/stage';
import { RunnerPiecesService } from '@features/chess-runner/services/runner-pieces.service';
import { RunnerSprite, RunnerSpritesService, RunnerZoneBackdrop } from '@features/chess-runner/services/runner-sprites.service';
import { StoryScene } from '@features/chess-runner/story/story-scenes';

// La librería del tablero arrastra cm-chessboard, que Jest no carga: el servicio de piezas solo usa su tabla
jest.mock('@chesspark/board', () => ({
  CHESSBOARD_ASSETS_URL: 'assets/cm-chessboard/assets/',
  PIECES_FILES: { cburnett: 'pieces/standard.svg' },
  getChessboardAppearance: () => ({ pieces: 'cburnett', board: 'default' }),
}));

function contextoFalso() {
  const base: Record<string, unknown> = {
    setTransform: jest.fn(),
    drawImage: jest.fn(),
    fillRect: jest.fn(),
    clearRect: jest.fn(),
  };
  return new Proxy(base, {
    get: (target, prop: string) => (prop in target ? target[prop] : jest.fn()),
    set: (target, prop: string, value) => {
      target[prop] = value;
      return true;
    },
  });
}

const sprite = (w: number, h: number, frames = 1): RunnerSprite => ({ image: {} as CanvasImageSource, frameW: w, frameH: h, frames, fps: 8 });

function spritesFalsos() {
  return new Map<string, RunnerSprite>([
    ['dog-run', sprite(52, 40, 4)],
    ['scene-sky', sprite(4, 128)],
    ['scene-floor', sprite(32, 20)],
  ]);
}

describe('RunnerStoryComponent', () => {
  let fixture: ComponentFixture<RunnerStoryComponent>;
  let ctx: ReturnType<typeof contextoFalso>;
  const sprites = { load: jest.fn(), loadZoneForChapter: jest.fn() };
  const piezas = { load: jest.fn() };
  let terminadas = 0;
  let fallos = 0;
  const tiempos: number[] = [];

  /** Una escena de prueba de 3 s: anota en qué instante se le pide cada fotograma. */
  const escena: StoryScene = {
    id: 'intro',
    chapter: 1,
    duration: 3,
    frame: (t): StageFrame => {
      tiempos.push(t);
      return { world: 'day', scroll: t * 100, dog: { x: 60, y: 0, pose: 'run' }, props: [], fade: 0, flash: 0 };
    },
  };

  const canvas = () => fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
  const avanzar = (ms: number) => jest.advanceTimersByTime(ms);

  async function iniciar(scene: StoryScene = escena, ancho = 393) {
    fixture = TestBed.createComponent(RunnerStoryComponent);
    fixture.componentInstance.scene = scene;
    fixture.componentInstance.finished.subscribe(() => terminadas++);
    fixture.componentInstance.failed.subscribe(() => fallos++);
    Object.defineProperty(fixture.nativeElement, 'clientWidth', { value: ancho, configurable: true });
    fixture.detectChanges();
    // Los dibujos (y el fondo de la zona) llegan tras unas vueltas de microtareas, con su tiempo máximo de por medio
    for (let i = 0; i < 6; i++) {
      await Promise.resolve();
    }
  }

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    terminadas = 0;
    fallos = 0;
    tiempos.length = 0;
    ctx = contextoFalso();
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    sprites.load.mockResolvedValue(spritesFalsos());
    sprites.loadZoneForChapter.mockResolvedValue(null);
    piezas.load.mockResolvedValue({ images: new Map(), urls: new Map() });
    await TestBed.configureTestingModule({
      imports: [RunnerStoryComponent],
      providers: [
        provideTranslocoTesting({ CHESS_RUNNER: { story: { intro: 'El perrito llega a un mundo nuevo' } } }),
        { provide: RunnerSpritesService, useValue: sprites },
        { provide: RunnerPiecesService, useValue: piezas },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('tiene una etiqueta que cuenta qué pasa, para quien no ve el lienzo', async () => {
    await iniciar();

    expect(canvas().getAttribute('role')).toBe('img');
    expect(canvas().getAttribute('aria-label')).toBe('El perrito llega a un mundo nuevo');
  });

  it('el lienzo mide lo mismo que el de la carrera: escala entera y alto fijo', async () => {
    await iniciar(escena, 393);

    // 393 / 220 = 1,8 → escala 2: 196 px lógicos de ancho
    expect(canvas().style.width).toBe('392px');
    expect(canvas().style.height).toBe('352px');
    expect(ctx['setTransform']).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
  });

  it('pinta fotogramas pidiéndole a la escena cada instante, sin pasarse de su duración', async () => {
    await iniciar();

    avanzar(500);
    avanzar(1000);
    expect(tiempos.length).toBeGreaterThan(20);
    expect(tiempos[0]).toBeLessThan(0.1);
    expect(tiempos[tiempos.length - 1]).toBeGreaterThan(1.2);
    expect(Math.max(...tiempos)).toBeLessThanOrEqual(3);
    expect((ctx['clearRect'] as jest.Mock).mock.calls.length).toBe(tiempos.length);
  });

  it('avisa una sola vez de que terminó, y deja de pintar con la imagen final puesta', async () => {
    await iniciar();

    avanzar(2800);
    expect(terminadas).toBe(0);
    avanzar(400);
    expect(terminadas).toBe(1);

    const pintados = tiempos.length;
    avanzar(5000);
    expect(terminadas).toBe(1);
    expect(tiempos.length).toBe(pintados);
    // El último fotograma es el del final de la escena
    expect(tiempos[tiempos.length - 1]).toBe(3);
  });

  it('si no se cargan los dibujos avisa con «failed» y no pinta', async () => {
    sprites.load.mockRejectedValue(new Error('sin red'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await iniciar();
    avanzar(1000);

    expect(fallos).toBe(1);
    expect(terminadas).toBe(0);
    expect(tiempos).toEqual([]);
  });

  it('sin contexto de dibujo también avisa de que no puede', async () => {
    (HTMLCanvasElement.prototype.getContext as jest.Mock).mockReturnValue(null);

    await iniciar();

    expect(fallos).toBe(1);
  });

  it('mientras llegan los dibujos se ve un spinner, nunca un hueco vacío', async () => {
    const pendientes = new Promise<Map<string, RunnerSprite>>(() => undefined);
    sprites.load.mockReturnValue(pendientes);

    await iniciar();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid=story-loading] .loading-spinner')).not.toBeNull();
    expect(canvas().classList).toContain('hidden');
  });

  it('cuando llegan los dibujos se quita el spinner y se ve el lienzo', async () => {
    await iniciar();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid=story-loading]')).toBeNull();
    expect(canvas().classList).not.toContain('hidden');
  });

  it('si los dibujos se quedan colgados, a los 6 s avisa con «failed» (la pantalla sigue sin la escena)', async () => {
    sprites.load.mockReturnValue(new Promise(() => undefined));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await iniciar();
    avanzar(5_900);
    await Promise.resolve();
    expect(fallos).toBe(0);

    avanzar(100);
    for (let i = 0; i < 4; i++) {
      await Promise.resolve();
    }

    expect(fallos).toBe(1);
    expect(terminadas).toBe(0);
  });

  it('si le cambian la escena en el mismo lienzo, la nueva empieza desde el principio y vuelve a avisar al terminar', async () => {
    await iniciar();
    avanzar(3200);
    expect(terminadas).toBe(1);

    // Otra escena detrás de la primera, sin destruir el componente (lo que hace la pantalla al encadenar dos escenas)
    tiempos.length = 0;
    fixture.componentRef.setInput('scene', { ...escena, id: 'epilogue' });
    fixture.detectChanges();
    avanzar(100);

    expect(tiempos.length).toBeGreaterThan(0);
    expect(tiempos[0]).toBeLessThan(0.1);
    avanzar(3200);
    expect(terminadas).toBe(2);
  });

  it('al destruirse deja de pintar y no avisa', async () => {
    await iniciar();
    avanzar(300);
    fixture.destroy();
    const pintados = tiempos.length;

    avanzar(10_000);

    expect(tiempos.length).toBe(pintados);
    expect(terminadas).toBe(0);
  });

  describe('el fondo de la zona del mapa', () => {
    const zona = (id: string): RunnerZoneBackdrop => ({
      id,
      name: id,
      points: 8,
      darkness: 0,
      clouds: false,
      layers: [{ name: 'sky', image: { zona: id } as unknown as CanvasImageSource, w: 256, h: 148, y: 0, speed: 0.02 }],
    });
    const zonasPintadas = () =>
      (ctx['drawImage'] as jest.Mock).mock.calls.map(([imagen]) => (imagen as { zona?: string }).zona).filter(Boolean);

    it('la escena de un capítulo se ve en la zona de ese capítulo, la misma que la carrera que viene después', async () => {
      sprites.loadZoneForChapter.mockImplementation(async (chapter: number) => zona(`del capítulo ${chapter}`));

      await iniciar({ ...escena, chapter: 3 });
      avanzar(40);

      expect(sprites.loadZoneForChapter).toHaveBeenCalledWith(3, 20);
      expect(zonasPintadas()).toContain('del capítulo 3');
    });

    it('el prólogo va en la primera zona y el epílogo en la última (la guarida)', () => {
      expect(sceneChapter({ ...escena, id: 'prologue', chapter: undefined })).toBe(0);
      expect(sceneChapter({ ...escena, id: 'epilogue', chapter: undefined })).toBe(20);
    });

    it('sin fondo (falla o tarda) la escena sigue, con el escenario de siempre', async () => {
      sprites.loadZoneForChapter.mockRejectedValue(new Error('sin red'));

      await iniciar();
      avanzar(3200);

      expect(fallos).toBe(0);
      expect(terminadas).toBe(1);
      expect(zonasPintadas()).toEqual([]);
    });

    it('si la siguiente escena es de otro capítulo, cambia al fondo de su zona', async () => {
      sprites.loadZoneForChapter.mockImplementation(async (chapter: number) => zona(`del capítulo ${chapter}`));
      await iniciar({ ...escena, chapter: 3 });
      avanzar(3200);

      fixture.componentRef.setInput('scene', { ...escena, chapter: 4 });
      fixture.detectChanges();
      for (let i = 0; i < 6; i++) {
        await Promise.resolve();
      }
      (ctx['drawImage'] as jest.Mock).mockClear();
      avanzar(100);

      expect(sprites.loadZoneForChapter).toHaveBeenLastCalledWith(4, 20);
      expect(zonasPintadas()).toContain('del capítulo 4');
      expect(zonasPintadas()).not.toContain('del capítulo 3');
    });
  });
});
