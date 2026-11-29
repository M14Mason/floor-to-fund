// Seeded RNG so a save replays the same world. State lives in game.rngState.
export function makeRng(state) {
  return {
    state,
    next() {
      let t = (this.state.s = (this.state.s + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    float(a = 0, b = 1) { return a + (b - a) * this.next(); },
    int(a, b) { return Math.floor(this.float(a, b + 1)); },
    chance(p) { return this.next() < p; },
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; },
    normal(mu = 0, sd = 1) {
      const u = Math.max(1e-12, this.next()), v = this.next();
      return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    weighted(items, wfn) {
      const ws = items.map(wfn);
      const tot = ws.reduce((a, b) => a + b, 0);
      if (tot <= 0) return null;
      let r = this.next() * tot;
      for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
      return items[items.length - 1];
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
}
