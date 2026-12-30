const { chromium } = require('playwright')
const { readFile } = require('node:fs/promises')
const assert = require('node:assert/strict')
const { test } = require('node:test')

const origin = 'https://siapunggah.test/'
const html = 'dist/index.html'

async function download(page, selector) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(selector).click()
  ])
  return readFile(await file.path())
}

async function checkWidth(page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  assert(width <= page.viewportSize().width, 'Horizontal overflow at ' + width)
}

async function testTools(page) {
  await page.goto(origin)
  await page.evaluate(() => document.fonts.ready)
  await checkWidth(page)
  await page.keyboard.press('Tab')
  assert(await page.locator('.brand').evaluate(el => document.activeElement === el))
  await page.click('#help')
  await page.keyboard.press('Escape')
  assert(await page.locator('#help').evaluate(el => document.activeElement === el))

  // Exercise the actual downloadable HTML, including its embedded licenses.
  await page.click('#source')
  const offline = await download(page, '#html')
  assert(offline.includes('MIT License') && offline.includes('SIL OPEN FONT LICENSE'))
  await page.route(origin + 'offline', route => route.fulfill({body: offline, contentType: 'text/html'}))
  await page.goto(origin + 'offline')
  await page.waitForSelector('#pick')
  await page.evaluate(() => document.fonts.ready)
  const sample = {name: 'foto.png', mimeType: 'image/png', buffer: await page.screenshot({fullPage:true})}
  const upload = files => page.locator('#picker').setInputFiles(files)
  const output = () => download(page, '#result a')

  await upload(sample)
  await page.fill('#limit', '40')
  await page.click('#process')
  const jpg = await output()
  assert(jpg.length <= 40000)
  assert.equal(jpg.readUInt16BE(), 0xffd8)
  await checkWidth(page)

  await page.click('nav button:nth-child(2)')
  await upload(sample)
  await page.selectOption('#ratio', {label:'3 × 4'})
  await page.locator('#zoom').press('ArrowRight')
  await page.click('#process')
  const cropped = await output()
  const ratio = await page.evaluate(async data => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]))
    return bitmap.width / bitmap.height
  }, [...cropped])
  assert(Math.abs(ratio - 0.75) < 0.005)
  await checkWidth(page)

  await page.click('nav button:nth-child(3)')
  await upload([sample, {name:'dua.jpg', mimeType:'image/jpeg', buffer:cropped}])
  await page.click('[aria-label="Turunkan halaman 1"]')
  assert.equal(await page.locator('.item strong').first().innerText(), 'dua.jpg')
  await page.click('#process')
  const pdf = await output()
  const data = pdf.toString('latin1')
  assert(data.startsWith('%PDF-1.4') && data.includes('/Count 2'))
  const xref = Number(data.match(/startxref\s+(\d+)/)[1])
  assert.equal(data.slice(xref, xref+4), 'xref')
  const rows = data.slice(xref).split('\n')
  const objects = Number(rows[1].split(' ')[1])
  for (let id = 1; id < objects; id++) {
    const offset = Number(rows[id+2].slice(0,10))
    assert(data.startsWith(id+' 0 obj', offset))
  }
  await checkWidth(page)

  await page.click('nav button:nth-child(4)')
  const inputs = page.locator('.rule input[type=file]')
  await inputs.first().setInputFiles({name:'contoh.jpg', mimeType:'image/jpeg', buffer:jpg})
  await inputs.last().setInputFiles({name:'contoh.pdf', mimeType:'application/pdf', buffer:pdf})
  assert.equal(await page.innerText('#total'), '2 dari 2 berkas sesuai')
  await checkWidth(page)
  await page.click('#share')
  const url = new URL(await page.inputValue('dialog input'))
  assert.equal(url.origin, new URL(origin).origin)
  const requirements = JSON.parse(decodeURIComponent(url.hash.slice('#cek='.length)))
  assert.deepEqual(requirements, [['Pasfoto','JPG',500],['Dokumen','PDF',2000]])
  await page.goto(url.href)
  await page.reload()
  await page.waitForSelector('#more')
  assert.equal(await page.innerText('#total'), '0 dari 2 berkas sesuai')
}

for (const width of [1366, 390, 320]) {
  test('Offline export and document tools at '+width+'px', async t => {
    const browser = await chromium.launch({channel:'chrome'})
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport:{width, height:width > 700 ? 860 : 844},
      isMobile:width < 700,
      hasTouch:width < 700
    })
    page.setDefaultTimeout(8000)
    const errors = []
    const unexpected = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const url = route.request().url().split('#')[0]
      if (url === origin) return route.fulfill({path:html, contentType:'text/html'})
      unexpected.push(url)
      return route.abort()
    })
    await testTools(page)
    assert.deepEqual(errors, [])
    assert.deepEqual(unexpected, [])
  })
}
