# Ceren Ermiş YKS Takip

YKS hazırlık takip uygulaması. Öğrenci telefondan, koç bilgisayardan kullanır.

## Ne işe yarar
- **Öğrenci:** günlük plan, konu takibi, yanlış soru defteri, deneme kayıtları, konu videoları, istek ve öneri.
- **Koç:** plan hazırlama, yanlış ve deneme takibi, öğrenci isteklerini cevaplama, haftalık özet.

Veriler Google E-Tablolar'da durur. Sunucu kısmı Google Apps Script'te çalışır (Google hesabında duran küçük, ücretsiz program). Site GitHub Pages'te yayında durur.

## Linkler
- Öğrenci: https://sezerinci59-sys.github.io/ceren-ermis-yks-takip/
- Koç: https://sezerinci59-sys.github.io/ceren-ermis-yks-takip/#/koc
- Kurulum: [KURULUM.md](KURULUM.md)
- Kullanım: [KULLANIM.md](KULLANIM.md)

## Klasörler
- `src/ekranlar/ogrenci`: öğrenci ekranları
- `src/ekranlar/koc`: koç ekranları
- `src/lib`: ortak mantık (hesaplamalar, veri işlemleri)
- `apps-script`: Google tarafındaki sunucu kodu (`Code.gs`)
- `araclar`: yardımcı betikler (ör. konu videosu eşleme)
- `testler`: otomatik testler
- `docs`: notlar ve kararlar

## Komutlar
Node.js gerekir (JavaScript araçlarını çalıştıran program). İlk kez `npm ci` ile bağımlılıkları kur.

- `npm run dev`: yerel geliştirme sunucusunu açar.
- `npm test`: otomatik testleri çalıştırır.
- `npm run build`: yayın için `dist/` klasörünü üretir.

## Belgeler
- [KURULUM.md](KURULUM.md): sıfırdan kurulum ve Code.gs güncellemesi
- [KULLANIM.md](KULLANIM.md): öğrenci için kısa kullanım rehberi
- `docs/GECE-GUNLUGU.md`: gece eklenen özellikler ve sabah özeti
- `docs/VIDEO-SECIMI.md`: konu videolarının nasıl seçildiği
- `docs/KONU-TAMLIK-KONTROLU.md`: konu listesinin eksik kontrolü
- `docs/` altındaki diğer notlar: kaynaklar, puanlama, şartname ve ekran yazım kuralları
