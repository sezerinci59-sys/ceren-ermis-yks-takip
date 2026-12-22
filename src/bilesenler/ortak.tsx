// Ortak, küçük bileşenler: basılabilir öğe, alt panel, damga, senkron işareti.

import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { forwardRef, type ReactNode } from 'react'
import { Drawer } from 'vaul'
import { useDurum } from '../lib/depo'

/** Yay ayarları: tüm uygulamada aynı his */
export const YAY = { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 } as const
export const YAY_YUMUSAK = { type: 'spring', stiffness: 320, damping: 32 } as const

/** Basınca hafifçe küçülen, bırakınca yaylanan düğme */
export const Bas = forwardRef<HTMLButtonElement, HTMLMotionProps<'button'>>(function Bas(props, ref) {
  const azHareket = useReducedMotion()
  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={azHareket ? undefined : { scale: 0.97 }}
      transition={YAY}
      {...props}
    />
  )
})

/** Alttan açılan, parmakla aşağı çekilerek kapanan panel */
export function AltPanel({ acik, kapat, baslik, children }: { acik: boolean; kapat: () => void; baslik: string; children: ReactNode }) {
  return (
    <Drawer.Root open={acik} onOpenChange={(a) => !a && kapat()}>
      <Drawer.Portal>
        <Drawer.Overlay className="panel-perde" />
        <Drawer.Content className="panel" aria-describedby={undefined}>
          <div className="panel-tutamak" aria-hidden />
          <Drawer.Title className="panel-baslik">{baslik}</Drawer.Title>
          <div className="panel-icerik">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/**
 * "BİTTİ" damgası. goster true olduğunda basılma animasyonuyla gelir.
 * Konunun sağ tarafına konumlanır (ebeveyn position: relative olmalı).
 */
export function Damga({ goster, yazi = 'BİTTİ', animasyonlu = true, className = '' }: { goster: boolean; yazi?: string; animasyonlu?: boolean; className?: string }) {
  const azHareket = useReducedMotion()
  const anim = animasyonlu && !azHareket
  return (
    <AnimatePresence initial={false}>
      {goster && (
        <motion.span
          className={`damga ${className}`}
          aria-label={yazi}
          initial={anim ? { scale: 2.4, opacity: 0, rotate: -2 } : false}
          animate={{ scale: 1, opacity: 0.97, rotate: -8 }}
          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
          transition={{ type: 'spring', stiffness: 700, damping: 26, mass: 0.6 }}
        >
          {yazi}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

/** Küçük "senkron bekliyor" işareti. Her şey gönderildiyse hiçbir şey göstermez. */
export function SenkronIsareti() {
  const d = useDurum()
  const bekleyen = d.kuyruk.filter((k) => k.sekme !== 'Girisler').length + d.yuklemeler.length
  let yazi = ''
  if (!d.cevrimici && bekleyen) yazi = `çevrimdışı, ${bekleyen} kayıt bekliyor`
  else if (!d.cevrimici) yazi = 'çevrimdışı'
  else if (d.senkron === 'hata') yazi = `${bekleyen} kayıt gönderilemedi, tekrar denenecek`
  else if (bekleyen) yazi = 'kaydediliyor'
  return (
    <AnimatePresence>
      {yazi && (
        <motion.div
          className="senkron"
          role="status"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={YAY_YUMUSAK}
        >
          <span className={`senkron-nokta ${d.senkron === 'hata' || !d.cevrimici ? 'uyari' : ''}`} />
          {yazi}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Sayı giriş alanı: büyük, eksi/artı ile hızlı ayar */
export function SayiGir({ etiket, deger, degis, en = 0, adim = 1, ad }: { etiket: string; deger: number; degis: (n: number) => void; en?: number; adim?: number; ad?: string }) {
  return (
    <label className="sayi-gir">
      <span className="kucuk">{etiket}</span>
      <span className="sayi-gir-satir">
        <Bas aria-label={`${etiket} azalt`} className="sayi-dugme" onClick={() => degis(Math.max(en, deger - adim))}>−</Bas>
        <input
          name={ad}
          inputMode="numeric"
          pattern="[0-9]*"
          value={deger === 0 ? '' : String(deger)}
          placeholder="0"
          onChange={(e) => degis(Math.max(en, Number(e.target.value.replace(/\D/g, '')) || 0))}
          onFocus={(e) => e.target.select()}
        />
        <Bas aria-label={`${etiket} artır`} className="sayi-dugme" onClick={() => degis(deger + adim)}>+</Bas>
      </span>
    </label>
  )
}
