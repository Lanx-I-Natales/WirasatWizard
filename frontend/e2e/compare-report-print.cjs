/**
 * End-to-end check: Comparison, report download and print layout.
 * Needs the API on :8000 and the dev server on :5173 (see e2e/README.md).
 */
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')
const fs0 = require('fs')
const out = path.join(__dirname, 'screenshots')
fs0.mkdirSync(out, { recursive: true })
const URL = process.env.E2E_APP_URL || 'http://localhost:5173'
const API = process.env.E2E_API_URL || 'http://localhost:8000'
const res = []
const check = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`)
const rs = (a) => 'Rs ' + a.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + a.split('.')[1]
const paisa = (a) => BigInt(a.replace('.', ''))

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/422/.test(m.text()) && errors.push(m.text()))
  const responses = []
  page.on('response', async (r) => { if (r.url().endsWith('/api/distribute')) { try { responses.push({ req: r.request().postDataJSON(), body: await r.json() }) } catch {} } })
  const settle = async () => { await page.getByText('Up to date').waitFor(); await page.waitForTimeout(200) }
  const rows = () => page.locator('section[aria-labelledby=compare-title] tbody tr').evaluateAll((t) => t.map((r) => r.innerText.replace(/\s+/g, ' ')))

  await page.goto(URL)
  await page.getByRole('button', { name: 'Example', exact: true }).click()
  await settle()
  const first = responses.at(-1).body

  // 1. Save to compare: identical case
  await page.getByRole('button', { name: 'Save to compare' }).click()
  check('1 comparison appears with the "change something" hint', await page.getByText('Change any input, or the rules, to see what moves.').isVisible())
  let r = await rows()
  check('2 every row says No change on an identical case', r.length > 0 && r.every((x) => x.includes('No change')), `(${r.length} rows)`)
  check('3 save button now reads "Save as new baseline"', await page.getByRole('button', { name: 'Save as new baseline' }).isVisible())

  // 2. Change the estate: each delta equals new API amount minus saved API amount
  const est = page.getByLabel('Total estate in rupees')
  const old = await est.inputValue()
  await est.fill(String(Number(old.replace(/,/g, '')) + 1000000))
  await settle()
  const second = responses.at(-1).body
  r = await rows()
  const okDelta = second.heirs.filter((h) => h.share.numerator > 0).every((h) => {
    const b = first.heirs.find((x) => x.key === h.key)
    const d = paisa(h.amount) - paisa(b.amount)
    const txt = (d > 0n ? '+ ' : '− ') + rs((d < 0n ? -d : d).toString().replace(/(\d\d)$/, '.$1'))
    return r.some((row) => row.startsWith(h.label) && row.includes(txt))
  })
  check('4 every change equals (new API amount − saved API amount)', okDelta)
  check('5 hint gone once inputs differ', !(await page.getByText('Change any input, or the rules').isVisible()))
  await page.locator('section[aria-labelledby=compare-title]').screenshot({ path: `${out}/s5-compare-estate.png` })

  // 3. Compare with the other rules
  await page.getByRole('button', { name: /Compare with Pure Hanafi/ }).click()
  await page.getByText('compared with', { exact: false }).getByText('Pure Hanafi fiqh').first().waitFor()
  const other = responses.at(-1)
  check('6 other-rules request is the same case with mode=hanafi', other.req.mode === 'hanafi' && other.req.estate === responses.at(-2).req.estate)
  r = await rows()
  check('7 other-rules column shows the API fractions', other.body.heirs.filter((h) => h.share.numerator > 0).every((h) => r.some((row) => row.startsWith(h.label) && row.includes(h.share.fraction))))
  await page.screenshot({ path: `${out}/s5-compare-mode.png`, fullPage: true })
  await page.getByRole('button', { name: 'Stop comparing' }).click()
  check('8 Stop comparing removes the table', (await page.locator('section[aria-labelledby=compare-title]').count()) === 0)

  // 4. Download report
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download report' }).click()])
  const text = fs.readFileSync(await dl.path(), 'utf8')
  fs.writeFileSync(`${out}/s5-report.txt`, text)
  const meta = await (await fetch(`${API}/api/meta`)).json()
  check('9 file name is wirasatwizard-report-YYYY-MM-DD.txt', /^wirasatwizard-report-\d{4}-\d{2}-\d{2}\.txt$/.test(dl.suggestedFilename()), dl.suggestedFilename())
  check('10 report contains the engine report verbatim', text.includes(second.report.trim()))
  check('11 report contains the scholar disclaimer', text.includes(meta.disclaimer.slice(0, 60)))
  check('12 report lists case details', text.includes('CASE DETAILS') && text.includes('SURVIVING FAMILY'))

  // 5. Error path: predeceased child, then compare with Pure Hanafi (engine refuses)
  await page.getByRole('button', { name: 'Add a child who died first' }).click()
  await page.getByRole('button', { name: 'Increase Their living sons' }).click()
  await settle()
  await page.getByRole('button', { name: /Compare with Pure Hanafi/ }).click()
  const alert = page.getByRole('alert').filter({ hasText: 'Pure Hanafi fiqh:' })
  await alert.waitFor()
  check('13 engine refusal shown as a clear message, result kept', (await alert.innerText()).includes('Predeceased children only inherit') && (await page.getByText('Who receives what').isVisible()))

  // 6. Print layout
  await page.getByRole('button', { name: 'Save to compare' }).click()
  await page.emulateMedia({ media: 'print' })
  check('14 print hides header, inputs and buttons', !(await page.locator('header[data-print=hide]').first().isVisible()) && !(await page.getByLabel('Total estate in rupees').isVisible()) && !(await page.getByRole('button', { name: 'Download report' }).isVisible()))
  check('15 print shows the case summary and the disclaimer', (await page.getByText('WirasatWizard · Inheritance distribution').isVisible()) && (await page.getByText(meta.disclaimer.slice(0, 40), { exact: false }).first().isVisible()))
  check('16 print shows the full result (timeline visible)', await page.locator('ol[class*=timeline]').isVisible())
  await page.screenshot({ path: `${out}/s5-print.png`, fullPage: true })
  await page.pdf({ path: `${out}/s5-print.pdf`, format: 'A4' })
  await page.emulateMedia({ media: 'screen' })
  check('17 case summary hidden on screen', !(await page.getByText('WirasatWizard · Inheritance distribution').isVisible()))
  check('18 no console errors (422 excluded, it is the tested refusal)', errors.length === 0, errors.join(' | '))

  // 7. Mobile: comparison does not cause page-level horizontal scroll
  const m = await browser.newPage({ ...devices['iPhone 13'] })
  await m.goto(URL)
  await m.getByRole('button', { name: 'Example', exact: true }).click()
  await m.locator('[aria-label=Show] button').nth(1).click()
  await m.getByText('Up to date').waitFor()
  await m.getByRole('button', { name: /Compare with Pure Hanafi/ }).click()
  await m.locator('section[aria-labelledby=compare-title]').waitFor()
  check('19 mobile: no horizontal page scroll with comparison', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await m.screenshot({ path: `${out}/s5-mobile.png`, fullPage: true })

  console.log(res.join('\n'))
  await browser.close()
  process.exitCode = res.some((r) => r.startsWith('FAIL')) ? 1 : 0
})().catch((e) => { console.log(res.join('\n')); console.error(e); process.exit(1) })
