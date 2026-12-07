# 2027 YKS konu listesi tamlık kontrolü

Tarih: 7 Aralık 2026. Kontrol edilen dosya: `src/veri/konular.json` (272 konu). Dosya değiştirilmedi. Makinece işlenebilir öneriler: `docs/konu-onerileri.json` (14 öğe).

## Kısa sonuç

Liste, EA öğrencisinin ihtiyaç duyduğu ana başlıkların tamamını kapsıyor. Yapısal olarak eksik bir ders ya da ünite yok: dersmetre'nin TYT ve AYT tablolarındaki bütün satırların karşılığı listede var. Bulduğum farklar küçük ve çoğu tek kaynağa dayanıyor.

| Tür | Sayı | Not |
|---|---|---|
| Eksik konu (ekle) | 6 | Hepsi "emin değilim" (tek kaynak ya da kaynaklar çelişiyor) |
| Fazla / şüpheli konu (sil) | 1 | TYT Tarih "Çağdaş Türk ve Dünya Tarihi" |
| Birleşik, ayrılması önerilen | 7 | 3'ü iki kaynakla destekli (Problemler, TYT Fizik elektrik, AYT Kimya denge) |
| Yanlış derste olan konu | 0 | Bulunmadı |

"Eminim" diyebildiğim öneri üç tane (hepsi ayırma). Ekleme önerilerinin hiçbiri iki bağımsız kaynakla doğrulanamadı; bu yüzden hepsini isteğe bağlı say.

## 2027 kapsam ve müfredat durumu (kesin bilgi)

- 2027-YKS 19-20 Haziran 2027'de yapılacak. TYT 19 Haziran Cumartesi; AYT ve YDT 20 Haziran Pazar. Başvuru 4 Şubat - 2 Mart, sonuç 21 Temmuz. Kaynak: ÖSYM duyurusu https://www.osym.gov.tr/yks-19-20-haziran-2027de-yapilacak (AA haberi: https://www.aa.com.tr/tr/gundem/yks-19-20-haziran-2027de-yapilacak/4103332). ÖSYM Başkanı açıklamasında sınavın uygulanmasının "ilgili kılavuz ve duyurularla" bildirileceği yazıyor.
- 2027-YKS kılavuzu bu tarihte (7 Aralık 2026) yayımlanmamış; ÖSYM ana sayfasında ve aramalarda yalnızca 2026 belgeleri ve 2027 takvimi var. Resmî konu listesi ya da kapsam değişikliği duyurusu bulamadım.
- Maarif Modeli: MEB'in program sitesi modeli tanıtıyor (https://tymm.meb.gov.tr/). 2027 adaylarına etkisi hakkında resmî bir MEB/ÖSYM metni bulamadım. İkincil kaynaklar (Unikazan, YKS Koçum, arama özetleri) aynı şeyi söylüyor: 2027 adayları lisede Maarif'ten önce başladığı için mevcut program geçerli, sınav yapısı değişmiyor, Maarif'e göre soru modeli en erken 2028'de bekleniyor. Bu bilgi resmî değil, "büyük olasılıkla" düzeyinde. Kaynaklar: https://unikazan.com/blog/yks-2027de-neler-degiscek-meb-son-aciklamalar-guncel-rehber/ , https://unikazan.com/blog/tyt-ayt-soru-dagilimi-2027/ , https://ykskocum.com/?p=5536
- ÖSYM hangi konudan kaç soru geleceğini yayımlamıyor; konu listeleri MEB programına ve geçmiş kitapçıkların sınıflandırmasına dayanıyor.
- Doğrudan kanıt: ÖSYM 2026-AYT Türk Dili ve Edebiyatı-Sosyal Bilimler-1 kitapçığını okudum (https://dokuman.osym.gov.tr/pdfdokuman/2026/YKS/TSK/yks_ayt_2026_kitapcik_kt12.pdf). Testte sırasıyla Edebiyat 1-24, Tarih-1 25-34, Coğrafya-1 35-40. Tarih-1 soruları İlk Çağ İran, Hz. Muhammed (hac), Anadolu Selçuklu, Osmanlı Beyliği, 18. yüzyıl, Mustafa Kemal-Fuat Bulca, Sivas Kongresi dönemi, 1922 ve Cumhuriyet'in ilanını kapsıyor. Yani Millî Mücadele ve Atatürkçülük üniteleri Tarih-1'de; listedeki Tarih-1 kapsamı (19 ünite) doğru. Bazı sitelerin "Tarih-1 = yalnız 9-11. sınıf, Millî Mücadele Tarih-2'de" iddiası (Unikazan AYT Tarih sayfası) 2026 kitapçığıyla çelişiyor; ona uyulmamalı.
- MEB program PDF'lerine (mufredat.meb.gov.tr) bu turda erişemedim (ana sayfa içeriksiz döndü). Bu yüzden MEB ünite listesiyle birebir karşılaştırma yapılamadı; karşılaştırma dersmetre, Unikazan ve YKS Koçum konu listeleriyle yapıldı. Üçü de büyük ölçüde aynı upstream veriye (kitapçık sınıflandırması) dayanıyor olabilir.

## Ders ders bulgular

Kaynak kısaltmaları: DM-TYT https://dersmetre.com/soru-dagilimlari/tyt , DM-SAY https://dersmetre.com/soru-dagilimlari/ayt-sayisal , DM-EA https://dersmetre.com/soru-dagilimlari/ayt-esit-agirlik-sozel , UK = Unikazan (`https://unikazan.com/blog/<ad>/`), YKS Koçum https://ykskocum.com/tyt-matematik-konulari-ve-soru-dagilimi/

### TYT Türkçe
Dil bilgisi alt başlıkları büyük ölçüde tam: Ses Bilgisi, Sözcükte Yapı, Sözcük Türleri, Fiiller ve Fiilimsiler, Cümlenin Ögeleri, Cümle Türleri, Yazım, Noktalama, Anlatım Bozuklukları var (DM-TYT ile birebir).

| Öneri | Ad | Nereye | Kaynak | Güven |
|---|---|---|---|---|
| Eksik | Sözcük Grupları (Tamlamalar) | "Fiiller ve Fiilimsiler"den sonra | https://unikazan.com/blog/tyt-turkce-konulari-2027/ | emin değilim (tek kaynak) |
| Birleşik | Paragraf (25,6 soru) | Alt başlıklara ayır (ana düşünce, yardımcı düşünce/yapı, anlatım teknikleri/düşünceyi geliştirme) | aynı UK sayfası | isteğe bağlı |

Not: UK "Söz Öbekleri" ve "Sözcükler Arası Anlam İlişkileri"ni ayrı yazıyor; listede bunlar "Sözcükte Anlam" içinde sayılabilir, ayrı ekleme önermiyorum. "Anlatım Bozuklukları" 2018'den beri 0 soru; silmek gerekmez, MEB kapsamında.

### TYT Matematik
Tam. Logaritma/Trigonometri/Limit zaten TYT dışı; TYT'de DM-TYT'deki 19 satırın hepsi var (Mantık dahil). 2. dereceden denklemler "Denklem Çözme" altında (UK: "1. ve 2. dereceden").

| Öneri | Ad | Kaynak | Güven |
|---|---|---|---|
| Birleşik, ayır | Problemler (11,6 soru) -> Sayı ve Kesir; Yaş; Hareket; İşçi-Havuz; Yüzde-Kâr-Zarar-Faiz; Karışım; Grafik/Tablo ve Rutin Olmayan | https://ykskocum.com/tyt-matematik-konulari-ve-soru-dagilimi/ , https://unikazan.com/blog/tyt-matematik-2027-konulari/ | iki kaynak, eminim |

### TYT Geometri
Tam. Çember ve Daire (0,0), Analitik Geometri (0,4), Katı Cisimler var; "Çokgenler ve Dörtgenler (Yamuk dahil)" DM-TYT'deki Yamuk/Çokgenler/Dörtgenler/Açı-Kenar satırlarını kapsıyor.
- Birleşik: "Açılar ve Üçgenler" -> "Açılar", "Üçgenler" (UK ve YKS Koçum ayrı yazıyor, DM birleşik). İsteğe bağlı, emin değilim.

### TYT Fizik
- Birleşik, ayır: "Elektrostatik, Elektrik Akımı ve Manyetizma" -> "Elektrostatik" ve "Elektrik Akımı ve Manyetizma". DM-TYT Elektrostatik ile "Elektrik ve Manyetizma"yı ayrı veriyor; UK Elektrostatik / Elektrik Akımı ve Devreler / Manyetizma yazıyor (https://unikazan.com/blog/tyt-fizik-konulari-2027/). İki kaynak, eminim.
- Diğer başlıklar (Madde, Hareket ve Kuvvet, İş-Güç-Enerji, Isı, Basınç, Kaldırma, Dalgalar, Optik, Fizik Bilimine Giriş) iki kaynakla uyumlu.

### TYT Kimya
Tam. DM-TYT 9 satırı ile liste birebir; UK Atom ve Periyodik Sistem'i ayrı yazıyor ama ayırmaya gerek yok (1,1 soru).

### TYT Biyoloji
Tam (7 başlık = DM-TYT 7 satır; Madde Geçişleri "Hücre ve Organeller" içinde, 2026'da 1 soru geldi, UK ayrı yazıyor: https://unikazan.com/blog/tyt-biyoloji-konulari-2027/). Eksik yok.

### TYT Tarih
| Öneri | Ad | Nereye | Kaynak | Güven |
|---|---|---|---|---|
| Eksik | Uluslararası İlişkilerde Denge Stratejisi (1774-1914) | "Değişen Dünya Dengeleri Karşısında Osmanlı (1600-1774)"den sonra | https://unikazan.com/blog/tyt-tarih-konulari-2027/ | emin değilim; DM-TYT'de satır yok |
| Fazla/şüpheli | Çağdaş Türk ve Dünya Tarihi | sil ya da kapalı yap | DM-TYT tablosunda yok | emin değilim; AYT Tarih-1'de zaten var |

### TYT Coğrafya
Tam (11 başlık = DM-TYT 11 satır). "Atmosfer, İklim ve Bitki Örtüsü" başlığı UK'nın "Su, toprak ve bitki" kapsamını tam yansıtmıyor olabilir; adı değiştirmeyi öneriyorum ama ad konusunda emin değilim (yalnızca not).

### TYT Felsefe
Tam. 8 başlık ve sıra MEB 10. sınıf sırasıyla uyumlu, DM-TYT ile aynı.

### TYT Din Kültürü
| Öneri | Ad | Kaynak | Güven |
|---|---|---|---|
| Eksik | Ahlak ve Değerler (UK ayrıca "Vahiy ve Akıl" yazıyor) | https://unikazan.com/blog/tyt-din-kulturu-konulari-2027/ | emin değilim; DM-TYT'de bu başlıklar yok, iki kaynak farklı sınıflandırma kullanıyor |

### AYT Matematik
Tam: Polinomlar, 2. Dereceden Denklemler, Parabol, Permütasyon-Kombinasyon-Olasılık-Binom, Trigonometri, Logaritma, Diziler, Limit, Türev, İntegral hepsi var (DM-SAY ile birebir). Not: 2020 ve 2023'te limit-türev-integral sınav kapsamından çıkarılmıştı (Unikazan); 2027 için böyle bir duyuru yok.
- Eksik (çok şüpheli): Karmaşık Sayılar. UK ve YKS Koçum listeliyor (https://unikazan.com/blog/ayt-matematik-konulari-2027/ , https://ykskocum.com/ayt-matematik-konulari/) ama UK tablosunda yalnızca 2018 (1) ve 2020 (2) soru var, 2021-2026 hiç yok; DM-SAY'da satır yok. Eklemeyi önermiyorum, eklenirse kapalı. Emin değilim.
- Birleşik: "Permütasyon, Kombinasyon, Olasılık ve Binom" UK'da üç satır. İsteğe bağlı.
- Trigonometri tek satırda (4,8 soru); ayırma önermiyorum, emin değilim.

### AYT Geometri
Tam: Üçgenler, Çokgenler ve Dörtgenler, Çember ve Daire, Analitik Geometri, Çemberin Analitiği, Dönüşüm Geometrisi, Katı Cisimler (DM-SAY / DM-EA ile uyumlu; Dik Koordinat Sistemi "Analitik Geometri" içinde). UK/YKS Koçum "konikler"i listeliyor; programda olduğunu doğrulayamadım, eklenmemeli (emin değilim).

### AYT Türk Dili ve Edebiyatı
12 başlık DM-EA'daki 12 satırla birebir. Şiir bilgisi, edebî sanatlar, akımlar, tüm dönemler (Divan, Halk, Tanzimat, Servet-i Fünun/Fecr-i Ati, Millî Edebiyat, Cumhuriyet) var. UK/Bilgenç tablosu iki ek satır veriyor:

| Öneri | Ad | Nereye | Kaynak | Güven |
|---|---|---|---|---|
| Eksik | Geleneksel Türk Tiyatrosu | "Halk Edebiyatı"ndan sonra | https://unikazan.com/blog/ayt-edebiyat-konulari-2027/ | emin değilim |
| Eksik | Masal, Fabl, Destan ve Halk Hikâyesi | Geleneksel Türk Tiyatrosu'ndan sonra | aynı | emin değilim (DM bu soruları başka satırlara dağıtıyor olabilir) |
| Birleşik, ayır | Cumhuriyet Dönemi Edebiyatı -> Şiiri / Hikâye ve Roman / Tiyatro ve Diğer Türler | | aynı | ad ve bölünme emin değilim |

### AYT Tarih-1 ve Coğrafya-1 (EA'nın sorumlu olduğu bölüm)
- Tarih-1 (10 soru): 19 ünitelik liste 2026 kitapçığıyla uyumlu (yukarıya bak). DM-EA 2020-2026'da bütün 19 satırda en az bir soru gösteriyor; "Orta Çağ'da Avrupa" ve "Osmanlı Kültür ve Medeniyeti" çok seyrek. Unikazan MEB 11. sınıf üniteleri olarak "Devrimler Çağında Değişen Devlet-Toplum İlişkileri", "Sermaye ve Emek", "Gündelik Hayat"ı da sayıyor; bunlar listede ayrı yok, muhtemelen "En Uzun Yüzyıl" içinde. Eklemeyi önermiyorum, emin değilim.
- Coğrafya-1 (6 soru): 14 başlık DM-EA ile birebir. Ünite adları dört MEB ünitesinin altında yinelendiği için hangi alt başlığın Coğrafya-1'e girdiği kesin değil; 2026 kitapçığında Coğrafya-1 bölümünde Türkiye madenleri/enerji (Ekonomik Faaliyetler), bölgesel gelişmişlik (Mekânsal Sentez), biyoçeşitlilik/haritaya dayalı ekosistem ve ülkeler tablosu soruları vardı; yani 9-10. sınıfla sınırlı değil. Listenin tamamını tutmak doğru.
- Tarih-2 ve Coğrafya-2 (kapalı) aynı listeyi taşıyor; Tarih-2/Coğrafya-2 ayrımı doğrulanamadı.

### Felsefe ve Din (AYT, kapalı)
Felsefe Grubu 21 başlık = DM-EA 21 satır; AYT Din 7 başlık = DM-EA 7 satır. Eksik yok.

### AYT Fizik, Kimya, Biyoloji (kapalı)
- Kimya: "Kimyasal Tepkimelerde Denge, Asit-Baz ve Çözünürlük Dengesi" DM-SAY'da üç satır (ayır, eminim, düşük öncelik).
- Fizik 20 ve Biyoloji 17 başlık DM-SAY ile uyumlu (DM-SAY'daki "Hareket" tek satırı listede "Bir ve İki Boyutta Hareket" olarak var).

## En önemli 5 bulgu

1. Liste yapısal olarak tam; eksik ders ya da ünite yok. 2027 kılavuzu henüz yayımlanmadı, Maarif etkisi 2027'de beklenmiyor (resmî teyit yok, ikincil kaynaklar).
2. TYT Matematik "Problemler" (11,6 soru) tek satır; yedi alt türe ayrılması iki kaynakla destekli ve en yararlı değişiklik.
3. TYT Fizik'te elektrik başlığı iki kaynakta Elektrostatik ve Elektrik-Manyetizma diye ayrı; ayrılmalı.
4. 2026 AYT kitapçığı Tarih-1'in Millî Mücadele ve Cumhuriyet'in ilanını kapsadığını gösteriyor; "Tarih-1'de Millî Mücadele yok" diyen Unikazan sayfası yanlış, mevcut liste doğru.
5. Edebiyat'ta Geleneksel Türk Tiyatrosu ile Masal-Fabl-Destan-Halk Hikâyesi bir kaynakta ayrı satır, TYT Türkçe'de Sözcük Grupları (Tamlamalar) başlığı listede yok; üçü de tek kaynaklı, isteğe bağlı. Karmaşık Sayılar'ı eklemek önerilmiyor (2021-2026 hiç soru yok).

## Sınırlar

- ÖSYM 2027 kılavuzu yok; MEB program PDF'leri okunamadı (yalnızca ana sayfa). Karşılaştırma üç ticari/derleme siteyle yapıldı ve bunlar bağımsız olmayabilir.
- Edebiyat, Felsefe Grubu ve Din için sıra MEB sırasına göre doğrulanmadı.
- "emin değilim" işaretli her öneri `konu-onerileri.json` içinde `"emin": false`.
