import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Cuántas frases de ajedrez hay (`CHESS_RUNNER.quotes`, en los dos idiomas) y cada cuánto cambia la que se ve. */
export const QUOTE_COUNT = 14;
const QUOTE_MS = 3_500;
/** La siguiente frase al rotar: empieza en una al azar y avanza, para que no salga siempre la misma. */
let nextQuote = Math.floor(Math.random() * QUOTE_COUNT);
/** La última que se enseñó: una frase suelta al azar nunca repite la de la vez anterior. */
let lastQuote = -1;

function takeQuote(): number {
  const quote = nextQuote;
  nextQuote = (nextQuote + 1) % QUOTE_COUNT;
  lastQuote = quote;
  return quote;
}

function randomQuote(): number {
  let quote = Math.floor(Math.random() * QUOTE_COUNT);
  if (quote === lastQuote) {
    quote = (quote + 1) % QUOTE_COUNT;
  }
  lastQuote = quote;
  return quote;
}

/**
 * Una frase corta de ajedrez. Por defecto, una sola al azar cada vez que aparece (el final de la partida); con `rotate`, va
 * cambiando sola mientras se ve (la bandera de un nivel).
 */
@Component({
  selector: 'app-runner-quote',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  styles: `
    .runner-quote {
      animation: runner-quote 0.4s ease-out both;
    }
    @keyframes runner-quote {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .runner-quote {
        animation: none;
      }
    }
  `,
  template: `
    <div class="flex w-full items-center gap-3 rounded-2xl border border-base-content/10 bg-base-100 px-4 py-3 text-left" data-testid="runner-quote" aria-live="polite">
      <span class="text-3xl leading-none text-primary" aria-hidden="true">♞</span>
      @for (q of [quote()]; track q) {
      <p class="runner-quote text-sm font-bold italic text-base-content/80">{{ 'CHESS_RUNNER.quotes.' + q | transloco }}</p>
      }
    </div>
  `,
})
export class RunnerQuoteComponent implements OnInit, OnDestroy {
  /** Que vaya cambiando de frase mientras se ve; sin él, se queda la misma. */
  @Input() rotate = false;

  readonly quote = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    if (!this.rotate) {
      this.quote.set(randomQuote());
      return;
    }
    this.quote.set(takeQuote());
    this.timer = setInterval(() => this.quote.set(takeQuote()), QUOTE_MS);
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
}
