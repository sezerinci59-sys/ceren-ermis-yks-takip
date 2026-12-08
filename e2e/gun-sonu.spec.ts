import { BUGUN, DUN, expect, ogrenciGirisi, saatiSabitle, sunucuBekle, test, tohumla } from './yardimci'

test('gun-sonu: dünkü bekleyen blok ceza alır, "-d" kopyası bugüne aktarılır', async ({ page, context }) => {
  await tohumla(context, {
    Plan: [{
      id: 'pdun', tarih: DUN, baslangic_saati: '14:00', bitis_saati: '15:00', konu_id: '', serbest_gorev: 'Dünkü serbest çalışma',
      tip: 'serbest', hedef_soru: 0, durum: 'bekliyor', yayinlandi: true, sira: 1, yayin_tarihi: '2026-12-07',
    }],
  })
  await saatiSabitle(page)
  await page.goto('')
  await ogrenciGirisi(page)

  const ceza = await sunucuBekle(page, 'Cezalar', (c) => c.find((x) => x.id === 'z-pdun'), 'ceza')
  expect(ceza).toMatchObject({ tarih: DUN, plan_id: 'pdun', dk: 60, puan: 1, aciklama: 'yapılmadı' })
  const kopya = await sunucuBekle(page, 'Plan', (p) => p.find((x) => x.id === 'pdun-d'), '-d kopyası')
  expect(kopya).toMatchObject({ tarih: BUGUN, durum: 'bekliyor', yayinlandi: true, serbest_gorev: 'Dünkü serbest çalışma' })
  const eski = await sunucuBekle(page, 'Plan', (p) => p.find((x) => x.id === 'pdun' && x.durum === 'atlandi'), 'eski blok atlandı')
  expect(eski.durum).toBe('atlandi')

  await expect(page.locator('.dun-ceza')).toContainText('Dün 1 saat yapılmadı, 1 ceza puanı.')
  await expect(page.locator('.dun-ceza')).toContainText('Yapılmayanlar aktarıldı: 1 blok bugüne.')
  await expect(page.locator('.plan-satir').filter({ hasText: 'Dünkü serbest çalışma' })).toBeVisible()
  await expect(page.locator('.devir')).toHaveText(/günden kaldı$/)

  // Yeniden yüklemede çift kayıt olmaz
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
  await expect(page.locator('.dun-ceza')).toBeVisible()
  await page.waitForTimeout(1500)
  const db = await page.evaluate(() => JSON.parse(localStorage.getItem('yks-demo-sunucu') || '{}'))
  expect(db.Cezalar).toHaveLength(1)
  expect(db.Plan.filter((p: { id: string }) => p.id.endsWith('-d'))).toHaveLength(1)
})
