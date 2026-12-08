# Kurulum rehberi

Toplam 15 dakika. Sırayla git. Kısaca yapı şu: uygulama GitHub Pages'te durur; veriler senin Google hesabındaki bir E-Tablo dosyasında, fotoğraflar Drive'da durur. İkisini **Apps Script** bağlar (Google'ın senin hesabında ücretsiz çalıştırdığı küçük bir program).

---

## 1. Apps Script'i kur (senin yapacağın tek teknik adım)

1. Bilgisayarda Chrome'u aç, kendi Google hesabınla **script.google.com** adresine gir.
2. Sol üstte **Yeni proje**'ye bas. Sol üstteki "Adsız proje" yazısına tıkla, adını `YKS-Takip` yap.
3. Ortada `Code.gs` açık. İçine tıkla, **Ctrl+A** ile hepsini seç, **Delete** ile sil.
4. Yeni sekmede şu adresi aç (kodun düz metin hali):
   `https://raw.githubusercontent.com/sezerinci59-sys/ceren-ermis-yks-takip/main/apps-script/Code.gs`
   Sayfaya tıkla, **Ctrl+A**, **Ctrl+C**.
5. Apps Script sekmesine dön, kod alanına tıkla, **Ctrl+V**. Üstteki disket simgesiyle kaydet.
6. Üstteki açılır listeden `kurulum`'u seç, **Çalıştır**'a bas.
   - "Yetkilendirme gerekli" çıkar: **İzinleri incele** → hesabını seç.
   - "Google bu uygulamayı doğrulamadı" çıkarsa normal (uygulamayı sen yazdın): **Gelişmiş** → **YKS-Takip'e git (güvenli değil)** → **İzin ver**.
   - Alttaki kayıtta "Kurulum tamam" görünür. Drive'ında `YKS-Takip` klasörü ve içinde `YKS-Takip Veri` tablosu oluşur.
7. Sağ üstte **Dağıt** → **Yeni dağıtım** → "Tür seçin" yanındaki dişli → **Web uygulaması**.
   - Şu kullanıcı olarak yürüt: **Ben**
   - Erişimi olanlar: **Herkes**
   - **Dağıt**'a bas, çıkan **Web uygulaması URL'sini** kopyala (`https://script.google.com/macros/s/.../exec`).
8. **Bu adresi Claude'a gönder.** Gizli değildir; veriyi koç PIN'i ve öğrenci bağlantı linki korur. Adresi uygulamaya Claude bağlar, sen bir şey yapıştırmazsın.

## 2. Koç PIN'ini belirle (bir kez)

Claude "bağladım" dedikten sonra:
1. Koç adresini aç: https://sezerinci59-sys.github.io/ceren-ermis-yks-takip/#/koc
2. "İlk kurulum: koç PIN'ini belirle" ekranı gelir. En az 6 haneli PIN'ini iki kez yaz, **PIN'i kaydet ve gir**.
3. PIN'i kimseyle paylaşma, Claude'a da yazma. Bu ekran kurulumdan sonra 7 gün açık kalır; sonra kimse PIN belirleyemez.

## 3. Ceren'in telefonunu bağla (PIN yok)

1. Koç panelinde **Ayarlar** → **Öğrenci telefonu** → **Bağlantı linki üret** → **Gönder** (ya da linki kopyalayıp WhatsApp'tan yolla).
2. Ceren linki **kendi telefonunda bir kez** açar; uygulama bağlanır ve bir yıl açık kalır.
3. Link 7 gün geçerli ve **tek kullanımlık**. Yanlış kişiye giderse yenisini üret. Telefon değişirse ya da kaybolursa **Bağlı telefonları çıkar**, sonra yeni link.

## 4. Telefonda ana ekrana ekle

**iPhone (Safari):** linki Safari'de aç → alttaki paylaş simgesi → **Ana Ekrana Ekle**.
**Android (Chrome):** üç nokta → **Ana ekrana ekle**.
Ceren bağlantı linkini açtıktan sonra ana ekrana eklerse uygulama bağlı açılır.

---

## Sonradan lazım olacaklar

**Koç PIN'ini değiştirmek:** koç panelinde Ayarlar → Koç PIN'i.

**Koç PIN'ini unuttum:** Apps Script'i aç, fonksiyon listesinden `kocPiniSifirla`'yı seç, **Çalıştır**. Sonra koç adresini açıp yeni PIN belirle (7 gün içinde).

**Herkesi çıkarmak (acil durum):** Apps Script'te `tumOturumlariKapat`'ı çalıştır. Koç PIN'le yeniden girer, Ceren'e yeni link gönderilir.

### Code.gs güncellenince
Claude kodu değiştirirse sana haber verir. Yapman gereken:
1. 1. bölümün 3–5. adımlarıyla yeni kodu yapıştır, kaydet.
2. `kurulum`'u bir kez daha çalıştır (yeni sekme/sütun ekler, veriye dokunmaz).
3. **Dağıt** → **Dağıtımları yönet** → kalem simgesi → Sürüm: **Yeni sürüm** → **Dağıt**. Böylece adres değişmez. ("Yeni dağıtım" dersen adres değişir; o zaman yeni adresi Claude'a gönder.)

### Yayın testlerle korunur
GitHub'a her yüklemede önce 90'dan fazla otomatik test çalışır. Test kırılırsa site güncellenmez, eski sürüm yayında kalır.

**Dosya gizliliği:** Yüklenen fotoğraf ve PDF'ler "bağlantıya sahip olan görüntüleyebilir" olarak ayarlanır (küçük resimler hızlı açılsın diye). Dosya adresleri tahmin edilemeyecek kadar uzundur.

**Video sınırı:** Uygulama içinden en fazla 25 MB video yüklenir. Daha büyüğünü Drive'a ya da YouTube'a yükleyip linkini yapıştır.
