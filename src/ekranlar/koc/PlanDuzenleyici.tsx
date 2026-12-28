// Koç paneli: plan düzenleyici (Gün / Hafta / Ay). Taslak hafta oluşturma, sürükle-bırak, yayınlama.
import '../../stiller/koc-plan.css'
import '../../stiller/program.css'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AltPanel, Bas, YAY } from '../../bilesenler/ortak'
import { bekleyenMi, degistir, guncelPlan, silmeyiBeklet, yayinla as yayinSatirlari } from '../../lib/bekleyen'
import { coklu, durumAl, kaydet, sil, useVeri, yeniId } from '../../lib/depo'
import { cezaPuani, useAyarlar } from '../../lib/hesap'
import { simdiDakika } from '../../lib/otoplan'
import { planIstekAcik, planIstekYeri } from '../../lib/planIstek'
import { bitisTahmini, konuBitisHedefi, odulMu, OTO_EK, otoBlok, programHaftasi, tumProgram } from '../../lib/program'
import { bugun, gunAy, gunEkle, gunden, haftaBasi, isoGun, uzunGun } from '../../lib/tarih'
import type { Istek, PlanBlok } from '../../lib/tipler'
import AyGorunum from './plan/AyGorunum'
import BlokForm, { type BlokTaslak } from './plan/BlokForm'
import GunNotu from './plan/GunNotu'
import { ADIM, BAS_DK, SON_DK, ayYil, cakisir, dk, saat, tut } from './plan/ortak'
import PlanIstekleri from './plan/PlanIstekleri'
import Zaman from './plan/Zaman'

type Gorunum = 'gun' | 'hafta' | 'ay'
const GORUNUMLER: { id: Gorunum; ad: string }[] = [{ id: 'gun', ad: 'Gün' }, { id: 'hafta', ad: 'Hafta' }, { id: 'ay', ad: 'Ay' }]

const oku = (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }
const yaz = (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch { /* yok */ } }

/** Ekran genişliği sorgusu (iPad'de düzenleme paneli alttan açılsın diye) */
function useSorgu(q: string) {
  const [e, setE] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const f = () => setE(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [q])
  return e
}

/** Yayındaki iş: değişiklik "Değişiklikleri yayınla"ya kadar bekler.
 *  Koçun değiştirdiği taslak artık onundur: yeni kimlik alır, program yeniden dizilirken korunur */
function blokYaz(b: PlanBlok) {
  const plan = durumAl().veri.Plan
  const eski = plan.find((x) => x.id === b.id)
  if (eski?.yayinlandi) {
    const d = degistir(plan, b)
    if (d.length) coklu(d)
    return
  }
  if (!eski || !otoBlok(eski)) { kaydet('Plan', { ...b }); return }
  coklu([
    { tip: 'sil', sekme: 'Plan', satir: { id: b.id } },
    { tip: 'kaydet', sekme: 'Plan', satir: { ...b, id: yeniId('p') } as unknown as Record<string, unknown> },
  ])
}

export default function PlanDuzenleyici() {
  const ham = useVeri()
  // Ekranda bekleyen değişiklikler uygulanmış hâliyle görünür
  const v = useMemo(() => ({ ...ham, Plan: guncelPlan(ham.Plan, true) }), [ham])
  const a = useAyarlar()
  const bugunStr = bugun()

  const [gorunum, setGorunum] = useState<Gorunum>(() => { const g = oku('koc-plan-gorunum'); return g === 'gun' || g === 'ay' ? g : 'hafta' })
  const [tarih, setTarih] = useState(() => oku('koc-plan-tarih') || bugunStr)
  const [panel, setPanel] = useState<BlokTaslak | null>(null)
  const altta = useSorgu('(max-width: 1180px)')
  const sonPanel = useRef<BlokTaslak | null>(null)
  if (panel) sonPanel.current = panel
  const [onay, setOnay] = useState<'olustur' | 'sil' | 'hepsi' | 'geri' | null>(null)
  const [anim, setAnim] = useState<Map<string, number>>(() => new Map())

  useEffect(() => { yaz('koc-plan-gorunum', gorunum) }, [gorunum])
  useEffect(() => { yaz('koc-plan-tarih', tarih) }, [tarih])
  useEffect(() => {
    if (!onay) return
    const t = setTimeout(() => setOnay(null), 4500)
    return () => clearTimeout(t)
  }, [onay])
  useEffect(() => {
    if (!anim.size) return
    const t = setTimeout(() => setAnim(new Map()), 3000)
    return () => clearTimeout(t)
  }, [anim])

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])
  const hb = haftaBasi(tarih)
  const hSon = gunEkle(hb, 6)
  const haftaGunleri = useMemo(() => Array.from({ length: 7 }, (_, i) => gunEkle(hb, i)), [hb])
  const cezaGun = useMemo(() => {
    // Gün gün ceza: diğer ekranlarla aynı hesap (toplam dakika / 60 × saat başı ceza)
    const gunluk = new Map<string, { dk: number }[]>()
    for (const c of v.Cezalar) gunluk.set(c.tarih, [...(gunluk.get(c.tarih) || []), c])
    return new Map([...gunluk.entries()].map(([t, l]) => [t, cezaPuani(l, a)]))
  }, [v.Cezalar, a])
  const haftaBloklari = useMemo(() => v.Plan.filter((b) => b.tarih >= hb && b.tarih <= hSon), [v.Plan, hb, hSon])
  const bekleyenler = useMemo(() => ham.Plan.filter(bekleyenMi), [ham.Plan])
  const yayindaki = useMemo(() => new Set(ham.Plan.filter((b) => b.yayinlandi).map((b) => b.id)), [ham.Plan])
  const taslaklar = useMemo(() => haftaBloklari.filter((b) => !b.yayinlandi && !yayindaki.has(b.id)), [haftaBloklari, yayindaki])

  const ozet = useMemo(() => {
    let dak = 0, tyt = 0, ayt = 0, deneme = 0
    for (const b of haftaBloklari) {
      if (b.durum === 'kaydirildi' || odulMu(b)) continue
      dak += Math.max(0, dk(b.bitis_saati) - dk(b.baslangic_saati))
      const k = konular.get(b.konu_id)
      if (k?.sinav === 'TYT') tyt++
      else if (k?.sinav === 'AYT') ayt++
      if (b.tip === 'deneme') deneme++
    }
    const top = tyt + ayt
    return { saat: Math.round(dak / 6) / 10, tytYuzde: top ? Math.round((tyt / top) * 100) : 0, aytYuzde: top ? 100 - Math.round((tyt / top) * 100) : 0, deneme, bos: top === 0 }
  }, [haftaBloklari, konular])

  const bitis = useMemo(() => (v.Konular.length ? bitisTahmini(ham, a) : undefined), [ham.Konular, ham.Plan, a]) // eslint-disable-line react-hooks/exhaustive-deps
  const hedefGun = konuBitisHedefi(a)

  /* ---- Öğrencinin değişiklik istekleri ---- */
  const istekli = useMemo(() => new Set(v.Istekler.filter(planIstekAcik).map((i) => planIstekYeri(i).hedef)), [v.Istekler])
  const istegeGit = (i: Istek) => {
    const { tarih: t, hedef } = planIstekYeri(i)
    const blok = v.Plan.find((b) => b.id === hedef)
    setTarih(blok?.tarih || t)
    if (gorunum === 'ay') setGorunum('hafta')
    if (blok) setPanel({ blok, yeni: false })
    else if (hedef.includes(':')) yeni(t, dk(hedef))
    else toast('Bu iş artık planda yok.')
  }

  /* ---- Gezinme ---- */
  const git = (yon: -1 | 1) => {
    if (gorunum === 'gun') setTarih(gunEkle(tarih, yon))
    else if (gorunum === 'hafta') setTarih(gunEkle(tarih, 7 * yon))
    else { const d = gunden(tarih); setTarih(isoGun(new Date(d.getFullYear(), d.getMonth() + yon, 1))) }
  }
  const etiket = gorunum === 'gun' ? uzunGun(tarih) : gorunum === 'hafta' ? `${gunAy(hb)} - ${gunAy(hSon)}` : ayYil(tarih)

  /* ---- Blok işlemleri ---- */
  const tasi = useCallback((id: string, t: string, bas: number, bit: number) => {
    const b = guncelPlan(durumAl().veri.Plan).find((x) => x.id === id)
    if (b) blokYaz({ ...b, tarih: t, baslangic_saati: saat(bas), bitis_saati: saat(bit) })
  }, [])
  const ac = useCallback((b: PlanBlok) => setPanel({ blok: b, yeni: false }), [])
  const yeni = useCallback((t: string, dakika: number) => {
    const bas = tut(dakika, BAS_DK, SON_DK - ADIM)
    const bit = Math.min(bas + a.odak_dk, SON_DK)
    setPanel({
      yeni: true,
      blok: { id: yeniId('p'), tarih: t, baslangic_saati: saat(bas), bitis_saati: saat(bit), konu_id: '', serbest_gorev: '', tip: 'soru', hedef_soru: 40, durum: 'bekliyor', yayinlandi: false, yayin_tarihi: '', sira: 0 },
    })
  }, [a.odak_dk])
  const panelKapat = useCallback(() => setPanel(null), [])
  const formKaydet = useCallback((b: PlanBlok, yeniMi: boolean) => {
    if (yeniMi) {
      const sira = Math.max(0, ...durumAl().veri.Plan.filter((x) => x.tarih === b.tarih).map((x) => x.sira)) + 1
      kaydet('Plan', { ...b, sira })
    } else blokYaz(b)
    setPanel(null)
  }, [])
  const formSil = useCallback((id: string) => {
    const plan = durumAl().veri.Plan
    const asil = plan.find((b) => b.id === id)
    if (asil?.yayinlandi) coklu(silmeyiBeklet(plan, asil))
    else sil('Plan', id)
    setPanel(null)
    toast(asil?.yayinlandi ? 'Blok silindi. Yayınlayınca öğrenciden de kalkar.' : 'Blok silindi.')
  }, [])

  /* ---- Araç çubuğu ---- */
  const olustur = () => {
    if (taslaklar.length && onay !== 'olustur') { setOnay('olustur'); return }
    setOnay(null)
    const yayinli = v.Plan.filter((b) => yayindaki.has(b.id) && b.tarih >= hb && b.tarih <= hSon)
    const uretilen = programHaftasi({ ...v, Plan: v.Plan.filter((b) => !taslaklar.includes(b)) }, a, { haftaBasi: hb, simdiDk: simdiDakika(), ...(yayinli.length ? {} : { onEk: OTO_EK }) })
    const yeniler = uretilen.filter((n) => !yayinli.some((y) => cakisir(n, y)))
    const atlanan = uretilen.length - yeniler.length
    coklu([
      ...taslaklar.map((b) => ({ tip: 'sil' as const, sekme: 'Plan' as const, satir: { id: b.id } })),
      ...yeniler.map((b) => ({ tip: 'kaydet' as const, sekme: 'Plan' as const, satir: { ...b } as unknown as Record<string, unknown> })),
    ])
    setAnim(new Map(yeniler.map((b, i) => [b.id, i])))
    if (gorunum === 'ay') setGorunum('hafta')
    toast(yeniler.length ? `${yeniler.length} blok taslak olarak eklendi${atlanan ? `, ${atlanan} blok yayınlanmışlarla çakıştığı için atlandı` : ''}.` : 'Bu hafta için eklenecek blok çıkmadı.')
  }
  const sonunaKadar = () => {
    const { degisiklikler, son, blok } = tumProgram(ham, a, { simdiDk: simdiDakika() })
    if (degisiklikler.length) coklu(degisiklikler)
    setGorunum('ay')
    toast(!blok ? 'Planlanacak konu kalmadı.' : degisiklikler.length ? `Konuların bittiği ${gunAy(son)} gününe kadar taslak hazır.` : 'Program zaten güncel.')
  }
  const yayinla = () => {
    if (!taslaklar.length) return
    coklu(yayinSatirlari(ham.Plan, taslaklar))
    toast(`${taslaklar.length} blok yayınlandı. Öğrenci ekranında görünecek.`)
  }
  const tumTaslak = useMemo(() => ham.Plan.filter((b) => !b.yayinlandi && !bekleyenMi(b) && b.tarih >= bugunStr), [ham.Plan, bugunStr])
  const otoVar = tumTaslak.some(otoBlok)
  // Koçun kendi eliyle yaptıkları: değiştirdiği, sildiği, eklediği işler (programın taslakları değil)
  const degisenler = useMemo(() => [...bekleyenler, ...tumTaslak.filter((b) => !otoBlok(b))], [bekleyenler, tumTaslak])
  const degisenleriYayinla = () => {
    if (!degisenler.length) return
    coklu(yayinSatirlari(ham.Plan, degisenler))
    toast(`${degisenler.length} değişiklik yayınlandı. Öğrenci ekranı kendiliğinden güncellenir.`)
  }
  const degisenleriGeriAl = () => {
    if (onay !== 'geri') { setOnay('geri'); return }
    setOnay(null)
    coklu(bekleyenler.map((b) => ({ tip: 'sil' as const, sekme: 'Plan' as const, satir: { id: b.id } })))
    toast('Yayındaki işler eski hâline döndü.')
  }
  const hepsiniYayinla = () => {
    if (!tumTaslak.length) return
    if (onay !== 'hepsi') { setOnay('hepsi'); return }
    setOnay(null)
    coklu(yayinSatirlari(ham.Plan, tumTaslak))
    toast(`${tumTaslak.length} blok yayınlandı. Öğrenci ekranında görünecek.`)
  }
  const taslagiSil = () => {
    if (!taslaklar.length) return
    if (onay !== 'sil') { setOnay('sil'); return }
    setOnay(null)
    coklu(taslaklar.map((b) => ({ tip: 'sil' as const, sekme: 'Plan' as const, satir: { id: b.id } })))
    toast(`${taslaklar.length} taslak blok silindi.`)
  }

  const gunBloklari = useMemo(() => v.Plan.filter((b) => b.tarih === tarih), [v.Plan, tarih])

  return (
    <div className="koc-sayfa plan-sayfa">
      <div className="koc-baslik">
        <h1>Plan</h1>
        <div className="pz-baslik-sag">
          <div className="pz-gorunum" role="tablist" aria-label="Görünüm">
            {GORUNUMLER.map((g) => (
              <Bas key={g.id} role="tab" aria-selected={gorunum === g.id} className={gorunum === g.id ? 'aktif' : ''} onClick={() => setGorunum(g.id)}>
                {g.ad}
                {gorunum === g.id && <motion.span layoutId="plan-gorunum-cizgi" className="pz-gorunum-cizgi" transition={YAY} />}
              </Bas>
            ))}
          </div>
          <div className="pz-gezin">
            <Bas aria-label="Önceki" onClick={() => git(-1)}>‹</Bas>
            <Bas className="pz-bugun" onClick={() => setTarih(bugunStr)}>bugün</Bas>
            <Bas aria-label="Sonraki" onClick={() => git(1)}>›</Bas>
            <span className="pz-etiket">{etiket}</span>
          </div>
        </div>
      </div>

      <div className="pz-arac">
        <div className="pz-arac-sol">
          {gorunum !== 'ay' && <>
          <Bas className={`dugme ${onay === 'olustur' ? 'kirmizi' : 'dolu'}`} onClick={olustur}>{onay === 'olustur' ? 'Taslağın üstüne yaz?' : 'Haftayı oluştur'}</Bas>
          {onay === 'olustur' && <Bas className="dugme sade" onClick={() => setOnay(null)}>Vazgeç</Bas>}
          </>}
          <Bas className={`dugme ${degisenler.length ? 'dolu' : 'sade'}`} disabled={!degisenler.length} onClick={degisenleriYayinla}>Değişiklikleri yayınla ({degisenler.length})</Bas>
          {bekleyenler.length > 0 && <Bas className={`dugme ${onay === 'geri' ? 'kirmizi' : 'sade'}`} onClick={degisenleriGeriAl}>{onay === 'geri' ? 'Evet, geri al' : 'Geri al'}</Bas>}
          <Bas className="dugme sade" onClick={sonunaKadar}>Sonuna kadar planla</Bas>
          {gorunum === 'ay' && otoVar && <Bas className={`dugme ${onay === 'hepsi' ? 'kirmizi' : 'sade'}`} disabled={!tumTaslak.length} onClick={hepsiniYayinla}>{onay === 'hepsi' ? 'Evet, hepsini yayınla' : `Hepsini yayınla (${tumTaslak.length})`}</Bas>}
          {gorunum !== 'ay' && <>
          <Bas className="dugme sade" disabled={!taslaklar.length} onClick={yayinla}>Yayınla ({taslaklar.length})</Bas>
          <Bas className={`dugme ${onay === 'sil' ? 'kirmizi' : 'sade'}`} disabled={!taslaklar.length} onClick={taslagiSil}>{onay === 'sil' ? 'Evet, taslağı sil' : 'Taslağı sil'}</Bas>
          </>}
        </div>
        <p className="pz-ozet">
          <span><b>{ozet.saat.toLocaleString('tr-TR')}</b> saat</span>
          <span>{ozet.bos ? 'TYT / AYT yok' : <>TYT <b>%{ozet.tytYuzde}</b>, AYT <b>%{ozet.aytYuzde}</b></>}</span>
          <span><b>{ozet.deneme}</b> deneme</span>
        </p>
      </div>

      {bitis !== undefined && (
        <p className="pz-bitis">
          Plan aksamazsa konular {bitis ? <b>{gunAy(bitis)}</b> : <b>sınava kadar bitmiyor</b>}{bitis ? ' günü biter' : ''}. Hedef {gunAy(hedefGun)}:{' '}
          <span className={`fos ${bitis && bitis <= hedefGun ? 'yesil' : 'kirmizi'}`}>{bitis && bitis <= hedefGun ? 'yetişiyor' : 'yetişmiyor'}</span>
        </p>
      )}

      <PlanIstekleri git={istegeGit} />

      {gorunum === 'ay' && <p className="kucuk pz-ipucu">Güne dokun, işlerini gör. Tek hafta yayınlamak için Hafta görünümüne geç.</p>}
      {gorunum !== 'ay' && (
        <p className="kucuk pz-ipucu">Boş alana çift tıkla (iPad'de uzun bas), blok ekle. Sürükle, taşı. Alt kenarından çek, süreyi değiştir. Kesik kenarlı olanlar taslak; Değişiklikleri yayınla deyince öğrenciye geçer.</p>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={gorunum} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          {gorunum === 'hafta' && (
            <Zaman gunler={haftaGunleri} ceza={cezaGun} bloklar={haftaBloklari} konular={konular} bugun={bugunStr} anim={anim} istekli={istekli} ac={ac} yeni={yeni} tasi={tasi} />
          )}
          {gorunum === 'gun' && (
            <div className="pz-gun-duzen">
              <Zaman gunler={[tarih]} bloklar={gunBloklari} konular={konular} bugun={bugunStr} anim={anim} istekli={istekli} ac={ac} yeni={yeni} tasi={tasi} />
              <GunNotu tarih={tarih} />
            </div>
          )}
          {gorunum === 'ay' && (
            <AyGorunum konular={konular} ay={tarih} bugun={bugunStr} plan={v.Plan} denemeler={v.Denemeler} hedefler={v.DonemHedefleri} git={(g) => { setTarih(g); setGorunum('gun') }} />
          )}
        </motion.div>
      </AnimatePresence>

      {altta ? (
        <AltPanel acik={!!panel} kapat={panelKapat} baslik={sonPanel.current?.yeni ? 'Yeni blok' : 'Bloğu düzenle'}>
          {sonPanel.current && <BlokForm key={sonPanel.current.blok.id} taslak={sonPanel.current} konular={v.Konular} kapat={panelKapat} kaydet={formKaydet} sil={formSil} altta />}
        </AltPanel>
      ) : (
        <AnimatePresence>
          {panel && (
            <BlokForm key={panel.blok.id} taslak={panel} konular={v.Konular} kapat={panelKapat} kaydet={formKaydet} sil={formSil} />
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
