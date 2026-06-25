# تعليمات نشر المشروع — لوكيل الذكاء الاصطناعي

> **الغرض:** هذا الملف موجّه لوكيل ذكاء اصطناعي أو مهندس DevOps لنشر مشروع **QR Transcript** على VPS باستخدام **Docker** و**Let's Encrypt SSL** على الدومينات التالية:
>
> | الخدمة | الدومين |
> |--------|---------|
> | الفرونت اند (React) | `transcript.aidsyr-sy.org` |
> | الباك اند (Express API) | `api.transcript.aidsyr-sy.org` |

---

## 1. نظرة عامة على البنية

```
                    الإنترنت
                        │
                        ▼
              ┌─────────────────┐
              │  nginx (Docker)  │  :80 / :443 + SSL
              └────────┬────────┘
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
┌─────────────────┐       ┌──────────────────────┐
│ frontend (nginx) │       │ backend (Node/Express)│
│ transcript.*     │       │ api.transcript.*        │
│ ملفات React      │       │ SQLite + REST API       │
└─────────────────┘       └──────────────────────┘
```

**ثلاث حاويات تطبيق + certbot:**
- `frontend` — يقدّم مجلد `dist` (SPA)
- `backend` — API فقط (`API_ONLY=true`)، قاعدة SQLite في volume
- `nginx` — وكيل عكسي عام مع شهادات SSL
- `certbot` — تجديد الشهادات تلقائياً كل 12 ساعة

---

## 2. المتطلبات على السيرفر (VPS)

نفّذ التحقق التالي قبل البدء:

```bash
# Docker + Docker Compose
docker --version
docker compose version

# المنافذ مفتوحة
ss -tlnp | grep -E ':80|:443'

# الدومينات تشير إلى IP السيرفر
dig +short transcript.aidsyr-sy.org
dig +short api.transcript.aidsyr-sy.org
```

**يجب أن يُرجع كلا الأمرين نفس IP العام للـ VPS.**

### سجلات DNS المطلوبة

| النوع | الاسم | القيمة |
|-------|-------|--------|
| A | `transcript.aidsyr-sy.org` | `IP_SERVER` |
| A | `api.transcript.aidsyr-sy.org` | `IP_SERVER` |

---

## 3. هيكل ملفات النشر في المستودع

```
docker/
├── backend/Dockerfile          # بناء حاوية API
├── frontend/Dockerfile         # بناء React + nginx داخلي
├── frontend/nginx.conf         # إعداد SPA
├── nginx/templates/            # قوالب إعداد nginx
├── nginx/conf.d/               # الإعداد النشط (يُنشأ عند النشر)
├── docker-compose.prod.yml
└── scripts/init-ssl.sh         # سكربت إصدار الشهادات

.env.production.example         # نموذج متغيرات الإنتاج
```

---

## 4. خطوات النشر (نفّذها بالترتيب)

### الخطوة 4.1 — استنساخ المشروع

```bash
cd /opt
git clone <REPO_URL> qrtranscript
cd qrtranscript
```

### الخطوة 4.2 — إنشاء ملف البيئة

```bash
cp .env.production.example .env.production
```

عدّل `.env.production` واستبدل القيم التالية **بقيم عشوائية قوية**:

```env
NODE_ENV=production
PORT=3001
API_ONLY=true

JWT_SECRET=<سلسلة-عشوائية-64-حرف-على-الأقل>
AUTH_USERNAME=admin
AUTH_PASSWORD=<كلمة-مرور-قوية>

DATA_DIR=/app/data
CORS_ORIGIN=https://transcript.aidsyr-sy.org
```

> **مهم:** `CORS_ORIGIN` يجب أن يطابق دومين الفرونت اند بالضبط مع `https://`.

### الخطوة 4.3 — إصدار شهادات SSL (مرحلتان)

#### المرحلة الأولى — HTTP فقط (لتحدي ACME)

```bash
export CERTBOT_EMAIL=admin@aidsyr-sy.org

# تفريغ conf.d واستخدام bootstrap
rm -f docker/nginx/conf.d/*.conf
cp docker/nginx/templates/bootstrap-http-only.conf docker/nginx/conf.d/00-bootstrap.conf

docker compose -f docker/docker-compose.prod.yml up -d --build backend frontend nginx
```

تحقق:

```bash
curl -I http://transcript.aidsyr-sy.org
curl http://api.transcript.aidsyr-sy.org/api/health
```

#### إصدار الشهادات

```bash
docker compose -f docker/docker-compose.prod.yml run --rm certbot certbot certonly \
  --webroot -w /var/www/certbot \
  --email "$CERTBOT_EMAIL" \
  --agree-tos --no-eff-email \
  -d transcript.aidsyr-sy.org

docker compose -f docker/docker-compose.prod.yml run --rm certbot certbot certonly \
  --webroot -w /var/www/certbot \
  --email "$CERTBOT_EMAIL" \
  --agree-tos --no-eff-email \
  -d api.transcript.aidsyr-sy.org
```

#### المرحلة الثانية — تفعيل HTTPS

```bash
rm -f docker/nginx/conf.d/*.conf
cp docker/nginx/templates/00-http.conf docker/nginx/conf.d/
cp docker/nginx/templates/10-frontend.conf docker/nginx/conf.d/
cp docker/nginx/templates/20-backend.conf docker/nginx/conf.d/

docker compose -f docker/docker-compose.prod.yml up -d nginx certbot
```

**أو** استخدم السكربت الجاهز:

```bash
chmod +x docker/scripts/init-ssl.sh
CERTBOT_EMAIL=admin@aidsyr-sy.org ./docker/scripts/init-ssl.sh
```

### الخطوة 4.4 — التحقق النهائي

```bash
curl -I https://transcript.aidsyr-sy.org
curl https://api.transcript.aidsyr-sy.org/api/health
```

المتوقع:

```json
{"ok":true,"database":"/app/data/app.db"}
```

### الخطوة 4.5 — اختبار تسجيل الدخول

1. افتح `https://transcript.aidsyr-sy.org/login`
2. سجّل الدخول بـ `AUTH_USERNAME` / `AUTH_PASSWORD` من `.env.production`
3. تأكد أن تبويبي **المقررات** و**المستخدمون** يعملان (اتصال API ناجح)

---

## 5. أوامر التشغيل والصيانة

```bash
cd /opt/qrtranscript

# إعادة البناء بعد تحديث الكود
docker compose -f docker/docker-compose.prod.yml up -d --build

# عرض السجلات
docker compose -f docker/docker-compose.prod.yml logs -f backend
docker compose -f docker/docker-compose.prod.yml logs -f nginx

# إيقاف
docker compose -f docker/docker-compose.prod.yml down

# إيقاف مع حذف الحاويات (يحافظ على volume البيانات)
docker compose -f docker/docker-compose.prod.yml down --remove-orphans
```

### النسخ الاحتياطي لقاعدة البيانات

```bash
docker compose -f docker/docker-compose.prod.yml exec backend \
  sh -c 'sqlite3 /app/data/app.db ".backup /app/data/backup.db"'

docker cp $(docker compose -f docker/docker-compose.prod.yml ps -q backend):/app/data/backup.db \
  ./backup-$(date +%F).db
```

---

## 6. متغيرات البيئة — مرجع سريع

| المتغير | الوصف | مثال الإنتاج |
|---------|--------|--------------|
| `JWT_SECRET` | مفتاح توقيع JWT | سلسلة عشوائية طويلة |
| `AUTH_USERNAME` | المستخدم الأول | `admin` |
| `AUTH_PASSWORD` | كلمة المرور الأولى | كلمة قوية |
| `CORS_ORIGIN` | دومين الفرونت اند | `https://transcript.aidsyr-sy.org` |
| `API_ONLY` | عدم تقديم static من الباك اند | `true` |
| `DATA_DIR` | مسار SQLite داخل الحاوية | `/app/data` |
| `VITE_API_URL` | عنوان API وقت بناء الفرونت | `https://api.transcript.aidsyr-sy.org` |

`VITE_API_URL` يُمرَّر كـ `build arg` في `docker-compose.prod.yml` — إذا تغيّر دومين API يجب إعادة بناء حاوية `frontend`:

```bash
docker compose -f docker/docker-compose.prod.yml build --no-cache frontend
docker compose -f docker/docker-compose.prod.yml up -d frontend
```

---

## 7. استكشاف الأخطاء

### الشهادة لا تُصدر

- تأكد أن المنفذ 80 مفتوح في جدار الحماية (`ufw allow 80,443`)
- تأكد أن DNS يشير إلى IP السيرفر الصحيح
- تأكد أنك في مرحلة bootstrap (لا يوجد redirect لـ HTTPS قبل وجود الشهادة)

### `CORS error` في المتصفح

- تحقق أن `CORS_ORIGIN=https://transcript.aidsyr-sy.org` في `.env.production`
- أعد تشغيل حاوية backend بعد تعديل `.env.production`

### تسجيل الدخول يفشل رغم صحة البيانات

- تأكد أن الفرونت يستدعي `https://api.transcript.aidsyr-sy.org` (افحص Network tab)
- في الإنتاج، الكوكي يستخدم `SameSite=None; Secure` تلقائياً عند وجود `CORS_ORIGIN`
- إذا استمرت المشكلة، أضف `COOKIE_DOMAIN=.aidsyr-sy.org` في `.env.production`

### nginx لا يبدأ بعد إصدار الشهادات

```bash
docker compose -f docker/docker-compose.prod.yml exec nginx nginx -t
docker compose -f docker/docker-compose.prod.yml logs nginx
```

تحقق من وجود الملفات:

```bash
docker compose -f docker/docker-compose.prod.yml exec nginx \
  ls -la /etc/letsencrypt/live/
```

### إعادة إصدار شهادة منتهية

```bash
docker compose -f docker/docker-compose.prod.yml run --rm certbot certbot renew
docker compose -f docker/docker-compose.prod.yml exec nginx nginx -s reload
```

---

## 8. قواعد أمان للوكيل

1. **لا ترفع** `.env.production` إلى Git
2. **غيّر** `JWT_SECRET` و`AUTH_PASSWORD` قبل الإنتاج
3. **احتفظ** بـ volume `app-data` — يحتوي `app.db`
4. **لا تحذف** مجلد `/etc/letsencrypt` داخل volume `certbot-certs`
5. بعد أي تحديث للكود: `docker compose ... up -d --build`

---

## 9. ملخص المهمة للوكيل

```
المهمة: نشر qr-transcript على VPS بـ Docker + SSL

الدومينات:
  - Frontend: https://transcript.aidsyr-sy.org
  - API:      https://api.transcript.aidsyr-sy.org

الخطوات:
  1. تثبيت Docker على VPS (إن لم يكن موجوداً)
  2. إعداد DNS (سجل A لكلا الدومينين → IP السيرفر)
  3. استنساخ المستودع إلى /opt/qrtranscript
  4. إنشاء .env.production من .env.production.example
  5. تشغيل مرحلة bootstrap HTTP
  6. إصدار شهادات Let's Encrypt لكلا الدومينين
  7. تفعيل إعدادات HTTPS في nginx
  8. التحقق من /api/health وتسجيل الدخول
  9. إعداد نسخ احتياطي دوري لـ app-data volume

الملفات الأساسية:
  - docker/docker-compose.prod.yml
  - docker/scripts/init-ssl.sh
  - .env.production
```

---

## 10. تحديث التطبيق (Deploy جديد)

```bash
cd /opt/qrtranscript
git pull
docker compose -f docker/docker-compose.prod.yml up -d --build
```

لا حاجة لإعادة إصدار الشهادات إلا إذا تغيّرت الدومينات.
