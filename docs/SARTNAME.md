# GÖREV: YKS hazırlık takip uygulaması (öğrenci + koç paneli)

Benim için sıfırdan bir web uygulaması kuracaksın, GitHub'a yükleyeceksin ve GitHub Pages'te yayınlayacaksın. Ben kodlama uzmanı değilim: her kurulum adımını bana sade Türkçe ile, tıklama tıklama anlat. Teknik bir terim kullanman gerekirse tek cümleyle ne olduğunu açıkla.

Önce bu dokümanın tamamını oku. Sonra bana **kısa bir uygulama planı** sun (aşamalar + her aşamada ne çıkacak). Onayımı aldıktan sonra uygula. Bir şeyi "bitti" demeden önce gerçekten test et. Doğrulayamadığın her şeyi açıkça söyle.

---

## 1. Bağlam

- Kuzenim 2027 YKS'ye hazırlanıyor. Mezun, tüm haftası boş, puan türü **Eşit Ağırlık (EA)**.
- Sınav tarihleri: TYT 19 Haziran 2027, AYT 20 Haziran 2027. (Uygulamada geri sayım olacak, tarih ayarlardan değiştirilebilsin.)
- Kuzenim uygulamayı **telefondan** kullanacak: günlük çalışmasını, çözdüğü soruları, yanlışlarını ve denemelerini girecek.
- Ben (koç) gün sonunda / hafta sonunda **bilgisayardan** kendi panelime girip yanlışlarını, konu ilerlemesini, deneme gelişimini kontrol edeceğim. Programı ben ayarlayacağım ve ona not bırakacağım.

## 2. EN ÖNEMLİ KURAL: Yapay zeka yapmış gibi GÖRÜNMEYECEK

Uygulama yapay zeka ile yapılmış gibi görünürse proje başarısız sayılır. Özgün, insan elinden çıkmış gibi duran, sade bir tasarım istiyorum.

**Kesinlikle YASAK olanlar:**
- Mor/mavi/pembe gradyanlar, neon parlamalar, "glassmorphism" (buzlu cam kartlar), her yerde yumuşak gölgeli yuvarlak beyaz kartlar
- Arayüzde emoji kullanımı (✨🚀🎯📚 vb.), "sparkle" ikonları, robot/beyin ikonları
- "Yapay zeka önerisi", "akıllı asistan", "AI", sohbet balonu gibi ifadeler ve öğeler. Öneriler sadece sade cümleler olarak görünsün, örneğin "Bu hafta öne çıkan: Logaritma"
- Hazır şablon görünümü: ortada dev başlık + alt başlık + iki buton, standart shadcn/Tailwind varsayılan görünümü, varsayılan Inter fontu
- Abartılı pazarlama dili ("Hedeflerine ulaş!", "Potansiyelini keşfet!"), motivasyon sözü pop-up'ları
- Her şeyi kutuya koyma, her başlığın yanına ikon koyma, simetrik 3'lü özellik kartları

**İstediğim görsel kimlik (başlangıç yönü; daha iyisini önerirsen önce bana göster):**
- Konsept: **öğrencinin çalışma defteri / ajandası.** Hafif sıcak kâğıt rengi zemin (saf beyaz değil), mürekkep tonlarında yazı (koyu lacivert-siyah), tek bir vurgu rengi (örneğin kırmızı kalem kırmızısı ya da fosforlu kalem sarısı; sadece önemli yerlerde).
- Konu bittiğinde konunun üzerine **"BİTTİ" damgası** basılsın: hafif eğik, mürekkep dokulu, damga basma animasyonuyla. Uygulamanın imza anı bu olacak.
- Yanlış yapılan konular fosforlu kalemle çizilmiş gibi işaretlensin.
- İnce kareli/çizgili defter dokusu; çok hafif ve dikkat dağıtmayacak şekilde, her yerde değil.
- Tipografi: başlıklarda karakterli bir serif, gövdede okunaklı bir sans, sayılar/netler için eşit genişlikli rakamlar (tabular numbers). **Türkçe karakterleri (ğ ş ı İ ç ö ü) düzgün gösterdiğini kontrol et.** Önerdiğin font çiftini gerekçesiyle söyle.
- İkonlar az ve ince çizgili olsun (örn. Lucide veya Phosphor "light"). Gerekmeyen yere ikon koyma.
- Boşluk, hizalama ve tipografi hiyerarşisi ile düzen kur. Kutu kullanmak yerine çizgi ve boşluk kullan.

Tasarıma başlamadan önce bana **2 farklı görsel yön** için birer ekran görüntüsü (aynı "Bugün" ekranı) hazırla, ben seçeyim.

## 3. Akıcılık ve animasyon (çok önemli)

Arayüz kesinlikle akıcı olacak. Dokunma, basma, geçiş, liste ve açılır panellerin hepsi yağ gibi çalışacak.

- Animasyonlarda **yay (spring) tabanlı hareket** kullan. Lineer ve uzun süreli geçiş olmasın. Çoğu etkileşim 150–300 ms.
- Basılan her öğe hafifçe küçülsün (scale ~0.97) ve bırakınca yaylanarak geri gelsin.
- Alttan açılan paneller (bottom sheet) parmakla aşağı çekilerek kapanabilsin (örnek: **Vaul** kütüphanesinin hissi).
- Bildirimler/onaylar sade küçük bir şerit olsun (örnek: **Sonner** hissi), yığılabilsin.
- Sayfa geçişlerinde ortak öğeler yerinden kayarak geçsin (shared layout / layout animation).
- Kaydırmada 60 fps korunacak. Sadece `transform` ve `opacity` animasyonu kullan, layout zıplaması olmasın.
- Telefonda titreşim geri bildirimi (destekleyen cihazlarda `navigator.vibrate`, çok kısa) olsun: konu bitirme, yanlış kaydetme.
- `prefers-reduced-motion` açıksa animasyonlar sadeleşsin.
- Referans: Emil Kowalski'nin arayüz animasyonu yaklaşımı, Linear ve Things 3 uygulamalarının hissi, Motion (motion.dev) kütüphanesi örnekleri. Chrome'da açık bir sekme kullanabilirsin. Bu sitelerden **hareket hissini** incele ama tasarımı kopyalama.
- Her veri işleminde **iyimser güncelleme (optimistic UI)** yap: kullanıcı dokunduğu an ekran güncellensin, sunucu kaydı arka planda yapılsın. Hata olursa sessizce tekrar dene, olmazsa küçük bir uyarı göster. Kullanıcı asla dönen yükleme çarkı beklememeli.

## 4. Teknik mimari (kararı verildi; değiştirmek istersen önce sor)

Amaç: **tamamen ücretsiz**, benim Google Drive'ımı (5 TB alan) kullanan, kuzenimin telefonuna hiçbir gizli anahtar koymayan bir yapı.

```
[Telefon / Bilgisayar]
  GitHub Pages'teki uygulama (React + Vite + TypeScript, PWA)
        │  fetch (PIN ile doğrulanmış istek)
        ▼
[Google Apps Script Web App]  ← benim Google hesabımda çalışan küçük sunucu
        │
        ├── Google Sheets  → tüm yapılandırılmış veri (konular, plan, yanlışlar, denemeler...)
        └── Google Drive   → foto, PDF, video dosyaları (ayrı klasörlerde)
```

- **Frontend:** React + Vite + TypeScript. Animasyon için Motion. Grafikler için hafif bir kütüphane (Recharts veya visx), grafikleri de defter stiline uydur. Yönlendirme için hash router (GitHub Pages ile sorunsuz çalışır).
- **PWA:** Ana ekrana eklenebilsin, kendi ikonu ve açılış rengi olsun. Service worker ile uygulama kabuğu çevrimdışı da açılsın.
- **Çevrimdışı çalışma:** Veriler telefonda IndexedDB'de önbelleklensin. İnternet yokken girilen kayıtlar kuyruğa alınsın, bağlantı gelince otomatik gönderilsin. Ekranda küçük bir "senkron bekliyor" işareti olsun.
- **Backend:** Google Apps Script web uygulaması (`doGet` / `doPost`). Kodunu repoda `/apps-script` klasöründe tut. Bana kurulumu adım adım anlat: script.google.com'da proje açma, kodu yapıştırma, "Web uygulaması olarak dağıt", URL'yi alma.
  - CORS sorunu yaşamamak için POST isteklerini `Content-Type: text/plain;charset=utf-8` ile gönder. Gövdeyi JSON string olarak at, Apps Script'te `JSON.parse(e.postData.contents)` ile oku.
  - Apps Script yavaş olabilir (1–2 sn). Bu yüzden iyimser arayüz + yerel önbellek **zorunlu**. Açılışta önbellekten göster, arka planda tazele.
  - Okumaları toplu yap (tek istekte bir ekranın tüm verisi). Sheets'te `getValues`/`setValues` ile toplu yaz.
- **Giriş / güvenlik:** İki rol var: **Öğrenci** ve **Koç**. Her birinin ayrı PIN'i olsun. PIN'ler sadece Apps Script'in Script Properties alanında saklansın, repoda veya frontend kodunda **asla** olmasın. Giriş yapınca kısa ömürlü bir oturum anahtarı dönsün ve telefonda saklansın. Repo herkese açık olacağı için koda hiçbir gizli bilgi girmesin.
- **Dosyalar (Drive):**
  - Drive'da `YKS-Takip/` ana klasörü ve altında `yanlislar/`, `kaynaklar/`, `denemeler/` klasörleri olsun. Kurulum fonksiyonu bunları kendisi oluştursun.
  - Fotoğraflar telefonda yüklenmeden önce küçültülsün (uzun kenar ~1600 px, JPEG/WebP ~%80). Yükleme anında önizleme gelsin, yükleme arka planda sürsün.
  - PDF yüklenebilsin (sınır ~20 MB).
  - Video: Apps Script istek sınırı yüzünden uygulama içinden yaklaşık **25 MB'a kadar** video yüklensin. Daha büyük videolar için kullanıcı Drive veya YouTube linki yapıştırsın. Bu sınırı arayüzde nazikçe açıkla.
  - Görselleri göstermek için Drive küçük resim adresini kullan (`https://drive.google.com/thumbnail?id=...&sz=w1200`). Bunun için dosyalar "bağlantıya sahip olan görüntüleyebilir" yapılmalı. Bu tercihi bana açıkça söyle; daha gizli bir yöntem önerirsen hız farkını da belirt.
  - **YouTube linkleri** yapıştırılınca uygulama içinde oynatılsın (`youtube-nocookie.com` embed). Diğer linkler başlık + site adı ile sade bir satır olarak görünsün.
- **Dağıtım:** GitHub Actions ile her push'ta otomatik build ve GitHub Pages'e yayın. Apps Script URL'si bir ortam değişkeni / ayar dosyasından gelsin (gizli değil, PIN zaten korur).

## 5. Veri modeli (Google Sheets sekmeleri)

Başlangıç önerisi aşağıda. İyileştirebilirsin ama değişiklikleri bana listele.

| Sekme | Alanlar |
|---|---|
| `Konular` | id, sinav (TYT/AYT), ders, konu, sira, ortalama_soru (son yıllarda bu konudan gelen ortalama soru), durum (başlanmadı / çalışılıyor / bitti / tekrarda), baslama_tarihi, bitis_tarihi, oncelik_puani, koc_agirlik_carpani |
| `Calismalar` | id, tarih, konu_id, tip (konu / soru / tekrar / deneme), sure_dk, cozulen, dogru, yanlis, bos, not |
| `Yanlislar` | id, tarih, konu_id, kaynak (deneme / test kitabı / diğer), kaynak_adi, sebep (bilgi eksiği / dikkatsizlik / süre / soruyu yanlış okuma), dosya_id, dosya_tipi, not, koc_yorumu, cozuldu (evet/hayır), sonraki_tekrar |
| `Denemeler` | id, tarih, tur (TYT / AYT), yayin, her ders için doğru-yanlış-boş, hesaplanan netler, toplam_net, sure_dk, not |
| `Plan` | id, tarih, baslangic_saati, bitis_saati, konu_id veya serbest_gorev, tip, hedef_soru, durum (bekliyor / yapıldı / kaydırıldı / atlandı) |
| `Kaynaklar` | id, konu_id, tip (foto / pdf / video / youtube / link), dosya_id veya url, baslik, ekleyen (öğrenci/koç), tarih |
| `KocNotlari` | id, tarih, hedef (genel / konu_id / plan günü), metin, okundu_tarihi |
| `Hedefler` | ders, hedef_net (TYT ve AYT ayrı), hedef_bolum, hedef_bolum_gecen_yil_netleri |
| `Ayarlar` | sınav tarihleri, puan türü, günlük çalışma saatleri, tekrar aralıkları, öncelik formülü ağırlıkları |

**Konu listesi:** 2027 YKS için güncel ve **eksiksiz TYT konuları** (Türkçe, Matematik, Geometri, Fizik, Kimya, Biyoloji, Tarih, Coğrafya, Felsefe, Din Kültürü) ve **EA için AYT konuları** (Matematik, Türk Dili ve Edebiyatı, Tarih-1, Coğrafya-1) hazırla. Diğer AYT testleri (Fen, Sosyal-2) ayarlardan açılabilsin. Konu sıralaması MEB/ÖSYM müfredat sırasına uysun. İnternetten en az iki güvenilir kaynakla karşılaştırarak doğrula ve hangi kaynakları kullandığını yaz. `ortalama_soru` için de son 3–5 yılın verisine bak. Bulamadığın konuları boş bırak ve bana listele, **uydurma**.

Net hesabı: net = doğru − yanlış / 4.

## 6. Öğrenci tarafı (telefon, alt sekme menüsü)

**6.1 Bugün** (açılış ekranı)
- Üstte sınava kalan gün sayısı (sade, büyük, serif rakamlarla).
- Günün planı: saat blokları halinde. Her bloğa dokununca alttan panel açılsın: "Başla" (odak sayacını başlatır), "Yaptım" (çözdüğü soru / doğru / yanlış sayısını hızlı girer), "Kaydır" (yarına at).
- Günün tekrar listesi (tekrar zamanı gelen konular ve yanlışlar).
- Koçtan okunmamış not varsa sayfanın üstünde **el yazısı not kâğıdı** gibi bir şerit olarak görünsün, dokununca okundu olsun.

**6.2 Konular**
- Ders ders gruplu liste. Üstte TYT / AYT geçişi.
- Her konunun yanında ince bir ilerleme çizgisi ve durum. Bitirdiğinde uzun basınca veya kaydırınca **"BİTTİ" damgası** animasyonu çıksın.
- Konuya girince: o konudaki çalışma geçmişi, doğru-yanlış oranı, yanlış soru galerisi, kaynaklar (PDF, video, YouTube), koç notları.

**6.3 Yanlış ekle** (ortada belirgin bir buton; en sık kullanılan işlem bu olduğu için en hızlı akış bu olmalı)
- Hızlı mod: konu seç → doğru/yanlış/boş sayısını gir → kaydet. Toplam 3 dokunuş.
- Detaylı mod: kamera ile fotoğraf çek veya galeriden seç (birden fazla), ya da PDF/video/link ekle → konu seç (son kullanılan konular üstte) → sebep seç (bilgi eksiği / dikkatsizlik / süre / yanlış okuma) → isteğe bağlı not → kaydet.
- Yükleme arka planda sürsün, kullanıcı hemen başka işe geçebilsin.

**6.4 Denemeler**
- Deneme ekle: tür (TYT/AYT), yayın adı, her ders için D/Y/B. Net otomatik hesaplansın.
- İsteğe bağlı: yanlış soruların hangi konulardan olduğunu işaretleme (bu bilgi konu öncelik puanını besler).
- Gelişim grafiği: toplam net ve ders ders net trendi. Hedef netler kesik çizgi olarak görünsün.

**6.5 Odak sayacı**
- Varsayılan 50 dk çalışma + 10 dk mola (ayarlanabilir). Sade, büyük, dikkat dağıtmayan bir ekran.
- Bitince süre otomatik olarak o plan bloğuna ve konuya kaydedilsin.
- Ekran kilitlenince veya uygulama arka plana geçince süre doğru hesaplanmaya devam etsin (başlangıç zaman damgasına göre hesapla, sayaç döngüsüne güvenme).

## 7. Koç paneli (bilgisayar öncelikli, ayrı PIN ile giriş)

**7.1 Haftalık özet** (açılış ekranı)
- Bu hafta: toplam çalışma süresi, çözülen soru, doğruluk oranı, planın yüzde kaçı yapıldı. Geçen haftayla küçük bir karşılaştırma oku.
- Bu hafta en çok yanlış yapılan 5 konu.
- Yanlış sebeplerinin dağılımı (bilgi eksiği mi dikkatsizlik mi).
- Gün gün çalışma şeridi (GitHub katkı grafiği gibi ama defter stiline uygun).

**7.2 Yanlışlar galerisi**
- Tüm yanlış fotoğrafları ızgara halinde. Ders, konu, sebep, tarih ve "çözüldü/çözülmedi" filtreleri.
- Fotoğrafa tıklayınca büyük görünüm ve klavye ile ileri/geri gezinme (← →). Koç yorumu yazma ve "çözüldü" işaretleme.

**7.3 Konu haritası**
- Tüm konular ders ders ızgara/ısı haritası şeklinde. Renk tonu öncelik puanını göstersin (çizgi kalınlığı ve doku da kullanılabilir; renk körlüğünü düşün).
- TYT ilerlemesi ve AYT ilerlemesi ayrı yüzde göstergeleri.
- Her konu için koç ağırlık çarpanını elle değiştirebilme ("bu konuya daha çok ağırlık ver").

**7.4 Öncelik (puan dengesi) ayarı**
- Öncelik puanı formülü için başlangıç önerisi (koç ayarlardan değiştirebilsin):
  `öncelik = ortalama_soru × (1 − doğruluk_oranı) × tazelik_çarpanı × koç_ağırlık_çarpanı`
  - doğruluk_oranı: son 30 günde o konudaki doğru / (doğru + yanlış). Hiç veri yoksa orta bir değer kullan.
  - tazelik_çarpanı: konu ne kadar uzun süredir çalışılmadıysa o kadar artsın (üst sınırlı).
  - Denemelerde işaretlenen yanlış konular bu puanı ayrıca yükseltsin.
- Ağırlıklar kaydırıcılarla değiştirilebilsin ve değişikliğin konu sıralamasına etkisi anında önizlensin.

**7.5 Plan düzenleyici**
- **Günlük / haftalık / aylık** görünüm.
- "Haftayı oluştur" butonu: ayarlardaki günlük çalışma saatlerine, öncelik puanlarına ve TYT-AYT dengesine göre taslak bir hafta oluştursun. Kurallar:
  - Her gün en az bir matematik bloğu ve bir paragraf bloğu olsun (EA için).
  - Zor dersler sabah bloklarına gelsin.
  - Tekrar zamanı gelen konular otomatik eklensin.
  - Haftada 1 TYT + 1 AYT deneme ve deneme sonrası analiz bloğu olsun (ayarlanabilir).
  - Haftada yarım gün boş kalsın.
- Taslak koç tarafından sürükle-bırak ile düzenlenebilsin, sonra "Yayınla" denince öğrencinin ekranına düşsün.
- Aylık görünümde dönem hedefleri görünsün (örn. "Şubat sonu: TYT Matematik konuları bitecek").

**7.6 Denemeler ve hedef kıyası**
- TYT ve AYT net gelişim grafikleri, ders ders kırılım.
- Hedef bölüm alanı: koç hedef bölümü ve o bölümün geçen yıl yerleşen öğrencilerin ortalama netlerini elle girer (YÖK Atlas'tan bakılarak). Grafiklerde hedef çizgi olarak görünsün ve "hedefe kalan net" ders ders yazsın. YÖK Atlas'ı otomatik çekmeye çalışma, elle giriş yeterli.

**7.7 Koç notları**
- Genel not, konuya özel not veya belirli bir plan gününe not yazabilme.
- Notun okunup okunmadığını görebilme.

**7.8 Kaynak ekleme**
- Koç da bir konuya PDF, video, YouTube linki ekleyebilsin (örn. "bu konu anlatımını izle"). Öğrenci konuda ve Bugün ekranında görsün.

## 8. Tekrar hatırlatıcı (aralıklı tekrar)

- Bir konu "bitti" işaretlenince otomatik olarak **1, 7 ve 30 gün** sonra tekrar listesine düşsün (aralıklar ayarlanabilir).
- Yanlış yapılan sorular da 3 ve 10 gün sonra "bu soruyu tekrar çöz" olarak dönsün. Öğrenci "çözebildim" derse sonraki aralığa geçsin, "çözemedim" derse aralık sıfırlansın.
- Tekrarlar Bugün ekranında ve plan taslağında otomatik yer alsın.

## 9. Kalite ve test (bitti demeden önce zorunlu)

- Playwright ile **telefon ekran boyutunda** (örn. 390×844) ve masaüstünde ana akışları test et: giriş, yanlış ekleme (foto dahil), konu bitirme, deneme ekleme, koçun plan yayınlaması ve öğrencide görünmesi.
- Her ana ekranın telefon ve masaüstü ekran görüntülerini al ve bana göster.
- Lighthouse ile performans ve PWA kontrolü yap, skorları bana bildir.
- Animasyonların takılmadığını kontrol et. Düşük donanımlı telefonu simüle etmek için Chrome DevTools'ta CPU yavaşlatma (4x) ile dene.
- Çevrimdışı senaryoyu test et: internet kapalıyken yanlış ekle, internet açılınca senkronize olduğunu doğrula.
- Türkçe karakterleri, tarih biçimini (gg.aa.yyyy), Türkçe gün/ay adlarını ve büyük İ / küçük ı dönüşümlerini kontrol et.
- Son adımda tasarımı Bölüm 2'deki yasak listesine göre tek tek kontrol et ve kontrol sonucunu bana listele.

## 10. Çalışma şekli

- Önce plan, sonra uygulama. Aşamaları sırayla yap ve her aşamanın sonunda bana kısa bir rapor ver: ne bitti, neyi test ettin, neyi doğrulayamadın.
- Önerilen aşamalar:
  1. Kurulum: repo, Vite projesi, GitHub Actions, Apps Script iskeleti, Sheets ve Drive kurulumu + **benim için Türkçe adım adım kurulum rehberi** (`KURULUM.md`).
  2. İki görsel yön ekran görüntüsü → benim seçimim.
  3. Konu listesi verisi (kaynaklı ve doğrulanmış).
  4. Öğrenci tarafı.
  5. Koç paneli.
  6. Animasyon ve akıcılık cilası.
  7. Test, düzeltme, yayın.
- **Alt ajan kullanımı:** Mimari kararlar, tasarım yönü, öncelik formülü ve son kalite kontrolü sende (Opus) kalsın. Tekrarlayan ve kolay işleri alt ajanlara ver ve alt ajan açarken modeli **her zaman açıkça belirt**:
  - Sonnet: tek tek bileşenlerin yazımı, test yazımı, konu listesi araştırması.
  - Haiku: konu verisini tabloya dökme, metin/çeviri kontrolleri, basit dosya düzenlemeleri.
- Emin olmadığın bir bilgiyi uydurma, "emin değilim" de. Benim vermem gereken bir karar varsa kısa sor. Değilse makul varsayımla ilerle ve varsayımını tek satırla belirt.
- Kod yorumları ve commit mesajları Türkçe olabilir. Arayüz metinlerinin hepsi doğal, günlük Türkçe olsun (çeviri kokan cümleler olmasın).

## 11. Teslim

Sonunda bana şunları ver:
1. Yayındaki uygulamanın linki (öğrenci ve koç girişi).
2. `KURULUM.md`: Apps Script dağıtımı, PIN değiştirme, Drive klasörü, telefonda ana ekrana ekleme adımları.
3. `KULLANIM.md`: kuzenim için tek sayfalık, sade kullanım rehberi.
4. Test sonuçları, ekran görüntüleri ve Lighthouse skorları.
5. Doğrulayamadığın veya eksik kalan şeylerin açık listesi.
