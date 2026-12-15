import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PackLabBossesComponent } from '@features/chess-runner/components/pack-lab-bosses/pack-lab-bosses.component';
import { PackBoss } from '@features/chess-runner/models/pack.model';
import { normalizeBosses } from '@features/chess-runner/utils/pack-manifest.util';

import { BOSSES_DOS } from '@tests/support/pack-lab';
import { provideTranslocoTesting } from '@tests/support/transloco-testing';

describe('PackLabBossesComponent', () => {
  let fixture: ComponentFixture<PackLabBossesComponent>;

  const todos = (testid: string) => Array.from(fixture.nativeElement.querySelectorAll(`[data-testid=${testid}]`)) as HTMLElement[];
  const uno = (testid: string) => fixture.nativeElement.querySelector(`[data-testid=${testid}]`) as HTMLElement | null;

  function pintar(bosses: PackBoss[], entradas: Partial<PackLabBossesComponent> = {}) {
    fixture = TestBed.createComponent(PackLabBossesComponent);
    fixture.componentRef.setInput('bosses', bosses);
    for (const [clave, valor] of Object.entries(entradas)) fixture.componentRef.setInput(clave, valor);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PackLabBossesComponent],
      providers: [provideTranslocoTesting()],
    }).compileComponents();
  });

  it('sin jefes muestra «aún no hay jefes», sin romperse', () => {
    pintar([]);

    expect(uno('lab-bosses-empty')).not.toBeNull();
    expect(todos('lab-boss')).toHaveLength(0);
  });

  it('con jefes pinta una tarjeta por jefe, por zona, con su escudo grande, el pequeño, el retrato y el jefe', () => {
    pintar(normalizeBosses(BOSSES_DOS));

    const tarjetas = todos('lab-boss');
    expect(tarjetas.map((t) => t.dataset['id'])).toEqual(['ardilla', 'conejo']);
    expect(todos('lab-boss-crest')).toHaveLength(2);
    expect(todos('lab-boss-crest-small')).toHaveLength(2);
    expect(todos('lab-boss-portrait')).toHaveLength(2);
    expect(todos('lab-boss-sprite')).toHaveLength(2);
    // El proyectil solo está en el jefe que lo trae
    expect(todos('lab-boss-projectile')).toHaveLength(1);
    expect(tarjetas[1].textContent).toContain('Conejo');
  });

  it('usa las URLs que le da la página para cada archivo y para el icono actual del plan', () => {
    pintar(normalizeBosses(BOSSES_DOS), {
      urlOf: (file: string) => `/bosses/${file}?v=1`,
      planIconOf: (boss: PackBoss) => (boss.minutes === null ? null : `/plan${boss.minutes}.png`),
    });

    const escudo = todos('lab-boss-crest')[1];
    expect(escudo.style.backgroundImage).toContain('/bosses/crest-conejo.png?v=1');
    const iconos = todos('lab-boss-plan-icon') as HTMLImageElement[];
    expect(iconos.map((i) => i.getAttribute('src'))).toEqual(['/plan1.png', '/plan3.png']);
  });

  it('el selector de animación cambia la tira de todos los jefes; si un jefe no la tiene, se queda en la idle', () => {
    pintar(normalizeBosses(BOSSES_DOS));

    expect(todos('lab-boss-anim').map((b) => b.dataset['anim'])).toEqual(['idle', 'throw']);
    todos('lab-boss-anim')[1].click();
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const sprites = todos('lab-boss-sprite');
    // A ×1: el conejo tiene `throw` (3 cuadros de 92 px); la ardilla solo `idle` (2 cuadros de 100 px)
    expect(sprites[1].style.backgroundSize).toContain(`${92 * 3}px`);
    expect(sprites[0].style.backgroundSize).toContain(`${100 * 2}px`);
  });

  it('con el zoom de la página limita al jefe a ×2 y al escudo a ×3 (cabe en un móvil)', () => {
    pintar(normalizeBosses(BOSSES_DOS), { zoom: 4 });
    const componente = fixture.componentInstance;

    expect(componente.bossZoom).toBe(2);
    expect(componente.crestZoom).toBe(3);
  });
});
