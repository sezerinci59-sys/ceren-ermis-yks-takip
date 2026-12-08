import { expect, hizliYanlisDoldur, ogrenciGirisi, sunucuBekle, sunucuOku, test, tohumla, yanlisEkleAc } from './yardimci'

test('cevrimdisi: çevrimdışıyken kayıt bekler, bağlantı gelince sunucuya ulaşır', async ({ page, context }) => {
  await tohumla(context)
  await page.goto('')
  await ogrenciGirisi(page)
  await yanlisEkleAc(page)
  await expect(page.getByRole('heading', { name: 'Yanlış ekle' })).toBeVisible()
  // Tohumlama kuyruğu boşalsın ki "bekleyen" sayısı yalnız bizim kaydımız olsun
  await expect(page.locator('.senkron')).toHaveCount(0)

  await context.setOffline(true)
  await expect(page.locator('.senkron')).toContainText('çevrimdışı')
  await hizliYanlisDoldur(page, 5, 2, 0)
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Kaydedildi, 5 doğru 2 yanlış')).toBeVisible()
  await expect(page.locator('.senkron')).toContainText(/çevrimdışı, \d+ kayıt bekliyor/)
  await page.waitForTimeout(1500) // gönderim denenmiş olsa bile ulaşmamalı
  expect((await sunucuOku(page)).Calismalar?.length ?? 0).toBe(0)

  await context.setOffline(false)
  const satir = await sunucuBekle(page, 'Calismalar', (c) => c.find((x) => x.dogru === 5 && x.yanlis === 2), 'çevrimdışı kayıt sunucuya ulaştı')
  expect(satir.cozulen).toBe(7)
  await expect(page.locator('.senkron')).toHaveCount(0)
})
