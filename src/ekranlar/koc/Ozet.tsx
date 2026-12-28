// Koç paneli açılışı: haftalık özet.
// Sayılar, geçen haftayla karşılaştırma, en çok yanlış yapılan konular, yanlış sebepleri, gün gün çalışma şeridi.

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import BosKonular from './BosKonular'
import GunDurumu from './GunDurumu'
import { odulMu } from '../../lib/program'
import { msuBasvurdu, msuHatirlatma } from '../../lib/msu'
import { useVeri } from '../../lib/depo'
import { cezaPuani, konuYanlislari, netYaz, useAyarlar } from '../../lib/hesap'
import { AYLAR, bugun, goreceli, saatYaz, gunAdi, gunAy, gunEkle, gunFarki, gunden, haftaBasi, uzunGun } from '../../lib/tarih'
import type { Calisma, PlanBlok } from '../../lib/tipler'
import '../../stiller/koc-ozet.css'

/* ---------- Hesaplar ---------- */

const SEBEPLER = ['bilgi eksiği', 'dikkatsizlik', 'süre', 'yanlış okuma', 'belirtilmemiş'] as const
type SebepAd = (typeof SEBEPLER)[number]
const DESEN: Record<SebepAd, string> = {
  'bilgi eksiği': 'oz-d-dolu',
  dikkatsizlik: 'oz-d-capraz',
  süre: 'oz-d-nokta',
  'yanlış okuma': 'oz-d-kare',
  belirtilmemiş: 'oz-d-bos',
}

const aralikta = (tarih: string, bas: string, bit: string) => {
  const t = tarih.slice(0, 10)
  return t >= bas && t <= bit
}

interface Toplam { sure: number; soru: number; dogru: number; yanlis: number }

function haftaToplam(c: Calisma[]): Toplam {
  return c.reduce<Toplam>(
    (t, x) => ({ sure: t.sure + x.sure_dk, soru: t.soru + x.cozulen, dogru: t.dogru + x.dogru, yanlis: t.yanlis + x.yanlis }),
    { sure: 0, soru: 0, dogru: 0, yanlis: 0 },
  )
}

const dogrulukOrani = (t: Toplam) => (t.dogru + t.yanlis > 0 ? t.dogru / (t.dogru + t.yanlis) : null)

function planOrani(p: PlanBlok[]): number | null {
  const pay = p.filter((b) => b.durum !== 'kaydirildi' && !odulMu(b))
  if (!pay.length) return null
  return pay.filter((b) => b.durum === 'yapildi').length / pay.length
}

function sureParca(dk: number) {
  const sa = Math.floor(dk / 60)
  return { sa, dk: dk % 60 }
}

function sureMetin(dk: number) {
  const { sa, dk: d } = sureParca(dk)
  if (sa && d) return `${sa} sa ${d} dk`
  if (sa) return `${sa} sa`
  return `${d} dk`
}

/** Karşılaştırma satırı: yön ve metin */
function fark(simdi: number | null, once: number | null, yaz: (n: number) => string): { yon: 'yukari' | 'asagi' | 'ayni' | 'yok'; metin: string } {
  if (simdi === null || once === null) return { yon: 'yok', metin: 'geçen hafta veri yok' }
  const f = simdi - once
  if (Math.abs(f) < 1e-9) return { yon: 'ayni', metin: 'geçen haftayla aynı' }
  return f > 0 ? { yon: 'yukari', metin: `↑ ${yaz(f)}` } : { yon: 'asagi', metin: `↓ ${yaz(-f)}` }
}

function sonKayitYaz(t: string): string {
  if (t.length > 10) return goreceli(t)
  const f = gunFarki(t, bugun())
  if (f === 0) return 'bugün'
  if (f === 1) return 'dün'
  return uzunGun(t)
}

function haftaEtiketi(b: string): string {
  const s = gunEkle(b, 6)
  const yil = new Date().getFullYear()
  const ek = gunden(s).getFullYear() !== yil ? ` ${gunden(s).getFullYear()}` : ''
  return `${gunAy(b)} – ${gunAy(s)}${ek}`
}

/* ---------- Ekran ---------- */

export default function Ozet() {
  const v = useVeri()
  const buHafta = haftaBasi(bugun())
  const [hafta, setHafta] = useState(buHafta)
  const bit = gunEkle(hafta, 6)
  const oncekiBas = gunEkle(hafta, -7)
  const oncekiBit = gunEkle(hafta, -1)

  const ayar = useAyarlar()
  const msuNot = msuBasvurdu(v.KocNotlari, ayar)
  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])

  const o = useMemo(() => {
    const cs = v.Calismalar.filter((c) => aralikta(c.tarih, hafta, bit))
    const cOnce = v.Calismalar.filter((c) => aralikta(c.tarih, oncekiBas, oncekiBit))
    const ps = v.Plan.filter((p) => p.yayinlandi && aralikta(p.tarih, hafta, bit))
    const pOnce = v.Plan.filter((p) => p.yayinlandi && aralikta(p.tarih, oncekiBas, oncekiBit))
    const ys = v.Yanlislar.filter((y) => aralikta(y.tarih, hafta, bit))
    const t = haftaToplam(cs)
    const to = haftaToplam(cOnce)
    return {
      t, to, cs, cOnce, ys,
      dogruluk: dogrulukOrani(t), dogrulukOnce: cOnce.length ? dogrulukOrani(to) : null,
      plan: planOrani(ps), planOnce: planOrani(pOnce),
      cOnceVar: cOnce.length > 0,
    }
  }, [v.Calismalar, v.Plan, v.Yanlislar, hafta, bit, oncekiBas, oncekiBit])

  /* En çok yanlış yapılan 5 konu */
  const enCok = useMemo(() => {
    const ids = new Set<string>()
    for (const c of o.cs) if (c.yanlis > 0 && c.konu_id) ids.add(c.konu_id)
    for (const y of o.ys) if (y.konu_id) ids.add(y.konu_id)
    return [...ids]
      .map((id) => ({ id, ...konuYanlislari(v, id, hafta, bit) }))
      .sort((x, y) => y.cozulenYanlis - x.cozulenYanlis || y.kayitliYanlis - x.kayitliYanlis)
      .slice(0, 5)
  }, [o.cs, o.ys, v.Calismalar, v.Yanlislar, hafta, bit]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Yapılmayan saatler ve ceza */
  const ceza = useMemo(() => {
    const planlar = new Map(v.Plan.map((p) => [p.id, p]))
    const bu = v.Cezalar.filter((c) => aralikta(c.tarih, hafta, bit))
    const once = v.Cezalar.filter((c) => aralikta(c.tarih, oncekiBas, oncekiBit))
    const toplam = cezaPuani(bu, ayar)
    const toplamOnce = cezaPuani(once, ayar)
    const gunler = Array.from({ length: 7 }, (_, i) => {
      const g = gunEkle(hafta, i)
      const l = bu.filter((c) => c.tarih === g)
      return { g, dk: l.reduce((t, c) => t + c.dk, 0), puan: cezaPuani(l, ayar) }
    })
    const liste = bu.slice().sort((a, b) => (a.tarih === b.tarih ? (planlar.get(a.plan_id)?.baslangic_saati || '').localeCompare(planlar.get(b.plan_id)?.baslangic_saati || '') : a.tarih.localeCompare(b.tarih)))
      .map((c) => ({ c, p: planlar.get(c.plan_id) }))
    return { toplam, toplamOnce, once: once.length > 0, gunler, liste }
  }, [v.Cezalar, v.Plan, hafta, bit, oncekiBas, oncekiBit, ayar])

  /* WhatsApp'a yapıştırılacak sade haftalık rapor */
  function raporKopyala() {
    const yuzde = (n: number | null) => (n === null ? '-' : `%${Math.round(n * 100)}`)
    const sonDeneme = (tur: 'TYT' | 'AYT') => v.Denemeler.filter((d) => d.tur === tur && d.tarih <= bit).sort((x, y) => y.tarih.localeCompare(x.tarih))[0]
    const satirlar = [
      `Haftalık özet, ${haftaEtiketi(hafta)}`,
      `Çalışma: ${sureMetin(o.t.sure)}${o.cOnceVar ? ` (geçen hafta ${sureMetin(o.to.sure)})` : ''}`,
      `Çözülen soru: ${o.t.soru}, doğruluk ${yuzde(o.dogruluk)}`,
      `Planın yapılan kısmı: ${yuzde(o.plan)}`,
      `Yapılmayan saatler: ${ceza.toplam > 0 ? `${sureMetin(ceza.gunler.reduce((t, g) => t + g.dk, 0))}, ${netYaz(ceza.toplam)} ceza puanı` : 'yok'}`,
      enCok.length ? `En çok yanlış: ${enCok.slice(0, 3).map((x) => `${konular.get(x.id)?.konu ?? x.id} (${x.cozulenYanlis} yanlış, ${x.kayitliYanlis} kayıtlı)`).join(', ')}` : '',
      ...(['TYT', 'AYT'] as const).map((t) => { const d = sonDeneme(t); return d ? `Son ${t} denemesi: ${netYaz(d.toplam_net)} net (${d.yayin || 'yayın yok'})` : '' }),
    ].filter(Boolean)
    const metin = satirlar.join('\n')
    navigator.clipboard?.writeText(metin).then(() => toast('Rapor kopyalandı. WhatsApp\'a yapıştırabilirsin.'), () => toast('Kopyalanamadı.'))
  }

  /* Sebep dağılımı */
  const sebepSayi = useMemo(() => {
    const m: Record<SebepAd, number> = { 'bilgi eksiği': 0, dikkatsizlik: 0, süre: 0, 'yanlış okuma': 0, belirtilmemiş: 0 }
    for (const y of o.ys) m[(y.sebep || 'belirtilmemiş') as SebepAd]++
    return m
  }, [o.ys])
  const sebepToplam = o.ys.length

  /* Gün gün şerit: seçili haftada biten son 16 hafta */
  const SUTUN = 16
  const seritBas = gunEkle(hafta, -7 * (SUTUN - 1))
  const gunler = useMemo(() => {
    const m = new Map<string, { dk: number; soru: number }>()
    for (const c of v.Calismalar) {
      const t = c.tarih.slice(0, 10)
      if (t < seritBas || t > bit) continue
      const x = m.get(t) || { dk: 0, soru: 0 }
      x.dk += c.sure_dk
      x.soru += c.cozulen
      m.set(t, x)
    }
    return m
  }, [v.Calismalar, seritBas, bit])

  const sutunlar = useMemo(
    () => Array.from({ length: SUTUN }, (_, i) => {
      const bas = gunEkle(seritBas, i * 7)
      return { bas, gunler: Array.from({ length: 7 }, (_, j) => gunEkle(bas, j)) }
    }),
    [seritBas],
  )

  /* Küçük satır bilgileri */
  const okunmamis = v.KocNotlari.filter((n) => !n.okundu_tarihi).length
  const sonKayit = useMemo(() => {
    let en = ''
    for (const c of v.Calismalar) if (c.tarih > en) en = c.tarih
    for (const y of v.Yanlislar) if (y.tarih > en) en = y.tarih
    return en
  }, [v.Calismalar, v.Yanlislar])

  const f = {
    sure: fark(o.t.sure, o.cOnceVar ? o.to.sure : null, (n) => sureMetin(Math.round(n))),
    soru: fark(o.t.soru, o.cOnceVar ? o.to.soru : null, (n) => String(Math.round(n))),
    dogruluk: fark(o.dogruluk, o.dogrulukOnce, (n) => `%${Math.round(n * 100)}`),
    plan: fark(o.plan, o.planOnce, (n) => `%${Math.round(n * 100)}`),
  }

  const sure = sureParca(o.t.sure)
  const enBuyukSayi = Math.max(1, ...enCok.map((x) => Math.max(x.cozulenYanlis, x.kayitliYanlis)))

  return (
    <div className="koc-sayfa oz">
      <div className="koc-baslik">
        <h1>Haftalık özet</h1>
        <div className="oz-hafta" role="group" aria-label="Hafta seçici">
          <Bas className="oz-ok" aria-label="Önceki hafta" onClick={() => setHafta(gunEkle(hafta, -7))}>‹</Bas>
          <span className="oz-hafta-ad">{haftaEtiketi(hafta)}</span>
          <Bas className="oz-ok" aria-label="Sonraki hafta" disabled={hafta >= buHafta} onClick={() => setHafta(gunEkle(hafta, 7))}>›</Bas>
          {hafta !== buHafta && <Bas className="oz-bu-hafta kucuk" onClick={() => setHafta(buHafta)}>bu hafta</Bas>}
          <Bas className="dugme sade oz-kopyala" onClick={raporKopyala}>Raporu kopyala</Bas>
        </div>
      </div>

      {(msuNot || msuHatirlatma(ayar, bugun())) && bugun() <= ayar.msu_tarihi && (
        <p className="oz-satir kucuk"><span>MSÜ başvurusu: <b>{msuNot ? `başvurdu (${gunAy(msuNot.tarih.slice(0, 10))})` : `henüz başvurmadı, son gün ${gunAy(ayar.msu_basvuru_son)}`}</b></span></p>
      )}

      <GunDurumu />

      <BosKonular />

      <div className="oz-bolum"><h2>Haftanın toplamı</h2></div>
      <div className="oz-sayilar">
        <Sayi etiket="çalışma süresi" fark={f.sure}>
          {sure.sa > 0 && <>{sure.sa}<small>sa</small> </>}
          {sure.dk}<small>dk</small>
        </Sayi>
        <Sayi etiket="çözülen soru" fark={f.soru}>{o.t.soru}</Sayi>
        <Sayi etiket="doğruluk" fark={f.dogruluk}>
          {o.dogruluk === null ? '—' : <><small>%</small>{Math.round(o.dogruluk * 100)}</>}
        </Sayi>
        <Sayi etiket="planın yapılan kısmı" fark={f.plan}>
          {o.plan === null ? '—' : <><small>%</small>{Math.round(o.plan * 100)}</>}
        </Sayi>
      </div>

      <p className="oz-satir kucuk">
        <span>{okunmamis > 0 ? <>Okunmamış koç notu: <b>{okunmamis}</b></> : 'Okunmamış koç notu yok'}</span>
        <span className="oz-ayrac" aria-hidden />
        <span>{sonKayit ? <>Öğrencinin son kaydı: <b>{sonKayitYaz(sonKayit)}</b></> : 'Henüz kayıt yok'}</span>
      </p>

      <section aria-labelledby="oz-ceza-b">
        <div className="oz-bolum"><h2 id="oz-ceza-b">Yapılmayan saatler ve ceza</h2><small>{haftaEtiketi(hafta)}</small></div>
        {ceza.liste.length === 0 ? (
          <p className="oz-bos"><span className="fos yesil">Bu hafta yapılmayan saat yok.</span></p>
        ) : (
          <div className="oz-ceza">
            <div className="oz-ceza-toplam">
              <div className="oz-sayi-rakam el">{netYaz(ceza.toplam)}</div>
              <div className="oz-sayi-etiket kucuk">ceza puanı</div>
              {(() => {
                const cf = fark(ceza.toplam, ceza.once ? ceza.toplamOnce : (ceza.toplam > 0 ? 0 : null), (n) => netYaz(n))
                // Ceza için azalmak iyi: oku ters yorumla
                const yon = cf.yon === 'yukari' ? 'asagi' : cf.yon === 'asagi' ? 'yukari' : cf.yon
                return <div className={`oz-fark oz-fark-${yon}`}>{cf.metin}{cf.yon === 'yukari' || cf.yon === 'asagi' ? ' geçen haftaya göre' : ''}</div>
              })()}
            </div>
            <div>
              <ul className="cizgili oz-ceza-gunler">
                {ceza.gunler.map((x) => (
                  <li key={x.g} className={x.puan > 0 ? '' : 'silik'}>
                    <span>{gunAdi(x.g)}</span>
                    <span>{x.dk > 0 ? sureMetin(x.dk) : '-'}</span>
                    <span>{x.puan > 0 ? <>{netYaz(x.puan)} puan <span className="fos kirmizi oz-ceza-isaret">ceza</span></> : ''}</span>
                  </li>
                ))}
              </ul>
              <ul className="cizgili oz-ceza-liste">
                {ceza.liste.map(({ c, p }) => {
                  const k = p ? konular.get(p.konu_id) : undefined
                  return (
                    <li key={c.id}>
                      <span className="oz-ceza-konu">{k?.konu || p?.serbest_gorev || 'Blok'}</span>
                      <span className="kucuk">{gunAdi(c.tarih)}{p ? `, ${saatYaz(p.baslangic_saati)}-${saatYaz(p.bitis_saati)}` : ''}</span>
                      <span className="kucuk">{c.aciklama || 'yapılmadı'}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )}
      </section>

      <div className="oz-iki">
        <section aria-labelledby="oz-konu-b">
          <div className="oz-bolum"><h2 id="oz-konu-b">En çok yanlış yapılan 5 konu</h2><small>{haftaEtiketi(hafta)}</small></div>
          {enCok.length === 0 ? (
            <p className="oz-bos">Bu hafta yanlış kaydı yok.</p>
          ) : (
            <ol className="cizgili oz-konular">
              {enCok.map(({ id, cozulenYanlis: n, kayitliYanlis: kn }) => {
                const k = konular.get(id)
                return (
                  <li key={id}>
                    <Link to={`/koc/yanlislar?konu=${id}`} className="oz-konu">
                      <span className="oz-konu-ad">{k?.konu || 'Konu'}</span>
                      <span className="kucuk oz-konu-ders">{k?.ders || ''}</span>
                      <span className="oz-konu-sayi">{n}<small className="kucuk"> yanlış (sorularda), {kn} kayıtlı yanlış soru</small></span>
                      <span className="oz-cubuk" aria-hidden><span style={{ width: `${(n / enBuyukSayi) * 100}%` }} /></span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <section aria-labelledby="oz-sebep-b">
          <div className="oz-bolum"><h2 id="oz-sebep-b">Yanlış sebepleri</h2><small>{sebepToplam} kayıt</small></div>
          <SebepDefs />
          {sebepToplam === 0 ? (
            <p className="oz-bos">Bu hafta yanlış kaydı yok.</p>
          ) : (
            <>
              <svg className="oz-sebep-bar" width="100%" height="26" role="img" aria-label="Yanlış sebeplerinin dağılımı">
                {(() => {
                  let x = 0
                  return SEBEPLER.map((s) => {
                    const w = (sebepSayi[s] / sebepToplam) * 100
                    const el = w > 0 ? <rect key={s} x={`${x}%`} y="1" width={`${w}%`} height="24" fill={`url(#${DESEN[s]})`} stroke="#1e2433" strokeWidth="1" /> : null
                    x += w
                    return el
                  })
                })()}
              </svg>
              <ul className="oz-sebep-liste">
                {SEBEPLER.map((s) => (
                  <li key={s} className={sebepSayi[s] === 0 ? 'silik' : ''}>
                    <svg width="28" height="14" aria-hidden><rect x="0.5" y="0.5" width="27" height="13" fill={`url(#${DESEN[s]})`} stroke="#1e2433" strokeWidth="1" /></svg>
                    <span>{s}</span>
                    <b>{sebepSayi[s]} <span className="oz-yuzde-k">(%{Math.round((sebepSayi[s] / sebepToplam) * 100)})</span></b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="oz-seri-b">
        <div className="oz-bolum"><h2 id="oz-seri-b">Gün gün çalışma</h2><small>son 16 hafta</small></div>
        <div className="oz-seri-kap">
          <div className="oz-seri" role="img" aria-label="Son 16 haftanın gün gün çalışma süresi">
            <span />
            {sutunlar.map((s, i) => {
              const ay = gunden(s.bas).getMonth()
              const onceki = i > 0 ? gunden(sutunlar[i - 1].bas).getMonth() : -1
              return <span key={s.bas} className="oz-ay">{ay !== onceki ? AYLAR[ay].slice(0, 3) : ''}</span>
            })}
            {Array.from({ length: 7 }, (_, j) => (
              <SeritSatir key={j} j={j} sutunlar={sutunlar} gunler={gunler} />
            ))}
          </div>
          <div className="oz-aciklama kucuk" aria-hidden>
            az
            {[0, 1, 2, 3, 4].map((k) => <span key={k} className={`oz-hucre oz-k${k}`} />)}
            çok
          </div>
        </div>
      </section>
    </div>
  )
}

const GUN_HARF = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P']

function kademe(dk: number): number {
  if (dk <= 0) return 0
  if (dk < 60) return 1
  if (dk < 150) return 2
  if (dk < 240) return 3
  return 4
}

function SeritSatir({ j, sutunlar, gunler }: { j: number; sutunlar: { bas: string; gunler: string[] }[]; gunler: Map<string, { dk: number; soru: number }> }) {
  const bug = bugun()
  return (
    <>
      <span className="oz-gun-harf kucuk" aria-hidden>{GUN_HARF[j]}</span>
      {sutunlar.map((s) => {
        const g = s.gunler[j]
        if (g > bug) return <span key={g} className="oz-hucre oz-gelecek" />
        const x = gunler.get(g) || { dk: 0, soru: 0 }
        const ad = `${gunAdi(g)}, ${gunAy(g)}`
        const title = x.dk || x.soru ? `${ad}: ${sureMetin(x.dk)}, ${x.soru} soru` : `${ad}: çalışma yok`
        return <span key={g} className={`oz-hucre oz-k${kademe(x.dk)}`} title={title} />
      })}
    </>
  )
}

function Sayi({ etiket, fark: f, children }: { etiket: string; fark: { yon: string; metin: string }; children: React.ReactNode }) {
  return (
    <div className="oz-sayi">
      <div className="oz-sayi-rakam el">{children}</div>
      <div className="oz-sayi-etiket kucuk">{etiket}</div>
      <div className={`oz-fark oz-fark-${f.yon}`}>{f.metin}</div>
    </div>
  )
}

/** Desenler tek yerde tanımlanır; çubuk ve liste işaretleri buraya başvurur. */
function SebepDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
      <defs>
        <pattern id="oz-d-dolu" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#1e2433" />
        </pattern>
        <pattern id="oz-d-capraz" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#f4efe4" />
          <rect width="2" height="6" fill="#1e2433" />
        </pattern>
        <pattern id="oz-d-nokta" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#f4efe4" />
          <circle cx="3" cy="3" r="1.4" fill="#1e2433" />
        </pattern>
        <pattern id="oz-d-kare" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#f4efe4" />
          <rect width="6" height="1.4" fill="#1e2433" />
          <rect width="1.4" height="6" fill="#1e2433" />
        </pattern>
        <pattern id="oz-d-bos" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#ece5d6" />
        </pattern>
      </defs>
    </svg>
  )
}
