import { BUGUN, expect, giris, PIN, saatiSabitle, sunucuBekle, test, tohumla } from './yardimci'

test('koc-yayin: koç haftayı oluşturup yayınlar, öğrenci Bugün\'de bugünün bloklarını görür', async ({ page, context }) => {
  await tohumla(context)
  await saatiSabitle(page) // Çarşamba 10.00
  await giris(page, PIN.koc, '#/koc')
  await expect(page.getByRole('link', { name: 'Plan', exact: true })).toBeVisible()
  await sunucuBekle(page, 'Konular', (k) => k.length > 200 && k, 'Konular')

  await page.getByRole('link', { name: 'Plan', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Plan', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Haftayı oluştur' }).click()
  await expect(page.getByText(/blok taslak olarak eklendi/)).toBeVisible()
  const yayinla = page.getByRole('button', { name: /^Yayınla \(\d+\)$/ })
  await expect(yayinla).toBeEnabled()
  const sayi = Number((await yayinla.innerText()).match(/\d+/)![0])
  expect(sayi).toBeGreaterThan(0)
  await yayinla.click()
  await expect(page.getByText(`${sayi} blok yayınlandı`)).toBeVisible()

  const plan = await sunucuBekle(page, 'Plan', (p) => p.length >= sayi && p.every((b) => b.yayinlandi === true) && p, 'Plan yayınlandı')
  const bugunku = plan.filter((b) => b.tarih === BUGUN)
  expect(bugunku.length, 'bugüne blok üretilmiş olmalı').toBeGreaterThan(0)

  // Aynı bağlamda öğrenci girişi
  await page.getByRole('button', { name: 'Çıkış' }).click()
  await expect(page.locator('#pin')).toBeVisible()
  await page.goto('#/')
  await page.locator('#pin').fill(PIN.ogrenci)
  await page.getByRole('button', { name: 'Gir', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
  await expect(page.getByText(/Bugün için plan yok/)).toHaveCount(0)
  await expect(page.locator('ul.plan > li')).toHaveCount(bugunku.filter((b) => b.durum !== 'atlandi').length)
  await expect(page.locator('.plan-satir').first()).toBeVisible()
  await expect(page.locator('.plan-satir .saat').first()).toHaveText(/^\d\d\.\d\d$/)
  await expect(page.locator('.bolum small').first()).toContainText(`0 / ${bugunku.length} blok`)
})
