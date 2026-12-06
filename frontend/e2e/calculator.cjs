/**
 * End-to-end check: Inputs and live calculation: debounce, validation, rule sets, MFLO rows, spouse remainder, errors, retry, mobile.
 * Needs the API on :8000 and the dev server on :5173 (see e2e/README.md).
 */
const { chromium, devices } = require('playwright')
const path = require('path')
const fs0 = require('fs')
const out = path.join(__dirname, 'screenshots')
fs0.mkdirSync(out, { recursive: true })
const URL = process.env.E2E_APP_URL || 'http://localhost:5173'
const results = []
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`) }

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  const requests = []
  page.on('request', (r) => r.url().endsWith('/api/distribute') && requests.push(r.postData()))
  const responses = []
  page.on('response', async (r) => { if (r.url().endsWith('/api/distribute')) { try { responses.push(await r.json()) } catch {} } })

  await page.goto(URL)
  await page.getByText('Your distribution will appear here').waitFor()
  check('1 idle state before any input', true)

  // --- Example
  await page.getByRole('button', { name: 'Example', exact: true }).click()
  await page.getByText('Up to date').waitFor()
  const api = responses.at(-1)
  const rows = await page.locator('section[aria-labelledby=who-title] article').evaluateAll((a) => a.map((x) => x.innerText.replace(/\s+/g, ' ')))
  const inheriting = api.heirs.filter((h) => h.share.numerator > 0)
  const allMatch = inheriting.every((h, i) => rows[i] && rows[i].includes(h.share.fraction) &&
    rows[i].includes(h.amount.replace(/\B(?=(\d{3})+(?!\d))/g, ',')))
  check('2 example: every fraction and amount on screen equals the API response', allMatch && rows.length === inheriting.length, `(${rows.length} rows)`)
  const distributable = await page.locator('[class*=heroValue]').innerText()
  check('3 summary shows API distributable', distributable.includes(api.distributable.replace(/\B(?=(\d{3})+(?!\d))/g, ',')), distributable.replace(/\n/g, ' '))
  await page.screenshot({ path: `${out}/s3-example.png`, fullPage: true })

  // Why details
  check('4 card shows the engine reason', await page.getByText(api.heirs.find((h) => h.share.numerator > 0).reasons[0].text).first().isVisible())

  // --- Debounce: type fast, expect few requests
  const before = requests.length
  const estate = page.getByLabel('Total estate in rupees')
  await estate.fill('')
  await estate.pressSequentially('2400000', { delay: 40 })
  await page.getByText('Up to date').waitFor()
  await page.waitForTimeout(500)
  const sent = requests.length - before
  check('5 typing 7 digits sends few requests (debounced)', sent <= 2, `(${sent} sent)`)
  const lastReq = JSON.parse(requests.at(-1))
  check('6 last request has the final estate', lastReq.estate === '2400000', lastReq.estate)
  await estate.blur()
  check('7 amount is tidied on blur', (await estate.inputValue()) === '2,400,000', await estate.inputValue())

  // --- Invalid amount
  await estate.fill('12abc')
  await page.getByText('Check the highlighted amount').waitFor()
  check('8 invalid amount: field error + results explain', await page.getByText('Enter an amount in rupees').isVisible())
  await estate.fill('2400000')
  await page.getByText('Up to date').waitFor()

  // --- Mode switch
  await page.getByLabel('Pure Hanafi fiqh').check()
  await page.getByText('Up to date').waitFor()
  check('9 Hanafi mode shows son\'s son input', await page.getByText("Son's son", { exact: false }).first().isVisible())
  check('10 mode label in results', (await page.locator('[class*=mode]').filter({ hasText: 'Pure Hanafi' }).count()) > 0)
  await page.getByLabel(/Pakistan law/).check()
  await page.getByText('Up to date').waitFor()

  // --- Predeceased (MFLO)
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByText('Your distribution will appear here').waitFor()
  await page.getByRole('button', { name: 'Increase Son(s)' }).click()
  await page.getByRole('button', { name: 'Add a child who died first' }).click()
  check('11 empty predeceased row is flagged', await page.getByText('Add at least one living child').isVisible())
  await page.getByLabel('Name (optional)').fill('Ahmed')
  await page.getByRole('button', { name: 'Increase Their living sons' }).click()
  await page.getByText('Up to date').waitFor()
  await page.waitForTimeout(400)
  const mfloRows = await page.locator('section[aria-labelledby=who-title] article').allInnerTexts()
  check('12 MFLO row "Son(s) of Ahmed" appears', mfloRows.some((t) => t.includes('Son(s) of Ahmed')))
  await page.screenshot({ path: `${out}/s3-mflo.png`, fullPage: true })

  // --- Spouse only
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByText('Husband', { exact: true }).click()
  await page.getByLabel('Total estate in rupees').fill('100000')
  await page.waitForTimeout(400)
  await page.getByText('Up to date').waitFor()
  check('13 spouse-only shows remainder option', await page.getByText('Give the remainder to the spouse').isVisible())
  check('14 unallocated row shown', await page.getByText(/^Not allocated: 1\/2/).first().isVisible())
  await page.getByText('Give the remainder to the spouse').click()
  await page.waitForTimeout(500)
  await page.getByText('Up to date').waitFor()
  check('15 ticking it removes unallocated row', !(await page.getByText(/^Not allocated: 1\/2/).first().isVisible()))

  // --- Engine error path (422 from API)
  await page.route('**/api/distribute', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: { type: 'input', message: 'Test message from API' } }) }))
  await page.getByLabel('Total estate in rupees').fill('100001')
  await page.getByText('Test message from API').waitFor()
  check('16 API input error is shown with its message', true)
  await page.unroute('**/api/distribute')
  await page.route('**/api/distribute', (r) => r.abort())
  await page.getByLabel('Total estate in rupees').fill('100002')
  await page.getByText("Can't reach the calculation engine").waitFor()
  check('17 network failure shows retry', await page.getByRole('button', { name: 'Try again' }).isVisible())
  await page.unroute('**/api/distribute')
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByText('Up to date').waitFor()
  check('18 retry recovers', true)

  // Checks 16 and 17 provoke a 422 and a network failure on purpose; the browser logs both.
  const unexpected = errors.filter((e) => !/status of 422|ERR_FAILED/.test(e))
  check('19 no unexpected console errors', unexpected.length === 0, JSON.stringify(unexpected))

  // --- Mobile
  const ctx = await browser.newContext({ ...devices['iPhone 13'] })
  const mob = await ctx.newPage()
  await mob.goto(URL)
  await mob.getByRole('button', { name: 'Example', exact: true }).click()
  await mob.waitForTimeout(1200)
  await mob.screenshot({ path: `${out}/s3-mobile-inputs.png`, fullPage: true })
  const toggle = mob.getByRole('button', { name: /Distribution \(\d+\)/ })
  check('20 mobile toggle shows heir count', await toggle.isVisible(), await toggle.innerText())
  await toggle.click()
  await mob.screenshot({ path: `${out}/s3-mobile-results.png`, fullPage: true })
  const overflow = await mob.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  check('21 no horizontal scroll on mobile', !overflow)

  console.log(results.join('\n'))
  await browser.close()
  process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0
})().catch((e) => { console.log(results.join('\n')); console.error('CRASH', e.message); process.exit(1) })
