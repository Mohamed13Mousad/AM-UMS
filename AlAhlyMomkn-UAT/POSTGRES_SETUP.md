# 🐘 Al Ahly Momkn UAT — PostgreSQL Setup & Migration Guide
دليل تحويل وتشغيل قاعدة بيانات بورتل الأهلي ممكن على PostgreSQL

---

## 📋 نظرة عامة على المعمارية (Architecture)

تم إعداد البنية التحتية بالكامل لدعم **PostgreSQL 14 / 15 / 16+** بمواصفات Enterprise:
- **جداول متكاملة مع المفاتيح الأساسية والأجنبية (Foreign Keys & Cascades)**.
- **حقول JSONB فائقة السرعة**: لتخزين خطوات الاختبار (`steps`) وصلاحيات الأدوار (`permissions`) والـ `settings`.
- **فهارس (Indexes)**: على البريد الإلكتروني، الحالة، الموديول، والمستخدم المعين لتسريع الاستعلامات والتقارير.
- **البيانات الأولية (Seed Data)**: حساب السوبر أدمن (محمد مدحت)، وحالات الاختبار الافتراضية، والأدوار، والبلاغات.
- **التوافق التلقائي (Zero Downtime / Auto-Fallback)**: إذا كانت خدمة PostgreSQL غير مشغلة، يظل النظام يعمل بسلاسة دون أي انقطاع.

---

## 🗄️ الملفات المنشأة في المشروع

| الملف | الوصف |
|---|---|
| [`database/schema_postgres.sql`](file:///C:/Users/mohamed.medhat/Desktop/AlAhlyMomkn-UAT/database/schema_postgres.sql) | سكربت DDL الكامل لإنشاء الجداول والفهارس والبيانات الأولية في PostgreSQL. |
| [`docker-compose.yml`](file:///C:/Users/mohamed.medhat/Desktop/AlAhlyMomkn-UAT/docker-compose.yml) | تشغيل حاوية PostgreSQL 16 وواجهة pgAdmin 4 بضغطة زر واحدة عبر Docker. |
| [`backend/database_pg.py`](file:///C:/Users/mohamed.medhat/Desktop/AlAhlyMomkn-UAT/backend/database_pg.py) | محرك ومحول استعلامات PostgreSQL للباك إند بايثون مع دعم Connection Pooling. |
| [`.env`](file:///C:/Users/mohamed.medhat/Desktop/AlAhlyMomkn-UAT/.env) | إعدادات الاتصال وبيانات الاعتماد (Host, Port, User, Password, DB Name). |
| [`start_postgres.bat`](file:///C:/Users/mohamed.medhat/Desktop/AlAhlyMomkn-UAT/start_postgres.bat) | سكربت تشغيل سريع لفحص وتشغيل بيئة PostgreSQL. |

---

## 🚀 طرق تشغيل PostgreSQL

### الخيار الأول: عبر Docker (الأسهل والأسرع - بضغطة زر)
إذا كان **Docker Desktop** مثبتاً لديك:
1. افتح موجه الأوامر (CMD أو PowerShell) في مجلد المشروع.
2. شغّل الأمر:
   ```bash
   docker-compose up -d
   ```
3. سيتم تشغيل:
   - **PostgreSQL 16**: على المنفذ `localhost:5432`، وسيتم حقن ملف الـ SQL والبيانات تلقائياً!
   - **pgAdmin 4 (لوحة تحكم مرئية بالمتصفح)**: على الرابط [http://localhost:5050](http://localhost:5050)
     - البريد: `admin@alahly.com`
     - كلمة المرور: `Admin@123`

---

### الخيار الثاني: تثبيت PostgreSQL محلياً على Windows
1. حمّل مثبت PostgreSQL الرسمي لنظام Windows (الإصدار 15 أو 16):
   - [رابط التحميل المباشر من EnterpriseDB](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads)
2. أثناء التثبيت، عيّن كلمة المرور للمستخدم `postgres` (مثلاً `password123`).
3. افتح أداة **pgAdmin** أو **SQL Shell (psql)** وأنشئ قاعدة البيانات:
   ```sql
   CREATE DATABASE alahly_momkn_uat;
   ```
4. نفّذ ملف السكربت الجاهز:
   ```bash
   psql -U postgres -d alahly_momkn_uat -f database/schema_postgres.sql
   ```

---

## ⚙️ إعدادات الاتصال (.env)

ملف `.env` جاهز ومضبوط تلقائياً بالقيم الافتراضية:
```env
DB_ENGINE=postgres
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=alahly_momkn_uat
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password123
DATABASE_URL=postgresql://postgres:password123@localhost:5432/alahly_momkn_uat
PORT=8787
```

---

## 💡 حالة النظام في الواجهة (Topbar Badge)
بمجرد تشغيل خدمة PostgreSQL على المنفذ `5432`:
- يتم الكشف عنها تلقائياً عبر السيرفر.
- ستظهر شارة الواجهة في الأعلى: **`PostgreSQL Connected`** باللون الأخضر `●`.
