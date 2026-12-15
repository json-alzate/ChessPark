import { RunnerSpritesService } from '@features/chess-runner/services/runner-sprites.service';

const MANIFIESTO = {
  sprites: {
    'dog-run': { file: 'dog-run.png', frameW: 52, frameH: 40, frames: 4, fps: 12 },
    'fx-dust': { file: 'fx-dust.png', frameW: 12, frameH: 8, frames: 3, fps: 12 },
  },
};

describe('RunnerSpritesService', () => {
  let service: RunnerSpritesService;
  const fetchFalso = jest.fn();
  const imagenesPedidas: string[] = [];
  let fallarImagen: string | null = null;
  const original = { fetch: (globalThis as unknown as { fetch: unknown }).fetch, Image: (globalThis as unknown as { Image: unknown }).Image };

  beforeEach(() => {
    imagenesPedidas.length = 0;
    fallarImagen = null;
    fetchFalso.mockReset();
    fetchFalso.mockResolvedValue({ ok: true, status: 200, json: async () => MANIFIESTO });
    (globalThis as unknown as { fetch: unknown }).fetch = fetchFalso;
    // Una imagen que «carga» (o falla) en cuanto se le pone el `src`
    (globalThis as unknown as { Image: unknown }).Image = class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(valor: string) {
        imagenesPedidas.push(valor);
        queueMicrotask(() => (fallarImagen && valor.includes(fallarImagen) ? this.onerror?.() : this.onload?.()));
      }
    };
    service = new RunnerSpritesService();
  });

  afterEach(() => {
    (globalThis as unknown as { fetch: unknown }).fetch = original.fetch;
    (globalThis as unknown as { Image: unknown }).Image = original.Image;
  });

  it('lee el manifiesto y baja cada tira', async () => {
    const sprites = await service.load();

    expect(fetchFalso).toHaveBeenCalledWith('assets/images/runner/runner.json');
    expect([...sprites.keys()]).toEqual(['dog-run', 'fx-dust']);
    expect(imagenesPedidas.sort()).toEqual([
      'assets/images/runner/dog-run.png',
      'assets/images/runner/fx-dust.png',
    ]);
  });

  it('cada sprite trae sus medidas y su velocidad', async () => {
    const sprites = await service.load();

    expect(sprites.get('dog-run')).toMatchObject({ frameW: 52, frameH: 40, frames: 4, fps: 12 });
  });

  it('solo carga una vez: las siguientes carreras reutilizan lo bajado', async () => {
    const primera = await service.load();
    const segunda = await service.load();

    expect(segunda).toBe(primera);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('dos peticiones a la vez comparten la misma descarga', async () => {
    const [a, b] = await Promise.all([service.load(), service.load()]);

    expect(a).toBe(b);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('si el manifiesto no responde, falla con un mensaje claro', async () => {
    fetchFalso.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });

    await expect(service.load()).rejects.toThrow('runner.json (404)');
  });

  it('si una imagen no carga, falla y dice cuál', async () => {
    fallarImagen = 'fx-dust';

    await expect(service.load()).rejects.toThrow('fx-dust.png');
  });

  it('un fallo no se queda guardado: la siguiente vez se reintenta', async () => {
    fetchFalso.mockRejectedValueOnce(new Error('sin red'));
    await expect(service.load()).rejects.toThrow('sin red');

    const sprites = await service.load();

    expect(sprites.size).toBe(2);
    expect(fetchFalso).toHaveBeenCalledTimes(2);
  });

  describe('los fondos por zona', () => {
    const capa = (zona: string, name: string, w = 256) => ({ name, file: `zone-${zona}-${name}.png`, w, h: 20, y: 0, speed: 0.1 });
    const zona = (id: string, name: string, points: number, extra: Record<string, unknown> = {}) => ({
      name,
      points,
      darkness: Number(id) - 1,
      clouds: true,
      layers: [capa(id, 'sky'), capa(id, 'far')],
      ...extra,
    });
    // Desordenadas a propósito: se ordenan por número de zona
    const ZONAS = {
      version: 1,
      base: 148,
      zones: {
        '2': zona('2', 'Praderas', 8),
        '1': zona('1', 'Bosque', 8, { clouds: false }),
        '3': zona('3', 'Selva', 4),
      },
    };
    const pedidas = () => imagenesPedidas.filter((src) => src.includes('runner-zones/'));

    beforeEach(() => {
      fetchFalso.mockResolvedValue({ ok: true, status: 200, json: async () => ZONAS });
    });

    it('lee zones.json de su carpeta y baja solo las capas de la zona del capítulo, con el reparto del mapa', async () => {
      // 20 capítulos sobre 8 + 8 + 4 puntos: el capítulo 9 cae en el punto 9, que es de la zona 2
      const fondo = await service.loadZoneForChapter(9, 20);

      expect(fetchFalso).toHaveBeenCalledWith('assets/images/runner-zones/zones.json');
      expect(fondo).toMatchObject({ id: '2', name: 'Praderas', points: 8, darkness: 1, clouds: true });
      expect(fondo?.layers.map((l) => l.name)).toEqual(['sky', 'far']);
      expect(pedidas()).toEqual(['assets/images/runner-zones/zone-2-sky.png', 'assets/images/runner-zones/zone-2-far.png']);
    });

    it('el primer capítulo es la primera zona y la ronda terminada, la última', async () => {
      expect((await service.loadZoneForChapter(0, 20))?.id).toBe('1');
      expect((await service.loadZoneForChapter(0, 20))?.clouds).toBe(false);
      expect((await service.loadZoneForChapter(20, 20))?.id).toBe('3');
    });

    it('cada zona y zones.json se descargan una sola vez', async () => {
      const primera = await service.loadZoneForChapter(0, 20);
      const segunda = await service.loadZoneForChapter(1, 20);
      await service.loadZoneForChapter(9, 20);

      expect(segunda).toBe(primera);
      expect(fetchFalso).toHaveBeenCalledTimes(1);
      expect(pedidas()).toHaveLength(4);
    });

    it('sin zones.json no falla: da null (y la próxima vez lo reintenta)', async () => {
      const aviso = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      fetchFalso.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({}) });

      await expect(service.loadZoneForChapter(0, 20)).resolves.toBeNull();
      expect((await service.loadZoneForChapter(0, 20))?.id).toBe('1');
      expect(aviso).toHaveBeenCalled();
    });

    it('si una capa de la zona no carga da null, sin quedarse guardado: la próxima vez se reintenta', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      fallarImagen = 'zone-1-far';

      await expect(service.loadZoneForChapter(0, 20)).resolves.toBeNull();
      fallarImagen = null;
      expect((await service.loadZoneForChapter(0, 20))?.layers).toHaveLength(2);
    });

    it('una zona rota no descuadra el reparto: las demás siguen en su sitio', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      fallarImagen = 'zone-1-';

      await expect(service.loadZoneForChapter(0, 20)).resolves.toBeNull();
      expect((await service.loadZoneForChapter(9, 20))?.id).toBe('2');
    });

    it.each([
      ['sin fila', { y: undefined }],
      ['sin paralaje', { speed: undefined }],
      ['sin ancho', { w: 0 }],
      ['sin archivo', { file: undefined }],
    ])('una capa mal descrita (%s) no se dibuja a medias: la zona da null, sin bajar nada', async (_caso, cambio) => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const rota = { ...ZONAS, zones: { '1': zona('1', 'Bosque', 8, { layers: [capa('1', 'sky'), { ...capa('1', 'far'), ...cambio }] }) } };
      fetchFalso.mockResolvedValue({ ok: true, status: 200, json: async () => rota });

      await expect(service.loadZoneForChapter(0, 20)).resolves.toBeNull();
      expect(pedidas()).toEqual([]);
    });

    it('si la primera capa no es el cielo (que tapa todo el lienzo), la zona da null', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const rota = { ...ZONAS, zones: { '1': zona('1', 'Bosque', 8, { layers: [capa('1', 'far'), capa('1', 'sky')] }) } };
      fetchFalso.mockResolvedValue({ ok: true, status: 200, json: async () => rota });

      await expect(service.loadZoneForChapter(0, 20)).resolves.toBeNull();
    });
  });
});
