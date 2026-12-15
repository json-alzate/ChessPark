/**
 * La lógica pura de los niveles: cómo se arma la carrera de cada puerta, a qué ELO es su ejercicio y cómo avanza quien juega.
 * Sin Angular ni almacenamiento: recibe una definición (`RunnerLevelDef`) y un `LevelRun` y devuelve otro nuevo.
 *
 * Un nivel se juega puerta a puerta: **tramo** (vacíos y galletas) → **antesala** (las piezas del ejercicio) → **ejercicio**
 * (la llave). Resolverlo abre la puerta; tras la última, la bandera y la medalla.
 */

import { RunnerCampaign } from '../campaign/runner-campaign.model';
import { FAIL_ELO_EASING, MAX_FAIL_EASING } from '../campaign/runner-curriculum';
import { starsForFails } from '../campaign/runner-campaign.util';
import { isWeak } from '../campaign/runner-start.util';
import { failRate } from '../campaign/runner-theme-elo.util';
import { bossRound, difficultyForLevel, HOLE_WIDTH, RunnerDifficulty } from '../config/runner.config';
import { RunnerPiece } from '../models/runner.model';
import { buildAntechamber } from '../utils/runner-sequence.util';
import { generateTrack } from './runner-level-gen';
import { assignMoves, forestRemix, generateWorldTrack, MAX_LAP } from './runner-level-world';
import { DOOR_LEVEL_STEP, LevelDoor, LevelEvent, LevelRun, RunnerLevelDef } from './runner-level.model';

/** Hueco que sigue a un vacío, de 0 (el menor) a 1: aterrizar con calma. */
const HOLE_LANDING_BEAT = 0.3;

/** Los niveles se identifican como `zona:orden`. */
export function levelId(zone: number, order: number): string {
  return `${zone}:${order}`;
}

/** Quien empieza un nivel está en su primera puerta, sin fallos. */
export function startLevelRun(def: RunnerLevelDef): LevelRun {
  return { id: def.id, door: 0, fails: 0, failsInDoor: 0 };
}

/** La puerta que toca, o `null` si ya están todas abiertas. */
export function currentDoor(def: RunnerLevelDef, run: LevelRun): LevelDoor | null {
  return def.doors[run.door] ?? null;
}

/** El tema de la puerta que toca: el suyo o el del nivel. */
export function doorTheme(def: RunnerLevelDef, run: LevelRun): string {
  return currentDoor(def, run)?.theme ?? def.theme;
}

/** El nivel se juega: tiene al menos una puerta (también el rescate: abrir la jaula es jugar su nivel). */
export function isPlayable(def: RunnerLevelDef): boolean {
  return def.doors.length > 0;
}

/** Temas que cuestan que entran como mucho en un campamento: el resto del repaso prepara al jefe y rescata lo olvidado. */
const CAMP_WEAK_MAX = 2;

/**
 * El campamento con lo que conviene repasar antes del jefe, de los temas ya jugados: primero los que cuestan (como mucho
 * `CAMP_WEAK_MAX`, los que más se fallan) y luego, **alternados**, los de su zona (los que pedirá el jefe) y los de antes que hace más
 * tiempo que no se ven (para no olvidarlos). Si aún no hay bastantes, se completa con los de su zona. Sin repetir mientras queden temas.
 * (Antes eran solo los que costaban y los más antiguos: desde la Pradera el campamento repasaba el Bosque y nada de lo que venía.)
 */
export function withCampThemes(def: RunnerLevelDef, campaign: RunnerCampaign): RunnerLevelDef {
  const seen = Object.keys(campaign.mastery).sort((a, b) => (campaign.mastery[a]?.lastSeen ?? 0) - (campaign.mastery[b]?.lastSeen ?? 0));
  const fallback = [...new Set(def.doors.map((door) => door.theme ?? def.theme))];
  const weak = seen
    .filter((theme) => isWeak(campaign, theme))
    .sort((a, b) => failRate(campaign, b) - failRate(campaign, a))
    .slice(0, CAMP_WEAK_MAX);
  const zone = fallback.filter((theme) => seen.includes(theme) && !weak.includes(theme));
  const older = seen.filter((theme) => !weak.includes(theme) && !fallback.includes(theme));
  const mixed = Array.from({ length: Math.max(zone.length, older.length) }, (_, i) => [zone[i], older[i]]).flat();
  const themes = [...new Set([...weak, ...mixed, ...seen, ...fallback].filter((theme): theme is string => !!theme))];
  return { ...def, doors: def.doors.map((door, index) => ({ ...door, theme: themes[index % themes.length] })) };
}

/**
 * El ELO del ejercicio de la puerta que toca: el del perrito más el desvío de la puerta. Tras un fallo en esta puerta la llave de
 * repuesto es 100 más fácil (hasta 2 fallos), como en un capítulo.
 */
export function doorElo(def: RunnerLevelDef, run: LevelRun, rating: number): number {
  const door = currentDoor(def, run);
  const easing = Math.min(run.failsInDoor, MAX_FAIL_EASING) * FAIL_ELO_EASING;
  return rating + (door?.eloOffset ?? 0) - easing;
}

/** Lo que sube la dificultad (en niveles: ~+3 px/s) cada vuelta de otro personaje al mismo nivel. */
export const LAP_LEVEL_STEP = 0.5;

/** La dificultad de la carrera de una puerta: la del nivel, algo más cada puerta y cada vuelta (`lap`: cuántos de la manada ya lo pasaron). */
export function doorDifficulty(def: RunnerLevelDef, run: LevelRun, lap = 0): RunnerDifficulty {
  return difficultyForLevel(def.difficulty + run.door * DOOR_LEVEL_STEP + Math.min(MAX_LAP, Math.max(0, lap)) * LAP_LEVEL_STEP);
}

/**
 * Todo lo que se corre hasta una puerta, en orden: el tramo del nivel y, tras él, la antesala con **todas** las piezas del ejercicio. En el
 * Bosque el tramo está escrito a mano; de la zona 2 en adelante se genera en cada intento con lo ya desbloqueado (`runner-level-world.ts`),
 * y algunas piezas de la antesala hacen lo que ya se estrenó (`assignMoves`; no en la batalla con un jefe, que ya tira lo suyo). Sale de
 * los datos del nivel y del ejercicio: el mismo ejercicio da la misma carrera, y otro ejercicio (otro intento), otra.
 */
export function buildLevelRun(
  def: RunnerLevelDef,
  run: LevelRun,
  fen: string,
  uid: string,
  context: { elo: number; round: number; member?: string; lap?: number } = { elo: 0, round: 0 }
): RunnerPiece[] {
  const door = currentDoor(def, run);
  if (!door) {
    return [];
  }
  // Tras fallar la puerta, la llave de repuesto llega por un tramo corto y tranquilo, también en los niveles escritos a mano
  const easy = run.failsInDoor > 0;
  const handmade = easy ? null : door.track;
  const lap = Math.min(MAX_LAP, Math.max(0, context.lap ?? 0));
  const member = context.member;
  const level = def.difficulty + run.door * DOOR_LEVEL_STEP + lap * LAP_LEVEL_STEP;
  const seed = `${context.round}|${uid}`;
  const world = def.zone >= 2 && !easy && def.kind !== 'boss';
  const spans =
    handmade ??
    (world
      ? generateWorldTrack({
          id: def.id,
          zone: def.zone,
          order: def.order,
          kind: def.kind,
          door: run.door,
          v: difficultyForLevel(level).startSpeed,
          star: door.star === true,
          seed,
          member,
          lap,
        })
      : null) ??
    generateTrack({
      zone: def.zone,
      order: def.order,
      door: run.door,
      star: door.star === true && run.failsInDoor === 0,
      easy: run.failsInDoor > 0,
      elo: context.elo,
      round: context.round,
      uid,
    }).spans;
  // En el Bosque (escrito a mano), quien llega en otra vuelta corre además una cosa más al final del tramo
  const remix = handmade && def.zone === 1 && def.kind !== 'boss' ? forestRemix(def.order, run.door, difficultyForLevel(level).startSpeed, lap, member, seed) : [];
  const track: RunnerPiece[] = [...spans, ...remix].map((span) => ({
    kind: 'pawn',
    color: 'w',
    span,
    beat: span.kind === 'hole' ? HOLE_LANDING_BEAT : undefined,
  }));
  const pieces = buildAntechamber(fen, `${def.id}:${run.door}:${uid}`, {
    level,
    parade: door.antechamber === 'parade',
    calm: def.calm || easy,
  });
  const antechamber = world && def.kind !== 'camp' ? assignMoves(pieces, { id: def.id, zone: def.zone, order: def.order, door: run.door, seed, member, lap }) : pieces;
  return [...track, ...antechamber];
}

/**
 * Lo que pasa al acabar el ejercicio de la puerta: resolver la abre (y con la última llega la bandera con su medalla); fallar la
 * deja cerrada, cuenta el fallo y la siguiente llave será más fácil.
 */
export function applyDoorResult(def: RunnerLevelDef, run: LevelRun, solved: boolean): { run: LevelRun; event: LevelEvent } {
  if (def.passMark !== undefined) {
    // Un examen: sea cual sea el resultado se pasa a la siguiente puerta, y al final se cuenta
    const next: LevelRun = { ...run, door: run.door + 1, failsInDoor: 0, fails: run.fails + (solved ? 0 : 1) };
    if (next.door < def.doors.length) {
      return { run: next, event: solved ? { kind: 'doorOpened', door: run.door } : { kind: 'doorStays', door: run.door } };
    }
    return { run: next, event: levelEnd(def, next) };
  }
  if (!solved) {
    return {
      run: { ...run, fails: run.fails + 1, failsInDoor: run.failsInDoor + 1 },
      event: { kind: 'doorStays', door: run.door },
    };
  }
  const next: LevelRun = { ...run, door: run.door + 1, failsInDoor: 0 };
  if (next.door >= def.doors.length) {
    return { run: next, event: { kind: 'levelDone', id: def.id, medal: medalFor(run.fails) } };
  }
  return { run: next, event: { kind: 'doorOpened', door: run.door } };
}

/** Cómo acaba un nivel con todas sus puertas jugadas: la bandera o, en un examen con menos resueltos de los que pide, volver a intentarlo. */
export function levelEnd(def: RunnerLevelDef, run: LevelRun): LevelEvent {
  if (def.passMark !== undefined && def.doors.length - run.fails < def.passMark) {
    return { kind: 'levelFailed', id: def.id };
  }
  return { kind: 'levelDone', id: def.id, medal: medalFor(run.fails) };
}

/** La medalla del nivel según los fallos: ninguno, 3; uno, 2; más, 1 (las mismas estrellas de un capítulo). */
export function medalFor(fails: number): 1 | 2 | 3 {
  return starsForFails(fails) as 1 | 2 | 3;
}

/** Lo que salva un vacío suelto con un salto normal, en segundos de suelo (el salto dura ~0,78 s; se deja margen), y el doble salto. */
const SINGLE_HOLE_SECONDS = 0.5;
const DOUBLE_HOLE_SECONDS = 1.05;

/**
 * Lo que está mal en la definición de un nivel (vacío si está bien). Son las reglas de diseño de `NIVELES.md` que el motor da por
 * hechas: así un nivel nuevo con un vacío imposible o pegado a la antesala se detecta al escribirlo, no jugándolo.
 */
export function levelProblems(def: RunnerLevelDef): string[] {
  const problems: string[] = [];
  if (def.doors.length === 0) {
    problems.push('el nivel no tiene puertas');
  }
  if (def.id !== `${def.zone}:${def.order}`) {
    problems.push(`el id ${def.id} no es zona:orden (${def.zone}:${def.order})`);
  }
  def.doors.forEach((door, index) => {
    const label = `puerta ${index + 1}`;
    const track = door.track ?? [];
    // Lo más ancho que salva un salto normal (con margen) y el doble, a la velocidad de esta puerta: en zonas rápidas se llega más lejos
    const speed = difficultyForLevel(def.difficulty + index * DOOR_LEVEL_STEP).startSpeed;
    const single = Math.max(HOLE_WIDTH.long, Math.round(SINGLE_HOLE_SECONDS * speed));
    const double = Math.round(DOUBLE_HOLE_SECONDS * speed);
    const kinds = track.map((span) => span.kind);
    if (kinds[0] === 'hole') {
      problems.push(`${label}: empieza con un vacío (hay que ver el suelo antes)`);
    }
    if (kinds[kinds.length - 1] === 'hole') {
      problems.push(`${label}: acaba con un vacío, pegado a la antesala`);
    }
    track.forEach((span, i) => {
      if (span.kind === 'set') {
        // Un vacío más ancho que un salto normal solo vale con una plataforma encima, una seta (o burbuja) justo antes o encima, o si es
        // un barranco de doble salto (y entonces, que el doble llegue)
        for (const h of span.holes ?? []) {
          const covered = (span.platforms ?? []).some((p) => p.at < h.at + h.width && p.at + p.width > h.at);
          const sprung = (span.springs ?? []).map((sp) => (typeof sp === 'number' ? sp : sp.at)).some((at) => at <= h.at + h.width && at >= h.at - 40);
          if (h.double && h.width > double) {
            problems.push(`${label}: un barranco de doble salto de ${h.width} px (el doble llega a ${double})`);
          } else if (!h.double && h.width > single && !covered && !sprung) {
            problems.push(`${label}: un vacío de ${h.width} px sin plataforma encima ni seta antes`);
          }
          if (h.at < 0 || h.at + h.width > span.width) {
            problems.push(`${label}: un vacío se sale del tramo armado`);
          }
        }
      }
      if (span.kind === 'hole') {
        if (span.width > single) {
          problems.push(`${label}: un vacío de ${span.width} px no se salta con un salto normal (máximo ${single})`);
        }
        if (kinds[i + 1] === 'hole') {
          problems.push(`${label}: dos vacíos seguidos sin cinta de galletas entre ellos`);
        }
      }
    });
  });
  // Una estrella por puerta como mucho (los niveles normales llevan una en total; la estampida y los campamentos, más)
  def.doors.forEach((door, index) => {
    const stars = (door.track ?? []).filter((span) => span.kind === 'cookies' && span.star).length;
    if (stars > 1) {
      problems.push(`puerta ${index + 1}: hay ${stars} estrellas (como mucho, una por puerta)`);
    }
  });
  return problems;
}

/**
 * La carrera de una ronda de la batalla con el jefe: **todas las piezas del ejercicio**, como siempre (la esencia del juego: saltarlas
 * antes de verlas en el tablero), y el jefe plantado desde el principio que **no para de tirar**: cada `every` piezas (al menos dos;
 * con andanadas de tres cosas, cada tres) le toca a él (`volley`) y su andanada (`BOSS_ATTACKS`: cada jefe se juega distinto y cada
 * ronda le da una vuelta) llega **en el compás** de las piezas, en el hueco donde iría la siguiente: nunca a destiempo.
 *
 * **Sin ratos muertos** (✅ Jheison: «se queda un periodo de tiempo sin mostrar piezas y eso lo hace más largo, acórtalo»): del tramo
 * generado no quedan las cintas de galletas (antes eran unos 12 s del jefe tirando sin ninguna pieza al empezar), las piezas
 * empiezan a llegar en cuanto él se planta (`BOSS_ENTRY` s), no tira tras cada pieza y no quedan los respiros de la antesala.
 *
 * **Con huecos** (✅ Jheison: «en los jefes no me he topado con huecos»): los vacíos del tramo que se saltan con un salto normal (entre
 * `BOSS_MIN_HOLES` y `BOSS_MAX_HOLES`; si faltan, se añaden) se reparten **entre las piezas**, cada uno en el
 * lugar de un turno del jefe (cuenta en el compás como su andanada: él tira antes o después, nunca mientras se cruza, y no se suman las dos
 * esperas). Sin plataformas ni setas.
 */
/** Lo que tarda el jefe en plantarse antes de que llegue la primera pieza (s). */
const BOSS_ENTRY = 1.6;
/** Vacíos que lleva como poco y como mucho cada ronda de una batalla. */
const BOSS_MIN_HOLES = 2;
const BOSS_MAX_HOLES = 3;

/** Un vacío del tramo que vale en la batalla: uno suelto o un tramo armado que solo lleva vacíos de un salto. */
function battleHole(span: RunnerPiece['span']): boolean {
  if (span?.kind === 'hole') return span.width <= HOLE_WIDTH.long;
  if (span?.kind !== 'set') return false;
  const onlyHoles = !span.platforms?.length && !span.springs?.length && !span.drops?.length && (span.holes?.length ?? 0) > 0;
  return onlyHoles && (span.holes ?? []).every((h) => !h.double && h.width <= HOLE_WIDTH.long);
}

export function bossBattle(sequence: RunnerPiece[], boss: string, round: number): RunnerPiece[] {
  const attack = bossRound(boss, round);
  const items = attack && attack.volleys.length > 0 ? attack.volleys.reduce((sum, v) => sum + v.length, 0) / attack.volleys.length : 1;
  const every = Math.max(2, Math.round(items));
  const turn: RunnerPiece = { kind: 'pawn', color: 'w', span: { kind: 'volley' } };
  // Sin los respiros de la antesala (`rest`, cada seis piezas): en la batalla el respiro son los turnos del jefe
  const pieces = sequence.filter((piece) => !piece.span).map((piece) => ({ ...piece, rest: undefined }));
  const holes = sequence.filter((piece) => battleHole(piece.span)).slice(0, BOSS_MAX_HOLES);
  while (holes.length < BOSS_MIN_HOLES) {
    holes.push({ kind: 'pawn', color: 'w', span: { kind: 'hole', width: HOLE_WIDTH.normal } });
  }
  // Tras qué piezas le toca al jefe (tras la última no: asoma la puerta). Un vacío **ocupa uno de esos turnos** (repartidos a partes
  // iguales): así no se suman la espera de la andanada y la del vacío. Si hay más vacíos que turnos, el resto va repartido entre las piezas
  const turns = pieces.map((_, index) => index + 1).filter((after) => after % every === 0 && after < pieces.length);
  const evenly = (slots: number[], n: number): number[] => Array.from({ length: n }, (_, i) => slots[Math.floor(((i + 0.5) * slots.length) / n)]);
  const inTurns = Math.min(holes.length, turns.length);
  const holeAfter = [
    ...evenly(turns, inTurns),
    ...evenly(
      pieces.map((_, index) => index + 1),
      holes.length - inTurns
    ),
  ];
  const out: RunnerPiece[] = [{ kind: 'pawn', color: 'w', span: { kind: 'thrower', seconds: BOSS_ENTRY, piece: 'queen', boss, stay: true, scripted: true, round } }];
  pieces.forEach((piece, index) => {
    out.push(piece);
    const after = index + 1;
    const here = holes.filter((_, i) => holeAfter[i] === after);
    if (here.length > 0) {
      out.push(...here);
    } else if (turns.includes(after)) {
      out.push(turn);
    }
  });
  return out;
}
