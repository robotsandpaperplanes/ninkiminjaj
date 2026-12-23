import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.STORYBOOK_VISUAL_URL || 'http://127.0.0.1:6006/';
const directory = process.env.STORYBOOK_VISUAL_DIR || 'output/playwright/storybook-visual';
const update = process.argv.includes('--update');
const cases = [
  { id: 'layout-admin-page-layout--cloud-parent', width: 1440, height: 900, selector: 'h1' },
  { id: 'layout-admin-page-layout--narrow', width: 390, height: 844, selector: 'h1' },
  { id: 'navigation-app-header--standard-server', width: 1440, height: 900, selector: 'header' },
  { id: 'navigation-app-header--mobile', width: 390, height: 844, selector: 'header' },
  { id: 'navigation-app-header--tablet', width: 768, height: 900, selector: 'header' },
  { id: 'navigation-app-header--long-corporate-logo', width: 320, height: 720, selector: 'header' },
  { id: 'data-display-data-table--lab', width: 768, height: 900, selector: 'table' },
  { id: 'audit-audit-event-details--lab-operation', width: 390, height: 844, selector: 'dl' },
];

await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL });
const failures = [];
try {
  const page = await browser.newPage({ deviceScaleFactor: 1, reducedMotion: 'reduce' });
  for (const { id, width, height, selector } of cases) {
    await page.setViewportSize({ width, height });
    const target = new URL('iframe.html', url);
    target.search = new URLSearchParams({ id, viewMode: 'story' }).toString();
    await page.goto(target.href);
    await page.locator('#storybook-root').locator(selector).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#storybook-root img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    const actual = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    const baseline = join(directory, id + '.png');
    if (update) {
      await writeFile(baseline, actual);
    } else {
      const expected = await readFile(baseline).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
      if (!expected?.equals(actual)) {
        const path = join(directory, id + '.actual.png');
        await writeFile(path, actual);
        failures.push(id + (expected ? ' changed. Actual screenshot at ' : ' has no baseline. Actual screenshot at ') + path);
        continue;
      }
    }
    console.log((update ? 'Recorded ' : 'Matched ') + id);
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
