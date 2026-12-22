import { expect, test } from './yardimci'

test('baglan: link açılınca tanışma ekranı gelir, boş sayfa kalmaz', async ({ page }) => {
  await page.goto('./#/baglan/demoabc123')
  await expect(page.getByText('Kendini anlat')).toBeVisible({ timeout: 15_000 })
  await expect(page).toHaveURL(/#\/tanisma$/)
  await page.waitForTimeout(1500)
  await expect(page.getByText('Kendini anlat')).toBeVisible()
})
