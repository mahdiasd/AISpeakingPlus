# AI Speaking Plus — Agent Development & Architecture Guidelines

این فایل دستورالعمل دائمی ایجنت‌ها در روت پروژه است و باید در ابتدای هر تسک رعایت شود.

---

## ۱. پروتکل بهینه‌سازی توکن و بارگذاری هوشمند زمینه (Token Efficiency)

1. **جستجوی هدفمند به جای خواندن کورکورانه**: از `codebase-memory` MCP (`search_graph`، `get_code_snippet`، `trace_path`) برای یافتن دقیق سمبل‌ها استفاده کنید و خواندن فایل‌ها و دستورات مستقل را به‌صورت موازی (Batch) اجرا کنید.
2. **الزام OpenSpec (Spec-First)**: پیش از کدنویسی یا تغییر هر فیچر، فقط مستند مرتبط در `openspec/specs/<NN>-*/spec.md` (فهرست‌شده در `OPENSPEC_FEATURES.md`) و `.specify/memory/constitution.md` را بخوانید. هرگز قوانین تجاری، وضعیت مهمان (Guest) یا لبه‌های خطا را حدس نزنید.
3. **بارگذاری شرطی مهارت‌ها (فقط متناسب با تسک فعلی)**:
   - **توسعه وب React (`web/**`, `admin-web/**`)**:
     - معماری و پرفورمنس: `.agents/skills/react-best-practices/SKILL.md` (`vercel-react-best-practices`)
     - سیستم طراحی و کامپوننت‌های Tailwind v4: `.agents/skills/tailwind-design-system/SKILL.md` (`tailwind-design-system`)
     - طراحی شیشه‌ای و Apple HIG: `.agents/skills/react-cupertino-ui/SKILL.md` و `~/.gemini/config/skills/emil-design-eng/SKILL.md`
     - انیمیشن ۶۰ فریم و تجربه موبایل/PWA: `~/.gemini/config/skills/60fps-animation/SKILL.md` و `~/.gemini/config/skills/mobile-native/SKILL.md`
     - نگارش و چیدمان فارسی/BiDi: `~/.gemini/config/skills/persian-writing/SKILL.md`
     - اعلان‌های Toast (در صورت نیاز): `~/.gemini/config/skills/ask-sonner/SKILL.md`
     - تست مرورگر و تطبیق بصری: `~/.gemini/config/skills/webapp-testing/SKILL.md`
   - **توسعه اندروید و KMP (`androidApp/`, `sharedUI/`, `feature/*`, `domain/`, `data/`)**: `~/.gemini/config/skills/compose/SKILL.md` و `~/.gemini/config/skills/koin/SKILL.md`
   - **عملیات Git**: `~/.gemini/config/skills/git-workflow/SKILL.md`

---

## ۲. قوانین توسعه و گردش کار Git (Development & Git Rules)

> [!CRITICAL]
> **تغییر مستقیم کد روی سرور اکیداً ممنوع است.**
> چرخه استاندارد: **پیاده‌سازی در لوکال ⬅️ بیلد و تست لوکال ⬅️ کامیت و Push ⬅️ Pull روی سرور ⬅️ بیلد/دیپلوی ⬅️ تست E2E خودکار**

- **برنچ‌بندی**: هرگز روی `main`، `master` یا `production` مستقیم پوش نکنید. برنچ پیش‌فرض توسعه `develop` است؛ از پیشوندهای `feature/...`، `fix/...`، `refactor/...` و `chore/...` استفاده کنید.
- **قالب کامیت (Conventional Commits)**: ساختار `<type>(<scope>): <description>` (اتمیک، دقیق، بدون بزرگ‌نمایی) و بدون هیچ مارکر تداخل (`<<<<<<<`).
- **امنیت Push**: هرگز از `git push --force` یا `-f` استفاده نکنید؛ فقط `--force-with-lease` مجاز است.

---

## ۳. معماری چندماژوله و استانداردهای کدنویسی Senior

### الف) معماری تمیز (Clean Architecture) در همه پلتفرم‌ها
- جداسازی کامل لایه‌های **Domain** (مدل‌های خالص، اینترفیس مخازن، UseCaseها بدون وابستگی به UI یا فریم‌ورک)، **Data/API** (کلاینت HTTP/SSE/WS، DTO، Mapperهای دوسویه، Storage) و **Presentation** (الگوی MVI: `State` تغییرناپذیر، `Intent`/اکشن‌ها، `Effect`های یک‌بارمصرف و کامپوننت‌های UI بدون منطق تجاری).

### ب) تفکیک پلتفرم‌ها و ساختار Monorepo وب (`web/`)
- **اندروید**: کدهای KMP/Compose در `:androidApp`، `:sharedUI`، `:feature/*`، `:domain` و `:data`.
- **وب کلاینت (React Monorepo در `web/`)**: با **pnpm workspaces** (`web/pnpm-workspace.yaml`) + **Vite + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)**:
  - `web/apps/client-app`: اپلیکیشن SPA/PWA (`base: '/app/'`)، روتر، Providerها و Code-Splitting در سطح مسیر (`React.lazy`).
  - `web/packages/domain` (`@aispeaking/domain`): تایپ‌ها، قراردادها و UseCaseهای خالص TS (بدون ایمپورت `react` یا DOM).
  - `web/packages/api-client` (`@aispeaking/api`): کلاینت تایپ‌سیف HTTP/SSE/WS و آداپتورهای Storage منطبق با `/openapi.json` (ساختار `NetworkResponse`، Bearer JWT و هندلینگ `401`).
  - `web/packages/design-system` (`@aispeaking/ui`): سیستم طراحی وب مبتنی بر Tailwind CSS v4 و توکن‌های تم (`tokens.css`، استایل Apple Liquid Glass، کامپوننت‌های پایه، فونت Vazirmatn + Poppins + فونت پشتیبان IPA) بدون هیچ منطق تجاری یا شبکه.
  - `web/packages/features/*` (`@aispeaking/feature-*`): پکیج‌های ایزوله‌ی عمودی (`splash`، `auth`، `main`، `stages-list`، `chat`، `leitner`، `profile`، `subscription`). ایمپورت بین فیچرها ممنوع است؛ هر فیچر فقط به `@aispeaking/domain` و `@aispeaking/ui` وابسته است.

### پ) الزامات پرفورمنس React و تجربه Mobile-Native
- **حذف Waterfall و درخواست‌های تکراری**: اجرای درخواست‌های مستقل با `Promise.all`، کش و Deduplication با TanStack Query یا SWR؛ در حالت Guest هرگز درخواست نیازمند احراز هویت (`401`) ارسال نشود.
- **کنترل حجم باندل**: ایمپورت مستقیم از مسیر ماژول‌ها (پرهیز از Barrel Fileهای سنگین که Tree-Shaking را می‌شکنند) و لود تنبل صفحات و ماژول‌های سنگین.
- **رندرینگ ۶۰ فریم**: مشتق‌سازی State در حین رندر (نه داخل `useEffect`)، وابستگی‌های Primitive در افکت‌ها، و انیمیشن صرفاً روی `transform` و `opacity` همراه با پشتیبانی از `prefers-reduced-motion`.
- **استاندارد موبایل وب**: استفاده از `100dvh`/`100svh` به جای `100vh`، پشتیبانی `viewport-fit=cover` و `env(safe-area-inset-*)`، اندازه‌ی فونت حداقل `16px` برای فیلدهای ورودی (بدون غیرفعال کردن زوم کاربر)، محدودسازی `:hover` به `@media (hover: hover) and (pointer: fine)`، و حذف فلش لمسی با `-webkit-tap-highlight-color: transparent` همراه با استایل `:active`.

### ت) استانداردهای RTL، BiDi و تطبیق بصری
- رابط کاربری فارسی کاملاً `dir="rtl"` است. دکمه‌ی بازگشت (`AppBackButton`) **همیشه در گوشه بالا-راست (Start anchor)** با آیکون **رو به راست (`>`)** قرار می‌گیرد و عنوان صفحات وسط‌چین و متقارن است.
- رشته‌های LTR داخل متن فارسی (جملات انگلیسی، شناسه‌های `@`، زمان `HH:MM`، تلفظ `/IPA/`) باید با `dir="ltr"` و `unicode-bidi: isolate` ایزوله شوند.
- در توسعه وب React استفاده از Tailwind CSS v4 (مطابق مهارت `tailwind-design-system`) و کامپوننت‌های `@aispeaking/ui` مجاز است و الزام تطبیق بصری با استایل بازی (`GameKit`) برداشته شده است.

### ث) سرور Ktor و OpenAPI 3.0.3
- هندلرهای روتینگ غیرمسدودکننده (`Dispatchers.IO` برای دیتابیس/I/O و تردپول مجزا برای JNI/ONNX). هر اندپوینت باید بلوک کامل `.describe { ... }` سازگار با OpenAPI 3.0.3 داشته باشد.

---

## ۴. مشخصات سرور لایو و دستورالعمل دیپلوی

- **دسترسی SSH**: `ssh ubuntu@193.93.169.198` (در `run_command` نیازمند `BypassSandbox: true`).

| بخش | مسیر / آدرس | توضیحات |
|:---|:---|:---|
| **سورس‌کد سرور** | `/home/ubuntu/AISpeakingPlus` | مخزن گیت و داکر کامپوز |
| **وب‌اپ کلاینت** | `/var/www/aispeaking.ir/html/app/` | خروجی پروداکشن کلاینت وب |
| **تنظیمات Nginx** | `/etc/nginx/sites-available/aispeaking.ir` | پروکسی معکوس وب، API و وب‌سوکت |
| **دامنه‌ها** | `https://staging.aispeaking.ir/app/` و `/api/` | آدرس لایو استیجینگ |
| **کانتینرها** | `server-app-1` (`127.0.0.1:8080`)، `server-db-1`، `server-redis-1` | سرویس‌های بک‌اند |

### دستورات دیپلوی
> [!IMPORTANT]
> پس از هر **کامیت و Push روی `develop`**، برای دیپلوی روی سرور استیجینگ از اسکریپت استاندارد زیر از روت پروژه در لوکال استفاده کنید:
> ```bash
> ./scripts/deploy-develop.sh
> ```
> گزینه‌های کمکی: `--web-only` (فقط وب React)، `--backend-only` (فقط بک‌اند Ktor)، `--skip-local-pull`.

```bash
# جزئیات دستی (در صورت نیاز به اجرای مرحله‌ای):
# الف) بک‌اند Ktor (روی سرور 193.93.169.198)
cd /home/ubuntu/AISpeakingPlus && git fetch origin && git pull origin develop
./gradlew :server:buildFatJar -x test
docker build -t ai-speaking:latest -f server/Dockerfile server && (cd server && docker compose up -d --no-deps app)
curl -I http://127.0.0.1:8080/health

# ب) وب‌اپ React (از لوکال)
pnpm --dir web --filter @aispeaking/client-app build
rsync -avz --delete web/apps/client-app/dist/ ubuntu@193.93.169.198:/var/www/aispeaking.ir/html/app/
# (نسخه میراث Compose Web فقط در صورت درخواست صریح: ./gradlew :webApp:composeCompatibilityBrowserDistribution)
```

---

## ۵. دروازه‌های اعتبارسنجی و تست خودکار (Verification Gates)

پیش از اعلام اتمام هر تسک وب React، اجرای موارد زیر الزامی است:
1. **بررسی استاتیک و بیلد**: `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` بدون هیچ خطا.
2. **حساب تستی بدون پیامک (Bypass)**: موبایل `09152413498` با کد ثابت `87799`.
3. **تست مرورگر با Playwright (`webapp-testing`)**: بررسی در ویوپورت دسکتاپ (`1280x900`) و موبایل (`390x844`) در هر دو **تم تاریک و روشن**: صفر خطای `console.error`/`pageerror`، نبود بریدگی متن، صحت چیدمان RTL/BiDi و تطبیق بصری با مرجع Compose.
