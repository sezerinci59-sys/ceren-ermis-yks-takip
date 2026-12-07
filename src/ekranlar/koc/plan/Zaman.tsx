// Zaman ızgarası: Hafta (7 sütun) ve Gün (1 sütun) görünümü. Bloklar mutlak konumlanır, sürüklenir.
import { motion } from 'motion/react'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type PointerEvent as RPointerEvent } from 'react'
import { useState } from 'react'
import { YAY } from '../../../bilesenler/ortak'
import { netYaz } from '../../../lib/hesap'
import { gunden, saatYaz } from '../../../lib/tarih'
import type { Konu, PlanBlok } from '../../../lib/tipler'
import { ADIM, BAS_DK, KISA_GUN, PX, SON_DK, TIP_ETIKET, ZAMAN_YUKSEKLIK, dk, gunAyKisa, gunNo, saat, tut, yerlesim, type Yer } from './ortak'

interface Golge { gun: number; bas: number; bit: number }

export interface Kontrol {
  basla(e: RPointerEvent, blok: PlanBlok, mod: 'tasi' | 'boyut'): void
  ac(blok: PlanBlok): void
}

const dersAdi = (k?: Konu) => (k ? (k.ders.startsWith(k.sinav) ? k.ders : `${k.sinav} ${k.ders}`) : '')

/* ---------- Tek blok ---------- */

interface BlokProps { blok: PlanBlok; konu?: Konu; yer: Yer; kontrol: Kontrol; gecikme?: number; genis: boolean }

const BlokKutu = memo(function BlokKutu({ blok, konu, yer, kontrol, gecikme, genis }: BlokProps) {
  const kap = useRef<HTMLDivElement>(null)
  // Konum değişince sürükleme sırasında verilen geçici transform temizlensin (boyama öncesi)
  useLayoutEffect(() => { if (kap.current) { kap.current.style.transform = ''; kap.current.style.transition = '' } }, [blok.tarih, blok.baslangic_saati, blok.bitis_saati])
  const bas = dk(blok.baslangic_saati), bit = dk(blok.bitis_saati)
  const ust = (Math.max(bas, BAS_DK) - BAS_DK) * PX
  const yuk = Math.max((bit - Math.max(bas, BAS_DK)) * PX, 14)
  const baslik = konu?.konu || blok.serbest_gorev || (blok.tip === 'deneme' ? 'Deneme' : blok.tip === 'analiz' ? 'Analiz' : 'Serbest çalışma')
  const silik = blok.durum === 'atlandi' || blok.durum === 'kaydirildi'
  const aktarildi = blok.id.endsWith('-d')
  const alt = [dersAdi(konu), blok.hedef_soru ? `${blok.hedef_soru} soru` : ''].filter(Boolean).join(', ')
  const durumYazi = blok.durum === 'atlandi' ? 'yapılmadı' : blok.durum === 'kaydirildi' ? 'kaydırıldı' : ''
  return (
    <div
      ref={kap}
      className="pz-blok"
      style={{ top: ust, height: yuk, left: `${(yer.kol / yer.say) * 100}%`, width: `${100 / yer.say}%` }}
    >
      <motion.div
        className={`pz-blok-ic tip-${blok.tip} ${blok.yayinlandi ? 'yayinda' : 'taslak'} ${silik ? 'silik-blok' : ''} ${genis ? 'genis' : ''}`}
        initial={gecikme === undefined ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...YAY, delay: gecikme === undefined ? 0 : Math.min(gecikme, 40) * 0.035 }}
        role="button"
        tabIndex={0}
        aria-label={`${saatYaz(blok.baslangic_saati)} ${saatYaz(blok.bitis_saati)}, ${baslik}, ${TIP_ETIKET[blok.tip]}, ${blok.yayinlandi ? 'yayında' : 'taslak'}${durumYazi ? `, ${durumYazi}` : ''}${aktarildi ? ', aktarıldı' : ''}`}
        onPointerDown={(e) => kontrol.basla(e, blok, 'tasi')}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kontrol.ac(blok) } }}
      >
        <span className="pz-blok-ust">
          <span className="pz-saat">{saatYaz(blok.baslangic_saati)}-{saatYaz(blok.bitis_saati)}</span>
          <span className="pz-tip">{TIP_ETIKET[blok.tip]}</span>
        </span>
        <span className={`pz-baslik ${blok.durum === 'yapildi' ? 'fos yesil' : ''} ${blok.durum === 'atlandi' ? 'pz-ustu-cizili' : ''}`}>{baslik}</span>
        {(alt || durumYazi || aktarildi) && <span className="pz-alt">{aktarildi && <em className="pz-aktarildi">aktarıldı</em>}{durumYazi || alt}</span>}
        <span className="pz-boyut" aria-hidden onPointerDown={(e) => { e.stopPropagation(); kontrol.basla(e, blok, 'boyut') }} />
      </motion.div>
    </div>
  )
})

/* ---------- Bir günün sütunu ---------- */

interface SutunProps {
  tarih: string; bloklar: PlanBlok[]; konular: Map<string, Konu>; kontrol: Kontrol; anim: Map<string, number>
  yeni(tarih: string, dakika: number): void; genis: boolean; bugun: boolean
}

const Sutun = memo(function Sutun({ tarih, bloklar, konular, kontrol, anim, yeni, genis, bugun }: SutunProps) {
  const yerler = useMemo(() => yerlesim(bloklar), [bloklar])
  const kap = useRef<HTMLDivElement>(null)
  const basma = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null)

  const dakikaAl = (clientY: number) => {
    const r = kap.current!.getBoundingClientRect()
    return tut(BAS_DK + Math.floor((clientY - r.top) / PX / 30) * 30, BAS_DK, SON_DK - 30)
  }
  const iptal = () => { if (basma.current) { clearTimeout(basma.current.t); basma.current = null } }

  return (
    <div
      ref={kap}
      className={`pz-sutun ${bugun ? 'bugun' : ''}`}
      data-tarih={tarih}
      onDoubleClick={(e) => { if (e.target === e.currentTarget) yeni(tarih, dakikaAl(e.clientY)) }}
      onPointerDown={(e) => {
        // iPad: boş alana uzun basınca yeni blok
        if (e.pointerType !== 'touch' || e.target !== e.currentTarget) return
        const y = e.clientY
        basma.current = { x: e.clientX, y, t: setTimeout(() => { basma.current = null; yeni(tarih, dakikaAl(y)) }, 520) }
      }}
      onPointerMove={(e) => { if (basma.current && Math.hypot(e.clientX - basma.current.x, e.clientY - basma.current.y) > 8) iptal() }}
      onPointerUp={iptal}
      onPointerCancel={iptal}
      onContextMenu={(e) => { if (basma.current) e.preventDefault() }}
    >
      {bloklar.map((b) => (
        <BlokKutu key={b.id} blok={b} konu={konular.get(b.konu_id)} yer={yerler.get(b.id) || { kol: 0, say: 1 }} kontrol={kontrol} gecikme={anim.get(b.id)} genis={genis} />
      ))}
    </div>
  )
})

/* ---------- Gölge kutu (sadece kendisi yeniden çizilir) ---------- */

function GolgeKutu({ n, kaydol }: { n: number; kaydol: (f: (g: Golge | null) => void) => void }) {
  const [g, setG] = useState<Golge | null>(null)
  useEffect(() => { kaydol(setG) }, [kaydol])
  if (!g) return null
  return (
    <div
      className="pz-golge"
      aria-hidden
      style={{ left: `${(g.gun / n) * 100}%`, width: `${100 / n}%`, top: (g.bas - BAS_DK) * PX, height: (g.bit - g.bas) * PX }}
    >
      <span>{saatYaz(saat(g.bas))}-{saatYaz(saat(g.bit))}</span>
    </div>
  )
}

/* ---------- Izgara ---------- */

export interface ZamanProps {
  gunler: string[]
  bloklar: PlanBlok[]
  konular: Map<string, Konu>
  bugun: string
  anim: Map<string, number>
  ac(blok: PlanBlok): void
  yeni(tarih: string, dakika: number): void
  tasi(id: string, tarih: string, bas: number, bit: number): void
  ceza?: Map<string, number>
}

function Zaman({ gunler, bloklar, konular, bugun, anim, ac, yeni, tasi, ceza }: ZamanProps) {
  const sutunlarRef = useRef<HTMLDivElement>(null)
  const golgeAyar = useRef<(g: Golge | null) => void>(() => {})
  const kaydol = useCallback((f: (g: Golge | null) => void) => { golgeAyar.current = f }, [])
  const son = useRef({ gunler, tasi, ac })
  son.current = { gunler, tasi, ac }

  const kontrol = useMemo<Kontrol>(() => ({
    ac: (b) => son.current.ac(b),
    basla(e, blok, mod) {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const kap = (e.currentTarget as HTMLElement).closest('.pz-blok') as HTMLElement | null
      const sutunlar = sutunlarRef.current
      if (!kap || !sutunlar) return
      const n = son.current.gunler.length
      const kolW = sutunlar.getBoundingClientRect().width / n
      const bas0 = dk(blok.baslangic_saati), bit0 = dk(blok.bitis_saati), sure = Math.max(bit0 - bas0, ADIM)
      const g0 = Math.max(son.current.gunler.indexOf(blok.tarih), 0)
      const x0 = e.clientX, y0 = e.clientY
      let basladi = false
      let hedef: Golge = { gun: g0, bas: bas0, bit: bit0 }

      const hareket = (ev: PointerEvent) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0
        if (!basladi) {
          if (Math.hypot(dx, dy) < 5) return
          basladi = true
          kap.classList.add('suruklenen')
        }
        let yeniHedef: Golge
        if (mod === 'tasi') {
          kap.style.transform = `translate(${dx}px, ${dy}px)`
          const gun = tut(g0 + Math.round(dx / kolW), 0, n - 1)
          const bas = tut(Math.round((bas0 + dy / PX) / ADIM) * ADIM, Math.min(BAS_DK, bas0), SON_DK - sure)
          yeniHedef = { gun, bas, bit: bas + sure }
        } else {
          const bit = tut(Math.round((bit0 + dy / PX) / ADIM) * ADIM, bas0 + ADIM, SON_DK)
          yeniHedef = { gun: g0, bas: bas0, bit }
        }
        if (yeniHedef.gun !== hedef.gun || yeniHedef.bas !== hedef.bas || yeniHedef.bit !== hedef.bit) {
          hedef = yeniHedef
          golgeAyar.current(hedef)
        }
        // Kenara yaklaşınca sayfayı kaydır
        if (ev.clientY > window.innerHeight - 50) window.scrollBy(0, 14)
        else if (ev.clientY < 60) window.scrollBy(0, -14)
      }

      const bitir = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', hareket)
        window.removeEventListener('pointerup', bitir)
        window.removeEventListener('pointercancel', bitir)
        kap.classList.remove('suruklenen')
        golgeAyar.current(null)
        if (!basladi) { if (ev.type === 'pointerup') son.current.ac(blok); return }
        const degisti = hedef.gun !== g0 || hedef.bas !== bas0 || hedef.bit !== bit0
        if (ev.type === 'pointercancel' || !degisti) {
          kap.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)'
          kap.style.transform = ''
          return
        }
        if (mod === 'tasi') kap.style.transform = `translate(${(hedef.gun - g0) * kolW}px, ${(hedef.bas - bas0) * PX}px)`
        son.current.tasi(blok.id, son.current.gunler[hedef.gun], hedef.bas, hedef.bit)
      }
      window.addEventListener('pointermove', hareket)
      window.addEventListener('pointerup', bitir)
      window.addEventListener('pointercancel', bitir)
    },
  }), [])

  const gunBloklari = useMemo(() => {
    const m = new Map<string, PlanBlok[]>(gunler.map((g) => [g, []]))
    for (const b of bloklar) m.get(b.tarih)?.push(b)
    return m
  }, [bloklar, gunler])

  const saatler = useMemo(() => Array.from({ length: (SON_DK - BAS_DK) / 60 }, (_, i) => BAS_DK + i * 60), [])
  const genis = gunler.length === 1
  const sablon = { gridTemplateColumns: `repeat(${gunler.length}, minmax(0, 1fr))` }

  return (
    <div className={`pz-izgara ${genis ? 'tek' : ''}`}>
      <div className="pz-ust-sat">
        <div className="pz-ruler-bos" />
        <div className="pz-basliklar" style={sablon}>
          {gunler.map((g) => (
            <div key={g} className={`pz-gun-baslik ${g === bugun ? 'bugun' : ''}`}>
              <span className="el pz-gun-ad">{genis ? gunden(g).toLocaleDateString('tr-TR', { weekday: 'long' }) : KISA_GUN[gunNo(g)]}</span>
              <span className="pz-gun-tarih">{gunAyKisa(g)}</span>
              {(ceza?.get(g) ?? 0) > 0 && <span className="pz-ceza fos kirmizi" title="Yapılmayan saatlerin ceza puanı">{netYaz(ceza!.get(g)!)} ceza</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="pz-govde" style={{ height: ZAMAN_YUKSEKLIK }}>
        <div className="pz-ruler" aria-hidden>
          {saatler.map((s) => <span key={s} style={{ top: (s - BAS_DK) * PX }}>{saatYaz(saat(s))}</span>)}
        </div>
        <div className="pz-sutunlar" ref={sutunlarRef} style={sablon}>
          {gunler.map((g) => (
            <Sutun key={g} tarih={g} bloklar={gunBloklari.get(g) || []} konular={konular} kontrol={kontrol} anim={anim} yeni={yeni} genis={genis} bugun={g === bugun} />
          ))}
          <GolgeKutu n={gunler.length} kaydol={kaydol} />
        </div>
      </div>
    </div>
  )
}

export default memo(Zaman)
