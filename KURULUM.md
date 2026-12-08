# Kurulum rehberi

Bu rehber uygulamayı sıfırdan çalışır hale getirmek için. Toplam 20–30 dakika sürer. Sırayla git, bir adımı atlama.

Kısaca yapı şu: Uygulama GitHub Pages'te durur (ücretsiz web sitesi). Veriler senin Google hesabındaki bir Google E-Tablolar dosyasında, fotoğraflar Drive'da durur. İkisini birbirine **Apps Script** bağlar. Apps Script, Google'ın senin hesabında ücretsiz çalıştırdığı küçük bir programdır.

---

## 1. Apps Script'i kur (sunucu)

1. Bilgisayarda Chrome'u aç, kendi Google hesabınla **script.google.com** adresine gir.
2. Sol üstte **Yeni proje**'ye bas.
3. Sol üstteki "Adsız proje" yazısına tıkla, adını `YKS-Takip` yap.
4. Ortada `Code.gs` dosyası açık. İçindeki her şeyi sil.
5. Bu repodaki `apps-script/Code.gs` dosyasını aç. GitHub'da dosyanın sağ üstündeki **Copy raw file** (iki kâğıt simgesi) düğmesine bas ve yapıştır.
6. Üstteki disket simgesine bas veya `Ctrl+S` ile kaydet.

### Kurulum fonksiyonunu çalıştır

7. Üstteki açılır listeden `kurulum` fonksiyonunu seç ve **Çalıştır**'a bas.
8. "Yetkilendirme gerekli" penceresi çıkar. **İzinleri incele**'ye bas, hesabını seç.
9. "Google bu uygulamayı doğrulamadı" uyarısı çıkarsa bu normal, çünkü uygulamayı sen yazdın. **Gelişmiş**'e, sonra **YKS-Takip'e git (güvenli değil)**'e bas, sonra **İzin ver**.
10. Alttaki kayıtta "Kurulum tamam" yazısını gör. Drive'ında artık şu klasörler var:
    ```
    YKS-Takip/
      YKS-Takip Veri   (E-Tablo)
      yanlislar/
      kaynaklar/
      denemeler/
    ```

### PIN'leri belirle

11. Soldaki dişli simgesine (**Proje Ayarları**) bas.
12. En altta **Komut dosyası özellikleri** (Script Properties) bölümünde `OGRENCI_PIN` ve `KOC_PIN` göreceksin. Değerleri şimdilik `DEGISTIR-1` ve `DEGISTIR-2`.
13. **Komut dosyası özelliklerini düzenle**'ye bas, ikisine kendi PIN'ini yaz (en az 6 hane öneririm, birbirinden farklı olsun). **Komut dosyası özelliklerini kaydet**.

> PIN'ler sadece burada durur. Koda, GitHub'a veya telefona yazılmaz.

### Web uygulaması olarak yayınla

14. Sağ üstte **Dağıt** → **Yeni dağıtım**.
15. "Tür seçin" yanındaki dişliye bas → **Web uygulaması**.
16. Ayarlar:
    - Açıklama: `ilk sürüm`
    - Şu kullanıcı olarak yürüt: **Ben**
    - Erişimi olanlar: **Herkes** (Google hesabı gerekmez; veriyi PIN korur)
17. **Dağıt**'a bas. Çıkan **Web uygulaması URL'si**'ni kopyala. `https://script.google.com/macros/s/.../exec` şeklindedir.

---

## 2. URL'yi GitHub'a tanıt

1. github.com'da `ceren-ermis-yks-takip` reposuna gir.
2. **Settings** → soldan **Secrets and variables** → **Actions**.
3. Üstte **Variables** sekmesine geç → **New repository variable**.
4. Name: `VITE_API_URL`, Value: az önce kopyaladığın URL. **Add variable**.

> Bu adres gizli değildir. Biri adresi bilse bile PIN olmadan hiçbir veri göremez.

## 3. GitHub Pages'i aç

1. Aynı repoda **Settings** → soldan **Pages**.
2. **Source** kısmında **GitHub Actions**'ı seç.
3. Üstte **Actions** sekmesine gir. "Yayın" iş akışı çalışmadıysa onu seç ve **Run workflow**'a bas.
4. 1–2 dakika sonra yeşil tik çıkar. Uygulama şu adreste açılır:
   `https://sezerinci59-sys.github.io/ceren-ermis-yks-takip/`

Koç paneli aynı sitede `#/koc` ile açılır:
`https://sezerinci59-sys.github.io/ceren-ermis-yks-takip/#/koc`
Koç girişi için `KOC_PIN` gerekir.

---

## 4. Telefonda ana ekrana ekle

**iPhone (Safari):** adresi Safari'de aç → alttaki paylaş simgesi → **Ana Ekrana Ekle**.
**Android (Chrome):** adresi Chrome'da aç → sağ üstte üç nokta → **Ana ekrana ekle** veya **Uygulamayı yükle**.

Artık normal bir uygulama gibi açılır. İnternet yokken de açılır, girilen kayıtlar internet gelince gönderilir.

---

## Sonradan lazım olacaklar

**PIN değiştirmek:** Apps Script → Proje Ayarları → Komut dosyası özellikleri → değeri değiştir → kaydet. Eski oturumları da kapatmak istersen fonksiyon listesinden `tumOturumlariKapat`'ı seçip çalıştır. Herkes yeni PIN ile tekrar giriş yapar.

### Code.gs güncellenince

Kod gece değişti. Yeni sekmeler: **Cezalar** ve **Istekler**. (Sekme, Google E-Tablolar'daki bir sayfadır.) Yeni sütunlar: **Konular.seviye**, **Konular.baslangic_basari** ve **Plan.yayin_tarihi**. (Sütun, bir sayfadaki başlıklı kolondur.)

1. `apps-script/Code.gs`'nin en güncel halini Apps Script'e yapıştır, kaydet.
2. Fonksiyon listesinden `kurulum`'u seç ve **Çalıştır**'a bas. Bu adım yeni sekme ve sütun başlıklarını ekler. Veriye dokunmaz.
3. **Dağıt** → **Dağıtımları yönet** → kalem simgesi → Sürüm: **Yeni sürüm** → **Dağıt**. Böylece URL değişmez. "Yeni dağıtım" dersen URL değişir ve 2. adımı tekrar yapman gerekir.

### Yayın testlerle korunur

GitHub'a her yüklemede (main dalına gönderimde) önce otomatik testler çalışır. Testler kırılırsa site güncellenmez; eski sürüm yayında kalır. Actions sekmesinde kırmızı çarpı görürsen haber ver.

**Dosya gizliliği:** Yüklenen fotoğraf ve PDF'ler "bağlantıya sahip olan görüntüleyebilir" olarak ayarlanır. Uygulamanın küçük resimleri hızlı göstermesi için bu gerekli. Dosya adresleri tahmin edilemeyecek kadar uzundur ama adresi bilen biri dosyayı görebilir. Daha gizli bir yol da var: her görsel Apps Script üzerinden çekilir. Bu yolda her görsel yaklaşık 1–2 saniye geç açılır.

**Video sınırı:** Uygulama içinden en fazla yaklaşık 25 MB video yüklenir. Bu, Apps Script'in istek sınırından gelir. Daha büyük videoyu Drive'a kendin yükleyip linkini yapıştır ya da YouTube linki kullan.
