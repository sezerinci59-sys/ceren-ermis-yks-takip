// Koç: öğrenciye bırakılan notlar. Genel, konuya özel ya da belirli bir plan günü için.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { kaydet, sil, useVeri, yeniId } from '../../lib/depo'
import { acikKonu, useAyarlar } from '../../lib/hesap'
import { gercekNot } from '../../lib/koctan'
import { aramaMetni, bugun, goreceli, uzunGun } from '../../lib/tarih'
import type { Konu, KocNotu, NotHedef } from '../../lib/tipler'
import '../../stiller/koc-sayfalar.css'

const HEDEFLER: { id: NotHedef; ad: string }[] = [
  { id: 'genel', ad: 'Genel' },
  { id: 'konu', ad: 'Bir konuya' },
  { id: 'gun', ad: 'Plan gününe' },
]

/** Aramalı konu seçici. Kaynaklar ekranı da kullanıyor. */
export function KonuSecici({ deger, degis, etiket = 'Konu' }: { deger: string; degis: (id: string) => void; etiket?: string }) {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const [arama, setArama] = useState('')
  const [acik, setAcik] = useState(false)
  const konular = useMemo(() => v.Konular.filter((k) => acikKonu(k, ayarlar)), [v.Konular, ayarlar])
  const secili = konular.find((k) => k.id === deger) ?? v.Konular.find((k) => k.id === deger)
  const sonuc = useMemo(() => {
    const a = aramaMetni(arama.trim())
    return a ? konular.filter((k) => aramaMetni(`${k.sinav} ${k.ders} ${k.konu}`).includes(a)) : konular
  }, [konular, arama])

  if (secili && !acik) {
    return (
      <div className="ks-konu-sec">
        <div className="ks-konu-secili">
          <span><b>{secili.konu}</b> <span className="kucuk">{secili.sinav}, {secili.ders}</span></span>
          <Bas className="ks-metin-dugme" onClick={() => setAcik(true)}>Değiştir</Bas>
        </div>
      </div>
    )
  }
  return (
    <div className="ks-konu-sec">
      <input
        value={arama} onChange={(e) => setArama(e.target.value)} placeholder={`${etiket} ara: ders ya da konu adı`} aria-label={`${etiket} ara`}
        autoFocus={acik}
      />
      <div className="ks-konu-liste" role="listbox" aria-label={`${etiket} listesi`}>
        {sonuc.length === 0 && <p className="kucuk" style={{ padding: '12px 4px' }}>Eşleşen konu yok.</p>}
        {sonuc.map((k: Konu) => (
          <button key={k.id} role="option" aria-selected={k.id === deger} onClick={() => { degis(k.id); setAcik(false); setArama('') }}>
            <span>{k.konu}</span><small>{k.sinav}, {k.ders}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

function HedefEtiketi({ n }: { n: KocNotu }) {
  const v = useVeri()
  if (n.hedef_tip === 'konu') {
    const k = v.Konular.find((x) => x.id === n.hedef)
    return <b>{k ? `${k.ders}, ${k.konu}` : 'Konu (silinmiş)'}</b>
  }
  if (n.hedef_tip === 'gun') return <b>Plan günü, {n.hedef ? uzunGun(n.hedef) : ''}</b>
  return <b>Genel</b>
}

export default function Notlar() {
  const v = useVeri()
  const [tip, setTip] = useState<NotHedef>('genel')
  const [konuId, setKonuId] = useState('')
  const [gun, setGun] = useState(bugun())
  const [metin, setMetin] = useState('')
  const [duzen, setDuzen] = useState<{ id: string; metin: string } | null>(null)
  const [silOnay, setSilOnay] = useState<string | null>(null)

  const gecerli = metin.trim().length > 0 && (tip === 'genel' || (tip === 'konu' && !!konuId) || (tip === 'gun' && !!gun))

  const birak = () => {
    if (!gecerli) return
    kaydet('KocNotlari', {
      id: yeniId('n'), tarih: new Date().toISOString(), hedef_tip: tip,
      hedef: tip === 'konu' ? konuId : tip === 'gun' ? gun : '', metin: metin.trim(), okundu_tarihi: '',
    })
    setMetin('')
    toast('Not bırakıldı.')
  }

  const liste = useMemo(() => v.KocNotlari.filter(gercekNot).sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0)), [v.KocNotlari])
  const okunmamis = liste.filter((n) => !n.okundu_tarihi).length

  return (
    <div className="koc-sayfa ks ks-dar">
      <div className="koc-baslik">
        <h1>Notlar</h1>
        <span className="kucuk">{liste.length ? `${liste.length} not, ${okunmamis} okunmadı` : ''}</span>
      </div>

      <section className="ks-yaz">
        <div className="ks-hedef-sec">
          <span className="kucuk">Kime, neye:</span>
          <div className="secim" role="group" aria-label="Notun hedefi">
            {HEDEFLER.map((h) => <Bas key={h.id} aria-pressed={tip === h.id} onClick={() => setTip(h.id)}>{h.ad}</Bas>)}
          </div>
        </div>
        {tip === 'konu' && <KonuSecici deger={konuId} degis={setKonuId} />}
        {tip === 'gun' && (
          <label className="ks-hedef-sec">
            <span className="kucuk">Hangi gün</span>
            <input type="date" value={gun} onChange={(e) => setGun(e.target.value)} />
          </label>
        )}
        <textarea
          value={metin} onChange={(e) => setMetin(e.target.value)} aria-label="Not metni" rows={4}
          placeholder={tip === 'genel' ? 'Ceren için bir not yaz…' : tip === 'konu' ? 'Bu konu için not…' : 'O günün planı için not…'}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) birak() }}
        />
        <div className="ks-yaz-alt">
          <span className="kucuk">
            {tip === 'genel' && 'Genel not, Bugün ekranının üstünde not kâğıdı olarak görünür.'}
            {tip === 'konu' && 'Konu notu, öğrenci o konuyu açınca görür.'}
            {tip === 'gun' && 'Plan günü notu, o gün Bugün ekranında görünür.'}
          </span>
          <Bas className="dugme dolu" disabled={!gecerli} onClick={birak}>Bırak</Bas>
        </div>
      </section>

      <div className="bolum"><h2>Bıraktığın notlar</h2><small>yeniden eskiye</small></div>
      {liste.length === 0 ? (
        <p className="ks-bos">Henüz not bırakmadın. Yukarıya yaz, öğrenci görünce okundu olarak işaretlenir.</p>
      ) : (
        <ul className="cizgili">
          {liste.map((n) => (
            <li key={n.id} className="ks-not">
              {duzen?.id === n.id ? (
                <div className="ks-not-duzen">
                  <textarea value={duzen.metin} rows={3} autoFocus aria-label="Notu düzenle" onChange={(e) => setDuzen({ id: n.id, metin: e.target.value })} />
                  <div className="ks-not-islem" style={{ justifySelf: 'start' }}>
                    <Bas
                      className="dugme dolu" disabled={!duzen.metin.trim()}
                      onClick={() => { kaydet('KocNotlari', { id: n.id, metin: duzen.metin.trim() }); setDuzen(null); toast('Not güncellendi.') }}
                    >Kaydet</Bas>
                    <Bas className="ks-metin-dugme" onClick={() => setDuzen(null)}>Vazgeç</Bas>
                  </div>
                </div>
              ) : (
                <>
                  <p className="ks-not-metin el">{n.metin}</p>
                  <div className="ks-not-meta">
                    <HedefEtiketi n={n} />
                    <span>{goreceli(n.tarih)}</span>
                    {n.okundu_tarihi
                      ? <span className="fos yesil">okundu {goreceli(n.okundu_tarihi)}</span>
                      : <span className="silik">okunmadı</span>}
                  </div>
                  <div className="ks-not-islem">
                    {silOnay === n.id ? (
                      <>
                        <span className="kucuk">Silinsin mi?</span>
                        <Bas className="ks-metin-dugme evet" onClick={() => { sil('KocNotlari', n.id); setSilOnay(null); toast('Not silindi.') }}>Evet, sil</Bas>
                        <Bas className="ks-metin-dugme" onClick={() => setSilOnay(null)}>Vazgeç</Bas>
                      </>
                    ) : (
                      <>
                        <Bas className="ks-metin-dugme" onClick={() => setDuzen({ id: n.id, metin: n.metin })}>Düzenle</Bas>
                        <Bas className="ks-metin-dugme" onClick={() => setSilOnay(n.id)}>Sil</Bas>
                      </>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
