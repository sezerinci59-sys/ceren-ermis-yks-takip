// Koç: konulara kaynak ekle (PDF, video, YouTube, link) ve tüm kaynakları gör.

import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { EkBuyuk, EkSatir, siteAdi, youtubeId } from '../../bilesenler/EkOnizleme'
import { dosyaKuyrugaEkle, kaydet, sil, useVeri, yeniId } from '../../lib/depo'
import { acikKonu, useAyarlar } from '../../lib/hesap'
import { bugun, noktali, trSirala } from '../../lib/tarih'
import type { Ek, Kaynak } from '../../lib/tipler'
import { KonuSecici } from './Notlar'
import '../../stiller/koc-sayfalar.css'

type EkleTip = 'pdf' | 'video' | 'youtube' | 'link'
const MB = 1024 * 1024
const PDF_SINIR = 20 * MB
const VIDEO_SINIR = 25 * MB
const TIPLER: { id: EkleTip; ad: string }[] = [
  { id: 'pdf', ad: 'PDF' }, { id: 'video', ad: 'Video' }, { id: 'youtube', ad: 'YouTube linki' }, { id: 'link', ad: 'Diğer link' },
]
const TIP_YAZI: Record<string, string> = { pdf: 'PDF', video: 'Video', youtube: 'YouTube', link: 'Link', foto: 'Foto' }

const mbYaz = (b: number) => `${(b / MB).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB`

function kaynaktanEk(r: Kaynak): Ek {
  const yerel = r.dosya_id.startsWith('yerel:')
  return {
    id: yerel ? r.dosya_id.slice(6) : r.id,
    tip: r.tip,
    drive_id: r.dosya_id && !yerel ? r.dosya_id : undefined,
    url: r.url || undefined,
    ad: r.baslik || undefined,
  }
}

function linkDuzelt(t: string): string {
  const s = t.trim()
  if (!s) return ''
  const tam = /^https?:\/\//i.test(s) ? s : `https://${s}`
  try { const u = new URL(tam); return u.hostname.includes('.') ? tam : '' } catch { return '' }
}

export default function Kaynaklar() {
  const v = useVeri()
  const ayarlar = useAyarlar()

  const [konuId, setKonuId] = useState('')
  const [tip, setTip] = useState<EkleTip>('pdf')
  const [baslik, setBaslik] = useState('')
  const [dosya, setDosya] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [uyari, setUyari] = useState('')
  const dosyaRef = useRef<HTMLInputElement>(null)

  const [dersSuz, setDersSuz] = useState('')
  const [ekleyenSuz, setEkleyenSuz] = useState<'' | 'koc' | 'ogrenci'>('')
  const [oynayan, setOynayan] = useState<string | null>(null)
  const [silOnay, setSilOnay] = useState<string | null>(null)

  const dosyaTipi = tip === 'pdf' || tip === 'video'
  const gecerliUrl = linkDuzelt(url)
  const hazir = !!konuId && (dosyaTipi ? !!dosya : !!gecerliUrl)

  const tipDegis = (t: EkleTip) => { setTip(t); setDosya(null); setUrl(''); setUyari(''); if (dosyaRef.current) dosyaRef.current.value = '' }

  const dosyaSec = (f: File | undefined) => {
    setUyari('')
    if (!f) return
    if (tip === 'pdf') {
      if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) { setUyari('Bu bir PDF dosyası gibi görünmüyor.'); return }
      if (f.size > PDF_SINIR) { setUyari(`PDF en fazla 20 MB olabilir. Bu dosya ${mbYaz(f.size)}.`); return }
    } else {
      if (!f.type.startsWith('video/')) { setUyari('Bu bir video dosyası gibi görünmüyor.'); return }
      if (f.size > VIDEO_SINIR) { setUyari(`Video en fazla 25 MB olabilir. Bu dosya ${mbYaz(f.size)}. Daha büyük videoyu Drive'a ya da YouTube'a yükleyip linkini yapıştır.`); return }
    }
    setDosya(f)
    if (!baslik.trim()) setBaslik(f.name.replace(/\.[^.]+$/, ''))
  }

  const ekle = () => {
    if (!hazir) return
    const id = yeniId('r')
    if (dosyaTipi && dosya) {
      kaydet('Kaynaklar', { id, konu_id: konuId, tip, dosya_id: '', url: '', baslik: baslik.trim() || dosya.name, ekleyen: 'koc', tarih: bugun() })
      dosyaKuyrugaEkle(dosya, { ekId: id, sekme: 'Kaynaklar', satirId: id, klasor: 'kaynaklar', ad: dosya.name })
    } else {
      const yt = !!youtubeId(gecerliUrl)
      if (tip === 'youtube' && !yt) { setUyari('Bu bir YouTube linki gibi görünmüyor. Başka bir link ise "Diğer link"i seç.'); return }
      kaydet('Kaynaklar', { id, konu_id: konuId, tip: yt ? 'youtube' : 'link', dosya_id: '', url: gecerliUrl, baslik: baslik.trim() || siteAdi(gecerliUrl), ekleyen: 'koc', tarih: bugun() })
    }
    setBaslik(''); setDosya(null); setUrl(''); setUyari('')
    if (dosyaRef.current) dosyaRef.current.value = ''
    toast('Kaynak eklendi. Öğrenci konuda ve Bugün ekranında görecek.')
  }

  // Listeleme
  const konuSirasi = useMemo(() => new Map(v.Konular.map((k, i) => [k.id, i])), [v.Konular])
  const dersler = useMemo(() => [...new Set(v.Konular.filter((k) => acikKonu(k, ayarlar)).map((k) => k.ders))], [v.Konular, ayarlar])
  const gruplar = useMemo(() => {
    const m = new Map<string, Kaynak[]>()
    for (const r of v.Kaynaklar) {
      const k = v.Konular.find((x) => x.id === r.konu_id)
      if (dersSuz && k?.ders !== dersSuz) continue
      if (ekleyenSuz && r.ekleyen !== ekleyenSuz) continue
      if (!m.has(r.konu_id)) m.set(r.konu_id, [])
      m.get(r.konu_id)!.push(r)
    }
    for (const l of m.values()) l.sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0))
    return [...m.entries()].sort((a, b) => (konuSirasi.get(a[0]) ?? 9999) - (konuSirasi.get(b[0]) ?? 9999) || trSirala(a[0], b[0]))
  }, [v.Kaynaklar, v.Konular, dersSuz, ekleyenSuz, konuSirasi])

  return (
    <div className="koc-sayfa ks ks-dar">
      <div className="koc-baslik">
        <h1>Kaynaklar</h1>
        <span className="kucuk">{v.Kaynaklar.length ? `${v.Kaynaklar.length} kaynak` : ''}</span>
      </div>

      <section>
        <div className="bolum" style={{ marginTop: 6 }}><h2>Konuya kaynak ekle</h2></div>
        <div className="ks-form-satir">
          <KonuSecici deger={konuId} degis={setKonuId} />
        </div>

        <div className="secim ks-form-satir" role="group" aria-label="Kaynak türü">
          {TIPLER.map((t) => <Bas key={t.id} aria-pressed={tip === t.id} onClick={() => tipDegis(t.id)}>{t.ad}</Bas>)}
        </div>

        {dosyaTipi ? (
          <div className="ks-form-satir">
            <div className="ks-dosya-sec">
              <Bas className="dugme sade" onClick={() => dosyaRef.current?.click()}>{tip === 'pdf' ? 'PDF seç' : 'Video seç'}</Bas>
              <span className="kucuk">{dosya ? `${dosya.name}, ${mbYaz(dosya.size)}` : tip === 'pdf' ? 'En fazla 20 MB.' : 'En fazla 25 MB.'}</span>
              <input
                ref={dosyaRef} type="file" hidden
                accept={tip === 'pdf' ? 'application/pdf,.pdf' : 'video/*'}
                onChange={(e) => dosyaSec(e.target.files?.[0])}
              />
            </div>
            {tip === 'video' && <p className="ks-aciklama">Daha büyük videoyu Drive'a ya da YouTube'a yükleyip linkini yapıştır.</p>}
          </div>
        ) : (
          <label className="ks-form-satir" style={{ display: 'block' }}>
            <span className="kucuk">{tip === 'youtube' ? 'YouTube linki' : 'Link'}</span>
            <input
              value={url} onChange={(e) => { setUrl(e.target.value); setUyari('') }} inputMode="url" autoComplete="off"
              placeholder={tip === 'youtube' ? 'https://www.youtube.com/watch?v=...' : 'https://...'}
              onKeyDown={(e) => e.key === 'Enter' && ekle()}
            />
          </label>
        )}

        <label className="ks-form-satir" style={{ display: 'block' }}>
          <span className="kucuk">Başlık, istersen</span>
          <input value={baslik} onChange={(e) => setBaslik(e.target.value)} placeholder="Örneğin Limit konu anlatımı" onKeyDown={(e) => e.key === 'Enter' && ekle()} />
        </label>
        <div className="ks-hata" role="alert">{uyari}</div>
        <Bas className="dugme dolu" disabled={!hazir} onClick={ekle}>Konuya ekle</Bas>
        {!konuId && <span className="kucuk" style={{ marginLeft: 14 }}>Önce konuyu seç.</span>}
      </section>

      <div className="bolum"><h2>Eklenen kaynaklar</h2></div>
      <div className="ks-suzgec">
        <label>
          <span className="kucuk">Ders</span>
          <select value={dersSuz} onChange={(e) => setDersSuz(e.target.value)} aria-label="Derse göre süz">
            <option value="">Hepsi</option>
            {dersler.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <div>
          <span className="kucuk">Ekleyen</span>
          <div className="secim" role="group" aria-label="Ekleyene göre süz">
            {([['', 'Hepsi'], ['koc', 'Koç'], ['ogrenci', 'Öğrenci']] as const).map(([id, ad]) => (
              <Bas key={id} aria-pressed={ekleyenSuz === id} onClick={() => setEkleyenSuz(id)}>{ad}</Bas>
            ))}
          </div>
        </div>
      </div>

      {gruplar.length === 0 ? (
        <p className="ks-bos">{v.Kaynaklar.length ? 'Bu süzgece uyan kaynak yok.' : 'Henüz kaynak eklenmedi. Yukarıdan bir konuya PDF, video ya da link ekleyebilirsin.'}</p>
      ) : (
        gruplar.map(([kid, liste]) => {
          const k = v.Konular.find((x) => x.id === kid)
          return (
            <div className="ks-grup" key={kid}>
              <h3>{k ? k.konu : 'Konusu silinmiş'}<small>{k ? `${k.sinav}, ${k.ders}` : ''}</small></h3>
              <ul className="cizgili">
                {liste.map((r) => {
                  const ek = kaynaktanEk(r)
                  const yt = r.tip === 'youtube'
                  return (
                    <li key={r.id} className="ks-kaynak">
                      {yt ? (
                        <Bas className="ks-kaynak-ac" aria-expanded={oynayan === r.id} onClick={() => setOynayan(oynayan === r.id ? null : r.id)}>
                          <span>{ek.ad || r.url}</span>
                          <span className="kucuk">{oynayan === r.id ? 'YouTube, kapat' : 'YouTube, oynat'}</span>
                        </Bas>
                      ) : (
                        <EkSatir ek={ek} />
                      )}
                      <span className="ks-kaynak-meta"><span className={r.ekleyen === 'koc' ? 'ks-kaynak-etiket' : ''}>{r.ekleyen === 'koc' ? 'koç' : 'öğrenci'}</span>, {noktali(r.tarih)}{!yt && r.tip !== 'link' ? `, ${TIP_YAZI[r.tip] || ''}` : ''}</span>
                      <span>
                        {silOnay === r.id ? (
                          <>
                            <Bas className="ks-metin-dugme evet" onClick={() => { sil('Kaynaklar', r.id); setSilOnay(null); toast('Kaynak silindi.') }}>Evet, sil</Bas>
                            <Bas className="ks-metin-dugme" onClick={() => setSilOnay(null)}>Vazgeç</Bas>
                          </>
                        ) : (
                          <Bas className="ks-metin-dugme" onClick={() => setSilOnay(r.id)} aria-label={`${r.baslik || 'Kaynağı'} sil`}>Sil</Bas>
                        )}
                      </span>
                      {yt && oynayan === r.id && <div className="ks-kaynak-oynat"><EkBuyuk ek={ek} /></div>}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })
      )}
    </div>
  )
}
