// Denemeler: gelişim grafiği, deneme listesi, deneme ekleme.

import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { AltPanel, Bas } from '../../bilesenler/ortak'
import { acikKonu, DENEME_DERSLERI, dersNet, denemeNet, net, netYaz, useAyarlar, useOncelik } from '../../lib/hesap'
import { bosCumlesi, denemeKarsilastir, denemeKonuOnerisi, farkYaz, konuDersleri, zayifDersler } from '../../lib/denemeAnaliz'
import { useNavigate } from 'react-router-dom'
import { kaydet, sil, yeniId, useVeri } from '../../lib/depo'
import { bugun, noktali } from '../../lib/tarih'
import type { Deneme, DersSonuc, Sinav } from '../../lib/tipler'
import '../../stiller/denemeler.css'

const TURLER: Sinav[] = ['TYT', 'AYT']

/* Soluk mürekkep tonları; tek ders seçilince kırmızı kalem */
const TONLAR = ['#5b6478', '#8a7b5c', '#52706a', '#8d6a76', '#6a7d94', '#8b8450', '#625e82', '#80615a', '#4f6f80']
const MUREKKEP = '#1e2433'
const KIRMIZI = '#b8312f'
const CIZGI = '#d9d0bd'
const SOLUK = '#6b6a66'

const gunAy = (s: string) => noktali(s).slice(0, 5)

/* ---------- Grafik ---------- */

interface Nokta { id: string; tarih: string; yayin: string; [ders: string]: string | number }

function IpUcu({ active, payload, secimler }: { active?: boolean; payload?: { payload: Nokta }[]; secimler: { ad: string; renk: string }[] }) {
  if (!active || !payload?.length) return null
  const n = payload[0].payload
  return (
    <div className="dn-ipucu">
      <div className="dn-ipucu-ust">{noktali(n.tarih)}{n.yayin ? `, ${n.yayin}` : ''}</div>
      {secimler.map((s) => (
        <div key={s.ad} className="dn-ipucu-satir">
          <span>{s.ad}</span>
          <b style={{ color: s.renk }}>{netYaz(Number(n[s.ad] ?? 0))}</b>
        </div>
      ))}
    </div>
  )
}

function Grafik({ tur, denemeler, hedefler }: { tur: Sinav; denemeler: Deneme[]; hedefler: { ders: string; hedef_net: number }[] }) {
  const dersler = DENEME_DERSLERI[tur].map((d) => d.ders)
  const [secili, setSecili] = useState<string[]>(['Toplam'])

  const veri: Nokta[] = useMemo(
    () =>
      denemeler.map((d) => {
        const n: Nokta = { id: d.id, tarih: d.tarih, yayin: d.yayin, Toplam: d.toplam_net }
        for (const ders of d.dersler) n[ders.ders] = dersNet(ders)
        return n
      }),
    [denemeler],
  )

  const dersSecili = secili.filter((s) => s !== 'Toplam')
  const renkDers = (ad: string) => (dersSecili.length === 1 ? KIRMIZI : TONLAR[dersler.indexOf(ad) % TONLAR.length])
  const secimler = secili.map((ad) => ({ ad, renk: ad === 'Toplam' ? MUREKKEP : renkDers(ad) }))

  // Hedef net: Toplam satırı, yoksa derslerin toplamı
  const hedefDers = (ad: string) => hedefler.find((h) => h.ders === ad)?.hedef_net || 0
  const hedefToplam = useMemo(() => {
    const t = hedefler.find((h) => h.ders === 'Toplam')?.hedef_net
    if (t) return t
    return hedefler.filter((h) => dersler.includes(h.ders)).reduce((s, h) => s + h.hedef_net, 0)
  }, [hedefler, dersler])

  const hedefler_ = secimler
    .map((s) => ({ ...s, y: s.ad === 'Toplam' ? hedefToplam : hedefDers(s.ad) }))
    .filter((h) => h.y > 0)

  const enBuyuk = Math.max(
    10,
    ...veri.flatMap((n) => secimler.map((s) => Number(n[s.ad] ?? 0))),
    ...hedefler_.map((h) => h.y),
  )

  const degistir = (ad: string) => setSecili((s) => (s.includes(ad) ? (s.length > 1 ? s.filter((x) => x !== ad) : s) : [...s, ad]))

  return (
    <div className="dn-grafik">
      <div className="dn-grafik-alan" role="img" aria-label={`${tur} deneme netlerinin gelişim grafiği`}>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={veri} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CIZGI} strokeOpacity={0.55} vertical={false} />
            <XAxis
              dataKey="id"
              tickFormatter={(id: string) => gunAy(veri.find((n) => n.id === id)?.tarih || '')}
              tick={{ fontSize: 12, fill: SOLUK }}
              tickLine={false}
              axisLine={{ stroke: CIZGI }}
              interval="preserveStartEnd"
              minTickGap={28}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: SOLUK }}
              tickLine={false}
              axisLine={false}
              width={34}
              domain={[0, Math.ceil(enBuyuk / 10) * 10]}
              tickCount={5}
              allowDecimals={false}
            />
            <Tooltip
              content={<IpUcu secimler={secimler} />}
              cursor={{ stroke: CIZGI, strokeWidth: 1 }}
              isAnimationActive={false}
            />
            {hedefler_.map((h) => (
              <ReferenceLine
                key={'h' + h.ad}
                y={h.y}
                stroke={h.renk}
                strokeDasharray="4 4"
                strokeWidth={1.2}
                strokeOpacity={0.9}
                label={h.ad === 'Toplam' ? { value: `hedef ${netYaz(h.y)}`, position: 'insideBottomRight', fontSize: 11, fill: SOLUK } : undefined}
              />
            ))}
            {secimler.map((s) => (
              <Line
                key={s.ad}
                type="monotone"
                dataKey={s.ad}
                stroke={s.renk}
                strokeWidth={s.ad === 'Toplam' ? 2 : 1.6}
                dot={{ r: 2.5, fill: s.renk, stroke: s.renk }}
                activeDot={{ r: 4, fill: s.renk, stroke: s.renk }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="dn-dersler" role="group" aria-label="Grafikte gösterilecek dersler">
        {['Toplam', ...dersler].map((ad) => {
          const acik = secili.includes(ad)
          const renk = !acik ? '#6b6a66' : ad === 'Toplam' ? MUREKKEP : renkDers(ad)
          return (
            <Bas key={ad} className="dn-ders-dugme" aria-pressed={acik} onClick={() => degistir(ad)}>
              <span className="dn-ders-cizgi" style={{ background: acik ? renk : 'transparent', borderColor: renk }} aria-hidden />
              {ad}
            </Bas>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Ana ekran ---------- */

export default function Denemeler() {
  const v = useVeri()
  const [tur, setTur] = useState<Sinav>(() => {
    const son = [...v.Denemeler].sort((a, b) => (a.tarih < b.tarih ? 1 : -1))[0]
    return son?.tur === 'AYT' ? 'AYT' : 'TYT'
  })
  const [ekleAcik, setEkleAcik] = useState(false)
  const [ayrinti, setAyrinti] = useState<Deneme | null>(null)
  const [ayrintiAcik, setAyrintiAcik] = useState(false)

  const turDenemeler = useMemo(() => v.Denemeler.filter((d) => d.tur === tur), [v.Denemeler, tur])
  const eskidenYeniye = useMemo(
    () => turDenemeler.map((d, i) => ({ d, i })).sort((a, b) => (a.d.tarih === b.d.tarih ? a.i - b.i : a.d.tarih < b.d.tarih ? -1 : 1)).map((x) => x.d),
    [turDenemeler],
  )
  const yeniden = useMemo(() => [...eskidenYeniye].reverse(), [eskidenYeniye])
  const hedefler = useMemo(() => v.Hedefler.filter((h) => h.sinav === tur), [v.Hedefler, tur])

  const ayrintiGoster = (d: Deneme) => { setAyrinti(d); setAyrintiAcik(true) }

  return (
    <div className="sayfa dn-sayfa">
      <header className="dn-ust kareli">
        <div className="dn-ust-satir">
          <h1 className="baslik-el">Denemeler</h1>
          <Bas className="dugme dolu dn-ekle" onClick={() => setEkleAcik(true)}>Deneme ekle</Bas>
        </div>
        <div className="secim dn-tur" role="group" aria-label="Sınav türü">
          {TURLER.map((t) => (
            <Bas key={t} aria-pressed={tur === t} onClick={() => setTur(t)}>{t}</Bas>
          ))}
        </div>
      </header>

      {yeniden.length === 0 ? (
        <p className="dn-bos">
          {v.Denemeler.length === 0
            ? 'Henüz deneme girmedin. İlk denemeni eklediğinde netlerin burada çizgi olarak görünecek.'
            : `Henüz ${tur} denemesi yok.`}
        </p>
      ) : (
        <>
          <div className="bolum"><h2>Gelişim</h2><small>{yeniden.length} deneme</small></div>
          <Grafik key={tur} tur={tur} denemeler={eskidenYeniye} hedefler={hedefler} />

          <div className="bolum"><h2>Denemeler</h2><small>yeniden eskiye</small></div>
          <ul className="cizgili dn-liste">
            {yeniden.map((d) => (
              <li key={d.id}>
                <Bas className="dn-satir" onClick={() => ayrintiGoster(d)}>
                  <span className="dn-satir-ust">
                    <span className="dn-satir-bilgi">
                      <span>{noktali(d.tarih)}</span>
                      <span className="kucuk">{d.yayin || 'yayın yok'}</span>
                    </span>
                    <span className="el dn-net">{netYaz(d.toplam_net)}</span>
                  </span>
                  <span className="dn-kisa">
                    {d.dersler.map((x) => (
                      <span key={x.ders}>{x.ders} <b>{netYaz(dersNet(x))}</b></span>
                    ))}
                  </span>
                </Bas>
              </li>
            ))}
          </ul>
        </>
      )}

      <AltPanel acik={ayrintiAcik} kapat={() => setAyrintiAcik(false)} baslik={ayrinti ? `${ayrinti.tur} denemesi` : 'Deneme'}>
        {ayrinti && <Ayrinti d={ayrinti} kapat={() => setAyrintiAcik(false)} />}
      </AltPanel>

      <AltPanel acik={ekleAcik} kapat={() => setEkleAcik(false)} baslik="Deneme ekle">
        <DenemeForm baslangicTur={tur} bitti={(t, yeni) => { setEkleAcik(false); setTur(t); ayrintiGoster(yeni) }} />
      </AltPanel>
    </div>
  )
}

/* ---------- Deneme analizi (öğrenci ayrıntı paneli ve koç ekranı) ---------- */

export function DenemeAnaliz({ d, git, onEk = '' }: { d: Deneme; git?: (konuId: string) => void; onEk?: string }) {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const oncelik = useOncelik()

  const k = useMemo(() => denemeKarsilastir(d, v.Denemeler), [d, v.Denemeler])
  const oneri = useMemo(() => {
    const buKadar = v.Denemeler.filter((x) => x.tur === d.tur && x.tarih <= d.tarih && x.id !== d.id).concat(d)
    const zayif = zayifDersler(buKadar, v.Hedefler).oranla.map((x) => x.ders)
    return denemeKonuOnerisi(d, v.Konular, oncelik, zayif, (kn) => acikKonu(kn, ayarlar))
  }, [d, v.Denemeler, v.Hedefler, v.Konular, oncelik, ayarlar])

  const fark = (f: number | null) => (f === null ? null : f)
  const bos = bosCumlesi(k.bosFark)

  return (
    <div className={`dn-analiz ${onEk}`}>
      <div className="bolum dn-an-bolum"><h2>Bu deneme</h2></div>
      <div className="dn-ayrinti-toplam">
        <span className="el">{netYaz(k.net)}</span>
        <span className="kucuk">toplam net</span>
        {fark(k.toplamFark) !== null && (
          <span className={`dn-an-fark ${k.toplamFark! < 0 ? 'dus' : ''}`}>
            {k.toplamFark === 0 ? 'önceki denemeyle aynı' : `${farkYaz(k.toplamFark!)} net`}
          </span>
        )}
      </div>
      {k.onceki ? (
        <p className="kucuk dn-an-alt">
          Önceki deneme {noktali(k.onceki.tarih)}, {netYaz(denemeNet(k.onceki))} net.
          {k.ortFark !== null && k.ortFark !== k.toplamFark && ` Son denemelerin ortalamasına göre ${k.ortFark === 0 ? 'aynı' : `${farkYaz(k.ortFark)} net`}.`}
        </p>
      ) : (
        <p className="kucuk dn-an-alt">Bu ilk {d.tur} denemen, karşılaştıracak önceki yok.</p>
      )}

      <ul className="cizgili dn-an-dersler">
        {k.dersler.map((x) => (
          <li key={x.ders}>
            <span>{x.ders}</span>
            <b>{netYaz(x.net)}</b>
            <span className={`dn-an-d ${x.fark !== null && x.fark < 0 ? 'dus' : ''}`}>
              {x.fark === null ? '' : x.fark === 0 ? 'aynı' : farkYaz(x.fark)}
            </span>
          </li>
        ))}
      </ul>
      {bos && <p className="dn-an-bos">{bos}{k.bosFark !== 0 ? `, şimdi ${k.bos} boş var` : ''}.</p>}

      {oneri.length > 0 && (
        <>
          <div className="bolum dn-an-bolum"><h2>Şunlara çalış</h2><small>{oneri.length} konu</small></div>
          <ul className="cizgili dn-an-konular">
            {oneri.map(({ konu, neden, adet }) => {
              const icerik = (
                <>
                  <span className="dn-an-konu-ad">{konu.konu}</span>
                  <span className="kucuk">{neden === 'yanlis' ? (adet > 1 ? `denemede ${adet} yanlış` : 'denemede yanlış') : `${konu.ders.replace('AYT ', '')}, zayıf ders`}</span>
                </>
              )
              return (
                <li key={konu.id}>
                  {git ? <Bas className="dn-an-konu" onClick={() => git(konu.id)}>{icerik}</Bas> : <div className="dn-an-konu">{icerik}</div>}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

/* ---------- Ayrıntı paneli ---------- */

function Ayrinti({ d, kapat }: { d: Deneme; kapat: () => void }) {
  const v = useVeri()
  const [onay, setOnay] = useState(false)
  const git = useNavigate()

  const konular = useMemo(() => {
    const say = new Map<string, number>()
    for (const id of d.yanlis_konular) say.set(id, (say.get(id) || 0) + 1)
    return Array.from(say, ([id, n]) => ({ k: v.Konular.find((k) => k.id === id), n })).filter((x) => x.k)
  }, [d.yanlis_konular, v.Konular])

  const sonrakiler = () => {
    sil('Denemeler', d.id)
    sil('Calismalar', 'c' + d.id)
    toast('Deneme silindi')
    kapat()
  }

  return (
    <div className="dn-ayrinti">
      <p className="kucuk">{noktali(d.tarih)}{d.yayin ? `, ${d.yayin}` : ''}{d.sure_dk ? `, ${d.sure_dk} dk` : ''}</p>
      <DenemeAnaliz d={d} git={(id) => { kapat(); git(`/konular/${id}`) }} />

      <div className="bolum dn-an-bolum"><h2>Doğru, yanlış, boş</h2></div>
      <ul className="cizgili dn-tablo">
        <li className="dn-tablo-baslik kucuk" aria-hidden>
          <span>Ders</span><span>D</span><span>Y</span><span>B</span><span>Net</span>
        </li>
        {d.dersler.map((x) => (
          <li key={x.ders}>
            <span>{x.ders}</span><span>{x.dogru}</span><span>{x.yanlis}</span><span>{x.bos}</span><b>{netYaz(dersNet(x))}</b>
          </li>
        ))}
      </ul>

      {d.not && (<><div className="dn-etiket">Not</div><p className="dn-not">{d.not}</p></>)}

      {konular.length > 0 && (
        <>
          <div className="dn-etiket">Yanlış çıkan konular</div>
          <p className="dn-konular">
            {konular.map(({ k, n }) => (
              <span key={k!.id} className="fos kirmizi">{k!.konu}{n > 1 ? ` ×${n}` : ''}</span>
            ))}
          </p>
        </>
      )}

      <div className="dn-sil">
        {!onay ? (
          <Bas className="dn-sil-dugme" onClick={() => setOnay(true)}>Sil</Bas>
        ) : (
          <>
            <span className="kucuk">Bu deneme silinecek. Emin misin?</span>
            <Bas className="dn-sil-dugme evet" onClick={sonrakiler}>Evet, sil</Bas>
            <Bas className="dn-sil-dugme" onClick={() => setOnay(false)}>Vazgeç</Bas>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Deneme ekle ---------- */

interface Satir { d: string; y: string; b?: string }

const sayi = (s: string | undefined) => (s ? Number(s) || 0 : 0)

function DenemeForm({ baslangicTur, bitti }: { baslangicTur: Sinav; bitti: (t: Sinav, d: Deneme) => void }) {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const [tur, setTur] = useState<Sinav>(baslangicTur)
  const [tarih, setTarih] = useState(bugun())
  const [yayin, setYayin] = useState('')
  const [sure, setSure] = useState('')
  const [satirlar, setSatirlar] = useState<Record<string, Satir>>({})
  const [not, setNot] = useState('')
  const [konuAcik, setKonuAcik] = useState(false)
  const [konuDers, setKonuDers] = useState('')
  const [secilenKonu, setSecilenKonu] = useState<Record<string, number>>({})

  const dersler = DENEME_DERSLERI[tur]

  const oneriler = useMemo(() => {
    const gorulen = new Set<string>()
    const liste: string[] = []
    for (const d of [...v.Denemeler].reverse()) {
      const y = d.yayin.trim()
      if (y && !gorulen.has(y)) { gorulen.add(y); liste.push(y) }
      if (liste.length >= 4) break
    }
    return liste
  }, [v.Denemeler])

  const turDegis = (t: Sinav) => {
    if (t === tur) return
    setTur(t); setSatirlar({}); setSecilenKonu({}); setKonuDers('')
  }

  const satirDegis = (ders: string, alan: 'd' | 'y' | 'b', deger: string) => {
    const temiz = deger.replace(/\D/g, '').slice(0, 3)
    setSatirlar((s) => {
      const eski = s[ders] || { d: '', y: '' }
      return { ...s, [ders]: { ...eski, [alan]: temiz === '' && alan === 'b' ? undefined : temiz } as Satir }
    })
  }

  // Boş: elle girilmediyse soru − D − Y
  const sonuclar: (DersSonuc & { soru: number; otomatikBos: boolean; asim: boolean; net: number })[] = dersler.map(({ ders, soru }) => {
    const s = satirlar[ders]
    const d = sayi(s?.d), y = sayi(s?.y)
    const girildi = !!(s && (s.d !== '' || s.y !== ''))
    const elle = s?.b !== undefined
    const otomatikBos = !elle && girildi
    const b = elle ? sayi(s?.b) : girildi ? Math.max(0, soru - d - y) : 0
    return { ders, soru, dogru: d, yanlis: y, bos: b, otomatikBos, asim: d + y + b > soru, net: net(d, y) }
  })

  const toplamNet = denemeNet({ dersler: sonuclar })
  const cevap = sonuclar.reduce((t, x) => t + x.dogru + x.yanlis, 0)
  const asimVar = sonuclar.some((x) => x.asim)
  const hazir = cevap > 0 && !asimVar

  /* Yanlış konular */
  const konuDersAdlari = konuDers ? konuDersleri(tur, konuDers) : []
  const konuListesi = useMemo(
    () => (konuDers ? v.Konular.filter((k) => k.sinav === tur && konuDersleri(tur, konuDers).includes(k.ders) && acikKonu(k, ayarlar)) : []),
    [v.Konular, tur, konuDers, ayarlar],
  )
  const secilenSayi = Object.values(secilenKonu).reduce((t, n) => t + n, 0)
  const konuDegis = (id: string, fark: number) =>
    setSecilenKonu((s) => {
      const n = Math.max(0, (s[id] || 0) + fark)
      const yeni = { ...s }
      if (n === 0) delete yeni[id]
      else yeni[id] = n
      return yeni
    })

  const kaydetTikla = () => {
    if (!hazir) return
    const id = yeniId('d')
    const dersSonuclari: DersSonuc[] = sonuclar.map(({ ders, dogru, yanlis, bos }) => ({ ders, dogru, yanlis, bos }))
    const sureDk = sayi(sure)
    const yanlisKonular = Object.entries(secilenKonu).flatMap(([k, n]) => Array<string>(n).fill(k))
    const yeni: Deneme = {
      id, tarih, tur, yayin: yayin.trim(), dersler: dersSonuclari, toplam_net: toplamNet,
      sure_dk: sureDk, yanlis_konular: yanlisKonular, not: not.trim(),
    }
    kaydet('Denemeler', { ...yeni })
    // Kimlik denemeninkinden türetilir: deneme silinirse bu çalışma satırı da silinebilir
    kaydet('Calismalar', {
      id: 'c' + id, tarih, konu_id: '', plan_id: '', tip: 'deneme', sure_dk: sureDk,
      cozulen: sonuclar.reduce((t, x) => t + x.dogru + x.yanlis + x.bos, 0),
      dogru: sonuclar.reduce((t, x) => t + x.dogru, 0),
      yanlis: sonuclar.reduce((t, x) => t + x.yanlis, 0),
      bos: sonuclar.reduce((t, x) => t + x.bos, 0),
      not: '',
    })
    toast(`Kaydedildi: ${netYaz(toplamNet)} net`)
    bitti(tur, yeni)
  }

  const sonrakiAlan = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter') return
    const hepsi = Array.from(e.currentTarget.querySelectorAll<HTMLInputElement>('input[data-dy]'))
    const i = hepsi.indexOf(e.target as HTMLInputElement)
    if (i >= 0 && i < hepsi.length - 1) { e.preventDefault(); hepsi[i + 1].focus() }
  }

  return (
    <div className="dn-form">
      <div className="dn-etiket">Sınav</div>
      <div className="secim" role="group" aria-label="Sınav türü">
        {TURLER.map((t) => (
          <Bas key={t} aria-pressed={tur === t} onClick={() => turDegis(t)}>{t}</Bas>
        ))}
      </div>

      <div className="dn-form-iki">
        <label>
          <span className="dn-etiket">Tarih</span>
          <input type="date" value={tarih} max={bugun()} onChange={(e) => setTarih(e.target.value || bugun())} />
        </label>
        <label>
          <span className="dn-etiket">Süre (dk)</span>
          <input inputMode="numeric" pattern="[0-9]*" value={sure} placeholder="isteğe bağlı" onChange={(e) => setSure(e.target.value.replace(/\D/g, '').slice(0, 3))} />
        </label>
      </div>

      <label className="dn-yayin">
        <span className="dn-etiket">Yayın</span>
        <input value={yayin} onChange={(e) => setYayin(e.target.value)} placeholder="Örneğin Bilgi Sarmal" autoComplete="off" />
      </label>
      {oneriler.length > 0 && (
        <div className="secim dn-oneri" aria-label="Son kullanılan yayınlar">
          {oneriler.map((o) => (
            <Bas key={o} aria-pressed={yayin === o} onClick={() => setYayin(o)}>{o}</Bas>
          ))}
        </div>
      )}

      <div className="dn-dy" onKeyDown={sonrakiAlan}>
        <div className="dn-dy-baslik kucuk" aria-hidden>
          <span>Ders</span><span>D</span><span>Y</span><span>B</span><span>Net</span>
        </div>
        {sonuclar.map((x) => {
          const s = satirlar[x.ders]
          return (
            <div key={x.ders} className={`dn-dy-satir ${x.asim ? 'asim' : ''}`}>
              <div className="dn-dy-ders">
                <span>{x.ders}</span>
                <small className="kucuk">{x.soru} soru</small>
              </div>
              <input data-dy inputMode="numeric" pattern="[0-9]*" enterKeyHint="next" aria-label={`${x.ders} doğru`} placeholder="0"
                value={s?.d ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => satirDegis(x.ders, 'd', e.target.value)} />
              <input data-dy inputMode="numeric" pattern="[0-9]*" enterKeyHint="next" aria-label={`${x.ders} yanlış`} placeholder="0"
                value={s?.y ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => satirDegis(x.ders, 'y', e.target.value)} />
              <input data-dy inputMode="numeric" pattern="[0-9]*" enterKeyHint="next" aria-label={`${x.ders} boş`} placeholder="0"
                className={x.otomatikBos ? 'otomatik' : ''}
                value={s?.b ?? (x.otomatikBos ? String(x.bos) : '')} onFocus={(e) => e.target.select()} onChange={(e) => satirDegis(x.ders, 'b', e.target.value)} />
              <span className="dn-dy-net">{x.dogru + x.yanlis > 0 ? netYaz(x.net) : ''}</span>
              {x.asim && (
                <span className="dn-asim"><span className="fos kirmizi">D + Y + B {x.dogru + x.yanlis + x.bos}, bu derste {x.soru} soru var</span></span>
              )}
            </div>
          )
        })}
      </div>

      {/* Yanlış konular: isteğe bağlı */}
      <Bas className="dn-konu-ac" aria-expanded={konuAcik} onClick={() => setKonuAcik((a) => !a)}>
        <span>Yanlışlar hangi konulardan?</span>
        <span className="kucuk">{secilenSayi > 0 ? `${secilenSayi} seçili` : konuAcik ? 'kapat' : 'isteğe bağlı'}</span>
      </Bas>
      {konuAcik && (
        <div className="dn-konu">
          <div className="secim" role="group" aria-label="Ders">
            {dersler.map((x) => (
              <Bas key={x.ders} aria-pressed={konuDers === x.ders} onClick={() => setKonuDers(konuDers === x.ders ? '' : x.ders)}>{x.ders}</Bas>
            ))}
          </div>
          {konuDers && (
            <ul className="cizgili dn-konu-liste">
              {konuListesi.map((k) => {
                const n = secilenKonu[k.id] || 0
                return (
                  <li key={k.id} className="dn-konu-satir">
                    <Bas className="dn-konu-ad" onClick={() => konuDegis(k.id, 1)} aria-label={`${k.konu}, bir yanlış daha ekle`}>
                      <span className={n ? 'fos kirmizi' : ''}>{k.konu}</span>
                      {konuDersAdlari.length > 1 && <span className="kucuk">{k.ders.replace('AYT ', '')}</span>}
                    </Bas>
                    {n > 0 && (
                      <span className="dn-konu-say">
                        <span>×{n}</span>
                        <Bas className="dn-konu-eksi" onClick={() => konuDegis(k.id, -1)} aria-label={`${k.konu}, bir azalt`}>−</Bas>
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      <label className="dn-yayin">
        <span className="dn-etiket">Not</span>
        <input value={not} onChange={(e) => setNot(e.target.value)} placeholder="İstersen kısa bir not" />
      </label>

      <div className="dn-form-alt">
        <div className="dn-form-toplam">
          <span className="kucuk">Toplam net</span>
          <span className="el dn-toplam-sayi">{netYaz(toplamNet)}</span>
        </div>
        <Bas className="dugme dolu dn-kaydet" disabled={!hazir} onClick={kaydetTikla}>Kaydet</Bas>
      </div>
    </div>
  )
}
