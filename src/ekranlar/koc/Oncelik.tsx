// Öncelik (puan dengesi) ayarı: formülün ağırlıkları kaydırıcılarla değişir,
// konu sıralamasındaki etkisi kaydetmeden önce anında önizlenir.

import '../../stiller/koc-oncelik.css'
import { LayoutGroup, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bas, YAY } from '../../bilesenler/ortak'
import { kaydet, useVeri } from '../../lib/depo'
import { acikKonu, ayarSatiri, dersEtiket, oncelikHesapla, useAyarlar, VARSAYILAN_AYAR, type OncelikAyar } from '../../lib/hesap'

interface Kaydirici { alan: keyof OncelikAyar; ad: string; aciklama: string; en: number; ek: number; adim: number; bicim?: (n: number) => string }

const KAYDIRICILAR: Kaydirici[] = [
  { alan: 'us_soru', ad: 'Sınavda çıkma sıklığı', aciklama: 'Konudan ortalama kaç soru geldiğinin etkisi.', en: 0, ek: 2, adim: 0.1 },
  { alan: 'us_dogruluk', ad: 'Zayıflık', aciklama: 'Son 30 günde yanlış oranı yüksek konular öne çıkar.', en: 0, ek: 2, adim: 0.1 },
  { alan: 'us_tazelik', ad: 'Unutma', aciklama: 'Uzun süredir çalışılmayan konular öne çıkar.', en: 0, ek: 2, adim: 0.1 },
  { alan: 'tazelik_gun', ad: 'Unutma hızı', aciklama: 'Kaç günde bir unutma çarpanı 1 artar.', en: 3, ek: 45, adim: 1, bicim: (n) => `${n} gün` },
  { alan: 'tazelik_ust', ad: 'Unutma üst sınırı', aciklama: 'Unutma çarpanı en fazla bu kadar olur.', en: 1, ek: 4, adim: 0.25, bicim: (n) => `×${fmt(n)}` },
  { alan: 'deneme_artis', ad: 'Deneme yanlışı', aciklama: 'Denemede işaretlenen her yanlış konuyu bu kadar yükseltir.', en: 0, ek: 0.5, adim: 0.05, bicim: (n) => `+%${Math.round(n * 100)}` },
  { alan: 'varsayilan_dogruluk', ad: 'Veri yokken doğruluk', aciklama: 'Hiç soru çözülmemiş konular için varsayılan.', en: 0.1, ek: 0.9, adim: 0.05, bicim: (n) => `%${Math.round(n * 100)}` },
]

const fmt = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })

export default function Oncelik() {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const [taslak, setTaslak] = useState<OncelikAyar>(ayarlar.oncelik)
  const [sinav, setSinav] = useState<'Hepsi' | 'TYT' | 'AYT'>('Hepsi')
  const degisti = JSON.stringify(taslak) !== JSON.stringify(ayarlar.oncelik)

  // Önizleme: taslak ağırlıklarla sıralama; yanında kayıtlı ağırlıklarla sıra farkı
  const { liste, eskiSira } = useMemo(() => {
    const konular = v.Konular.filter((k) => acikKonu(k, ayarlar) && (sinav === 'Hepsi' || k.sinav === sinav))
    const yeni = oncelikHesapla(v, { ...ayarlar, oncelik: taslak })
    const eski = oncelikHesapla(v, ayarlar)
    const sirala = (m: typeof yeni) => [...konular].sort((a, b) => (m.get(b.id)?.puan ?? 0) - (m.get(a.id)?.puan ?? 0))
    const eskiSira = new Map(sirala(eski).map((k, i) => [k.id, i]))
    return { liste: sirala(yeni).slice(0, 25).map((k) => ({ k, d: yeni.get(k.id)! })), eskiSira }
  }, [v, ayarlar, taslak, sinav])

  const enYuksek = liste[0]?.d.puan || 1

  function kaydetAyar() {
    kaydet('Ayarlar', ayarSatiri('oncelik', taslak))
    toast('Öncelik ayarı kaydedildi. Plan taslakları yeni sıraya göre oluşacak.')
  }

  return (
    <div className="koc-sayfa oncelik">
      <div className="koc-baslik">
        <h1>Öncelik ayarı</h1>
        <div className="oncelik-dugmeler">
          <Bas className="dugme sade" onClick={() => setTaslak(VARSAYILAN_AYAR.oncelik)}>Varsayılana dön</Bas>
          <Bas className="dugme sade" disabled={!degisti} onClick={() => setTaslak(ayarlar.oncelik)}>Vazgeç</Bas>
          <Bas className="dugme dolu" disabled={!degisti} onClick={kaydetAyar}>Kaydet</Bas>
        </div>
      </div>

      <p className="oncelik-formul">
        öncelik = <span title="ortalama soru">soru</span><sup>{fmt(taslak.us_soru)}</sup>
        {' × '}<span title="1 − doğruluk">zayıflık</span><sup>{fmt(taslak.us_dogruluk)}</sup>
        {' × '}<span title="tazelik">unutma</span><sup>{fmt(taslak.us_tazelik)}</sup>
        {' × koç çarpanı × deneme çarpanı'}
      </p>

      <div className="oncelik-izgara">
        <section className="oncelik-ayarlar" aria-label="Ağırlıklar">
          {KAYDIRICILAR.map((s) => (
            <label key={s.alan} className="oncelik-kaydirici">
              <span className="oncelik-kaydirici-ust">
                <span>{s.ad}</span>
                <span className="rakam">{s.bicim ? s.bicim(taslak[s.alan]) : fmt(taslak[s.alan])}</span>
              </span>
              <input
                type="range" min={s.en} max={s.ek} step={s.adim} value={taslak[s.alan]}
                onChange={(e) => setTaslak({ ...taslak, [s.alan]: Number(e.target.value) })}
              />
              <span className="kucuk">{s.aciklama}</span>
            </label>
          ))}
          <p className="kucuk oncelik-not">
            Bir ağırlığı 0 yaparsan o etken hesaptan çıkar. Konu bazında elle ağırlık vermek için Konu haritası sayfasını kullan.
          </p>
        </section>

        <section className="oncelik-onizleme" aria-label="Önizleme">
          <div className="bolum oncelik-bolum">
            <h2>İlk 25 konu</h2>
            <div className="secim">
              {(['Hepsi', 'TYT', 'AYT'] as const).map((s) => (
                <button key={s} aria-pressed={sinav === s} onClick={() => setSinav(s)}>{s}</button>
              ))}
            </div>
          </div>
          <LayoutGroup>
            <ol className="oncelik-liste">
              {liste.map(({ k, d }, i) => {
                const fark = (eskiSira.get(k.id) ?? i) - i
                return (
                  <motion.li key={k.id} layout="position" transition={YAY}>
                    <span className="oncelik-sira rakam">{i + 1}</span>
                    <span className="oncelik-konu">
                      <span>{k.konu}</span>
                      <span className="kucuk">{dersEtiket(k)}</span>
                    </span>
                    <span className="oncelik-cubuk" aria-hidden>
                      <motion.span style={{ originX: 0 }} animate={{ scaleX: d.puan / enYuksek }} transition={YAY} />
                    </span>
                    <span className="oncelik-puan rakam">{fmt(d.puan)}</span>
                    <span className={`oncelik-fark kucuk ${fark > 0 ? 'yukari' : fark < 0 ? 'asagi' : ''}`}>
                      {degisti && fark !== 0 ? (fark > 0 ? `↑${fark}` : `↓${-fark}`) : ''}
                    </span>
                    <span className="oncelik-detay kucuk">
                      {fmt(d.soru)} soru, {d.dogruluk === null ? 'veri yok' : `%${Math.round(d.dogruluk * 100)} doğru`}, unutma ×{fmt(d.tazelik)}
                      {d.deneme > 1 ? `, deneme ×${fmt(d.deneme)}` : ''}{d.koc !== 1 ? `, koç ×${fmt(d.koc)}` : ''}
                    </span>
                  </motion.li>
                )
              })}
            </ol>
          </LayoutGroup>
        </section>
      </div>
    </div>
  )
}
