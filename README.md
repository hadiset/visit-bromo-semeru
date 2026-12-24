# Visit Bromo Semeru

**Every place has its moment.** A cinematic journey through Bromo Tengger Semeru, from first light above the clouds to the Milky Way over the caldera.

### [Open the live site →](https://hadiset.com/showcase/visit-brosem/)

[![Sunrise over a sea of clouds, with Bromo and Semeru](.github/cover.jpg)](https://hadiset.com/showcase/visit-brosem/)

Not every place reveals its beauty at the same hour. The site follows one day in the park, scene by scene, and leads to two quieter pages: the Madakaripura waterfall, and a plan for your own visit.

## How it is made

- **[Astro](https://astro.build) and [GSAP](https://gsap.com).** Three static pages with their own page transitions.
- **Full-screen pictures and short video loops,** in separate crops for phone and large screens.
- **Text you can always read.** The tone behind each text is measured per scene, so that it stays legible on the picture.
- **Respects your settings.** With reduced motion, the journey is told without the movement.

## Measured on the live site, December 2026

PageSpeed Insights on mobile, median of several runs:

| | Performance | Accessibility |
|---|---|---|
| Home | 100 | 100 |
| Plan your visit | 100 | 100 |
| Madakaripura | 93.5 | 100 |

## Run it

You need Node.js 22.23.4 or newer.

```sh
npm install
npm run dev       # http://localhost:4321/showcase/visit-brosem/
npm run build     # result in dist/
```

## Where things are

| Path | What |
|---|---|
| `src/content/` | Every sentence, one file per page |
| `src/components/` | Scenes, media layers, header, footer |
| `src/scripts/motion/` | Movement: tokens, page transitions, video, the home journey |
| `src/data/legibility.json` | Measured strength of the tone behind each text |
| `public/media/` | Pictures and videos, ready for the web |

Codes such as `FE-012` or `SCN-004` in the comments, and the word "handoff", point to the design documents of the project, which are not part of this repository.

## Licence

Code: [MIT](LICENSE). Pictures, videos and texts are not included in that licence: see [ASSETS.md](ASSETS.md).

## Credits

Designed and directed by [Hadi](https://hadiset.com), built with Claude Code. A personal portfolio piece, not an official tourism site.

More in this series: [Banyuwangi, from fire to sea](https://github.com/hadiset/banyuwangi-fire-to-sea) and [Archipelago of Dreams](https://github.com/hadiset/archipelago-of-dreams).
