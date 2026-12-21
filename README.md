# Lucas Martinez — Portfolio

[![Deploy to GitHub Pages](https://github.com/lucasmarjua-ui/lucasmarjua-ui.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/lucasmarjua-ui/lucasmarjua-ui.github.io/actions/workflows/deploy.yml)
[![Live site](https://img.shields.io/badge/live-lucasmarjua--ui.github.io-8A2BE2)](https://lucasmarjua-ui.github.io/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

My personal portfolio: a pixel-art, single-page site that introduces me, shows my projects as a shelf of cloth-bound VHS tapes and hides a few secrets along the way.

**[▶ Visit the site](https://lucasmarjua-ui.github.io/)**

## Stack

| Area | Tools |
|---|---|
| UI | React 18, TypeScript |
| Styling | Tailwind CSS, self-hosted Silkscreen pixel font for headings and Atkinson Hyperlegible for running text |
| 3D | three.js: Byte, a voxel Jack Russell terrier who keeps you company, with no words. He stands on a block platform in the hero, then hops down and runs along the bottom of the screen as you scroll (turning at the edges and when you scroll back up), jumps up beside each section title while it is on screen, sits by the tape shelf, and stops to look at you and wag when you stop (`src/components/VoxelDog.tsx`, lazy loaded) |
| Projects | A curved 3D shelf of VHS tapes with minimalist book covers: one lit object per project in a dark room (a cinema ticket in a projector beam, a tennis ball and lead, an arcade joystick, a sunrise at sea, the terrier), painted with canvas 2D by `scripts/covers.html` and saved as WebP. The middle tape turns to show its cover; drag, use the arrows, the keyboard or the timeline to browse, and click the cover to grow a detail sheet out of it while the cover art bleeds in like ink (`src/sections/Archive.tsx`, `src/sections/archive-data.ts`, `src/assets/covers/`) |
| Pixel art | Hand-drawn sprites rendered as crisp SVG from text grids (`src/components/Pixel.tsx`) |
| Intro & motion | A once-per-session intro where my name types out while Byte runs in underneath, then the screen breaks into blocks (`src/components/Intro.tsx`); the hero name has a voxel extrusion that follows it |
| Build animations | Sections assemble as they come into view: frames draw, images resolve block by block and text types in, leaving a green pixel trail (`src/build.tsx`) |
| Data | Live GitHub contributions from [github-contributions-api](https://github.com/grubersjoe/github-contributions-api) |
| Build & deploy | Vite, GitHub Actions → GitHub Pages |

## Sections

1. **Intro & hero** — my name types out while Byte runs in (skippable with Esc), then the hero: name, role, a line on what I build, links, and Byte in 3D, who then keeps you company down the page.
2. **Projects** — a tape archive: [MasterCinema](https://apps.apple.com/app/mastercinema/id6829498680), my movie-trivia game on the App Store, [OneDay](https://github.com/lucasmarjua-ui/oneday), [RetroGames](https://github.com/lucasmarjua-ui/retrogames), [PawMatch](https://github.com/lucasmarjua-ui/pawmatch) and this site, each with a painted cover, its stack and links.
3. **About me** — a "Player 1" character sheet: class, base, inventory and special move.
4. **Skill tree** — six skill areas with the tools I use.
5. **A year in blocks** — my GitHub contributions as a block grid, with a box to compare your own year.
6. **Log** — what I've shipped, newest first.
7. **Contact** — email, LinkedIn and GitHub, plus a small terminal (`help` to start).

There are 7 secrets on the page; the counter in the footer tracks the ones you've found.

## Accessibility

- Semantic landmarks (`header`, `main`, `footer`) and a skip link.
- Visible keyboard focus rings; every interactive sprite is a real button with a label.
- Typed text keeps its full content for screen readers from the first frame.
- The intro, build animations, roaming sprites, 3D tilt and the voxel dog's animation are switched off when the OS asks for reduced motion (Byte is drawn still).
- The 3D canvas is decorative (`aria-hidden`) and the page works the same without WebGL.

## Project structure

```
src/
├── components/   # Intro, VoxelDog (3D), Tilt, pixel sprites, RoamingDog, SectionTitle, Toast
├── sections/     # One component per page section
├── assets/       # Project screenshots (WebP)
├── data.ts       # Projects, skills, log and links in one place
├── build.tsx     # Build animations: typing text, frames, pixel covers, builder dog
├── secrets.tsx   # Secrets context (persisted in localStorage)
├── App.tsx       # Page layout
└── main.tsx      # Entry point, font imports
```

## Getting started

```bash
npm install
npm run dev       # local dev server
npm run lint      # type-check
npm run build     # production build in dist/
npm run preview   # serve the production build
```

Every push to `main` is built and deployed to GitHub Pages automatically.

## License

[MIT](LICENSE)
