import React, { useCallback, useEffect } from 'react';
import { ArrowRight, PhoneCall, Send, MessageCircle, Mail, MapPin } from 'lucide-react';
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
    <div className="min-h-screen bg-[#0A0D12] text-[#F3F5F8] flex flex-col selection:bg-[#22B8D8]/30 selection:text-white relative [overflow-x:clip] font-sans">
      <a href="#main-content" className="skip-link">
        پرش به محتوای اصلی
      </a>
      <LandingNavbar onLaunchApp={handleLaunchApp} isSubPage />

      <main id="main-content" className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-20">
        {/* Back link (Start anchor in RTL) */}
        <div className="hero-enter mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#C7D0DC] hover:text-white min-h-[44px]"
          >
            <ArrowRight className="w-4 h-4 text-[#38CBE8]" aria-hidden="true" />
            <span>بازگشت به صفحه اصلی</span>
          </Link>
        </div>

        {/* Page Header (no eyebrow pill) */}
        <header
          className="hero-enter pb-8 mb-8 border-b border-white/[0.1]"
          style={{ '--hero-delay': '60ms' } as React.CSSProperties}
        >
          <p className="text-xs font-semibold text-[#38CBE8] mb-2">
            مبتنی بر مواد ۳۳، ۳۷ و ۳۸ قانون تجارت الکترونیکی ایران
          </p>
          <h1 className="text-[clamp(1.85rem,4vw,2.6rem)] font-black text-[#F3F5F8] leading-tight mb-3">
            قوانین و مقررات
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[#A7B3C5] leading-relaxed max-w-2xl">
            شرایط و ضوابط ارائه خدمات، خرید اشتراک و حقوق کاربران در وب‌سایت و اپلیکیشن AISpeaking بر اساس قوانین جمهوری اسلامی ایران و قانون تجارت الکترونیکی.
          </p>
        </header>

        {/* Clean Editorial Legal Articles (no stacked glass cards) */}
        <div className="divide-y divide-white/[0.09]">
          <Reveal as="article" className="py-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">۱. کلیات و تعاریف</h2>
            <p className="text-[14px] text-[#C7D0DC] leading-8">
              استفاده از وب‌سایت <bdi className="bidi-ltr font-semibold text-white">AISpeaking</bdi> به نشانی{' '}
              <bdi className="bidi-ltr text-[#38CBE8]">aispeaking.ir</bdi>، نسخه وب برنامه و اپلیکیشن موبایل آن به معنای مطالعه، آگاهی و پذیرش کامل شرایط و ضوابط مندرج در این صفحه است. تمامی خدمات ارائه‌شده تابع قوانین جمهوری اسلامی ایران، قانون تجارت الکترونیکی و قانون حمایت از حقوق مصرف‌کنندگان است.
            </p>
            <ul className="space-y-2.5 text-[14px] text-[#C7D0DC] leading-7 list-disc pr-5">
              <li>
                <strong className="text-[#F3F5F8]">تأمین‌کننده (<bdi className="bidi-ltr">AISpeaking</bdi>):</strong> ارائه‌دهنده خدمات آنلاین تمرین مکالمه انگلیسی با هوش مصنوعی، اصلاح گرامر، ترجمه و ابزارهای کمک‌آموزشی در نسخه وب و اپلیکیشن موبایل.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">کاربر (مصرف‌کننده):</strong> هر شخص حقیقی یا حقوقی که در نسخه وب یا اپلیکیشن ثبت‌نام کرده یا از مراحل رایگان و اشتراک‌های غیررایگان استفاده می‌کند.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">خدمات دیجیتال:</strong> دسترسی آنلاین به مکالمه با هوش مصنوعی، سناریوهای داستانی، دیکشنری داخل مکالمه، جعبه لایتنر ۵ خانه‌ای و آزمون تعیین سطح در قالب اشتراک‌های زمان‌دار.
              </li>
            </ul>
          </Reveal>

          <Reveal as="article" className="py-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">
              ۲. ارائه اطلاعات شفاف پیش از خرید (ماده ۳۳ قانون تجارت الکترونیکی)
            </h2>
            <p className="text-[14px] text-[#C7D0DC] leading-8">
              پیش از ثبت هرگونه سفارش و پرداخت وجه، تمامی اطلاعات مؤثر درباره ماهیت خدمات، قیمت نهایی، مدت اعتبار اشتراک، نحوه پرداخت و زمان فعال‌سازی به صورت روشن و بدون ابهام در صفحه تعرفه‌ها و داخل برنامه در اختیار کاربر قرار می‌گیرد.
            </p>
            <ul className="space-y-2.5 text-[14px] text-[#C7D0DC] leading-7 list-disc pr-5">
              <li>
                <strong className="text-[#F3F5F8]">مشخصات خدمات و پلن‌ها:</strong> اشتراک‌های <bdi className="bidi-ltr">AISpeaking</bdi> شامل پلن‌های ۱ ماهه (۳۰ روزه)، ۳ ماهه (۹۰ روزه) و ۶ ماهه (۱۸۰ روزه) است. همچنین تمامی کاربران پیش از خرید اشتراک می‌توانند از <strong className="text-[#38CBE8]">۲ مرحله اول داستان به‌صورت کاملاً رایگان</strong> برای ارزیابی کیفیت سرویس استفاده کنند.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">شفافیت قیمت و هزینه‌ها:</strong> مبلغ هر اشتراک به صورت دقیق و به تومان پیش از ورود به درگاه پرداخت نمایش داده می‌شود و هیچ هزینه پنهان یا مبلغ اضافی پس از تأیید کاربر دریافت نمی‌شود.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">نحوه پرداخت:</strong> پرداخت هزینه اشتراک در نسخه وب از طریق درگاه بانکی مجاز عضو شبکه شاپرک (زرین‌پال) و در اپلیکیشن اندروید از طریق سامانه پرداخت امن کافه‌بازار انجام می‌شود.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">نحوه و زمان تحویل خدمات:</strong> با توجه به دیجیتال بودن سرویس، بلافاصله پس از تأیید تراکنش موفق بانکی، اشتراک به صورت خودکار و بدون تأخیر روی حساب کاربری شما فعال می‌شود.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">عدم تمدید خودکار:</strong> تمامی اشتراک‌ها مدت‌دار هستند و پس از پایان دوره، هیچ مبلغی به‌صورت خودکار از حساب بانکی شما کسر نمی‌شود.
              </li>
            </ul>
          </Reveal>

          <Reveal as="article" className="py-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">
              ۳. حق انصراف و شرایط بازگشت وجه (مواد ۳۷ و ۳۸ قانون تجارت الکترونیکی)
            </h2>
            <p className="text-[14px] text-[#C7D0DC] leading-8">
              مطابق ماده ۳۷ قانون تجارت الکترونیکی، مصرف‌کننده در معاملات از راه دور حداقل <strong className="text-white">۷ روز کاری</strong> از تاریخ خرید فرصت انصراف دارد؛ با این حال، مطابق ماده ۳۸ این قانون (استثنائات مربوط به خدمات و نرم‌افزارهای دیجیتال که ارائه آن‌ها با رضایت کاربر آغاز شده باشد)، پس از فعال‌سازی و استفاده از اشتراک دیجیتال شرایط زیر حاکم است:
            </p>
            <ul className="space-y-2.5 text-[14px] text-[#C7D0DC] leading-7 list-disc pr-5">
              <li>
                <strong className="text-[#F3F5F8]">امکان تست رایگان پیش از خرید:</strong> تمامی کاربران پیش از پرداخت هرگونه وجه، به <strong className="text-[#6EE7B7]">مرحله اول و دوم به‌صورت رایگان</strong> دسترسی دارند تا کیفیت مکالمه صوتی، اصلاح گرامر، دیکشنری و جعبه لایتنر را بررسی کنند.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">شرایط اعمال حق انصراف و بازگشت وجه:</strong> در صورتی که کاربر در بازه ۷ روز کاری پس از خرید هنوز هیچ استفاده‌ای از اشتراک خریداری‌شده نکرده باشد، یا به دلیل نقص و اختلال فنی از سمت سرویس امکان استفاده از اشتراک فراهم نباشد، حق انصراف و استرداد وجه بدون کسر جریمه محفوظ است.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">عدم امکان انصراف پس از استفاده (ماده ۳۸):</strong> با توجه به دیجیتال بودن خدمات و شروع فوری دسترسی پس از تأیید پرداخت، در صورتی که کاربر پس از فعال‌سازی از اشتراک استفاده کرده باشد و سرویس فاقد نقص فنی باشد، امکان لغو و بازگشت وجه وجود ندارد.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">نحوه ثبت درخواست و زمان استرداد:</strong> در صورت احراز شرایط بازگشت وجه، درخواست خود را همراه با شماره موبایل ثبت‌شده و کد پیگیری تراکنش به پشتیبانی (<bdi className="bidi-ltr text-white">{CONTACT_INFO.phoneDisplay}</bdi> در تلگرام یا واتس‌اپ) ارسال کنید تا مبلغ پرداختی حداکثر ظرف ۴۸ تا ۷۲ ساعت کاری به حساب مبدأ مسترد و اشتراک غیرفعال شود.
              </li>
              <li>
                <strong className="text-[#F3F5F8]">خطای بانکی در پرداخت:</strong> در صورت کسر وجه از حساب بانکی و عدم فعال‌سازی اشتراک به دلیل اختلال شبکه، مبلغ معمولاً به صورت خودکار توسط سیستم بانکی ظرف ۷۲ ساعت عودت داده می‌شود؛ در غیر این صورت، پشتیبانی موضوع را تا بازگشت کامل وجه پیگیری می‌کند.
              </li>
            </ul>
          </Reveal>

          <Reveal as="article" className="py-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">
              ۴. حریم خصوصی و حفاظت از داده‌های کاربران
            </h2>
            <p className="text-[14px] text-[#C7D0DC] leading-8">
              تیم <bdi className="bidi-ltr font-semibold text-white">AISpeaking</bdi> متعهد به حفظ حریم خصوصی کاربران است. اطلاعات هویتی (مانند شماره تماس) و داده‌های صوتی یا متنی مکالمات آموزشی صرفاً برای ارائه خدمات، تصحیح گرامر و تلفظ، ذخیره پیشرفت آموزشی و بهبود تجربه کاربری پردازش می‌شود و در اختیار اشخاص ثالث غیرمجاز قرار نمی‌گیرد.
            </p>
          </Reveal>

          <Reveal as="article" className="py-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">
              ۵. مالکیت معنوی و شرایط استفاده منصفانه
            </h2>
            <ul className="space-y-2.5 text-[14px] text-[#C7D0DC] leading-7 list-disc pr-5">
              <li>تمامی حقوق مادی و معنوی نرم‌افزار، طراحی رابط کاربری، سناریوهای آموزشی و محتوای تولیدشده متعلق به <bdi className="bidi-ltr text-white">AISpeaking</bdi> است.</li>
              <li>اشتراک خریداری‌شده مختص یک حساب کاربری است و واگذاری، فروش مجدد یا استفاده تجاری از دسترسی حساب مجاز نیست.</li>
              <li>هرگونه استفاده غیرمتعارف، تلاش برای نفوذ به سرورها یا بهره‌برداری خودکار از سرویس‌های هوش مصنوعی مغایر با قوانین استفاده بوده و ممکن است منجر به محدودیت دسترسی شود.</li>
            </ul>
          </Reveal>

          <Reveal as="article" className="py-8 space-y-5">
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F5F8]">
              ۶. پشتیبانی، ثبت شکایات و راه‌های ارتباطی
            </h2>
            <p className="text-[14px] text-[#C7D0DC] leading-8">
              برای دریافت راهنمایی، پیگیری تراکنش‌ها، اعلام انصراف یا ثبت شکایات، از راه‌های ارتباطی زیر با ما در تماس باشید:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <a
                href={CONTACT_INFO.phoneHref}
                className="surface-panel flex items-center gap-3 p-4 rounded-xl hover:border-[#22B8D8]/50 transition-colors min-h-[64px]"
              >
                <PhoneCall className="w-5 h-5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#94A3B8]">تلفن پشتیبانی</div>
                  <div className="text-[14px] font-bold text-[#F3F5F8] mt-0.5">
                    <bdi className="bidi-ltr">{CONTACT_INFO.phoneDisplay}</bdi>
                  </div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.emailHref}
                className="surface-panel flex items-center gap-3 p-4 rounded-xl hover:border-[#22B8D8]/50 transition-colors min-h-[64px]"
              >
                <Mail className="w-5 h-5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#94A3B8]">ایمیل</div>
                  <div className="text-[14px] font-bold text-[#F3F5F8] mt-0.5">
                    <bdi className="bidi-ltr">{CONTACT_INFO.email}</bdi>
                  </div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-panel flex items-center gap-3 p-4 rounded-xl hover:border-[#22B8D8]/50 transition-colors min-h-[64px]"
              >
                <Send className="w-5 h-5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#94A3B8]">پشتیبانی تلگرام</div>
                  <div className="text-[14px] font-bold text-[#F3F5F8] mt-0.5">ارسال پیام در تلگرام</div>
                </div>
              </a>
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-panel flex items-center gap-3 p-4 rounded-xl hover:border-[#22B8D8]/50 transition-colors min-h-[64px]"
              >
                <MessageCircle className="w-5 h-5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#94A3B8]">پشتیبانی واتس‌اپ</div>
                  <div className="text-[14px] font-bold text-[#F3F5F8] mt-0.5">ارسال پیام در واتس‌اپ</div>
                </div>
              </a>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 pt-5 border-t border-white/[0.09]">
              <div className="flex items-start gap-2.5 text-[13px] text-[#A7B3C5] leading-relaxed">
                <MapPin className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  <strong className="text-[#F3F5F8]">نشانی:</strong> {CONTACT_INFO.addressFa} | کد پستی:{' '}
                  <bdi className="bidi-ltr text-[#F3F5F8]">{CONTACT_INFO.postalCode}</bdi>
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
