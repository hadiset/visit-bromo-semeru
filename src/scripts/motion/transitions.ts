// CMP-015 PageTransition logic (MAR-005, FE-005): ANI-010 (to Madakaripura) and ANI-013 (to
// Plan your visit). GSAP runs the exit on the origin page, then the browser navigates; the
// destination starts in the exit's end state (set before first paint) and runs its entry.
// Input is ignored while a transition runs; bfcache restores drop the layer (FE-006).
import { gsap } from 'gsap';
import { dur, ease } from './tokens';
import { prefersReduced } from './env';
import { trackPlanClick } from '../analytics';

let busy = false;
const html = document.documentElement;
const layer = () => document.querySelector<HTMLElement>('[data-page-transition]');

function block(e: Event) {
  if (busy) {
    e.preventDefault();
    e.stopPropagation();
  }
}

// MAR-005: input is ignored while a transition runs. Non-passive listeners exist only then,
// so normal scrolling never waits on them (MAR-007, FE-025).
const INPUT = ['keydown', 'wheel', 'touchmove'] as const;
function lock() {
  busy = true;
  INPUT.forEach((t) => addEventListener(t, block, { passive: false, capture: true }));
}
function unlock() {
  busy = false;
  INPUT.forEach((t) => removeEventListener(t, block, { capture: true }));
}

function onClick(e: MouseEvent) {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-transition]');
  if (busy) {
    // MAR-005: a second click during the transition does nothing
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (!a) return;
  const kind = a.dataset.transition as 'plan' | 'mist';
  if (kind === 'plan') trackPlanClick(a.dataset.planLocation); // FE-033: before ANI-013 starts

  // New tab / window: let the browser do its thing
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  e.preventDefault();
  lock();
  const href = a.href;
  try {
    sessionStorage.setItem('vbs-pt', kind);
  } catch {
    /* storage unavailable: the destination simply shows without its entry */
  }
  const reduced = prefersReduced();
  // MAR-014: ANI-013 switches directly; ANI-010 is a single 600 ms fade on the destination
  if (reduced) {
    location.href = href;
    return;
  }
  const el = layer();
  if (!el) {
    location.href = href;
    return;
  }
  el.dataset.kind = kind;
  gsap.killTweensOf(el);
  gsap.set(el, { visibility: 'visible', pointerEvents: 'auto' });
  gsap.fromTo(
    el,
    { opacity: 0 },
    {
      opacity: 1,
      // ANI-013: 800 ms in total, half out, half in · ANI-010: duration-reveal to close
      duration: kind === 'plan' ? dur.quick / 2 : dur.reveal,
      ease: ease.drift,
      onComplete: () => {
        location.href = href;
      },
    },
  );
}

function reset() {
  unlock();
  const el = layer();
  if (el) {
    gsap.killTweensOf(el);
    gsap.set(el, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
  }
  gsap.set(document.body, { clearProps: 'opacity' });
  html.removeAttribute('data-pt-enter');
}

/**
 * Wire up transitions on this page and run the entry animation if we arrived through one.
 * Resolves when the page is fully shown.
 */
export function initTransitions(onRestore?: () => void): Promise<void> {
  document.addEventListener('click', onClick, true);

  // FE-006: restored from the back/forward cache → no leftover layer, recalc ScrollTriggers
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      reset();
      onRestore?.();
    }
  });

  const enter = html.dataset.ptEnter;
  const el = layer();
  if (!enter || !el) return Promise.resolve();

  lock();
  return new Promise((resolve) => {
    const done = () => {
      reset();
      resolve();
    };
    if (enter === 'mist-reduced') {
      // ANI-010 reduced motion: one 600 ms opacity change, no mist layer
      gsap.fromTo(document.body, { opacity: 0 }, { opacity: 1, duration: dur.revealReduced, ease: ease.drift, onComplete: done });
      return;
    }
    gsap.set(el, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
    html.removeAttribute('data-pt-enter');
    gsap.to(el, {
      opacity: 0,
      duration: enter === 'plan' ? dur.quick / 2 : dur.reveal, // ANI-013 second half · ANI-010 reveal
      ease: ease.drift,
      onComplete: done,
    });
  });
}
