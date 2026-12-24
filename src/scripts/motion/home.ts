// CMP-016 motion module — Home page. The only place Home motion is defined.
// GSAP + ScrollTrigger (FE-002, MAR-019). ScrollTrigger only reads scroll progress; backdrops are
// pinned by CSS sticky (FE-010). gsap.matchMedia re-runs everything when reduced motion or the
// orientation changes while the page is open (FE-029, FE-011).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { dist, dur, ease, range, threshold, type Mode } from './tokens';
import { absTop, resetVh, vh } from './env';
import { VideoController, lazyStills } from './media';
import { initTransitions } from './transitions';
import legibility from '../../data/legibility.json';
import { initScrims, layoutScrims } from '../scrim';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // FE-010
ScrollTrigger.addEventListener('refreshInit', resetVh);

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

const scenes = $$('[data-scene]');
const sceneEl = (n: number) => scenes[n - 1];
const layer = (n: number) => $(`[data-scene-layer="${n}"]`);
const mediaOf = (n: number) => $(`[data-backdrop-media="${n}"]`);
const drift = (n: number) => $(`[data-drift="${n}"]`);
const header = $('[data-site-header]');
const headerMid = () => header.getBoundingClientRect().height / 2;
/** Top of scene n+1: the boundary between scene n and n+1 */
const boundary = (n: number) => absTop(sceneEl(n + 1));

// ANI-014: header colour per scene
const LIGHT = '#F2EFE9';
const DARK = '#1E1C1A';
const SCENE_TONE = { 1: DARK, 2: DARK, 3: DARK, 4: LIGHT, 5: LIGHT, 6: LIGHT } as Record<number, string>;

// MAR-002 / MAR-011: "appear once" elements remember that they have run, across re-inits
const revealed = new WeakSet<Element>();

lazyStills(scenes.slice(1)); // scene 1 stills are in the HTML (FE-014); before the videos (FE-015)
const videos = new VideoController(scenes);

function reveal(els: Element[], m: Mode, delay = 0, stagger = dur.stagger) {
  const d = dist(m);
  const els2 = els.filter((e) => !revealed.has(e));
  els2.forEach((e) => revealed.add(e));
  if (!els2.length) return;
  gsap.fromTo(
    els2,
    { opacity: 0, y: d.rise },
    {
      opacity: 1,
      y: 0,
      delay,
      duration: m.reduced ? dur.revealReduced : dur.reveal,
      ease: ease.drift,
      stagger,
      clearProps: 'transform',
    },
  );
}

/** MAR-011: an element already scrolled past is placed straight in its end state */
const passed = (el: Element) => el.getBoundingClientRect().bottom < 0;
const settle = (els: Element[]) => {
  els.forEach((e) => revealed.add(e));
  gsap.set(els, { opacity: 1, clearProps: 'transform' });
};

function build(m: Mode) {
  const d = dist(m);
  const r = range(m);
  const scrub = { scrub: true, invalidateOnRefresh: true } as const;

  // Restore everything that has already appeared (re-init after a preference change)
  const done = $$('[data-reveal], [data-cta-reveal]').filter((e) => revealed.has(e));
  if (done.length) gsap.set(done, { opacity: 1, clearProps: 'transform' });

  // ---------------------------------------------------------------- MAR-001 scroll-based
  // ANI-002 backdrop drift (scenes 1–5); not with reduced motion (MAR-014)
  if (!m.reduced) {
    for (let n = 1; n <= 5; n++) {
      gsap.fromTo(
        drift(n),
        { scale: 1, y: 0 },
        {
          scale: d.scaleDrift,
          y: () => (d.shiftDriftVh * vh()),
          ease: ease.scroll,
          scrollTrigger: { trigger: sceneEl(n), start: 'top top', end: 'bottom bottom', ...scrub },
        },
      );
    }
  }

  // ANI-015 light shift at the 1–2, 2–3, 3–4 boundaries (+ ANI-016 cloud-to-mist on 1–2)
  for (const n of [1, 2, 3]) {
    const h = () => (r.transition / 2) * vh();
    const tl = gsap.timeline({
      defaults: { ease: ease.scroll },
      scrollTrigger: { start: () => boundary(n) - h(), end: () => boundary(n) + h(), ...scrub },
    });
    tl.fromTo(mediaOf(n), { opacity: 1 }, { opacity: 0, duration: 1 }, 0);
    tl.fromTo(layer(n + 1), { opacity: 0 }, { opacity: 1, duration: 1 }, 0);
    if (n === 1) {
      const fog = $('[data-fog]');
      tl.fromTo(fog, { opacity: 0 }, { opacity: 0.6, duration: 0.5 }, 0);
      tl.to(fog, { opacity: 0, duration: 0.5 }, 0.5);
    }
  }

  // ANI-007 Ranu Kumbolo → Ranu Pane: range-lake from 105 to 145 vh into scene 2
  gsap.fromTo(
    $('[data-layer="pane"]'),
    { opacity: 0 },
    {
      opacity: 1,
      ease: ease.scroll,
      scrollTrigger: {
        start: () => absTop(sceneEl(2)) + 105 * vh(),
        end: () => absTop(sceneEl(2)) + (105 + r.lake) * vh(),
        ...scrub,
      },
    },
  );

  // ANI-017 dusk skipped: range-dusk centred on the 4–5 boundary
  {
    const h = () => (r.dusk / 2) * vh();
    const tl = gsap.timeline({
      defaults: { ease: ease.scroll },
      scrollTrigger: { start: () => boundary(4) - h(), end: () => boundary(4) + h(), ...scrub },
    });
    tl.fromTo('[data-dusk-glow]', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0);
    tl.fromTo('[data-dusk-night]', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.35); // 70 %: all #0E1730
    tl.fromTo(layer(5), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.7);
  }

  // ANI-018 night to pre-dawn: range-predawn centred on the 5–6 boundary
  {
    const h = () => (r.predawn / 2) * vh();
    gsap.fromTo(
      layer(6),
      { opacity: 0 },
      {
        opacity: 1,
        ease: ease.scroll,
        scrollTrigger: { start: () => boundary(5) - h(), end: () => boundary(5) + h(), ...scrub },
      },
    );
  }

  // ---------------------------------------------------------------- MAR-002 appear once
  // ANI-005 site title, then subtitle: page ready + delay-settle. The title
  // keeps opacity 1 from the first paint and only rises (its start offset is set in CSS
  // before paint); the subtitle fades and rises, stagger-text later. Reduced motion: title
  // still, subtitle opacity only.
  const intro = $('[data-reveal-block="intro"]');
  const title = $$('[data-rise]', intro);
  const sub = $$('[data-reveal]', intro);
  if (revealed.has(title[0]) || passed(intro)) {
    settle(sub);
    title.forEach((t) => revealed.add(t));
    gsap.set(title, { y: 0 });
  } else {
    title.forEach((t) => revealed.add(t));
    if (m.reduced) gsap.set(title, { y: 0 });
    else
      gsap.fromTo(title, { y: d.rise }, { y: 0, delay: dur.settle, duration: dur.reveal, ease: ease.drift });
    reveal(sub, m, dur.settle + dur.stagger);
  }

  // ANI-001 scene text: block top reaches threshold-enter (75 %)
  let s6TitleStart = -1;
  for (const block of $$('[data-reveal-block]:not([data-reveal-block="intro"])')) {
    // SCN-062: the place-and-time label appears together with the title it belongs to
    const labels = $$('[data-reveal="label"]', block);
    const titles = $$('[data-reveal="title"]', block);
    const bodies = $$('[data-reveal="body"]', block);
    const isEnd = !!block.querySelector('[data-cta-reveal]');
    ScrollTrigger.create({
      trigger: block,
      start: `top ${threshold.enter * 100}%`,
      once: true,
      onEnter: () => {
        if (passed(block)) return settle([...labels, ...titles, ...bodies]);
        if (isEnd && !titles.every((t) => revealed.has(t))) s6TitleStart = performance.now();
        reveal(labels, m, 0, 0);
        reveal(titles, m);
        reveal(bodies, m, dur.stagger);
      },
    });
  }

  // ANI-011 end CTA: top reaches threshold-enter-cta (70 %), not earlier than delay-settle after SCN-040
  const ctaWrap = $('[data-cta-reveal]');
  ScrollTrigger.create({
    trigger: ctaWrap,
    start: `top ${threshold.enterCta * 100}%`,
    once: true,
    onEnter: () => {
      if (revealed.has(ctaWrap)) return;
      if (passed(ctaWrap)) return settle([ctaWrap]);
      const since = s6TitleStart < 0 ? 0 : (performance.now() - s6TitleStart) / 1000;
      const wait = s6TitleStart < 0 ? dur.settle : Math.max(0, dur.settle - since);
      revealed.add(ctaWrap);
      gsap.fromTo(
        ctaWrap,
        { opacity: 0, y: d.riseSubtle },
        { opacity: 1, y: 0, delay: wait, duration: m.reduced ? dur.revealReduced : dur.reveal, ease: ease.drift },
      );
    },
  });

  // ---------------------------------------------------------------- MAR-003 loops
  // ANI-006 scroll cue: 0.4 → 1 → 0.4 every loop-cue; gone after range-cue-hide
  const cue = $('[data-cue]');
  const cueLoop = $('[data-cue-loop]');
  const loop = m.reduced
    ? null
    : gsap.fromTo(cueLoop, { opacity: 0.4 }, { opacity: 1, duration: dur.loopCue / 2, ease: ease.breath, yoyo: true, repeat: -1 });
  if (m.reduced) gsap.set(cueLoop, { opacity: 1 });
  ScrollTrigger.create({
    start: () => r.cueHide * vh(),
    end: 'max',
    onToggle: (self) => {
      const hide = self.isActive;
      if (hide) loop?.pause();
      else loop?.resume();
      if (m.reduced) gsap.set(cue, { opacity: hide ? 0 : 1 });
      else gsap.to(cue, { opacity: hide ? 0 : 1, duration: dur.quick, ease: ease.drift, overwrite: true });
    },
  });

  // ANI-008 glint pulse: while scene 2 is in view and before ANI-007 starts
  const pulse = $('[data-glint-pulse]');
  if (m.reduced) {
    gsap.set(pulse, { opacity: 0.35 });
  } else {
    const glintLoop = gsap.fromTo(
      pulse,
      { opacity: 0.15 },
      { opacity: 0.45, duration: dur.loopGlint / 2, ease: ease.breath, yoyo: true, repeat: -1, paused: true },
    );
    ScrollTrigger.create({
      trigger: sceneEl(2),
      start: 'top bottom',
      end: () => absTop(sceneEl(2)) + 105 * vh(),
      onToggle: (self) => (self.isActive ? glintLoop.resume() : glintLoop.pause()),
    });
  }

  // ---------------------------------------------------------------- MAR-006 state change
  // ANI-014 header colour, switched where the midpoint of each transition passes the header's
  // centre line. CMP-018: the header band changes tone (and core opacity) with the text, and the
  // SCN-060 text shadow follows the tone (swapped, not animated: MAR-016).
  type HeaderState = keyof typeof legibility.header;
  const stateAt = (y: number): HeaderState => {
    let n = 1;
    for (let k = 1; k <= 5; k++) if (y >= boundary(k) - headerMid()) n = k + 1;
    return `s${n}` as HeaderState;
  };
  const toneOf = (st: HeaderState) => SCENE_TONE[+st.charAt(1)];
  const night = $('[data-header-scrim="light"]');
  const mist = $('[data-header-scrim="dark"]');
  let current = '';
  const applyTone = (instant: boolean) => {
    const st = stateAt(window.scrollY);
    if (st === current) return;
    current = st;
    const t = toneOf(st);
    const a = legibility.header[st][m.small ? 'small' : 'large'];
    const vars = (el: Element, o: number) =>
      instant
        ? gsap.set(el, { opacity: o })
        : gsap.to(el, { opacity: o, duration: dur.quick, ease: ease.drift, overwrite: true });
    vars(night, t === LIGHT ? a : 0);
    vars(mist, t === DARK ? a : 0);
    header.classList.toggle('shadow-light', t === LIGHT);
    header.classList.toggle('shadow-dark', t === DARK);
    if (instant) gsap.set(header, { color: t });
    else gsap.to(header, { color: t, duration: dur.quick, ease: ease.drift, overwrite: true });
  };
  applyTone(true);
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => applyTone(false), onRefresh: () => applyTone(true) });

  // Videos follow the current preference
  videos.setEnabled(!m.reduced);

  return () => {
    current = '';
  };
}

const mm = gsap.matchMedia();
mm.add(
  // "any" always matches, so the build also runs when neither of the other two does
  { any: 'all', reduced: '(prefers-reduced-motion: reduce)', portrait: '(orientation: portrait)' },
  (ctx) => {
    const { reduced, portrait } = ctx.conditions as { reduced: boolean; portrait: boolean };
    return build({ reduced, small: portrait });
  },
);

// Transitions (ANI-010, ANI-013) and bfcache restore (FE-006)
initTransitions(() => {
  layoutScrims();
  ScrollTrigger.refresh();
  videos.evaluate();
});

// FE-006: arriving at #mist puts keyboard focus on the glint (SCN-015)
function focusGlintIfMist() {
  if (location.hash === '#mist') $('[data-glint]').focus({ preventScroll: true });
}
if (document.readyState === 'complete') focusGlintIfMist();
else addEventListener('load', focusGlintIfMist, { once: true });
addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

// CMP-018: tone layer extents from the scene texts at their SCN positions
initScrims();
ScrollTrigger.addEventListener('refresh', layoutScrims);

(window as Window & { __vbsMotion?: boolean }).__vbsMotion = true;
