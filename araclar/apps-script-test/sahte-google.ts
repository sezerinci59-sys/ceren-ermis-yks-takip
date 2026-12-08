// Google Apps Script servislerinin Node'daki sahte karşılıkları ve Code.gs'yi vm ile yükleyen yardımcı.
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import vm from 'node:vm'
import { resolve } from 'node:path'

const VARSAYILAN_SATIR = 1000 // gerçek Sheets: yeni sekme 1000 satır

/** '09:00' / '2026-12-07' gibi metinler 'Otomatik' biçimli hücreye yazılırsa Sheets bunları Date'e çevirir. */
function otomatikDonusum(v: unknown): unknown {
  if (typeof v !== 'string') return v
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(v) || /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`SAHTE-TARIH:${v}`)
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v)
  if (v === 'TRUE' || v === 'true') return true
  return v
}

class Aralik {
  constructor(private sh: Sayfa, private r: number, private c: number, private n: number, private m: number) {
    if (r < 1 || c < 1 || n < 1 || m < 1) throw new Error('Aralık boyutları geçersiz')
  }
  private sinir() {
    if (this.r + this.n - 1 > this.sh.maxRows || this.c + this.m - 1 > this.sh.maxCols)
      throw new Error('The coordinates or dimensions of the range are invalid.') // gerçek Sheets: tablo sınırı dışı
  }
  getValues() {
    this.sinir()
    const out: unknown[][] = []
    for (let i = 0; i < this.n; i++) {
      const s: unknown[] = []
      for (let j = 0; j < this.m; j++) s.push(this.sh.hucre(this.r + i, this.c + j).deger)
      out.push(s)
    }
    return out
  }
  setValues(v: unknown[][]) {
    this.sinir()
    if (v.length !== this.n || v.some((s) => s.length !== this.m)) throw new Error('Verilerin boyutu aralıkla uyuşmuyor')
    for (let i = 0; i < this.n; i++)
      for (let j = 0; j < this.m; j++) {
        const h = this.sh.hucre(this.r + i, this.c + j)
        const x = v[i][j]
        h.deger = h.bicim === '@' ? (x === '' || x === null ? '' : String(x)) : otomatikDonusum(x)
      }
    return this
  }
  clearContent() {
    this.sinir()
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) this.sh.hucre(this.r + i, this.c + j).deger = ''
    return this
  }
  setNumberFormat(f: string) {
    this.sinir()
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) this.sh.hucre(this.r + i, this.c + j).bicim = f
    return this
  }
  setFontWeight(_: string) { return this }
}

class Sayfa {
  maxRows = VARSAYILAN_SATIR
  maxCols = 26
  donduruldu = 0
  hucreler = new Map<string, { deger: unknown; bicim: string }>()
  constructor(public ad: string) {}
  hucre(r: number, c: number) {
    const k = r + ',' + c
    let h = this.hucreler.get(k)
    if (!h) { h = { deger: '', bicim: 'Genel' }; this.hucreler.set(k, h) }
    return h
  }
  getRange(r: number, c: number, n = 1, m = 1) { return new Aralik(this, r, c, n, m) }
  getLastRow() {
    let son = 0
    for (const [k, h] of this.hucreler) if (h.deger !== '' && h.deger !== null) son = Math.max(son, Number(k.split(',')[0]))
    return son
  }
  getMaxRows() { return this.maxRows }
  getMaxColumns() { return this.maxCols }
  insertRowsAfter(_pos: number, adet: number) { this.maxRows += adet; return this }
  setFrozenRows(n: number) { this.donduruldu = n }
}

class Tablo {
  sayfalar: Sayfa[] = []
  constructor(public id: string, ad: string) { this.ad = ad; this.sayfalar.push(new Sayfa('Sayfa1')) }
  ad: string
  getId() { return this.id }
  getUrl() { return 'https://docs.google.com/spreadsheets/d/' + this.id }
  getSheetByName(ad: string) { return this.sayfalar.find((s) => s.ad === ad) || null }
  insertSheet(ad: string) {
    if (this.getSheetByName(ad)) throw new Error('Aynı adda sekme var: ' + ad)
    const s = new Sayfa(ad); this.sayfalar.push(s); return s
  }
  deleteSheet(s: Sayfa) {
    if (this.sayfalar.length <= 1) throw new Error('Tabloda en az bir sekme olmalı')
    this.sayfalar = this.sayfalar.filter((x) => x !== s)
  }
  getSheets() { return this.sayfalar.slice() }
}

class Klasor {
  alt: Klasor[] = []
  dosyalar: Dosya[] = []
  constructor(public id: string, public ad: string) {}
  getId() { return this.id }
  createFolder(ad: string) { const k = new Klasor(randomUUID(), ad); this.alt.push(k); return k }
  getFoldersByName(ad: string) {
    const l = this.alt.filter((k) => k.ad === ad); let i = 0
    return { hasNext: () => i < l.length, next: () => l[i++] }
  }
  createFile(blob: Blob_) {
    const d = new Dosya(randomUUID(), blob); d.ebeveyn = this; this.dosyalar.push(d); return d
  }
}
class Dosya {
  ebeveyn: Klasor | null = null
  paylasim: { access: string; permission: string } | null = null
  constructor(public id: string, public blob?: Blob_) {}
  getId() { return this.id }
  moveTo(k: Klasor) { this.ebeveyn = k; return this }
  setSharing(a: string, p: string) { this.paylasim = { access: a, permission: p }; return this }
}
type Blob_ = { bayt: ArrayLike<number>; mime: string; ad: string }

export function sahteOrtamKur() {
  const tablolar = new Map<string, Tablo>()
  const klasorler = new Map<string, Klasor>()
  const dosyalar = new Map<string, Dosya>()
  const ozellikler = new Map<string, string>()
  const onbellek = new Map<string, string>()
  const kayit: string[] = []
  let kilitSayisi = 0
  let kilitAcik = false

  const proje = {
    getProperty: (k: string) => (ozellikler.has(k) ? ozellikler.get(k)! : null),
    setProperty: (k: string, v: string) => { ozellikler.set(k, String(v)); return proje },
    deleteProperty: (k: string) => { ozellikler.delete(k); return proje },
    getProperties: () => Object.fromEntries(ozellikler),
  }
  const yeniDosya = (id: string) => { const d = dosyalar.get(id) || new Dosya(id); dosyalar.set(id, d); return d }

  const g: Record<string, unknown> = {
    SpreadsheetApp: {
      create: (ad: string) => { const t = new Tablo(randomUUID(), ad); tablolar.set(t.id, t); return t },
      openById: (id: string) => { const t = tablolar.get(id); if (!t) throw new Error('Tablo bulunamadı: ' + id); return t },
    },
    DriveApp: {
      createFolder: (ad: string) => { const k = new Klasor(randomUUID(), ad); klasorler.set(k.id, k); return k },
      getFolderById: (id: string) => {
        const k = klasorler.get(id) || [...klasorler.values()].flatMap(function t(x: Klasor): Klasor[] { return [x, ...x.alt.flatMap(t)] }).find((x) => x.id === id)
        if (!k) throw new Error('Klasör bulunamadı: ' + id); return k
      },
      getFileById: (id: string) => yeniDosya(id),
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', ANYONE: 'ANYONE', PRIVATE: 'PRIVATE' },
      Permission: { VIEW: 'VIEW', EDIT: 'EDIT' },
    },
    PropertiesService: { getScriptProperties: () => proje },
    CacheService: { getScriptCache: () => ({ get: (k: string) => onbellek.get(k) ?? null, put: (k: string, v: string) => { onbellek.set(k, String(v)) } }) },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => { if (kilitAcik) throw new Error('Kilit alınamadı'); kilitAcik = true; kilitSayisi++ },
        releaseLock: () => { kilitAcik = false },
      }),
    },
    Utilities: {
      getUuid: () => randomUUID(),
      base64Decode: (s: string) => Int8Array.from(Buffer.from(s, 'base64')), // gerçekte işaretli bayt dizisi
      newBlob: (bayt: ArrayLike<number>, mime: string, ad: string): Blob_ => ({ bayt, mime, ad }),
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput: (s: string) => ({ s, mime: '', setMimeType(m: string) { this.mime = m; return this }, getContent() { return this.s } }),
    },
    Logger: { log: (m: string) => { kayit.push(String(m)) } },
  }
  // dosya yaratılırken Drive haritasına da kaydet
  const orijinalKlasor = (g.DriveApp as any)
  const Kapsa = Klasor.prototype.createFile
  Klasor.prototype.createFile = function (this: Klasor, b: Blob_) { const d = Kapsa.call(this, b); dosyalar.set(d.id, d); return d }
  void orijinalKlasor

  const ctx = vm.createContext({ ...g, Date, JSON, Object, String, Number, Error, Math })
  const kod = readFileSync(resolve(__dirname, '../../apps-script/Code.gs'), 'utf8')
  vm.runInContext(kod, ctx, { filename: 'Code.gs' })

  const c = ctx as any
  const post = (govde: unknown) => JSON.parse(c.doPost({ postData: { contents: JSON.stringify(govde) } }).getContent())
  return {
    ctx: c, post, ozellikler, onbellek, kayit, tablolar, klasorler, dosyalar,
    kilitSayisi: () => kilitSayisi,
    tablo: () => tablolar.get(ozellikler.get('SHEET_ID')!)!,
    giris: (pin: string) => post({ islem: 'giris', pin }),
    /** kurulum yapar; koç PIN'ini '222222' belirler, bağlantı koduyla öğrenci oturumu açar */
    hazir() {
      c.kurulum()
      const k = post({ islem: 'kocPinBelirle', pin: '222222' })
      const b = post({ islem: 'ogrenciBaglantisi', anahtar: k.anahtar })
      const o = post({ islem: 'baglan', baglanti: b.baglanti })
      return { ogrenci: o.anahtar as string, koc: k.anahtar as string }
    },
  }
}
export type Ortam = ReturnType<typeof sahteOrtamKur>
