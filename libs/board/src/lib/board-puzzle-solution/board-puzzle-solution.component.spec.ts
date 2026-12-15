import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular/standalone';
import { TranslocoPipe, TranslocoTestingModule } from '@jsverse/transloco';

import { BoardPuzzleSolutionComponent } from './board-puzzle-solution.component';
import { SoundsService, SecondsToMinutesSecondsPipe } from '@chesspark/common-utils';
import { Puzzle } from '@chesspark/models';

describe('BoardPuzzleSolutionComponent', () => {
  let component: BoardPuzzleSolutionComponent;
  let fixture: ComponentFixture<BoardPuzzleSolutionComponent>;
  let modalController: { dismiss: jest.Mock };
  let soundsService: { determineChessMoveType: jest.Mock; playError: jest.Mock };

  beforeEach(async () => {
    modalController = { dismiss: jest.fn() };
    soundsService = { determineChessMoveType: jest.fn(), playError: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [
        BoardPuzzleSolutionComponent,
        TranslocoPipe,
        SecondsToMinutesSecondsPipe,
        TranslocoTestingModule.forRoot({
          langs: { es: {} },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [
        { provide: ModalController, useValue: modalController },
        { provide: SoundsService, useValue: soundsService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BoardPuzzleSolutionComponent);
    component = fixture.componentInstance;
    
    // Mock puzzle data
    component.puzzle = {
      uid: 'test-puzzle',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      moves: 'e2e4 e7e5',
      rating: 1500,
      ratingDeviation: 50,
      popularity: 100,
      randomNumberQuery: 1,
      nbPlays: 10,
      themes: ['opening'],
      gameUrl: '',
      openingFamily: '',
      openingVariation: ''
    };
    component.themesTranslated = ['Opening'];
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

