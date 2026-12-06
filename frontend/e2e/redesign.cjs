/**
 * End-to-end check: Page design: live hero data, navigation, family map, accordions, reduced motion, offline API, mobile menu.
 * Needs the API on :8000 and the dev server on :5173 (see e2e/README.md).
 */
const { chromium, devices } = require('playwright')
const path = require('path')
const fs0 = require('fs')
const out = path.join(__dirname, 'screenshots')
fs0.mkdirSync(out, { recursive: true })
const URL = process.env.E2E_APP_URL || 'http://localhost:5173'
const API = process.env.E2E_API_URL || 'http://localhost:8000'
const res = []
const check = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`)

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const calls = []
  page.on('response', async (r) => { if (r.url().endsWith('/api/distribute')) { try { calls.push({ req: r.request().postDataJSON(), body: await r.json() }) } catch {} } })

  await page.goto(URL)
  await page.locator('figure[aria-labelledby=instrument-caption] li').first().waitFor()
  await page.waitForTimeout(1500)

  // 1. Hero ring = a real API answer for the sample family
  const sample = calls[0]
  const legend = await page.locator('figure[aria-labelledby=instrument-caption] li').allInnerTexts()
  const inh = sample.body.heirs.filter((h) => h.share.numerator > 0)
  check('1 hero legend lists exactly the API heirs and fractions', legend.length === inh.length && inh.every((h, i) => legend[i].includes(h.label) && legend[i].includes(h.share.fraction)), `(${legend.length})`)
  const caption = await page.locator('#instrument-caption').innerText()
  check('2 hero caption built from the API amounts', caption.includes('1,200,000') && caption.includes('50,000') && caption.includes('150,000'), caption)
  const direct = await (await fetch(`${API}/api/distribute`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sample.req) })).json()
  check('3 same request straight to the API gives the same shares', JSON.stringify(direct.heirs.map((h) => h.share.fraction)) === JSON.stringify(sample.body.heirs.map((h) => h.share.fraction)))
  const facts = await page.locator('dl').first().innerText()
  const meta = await (await fetch(`${API}/api/meta`)).json()
  check('4 hero counts come from /api/meta', facts.includes(String(meta.heir_types.length)) && facts.includes(String(meta.modes.length)))

  // 2. "Try the example family" fills the calculator
  await page.getByRole('button', { name: 'Try the example family' }).click()
  await page.getByText('Up to date').waitFor(); await page.waitForTimeout(900)
  check('5 hero button loads the sample into the form', (await page.getByLabel('Total estate in rupees').inputValue()) === '1,200,000')
  const panelTop = await page.locator('#calculator-panels').evaluate((e) => e.getBoundingClientRect().top)
  check('6 and scrolls the panels into view', panelTop >= 0 && panelTop < 200, `(top ${Math.round(panelTop)}px)`)
  check('7 nav marks Calculator as current', (await page.locator('nav[aria-label=Main] a[aria-current]').innerText()) === 'Calculator')

  // 3. Family map
  const api = calls.at(-1).body
  const nodes = await page.locator('section[aria-labelledby=map-title] li button').allInnerTexts()
  check('8 family map shows every heir the API returned', nodes.length === api.heirs.length, `(${nodes.length}/${api.heirs.length})`)
  check('9 map nodes show the API fraction', api.heirs.filter((h) => h.share.numerator > 0).every((h) => nodes.some((n) => n.includes(h.label) && n.includes(h.share.fraction))))
  await page.locator('section[aria-labelledby=map-title] button', { hasText: 'Mother' }).click()
  await page.waitForTimeout(250)
  check('10 selecting a relative highlights its card', (await page.locator('#heir-mother').getAttribute('data-flash')) !== null)
  await page.waitForTimeout(900)
  const inView = await page.locator('#heir-mother').evaluate((el) => {
    const r = el.getBoundingClientRect(), p = el.closest('[data-print=full] > div:last-child').getBoundingClientRect()
    return r.top >= p.top - 1 && r.bottom <= p.bottom + 1
  })
  check('11 and scrolls it into view inside the results panel', inView)

  // 4. Disclosure accessibility
  const sibling = page.getByRole('button', { name: 'Increase Full brother(s)' })
  check('12 closed group: its controls are hidden and inert', !(await sibling.isVisible()) && (await page.locator('[inert] >> text=Full brother(s)').count()) > 0)
  await page.getByRole('button', { name: /Brothers and sisters/ }).click()
  await page.waitForTimeout(450)
  check('13 opened group: controls visible and usable', await sibling.isVisible())
  await sibling.click(); await page.getByText('Up to date').waitFor(); await page.waitForTimeout(300)
  check('14 badge counts the added relative', await page.getByRole('button', { name: /Brothers and sisters.*1 added/ }).isVisible())

  // 5. Segmented control
  await page.getByText('Husband', { exact: true }).click()
  const k = await page.locator('[style*="--k"]').first().evaluate((e) => e.style.getPropertyValue('--k'))
  check('15 spouse switch indicator follows the choice', k === '1', `(--k=${k})`)

  // 6. Nav follows scroll
  await page.locator('#glossary').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('glossary').scrollIntoView()); await page.waitForTimeout(500)
  check('16 nav marks Glossary when scrolled there', (await page.locator('nav[aria-label=Main] a[aria-current]').innerText()) === 'Glossary')
  check('17 no console errors', errors.length === 0, errors.join(' | '))

  // 7. Reduced motion: content is shown without waiting for scroll
  const rm = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await rm.goto(URL); await rm.waitForTimeout(600)
  const op = await rm.locator('#glossary dl > div').last().evaluate((e) => getComputedStyle(e).opacity)
  check('18 reduced motion: off-screen content already visible', op === '1', `(opacity ${op})`)

  // 8. Keyboard: first Tab reaches the skip link
  await rm.keyboard.press('Tab')
  check('19 first Tab lands on "Skip to calculator"', (await rm.evaluate(() => document.activeElement.textContent)) === 'Skip to calculator')

  // 9. API offline: page still renders, hero explains
  const off = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await off.route((url) => url.pathname.startsWith('/api/'), (r) => r.abort())
  await off.goto(URL); await off.waitForTimeout(1500)
  check('20 offline: hero says to start the API, nav shows offline', (await off.getByText('Start the API to see a live example.').isVisible()) && (await off.getByText('Engine offline').first().isVisible()))
  check('21 offline: calculator shows the retry message', await off.getByText("Can't reach the calculation engine").isVisible())
  check('22 offline: example buttons are disabled', await off.getByRole('button', { name: 'Try the example family' }).isDisabled())

  // 10. Mobile menu
  const m = await browser.newPage({ ...devices['iPhone 13'] })
  await m.goto(URL); await m.waitForTimeout(800)
  await m.getByRole('button', { name: 'Open menu' }).click(); await m.waitForTimeout(400)
  check('23 mobile menu opens', await m.locator('#mobile-menu a', { hasText: 'Glossary' }).isVisible())
  await m.keyboard.press('Escape')
  // The sheet fades out; wait for it to finish rather than guessing a delay.
  const closed = await m.locator('#mobile-menu a', { hasText: 'Glossary' }).waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false)
  check('24 Escape closes it', closed)
  check('25 closed menu links are not focusable (inert)', (await m.locator('#mobile-menu[inert]').count()) === 1)

  console.log(res.join('\n'))
  await browser.close()
  process.exitCode = res.some((r) => r.startsWith('FAIL')) ? 1 : 0
})().catch((e) => { console.log(res.join('\n')); console.error(e); process.exit(1) })
