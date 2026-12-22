// Uygulamadaki tüm veri tipleri. Google Sheets sekmeleriyle birebir.

export type Sinav = 'TYT' | 'AYT'
export type Rol = 'ogrenci' | 'koc'

export type KonuDurum = 'baslanmadi' | 'calisiliyor' | 'bitti' | 'tekrarda'

export interface Konu {
  id: string
  sinav: Sinav
  ders: string
  konu: string
  sira: number
  ortalama_soru: number | null
  durum: KonuDurum
  baslama_tarihi: string // yyyy-aa-gg, boş olabilir
  bitis_tarihi: string
  oncelik_puani: number
  koc_agirlik_carpani: number // varsayılan 1
  varsayilan_kapali: boolean
  tekrar_asamasi: number // kaçıncı tekrar aralığında (0'dan)
  sonraki_tekrar: string // yyyy-aa-gg, boşsa tekrar yok
  /** Tanışma ekranında öğrencinin kendi değerlendirmesi: -1 belirtilmedi, 0 bilmiyorum, 1 biraz, 2 iyiyim */
  seviye: number
  /** Tanışmada girilen başarı yüzdesi (0-100), boş olabilir */
  baslangic_basari: number | null
}

export type CalismaTip = 'konu' | 'soru' | 'tekrar' | 'deneme'

export interface Calisma {
  id: string
  tarih: string
  konu_id: string
  plan_id: string
  tip: CalismaTip
  sure_dk: number
  cozulen: number
  dogru: number
  yanlis: number
  bos: number
  not: string
}

export type YanlisKaynak = 'deneme' | 'test kitabı' | 'diğer'
export type YanlisSebep = 'bilgi eksiği' | 'dikkatsizlik' | 'süre' | 'yanlış okuma'

export type DosyaTip = 'foto' | 'pdf' | 'video' | 'youtube' | 'link'

/** Bir kayda eklenen dosya ya da link. Yükleme bitene kadar drive_id boştur, yerel önizleme kullanılır. */
export interface Ek {
  id: string // yerel kimlik
  tip: DosyaTip
  drive_id?: string
  url?: string
  ad?: string
  yukleniyor?: boolean
}

export interface Yanlis {
  id: string
  tarih: string
  konu_id: string
  kaynak: YanlisKaynak | ''
  kaynak_adi: string
  sebep: YanlisSebep | ''
  dosyalar: Ek[]
  not: string
  koc_yorumu: string
  cozuldu: boolean
  tekrar_asamasi: number
  sonraki_tekrar: string
}

export interface DersSonuc {
  ders: string
  dogru: number
  yanlis: number
  bos: number
}

export interface Deneme {
  id: string
  tarih: string
  tur: Sinav
  yayin: string
  dersler: DersSonuc[]
  toplam_net: number
  sure_dk: number
  yanlis_konular: string[] // konu id listesi (aynı konu birden çok kez olabilir)
  not: string
}

export type PlanTip = 'konu' | 'soru' | 'tekrar' | 'deneme' | 'analiz' | 'video' | 'serbest'
/** 'yapilamadi': öğrenci kendisi kırmızı işaretledi. 'atlandi': gün bitince sistem kapattı. */
export type PlanDurum = 'bekliyor' | 'yapildi' | 'yapilamadi' | 'kaydirildi' | 'atlandi'

export interface PlanBlok {
  id: string
  tarih: string
  baslangic_saati: string // SS:DD
  bitis_saati: string
  konu_id: string
  serbest_gorev: string
  tip: PlanTip
  hedef_soru: number
  durum: PlanDurum
  yayinlandi: boolean // koç yayınlamadan öğrenci görmez
  /** Yayınlandığı gün (yyyy-aa-gg). Kendi gününden sonra yayınlanan blok ceza almaz. */
  yayin_tarihi: string
  sira: number
}

export interface Kaynak {
  id: string
  konu_id: string
  tip: DosyaTip
  dosya_id: string
  url: string
  baslik: string
  ekleyen: Rol
  tarih: string
}

export type NotHedef = 'genel' | 'konu' | 'gun' | 'istek' // istek: görüldü işareti (lib/koctan.ts), not değil

export interface KocNotu {
  id: string
  tarih: string // ISO zaman damgası
  hedef_tip: NotHedef
  hedef: string // konu id ya da yyyy-aa-gg
  metin: string
  okundu_tarihi: string
}

export interface Hedef {
  id: string
  sinav: Sinav
  ders: string
  hedef_net: number
  bolum_net: number // hedef bölüme geçen yıl yerleşenlerin ortalama neti
}

export interface DonemHedefi {
  id: string
  tarih: string
  metin: string
  tamam: boolean
}

/** Günlük hedefte yapılmayan blok için ceza kaydı (gün bitince otomatik yazılır) */
export interface Ceza {
  id: string // z-<plan id>
  tarih: string // blok günü
  plan_id: string
  dk: number
  puan: number
  aciklama: string
}

export type IstekDurum = 'yeni' | 'okundu' | 'yapildi' | 'olmaz'

/** Öğrencinin uygulama için istek ve önerileri */
export interface Istek {
  id: string
  tarih: string // ISO zaman
  metin: string
  durum: IstekDurum
  cevap: string
  dosyalar: Ek[]
}

/** Öğrencinin uygulamayı açık tuttuğu bir oturma */
export interface GirisKaydi {
  id: string
  cihaz_id: string
  cihaz: string // iPhone, iPad, Bilgisayar...
  baslangic: string // ISO zaman
  bitis: string
  sure_dk: number
}

export interface AyarSatir {
  anahtar: string
  deger: string
}

export interface Veri {
  Konular: Konu[]
  Calismalar: Calisma[]
  Yanlislar: Yanlis[]
  Denemeler: Deneme[]
  Plan: PlanBlok[]
  Kaynaklar: Kaynak[]
  KocNotlari: KocNotu[]
  Hedefler: Hedef[]
  DonemHedefleri: DonemHedefi[]
  Cezalar: Ceza[]
  Istekler: Istek[]
  Girisler: GirisKaydi[]
  Ayarlar: AyarSatir[]
}

export type Sekme = keyof Veri
export type SatirTipi<S extends Sekme> = Veri[S][number]

export interface Degisiklik {
  tip: 'kaydet' | 'sil'
  sekme: Sekme
  satir: Record<string, unknown>
}

export const BOS_VERI: Veri = {
  Konular: [], Calismalar: [], Yanlislar: [], Denemeler: [], Plan: [],
  Kaynaklar: [], KocNotlari: [], Hedefler: [], DonemHedefleri: [], Cezalar: [], Istekler: [], Girisler: [], Ayarlar: [],
}
