import { expect, ogrenciGirisi, sekme, sunucuBekle, test, tohumla } from './yardimci'

test('deneme: TYT deneme ekle, net D - Y/4, liste ve grafik görünür', async ({ page, context }) => {
  await tohumla(context)
  await page.goto('')
  await ogrenciGirisi(page)
  await sekme(page, 'Denemeler')
  await expect(page.getByText('Henüz deneme girmedin.')).toBeVisible()

  await page.getByRole('button', { name: 'Deneme ekle' }).click()
  const panel = page.getByRole('dialog')
  await expect(panel).toBeVisible()
  await panel.getByPlaceholder('Örneğin Bilgi Sarmal').fill('Bilgi Sarmal')
  await panel.getByLabel('Türkçe doğru').fill('30')
  await panel.getByLabel('Türkçe yanlış').fill('8')
  await panel.getByLabel('Matematik doğru').fill('20')
  await panel.getByLabel('Matematik yanlış').fill('4')
  // Boş otomatik: soru - D - Y
  await expect(panel.getByLabel('Türkçe boş')).toHaveValue('2')
  await expect(panel.getByLabel('Matematik boş')).toHaveValue('16')
  // 30 - 8/4 = 28; 20 - 4/4 = 19; toplam 47
  await expect(panel.locator('.dn-toplam-sayi')).toHaveText('47')
  await panel.getByRole('button', { name: 'Kaydet', exact: true }).click()

  await expect(page.getByText('Kaydedildi: 47 net')).toBeVisible()
  // Kayıttan sonra deneme özeti paneli açılır; kapat
  const ozet = page.getByRole('dialog', { name: 'TYT denemesi' })
  await expect(ozet).toBeVisible()
  await expect(ozet.locator('.dn-ayrinti-toplam .el')).toHaveText('47')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const satir = page.locator('.dn-satir').first()
  await expect(satir).toContainText('Bilgi Sarmal')
  await expect(satir.locator('.dn-net')).toHaveText('47')
  await expect(satir).toContainText('Türkçe 28')
  await expect(satir).toContainText('Matematik 19')
  await expect(page.locator('.dn-grafik-alan svg.recharts-surface')).toBeVisible()
  await expect(page.locator('.dn-grafik-alan circle.recharts-dot').first()).toBeVisible() // tek deneme: çizgi yok, nokta var

  const d = await sunucuBekle(page, 'Denemeler', (x) => x.length > 0 && x[0], 'Deneme satırı')
  expect(d).toMatchObject({ tur: 'TYT', yayin: 'Bilgi Sarmal', toplam_net: 47 })
  const dersler = d.dersler as { ders: string; dogru: number; yanlis: number; bos: number }[]
  expect(dersler.find((x) => x.ders === 'Türkçe')).toMatchObject({ dogru: 30, yanlis: 8, bos: 2 })
})
