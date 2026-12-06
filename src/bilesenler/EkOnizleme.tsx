// Bir eki (foto, pdf, video, YouTube, link) gösterir.
// Yükleme bitmemişse telefondaki yerel kopyadan önizler.

import { useEffect, useState } from 'react'
import { driveAdres, kucukResim } from '../lib/api'
import { yerelDosya } from '../lib/depo'
import type { Ek } from '../lib/tipler'

/** YouTube adresinden video kimliği */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname === 'youtu.be') return u.pathname.slice(1) || null
    if (u.hostname.endsWith('youtube.com')) {
      if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/')) return u.pathname.split('/')[2] || null
      return u.searchParams.get('v')
    }
  } catch { /* geçersiz adres */ }
  return null
}

/** Linkin site adı: "www.khanacademy.org" -> "khanacademy.org" */
export function siteAdi(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

/** Ek için gösterilecek adres: Drive küçük resmi ya da yerel blob adresi */
export function useEkAdresi(ek: Pick<Ek, 'id' | 'drive_id'> | null, en = 1200): string | null {
  const [yerel, setYerel] = useState<string | null>(null)
  const driveId = ek?.drive_id
  const ekId = ek?.id
  useEffect(() => {
    if (!ekId || driveId) return
    let adres: string | null = null
    let iptal = false
    yerelDosya(ekId).then((b) => {
      if (iptal || !b) return
      adres = URL.createObjectURL(b)
      setYerel(adres)
    })
    return () => { iptal = true; if (adres) URL.revokeObjectURL(adres) }
  }, [ekId, driveId])
  if (!ek) return null
  return driveId ? kucukResim(driveId, en) : yerel
}

/** Küçük resim (ızgara/galeri için). Foto dışındaki tiplerde sade etiket. */
export function EkKucuk({ ek, className = '' }: { ek: Ek; className?: string }) {
  const adres = useEkAdresi(ek.tip === 'foto' ? ek : null, 600)
  if (ek.tip === 'foto') {
    return (
      <span className={`ek-kucuk ${className}`}>
        {adres ? <img src={adres} alt={ek.ad || 'Soru fotoğrafı'} loading="lazy" decoding="async" /> : <span className="ek-kucuk-bos" />}
        {ek.yukleniyor && !ek.drive_id && <span className="ek-yukleniyor" aria-label="yükleniyor" />}
      </span>
    )
  }
  const etiket = ek.tip === 'pdf' ? 'PDF' : ek.tip === 'video' ? 'Video' : ek.tip === 'youtube' ? 'YouTube' : 'Link'
  return <span className={`ek-kucuk ek-etiket ${className}`}>{etiket}</span>
}

/** Büyük gösterim: foto tam, YouTube oynatıcı, PDF/video/link sade satır */
export function EkBuyuk({ ek }: { ek: Ek }) {
  const adres = useEkAdresi(ek.tip === 'foto' || ek.tip === 'video' || ek.tip === 'pdf' ? ek : null, 1600)
  if (ek.tip === 'foto') return adres ? <img className="ek-buyuk-foto" src={adres} alt={ek.ad || 'Soru fotoğrafı'} /> : <div className="ek-buyuk-bos" />
  if (ek.tip === 'youtube' && ek.url) {
    const id = youtubeId(ek.url)
    if (id) {
      return (
        <div className="ek-youtube">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}`}
            title={ek.ad || 'YouTube videosu'}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      )
    }
  }
  if (ek.tip === 'video' && !ek.drive_id && adres) return <video className="ek-buyuk-foto" src={adres} controls playsInline />
  const href = ek.url || (ek.drive_id ? driveAdres(ek.drive_id) : adres || undefined)
  return <EkSatir ek={ek} href={href} />
}

export function EkSatir({ ek, href }: { ek: Ek; href?: string }) {
  const url = href || ek.url || (ek.drive_id ? driveAdres(ek.drive_id) : undefined)
  const tur = ek.tip === 'pdf' ? 'PDF' : ek.tip === 'video' ? 'Video' : ek.tip === 'youtube' ? 'YouTube' : url ? siteAdi(url) : ''
  return (
    <a className="ek-satir" href={url} target="_blank" rel="noreferrer">
      <span>{ek.ad || url || 'Dosya'}</span>
      <span className="kucuk">{tur}{ek.yukleniyor && !ek.drive_id ? ', yükleniyor' : ''}</span>
    </a>
  )
}
