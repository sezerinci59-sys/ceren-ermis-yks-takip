import { expect, hizliYanlisDoldur, ogrenciGirisi, sunucuBekle, test, tohumla, yanlisEkleAc, BUGUN, saatiSabitle } from './yardimci'

test('yanlis-hizli: konu seç, D/Y/B gir, kaydet, Calismalar satırı oluşur', async ({ page, context }) => {
  await tohumla(context)
  await saatiSabitle(page)
  await page.goto('')
  await ogrenciGirisi(page)
  await yanlisEkleAc(page)
  await expect(page.getByRole('heading', { name: 'Yanlış ekle' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Önce konu seç' })).toBeDisabled()

  await hizliYanlisDoldur(page, 8, 3, 1)
  await expect(page.locator('.ye-ozet')).toContainText('12 soru, net 7,25')
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Kaydedildi, 8 doğru 3 yanlış')).toBeVisible()

  const satir = await sunucuBekle(page, 'Calismalar', (c) => c.find((x) => x.tip === 'soru'), 'Calismalar satırı')
  expect(satir).toMatchObject({ tarih: BUGUN, cozulen: 12, dogru: 8, yanlis: 3, bos: 1 })
  expect(String(satir.konu_id)).not.toBe('')
  // Konu "çalışılıyor"a geçer
  const konu = await sunucuBekle(page, 'Konular', (k) => k.find((x) => x.id === satir.konu_id && x.durum === 'calisiliyor'), 'konu durumu')
  expect(konu.baslama_tarihi).toBe(BUGUN)
})
