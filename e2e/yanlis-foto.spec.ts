import { expect, ogrenciGirisi, sunucuBekle, test, tohumla, yanlisEkleAc } from './yardimci'

test('yanlis-foto: 3000x2000 JPEG yerelde küçülür, Yanlislar.dosyalar dolu', async ({ page, context }) => {
  await tohumla(context)
  await page.goto('')
  await ogrenciGirisi(page)

  // Tarayıcıda gürültülü 3000x2000 JPEG üret
  const b64 = await page.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width = 3000
    c.height = 2000
    const g = c.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 3000, 2000)
    gr.addColorStop(0, '#223'); gr.addColorStop(1, '#eed')
    g.fillStyle = gr
    g.fillRect(0, 0, 3000, 2000)
    let s = 12345
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgb(${(r() * 255) | 0},${(r() * 255) | 0},${(r() * 255) | 0})`
      g.fillRect(r() * 3000, r() * 2000, 40 + r() * 80, 40 + r() * 80)
    }
    const blob: Blob = await new Promise((coz) => c.toBlob((b) => coz(b!), 'image/jpeg', 0.92))
    const buf = new Uint8Array(await blob.arrayBuffer())
    let ikili = ''
    for (let i = 0; i < buf.length; i += 8192) ikili += String.fromCharCode(...buf.subarray(i, i + 8192))
    return btoa(ikili)
  })
  const orijinal = Buffer.from(b64, 'base64')
  expect(orijinal.length).toBeGreaterThan(200_000)

  await yanlisEkleAc(page)
  await page.getByRole('button', { name: 'Detaylı', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Konu ara' }).fill('sözcükte')
  await page.locator('.ye-konu-satir').first().click()
  await page.locator('input[type=file][multiple]').setInputFiles({ name: 'soru.jpg', mimeType: 'image/jpeg', buffer: orijinal })
  await expect(page.locator('.ye-ek-izgara img')).toBeVisible()
  await page.getByRole('button', { name: 'dikkatsizlik' }).click()
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText(/Yanlış kaydedildi/)).toBeVisible()

  const satir = await sunucuBekle(page, 'Yanlislar', (y) => y.length === 1 && y, 'Yanlislar satırı')
  const dosyalar = satir[0].dosyalar as { id: string; tip: string; ad: string }[]
  expect(dosyalar).toHaveLength(1)
  expect(dosyalar[0]).toMatchObject({ tip: 'foto' })
  expect(satir[0].sebep).toBe('dikkatsizlik')

  // Yerel dosya deposundaki (IndexedDB) kopya küçültülmüş olmalı
  const yerelOku = (ekId: string) => page.evaluate(async (ekId) => {
    const db: IDBDatabase = await new Promise((coz, red) => { const q = indexedDB.open('yks-takip'); q.onsuccess = () => coz(q.result); q.onerror = () => red(q.error) })
    const blob: Blob | undefined = await new Promise((coz) => { const q = db.transaction('dosyalar').objectStore('dosyalar').get(ekId); q.onsuccess = () => coz(q.result) })
    if (!blob) return null
    const bmp = await createImageBitmap(blob)
    return { tur: blob.type, boyut: blob.size, en: bmp.width, boy: bmp.height }
  }, ekId)
  await expect.poll(() => yerelOku(dosyalar[0].id), { message: 'IndexedDB dosyalar kaydı' }).not.toBeNull()
  const yerel = await yerelOku(dosyalar[0].id)
  expect(yerel, 'IndexedDB dosyalar kaydı').not.toBeNull()
  expect(Math.max(yerel!.en, yerel!.boy)).toBeLessThanOrEqual(1600)
  expect(Math.max(yerel!.en, yerel!.boy)).toBeGreaterThan(1000)
  expect(yerel!.boyut).toBeLessThan(orijinal.length)
  expect(['image/webp', 'image/jpeg']).toContain(yerel!.tur)
})
