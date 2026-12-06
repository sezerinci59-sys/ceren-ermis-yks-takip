// Apps Script sunucusuyla konuşan katman.
// VITE_API_URL boşsa "deneme modu": sunucu tarayıcının içinde taklit edilir (veri sadece bu cihazda).

import type { Degisiklik, Rol } from './tipler'
import { anahtarAlan, SEMA } from './sema'

const URL_ = (import.meta.env?.VITE_API_URL as string | undefined)?.trim() || ''
export const denemeModu = !URL_

export const DENEME_PIN = { ogrenci: '1111', koc: '2222' }

export class SunucuHatasi extends Error {
  kod: string
  constructor(kod: string) { super(kod); this.kod = kod }
}

type Cevap = { ok: boolean; hata?: string; [k: string]: unknown }

async function istek(govde: Record<string, unknown>): Promise<Cevap> {
  if (denemeModu) return demoSunucu(govde)
  const r = await fetch(URL_, {
    method: 'POST',
    // text/plain: tarayıcı ön kontrol (CORS preflight) yapmaz, Apps Script ile sorunsuz çalışır
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(govde),
    redirect: 'follow',
  })
  if (!r.ok) throw new SunucuHatasi('ag')
  return r.json()
}

function kontrol(c: Cevap): Cevap {
  if (!c.ok) throw new SunucuHatasi(c.hata || 'bilinmeyen')
  return c
}

export async function girisIstek(pin: string): Promise<{ rol: Rol; anahtar: string; bitis: number }> {
  const c = kontrol(await istek({ islem: 'giris', pin }))
  return { rol: c.rol as Rol, anahtar: c.anahtar as string, bitis: c.bitis as number }
}

export async function hepsiIstek(anahtar: string) {
  const c = kontrol(await istek({ islem: 'hepsi', anahtar }))
  return c.veri as Record<string, Record<string, unknown>[]>
}

export async function yazIstek(anahtar: string, degisiklikler: Degisiklik[]) {
  kontrol(await istek({ islem: 'yaz', anahtar, degisiklikler }))
}

export async function yukleIstek(anahtar: string, d: { klasor: string; ad: string; mime: string; base64: string }) {
  const c = kontrol(await istek({ islem: 'yukle', anahtar, ...d }))
  return c.dosya_id as string
}

export async function cikisIstek(anahtar: string) {
  try { await istek({ islem: 'cikis', anahtar }) } catch { /* önemli değil */ }
}

/** Drive küçük resim adresi */
export const kucukResim = (driveId: string, en = 1200) => `https://drive.google.com/thumbnail?id=${driveId}&sz=w${en}`
export const driveAdres = (driveId: string) => `https://drive.google.com/file/d/${driveId}/view`

/* ---------------- Deneme modu sunucusu ---------------- */

const DEMO_ANAHTAR = 'yks-demo-sunucu'
const demoGecikme = () => new Promise((r) => setTimeout(r, 250 + Math.random() * 350))

function demoOku(): Record<string, Record<string, unknown>[]> {
  try { return JSON.parse(localStorage.getItem(DEMO_ANAHTAR) || '{}') } catch { return {} }
}

async function demoSunucu(g: Record<string, unknown>): Promise<Cevap> {
  await demoGecikme()
  if (!navigator.onLine) throw new SunucuHatasi('ag')
  const islem = g.islem as string
  if (islem === 'giris') {
    const rol = g.pin === DENEME_PIN.ogrenci ? 'ogrenci' : g.pin === DENEME_PIN.koc ? 'koc' : null
    if (!rol) return { ok: false, hata: 'pin' }
    return { ok: true, rol, anahtar: `demo-${rol}`, bitis: Date.now() + 14 * 864e5 }
  }
  const anahtar = String(g.anahtar || '')
  if (!anahtar.startsWith('demo-')) return { ok: false, hata: 'oturum' }
  const db = demoOku()
  if (islem === 'hepsi') {
    const v: Record<string, unknown[]> = {}
    for (const s of Object.keys(SEMA)) v[s] = db[s] || []
    return { ok: true, veri: v }
  }
  if (islem === 'yaz') {
    for (const d of g.degisiklikler as Degisiklik[]) {
      const k = anahtarAlan(d.sekme)
      const liste = (db[d.sekme] ||= [])
      const i = liste.findIndex((r) => r[k] === d.satir[k])
      if (d.tip === 'sil') { if (i >= 0) liste.splice(i, 1); continue }
      if (i >= 0) liste[i] = { ...liste[i], ...d.satir }
      else liste.push({ ...d.satir })
    }
    localStorage.setItem(DEMO_ANAHTAR, JSON.stringify(db))
    return { ok: true }
  }
  if (islem === 'yukle') {
    // Deneme modunda dosya Drive'a gitmez; tarayıcıda kalır.
    return { ok: true, dosya_id: '' }
  }
  if (islem === 'cikis') return { ok: true }
  return { ok: false, hata: 'bilinmeyen islem' }
}
