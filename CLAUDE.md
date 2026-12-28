# Geliştirme notları

Bu dosya uygulamayı geliştiren Claude oturumları içindir. Koçun kararları burada; aksi söylenmedikçe bunlara uy.
Depo herkese açık: PIN, kişisel bilgi, net ya da konu cevabı yazma.

## Çalışma biçimi
- Koçla Türkçe, kısa ve sade konuş; teknik terimi tek cümleyle açıkla. Doğrulamadığını "bitti" deme.
- Öğrenciyi link, PIN, süre gibi şeylerle uğraştırma. Tasarımda büyük değişiklik yapma: defter görünümü kalır, gradyan ve emoji yok.
- Ekran yazıları: `docs/EKRAN-YAZIM-KURALLARI.md`. Dokunma alanı en az 44 px.
- Kolay işleri alt ajana (Sonnet/Haiku) ver, modeli açık yaz; son kontrol ana oturumda.
- Plan taslak hazırlanır, **yayınlamak koçundur**.

## Gün düzeni (`src/lib/program.ts`)
- 10.00-13.00: Pzt dershanede tam deneme, Sal TYT sözel, Çar AYT sayısal, Per AYT sözel, Cum TYT sayısal, Cmt dershane denemesinin tekrarı ve yanlış incelemesi.
- 14.00-16.00: bir önceki gece hazırlanan 1 (zor) ya da 2 (kolay) konu; konu anlatımı ve soru.
- 16.30-18.30: 14.00'tekinin tersi (sözel ise sayısal), soru ağırlıklı.
- Gece: saat gösterilmez; sıradaki iş gününün 14.00 konusu, video ya da defterden 1 saat.
- Pazar izin; koç pazara iş koyarsa çalışılır, haftanın içinde boş bırakılan gün izin sayılır (`izinGunu`): ceza yok, o güne iş aktarılmaz. Pazartesinin gece hazırlığı cumartesi gecesi.
- İki haftada bir cuma telafi payı (ilki 1 Ocak 2027): yeni konu yok, yapılamayanlar ve soru tekrarı. **Öğrenci bunun telafi günü olduğunu görmez**, normal gün gibi görünür; koç görür.
- Felsefe ve din ana sıraya girmez; haftada bir kısa ek konu, cezasız.
- Paragraf: Pzt, Sal, Per 16.30-17.00'de 20 soru; 16.30 bloğunun içinden, günün süresi uzamaz.
- Program konular bitene kadar bütün haftalar için taslak durur (`tumProgram`). Koç Plan'da "Sonuna kadar planla" ile, uygulama her pazar kendiliğinden, son duruma göre yeniden dizer. Yayınlanmış haftalara ve koçun elle değiştirdiği işlere (kimliği `o<tarih>` olmayanlar) dokunulmaz.
- Yayındaki bir iş değişince ya da silinince değişiklik bekler (`src/lib/bekleyen.ts`: `d~<id>` yeni hâli, `s~<id>` silinecek; ikisi de yayınlanmamış satır). "Değişiklikleri yayınla" asıl satıra işler, öğrencinin işareti (`durum`) korunur. Plan'ı koç gözüyle okurken `guncelPlan` kullan.
- Paragrafın kendi saati var (Pzt/Sal/Per 16.30); soru tekrarına ayrıca konmaz.
- Konular sınavdan 50 gün önce (30 Nisan 2027) bitmeli. Koçun Plan sayfası tahmini gösterir.
- Öğrencinin "iyiyim" dediği konu anlatıma değil soruya konur. Zorluk listesi: `src/veri/agirKonular.ts`.

## Program sekmesi (öğrenci)
- Koçun hafta çizelgesinin salt okunur hâli (`Zaman` `saltOku`). Öğrenci işe ya da boş saate dokunup değişiklik ister; planı yalnız koç değiştirir.
- İstek `Istekler`'de `pr~` ile başlayan kimlikle durur (`src/lib/planIstek.ts`); koç Plan sayfasında görür. Bunlar uygulama geliştirme isteği değildir.
- Koçun notları ve isteklere cevapları Bugün'de "Koçtan" bölümünde çıkar (`src/lib/koctan.ts`); görüldü işareti `KocNotlari`'nda `g~<istek id>`. Koç "gördü / henüz görmedi" bilgisini görür.
- Bugün iş yoksa ya da bittiyse Bugün ekranı sıradaki günün planını gösterir.

- Boşu olan her AYT matematik denemesinden sonra Bugün'de "N boşun hangi konulardandı?" kartı çıkar (`src/lib/bosKonular.ts`; yanıt `KocNotlari`'nda `bk~<plan id>`). Koç Haftalık özet'te konuyu ve programdaki yerini görür, önceliği ona göre verir. Karta yazılan her boş, öncelik puanında denemedeki bir yanlış kadar sayılır (`oncelikHesapla`).
- Bugün'de YKS sayacının altında MSÜ sayacı, başvuru döneminde hatırlatma kartı var (`src/lib/msu.ts`; tarihler Ayarlar'da, "Başvurdum" yanıtı `KocNotlari`'nda `ms~<yıl>`, koç Haftalık özet'te görür). MSÜ'nün soru yapısı TYT ile aynı.
- Koç konulu işe not yazabilir (`gorevNotu`); programın kendi görev adları (paragraf, ek konu...) iş taşınınca korunur.

## İşaretler ve ceza
- Yapıldı yeşil, yapılamadı kırmızı. Kırmızıda sebep zorunlu; koç "Gün gün durum"da görür.
- Sebep, `Calismalar`'da `y-<plan id>` kimliğiyle süresiz kayıt olarak durur (tabloya sütun eklememek için).
- Yapılmayan her saat 1 ceza puanı. Ödül ve ceza programının ayrıntısı koçla konuşulacak; kendiliğinden kurma.
- Koçun "Ödül" ile başlayan serbest görevi iş değildir (`odulMu`): işaretlenmez, sayılmaz, ceza almaz, aktarılmaz.
- Koç, öğrencinin girdiği kaydı Haftalık özet > Gün gün durum'dan düzeltir ya da siler (`KayitDuzelt`).
- Gün 03.00'te döner (`tarih.ts` `bugun`).

## Teknik
- `npm test`, `npx tsc -b`, `npx playwright test --trace off`. main'e gönderince GitHub Pages'e kendiliğinden yayınlanır.
- `src/lib/sema.ts` ile `apps-script/Code.gs` SEMA'sı aynı olmalı. Code.gs değişirse koç elle yapıştırıp yeni sürüm dağıtır; mümkünse bundan kaçın, gerekirse `SEMA_SURUMU`'nu artır.
- Öğrencinin istekleri tablodaki `Istekler` sekmesinde: geliştirme listesi olarak kullan.
