// Bugün: açılış ekranı. Geri sayım, koç notu, günün planı, tekrar zamanı, koçun eklediği kaynaklar.

import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AltPanel, Bas, SayiGir, YAY, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { EkBuyuk, EkSatir } from '../../bilesenler/EkOnizleme'
import { coklu, durumAl, kaydet, titret, useVeri, yeniId } from '../../lib/depo'
import { bosSay, sebepKimligi, acikKonu, cezaPuani, dersEtiket, konuTekrarYapildi, tekrarZamaniGeldi, useAyarlar, useOncelik, yanlisTekrarSonucu } from '../../lib/hesap'
import { gunAdi, bugun, goreceli, kucuk, gunAy, gunEkle, gunFarki, gunuBul, noktali, saatYaz, uzunGun } from '../../lib/tarih'
import type { Calisma, CalismaTip, Ek, Kaynak, Konu, PlanBlok, Yanlis } from '../../lib/tipler'
import { koctanListesi, koctanOku, type Koctan } from '../../lib/koctan'
import { EK_KONU, gorevNotu, izinGunu, odulMu } from '../../lib/program'
import { sorulacakBos } from '../../lib/bosKonular'
import BosKonuKarti from './BosKonuKarti'
import MsuKarti from './MsuKarti'
import { VideoOynatici } from '../../bilesenler/VideoOynatici'
import { ilkIzlenmemis, useIzlenenler, useKonuVideolari } from '../../lib/videolar'
import '../../stiller/bugun.css'

/* ---------- Yardımcılar ---------- */

const TIP_ADI: Record<string, string> = { konu: 'konu', soru: 'soru', tekrar: 'tekrar', deneme: 'deneme', analiz: 'analiz', serbest: '', video: 'video' }
/** Şimdi satırının alt yazısı için daha açık adlar */
const TIP_UZUN: Record<string, string> = { konu: 'konu çalışması', soru: 'soru çözümü', tekrar: 'tekrar', deneme: 'deneme', analiz: 'deneme analizi', serbest: '', video: 'video ile konu' }

function blokBaslik(b: PlanBlok, konu?: Konu): string {
  const ad = konu?.konu || b.serbest_gorev || (b.tip === 'deneme' ? 'Deneme' : b.tip === 'analiz' ? 'Analiz' : 'Serbest çalışma')
  const tip = TIP_ADI[b.tip]
  return konu && tip ? `${ad}, ${tip}` : ad
}

const dkSure = (b: PlanBlok) => {
  const m = (x: string) => { const [h, d] = x.split(':').map(Number); return h * 60 + (d || 0) }
  return b.bitis_saati ? Math.max(0, m(b.bitis_saati) - m(b.baslangic_saati)) : 0
}

const SEBEPLER = ['Vaktim yetmedi', 'Konuyu anlamadım', 'Yorgundum', 'Hastaydım', 'Başka işim çıktı']

const dersAdi = (k?: Konu) => (k ? dersEtiket(k) : "")

const calismaTipi = (t: string, gorev = ''): CalismaTip => (t === 'video' ? (kucuk(gorev).includes('tekrar') ? 'tekrar' : 'konu') : t === 'konu' || t === 'soru' || t === 'tekrar' || t === 'deneme' ? t : 'soru')

function calismaSatiri(o: Partial<Calisma>): Record<string, unknown> {
  return { id: yeniId('c'), tarih: bugun(), konu_id: '', plan_id: '', tip: 'soru', sure_dk: 0, cozulen: 0, dogru: 0, yanlis: 0, bos: 0, not: '', ...o }
}

function sureMetni(dk: number): string {
  const sa = Math.floor(dk / 60)
  const d = Math.round(dk % 60)
  return [sa > 0 ? `${sa} sa` : '', d > 0 || sa === 0 ? `${d} dk` : ''].filter(Boolean).join(' ')
}

const bosHesap = (c: number, d: number, y: number) => Math.max(0, c - d - y)

function ekOlustur(k: Kaynak): Ek {
  return { id: k.id, tip: k.tip, url: k.url || undefined, drive_id: k.dosya_id && !k.dosya_id.startsWith('yerel:') ? k.dosya_id : undefined, ad: k.baslik || undefined }
}

type Panel = { tur: 'blok' | 'konu' | 'yanlis' | 'kaynak'; id: string }

/* ---------- Ekran ---------- */

export default function Bugun() {
  const git = useNavigate()
  const v = useVeri()
  const a = useAyarlar()
  const [simdi, setSimdi] = useState(() => new Date())
  const [panel, setPanel] = useState<Panel | null>(null)
  const [acik, setAcik] = useState(false)
  // Yanlış tekrarı: panel açıldığında sıra dondurulur, kaydedince sıradakine geçilir
  const [yKuyruk, setYKuyruk] = useState<string[]>([])
  // Liste girişleri sadece ilk açılışta sırayla gelsin; fosfor yayı sonradan yapılanlar için çalışsın
  const [ilk, setIlk] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setIlk(false), 900)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    const yenile = () => setSimdi(new Date())
    const t = setInterval(yenile, 30_000)
    document.addEventListener('visibilitychange', yenile)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', yenile) }
  }, [])

  const bugunStr = gunuBul(simdi)
  // Gece yarısından sonra (gün henüz dönmediyse) saat 24, 25 diye sürer ki sıradaki iş gece işi olsun
  const saatStr = `${String(simdi.getHours() + (simdi.getHours() < 3 ? 24 : 0)).padStart(2, '0')}:${String(simdi.getMinutes()).padStart(2, '0')}`

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])

  /* Geri sayım */
  const [hedefAd, hedefTarih] = a.tyt_tarihi >= bugunStr ? (['TYT', a.tyt_tarihi] as const) : (['AYT', a.ayt_tarihi] as const)
  const kalanGun = Math.max(0, gunFarki(bugunStr, hedefTarih))

  const msuKalan = gunFarki(bugunStr, a.msu_tarihi)

  /* Koçtan: notlar ve isteklere cevaplar */
  const koctan = useMemo(() => koctanListesi(v, bugunStr), [v.KocNotlari, v.Istekler, bugunStr]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Plan */
  const plan = useMemo(
    () =>
      v.Plan
        .filter((b) => b.tarih === bugunStr && b.yayinlandi && b.durum !== 'atlandi' && !odulMu(b))
        .sort((x, y) => x.baslangic_saati.localeCompare(y.baslangic_saati) || x.sira - y.sira),
    [v.Plan, bugunStr],
  )
  const oduller = useMemo(() => v.Plan.filter((b) => b.tarih === bugunStr && b.yayinlandi && odulMu(b)), [v.Plan, bugunStr])
  const izin = useMemo(() => izinGunu(v.Plan, bugunStr), [v.Plan, bugunStr])
  const bosSoru = useMemo(() => sorulacakBos(v, bugunStr), [v.Plan, v.Calismalar, v.Denemeler, v.KocNotlari, bugunStr]) // eslint-disable-line react-hooks/exhaustive-deps
  const planToplam = plan.filter((b) => b.durum !== 'kaydirildi').length
  const planYapilan = plan.filter((b) => b.durum === 'yapildi').length

  /* Bugün iş yoksa ya da hepsi bittiyse sıradaki günün planı da görünür */
  const siradaki = useMemo(() => {
    if (plan.some((b) => b.durum === 'bekliyor')) return []
    const ileri = v.Plan.filter((b) => b.tarih > bugunStr && b.yayinlandi && b.durum === 'bekliyor')
    const gun = ileri.reduce((t, b) => (!t || b.tarih < t ? b.tarih : t), '')
    return ileri.filter((b) => b.tarih === gun).sort((x, y) => x.baslangic_saati.localeCompare(y.baslangic_saati) || x.sira - y.sira)
  }, [plan, v.Plan, bugunStr])

  /* Dünün cezası */
  const dunCeza = useMemo(() => {
    const dun = v.Cezalar.filter((c) => c.tarih === gunEkle(bugunStr, -1))
    const dk = dun.reduce((t, c) => t + c.dk, 0)
    return { dk, puan: cezaPuani(dun, a), n: dun.length }
  }, [v.Cezalar, bugunStr, a])
  /* Dünden aktarılan bloklar nereye gitti: "2'si bugüne, 1'i Perşembe'ye" */
  const devirMetni = useMemo(() => {
    const dun = gunEkle(bugunStr, -1)
    // Sadece dünün yapılmayanlarından aktarılanlar (önceki günlerde taşınanlar sayılmaz)
    const aktarilan = v.Plan.filter((b) => b.id.endsWith('-d') && v.Plan.some((o) => o.id === b.id.slice(0, -2) && o.tarih === dun) && b.tarih >= bugunStr)
    if (!aktarilan.length) return ''
    const sayac = new Map<string, number>()
    for (const b of aktarilan) sayac.set(b.tarih, (sayac.get(b.tarih) || 0) + 1)
    const parca = [...sayac.entries()].sort().map(([t, n]) => `${n} blok ${t === bugunStr ? 'bugüne' : `${gunAdi(t)} gününe`}`)
    return ` Yapılmayanlar aktarıldı: ${parca.join(', ')}.`
  }, [v.Plan, bugunStr])
  const saatMetni = (dk: number) => (dk >= 60 ? `${(dk / 60).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} saat` : `${dk} dk`)

  /* Tekrar */
  const tekrarKonular = useMemo(
    () => v.Konular.filter((k) => tekrarZamaniGeldi(k.sonraki_tekrar, bugunStr) && acikKonu(k, a)),
    [v.Konular, a, bugunStr],
  )
  const tekrarYanlislar = useMemo(
    () => v.Yanlislar.filter((y) => !y.cozuldu && tekrarZamaniGeldi(y.sonraki_tekrar, bugunStr)),
    [v.Yanlislar, bugunStr],
  )
  const tekrarSayi = tekrarKonular.length + tekrarYanlislar.length

  /* Şimdi: süren blok, yoksa sıradaki bekleyen blok */
  const simdiBlok = useMemo(() => {
    const bekleyen = plan.filter((b) => b.durum === 'bekliyor')
    const suren = bekleyen.find((b) => !!b.bitis_saati && b.baslangic_saati <= saatStr && saatStr < b.bitis_saati)
    if (suren) return { blok: suren, suren: true }
    const sirada = bekleyen.find((b) => b.baslangic_saati > saatStr) || bekleyen[0]
    return sirada ? { blok: sirada, suren: false } : null
  }, [plan, saatStr])

  /* Plan yokken öneri: tekrar zamanı gelenler yoksa öncelik puanı en yüksek 3 bitmemiş konu */
  const oncelik = useOncelik()
  const oneriler = useMemo(() => {
    if (plan.length > 0 || tekrarSayi > 0) return []
    return v.Konular
      .filter((k) => acikKonu(k, a) && k.durum !== 'bitti' && k.durum !== 'tekrarda')
      .map((k) => ({ k, puan: oncelik.get(k.id)?.puan ?? 0 }))
      .sort((x, y) => y.puan - x.puan)
      .slice(0, 3)
      .map((x) => x.k)
  }, [plan.length, tekrarSayi, v.Konular, a, oncelik])

  /* Bugün yapılanlar */
  const bugunOzet = useMemo(() => {
    const l = v.Calismalar.filter((c) => c.tarih === bugunStr)
    const t = l.reduce((o, c) => ({ dk: o.dk + (c.sure_dk || 0), soru: o.soru + (c.cozulen || 0), dogru: o.dogru + (c.dogru || 0), yanlis: o.yanlis + (c.yanlis || 0), bos: o.bos + bosSay(c) }), { dk: 0, soru: 0, dogru: 0, yanlis: 0, bos: 0 })
    const parca = [t.dk > 0 ? sureMetni(t.dk) : '', t.soru > 0 ? `${t.soru} soru` : '', t.dogru > 0 ? `${t.dogru} doğru` : '', t.yanlis > 0 ? `${t.yanlis} yanlış` : '', t.bos > 0 ? `${t.bos} boş` : ''].filter(Boolean)
    return parca.length ? `Bugün ${parca.join(', ')}` : ''
  }, [v.Calismalar, bugunStr])

  /* Koçun eklediği kaynaklar (son 7 gün) */
  const kaynaklar = useMemo(
    () => v.Kaynaklar.filter((k) => k.ekleyen === 'koc' && k.tarih.slice(0, 10) >= gunEkle(bugunStr, -7)).sort((x, y) => (x.tarih < y.tarih ? 1 : -1)),
    [v.Kaynaklar, bugunStr],
  )

  const ac = (p: Panel) => { setPanel(p); setAcik(true) }
  const yanlisAc = (id: string) => {
    setYKuyruk([id, ...tekrarYanlislar.map((y) => y.id).filter((x) => x !== id)])
    ac({ tur: 'yanlis', id })
  }
  const yanlisSonraki = () => {
    const i = panel ? yKuyruk.indexOf(panel.id) : -1
    const sonraki = i >= 0 ? yKuyruk[i + 1] : undefined
    if (sonraki) setPanel({ tur: 'yanlis', id: sonraki })
    else { kapat(); toast('Bugünün yanlış tekrarları bitti') }
  }
  const kapat = () => setAcik(false)
  const sira = (i: number) => (ilk ? { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { ...YAY_YUMUSAK, delay: i * 0.03 } } : {})

  const seciliBlok = panel?.tur === 'blok' ? plan.find((b) => b.id === panel.id) ?? v.Plan.find((b) => b.id === panel.id) : undefined
  const seciliKonu = panel?.tur === 'konu' ? konular.get(panel.id) : undefined
  const seciliYanlis = panel?.tur === 'yanlis' ? v.Yanlislar.find((y) => y.id === panel.id) : undefined
  const seciliKaynak = panel?.tur === 'kaynak' ? v.Kaynaklar.find((k) => k.id === panel.id) : undefined

  let panelBaslik = ''
  if (seciliBlok) panelBaslik = blokBaslik(seciliBlok, konular.get(seciliBlok.konu_id))
  else if (seciliKonu) panelBaslik = seciliKonu.konu
  else if (seciliYanlis) panelBaslik = 'Bu soruyu tekrar çöz'
  else if (seciliKaynak) panelBaslik = seciliKaynak.baslik || 'Kaynak'

  return (
    <div className="sayfa bugun">
      <header className="ust kareli">
        <Bas className="video-link" onClick={() => git('/videolar')}>videolar</Bas>
        <Bas className="ayar-link" onClick={() => git('/ayarlar')}>ayarlar</Bas>
        <div className="tarih">{uzunGun(bugunStr)}</div>
        <div className="geri-sayim">
          <b className="el" aria-label={`${kalanGun} gün kaldı`}>{kalanGun}</b>
          <span>
            gün kaldı
            <br />
            <em>{hedefAd}, {gunAy(hedefTarih)}</em>
          </span>
        </div>
        {msuKalan >= 0 && (
          <div className="geri-sayim msu">
            <b className="el" aria-label={`MSÜ'ye ${msuKalan} gün kaldı`}>{msuKalan}</b>
            <span>gün kaldı <em>MSÜ, {gunAy(a.msu_tarihi)}</em></span>
          </div>
        )}
      </header>

      <KoctanBolumu liste={koctan} />

      <MsuKarti bugun={bugunStr} />

      {bosSoru && <BosKonuKarti key={bosSoru.anahtar} deneme={bosSoru} />}

      {simdiBlok && (
        <section className="simdi-satir" aria-label="Şimdi">
          <div className="simdi-metin">
            <span className={`simdi-etiket ${simdiBlok.suren ? 'suren' : ''}`}>
              {simdiBlok.blok.tip === 'video' ? 'Yatmadan önce' : simdiBlok.suren ? `Şimdi, ${saatYaz(simdiBlok.blok.baslangic_saati)}${simdiBlok.blok.bitis_saati ? ` - ${saatYaz(simdiBlok.blok.bitis_saati)}` : ''}` : `Sıradaki ${saatYaz(simdiBlok.blok.baslangic_saati)}`}
            </span>
            <span className="simdi-baslik">{konular.get(simdiBlok.blok.konu_id)?.konu || blokBaslik(simdiBlok.blok)}</span>
            <span className="simdi-alt">{[konular.get(simdiBlok.blok.konu_id) ? TIP_UZUN[simdiBlok.blok.tip] : '', simdiBlok.blok.tip === 'video' ? (dkSure(simdiBlok.blok) > 0 ? `${dkSure(simdiBlok.blok)} dk` : '') : simdiBlok.blok.hedef_soru > 0 ? `${simdiBlok.blok.hedef_soru} soru` : ''].filter(Boolean).join(', ')}</span>
          </div>
          {simdiBlok.blok.tip === 'video'
            ? <Bas className="dugme dolu simdi-dugme" onClick={() => ac({ tur: 'blok', id: simdiBlok.blok.id })}>İzle</Bas>
            : <Bas className="dugme dolu simdi-dugme" onClick={() => git(`/sayac?plan=${simdiBlok.blok.id}`)}>Başla</Bas>}
        </section>
      )}

      <div className="bolum">
        <h2>Bugünün planı</h2>
        {planToplam > 0 && <small>{planYapilan} / {planToplam} blok</small>}
      </div>
      {dunCeza.n > 0 && (
        <p className="dun-ceza">
          Dün {saatMetni(dunCeza.dk)} yapılmadı, {dunCeza.puan.toLocaleString('tr-TR')} ceza puanı.{devirMetni}
        </p>
      )}
      {plan.length === 0 ? (
        <>
          <p className="bos-cumle">{izin ? 'Bugün izinlisin.' : siradaki.length ? 'Bugün için iş yok.' : 'Bugün için plan yok. Koçun yayınlayınca burada görünecek.'}</p>
          {tekrarSayi > 0 && <p className="oneri-cumle">Tekrar zamanı gelenler aşağıda, onlarla başlayabilirsin.</p>}
          {!izin && !siradaki.length && oneriler.length > 0 && (
            <>
              <p className="oneri-cumle">Şunlardan biriyle başlayabilirsin</p>
              <ul className="cizgili oneri">
                {oneriler.map((k) => (
                  <li key={k.id}>
                    <Bas className="tekrar-satir" onClick={() => git(`/konular/${k.id}`)}>
                      <span>{k.konu}</span>
                      <span className="neden">{dersAdi(k)}</span>
                    </Bas>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="kisa-baglanti">
            <Bas className="baglanti" onClick={() => git('/ekle')}>Yanlış ekle</Bas>
            <Bas className="baglanti" onClick={() => git('/sayac')}>Odak sayacı</Bas>
          </p>
        </>
      ) : (
        <ul className="cizgili plan">
          {plan.map((b, i) => {
            const konu = konular.get(b.konu_id)
            const bekliyor = b.durum === 'bekliyor'
            const suan = bekliyor && !!b.bitis_saati && b.baslangic_saati <= saatStr && saatStr < b.bitis_saati
            const yapildi = b.durum === 'yapildi'
            const silik = b.durum === 'kaydirildi' || b.durum === 'atlandi'
            return (
              <motion.li key={b.id} className={suan ? 'simdi' : ''} {...sira(i)}>
                <Bas className={`plan-satir ${silik ? 'silik-blok' : ''}`} onClick={() => ac({ tur: 'blok', id: b.id })} aria-label={`${blokBaslik(b, konu)}, ${saatYaz(b.baslangic_saati)}`}>
                  <span className="saat">{b.tip === 'video' ? 'gece' : saatYaz(b.baslangic_saati)}</span>
                  <span className="plan-orta">
                    <span className="plan-baslik">
                      {yapildi ? <FosIz animasyonlu={!ilk}>{blokBaslik(b, konu)}</FosIz> : b.durum === 'yapilamadi' ? <span className="fos kirmizi">{blokBaslik(b, konu)}</span> : blokBaslik(b, konu)}
                    </span>
                    {(b.tip === 'video' ? (b.serbest_gorev || dersAdi(konu)) : dersAdi(konu)) && (
                      <span className="plan-alt">{b.tip === 'video' ? b.serbest_gorev || dersAdi(konu) : dersAdi(konu)}</span>
                    )}
                    {gorevNotu(b) && <span className="plan-alt plan-not">{gorevNotu(b)}</span>}
                    {konu && b.serbest_gorev === EK_KONU && <span className="plan-alt">ek konu, vaktin kalırsa</span>}
                    {b.id.endsWith('-d') && <span className="devir">önceki günden kaldı</span>}
                  </span>
                  <span className="hedef">
                    {b.durum === 'yapilamadi' ? 'yapamadım' : b.durum === 'kaydirildi' ? 'kaydırıldı' : b.durum === 'atlandi' ? 'atlandı' : b.tip === 'video' ? (dkSure(b) > 0 ? `${dkSure(b)} dk` : '') : b.hedef_soru > 0 ? `${b.hedef_soru} soru` : ''}
                  </span>
                </Bas>
              </motion.li>
            )
          })}
        </ul>
      )}

      {oduller.length > 0 && (
        <ul className="cizgili plan-odul">
          {oduller.map((b) => (
            <li key={b.id} className="plan-satir">
              <span className="saat">{saatYaz(b.baslangic_saati)}</span>
              <span className="plan-orta"><span className="plan-baslik"><span className="fos sari">{b.serbest_gorev}</span></span></span>
            </li>
          ))}
        </ul>
      )}

      {siradaki.length > 0 && (
        <>
          <div className="bolum">
            <h2>{siradaki[0].tarih === gunEkle(bugunStr, 1) ? 'Yarının planı' : `${gunAdi(siradaki[0].tarih)} planı`}</h2>
            <small>{gunAy(siradaki[0].tarih)}</small>
          </div>
          <ul className="cizgili plan-sonraki">
            {siradaki.map((b) => {
              const konu = konular.get(b.konu_id)
              return (
                <li key={b.id} className="plan-satir">
                  <span className="saat">{b.tip === 'video' ? 'gece' : saatYaz(b.baslangic_saati)}</span>
                  <span className="plan-orta">
                    <span className="plan-baslik">{blokBaslik(b, konu)}</span>
                    {konu && <span className="plan-alt">{dersAdi(konu)}</span>}
                    {gorevNotu(b) && <span className="plan-alt plan-not">{gorevNotu(b)}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {bugunOzet && <p className="bugun-ozet">{bugunOzet}</p>}

      {tekrarSayi > 0 && (
        <>
          <div className="bolum">
            <h2>Tekrar zamanı</h2>
            <small>{tekrarSayi}</small>
          </div>
          <ul className="cizgili tekrar">
            {tekrarKonular.map((k, i) => (
              <motion.li key={k.id} {...sira(i)}>
                <Bas className="tekrar-satir" onClick={() => ac({ tur: 'konu', id: k.id })}>
                  <span className="fos sari">{k.konu}</span>
                  <span className="neden">{a.konu_tekrar_gun[k.tekrar_asamasi] ? `${a.konu_tekrar_gun[k.tekrar_asamasi]}. gün tekrarı` : 'tekrar'}</span>
                </Bas>
              </motion.li>
            ))}
            {tekrarYanlislar.map((y, i) => {
              const konu = konular.get(y.konu_id)
              return (
                <motion.li key={y.id} {...sira(tekrarKonular.length + i)}>
                  <Bas className="tekrar-satir" onClick={() => yanlisAc(y.id)}>
                    <span className="fos kirmizi">Yanlış: {y.kaynak_adi || konu?.konu || 'soru'}</span>
                    <span className="neden">{y.kaynak_adi ? konu?.konu || '' : noktali(y.tarih)}</span>
                  </Bas>
                </motion.li>
              )
            })}
          </ul>
        </>
      )}

      {kaynaklar.length > 0 && (
        <>
          <div className="bolum">
            <h2>Koçun ekledikleri</h2>
          </div>
          <ul className="cizgili koc-kaynak">
            {kaynaklar.map((k) => {
              const ek = ekOlustur(k)
              return (
                <li key={k.id}>
                  {k.tip === 'youtube' ? (
                    <Bas className="ek-satir" onClick={() => ac({ tur: 'kaynak', id: k.id })}>
                      <span>{ek.ad || ek.url || 'Video'}</span>
                      <span className="kucuk">YouTube</span>
                    </Bas>
                  ) : (
                    <EkSatir ek={ek} />
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <AltPanel acik={acik} kapat={kapat} baslik={panelBaslik}>
        {seciliBlok && <BlokPanel blok={seciliBlok} konu={konular.get(seciliBlok.konu_id)} kapat={kapat} />}
        {seciliKonu && <KonuTekrarPanel konu={seciliKonu} kapat={kapat} />}
        {seciliYanlis && <YanlisPanel key={seciliYanlis.id} yanlis={seciliYanlis} konu={konular.get(seciliYanlis.konu_id)} sonraki={yanlisSonraki} sira={Math.max(0, yKuyruk.indexOf(seciliYanlis.id)) + 1} toplam={yKuyruk.length} />}
        {seciliKaynak && <EkBuyuk ek={ekOlustur(seciliKaynak)} />}
      </AltPanel>
    </div>
  )
}

/* ---------- Yeşil fosfor: yapıldığında soldan sağa çekilir ---------- */

function FosIz({ children, animasyonlu }: { children: string; animasyonlu: boolean }) {
  return (
    <span className="fos-iz-kap">
      <motion.i
        className="fos-iz"
        aria-hidden
        initial={animasyonlu ? { scaleX: 0 } : false}
        animate={{ scaleX: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: 0.05 }}
      />
      {children}
    </span>
  )
}

/* ---------- Koç notu: bantlı sarı kâğıt ---------- */

function KoctanBolumu({ liste }: { liste: Koctan[] }) {
  const [acik, setAcik] = useState(false)
  if (!liste.length) return null
  const yeni = liste.filter((k) => !k.okundu)
  const eski = liste.filter((k) => k.okundu).slice(0, 10)
  return (
    <section aria-label="Koçtan">
      <div className="bolum koctan-baslik">
        <h2>Koçtan</h2>
        {eski.length > 0 && <Bas className="koctan-ac" aria-expanded={acik} onClick={() => setAcik(!acik)}>{acik ? 'Gizle' : 'Öncekiler'}</Bas>}
      </div>
      {yeni.length > 0 && <NotAlani notlar={yeni} />}
      {acik && (
        <ul className="cizgili koctan-eski">
          {eski.map((k) => (
            <li key={k.id}>
              {k.baslik && <small className="kucuk">{k.baslik}</small>}
              <p>{k.metin}</p>
              <small className="kucuk">{goreceli(k.tarih)}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NotAlani({ notlar }: { notlar: Koctan[] }) {
  const ust = notlar[0]
  return (
    <div className="not-alan">
      {notlar.length > 2 && <span className="not-arka n3" aria-hidden />}
      {notlar.length > 1 && <span className="not-arka n2" aria-hidden />}
      <AnimatePresence mode="popLayout" initial={false}>
        {ust && (
          <Bas
            key={ust.id}
            className="not"
            aria-label="Koçun notu, dokununca okundu olur"
            onClick={() => koctanOku(ust)}
            initial={{ opacity: 0, y: 14, rotate: -2.4 }}
            animate={{ opacity: 1, y: 0, rotate: -1.2 }}
            exit={{ opacity: 0, scale: 0.6, y: -48, rotate: 7, transition: { type: 'spring', stiffness: 380, damping: 26 } }}
            transition={YAY}
          >
            {ust.baslik && <span className="not-istek">İsteğin: {ust.baslik}</span>}
            <span className="not-metin">{ust.metin}</span>
            <small>
              <span>{ust.istek ? 'Okuyunca dokun' : `Koç, ${goreceli(ust.tarih)}`}</span>
              {notlar.length > 1 && <span>{notlar.length} not var</span>}
            </small>
          </Bas>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Plan bloğu paneli ---------- */

function SayiAlanlari({ d, set, sure }: { d: { cozulen: number; dogru: number; yanlis: number; sure?: number }; set: (p: Partial<{ cozulen: number; dogru: number; yanlis: number; sure: number }>) => void; sure?: boolean }) {
  const bos = bosHesap(d.cozulen, d.dogru, d.yanlis)
  return (
    <div className="sayi-alanlari">
      <SayiGir etiket="Çözülen" deger={d.cozulen} degis={(n) => set({ cozulen: n })} ad="cozulen" />
      <SayiGir etiket="Doğru" deger={d.dogru} degis={(n) => set({ dogru: n, cozulen: Math.max(d.cozulen, n + d.yanlis) })} ad="dogru" />
      <SayiGir etiket="Yanlış" deger={d.yanlis} degis={(n) => set({ yanlis: n, cozulen: Math.max(d.cozulen, d.dogru + n) })} ad="yanlis" />
      <div className="bos-satir"><span className="kucuk">Boş</span><span>{bos}</span></div>
      {sure && <SayiGir etiket="Süre (dk)" deger={d.sure ?? 0} degis={(n) => set({ sure: n })} ad="sure" />}
    </div>
  )
}

function BlokPanel({ blok, konu, kapat }: { blok: PlanBlok; konu?: Konu; kapat: () => void }) {
  const git = useNavigate()
  const [mod, setMod] = useState<'menu' | 'yaptim' | 'yapamadim'>('menu')
  const [sebep, setSebep] = useState('')
  const [sebepNot, setSebepNot] = useState('')
  const video = blok.tip === 'video'
  const [d, setD] = useState({ cozulen: 0, dogru: 0, yanlis: 0, sure: video ? dkSure(blok) : 0 })
  const [not, setNot] = useState('')
  // Panel açıldığındaki ilk izlenmemiş video; izleyince değişmesin diye bir kez seçilir
  const videolar = useKonuVideolari(video ? blok.konu_id : '')
  const izlenen = useIzlenenler()
  const [videoId, setVideoId] = useState<string | null>(null)
  const [izlendi, setIzlendi] = useState(false)
  useEffect(() => {
    if (videoId || videolar.length === 0) return
    setVideoId((ilkIzlenmemis(videolar, izlenen) || videolar[0]).id)
  }, [videolar, izlenen, videoId])
  const secilen = videolar.find((x) => x.id === videoId)
  const blokBitti = () => {
    kaydet('Plan', { id: blok.id, durum: 'yapildi' })
    kapat()
    toast('Kaydedildi')
  }
  const bilgi = [video ? 'Yatmadan önce' : `${saatYaz(blok.baslangic_saati)}${blok.bitis_saati ? ` - ${saatYaz(blok.bitis_saati)}` : ''}`, dersAdi(konu), video ? (dkSure(blok) > 0 ? `${dkSure(blok)} dk` : '') : blok.hedef_soru > 0 ? `${blok.hedef_soru} soru` : ''].filter(Boolean).join(', ')

  const yaptim = () => {
    const cozulen = Math.max(d.cozulen, d.dogru + d.yanlis)
    const degisiklikler: Parameters<typeof coklu>[0] = [
      { tip: 'kaydet', sekme: 'Calismalar', satir: calismaSatiri({ konu_id: blok.konu_id, plan_id: blok.id, tip: calismaTipi(blok.tip, blok.serbest_gorev), sure_dk: d.sure, cozulen: video ? 0 : cozulen, dogru: video ? 0 : d.dogru, yanlis: video ? 0 : d.yanlis, bos: video ? 0 : bosHesap(cozulen, d.dogru, d.yanlis), not: not.trim() }) },
      { tip: 'kaydet', sekme: 'Plan', satir: { id: blok.id, durum: 'yapildi' } },
    ]
    if (blok.durum === 'yapilamadi') degisiklikler.push({ tip: 'sil', sekme: 'Calismalar', satir: { id: sebepKimligi(blok.id) } })
    if (konu && konu.durum === 'baslanmadi') degisiklikler.push({ tip: 'kaydet', sekme: 'Konular', satir: { id: konu.id, durum: 'calisiliyor', baslama_tarihi: bugun() } })
    coklu(degisiklikler)
    kapat()
    toast('Kaydedildi')
  }

  // Sebep, plana bağlı süresiz bir çalışma kaydı olarak durur (sebepKimligi)
  const yapamadim = () => {
    coklu([
      { tip: 'kaydet', sekme: 'Plan', satir: { id: blok.id, durum: 'yapilamadi' } },
      { tip: 'kaydet', sekme: 'Calismalar', satir: { ...calismaSatiri({ plan_id: blok.id, not: [sebep, sebepNot.trim()].filter(Boolean).join(', ') }), id: sebepKimligi(blok.id) } },
    ])
    kapat()
    toast('Kırmızı işaretlendi')
  }
  const isaretKaldir = () => {
    coklu([
      { tip: 'kaydet', sekme: 'Plan', satir: { id: blok.id, durum: 'bekliyor' } },
      { tip: 'sil', sekme: 'Calismalar', satir: { id: sebepKimligi(blok.id) } },
    ])
    kapat()
    toast('İşaret kaldırıldı')
  }

  // İzinli güne kaydırılmaz, sıradaki iş gününe geçer
  const kaydir = () => {
    const plan = durumAl().veri.Plan
    let hedef = gunEkle(blok.tarih, 1)
    for (let i = 0; i < 6 && izinGunu(plan, hedef); i++) hedef = gunEkle(hedef, 1)
    coklu([
      { tip: 'kaydet', sekme: 'Plan', satir: { id: blok.id, durum: 'kaydirildi' } },
      { tip: 'kaydet', sekme: 'Plan', satir: { ...blok, id: yeniId('p'), tarih: hedef, durum: 'bekliyor', yayinlandi: true, yayin_tarihi: bugun() } },
    ])
    kapat()
    toast(hedef === gunEkle(bugun(), 1) ? 'Yarına kaydırıldı' : `${gunAdi(hedef)} gününe kaydırıldı`)
  }

  if (mod === 'yaptim') {
    return (
      <div className="yaptim">
        {video
          ? <SayiGir etiket="Süre (dk)" deger={d.sure} degis={(n) => setD((x) => ({ ...x, sure: n }))} ad="sure" />
          : <SayiAlanlari d={d} set={(p) => setD((x) => ({ ...x, ...p }))} sure />}
        <input className="not-giris" placeholder={video ? 'İzlediğim video / not' : 'Not (isteğe bağlı)'} value={not} onChange={(e) => setNot(e.target.value)} aria-label="Not" />
        <div className="panel-dugmeler">
          <Bas className="dugme sade" onClick={() => setMod('menu')}>Vazgeç</Bas>
          <Bas className="dugme dolu" onClick={yaptim}>Kaydet</Bas>
        </div>
      </div>
    )
  }

  if (mod === 'yapamadim') {
    return (
      <div className="yaptim">
        <p className="panel-bilgi" id="sebep-baslik">Neden yapamadın?</p>
        <div className="secim sebep-secim" role="group" aria-labelledby="sebep-baslik">
          {SEBEPLER.map((x) => <Bas key={x} aria-pressed={sebep === x} onClick={() => setSebep(sebep === x ? '' : x)}>{x}</Bas>)}
        </div>
        <input className="not-giris" placeholder="Başka bir şeyse yaz" value={sebepNot} onChange={(e) => setSebepNot(e.target.value)} aria-label="Sebebi yaz" />
        <p className="kucuk">Koçun bunu görür.</p>
        <div className="panel-dugmeler">
          <Bas className="dugme sade" onClick={() => setMod('menu')}>Vazgeç</Bas>
          <Bas className="dugme dolu" disabled={!sebep && !sebepNot.trim()} onClick={yapamadim}>Kaydet</Bas>
        </div>
      </div>
    )
  }

  return (
    <>
      <p className="kucuk panel-bilgi">{bilgi}</p>
      {gorevNotu(blok) && <p className="panel-bilgi">{gorevNotu(blok)}</p>}
      {video && secilen && (
        <div className="vd-blok">
          <VideoOynatici video={secilen} konuId={blok.konu_id} planId={blok.id} izlendiSonra={() => setIzlendi(true)} />
          {izlendi && blok.durum !== 'yapildi' && (
            <div className="vd-blok-sor">
              <p>Videoyu izledin. Bloğu da bitti sayalım mı?</p>
              <div className="panel-dugmeler">
                <Bas className="dugme sade" onClick={() => setIzlendi(false)}>Şimdi değil</Bas>
                <Bas className="dugme dolu" onClick={blokBitti}>Bloğu bitti say</Bas>
              </div>
            </div>
          )}
        </div>
      )}
      <ul className="cizgili islemler">
        <li><Bas className="islem" onClick={() => { kapat(); git(`/sayac?plan=${blok.id}`) }}><span className="el">Başla</span><span className="kucuk">sayaçla çalış</span></Bas></li>
        <li><Bas className="islem" onClick={() => setMod('yaptim')}><span className="el">Yaptım</span><span className="kucuk">{video ? 'süreyi gir' : 'soru sayılarını gir'}</span></Bas></li>
        {(blok.durum === 'bekliyor' || blok.durum === 'yapilamadi') && <li><Bas className="islem" onClick={() => (blok.durum === 'yapilamadi' ? isaretKaldir() : setMod('yapamadim'))}><span className="el">{blok.durum === 'yapilamadi' ? 'İşareti kaldır' : 'Yapamadım'}</span><span className="kucuk">{blok.durum === 'yapilamadi' ? 'tekrar bekliyor olsun' : 'sebebini seç, kırmızı olsun'}</span></Bas></li>}
        {blok.durum !== 'kaydirildi' && <li><Bas className="islem" onClick={kaydir}><span className="el">Kaydır</span><span className="kucuk">sonraki güne al</span></Bas></li>}
      </ul>
    </>
  )
}

/* ---------- Konu tekrarı paneli ---------- */

function KonuTekrarPanel({ konu, kapat }: { konu: Konu; kapat: () => void }) {
  const a = useAyarlar()
  const [d, setD] = useState({ cozulen: 0, dogru: 0, yanlis: 0 })
  const gun = a.konu_tekrar_gun[konu.tekrar_asamasi]
  const bitti = () => {
    const cozulen = Math.max(d.cozulen, d.dogru + d.yanlis)
    coklu([
      { tip: 'kaydet', sekme: 'Konular', satir: { id: konu.id, ...konuTekrarYapildi(konu, a) } },
      { tip: 'kaydet', sekme: 'Calismalar', satir: calismaSatiri({ konu_id: konu.id, tip: 'tekrar', cozulen, dogru: d.dogru, yanlis: d.yanlis, bos: bosHesap(cozulen, d.dogru, d.yanlis) }) },
    ])
    kapat()
    toast('Tekrar kaydedildi')
  }
  return (
    <div className="yaptim">
      <p className="kucuk panel-bilgi">{dersEtiket(konu)}{gun ? `, ${gun}. gün tekrarı` : ''}. Soru çözdüysen sayıları gir, istersen boş bırak.</p>
      <SayiAlanlari d={d} set={(p) => setD((x) => ({ ...x, ...p }))} />
      <div className="panel-dugmeler tek">
        <Bas className="dugme dolu" onClick={bitti}>Tekrar ettim</Bas>
      </div>
    </div>
  )
}

/* ---------- Yanlış tekrarı paneli ---------- */

function YanlisPanel({ yanlis, konu, sonraki, sira, toplam }: { yanlis: Yanlis; konu?: Konu; sonraki: () => void; sira: number; toplam: number }) {
  const a = useAyarlar()
  const [notAcik, setNotAcik] = useState(false)
  const ek = yanlis.dosyalar.find((e) => e.tip === 'foto') ?? yanlis.dosyalar[0]
  const notVar = !!(yanlis.not || yanlis.koc_yorumu)
  const sonuc = (cozebildi: boolean) => {
    const s = yanlisTekrarSonucu(yanlis.tekrar_asamasi, cozebildi, a)
    kaydet('Yanlislar', { id: yanlis.id, ...s, ...(cozebildi && !s.sonraki_tekrar ? { cozuldu: true } : {}) })
    if (!cozebildi) titret()
    sonraki()
  }
  const notlar = (
    <>
      {yanlis.not && <p className="yanlis-not">{yanlis.not}</p>}
      {yanlis.koc_yorumu && <p className="yanlis-not kucuk">Koç: {yanlis.koc_yorumu}</p>}
    </>
  )
  return (
    <div className="yanlis-panel">
      <p className="kucuk panel-bilgi">{toplam > 1 && <b className="yanlis-sira">{sira} / {toplam}</b>}{[yanlis.kaynak_adi, konu?.konu].filter(Boolean).join(', ')}</p>
      {ek ? (
        <>
          <div className="yanlis-ek"><EkBuyuk ek={ek} /></div>
          {notVar && (notAcik ? notlar : <Bas className="yanlis-not-ac" onClick={() => setNotAcik(true)}>Notu ve koç yorumunu göster</Bas>)}
        </>
      ) : (
        <>
          <p className="yanlis-konu">{konu?.konu || 'Soru'}</p>
          {notlar}
        </>
      )}
      <div className="panel-dugmeler yanlis-sonuc">
        <Bas className="dugme sade" onClick={() => sonuc(false)}>Çözemedim</Bas>
        <Bas className="dugme dolu" onClick={() => sonuc(true)}>Çözebildim</Bas>
      </div>
    </div>
  )
}
