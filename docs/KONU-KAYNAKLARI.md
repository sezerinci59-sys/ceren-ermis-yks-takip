# Kaynaklar ve Yöntem (2027 YKS konu listesi)

Dosyalar: `konular.json` (272 konu, 205 ortalama dolu, 67 null), `KAYNAKLAR.md`.
Ortalama penceresi: 2021, 2022, 2023, 2024, 2025 ve 2026 sınavları (6 sınav). Tabloda "–" olan yıl 0 sayıldı. İki kaynak varsa kaynak ortalamalarının ortalaması alındı; fark 0,5 ve üzerindeyse `notlar`a iki değer de yazıldı.

## Kullanılan kaynaklar
| Kaynak | URL | Kullanım |
|---|---|---|
| dersmetre, TYT Konu ve Soru Dağılımı 2020-2026 (güncelleme 27 Ekim 2026) | https://dersmetre.com/soru-dagilimlari/tyt | TYT tüm dersler, konu bazlı yıllık sayılar (ana kaynak) |
| dersmetre, AYT Sayısal | https://dersmetre.com/soru-dagilimlari/ayt-sayisal | AYT Matematik, Geometri, Fizik, Kimya, Biyoloji |
| dersmetre, AYT Eşit Ağırlık ve Sözel | https://dersmetre.com/soru-dagilimlari/ayt-esit-agirlik-sozel | AYT Edebiyat, Tarih, Coğrafya, Felsefe Grubu, Din (Matematik/Geometri tekrar kontrolü) |
| Unikazan ders sayfaları (2018-2026 tabloları) | https://unikazan.com/blog/tyt-turkce-konulari-2027/ , tyt-matematik-2027-konulari, tyt-fizik-konulari-2027, tyt-kimya-konulari-2027, tyt-biyoloji-konulari-2027, tyt-tarih-konulari-2027, tyt-cografya-konulari-2027, tyt-felsefe-konulari-2027, tyt-din-kulturu-konulari-2027, ayt-matematik-konulari-2027, ayt-edebiyat-konulari-2027, ayt-fizik-konulari-2027, ayt-kimya-konulari-2027 (yalnızca 2022-2026), ayt-biyoloji-konulari-2027 (hepsi https://unikazan.com/blog/<ad>/) | İkinci kaynak; TYT ve AYT Mat/Fen/Edebiyat |
| Unikazan, TYT-AYT Soru Dağılımı 2027 | https://unikazan.com/blog/tyt-ayt-soru-dagilimi-2027/ | Ders toplamları (ÖSYM kılavuzuna atıfla), Maarif geçişi notu |
| YKS Koçum, TYT Matematik Konuları 2027 | https://ykskocum.com/tyt-matematik-konulari-ve-soru-dagilimi/ | TYT Matematik/Geometri üçüncü kaynak (Problemler, Fonksiyonlar, Geometri grupları) |
| Unikazan AYT Tarih/Coğrafya/Felsefe/Din sayfaları | https://unikazan.com/blog/ayt-tarih-konulari-2027/ vb. | Yalnızca ünite adı ve ders toplamı için bakıldı; yıllık tablo yok |
| ÖSYM 2026 YKS SSS / 2025 sayısal bilgiler | https://dokuman.osym.gov.tr/pdfdokuman/2026/YKS/sss_yksd19022026.pdf | Yalnızca arama özetinden (AYT ders toplamları). PDF içeriği okunmadı |
| CNN Türk, Tahtaapp | arama özetleri | TYT ders toplamları |

Okunamayan: bilgenc.com (boş yanıt), mufredat.meb.gov.tr / tymm.meb.gov.tr (bu turda denenmedi). Bu yüzden konu sırası MEB programından değil, iki kaynağın sıralaması ve MEB program bilgisiyle kuruldu; resmi MEB karşılaştırması yapılmadı.

## Ders toplamları (iki kaynakta tutarlı)
TYT: Türkçe 40, Matematik 30, Geometri 10, Fizik 7, Kimya 7, Biyoloji 6, Tarih 5, Coğrafya 5, Felsefe 5, Din 5. AYT: Edebiyat 24, Tarih-1 10, Coğrafya-1 6, Tarih-2 11, Coğrafya-2 11, Felsefe Grubu 12, Din 6, Matematik ~30-31, Geometri ~9-10, Fizik 14, Kimya 13, Biyoloji 13.

## ortalama_soru null olan konular (67)
- AYT Tarih-1 (19 konu), Tarih-2 (19 konu), Coğrafya-1 (14 konu), Coğrafya-2 (14 konu): dersmetre bu dersleri Tarih-1+2 (21 soru) ve Coğrafya-1+2 (17 soru) birleşik tablolarda veriyor, ayrım yok. Birleşik ortalama her konunun `notlar` alanında yazılı.
- TYT Tarih: "Çağdaş Türk ve Dünya Tarihi" (hiçbir TYT tablosunda satır yok).

## Emin olunmayan noktalar
1. Tarih-1/Tarih-2 ve Coğrafya-1/Coğrafya-2 konu kapsamı ayrımı doğrulanamadı; dört derste de aynı birleşik konu listesi kullanıldı.
2. Unikazan ve dersmetre aynı upstream veriye (kitapçık sınıflandırması) dayanıyor olabilir; Unikazan Türkçe sayfası "Kitapsec" kaynağını belirtiyor. Bu yüzden iki kaynağın uyuşması bağımsız doğrulama sayılmamalı. Bir soru birden çok konuya girebilir, sınıflandırma kaynağa göre 1-2 soru değişir.
3. Alt konular çoğunlukla tek kaynak (dersmetre): TYT Matematik alt konuları, TYT Türkçe dil bilgisi alt başlıkları, AYT Fizik alt konuları, Felsefe Grubu, AYT Din. İkinci kaynakta kaba gruplar var.
4. AYT Felsefe Grubu ve AYT Din için sıra MEB ünite sırasına göre değil dersmetre tablo sırasına yakındır; doğrulanmadı.
5. TYT Din Kültürü başlıkları iki kaynakta farklı taksonomi kullanıyor; eşleşmeler (İnanç, İbadet, Hz. Muhammed) yaklaşık.
6. AYT Edebiyat "Öğretici Metinler" (dersmetre) ile "Metinlerin Sınıflandırılması" (Unikazan) birebir aynı kapsam olmayabilir.
7. AYT Kimya Unikazan verisi yalnızca 2022-2026. AYT Coğrafya dersmetre toplamı 2024'te 13 (diğer yıllar 17); tablo eksik olabilir.
8. 2027 kılavuzu bu turda doğrulanmadı; Unikazan'a göre 2027 adayları mevcut müfredattan sorumlu (Maarif geçişinin etkisi 2028-2029 sonrası).
9. Önceki taslakta bulunan bazı ayrıntı konular (ör. TYT Matematik "Sayı ve Kesir Problemleri" gibi problem alt türleri, TYT Tarih Orta Çağ, Sermaye ve Emek) kaynak tablolarıyla uyum için birleştirildi veya çıkarıldı.
