# راهنمای بیلد انتشار اندروید (کافه‌بازار و مایکت)

این پروژه از **Capacitor** و دو Product Flavor (`cafebazaar` و `myket`) با امضای `keystore.jks` ریشه مخزن (`../../../../keystore.properties`) استفاده می‌کند.

## پیش‌نیازها
- وجود فایل‌های `keystore.properties` و `keystore.jks` در ریشه مخزن (`AISpeakingPlus/`).
- Node.js + pnpm + JDK 17 + Android SDK.

## تولید APK امضاشده
```bash
# کافه‌بازار (پیش‌فرض https://aispeaking.ir)
pnpm --dir web --filter @aispeaking/client-app run build:cafebazaar

# مایکت (پیش‌فرض https://aispeaking.ir)
pnpm --dir web --filter @aispeaking/client-app run build:myket

# در صورت نیاز به بیلد برای استیجینگ:
VITE_API_BASE_URL=https://staging.aispeaking.ir pnpm --dir web --filter @aispeaking/client-app run build:cafebazaar
```

خروجی APKها:
- `web/apps/client-app/android/app/build/outputs/apk/cafebazaar/release/app-cafebazaar-release.apk`
- `web/apps/client-app/android/app/build/outputs/apk/myket/release/app-myket-release.apk`

## تولید AAB امضاشده
```bash
pnpm --dir web --filter @aispeaking/client-app run bundle:cafebazaar
pnpm --dir web --filter @aispeaking/client-app run bundle:myket
```
