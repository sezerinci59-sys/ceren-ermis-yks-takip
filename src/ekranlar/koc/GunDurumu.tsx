// Koç paneli: seçilen günde öğrenci planın hangi işini yaptı, hangisi kırmızı.

import { useMemo, useState } from 'react'
import { Bas } from '../../bilesenler/ortak'
import { useVeri } from '../../lib/depo'
import { bosSay, sebepKimligi, cezaPuani, dersEtiket, netYaz, useAyarlar } from '../../lib/hesap'
import { bugun, gunEkle, saatYaz, uzunGun } from '../../lib/tarih'
import KayitDuzelt from './KayitDuzelt'
import { cezasiz, EK_KONU, odulMu, telafiGunu } from '../../lib/program'
import type { Calisma, Ceza, PlanBlok, PlanTip } from '../../lib/tipler'
import '../../stiller/koc-ozet.css'
import '../../stiller/koc-gun-durumu.css'

const IS_TURU: Record<PlanTip, string> = { konu: 'konu', soru: 'soru', tekrar: 'tekrar', deneme: 'deneme', analiz: 'analiz', video: 'video', serbest: '' }

interface Durum { yazi: string; fos: 'yesil' | 'kirmizi' | '' }

function durumu(b: PlanBlok, ceza: Ceza | undefined, bugunMu: boolean): Durum {
  if (odulMu(b)) return { yazi: '', fos: '' }
  switch (b.durum) {
    case 'yapildi': return { yazi: 'yapıldı', fos: 'yesil' }
    case 'yapilamadi': return { yazi: 'yapamadı', fos: 'kirmizi' }
    case 'atlandi':
      if (cezasiz(b)) return { yazi: 'yapmadı', fos: '' }
      // Gün geçtikten sonra yayınlanan işi öğrenci hiç görmedi
      if (b.yayin_tarihi > b.tarih) return { yazi: 'geç yayınlandı', fos: '' }
      return { yazi: ceza?.aciklama === 'yapamadı' ? 'yapamadı' : 'işaretlemedi', fos: 'kirmizi' }
    case 'kaydirildi': return { yazi: 'yarına aldı', fos: '' }
    default: return bugunMu || cezasiz(b) ? { yazi: 'bekliyor', fos: '' } : { yazi: 'işaretlemedi', fos: 'kirmizi' }
  }
}

/** "45 dk, 30 soru, 22 doğru, 6 yanlış, 2 boş" (sıfır olanlar yazılmaz) */
function toplamYaz(l: Calisma[]): string {
  const t = l.reduce(
    (x, c) => ({ dk: x.dk + c.sure_dk, soru: x.soru + c.cozulen, dogru: x.dogru + c.dogru, yanlis: x.yanlis + c.yanlis, bos: x.bos + bosSay(c) }),
    { dk: 0, soru: 0, dogru: 0, yanlis: 0, bos: 0 },
  )
  return [t.dk && `${t.dk} dk`, t.soru && `${t.soru} soru`, t.dogru && `${t.dogru} doğru`, t.yanlis && `${t.yanlis} yanlış`, t.bos && `${t.bos} boş`].filter(Boolean).join(', ')
}

/** Öğrencinin girdiği tek kayıt ve "Düzelt" düğmesi */
function Kayit({ c, ac }: { c: Calisma; ac: () => void }) {
  return (
    <span className="gd-kayit">
      <span className="kucuk">{toplamYaz([c]) || 'sayı girilmedi'}</span>
      <Bas className="gd-duzelt" onClick={ac}>Düzelt</Bas>
    </span>
  )
}

export default function GunDurumu() {
  const v = useVeri()
  const ayar = useAyarlar()
  const bug = bugun()
  // null: bugün (gece yarısı geçince de bugünde kalır)
  const [secili, setSecili] = useState<string | null>(null)
  const gun = secili ?? bug
  const [duzelt, setDuzelt] = useState<{ c: Calisma; ad: string } | null>(null)
  const git = (g: string) => setSecili(g >= bug ? null : g)

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])

  const bloklar = useMemo(
    () => v.Plan.filter((b) => b.yayinlandi && b.tarih === gun).sort((a, b) => a.baslangic_saati.localeCompare(b.baslangic_saati) || a.sira - b.sira),
    [v.Plan, gun],
  )

  const satirlar = bloklar.map((b) => {
    const konu = konular.get(b.konu_id)
    return {
      b,
      ad: konu?.konu || b.serbest_gorev || (b.tip === 'deneme' ? 'Deneme' : b.tip === 'analiz' ? 'Analiz' : 'Serbest çalışma'),
      ders: konu ? dersEtiket(konu) : '',
      durum: durumu(b, v.Cezalar.find((c) => c.plan_id === b.id), gun === bug),
      sebep: b.durum === 'yapilamadi' || b.durum === 'atlandi' ? v.Calismalar.find((c) => c.id === sebepKimligi(b.id))?.not ?? '' : '',
      kayitlar: v.Calismalar.filter((c) => c.plan_id === b.id && !c.id.startsWith('y-')),
    }
  })

  const blokIdler = new Set(bloklar.map((b) => b.id))
  const planDisi = v.Calismalar.filter((c) => c.tarih.slice(0, 10) === gun && !blokIdler.has(c.plan_id) && !c.id.startsWith('y-'))

  // Yarına alınan iş bu günün hesabına girmez (haftalık özetteki oranla aynı)
  const kaydirilan = satirlar.filter((s) => s.b.durum === 'kaydirildi').length
  const isSayisi = satirlar.filter((s) => !odulMu(s.b)).length - kaydirilan
  const yapilan = satirlar.filter((s) => s.b.durum === 'yapildi').length
  const kirmizi = satirlar.filter((s) => s.durum.fos === 'kirmizi').length
  const puan = cezaPuani(v.Cezalar.filter((c) => c.tarih === gun), ayar)
  const ozet = [
    isSayisi > 0 && `${yapilan} / ${isSayisi} yapıldı`,
    kirmizi > 0 && `${kirmizi} kırmızı`,
    kaydirilan > 0 && `${kaydirilan} yarına alındı`,
    puan > 0 && `${netYaz(puan)} ceza puanı`,
  ].filter(Boolean).join(', ')

  return (
    <section className="gd" aria-labelledby="gd-b">
      <div className="oz-bolum"><h2 id="gd-b">Gün gün durum</h2></div>

      <div className="gd-secici" role="group" aria-label="Gün seçici">
        <Bas className="gd-ok" aria-label="Önceki gün" onClick={() => git(gunEkle(gun, -1))}>‹</Bas>
        <span className="gd-gun" aria-live="polite">{uzunGun(gun)}</span>
        <Bas className="gd-ok" aria-label="Sonraki gün" disabled={gun >= bug} onClick={() => git(gunEkle(gun, 1))}>›</Bas>
        {gun !== bug && <Bas className="gd-bugun kucuk" onClick={() => setSecili(null)}>bugün</Bas>}
      </div>

      {telafiGunu(gun) && satirlar.length > 0 && <p className="kucuk">Telafi günü: yeni konu yok, yapılamayanlar ve soru tekrarı var. Öğrenci bunu görmez.</p>}
      {ozet && <p className="gd-ozet">{ozet}</p>}

      {satirlar.length === 0 ? (
        <p className="gd-bos">Bu gün için yayınlanmış plan yok.</p>
      ) : (
        <ul className="cizgili gd-liste">
          {satirlar.map(({ b, ad, ders, durum, kayitlar, sebep }) => (
            <li key={b.id}>
              <span className="gd-saat">{b.tip === 'video' ? 'gece' : `${saatYaz(b.baslangic_saati)}-${saatYaz(b.bitis_saati)}`}</span>
              <span className="gd-is">
                <span className="gd-ad">{ad}</span>
                <span className="kucuk">{[ders, IS_TURU[b.tip], konular.has(b.konu_id) && b.serbest_gorev === EK_KONU ? 'ek konu' : ''].filter(Boolean).join(', ')}</span>
                {b.id.endsWith('-d') && <span className="kucuk">önceki günden kaldı</span>}
              </span>
              <span className="gd-durum">
                <span className={durum.fos ? `fos ${durum.fos}` : 'silik'}>{durum.yazi}</span>
                {sebep && <span className="kucuk">{sebep}</span>}
                {kayitlar.map((c) => <Kayit key={c.id} c={c} ac={() => setDuzelt({ c, ad })} />)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {planDisi.length > 0 && (
        <>
          <h3 className="gd-alt-baslik">Plan dışı</h3>
          <ul className="cizgili gd-disi">
            {planDisi.map((c) => {
              const konu = konular.get(c.konu_id)
              return (
                <li key={c.id}>
                  <span className="gd-is">
                    <span className="gd-ad">{konu?.konu || c.not || 'Serbest çalışma'}</span>
                    <span className="kucuk">{[konu ? dersEtiket(konu) : '', c.tip].filter(Boolean).join(', ')}</span>
                  </span>
                  <Kayit c={c} ac={() => setDuzelt({ c, ad: konu?.konu || c.not || 'Serbest çalışma' })} />
                </li>
              )
            })}
          </ul>
        </>
      )}
      <KayitDuzelt kayit={duzelt?.c ?? null} ad={duzelt?.ad ?? ''} kapat={() => setDuzelt(null)} />
    </section>
  )
}
