/*
 * Conductor del recorrido en vivo (se inyecta en la página con Playwright, después de `.build/runner-bot.js`). Juega niveles del Chess
 * Runner como una persona: la carrera la juega `RunnerBot` (lee el estado del lienzo y toca Espacio donde apuntaría alguien con un error
 * de `sigma` segundos); la lección, la historia y las tarjetas se pasan; el ejercicio de cada puerta se da por resuelto (lo que se evalúa
 * aquí es el nivel, no el ajedrez). Deja en `window.__live` cada carrera (choques, caídas, galletas, segundos) y cada bandera.
 */
(() => {
  const ng = window.ng;
  const live = (window.__live = window.__live || { runs: [], flags: [], notes: [], moments: [] });
  let opts = { sigma: 0.08, seed: 1 };
  let random = Math.random;
  let recover = null;
  let lastTime = -1;
  let tapAt = null;
  let logged = new WeakSet();
  let pendingPuzzle = 0;
  let pendingCard = 0;
  let lastMoment = {};
  let lastStumbles = 0;

  const page = () => {
    const el = document.querySelector('app-chess-runner');
    return el ? ng.getComponent(el) : null;
  };
  const canvas = () => {
    const el = document.querySelector('app-runner-canvas');
    return el ? ng.getComponent(el) : null;
  };

  /** Momentos que vale la pena fotografiar: los pide el bot y Playwright los saca. */
  function moment(name, s) {
    const now = performance.now();
    if (lastMoment[name] && now - lastMoment[name] < 2500) return;
    lastMoment[name] = now;
    live.moments.push({ name, t: s.time, at: now });
  }

  function tick() {
    const p = page();
    const c = canvas();
    const s = c && c.state;
    if (s) {
      if (s.time < lastTime || !recover) {
        recover = window.RunnerBot.tolerantPolicy(0);
        tapAt = null;
        lastStumbles = 0;
      }
      lastTime = s.time;
      if (s.phase === 'running') {
        if (tapAt !== null) {
          if (s.time >= tapAt) {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            tapAt = null;
          }
        } else {
          const aim = window.RunnerBot.aimFor(s, recover);
          if (aim !== null) tapAt = s.time + (aim < 0 ? 0 : Math.max(0, aim + window.RunnerBot.gauss(random) * opts.sigma));
        }
        // Lo interesante: sobre una plataforma, lanzado por una seta, en el aire sobre un vacío, la pieza que tira
        if ((s.dog.floor || 0) > 0) moment('plataforma', s);
        if (s.springs && s.springs.some((sp) => sp.sprungAt !== null && s.time - sp.sprungAt < 0.35)) moment('seta', s);
        if (s.dog.y > 0 && s.holes.some((h) => !h.fell && h.x < s.dog.x && h.x + h.width > s.dog.x && h.width > 60)) moment('barranco', s);
        if (s.throwers.length > 0 && s.shots.length > 0) moment('lanza', s);
        if (s.stumbles > lastStumbles) moment('choque', s);
        lastStumbles = s.stumbles;
      }
      if (s.phase === 'done' && !logged.has(s)) {
        logged.add(s);
        live.runs.push({
          level: p && p.levelDef ? p.levelDef.id : null,
          door: p && p.levelRun ? p.levelRun.door + 1 : null,
          character: p ? p.activeId : null,
          stumbles: s.stumbles,
          cookies: s.cookies,
          seconds: Math.round(s.time * 10) / 10,
        });
      }
    }
    if (p) {
      const now = performance.now();
      if (p.status === 'lesson') {
        document.querySelector('[data-testid=lesson-continue]')?.click();
      } else if (p.status === 'story') {
        p.skipStory?.();
      } else if (p.status === 'puzzle' && p.puzzleToPlay) {
        if (!pendingPuzzle) pendingPuzzle = now;
        if (now - pendingPuzzle > 1500) {
          pendingPuzzle = 0;
          p.onPuzzleSolved(p.puzzleToPlay);
        }
      } else if (p.status === 'card' && p.card) {
        if (!pendingCard) {
          pendingCard = now;
          if (p.card.kind === 'level') live.flags.push({ level: p.card.id, medal: p.card.medal, cookies: p.card.cookies, character: p.activeId });
        }
        if (now - pendingCard > 1800) {
          pendingCard = 0;
          p.closeCard();
        }
      } else {
        pendingPuzzle = 0;
        pendingCard = 0;
      }
    }
    requestAnimationFrame(tick);
  }

  window.LiveDriver = {
    start(o) {
      opts = { ...opts, ...o };
      random = window.RunnerBot.rng(opts.seed);
      if (!window.__liveRunning) {
        window.__liveRunning = true;
        requestAnimationFrame(tick);
      }
    },
    setSigma(sigma) {
      opts.sigma = sigma;
    },
  };
})();
