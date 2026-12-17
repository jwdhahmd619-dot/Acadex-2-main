## 🔐 بيانات تسجيل الدخول (Accounts & Credentials)

| الصلاحية (Role) | اسم المستخدم (Username) | كلمة المرور (Password) | البريد الإلكتروني |
| :--- | :--- | :--- | :--- |
| **إدارة الأكاديمية (Admin)** | `admin` | `acadex-admin` محلياً؛ وفي الإنتاج يُحدد عبر `ADMIN_PASSCODE` |
| **متدرب / طالب (Student)** | `student` | `1234` محلياً فقط |

> **ملاحظة:** يتطلب تشغيل الإنتاج ضبط `ADMIN_PASSCODE`، ولا يُنشأ حساب المتدرب التجريبي في الإنتاج إلا عند ضبط `DEMO_STUDENT_ENABLED=true`. لا ترفع ملف `.env` أو مفاتيح الخدمات إلى GitHub.

في الإنتاج، يستمع الخادم على `PORT` عبر واجهة الشبكة العامة؛ يتولى مزود الاستضافة إنهاء HTTPS. استعادة كلمة المرور متاحة محلياً فقط إلى حين إعداد مزود بريد موثوق.

## نسخة الويب والتثبيت على الهاتف

تعمل الواجهة كتطبيق ويب تقدمي (PWA) على Android وiOS. ثبّتها من Chrome عبر **تثبيت التطبيق**، أو من Safari عبر **مشاركة ← إضافة إلى الشاشة الرئيسية**. رابط التثبيت العام يتطلب نشر الموقع على HTTPS.

## تجهيز تطبيقات Android وiOS

1. انسخ `.env.mobile.example` إلى `.env.mobile` واضبط `VITE_API_BASE_URL` على عنوان HTTPS العام لخادم Acadex. تطبيق الهاتف لا يستخدم عنوان `localhost` الخاص بالحاسوب.
2. أضف المنصة المطلوبة مرة واحدة: `bun run cap:add:android` أو `bun run cap:add:ios`.
3. أعد توليد الأيقونات وشاشات البداية بعد تعديل الشعار: `bun run assets:mobile`.
4. حدّث ملفات المنصة المطلوبة: `bun run cap:sync:android` أو `bun run cap:sync:ios` (على macOS).
5. افتح المشروع في Android Studio أو Xcode عبر `bun run cap:open:android` أو `bun run cap:open:ios`.

يتطلب بناء Android تثبيت JDK وAndroid Studio/SDK. يتطلب بناء iOS جهاز macOS مع Xcode. إصدار المتاجر يحتاج أيضاً حسابات المطورين وتوقيع التطبيقات. اسم الحزمة `com.acadex.learning` مؤقت ويجب التأكد من تفرده قبل النشر.
