// Geliştirme kutusu: uygulamada eksik ya da değişmesi istenenler; yazı, fotoğraf, video.
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { EkKucuk } from '../../bilesenler/EkOnizleme'
import { dosyaKuyrugaEkle, kaydet, useDurum, useVeri, yeniId } from '../../lib/depo'
import { kucult } from '../../lib/gorsel'
import { planIstegi } from '../../lib/planIstek'
import { goreceli } from '../../lib/tarih'
import type { Ek, Istek } from '../../lib/tipler'
import '../../stiller/ogrenci-ayarlar.css'

const VIDEO_SINIR = 25 * 1024 * 1024
interface Secilen { id: string; dosya: File; adres: string; video: boolean }

function Durum({ i }: { i: Istek }) {
  if (i.durum === 'yapildi') return <span className="fos yesil">yapıldı</span>
  if (i.durum === 'olmaz') return <span>olmayacak</span>
  if (i.durum === 'okundu') return <span>okundu</span>
  return <span>gönderildi</span>
}

export default function Gelistirme() {
  const v = useVeri()
  const dosyaAcik = useDurum().surum !== null // eski sunucu kodu dosya kabul etmiyor
  const [metin, setMetin] = useState('')
  const [secilen, setSecilen] = useState<Secilen[]>([])
  const [uyari, setUyari] = useState('')
  const [gidiyor, setGidiyor] = useState(false)
  const girdi = useRef<HTMLInputElement>(null)
  const adresler = useRef<string[]>([])
  useEffect(() => () => adresler.current.forEach((a) => URL.revokeObjectURL(a)), [])
  const istekler = useMemo(() => v.Istekler.filter((i) => !planIstegi(i)).sort((x, y) => (x.tarih < y.tarih ? 1 : -1)), [v.Istekler])

  function sec(liste: FileList | null) {
    setUyari('')
    const yeni: Secilen[] = []
    for (const f of Array.from(liste || [])) {
      const video = f.type.startsWith('video/')
      if (!video && !f.type.startsWith('image/')) continue
      if (video && f.size > VIDEO_SINIR) { setUyari('Bu video çok büyük (25 MB sınırı var). Daha kısa bir video çek.'); continue }
      const adres = URL.createObjectURL(f)
      adresler.current.push(adres)
      yeni.push({ id: yeniId('e'), dosya: f, adres, video })
    }
    setSecilen((s) => [...s, ...yeni])
  }

  async function gonder() {
    const m = metin.trim()
    if ((!m && !secilen.length) || gidiyor) return
    setGidiyor(true)
    const id = yeniId('i')
    const dosyalar: Ek[] = secilen.map((s) => ({ id: s.id, tip: s.video ? 'video' : 'foto', ad: s.dosya.name || (s.video ? 'Video' : 'Fotoğraf'), yukleniyor: true }))
    try {
      const bloblar = await Promise.all(secilen.map((s) => (s.video ? s.dosya : kucult(s.dosya))))
      kaydet('Istekler', { id, tarih: new Date().toISOString(), metin: m, durum: 'yeni', cevap: '', dosyalar })
      for (let k = 0; k < bloblar.length; k++) {
        await dosyaKuyrugaEkle(bloblar[k], { ekId: dosyalar[k].id, sekme: 'Istekler', satirId: id, klasor: 'istekler', ad: dosyalar[k].ad! })
      }
      setMetin(''); setSecilen([])
      toast('Gönderildi')
    } finally { setGidiyor(false) }
  }

  return (
    <div className="sayfa o-ayar">
      <header className="ust kareli"><h1 className="baslik-el">Geliştirme</h1></header>
      <div className="o-istek-form o-gelistirme">
        <p className="kucuk">Uygulamada eksik gördüğün ya da değişmesini istediğin şeyi yaz. İstersen ekran görüntüsü ya da video ekle.</p>
        <textarea rows={4} value={metin} onChange={(e) => setMetin(e.target.value)} aria-label="Ne değişsin?" placeholder="Örneğin sayaçta mola sesi olsun" />
        {secilen.length > 0 && (
          <ul className="o-ekler">
            {secilen.map((s) => (
              <li key={s.id}>
                {s.video ? <video src={s.adres} muted playsInline preload="metadata" /> : <img src={s.adres} alt={s.dosya.name} />}
                <Bas className="kucuk" onClick={() => setSecilen((l) => l.filter((x) => x.id !== s.id))}>çıkar</Bas>
              </li>
            ))}
          </ul>
        )}
        {uyari && <p className="kucuk o-uyari" role="alert">{uyari}</p>}
        {dosyaAcik && <Bas className="dugme sade" onClick={() => girdi.current?.click()}>Fotoğraf ya da video ekle</Bas>}
        <input ref={girdi} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { sec(e.target.files); e.target.value = '' }} />
        <Bas className="dugme dolu" disabled={(!metin.trim() && !secilen.length) || gidiyor} onClick={() => { void gonder() }}>Gönder</Bas>
      </div>
      {istekler.length > 0 && (
        <>
          <div className="bolum"><h2>Gönderdiklerin</h2></div>
          <ul className="cizgili o-istekler">
            {istekler.map((i) => (
              <li key={i.id}>
                {i.metin && <p>{i.metin}</p>}
                {i.dosyalar.length > 0 && <div className="o-ekler">{i.dosyalar.map((e) => <EkKucuk key={e.id} ek={e} />)}</div>}
                <small className="kucuk"><span>{goreceli(i.tarih)}</span><Durum i={i} /></small>
                {i.cevap && <p className="o-cevap el">{i.cevap}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
