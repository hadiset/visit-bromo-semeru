// Site-wide constants. 
export const SITE_ORIGIN = 'https://hadiset.com';
export const BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

/** Build a URL inside the site, e.g. url('plan-your-visit/') */
export const url = (path = '') => `${BASE}${path.replace(/^\//, '')}`;
export const media = (file: string) => url(`media/${file}`);

// FE-004: Umami Cloud. Only active on the production domain via data-domains.
export const UMAMI = {
  src: 'https://cloud.umami.is/script.js',
  websiteId: import.meta.env.PUBLIC_UMAMI_WEBSITE_ID ?? '',
  domains: 'hadiset.com',
};

// ART-006 / AST-002 base colours, used as stand-ins when an asset is missing (ART-013)
export const BASE_COLOR = {
  scene1: '#CFE0EA', // dawn sky (SCN-007): scene 1 opens on the dawn still
  scene2: '#D9DFE2',
  scene3: '#8DB04A',
  scene4: '#8E837A',
  scene5: '#0E1730',
  scene6: '#2A2F5A',
  plan: '#F4F1EA',
  madakaripura: '#3F5E2A',
} as const;
