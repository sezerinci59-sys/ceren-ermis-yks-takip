# Uygulama puanlama cetveli

Her gece turunda bağımsız bir denetçi (alt ajan, Opus) uygulamayı bu cetvelle 100 üzerinden puanlar.
Hedef: **en az 92**. Altındaysa o turda en çok puan kaybettiren 1–3 sorun düzeltilir, sonra yeniden puanlanır.
Denetçi kanıtla puanlar: ekran görüntüsü, ölçüm ya da test çıktısı. Kanıtı olmayan maddeye tam puan verilmez.

| # | Alan | Puan | Nasıl ölçülür |
|---|---|---|---|
| 1 | **Tasarım kimliği ve yasak listesi** | 20 | Şartname bölüm 2: gradyan, neon, buzlu cam, gölgeli beyaz kart, emoji, sparkle/robot ikon, "AI/akıllı/asistan" sözcüğü, pazarlama dili, her başlığa ikon, simetrik 3'lü kart YOK. Defter kimliği tutarlı (kâğıt, mürekkep, tek vurgu, üç fosfor anlamı doğru). Telefon ve masaüstü ekran görüntüleriyle. Her ihlal −3. |
| 2 | **İşlev doğruluğu** | 20 | Ana akışlar Playwright ile: giriş, tanışma, yanlış ekleme (hızlı ve fotolu), konu bitirme (damga), deneme ekleme ve net, koç planı yayınlama → öğrencide görünme, gün sonu ceza ve aktarma, çevrimdışı kayıt → senkron. Her kırık akış −5, her yanlış hesap −3. |
| 3 | **Kullanım kolaylığı ve verimlilik** | 15 | En sık işlem (yanlış ekleme) kaç dokunuş; boş durum mesajları; geri alma; ölü uç (çıkışı olmayan ekran) yok; video izleme 2 dokunuşta. Öğrenci gözüyle: "bir sonraki ne yapmalıyım" her an belli mi. |
| 4 | **Performans** | 15 | Lighthouse telefon profili, canlı site. Performans ≥95: 15, 90–94: 12, 80–89: 8, altı: 4. TBT > 200 ms −2. |
| 5 | **Akıcılık ve animasyon** | 10 | Yay tabanlı geçişler, basınca küçülme, panel çekerek kapanma, sadece transform/opacity. 4x CPU yavaşlatmada Konular listesi kaydırma ve damga animasyonunda kare düşmesi (Performance trace, uzun görev > 50 ms sayısı). `prefers-reduced-motion` uyumu. |
| 6 | **Türkçe ve erişilebilirlik** | 10 | Türkçe karakterler, gg.aa.yyyy, gün/ay adları, İ/ı dönüşümü, çeviri kokan cümle yok. Lighthouse erişilebilirlik ≥ 95, dokunma alanı ≥ 44 px, renk tek başına anlam taşımıyor. |
| 7 | **Veri güvenliği ve dayanıklılık** | 10 | PIN/gizli bilgi kodda yok; iyimser güncelleme + kuyruk; yeniden deneme; konu sürüm güncellemesi veriyi bozmuyor; çift kayıt oluşmuyor. |

## Denetçi çıktısı (her tur `docs/PUANLAMA-GECMISI.md` sonuna eklenir)

```
### Tur N, tarih saat
Toplam: 87/100  (1: 18, 2: 20, 3: 12, 4: 15, 5: 8, 6: 9, 7: 5)
Kanıtlar: ...
En çok puan kaybettiren 3 sorun (düzeltme önerisiyle):
1. ...
```
