// Screenshot stories for visual QA.
// Usage: node scripts/shoot.mjs <baseUrl> <outDir> <source> <storyId...> [flags]
//   baseUrl  e.g. http://localhost:5174/   (a running `npx vite --port 5174`)
//   source   public | admin | fixture | fixture-public
//   storyId  story ids, or "all" for every story
// Writes <outDir>/<source>-<storyId>.png (portrait) and prints console errors.
// Flags:
//   --landscape    16:9 pages: 1920×1080 viewport, files end in -landscape.png
//   --both         portrait AND landscape for every id
//   --full         real size (1080×1920 / 1920×1080) instead of half size
//   --anim         capture mid-animation instead of the still final frame
//   --interactive  render as on screen (ctx.interactive = true), e.g. a sealed reveal
//   --step=N       ceremony reveal step N (stories with revealSteps)
// Route used: #/render/<id>/<source>/<still|anim>[/<step>][/landscape][/interactive]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const stepArg = args.find((a) => a.startsWith('--step='));
const step = stepArg ? Number(stepArg.slice(7)) : undefined;
const [base, out, source, ...ids0] = args.filter((a) => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const orientations = flags.has('--both') ? ['portrait', 'landscape'] : flags.has('--landscape') ? ['landscape'] : ['portrait'];
const browser = await chromium.launch();
const scale = flags.has('--full') ? 1 : 0.5;
const errors = [];
for (const orientation of orientations) {
  const land = orientation === 'landscape';
  const page = await browser.newPage({ viewport: land ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  let ids = ids0;
  if (ids0[0] === 'all') {
    await page.goto(`${base}#/render/home/${source}`);
    await page.waitForSelector('#render-root');
    ids = await page.evaluate(async () => (await import('/src/stories/registry.tsx')).buildStories((await import('/src/data/fixture.ts')).fixtureContent()).map((s) => s.id));
  }
  const tail = [step !== undefined ? String(step) : '', land ? 'landscape' : '', flags.has('--interactive') ? 'interactive' : ''].filter(Boolean).map((p) => `/${p}`).join('');
  for (const id of ids) {
    await page.goto(`${base}#/render/${id}/${source}/${flags.has('--anim') ? 'anim' : 'still'}${tail}`);
    await page.waitForSelector('#render-root');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(flags.has('--anim') ? 400 : 150);
    const file = `${out}/${source}-${id}${step !== undefined ? `-step${step}` : ''}${flags.has('--interactive') ? '-interactive' : ''}${land ? '-landscape' : ''}.png`;
    await page.locator('#render-root').screenshot({ path: file });
    console.log('shot', file);
  }
  await page.close();
}
if (errors.length) console.log('CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n'));
await browser.close();
