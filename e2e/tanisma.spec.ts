import { expect, PIN, giris, sunucuBekle, test, tohumla } from './yardimci'

test.describe('tanisma', () => {
  test('profil + 2 ders işaretle + bitir, Bugün açılır; sunucuda seviye ve tanisma_tamam', async ({ page, context }) => {
    await tohumla(context, {}, false)
    await giris(page, PIN.ogrenci)
    // Tanışma bitmeden başka ekrana geçilemez
    await expect(page).toHaveURL(/#\/tanisma/)
    await expect(page.getByRole('heading', { name: 'Kendini anlat' })).toBeVisible()

    await page.getByPlaceholder('Örneğin işletme, İstanbul').fill('İşletme, İstanbul')
    await page.getByRole('group', { name: 'Günde kaç saat çalışabilirsin?' }).getByRole('button', { name: '6', exact: true }).click()
    await page.getByRole('group', { name: 'En çok zorlandığın dersler' }).getByRole('button').first().click()
    await page.getByRole('button', { name: 'Konulara geç' }).click()

    // 2 ders: her birinde bir konuyu "iyiyim" yap, sonra ilerle
    for (let i = 0; i < 2; i++) {
      await expect(page.getByRole('heading', { name: 'Konuları işaretle' })).toBeVisible()
      const ilk = page.locator('.tn-konu').first()  // çıkan sayfa animasyonla kalsa da ilk konu yeni dersin olur
      await expect(page.locator('.tn-sayfa')).toHaveCount(1)
      await ilk.getByRole('button', { name: 'iyiyim', exact: true }).click()
      await expect(ilk.getByRole('button', { name: 'iyiyim', exact: true })).toHaveAttribute('aria-pressed', 'true')
      await page.getByRole('button', { name: /Sonraki ders|Bitir/ }).last().click()
      await expect(page.locator('.tn-ders-sayac')).toContainText(`${i + 2}/`)
    }
    // Kalan dersleri atla, özet sayfasına gel
    const basla = page.getByRole('button', { name: 'Başla', exact: true })
    for (let guvenlik = 0; guvenlik < 60 && !(await basla.isVisible()); guvenlik++) {
      const atla = page.getByRole('button', { name: 'Bu dersi atla' }).last()
      const eski = await page.locator('.tn-ders-sayac').innerText()
      await atla.click()
      await expect(page.locator('.tn-ders-sayac')).not.toHaveText(eski)
    }
    await expect(page.getByRole('heading', { name: 'Hazırsın' })).toBeVisible()
    await expect(page.locator('.tn-ozet')).toContainText('2 konu iyi')
    await basla.click()

    await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
    await expect(page).toHaveURL(/#\/$/)

    const ayarlar = await sunucuBekle(page, 'Ayarlar', (a) => a.some((r) => r.anahtar === 'tanisma_tamam') && a, 'tanisma_tamam')
    expect(ayarlar.find((r) => r.anahtar === 'tanisma_tamam')?.deger).toBe('true')
    const profil = JSON.parse(String(ayarlar.find((r) => r.anahtar === 'ogrenci_profili')?.deger))
    expect(profil).toMatchObject({ hedef: 'İşletme, İstanbul', gunluk_saat: 6 })
    expect(profil.zor_dersler).toHaveLength(1)
    const konular = await sunucuBekle(page, 'Konular', (k) => k.filter((x) => x.seviye === 2).length >= 2 && k, 'Konular.seviye')
    expect(konular.filter((x) => x.seviye === 2)).toHaveLength(2)
  })
})
