// Sheets'ten gelen düz metin hücreleri doğru tiplere çevirir.
// Sütun listeleri apps-script/Code.gs içindeki SEMA ile aynı olmalı.

import type { Sekme, Veri } from './tipler'

type Tur = 's' | 'n' | 'b' | 'j' // metin, sayı, evet/hayır, JSON

export const SEMA: Record<Sekme, Record<string, Tur>> = {
  Konular: { id: 's', sinav: 's', ders: 's', konu: 's', sira: 'n', ortalama_soru: 'n', durum: 's', baslama_tarihi: 's', bitis_tarihi: 's', oncelik_puani: 'n', koc_agirlik_carpani: 'n', varsayilan_kapali: 'b', tekrar_asamasi: 'n', sonraki_tekrar: 's', seviye: 'n', baslangic_basari: 'n' },
  Calismalar: { id: 's', tarih: 's', konu_id: 's', plan_id: 's', tip: 's', sure_dk: 'n', cozulen: 'n', dogru: 'n', yanlis: 'n', bos: 'n', not: 's' },
  Yanlislar: { id: 's', tarih: 's', konu_id: 's', kaynak: 's', kaynak_adi: 's', sebep: 's', dosyalar: 'j', not: 's', koc_yorumu: 's', cozuldu: 'b', tekrar_asamasi: 'n', sonraki_tekrar: 's' },
  Denemeler: { id: 's', tarih: 's', tur: 's', yayin: 's', dersler: 'j', toplam_net: 'n', sure_dk: 'n', yanlis_konular: 'j', not: 's' },
  Plan: { id: 's', tarih: 's', baslangic_saati: 's', bitis_saati: 's', konu_id: 's', serbest_gorev: 's', tip: 's', hedef_soru: 'n', durum: 's', yayinlandi: 'b', sira: 'n', yayin_tarihi: 's' },
  Kaynaklar: { id: 's', konu_id: 's', tip: 's', dosya_id: 's', url: 's', baslik: 's', ekleyen: 's', tarih: 's' },
  KocNotlari: { id: 's', tarih: 's', hedef_tip: 's', hedef: 's', metin: 's', okundu_tarihi: 's' },
  Hedefler: { id: 's', sinav: 's', ders: 's', hedef_net: 'n', bolum_net: 'n' },
  DonemHedefleri: { id: 's', tarih: 's', metin: 's', tamam: 'b' },
  Cezalar: { id: 's', tarih: 's', plan_id: 's', dk: 'n', puan: 'n', aciklama: 's' },
  Istekler: { id: 's', tarih: 's', metin: 's', durum: 's', cevap: 's', dosyalar: 'j' },
  Girisler: { id: 's', cihaz_id: 's', cihaz: 's', baslangic: 's', bitis: 's', sure_dk: 'n' },
  Ayarlar: { anahtar: 's', deger: 's' },
}

// Sayı alanı boşsa null kalması gerekenler (diğerleri 0 olur)
const BOS_NULL = new Set(['ortalama_soru', 'baslangic_basari'])
// Boşsa 1 olması gerekenler
const BOS_BIR = new Set(['koc_agirlik_carpani'])
// Boşsa -1 olması gerekenler
const BOS_EKSI = new Set(['seviye'])

function cevir(alan: string, tur: Tur, v: unknown): unknown {
  const bos = v === '' || v === null || v === undefined
  switch (tur) {
    case 's': return bos ? '' : String(v)
    case 'n': {
      if (bos) return BOS_NULL.has(alan) ? null : BOS_BIR.has(alan) ? 1 : BOS_EKSI.has(alan) ? -1 : 0
      const n = Number(String(v).replace(',', '.'))
      return Number.isFinite(n) ? n : 0
    }
    case 'b': return v === true || v === 'true' || v === 'TRUE' || v === 'evet' || v === 1 || v === '1'
    case 'j': {
      if (bos) return []
      if (typeof v !== 'string') return v
      try { return JSON.parse(v) } catch { return [] }
    }
  }
}

export function satirDuzelt(sekme: Sekme, ham: Record<string, unknown>): Record<string, unknown> {
  const sema = SEMA[sekme]
  const o: Record<string, unknown> = {}
  for (const alan of Object.keys(sema)) o[alan] = cevir(alan, sema[alan], ham[alan])
  return o
}

export function veriDuzelt(ham: Partial<Record<Sekme, Record<string, unknown>[]>>): Veri {
  const v = {} as Record<Sekme, unknown[]>
  for (const sekme of Object.keys(SEMA) as Sekme[]) {
    v[sekme] = (ham[sekme] || []).map((r) => satirDuzelt(sekme, r))
  }
  return v as unknown as Veri
}

/** Sekmenin anahtar alanı (Ayarlar'da 'anahtar', diğerlerinde 'id') */
export const anahtarAlan = (s: Sekme) => (s === 'Ayarlar' ? 'anahtar' : 'id')
