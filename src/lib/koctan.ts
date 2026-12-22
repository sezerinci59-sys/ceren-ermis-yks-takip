// Koçtan gelenler: notlar ve isteklere verilen cevaplar tek listede (öğrencinin Bugün ekranı).
// Cevabın görüldüğü bilgisi KocNotlari'nda "g~<istek id>" kimliğiyle durur; metni cevabın imzasıdır,
// koç cevabı değiştirirse imza tutmaz ve cevap yeniden görünür. Bu satırlar not listelerinde gösterilmez.
import { kaydet } from './depo'
import type { Istek, KocNotu, Veri } from './tipler'

export interface Koctan { id: string; baslik: string; metin: string; tarih: string; okundu: boolean; istek?: Istek }

const SONUC: Partial<Record<Istek['durum'], string>> = { yapildi: 'Yapıldı.', olmaz: 'Olmadı.' }
const isaretKimligi = (istekId: string) => `g~${istekId}`
const imza = (i: Istek) => `${i.durum}|${i.cevap.trim()}`

export const cevaplandi = (i: Istek) => !!i.cevap.trim() || !!SONUC[i.durum]
export const cevapGoruldu = (i: Istek, notlar: KocNotu[]) => notlar.find((n) => n.id === isaretKimligi(i.id))?.metin === imza(i)
export const gercekNot = (n: KocNotu) => n.hedef_tip !== 'istek'

export function koctanListesi(v: Pick<Veri, 'KocNotlari' | 'Istekler'>, bugunStr: string): Koctan[] {
  const notlar = v.KocNotlari
    .filter((n) => n.hedef_tip === 'genel' || (n.hedef_tip === 'gun' && (n.hedef === bugunStr || !!n.okundu_tarihi)))
    .map((n) => ({ id: n.id, baslik: '', metin: n.metin, tarih: n.tarih, okundu: !!n.okundu_tarihi }))
  const cevaplar = v.Istekler.filter(cevaplandi).map((i) => ({
    id: i.id, baslik: i.metin, metin: [SONUC[i.durum], i.cevap.trim()].filter(Boolean).join(' '), tarih: i.tarih, okundu: cevapGoruldu(i, v.KocNotlari), istek: i,
  }))
  return [...notlar, ...cevaplar].sort((x, y) => (x.tarih < y.tarih ? 1 : -1))
}

export function koctanOku(k: Koctan) {
  const simdi = new Date().toISOString()
  if (k.istek) kaydet('KocNotlari', { id: isaretKimligi(k.istek.id), tarih: simdi, hedef_tip: 'istek', hedef: k.istek.id, metin: imza(k.istek), okundu_tarihi: simdi })
  else kaydet('KocNotlari', { id: k.id, okundu_tarihi: simdi })
}
