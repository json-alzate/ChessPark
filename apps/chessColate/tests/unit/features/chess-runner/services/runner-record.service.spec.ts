import { TestBed } from '@angular/core/testing';

import { newCampaign } from '@features/chess-runner/campaign/runner-campaign.util';
import { RunnerRecordService } from '@features/chess-runner/services/runner-record.service';

/** Lo único que el Chess Runner guarda en el dispositivo: la campaña. */
describe('RunnerRecordService', () => {
  const CAMPANA = 'chessColate_runner_campaign';
  /** El récord de distancia de antes: ya no se usa. */
  const RECORD_VIEJO = 'chessColate_runner_best_m';
  let servicio: RunnerRecordService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(RunnerRecordService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('sin nada guardado es una campaña nueva', () => {
    expect(servicio.loadCampaign()).toEqual(newCampaign());
  });

  it('lo que se guarda se recupera igual, también desde otra instancia', () => {
    const campana = { ...newCampaign(), chapter: 3, powers: ['nose', 'spring', 'shield'] as never[], seen: ['prologue'] };

    servicio.saveCampaign(campana);

    expect(servicio.loadCampaign()).toEqual(campana);
    expect(new RunnerRecordService().loadCampaign()).toEqual(campana);
  });

  it('un dato roto o de otra versión no impide jugar: campaña nueva', () => {
    localStorage.setItem(CAMPANA, '{no es json');
    expect(servicio.loadCampaign()).toEqual(newCampaign());

    localStorage.setItem(CAMPANA, JSON.stringify({ version: 9, chapter: 4 }));
    expect(servicio.loadCampaign()).toEqual(newCampaign());
  });

  it('el récord de distancia de antes se borra del dispositivo, y la campaña guardada se carga igual que siempre', () => {
    const campana = { ...newCampaign(), chapter: 5, cookies: 120, seen: ['prologue'] };
    localStorage.setItem(RECORD_VIEJO, '700');
    localStorage.setItem(CAMPANA, JSON.stringify(campana));

    const otro = new RunnerRecordService();

    expect(localStorage.getItem(RECORD_VIEJO)).toBeNull();
    expect(otro.loadCampaign()).toEqual(campana);
    expect(localStorage.getItem(CAMPANA)).toBe(JSON.stringify(campana));
  });

  it('sin acceso al almacenamiento no se rompe', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => new RunnerRecordService()).not.toThrow();
    expect(servicio.loadCampaign()).toEqual(newCampaign());
    expect(() => servicio.saveCampaign(newCampaign())).not.toThrow();
  });
});
