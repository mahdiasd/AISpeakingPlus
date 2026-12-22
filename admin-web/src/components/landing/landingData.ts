export interface SubscriptionPlan {
  id: string;
  type: string;
  titleFa: string;
  durationDays: number;
  priceTomans: number;
  originalPriceTomans?: number | null;
  discountPercent?: number;
  badge?: string | null;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const SITE_URL = 'https://aispeaking.ir';
export const BRAND_NAME = 'AISpeaking';

export const CONTACT_INFO = {
  phoneDisplay: '۰۹۰۲ ۳۱۲ ۵۴۱۴',
  phoneRaw: '09023125414',
  phoneHref: 'tel:+989023125414',
  telegramHref: 'https://t.me/+989023125414',
  whatsappHref: 'https://wa.me/989023125414',
  email: 'mahdiasd96@yahoo.com',
  emailHref: 'mailto:mahdiasd96@yahoo.com',
  cafeBazaarHref: 'https://cafebazaar.ir/app/ir.aispeaking',
  instagramHref: 'https://www.instagram.com/aispeaking.ir/',
  instagramHandle: '@aispeaking.ir',
  postalCode: '9177969918',
  addressFa:
    'استان خراسان رضوی، شهرستان مشهد، بخش مرکزی، شهر مشهد، محله سرافرازان، بلوار پیروزی، خیابان پیروزی ۱۸ (شهید حق‌شناس ۳)، پلاک ۶۹۶، طبقه ۲، واحد ۳',
};

export const ENAMAD_INFO = {
  href: 'https://trustseal.enamad.ir/?id=8326462&Code=LxIPrNvxkOMQhp7IUdFiDTAqNa87lVsb',
  imgSrc: 'https://trustseal.enamad.ir/logo.aspx?id=8326462&Code=LxIPrNvxkOMQhp7IUdFiDTAqNa87lVsb',
  code: 'LxIPrNvxkOMQhp7IUdFiDTAqNa87lVsb',
};

export const DEFAULT_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-1m',
    type: '1_MONTH',
    titleFa: 'اشتراک ۱ ماهه',
    durationDays: 30,
    priceTomans: 79000,
    originalPriceTomans: 129000,
    discountPercent: 39,
    badge: null,
  },
  {
    id: 'plan-3m',
    type: '3_MONTHS',
    titleFa: 'اشتراک ۳ ماهه ویژه',
    durationDays: 90,
    priceTomans: 195000,
    originalPriceTomans: 387000,
    discountPercent: 50,
    badge: 'پیشنهاد اقتصادی',
  },
  {
    id: 'plan-6m',
    type: '6_MONTHS',
    titleFa: 'اشتراک ۶ ماهه طلایی',
    durationDays: 180,
    priceTomans: 348000,
    originalPriceTomans: 774000,
    discountPercent: 55,
    badge: 'کمترین هزینه ماهانه',
  },
];

export const LANDING_FAQS: FaqItem[] = [
  {
    q: 'مکالمه با هوش مصنوعی در AISpeaking چطور کار می‌کند؟',
    a: 'وارد مراحل داستانی لندن می‌شوید و با شخصیت‌های هوش مصنوعی به‌صورت صوتی یا متنی حرف می‌زنید. پاسخ هر کاراکتر با صدای طبیعی پخش می‌شود، اگر جمله‌تان ایراد گرامری داشته باشد شکل درستش با توضیح فارسی نمایش داده می‌شود و هر کلمه جدید را همان‌جا می‌توانید به جعبه لایتنر اضافه کنید.',
  },
  {
    q: 'برای استفاده باید برنامه نصب کنم؟',
    a: 'نه، نیازی به نصب نیست. نسخه وب مستقیم در مرورگر گوشی (اندروید و آیفون)، تبلت یا کامپیوتر باز می‌شود. اگر هم ترجیح می‌دهید اپلیکیشن اندروید داشته باشید، نسخه کافه‌بازار در دسترس است.',
  },
  {
    q: 'چقدر از برنامه رایگان است؟ قبل از خرید می‌توانم تستش کنم؟',
    a: 'بله. مرحله اول و دوم داستان کاملاً رایگان است. می‌توانید همین حالا وارد شوید، مکالمه صوتی با هوش مصنوعی، اصلاح گرامر، دیکشنری داخل مکالمه و جعبه لایتنر را امتحان کنید و اگر راضی بودید اشتراک بگیرید.',
  },
  {
    q: 'اگر سطح زبانم پایین باشد، مکالمه با هوش مصنوعی به دردم می‌خورد؟',
    a: 'بله. آزمون تعیین سطح ۲۰ سؤالی سطحتان را از A1 تا C1 مشخص می‌کند (و خودتان هم می‌توانید تغییرش دهید). شخصیت‌های داستان متناسب با سطح شما صحبت می‌کنند و هر جا گیر کنید، دکمه راهنمای جمله و ترجمه فارسی کمکتان می‌کند.',
  },
  {
    q: 'جعبه لایتنر چطور کلمات را در ذهن نگه می‌دارد؟',
    a: 'وسط مکالمه روی هر کلمه یا عبارتی که بلد نیستید ضربه بزنید تا معنی فارسی در جمله، فونتیک و تلفظ صوتی‌اش نمایش داده شود و با یک دکمه به جعبه لایتنر برود. مرور زمان‌بندی‌شده در ۵ جعبه (۱، ۳، ۷، ۱۴ و ۳۰ روز) و یادآور روزانه کمک می‌کند لغت‌ها فراموش نشوند.',
  },
  {
    q: 'چطور همین الان شروع کنم؟',
    a: 'کافی است روی دکمه «شروع ۲ مرحله رایگان» کلیک کنید تا وارد نسخه وب شوید و اولین مکالمه انگلیسی با هوش مصنوعی را در پرواز به لندن شروع کنید.',
  },
];

export const LANDING_SEO = {
  title: 'مکالمه با هوش مصنوعی | تمرین اسپیکینگ انگلیسی در AISpeaking',
  description:
    'با AISpeaking هر روز مکالمه با هوش مصنوعی را در مراحل داستانی واقعی تمرین کنید؛ اصلاح گرامر با توضیح فارسی، تلفظ طبیعی و جعبه لایتنر ۵ خانه‌ای. دو مرحله اول رایگان.',
  canonical: `${SITE_URL}/`,
  ogImage: `${SITE_URL}/og-image.jpg`,
};

export const TERMS_SEO = {
  title: 'قوانین و مقررات | AISpeaking',
  description:
    'شرایط و ضوابط ارائه خدمات، تعرفه‌ها، حق انصراف ۷ روز کاری و حریم خصوصی کاربران در وب‌سایت و اپلیکیشن مکالمه با هوش مصنوعی AISpeaking بر اساس قانون تجارت الکترونیکی ایران.',
  canonical: `${SITE_URL}/terms/`,
  ogImage: `${SITE_URL}/og-image.jpg`,
};
