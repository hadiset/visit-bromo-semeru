// CMP-016: environment checks shared by the motion module.

export const reducedQuery = () => matchMedia('(prefers-reduced-motion: reduce)');
export const prefersReduced = () => reducedQuery().matches;
export const isPortrait = () => matchMedia('(orientation: portrait)').matches;

/** FE-017: Save-Data, or a 2G / 3G connection → no video at all */
export function saveData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return false;
  return !!c.saveData || /(^|-)2g$|^3g$/.test(c.effectiveType ?? '');
}

/** The CSS vh unit in px (same unit as the section lengths and overlaps), measured once per refresh */
let probe: HTMLDivElement | null = null;
let cached = 0;
export function vh(): number {
  if (cached) return cached;
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;top:0;left:-9999px;width:1px;height:100vh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
  }
  cached = probe.getBoundingClientRect().height / 100;
  return cached;
}
export const resetVh = () => {
  cached = 0;
};

export const absTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
