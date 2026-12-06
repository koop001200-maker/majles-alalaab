# مجلس الألعاب — قواعد العمل

موقع ألعاب عائلية ثابت (HTML/JS) بالعربي RTL، مصمّم للتلفزيون أولاً.

## التواصل
- الرد بالعربي (لهجة سعودية)، مختصر، الجواب أولاً.
- صراحة في ما انختبر وما انختبر — لا تدّعي اختبار شي ما جربته.

## بعد كل تعديل مكتمل ومختبر
1. أضف ملاحظة نسخة في نافذة المطوّر داخل `index.html`:
   `<li><b>نسخة 0.N:</b> …</li>` فوق آخر ملاحظة مباشرة (أول عنصر في الـ`<ul>`).
   ارفع الرقم واحد عن آخر نسخة موجودة (`grep -n "نسخة 0\." index.html | head -1`).
2. commit ثم push على الفرع `claude/sweet-galileo-8fjmz3` (`git push -u origin claude/sweet-galileo-8fjmz3`).
3. حدّث المعاينة الخاصة: https://claude.ai/artifact/Py76xm1wrfjrDV59S5ZHDh
   - `file_path` = `index.html`، `url` = الرابط أعلاه، و`files` = ملفات JS/CSS اللي تغيّرت (لا تحط index.html داخل `files`).
   - ملف ما انقرأ/انرفع في الجلسة يحتاج `overwrite_unread`.

## ممنوعات
- لا تعدّل صفحة الدفع الوهمية (الاشتراك).
- لا تفتح Pull Request إلا إذا طُلب.
- لا تشغّل http server محلي.
- لا ترسل أي معلومات شخصية لخدمات خارجية.

## الكود
- Vanilla ES5 داخل IIFE، رندر بـ innerHTML + event delegation (`data-a`, `data-v`, `data-t`)، والتخزين localStorage.
- مفاتيح مهمة: `cn_set_v1` (الكلمات المشفّرة)، `hu_settings_v1` (حروف وألوف)، `majlis_fam` (جولة العائلة).
- جولة العائلة: `gameList()` في index.html تاخذ كل `a.game:not(.locked)`.

## الاختبار (الجربوع)
- كل الاختبارات: `node jerboa/jerboa.js`
- اختبارات محددة: `node jerboa/jerboa.js --only suites --suite <name>`
- السويتات في `jerboa/suites/`. Chromium وPlaywright جاهزين (لا تثبّت playwright).

## أفكار مفتوحة (بانتظار قرار المستخدم)
- تغيير اسم «جولة العائلة» إلى «بطولة المجلس».
- جعل «ضغطة قبل التأكيد» افتراضي في الكلمات المشفّرة، وطريقة لإلغاء العلامة.
- شيل سرقة السؤال في وضع «لكل فريق سؤال» بحروف وألوف.
