import { expect, giris, PIN, test, tohumla } from './yardimci'

test.describe('giris', () => {
  test('yanlış PIN hata verir, doğru PIN Bugün\'e götürür', async ({ page, context }) => {
    await tohumla(context)
    await giris(page, '0000')
    await expect(page.getByRole('alert').filter({ hasText: 'PIN yanlış.' })).toBeVisible()
    await expect(page.locator('#pin')).toHaveValue('')
    await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toHaveCount(0)

    await page.locator('#pin').fill(PIN.ogrenci)
    await page.getByRole('button', { name: 'Gir', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
    await expect(page).toHaveURL(/\/ceren-ermis-yks-takip\/(#\/)?$/)
  })

  test('koç PIN\'i #/koc\'a götürür', async ({ page, context }) => {
    await tohumla(context)
    await giris(page, PIN.koc, '#/koc')
    await expect(page.getByText('Koç girişi')).toHaveCount(0) // giriş formu kapandı
    await expect(page).toHaveURL(/#\/koc/)
    await expect(page.getByRole('link', { name: 'Haftalık özet' })).toBeVisible()
    await expect(page.locator('.koc-logo')).toContainText('koç paneli')
  })

  test('koç girişi ekranı koç metnini gösterir, koç PIN\'i öğrenci rotasında da koça yönlendirir', async ({ page, context }) => {
    await tohumla(context)
    await page.goto('#/koc')
    await expect(page.getByText('Koç girişi')).toBeVisible()
    await page.locator('#pin').fill(PIN.koc)
    await page.getByRole('button', { name: 'Gir', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Plan', exact: true })).toBeVisible()
  })
})
