import { CampaignEvent, CampaignStep, RunnerCampaign } from '../campaign/runner-campaign.model';
import { activeDayStreak, applyLevelResult, applyResult, currentStep, dayKey, depthOf, hasSeen, markSeen, startingRating, touchDay, withMedal } from '../campaign/runner-campaign.util';
import { CATALOG_MAX_ELO, CATALOG_MIN_ELO, RunnerWorld, worldOfChapter } from '../campaign/runner-curriculum';
import { advanceRoute, buyMember, isForSale, lapAt, memberPrice, newPack, RouteAdvance, rescueAt, withActive } from '../campaign/runner-pack.util';
import { themeRating } from '../campaign/runner-theme-elo.util';
import { modifiersFor, RunnerModifiers } from '../config/runner-powers';
import { DOG_SKINS, isSkinId, skinById } from '../rendering/dog-skins';
import { accessoryById, RunnerOutfit, toggleAccessory } from '../campaign/runner-accessories';
import { lookPrice, RunnerLookKind } from '../campaign/runner-looks';
import { RunnerRecordService } from '../services/runner-record.service';
import { RunnerSession, SessionRules } from './runner-session';

/** El ELO que se pide al catálogo, siempre dentro de lo que tiene. */
const clampElo = (elo: number): number => Math.min(Math.max(elo, CATALOG_MIN_ELO), CATALOG_MAX_ELO);

/**
 * Todo lo que el Chess Runner lleva de un jugador: la **campaña** (el capítulo, lo que domina de cada patrón, sus poderes) y la
 * **partida** en curso (corazones, fallos, resueltos, galletas). La pantalla solo decide qué se ve y cuándo;
 * aquí está qué cambia con cada ejercicio, cada poder ganado y cada carrera. Sin Angular: recibe el servicio que guarda.
 */
export class RunnerGame {
  campaign: RunnerCampaign;
  session: RunnerSession;
  mods: RunnerModifiers;
  /** El ELO del perrito al empezar la partida: con él se cuenta lo ganado en ella. */
  ratingAtStart = 0;

  constructor(private readonly store: RunnerRecordService) {
    this.campaign = store.loadCampaign();
    this.mods = modifiersFor(this.campaign.powers);
    this.session = new RunnerSession(this.rules());
  }

  /** Las reglas de la partida con los poderes que lleva el perrito. */
  private rules(): SessionRules {
    return {
      maxHearts: this.mods.maxHearts,
      cookiesPerHeart: this.mods.cookiesPerHeart,
      solveHeal: this.mods.solveHeal,
    };
  }

  // ------------------------------------------------------------------ al entrar y al empezar

  /**
   * Al abrir la pantalla: se lee de nuevo lo guardado (es lo que manda) y empieza una partida. La primera vez, el perrito
   * parte de un ELO algo por debajo del del usuario.
   */
  enter(userElo: number): void {
    this.campaign = this.store.loadCampaign();
    if (this.campaign.rating <= 0) {
      const rating = startingRating(userElo);
      this.campaign = { ...this.campaign, rating, peakRating: rating };
      this.store.saveCampaign(this.campaign);
    }
    this.newMatch();
  }

  /** Borra todo el progreso guardado: la próxima vez que se entre, se empieza como alguien nuevo (prólogo y elegir personaje). */
  resetAll(): void {
    this.store.clearCampaign();
  }

  /** Una partida nueva: corazones, fallos, resueltos y galletas a cero. La campaña, no. */
  newMatch(): void {
    this.mods = modifiersFor(this.campaign.powers);
    this.session = new RunnerSession(this.rules());
    this.ratingAtStart = this.campaign.rating;
  }

  // ----------------------------------------------------------------------------- la campaña

  /** Qué toca jugar ahora. */
  get step(): CampaignStep {
    return currentStep(this.campaign);
  }

  /** El nivel de la carrera: los capítulos vencidos, de todas las rondas, más uno. Con él suben la velocidad y el ritmo. */
  get level(): number {
    return depthOf(this.campaign) + 1;
  }

  /** El ELO del perrito. */
  get rating(): number {
    return this.campaign.rating;
  }

  /** Lo que ha subido (o bajado) el ELO en esta partida. */
  get ratingGain(): number {
    return this.campaign.rating - this.ratingAtStart;
  }

  /** El ELO que se pide al catálogo para el ejercicio de este paso: el de ahora de su tema, con el desvío del paso. */
  get targetRating(): number {
    return clampElo(themeRating(this.campaign, this.step.theme) + this.step.eloOffset);
  }

  get world(): RunnerWorld {
    return worldOfChapter(this.campaign.chapter);
  }

  /** Qué tocaría (y con qué ELO) tras un resultado hipotético: sirve para descargar por adelantado el ejercicio siguiente. */
  after(solved: boolean, puzzleRating?: number): { step: CampaignStep; elo: number } {
    const { campaign } = applyResult(this.campaign, solved, puzzleRating);
    const step = currentStep(campaign);
    return { step, elo: clampElo(themeRating(campaign, step.theme) + step.eloOffset) };
  }

  hasSeen(key: string): boolean {
    return hasSeen(this.campaign, key);
  }

  /** Apunta que se ha visto algo (la historia, una lección, un aviso) y lo guarda. */
  see(...keys: string[]): void {
    for (const key of keys) {
      this.campaign = markSeen(this.campaign, key);
    }
    this.store.saveCampaign(this.campaign);
  }

  // ------------------------------------------------------------------- cada ejercicio

  /**
   * Un ejercicio resuelto (de ELO `puzzleRating`): cura, avanza el bloque, sube el ELO y, si cierra un capítulo, gana su
   * poder. Devuelve lo que ocurrió.
   */
  recordSolved(puzzleRating?: number): CampaignEvent[] {
    this.session.recordSolved();
    const events = this.advance(true, puzzleRating);
    // Resolver un ejercicio cuenta como jugar hoy
    const today = touchDay(this.campaign, this.today());
    if (today.changed) {
      this.campaign = today.campaign;
      this.store.saveCampaign(this.campaign);
    }
    return events;
  }

  /** El día de hoy (se puede cambiar en las pruebas). */
  today: () => string = () => dayKey();

  /** Días seguidos jugando que siguen vivos hoy. */
  get dayStreak(): number {
    return activeDayStreak(this.campaign, this.today());
  }

  /** El ELO que se pide al catálogo para un ejercicio de `theme` a `eloOffset` de su ELO de ahora (la puerta de un nivel). */
  ratingFor(eloOffset: number, theme: string): number {
    return clampElo(themeRating(this.campaign, theme) + eloOffset);
  }

  /**
   * El ejercicio de la puerta de un nivel (`levels/`), resuelto o no: cuenta en la partida y en las estadísticas del tema y mueve
   * el ELO, pero no avanza el bloque ni el capítulo de la campaña. Sin `pressure` (el campamento), un fallo no cuenta para acabar la partida.
   */
  recordLevelResult(theme: string, solved: boolean, puzzleRating?: number, pressure = true): CampaignEvent[] {
    if (solved) {
      this.session.recordSolved();
    } else if (pressure) {
      this.session.recordFailed();
    }
    const { campaign, events } = applyLevelResult(this.campaign, theme, solved, puzzleRating);
    this.campaign = campaign;
    if (solved) {
      const today = touchDay(this.campaign, this.today());
      this.campaign = today.campaign;
    }
    this.store.saveCampaign(this.campaign);
    return events;
  }

  /** La bandera de un nivel: guarda su medalla si es la mejor hasta ahora y el personaje que lo corrió avanza por su ruta. */
  recordMedal(id: string, medal: number): RouteAdvance | null {
    this.campaign = withMedal(this.campaign, id, medal);
    const advance = this.campaign.pack ? advanceRoute(this.campaign.pack, id, medal) : null;
    if (advance) {
      this.campaign = { ...this.campaign, pack: advance.pack };
    }
    this.store.saveCampaign(this.campaign);
    return advance;
  }

  // -------------------------------------------------------------------------------- la manada

  /** El personaje que se juega y su ruta, si ya se eligió con quién empezar. */
  get activeMember(): { id: string; point: string } | null {
    const pack = this.campaign.pack;
    const member = pack?.members[pack.active];
    return pack && member ? { id: pack.active, point: member.point } : null;
  }

  /** La vuelta del personaje activo en un punto: cuántos otros de la manada ya lo pasaron (0 a 2; ver `lapAt`). */
  lapAt(point: string): number {
    return lapAt(this.campaign.pack ?? null, point);
  }

  /** Empieza la manada desde cero: siempre con Choco. */
  startPack(): void {
    this.campaign = { ...this.campaign, pack: newPack() };
    this.store.saveCampaign(this.campaign);
  }

  /** ¿Se puede liberar ya a este personaje? Es de los ocho, aún no corre y alcanzan las galletas para su precio. */
  canBuyMember(id: string): boolean {
    const pack = this.campaign.pack;
    return !!pack && isForSale(pack, id) && this.campaign.cookies >= memberPrice(id);
  }

  /** Libera con galletas a un personaje: empieza su ruta y pasa a ser el que se juega. Devuelve `false` si no se pudo. */
  buyMember(id: string): boolean {
    const pack = this.campaign.pack;
    if (!pack || !this.canBuyMember(id)) {
      return false;
    }
    this.campaign = { ...this.campaign, cookies: this.campaign.cookies - memberPrice(id), pack: buyMember(pack, id) };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  /** Cambia a quién se juega. */
  setActive(id: string): void {
    if (this.campaign.pack) {
      this.campaign = { ...this.campaign, pack: withActive(this.campaign.pack, id) };
      this.store.saveCampaign(this.campaign);
    }
  }

  /** El personaje activo abre la jaula de su punto. Devuelve a los rescatados. */
  rescue(point: string): string[] {
    if (!this.campaign.pack) {
      return [];
    }
    const { pack, rescued } = rescueAt(this.campaign.pack, point);
    this.campaign = { ...this.campaign, pack };
    this.store.saveCampaign(this.campaign);
    return rescued;
  }

  /** Un ejercicio fallado (o sin tiempo): cuenta un fallo y baja el ELO. Devuelve lo que ocurrió. */
  recordFailed(puzzleRating?: number): CampaignEvent[] {
    this.session.recordFailed();
    return this.advance(false, puzzleRating);
  }

  private advance(solved: boolean, puzzleRating?: number): CampaignEvent[] {
    const { campaign, events } = applyResult(this.campaign, solved, puzzleRating);
    this.campaign = campaign;
    this.store.saveCampaign(campaign);
    if (events.some((event) => event.kind === 'chapterComplete')) {
      this.gainPower();
    }
    return events;
  }

  /** Un poder nuevo cambia las reglas de la partida en curso; un corazón de más llega ya lleno. */
  private gainPower(): void {
    const before = this.mods.maxHearts;
    this.mods = modifiersFor(this.campaign.powers);
    this.session.rules = this.rules();
    if (this.mods.maxHearts > before) {
      this.session.hearts += this.mods.maxHearts - before;
    }
  }

  // ------------------------------------------------------------------------ galletas y pelajes

  /** Las galletas que se tienen guardadas. */
  get wallet(): number {
    return this.campaign.cookies;
  }

  /** El pelaje que lleva el perrito. */
  get skin(): string {
    return this.campaign.skin;
  }

  /** Guarda las galletas que se acaban de coger. */
  earn(count: number): void {
    if (count <= 0) {
      return;
    }
    this.campaign = { ...this.campaign, cookies: this.campaign.cookies + count };
    this.store.saveCampaign(this.campaign);
  }

  /** Cobra galletas de la cartera (sin bajar de cero). Devuelve las que de verdad se cobraron. */
  spend(count: number): number {
    const paid = Math.min(Math.max(count, 0), this.campaign.cookies);
    if (paid > 0) {
      this.campaign = { ...this.campaign, cookies: this.campaign.cookies - paid };
      this.store.saveCampaign(this.campaign);
    }
    return paid;
  }

  /** ¿Se puede comprar este pelaje? Existe, no se tiene y alcanzan las galletas. */
  canBuy(id: string): boolean {
    return isSkinId(id) && !this.campaign.skins.includes(id) && this.campaign.cookies >= skinById(id).price;
  }

  /** Compra un pelaje y se lo pone. Devuelve `false` si no se pudo. */
  buy(id: string): boolean {
    if (!this.canBuy(id)) {
      return false;
    }
    this.campaign = {
      ...this.campaign,
      cookies: this.campaign.cookies - skinById(id).price,
      skins: [...this.campaign.skins, id],
      skin: id,
    };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  /** Se pone un pelaje que ya se tiene. Devuelve `false` si no lo tiene. */
  select(id: string): boolean {
    if (!isSkinId(id) || !this.campaign.skins.includes(id)) {
      return false;
    }
    this.campaign = { ...this.campaign, skin: id };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  /** Los pelajes con su estado: puesto, desbloqueado, o por comprar (con si alcanzan las galletas). */
  get wardrobe(): { id: string; price: number; swatch: string; state: 'worn' | 'owned' | 'affordable' | 'locked' }[] {
    return DOG_SKINS.map((skin) => ({
      id: skin.id,
      price: skin.price,
      swatch: skin.swatch,
      state: this.campaign.skin === skin.id ? 'worn' : this.campaign.skins.includes(skin.id) ? 'owned' : this.campaign.cookies >= skin.price ? 'affordable' : 'locked',
    }));
  }

  // ------------------------------------------------------------------------ accesorios deportivos

  /** Los accesorios comprados (sirven para toda la manada). */
  get accessories(): readonly string[] {
    return this.campaign.accessories;
  }

  /** Lo que lleva puesto cada monstruo. */
  get outfits(): Readonly<Record<string, RunnerOutfit>> {
    return this.campaign.outfits;
  }

  /** ¿Se puede comprar este accesorio? Existe, no se tiene y alcanzan las galletas. */
  canBuyAccessory(id: string): boolean {
    const accessory = accessoryById(id);
    return !!accessory && !this.campaign.accessories.includes(id) && this.campaign.cookies >= accessory.price;
  }

  /** Compra un accesorio y se lo pone a `wearer` (un monstruo de la manada). Devuelve `false` si no se pudo. */
  buyAccessory(id: string, wearer: string): boolean {
    const accessory = accessoryById(id);
    if (!accessory || !this.canBuyAccessory(id)) {
      return false;
    }
    const outfit = { ...(this.campaign.outfits[wearer] ?? {}), [accessory.slot]: id };
    this.campaign = {
      ...this.campaign,
      cookies: this.campaign.cookies - accessory.price,
      accessories: [...this.campaign.accessories, id],
      outfits: { ...this.campaign.outfits, [wearer]: outfit },
    };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  /** Pone (o quita, si ya lo llevaba) un accesorio que se tiene a `wearer`. Devuelve `false` si no lo tiene. */
  toggleAccessory(id: string, wearer: string): boolean {
    if (!this.campaign.accessories.includes(id)) {
      return false;
    }
    const outfit = toggleAccessory(this.campaign.outfits[wearer] ?? {}, id);
    const outfits = { ...this.campaign.outfits, [wearer]: outfit };
    if (Object.keys(outfit).length === 0) {
      delete outfits[wearer];
    }
    this.campaign = { ...this.campaign, outfits };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  // ------------------------------------------------------------------------ estilo: piezas y piso

  /** ¿Se tiene este estilo (set de piezas o piso)? */
  ownsLook(kind: RunnerLookKind, id: string): boolean {
    return kind === 'pieces' ? (this.campaign.pieceSets as string[]).includes(id) : this.campaign.floors.includes(id);
  }

  /** Compra un set de piezas o un piso y lo deja puesto. Devuelve `false` si no existe, ya se tiene o no alcanzan las galletas. */
  buyLook(kind: RunnerLookKind, id: string): boolean {
    const price = lookPrice(kind, id);
    if (price === null || this.ownsLook(kind, id) || this.campaign.cookies < price) {
      return false;
    }
    const cookies = this.campaign.cookies - price;
    this.campaign =
      kind === 'pieces'
        ? { ...this.campaign, cookies, pieceSets: [...this.campaign.pieceSets, id as RunnerCampaign['pieces']], pieces: id as RunnerCampaign['pieces'] }
        : { ...this.campaign, cookies, floors: [...this.campaign.floors, id], floor: id };
    this.store.saveCampaign(this.campaign);
    return true;
  }

  /** Elige un set de piezas o un piso que ya se tiene. Devuelve `false` si no se tiene. */
  useLook(kind: RunnerLookKind, id: string): boolean {
    if (!this.ownsLook(kind, id)) {
      return false;
    }
    this.campaign = kind === 'pieces' ? { ...this.campaign, pieces: id as RunnerCampaign['pieces'] } : { ...this.campaign, floor: id };
    this.store.saveCampaign(this.campaign);
    return true;
  }
}
