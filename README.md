# BALLON D'LOVE 2026

*The Golden Heart, The Broken Contracts, The Untold Stories.*

A premium digital awards presentation for the romantic careers of seven players over four seasons, September 2022 to December 2026. Every page is a vertical **1080 × 1920 (9:16) Instagram Story** that can be downloaded as PNG or JPG, one at a time or all together as a ZIP.

This is an **awards presentation platform, not a voting platform**. It shows nominees, statistics, award categories and officially approved results. All voting happens elsewhere.

---

## The seven sections

| # | Section | Pages |
|---|---------|-------|
| 01 | **Home**: Welcome to BALLON D'LOVE 2026 | Opening poster: trophy, tagline, welcome, date / time / location, live countdown |
| 02 | **About**: What Is BALLON D'LOVE? | Concept and history, the language of the game (glossary), the complete list of award categories |
| 03 | **Nominees**: Meet the Players | Squad line-up, plus one premium player card per player |
| 04 | **Statistics**: Four Seasons of Romance | League table, season-by-season comparison, one career stats card per player |
| 05 | **Team of the Year**: The Ultimate Seven | Seven golden markers on a pitch (GK, 2 DEF, CM, 2 W, CF) |
| 06 | **Awards**: The Golden Night | Ceremony programme, plus one winner page per award (21) with 1st / 2nd / 3rd |
| 07 | **Messages**: A Message from the Players | Editorial cover, plus one personal letter page per player |

Nothing is made up. Every statistic, winner, team selection, player fact and message starts as an elegant placeholder until the admin enters it.

## Using the site

* **Desktop:** pages appear centred like a digital magazine. Use the section menu, the ‹ › buttons or the arrow keys. **Download as Image** (PNG / JPG) sits beside every page. **Download ZIP** exports the current section or all pages.
* **Mobile:** a vertical, full-width feed of every page, each with its own **Save image** button. On phones this opens the share sheet, so you can tap *Save Image* to put it straight into Photos.
* **Present:** full-screen presentation mode. Use → / Space / click to go forward, ← to go back, H to hide the controls and Esc to exit.
* Exports are always the exact 1080 × 1920 final frame, whatever the screen size, rendered with animations finished.

## Admin dashboard: `#/admin`

Open `…/#/admin` (or the ⚙ button). From there you can:

* edit the event: title, tagline, welcome message, **date, time, time zone, location**, venue and dress code
* edit players: name, nickname, number, position, biography, achievements and nominations. You can also **upload photos**, which are compressed in the browser; click the photo to set its focal point, and use the zoom slider
* enter **statistics** per player × season, add your own custom statistics, and rename seasons
* pick the **Team of the Year** (seven positions)
* enter **award results** (1st / 2nd / 3rd and optional notes) and **reveal** each award when the time comes
* write the **messages to fans**
* **show or hide any individual page**
* **preview** everything (`#/preview`) before publishing, then **Publish**

### Ceremony mode

From the admin, open **Ceremony mode** (`#/ceremony/awards-overview`). It plays the pages full-screen using your draft, so it includes results that have not been revealed publicly yet. On every award page each click reveals **3rd place → 2nd place → the winner**.

### How saving and publishing work

There is no server and no login. The dashboard keeps your work in this browser (IndexedDB, autosaved).

1. **Publish** updates what the public viewer shows *in this browser*.
2. To publish for **everyone**, go to **Admin → Data → Download content.json for hosting**. Put the file in `public/content.json` and redeploy (see below). Visitors load it automatically.
3. Award results that are **not revealed** are stripped from `content.json`, so they cannot leak before the ceremony.
4. Use **Export backup** regularly. It saves everything, photos included, as one JSON file that **Import backup** restores on any device.

> Anyone who opens `#/admin` can only edit their *own* browser's copy. They cannot change the published site.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Stack: Vite, React 18 and TypeScript. Image export uses `html-to-image`, ZIP export uses `jszip`, and the fonts are self-hosted through `@fontsource` (Playfair Display, Cinzel, Oswald, Inter, Dancing Script, with Vietnamese subsets) so exported images keep their typography.

### Project layout

```
src/
  types.ts               content model (everything editable lives in one Content object)
  data/defaults.ts       default content: players, seasons, stat definitions, 21 awards, About copy
  store/store.tsx        draft / published state, IndexedDB autosave, content.json loading
  stories/               story registry: every 9:16 page, in order
  sections/<section>/    the seven sections (one folder each)
  components/            shared story building blocks (frame, header, photo, trophies…)
  viewer/                desktop viewer, mobile feed, presentation / ceremony mode, exporter
  admin/                 admin dashboard
  styles/                design tokens, story canvas system, site chrome
docs/BRIEF.md            the original design brief
scripts/shoot.mjs        screenshot helper for visual QA (dev only)
```

### Visual QA

With `npm run dev` running:

```bash
node scripts/shoot.mjs http://localhost:5173/ shots public all
```

This renders every page at its real size. Sources: `public` (published content), `admin` (draft), and `fixture` / `fixture-public` (dev-only **test data** that fills every field to check layouts; never shown on the real site).

## Deploying

The build is a static site (`dist/`) and works on any static host: GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any web server. All links are hash routes, so no server configuration is needed.

A GitHub Pages workflow is included in `.github/workflows/deploy.yml`. To use it, go to **Settings → Pages → Source: GitHub Actions**. Every push to `main` then builds and publishes the site.
