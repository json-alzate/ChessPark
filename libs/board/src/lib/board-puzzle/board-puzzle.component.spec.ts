import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import { BoardPuzzleComponent } from './board-puzzle.component';

describe('BoardPuzzleComponent', () => {
  let component: BoardPuzzleComponent;
  let fixture: ComponentFixture<BoardPuzzleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        BoardPuzzleComponent,
        TranslocoTestingModule.forRoot({
          langs: { es: {} },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BoardPuzzleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
