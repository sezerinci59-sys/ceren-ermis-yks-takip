import { expect, giris, PIN, sunucuBekle, test, tohumla } from './yardimci'
import type { Page } from '@playwright/test'

const OGRENCI = ['', 'konular', 'ekle', 'denemeler', 'sayac', 'videolar', 'ayarlar', 'tanisma']
const KOC = ['', 'plan', 'yanlislar', 'konular', 'oncelik', 'denemeler', 'notlar', 'kaynaklar', 'istekler', 'ayarlar']

// Harici (engellenmiş) video/resim istekleri gürültüdür
const gurultu = (m: string) => /ytimg|youtube|net::ERR|Failed to load resource/i.test(m)

async function gez(page: Page, yollar: string[], onek: string) {
  for (const y of yollar) {
    await page.evaluate((h) => { location.hash = h }, `#/${onek}${y}`)
    await page.waitForTimeout(350)
    await expect(page.locator('#root')).not.toBeEmpty()
  }
}

function konsolDinle(page: Page) {
  const konsol: string[] = []
  page.on('console', (m) => { if (m.type() === 'error' && !gurultu(m.text())) konsol.push(m.text()) })
  return konsol
}

test('konsol: bütün öğrenci rotalarında pageerror yok', async ({ page, context, hatalar }) => {
  const konsol = konsolDinle(page)
  await tohumla(context)
  await giris(page, PIN.ogrenci)
  await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
  await sunucuBekle(page, 'Konular', (k) => k.length > 200 && k, 'Konular')
  await gez(page, OGRENCI, '')
  // Konu detayı
  await page.evaluate(() => { location.hash = '#/konular' })
  await page.locator('.konu-satir').first().click()
  await expect(page).toHaveURL(/#\/konular\/.+/)
  await page.waitForTimeout(500)
  expect(hatalar, 'pageerror').toEqual([])
  expect(konsol, 'console.error').toEqual([])
})

test('konsol: bütün koç rotalarında pageerror yok', async ({ page, context, hatalar }) => {
  const konsol = konsolDinle(page)
  await tohumla(context)
  await giris(page, PIN.koc, '#/koc')
  await expect(page.getByRole('link', { name: 'Haftalık özet' })).toBeVisible()
  await sunucuBekle(page, 'Konular', (k) => k.length > 200 && k, 'Konular')
  await gez(page, KOC, 'koc/')
  expect(hatalar, 'pageerror').toEqual([])
  expect(konsol, 'console.error').toEqual([])
})
