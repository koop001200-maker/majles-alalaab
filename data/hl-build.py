#!/usr/bin/env python3
"""«فوق ولا تحت؟» — يبني الأرقام من مصادرها مباشرة، وما يكتب ولا رقم باليد.

  python3 -I data/hl-build.py <cache-dir>          يجيب الصفحات (أو يقراها من الكاش) ويكتب:
     data/hl-source.json   كل بند بمصدره وتاريخه (للمراجعة)
     js/jw-hl-data.js      نفس البنود مضغوطة للعبة (ما تتحمّل إلا بجهاز المضيف)

القائمة هنا أسماء بس: «الاسم بالمصدر|الاسم بالعربي|إيموجي». الرقم ينقرا من الجدول، والاسم اللي ما ينلقى يوقف السكربت.
يحتاج beautifulsoup4 + lxml. بعد التشغيل: node -r ./jerboa/noshot.js jerboa/suites/hl-engine.js
"""
import sys, os, re, io, csv, json, math, time, hashlib, zipfile, urllib.request, urllib.parse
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
def km(r, f=None):
    f = f or RUH; a, o, b, p = (math.radians(float(x)) for x in (f[4], f[5], r[4], r[5]))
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
# المشهور بس (1.74، بطلب المستخدم): كأس العالم ودوري الأبطال وأهداف النجوم. سعة الملاعب وتأسيس الأندية وألقاب الدوريات انشالت
def ibox(page):
    d = get(W + page)[0]; m = re.search(rb'<table[^>]*class="[^"]*infobox', d)
    return BeautifulSoup(d[m.start():m.start() + 160000], 'lxml').select_one('table').find_all('tr') if m else []
def infobox(page):
    out = {}
    for r in ibox(page):
        th, td = r.find('th'), r.find('td')
        if th and td: out.setdefault(th.get_text(' ', strip=True), cell(td))
    return out
strip = lambda s: re.sub(r'\s*[♦♠†]\s*$', '', s).strip()
wtab('wcg', 'FIFA_World_Cup_top_goalscorers', 2, 1, 3, """Kylian Mbappé|كيليان مبابي;Lionel Messi|ليونيل ميسي;Miroslav Klose|ميروسلاف كلوزه;Ronaldo|رونالدو الظاهرة;Gerd Müller|غيرد مولر;Harry Kane|هاري كين;Just Fontaine|جوست فونتين (فرنسا);Pelé|بيليه;Cristiano Ronaldo|كريستيانو رونالدو;Jürgen Klinsmann|يورغن كلينسمان
Gary Lineker|غاري لينيكر;Gabriel Batistuta|باتيستوتا;Thomas Müller|توماس مولر;Eusébio|أوزيبيو (البرتغال);Christian Vieri|كريستيان فييري;David Villa|ديفيد فيا;Paolo Rossi|باولو روسي;Neymar|نيمار;Roberto Baggio|روبرتو باجيو
Rivaldo|ريفالدو;Jude Bellingham|جود بيلينغهام;Romelu Lukaku|روميلو لوكاكو;Diego Maradona|مارادونا;Erling Haaland|إيرلينغ هالاند;Luis Suárez|لويس سواريز;Ivan Perišić|إيفان بيريشيتش (كرواتيا);Davor Šuker|دافور شوكر (كرواتيا);Diego Forlán|دييغو فورلان;Asamoah Gyan|أسامواه جيان;Bukayo Saka|بوكايو ساكا;Dennis Bergkamp|دينيس بيركامب""", '⚽', fk=strip)
def cup():
    """المشاركات والأهداف: لازم تتطابق المشاركات بين جدولين. الدول اللي ورثت منتخب دولة ثانية (روسيا، صربيا، التشيك…) مو هنا: الحسبة مختلف عليها"""
    p = 'National_team_appearances_in_the_FIFA_World_Cup'; u = W + p; s = src(perma(u), 'ويكيبيديا', u); t = tables(u); A = {r[0]: num(r[1]) for r in t[0][1][1:]}; B = {r[1]: r for r in t[2][1][1:]}
    for k, c in lst('Brazil|BR;Argentina|AR;Italy|IT;France|FR;Spain|ES;Netherlands|NL;Uruguay|UY;Belgium|BE;Mexico|MX;Sweden|SE;Portugal|PT;Switzerland|CH;Poland|PL;Croatia|HR;Austria|AT;United States|US;Colombia|CO;Chile|CL;Paraguay|PY;South Korea|KR;Denmark|DK;Morocco|MA;Japan|JP;Costa Rica|CR;Cameroon|CM;Ghana|GH;Norway|NO;Senegal|SN;Ecuador|EC;Nigeria|NG;Australia|AU;Turkey|TR;Peru|PE;Ivory Coast|CI;Algeria|DZ;Iran|IR;Saudi Arabia|SA;South Africa|ZA;Tunisia|TN;Egypt|EG;Greece|GR;Canada|CA'):
        if k not in A or k not in B: bad('cup ' + k); continue
        if A[k] != num(B[k][2]): skip('wca', k, 'المشاركات %s ضد %s' % (A[k], B[k][2])); continue
        n = GEO.get(c) or bad('geo ' + c); add('wca', c, n, A[k], flag(c), s, '2026', k, num(B[k][2])); add('wcf', c, n, num(B[k][7]), flag(c), s, '2026', k)
cup()
wtab('ucl', 'List_of_European_Cup_and_UEFA_Champions_League_finals', 3, 0, 1, 'Real Madrid|ريال مدريد;Milan|ميلان;Bayern Munich|بايرن ميونخ;Liverpool|ليفربول;Barcelona|برشلونة;Ajax|أياكس;Inter Milan|إنتر ميلان;Manchester United|مانشستر يونايتد;Juventus|يوفنتوس;Benfica|بنفيكا;Chelsea|تشيلسي;Paris Saint-Germain|باريس سان جيرمان;Porto|بورتو;Borussia Dortmund|بوروسيا دورتموند;Celtic|سلتيك;Marseille|مارسيليا;Manchester City|مانشستر سيتي;Aston Villa|أستون فيلا', '🏆')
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

# ───── دين ─────
AQ, QC, TZ, TX = 'https://api.alquran.cloud/v1/surah', 'https://api.quran.com/api/v4/chapters', 'https://tanzil.net/res/text/metadata/quran-data.xml', 'https://api.alquran.cloud/v1/quran/quran-simple-clean'
def quran():
    """عدد الآيات والترتيب: ٣ مصادر لازم تتطابق (العدّ الكوفي = مصحف المدينة، ٦٢٣٦ آية)"""
    q1 = {x['number']: x['numberOfAyahs'] for x in json.loads(get(AQ)[0])['data']}; q2 = {x['id']: x for x in json.loads(get(QC)[0])['chapters']}
    q3 = {int(a): int(b) for a, b in re.findall(r'<sura index="(\d+)" ayas="(\d+)"', get(TZ)[0].decode('utf-8'))}
    if not (len(q1) == len(q2) == len(q3) == 114 and sum(q1.values()) == 6236): bad('عدد السور أو الآيات')
    fix = {'ابراهيم': 'إبراهيم', 'سبإ': 'سبأ', 'الانسان': 'الإنسان', 'النبإ': 'النبأ', 'الإنفطار': 'الانفطار', 'الإنشقاق': 'الانشقاق'}
    s = src('https://quran.com/', 'مصحف المدينة (quran.com)', QC); y = get(QC)[1][:4]
    for i in range(1, 115):
        if not q1[i] == q2[i]['verses_count'] == q3[i]: bad('آيات السورة %d' % i); continue
        n = q2[i]['name_arabic']; n = 'سورة ' + fix.get(n, n); add('ayah', str(i), n, q1[i], '📖', s, y, 'surah %d' % i, q3[i]); add('sura', str(i), n, i, '📖', s, y, 'surah %d' % i)
quran()
def named():
    """كم مرة انذكر اسم النبي: نعدّها من نص المصحف كلمة كلمة، ونطابق مع فهرس corpus.quran.com وين موجود"""
    s = src('https://corpus.quran.com/concept.jsp?id=musa', 'نص القرآن وفهرسه (corpus.quran.com)', TX)
    ws = [w for x in json.loads(get(TX)[0])['data']['surahs'] for a in x['ayahs'] for w in a['text'].split()]
    for ar, k, n in lst('موسى|musa|موسى;إبراهيم|ibrahim|إبراهيم;نوحا?|nuh|نوح;يوسف|yusuf|يوسف;لوطا?|lut|لوط;آدم|adam|آدم;عيسى||عيسى;هارون|harun|هارون;سليمان||سليمان;إسحاق||إسحاق;داوود||داود;يعقوب|yaqub|يعقوب;إسماعيل||إسماعيل;شعيبا?|shuayb|شعيب;زكريا||زكريا;يحيى|yahya|يحيى;أيوب|ayyub|أيوب;يونس|yunus|يونس;إدريس|idris|إدريس;إلياس||إلياس;اليسع||اليسع'):
        c = sum(1 for w in ws if re.fullmatch('[وفبل]{0,2}' + ar, w)); x = None
        if k:
            m = re.search(r'\((\d+) occur', re.sub(r'<[^>]*>', ' ', get('https://corpus.quran.com/concept.jsp?id=' + k)[0].decode('utf-8', 'replace'))); x = m and int(m.group(1))
            if x != c: skip('named', n, 'النص %s ضد الفهرس %s' % (c, x)); continue
        add('named', slug(k) or 'n%d' % len(ITEMS), n + ' عليه السلام', c, '📖', s, get(TX)[1][:4], ar, x)
named()
def kaaba():
    p = 'https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote('SELECT ?c WHERE { wd:Q29466 wdt:P625 ?c }')
    o, a = map(float, re.search(r'Point\(([\d.]+) ([\d.]+)\)', json.loads(get(p)[0])['results']['bindings'][0]['c']['value']).groups())
    if not (21.42 < a < 21.425 and 39.82 < o < 39.83): return bad('إحداثيات الكعبة %s %s' % (a, o))
    f = {4: str(a), 5: str(o)}
    for c, n in lst(CAPS):
        r = next(r for r in geo if r[8] == c and r[7] == 'PPLC'); add('kaaba', c, n, km(r, f), flag(c), gs, r[18][:4], r[2])
    for k, n in lst("Riyadh|الرياض;Dammam|الدمام;Buraydah|بريدة;Tabuk|تبوك;Ha'il|حائل;Najran|نجران;Madinah|المدينة المنورة"):
        r = [r for r in geo if r[8] == 'SA' and r[2] in (k, {'Madinah': 'Medina'}.get(k))]
        if not r: bad('kaaba ' + k); continue
        add('kaaba', slug(k), n, km(r[0], f), '🚗', gs, r[0][18][:4], k)
kaaba()

# ───── معلومات عامة ─────
SR = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip'
def food():
    z = zipfile.ZipFile(io.BytesIO(get(SR)[0])); f = lambda n: csv.DictReader(io.StringIO(z.read(next(x for x in z.namelist() if x.endswith('/' + n))).decode('utf-8')))
    inc = re.compile(r"\s*\(Includes foods for USDA's Food Distribution Program\)$"); D = {}
    for r in f('food.csv'): D.setdefault(inc.sub('', r['description']), r['fdc_id'])
    want = lst("""Dates, medjool|تمر مجدول|🌴;Bananas, raw|موز|🍌;Apples, raw, with skin|تفاح|🍎;Oranges, raw, all commercial varieties|برتقال|🍊;Watermelon, raw|بطيخ|🍉;Grapes, red or green (European type, such as Thompson seedless), raw|عنب|🍇;Mangos, raw|مانجو|🥭;Strawberries, raw|فراولة|🍓;Pineapple, raw, all varieties|أناناس|🍍;Pomegranates, raw|رمان|🍎
Figs, raw|تين|🌳;Kiwifruit, green, raw|كيوي|🥝;Peaches, yellow, raw|خوخ|🍑;Avocados, raw, all commercial varieties|أفوكادو|🥑;Cucumber, with peel, raw|خيار|🥒;Tomatoes, red, ripe, raw, year round average|طماطم|🍅;Carrots, raw|جزر|🥕;Potatoes, boiled, cooked without skin, flesh, without salt|بطاطس مسلوقة|🥔;Fast foods, potato, french fried in vegetable oil|بطاطس مقلية|🍟
Rice, white, long-grain, regular, enriched, cooked|رز أبيض مطبوخ|🍚;Bread, white, commercially prepared (includes soft bread crumbs)|توست أبيض|🍞;Pasta, cooked, enriched, without added salt|مكرونة مسلوقة|🍝;Egg, whole, cooked, hard-boiled|بيض مسلوق|🥚;Milk, whole, 3.25% milkfat, with added vitamin D|حليب كامل الدسم|🥛;Yogurt, plain, whole milk|زبادي كامل الدسم|🥣;Cheese, cheddar|جبن شيدر|🧀;Butter, salted|زبدة|🧈;Butter oil, anhydrous|سمن|🧈;Oil, olive, salad or cooking|زيت زيتون|🫒;Honey|عسل|🍯;Sugars, granulated|سكر|🍬
Chocolate-flavored hazelnut spread|شوكولاتة بندق للدهن|🌰;Candies, milk chocolate|شوكولاتة بالحليب|🍫;Snacks, potato chips, plain, salted|شيبس|🥔;Snacks, popcorn, air-popped|فشار بدون زيت|🍿;Nuts, pistachio nuts, raw|فستق|🥜;Nuts, cashew nuts, raw|كاجو|🥜;Nuts, walnuts, english|جوز (عين الجمل)|🌰;Hummus, commercial|حمص بالطحينة|🧆;Falafel, home-prepared|فلافل|🧆;Chicken, broilers or fryers, breast, meat only, cooked, roasted|صدر دجاج مشوي|🍗;Fish, salmon, Atlantic, farmed, cooked, dry heat|سلمون مشوي|🐟;Fish, tuna, light, canned in water, drained solids|تونة بالماء|🐟
Pizza, cheese topping, regular crust, frozen, cooked|بيتزا جبن|🍕;Doughnuts, yeast-leavened, glazed, enriched (includes honey buns)|دونات|🍩;Ice creams, vanilla|آيسكريم فانيلا|🍨;Beverages, carbonated, cola, regular|كولا|🥤;Orange juice, raw|عصير برتقال|🧃;Lentils, mature seeds, cooked, boiled, without salt|عدس مطبوخ|🍲;Croissants, butter|كرواسون زبدة|🥐;Cookies, chocolate sandwich, with creme filling, regular|بسكوت شوكولاتة بالكريمة|🍪
Raisins, dark, seedless|زبيب|🍇;Catsup|كاتشب|🍅;Salad dressing, mayonnaise, regular|مايونيز|🥫;Nuts, coconut meat, raw|جوز هند|🥥;Lettuce, iceberg (includes crisphead types), raw|خس|🥬;Onions, raw|بصل|🧅;Guavas, common, raw|جوافة|🍐;Cherries, sweet, raw|كرز|🍒;Beverages, Energy drink, RED BULL|ريد بول|🥤;Eggplant, raw|باذنجان|🍆;Okra, raw|بامية|🫛""")
    ids = {D[k]: k for k, _, _ in want if k in D}; [bad('food ' + k) for k, _, _ in want if k not in D]; N = {}
    for r in f('food_nutrient.csv'):
        if r['fdc_id'] in ids and r['nutrient_id'] in ('1008', '2000'): N[ids[r['fdc_id']], r['nutrient_id']] = float(r['amount'])
    for k, n, e in want:
        s = src('https://fdc.nal.usda.gov/food-details/%s/nutrients' % D.get(k), 'وزارة الزراعة الأمريكية (USDA)', SR) if k in D else 0
        for m, nid in (('kcal', '1008'), ('sugar', '2000')):
            v = N.get((k, nid))
            if v is None: skip(m, n, 'مو مقاس بالمصدر'); continue
            if round(v) >= 2: add(m, slug(k), n, round(v), e, s, '2018', k)
food()
wtab('lang', 'List_of_languages_by_number_of_native_speakers', 0, 0, 1, 'Mandarin Chinese|الصينية (الماندرين);Spanish|الإسبانية;English|الإنجليزية;Hindi|الهندية;Portuguese|البرتغالية;Bengali|البنغالية;Punjabi|البنجابية;Russian|الروسية;Japanese|اليابانية;Turkish|التركية;Vietnamese|الفيتنامية;Korean|الكورية;Tamil|التاميل;Urdu|الأوردو;Indonesian|الإندونيسية;Standard German|الألمانية;French|الفرنسية;Iranian Persian|الفارسية;Italian|الإيطالية;Hausa|الهوسا', '🗣️', asof='2026', sname='Ethnologue عبر ويكيبيديا', val=lambda v: num(v) * 1000000)
wtab('yt', 'List_of_most-subscribed_YouTube_channels', 0, 0, 2, "MrBeast|مستر بيست;T-Series|تي سيريز (الهند);Cocomelon - Nursery Rhymes|كوكو ميلون;Vlad and Niki|فلاد ونيكي;Stokes Twins|ستوكس توينز;Kids Diana Show|ديانا وروما;Like Nastya|لايك ناستيا;WWE|المصارعة WWE;PewDiePie|بيوديباي;ChuChu TV Nursery Rhymes & Kids Songs|تشو تشو تي في;Mark Rober|مارك روبر;Baby Shark - Pinkfong Kids’ Songs & Stories|بيبي شارك;UR · Cristiano|كريستيانو رونالدو;Toys and Colors|تويز آند كولرز;5-Minute Crafts|5-Minute Crafts;IShowSpeed|سبيد (IShowSpeed);MrBeast Gaming|مستر بيست قيمنق;Dude Perfect|دود بيرفكت;shfa|شفا;Masha and the Bear|ماشا والدب", '▶️', val=lambda v: round(num(v) * 1000000))
NF = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
def planets():
    R = {r.find(['td', 'th']).get_text(' ', strip=True): [c.get_text(' ', strip=True) for c in r.find_all(['td', 'th'])][1:] for r in BeautifulSoup(get(NF)[0], 'lxml').find('table').find_all('tr')}; s = src(NF, 'ناسا', NF)
    for i, (k, n, e) in enumerate(lst('MERCURY|عطارد|🪐;VENUS|الزهرة|🪐;EARTH|الأرض|🌍;MOON|القمر|🌕;MARS|المريخ|🔴;JUPITER|المشتري|🪐;SATURN|زحل|🪐;URANUS|أورانوس|🪐;NEPTUNE|نبتون|🪐;PLUTO|بلوتو|🪐')):
        if R[''][i] != k: bad('planet ' + k); continue
        add('plan', slug(k), n, num(R['Diameter (km)'][i]), e, s, get(NF)[1][:4], k); add('day', slug(k), n, round(num(R['Length of Day (hours)'][i])), e, s, get(NF)[1][:4], k)
planets()
def wd(pages, props, best=False):
    """كل قيم ويكي‌بيانات لصفحات ويكيبيديا باستعلام واحد: {الصفحة: [قيم]}"""
    q = 'SELECT ?t ?v WHERE { VALUES ?t {%s} ?a schema:name ?t; schema:about ?i; schema:isPartOf <https://en.wikipedia.org/>. VALUES (?s ?w) {%s} ?i ?s ?st . ?st ?w ?v }' % (' '.join(json.dumps(p, ensure_ascii=False) + '@en' for p in pages), ' '.join('(p:%s ps:%s)' % (p, p) for p in props))
    if best: q = q.replace('?st . ?st ?w ?v }', '?st . ?st ?w ?v; a wikibase:BestRank }')   # القيمة المعتمدة بس
    out = {}
    for r in json.loads(get('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(q))[0])['results']['bindings']: out.setdefault(r['t']['value'], []).append(r['v']['value'])
    return out
wp = lambda t: urllib.parse.quote(t.replace(' ', '_'), safe="_(),.'!&")
def brands():
    """سنة البداية: أول سنة بصندوق ويكيبيديا لازم تكون موجودة بويكي‌بيانات"""
    L = lst("""IPhone (1st generation)|أول آيفون|📱;WhatsApp|واتساب|💬;YouTube|يوتيوب|▶️;Facebook|فيسبوك|👍;Instagram|انستقرام|📸;TikTok|تيك توك|🎵;Snapchat|سناب شات|👻;Google|قوقل|🔎;Coca-Cola|كوكاكولا|🥤;Pepsi|بيبسي|🥤;McDonald's|ماكدونالدز|🍔;Nutella|نوتيلا|🌰;Pringles|برينقلز|🥔;Lego|الليقو|🧱;Barbie|باربي|👱‍♀️;Starbucks|ستاربكس|☕;Amazon (company)|أمازون|📦;PlayStation (console)|البلايستيشن الأول|🎮;Wikipedia|ويكيبيديا|📚
Microsoft|مايكروسوفت|💻;Apple Inc.|أبل|🍏;Samsung|سامسونج|📱;Toyota|تويوتا|🚗;Nike, Inc.|نايكي|👟;IKEA|ايكيا|🛋️;Al Jazeera Media Network|قناة الجزيرة|📺;Monopoly (game)|لعبة مونوبولي|🎲;Red Bull|ريد بول|🥤;Burger King|برجر كنج|🍔;Pizza Hut|بيتزا هت|🍕;Subway (restaurant)|صب واي|🥪;Disneyland|ديزني لاند|🏰;Tesla, Inc.|تسلا|🚘;Saudia|الخطوط السعودية|✈️;Emirates (airline)|طيران الإمارات|✈️;Qatar Airways|الخطوط القطرية|✈️
Oreo|أوريو|🍪;Fanta|فانتا|🥤;Gmail|جيميل|📧;Google Maps|خرائط قوقل|🗺️;Xbox (console)|الإكس بوكس الأول|🎮;Game Boy|القيم بوي|🎮;Walkman|الووكمان|🎧;Telegram (software)|تيليجرام|✈️;ChatGPT|شات جي بي تي|🤖;Hello Kitty|هيلو كيتي|🎀;Pac-Man|لعبة باك مان|🟡;Snickers|سنيكرز|🍫;M&M's|إم آند إمز|🍬;Toblerone|توبليرون|🍫;Sony|سوني|📺;Nokia|نوكيا|📞;Ford Motor Company|فورد|🚙;IPad (1st generation)|أول آيباد|📱;IPod|الآيبود|🎧;PayPal|باي بال|💳;Heinz|هاينز|🍅;Hot Wheels|هوت ويلز|🏎️;NASA|ناسا|🚀;FIFA|الفيفا|⚽;United Nations|الأمم المتحدة|🌐""")
    D = wd([x[0] for x in L], ['P571', 'P577', 'P1619'])
    for t, n, e in L:
        u = W + wp(t); b = infobox(wp(t)); v = next((b[k] for k in ('First released', 'Released', 'Release', 'Release date', 'Initial release', 'Introduced', 'Founded', 'Availability', 'Launched', 'Launch date', 'Opened', 'Opening date', 'Publication', 'Formation', 'Formed', 'First appearance', 'Commenced operations') if k in b), '')
        m = re.search(r'\b(1[89]\d\d|20\d\d)\b', v); y = m and int(m.group(1)); w = sorted({int(x[:4]) for x in D.get(t, []) if re.match(r'\d{4}-', x)})
        if not y or y not in w: skip('since', n, 'ويكيبيديا %s ضد ويكي‌بيانات %s' % (v[:40] or 'بدون', w)); continue
        add('since', slug(t), n, y, e, src(perma(u), 'ويكيبيديا', u), get(u)[1][:4], v[:50], y)
brands()
def sights():
    """ارتفاع المعالم: رقم صندوق ويكيبيديا بالمتر لازم يطابق ويكي‌بيانات (١٪)"""
    L = lst("""Eiffel Tower|برج إيفل|🗼;Big Ben|ساعة بيغ بن|🕰️;Space Needle|برج سبيس نيدل (سياتل)|🗼;CN Tower|برج سي إن (تورنتو)|🗼;Cairo Tower|برج القاهرة|🗼;Kuwait Towers|أبراج الكويت|🗼;Tokyo Skytree|سكاي تري (طوكيو)|🗼;London Eye|عين لندن|🎡;Arc de Triomphe|قوس النصر (باريس)|🏛️;Taj Mahal|تاج محل|🕌;Burj Al Arab|برج العرب (دبي)|🏨;Ain Dubai|عين دبي|🎡;Burj Khalifa|برج خليفة|🏙️;Taipei 101|برج تايبيه 101|🏙️;Dubai Frame|برواز دبي|🖼️
Statue of Unity|تمثال الوحدة بالهند (بدون القاعدة)|🗽;Sydney Opera House|أوبرا سيدني|🎭;The Shard|ذا شارد (لندن)|🏙️;Galata Tower|برج غلطة (إسطنبول)|🗼;Colosseum|الكولوسيوم (روما)|🏟️;Qutb Minar|قطب منار (الهند)|🕌;Brandenburg Gate|بوابة براندنبورغ (برلين)|🏛️;Shanghai Tower|برج شنغهاي|🏙️;Milad Tower|برج ميلاد (طهران)|🗼;Ostankino Tower|برج أوستانكينو (موسكو)|🗼;Cologne Cathedral|كاتدرائية كولونيا|⛪;Washington Monument|نصب واشنطن|🏛️;Atomium|الأتوميوم (بروكسل)|⚛️;Statue of Liberty|تمثال الحرية (بدون القاعدة)|🗽""")
    D = wd([x[0] for x in L], ['P2048'], True)
    for t, n, e in L:
        u = W + wp(t); b = infobox(wp(t)); w = [abs(float(x)) for x in D.get(t, [])]
        f = [(k, float(m.replace(',', ''))) for k, v in b.items() if re.search(r'height|tip|roof|architectural|antenna|dimensions', k, re.I) for m in re.findall(r'(\d[\d,]*(?:\.\d+)?)\s*(?:m\b|met(?:re|er)s?\b)', v)[:1]]
        g = next(((k, v) for k, v in f if any(near(v, x, .01) for x in w)), None)
        if not g: skip('sight', n, 'ويكيبيديا %s ضد ويكي‌بيانات %s' % (f, w)); continue
        add('sight', slug(t), n, round(g[1]), e, src(perma(u), 'ويكيبيديا', u), get(u)[1][:4], '%s = %s' % g, g[1])
sights()

# ───── غرايب ─────
def gest(names):
    ps = {r['MSW05_Binomial']: float(r['9-1_GestationLen_d']) for r in csv.DictReader(io.StringIO(get(PT)[0].decode('latin1')), delimiter='\t')}
    s = src('https://genomics.senescence.info/species/', 'قاعدة AnAge (الإصدار 15)', AN)
    for sp, n, e in lst(names):
        v, p = float(an[sp]['Gestation/Incubation (days)'] or 0), ps.get(sp, 0)
        if an[sp]['Data quality'] not in ('high', 'acceptable') or not (v > 0 and p > 0 and near(v, p, .1)): skip('gest', n, 'AnAge %s ضد PanTHERIA %s يوم' % (v, p)); continue
        add('gest', slug(sp), n, round(v), e, s, '2023', sp, p)
gest("""Elephas maximus|الفيل الآسيوي|🐘;Loxodonta africana|الفيل الأفريقي|🐘;Giraffa camelopardalis|الزرافة|🦒;Ceratotherium simum|وحيد القرن الأبيض|🦏;Camelus dromedarius|الناقة|🐪;Equus caballus|الفرس|🐎;Equus asinus|الحمارة|🫏;Homo sapiens|الإنسان|🤰;Pan troglodytes|الشمبانزي|🐒;Gorilla gorilla|الغوريلا|🦍;Ovis aries|النعجة|🐑;Capra hircus|العنز|🐐;Canis lupus|الذئبة|🐺;Panthera leo|اللبوة|🦁;Panthera tigris|الببر (النمر المخطط)|🐅;Panthera pardus|النمر المرقط|🐆;Acinonyx jubatus|الفهد|🐆
Ursus maritimus|الدب القطبي|🐻‍❄️;Oryctolagus cuniculus|الأرنب|🐇;Mus musculus|الفار المنزلي|🐁;Mesocricetus auratus|الهامستر|🐹;Cavia porcellus|خنزير غينيا (كابياء)|🐹;Rattus norvegicus|الجرذ|🐀;Macropus rufus|الكنغر الأحمر|🦘;Phascolarctos cinereus|الكوالا|🐨;Hippopotamus amphibius|فرس النهر|🦛;Tursiops truncatus|الدولفين|🐬;Orcinus orca|الحوت القاتل (أوركا)|🐋;Balaenoptera musculus|الحوت الأزرق|🐋;Vulpes vulpes|الثعلب الأحمر|🦊;Hyaena hyaena|الضبع المخطط|🐾;Crocuta crocuta|الضبع المرقط|🐾
Sciurus vulgaris|السنجاب الأحمر|🐿️;Procyon lotor|الراكون|🦝;Lama glama|اللاما|🦙;Oryx leucoryx|المها العربي|🦌;Gazella gazella|غزال الجبل|🦌;Didelphis virginiana|الأبوسوم|🐾;Heterocephalus glaber|فار الخلد العاري|🐀;Dasypus novemcinctus|المدرّع (أرماديلو)|🐾;Suricata suricatta|السرقاط (ميركات)|🐾;Syncerus caffer|الجاموس الأفريقي|🐃;Dugong dugon|بقرة البحر (الأطوم)|🌊;Hystrix indica|النيص (الشيهم)|🦔;Bubalus bubalis|الجاموس|🐃""")
LANDS = [x for x in WORLD if x not in ('SG',)]
def lands():
    """حدود برية ولغات وحرارة: الاسم الإنجليزي من البنك الدولي، وما ينلقى بالجدول = ينشال (مو كل دولة بكل جدول)"""
    w = wb('SP.POP.TOTL', '2024')[1]; en = {c: w[c][2] for c in LANDS}; en.update(KR='South Korea', TR='Turkey', RU='Russia', EG='Egypt', IR='Iran', SY='Syria', YE='Yemen', VN='Vietnam', US='United States'); alt = {'CN': ('Mainland China', 'China (Mainland)'), 'RU': ('Russia (Asia)',), 'TR': ('Türkiye',), 'US': ('USA', 'United States of America')}
    b1, b2 = 'List_of_countries_and_territories_by_number_of_land_borders', 'List_of_countries_and_territories_by_land_and_maritime_borders'
    t = lambda p: {re.sub(r'\s*\(.*$', '', strip(r[0])).strip(): r for r in reversed(tables(W + p)[0][1][1:]) if len(r) > 1}
    B1, B2, LG, HT = t(b1), t(b2), t('Number_of_languages_by_country'), t('List_of_countries_and_territories_by_extreme_temperatures')
    f = lambda T, c: next((T[n] for n in (en[c],) + alt.get(c, ()) if n in T), None); S = lambda p: src(perma(W + p), 'ويكيبيديا', W + p); Y = lambda p: get(W + p)[1][:4]
    for c in LANDS:
        r, q = f(B1, c), f(B2, c)
        if r and q:
            v, w = num(r[4]), num(q[1]) if re.match(r'\d', q[1]) else 0
            if v and v == w: add('bord', c, GEO[c], v, flag(c), S(b1), Y(b1), en[c], w)
            elif v or w: skip('bord', GEO[c], 'جدول %s ضد جدول %s' % (v, w))
        r = f(LG, c)
        if r and re.match(r'\d', r[1]): add('tong', c, GEO[c], num(r[1]), flag(c), src(perma(W + 'Number_of_languages_by_country'), 'Ethnologue عبر ويكيبيديا', W + 'Number_of_languages_by_country'), Y('Number_of_languages_by_country'), en[c])
        r = f(HT, c); m = r and re.match(r'(\d+(?:\.\d+)?) °C', r[1])
        if m: add('hot', c, GEO[c], num(m.group(1)), flag(c), S('List_of_countries_and_territories_by_extreme_temperatures'), (re.search(r'\d{4}', r[3]) or [Y('Number_of_languages_by_country')])[0], '%s, %s' % (r[2], r[3]))
lands()

if BAD: raise SystemExit('ما انلقى بالمصدر:\n  ' + '\n  '.join(BAD))

# ───── الفئات والقياسات ─────
CATS = [['gen', 'معلومات عامة', '💡'], ['deen', 'معلومات دينية', '🕌'], ['odd', 'غرايب', '🤯'], ['world', 'بلدان', '🌍'], ['ksa', 'ديرتنا', '🌴'], ['wild', 'حيوانات وطبيعة', '🦁'], ['show', 'أفلام وألعاب', '🎬'], ['ball', 'كورة', '⚽']]
# n اسم القياس · h/l كلام الزرّين · q سؤال المقارنة ({b} المخفي، {a} المعروف) · c سؤال «قرّبها» · u الوحدة · y سنوات (بالفرق مو بالنسبة) · m أعلى صعوبة (الأرقام التقديرية ما تصير صعبة)
# L صعوبة بالفرق لغير السنوات [٠، سهل، متوسط، صعب] · fx رقم ثابت ما له تاريخ (نكتب «مراجعة») · w فئة تطلع أقل (الكورة)
M = {
 'pop':   dict(c='world', n='عدد السكان', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'area':  dict(c='world', n='المساحة', h='أكبر', l='أصغر', q='مساحة {b} أكبر ولا أصغر من {a}؟', p='كم مساحة {b}؟', u='كم²'),
 'wdist': dict(c='world', n='البعد عن الرياض (خط مستقيم)', h='أبعد', l='أقرب', q='{b} أبعد ولا أقرب للرياض من {a}؟', p='كم كيلو بين الرياض و{b}؟ (خط مستقيم)', u='كم'),
 'city':  dict(c='ksa', n='عدد السكان', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'rpop':  dict(c='ksa', n='عدد سكان المنطقة', h='أكثر', l='أقل', q='سكان {b} أكثر ولا أقل من {a}؟', p='كم عدد سكان {b}؟', u='نسمة'),
 'rarea': dict(c='ksa', n='مساحة المنطقة', h='أكبر', l='أصغر', q='مساحة {b} أكبر ولا أصغر من {a}؟', p='كم مساحة {b}؟', u='كم²'),
 'kdist': dict(c='ksa', n='البعد عن الرياض (خط مستقيم)', h='أبعد', l='أقرب', q='{b} أبعد ولا أقرب للرياض من {a}؟', p='كم كيلو بين الرياض و{b}؟ (خط مستقيم)', u='كم'),
 'tower': dict(c='ksa', n='ارتفاع البرج', h='أعلى', l='أوطى', q='{b} أعلى ولا أوطى من {a}؟', p='كم متر ارتفاع {b}؟', u='م'),
 'goal':  dict(c='ball', n='الأهداف مع المنتخب', h='أكثر', l='أقل', q='أهداف {b} مع منتخبه أكثر ولا أقل من {a}؟', p='كم هدف سجّل {b} مع منتخبه؟', u='هدف', w=1),
 'wcg':   dict(c='ball', n='أهداف اللاعب بكأس العالم', h='أكثر', l='أقل', q='أهداف {b} بكأس العالم أكثر ولا أقل من {a}؟', p='كم هدف سجّل {b} بكأس العالم؟', u='هدف', w=1),
 'wca':   dict(c='ball', n='المشاركات بكأس العالم', h='أكثر', l='أقل', q='مشاركات {b} بكأس العالم أكثر ولا أقل من {a}؟', p='كم مرة شاركت {b} بكأس العالم؟', u='مشاركة', w=1),
 'wcf':   dict(c='ball', n='أهداف المنتخب بكأس العالم', h='أكثر', l='أقل', q='أهداف {b} بكأس العالم أكثر ولا أقل من {a}؟', p='كم هدف سجّلت {b} بكل كؤوس العالم؟', u='هدف', w=1),
 'ucl':   dict(c='ball', n='ألقاب دوري أبطال أوروبا', h='أكثر', l='أقل', q='{b} أخذ دوري الأبطال أكثر ولا أقل من {a}؟', p='كم مرة أخذ {b} دوري أبطال أوروبا؟', u='لقب', w=1),
 'gross': dict(c='show', n='إيرادات الفيلم بالعالم', h='أكثر', l='أقل', q='إيرادات {b} أكثر ولا أقل من {a}؟', p='كم دولار جاب {b}؟', u='دولار'),
 'fyear': dict(c='show', n='سنة نزول الفيلم', h='أحدث', l='أقدم', q='{b} أحدث ولا أقدم من {a}؟', p='أي سنة نزل {b}؟', u='', y=1),
 'sale':  dict(c='show', n='النسخ المباعة من اللعبة', h='أكثر', l='أقل', q='مبيعات {b} أكثر ولا أقل من {a}؟', p='كم نسخة باعت {b}؟', u='نسخة'),
 'gyear': dict(c='show', n='سنة نزول اللعبة', h='أحدث', l='أقدم', q='{b} أحدث ولا أقدم من {a}؟', p='أي سنة نزلت {b}؟', u='', y=1),
 'mass':  dict(c='wild', n='متوسط الوزن', h='أثقل', l='أخف', q='{b} أثقل ولا أخف من {a}؟', p='كم كيلو يوزن {b}؟', u='كيلو', m=2),
 'life':  dict(c='wild', n='أطول عمر مسجّل', h='أطول', l='أقصر', q='أطول عمر مسجّل: {b} أطول ولا أقصر من {a}؟', p='كم سنة أطول عمر مسجّل لـ{b}؟', u='سنة', m=2),
 'speed': dict(c='wild', n='أقصى سرعة', h='أسرع', l='أبطأ', q='{b} أسرع ولا أبطأ من {a}؟', p='كم أقصى سرعة {b}؟', u='كم/س', m=2),
 'river': dict(c='wild', n='طول النهر', h='أطول', l='أقصر', q='نهر {b} أطول ولا أقصر من {a}؟', p='كم كيلو طول نهر {b}؟', u='كم', m=2),
 'mount': dict(c='wild', n='ارتفاع الجبل', h='أعلى', l='أوطى', q='{b} أعلى ولا أوطى من {a}؟', p='كم متر ارتفاع {b}؟', u='م'),
 'since': dict(c='gen', n='سنة البداية', h='أحدث', l='أقدم', q='{b} أحدث ولا أقدم من {a}؟', p='أي سنة كانت بداية {b}؟', u='', y=1),
 'kcal':  dict(c='gen', n='السعرات بكل 100 غرام', h='أكثر', l='أقل', q='سعرات {b} أكثر ولا أقل من {a}؟', p='كم سعرة بكل 100 غرام {b}؟', u='سعرة'),
 'sight': dict(c='gen', n='ارتفاع المعالم المشهورة', h='أعلى', l='أوطى', q='{b} أعلى ولا أوطى من {a}؟', p='كم متر ارتفاع {b}؟', u='م'),
 'lang':  dict(c='gen', n='كم واحد لغته الأم', h='أكثر', l='أقل', q='اللي لغتهم الأم {b} أكثر ولا أقل من {a}؟', p='كم شخص لغته الأم {b}؟', u='شخص', m=2),
 'yt':    dict(c='gen', n='المشتركين باليوتيوب', h='أكثر', l='أقل', q='مشتركين {b} باليوتيوب أكثر ولا أقل من {a}؟', p='كم مشترك بقناة {b} باليوتيوب؟', u='مشترك'),
 'plan':  dict(c='gen', n='القطر', h='أكبر', l='أصغر', q='{b} أكبر ولا أصغر من {a}؟ (القطر)', p='كم كيلو قطر {b}؟', u='كم'),
 'ayah':  dict(c='deen', n='عدد الآيات', h='أكثر', l='أقل', q='آيات {b} أكثر ولا أقل من {a}؟', p='كم عدد آيات {b}؟', u='آية', fx=1),
 'sura':  dict(c='deen', n='الترتيب بالمصحف', h='بعدها', l='قبلها', q='بالمصحف: {b} بعد ولا قبل {a}؟', p='كم رقم {b} بالمصحف؟', u='#', L=[0, 12, 5, 2], fx=1),
 'named': dict(c='deen', n='ذكر الاسم بالقرآن', h='أكثر', l='أقل', q='اسم {b} مذكور بالقرآن أكثر ولا أقل من {a}؟', p='كم مرة انذكر اسم {b} بالقرآن؟', u='مرة', fx=1),
 'kaaba': dict(c='deen', n='البعد عن الكعبة (خط مستقيم)', h='أبعد', l='أقرب', q='{b} أبعد ولا أقرب للكعبة من {a}؟', p='كم كيلو بين الكعبة و{b}؟ (خط مستقيم)', u='كم'),
 'gest':  dict(c='odd', n='مدة الحمل', h='أطول', l='أقصر', q='مدة الحمل: {b} أطول ولا أقصر من {a}؟', p='كم يوم مدة الحمل عند {b}؟', u='يوم', m=2),
 'sugar': dict(c='odd', n='السكر بكل 100 غرام', h='أكثر', l='أقل', q='السكر: {b} أكثر ولا أقل من {a}؟', p='كم غرام سكر بكل 100 غرام {b}؟', u='غرام'),
 'hot':   dict(c='odd', n='أعلى حرارة انسجلت بالدولة', h='أحر', l='أبرد', q='أعلى حرارة انسجلت: {b} أحر ولا أبرد من {a}؟', p='كم أعلى حرارة انسجلت في {b}؟', u='درجة', L=[0, 6, 3, 1.5]),
 'tong':  dict(c='odd', n='عدد لغات أهل البلد', h='أكثر', l='أقل', q='عدد لغات أهلها: {b} أكثر ولا أقل من {a}؟', p='كم لغة يتكلمها أهل {b}؟ (بدون لغات المقيمين)', u='لغة', m=2),
 'bord':  dict(c='odd', n='كم دولة تجاورها بالبر', h='أكثر', l='أقل', q='جيران {b} بالبر أكثر ولا أقل من {a}؟', p='كم دولة تجاور {b} بالبر؟', u='دولة'),
 'day':   dict(c='odd', n='طول اليوم على الكوكب', h='أطول', l='أقصر', q='اليوم على {b} أطول ولا أقصر من {a}؟', p='كم ساعة طول اليوم على {b}؟', u='ساعة', m=2),
}
cat = {c[0]: c[1] for c in CATS}
full = [dict(id=i['id'], name=i['name'], category=cat[M[i['metric']]['c']], metric=M[i['metric']]['n'], question=M[i['metric']]['p'].replace('{b}', i['name']), value=i['value'], unit={'': 'سنة ميلادية', '#': 'رقم السورة'}.get(M[i['metric']]['u'], M[i['metric']]['u']),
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
