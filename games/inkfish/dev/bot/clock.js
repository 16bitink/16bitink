// Injected before any page script (dev/bot only). Adapted from
// apps/web/scripts/gameplay/clock.js, with a seed and manual stepping.
//
// Until freeze() the page runs in real time, so the game can boot. After it,
// requestAnimationFrame callbacks never fire (Phaser's own loop stops) and
// performance.now/Date.now only move when advance(ms) is called: the bot then
// drives the game itself with game.headlessStep, as fast as the CPU allows.
// seed(n) makes Math.random and Date.now (which seeds each level's rng) repeat.
(() => {
  const realPerf = performance.now.bind(performance);
  const realDate = Date.now;
  const realRandom = Math.random;
  const realRaf = window.requestAnimationFrame.bind(window);
  const realCancel = window.cancelAnimationFrame.bind(window);
  let virtual = false;
  let now = 0;
  let dateBase = 0;
  let nextId = 1e6;
  const parked = new Set();

  performance.now = () => (virtual ? now : realPerf());
  Date.now = () => (virtual ? Math.round(dateBase + now) : realDate());
  window.requestAnimationFrame = (cb) => {
    if (!virtual) return realRaf(cb);
    const id = ++nextId;
    parked.add(id);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    if (parked.delete(id)) return;
    realCancel(id);
  };

  /** mulberry32: small, fast, good enough for a game's dice. */
  const mulberry = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  window.__clock = {
    freeze() {
      if (virtual) return;
      now = realPerf();
      dateBase = realDate() - now;
      virtual = true;
    },
    advance(ms) {
      now += ms;
      return now;
    },
    /** From here on, Math.random and Date.now repeat for the same seed. */
    seed(n) {
      const s = Number(n) >>> 0;
      Math.random = mulberry(s ^ 0x9e3779b9);
      dateBase = 1.7e12 + s * 1000003 - now;
    },
    unseed() {
      Math.random = realRandom;
    },
    get virtual() { return virtual; },
    get now() { return now; },
  };
})();
