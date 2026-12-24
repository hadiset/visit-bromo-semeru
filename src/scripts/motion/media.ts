// CMP-007 / CMP-016: staged media loading and video playback.
// FE-015 images near the viewport · FE-016 video sources and playback · FE-017 save data ·
// MAR-009 one video at a time · MAR-012 pause off-screen and in hidden tabs · ANI-003 (the
// scene 1 video waits for the first scroll, then follows TOK-024 / TOK-025 like every scene).
import { gsap } from 'gsap';
import { dur, ease, threshold } from './tokens';
import { isPortrait, prefersReduced, saveData } from './env';

/** Attach the data-* sources of every lazy <picture> inside root. */
function hydratePictures(root: Element) {
  root.querySelectorAll<HTMLPictureElement>('picture[data-lazy]').forEach((pic) => {
    pic.querySelectorAll<HTMLSourceElement>('source[data-srcset]').forEach((s) => {
      s.srcset = s.dataset.srcset!;
      s.removeAttribute('data-srcset');
    });
    const img = pic.querySelector<HTMLImageElement>('img[data-src]');
    if (img) {
      img.src = img.dataset.src!;
      img.removeAttribute('data-src');
    }
    pic.removeAttribute('data-lazy');
  });
}

/**
 * Runs cb once, at the first scroll position above 0 — at once when the page opens there already
 * (a restored position or #mist). Callbacks run in the order they were registered.
 */
function onFirstScroll(cb: () => void) {
  const check = () => {
    if (window.scrollY <= 0) return;
    removeEventListener('scroll', check);
    cb();
  };
  addEventListener('scroll', check, { passive: true });
  check();
}

/**
 * FE-015: nothing before the first scroll. From then on a scene's stills are requested when the
 * top of the scene is less than two viewport heights from the screen, so they are ready when
 * motion is prepared at one viewport (MAR-013). Call it before creating the VideoController: the
 * scene 2 stills are requested before the scene 1 video.
 */
export function lazyStills(scenes: Element[]) {
  onFirstScroll(() => {
    // the scenes already in range now, without waiting for the observer's first callback
    const near = (s: Element) => {
      const r = s.getBoundingClientRect();
      return r.top < 3 * window.innerHeight && r.bottom > 0;
    };
    scenes.filter(near).forEach(hydratePictures);
    observeStills(scenes.filter((s) => !near(s)));
  });
}

function observeStills(scenes: Element[]) {
  if (!('IntersectionObserver' in window)) {
    scenes.forEach(hydratePictures);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          hydratePictures(e.target);
          io.unobserve(e.target);
        }
      }
    },
    // "less than" two viewport heights: an edge that only touches the margin does not count
    { rootMargin: '0px 0px 199.9% 0px' },
  );
  scenes.forEach((s) => io.observe(s));
}

type Mode = 'visible' | 'first-scroll' | 'after-load';
interface Entry {
  video: HTMLVideoElement;
  scene: Element;
  mode: Mode;
  coverage: number;
  attached: boolean;
  playing: boolean;
  shown: boolean;
}

export class VideoController {
  private entries: Entry[] = [];
  private gates: Record<Mode, boolean> = { visible: true, 'first-scroll': false, 'after-load': false };
  private enabled: boolean;
  private nearIO?: IntersectionObserver;
  private visIO?: IntersectionObserver;

  constructor(scenes: Element[]) {
    this.enabled = !prefersReduced() && !saveData();
    for (const scene of scenes) {
      const video = scene.querySelector<HTMLVideoElement>('video[data-video]');
      if (!video) continue;
      const mode = (video.dataset.videoMode as Mode) || 'visible';
      const entry: Entry = { video, scene, mode, coverage: 0, attached: false, playing: false, shown: false };
      this.entries.push(entry);
      video.addEventListener('playing', () => this.onPlaying(entry));
      video.addEventListener('pause', () => (entry.playing = false));
    }
    if (!this.entries.length || !('IntersectionObserver' in window)) return;

    // FE-016: sources attached when the scene is less than one viewport height from the screen
    this.nearIO = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const entry = this.entries.find((x) => x.scene === e.target);
          if (entry && e.isIntersecting) this.attach(entry);
        }
      },
      { rootMargin: '100% 0px 100% 0px' },
    );
    // TOK-024 / TOK-025: share of the viewport the scene covers
    const steps = Array.from({ length: 101 }, (_, i) => i / 100);
    this.visIO = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const entry = this.entries.find((x) => x.scene === e.target);
          if (!entry) continue;
          const h = e.rootBounds?.height || window.innerHeight;
          entry.coverage = e.isIntersecting ? e.intersectionRect.height / h : 0;
        }
        this.evaluate();
      },
      { threshold: steps },
    );
    this.entries.forEach((e) => {
      this.nearIO!.observe(e.scene);
      this.visIO!.observe(e.scene);
    });

    // FE-019: on Madakaripura the video loads after the page has loaded
    const afterLoad = () => {
      this.gates['after-load'] = true;
      this.entries.filter((e) => e.mode === 'after-load').forEach((e) => this.attach(e));
      this.evaluate();
    };
    if (document.readyState === 'complete') afterLoad();
    else addEventListener('load', afterLoad, { once: true });

    // ANI-003 / FE-016: the scene 1 video is requested and played only once the scroll position
    // has been above 0 (a restored position or #mist counts); evaluate() then attaches it
    if (this.entries.some((e) => e.mode === 'first-scroll')) {
      // one frame later, so the scene 2 stills are requested first (FE-015)
      onFirstScroll(() =>
        requestAnimationFrame(() => {
          this.gates['first-scroll'] = true;
          this.evaluate();
        }),
      );
    }

    // MAR-012: pause everything while the tab is hidden, resume when it is back
    document.addEventListener('visibilitychange', () => this.evaluate());
  }

  /** FE-029 / FE-017: reduced motion or save data → no video, the still shows */
  setEnabled(on: boolean) {
    this.enabled = on && !saveData();
    if (!this.enabled) {
      for (const e of this.entries) {
        e.video.pause();
        gsap.killTweensOf(e.video);
        gsap.set(e.video, { opacity: 0 });
        e.shown = false;
      }
    }
    this.evaluate();
  }

  private attach(e: Entry) {
    if (e.attached || !this.enabled || !this.gates[e.mode]) return;
    const src = JSON.parse(e.video.dataset.video!);
    const v = isPortrait() ? src.small : src.large; // FE-016: large for landscape, small for portrait
    for (const [type, url] of [
      ['video/webm', v.webm],
      ['video/mp4', v.mp4],
    ]) {
      const s = document.createElement('source');
      s.type = type;
      s.src = url;
      e.video.appendChild(s);
    }
    e.attached = true; // loaded videos are never released (FE-016)
  }

  evaluate() {
    const tabVisible = document.visibilityState === 'visible';
    let winner: Entry | null = null;
    if (this.enabled && tabVisible) {
      for (const e of this.entries) {
        if (!e.attached && e.coverage > 0) this.attach(e);
        if (!e.attached) continue; // attached implies its gate is open
        const ok = e.playing ? e.coverage >= threshold.videoStop : e.coverage >= threshold.videoStart;
        if (ok && (!winner || e.coverage > winner.coverage)) winner = e; // MAR-009
      }
    }
    for (const e of this.entries) {
      if (e === winner) {
        if (e.video.paused) e.video.play().catch(() => {});
        e.playing = true;
      } else {
        if (!e.video.paused) e.video.pause(); // resumes later from the same position
        e.playing = false;
      }
    }
  }

  private onPlaying(e: Entry) {
    if (!this.enabled) {
      e.video.pause();
      return;
    }
    if (!e.shown) {
      e.shown = true;
      gsap.to(e.video, { opacity: 1, duration: dur.quick, ease: ease.drift, overwrite: true });
    }
  }
}
