import { Component, ElementRef, HostListener, inject, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { IonButton, IonContent, IonHeader, IonIcon, IonModal, IonTitle, IonToolbar, ViewWillEnter, ViewWillLeave } from '@ionic/angular/standalone';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import {
  arrowForwardOutline,
  chatbubblesOutline,
  checkmarkCircle,
  closeCircle,
  closeOutline,
  createOutline,
  flagOutline,
  helpCircleOutline,
  mic,
  micOutline,
  stop,
  refreshOutline,
  sendOutline,
  settingsOutline,
  sparklesOutline,
  stopCircleOutline,
  timeOutline,
  volumeHighOutline,
} from 'ionicons/icons';

import { FenBoardComponent } from '@chesspark/board';
import { BoardResizeHandleComponent } from '@shared/components/board-resize-handle/board-resize-handle.component';
import { Puzzle } from '@chesspark/models';

import { BlindColor, BlindFact, BlindLang, BlindMoveInfo, BlindQuery } from '../../models/topo.model';
import { TopoMessageTextComponent } from '../../components/topo-message-text.component';
import { TopoLlmService } from '../../services/topo-llm.service';
import { TopoPuzzleService } from '../../services/topo-puzzle.service';
import { TopoSpeechService } from '../../services/topo-speech.service';
import { TopoResultInfo, TopoStorageService } from '../../services/topo-storage.service';
import { BlindRound } from '../../utils/blind-round.util';
import { REWRITABLE_FACTS } from '../../utils/topo-llm-prompt.util';
import { clampSpeechRate, TOPO_SPEECH_RATE_MAX, TOPO_SPEECH_RATE_MIN, TopoVoiceLike } from '../../utils/topo-voice.util';
import { parseIntents } from '../../utils/blind-intent.util';
import { phraseFor, SpokenSquareCue, toSpeechWithSquares } from '../../utils/blind-phrases.util';
import { pieceLimit } from '../../utils/topo-difficulty.util';

type TopoStatus = 'loading' | 'playing' | 'finished' | 'error';

/** Un mensaje de la conversación con la IA. */
interface TopoMessage {
  from: 'ai' | 'user';
  text: string;
  /** Jugadas entre las que elegir (si la jugada dicha era ambigua). */
  options?: BlindMoveInfo[];
  /** Pide «sí / no» (jugada dicha por voz). */
  confirm?: boolean;
  /** La frase la reescribió el modelo local (y pasó el verificador). */
  llm?: boolean;
}


/** Hechos cortos que el modelo puede reescribir (nunca el dictado ni las listas largas). */

/** La voz espera a la reescritura como mucho esto; si tarda más, lee la plantilla (la pantalla se actualiza igual). */
const VOICE_WAIT_MS = 1500;

/** Sin casillas resaltadas (siempre el mismo arreglo: el tablero solo se repinta si cambia). */
const NO_SQUARES: string[] = [];

/** Tablero sin piezas: lo que se ve mientras se juega a ciegas. */
const EMPTY_BOARD_FEN = '8/8/8/8/8/8/8/8';

/**
 * Topo: ajedrez a ciegas. El tablero está vacío; la IA dicta la posición, responde preguntas
 * («¿qué hay en c5?», «¿dónde estaba el rey blanco?») y contesta con la jugada del rival.
 *
 * Sesión sin fin, como el entrenamiento continuo: un ejercicio tras otro hasta que el usuario sale.
 * El ELO de Topo marca cuántas piezas hay que retener. Nada suena aquí salvo la voz (encendida por defecto; se apaga en
 * los ajustes). Mientras dicta, la casilla que nombra se resalta en el tablero vacío.
 */
@Component({
  selector: 'app-topo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslocoPipe,
    IonContent,
    IonIcon,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButton,
    FenBoardComponent,
    BoardResizeHandleComponent,
    TopoMessageTextComponent,
  ],
  templateUrl: './topo.page.html',
  styleUrls: ['./topo.page.scss'],
})
export class TopoPage implements ViewWillEnter, ViewWillLeave, OnDestroy {
  private router = inject(Router);
  private transloco = inject(TranslocoService);
  private puzzles = inject(TopoPuzzleService);
  private storage = inject(TopoStorageService);
  readonly speech = inject(TopoSpeechService);
  readonly llm = inject(TopoLlmService);

  @ViewChild('log') private logRef?: ElementRef<HTMLElement>;

  status: TopoStatus = 'loading';
  round: BlindRound | null = null;
  puzzle: Puzzle | null = null;
  messages: TopoMessage[] = [];
  input = '';
  result: TopoResultInfo | null = null;
  /** Límite de piezas con el que se buscó el ejercicio actual. */
  limit = 0;
  overLimit = false;
  showSettings = false;
  canListen = false;
  /** Campo de texto a la vista (con micrófono, se abre con el lápiz; sin micrófono, siempre). */
  showKeyboard = false;
  /** Casilla que está nombrando la voz ahora (se resalta en el tablero). */
  spokenSquares: string[] = [];
  micError: string | null = null;

  voiceEnabled = false;
  /** Voz elegida (`null` = la preferida para el idioma) y velocidad 0,7–1,4. */
  voiceURI: string | null = null;
  speechRate = 1;
  readonly rateMin = TOPO_SPEECH_RATE_MIN;
  readonly rateMax = TOPO_SPEECH_RATE_MAX;
  confirmVoiceMoves = true;
  llmEnabled = false;
  /** Chat visible: ayuda de desarrollo (el producto final no lleva chat). Se recuerda entre sesiones. */
  showChat = false;
  /** El modelo local está pensando (traduciendo una frase libre). */
  thinking = false;

  /** Ejercicios ya jugados en esta sesión (además de los recientes guardados). */
  private playedThisSession = new Set<string>();
  private recorded = false;
  private loadToken = 0;

  get isDesktop(): boolean {
    return window.innerWidth >= 1024;
  }

  constructor() {
    addIcons({
      arrowForwardOutline,
      createOutline,
      mic,
      stop,
      chatbubblesOutline,
      stopCircleOutline,
      volumeHighOutline,
      checkmarkCircle,
      closeCircle,
      closeOutline,
      flagOutline,
      helpCircleOutline,
      micOutline,
      refreshOutline,
      sendOutline,
      settingsOutline,
      sparklesOutline,
      timeOutline,
    });
  }

  // ---------------------------------------------------------------- ciclo de vida

  ionViewWillEnter(): void {
    const prefs = this.storage.snapshot;
    this.voiceEnabled = prefs.voiceEnabled;
    this.voiceURI = prefs.voiceURI;
    this.speechRate = prefs.speechRate;
    this.confirmVoiceMoves = prefs.confirmVoiceMoves;
    this.llmEnabled = prefs.llmEnabled;
    this.showChat = prefs.chatVisible;
    // Si el usuario ya activó la IA y el modelo está en la caché, se carga solo (sin volver a descargar).
    if (this.llmEnabled && !this.llm.ready) {
      void this.llm.isDownloaded().then((downloaded) => downloaded && this.llm.enable());
    }
    void this.speech.canListen().then((ok) => (this.canListen = ok));
    if (!this.round || this.status === 'error') void this.loadNext();
  }

  ionViewWillLeave(): void {
    void this.speech.dispose();
  }

  ngOnDestroy(): void {
    void this.speech.dispose();
  }

  // ---------------------------------------------------------------- datos de pantalla

  get lang(): BlindLang {
    return this.transloco.getActiveLang() === 'en' ? 'en' : 'es';
  }

  get elo(): number {
    return Math.round(this.storage.elo);
  }

  get stats() {
    return this.storage.snapshot;
  }

  get currentLimit(): number {
    return pieceLimit(this.storage.elo, this.storage.snapshot.solved);
  }

  get playerColor(): BlindColor {
    return this.round?.playerColor ?? 'w';
  }

  /**
   * Posición que dibuja el tablero de la app (con el color y las piezas que eligió el usuario):
   * vacío mientras se juega, y la posición real cuando el ejercicio termina (se revela).
   */
  get boardFen(): string {
    return this.status === 'finished' && this.round ? this.round.fen : EMPTY_BOARD_FEN;
  }

  // ---------------------------------------------------------------- flujo

  async loadNext(): Promise<void> {
    const token = ++this.loadToken;
    this.speech.stopSpeaking();
    this.status = 'loading';
    this.round = null;
    this.result = null;
    this.recorded = false;
    this.messages = [];
    this.speech.lastHeard.set('');
    this.speech.listenError.set(null);

    const excluded = new Set([...this.storage.recentUids, ...this.playedThisSession]);
    const pick = await this.puzzles.getPuzzle(this.storage.elo, this.storage.snapshot.solved, excluded);
    if (token !== this.loadToken) return;
    if (!pick) {
      this.status = 'error';
      return;
    }

    try {
      this.round = new BlindRound(pick.puzzle.fen, pick.puzzle.moves);
    } catch (error) {
      console.warn('[Topo] Puzzle ilegal, se pide otro:', error);
      this.playedThisSession.add(pick.puzzle.uid);
      return this.loadNext();
    }
    this.puzzle = pick.puzzle;
    this.limit = pick.limit;
    this.overLimit = pick.overLimit;
    this.playedThisSession.add(pick.puzzle.uid);
    this.storage.markStarted(pick.puzzle.uid);
    this.status = 'playing';
    this.say([this.round.dictation()]);
  }

  /** Lo que escribió (o dijo) el usuario. */
  async submit(source: 'text' | 'voice' = 'text', raw?: string): Promise<void> {
    const text = (raw ?? this.input).trim();
    if (!text || !this.round || this.thinking) return;
    if (source === 'text') this.input = '';
    this.messages.push({ from: 'user', text });
    this.clearChoices();
    this.scrollToEnd();
    // Varias preguntas en una frase («¿dónde está mi rey y qué hay en c5?») se contestan todas.
    const intents = parseIntents(text, { playerColor: this.round.playerColor });
    if (intents.length > 1) {
      const round = this.round;
      this.say(intents.flatMap((q) => round.answer(q, { lang: this.lang, confirmMoves: false })));
      this.afterAnswer();
      return;
    }
    let query = intents[0];

    // Las reglas no entendieron: el modelo local (si está) puede traducir la frase a una consulta cerrada.
    let fromLlm = false;
    if (query.kind === 'unknown' && this.llm.ready) {
      const round = this.round;
      this.thinking = true;
      const guess = await this.llm.toQuery(text, round.playerColor);
      this.thinking = false;
      if (round !== this.round) return;
      if (guess) {
        query = guess;
        fromLlm = true;
      }
    }
    // Una jugada que solo «entendió» el modelo siempre se confirma.
    this.ask(query, fromLlm && query.kind === 'move' ? 'voice' : source, fromLlm);
  }

  /** Atajos (botones): repetir, última jugada, ayuda, rendirse. */
  quick(kind: 'repeat' | 'lastMove' | 'help' | 'giveUp'): void {
    if (!this.round) return;
    this.messages.push({ from: 'user', text: this.transloco.translate(`TOPO.quick.${kind}`) });
    this.clearChoices();
    this.ask({ kind } as BlindQuery, 'text');
  }

  /** Tocar una casilla del tablero vacío = preguntar qué hay en ella. */
  tapSquare(square: string): void {
    if (!this.round || this.status !== 'playing') return;
    this.messages.push({ from: 'user', text: this.transloco.translate('TOPO.whatAtSquare', { square }) });
    this.clearChoices();
    this.ask({ kind: 'whatAt', square }, 'text');
  }

  /** Elegir una de las jugadas posibles cuando la dicha era ambigua. */
  choose(move: BlindMoveInfo): void {
    if (!this.round) return;
    this.messages.push({ from: 'user', text: move.san });
    this.clearChoices();
    this.say(this.round.play(move));
    this.afterAnswer();
  }

  confirm(yes: boolean): void {
    if (!this.round) return;
    this.messages.push({ from: 'user', text: this.transloco.translate(yes ? 'TOPO.yes' : 'TOPO.no') });
    this.clearChoices();
    this.ask({ kind: 'confirm', yes }, 'text');
  }

  private ask(query: BlindQuery, source: 'text' | 'voice', forceConfirm = false): void {
    if (!this.round) return;
    const facts = this.round.answer(query, {
      lang: this.lang,
      confirmMoves: forceConfirm || (source === 'voice' && this.confirmVoiceMoves),
    });
    this.say(facts);
    this.afterAnswer();
  }

  private afterAnswer(): void {
    if (!this.round || !this.puzzle || !this.round.finished || this.recorded) return;
    this.recorded = true;
    // Rendirse cuenta como fallo; preguntar no penaliza.
    this.result = this.storage.recordResult(this.puzzle, this.round.state === 'solved');
    this.status = 'finished';
  }

  /**
   * Pasa hechos a mensajes de la IA (y a voz si está activada). La plantilla sale al momento; si la IA local
   * está lista, las respuestas cortas se reescriben y, **solo si pasan el verificador**, sustituyen a la plantilla.
   */
  private say(facts: BlindFact[]): void {
    const lang = this.lang;
    const pending: Promise<void>[] = [];
    const messages: TopoMessage[] = [];
    for (const fact of facts) {
      const phrase = phraseFor(fact, lang);
      const message: TopoMessage = { from: 'ai', text: phrase.text };
      if (fact.kind === 'moveAmbiguous') message.options = fact.options;
      if (fact.kind === 'moveAsk') message.confirm = true;
      this.messages.push(message);
      messages.push(message);
      // «La casilla h3 está vacía» ya suena natural y el modelo la estropeaba («no hay nada vacío»).
      const emptySquare = fact.kind === 'whatAt' && !fact.piece;
      if (this.llm.ready && REWRITABLE_FACTS.has(fact.kind) && !emptySquare && phrase.text.length <= 160) {
        pending.push(
          this.llm.rewrite(phrase.text, lang).then((better) => {
            if (better) {
              message.text = better;
              message.llm = true;
              this.scrollToEnd();
            }
          })
        );
      }
    }
    this.scrollToEnd();
    if (this.voiceEnabled) {
      const speak = () => {
        const { text, cues } = toSpeechWithSquares(messages.map((m) => m.text), lang);
        this.spokenSquares = [];
        return this.speech.speak(text, lang, this.speechRate, this.voiceURI, true, (at) => this.highlightAt(cues, at));
      };
      if (!pending.length) {
        // Sin nada que esperar se habla ya, dentro del mismo toque: iOS es más estricto con la voz que empieza fuera de un gesto
        void speak();
      } else {
        const waited = Promise.race([Promise.all(pending), new Promise((resolve) => setTimeout(resolve, VOICE_WAIT_MS))]);
        void waited.then(speak);
      }
    }
  }

  /** Resalta la casilla que la voz está diciendo (o ninguna, entre casillas y al terminar). */
  private highlightAt(cues: SpokenSquareCue[], at: number): void {
    const cue = at < 0 ? undefined : cues.find((c) => at >= c.at && at < c.until);
    const next = cue ? [cue.square] : [];
    if (next[0] !== this.spokenSquares[0]) this.spokenSquares = next;
  }

  /** Lo que se resalta en el tablero: solo mientras la voz habla y se juega. */
  get highlightedSquares(): string[] {
    return this.status === 'playing' && this.speech.speaking() ? this.spokenSquares : NO_SQUARES;
  }

  private clearChoices(): void {
    this.messages.forEach((m) => {
      delete m.options;
      delete m.confirm;
    });
  }

  private scrollToEnd(): void {
    setTimeout(() => {
      const el = this.logRef?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  // ---------------------------------------------------------------- voz

  /**
   * El micrófono: un toque empieza a escuchar y otro lo envía. También se envía solo cuando el usuario hace una pausa
   * (o el navegador corta la escucha).
   */
  async toggleMic(): Promise<void> {
    if (this.speech.listening()) {
      const text = await this.speech.stopListening();
      if (text) void this.submit('voice', text);
      return;
    }
    this.micError = null;
    const error = await this.speech.startListening(this.lang, (text) => {
      if (text) void this.submit('voice', text);
    });
    if (error) this.micError = this.transloco.translate(`TOPO.mic.${error}`);
  }

  /** Por qué no se pudo escuchar (el error al empezar o el de la última escucha), ya traducido; `null` si nada. */
  get micMessage(): string | null {
    if (this.micError) return this.micError;
    const error = this.speech.listenError();
    return error ? this.transloco.translate(`TOPO.mic.${error}`) : null;
  }

  /** El botón del altavoz: si la voz habla, la corta; si no, repite la posición. */
  speakerTap(): void {
    if (this.speech.speaking()) this.stopVoice();
    else this.quick('repeat');
  }

  /** El lápiz: abre (y enfoca) o cierra el campo de texto. */
  toggleKeyboard(): void {
    this.showKeyboard = !this.showKeyboard;
    if (this.showKeyboard) setTimeout(() => document.querySelector<HTMLInputElement>('[data-testid=topo-input]')?.focus());
  }

  // ---------------------------------------------------------------- ajustes

  toggleChat(): void {
    this.showChat = !this.showChat;
    this.storage.update({ chatVisible: this.showChat });
    this.scrollToEnd();
  }

  /**
   * Con el chat oculto, lo que pide una respuesta del usuario (elegir entre jugadas, «¿sí o no?») no puede
   * quedarse dentro del chat: se enseña aparte para poder seguir jugando sin verlo.
   */
  get hiddenChatPrompt(): TopoMessage | null {
    if (this.showChat) return null;
    const last = this.messages[this.messages.length - 1];
    return last && (last.options?.length || last.confirm) ? last : null;
  }

  /** Corta la voz que está hablando ahora (no apaga «Leer en voz alta»). También con la tecla Esc. */
  @HostListener('document:keydown.escape')
  stopVoice(): void {
    this.speech.stopSpeaking();
  }

  /**
   * El primer toque en la pantalla desbloquea la voz en iOS (ahí solo suena tras un gesto del usuario). Tiene que ser al levantar el
   * dedo (`touchend`) o un clic: iOS no cuenta `pointerdown` como gesto y la voz se quedaba muda.
   */
  @HostListener('document:touchend')
  @HostListener('document:click')
  unlockVoice(): void {
    if (this.voiceEnabled) this.speech.unlock();
  }

  /** «Toca para escuchar»: el navegador bloqueó la voz; con este toque se desbloquea y se vuelve a decir. */
  hearAgain(): void {
    this.speech.unlock();
    this.speech.blocked.set(false);
    this.quick('repeat');
  }

  /** «Probar la voz»: una frase corta para saber si este dispositivo habla. */
  testVoice(): void {
    void this.speech.test(this.lang, this.speechRate, this.voiceURI);
  }

  toggleVoice(): void {
    this.voiceEnabled = !this.voiceEnabled;
    if (!this.voiceEnabled) this.speech.stopSpeaking();
    else this.speech.unlock(); // el toque en el interruptor es el gesto que iOS pide para dejar hablar
    this.storage.update({ voiceEnabled: this.voiceEnabled });
  }

  /** Voces del idioma actual (las locales primero). Vacío = el dispositivo no tiene voz del idioma. */
  get voiceOptions(): TopoVoiceLike[] {
    return this.speech.voicesFor(this.lang);
  }

  setVoice(uri: string): void {
    this.voiceURI = uri || null;
    this.storage.update({ voiceURI: this.voiceURI });
  }

  setRate(value: number | string): void {
    this.speechRate = clampSpeechRate(Number(value));
    this.storage.update({ speechRate: this.speechRate });
  }

  /** «Activar IA local»: descarga (con progreso) o carga el modelo; apagarlo lo suelta de memoria. */
  async toggleLlm(): Promise<void> {
    this.llmEnabled = !this.llmEnabled;
    this.storage.update({ llmEnabled: this.llmEnabled });
    if (this.llmEnabled) await this.llm.enable();
    else this.llm.disable();
  }

  async removeLlm(): Promise<void> {
    await this.llm.remove();
    this.llmEnabled = false;
    this.storage.update({ llmEnabled: false });
  }

  toggleConfirm(): void {
    this.confirmVoiceMoves = !this.confirmVoiceMoves;
    this.storage.update({ confirmVoiceMoves: this.confirmVoiceMoves });
  }

  onExit(): void {
    void this.speech.dispose();
    void this.router.navigate(['/home']);
  }

  trackByIndex(index: number): number {
    return index;
  }
}
