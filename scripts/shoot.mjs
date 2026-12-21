// Screenshot stories for visual QA.
// Usage: node scripts/shoot.mjs <baseUrl> <outDir> <source> <storyId...>
//   baseUrl  e.g. http://localhost:5174/   (a running `npx vite --port 5174`)
//   source   public | admin | fixture | fixture-public
//   storyId  story ids, or "all" for every story
// Writes <outDir>/<source>-<storyId>.png at 540×960 (half size) and prints
// console errors. Use --full for 1080×1920 and --anim to capture mid-animation.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const [base, out, source, ...ids0] = args.filter((a) => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const scale = flags.has('--full') ? 1 : 0.5;
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
let ids = ids0;
if (ids0[0] === 'all') {
  await page.goto(`${base}#/render/home/${source}`);
  await page.waitForSelector('#render-root');
  ids = await page.evaluate(async () => (await import('/src/stories/registry.tsx')).buildStories((await import('/src/data/fixture.ts')).fixtureContent()).map((s) => s.id));
}
for (const id of ids) {
  await page.goto(`${base}#/render/${id}/${source}/${flags.has('--anim') ? 'anim' : 'still'}`);
  await page.waitForSelector('#render-root');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(flags.has('--anim') ? 400 : 150);
  const file = `${out}/${source}-${id}.png`;
  await page.locator('#render-root').screenshot({ path: file });
  console.log('shot', file);
}
if (errors.length) console.log('CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n'));
await browser.close();
