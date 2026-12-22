#!/usr/bin/env python3
"""«فوق ولا تحت؟» — يبني الأرقام من مصادرها مباشرة، وما يكتب ولا رقم باليد.

  python3 -I data/hl-build.py <cache-dir>          يجيب الصفحات (أو يقراها من الكاش) ويكتب:
     data/hl-source.json   كل بند بمصدره وتاريخه (للمراجعة)
     js/jw-hl-data.js      نفس البنود مضغوطة للعبة (ما تتحمّل إلا بجهاز المضيف)

القائمة هنا أسماء بس: «الاسم بالمصدر|الاسم بالعربي|إيموجي». الرقم ينقرا من الجدول، والاسم اللي ما ينلقى يوقف السكربت.
يحتاج beautifulsoup4 + lxml. بعد التشغيل: node -r ./jerboa/noshot.js jerboa/suites/hl-engine.js
"""
import sys, os, re, io, csv, json, math, time, hashlib, zipfile, urllib.request
from bs4 import BeautifulSoup
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CACHE = sys.argv[1]; os.makedirs(CACHE, exist_ok=True)
UA = 'family-quiz-data-check/1.0 (facts verification; python-urllib)'
W = 'https://en.wikipedia.org/wiki/'

def get(u):
    p = os.path.join(CACHE, hashlib.sha1(u.encode()).hexdigest()[:16])
    if not os.path.exists(p):
        for i in range(4):
            try:
                d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA, 'Accept-Language': 'en'}), timeout=60).read()
                open(p, 'wb').write(d); break
            except Exception as e:
                err = e; time.sleep(3 * (i + 1))
        else: raise SystemExit('FAIL %s %s' % (u, err))
    return open(p, 'rb').read(), time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(p)))
_s = {}
def soup(u):
    if u not in _s: _s[u] = BeautifulSoup(get(u)[0], 'lxml')
    return _s[u]
def cell(c):
    for x in c.select('style,script,.sortkey,sup.reference,.mw-editsection'): x.decompose()
    return re.sub(r'\s+', ' ', c.get_text(' ', strip=True)).strip()
_t = {}
def tables(u):
    if u in _t: return _t[u]
    get(u); pc = os.path.join(CACHE, hashlib.sha1(u.encode()).hexdigest()[:16] + '.tables.json')   # التحليل بطيء: ينحفظ
    if os.path.exists(pc): _t[u] = json.load(open(pc, encoding='utf-8')); return _t[u]
    out = []
    for t in soup(u).select('table.wikitable'):
        rows, span = [], {}
        for r in t.select('tr'):
            row, ci, it = [], 0, iter(r.find_all(['td', 'th'], recursive=False))
            while True:
                if ci in span and span[ci][0] > 0:
                    row.append(span[ci][1]); span[ci][0] -= 1; ci += 1; continue
                c = next(it, None)
                if c is None:
                    if any(k >= ci and v[0] > 0 for k, v in span.items()): row.append(''); ci += 1; continue
                    break
                num = lambda a: int(re.sub(r'\D', '', c.get(a, '1')) or 1)
                rs, cc, tx = num('rowspan'), num('colspan'), cell(c)
                for _ in range(cc):
                    row.append(tx)
                    if rs > 1: span[ci] = [rs - 1, tx]
                    ci += 1
            rows.append(row)
        h = t.find_previous(['h2', 'h3', 'h4']); out.append((cell(h) if h else '', rows))
    json.dump(out, open(pc, 'w', encoding='utf-8'), ensure_ascii=False); _t[u] = out; return out
def perma(u):
    """رابط النسخة نفسها اللي انقرت، عشان الرقم ينراجع حتى لو تغيّرت الصفحة"""
    m = re.search(rb'"wgRevisionId":(\d+)', get(u)[0])
    return 'https://en.wikipedia.org/w/index.php?title=%s&oldid=%s' % (u[len(W):], m.group(1).decode())
def num(s):
    m = re.search(r'\d[\d,]*(?:\.\d+)?', s.replace(' ', ' '))
    if not m: raise ValueError('no number in %r' % s)
    v = float(m.group(0).replace(',', '')); return int(v) if v == int(v) else v
def lst(s): return [[y.strip() for y in x.split('|')] for x in re.split(r'[;\n]', s) if x.strip()]
def near(a, b, tol): return abs(a - b) <= tol * max(a, b)

GEO = {}
exec(''.join('GEO[%r]=%r\n' % (m[0], m[1]) for m in re.findall(r'\["([A-Z]{2})", "([^"]+)"', open(os.path.join(ROOT, 'js/fd-countries.js'), encoding='utf-8').read())))
def flag(c): return ''.join(chr(0x1F1E6 + ord(x) - 65) for x in c)

SRC, ITEMS, SKIP, BAD = [], [], [], []
def bad(m): BAD.append(m)
def src(url, name, page):
    s = dict(url=url, name=name, checked=get(page)[1])
    if s not in SRC: SRC.append(s)
    return SRC.index(s)
def add(metric, key, name, value, emoji, s, asof, sk, cross=None):
    if any(i['id'] == metric + ':' + key for i in ITEMS): raise SystemExit('dup ' + metric + ':' + key)
    ITEMS.append(dict(id=metric + ':' + key, metric=metric, name=name, value=value, emoji=emoji, src=s, asOf=asof, sourceKey=sk, cross=cross))
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:40]
def skip(metric, k, why): SKIP.append('%s %s: %s' % (metric, k, why))

# ───── بلدان ─────
WORLD = 'SA AE KW BH QA OM YE IQ JO LB SY EG SD MA DZ TN LY TR IR PK IN BD LK ID MY SG TH PH VN CN JP KR KZ GB FR DE ES IT PT NL CH GR SE NO IS RU ET NG KE ZA US CA MX BR AR AU NZ'.split()
def wb(ind, date):
    u = 'https://api.worldbank.org/v2/country/all/indicator/%s?format=json&date=%s&per_page=%d' % (ind, date, 400 if ':' not in date else 2000)
    out = {}
    for r in json.loads(get(u)[0])[1]:
        if r['value'] is not None and (r['country']['id'] not in out or r['date'] > out[r['country']['id']][1]): out[r['country']['id']] = (r['value'], r['date'], r['country']['value'])
    return u, out
for metric, ind, date, page in (('pop', 'SP.POP.TOTL', '2024', 'https://data.worldbank.org/indicator/SP.POP.TOTL'), ('area', 'AG.SRF.TOTL.K2', '2018:2023', 'https://data.worldbank.org/indicator/AG.SRF.TOTL.K2')):
    u, d = wb(ind, date); s = src(page, 'البنك الدولي', u)
    for c in WORLD:
        if metric == 'area' and c == 'MA': skip(metric, c, 'المساحة تختلف حسب المصدر'); continue
        v, y, n = d[c]; add(metric, c, GEO[c], int(v) if v == int(v) else v, flag(c), s, y, n)
CITIES = 'https://download.geonames.org/export/dump/cities15000.zip'.replace('https', 'http')
geo = [r.split('\t') for r in zipfile.ZipFile(io.BytesIO(get(CITIES)[0])).read('cities15000.txt').decode('utf-8').splitlines()]
RUH = next(r for r in geo if r[2] == 'Riyadh' and r[8] == 'SA')
def km(r):
    a, o, b, p = (math.radians(float(x)) for x in (RUH[4], RUH[5], r[4], r[5]))
    h = math.sin((b - a) / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin((p - o) / 2) ** 2
    return round(2 * 6371.0088 * math.asin(math.sqrt(h)))
gs = src('https://www.geonames.org/', 'إحداثيات GeoNames', CITIES)
CAPS = 'AE|أبوظبي;KW|الكويت (العاصمة);BH|المنامة;QA|الدوحة;OM|مسقط;YE|صنعاء;IQ|بغداد;JO|عمّان;LB|بيروت;SY|دمشق;EG|القاهرة;SD|الخرطوم;MA|الرباط;DZ|الجزائر (العاصمة);TN|تونس (العاصمة);TR|أنقرة;PK|إسلام آباد;IN|نيودلهي;BD|دكا;ID|جاكرتا;MY|كوالالمبور;SG|سنغافورة;TH|بانكوك;PH|مانيلا;CN|بكين;JP|طوكيو;KR|سيول;GB|لندن;FR|باريس;DE|برلين;ES|مدريد;IT|روما;NL|أمستردام;CH|برن;AT|فيينا;GR|أثينا;SE|ستوكهولم;NO|أوسلو;IS|ريكيافيك;RU|موسكو;ET|أديس أبابا;KE|نيروبي;NG|أبوجا;ZA|بريتوريا;US|واشنطن;CA|أوتاوا;MX|مكسيكو سيتي;BR|برازيليا;AR|بوينس آيرس;AU|كانبرا'
for c, n in lst(CAPS):
    r = next(r for r in geo if r[8] == c and r[7] == 'PPLC'); add('wdist', c, n, km(r), flag(c), gs, r[18][:4], r[2])

# ───── ديرتنا ─────
CP = 'https://www.citypopulation.de/en/saudiarabia/cities/'
tb = soup(CP).select('table'); cs = src(CP, 'تعداد السعودية 2022 (الهيئة العامة للإحصاء)', CP)
clean = lambda s: re.split(r'\s*[\[(←]', s)[0].strip()
for r in tb[0].select('tr')[1:]:
    c = [cell(x) for x in r.find_all('td')]
    if len(c) < 9 or c[0].startswith('Saudi'): continue
    n = c[2] if c[2].startswith('المنطقة') else 'منطقة ' + c[2]
    add('rpop', c[1], n, num(c[8]), '🗺️', cs, '2022', clean(c[0])); add('rarea', c[1], n, num(c[4]), '🗺️', cs, '2022', clean(c[0]))
wp = {}
for r in tables(W + 'List_of_cities_and_towns_in_Saudi_Arabia')[1][1][1:]:
    if len(r) > 3 and re.search(r'\d', r[3]): wp[r[1]] = num(r[3])
cp = {}
for r in tb[2].select('tr')[1:]:
    c = [cell(x) for x in r.find_all('td')]
    if len(c) > 6 and re.search(r'\d', c[6]): cp[clean(c[0])] = num(c[6])
# الاسم بالتعداد | العربي | الاسم بويكيبيديا للمطابقة (أكثر من ٢٪ فرق = ينشال)
CI = """Ar-Riyāḍ|الرياض|Riyadh;Jiddah|جدة|Jeddah;Makkah|مكة المكرمة|Mecca;Al-Madīnah|المدينة المنورة|Medina;Ad-Dammām|الدمام|Dammam;Al-Hufūf|الهفوف والمبرز|Hofuf;Tabūk|تبوك|Tabuk;Buraydah|بريدة|Buraydah
Aṭ-Ṭa'if|الطائف|Taif;Khamīs Mushaīṭ|خميس مشيط|Khamis Mushait;Al-Jubaīl|الجبيل|Jubail;Ḥā'il|حائل|Hail;Al-Khubar|الخبر|Khobar;Ḥafar al-Bāṭin|حفر الباطن|;Najrān|نجران|Najran;Abhā|أبها|Abha;Yanbu' al-Baḥr|ينبع|Yanbu
Al-Kharj|الخرج|Al-Saih [ ar ];Sakākā|سكاكا|;'Ar'ar|عرعر|Arar;'Unaīzah|عنيزة|Unaizah;Jīzān|جازان|Jizan;Al-Qurayyāt|القريات|Qurayyat;Aẓ-Ẓahrān|الظهران|Dhahran;Bīshah|بيشة|;Muḥā'yil|محايل عسير|;Al-Bāḥah|الباحة|Al-Baha
Sharūrah|شرورة|;Al-Qaṭīf|القطيف|Qatif;Ad-Dawādmī|الدوادمي|Dawadmi;Saīhāt|سيهات|Saihat;Al-Majma'ah|المجمعة|Majmaah;Az-Zulfī|الزلفي|Al-Zulfi;Ad-Dir'iyah|الدرعية|;'Afïf|عفيف|;Buqayq|بقيق|;Al-Qunfudhah|القنفذة|Al-Qunfudhah
Al-Bukayriyah|البكيرية|;Al-Wajh|الوجه|;Baljurashī|بلجرشي|;Al-Midhnab|المذنب|;Shaqrā'|شقراء|;Taymā'|تيماء|;Ḥaql|حقل|;An-Nimāṣ|النماص|;Al-Līth|الليث|"""
for k, n, *x in lst(CI):
    v = cp[k]; w = wp[x[0]] if x and x[0] else None
    if w and not near(v, w, .02): skip('city', n, '%s ضد %s' % (v, w)); continue
    add('city', slug(x[0] if x and x[0] else k), n, v, '🏙️', cs, '2022', k, w)
KSA = "Jeddah|جدة;Makkah|مكة المكرمة;Madinah|المدينة المنورة;Dammam|الدمام;Buraydah|بريدة;Ta'if|الطائف;Tabuk|تبوك;Ha'il|حائل;Najran|نجران;Al Kharj|الخرج;Khamis Mushait|خميس مشيط;Al Hufuf|الهفوف;Hafar Al-Batin|حفر الباطن;Al Jubayl|الجبيل;Abha|أبها;Yanbu|ينبع;Unaizah|عنيزة;Arar|عرعر;Sakakah|سكاكا;Az Zulfi|الزلفي;Bishah|بيشة;Jizan|جازان;Qurayyat|القريات;Al Bahah|الباحة;Ad Dawadimi|الدوادمي;Al Khafji|الخفجي;Umluj|أملج;Al-`Ula|العلا;Shaqra|شقراء;Layla|الأفلاج (ليلى);Rabigh|رابغ;Tayma'|تيماء;Afif|عفيف"
for k, n in lst(KSA):
    r = next(r for r in geo if r[8] == 'SA' and r[2] == k); add('kdist', slug(k), n, km(r), '🚗', gs, r[18][:4], k)
def wtab(metric, page, i, kc, vc, names, emoji, asof=None, fk=lambda s: s, sname='ويكيبيديا', check=None, val=num):
    u = W + page; s = src(perma(u), sname, u); d = {}
    for r in tables(u)[i][1][1:]:
        if len(r) > max(kc, vc): d.setdefault(fk(r[kc]), r)
    for k, n, *e in lst(names):
        if k not in d: bad('missing %s in %s' % (k, page)); continue
        r = d[k]
        try: v = val(r[vc])
        except (ValueError, IndexError, AttributeError) as x: bad('%s: %s %s' % (k, x, r)); continue
        why = check and check(k, r, v)
        if why: skip(metric, n, why); continue
        add(metric, slug(k), n, v, e[0] if e else emoji, s, asof or get(u)[1][:4], k)
wtab('tower', 'List_of_tallest_buildings_in_Saudi_Arabia', 0, 1, 4, """Makkah Royal Clock Tower|برج الساعة بمكة|🕰️;Public Investment Fund Tower|برج صندوق الاستثمارات العامة;Burj Rafal|برج رافال;Kingdom Centre|برج المملكة;Al Faisaliah Tower|برج الفيصلية;Riyad Bank Tower|برج بنك الرياض (كافد)
Tamkeen Tower|برج تمكين;Jeddah TV Tower|برج تلفزيون جدة|📡;Al Majdoul Tower|برج المجدول;SNB Head Office|مقر البنك الأهلي السعودي بجدة;Golden Tower|البرج الذهبي بجدة;Al Rajhi Bank Tower|برج مصرف الراجحي;Tadawul Tower|برج تداول
Al Nakheel Tower|برج النخيل;Riyadh TV Tower|برج تلفزيون الرياض|📡;King's Road Tower|برج طريق الملك بجدة;Aramco Tower|برج أرامكو;Hamad Tower|برج حمد""", '🏗️')

# ───── كورة ─────
CAPX = {}   # سعة الملعب بصفحة النادي نفسه، للمطابقة (أكثر من ١٪ فرق = ينشال)
def ibox(page):
    d = get(W + page)[0]; i = d.index(b'infobox'); return BeautifulSoup(d[max(0, d.rfind(b'<table', 0, i)):i + 160000], 'lxml').select_one('table.infobox').find_all('tr')
def infobox(page):
    out = {}
    for r in ibox(page):
        th, td = r.find('th'), r.find('td')
        if th and td: out.setdefault(th.get_text(' ', strip=True), cell(td))
    return out
for k, p in lst("Anfield|Liverpool_F.C.;Emirates Stadium|Arsenal_F.C.;Stamford Bridge|Chelsea_F.C.;Allianz Stadium|Juventus_FC;Allianz Arena|FC_Bayern_Munich;Signal Iduna Park|Borussia_Dortmund;Old Trafford|Manchester_United_F.C.;Etihad Stadium|Manchester_City_F.C.;Parc des Princes|Paris_Saint-Germain_FC;La Bombonera|Boca_Juniors;Estadio Santiago Bernabéu|Real_Madrid_CF;Riyadh Air Metropolitano|Atl%C3%A9tico_Madrid"):
    CAPX[k] = num(infobox(p)['Capacity'])
strip = lambda s: re.sub(r'\s*[♦♠†]\s*$', '', s).strip()
def capx(k, r, v):
    if k in CAPX and not near(v, CAPX[k], .01): return '%s ضد صفحة النادي %s' % (v, CAPX[k])
wtab('stad', 'List_of_association_football_stadiums_by_capacity', 1, 1, 2, """FNB Stadium|سوكر سيتي (جوهانسبرغ);Wembley Stadium|ويمبلي (لندن);Lusail Stadium|استاد لوسيل (قطر);Estadio Azteca|أزتيكا (المكسيك);Borg El-Arab Stadium|برج العرب (الإسكندرية);Estadio Santiago Bernabéu|سانتياغو برنابيو (ريال مدريد)
Signal Iduna Park|سيغنال إيدونا بارك (دورتموند);Stade de France|ستاد دو فرانس (باريس);Stadio Giuseppe Meazza|سان سيرو (ميلانو);Beijing National Stadium|عش الطائر (بكين);Maracanã|ماراكانا (البرازيل);Azadi Stadium|آزادي (طهران);Old Trafford|أولد ترافورد (مان يونايتد)
Allianz Arena|أليانز أرينا (بايرن ميونخ);Cairo International Stadium|استاد القاهرة الدولي;Stadio Olimpico|الأولمبيكو (روما);Riyadh Air Metropolitano|ميتروبوليتانو (أتلتيكو مدريد);Orange Vélodrome|فيلودروم (مارسيليا);Stade Mohammed V|محمد الخامس (الدار البيضاء)
Basra International Stadium|ملعب البصرة الدولي;Tottenham Hotspur Stadium|ملعب توتنهام;Anfield|أنفيلد (ليفربول);Celtic Park|سلتيك بارك (غلاسكو);Emirates Stadium|ملعب الإمارات (أرسنال);Al-Bayt Stadium|استاد البيت (قطر);Jaber al-Ahmad International Stadium|استاد جابر الأحمد (الكويت)
Hammadi Agrebi Stadium|رادس (تونس);La Bombonera|لا بومبونيرا (بوكا جونيورز);Etihad Stadium|ملعب الاتحاد (مان سيتي);Johan Cruijff Arena|يوهان كرويف أرينا (أياكس);Stadio Diego Armando Maradona|دييغو مارادونا (نابولي);San Mamés|سان ماميس (بلباو);St. James' Park|سانت جيمس بارك (نيوكاسل)
Estádio do Dragão|الدراغاو (بورتو);Mestalla|ميستايا (فالنسيا);Zayed Sports City Stadium|مدينة زايد الرياضية (أبوظبي);Villa Park|فيلا بارك (أستون فيلا);Allianz Stadium|أليانز ستاديوم (يوفنتوس);Stamford Bridge|ستامفورد بريدج (تشيلسي)
Al-Janoub Stadium|استاد الجنوب (قطر);Al-Thumama Stadium|استاد الثمامة (قطر)""", '🏟️', fk=strip, check=capx)
def arabia(names):
    u = W + 'List_of_football_stadiums_in_Saudi_Arabia'; s = src(perma(u), 'ويكيبيديا', u); rows = tables(u)[0][1][1:]
    for k, city, n in lst(names):
        r = [r for r in rows if r[2] == k and r[4] == city]
        if len(r) != 1: bad('stadium %s %d' % (k, len(r))); continue
        add('stad', slug(k + '-' + city), n, num(r[0][3]), '🏟️', s, get(u)[1][:4], k)
arabia("""King Abdulaziz Sports City Stadium|Mecca|مدينة الملك عبدالعزيز الرياضية (مكة);Prince Abdullah Al-Faisal Sports City Stadium|Jeddah|ملعب الأمير عبدالله الفيصل (جدة);Prince Mohamed bin Fahd Stadium|Dammam|ملعب الأمير محمد بن فهد (الدمام)
King Abdullah Sports City Stadium|Buraidah|مدينة الملك عبدالله الرياضية (بريدة);King Fahd Sports City Stadium|Taif|مدينة الملك فهد الرياضية (الطائف)""")
T = lambda v: num(v) if re.match(r'\d', v) else 0
# ألقاب الأندية السعودية مو هنا عمداً: توثيق البطولات مختلف عليه (تنضاف من لوحة المحتوى لو اعتمد رقم رسمي)
wtab('title', 'List_of_English_football_champions', 1, 1, 2, 'Liverpool|ليفربول;Manchester United|مانشستر يونايتد;Arsenal|أرسنال;Manchester City|مانشستر سيتي;Everton|إيفرتون;Aston Villa|أستون فيلا;Chelsea|تشيلسي;Newcastle United|نيوكاسل;Leeds United|ليدز يونايتد;Tottenham Hotspur|توتنهام', '🏆')
wtab('title', 'La_Liga', 6, 1, 2, 'Real Madrid|ريال مدريد;Barcelona|برشلونة;Atlético Madrid|أتلتيكو مدريد;Athletic Bilbao|أتلتيك بلباو;Valencia|فالنسيا;Real Sociedad|ريال سوسيداد', '🏆')
wtab('title', 'Serie_A', 7, 0, 1, 'Juventus|يوفنتوس;Inter Milan|إنتر ميلان;AC Milan|ميلان;Genoa|جنوى;Napoli|نابولي;Roma|روما;Lazio|لاتسيو', '🏆')
wtab('title', 'List_of_German_football_champions', 7, 0, 1, 'Bayern Munich|بايرن ميونخ;Borussia Dortmund|بوروسيا دورتموند;Schalke 04|شالكه;Hamburger SV|هامبورغ;VfB Stuttgart|شتوتغارت;Werder Bremen|فيردر بريمن;1. FC Köln|كولن', '🏆')
wtab('title', 'Ligue_1', 2, 0, 1, 'Paris Saint-Germain|باريس سان جيرمان;Saint-Étienne|سانت إيتيان;Marseille|مارسيليا;Monaco|موناكو;Lyon|ليون;Bordeaux|بوردو;Lille|ليل', '🏆')
wtab('title', 'Egyptian_Premier_League', 4, 0, 1, 'Al Ahly SC|الأهلي المصري;Zamalek SC|الزمالك;Ismaily SC|الإسماعيلي', '🏆')
# الأهداف الدولية: اللي انتهت مسيرتهم الدولية بس، عشان الرقم ما يتغيّر
def ended(k, r, v):
    if not re.search(r'\d{4}–\d{4}$', r[7]): return 'لسه يلعب دولي (%s)' % r[7]
wtab('goal', 'List_of_men%27s_footballers_with_50_or_more_international_goals', 1, 1, 4, """Cristiano Ronaldo|كريستيانو رونالدو;Lionel Messi|ليونيل ميسي;Ali Daei|علي دائي;Sunil Chhetri|سونيل تشيتري (الهند);Romelu Lukaku|روميلو لوكاكو;Ali Mabkhout|علي مبخوت;Ferenc Puskás|بوشكاش;Neymar|نيمار;Hussein Saeed|حسين سعيد (العراق);Pelé|بيليه
Bashar Abdullah|بشار عبدالله (الكويت);Edin Džeko|إدين دجيكو;Majed Abdullah|ماجد عبدالله;Miroslav Klose|ميروسلاف كلوزه;Luis Suárez|لويس سواريز;Hossam Hassan|حسام حسن;Gerd Müller|غيرد مولر;Robbie Keane|روبي كين;Didier Drogba|دروغبا
Jasem Al-Huwaidi|جاسم الهويدي;Ronaldo|رونالدو الظاهرة;Zlatan Ibrahimović|إبراهيموفيتش;David Villa|ديفيد فيا;Edinson Cavani|كافاني;Olivier Giroud|جيرو;Younis Mahmoud|يونس محمود;Gabriel Batistuta|باتيستوتا;Samuel Eto'o|إيتو;Bader Al-Mutawa|بدر المطوع
Romário|روماريو;Wayne Rooney|واين روني;Adnan Al Talyani|عدنان الطلياني;Thierry Henry|تييري هنري;Robin van Persie|فان بيرسي;Tim Cahill|تيم كاهيل;Hakan Şükür|هاكان شوكور""", '⚽', check=ended)
wtab('goal', 'Saudi_Arabia_national_football_team', 6, 1, 2, "Sami Al-Jaber|سامي الجابر;Yasser Al-Qahtani|ياسر القحطاني;Obeid Al-Dosari|عبيد الدوسري;Talal Al-Meshal|طلال المشعل;Mohammad Al-Sahlawi|محمد السهلاوي;Khaled Al-Muwallid|خالد المولد;Hamzah Idris|حمزة إدريس;Fahad Al-Mehallel|فهد المهلل", '⚽')
def caps(names):
    for p, team, n in lst(names):
        u = W + p; on, got = False, None
        for r in ibox(p):
            t = cell(r)
            if 'International career' in t: on = True; continue
            m = on and re.match(r'(\d{4})\s*–\s*(\d{4})\s+%s\s+\d+\s*\(\s*(\d+)\s*\)' % re.escape(team), t)
            if m: got = int(m.group(3)); break
        if got is None: bad('caps ' + p); continue
        add('goal', slug(urllib.request.unquote(p)), n, got, '⚽', src(perma(u), 'ويكيبيديا', u), get(u)[1][:4], team)
caps("""Zinedine_Zidane|France|زيدان;Ronaldinho|Brazil|رونالدينيو;Diego_Maradona|Argentina|مارادونا;Kak%C3%A1|Brazil|كاكا;Andr%C3%A9s_Iniesta|Spain|إنييستا;David_Beckham|England|ديفيد بيكهام;Sergio_Ramos|Spain|سيرجيو راموس;Karim_Benzema|France|كريم بنزيما;Arjen_Robben|Netherlands|روبن
Mesut_%C3%96zil|Germany|مسعود أوزيل;Fernando_Torres|Spain|فرناندو توريس;Riyad_Mahrez|Algeria|رياض محرز;Roberto_Baggio|Italy|روبرتو باجيو;Marco_van_Basten|Netherlands|فان باستن;Steven_Gerrard|England|جيرارد;Frank_Lampard|England|لامبارد;Antoine_Griezmann|France|غريزمان;Eden_Hazard|Belgium|هازارد;Roberto_Carlos|Brazil|روبرتو كارلوس""")
for p, n, e in lst("""Al-Hilal_SFC|الهلال|💙;Al-Nassr_FC|النصر|💛;Al-Ittihad_Club_(Jeddah)|الاتحاد|💛;Al-Ahli_Saudi_FC|الأهلي السعودي|💚;Al_Shabab_FC_(Riyadh)|الشباب|🤍;Ettifaq_FC|الاتفاق|💚;Al-Qadsiah_FC|القادسية|💛;Al-Taawoun_FC|التعاون|💛;Al-Fateh_SC|الفتح|💙;Damac_FC|ضمك|❤️;Al-Raed_FC|الرائد|❤️
Real_Madrid_CF|ريال مدريد|⚽;FC_Barcelona|برشلونة|⚽;Atl%C3%A9tico_Madrid|أتلتيكو مدريد|⚽;Liverpool_F.C.|ليفربول|⚽;Manchester_United_F.C.|مانشستر يونايتد|⚽;Arsenal_F.C.|أرسنال|⚽;Chelsea_F.C.|تشيلسي|⚽;Juventus_FC|يوفنتوس|⚽;AC_Milan|ميلان|⚽;Inter_Milan|إنتر ميلان|⚽;FC_Bayern_Munich|بايرن ميونخ|⚽
Borussia_Dortmund|بوروسيا دورتموند|⚽;Paris_Saint-Germain_FC|باريس سان جيرمان|⚽;AFC_Ajax|أياكس|⚽;Al_Ahly_SC|الأهلي المصري|⚽;Zamalek_SC|الزمالك|⚽;Boca_Juniors|بوكا جونيورز|⚽;Al_Ain_FC|العين الإماراتي|⚽;Al_Sadd_SC|السد القطري|⚽;Inter_Miami_CF|إنتر ميامي|⚽;RB_Leipzig|لايبزيغ|⚽
Santos_FC|سانتوس|⚽;Wydad_AC|الوداد|⚽;Raja_CA|الرجاء|⚽;Esp%C3%A9rance_Sportive_de_Tunis|الترجي|⚽;Galatasaray_S.K._(football)|غلطة سراي|⚽"""):
    u = W + p; m = re.search(r'\b(1[89]\d\d|20\d\d)\b', infobox(p)['Founded'])
    add('club', slug(urllib.request.unquote(p)), n, int(m.group(1)), e, src(perma(u), 'ويكيبيديا', u), get(u)[1][:4], infobox(p)['Founded'][:60])

# ───── أفلام وألعاب ─────
fu, au = 'List_of_highest-grossing_films', 'List_of_highest-grossing_animated_films'
ANI = {}
for r in tables(W + au)[0][1][1:]:
    if len(r) > 3 and '$' in r[3]: ANI.setdefault(r[2].replace('Frozen II', 'Frozen 2') + '|' + r[4], num(r[3].split('$')[1]))
def money(s): return num(s.split('$')[1])
def film(k, r, v):
    a = ANI.get(k + '|' + r[4])
    if a and not near(a, v, .01): return '%s ضد %s' % (v, a)
wtab('gross', fu, 0, 2, 3, """Avatar|أفاتار|💙;Avatar: The Way of Water|أفاتار: طريق الماء|🌊;Titanic|تايتانك|🚢;Ne Zha 2|ني تشا 2|🐉;Star Wars: The Force Awakens|ستار وورز: صحوة القوة|🌌;Avengers: Infinity War|أفنجرز: إنفينيتي وور|🦸;Spider-Man: No Way Home|سبايدرمان: نو واي هوم|🕷️
Zootopia 2|زوتوبيا 2|🦊;Inside Out 2|إنسايد آوت 2|😄;Jurassic World|جوراسيك وورلد|🦖;The Lion King|الأسد الملك (النسخة الواقعية)|🦁;The Avengers|أفنجرز (الجزء الأول)|🦸;Furious 7|فاست آند فيوريوس 7|🏎️;Top Gun: Maverick|توب قن: مافريك|✈️;Avatar: Fire and Ash|أفاتار: نار ورماد|🔥
Frozen 2|فروزن 2|❄️;Barbie|باربي|👛;The Super Mario Bros. Movie|فيلم سوبر ماريو بروس|🍄;Black Panther|بلاك بانثر|🐾;Frozen|فروزن|❄️;Beauty and the Beast|الجميلة والوحش (النسخة الواقعية)|🌹;Incredibles 2|الخارقون 2|🦸;Iron Man 3|آيرون مان 3|🤖;Minions|مينيونز|🍌
Captain America: Civil War|كابتن أمريكا: سيفل وور|🛡️;Aquaman|أكوامان|🔱;Spider-Man: Far From Home|سبايدرمان: فار فروم هوم|🕷️;Captain Marvel|كابتن مارفل|🌟;The Dark Knight Rises|باتمان: نهوض فارس الظلام|🦇;Toy Story 4|توي ستوري 4|🤠;Toy Story 3|توي ستوري 3|🤠;Moana 2|موانا 2|🌺""", '🎬', val=money, check=film)   # † = لسه بالسينما، رقمه يتغيّر: ما ينحط
wtab('gross', au, 0, 2, 3, """Despicable Me 3|ديسبيكبل مي 3|🍌;Finding Dory|البحث عن دوري|🐠;Zootopia|زوتوبيا|🦊;Despicable Me 2|ديسبيكبل مي 2|🍌;Finding Nemo|البحث عن نيمو|🐠;Shrek 2|شريك 2|🟢;Inside Out|إنسايد آوت|😄;Coco|كوكو|🎸;Shrek the Third|شريك 3|🟢;Monsters University|جامعة المرعبين المحدودة|👹
Up|أب (بيت البالونات)|🎈;Kung Fu Panda 2|كونغ فو باندا 2|🐼;Big Hero 6|بيق هيرو 6|🤖;Moana|موانا|🌺;Sing|سينق|🎤;Kung Fu Panda|كونغ فو باندا|🐼;The Incredibles|الخارقون|🦸;Ratatouille|خلطبيطة بالصلصة|🐭;Tangled|تانقلد (رابونزل)|💇;The Croods|عائلة كرودز|🪨;Monsters, Inc.|شركة المرعبين المحدودة|👹""", '🎬', val=money)
year = lambda s: int(re.search(r'\b(19|20)\d\d\b', s).group(0))
wtab('fyear', 'List_of_Pixar_films', 0, 1, 2, "Toy Story|توي ستوري|🤠;Toy Story 2|توي ستوري 2|🤠;Monsters, Inc.|شركة المرعبين المحدودة|👹;Finding Nemo|البحث عن نيمو|🐠;The Incredibles|الخارقون|🦸;Cars|كارز (السيارات)|🏎️;Ratatouille|خلطبيطة بالصلصة|🐭;WALL-E|وول-إي|🤖;Up|أب (بيت البالونات)|🎈;Toy Story 3|توي ستوري 3|🤠;Brave|بريف (الأميرة ميريدا)|🏹;Monsters University|جامعة المرعبين المحدودة|👹;Inside Out|إنسايد آوت|😄;Finding Dory|البحث عن دوري|🐠;Coco|كوكو|🎸;Incredibles 2|الخارقون 2|🦸;Toy Story 4|توي ستوري 4|🤠;Luca|لوكا|🛵;Inside Out 2|إنسايد آوت 2|😄", '🎬', val=year)
wtab('fyear', 'List_of_Walt_Disney_Animation_Studios_films', 0, 0, 1, """Snow White and the Seven Dwarfs|سنو وايت والأقزام السبعة (الكرتون الأصلي)|🍎;Pinocchio|بينوكيو (الكرتون الأصلي)|🤥;Dumbo|دمبو (الكرتون الأصلي)|🐘;Bambi|بامبي|🦌;Cinderella|سندريلا (الكرتون الأصلي)|👠;Alice in Wonderland|أليس في بلاد العجائب (الكرتون الأصلي)|🐇;Peter Pan|بيتر بان (الكرتون الأصلي)|🧚
Sleeping Beauty|الجميلة النائمة|👸;One Hundred and One Dalmatians|١٠١ كلب مرقّط (الكرتون الأصلي)|🐶;The Jungle Book|كتاب الأدغال (الكرتون الأصلي)|🐻;Robin Hood|روبن هود (كرتون ديزني)|🦊;The Little Mermaid|حورية البحر (الكرتون الأصلي)|🧜;Beauty and the Beast|الجميلة والوحش (الكرتون الأصلي)|🌹;Aladdin|علاء الدين (الكرتون الأصلي)|🧞
The Lion King|الأسد الملك (الكرتون الأصلي)|🦁;Pocahontas|بوكاهونتاس|🍂;Hercules|هرقل (كرتون ديزني)|💪;Mulan|مولان (الكرتون الأصلي)|⚔️;Tarzan|طرزان (كرتون ديزني)|🦍;Lilo & Stitch|ليلو وستيتش (الكرتون الأصلي)|👽;Tangled|تانقلد (رابونزل)|💇;Wreck-It Ralph|رالف المدمّر|🕹️;Frozen|فروزن|❄️;Big Hero 6|بيق هيرو 6|🤖
Zootopia|زوتوبيا|🦊;Moana|موانا|🌺;Frozen 2|فروزن 2|❄️;Encanto|إنكانتو|🦋;Moana 2|موانا 2|🌺;Zootopia 2|زوتوبيا 2|🦊""", '🎬', val=year)
wtab('fyear', fu, 0, 2, 4, "Avatar|أفاتار|💙;Titanic|تايتانك|🚢;Avengers: Endgame|أفنجرز: إندقيم|🦸;The Avengers|أفنجرز (الجزء الأول)|🦸;Barbie|باربي|👛;Jurassic World|جوراسيك وورلد|🦖;Top Gun: Maverick|توب قن: مافريك|✈️;Iron Man 3|آيرون مان 3|🤖;The Super Mario Bros. Movie|فيلم سوبر ماريو بروس|🍄;Minions|مينيونز|🍌", '🎬', fk=lambda s: re.sub(r'\s*†$', '', s), val=year)
wtab('fyear', au, 0, 2, 4, "Shrek 2|شريك 2|🟢;Kung Fu Panda|كونغ فو باندا|🐼;Sing|سينق|🎤;The Croods|عائلة كرودز|🪨", '🎬', val=year)
GAMES = """Tetris|تتريس|🧱;Minecraft|ماينكرافت|⛏️;Wii Sports|وي سبورتس|🎳;Mario Kart 8 / Deluxe|ماريو كارت 8|🏎️;PUBG: Battlegrounds|ببجي|🪂;Terraria|تيراريا|🌳;Super Mario Bros.|سوبر ماريو بروس (الأصلية)|🍄;Human: Fall Flat|هيومن فول فلات|🤸;Animal Crossing: New Horizons|أنيمال كروسنق: نيو هورايزنز|🏝️;Stardew Valley|ستارديو فالي|🌾
Pokémon Red / Blue / Yellow|بوكيمون الأحمر والأزرق والأصفر|⚡;Wii Fit / Plus|وي فيت|🧘;Sonic the Hedgehog|سونيك (الأصلية)|🦔;Hogwarts Legacy|هوقوورتس ليقاسي|🪄;Super Smash Bros. Ultimate|سوبر سماش بروس ألتميت|🥊;Mario Kart Wii|ماريو كارت وي|🏁;The Legend of Zelda: Breath of the Wild|زيلدا: بريث أوف ذا وايلد|🗡️;Wii Sports Resort|وي سبورتس ريزورت|🏖️
Super Mario Odyssey|سوبر ماريو أوديسي|🎩;New Super Mario Bros.|نيو سوبر ماريو بروس (دي إس)|🍄;Monster Hunter: World|مونستر هنتر: وورلد|🐲;New Super Mario Bros. Wii|نيو سوبر ماريو بروس وي|🍄;Pokémon Gold / Silver / Crystal|بوكيمون الذهبي والفضي|⚡;It Takes Two|إت تيكس تو|👫;Elden Ring|إلدن رينق|💍;Pokémon Scarlet / Violet|بوكيمون سكارليت وفايوليت|⚡;Duck Hunt|دك هنت (صيد البط)|🦆;Wii Play|وي بلاي|🎮;Pokémon Sword / Shield|بوكيمون سورد وشيلد|⚡"""
gm = lambda v: round(num(v) * 1e6)
wtab('sale', 'List_of_best-selling_video_games', 0, 1, 2, GAMES.replace('|تتريس|', '|تتريس (كل نسخها)|'), '🎮', val=gm)
wtab('gyear', 'List_of_best-selling_video_games', 0, 1, 5, ';'.join(g for g in GAMES.split(';') if g.split('|')[0] not in ('Tetris', 'Minecraft')),  # سنتهم مختلف عليها (تجريبي/رسمي)
     '🎮', val=year)

# ───── حيوانات وطبيعة ─────
AN, PT = 'https://genomics.senescence.info/species/dataset.zip', 'https://esapubs.org/archive/ecol/E090/184/PanTHERIA_1-0_WR05_Aug2008.txt'
an = {r['Genus'] + ' ' + r['Species']: r for r in csv.DictReader(io.StringIO(zipfile.ZipFile(io.BytesIO(get(AN)[0])).read('anage_data.txt').decode('utf-8', 'replace')), delimiter='\t')}
pt = {r['MSW05_Binomial']: float(r['5-1_AdultBodyMass_g']) for r in csv.DictReader(io.StringIO(get(PT)[0].decode('latin1')), delimiter='\t')}
s = src('https://genomics.senescence.info/species/', 'قاعدة AnAge (الإصدار 15)', AN)
def beast(metric, names):
    for sp, n, e in lst(names):
        r = an[sp]
        if metric == 'mass':
            v = float(r['Adult weight (g)']) / 1000; p = pt.get(sp, 0) / 1000
            if r['Class'] == 'Mammalia' and not (p > 0 and near(v, p, .3)): skip('mass', n, 'AnAge %s ضد PanTHERIA %s كيلو' % (v, round(p, 2))); continue
            v = round(v, 4); add('mass', slug(sp), n, int(v) if v == int(v) else v, e, s, '2023', sp, round(p, 3) or None)
        else:
            if r['Data quality'] not in ('high', 'acceptable'): skip('life', n, 'جودة البيانات ' + r['Data quality']); continue
            v = float(r['Maximum longevity (yrs)']); add('life', slug(sp), n, int(v) if v == int(v) else v, e, s, '2023', sp)
beast('mass', """Balaenoptera musculus|الحوت الأزرق|🐋;Megaptera novaeangliae|الحوت الأحدب|🐋;Delphinapterus leucas|الحوت الأبيض (بيلوغا)|🐳;Loxodonta africana|الفيل الأفريقي|🐘;Elephas maximus|الفيل الآسيوي|🐘;Ceratotherium simum|وحيد القرن الأبيض|🦏;Giraffa camelopardalis|الزرافة|🦒;Panthera leo|الأسد|🦁;Panthera pardus|النمر المرقّط (الليوبارد)|🐆
Acinonyx jubatus|الفهد|🐆;Ursus maritimus|الدب القطبي|🐻‍❄️;Ailuropoda melanoleuca|الباندا|🐼;Vulpes vulpes|الثعلب الأحمر|🦊;Vulpes zerda|ثعلب الفنك|🦊;Equus asinus|الحمار|🫏;Camelus dromedarius|الجمل العربي|🐪;Camelus bactrianus|الجمل أبو سنامين|🐫;Bos taurus|البقرة|🐄;Capra hircus|الماعز|🐐;Oryctolagus cuniculus|الأرنب|🐇
Rattus norvegicus|الفار البني (الجرذ)|🐀;Pan troglodytes|الشمبانزي|🐒;Gorilla gorilla|الغوريلا|🦍;Pongo pygmaeus|إنسان الغاب|🦧;Phascolarctos cinereus|الكوالا|🐨;Macropus rufus|الكنغر الأحمر|🦘;Gazella gazella|غزال الجبل|🦌;Bison bison|البيسون الأمريكي|🦬;Rangifer tarandus|الرنة|🦌;Procyon lotor|الراكون|🦝;Erinaceus europaeus|القنفذ|🦔
Hyaena hyaena|الضبع المخطط|🐾;Panthera onca|الجاكوار|🐆;Capra nubiana|الوعل النوبي|🐐;Dugong dugon|بقرة البحر (الأطوم)|🌊;Suricata suricatta|السرقاط (ميركات)|🐾;Syncerus caffer|الجاموس الأفريقي|🐃;Hippopotamus amphibius|فرس النهر|🦛;Oryx leucoryx|المها العربي|🦌
Struthio camelus|النعامة|🐦;Aptenodytes forsteri|البطريق الإمبراطور|🐧;Phoenicopterus roseus|الفلامنجو|🦩;Aquila chrysaetos|العقاب الذهبي|🦅;Falco peregrinus|صقر الشاهين|🦅;Corvus corax|الغراب|🐦‍⬛;Columba livia|الحمام|🕊️;Rhincodon typus|قرش الحوت|🦈""")
beast('life', """Balaena mysticetus|حوت البوهيد|🐋;Homo sapiens|الإنسان|🧑;Chelonoidis nigra|سلحفاة غالاباغوس|🐢;Aldabrachelys gigantea|سلحفاة ألدابرا العملاقة|🐢;Balaenoptera musculus|الحوت الأزرق|🐋;Somniosus microcephalus|قرش غرينلاند|🦈;Loxodonta africana|الفيل الأفريقي|🐘;Elephas maximus|الفيل الآسيوي|🐘;Orcinus orca|الحوت القاتل (الأوركا)|🐋
Gorilla gorilla|الغوريلا|🦍;Pan troglodytes|الشمبانزي|🐒;Hippopotamus amphibius|فرس النهر|🦛;Corvus corax|الغراب|🐦‍⬛;Aquila chrysaetos|العقاب الذهبي|🦅;Ursus maritimus|الدب القطبي|🐻‍❄️;Ursus arctos|الدب البني|🐻;Giraffa camelopardalis|الزرافة|🦒;Ailuropoda melanoleuca|الباندا|🐼;Equus caballus|الحصان|🐎;Equus asinus|الحمار|🫏
Camelus dromedarius|الجمل العربي|🐪;Panthera leo|الأسد|🦁;Panthera tigris|الببر (النمر المخطط)|🐅;Acinonyx jubatus|الفهد|🐆;Mus musculus|الفار المنزلي|🐁;Mesocricetus auratus|الهامستر|🐹;Macropus rufus|الكنغر الأحمر|🦘;Phascolarctos cinereus|الكوالا|🐨;Struthio camelus|النعامة|🐦;Phoenicopterus roseus|الفلامنجو|🦩
Vulpes vulpes|الثعلب الأحمر|🦊;Vulpes zerda|ثعلب الفنك|🦊;Canis lupus|الذئب|🐺;Tursiops truncatus|الدولفين|🐬;Alligator mississippiensis|التمساح الأمريكي|🐊;Crocodylus niloticus|تمساح النيل|🐊;Chelonia mydas|السلحفاة الخضراء البحرية|🐢;Falco peregrinus|صقر الشاهين|🦅;Columba livia|الحمام|🕊️;Passer domesticus|العصفور الدوري|🐦
Ovis aries|الخروف|🐑;Capra hircus|الماعز|🐐;Suricata suricatta|السرقاط (ميركات)|🐾;Erinaceus europaeus|القنفذ|🦔;Procyon lotor|الراكون|🦝;Sciurus vulgaris|السنجاب الأحمر|🐿️;Oryx leucoryx|المها العربي|🦌;Capra nubiana|الوعل النوبي|🐐;Papio hamadryas|قرد البابون (الرُّبّاح)|🐒;Ceratotherium simum|وحيد القرن الأبيض|🦏;Apis mellifera|ملكة النحل|🐝;Gazella gazella|غزال الجبل|🦌""")
def speed(names):
    u = W + 'Fastest_animals'; s = src(perma(u), 'ويكيبيديا', u); d = {}
    for h, rows in tables(u):
        if h in ('Birds', 'Mammals', 'Reptiles', 'Fish'):
            for r in rows[1:]: d.setdefault(re.sub(r'\s*\(.*$', '', r[0]).strip(), r[1])
    for k, n, e in lst(names):
        if k not in d or re.search(r'dubious|citation', d[k]): bad('speed ' + k); continue
        t = d[k]
        m = re.search(r'(?:([\d.]+)[–-])?([\d.]+) km/h', t); v = float(m.group(2)); add('speed', slug(k), n, int(v) if v == int(v) else v, e, s, get(u)[1][:4], k + ' ' + t[:44])
speed("""Peregrine falcon|صقر الشاهين (وهو ينقض)|🦅;Golden eagle|العقاب الذهبي (وهو ينقض)|🦅;Gyrfalcon|صقر الجير (وهو ينقض)|🦅;Rock dove|الحمام الزاجل|🕊️;Anna's hummingbird|الطائر الطنان|🐦;Emu|طائر الإيمو|🐦;Cheetah|الفهد|🐆;Springbok|غزال سبرينغبوك|🦌;Thomson's gazelle|غزال طومسون|🦌;Domestic Horse|الحصان|🐎;Wildebeest|النو|🐂
Hare|الأرنب البري|🐇;Lion|الأسد|🦁;African wild dog|الكلب البري الأفريقي|🐕;Kangaroo|الكنغر|🦘;Zebra|الحمار الوحشي|🦓;Coyote|القيوط|🐺;Tiger|الببر (النمر المخطط)|🐅;Giraffe|الزرافة|🦒;Hyena|الضبع|🐾;Orca|الحوت القاتل (الأوركا)|🐋;African buffalo|الجاموس الأفريقي|🐃;Blue whale|الحوت الأزرق|🐋;Bottlenose dolphin|الدولفين|🐬
Hippopotamus|فرس النهر|🦛;Asian elephant|الفيل الآسيوي|🐘;Raccoon|الراكون|🦝;Komodo dragon|تنين الكومودو|🦎;Great white shark|القرش الأبيض|🦈;Warthog|الخنزير الوحشي|🐗;Green Iguana|الإغوانا الخضراء|🦎""".replace(';Warthog|الخنزير الوحشي|🐗', ''))
wtab('river', 'List_of_river_systems_by_length', 1, 1, 2, "\n".join("""Nile|النيل;Amazon|الأمازون;Yangtze|اليانغتسي (الصين);Mississippi|المسيسيبي وميزوري (أمريكا);Yenisey|ينيسي (روسيا);Yellow River|النهر الأصفر (الصين);Congo|الكونغو;Amur|آمور;Lena|لينا (روسيا);Mekong|الميكونغ;Niger|النيجر;Murray|موراي ودارلينغ (أستراليا);Volga|الفولغا (روسيا);Shatt al-Arab|الفرات مع شط العرب
Yukon|يوكون (ألاسكا);Indus|السند (باكستان);Danube|الدانوب;Zambezi|زمبيزي;Padma|الغانج (الهند);Ural|الأورال;Dnieper|الدنيبر;Orinoco|أورينوكو (فنزويلا);Tigris|دجلة;Don|الدون (روسيا);Senegal|السنغال;Kızıl River|قيزيل إرماق (تركيا);Rhine|الراين;Elbe|الإلبه (ألمانيا);Loire|اللوار (فرنسا);Tagus|تاجة (إسبانيا والبرتغال);Fraser|فريزر (كندا);Limpopo|ليمبوبو""".split(';')), '🏞️', fk=lambda s: re.split(r'\s+[–-]\s+|\s*\(', s)[0].strip())
MT, d = W + 'List_of_mountains_by_elevation', {}
for h, rows in tables(MT):
    for r in rows[1:]:
        if len(r) > 2: d.setdefault(r[0], []).append(r)
s = src(perma(MT), 'ويكيبيديا', MT)
for k, where, n in lst("""Mount Everest||إيفرست;K2||كي 2 (باكستان);Aconcagua||أكونكاغوا (الأرجنتين);Denali (Mount McKinley)||دينالي (ألاسكا);Mount Kilimanjaro||كليمنجارو (تنزانيا);Mount Elbrus||إلبروس (روسيا);Mount Damavand||دماوند (إيران);Mount Kenya||جبل كينيا;Mount Ararat||أرارات (تركيا);Mont Blanc||مون بلان (فرنسا وإيطاليا)
Matterhorn||ماترهورن (سويسرا);Mauna Kea||ماونا كيا (هاواي);Mount Kinabalu||كينابالو (ماليزيا);Mount Fuji||فوجي (اليابان);Teide||تيدي (جزر الكناري);Mount Etna||بركان إتنا (إيطاليا);Zugspitze||تسوغشبيتسه (ألمانيا);Mount Olympus|Greece|أولمبوس (اليونان);Mount Hermon||جبل الشيخ (سوريا ولبنان);Mount Kosciuszko||كوسيوسكو (أستراليا)
Ben Nevis||بن نيفيس (اسكتلندا);Mount Vesuvius||بركان فيزوف (إيطاليا);Snowdon (Yr Wyddfa)||سنودون (ويلز);Table Mountain||جبل الطاولة (كيب تاون)"""):
    r = [r for r in d.get(k, []) if where in r[-1]]
    if len(r) != 1: bad('mount %s %d' % (k, len(r))); continue
    add('mount', slug(k), n, num(r[0][1]), '⛰️', s, get(MT)[1][:4], k)
SM, d = W + 'List_of_mountains_in_Saudi_Arabia', {}
for h, rows in tables(SM):
    for r in rows[1:]:
        if len(r) > 1: d.setdefault(re.sub(r'\s*\(.*$', '', r[0]).strip(), r)
s = src(perma(SM), 'ويكيبيديا', SM)
for k, n in lst("Jabal Al-Sawda|جبل السودة (عسير);Jabal Al-Lawz|جبل اللوز (تبوك);Jabal Werqaan|جبل ورقان (المدينة);Jabal Radhwa|جبل رضوى (ينبع);Jabal Shamansir|جبل شمنصير (الليث)"):
    if k not in d or '*' in d[k][1]: bad('saudi mount ' + k); continue
    add('mount', slug(k), n, num(d[k][1]), '⛰️', s, get(SM)[1][:4], k)

if BAD: raise SystemExit('ما انلقى بالمصدر:\n  ' + '\n  '.join(BAD))

# ───── الفئات والقياسات ─────
CATS = [['world', 'بلدان', '🌍'], ['ksa', 'ديرتنا', '🌴'], ['ball', 'كورة', '⚽'], ['show', 'أفلام وألعاب', '🎬'], ['wild', 'حيوانات وطبيعة', '🦁']]
# n اسم القياس · h/l كلام الزرّين · q سؤال المقارنة ({b} المخفي، {a} المعروف) · c سؤال «قرّبها» · u الوحدة · y سنوات (بالفرق مو بالنسبة) · m أعلى صعوبة (الأرقام التقديرية ما تصير صعبة)
M = {
 'pop':   dict(c='world', n='عدد السكان', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'area':  dict(c='world', n='المساحة', h='أكبر', l='أصغر', q='مساحة {b} أكبر ولا أصغر من {a}؟', p='كم مساحة {b}؟', u='كم²'),
 'wdist': dict(c='world', n='البعد عن الرياض (خط مستقيم)', h='أبعد', l='أقرب', q='{b} أبعد ولا أقرب للرياض من {a}؟', p='كم كيلو بين الرياض و{b}؟ (خط مستقيم)', u='كم'),
 'city':  dict(c='ksa', n='عدد السكان', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'rpop':  dict(c='ksa', n='عدد سكان المنطقة', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'rarea': dict(c='ksa', n='مساحة المنطقة', h='أكبر', l='أصغر', q='مساحة {b} أكبر ولا أصغر من {a}؟', p='كم مساحة {b}؟', u='كم²'),
 'kdist': dict(c='ksa', n='البعد عن الرياض (خط مستقيم)', h='أبعد', l='أقرب', q='{b} أبعد ولا أقرب للرياض من {a}؟', p='كم كيلو بين الرياض و{b}؟ (خط مستقيم)', u='كم'),
 'tower': dict(c='ksa', n='ارتفاع البرج', h='أعلى', l='أوطى', q='{b} أعلى ولا أوطى من {a}؟', p='كم متر ارتفاع {b}؟', u='م'),
 'stad':  dict(c='ball', n='سعة الملعب', h='أكبر', l='أصغر', q='سعة {b} أكبر ولا أصغر من {a}؟', p='كم متفرج يشيل {b}؟', u='متفرج'),
 'title': dict(c='ball', n='ألقاب الدوري المحلي', h='أكثر', l='أقل', q='ألقاب {b} بالدوري أكثر ولا أقل من {a}؟', p='كم مرة أخذ {b} الدوري؟', u='لقب'),
 'goal':  dict(c='ball', n='الأهداف مع المنتخب', h='أكثر', l='أقل', q='أهداف {b} مع منتخبه أكثر ولا أقل من {a}؟', p='كم هدف سجّل {b} مع منتخبه؟', u='هدف'),
 'club':  dict(c='ball', n='سنة تأسيس النادي', h='أحدث', l='أقدم', q='تأسيس {b} أحدث ولا أقدم من {a}؟', p='أي سنة تأسس {b}؟', u='', y=1),
 'gross': dict(c='show', n='إيرادات الفيلم بالعالم', h='أكثر', l='أقل', q='إيرادات {b} أكثر ولا أقل من {a}؟', p='كم دولار جاب {b}؟', u='دولار'),
 'fyear': dict(c='show', n='سنة نزول الفيلم', h='أحدث', l='أقدم', q='{b} أحدث ولا أقدم من {a}؟', p='أي سنة نزل {b}؟', u='', y=1),
 'sale':  dict(c='show', n='النسخ المباعة من اللعبة', h='أكثر', l='أقل', q='مبيعات {b} أكثر ولا أقل من {a}؟', p='كم نسخة باعت {b}؟', u='نسخة'),
 'gyear': dict(c='show', n='سنة نزول اللعبة', h='أحدث', l='أقدم', q='{b} أحدث ولا أقدم من {a}؟', p='أي سنة نزلت {b}؟', u='', y=1),
 'mass':  dict(c='wild', n='متوسط الوزن', h='أثقل', l='أخف', q='{b} أثقل ولا أخف من {a}؟', p='كم كيلو يوزن {b}؟', u='كيلو', m=2),
 'life':  dict(c='wild', n='أطول عمر مسجّل', h='أطول', l='أقصر', q='أطول عمر مسجّل: {b} أطول ولا أقصر من {a}؟', p='كم سنة أطول عمر مسجّل لـ{b}؟', u='سنة', m=2),
 'speed': dict(c='wild', n='أقصى سرعة', h='أسرع', l='أبطأ', q='{b} أسرع ولا أبطأ من {a}؟', p='كم أقصى سرعة {b}؟', u='كم/س', m=2),
 'river': dict(c='wild', n='طول النهر', h='أطول', l='أقصر', q='نهر {b} أطول ولا أقصر من {a}؟', p='كم كيلو طول نهر {b}؟', u='كم', m=2),
 'mount': dict(c='wild', n='ارتفاع الجبل', h='أعلى', l='أوطى', q='{b} أعلى ولا أوطى من {a}؟', p='كم متر ارتفاع {b}؟', u='م'),
}
cat = {c[0]: c[1] for c in CATS}
full = [dict(id=i['id'], name=i['name'], category=cat[M[i['metric']]['c']], metric=M[i['metric']]['n'], question=M[i['metric']]['p'].replace('{b}', i['name']), value=i['value'], unit=M[i['metric']]['u'] or 'سنة ميلادية',
             asOf=i['asOf'], sourceUrl=SRC[i['src']]['url'], sourceName=SRC[i['src']]['name'], sourceKey=i['sourceKey'], checkedAt=SRC[i['src']]['checked'], cross=i['cross'], verified=True) for i in ITEMS]
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(HERE, 'hl-source.json'), 'w', encoding='utf-8').write('{"skipped":' + J(SKIP) + ',\n"items":[\n' + ',\n'.join(J(x) for x in full) + '\n]}\n')
by = {}
for i in ITEMS: by.setdefault(i['metric'], []).append([i['id'].split(':', 1)[1], i['name'], i['value'], i['emoji'], i['src'], i['asOf']])
js = ['/* «فوق ولا تحت؟» — الأرقام. ملف مولّد من data/hl-build.py: لا تعدّله باليد (الرقم يجي من مصدره). المراجعة: data/hl-source.json',
      '   يتحمّل بجهاز المضيف بس، عشان الرقم المخفي ما يكون موجود أصلاً بالجوالات. البند: [رمز، الاسم، القيمة، إيموجي، رقم المصدر، التاريخ] */',
      'window.HL_DATA = {', ' cats: ' + J(CATS) + ',', ' src: [' + ',\n  '.join(J([x['name'], x['url'], x['checked']]) for x in SRC) + '],', ' m: {\n  ' + ',\n  '.join(k + ': ' + J(v) for k, v in M.items()) + '\n },',
      ' items: {\n  ' + ',\n  '.join(k + ': [' + ',\n    '.join(J(x) for x in v) + ']' for k, v in by.items()) + '\n }', '};', '']
open(os.path.join(ROOT, 'js/jw-hl-data.js'), 'w', encoding='utf-8').write('\n'.join(js))
from collections import Counter
print(len(ITEMS), dict(Counter(x['category'] for x in full))); print(dict(Counter(i['metric'] for i in ITEMS)))
print('شُطب:', *SKIP, sep='\n  ')
