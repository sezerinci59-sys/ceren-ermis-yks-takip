import { expect, ogrenciGirisi, test, tohumla } from './yardimci'

test('videolar: sayfa açılır, konu açılır, video satırı görünür', async ({ page, context }) => {
  await tohumla(context)
  await page.goto('')
  await ogrenciGirisi(page)
  await page.getByRole('button', { name: 'videolar' }).click()
  await expect(page).toHaveURL(/#\/videolar/)
  await expect(page.getByRole('heading', { name: 'Videolar', level: 1 })).toBeVisible()

  const konu = page.locator('.vd-konu-bas').filter({ hasText: /\d+ video/ }).first()
  await expect(konu).toBeVisible()
  await konu.click()
  await expect(konu).toHaveAttribute('aria-expanded', 'true')
  const satir = page.locator('.vd-satir').first()
  await expect(satir).toBeVisible()
  await expect(satir.locator('.vd-satir-baslik')).not.toBeEmpty()

  // Satıra dokununca oynatıcı paneli açılır (iframe isteği engelli, sadece yer işgal eder)
  await satir.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('.vd-oynatici iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//)
})
