import { expect, giris, PIN, saatiSabitle, sunucuBekle, test, tohumla, type Satir } from './yardimci'

const is = (id: string, bas: string, bit: string, ek: Satir = {}): Satir => ({ id, tarih: '2026-12-28', baslangic_saati: bas, bitis_saati: bit, konu_id: '', serbest_gorev: '', tip: 'konu', hedef_soru: 0, durum: 'bekliyor', yayinlandi: true, yayin_tarihi: '2026-12-22', sira: 1, ...ek })
const kayit = (id: string, dogru: number, yanlis: number, bos: number): Satir => ({ id, tarih: '2026-12-28', konu_id: 'k138', plan_id: 'a1', tip: 'konu', sure_dk: 0, cozulen: 16, dogru, yanlis, bos, not: '' })

test('koç çift kaydı siler, öbürünü düzeltir; ödül satırı iş sayılmaz', async ({ page, context, hatalar }, bilgi) => {
  await saatiSabitle(page, new Date('2026-12-28T20:00:00+03:00'))
  await tohumla(context, {
    Plan: [is('a1', '15:00', '16:00', { konu_id: 'k138', durum: 'yapildi' }), is('a2', '19:00', '23:00', { serbest_gorev: 'Ödül: bu akşam serbestsin', tip: 'serbest' })],
    Calismalar: [kayit('c1', 4, 0, 12), kayit('c2', 12, 4, 0)],
  })
  await giris(page, PIN.koc, '#/koc')
  const bolum = page.getByRole('region', { name: 'Gün gün durum' })
  await expect(bolum).toContainText('1 / 1 yapıldı')
  await expect(bolum.getByRole('button', { name: 'Düzelt' })).toHaveCount(2)
  await page.waitForTimeout(400)
  await page.screenshot({ path: bilgi.outputPath('gun.png') })

  // Silme onay ister, geri alınır, sonra yeniden silinir
  const sil = async () => {
    await bolum.getByRole('button', { name: 'Düzelt' }).first().click()
    await page.getByRole('button', { name: 'Kaydı sil' }).click()
    await page.getByRole('button', { name: 'Evet, sil' }).click()
    await expect(bolum.getByRole('button', { name: 'Düzelt' })).toHaveCount(1)
  }
  await sil()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(bolum.getByRole('button', { name: 'Düzelt' })).toHaveCount(2)
  await sunucuBekle(page, 'Calismalar', (c) => c.length === 2 && c.every((x) => x.plan_id === 'a1'), 'geri alındı')
  // Geri alınan kayıt sona eklenir: şimdi ilk sıradaki c2, sayılarından seç
  await bolum.locator('.gd-kayit', { hasText: '12 boş' }).getByRole('button', { name: 'Düzelt' }).click()
  await page.getByRole('button', { name: 'Kaydı sil' }).click()
  await page.getByRole('button', { name: 'Evet, sil' }).click()
  await sunucuBekle(page, 'Calismalar', (c) => c.length === 1 && c[0].id === 'c2', 'çift kayıt silindi')

  // Toplam tutmazsa uyarır ve kaydetmez
  await bolum.getByRole('button', { name: 'Düzelt' }).click()
  await page.locator('.kd input[name=dogru]').fill('16')
  await expect(page.getByRole('alert')).toContainText('toplamı 20, çözülen 16')
  await expect(page.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
  await page.waitForTimeout(500)
  await page.screenshot({ path: bilgi.outputPath('panel.png') })
  await page.locator('.kd input[name=cozulen]').fill('20')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await sunucuBekle(page, 'Calismalar', (c) => c.length === 1 && Number(c[0].cozulen) === 20 && Number(c[0].dogru) === 16 && Number(c[0].yanlis) === 4 && Number(c[0].bos) === 0 && c[0].plan_id === 'a1' && c[0].konu_id === 'k138', 'düzeltildi')
  await expect(bolum).toContainText('20 soru, 16 doğru, 4 yanlış')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  // Öğrenci: ödül görünür, sayılmaz, dokunulmaz
  await page.getByRole('button', { name: 'Çıkış' }).click()
  await giris(page, PIN.ogrenci, '#/')
  const odul = page.locator('.plan-odul')
  await expect(odul).toContainText('Ödül: bu akşam serbestsin')
  await expect(odul.getByRole('button')).toHaveCount(0)
  await expect(page.getByText('1 / 1 blok')).toBeVisible()
  await page.waitForTimeout(400)
  await page.screenshot({ path: bilgi.outputPath('odul.png') })
  // Ertesi gün: ceza yok, satır yerinde
  await page.clock.setFixedTime(new Date('2026-12-29T09:00:00+03:00'))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
  await page.waitForTimeout(1500)
  await sunucuBekle(page, 'Plan', (p) => p.find((b) => b.id === 'a2')?.durum === 'bekliyor', 'ödül değişmedi')
  await sunucuBekle(page, 'Cezalar', (c) => c.length === 0, 'ceza yok')
  expect(hatalar).toEqual([])
})
