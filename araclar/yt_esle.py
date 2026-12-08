# Her konu için YouTube'da Türkçe konu anlatımı arar, en iyi 3 videoyu seçer.
# Kullanım: python3 -I yt_esle.py <konular.json> <cikti.json>
# Seçim: başlıkta konudan anahtar kelime geçmeli, süre 6 dk - 3 sa, kısa video (shorts) yok.
# Puan: izlenme × beğeni oranı etkisi × sınav eşleşmesi (TYT/AYT başlıkta) × alaka.
import json, re, sys, time, unicodedata, urllib.request, urllib.parse, os, threading
from concurrent.futures import ThreadPoolExecutor

GIRDI, CIKTI = sys.argv[1], sys.argv[2]
UA = {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'tr-TR,tr;q=0.9'}
DUR = set('ve ile de da bir icin giris temel kavramlar konulari konular tyt ayt dahil genel'.split())

def sade(s):
    s = s.replace('İ', 'i').replace('I', 'ı').lower()
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return s.replace('ı', 'i')

def getir(url):
    for deneme in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode('utf-8', 'ignore')
        except Exception:
            time.sleep(2 * (deneme + 1))
    return ''

def ilk_veri(html):
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html)
    return json.loads(m.group(1)) if m else {}

def videolar(d):
    out = []
    def walk(o):
        if isinstance(o, dict):
            if 'videoRenderer' in o:
                v = o['videoRenderer']
                out.append(v)
            for x in o.values(): walk(x)
        elif isinstance(o, list):
            for x in o: walk(x)
    walk(d)
    return out

def sayi(s):
    s = re.sub(r'[^\d]', '', s or '')
    return int(s) if s else 0

def sure_sn(s):
    p = [int(x) for x in (s or '0').split(':') if x.isdigit()]
    t = 0
    for x in p: t = t * 60 + x
    return t

def begeni(vid):
    h = getir(f'https://www.youtube.com/watch?v={vid}&hl=tr&gl=TR')
    m = re.search(r'Diğer ([\d.]+) kişiyle birlikte bu videoyu beğen', h) or re.search(r'along with ([\d,]+) other', h)
    return sayi(m.group(1)) + 1 if m else 0

def anahtarlar(konu):
    k = re.sub(r'\(.*?\)', ' ', konu)
    hepsi = [w for w in re.split(r'[^a-z0-9]+', sade(k)) if len(w) > 2]
    secilen = [w for w in hepsi if w not in DUR]
    return secilen or hepsi  # 'Temel Kavramlar' gibi sadece genel kelimeden oluşan konular

konular = json.load(open(GIRDI))
sonuc = json.load(open(CIKTI)) if os.path.exists(CIKTI) else {}
kilit = threading.Lock()

def isle(arg):
    i, k = arg
    ders = re.sub(r'^(TYT|AYT)\s+', '', k['ders'])
    anah = anahtarlar(k['konu'])
    sade_konu = re.sub(r'\(.*?\)', ' ', k['konu'])
    ham = []
    for sorgu in (f"{k['sinav']} {ders} {sade_konu} konu anlatımı", f"{sade_konu} {ders} konu anlatımı", f"{sade_konu} konu anlatımı yks"):
        d = ilk_veri(getir('https://www.youtube.com/results?hl=tr&gl=TR&search_query=' + urllib.parse.quote(sorgu)))
        ham += videolar(d)[:20]
        if len(ham) >= 8: break
        time.sleep(1.5)
    adaylar, gorulen = [], set()
    for v in ham:
        if v['videoId'] in gorulen: continue
        gorulen.add(v['videoId'])
        baslik = ''.join(r.get('text', '') for r in v.get('title', {}).get('runs', []))
        kanal = ''.join(r.get('text', '') for r in v.get('ownerText', {}).get('runs', []))
        sn = sure_sn(v.get('lengthText', {}).get('simpleText'))
        izl = sayi(v.get('viewCountText', {}).get('simpleText'))
        sb = sade(baslik)
        alaka = sum(1 for w in anah if w in sb) / max(1, len(anah))
        baska_sinav = re.search(r'\b(kpss|ags|ales|dgs|lgs|yds|oabt|ehliyet)\b', sb) and not re.search(r'\b(yks|tyt|ayt)\b', sb)
        if baska_sinav or not v.get('lengthText') or sn < 360 or sn > 3 * 3600 or alaka == 0 or izl < 1000:
            continue
        # Başka sınavın başlığıysa (ör. TYT konusu için AYT videosu) puanı düşür
        sinav_carpani = 1.2 if k['sinav'].lower() in sb else (0.6 if ('tyt' in sb or 'ayt' in sb) else 1.0)
        adaylar.append({'id': v['videoId'], 'baslik': baslik, 'kanal': kanal, 'sure_sn': sn, 'izlenme': izl,
                        'alaka': round(alaka, 2), 'puan': izl * (0.5 + alaka) * sinav_carpani})
    adaylar.sort(key=lambda x: -x['puan'])
    secim = adaylar[:4]
    for v in secim:  # beğeni sadece ilk 5 aday için (istek sayısını sınırla)
        v['begeni'] = begeni(v['id'])
        oran = v['begeni'] / max(1, v['izlenme'])
        v['puan'] = round(v['puan'] * (0.7 + min(oran, 0.06) * 10), 1)  # beğeni oranı yüksekse öne
    secim.sort(key=lambda x: -x['puan'])
    sonuc[k['id']] = [{x: v[x] for x in ('id', 'baslik', 'kanal', 'sure_sn', 'izlenme', 'begeni', 'alaka')} for v in secim[:3]]
    with kilit:
        json.dump(sonuc, open(CIKTI, 'w'), ensure_ascii=False, indent=1)
    print(f"{sum(1 for _ in sonuc)}/{len(konular)} {k['id']} {k['konu'][:30]} -> {len(sonuc[k['id']])} video", flush=True)


with ThreadPoolExecutor(6) as ex:
    list(ex.map(isle, [(i, k) for i, k in enumerate(konular) if k['id'] not in sonuc]))
print('BİTTİ', len(sonuc))
