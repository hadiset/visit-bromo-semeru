// CMP-018 / SCN-060: extent of each tone layer from the texts it serves, at their SCN
// composition position. Not motion: layout only, rerun on resize and once fonts are in.
//
// A layer is [data-scrim="<id>"]; its texts are [data-scrim-text~="<id>"]. The frame is the
// layer's nearest [data-scrim-frame] (the sticky backdrop, or the Madakaripura canyon).
// A text inside the frame (the glint label, Madakaripura) is measured where it is. A scene text
// scrolls over the frame; its frame position is its offset in its scene section minus the
// block's --settle (the scroll offset into the section at which its SCN position applies,
// SCN-061; set in CSS next to the block's top).

const px = (v: string, vh: number) => {
  const n = parseFloat(v);
  if (Number.isNaN(n)) return 0;
  return v.trim().endsWith('vh') ? (n * vh) / 100 : n;
};

function framePos(el: Element, frame: Element, vh: number) {
  const r = el.getBoundingClientRect();
  if (frame.contains(el)) {
    const f = frame.getBoundingClientRect();
    return { top: r.top - f.top, bottom: r.bottom - f.top };
  }
  const section = el.closest('[data-scene]');
  const block = el.closest<HTMLElement>('[data-settle]');
  if (!section || !block) return null;
  const s = section.getBoundingClientRect();
  const settle = px(getComputedStyle(block).getPropertyValue('--settle'), vh);
  return { top: r.top - s.top - settle, bottom: r.bottom - s.top - settle };
}

export function layoutScrims() {
  const vh = window.innerHeight; // the CSS vh unit at the initial containing block
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:-9999px;width:1px;height:100vh;visibility:hidden';
  document.body.appendChild(probe);
  const vhPx = probe.getBoundingClientRect().height || vh;
  probe.remove();

  document.querySelectorAll<HTMLElement>('[data-scrim]').forEach((layer) => {
    const id = layer.dataset.scrim!;
    const frame = layer.closest('[data-scrim-frame]');
    if (!frame) return;
    const H = frame.getBoundingClientRect().height;
    const texts = Array.from(document.querySelectorAll(`[data-scrim-text~="${id}"]`));
    const pos = texts.map((t) => framePos(t, frame, vhPx)).filter((p): p is { top: number; bottom: number } => !!p);
    if (!pos.length) return;
    const top = Math.min(...pos.map((p) => p.top));
    const bottom = Math.max(...pos.map((p) => p.bottom));
    const v = layer.dataset.scrimVariant;
    // SCN-060: 0 at least 10 % of the frame past the last text. The fade is also made long enough
    // that the farthest text sits within the first 60 % of it (≥ 0.55 of the core opacity), so a
    // text deep in the frame is served by the layer, not only the text near its edge.
    const reach = (d: number) => Math.ceil(Math.min(H, Math.max(d + 0.1 * H, d / 0.6)));
    if (v === 'top') layer.style.setProperty('--scrim-end', `${reach(bottom)}px`);
    else if (v === 'bottom') layer.style.setProperty('--scrim-end', `${reach(H - top)}px`);
    else {
      layer.style.setProperty('--band-start', `${Math.floor(top)}px`);
      layer.style.setProperty('--band-end', `${Math.ceil(bottom)}px`);
    }
  });
}

export function initScrims() {
  if (!document.querySelector('[data-scrim]')) return;
  let raf = 0;
  const run = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(layoutScrims);
  };
  layoutScrims();
  addEventListener('resize', run);
  addEventListener('load', run, { once: true });
  document.fonts?.ready.then(run);
}
