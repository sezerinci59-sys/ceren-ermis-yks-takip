// Ortak yardımcılar: temiz bağlam, tanışmayı atlama, demo sunucuyu okuma, ağ engelleme.
import { expect, test as temel, type BrowserContext, type Page } from '@playwright/test'

export const SUNUCU = 'yks-demo-sunucu'
export const PIN = { ogrenci: '1111', koc: '2222' }
/** Saat sabitleme: Çarşamba, 9 Aralık 2026, 10.00 (İstanbul) */
export const SABIT_ZAMAN = new Date('2026-12-09T10:00:00+03:00')
export const BUGUN = '2026-12-09'
export const DUN = '2026-12-08'

export type Satir = Record<string, unknown>
export type Sunucu = Record<string, Satir[]>

/** Her test: harici video/resim istekleri iptal, pageerror toplanır. Bağlam her testte yeni, yani localStorage temiz. */
export const test = temel.extend<{ hatalar: string[] }>({
  hatalar: async ({ page }, kullan) => {
    const hatalar: string[] = []
    page.on('pageerror', (e) => hatalar.push(e.message))
    await kullan(hatalar)
  },
  context: async ({ context }, kullan) => {
    await context.route((u) => /(^|\.)(ytimg\.com|youtube\.com|youtube-nocookie\.com)$/.test(u.hostname), (r) => r.abort())
    await kullan(context)
  },
})
export { expect }

/**
 * Sayfalar yüklenmeden demo sunucuya satır koyar. Sunucu zaten doluysa (ör. yeniden yükleme) dokunmaz.
 * tanisma: true (varsayılan) ise Ayarlar'a tanisma_tamam eklenir.
 */
export async function tohumla(context: BrowserContext, ekstra: Sunucu = {}, tanisma = true) {
  const db: Sunucu = { ...ekstra }
  if (tanisma) db.Ayarlar = [...(db.Ayarlar || []), { anahtar: 'tanisma_tamam', deger: 'true' }]
  await context.addInitScript(
    ([anahtar, json]) => {
      if (localStorage.getItem(anahtar) === null && json !== 'null') localStorage.setItem(anahtar, json)
    },
    [SUNUCU, Object.keys(db).length ? JSON.stringify(db) : 'null'] as const,
  )
}

/** Saati sabitler (zaman akmaya devam eder). Sayfa açılmadan önce çağır. */
export async function saatiSabitle(page: Page, zaman: Date = SABIT_ZAMAN) {
  await page.clock.install({ time: zaman })
}

export function sunucuOku(page: Page): Promise<Sunucu> {
  return page.evaluate((a) => JSON.parse(localStorage.getItem(a) || '{}'), SUNUCU)
}

/** Demo sunucudaki bir sekmeyi koşul sağlanana kadar bekleyip döndürür */
export async function sunucuBekle<T = Satir[]>(page: Page, sekme: string, kosul: (satirlar: Satir[]) => T | false | undefined | null, aciklama = sekme): Promise<T> {
  let sonuc: T | undefined
  await expect
    .poll(
      async () => {
        const db = await sunucuOku(page)
        const r = kosul(db[sekme] || [])
        if (r) sonuc = r as T
        return !!r
      },
      { message: `demo sunucu: ${aciklama}`, timeout: 15_000 },
    )
    .toBe(true)
  return sonuc as T
}

/** Konu listesi demo sunucuya yazılana kadar bekler (ilk açılışta tohumlanır) */
export const konularHazir = (page: Page) => sunucuBekle(page, 'Konular', (k) => k.length > 200 && k, 'Konular tohumlandı')

export async function giris(page: Page, pin: string, adres = '') {
  await page.goto(adres)
  await page.locator('#pin').fill(pin)
  await page.getByRole('button', { name: 'Gir', exact: true }).click()
}

/** Öğrenci girişi, Bugün açılır, konu listesi sunucuda hazır */
export async function ogrenciGirisi(page: Page) {
  await giris(page, PIN.ogrenci)
  await expect(page.getByRole('heading', { name: 'Bugünün planı' })).toBeVisible()
  await konularHazir(page)
}

/** Alt menüden sekmeye git */
export async function sekme(page: Page, ad: 'Bugün' | 'Konular' | 'Denemeler' | 'Sayaç') {
  await page.getByRole('navigation', { name: 'Ana menü' }).getByRole('link', { name: ad, exact: true }).click()
}

/** Alt menüdeki + düğmesi */
export const yanlisEkleAc = (page: Page) => page.getByRole('button', { name: 'Yanlış ekle', exact: true }).first().click()

/** Hızlı yanlış formu: ilk TYT konusunu seçip D/Y/B girer (Kaydet'e basmaz) */
export async function hizliYanlisDoldur(page: Page, d = 8, y = 3, b = 1) {
  await page.getByRole('searchbox', { name: 'Konu ara' }).fill('sözcükte')
  await page.locator('.ye-konu-satir').first().click()
  const alan = (etiket: string) => page.locator('.sayi-gir').filter({ hasText: etiket }).locator('input')
  await alan('Doğru').fill(String(d))
  await alan('Yanlış').fill(String(y))
  await alan('Boş').fill(String(b))
}
