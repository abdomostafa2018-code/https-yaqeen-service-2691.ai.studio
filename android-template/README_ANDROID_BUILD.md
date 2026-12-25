# بناء تطبيق يقين / Yaqeen للأندرويد — نسخة إنتاج كاملة (Release APK / AAB)

الإصدار: **3.4.0** · معرّف الحزمة: **`studio.yaqeen.app`** · مجلد الويب: **`dist`**

تم الحفاظ الكامل دون أي تعديل على:
- **`Push_subscriptions`**
- **`contact_messages`**
- جميع مسارات **`/api/*`** وعقودها
- تطابق **`public/sw-notifications.js`** مع **`dist/sw-notifications.js`**

> ملاحظة: بيئة التشغيل السحابية الحالية لا تحتوي على `Java JDK` أو `Android SDK`، لذلك تُنفَّذ خطوات توليد `android/` وبناء ملف **Release APK / AAB** الموقّع محليًا على جهازك (أو داخل CI/CD).

---

## 1. ما تم دمجه تلقائيًا داخل المشروع

1. **إشعارات مواقيت الصلاة الدقيقة على الجهاز (`@capacitor/local-notifications`)**:
   - يجدول التطبيق تلقائيًا عبر `src/utils/capacitorBridge.ts` تنبيهات **اليوم المتبقية والغد** محليًا على الجهاز بخاصية `allowWhileIdle: true`:
     - **«اقتربت صلاة … — متبقٍ ١٠ دقائق»** على قناة `yaqeen_reminders_v1`.
     - **التنبيه المخصّص (إن فعّلته 5 أو 15 دقيقة)** على قناة `yaqeen_reminders_v1`.
     - **«الصلاة الآن · …»** على القناة الصامتة `yaqeen_silent_speech_v1` (`sound: ''`, `vibration: false`) حتى لا تصدر نغمة النظام فوق الأذان أو النطق.
   - يعمل بالتوقيت المحلي الصحيح وتبديل التوقيت الصيفي (DST) عبر `getCityLocalParts`.
   - يلغي المعرّفات السابقة (`700000..700999`) قبل إعادة الجدولة، ويرفق `nid` و`tag` فريدين لمنع التكرار تمامًا.
   - يعمل بدون أي اعتماد إجباري على `@capacitor/*` في بناء الويب/Cloud Run.

2. **موارد الأندرويد الجاهزة في `android-template/`**:
   - `res/drawable/ic_stat_yaqeen.png` — أيقونة شريط الحالة أحادية اللون (96×96 بيضاء بخلفية شفافة مأخوذة من الشعار الرسمي).
   - `res/values/colors.xml` — ألوان الشعار الرسمي (`#184534`، `#F5F1E6`، `#D1BC94`).
   - `res/values/strings.xml` — اسم التطبيق وقنوات الإشعارات لجميع أجهزة أندرويد.
   - `AndroidManifest.additions.xml` — الصلاحيات الأساسية للجميع (`POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`) + `<meta-data>` للأيقونة واللون والقناة الافتراضية.
   - `setup-android.sh` — سكريبت تجهيز ودمج كامل بخطوة واحدة.

---

## 2. خطوات التجهيز المحلية (خطوة واحدة أو يدويًا)

### الطريقة السريعة (Bash / macOS / Linux / Git Bash):
```bash
chmod +x android-template/setup-android.sh
bash android-template/setup-android.sh
```

### أو الأوامر يدويًا:
```bash
# 1) بناء نسخة الإنتاج وتطابق Service Worker
npm run build

# 2) تثبيت حزم Capacitor
npm install @capacitor/core @capacitor/android @capacitor/local-notifications @capacitor/splash-screen
npm install -D @capacitor/cli @capacitor/assets

# 3) إنشاء مشروع android/
npx cap add android

# 4) نسخ موارد يقين
mkdir -p android/app/src/main/res/drawable android/app/src/main/res/values
cp android-template/res/drawable/ic_stat_yaqeen.png android/app/src/main/res/drawable/ic_stat_yaqeen.png
cp android-template/res/values/strings.xml android/app/src/main/res/values/strings.xml
cp android-template/res/values/colors.xml android/app/src/main/res/values/colors.xml

# 5) توليد أيقونات اللانشر وشاشة البداية بالأخضر الرسمي (#184534)
npx @capacitor/assets generate --android --iconBackgroundColor '#184534' --splashBackgroundColor '#184534'

# 6) مزامنة dist والإضافات
npx cap sync android
```

### دمج `AndroidManifest.xml` (مطلوب مرة واحدة):
افتح `android/app/src/main/AndroidManifest.xml` وأضف الصلاحيات ووسوم `<meta-data>` من `android-template/AndroidManifest.additions.xml`، وتأكد من وجود:
- `android:usesCleartextTraffic="false"`
- `android:supportsRtl="true"`
- `android:allowBackup="true"`

---

## 3. بناء نسخة الإنتاج الموقّعة (Release APK / AAB)

### أ) إنشاء مفتاح التوقيع (مرة واحدة فقط — احتفظ به في مكان آمن ولا ترفعه إلى Git):
```bash
keytool -genkey -v \
  -keystore yaqeen-release.jks \
  -alias yaqeen \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### ب) إعداد التوقيع داخل `android/app/build.gradle`:
أضف ملف `android/keystore.properties` (تأكد أنه في `.gitignore`):
```properties
storeFile=/مسار/كامل/إلى/yaqeen-release.jks
storePassword=كلمة_مرور_المفتاح
keyAlias=yaqeen
keyPassword=كلمة_مرور_الاسم_المستعار
```
واربطه في `signingConfigs.release` داخل `android/app/build.gradle`، أو استخدم **Android Studio** مباشرة:
```bash
npx cap open android
# ثم: Build > Generate Signed App Bundle / APK
```

### ج) أوامر بناء الإصدار النهائي:
```bash
cd android

# 1) حزمة Google Play الموقّعة (AAB)
./gradlew bundleRelease
# الناتج: android/app/build/outputs/bundle/release/app-release.aab

# 2) ملف APK موقّع للتثبيت المباشر (Release)
./gradlew assembleRelease
# الناتج: android/app/build/outputs/apk/release/app-release.apk
# (أو app-release-unsigned.apk إن لم يُضبط signingConfigs بعد)
```

> عند تحديث الموقع مستقبلًا، فقط نفّذ:
> ```bash
> npm run build && npx cap sync android
> ```
> ثم أعد بناء `bundleRelease` أو `assembleRelease`.

---

## 4. ضمان دقة الإشعارات على جميع هواتف أندرويد

أصبحت إشعارات الصلاة على السيرفر تُرسل بأولوية **`Urgency: high`** و`TTL` قصير (`600` ثانية لما قبل الصلاة و`900` ثانية للأذان)، وعلى التطبيق الأصلي تُجدوَل محليًا عبر **`allowWhileIdle: true`**. ولمنع تأخر أي شركة مصنّعة للإشعارات:

- **Pixel / Android الخام**:
  - الإعدادات ← التطبيقات ← يقين ← البطارية ← **غير مقيّد (Unrestricted)**.
  - الإعدادات ← التطبيقات ← الوصول الخاص ← **المنبّهات والتذكيرات** ← سماح.
- **Samsung One UI**:
  - الإعدادات ← التطبيقات ← يقين ← البطارية ← **غير مقيّد**.
  - العناية بالجهاز ← البطارية ← حدود الاستخدام في الخلفية ← أضف يقين إلى **التطبيقات التي لا تنام أبدًا (Never sleeping apps)**.
- **Xiaomi HyperOS / MIUI**:
  - الإعدادات ← التطبيقات ← إدارة التطبيقات ← يقين ← فعّل **التشغيل التلقائي (Autostart)**.
  - موفّر البطارية ← اختر **بلا قيود (No restrictions)**.
  - فعّل **أذونات الظهور في الخلفية** و**المنبّهات والتذكيرات**.
- **Oppo / Realme (ColorOS / Realme UI)**:
  - معلومات التطبيق ← استخدام البطارية ← فعّل **السماح بالنشاط في الخلفية** و**التشغيل التلقائي**.
  - عطّل إيقاف التطبيق مؤقتًا عند عدم الاستخدام.
- **Vivo (Funtouch / OriginOS)**:
  - الإعدادات ← البطارية ← استهلاك الطاقة العالي في الخلفية ← سماح لتطبيق يقين.
  - فعّل **التشغيل التلقائي (Autostart)**.
- **Huawei / Honor (MagicOS / EMUI)**:
  - الإعدادات ← البطارية ← **تشغيل التطبيقات (App Launch)** ← عطّل «الإدارة تلقائيًا» لتطبيق يقين، وفعّل: **التشغيل التلقائي** + **التشغيل الثانوي** + **التشغيل في الخلفية**.
  - الإعدادات ← التطبيقات ← يقين ← البطارية ← **غير مقيّد**.
  - فعّل **المنبّهات والتذكيرات**.

### قنوات الإشعارات في التطبيق:
| القناة | الاستخدام | الصوت / الاهتزاز |
|---|---|---|
| `yaqeen_reminders_v1` | «اقتربت الصلاة»، الأذكار، الورد اليومي، الصلاة على النبي ﷺ | نغمة + اهتزاز، أهمية عالية |
| `yaqeen_silent_speech_v1` | «الصلاة الآن» والأذان والنطق الصوتي | **صامت النظام** (`sound: ''`) لمنع التداخل فوق الصوت |
| `yaqeen_media_playback_v1` | تشغيل التواشيح والقرآن والإذاعة في الخلفية | صامت، أولوية منخفضة |
