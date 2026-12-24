// CMP-017 analytics module — Umami events (BRF-011): reached_end (FE-032) and plan_click (FE-033).
// Sends nothing when Umami is not loaded; no personal data (FE-034).

type Umami = { track: (event: string, data?: Record<string, string>) => unknown };
declare global {
  interface Window {
    umami?: Umami;
  }
}

export function track(event: string, data?: Record<string, string>) {
  try {
    window.umami?.track(event, data);
  } catch {
    /* Umami missing or blocked: send nothing */
  }
}

/** FE-033: sent before the ANI-013 transition starts. location: 'end' (SCN-041) or 'header' (SCN-046) */
export function trackPlanClick(location: string | undefined) {
  if (location === 'end' || location === 'header') track('plan_click', { location });
}

/**
 * FE-032: once per page view, when the top of the end CTA (SCN-041) reaches the 70 % line of the
 * viewport (TOK-023) — also with reduced motion, since it does not depend on the motion module.
 */
export function watchReachedEnd(cta: Element | null) {
  if (!cta || !('IntersectionObserver' in window)) return;
  let sent = false;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!sent && e.isIntersecting) {
          sent = true;
          io.disconnect();
          if (window.umami) track('reached_end');
          else addEventListener('load', () => track('reached_end'), { once: true });
        }
      }
    },
    { rootMargin: '0px 0px -30% 0px', threshold: 0 },
  );
  io.observe(cta);
}
