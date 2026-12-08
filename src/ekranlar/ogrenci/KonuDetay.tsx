// Konu detayı: geçmiş, doğru/yanlış, yanlış galerisi, kaynaklar, koç notları.

import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AltPanel, Bas, Damga } from '../../bilesenler/ortak'
import { EkBuyuk, EkKucuk, EkSatir, siteAdi, youtubeId } from '../../bilesenler/EkOnizleme'
import { kaydet, useVeri, yeniId } from '../../lib/depo'
import { acikKonu, konuYanlislari, useAyarlar } from '../../lib/hesap'
import { bugun, goreceli, noktali } from '../../lib/tarih'
import type { Ek, Kaynak, Konu, Yanlis } from '../../lib/tipler'
import { bittiMi, DURUM_YAZI, konuyuBitir } from './Konular'
import { VideoOynatici, VideoSatir } from '../../bilesenler/VideoOynatici'
import { useVideoVeri, type VideoOge } from '../../lib/videolar'
import '../../stiller/konular.css'
import '../../stiller/videolar.css'

const TIP_YAZI = { konu: 'konu', soru: 'soru', tekrar: 'tekrar', deneme: 'deneme' } as const

function sureYaz(dk: number): string {
  if (dk < 60) return `${dk} dk`
  const s = Math.floor(dk / 60), d = dk % 60
  return d ? `${s} sa ${d} dk` : `${s} sa`
}

const yanlisEkleri = (y: Yanlis): Ek[] => (Array.isArray(y.dosyalar) ? y.dosyalar : [])

type Panel =
  | { t: 'yanlis'; y: Yanlis }
  | { t: 'kaynak'; ek: Ek }
  | { t: 'link' }
  | { t: 'video'; video: VideoOge }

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

export default function KonuDetay() {
  const { id = '' } = useParams()
  const git = useNavigate()
  const v = useVeri()
  const ayarlar = useAyarlar()
  const [panel, setPanel] = useState<Panel | null>(null)
  const sonPanel = useRef<Panel | null>(null)
  if (panel) sonPanel.current = panel
  const [hepsi, setHepsi] = useState(false)
  const [url, setUrl] = useState('')
  const [baslik, setBaslik] = useState('')

  useEffect(() => { window.scrollTo(0, 0) }, [id])

  const konu: Konu | undefined = useMemo(() => v.Konular.find((k) => k.id === id), [v.Konular, id])

  const calismalar = useMemo(
    () => v.Calismalar.filter((c) => c.konu_id === id).sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0)),
    [v.Calismalar, id],
  )
  const ozet = useMemo(() => {
    let cozulen = 0, dogru = 0, sure = 0
    for (const c of calismalar) { cozulen += c.cozulen; dogru += c.dogru; sure += c.sure_dk }
    const { cozulenYanlis: yanlis, kayitliYanlis } = konuYanlislari(v, id)
    return { cozulen, dogru, yanlis, kayitliYanlis, sure, oran: dogru + yanlis > 0 ? Math.round((dogru / (dogru + yanlis)) * 100) : null }
  }, [calismalar, v.Calismalar, v.Yanlislar, id]) // eslint-disable-line react-hooks/exhaustive-deps

  const yanlislar = useMemo(
    () => v.Yanlislar.filter((y) => y.konu_id === id).sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0)),
    [v.Yanlislar, id],
  )
  const fotolar = useMemo(
    () => yanlislar.flatMap((y) => yanlisEkleri(y).filter((e) => e.tip === 'foto').map((ek) => ({ y, ek }))),
    [yanlislar],
  )
  const fotosuzlar = useMemo(() => yanlislar.filter((y) => !yanlisEkleri(y).some((e) => e.tip === 'foto')), [yanlislar])

  // Koçun YouTube kaynakları "Konu anlatımı" bölümünde üstte görünür; burada tekrar gösterilmez
  const kaynaklar = useMemo(() => v.Kaynaklar.filter((r) => r.konu_id === id && !(r.tip === 'youtube' && r.ekleyen === 'koc')), [v.Kaynaklar, id])
  const { konu: videosu, yuklendi: videoYuklendi } = useVideoVeri()
  const videolar = useMemo(() => videosu(id), [videosu, id])
  const notlar = useMemo(
    () => v.KocNotlari.filter((n) => n.hedef_tip === 'konu' && n.hedef === id).sort((a, b) => (a.tarih < b.tarih ? 1 : -1)),
    [v.KocNotlari, id],
  )

  // Görüntülenen koç notları okundu olur
  const okunmamis = notlar.filter((n) => !n.okundu_tarihi).map((n) => n.id).join(',')
  useEffect(() => {
    if (!okunmamis) return
    const simdi = new Date().toISOString()
    for (const nid of okunmamis.split(',')) kaydet('KocNotlari', { id: nid, okundu_tarihi: simdi })
  }, [okunmamis])

  if (!konu || !acikKonu(konu, ayarlar)) {
    return (
      <div className="sayfa">
        <div className="kd-ust">
          <Bas className="kd-geri" onClick={() => git('/konular')}>‹ Konular</Bas>
          <p className="baslik-el" style={{ marginTop: 24 }}>Bu konu bulunamadı</p>
        </div>
      </div>
    )
  }

  const bitti = bittiMi(konu)
  const tekrarVar = !!konu.sonraki_tekrar
  const tarihler = [
    konu.baslama_tarihi && `Başlangıç ${noktali(konu.baslama_tarihi)}`,
    konu.bitis_tarihi && `${konu.baslama_tarihi ? 'bitiş' : 'Bitiş'} ${noktali(konu.bitis_tarihi)}`,
  ].filter(Boolean).join(', ')
  const sinavDers = konu.ders.startsWith(konu.sinav) ? konu.ders : `${konu.sinav} ${konu.ders}`
  const gorunenCalisma = hepsi ? calismalar : calismalar.slice(0, 8)

  const bitmediSay = () => {
    const eski = { durum: konu.durum, bitis_tarihi: konu.bitis_tarihi, tekrar_asamasi: konu.tekrar_asamasi, sonraki_tekrar: konu.sonraki_tekrar }
    kaydet('Konular', { id: konu.id, durum: 'calisiliyor', bitis_tarihi: '', sonraki_tekrar: '', tekrar_asamasi: 0 })
    toast(`${konu.konu} tekrar çalışılıyor.`, { action: { label: 'Geri al', onClick: () => kaydet('Konular', { id: konu.id, ...eski }) } })
  }

  const gecerliUrl = (() => {
    const t = url.trim()
    if (!t) return ''
    const tam = /^https?:\/\//i.test(t) ? t : `https://${t}`
    try { const u = new URL(tam); return u.hostname.includes('.') ? tam : '' } catch { return '' }
  })()

  const linkKaydet = () => {
    if (!gecerliUrl) return
    const tip = youtubeId(gecerliUrl) ? 'youtube' : 'link'
    kaydet('Kaynaklar', {
      id: yeniId('r'), konu_id: konu.id, tip, url: gecerliUrl,
      baslik: baslik.trim() || siteAdi(gecerliUrl), ekleyen: 'ogrenci', tarih: bugun(), dosya_id: '',
    })
    setUrl(''); setBaslik(''); setPanel(null)
  }

  const gosterilen = sonPanel.current

  return (
    <div className="sayfa">
      <header className="kareli kd-ust">
        <Bas className="kd-geri" onClick={() => git('/konular')} aria-label="Konular listesine dön">‹ Konular</Bas>
        <div className="kucuk kd-sinav">{sinavDers}</div>
        <motion.h1 layoutId={`konu-${konu.id}`} className="kd-ad">
          {bitti ? <span className="fos yesil">{konu.konu}</span> : konu.konu}
        </motion.h1>
        <div className="kd-durum">
          <span>{DURUM_YAZI[konu.durum][0].toLocaleUpperCase('tr-TR') + DURUM_YAZI[konu.durum].slice(1)}{tarihler && <span className="kucuk">, {tarihler.replace(/^Başlangıç/, 'başlangıç').replace(/^Bitiş/, 'bitiş')}</span>}</span>
          {tekrarVar && <span className="fos sari">Sonraki tekrar {noktali(konu.sonraki_tekrar)}</span>}
        </div>
        <Damga goster={bitti} />
      </header>

      <div className="kd-ozet">
        <div><b>{ozet.cozulen}</b><small>çözülen</small></div>
        <div><b>{ozet.dogru}</b><small>doğru</small></div>
        <div><b>{ozet.yanlis}</b><small>yanlış</small></div>
        <div><b>{ozet.oran === null ? '-' : `%${ozet.oran}`}</b><small>doğruluk</small></div>
        <div><b className="kd-kucuk-sayi">{sureYaz(ozet.sure)}</b><small>süre</small></div>
      </div>

      <p className="kucuk" style={{ margin: '6px var(--kenar) 0' }}>{ozet.yanlis} yanlış (sorularda), {ozet.kayitliYanlis} kayıtlı yanlış soru</p>

      <div className="bolum"><h2>Konu anlatımı</h2><small>{videolar.length ? `${videolar.length} video` : ''}</small></div>
      {videolar.length > 0 ? (
        <ul className="cizgili vd-detay-liste kd-video-liste">
          {videolar.map((x) => (
            <li key={x.id}><VideoSatir video={x} onAc={() => setPanel({ t: 'video', video: x })} /></li>
          ))}
        </ul>
      ) : videoYuklendi && (
        <p className="kucuk" style={{ margin: '0 var(--kenar)' }}>Bu konu için video bulunamadı. Koçun ekleyebilir.</p>
      )}

      <div className="bolum"><h2>Çalışma geçmişi</h2><small>{calismalar.length ? `${calismalar.length} kayıt` : ''}</small></div>
      {calismalar.length === 0 ? (
        <p className="kucuk" style={{ margin: '0 var(--kenar)' }}>Bu konuda henüz çalışma kaydı yok.</p>
      ) : (
        <>
          <ul className="cizgili kd-liste">
            {gorunenCalisma.map((c) => (
              <li key={c.id} className="kd-gecmis">
                <span>{noktali(c.tarih)}</span>
                <span>{TIP_YAZI[c.tip] || c.tip}</span>
                <span>{sureYaz(c.sure_dk)}</span>
                {c.cozulen > 0 && <span className="kd-gecmis-detay">{c.cozulen} soru, {c.dogru} D {c.yanlis} Y</span>}
              </li>
            ))}
          </ul>
          {calismalar.length > 8 && !hepsi && <Bas className="kd-hepsi" onClick={() => setHepsi(true)}>Hepsini göster ({calismalar.length})</Bas>}
        </>
      )}

      <div className="bolum"><h2>Yanlışlar</h2><small>{yanlislar.length ? `${yanlislar.filter((y) => !y.cozuldu).length} çözülmedi` : ''}</small></div>
      {yanlislar.length === 0 && <p className="kucuk" style={{ margin: '0 var(--kenar)' }}>Bu konuda kayıtlı yanlış yok.</p>}
      {fotolar.length > 0 && (
        <div className="kd-izgara">
          {fotolar.map(({ y, ek }) => (
            <Bas key={ek.id} className="kd-izgara-oge" aria-label="Yanlış soruyu aç" onClick={() => setPanel({ t: 'yanlis', y })}>
              <EkKucuk ek={ek} />
              <span className="kd-izgara-etiket"><span className={`fos ${y.cozuldu ? 'yesil' : 'kirmizi'}`}>{y.cozuldu ? 'çözüldü' : 'çözülmedi'}</span></span>
            </Bas>
          ))}
        </div>
      )}
      {fotosuzlar.length > 0 && (
        <ul className="cizgili kd-liste" style={{ marginTop: fotolar.length ? 14 : 0 }}>
          {fotosuzlar.map((y) => (
            <li key={y.id}>
              <Bas className="kd-yanlis-satir" onClick={() => setPanel({ t: 'yanlis', y })}>
                <span>{noktali(y.tarih)}{y.sebep ? `, ${y.sebep}` : ''}</span>
                <span className="kucuk"><span className={`fos ${y.cozuldu ? 'yesil' : 'kirmizi'}`}>{y.cozuldu ? 'çözüldü' : 'çözülmedi'}</span></span>
              </Bas>
            </li>
          ))}
        </ul>
      )}

      <div className="bolum"><h2>Kaynaklar</h2><small>{kaynaklar.length ? `${kaynaklar.length}` : ''}</small></div>
      {kaynaklar.length > 0 && (
        <ul className="cizgili kd-liste">
          {kaynaklar.map((r) => {
            const ek = kaynaktanEk(r)
            const panelde = r.tip === 'youtube' || r.tip === 'foto'
            return (
              <li key={r.id} className="kd-kaynak">
                {panelde ? (
                  <Bas className="kd-kaynak-bas" onClick={() => setPanel({ t: 'kaynak', ek })}>
                    <span>{ek.ad || r.url || 'Kaynak'}</span>
                    <span className="kucuk">{r.tip === 'youtube' ? 'YouTube' : 'Foto'}</span>
                  </Bas>
                ) : (
                  <EkSatir ek={ek} />
                )}
                {r.ekleyen === 'koc' && <span className="kd-koc-etiket">koç ekledi</span>}
              </li>
            )
          })}
        </ul>
      )}
      <Bas className="kd-link-ekle" onClick={() => setPanel({ t: 'link' })}>Link ekle</Bas>

      {notlar.length > 0 && (
        <>
          <div className="bolum"><h2>Koçtan notlar</h2></div>
          <ul className="cizgili kd-liste">
            {notlar.map((n) => (
              <li key={n.id} className="kd-not">
                <p>{n.metin}</p>
                <small>Koç, {goreceli(n.tarih)}</small>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="kd-eylemler">
        {bitti ? (
          <Bas className="dugme sade" onClick={bitmediSay}>Bitmedi say</Bas>
        ) : (
          <Bas className="dugme dolu" onClick={() => konuyuBitir(konu, ayarlar)}>Bitti say</Bas>
        )}
        <Bas className="dugme sade" onClick={() => git(`/sayac?konu=${konu.id}`)}>Odak sayacını başlat</Bas>
      </div>

      <AltPanel acik={panel?.t === 'yanlis'} kapat={() => setPanel(null)} baslik="Yanlış soru">
        {gosterilen?.t === 'yanlis' && (
          <div>
            <div className="kd-panel-foto">
              {yanlisEkleri(gosterilen.y).map((ek) => <EkBuyuk key={ek.id} ek={ek} />)}
            </div>
            <div className="kd-panel-bilgi">
              <div className="kd-panel-etiketler">
                <span className={`fos ${gosterilen.y.cozuldu ? 'yesil' : 'kirmizi'}`}>{gosterilen.y.cozuldu ? 'çözüldü' : 'çözülmedi'}</span>
                <span className="kucuk">{noktali(gosterilen.y.tarih)}</span>
              </div>
              {gosterilen.y.sebep && <div>Sebep: {gosterilen.y.sebep}</div>}
              {gosterilen.y.kaynak_adi && <div className="kucuk">Kaynak: {gosterilen.y.kaynak_adi}</div>}
              {gosterilen.y.not && <div>{gosterilen.y.not}</div>}
              {gosterilen.y.koc_yorumu && (
                <div>
                  <span className="kucuk">Koç yorumu</span>
                  <div className="el">{gosterilen.y.koc_yorumu}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </AltPanel>

      <AltPanel acik={panel?.t === 'video'} kapat={() => setPanel(null)} baslik={konu.konu}>
        {gosterilen?.t === 'video' && <VideoOynatici video={gosterilen.video} konuId={konu.id} />}
      </AltPanel>

      <AltPanel acik={panel?.t === 'kaynak'} kapat={() => setPanel(null)} baslik={gosterilen?.t === 'kaynak' ? gosterilen.ek.ad || 'Kaynak' : 'Kaynak'}>
        {gosterilen?.t === 'kaynak' && <EkBuyuk ek={gosterilen.ek} />}
      </AltPanel>

      <AltPanel acik={panel?.t === 'link'} kapat={() => setPanel(null)} baslik="Link ekle">
        <form className="kd-panel-alan" onSubmit={(e) => { e.preventDefault(); linkKaydet() }}>
          <label>
            Adres
            <input name="url" type="url" inputMode="url" autoComplete="off" autoCapitalize="off" placeholder="youtube.com/..." value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <label>
            Başlık
            <input name="baslik" autoComplete="off" placeholder="Konu anlatımı" value={baslik} onChange={(e) => setBaslik(e.target.value)} />
          </label>
          <Bas className="dugme dolu" disabled={!gecerliUrl} onClick={linkKaydet}>Ekle</Bas>
        </form>
      </AltPanel>
    </div>
  )
}
