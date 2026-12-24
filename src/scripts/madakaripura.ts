// Madakaripura entry: ANI-010 entry, SCN-055 / SCN-056 reveal, SCN-058 video (MAR-012, FE-019)
import { gsap } from 'gsap';
import { initTransitions } from './motion/transitions';
import { VideoController } from './motion/media';
import { dist, dur, ease } from './motion/tokens';
import { isPortrait, prefersReduced, reducedQuery } from './motion/env';
import { initScrims, layoutScrims } from './scrim';

initScrims(); // CMP-018: the bottom tone layer reaches 10 % of the frame above the title

const canyon = document.querySelector<HTMLElement>('.canyon')!;
const videos = new VideoController([canyon]);
reducedQuery().addEventListener('change', (e) => videos.setEnabled(!e.matches)); // FE-029

const text = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

initTransitions(() => {
  layoutScrims();
  videos.evaluate();
}).then(() => {
  // ANI-010: then SCN-055 and SCN-056 as in ANI-001, without waiting for a threshold
  const m = { reduced: prefersReduced(), small: isPortrait() };
  gsap.fromTo(
    text,
    { opacity: 0, y: dist(m).rise },
    {
      opacity: 1,
      y: 0,
      duration: m.reduced ? dur.revealReduced : dur.reveal,
      ease: ease.drift,
      stagger: dur.stagger,
      clearProps: 'transform',
    },
  );
});

(window as Window & { __vbsMotion?: boolean }).__vbsMotion = true;
