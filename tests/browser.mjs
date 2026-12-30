import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { preview } from 'vite'
import { chromium } from 'playwright-core'

const dist = await readdir('dist', { recursive: true })
assert.ok(!dist.some((file) => /references|\.mp4$|\.webp$|inspect-|\.jpg$/.test(file)))
for (const file of dist.filter((file) => file.endsWith('.js'))) {
  const js = await readFile('dist/' + file, 'utf8')
  assert.ok(!js.includes('sarree-calage.json'))
}
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
let browser
const errors = []
async function page(options = {}) {
  const p = await browser.newPage({
    locale: 'fr-FR',
    viewport: { width: 1366, height: 768 },
    ...options,
  })
  p.setDefaultTimeout(15500)
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  p.on('request', (req) => assert.ok(req.url().startsWith(base) || req.url().startsWith('data:')))
  return p
}
const btn = (p, name) => p.getByRole('button', { name, exact: true })
async function ready(p) {
  await p.locator('footer').waitFor()
  await p.evaluate(() => document.fonts.ready)
}
async function bounds(p) {
  const clipped = await p
    .locator(
      'header button:visible, .pin:visible, .tools button:visible, .caption:visible, footer button:visible',
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => {
          const b = n.getBoundingClientRect()
          return b.left < -0.1 || b.right > innerWidth + 0.1 || b.top < 0 || b.bottom > innerHeight + 0.1
        })
        .map((n) => n.outerHTML.slice(0, 120)),
    )
  assert.deepEqual(clipped, [])
}
async function perf(p) {
  // Drive the real keyboard handler each frame. Rendering is idle without input.
  return p.evaluate(async () => {
    const canvas = document.querySelector('canvas'),
      gl = canvas.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'Unknown'
    let draws = 0
    const draw = gl.drawElements.bind(gl)
    gl.drawElements = (...args) => {
      draws++
      draw(...args)
    }
    const times = []
    for (let i = 0; i < 70; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      canvas.dispatchEvent(
        new KeyboardEvent('keydown', { key: i % 16 < 8 ? 'ArrowRight' : 'ArrowLeft' }),
      )
      // Include a GPU readback to count completed frames, not just queued commands.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      times.push(performance.now())
    }
    gl.drawElements = draw
    if (draws < 64) throw new Error('Insufficient rendered frames')
    return {
      gpu,
      width: canvas.width,
      height: canvas.height,
      draws,
      fps: (64000 / (times.at(-1) - times[5])).toFixed(1),
    }
  })
}
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  const p = await page()
  const t = Date.now()
  await p.goto(base + '/?debug')
  await btn(p, 'Passer l’introduction').waitFor()
  await btn(p, 'Passer l’introduction').click()
  await ready(p)
  console.log('Intro skipped, first controls (ms)', Date.now() - t)
  assert.ok(p.url().includes('/fr'))
  assert.equal(await p.locator('details').count(), 0)
  await bounds(p)
  await btn(p, 'EN').click()
  assert.equal(await p.locator('html').getAttribute('lang'), 'en')
  await btn(p, 'Settings').click()
  await btn(p, 'Animations').click()
  await p.keyboard.press('Escape')
  const count = await p.locator('.pin:visible').count()
  assert.ok(count >= 4)
  const before = await p.locator('.pin').first().getAttribute('style')
  await btn(p, 'Zoom in').click()
  await p.waitForFunction(
    (value) => document.querySelector('.pin').getAttribute('style') !== value,
    before,
  )
  await btn(p, 'Zoom out').click()
  await btn(p, 'Recenter').click()
  await btn(p, 'Points of interest').click()
  await p.locator('.markers:not(.visible)').waitFor({ state: 'attached' })
  await btn(p, 'Points of interest').click()
  await p.locator('[data-id="0"]').click()
  await p.locator('.notice').waitFor()
  assert.equal(new URL(p.url()).hash, '#01')
  await btn(p, 'Next area').click()
  await p.waitForURL(/#02$/)
  await btn(p, 'FR').click()
  await p.waitForURL(/fr#02$/)
  assert.match(await p.locator('h1').innerText(), /Atelier/)
  await p.goBack()
  await p.waitForURL(/en#01$/)
  await btn(p, 'Overview').click()
  await btn(p, 'Circuit map').click()
  await p.waitForURL(/#map$/)
  await btn(p, 'Overview').click()
  await btn(p, 'Projects').click()
  assert.ok((await p.locator('dialog li').count()) >= 10)
  await p.keyboard.press('Escape')
  await btn(p, 'Menu').click()
  await p.locator('.zone-list button').nth(4).click()
  await p.waitForURL(/#05$/)
  await p.keyboard.press('Escape')
  await p.waitForURL(/\/en$/)
  await btn(p, 'Site guide').click()
  assert.equal(await p.locator('.zone-list article').count(), 8)
  await btn(p, 'Close').click()
  await p.reload()
  await ready(p)
  assert.equal(await p.locator('.skip').count(), 0)
  await p.mouse.move(655, 510)
  await p.mouse.down()
  await p.mouse.move(780, 480, { steps: 5 })
  await p.mouse.up()
  await p.mouse.wheel(0, -120)
  await btn(p, 'Recenter').click()
  console.log('Desktop / auto', await perf(p))
  await btn(p, 'Settings').click()
  for (const name of ['High', 'Medium', 'Low']) {
    await btn(p, name).click()
    await p.locator('button[aria-pressed=true]').filter({ hasText: name }).waitFor()
  }
  await btn(p, 'Close').click()
  await ready(p)
  console.log('Desktop / low', await perf(p))
  await p.close()

  const phone = await page({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  await phone.goto(base + '/fr')
  await ready(phone)
  assert.equal(await phone.locator('.skip').count(), 0)
  await bounds(phone)
  await btn(phone, 'Menu').tap()
  await phone.locator('.zone-list button').nth(2).tap()
  await phone.waitForURL(/#03$/)
  await bounds(phone)
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [768, 1024],
    [1024, 680],
    [1920, 1080],
  ]) {
    await phone.setViewportSize({ width, height })
    await phone.waitForTimeout(120)
    await bounds(phone)
  }
  await phone.setViewportSize({ width: 390, height: 844 })
  await btn(phone, 'Vue générale').tap()
  console.log('Touch emulation / auto', await perf(phone))
  await phone.close()
  const cinematic = await page()
  await cinematic.goto(base + '/fr')
  await cinematic.locator('main[data-stage=intro]').waitFor()
  await cinematic.locator('main[data-stage=idle]').waitFor()
  await cinematic.locator('[data-id="0"]').click()
  await cinematic.locator('main[data-stage=moving]').waitFor()
  await btn(cinematic, 'Zone suivante').click()
  await cinematic.locator('main[data-stage=idle]').waitFor()
  assert.match(await cinematic.locator('h1').innerText(), /Atelier/)
  await cinematic.close()
  const classic = await page({ reducedMotion: 'reduce' })
  await classic.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name.startsWith('webgl') ? null : get.call(this, name, ...args)
    }
  })
  await classic.goto(base + '/en')
  await classic.locator('.fallback').waitFor()
  assert.equal(await classic.locator('.fallback article').count(), 8)
  await btn(classic, 'Contact').click()
  await classic.getByRole('dialog').waitFor()
  await classic.close()
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}
