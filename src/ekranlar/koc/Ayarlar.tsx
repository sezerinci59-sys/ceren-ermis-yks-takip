// Koç: uygulama ayarları. Her değişiklik anında Ayarlar sekmesine yazılır.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { kaydet } from '../../lib/depo'
import { ayarSatiri, netYaz, useAyarlar, type Ayarlar as AyarTipi, type GunSaati } from '../../lib/hesap'
import '../../stiller/koc-sayfalar.css'

const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

function yaz(anahtar: keyof AyarTipi, deger: unknown) {
  kaydet('Ayarlar', ayarSatiri(anahtar, deger))
  toast('Kaydedildi', { id: 'ayar-kaydedildi' })
}

function AcikKapali({ deger, degis, etiket }: { deger: boolean; degis: (b: boolean) => void; etiket: string }) {
  return (
    <div className="secim" role="group" aria-label={etiket}>
      <Bas aria-pressed={deger} onClick={() => !deger && degis(true)}>Açık</Bas>
      <Bas aria-pressed={!deger} onClick={() => deger && degis(false)}>Kapalı</Bas>
    </div>
  )
}

/** Sayı alanı: yazarken serbest, çıkınca doğrula ve kaydet */
function SayiAlan({ deger, en, çok, kaydetFn, etiket }: { deger: number; en: number; çok: number; kaydetFn: (n: number) => void; etiket: string }) {
  const [m, setM] = useState(String(deger))
  const [hata, setHata] = useState('')
  useEffect(() => { setM(String(deger)); setHata('') }, [deger])
  const bitir = () => {
    const n = Number(m)
    if (!Number.isInteger(n) || n < en || n > çok) { setHata(`${en} ile ${çok} arasında bir sayı yaz.`); return }
    setHata('')
    if (n !== deger) kaydetFn(n)
  }
  return (
    <div>
      <div className="ks-yanyana">
        <input type="number" inputMode="numeric" min={en} max={çok} value={m} aria-label={etiket}
          onChange={(e) => setM(e.target.value)} onBlur={bitir} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        <span className="kucuk">dakika</span>
      </div>
      <div className="ks-hata" role="alert">{hata}</div>
    </div>
  )
}

function listeCoz(m: string): number[] | string {
  const parcalar = m.split(/[,;\s]+/).filter(Boolean)
  if (!parcalar.length) return 'En az bir gün yaz.'
  const s = parcalar.map(Number)
  if (s.some((n) => !Number.isInteger(n) || n < 1 || n > 365)) return 'Günleri 1 ile 365 arasında tam sayı olarak yaz.'
  if (s.length > 6) return 'En fazla 6 aralık yazabilirsin.'
  for (let i = 1; i < s.length; i++) if (s[i] <= s[i - 1]) return 'Günler küçükten büyüğe, tekrarsız olmalı.'
  return s
}

/** "1, 7, 30" gibi gün listesi */
function ListeAlan({ deger, kaydetFn, etiket }: { deger: number[]; kaydetFn: (l: number[]) => void; etiket: string }) {
  const [m, setM] = useState(deger.join(', '))
  const [hata, setHata] = useState('')
  useEffect(() => { setM(deger.join(', ')); setHata('') }, [deger])
  const bitir = () => {
    const s = listeCoz(m)
    if (typeof s === 'string') { setHata(s); return }
    setHata('')
    setM(s.join(', '))
    if (s.join() !== deger.join()) kaydetFn(s)
  }
  return (
    <div>
      <div className="ks-yanyana">
        <input className="ks-liste-giris" value={m} aria-label={etiket} inputMode="numeric" placeholder="1, 7, 30"
          onChange={(e) => setM(e.target.value)} onBlur={bitir} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        <span className="kucuk">gün sonra, virgülle ayır</span>
      </div>
      <div className="ks-hata" role="alert">{hata}</div>
    </div>
  )
}

export default function Ayarlar() {
  const a = useAyarlar()
  const [saatler, setSaatler] = useState<GunSaati[]>(a.calisma_saatleri)
  useEffect(() => setSaatler(a.calisma_saatleri), [a.calisma_saatleri])
  const [tarihHata, setTarihHata] = useState('')

  const saatGecerli = (s: GunSaati[]) => s.every((g) => !g.acik || (g.baslangic && g.bitis && g.bitis > g.baslangic))
  const saatDegis = (i: number, kismi: Partial<GunSaati>) => {
    const yeni = saatler.map((g, j) => (j === i ? { ...g, ...kismi } : g))
    setSaatler(yeni)
    if (saatGecerli(yeni)) yaz('calisma_saatleri', yeni)
  }
  const saatHata = saatler.map((g) => g.acik && g.baslangic && g.bitis && g.bitis <= g.baslangic)

  const tarihYaz = (anahtar: 'tyt_tarihi' | 'ayt_tarihi', d: string) => {
    if (!d) return
    const diger = anahtar === 'tyt_tarihi' ? a.ayt_tarihi : a.tyt_tarihi
    if (anahtar === 'ayt_tarihi' && d < diger) setTarihHata('AYT, TYT tarihinden önce olamaz.')
    else if (anahtar === 'tyt_tarihi' && d > diger) setTarihHata('TYT, AYT tarihinden sonra olamaz.')
    else setTarihHata('')
    yaz(anahtar, d)
  }

  return (
    <div className="koc-sayfa ks ks-dar">
      <div className="koc-baslik">
        <h1>Ayarlar</h1>
        <span className="kucuk">Her değişiklik hemen kaydedilir.</span>
      </div>

      <div className="bolum" style={{ marginTop: 6 }}><h2>Sınav</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">TYT tarihi</div>
          <input type="date" value={a.tyt_tarihi} aria-label="TYT tarihi" onChange={(e) => tarihYaz('tyt_tarihi', e.target.value)} />
        </li>
        <li>
          <div className="ks-et">AYT tarihi</div>
          <div>
            <input type="date" value={a.ayt_tarihi} aria-label="AYT tarihi" onChange={(e) => tarihYaz('ayt_tarihi', e.target.value)} />
            <div className="ks-hata" role="alert">{tarihHata}</div>
          </div>
        </li>
        <li>
          <div className="ks-et">Puan türü<small>Şimdilik sadece Eşit Ağırlık.</small></div>
          <div><b className="el" style={{ fontSize: 24, fontWeight: 400 }}>EA</b> <span className="kucuk">değiştirilemez</span></div>
        </li>
        <li>
          <div className="ks-et">AYT Fen testleri<small>Fizik, Kimya, Biyoloji konuları</small></div>
          <AcikKapali etiket="AYT Fen testleri" deger={a.ayt_fen_acik} degis={(b) => yaz('ayt_fen_acik', b)} />
        </li>
        <li>
          <div className="ks-et">AYT Sosyal-2 testleri<small>Tarih-2, Coğrafya-2, Felsefe grubu, Din Kültürü</small></div>
          <AcikKapali etiket="AYT Sosyal-2 testleri" deger={a.ayt_sosyal2_acik} degis={(b) => yaz('ayt_sosyal2_acik', b)} />
        </li>
      </ul>

      <div className="bolum"><h2>Günlük çalışma saatleri</h2><small>plan taslağı bu saatlere göre kurulur</small></div>
      <ul className="cizgili ks-form">
        {saatler.map((g, i) => (
          <li key={i} className="ks-saatler-satir">
            <div className={`ks-saat-satir ${g.acik ? '' : 'kapali'}`}>
              <span className="ks-et">{GUNLER[i]}</span>
              <div className="secim" role="group" aria-label={`${GUNLER[i]} çalışılsın mı`}>
                <Bas aria-pressed={g.acik} onClick={() => !g.acik && saatDegis(i, { acik: true })}>Açık</Bas>
                <Bas aria-pressed={!g.acik} onClick={() => g.acik && saatDegis(i, { acik: false })}>Kapalı</Bas>
              </div>
              <label><span className="kucuk">Başlangıç </span>
                <input type="time" value={g.baslangic} disabled={!g.acik} aria-label={`${KISA[i]} başlangıç saati`} onChange={(e) => saatDegis(i, { baslangic: e.target.value })} />
              </label>
              <label><span className="kucuk">Bitiş </span>
                <input type="time" value={g.bitis} disabled={!g.acik} aria-label={`${KISA[i]} bitiş saati`} onChange={(e) => saatDegis(i, { bitis: e.target.value })} />
              </label>
            </div>
            {saatHata[i] && <div className="ks-hata" role="alert">Bitiş saati başlangıçtan sonra olmalı. Düzelene kadar kaydedilmez.</div>}
          </li>
        ))}
      </ul>

      <div className="bolum"><h2>Odak sayacı</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">Odak süresi</div>
          <SayiAlan etiket="Odak süresi" deger={a.odak_dk} en={5} çok={180} kaydetFn={(n) => yaz('odak_dk', n)} />
        </li>
        <li>
          <div className="ks-et">Mola süresi</div>
          <SayiAlan etiket="Mola süresi" deger={a.mola_dk} en={1} çok={60} kaydetFn={(n) => yaz('mola_dk', n)} />
        </li>
      </ul>

      <div className="bolum"><h2>Aralıklı tekrar</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">Konu tekrar aralıkları<small>Konu bitince kaç gün sonra tekrara düşsün.</small></div>
          <ListeAlan etiket="Konu tekrar aralıkları" deger={a.konu_tekrar_gun} kaydetFn={(l) => yaz('konu_tekrar_gun', l)} />
        </li>
        <li>
          <div className="ks-et">Yanlış tekrar aralıkları<small>Yanlış soru kaç gün sonra tekrar çözülsün.</small></div>
          <ListeAlan etiket="Yanlış tekrar aralıkları" deger={a.yanlis_tekrar_gun} kaydetFn={(l) => yaz('yanlis_tekrar_gun', l)} />
        </li>
      </ul>

      <div className="bolum"><h2>Haftalık düzen</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">Haftalık TYT denemesi</div>
          <div className="secim" role="group" aria-label="Haftalık TYT deneme sayısı">
            {[0, 1, 2, 3].map((n) => <Bas key={n} aria-pressed={a.haftalik_tyt_deneme === n} onClick={() => a.haftalik_tyt_deneme !== n && yaz('haftalik_tyt_deneme', n)}>{n}</Bas>)}
          </div>
        </li>
        <li>
          <div className="ks-et">Haftalık AYT denemesi</div>
          <div className="secim" role="group" aria-label="Haftalık AYT deneme sayısı">
            {[0, 1, 2, 3].map((n) => <Bas key={n} aria-pressed={a.haftalik_ayt_deneme === n} onClick={() => a.haftalik_ayt_deneme !== n && yaz('haftalik_ayt_deneme', n)}>{n}</Bas>)}
          </div>
        </li>
        <li>
          <div className="ks-et">Boş yarım gün<small>O günün öğleden sonrası plansız kalır.</small></div>
          <div className="secim" role="group" aria-label="Boş yarım gün">
            {GUNLER.map((g, i) => <Bas key={g} aria-pressed={a.bos_yarim_gun === i} onClick={() => a.bos_yarim_gun !== i && yaz('bos_yarim_gun', i)}>{g}</Bas>)}
          </div>
        </li>
      </ul>

      <div className="bolum"><h2>Gece bloğu</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">Gece bloğu<small>Her gece yatmadan önce video ile konu öğrenme ya da tekrar. Soru çözme değil. Haftayı oluştururken eklenir.</small></div>
          <AcikKapali etiket="Gece bloğu" deger={a.gece_blok.acik} degis={(b) => yaz('gece_blok', { ...a.gece_blok, acik: b })} />
        </li>
        <li>
          <div className="ks-et">Saatler</div>
          <div className="ks-yanyana">
            <label><span className="kucuk">Başlangıç </span>
              <input type="time" value={a.gece_blok.baslangic} disabled={!a.gece_blok.acik} aria-label="Gece bloğu başlangıç" onChange={(e) => e.target.value && yaz('gece_blok', { ...a.gece_blok, baslangic: e.target.value })} />
            </label>
            <label><span className="kucuk">Bitiş </span>
              <input type="time" value={a.gece_blok.bitis} disabled={!a.gece_blok.acik} aria-label="Gece bloğu bitiş" onChange={(e) => e.target.value && yaz('gece_blok', { ...a.gece_blok, bitis: e.target.value })} />
            </label>
          </div>
        </li>
      </ul>

      <div className="bolum"><h2>Ceza ve aktarma</h2></div>
      <ul className="cizgili ks-form">
        <li>
          <div className="ks-et">Yapılmayan her saat<small>Ceza puanı, 0 ile 5 arası.</small></div>
          <div className="ks-yanyana">
            <input type="number" min={0} max={5} step={0.5} value={a.ceza_puan_saat} aria-label="Yapılmayan her saat için ceza puanı"
              onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 5) yaz('ceza_puan_saat', Math.round(n * 2) / 2) }} />
            <span className="kucuk">puan, şu an {netYaz(a.ceza_puan_saat)}</span>
          </div>
        </li>
        <li>
          <div className="ks-et">Yapılmayan blokları ertesi güne aktar</div>
          <AcikKapali etiket="Yapılmayan blokları aktar" deger={a.devir_acik} degis={(b) => yaz('devir_acik', b)} />
        </li>
      </ul>

      <div className="bolum"><h2>Öğrenci profili</h2><small>tanışma ekranından, değiştirilemez</small></div>
      {a.ogrenci_profili ? (() => {
        const p = a.ogrenci_profili
        const asiyor = a.gece_blok.acik && !!p.uyku_saati && a.gece_blok.bitis > p.uyku_saati && p.uyku_saati > '12:00'
        return (
          <ul className="cizgili ks-form ks-profil">
            <li><div className="ks-et">Hedef</div><div>{p.hedef || '-'}</div></li>
            <li><div className="ks-et">Günlük çalışma</div><div>{p.gunluk_saat} saat</div></li>
            <li><div className="ks-et">Uyku saati</div>
              <div>{p.uyku_saati || '-'}{asiyor && <div className="ks-hata" role="alert">Gece bloğu uyku saatini aşıyor</div>}</div></li>
            <li><div className="ks-et">Zor dersler</div><div>{p.zor_dersler.length ? p.zor_dersler.join(', ') : '-'}</div></li>
            <li><div className="ks-et">Son netler</div><div>TYT {p.son_tyt_net ?? '-'}, AYT {p.son_ayt_net ?? '-'}</div></li>
            <li><div className="ks-et">Not</div><div style={{ whiteSpace: 'pre-wrap' }}>{p.not || '-'}</div></li>
          </ul>
        )
      })() : <p className="ks-bos">Öğrenci henüz tanışma ekranını doldurmadı.</p>}

      <div className="bolum"><h2>PIN değiştirme</h2></div>
      <p className="ks-pin">
        PIN'ler bu ekrandan değişmez, çünkü güvenlik için uygulamada değil sunucuda saklanır. Değiştirmek için <b>KURULUM.md</b> dosyasındaki PIN adımına bak. Kısaca:
        Apps Script projesini aç, <b>Proje Ayarları</b>'na gir, en altta <b>Komut dosyası özellikleri</b>'nde öğrenci ve koç PIN'lerini düzenle, kaydet.
        Yeni PIN hemen geçerli olur, eski oturumlar bir süre açık kalabilir.
      </p>
    </div>
  )
}
