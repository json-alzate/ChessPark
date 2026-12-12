import { BASE_MODIFIERS } from '../../apps/chessColate/src/app/features/chess-runner/config/runner-powers';
import { createRun, jump, stepRun } from '../../apps/chessColate/src/app/features/chess-runner/utils/runner-engine.util';
import { levelById } from '../../apps/chessColate/src/app/features/chess-runner/levels/runner-levels';
import { buildLevelRun, doorDifficulty } from '../../apps/chessColate/src/app/features/chess-runner/levels/runner-level.util';
import { aimFor, DECIDE, FENS, gauss, rng, STEP, tolerantPolicy, WIDTH, dead } from './player';

const [id, doorS, fenS, sigmaS] = process.argv.slice(2);
const def = levelById(id)!;
const run = { id, door: Number(doorS) - 1, fails: 0, failsInDoor: 0 };
const seq = buildLevelRun(def, run, FENS[Number(fenS)], `uid-${fenS}`, { elo: 900, round: 0 });
const start = createRun(seq, WIDTH, doorDifficulty(def, run), BASE_MODIFIERS, 'door');
const recover = tolerantPolicy(0);
const random = rng(7);
const causes: Record<string, number> = {};
for (let k = 0; k < 40; k++) {
  let s = start;
  const runFor = (sec: number) => {
    for (let i = 0; i < Math.round(sec / STEP) && s.phase !== 'done'; i++) {
      const r = stepRun(s, STEP);
      s = r.state;
      if (dead(r.events)) {
        const what = r.events.fell ? `cae vacío w${r.events.fell.width}` : r.events.stumbled ? `choca ${r.events.stumbled.kind}` : 'bellota';
        const key = `${what} t≈${Math.round(s.time)}s y=${Math.round(s.dog.y)} floor=${s.dog.floor ?? 0}`;
        causes[key] = (causes[key] ?? 0) + 1;
      }
    }
  };
  while (s.phase !== 'done' && s.time < 120) {
    const aim = aimFor(s, recover);
    if (aim === null) { runFor(DECIDE); continue; }
    runFor(aim < 0 ? 0 : Math.max(0, aim + gauss(random) * Number(sigmaS)));
    s = jump(s).state;
    runFor(DECIDE);
  }
}
console.log(causes);
console.log('track', seq.filter((p) => p.span).map((p) => p.span!.kind).join(' '));
