// Tarih yardımcıları. Tarihler veride yerel 'yyyy-aa-gg' olarak durur, ekranda gg.aa.yyyy gösterilir.

export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

const iki = (n: number) => String(n).padStart(2, '0')

/** Date -> 'yyyy-aa-gg' (yerel saat) */
export function isoGun(d: Date = new Date()): string {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`
}

/** Gün 03.00'te döner: gece yarısından sonra yatmadan önceki işini işaretleyen öğrencinin günü hâlâ aynı gündür */
export const gunuBul = (d: Date) => isoGun(new Date(d.getTime() - 3 * 3600_000))
export const bugun = () => gunuBul(new Date())

/** 'yyyy-aa-gg' -> yerel gece yarısı Date */
export function gunden(s: string): Date {
  const [y, a, g] = s.split('-').map(Number)
  return new Date(y, (a || 1) - 1, g || 1)
}

export function gunEkle(s: string, n: number): string {
  const d = gunden(s)
  d.setDate(d.getDate() + n)
  return isoGun(d)
}

/** b - a, gün olarak (yaz saati kaymalarına dayanıklı) */
export function gunFarki(a: string, b: string): number {
  const da = gunden(a), db = gunden(b)
  return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / 864e5)
}

/** gg.aa.yyyy */
export function noktali(s: string): string {
  if (!s) return ''
  const [y, a, g] = s.slice(0, 10).split('-')
  return `${g}.${a}.${y}`
}

/** "6 Aralık" */
export function gunAy(s: string): string {
  const d = gunden(s)
  return `${d.getDate()} ${AYLAR[d.getMonth()]}`
}

/** "Pazar, 6 Aralık" */
export function uzunGun(s: string): string {
  return `${GUNLER[gunden(s).getDay()]}, ${gunAy(s)}`
}

export const gunAdi = (s: string) => GUNLER[gunden(s).getDay()]

/** Pazartesi başlangıçlı hafta: o haftanın pazartesisi */
export function haftaBasi(s: string): string {
  const d = gunden(s)
  const fark = (d.getDay() + 6) % 7
  return gunEkle(s, -fark)
}

/** "13.30" biçimi (saatlerde Türkçe alışkanlığı: nokta) */
export function saatYaz(ss: string): string {
  return ss ? ss.replace(':', '.') : ''
}

/** ISO zaman damgası -> "dün 22.14", "bugün 09.05", "3 Ara 14.20" */
export function goreceli(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  const s = `${iki(d.getHours())}.${iki(d.getMinutes())}`
  const fark = gunFarki(isoGun(d), bugun())
  if (fark === 0) return `bugün ${s}`
  if (fark === 1) return `dün ${s}`
  return `${d.getDate()} ${AYLAR[d.getMonth()].slice(0, 3)} ${s}`
}

/** Türkçe büyük/küçük harf: İ/ı doğru dönüşsün */
export const buyuk = (s: string) => s.toLocaleUpperCase('tr-TR')
export const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR')

/** Türkçe alfabetik karşılaştırma ve arama için sadeleştirme */
export const trSirala = (a: string, b: string) => a.localeCompare(b, 'tr-TR')
export function aramaMetni(s: string): string {
  return kucuk(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
}
