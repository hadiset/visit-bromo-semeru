// CMP-016: MOTION-TOKENS as JavaScript values (TOK-001 … TOK-025).
// The same values exist as CSS custom properties in src/styles/global.css.

/** Minimal cubic-bezier solver so no GSAP plugin is needed (FE-002). */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solve = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-6) return t;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    while (lo < hi) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-6) return t;
      if (x > v) lo = t; else hi = t;
      t = (lo + hi) / 2;
      if (hi - lo < 1e-7) break;
    }
    return t;
  };
  return (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : sy(solve(p)));
}

export const ease = {
  drift: cubicBezier(0.22, 1, 0.36, 1), // TOK-004
  breath: cubicBezier(0.45, 0, 0.55, 1), // TOK-005
  scroll: 'none', // TOK-006
};

export const dur = {
  response: 0.35, // TOK-001
  quick: 0.8, // TOK-002
  reveal: 1.1, // TOK-003
  revealReduced: 0.6, // TOK-003 reduced
  settle: 0.35, // TOK-007
  stagger: 0.2, // TOK-008
  loopCue: 2.4, // TOK-009
  loopGlint: 4.0, // TOK-010
};

export interface Mode {
  reduced: boolean;
  /** "small screens" = small-frame composition (portrait), FE-011 */
  small: boolean;
}

export const dist = (m: Mode) => ({
  rise: m.reduced ? 0 : m.small ? 16 : 24, // TOK-011
  riseSubtle: m.reduced ? 0 : 16, // TOK-012
  scaleDrift: m.reduced ? 1 : m.small ? 1.03 : 1.05, // TOK-013
  shiftDriftVh: m.reduced || m.small ? 0 : -2, // TOK-014
  scaleGlintFocus: m.reduced ? 1 : 1.3, // TOK-015
});

/** Scroll ranges in vh (TOK-017 … TOK-021) */
export const range = (m: Mode) => ({
  lake: 40, // TOK-017
  transition: m.small ? 80 : 120, // TOK-018
  dusk: m.small ? 120 : 200, // TOK-019
  predawn: m.small ? 80 : 100, // TOK-020
  cueHide: 10, // TOK-021
});

export const threshold = {
  enter: 0.75, // TOK-022
  enterCta: 0.7, // TOK-023
  videoStart: 0.5, // TOK-024
  videoStop: 0.1, // TOK-025
};
