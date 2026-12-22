# BALLON D'OR 2026

*The Golden Ball, The Broken Contracts, The Untold Stories.*

A premium digital awards presentation for the careers of seven players over four seasons, September 2022 to December 2026. Every page exists in **two versions**: a vertical **1080 × 1920 (9:16) Instagram Story** and a horizontal **1920 × 1080 (16:9) slide** for a slideshow or projector. Both can be downloaded as PNG or JPG, one at a time or all together as a ZIP.

This is an **awards presentation platform, not a voting platform**. It shows nominees, statistics, award categories and officially approved results. All voting happens elsewhere.

---

## The eight sections

| # | Section | Pages |
|---|---------|-------|
| 01 | **Home**: Welcome to BALLON D'OR 2026 | Opening poster: trophy, tagline, welcome, date / time / location, live countdown |
| 02 | **About**: What Is BALLON D'OR? | Concept and history, and the complete list of award categories |
| 03 | **Nominees**: Meet the Players | Squad line-up, plus one premium player card per player: photo, shirt number, position, nickname, bio and their career statistics (Total Goals, Transfers, Assists, Total Injury Days) |
| 04 | **Statistics**: Four Seasons of Futbol | One league table of the seven players: Total Goals, Situation (In / Out), Transfers, Assists, Total Injury Days. Values may be numbers or words ("No goal", "Too many") |
| 05 | **Team of the Year**: The Ultimate Seven | A goalkeeper plus six outfield players on a pitch, in the formation chosen in the admin (2-1-3 by default), with player photos and custom position labels |
| 06 | **Awards**: The Golden Night | Ceremony programme, then season by season: for Season 1, then 2, 3 and 4, the five main awards in this order: **Sócrates Award → Johan Cruyff Trophy → Golden Boot → Men's Ballon d'Or → Women's Ballon d'Or** (1st / 2nd / 3rd). After all four seasons come the special awards, which cover all four seasons combined (winner only). On screen each winner stays sealed in an envelope until it is clicked. Only awards switched on in the admin appear, and every count is computed from them (by default 5 main + 17 special = 22) |
| 07 | **Messages**: A Message from the Players | Editorial cover, plus one personal letter page per player |
| 08 | **Full Time**: Until Next Season | Roll of honour (main awards by season), special honours, and the closing page (headline, message, sign-off) |

Nothing is made up. Every statistic, winner, team selection, player fact and message starts as an elegant placeholder until the admin enters it.

## Using the site

* **Page format:** a **Portrait 9:16 / Landscape 16:9** switch (beside the page on desktop, in the top bar and the menu on mobile; key **O** on desktop) shows every page in either orientation. The choice is remembered on this device; portrait is the default. Downloads use the format on screen; landscape files end in `-landscape` (e.g. `ballon-dor-2026-06-…-landscape.png`).
* **Desktop:** pages appear centred like a digital magazine. Use the section menu, the ‹ › buttons or the arrow keys. **Download as Image** (PNG / JPG) sits beside every page. **Download ZIP** exports the current section or all pages, as 9:16, 16:9 or **Both**.
* **Mobile:** a vertical, full-width feed of every page, each with its own **Download as Image** button and a **JPG / PNG** choice (JPG by default: much smaller, the same 1080 × 1920). On phones this opens the share sheet, so you can tap *Save Image* to put it straight into Photos. If the phone took too long to render the image, a **Save to Photos / Share** button appears: one more tap opens the share sheet. The end of the feed has **Download all pages (ZIP)** in the chosen format.
* **Present:** full-screen presentation mode, **landscape 16:9 by default** (press **O** or the 16:9 / 9:16 button to switch; remembered). Use → / Space / click to go forward, ← to go back, H to hide the controls and Esc to exit. **Download as Image** (or D) saves the page on screen in the format on screen. Clicking a clickable element inside a page (e.g. a sealed envelope that reveals a winner) never changes the slide.
* Exports are always the exact final frame, 1080 × 1920 or 1920 × 1080, whatever the screen size, rendered with animations finished and every click-to-reveal shown in its final state.

## Admin dashboard: `#/admin`

Open `…/#/admin` (or the ⚙ button). From there you can:

* edit the event: title, tagline, welcome message, **date, time, time zone, location**, venue and dress code
* edit players: name, nickname, shirt number, position, biography and their career statistics. You can also **upload photos**, which are compressed in the browser; click the photo to set its focal point, and use the zoom slider
* enter **statistics** (one career value per player × stat; each stat accepts text, a number, or In / Out), rename or reorder stats, add your own custom statistics, and rename seasons
* pick the **Team of the Year**: choose a formation (presets such as 2-1-3, 3-2-1, 3-3, or a custom one; the keeper is not counted), a player for each position, and optionally your own label for each position. Players' uploaded photos appear on the pitch
* enter **award results**: 1st / 2nd / 3rd per season for the main awards, one winner for each special award, with optional notes, and **reveal** each result when the time comes
* **switch any award on or off** ("Included in the ceremony"). A switched-off award disappears from every page, programme, list and count, and its results are never published
* write the **closing page** (Full Time): headline, message and sign-off
* write the **messages to fans**
* **show or hide any individual page**
* **preview** everything (`#/preview`) before publishing, then **Publish**. Every preview in the dashboard has a small **P / L** switch to see the portrait or landscape version

### Ceremony mode

From the admin, open **Ceremony mode** (`#/ceremony/awards-overview`). It plays the pages full-screen using your draft, so it includes results that have not been revealed publicly yet. Hidden pages are skipped, as in every presentation. Each award page opens on a **sealed envelope** (step 0). On a main award's season page each click (or a tap on the seal) reveals **3rd place → 2nd place → the winner**; on a special award page one click reveals **the winner**, and **Download as Image** saves the announcement exactly as far as it has been revealed.

### Click-to-reveal

In the public viewer, the mobile feed and presentation mode, a revealed award page first shows a sealed envelope with a pulsing wax seal ("Tap the seal to reveal…"). Clicking or tapping it (or Enter / Space) breaks the seal, a gold *Official Result* card rises with a burst of light and confetti, and the podium follows: 3rd, then 2nd, then the winner after a short drumroll. Clicking the seal never changes the slide. Exports and thumbnails always show the final state; a result that has not been revealed stays a sealed poster everywhere.

### How saving and publishing work

There is no server and no login. The dashboard keeps your work in this browser (IndexedDB, autosaved from your first edit, and saved immediately when the tab is closed or hidden). Visiting the public site does not store a draft, so a newer `content.json` always reaches a device that has never edited.

1. **Publish** updates what the public viewer shows *in this browser*.
2. To publish for **everyone**, go to **Admin → Data → Download content.json for hosting**. Put the file in `public/content.json` and redeploy (see below). Visitors load it automatically.
3. Award results that are **not revealed** are stripped from `content.json`, so they cannot leak before the ceremony. The same goes for the letter behind a **hidden** message page, the results behind a hidden award page and every result of a **switched-off** award. Other hidden pages (for example a player profile) only disappear from the site: the shared data they show, such as player details, stays in `content.json` because visible pages use it too.
   Because the published copy is stripped, a device that has never edited starts its draft from it: keep using **Export backup** to move work between devices.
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
  data/defaults.ts       default content: players, seasons, stat definitions, 5 main + 17 special awards, About copy, closing copy
  store/store.tsx        draft / published state, IndexedDB autosave, content.json loading
  stories/               story registry: every page (9:16 and 16:9), in order
  sections/<section>/    the eight sections (one folder each)
  components/            shared story building blocks (frame, header, photo, trophies…)
  viewer/                desktop viewer, mobile feed, presentation / ceremony mode, exporter
  admin/                 admin dashboard
  styles/                design tokens, story canvas system, site chrome
docs/BRIEF.md            the original design brief
scripts/shoot.mjs        screenshot helper for visual QA (dev only)
```

### Two orientations: the API for sections

Every story renders both layouts. `StoryCtx` (`src/stories/types.ts`) carries:

* `orientation: 'portrait' | 'landscape'`: the canvas to lay out for. Helpers: `isLandscape(ctx)`, `pick(ctx, portraitValue, landscapeValue)`, `storySize(orientation)` / `STORY_SIZES` (`{ w, h }`).
* `interactive?: boolean`: true only on screen in the viewer, the mobile feed and the presentation / ceremony; false in exports, thumbnails, admin previews and the render route. Clickable story elements (click-to-reveal) must carry the class `story-interactive` or the attribute `data-interactive`: the viewer then ignores their clicks, touches and Enter / Space. With `interactive` false, render the final, static state.

`<StoryShell>` adds `story--portrait` or `story--landscape` (and `story--interactive`) to the root `.story`, and lays out the same gold frame, header, footer, grain and beams for each:

| | Portrait 1080 × 1920 | Landscape 1920 × 1080 |
|---|---|---|
| Header | y ≈ 92–162 | y ≈ 50–120, across the top |
| **Safe zone** (`.safe`) | x 90–990, y 250–1670 | x 100–1820, y 150–950 (1720 × 800) |
| Footer | y ≈ 1774–1834 | y ≈ 970–1030, across the bottom |

Landscape pages are real horizontal layouts (columns, photo beside text, rows of cards), never a portrait page letterboxed. Title tokens `--t-hero` / `--t-title` / `--t-sub` are a little smaller in landscape automatically.

### Visual QA

With `npm run dev` running:

```bash
node scripts/shoot.mjs http://localhost:5173/ shots public all
```

This renders every page (half size; `--full` for real size). Add `--landscape` for the 16:9 pages (1920 × 1080 viewport, files end in `-landscape.png`) or `--both` for both; `--interactive` renders as on screen (e.g. a sealed reveal) and `--step=N` a ceremony reveal step. The route behind it is `#/render/<id>/<source>/<still|anim>[/<step>][/landscape][/interactive]`; old URLs without an orientation render portrait. Sources: `public` (published content), `admin` (draft), and `fixture` / `fixture-public` (dev-only **test data** that fills every field to check layouts; never shown on the real site). `public` and `fixture-public` respect hidden pages: a hidden page renders as an empty frame (`data-missing`).

## Deploying

The build is a static site (`dist/`) and works on any static host: GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any web server. All links are hash routes, so no server configuration is needed.

**Live site: https://ballon-dlove-2026.pages.dev** (Cloudflare Pages, project `ballon-dlove-2026`).

To redeploy after a change, run `npm run deploy`. It builds the site, packs `dist/` into a single `_worker.js` (`scripts/cf-worker-gen.mjs`) and sends it to Cloudflare Pages in one API call (`scripts/deploy-cloudflare.sh`). It needs a Cloudflare API token with **Account → Cloudflare Pages → Edit**, set in `CLOUDFLARE_API_TOKEN`. In a Claude Code cloud session, the token can instead be saved as a network secret for `api.cloudflare.com`.

A GitHub Pages workflow is also included in `.github/workflows/deploy.yml`. To use it, go to **Settings → Pages → Source: GitHub Actions**. Every push to `main` then builds and publishes the site.
