import React, { useCallback, useEffect } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  FileText,
  Scale,
  RotateCcw,
  Lock,
  Copyright,
  PhoneCall,
  Send,
  MessageCircle,
  Mail,
  MapPin,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import { LandingFooter } from '../components/landing/LandingFooter';
import { CONTACT_INFO, ENAMAD_INFO, TERMS_SEO } from '../components/landing/landingData';
import { Reveal } from '../components/landing/Reveal';

export const TermsPage: React.FC = () => {
  useEffect(() => {
    document.title = TERMS_SEO.title;
    window.scrollTo({ top: 0 });
  }, []);

  const handleLaunchApp = useCallback(() => {
    window.location.href = '/app/';
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-black relative overflow-x-hidden font-sans">
      <LandingNavbar onLaunchApp={handleLaunchApp} isSubPage />

      {/* Subtle Ambient Background */}
      <div className="ambient-float pointer-events-none fixed top-20 right-[-100px] w-[420px] h-[420px] bg-indigo-600/12 rounded-full blur-[120px]" />
      <div className="ambient-float-alt pointer-events-none fixed bottom-20 left-[-100px] w-[380px] h-[380px] bg-cyan-500/10 rounded-full blur-[120px]" />

      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-20">
        {/* Back link (Start anchor in RTL) */}
        <div className="hero-enter mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white px-4 py-2 rounded-full apple-pill transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </Link>
        </div>

        {/* Hero Header */}
        <header className="hero-enter mb-10 sm:mb-12" style={{ '--hero-delay': '60ms' } as React.CSSProperties}>
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full apple-pill text-cyan-300 text-xs font-semibold mb-4">
            <Scale className="w-3.5 h-3.5 text-cyan-400" />
            <span>مبتنی بر مواد ۳۳ و ۳۷ قانون تجارت الکترونیکی</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-4">
            قوانین و مقررات
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            شرایط و ضوابط ارائه خدمات، خرید اشتراک و حقوق کاربران در وب‌سایت و اپلیکیشن AISpeaking بر اساس قوانین جمهوری اسلامی ایران و قانون تجارت الکترونیکی
          </p>
        </header>

        {/* Sections */}
        <div className="space-y-6">
          {/* 1 */}
          <Reveal as="article" className="rounded-3xl apple-glass p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-300 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">۱. کلیات و تعاریف</h2>
            </div>
            <p className="text-sm text-slate-300 leading-8">
              استفاده از وب‌سایت <bdi className="bidi-ltr font-semibold text-white">AISpeaking</bdi> به نشانی{' '}
              <bdi className="bidi-ltr text-cyan-300">aispeaking.ir</bdi>، نسخه وب برنامه و اپلیکیشن موبایل آن به معنای مطالعه، آگاهی و پذیرش کامل شرایط و ضوابط مندرج در این صفحه است. تمامی خدمات ارائه‌شده تابع قوانین جمهوری اسلامی ایران، قانون تجارت الکترونیکی و قانون حمایت از حقوق مصرف‌کنندگان است.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-7 list-disc pr-5">
              <li>
                <strong className="text-white">تأمین‌کننده (<bdi className="bidi-ltr">AISpeaking</bdi>):</strong> ارائه‌دهنده خدمات آنلاین تمرین مکالمه انگلیسی با هوش مصنوعی، اصلاح گرامر، ترجمه و ابزارهای کمک‌آموزشی در نسخه وب و اپلیکیشن موبایل.
              </li>
              <li>
                <strong className="text-white">کاربر (مصرف‌کننده):</strong> هر شخص حقیقی یا حقوقی که در نسخه وب یا اپلیکیشن ثبت‌نام کرده یا از مراحل رایگان و اشتراک‌های غیررایگان استفاده می‌کند.
              </li>
              <li>
                <strong className="text-white">خدمات دیجیتال:</strong> دسترسی آنلاین به مکالمه با هوش مصنوعی، سناریوهای داستانی، دیکشنری داخل مکالمه، جعبه لایتنر هوشمند و آزمون تعیین سطح در قالب اشتراک‌های زمان‌دار.
              </li>
            </ul>
          </Reveal>

          {/* 2 */}
          <Reveal as="article" delayMs={40} className="rounded-3xl apple-glass p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center text-cyan-300 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                ۲. ارائه اطلاعات شفاف پیش از خرید (ماده ۳۳ قانون تجارت الکترونیکی)
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-8">
              پیش از ثبت هرگونه سفارش و پرداخت وجه، تمامی اطلاعات مؤثر درباره ماهیت خدمات، قیمت نهایی، مدت اعتبار اشتراک، نحوه پرداخت و زمان فعال‌سازی به صورت روشن و بدون ابهام در صفحه تعرفه‌ها و داخل برنامه در اختیار کاربر قرار می‌گیرد.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-7 list-disc pr-5">
              <li>
                <strong className="text-white">مشخصات خدمات و پلن‌ها:</strong> اشتراک‌های <bdi className="bidi-ltr">AISpeaking</bdi> شامل پلن‌های ۱ ماهه (۳۰ روزه)، ۳ ماهه (۹۰ روزه) و ۶ ماهه (۱۸۰ روزه) است. همچنین تمامی کاربران پیش از خرید اشتراک می‌توانند از <strong className="text-cyan-300">۲ مرحله اول داستان به‌صورت کاملاً رایگان</strong> برای ارزیابی کیفیت سرویس استفاده کنند.
              </li>
              <li>
                <strong className="text-white">شفافیت قیمت و هزینه‌ها:</strong> مبلغ هر اشتراک به صورت دقیق و به تومان پیش از ورود به درگاه پرداخت نمایش داده می‌شود و هیچ هزینه پنهان یا مبلغ اضافی پس از تأیید کاربر دریافت نمی‌شود.
              </li>
              <li>
                <strong className="text-white">نحوه پرداخت:</strong> پرداخت هزینه اشتراک در نسخه وب از طریق درگاه بانکی مجاز عضو شبکه شاپرک (زرین‌پال) و در اپلیکیشن اندروید از طریق سامانه پرداخت امن کافه‌بازار انجام می‌شود.
              </li>
              <li>
                <strong className="text-white">نحوه و زمان تحویل خدمات:</strong> با توجه به دیجیتال بودن سرویس، بلافاصله پس از تأیید تراکنش موفق بانکی، اشتراک به صورت خودکار و آنی روی حساب کاربری شما فعال می‌شود.
              </li>
              <li>
                <strong className="text-white">عدم تمدید خودکار:</strong> تمامی اشتراک‌ها مدت‌دار هستند و پس از پایان دوره، هیچ مبلغی به‌صورت خودکار از حساب بانکی شما کسر نمی‌شود.
              </li>
            </ul>
          </Reveal>

          {/* 3 */}
          <Reveal as="article" delayMs={60} className="rounded-3xl apple-glass p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-300 shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                ۳. حق انصراف و شرایط بازگشت وجه (مواد ۳۷ و ۳۸ قانون تجارت الکترونیکی)
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-8">
              مطابق ماده ۳۷ قانون تجارت الکترونیکی، مصرف‌کننده در معاملات از راه دور حداقل <strong className="text-white">۷ روز کاری</strong> از تاریخ خرید فرصت انصراف دارد؛ با این حال، مطابق ماده ۳۸ این قانون (استثنائات مربوط به خدمات و نرم‌افزارهای دیجیتال که ارائه آن‌ها با رضایت کاربر آغاز شده باشد)، پس از فعال‌سازی و استفاده از اشتراک دیجیتال شرایط زیر حاکم است:
            </p>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-7 list-disc pr-5">
              <li>
                <strong className="text-white">امکان تست رایگان پیش از خرید:</strong> تمامی کاربران پیش از پرداخت هرگونه وجه، به <strong className="text-emerald-300">مرحله اول و دوم به‌صورت رایگان</strong> دسترسی دارند تا کیفیت مکالمه صوتی، اصلاح گرامر، دیکشنری و جعبه لایتنر را بررسی کنند.
              </li>
              <li>
                <strong className="text-white">شرایط اعمال حق انصراف و بازگشت وجه:</strong> در صورتی که کاربر در بازه ۷ روز کاری پس از خرید هنوز هیچ استفاده‌ای از اشتراک خریداری‌شده نکرده باشد، یا به دلیل نقص و اختلال فنی از سمت سرویس امکان استفاده از اشتراک فراهم نباشد، حق انصراف و استرداد وجه بدون کسر جریمه محفوظ است.
              </li>
              <li>
                <strong className="text-white">عدم امکان انصراف پس از استفاده (ماده ۳۸):</strong> با توجه به دیجیتال بودن خدمات و شروع فوری دسترسی پس از تأیید پرداخت، در صورتی که کاربر پس از فعال‌سازی از اشتراک استفاده کرده باشد و سرویس فاقد نقص فنی باشد، امکان لغو و بازگشت وجه وجود ندارد.
              </li>
              <li>
                <strong className="text-white">نحوه ثبت درخواست و زمان استرداد:</strong> در صورت احراز شرایط بازگشت وجه، درخواست خود را همراه با شماره موبایل ثبت‌شده و کد پیگیری تراکنش به پشتیبانی (<bdi className="bidi-ltr text-white">{CONTACT_INFO.phoneDisplay}</bdi> در تلگرام یا واتس‌اپ) ارسال کنید تا مبلغ پرداختی حداکثر ظرف ۴۸ تا ۷۲ ساعت کاری به حساب مبدأ مسترد و اشتراک غیرفعال شود.
              </li>
              <li>
                <strong className="text-white">خطای بانکی در پرداخت:</strong> در صورت کسر وجه از حساب بانکی و عدم فعال‌سازی اشتراک به دلیل اختلال شبکه، مبلغ معمولاً به صورت خودکار توسط سیستم بانکی ظرف ۷۲ ساعت عودت داده می‌شود؛ در غیر این صورت، پشتیبانی موضوع را تا بازگشت کامل وجه پیگیری می‌کند.
              </li>
            </ul>
          </Reveal>

          {/* 4 */}
          <Reveal as="article" delayMs={80} className="rounded-3xl apple-glass p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-300 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">۴. حریم خصوصی و حفاظت از داده‌های کاربران</h2>
            </div>
            <p className="text-sm text-slate-300 leading-8">
              تیم <bdi className="bidi-ltr font-semibold text-white">AISpeaking</bdi> متعهد به حفظ حریم خصوصی کاربران است. اطلاعات هویتی (مانند شماره تماس) و داده‌های صوتی یا متنی مکالمات آموزشی صرفاً برای ارائه خدمات، تصحیح گرامر و تلفظ، ذخیره پیشرفت آموزشی و بهبود تجربه کاربری پردازش می‌شود و در اختیار اشخاص ثالث غیرمجاز قرار نمی‌گیرد.
            </p>
          </Reveal>

          {/* 5 */}
          <Reveal as="article" delayMs={100} className="rounded-3xl apple-glass p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center text-purple-300 shrink-0">
                <Copyright className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">۵. مالکیت معنوی و شرایط استفاده منصفانه</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-7 list-disc pr-5">
              <li>تمامی حقوق مادی و معنوی نرم‌افزار، طراحی رابط کاربری، سناریوهای آموزشی و محتوای تولیدشده متعلق به <bdi className="bidi-ltr text-white">AISpeaking</bdi> است.</li>
              <li>اشتراک خریداری‌شده مختص یک حساب کاربری است و واگذاری، فروش مجدد یا استفاده تجاری از دسترسی حساب مجاز نیست.</li>
              <li>هرگونه استفاده غیرمتعارف، تلاش برای نفوذ به سرورها یا بهره‌برداری خودکار از سرویس‌های هوش مصنوعی مغایر با قوانین استفاده بوده و ممکن است منجر به محدودیت دسترسی شود.</li>
            </ul>
          </Reveal>

          {/* 6 */}
          <Reveal as="article" delayMs={120} className="rounded-3xl apple-glass p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-300 shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">۶. پشتیبانی، ثبت شکایات و راه‌های ارتباطی</h2>
            </div>
            <p className="text-sm text-slate-300 leading-8">
              برای دریافت راهنمایی، پیگیری تراکنش‌ها، اعلام انصراف یا ثبت شکایات، از راه‌های ارتباطی زیر با ما در تماس باشید:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <a
                href={CONTACT_INFO.phoneHref}
                className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-emerald-400/40 transition-colors"
              >
                <PhoneCall className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">تلفن پشتیبانی</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    <bdi className="bidi-ltr">{CONTACT_INFO.phoneDisplay}</bdi>
                  </div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.emailHref}
                className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-indigo-400/40 transition-colors"
              >
                <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">ایمیل</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    <bdi className="bidi-ltr">{CONTACT_INFO.email}</bdi>
                  </div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-sky-400/40 transition-colors"
              >
                <Send className="w-5 h-5 text-sky-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">پشتیبانی تلگرام</div>
                  <div className="text-sm font-bold text-white mt-0.5">ارسال پیام در تلگرام</div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-emerald-400/40 transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">پشتیبانی واتس‌اپ</div>
                  <div className="text-sm font-bold text-white mt-0.5">ارسال پیام در واتس‌اپ</div>
                </div>
              </a>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 pt-4 border-t border-white/10">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-400 leading-relaxed">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-1" />
                <span>
                  <strong className="text-slate-200">نشانی:</strong> {CONTACT_INFO.addressFa} | کد پستی:{' '}
                  <bdi className="bidi-ltr text-slate-200">{CONTACT_INFO.postalCode}</bdi>
                </span>
              </div>

              <div className="rounded-xl bg-white p-2 shrink-0">
                <a
                  referrerPolicy="origin"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={ENAMAD_INFO.href}
                  aria-label="نماد اعتماد الکترونیکی اینماد AISpeaking"
                >
                  <img
                    referrerPolicy="origin"
                    src={ENAMAD_INFO.imgSrc}
                    alt="نماد اعتماد الکترونیکی اینماد"
                    width={92}
                    height={92}
                    loading="lazy"
                    style={{ cursor: 'pointer' }}
                    {...({ code: ENAMAD_INFO.code } as React.ImgHTMLAttributes<HTMLImageElement>)}
                    className="w-[84px] h-[84px] object-contain block"
                  />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </main>

      <LandingFooter onLaunchApp={handleLaunchApp} isSubPage />
    </div>
  );
};

export default TermsPage;
