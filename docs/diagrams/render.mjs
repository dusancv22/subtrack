// Renders docs/diagrams/architecture.html to light and dark PNGs.
// Run from the repo root after `npm install` (uses the @playwright/test dev dependency):
//   node docs/diagrams/render.mjs
// If Chromium is missing: npx playwright install chromium
import { chromium } from '@playwright/test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = pathToFileURL(path.join(here, 'architecture.html')).href
const outDir = path.join(here, '..', 'images')

const browser = await chromium.launch()
for (const scheme of ['light', 'dark']) {
  const page = await browser.newPage({
    viewport: { width: 800, height: 452 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
  })
  await page.goto(source)
  await page.waitForLoadState('load')
  const out = path.join(outDir, `architecture-${scheme}.png`)
  await page.screenshot({ path: out, fullPage: true })
  console.log('wrote', path.relative(process.cwd(), out))
  await page.close()
}
await browser.close()
