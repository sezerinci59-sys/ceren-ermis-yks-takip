// Koç: konu haritası. Ders ders ısı haritası, TYT/AYT ilerlemesi, sağda konu ayrıntısı ve koç ağırlık çarpanı.

import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Bas, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { kaydet, useVeri } from '../../lib/depo'
import { SEVIYE_ADI, acikKonu, konuYanlislari, netYaz, tanismaDogrulugu, useAyarlar, useOncelik } from '../../lib/hesap'
import { noktali } from '../../lib/tarih'
import type { Konu, Sinav } from '../../lib/tipler'
import '../../stiller/koc-sayfalar.css'

const DURUM_YAZI: Record<Konu['durum'], string> = {
  baslanmadi: 'başlanmadı', calisiliyor: 'çalışılıyor', bitti: 'bitti', tekrarda: 'tekrarda',
}
const CALISMA_TIP: Record<string, string> = { konu: 'konu çalışması', soru: 'soru çözümü', tekrar: 'tekrar', deneme: 'deneme' }
const CARPANLAR = [0.5, 1, 1.5, 2, 3]
const KADEME_AD = ['en düşük', 'düşük', 'orta', 'yüksek', 'en yüksek']

const bittiMi = (k: Konu) => k.durum === 'bitti' || k.durum === 'tekrarda'
const carpanYaz = (n: number) => `×${netYaz(n)}`

function Ilerleme({ sinav, konular }: { sinav: Sinav; konular: Konu[] }) {
  const toplam = konular.length
  const bitti = konular.filter(bittiMi).length
  const oran = toplam ? bitti / toplam : 0
  return (
    <div>
      <div className="ks-il-ust">
        <span className="ks-il-ad">{sinav}</span>
        <span className="ks-il-yuzde">%{Math.round(oran * 100)}</span>
      </div>
      <div className="ks-il-alt">{bitti}/{toplam} konu</div>
      <div className="ks-cizgi" role="img" aria-label={`${sinav} ilerlemesi yüzde ${Math.round(oran * 100)}`}>
        <motion.span initial={false} animate={{ scaleX: oran }} transition={YAY_YUMUSAK} />
      </div>
    </div>
  )
}

export default function KonuHaritasi() {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const oncelik = useOncelik()
  const [secili, setSecili] = useState<string | null>(null)

  const acik = useMemo(() => v.Konular.filter((k) => acikKonu(k, ayarlar)), [v.Konular, ayarlar])

  // Kademe: öncelik puanının sıralamadaki yeri (5 eşit dilim). Aynı puan aynı kademede kalır.
  const kademe = useMemo(() => {
    const puanlar = acik.map((k) => oncelik.get(k.id)?.puan ?? 0).sort((a, b) => a - b)
    const m = new Map<string, number>()
    for (const k of acik) {
      const p = oncelik.get(k.id)?.puan ?? 0
      let alt = 0
      while (alt < puanlar.length && puanlar[alt] < p) alt++
      m.set(k.id, Math.min(4, Math.floor((alt / Math.max(1, puanlar.length)) * 5)))
    }
    return m
  }, [acik, oncelik])

  // sinav -> ders -> konular (ders sırası dosya sırası)
  const gruplar = useMemo(() => {
    const sonuc: Record<Sinav, Map<string, Konu[]>> = { TYT: new Map(), AYT: new Map() }
    for (const k of acik) {
      const m = sonuc[k.sinav]
      if (!m.has(k.ders)) m.set(k.ders, [])
      m.get(k.ders)!.push(k)
    }
    for (const s of ['TYT', 'AYT'] as Sinav[]) for (const l of sonuc[s].values()) l.sort((a, b) => a.sira - b.sira)
    return sonuc
  }, [acik])

  const seciliKonu = secili ? v.Konular.find((k) => k.id === secili) : undefined

  return (
    <div className="koc-sayfa ks ks-genis">
      <div className="koc-baslik">
        <h1>Konu haritası</h1>
        <span className="kucuk">Her hücre bir konu. Koyu tarama ve kalın kenar, öncelik arttıkça artar. Bir konuya tıkla, ayrıntısı sağda açılır.</span>
      </div>

      <p className="kucuk ks-tanisma">Tanışma: {[2, 1, 0].map((sv) => `${acik.filter((k) => k.seviye === sv).length} ${sv === 2 ? 'iyi' : SEVIYE_ADI[sv]}`).join(', ')}, {acik.filter((k) => !(k.seviye >= 0)).length} belirtilmedi</p>

      <div className="ks-ilerleme">
        <Ilerleme sinav="TYT" konular={acik.filter((k) => k.sinav === 'TYT')} />
        <Ilerleme sinav="AYT" konular={acik.filter((k) => k.sinav === 'AYT')} />
      </div>

      {acik.length === 0 ? (
        <p className="ks-bos">Konular yükleniyor. Birkaç saniye sonra burada görünecek.</p>
      ) : (
        <div className="ks-duzen">
          <div>
            {(['TYT', 'AYT'] as Sinav[]).map((s) => (
              <section key={s}>
                <div className="ks-sinav-baslik">
                  <h2>{s}</h2>
                  <span className="kucuk">{gruplar[s].size} ders</span>
                </div>
                {[...gruplar[s].entries()].map(([ders, konular]) => (
                  <div className="ks-ders" key={ders}>
                    <h3>{ders}<small>{konular.filter(bittiMi).length}/{konular.length} konu bitti</small></h3>
                    <div className="ks-izgara">
                      {konular.map((k) => {
                        const kd = kademe.get(k.id) ?? 0
                        const puan = oncelik.get(k.id)?.puan ?? 0
                        return (
                          <Bas
                            key={k.id}
                            className="ks-hucre"
                            data-k={kd}
                            data-bitti={bittiMi(k) ? '1' : '0'}
                            aria-pressed={secili === k.id}
                            aria-label={`${k.konu}, ${DURUM_YAZI[k.durum]}, öncelik ${KADEME_AD[kd]}`}
                            title={`${k.ders}, ${k.konu}\nöncelik puanı ${netYaz(puan)}${bittiMi(k) ? ', bitti' : ''}`}
                            onClick={() => setSecili(secili === k.id ? null : k.id)}
                          >
                            <span className="ks-ad">{k.konu}</span>
                            {bittiMi(k) && <span className="ks-bitti-damga" aria-hidden>BİTTİ</span>}
                          </Bas>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </section>
            ))}

            <div className="ks-lejant">
              <span>öncelik düşük</span>
              <span className="ks-lejant-ornekler" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => <span key={i} className="ks-hucre ks-ornek" data-k={i} data-bitti="0" />)}
              </span>
              <span>yüksek</span>
              <span style={{ marginLeft: 18 }}>bitmiş konu: <span className="ks-bitti-damga">BİTTİ</span> ve yeşil alt çizgi</span>
            </div>
          </div>

          <aside className="ks-panel" data-bos={seciliKonu ? '0' : '1'} aria-label="Konu ayrıntısı">
            {seciliKonu ? (
              <Ayrinti key={seciliKonu.id} konu={seciliKonu} kademe={kademe.get(seciliKonu.id) ?? 0} kapat={() => setSecili(null)} />
            ) : (
              <p className="ks-panel-bos">Bir konuya tıkla. Öncelik puanının nereden geldiğini ve koç ağırlığını burada görürsün.</p>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}

function Ayrinti({ konu, kademe, kapat }: { konu: Konu; kademe: number; kapat: () => void }) {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const oncelik = useOncelik()
  const d = oncelik.get(konu.id)
  const [elle, setElle] = useState('')
  const tanisma = tanismaDogrulugu(konu)

  const calismalar = useMemo(
    () => v.Calismalar.filter((c) => c.konu_id === konu.id).sort((a, b) => (a.tarih < b.tarih ? 1 : -1)).slice(0, 5),
    [v.Calismalar, konu.id],
  )
  const acikYanlis = useMemo(() => v.Yanlislar.filter((y) => y.konu_id === konu.id && !y.cozuldu).length, [v.Yanlislar, konu.id])

  const yanlisSayi = useMemo(() => konuYanlislari(v, konu.id), [v.Calismalar, v.Yanlislar, konu.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const carpan = konu.koc_agirlik_carpani || 1
  const carpanKaydet = (n: number) => { if (n > 0) kaydet('Konular', { id: konu.id, koc_agirlik_carpani: n }) }

  const elleKaydet = () => {
    const n = Number(elle.replace(',', '.'))
    if (!Number.isFinite(n) || n <= 0 || n > 40) return
    kaydet('Konular', { id: konu.id, ortalama_soru: n })
  }

  return (
    <div>
      <Bas className="ks-panel-kapat kucuk" onClick={kapat} aria-label="Ayrıntıyı kapat">Kapat</Bas>
      <h2>{konu.konu}</h2>
      <div className="ks-p-alt">{konu.sinav}, {konu.ders}. {DURUM_YAZI[konu.durum][0].toLocaleUpperCase('tr-TR') + DURUM_YAZI[konu.durum].slice(1)}
        {konu.bitis_tarihi ? `, ${noktali(konu.bitis_tarihi)}` : ''}
      </div>

      <div className="ks-puan">
        <span className="el">{netYaz(d?.puan ?? 0)}</span>
        <small>öncelik puanı, {KADEME_AD[kademe]} kademe</small>
      </div>

      <ul className="cizgili ks-liste">
        <li><span>Öğrencinin kendi değerlendirmesi</span><b>{konu.seviye >= 0 && konu.seviye <= 2 ? `${SEVIYE_ADI[konu.seviye]}${konu.baslangic_basari != null && konu.baslangic_basari >= 0 ? `, %${konu.baslangic_basari}` : ''}` : 'belirtmedi'}</b></li>
        <li><span>Ortalama soru</span><b>{d ? (konu.ortalama_soru === null ? `bilinmiyor, ${netYaz(ayarlar.oncelik.varsayilan_soru)} sayıldı` : netYaz(d.soru)) : '-'}</b></li>
        <li><span>Doğruluk, son 30 gün</span><b>{d?.dogruluk != null ? `%${Math.round(d.dogruluk * 100)}` : tanisma != null ? `tanışmadan tahmin %${Math.round(tanisma * 100)}` : `veri yok, %${Math.round(ayarlar.oncelik.varsayilan_dogruluk * 100)} sayıldı`}</b></li>
        <li><span>Tazelik</span><b>{d ? carpanYaz(d.tazelik) : '-'}</b></li>
        <li><span>Deneme çarpanı</span><b>{d ? carpanYaz(d.deneme) : '-'}</b></li>
        <li><span>Koç çarpanı</span><b>{carpanYaz(carpan)}</b></li>
        <li><span>Yanlış sayısı</span><b>{yanlisSayi.cozulenYanlis} yanlış (sorularda), {yanlisSayi.kayitliYanlis} kayıtlı yanlış soru</b></li>
        <li><span>Açık yanlış</span><b>{acikYanlis > 0 ? <span className="fos kirmizi">{acikYanlis} soru</span> : 'yok'}</b></li>
      </ul>

      {konu.ortalama_soru === null && (
        <>
          <div className="ks-etiket">Ortalama soru bilinmiyor, elle gir</div>
          <div className="ks-elle">
            <label style={{ flex: 1 }}>
              <span className="kucuk">Son yıllarda bu konudan gelen ortalama soru</span>
              <input inputMode="decimal" value={elle} placeholder="örneğin 1,5" onChange={(e) => setElle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && elleKaydet()} />
            </label>
            <Bas className="dugme sade" onClick={elleKaydet} disabled={!elle.trim()}>Kaydet</Bas>
          </div>
        </>
      )}

      <div className="ks-etiket">Koç ağırlık çarpanı, bu konuya daha çok ya da az ağırlık ver</div>
      <div className="ks-carpan-dugmeler" role="group" aria-label="Koç ağırlık çarpanı">
        {CARPANLAR.map((c) => (
          <Bas key={c} aria-pressed={carpan === c} onClick={() => carpanKaydet(c)}>{carpanYaz(c)}</Bas>
        ))}
      </div>
      <input
        type="range" min={0.25} max={3} step={0.25} value={carpan}
        aria-label="Koç ağırlık çarpanı kaydırıcı"
        onChange={(e) => carpanKaydet(Number(e.target.value))}
      />
      <div className="kucuk" style={{ textAlign: 'right' }}>{carpanYaz(carpan)}</div>

      <div className="ks-etiket">Son çalışmalar</div>
      {calismalar.length === 0 ? (
        <p className="kucuk">Bu konuda henüz çalışma kaydı yok.</p>
      ) : (
        <ul className="cizgili ks-liste">
          {calismalar.map((c) => (
            <li key={c.id}>
              <span>{noktali(c.tarih)}, {CALISMA_TIP[c.tip] || c.tip}</span>
              <b>{c.cozulen > 0 ? `${c.dogru}/${c.dogru + c.yanlis + c.bos} doğru` : ''}{c.sure_dk ? `${c.cozulen > 0 ? ', ' : ''}${c.sure_dk} dk` : ''}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
