// Yanlış ekle: en sık kullanılan ekran. Hızlı mod (konu, sayılar, kaydet) ve detaylı mod (foto, kaynak, sebep, not).

import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bas, SayiGir, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { youtubeId, siteAdi } from '../../bilesenler/EkOnizleme'
import { acikKonu, net, netYaz, useAyarlar, yanlisIlkTekrar } from '../../lib/hesap'
import { dosyaKuyrugaEkle, kaydet, titret, useDurum, useVeri, yeniId } from '../../lib/depo'
import { kucult } from '../../lib/gorsel'
import { aramaMetni, bugun } from '../../lib/tarih'
import type { DosyaTip, Ek, Konu, PlanBlok, YanlisKaynak, YanlisSebep } from '../../lib/tipler'
import '../../stiller/yanlis.css'

const MOD_ANAHTAR = 'yks-yanlis-mod'
type Mod = 'hizli' | 'detayli'

const MB = 1024 * 1024
const PDF_SINIR = 20 * MB
const VIDEO_SINIR = 25 * MB

const KAYNAKLAR: YanlisKaynak[] = ['deneme', 'test kitabı', 'diğer']
const SEBEPLER: YanlisSebep[] = ['bilgi eksiği', 'dikkatsizlik', 'süre', 'yanlış okuma']

const konuAdi = (k: Konu) => `${k.ders}, ${k.konu}`

/** Formda bekleyen ek: önizleme yerel adresten, dosya kaydedilince kuyruğa girer */
interface YerelEk {
  id: string
  tip: DosyaTip
  ad: string
  url?: string
  onizleme?: string
  blob?: Promise<Blob> | Blob
}

const ETIKET: Record<DosyaTip, string> = { foto: 'Foto', pdf: 'PDF', video: 'Video', youtube: 'YouTube', link: 'Link' }

function modOku(): Mod {
  try { return localStorage.getItem(MOD_ANAHTAR) === 'detayli' ? 'detayli' : 'hizli' } catch { return 'hizli' }
}

function uzantiDegistir(ad: string, tur: string) {
  const uz = tur === 'image/webp' ? 'webp' : tur === 'image/jpeg' ? 'jpg' : ''
  if (!uz) return ad
  return ad.replace(/\.[^.]+$/, '') + '.' + uz
}

/** Bugünün yayınlanmış bloklarından şu an süren ya da en son biten (60 dk içinde) bloğun konusu */
function simdikiBlokKonusu(plan: PlanBlok[]): string {
  const simdi = new Date()
  const dk = simdi.getHours() * 60 + simdi.getMinutes()
  const sa = (x: string) => { const [h, m] = x.split(':').map(Number); return h * 60 + (m || 0) }
  const gun = bugun()
  const adaylar = plan
    .filter((b) => b.tarih === gun && b.yayinlandi && b.konu_id && b.durum !== 'atlandi' && b.tip !== 'deneme' && b.tip !== 'analiz')
    .filter((b) => sa(b.baslangic_saati) <= dk + 5 && dk <= sa(b.bitis_saati) + 60)
    .sort((x, y) => sa(y.baslangic_saati) - sa(x.baslangic_saati))
  return adaylar[0]?.konu_id ?? ''
}

export default function YanlisEkle() {
  const git = useNavigate()
  const v = useVeri()
  const ayarlar = useAyarlar()
  const { yuklemeler } = useDurum()

  const [mod, setMod] = useState<Mod>(modOku)
  // Şu an (ya da son bir saat içinde) çalışılan plan bloğunun konusu varsayılan gelir: en sık işlemde bir dokunuş az
  const [konuId, setKonuId] = useState(() => simdikiBlokKonusu(v.Plan))
  const [arama, setArama] = useState('')

  // Hızlı mod
  const [dogru, setDogru] = useState(0)
  const [yanlis, setYanlis] = useState(0)
  const [bos, setBos] = useState(0)
  const sayilarRef = useRef<HTMLDivElement>(null)

  // Detaylı mod
  const [ekler, setEkler] = useState<YerelEk[]>([])
  const [link, setLink] = useState('')
  const [uyari, setUyari] = useState('')
  const [kaynak, setKaynak] = useState<YanlisKaynak | ''>('')
  const [kaynakAdi, setKaynakAdi] = useState('')
  const [sebep, setSebep] = useState<YanlisSebep | ''>('')
  const [not, setNot] = useState('')
  const kameraRef = useRef<HTMLInputElement>(null)
  const galeriRef = useRef<HTMLInputElement>(null)
  const dosyaRef = useRef<HTMLInputElement>(null)
  const onizlemeler = useRef(new Set<string>())

  useEffect(() => {
    const kume = onizlemeler.current
    return () => { kume.forEach((u) => URL.revokeObjectURL(u)); kume.clear() }
  }, [])

  const modDegis = (m: Mod) => {
    setMod(m)
    try { localStorage.setItem(MOD_ANAHTAR, m) } catch { /* önemli değil */ }
  }

  /* ---------- Konu seçici ---------- */

  const acikKonular = useMemo(() => v.Konular.filter((k) => acikKonu(k, ayarlar)), [v.Konular, ayarlar])
  const konuHarita = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])
  const konu = konuId ? konuHarita.get(konuId) : undefined

  const sonKullanilanlar = useMemo(() => {
    const girdiler: { tarih: string; sira: number; id: string }[] = []
    v.Yanlislar.forEach((y, i) => y.konu_id && girdiler.push({ tarih: y.tarih, sira: i, id: y.konu_id }))
    v.Calismalar.forEach((c, i) => c.konu_id && girdiler.push({ tarih: c.tarih, sira: i, id: c.konu_id }))
    girdiler.sort((a, b) => (a.tarih === b.tarih ? b.sira - a.sira : a.tarih < b.tarih ? 1 : -1))
    const gorulen = new Set<string>()
    const sonuc: Konu[] = []
    for (const g of girdiler) {
      if (gorulen.has(g.id)) continue
      gorulen.add(g.id)
      const k = konuHarita.get(g.id)
      if (k && acikKonu(k, ayarlar)) sonuc.push(k)
      if (sonuc.length >= 6) break
    }
    return sonuc
  }, [v.Yanlislar, v.Calismalar, konuHarita, ayarlar])

  const sonuclar = useMemo(() => {
    const q = aramaMetni(arama.trim())
    if (!q) return []
    const kelimeler = q.split(/\s+/)
    return acikKonular
      .filter((k) => {
        const metin = aramaMetni(`${k.sinav} ${k.ders} ${k.konu}`)
        return kelimeler.every((w) => metin.includes(w))
      })
      .slice(0, 30)
  }, [arama, acikKonular])

  const konuSec = (k: Konu) => {
    setKonuId(k.id)
    setArama('')
    if (mod === 'hizli') setTimeout(() => sayilarRef.current?.querySelector('input')?.focus(), 60)
  }

  /* ---------- Ek ekleme ---------- */

  const dosyaEkle = (liste: FileList | null) => {
    if (!liste) return
    setUyari('')
    const yeni: YerelEk[] = []
    for (const f of Array.from(liste)) {
      const pdfMi = f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
      if (f.type.startsWith('image/')) {
        const adres = URL.createObjectURL(f)
        onizlemeler.current.add(adres)
        yeni.push({ id: yeniId('e'), tip: 'foto', ad: f.name || 'Fotoğraf', onizleme: adres, blob: kucult(f) })
      } else if (f.type.startsWith('video/')) {
        if (f.size > VIDEO_SINIR) { setUyari('Bu video 25 MB\'tan büyük. Drive\'a ya da YouTube\'a yükleyip linkini yapıştırabilirsin.'); continue }
        yeni.push({ id: yeniId('e'), tip: 'video', ad: f.name || 'Video', blob: f })
      } else if (pdfMi) {
        if (f.size > PDF_SINIR) { setUyari('Bu PDF 20 MB\'tan büyük. Drive\'a yükleyip linkini yapıştırabilirsin.'); continue }
        yeni.push({ id: yeniId('e'), tip: 'pdf', ad: f.name || 'PDF', blob: f })
      } else {
        setUyari('Bu dosya türünü ekleyemiyorum. Fotoğraf, PDF ya da video seç.')
      }
    }
    if (yeni.length) setEkler((e) => [...e, ...yeni])
  }

  const linkEkle = () => {
    let s = link.trim()
    if (!s) return
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s
    try {
      const u = new URL(s)
      if (!u.hostname.includes('.')) throw new Error('adres')
    } catch {
      setUyari('Bu link geçerli görünmüyor.')
      return
    }
    setUyari('')
    const yt = !!youtubeId(s)
    setEkler((e) => [...e, { id: yeniId('e'), tip: yt ? 'youtube' : 'link', ad: yt ? 'YouTube videosu' : siteAdi(s), url: s }])
    setLink('')
  }

  const ekCikar = (id: string) => {
    setEkler((e) => {
      const hedef = e.find((x) => x.id === id)
      if (hedef?.onizleme) { URL.revokeObjectURL(hedef.onizleme); onizlemeler.current.delete(hedef.onizleme) }
      return e.filter((x) => x.id !== id)
    })
  }

  /* ---------- Kaydet ---------- */

  const toplam = dogru + yanlis + bos
  const hizliHazir = !!konu && toplam > 0
  const detayHazir = !!konu

  const formuSifirla = () => {
    setDogru(0); setYanlis(0); setBos(0)
    onizlemeler.current.forEach((u) => URL.revokeObjectURL(u))
    onizlemeler.current.clear()
    setEkler([]); setLink(''); setUyari('')
    setKaynak(''); setKaynakAdi(''); setSebep(''); setNot('')
  }

  const hizliKaydet = () => {
    if (!konu || toplam === 0) return
    kaydet('Calismalar', {
      id: yeniId('c'), tarih: bugun(), konu_id: konu.id, plan_id: '', tip: 'soru',
      sure_dk: 0, cozulen: toplam, dogru, yanlis, bos, not: '',
    })
    if (konu.durum === 'baslanmadi') kaydet('Konular', { id: konu.id, durum: 'calisiliyor', baslama_tarihi: bugun() })
    titret(15)
    toast(`Kaydedildi, ${dogru} doğru ${yanlis} yanlış${bos ? ` ${bos} boş` : ''}`)
    formuSifirla()
    setTimeout(() => sayilarRef.current?.querySelector('input')?.focus(), 60)
  }

  const detayKaydet = async () => {
    if (!konu) return
    const id = yeniId('y')
    const secilenler = ekler
    const dosyalar: Ek[] = secilenler.map((e) =>
      e.url ? { id: e.id, tip: e.tip, url: e.url, ad: e.ad } : { id: e.id, tip: e.tip, ad: e.ad, yukleniyor: true },
    )
    // Önce satır kaydedilir, kullanıcı beklemez; dosyalar arkadan kuyruğa girer
    kaydet('Yanlislar', {
      id, tarih: bugun(), konu_id: konu.id, kaynak, kaynak_adi: kaynakAdi.trim(), sebep, dosyalar,
      not: not.trim(), koc_yorumu: '', cozuldu: false, ...yanlisIlkTekrar(ayarlar),
    })
    titret(15)
    toast(secilenler.some((e) => !e.url) ? 'Yanlış kaydedildi. Fotoğraflar arka planda yükleniyor.' : 'Yanlış kaydedildi.')
    formuSifirla()
    for (const e of secilenler) {
      if (!e.blob) continue
      const blob = await e.blob
      await dosyaKuyrugaEkle(blob, { ekId: e.id, sekme: 'Yanlislar', satirId: id, klasor: 'yanlislar', ad: e.tip === 'foto' ? uzantiDegistir(e.ad, blob.type) : e.ad })
    }
  }

  const kaydetTikla = () => (mod === 'hizli' ? hizliKaydet() : void detayKaydet())

  /* ---------- Görünüm ---------- */

  const sayilarEnter = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter') return
    const girdiler = Array.from(e.currentTarget.querySelectorAll('input'))
    const i = girdiler.indexOf(e.target as HTMLInputElement)
    if (i >= 0 && i < girdiler.length - 1) { e.preventDefault(); girdiler[i + 1].focus() }
    else (e.target as HTMLElement).blur()
  }

  return (
    <div className="sayfa ye-sayfa">
      <header className="ye-ust kareli">
        <Bas className="ye-vazgec" onClick={() => git(-1)}>Vazgeç</Bas>
        <div className="ye-baslik-satir">
          <h1 className="baslik-el">Yanlış ekle</h1>
          <div className="secim ye-mod" role="group" aria-label="Kayıt biçimi">
            <Bas aria-pressed={mod === 'hizli'} onClick={() => modDegis('hizli')}>Hızlı</Bas>
            <Bas aria-pressed={mod === 'detayli'} onClick={() => modDegis('detayli')}>Detaylı</Bas>
          </div>
        </div>
      </header>

      {/* Konu: iki modda ortak */}
      <section className="ye-bolum" aria-label="Konu">
        {konu ? (
          <Bas className="ye-secili-konu" onClick={() => setKonuId('')} aria-label={`Konu: ${konuAdi(konu)}. Değiştirmek için dokun.`}>
            <span className="ye-secili-ad">{konuAdi(konu)}</span>
            <span className="kucuk">değiştir</span>
          </Bas>
        ) : (
          <>
            {sonKullanilanlar.length > 0 && (
              <>
                <div className="ye-etiket">Son kullanılanlar</div>
                <ul className="cizgili ye-liste">
                  {sonKullanilanlar.map((k) => (
                    <li key={k.id}>
                      <Bas className="ye-konu-satir" onClick={() => konuSec(k)}>
                        <span>{k.konu}</span>
                        <span className="kucuk">{k.ders}</span>
                      </Bas>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <input
              className="ye-ara"
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Konu ara, örneğin logaritma"
              aria-label="Konu ara"
              autoComplete="off"
            />
            {arama.trim() !== '' && (
              sonuclar.length ? (
                <ul className="cizgili ye-liste">
                  {sonuclar.map((k) => (
                    <li key={k.id}>
                      <Bas className="ye-konu-satir" onClick={() => konuSec(k)}>
                        <span>{k.konu}</span>
                        <span className="kucuk">{k.ders}</span>
                      </Bas>
                    </li>
                  ))}
                </ul>
              ) : <p className="kucuk ye-bos">Böyle bir konu bulamadım.</p>
            )}
          </>
        )}
      </section>

      <AnimatePresence mode="wait" initial={false}>
        {mod === 'hizli' ? (
          <motion.section key="hizli" className="ye-bolum" aria-label="Soru sayıları"
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={YAY_YUMUSAK}>
            <div className="ye-sayilar" ref={sayilarRef} onKeyDown={sayilarEnter}>
              <SayiGir etiket="Doğru" deger={dogru} degis={setDogru} />
              <SayiGir etiket="Yanlış" deger={yanlis} degis={setYanlis} />
              <SayiGir etiket="Boş" deger={bos} degis={setBos} />
            </div>
            <p className="kucuk ye-ozet">
              {toplam > 0 ? `${toplam} soru, net ${netYaz(net(dogru, yanlis))}` : 'Çözdüğün soruların sayısını gir.'}
            </p>
          </motion.section>
        ) : (
          <motion.section key="detayli" className="ye-bolum ye-detay" aria-label="Ayrıntılar"
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={YAY_YUMUSAK}>
            <div className="ye-etiket">Sorunun fotoğrafı</div>
            <div className="ye-ekle-dugmeleri">
              <Bas className="ye-ek-dugme" onClick={() => kameraRef.current?.click()}>Fotoğraf çek</Bas>
              <Bas className="ye-ek-dugme" onClick={() => galeriRef.current?.click()}>Galeriden</Bas>
              <Bas className="ye-ek-dugme" onClick={() => dosyaRef.current?.click()}>PDF / video</Bas>
            </div>
            <p className="kucuk ye-sinir">PDF en fazla 20 MB, video en fazla 25 MB olabilir.</p>
            <input ref={kameraRef} type="file" accept="image/*" capture="environment" hidden
              onChange={(e) => { dosyaEkle(e.target.files); e.target.value = '' }} />
            <input ref={galeriRef} type="file" accept="image/*" multiple hidden
              onChange={(e) => { dosyaEkle(e.target.files); e.target.value = '' }} />
            <input ref={dosyaRef} type="file" accept="application/pdf,video/*" hidden
              onChange={(e) => { dosyaEkle(e.target.files); e.target.value = '' }} />

            <div className="ye-link-satir">
              <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); linkEkle() } }}
                placeholder="Link yapıştır (YouTube, Drive...)" aria-label="Link" autoComplete="off" />
              <Bas className="ye-link-ekle" onClick={linkEkle} disabled={!link.trim()}>Ekle</Bas>
            </div>

            <AnimatePresence>
              {uyari && (
                <motion.p key="uyari" role="alert" className="ye-uyari"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <span className="fos kirmizi">{uyari}</span>
                </motion.p>
              )}
            </AnimatePresence>

            {ekler.length > 0 && (
              <ul className="ye-ek-izgara" aria-label="Eklenenler">
                <AnimatePresence initial={false}>
                  {ekler.map((e) => (
                    <motion.li key={e.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }} transition={YAY_YUMUSAK}>
                      <span className="ek-kucuk ye-ek-kutu">
                        {e.onizleme
                          ? <img src={e.onizleme} alt={e.ad} />
                          : <span className="ye-ek-yazi"><b>{ETIKET[e.tip]}</b><small>{e.ad}</small></span>}
                      </span>
                      <Bas className="ye-ek-cikar" onClick={() => ekCikar(e.id)} aria-label={`${e.ad} dosyasını çıkar`}>çıkar</Bas>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            <div className="ye-etiket">Kaynak</div>
            <div className="secim">
              {KAYNAKLAR.map((k) => (
                <Bas key={k} aria-pressed={kaynak === k} onClick={() => setKaynak(kaynak === k ? '' : k)}>{k}</Bas>
              ))}
            </div>
            <input className="ye-alan" value={kaynakAdi} onChange={(e) => setKaynakAdi(e.target.value)}
              placeholder="Kaynak adı, örneğin Limit Fasikülü s.42" aria-label="Kaynak adı" />

            <div className="ye-etiket">Neden yanlış yaptım?</div>
            <div className="secim">
              {SEBEPLER.map((s) => (
                <Bas key={s} aria-pressed={sebep === s} onClick={() => setSebep(sebep === s ? '' : s)}>{s}</Bas>
              ))}
            </div>

            <div className="ye-etiket">Not</div>
            <textarea className="ye-alan" rows={3} value={not} onChange={(e) => setNot(e.target.value)}
              placeholder="İstersen kısa bir not bırak" aria-label="Not" />
          </motion.section>
        )}
      </AnimatePresence>

      {yuklemeler.length > 0 && (
        <p className="kucuk ye-yukleme" role="status">{yuklemeler.length} dosya yükleniyor</p>
      )}

      <div className="ye-alt">
        <Bas className="dugme dolu ye-kaydet" disabled={mod === 'hizli' ? !hizliHazir : !detayHazir} onClick={kaydetTikla}>
          {konu ? 'Kaydet' : 'Önce konu seç'}
        </Bas>
      </div>
    </div>
  )
}
