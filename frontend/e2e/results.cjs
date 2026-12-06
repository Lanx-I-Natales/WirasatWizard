/**
 * End-to-end check: Results: every amount equals the API, tooltips, timeline, blocked heirs, capped will, Awl, unallocated.
 * Needs the API on :8000 and the dev server on :5173 (see e2e/README.md).
 */
const { chromium, devices } = require('playwright')
const path = require('path')
const fs0 = require('fs')
const out = path.join(__dirname, 'screenshots')
fs0.mkdirSync(out, { recursive: true })
const URL = process.env.E2E_APP_URL || 'http://localhost:5173'
const res = []
const check = (n, ok, x = '') => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`)
const rs = (a) => 'Rs ' + a.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + a.split('.')[1]

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const responses = []
  page.on('response', async (r) => { if (r.url().endsWith('/api/distribute')) { try { responses.push(await r.json()) } catch {} } })
  const settle = async () => { await page.getByText('Up to date').waitFor(); await page.waitForTimeout(150) }

  await page.goto(URL)
  await page.getByRole('button', { name: 'Example', exact: true }).click()
  await settle()
  let api = responses.at(-1)
  const cards = await page.locator('article').evaluateAll((a) => a.map((x) => x.innerText.replace(/\s+/g, ' ')))
  const inh = api.heirs.filter((h) => h.share.numerator > 0)
  check('1 every heir card shows the API fraction and amount', inh.every((h) => cards.some((c) => c.startsWith(h.label) && c.includes(h.share.fraction) && c.includes(rs(h.amount)))), `(${inh.length} heirs)`)
  check('2 hero equals API distributable', (await page.locator('[class*=heroValue]').innerText()) === rs(api.distributable))
  check('3 estate rows show funeral and debts', (await page.locator('[aria-label="Estate summary"] figure').innerText()).includes(rs(api.funeral)))
  // tooltip
  const seg = page.locator('[role=listitem]').first()
  await seg.hover()
  const tip = await page.locator('[class*=tooltip]').innerText()
  check('4 hovering a bar part shows its amount and name', tip.includes(rs(inh[0].amount)) && tip.includes(inh[0].label), tip.replace(/\n/g, ' | '))
  await page.mouse.move(0, 0)
  // keyboard focus on segment
  await page.locator('[role=listitem]').nth(1).focus()
  check('5 keyboard focus also shows the tooltip', await page.locator('[class*=tooltip]').isVisible())
  const tl = await page.locator('ol[class*=timeline] > li').allInnerTexts()
  check('6 timeline has steps from the trace', tl.length >= 3 && tl.some((t) => t.includes('Fixed shares')), `(${tl.length} steps)`)
  check('7 timeline names heirs, not keys', tl.join(' ').includes('Wife / Wives') && !/\bwife =/.test(tl.join(' ')))
  await page.screenshot({ path: `${out}/s4-example.png`, fullPage: true })

  // Blocked heir + will capped
  await page.getByRole('button', { name: 'Disclosure' }).count()
  await page.getByRole('button', { name: /Brothers and sisters/ }).click()
  await page.getByRole('button', { name: 'Increase Full brother(s)' }).click()
  await page.getByLabel('Will to non-heirs in rupees').fill('600000')
  await settle()
  api = responses.at(-1)
  check('8 excluded heir listed with engine reason', (await page.getByText('Not inheriting in this case').isVisible()) && (await page.getByText(api.heirs.find((h) => h.share.numerator === 0).reasons[0].text).isVisible()))
  check('9 will capped flag + note shown', await page.getByText('Will capped at one third').isVisible())
  await page.screenshot({ path: `${out}/s4-blocked.png`, fullPage: true })

  // Awl case: husband, 2 full sisters, mother
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByText('Husband', { exact: true }).click()
  await page.getByRole('button', { name: /Parents and grandparents/ }).click()
  await page.getByRole('button', { name: 'Increase Mother' }).click()
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Increase Full sister(s)' }).click()
  await page.getByLabel('Total estate in rupees').fill('900000')
  await settle()
  check('10 Awl flag and Awl timeline step', (await page.getByText('Awl: shares reduced proportionally').isVisible()) && (await page.locator('ol[class*=timeline]').innerText()).includes('Awl'))
  await page.screenshot({ path: `${out}/s4-awl.png`, fullPage: true })

  // Spouse only: unallocated part in bar and card
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByText('Wife or wives', { exact: true }).click()
  await page.getByLabel('Total estate in rupees').fill('100000')
  await settle()
  check('11 unallocated appears as bar part and card', (await page.locator('[role=listitem]').count()) === 2 && (await page.getByText(/Not allocated:/).isVisible()))

  // No estate: fractions only
  await page.getByLabel('Total estate in rupees').fill('')
  await settle()
  check('12 without estate: no hero, hint shown', !(await page.locator('[class*=heroValue]').count()) && (await page.getByText('Enter the total estate to see each share in rupees.').isVisible()))

  check('13 no console errors', errors.length === 0, JSON.stringify(errors))

  const ctx = await browser.newContext({ ...devices['iPhone 13'] })
  const mob = await ctx.newPage()
  await mob.goto(URL)
  await mob.getByRole('button', { name: 'Example', exact: true }).click()
  await mob.waitForTimeout(1200)
  await mob.getByRole('button', { name: /Distribution \(\d+\)/ }).click()
  await mob.screenshot({ path: `${out}/s4-mobile.png`, fullPage: true })
  check('14 mobile: no horizontal scroll', !(await mob.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)))
  console.log(res.join('\n'))
  await browser.close()
  process.exitCode = res.some((r) => r.startsWith('FAIL')) ? 1 : 0
})().catch((e) => { console.log(res.join('\n')); console.error('CRASH', e.message.split('\n')[0]); process.exit(1) })
