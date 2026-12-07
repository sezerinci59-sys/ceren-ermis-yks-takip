// Konu anlatımı videoları: önceden seçilmiş YouTube videoları (src/veri/videolar.json, ayrı pakette yüklenir)
// ve koçun eklediği YouTube kaynakları. İzlenme takibi Calismalar'a "video:<id>" notlu satır olarak düşer.

import { useEffect, useMemo, useState } from 'react'
import { youtubeId } from '../bilesenler/EkOnizleme'
import { kaydet, useVeri, yeniId } from './depo'
import { bugun } from './tarih'
import type { Calisma, Kaynak } from './tipler'

export interface VideoOge {
  id: string
  baslik: string
  kanal: string
  sure_sn?: number
  izlenme?: number
  begeni?: number
  /** Koçun eklediği kaynak mı */
  koc?: boolean
}

type Harita = Record<string, VideoOge[]>

let onbellek: Harita | null = null
let yukleniyor: Promise<Harita> | null = null

function yukle(): Promise<Harita> {
  if (onbellek) return Promise.resolve(onbellek)
  if (!yukleniyor) {
    yukleniyor = import('../veri/videolar.json')
      .then((m) => {
        const ham = ((m as { default?: unknown }).default ?? m) as Record<string, unknown>
        const h: Harita = {}
        for (const [konuId, liste] of Object.entries(ham || {})) {
          if (!Array.isArray(liste)) continue
          const temiz = liste.filter((x): x is VideoOge => !!x && typeof (x as VideoOge).id === 'string' && !!(x as VideoOge).id)
          if (temiz.length) h[konuId] = temiz.slice(0, 3)
        }
        onbellek = h
        return h
      })
      .catch(() => { onbellek = {}; return onbellek })
  }
  return yukleniyor
}

/** Koçun bir konuya eklediği YouTube kaynakları, video öğesi olarak */
function kocVideolari(kaynaklar: Kaynak[], konuId: string): VideoOge[] {
  const sonuc: VideoOge[] = []
  for (const r of kaynaklar) {
    if (r.konu_id !== konuId || r.tip !== 'youtube' || r.ekleyen !== 'koc' || !r.url) continue
    const id = youtubeId(r.url)
    if (!id) continue
    sonuc.push({ id, baslik: r.baslik || 'Video', kanal: '', koc: true })
  }
  return sonuc
}

/** Tüm konuların videoları: (konuId) => liste. yuklendi false iken liste sadece koç kaynaklarını içerir. */
export function useVideoVeri(): { konu: (konuId: string) => VideoOge[]; yuklendi: boolean } {
  const v = useVeri()
  const [harita, setHarita] = useState<Harita | null>(onbellek)
  useEffect(() => {
    if (harita) return
    let iptal = false
    yukle().then((h) => { if (!iptal) setHarita(h) })
    return () => { iptal = true }
  }, [harita])
  return useMemo(() => {
    const koc = new Map<string, VideoOge[]>()
    for (const r of v.Kaynaklar) {
      if (r.tip !== 'youtube' || r.ekleyen !== 'koc') continue
      if (!koc.has(r.konu_id)) koc.set(r.konu_id, kocVideolari(v.Kaynaklar, r.konu_id))
    }
    return {
      yuklendi: !!harita,
      konu: (konuId: string) => {
        const k = koc.get(konuId) || []
        const h = harita?.[konuId] || []
        // Aynı video hem koçta hem listede varsa bir kez göster (koçunki üstte)
        return [...k, ...h.filter((x) => !k.some((y) => y.id === x.id))]
      },
    }
  }, [harita, v.Kaynaklar])
}

export function useKonuVideolari(konuId: string): VideoOge[] {
  const { konu } = useVideoVeri()
  return useMemo(() => konu(konuId), [konu, konuId])
}

/* ---------- İzlenme takibi ---------- */

export function izlenenVideolar(calismalar: Calisma[]): Set<string> {
  const s = new Set<string>()
  for (const c of calismalar) if (c.not && c.not.startsWith('video:')) s.add(c.not.slice(6))
  return s
}

export function useIzlenenler(): Set<string> {
  const v = useVeri()
  return useMemo(() => izlenenVideolar(v.Calismalar), [v.Calismalar])
}

/** Öğrenci "İzledim" dedi: Calismalar'a satır ekler */
export function videoIzledim(video: VideoOge, konuId: string, planId = '') {
  kaydet('Calismalar', {
    id: yeniId('c'), tarih: bugun(), konu_id: konuId, plan_id: planId, tip: 'konu',
    sure_dk: video.sure_sn ? Math.round(video.sure_sn / 60) : 0,
    cozulen: 0, dogru: 0, yanlis: 0, bos: 0, not: `video:${video.id}`,
  })
}

/** Konunun ilk izlenmemiş videosu (hepsi izlendiyse undefined) */
export function ilkIzlenmemis(liste: VideoOge[], izlenen: Set<string>): VideoOge | undefined {
  return liste.find((x) => !izlenen.has(x.id))
}

/* ---------- Biçim ---------- */

const ondalik = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 })

/** 947045 -> "947 B", 1292034 -> "1,3 Mn" */
export function kisaSayi(n: number): string {
  if (n < 1000) return String(n)
  if (n < 1_000_000) {
    const b = n / 1000
    if (Math.round(b) < 1000) return `${b < 10 ? ondalik(b) : Math.round(b)} B`
  }
  const m = n / 1_000_000
  return `${m < 10 ? ondalik(m) : Math.round(m)} Mn`
}

/** 2100 sn -> "35 dk", 6780 -> "1 sa 53 dk" */
export function sureYazi(sn: number): string {
  const dk = Math.max(1, Math.round(sn / 60))
  if (dk < 60) return `${dk} dk`
  const s = Math.floor(dk / 60), d = dk % 60
  return d ? `${s} sa ${d} dk` : `${s} sa`
}

export const kucukResimAdresi = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
