# مولّد QR لكشف العلامات

موقع ويب لتوليد رموز QR تحتوي على بيانات كشف العلامات لنظام الساعات، مع باك اند خفيف وقاعدة بيانات SQLite.

## الميزات

- إدخال بيانات الطالب: الاسم الثلاثي، اسم الأم، المعدل التراكمي، المعدل النهائي
- إضافة المقررات مع تقديراتها (عدد غير محدود)
- توليد رمز QR يحتوي على جميع البيانات بصيغة JSON منظمة
- تحميل صورة QR بصيغة PNG للطباعة على كشف العلامات
- قراءة رمز QR من صورة للتحقق من المحتوى
- مستخدمون مشتركون وكتالوج مقررات مركزي عبر قاعدة البيانات

## البنية

| الطبقة | التقنية |
|--------|---------|
| الواجهة | React + Vite |
| الباك اند | Express (Node.js) |
| قاعدة البيانات | SQLite (ملف `data/app.db`) |

البيانات المخزنة في القاعدة:
- **المستخدمون** — حسابات تسجيل الدخول
- **كتالوج المقررات** — الكليات والسنوات والمقررات

بيانات كشف العلامات تبقى داخل رمز QR (لا تُحفظ في القاعدة).

## الإعداد

```bash
cp .env.example .env
npm install
```

عدّل `.env` خاصةً:
- `JWT_SECRET` — سلسلة عشوائية طويلة
- `AUTH_USERNAME` / `AUTH_PASSWORD` — المستخدم الأول (يُنشأ تلقائياً عند أول تشغيل)

## التشغيل المحلي

```bash
npm run dev
```

- الواجهة: `http://localhost:5173`
- الباك اند: `http://localhost:3001`
- طلبات `/api` تُحوَّل تلقائياً من Vite إلى الباك اند

## بناء للإنتاج

```bash
npm run build
npm start
```

الخادم يقدّم الواجهة من `dist` وواجهة API من `/api`.

## النشر على VPS

```bash
# على السيرفر
git clone <repo> /var/www/qrtranscript
cd /var/www/qrtranscript
cp .env.example .env
# عدّل JWT_SECRET و AUTH_PASSWORD
npm install
npm run build

# تشغيل دائم (مثال مع pm2)
npm install -g pm2
pm2 start dist-server/index.js --name qrtranscript
pm2 save
```

### Nginx كوكيل عكسي

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### النسخ الاحتياطي

انسخ مجلد `data/` بانتظام — يحتوي على `app.db`.

## تسجيل الدخول

الصفحة الرئيسية محمية بعدة مستخدمين. صفحة عرض البيانات (`/view`) تبقى مفتوحة لمن يمسح QR.

**المستخدم الافتراضي:** القيم في `.env` (افتراضياً `admin` / `mpu2024`)

### إدارة المستخدمين

1. سجّل الدخول
2. افتح تبويب **المستخدمون**
3. أضف أو احذف مستخدمين أو غيّر كلمات المرور

## صيغة البيانات داخل QR

```json
{
  "type": "transcript",
  "version": 1,
  "studentName": "أحمد محمد علي",
  "motherName": "فاطمة حسن",
  "cumulativeGPA": 3.75,
  "finalGPA": 3.50,
  "courses": [
    { "name": "رياضيات", "grade": "ممتاز" },
    { "name": "فيزياء", "grade": "جيد جداً" }
  ],
  "generatedAt": "2026-06-22T..."
}
```

## الاستخدام

1. املأ بيانات الطالب والمقررات
2. اضغط «توليد رمز QR»
3. حمّل الصورة واطبعها على كشف العلامات
4. عند مسح الرمز بأي قارئ QR ستظهر جميع البيانات
