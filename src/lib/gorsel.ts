// Fotoğraf küçültme: yüklemeden önce uzun kenarı 1600 px'e indirir, WebP (olmazsa JPEG) %80 yazar.

const AZAMI_KENAR = 1600
const KALITE = 0.8

function canvasdanBlob(c: HTMLCanvasElement, tur: string): Promise<Blob | null> {
  return new Promise((coz) => c.toBlob((b) => coz(b), tur, KALITE))
}

/**
 * Fotoğrafı küçültür. Telefon fotoğrafının dönüklüğü (EXIF) düzeltilir.
 * Zaten küçükse ya da tarayıcı dosyayı okuyamazsa (ör. HEIC) orijinali olduğu gibi döndürür.
 */
export async function kucult(file: File): Promise<Blob> {
  let resim: ImageBitmap
  try {
    resim = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file
  }
  try {
    const uzun = Math.max(resim.width, resim.height)
    if (uzun <= AZAMI_KENAR) return file
    const oran = AZAMI_KENAR / uzun
    const en = Math.round(resim.width * oran)
    const boy = Math.round(resim.height * oran)
    const c = document.createElement('canvas')
    c.width = en
    c.height = boy
    const ctx = c.getContext('2d')
    if (!ctx) return file
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(resim, 0, 0, en, boy)
    let blob = await canvasdanBlob(c, 'image/webp')
    // Bazı tarayıcılar WebP yazamaz ve sessizce PNG döndürür
    if (!blob || blob.type !== 'image/webp') blob = await canvasdanBlob(c, 'image/jpeg')
    if (!blob || blob.size >= file.size) return file
    return blob
  } catch {
    return file
  } finally {
    resim.close()
  }
}
