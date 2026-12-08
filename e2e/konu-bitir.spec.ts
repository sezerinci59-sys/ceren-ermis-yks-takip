import { expect, ogrenciGirisi, sekme, sunucuBekle, test, tohumla } from './yardimci'

test('konu-bitir: sola sürükle, BİTTİ damgası, durum bitti + sonraki_tekrar; Geri al', async ({ page, context }) => {
  await tohumla(context)
  await page.goto('')
  await ogrenciGirisi(page)
  await sekme(page, 'Konular')
  await expect(page.getByRole('heading', { name: 'Konular', level: 1 })).toBeVisible()

  const satir = page.locator('.konu-satir').first()
  await expect(satir).toBeVisible()
  const ad = (await satir.locator('.konu-ad-metin').innerText()).trim()
  await expect(satir.locator('.damga')).toHaveCount(0)

  await satir.scrollIntoViewIfNeeded()
  const kutu = (await satir.boundingBox())!
  const y = kutu.y + kutu.height / 2
  const x0 = kutu.x + kutu.width - 40
  await page.mouse.move(x0, y)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) await page.mouse.move(x0 - i * 14, y, { steps: 2 })
  await page.mouse.up()

  await expect(satir.locator('.damga')).toHaveText('BİTTİ')
  await expect(satir.locator('.konu-durum')).toHaveText('bitti')
  await expect(page.getByText(new RegExp(`${ad.replace(/[()]/g, '\\$&')} bitti\\. İlk tekrar \\d\\d\\.\\d\\d\\.\\d{4}`))).toBeVisible()

  const bitti = await sunucuBekle(page, 'Konular', (k) => k.find((x) => x.konu === ad && x.durum === 'bitti'), 'konu bitti')
  expect(String(bitti.sonraki_tekrar)).toMatch(/^\d{4}-\d\d-\d\d$/)
  expect(bitti.tekrar_asamasi).toBeGreaterThanOrEqual(0)
  expect(String(bitti.bitis_tarihi)).not.toBe('')

  // Geri al
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(satir.locator('.damga')).toHaveCount(0)
  await expect(satir.locator('.konu-durum')).toHaveText('başlanmadı')
  const geri = await sunucuBekle(page, 'Konular', (k) => k.find((x) => x.konu === ad && x.durum === 'baslanmadi' && !x.sonraki_tekrar), 'geri alındı')
  expect(geri.durum).toBe('baslanmadi')
})
