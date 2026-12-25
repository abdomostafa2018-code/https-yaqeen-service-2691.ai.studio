# بناء تطبيق يقين / Yaqeen للأندرويد (Capacitor APK / AAB)

تم تجهيز إعدادات Capacitor وربطها بمجلد الإنتاج `dist` مع الحفاظ الكامل على:
- `Push_subscriptions`
- `contact_messages`
- جميع مسارات `/api/*` دون أي تعديل

> ملاحظة: بيئة التشغيل السحابية الحالية لا تحتوي على `Java JDK` أو `Android SDK`، لذلك يتم تنفيذ أوامر البناء أدناه محليًا على جهازك (مع Android Studio أو سطر الأوامر).

---

## 1. البيانات الأساسية للتطبيق
- **الاسم**: `يقين / Yaqeen`
- **معرّف الحزمة (Package ID)**: `studio.yaqeen.app`
- **مجلد الويب المرتبط**: `dist`
- **الأيقونات الجاهزة في المشروع**:
  - `public/pwa-192x192.png`
  - `public/pwa-512x512.png`
  - `public/pwa-maskable-512x512.png`
  - `public/apple-touch-icon.png`

---

## 2. أوامر التجهيز والربط المحلية (مرّة واحدة)

```bash
# 1) تثبيت حزم Capacitor محليًا
npm install @capacitor/core @capacitor/android @capacitor/local-notifications @capacitor/splash-screen
npm install -D @capacitor/cli @capacitor/assets

# 2) بناء نسخة الإنتاج من Vite وتحديث dist/sw-notifications.js
npm run build

# 3) إنشاء مشروع Android
npx cap add android

# 4) توليد الأيقونات تلقائيًا من public/pwa-512x512.png (أو نسخها يدويًا إلى res/mipmap-*)
npx @capacitor/assets generate --android --iconBackgroundColor '#14533C' --splashBackgroundColor '#14533C'
```

بعد ذلك:
1. ادمج الصلاحيات من `android-template/AndroidManifest.additions.xml` داخل `android/app/src/main/AndroidManifest.xml`.
2. ادمج النصوص من `android-template/res/values/strings.xml` داخل `android/app/src/main/res/values/strings.xml`.
3. تأكد من أن `android:usesCleartextTraffic="false"` و`android:supportsRtl="true"`.
4. نفّذ المزامنة:
```bash
npx cap sync android
```

---

## 3. أوامر بناء ملف APK أو AAB

### لبناء APK تجريبي للتثبيت المباشر على الهاتف (Debug):
```bash
cd android
./gradlew assembleDebug
# الملف الناتج:
# android/app/build/outputs/apk/debug/app-debug.apk
```

### لبناء APK موقّع (Release):
```bash
cd android
./gradlew assembleRelease
# الملف الناتج:
# android/app/build/outputs/apk/release/app-release-unsigned.apk
# (وقّعه بمفتاحك من Android Studio: Build > Generate Signed Bundle / APK)
```

### لبناء حزمة Google Play (AAB):
```bash
cd android
./gradlew bundleRelease
# الملف الناتج:
# android/app/build/outputs/bundle/release/app-release.aab
```

> أو افتح المشروع مباشرة في Android Studio:
```bash
npx cap open android
```

---

## 4. توافق الإشعارات والصوت في الخلفية مع Honor MagicOS

واجهة **Honor MagicOS** تطبّق قيودًا مشدّدة على التطبيقات في الخلفية؛ لضمان عمل **الأذان والنطق الصوتي الصامت** وتشغيل **التواشيح والقرآن** في الخلفية دون تقطّع:

1. **إدارة البطارية (App Launch)**:
   - الإعدادات ← البطارية ← **تشغيل التطبيقات (App Launch)**.
   - عطّل «الإدارة تلقائيًا» لتطبيق **يقين / Yaqeen**.
   - فعّل الخيارات الثلاثة يدويًا:
     - **التشغيل التلقائي (Auto-launch)**
     - **التشغيل الثانوي (Secondary launch)**
     - **التشغيل في الخلفية (Run in background)**
2. **تحسين البطارية**:
   - الإعدادات ← التطبيقات ← التطبيقات ← يقين / Yaqeen ← البطارية ← **غير مقيّد / عدم التحسين**.
3. **التنبيهات الدقيقة (Alarms & Reminders)**:
   - الإعدادات ← التطبيقات ← الوصول الخاص ← **المنبّهات والتذكيرات** ← السماح لتطبيق يقين.
4. **قنوات الإشعارات الصامتة**:
   - قناة `yaqeen_silent_speech_v1` («الأذان والنطق الصوتي») مُعدّة بـ `sound: ''` و`vibration: false` حتى لا تصدر نغمة النظام فوق صوت الأذان أو النطق.
   - قناة `yaqeen_reminders_v1` مخصّصة لتذكيرات الأذكار والورد العادية.
   - كل إشعار يحمل `nid` و`tag` فريدين لمنع التكرار أو التراكم.
5. **تثبيت التطبيق في قائمة التطبيقات الحديثة (اختياري)**:
   - اسحب بطاقة يقين لأسفل في شاشة «التطبيقات المفتوحة» لتفعيل أيقونة القفل ومنع إغلاقه عند تنظيف الذاكرة.
