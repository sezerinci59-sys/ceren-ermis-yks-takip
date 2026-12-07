// Plan düzenleyici ortak sabitler ve yardımcılar.
import { AYLAR, gunden } from '../../../lib/tarih'
import type { PlanBlok } from '../../../lib/tipler'

/** Zaman ekseni: 07:00 – 24:00, 1 dakika = 1 piksel (30 dk = 30px) */
export const BAS_DK = 7 * 60
export const SON_DK = 24 * 60
export const PX = 1
export const ADIM = 15
export const ZAMAN_YUKSEKLIK = (SON_DK - BAS_DK) * PX

export const dk = (s: string) => { const [h, m] = (s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export const saat = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export const tut = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

export const KISA_GUN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
/** 0 = Pazartesi */
export const gunNo = (s: string) => (gunden(s).getDay() + 6) % 7
export const gunAyKisa = (s: string) => { const d = gunden(s); return `${d.getDate()}.${d.getMonth() + 1}` }
export const ayYil = (s: string) => { const d = gunden(s); return `${AYLAR[d.getMonth()]} ${d.getFullYear()}` }

export const TIPLER = ['konu', 'soru', 'tekrar', 'deneme', 'analiz', 'video', 'serbest'] as const
export const TIP_ETIKET: Record<string, string> = { konu: 'konu', soru: 'soru', tekrar: 'tekrar', deneme: 'deneme', analiz: 'analiz', video: 'video', serbest: 'serbest' }

export interface Yer { kol: number; say: number }

/** Çakışan blokları yan yana dizer: her blok için sütun numarası ve o kümedeki sütun sayısı */
export function yerlesim(bloklar: PlanBlok[]): Map<string, Yer> {
  const sirali = bloklar.slice().sort((a, b) => dk(a.baslangic_saati) - dk(b.baslangic_saati) || dk(b.bitis_saati) - dk(a.bitis_saati))
  const sonuc = new Map<string, Yer>()
  let kume: { id: string; kol: number }[] = []
  let kolBitis: number[] = []
  let kumeBitis = -1
  const kapat = () => { kume.forEach((x) => sonuc.set(x.id, { kol: x.kol, say: kolBitis.length })); kume = []; kolBitis = []; kumeBitis = -1 }
  for (const b of sirali) {
    const bas = dk(b.baslangic_saati), bit = Math.max(dk(b.bitis_saati), bas + 1)
    if (kume.length && bas >= kumeBitis) kapat()
    let kol = kolBitis.findIndex((e) => e <= bas)
    if (kol < 0) { kol = kolBitis.length; kolBitis.push(bit) } else kolBitis[kol] = bit
    kume.push({ id: b.id, kol })
    kumeBitis = Math.max(kumeBitis, bit)
  }
  kapat()
  return sonuc
}

export const cakisir = (a: PlanBlok, b: PlanBlok) => a.tarih === b.tarih && dk(a.baslangic_saati) < dk(b.bitis_saati) && dk(b.baslangic_saati) < dk(a.bitis_saati)

export function okunduYazi(iso: string): string {
  const d = new Date(iso)
  const i = (n: number) => String(n).padStart(2, '0')
  return `okundu ${d.getDate()}.${d.getMonth() + 1} ${i(d.getHours())}.${i(d.getMinutes())}`
}
