// Deneme sonrası analiz: önceki denemeyle kıyas, zayıf dersler, çalışılacak konular. Saf fonksiyonlar.

import { DENEME_DERSLERI, dersNet, denemeNet } from './hesap'
import type { Deneme, DersSonuc, Hedef, Konu, Sinav } from './tipler'

const yuvarla = (n: number) => Math.round(n * 100) / 100

/** Deneme dersi hangi konu derslerinden oluşur */
export function konuDersleri(tur: Sinav, ders: string): string[] {
  if (tur === 'TYT' && ders === 'Matematik') return ['Matematik', 'Geometri']
  if (tur === 'AYT' && ders === 'Matematik') return ['AYT Matematik', 'AYT Geometri']
  if (tur === 'AYT' && ders === 'Edebiyat') return ['Türk Dili ve Edebiyatı']
  return [ders]
}

const soruSayisi = (tur: Sinav, x: DersSonuc) =>
  DENEME_DERSLERI[tur].find((d) => d.ders === x.ders)?.soru ?? (x.dogru + x.yanlis + x.bos)

/** Eskiden yeniye sıralar (aynı gün: dizideki sıra korunur) */
export function eskidenYeniye(l: Deneme[]): Deneme[] {
  return l.map((d, i) => ({ d, i })).sort((a, b) => (a.d.tarih === b.d.tarih ? a.i - b.i : a.d.tarih < b.d.tarih ? -1 : 1)).map((x) => x.d)
}

/* ---------- Karşılaştırma ---------- */

export interface DersFark {
  ders: string
  net: number
  /** Önceki denemeye göre fark; önceki yoksa ya da o derste yoksa null */
  fark: number | null
  /** Son 3 denemenin ortalamasına göre fark */
  ortFark: number | null
}

export interface Karsilastirma {
  net: number
  onceki: Deneme | null
  toplamFark: number | null
  /** Önceki en çok 3 denemenin ortalamasına göre toplam fark */
  ortFark: number | null
  dersler: DersFark[]
  bos: number
  /** Önceki denemeye göre boş farkı: eksi = azaldı. Önceki yoksa null. */
  bosFark: number | null
}

const topBos = (d: Deneme) => d.dersler.reduce((t, x) => t + x.bos, 0)

export function denemeKarsilastir(deneme: Deneme, oncekiler: Deneme[]): Karsilastirma {
  const once = eskidenYeniye(oncekiler.filter((d) => d.id !== deneme.id && d.tur === deneme.tur && d.tarih <= deneme.tarih))
  const onceki = once.length ? once[once.length - 1] : null
  const son3 = once.slice(-3)
  const net = denemeNet(deneme)

  const ortOf = (ders: string): number | null => {
    const n = son3.flatMap((d) => {
      const x = d.dersler.find((s) => s.ders === ders)
      return x ? [dersNet(x)] : []
    })
    return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null
  }
  const dersler: DersFark[] = deneme.dersler.map((x) => {
    const n = dersNet(x)
    const o = onceki?.dersler.find((s) => s.ders === x.ders)
    const ort = ortOf(x.ders)
    return { ders: x.ders, net: n, fark: o ? yuvarla(n - dersNet(o)) : null, ortFark: ort === null ? null : yuvarla(n - ort) }
  })
  const ortToplam = son3.length ? son3.reduce((t, d) => t + denemeNet(d), 0) / son3.length : null
  return {
    net,
    onceki,
    toplamFark: onceki ? yuvarla(net - denemeNet(onceki)) : null,
    ortFark: ortToplam === null ? null : yuvarla(net - ortToplam),
    dersler,
    bos: topBos(deneme),
    bosFark: onceki ? topBos(deneme) - topBos(onceki) : null,
  }
}

/** "Boşların 6 azaldı", "Boşların 3 arttı", "Boşların sayısı aynı kaldı" */
export function bosCumlesi(bosFark: number | null): string {
  if (bosFark === null) return ''
  if (bosFark === 0) return 'Boşların sayısı aynı kaldı'
  return `Boşların ${Math.abs(bosFark)} ${bosFark < 0 ? 'azaldı' : 'arttı'}`
}

/** "+4,25 net", "-1,5 net", "değişmedi" (eksi işareti için gerçek eksi yerine kısa çizgi değil, düz tire) */
export function farkYaz(f: number): string {
  if (f === 0) return 'değişmedi'
  const s = Math.abs(f).toLocaleString('tr-TR', { maximumFractionDigits: 2 })
  return `${f > 0 ? '+' : '-'}${s}`
}

/* ---------- Zayıf dersler ---------- */

export interface ZayifDers {
  ders: string
  /** Son 3 denemedeki ortalama net */
  ort: number
  soru: number
  /** ort / soru */
  oran: number
  hedef: number | null
  /** hedef - ort (hedef yoksa null) */
  acik: number | null
}

export interface ZayifSonuc {
  tur: Sinav | null
  son3Sayisi: number
  /** Net/soru oranı en düşük 2 ders */
  oranla: ZayifDers[]
  /** Hedefe en uzak 2 ders (hedef girilmemişse boş) */
  hedefle: ZayifDers[]
}

/** Aynı türden denemeler verilir (karışıksa en son denemenin türü alınır). */
export function zayifDersler(denemeler: Deneme[], hedefler: Hedef[] = []): ZayifSonuc {
  const sirali = eskidenYeniye(denemeler)
  const tur = sirali.length ? sirali[sirali.length - 1].tur : null
  if (!tur) return { tur: null, son3Sayisi: 0, oranla: [], hedefle: [] }
  const son3 = sirali.filter((d) => d.tur === tur).slice(-3)
  const toplam = new Map<string, { net: number; n: number; soru: number }>()
  for (const d of son3) {
    for (const x of d.dersler) {
      const t = toplam.get(x.ders) || { net: 0, n: 0, soru: soruSayisi(tur, x) }
      t.net += dersNet(x); t.n += 1
      toplam.set(x.ders, t)
    }
  }
  const liste: ZayifDers[] = Array.from(toplam, ([ders, t]) => {
    const ort = yuvarla(t.net / t.n)
    const hedef = hedefler.find((h) => h.sinav === tur && h.ders === ders)?.hedef_net || null
    return { ders, ort, soru: t.soru, oran: t.soru ? ort / t.soru : 0, hedef, acik: hedef ? yuvarla(hedef - ort) : null }
  })
  const oranla = [...liste].sort((a, b) => a.oran - b.oran || a.ders.localeCompare(b.ders, 'tr')).slice(0, 2)
  const hedefle = liste.filter((x) => x.acik !== null && x.acik > 0).sort((a, b) => b.acik! - a.acik!).slice(0, 2)
  return { tur, son3Sayisi: son3.length, oranla, hedefle }
}

/* ---------- Konu önerisi ---------- */

export interface KonuOnerisi {
  konu: Konu
  neden: 'yanlis' | 'zayif'
  /** Denemede bu konudan işaretlenen yanlış sayısı */
  adet: number
}

/**
 * Denemede işaretlenen yanlış konular + zayıf derslerin öncelik puanı en yüksek bitmemiş konuları. En fazla 5.
 * Zayıf dersler verilmezse denemenin kendi net/soru oranı en düşük 2 dersi alınır.
 * Yanlış konular en çok 3 ile sınırlı gelir ki zayıf derslere de yer kalsın; yer kalırsa geri kalanı eklenir.
 */
export function denemeKonuOnerisi(
  deneme: Deneme,
  konular: Konu[],
  oncelik: Map<string, { puan: number }>,
  zayif?: string[],
  acik: (k: Konu) => boolean = () => true,
  enFazla = 5,
): KonuOnerisi[] {
  const puan = (k: Konu) => oncelik.get(k.id)?.puan ?? 0
  const say = new Map<string, number>()
  for (const id of deneme.yanlis_konular) say.set(id, (say.get(id) || 0) + 1)

  const yanlislar: KonuOnerisi[] = konular
    .filter((k) => say.has(k.id) && acik(k))
    .map((konu) => ({ konu, neden: 'yanlis' as const, adet: say.get(konu.id)! }))
    .sort((a, b) => b.adet - a.adet || puan(b.konu) - puan(a.konu))

  const zayifAd = zayif ?? [...deneme.dersler]
    .map((x) => ({ ders: x.ders, oran: dersNet(x) / (soruSayisi(deneme.tur, x) || 1) }))
    .sort((a, b) => a.oran - b.oran).slice(0, 2).map((x) => x.ders)
  const zayifKonuDersleri = new Set(zayifAd.flatMap((d) => konuDersleri(deneme.tur, d)))
  const yanlisId = new Set(yanlislar.map((y) => y.konu.id))
  const zayiflar: KonuOnerisi[] = konular
    .filter((k) => k.sinav === deneme.tur && zayifKonuDersleri.has(k.ders) && (k.durum === 'baslanmadi' || k.durum === 'calisiliyor') && !yanlisId.has(k.id) && acik(k))
    .sort((a, b) => puan(b) - puan(a))
    .map((konu) => ({ konu, neden: 'zayif' as const, adet: 0 }))

  const ilkYanlis = yanlislar.slice(0, 3)
  const sonuc = [...ilkYanlis, ...zayiflar.slice(0, enFazla - ilkYanlis.length)]
  if (sonuc.length < enFazla) sonuc.push(...yanlislar.slice(3, 3 + enFazla - sonuc.length))
  return sonuc.slice(0, enFazla)
}
