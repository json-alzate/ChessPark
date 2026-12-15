import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTranslocoTesting } from '@tests/support/transloco-testing';

import { RunnerCard, RunnerCardComponent } from '@features/chess-runner/components/runner-card/runner-card.component';

describe('RunnerCardComponent', () => {
  let fixture: ComponentFixture<RunnerCardComponent>;
  let tarjeta: RunnerCardComponent;
  let seguir = 0;
  const el = (id: string) => fixture.nativeElement.querySelector(`[data-testid=${id}]`) as HTMLElement | null;

  function pintar(card: RunnerCard, autoMs = 0) {
    fixture = TestBed.createComponent(RunnerCardComponent);
    tarjeta = fixture.componentInstance;
    tarjeta.card = card;
    tarjeta.autoMs = autoMs;
    tarjeta.next.subscribe(() => seguir++);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    seguir = 0;
    // jsdom no dibuja: el icono del poder sale vacío
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await TestBed.configureTestingModule({
      imports: [RunnerCardComponent],
      providers: [provideTranslocoTesting({})],
    }).compileComponents();
  });

  afterEach(() => jest.restoreAllMocks());

  it('con un poder, enseña su icono, su nombre y lo que hace (ya no hay tarjeta del camino)', () => {
    pintar({ kind: 'power', power: 'shield' });

    expect(el('power-icon')).not.toBeNull();
    expect(el('power-name')!.textContent).toContain('powers.shield.name');
    expect(el('power-desc')!.textContent).toContain('powers.shield.desc');
    expect(el('journey-title')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-runner-map')).toBeNull();
  });

  it('«Seguir» avisa una vez por pulsación', () => {
    pintar({ kind: 'power', power: 'crown' });

    (el('card-continue') as HTMLButtonElement).click();
    (el('card-continue') as HTMLButtonElement).click();

    expect(seguir).toBe(2);
  });

  it('tocar en cualquier parte de la tarjeta también sigue', () => {
    pintar({ kind: 'power', power: 'nose' });

    el('power-desc')!.click();

    expect(seguir).toBe(1);
  });

  it('si sigue sola, el botón se va llenando en ese tiempo; sin tiempo, no hay relleno', () => {
    pintar({ kind: 'power', power: 'nose' }, 7000);
    expect(el('card-auto')!.style.animationDuration).toBe('7000ms');

    fixture.destroy();
    pintar({ kind: 'power', power: 'nose' });
    expect(el('card-auto')).toBeNull();
  });
});
