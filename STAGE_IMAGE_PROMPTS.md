# AI Speaking Plus — Stage Background Image Generation Prompts (For Hermes)

این سند راهنمای کامل و پرامپت‌های استاندارد برای بازتولید **تمامی ۳۰ تصویر مراحل** (`bg_1.webp` تا `bg_30.webp`) در سبک **انیمیشن سه‌بعدی Pixar / Disney** با کادربندی **۱۶:۹ دومنظوره (دسکتاپ + موبایل)** است.

---

## ۱. قوانین ثابت و غیرقابل‌تغییر (برای هر ۳۰ تصویر)

1. **نسبت تصویر و خروجی:**
   - فرمت تولید: `16:9` عریض (پیشنهادی `1920x1080` یا بالاتر).
   - مسیر ذخیره نهایی در پروژه: `server/src/main/resources/static/stages/bg_<N>.webp` (مثلاً `bg_1.webp` تا `bg_30.webp`).
   - در صورت خروجی JPG/PNG از ابزار تولید تصویر، با `cwebp -q 88` به `.webp` تبدیل شود.
2. **سبک بصری:**
   - **Pixar / Disney 3D Animation Aesthetic**: بافت‌های طبیعی و ملموس (پارچه، پوست، مو، چوب، شیشه)، نورپردازی سینمایی گرم و زنده، عمق میدان (Depth of Field) طبیعی.
   - **ممنوعیت مطلق**: هیچ متن، نوشته، لوگو، واترمارک، حباب دیالوگ یا المان رابط کاربری (UI) روی تصویر نباشد (تابلوهای محیطی در صورت وجود بسیار محو یا بدون متن خوانای عجیب باشند).
3. **قانون طلایی کادربندی ۱۶:۹ (برای نمایش هم‌زمان دسکتاپ و برش موبایل):**
   - **نیمه چپ (`0%` تا `50%` عرض تصویر — ناحیه اصلی موبایل):** کاراکتر اصلی و المان‌های کلیدی صحنه در نیمه چپ (مرکز کاراکتر حدود `28%` تا `38%` از لبه چپ) قرار گیرند. بالای سر کاراکتر فضای تنفس (Headroom) کافی بماند و چهره و بالاتنه کاملاً بدون مانع باشند تا در موبایل با برش عمودی ۹:۱۶ (`object-position: left center`) هیچ بخش مهمی حذف نشود.
   - **نیمه راست (`50%` تا `100%` عرض تصویر — ناحیه کارت شیشه‌ای دسکتاپ):** ادامه طبیعی محیط با عمق میدان محوتر، کنتراست آرام‌تر و نور/سایه کمی تیره‌تر و بدون حضور کاراکتر اصلی یا اشیای مزاحم، تا کارت تیره Apple Liquid Glass در نسخه وب روی نیمه راست کاملاً خوانا بنشیند.
4. **قواعد واقع‌گرایی و پرهیز از حس مصنوعی:**
   - **زاویه دید اول‌شخص (`First-Person POV`):** دوربین همیشه در تراز چشم کاربر و دقیقاً در جایگاه واقعی او در سناریو قرار دارد (مسافر نشسته روی صندلی، مراجعه‌کننده روبه‌روی باجه، باریستای پشت پیشخوان، دانشجوی نشسته در کلاس و...).
   - **ارتباط چشمی مستقیم (`Direct Eye Contact`):** کاراکتر رو به کاربر چرخیده و **مستقیماً به لنز دوربین نگاه می‌کند**، با حالت چهره و لبخند/جدیتِ متناسب با داستان همان مرحله.
   - **جهت‌گیری فیزیکی درست اشیا:** صندلی‌ها، میزها، پیشخوان‌ها و راهروها باید بر اساس POV کاربر جهت درست داشته باشند (مثلاً صندلی‌های هواپیما و سالن سخنرانی رو به جلو باشند و پشتی صندلی دیده شود، نه رو به دوربین).
   - **محیط زنده (`Lived-in World`):** صحنه هرگز خالی و شبیه شهر ارواح نباشد؛ در پس‌زمینه افراد دیگر (مسافران، دانشجویان، مشتریان) به‌صورت طبیعی و محو در حال رفت‌وآمد یا نشستن باشند.

---

## ۲. راهنمای ثبات کاراکترهای تکراری (Character Consistency)

برخی شخصیت‌ها در بیش از یک مرحله حضور دارند و باید ظاهر یکسان داشته باشند:

- **Flatmate Mateo** *(مراحل ۶ و ۳۰)*: دانشجوی اسپانیایی حدود ۲۲ ساله، پوست گندمی گرم، موهای قهوه‌ای تیره کمی موج‌دار، ته‌ریش کوتاه مرتب، چشم‌های قهوه‌ای گرم و پرانرژی، استایل کژوال دانشجویی.
- **Professor Clark** *(مراحل ۲۰ و ۲۸)*: استاد ارشد بریتانیایی حدود ۵۸ ساله، موهای نقره‌ای-خاکستری مرتب، ریش و سبیل کوتاه و مرتب، عینک فریم فلزی ظریف، کت توئید کلاسیک روی پیراهن یقه دار و کراوات.
- *(توجه: **Agent Sophie** در مرحله ۳ کارمند فرودگاه با یونیفرم است، اما **Ambassador Sophie** در مرحله ۱۰ دانشجوی سفیر دانشگاه با لباس کژوال/کالج است. همچنین **Station Assistant Liam** در مرحله ۴ مأمور متروی لندن با جلیقه/یونیفرم است، اما **Study Partner Liam** در مرحله ۲۷ هم‌رشته و دانشجویی هم‌سن کاربر است.)*

---

## ۳. پرامپت کامل هر ۳۰ مرحله

### Stage 1 — `bg_1.webp` | In-Flight to London (پرواز به لندن)
- **ID:** `stage-01-inflight-london` | **Character:** Flight Attendant Emily (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person passenger point of view (POV) inside a modern commercial airplane cabin on a night flight to London. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- The camera is at eye level from a seated passenger's perspective looking forward down the cabin aisle.
- All airplane seats face FORWARD (away from the camera), showing the fabric backrests, headrests, and tray-table latches of the seats ahead, NEVER backward-facing seats.
- In the lower-left foreground, include the top edge of the seat backrest directly in front of the viewer to ground the seated POV naturally.
- The cabin must feel alive: several diverse passengers are naturally seated in the rows ahead (seen from behind/side, softly out of focus), reading, resting, or looking out the windows, never an empty ghost plane.

Main Character & Action:
- Flight Attendant Emily, a warm, polite British brunette woman in a tailored navy blue airline uniform with a patterned blue silk neck scarf and small gold wings pin, standing in the aisle beside her silver meal and beverage trolley (carrying hot dinner trays, small cups, and water bottles).
- EYE CONTACT: Emily is turned toward the viewer and looking DIRECTLY into the camera lens with a warm, welcoming smile, as if greeting the user for their first conversation.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Place the oval airplane windows showing deep twilight-to-night starry sky and soft glowing clouds over the horizon on the far left, the foreground seat backrest at the bottom-left, and Flight Attendant Emily clearly positioned around 30–38% from the left edge with comfortable headroom above her head so the left half crops cleanly into a 9:16 mobile screen.
- Right-half atmospheric zone (50% to 100% width): Continue the right side of the airplane cabin with forward-facing seats, seated passengers seen from behind, overhead bins, and warm dimmed cabin night lighting with softer depth-of-field blur and calmer darker shadows so a dark frosted glass UI card can sit cleanly over the right side.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich fabric and skin textures, cozy warm overhead cabin reading lights contrasting with cool deep night sky outside the left windows, cinematic depth of field.
```

---

### Stage 2 — `bg_2.webp` | Border Control (کنترل مرزی فرودگاه)
- **ID:** `stage-02-border-control` | **Character:** Officer Davies (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person traveler point of view (POV) standing at a UK Border Control desk inside London Heathrow Airport. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing directly in front of the immigration officer's counter, looking across the desk.
- At the bottom-left foreground, the sleek immigration counter holds an open dark-blue passport and a folded university acceptance letter/folder facing toward the officer.
- In the background, realistic Heathrow border hall architecture with glass partitions, muted directional lighting, and softly blurred travelers waiting in adjacent lanes and queues—never an empty terminal.

Main Character & Action:
- Officer Davies, a calm, professional British border officer in his early 40s with neat short brown hair, wearing a crisp dark navy UK Border Force uniform shirt with shoulder epaulets and a lanyard badge, seated/leaning slightly forward behind the counter.
- EYE CONTACT: Officer Davies is looking DIRECTLY into the camera lens with an attentive, composed, polite yet formal expression as he questions the traveler.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Officer Davies cleanly in the left half (~28–36% from the left edge) behind the glass-partitioned booth window, with the passport and documents visible on the counter below him and generous headroom above his head for clean 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the airport border hall, neighboring booths, and blurred queuing travelers into the right half with strong depth-of-field blur and slightly darker, calmer cool-slate and warm-amber interior shadows for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, detailed uniform fabric, realistic glass reflections, natural airport lighting, cinematic depth of field.
```

---

### Stage 3 — `bg_3.webp` | Baggage Claim (چمدان تأخیرخورده)
- **ID:** `stage-03-baggage-claim` | **Character:** Agent Sophie (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person traveler point of view (POV) standing at an airport baggage services inquiry desk in a busy London arrivals hall. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing at the airline baggage claim help counter.
- On the foreground-left counter surface, include a tablet/monitor edge (angled away), a printed baggage claim receipt slip, and a pen for registering a delivery address.
- Behind and to the side in the background, a realistic baggage claim carousel has stopped with a few leftover suitcases, and softly blurred passengers wheeling luggage trolleys walk across the arrivals hall.

Main Character & Action:
- Agent Sophie, an attentive, empathetic young British woman in her late 20s with neatly tied auburn hair, wearing a smart dark-teal airline customer-service blazer, white blouse, and name badge, standing behind the inquiry counter ready to help.
- EYE CONTACT: Sophie is turned toward the viewer and looking DIRECTLY into the camera lens with a reassuring, helpful smile while holding a pen or clipboard.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Place Agent Sophie cleanly in the left-center (~28–36% from the left edge) behind the service desk with comfortable headroom and the baggage tag/counter below her, fitting seamlessly inside a 9:16 mobile crop.
- Right-half atmospheric zone (50% to 100% width): Extend the arrivals hall, stopped baggage carousel, and softly out-of-focus travelers into the right half with calmer, slightly darker ambient lighting so a dark frosted glass UI card sits cleanly over the right side.

Visual style: High-end Pixar/Disney 3D animation aesthetic, crisp fabric and polished floor textures, warm indoor airport terminal lighting, cinematic depth of field.
```

---

### Stage 4 — `bg_4.webp` | Underground Station (متروی لندن و خرید اویستر)
- **ID:** `stage-04-underground-station` | **Character:** Station Assistant Liam (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person traveler point of view (POV) inside a bustling London Underground (Tube) station concourse. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing near the ticket machines and station assistance booth with a carry-on suitcase handle slightly visible near the lower edge.
- In the background, authentic London Underground tiled walls, classic curved tunnel arches, automated ticket gates, and softly blurred commuters tapping cards and walking through the station.

Main Character & Action:
- Station Assistant Liam, a friendly, energetic British transit staff member in his early 30s with messy sandy-brown hair, wearing a bright blue Transport-style uniform polo, a high-visibility navy/blue vest with ID lanyard, holding out a blue Oyster-style smart transit card and a folded pocket Tube map.
- EYE CONTACT: Liam is facing the viewer and looking DIRECTLY into the camera lens with an approachable, helpful grin.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Station Assistant Liam clearly in the left-center (~28–36% from the left edge) near a glowing ticket kiosk on the far left, with generous headroom above his head and the Oyster card clearly visible in his hand for a clean 9:16 mobile crop.
- Right-half atmospheric zone (50% to 100% width): Extend the tiled Underground concourse, ticket barriers, and softly blurred commuters into the right half with deeper depth-of-field blur and slightly darker moody shadows so a dark frosted glass UI card overlays the right side cleanly.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich ceramic tile reflections, warm-cool subway station lighting, cinematic depth of field.
```

---

### Stage 5 — `bg_5.webp` | Dorm Check-in (تحویل اتاق خوابگاه)
- **ID:** `stage-05-dorm-checkin` | **Character:** Warden Mrs. Jenkins (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) arriving at a cozy British university student residence hall reception lobby. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing in front of the warm wooden reception desk of a student dorm building.
- On the foreground-left reception desk sit a brass room key with a numbered wooden keychain fob, a student welcome leaflet, and a check-in clipboard; a hint of the student's travel suitcase rests beside the desk on the far lower-left.
- In the background, warm brick walls, noticeboards with colorful pinned flyers, cozy lobby armchairs, and a couple of softly blurred students carrying boxes or backpacks.

Main Character & Action:
- Warden Mrs. Jenkins, a warm, motherly British woman in her late 50s with silver-streaked chestnut hair in a soft bun, reading glasses perched lightly or on a chain, wearing a cozy burgundy cardigan over a patterned blouse and a hall-warden lanyard, standing behind the reception counter holding out the room key.
- EYE CONTACT: Mrs. Jenkins is looking DIRECTLY into the camera lens with a gentle, welcoming grandmotherly smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Mrs. Jenkins cleanly in the left-center (~28–36% from the left edge) behind the wooden reception desk with the warm lobby window/noticeboard behind her left shoulder and generous headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the dorm lobby corridor, stairs/elevator area, and softly blurred students into the right half with softer depth-of-field blur and darker warm ambient shadows for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, cozy wood and knit sweater textures, warm late-afternoon British indoor lighting, cinematic depth of field.
```

---

### Stage 6 — `bg_6.webp` | Meeting Flatmate (آشنایی با هم‌اتاقی)
- **ID:** `stage-06-meeting-flatmate` | **Character:** Flatmate Mateo (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) stepping through the doorway into a bright, cozy shared university dorm flat/bedroom in London. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing just inside the open doorway looking into the shared student apartment/living space.
- The room looks genuinely lived-in: an open cardboard moving box, a half-unpacked suitcase, stacked books, a small desk lamp, fairy lights or a framed poster on the wall, and a cozy shared sofa/table area.

Main Character & Action:
- Flatmate Mateo, an energetic, friendly 22-year-old Spanish exchange student with warm olive skin, wavy dark brown hair, neat light stubble, and expressive brown eyes, wearing a casual unbuttoned plaid/denim overshirt over a white t-shirt and jeans, pausing mid-unpacking beside a box of books and a football scarf/mug.
- EYE CONTACT: Mateo turns happily toward the doorway and looks DIRECTLY into the camera lens with a big, welcoming smile and a friendly slight wave.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Mateo cleanly in the left-center (~28–38% from the left edge) beside the desk/window showing soft overcast London rooftops outside on the far left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the rest of the dorm room (bookshelves, warm corner, sofa, shadowed hallway wall) into the right half with softer depth-of-field blur and calmer, darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm natural indoor lighting, lived-in student room textures, cinematic depth of field.
```

---

### Stage 7 — `bg_7.webp` | UK SIM Card (خرید سیم‌کارت محلی)
- **ID:** `stage-07-uk-sim-card` | **Character:** Advisor James (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person customer point of view (POV) inside a modern bright mobile telecom store on a London high street. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing across a sleek modern glass-and-wood telecom store counter.
- On the foreground-left counter sit a small colorful Pay-As-You-Go SIM card starter pack, a SIM ejector pin, and a smartphone waiting to be set up.
- Behind and to the right in the store, sleek display tables with demo phones, soft glowing light panels, and a few softly blurred customers browsing with staff.

Main Character & Action:
- Advisor James, a knowledgeable, friendly British man in his late 20s with neatly styled dark blond hair and casual glasses, wearing a clean branded navy polo shirt with a store lanyard, standing behind the counter holding up a SIM card starter pack and pointing gently toward the phone setup.
- EYE CONTACT: James is looking DIRECTLY into the camera lens with a helpful, confident smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Advisor James cleanly in the left-center (~28–36% from the left edge) with the sleek storefront window showing a London street on the far left and the SIM card pack on the foreground-left counter, leaving generous headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the modern store interior, blurred phone display tables, and shoppers into the right half with strong depth-of-field blur and calmer darker ambient tones for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, clean retail glass and brushed aluminum textures, crisp modern store lighting, cinematic depth of field.
```

---

### Stage 8 — `bg_8.webp` | First Grocery Run (اولین خرید سوپرمارکت)
- **ID:** `stage-08-first-grocery-run` | **Character:** Assistant Chloe (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person shopper point of view (POV) inside a warm, colorful local British neighborhood supermarket. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing in a supermarket aisle near the self-checkout and fresh produce/pantry shelves, holding a green or orange plastic shopping basket filled with pasta, milk, bread, and fresh vegetables visible slightly at the lower-left edge.
- Rows of neatly stocked grocery shelves (colorful cereal boxes, jars, fresh fruit crates without garbled text) stretch back naturally, with softly blurred shoppers pushing carts and browsing in the background.

Main Character & Action:
- Assistant Chloe, a cheerful young British woman in her early 20s with curly light-brown hair tied in a messy high ponytail, wearing a neat orange-and-burgundy supermarket apron/polo with a store name tag, standing beside the aisle/checkout ready to assist.
- EYE CONTACT: Chloe is turned toward the viewer and looking DIRECTLY into the camera lens with an upbeat, helpful smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Assistant Chloe cleanly in the left-center (~28–36% from the left edge) beside a colorful grocery shelf/produce display on the far left and the edge of the shopping basket at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Continue the supermarket aisle and self-checkout area into the right half with gentle depth-of-field blur and slightly dimmer, calmer warm shadows so a dark frosted glass UI card sits cleanly over the right side.

Visual style: High-end Pixar/Disney 3D animation aesthetic, vibrant colorful food packaging and produce textures, warm friendly grocery store lighting, cinematic depth of field.
```

---

### Stage 9 — `bg_9.webp` | Bank Account (افتتاح حساب بانکی)
- **ID:** `stage-09-bank-account` | **Character:** Bank Officer Rachel (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person client point of view (POV) sitting across a consultation desk inside a refined London high-street bank branch. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated in a comfortable visitor chair facing the bank officer's consultation desk.
- On the foreground-left polished wooden desk sit a dark-blue passport, an official stamped university enrollment letter, a sleek pen, and a contactless bank debit card sample folder.
- Through glass office dividers in the background, a realistic bank interior with warm ambient lighting, teller counters, and softly blurred customers and advisors—never an empty bank.

Main Character & Action:
- Bank Officer Rachel, a poised, courteous British woman in her mid-30s with sleek shoulder-length dark hair, wearing a tailored charcoal blazer over a crisp cream blouse and pearl stud earrings, seated across the desk leaning slightly forward attentively.
- EYE CONTACT: Rachel is looking DIRECTLY into the camera lens with a warm, trustworthy, professional smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Rachel cleanly in the left-center (~28–36% from the left edge) framed by a tall bank window showing soft London street architecture on the far left, with the passport and university letter on the desk below her and generous headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the bank branch glass partitions, indoor plants, and softly out-of-focus background into the right half with calmer, darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, polished wood, paper, and tailored wool textures, refined warm interior lighting, cinematic depth of field.
```

---

### Stage 10 — `bg_10.webp` | Campus Registration (ثبت‌نام حضوری دانشگاه)
- **ID:** `stage-10-campus-registration` | **Character:** Ambassador Sophie (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person new-student point of view (POV) standing at a bustling British university student hub registration desk on orientation day. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing in front of a campus welcome booth inside a grand modern-meets-historic university atrium.
- On the foreground-left registration counter sit a printed magnetic student ID card with lanyard, campus welcome folders, and a folded university campus map.
- In the background, high arched windows, university banners, and softly blurred excited new students with backpacks and campus staff moving around.

Main Character & Action:
- Ambassador Sophie, an enthusiastic university student ambassador in her early 20s with warm tanned skin, bright hazel eyes, and wavy dark blonde hair, wearing a bright royal-blue university branded hoodie/polo and a "Student Ambassador" lanyard, holding out the student ID card and welcome packet.
- EYE CONTACT: Ambassador Sophie is looking DIRECTLY into the camera lens with an excited, welcoming smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Ambassador Sophie cleanly in the left-center (~28–36% from the left edge) with the sunlit campus atrium windows on the far left and the student ID card on the counter below, leaving ample headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the bustling university hall, pillars, and softly blurred crowd of students into the right half with strong depth-of-field blur and calmer darker shadows for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, vibrant university campus colors, warm natural skylight streaming from the left, cinematic depth of field.
```

---

### Stage 11 — `bg_11.webp` | Freshers' Fair (نمایشگاه انجمن‌ها و کلوپ‌ها)
- **ID:** `stage-11-freshers-fair` | **Character:** Representative Maya (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) walking up to a colorful student club booth at an outdoor British university Freshers' Fair courtyard. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing directly in front of a decorated wooden/fabric student society stall in a lively university quad.
- On the foreground-left stall table sit colorful club flyers, a sign-up clipboard with pen, enamel club pins, and sports/debate/art props (e.g., a camera, sketchbook, or rugby ball).
- In the background, historic stone university buildings, festive string bunting flags, neighboring colorful club tents, and many softly blurred students mingling across the grassy courtyard.

Main Character & Action:
- Representative Maya, a vibrant, welcoming British-South Asian student in her early 20s with glossy black wavy hair, wearing a stylish denim jacket over a mustard sweater and colorful society pin badges, leaning cheerfully across the club table holding a sign-up clipboard and flyer.
- EYE CONTACT: Maya is looking DIRECTLY into the camera lens with an enthusiastic, inviting smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Representative Maya cleanly in the left-center (~28–36% from the left edge) beside the festive stall bunting and historic stone campus facade on the far left, with comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the Freshers' Fair stalls, trees, and blurred student crowd into the right half with deeper depth-of-field blur and slightly darker shaded courtyard tones so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, crisp autumn sunlight, rich brick and fabric textures, lively campus energy, cinematic depth of field.
```

---

### Stage 12 — `bg_12.webp` | Flat Kitchen Cooking (آشپزی مشترک در خوابگاه)
- **ID:** `stage-12-flat-kitchen-cooking` | **Character:** Flatmate Clara (Woman)
```text
Create a 16:9 widescreen stylized 3D animated feature-film illustration from a first-person student point of view (POV) inside a warm, lively shared student dorm kitchen in the evening. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing on one side of the shared kitchen island/counter looking toward the stove and prep area.
- On the foreground-left kitchen counter sit colorful spice jars, chopped fresh herbs and vegetables on a wooden cutting board, and ceramic bowls ready to share homemade dinner; gentle steam rises from a simmering skillet behind her.
- In the cozy kitchen background, warm hanging lights, tiled backsplash, spice racks, and a softly blurred flatmate grabbing plates near the far side.

Main Character & Action:
- Flatmate Clara, a warm, friendly German exchange student in her early 20s with braided blonde hair and rosy cheeks, wearing a cute linen apron over a cozy cream knit sweater with rolled-up sleeves, holding a wooden cooking spoon near a steaming pot while gesturing warmly toward the food.
- EYE CONTACT: Clara turns from the stove and looks DIRECTLY into the camera lens with a cheerful, hospitable smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Clara cleanly in the left-center (~28–36% from the left edge) beside the warm kitchen window showing evening London twilight on the far left and the cutting board/spices at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the kitchen cabinets, dining table edge, and softly blurred evening shadows into the right half with calmer, darker warm tones so a dark frosted glass UI card sits cleanly over the right side.

Visual style: High-end stylized 3D animated film aesthetic, glowing kitchen steam, rich ceramic, wood, and food textures, cozy golden evening light, cinematic depth of field.
```

---

### Stage 13 — `bg_13.webp` | Student Pub Night (شب بازی در پاب دانشجویی)
- **ID:** `stage-13-student-pub-night` | **Character:** Student Toby (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person friend point of view (POV) sitting at a cozy wooden booth table inside a traditional warm British student pub on a Friday trivia night. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated at a dark oak pub table looking across at your friend.
- On the foreground-left wooden table sit a trivia quiz notepad with a pen, bowls of crisps/snacks, and tall frosted glasses of non-alcoholic apple/ginger soda and mocktails.
- In the rich atmospheric background, warm mahogany wood paneling, vintage framed art, glowing Edison pendant bulbs, a chalkboard/quiz corner, and softly blurred groups of cheerful students chatting and laughing at other booths.

Main Character & Action:
- Student Toby, a humorous, lively British student in his early 20s with tousled ginger-brown hair and freckles, wearing a casual corduroy jacket over a striped shirt, leaning slightly forward on the table holding a trivia card and pen playfully.
- EYE CONTACT: Toby is looking DIRECTLY into the camera lens with an amused, mischievous, friendly grin as if asking a trivia question.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Toby cleanly in the left-center (~28–36% from the left edge) beside a warm amber stained-glass pub window on the far left and the trivia sheet/snacks on the foreground-left table, with comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the warm dimly lit pub interior, wooden booths, and softly blurred patrons into the right half with richer darker amber shadows so a dark frosted glass UI card sits cleanly over the right side.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm golden pub glow, rich oak wood and cozy fabric textures, cinematic depth of field.
```

---

### Stage 14 — `bg_14.webp` | Laundry Room Mishap (ماجرای ماشین لباسشویی)
- **ID:** `stage-14-laundry-room-mishap` | **Character:** Resident Sarah (Woman)
```text
Create a 16:9 widescreen stylized 3D animated feature-film illustration from a first-person student point of view (POV) inside a bright, realistic basement student dorm laundry room. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing beside a row of modern front-loading commercial washing machines with circular glass doors.
- In the foreground-left, a blue plastic laundry basket filled with folded clothes and a bottle of detergent sits near the washing machine whose small glowing dial/door light draws attention.
- Along the back of the room, neatly aligned washers and dryers, warm overhead fluorescent-and-warm-accent lighting, folding tables, and another softly blurred student folding laundry in the background.

Main Character & Action:
- Resident Sarah, a friendly, helpful senior student resident in her early 20s with dark curly bobbed hair and warm brown eyes, wearing a relaxed oversized university sweatshirt and jeans, leaning near the washing machine control dial and pointing gently to show the wash cycle setting.
- EYE CONTACT: Sarah turns her head toward the viewer and looks DIRECTLY into the camera lens with a reassuring, friendly smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Resident Sarah cleanly in the left-center (~28–38% from the left edge) right beside the front-load washing machine on the far left and the laundry basket at the lower-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the row of washing machines, folding counter, and softly blurred background into the right half with gentle depth-of-field blur and calmer, darker cool-slate shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end stylized 3D animated film aesthetic, realistic stainless steel, glass, and cotton fabric textures, authentic basement laundry lighting, cinematic depth of field.
```

---

### Stage 15 — `bg_15.webp` | Campus Coffee Shop (کافه پردیس و استراحت)
- **ID:** `stage-15-campus-coffee-shop` | **Character:** Barista Jack (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student customer point of view (POV) standing at the counter of a bustling university campus coffee shop between lectures. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing right in front of the warm wooden espresso counter, looking across at the barista.
- On the foreground-left counter sit a glass pastry display dome with croissants and muffins, a contactless card reader terminal, and a steaming ceramic/paper coffee cup with latte art.
- Behind the counter, a gleaming chrome espresso machine releasing gentle steam, shelves of ceramic mugs, and in the cafe background, softly blurred students with laptops and backpacks sitting at tables or waiting in line.

Main Character & Action:
- Barista Jack, a fast-paced, cheerful university barista in his mid-20s with neatly combed dark hair, wearing a dark canvas coffee apron over a crisp rolled-sleeve chambray shirt, holding a steaming milk pitcher or freshly poured latte ready to hand over.
- EYE CONTACT: Jack is looking DIRECTLY into the camera lens with an energetic, welcoming smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Barista Jack cleanly in the left-center (~28–36% from the left edge) beside the warm glowing espresso machine and pastry case on the left, with generous headroom above his head for clean 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the warm wooden coffee bar, chalkboard menu wall (no readable text), and softly blurred seated students into the right half with calmer, darker amber shadows for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich roasted coffee tones, shiny chrome and warm oak textures, cozy golden café light, cinematic depth of field.
```

---

### Stage 16 — `bg_16.webp` | Lecture Hall Icebreaker (اولین لکچر و همکلاسی جدید)
- **ID:** `stage-16-lecture-hall-icebreaker` | **Character:** Classmate Emma (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) seated in a grand tiered university lecture hall just before the morning lecture starts. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV sitting in a padded wooden lecture seat, angled slightly toward the classmate seated directly to your left while the tiered lecture rows slope downward toward the front podium ahead.
- All lecture hall seats face FORWARD (away/downward toward the distant blackboard/screen at the front, NOT toward the camera).
- In the lower-left foreground, include the fold-down wooden desk surface with an open spiral notebook, pen, and smartphone.
- Dozens of diverse university students fill the tiered rows ahead and to the side (seen from behind/side, softly out of focus), chatting quietly or opening laptops—a lively, realistic full lecture hall.

Main Character & Action:
- Classmate Emma, a polite, motivated 20-year-old British student with neat chestnut hair tucked behind her ear and stylish tortoiseshell glasses, wearing a cozy sage-green knit sweater with a backpack resting on her lap/side, seated directly beside you on the left with her notebook open.
- EYE CONTACT: Emma turns naturally toward you and looks DIRECTLY into the camera lens with a warm, friendly icebreaker smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Classmate Emma cleanly in the left-center (~26–36% from the left edge) with the notebook desk at the bottom-left and tall arched lecture hall windows softly glowing on the far left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the sloping rows of seated students and wooden lecture theater into the right half with deeper depth-of-field blur and slightly darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm oak wood and soft wool textures, cinematic university theater lighting, natural depth of field.
```

---

### Stage 17 — `bg_17.webp` | Seminar Discussion (بحث و اظهار نظر در کلاس سمینار)
- **ID:** `stage-17-seminar-discussion` | **Character:** Dr. Harrison (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) seated around an interactive seminar table inside a classic British university classroom. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV sitting at a polished seminar table looking across toward the seminar instructor at the front-left of the table.
- On the foreground-left table surface sit a printed academic article, handwritten notes, and a pen.
- Around the sides and right background of the seminar table, 5–6 diverse university classmates sit attentively (softly out of focus, looking toward the discussion), creating an authentic academic seminar atmosphere.

Main Character & Action:
- Dr. Harrison, an intellectually sharp, encouraging British lecturer in his late 40s with salt-and-pepper hair, wearing a navy corduroy blazer over a button-down shirt, leaning slightly forward with one hand gesturing thoughtfully as he invites the viewer's argument.
- EYE CONTACT: Dr. Harrison is looking DIRECTLY into the camera lens with an engaged, curious, respectful academic expression.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Dr. Harrison cleanly in the left-center (~28–36% from the left edge) near a classic university blackboard/bookshelf and tall sunlit window on the far left, with comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the seminar room wall, bookshelves, and softly blurred seated classmates into the right half with gentler focus and darker calm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm wood and paper textures, natural afternoon classroom daylight from the left, cinematic depth of field.
```

---

### Stage 18 — `bg_18.webp` | Campus Library Hunt (پیدا کردن منابع در کتابخانه)
- **ID:** `stage-18-campus-library-hunt` | **Character:** Librarian David (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) standing at the information desk inside a vast, atmospheric multi-level university library. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing across a solid oak library reference desk.
- On the foreground-left desk sit a stack of thick academic hardcover reference books, a barcode scanner, and a small desk lamp glowing warmly.
- Towering wooden bookshelves packed with colorful books rise in the background alongside warm brass study lamps, quiet reading pods, and softly blurred students studying with laptops and carrying books.

Main Character & Action:
- Librarian David, a calm, experienced, kind-eyed British librarian in his early 50s with neat silver-blond hair and round wire-frame glasses, wearing a soft wool cardigan vest over a plaid shirt and a library staff badge, holding an open catalog book or gesturing helpfully toward the stacks.
- EYE CONTACT: David is looking DIRECTLY into the camera lens with a gentle, quiet, welcoming smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Librarian David cleanly in the left-center (~28–36% from the left edge) framed by towering warm bookshelves and a glowing desk lamp on the far left, leaving generous headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the deep library aisles, warm upper mezzanine balconies, and softly blurred students into the right half with rich depth-of-field blur and darker calm shadows for a dark frosted glass UI card.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich aged leather book bindings and warm oak textures, cozy golden library lamp lighting, cinematic depth of field.
```

---

### Stage 19 — `bg_19.webp` | Study Group Formation (تشکیل تیم پروژه درسی)
- **ID:** `stage-19-study-group-formation` | **Character:** Student Oliver (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) sitting at a collaborative round table in a modern sunlit university student study lounge. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated across the study table facing your prospective teammate.
- On the foreground-left table sit an open laptop, colorful sticky notes, a project schedule planner, pens, and takeaway coffee cups.
- In the background, modern glass study pods, acoustic wood panels, plants, and softly blurred student groups working together on laptops—lively and collaborative.

Main Character & Action:
- Student Oliver, an organized, collaborative British student in his early 20s with neatly parted dark brown hair, wearing a clean olive crewneck sweater over a collared shirt, leaning forward attentively with a pen over his project notebook.
- EYE CONTACT: Oliver is looking DIRECTLY into the camera lens with an open, enthusiastic, team-oriented smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Student Oliver cleanly in the left-center (~28–36% from the left edge) beside bright lounge windows showing leafy campus trees on the far left and the laptop/planner at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the modern student lounge interior and softly blurred study groups into the right half with gentle depth-of-field blur and slightly darker, calmer shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, modern wood, glass, and soft cotton knit textures, crisp natural daylight, cinematic depth of field.
```

---

### Stage 20 — `bg_20.webp` | Professor Office Hours (ملاقات در دفتر استاد راهنما)
- **ID:** `stage-20-professor-office-hours` | **Character:** Professor Clark (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) sitting across the desk inside a warm, scholarly British professor's office during office hours. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated in a visitor chair facing Professor Clark's wooden office desk.
- On the foreground-left desk sit a marked-up essay draft, a fountain pen, stacked academic journals, and a steaming mug of British tea.
- Behind him, floor-to-ceiling wooden bookshelves brimming with classic books, framed diplomas/prints, and an arched campus window with soft golden afternoon sunbeams filtering in.

Main Character & Action:
- Professor Clark, a distinguished, encouraging senior British professor in his late 50s with neat silver-gray hair, neatly trimmed silver beard and mustache, and fine wire-rimmed glasses, wearing a classic brown tweed blazer over a light blue button-down shirt and subtle tie, seated comfortably leaning slightly forward over your paper.
- EYE CONTACT: Professor Clark is looking DIRECTLY into the camera lens with a thoughtful, encouraging, mentor-like smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Professor Clark cleanly in the left-center (~28–36% from the left edge) beside the warm sunlit office window on the far left and the essay draft on the desk below, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the rich dark-wood bookshelves and softly shaded office corner into the right half with strong depth-of-field blur and deeper warm shadows so a dark frosted glass UI card sits cleanly over the right side.

Visual style: High-end Pixar/Disney 3D animation aesthetic, tweed fabric, worn book spines, and polished walnut wood textures, golden afternoon sunbeams, cinematic depth of field.
```

---

### Stage 21 — `bg_21.webp` | Ordering Takeaway (سفارش تلفنی غذا برای درس‌خواندن)
- **ID:** `stage-21-ordering-takeaway` | **Character:** Order Taker Marco (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person late-night perspective looking directly at an Italian pizzeria order taker inside a warm, glowing London takeaway shop past midnight. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level direct view across the bustling late-night takeaway pizzeria counter as if connected face-to-face during the phone order.
- On the foreground-left stainless-steel/wooden counter sit stacked blank cardboard pizza boxes, small garlic dip tubs, and a handwritten order pad with pen.
- Behind Marco, a glowing brick pizza oven with warm orange flames, chefs tossing dough (softly blurred), hanging herbs, and dark rainy midnight London street lights glowing faintly through the front window.

Main Character & Action:
- Order Taker Marco, a lively, busy Italian-British pizzeria worker in his early 30s with dark curly hair, expressive eyebrows, wearing a red-and-white striped shirt under a flour-dusted black apron and a light phone headset/earpiece at his ear, holding a pen over the order pad ready to take toppings and delivery address.
- EYE CONTACT: Marco is looking DIRECTLY into the camera lens with an animated, focused yet friendly expression as he confirms the pizza order.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Marco cleanly in the left-center (~28–36% from the left edge) with the warm glowing pizza oven on the far left and stacked pizza boxes at the lower-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the dimly lit pizzeria counter, blurred kitchen prep area, and midnight street reflections into the right half with deeper shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm brick-oven amber glow against dark midnight blue outside, flour-dusted fabric and crisp crust textures, cinematic depth of field.
```

---

### Stage 22 — `bg_22.webp` | NHS Clinic GP Visit (سرماخوردگی پاییزی و کلینیک)
- **ID:** `stage-22-nhs-clinic-gp-visit` | **Character:** Dr. Watson (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person patient point of view (POV) seated in a calm, clean British NHS GP clinic consultation room on a rainy autumn day. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated in the patient chair across from the doctor's clean wooden medical desk.
- On the foreground-left desk sit a prescription pad, a clean medical pen, a box of tissues, and a digital thermometer/otoscope tray.
- Behind the doctor, a neat medical examination wall with subtle cabinets, a small sink, and a frosted clinic window showing soft rainy autumn London daylight outside.

Main Character & Action:
- Dr. Watson, an empathetic, attentive British female GP doctor in her late 30s with warm brown hair neatly pulled back, wearing a smart burgundy blouse/knit top with a stethoscope draped comfortably around her neck and an NHS clinic ID badge, leaning slightly forward on the desk.
- EYE CONTACT: Dr. Watson is looking DIRECTLY into the camera lens with a gentle, caring, reassuring expression as she listens to the patient's symptoms.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Dr. Watson cleanly in the left-center (~28–36% from the left edge) beside the rainy autumn clinic window on the far left and the medical desk at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the clean consultation room wall, blurred medical cabinets, and calm shaded interior into the right half with soft depth-of-field blur and slightly darker calm tones so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, clean warm clinic lighting balanced with cool rainy window light, realistic fabric and brushed metal textures, cinematic depth of field.
```

---

### Stage 23 — `bg_23.webp` | Local Pharmacy Visit (مشاوره در داروخانه محلی)
- **ID:** `stage-23-local-pharmacy-visit` | **Character:** Pharmacist Patel (Woman)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person customer point of view (POV) standing at a well-organized British high-street community pharmacy counter. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing across the clean bright pharmacy consultation counter.
- On the foreground-left counter sit a small paper pharmacy bag, a clean colorful box of non-drowsy cold/allergy tablets (no readable brand text), and a small card tray.
- Behind the counter, neat illuminated shelves stocked with colorful medicine bottles and boxes (softly blurred), and in the foreground/side background, a couple of softly blurred customers browsing nearby shelves.

Main Character & Action:
- Pharmacist Patel, a caring, experienced British South Asian woman in her late 30s with glossy black hair in a neat bun and warm dark eyes, wearing a crisp white pharmacist coat over a smart teal blouse with a name badge, gently holding out a medicine box while explaining dosage clearly.
- EYE CONTACT: Pharmacist Patel is looking DIRECTLY into the camera lens with a warm, reassuring, attentive smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Pharmacist Patel cleanly in the left-center (~28–36% from the left edge) with the pharmacy counter and paper bag below her and neatly lit shelves behind her left shoulder, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the pharmacy aisles, softly blurred shoppers, and dimmed interior depth into the right half with calmer, slightly darker ambient shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, crisp clean white coat and glossy packaging textures, balanced warm-clean retail lighting, cinematic depth of field.
```

---

### Stage 24 — `bg_24.webp` | Student Job Interview (مصاحبه کار پاره‌وقت در پردیس)
- **ID:** `stage-24-student-job-interview` | **Character:** Manager Arthur (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person applicant point of view (POV) sitting at a quiet corner table inside a stylish university campus café for a part-time barista job interview. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated across a wooden café table from the hiring manager.
- On the foreground-left table sit a printed CV/resume sheet in a folder, a neat pen, Manager Arthur's open interview clipboard, and a ceramic coffee cup.
- Behind him, the warm campus café interior with espresso bar, pendant lights, indoor plants, and softly blurred students and baristas working in the background.

Main Character & Action:
- Manager Arthur, a practical, discerning British café manager in his early 40s with neatly trimmed dark hair and short beard, wearing a smart dark olive button-down shirt with rolled sleeves and a café manager lanyard, seated attentively with clasped hands or holding a pen over the CV.
- EYE CONTACT: Manager Arthur is looking DIRECTLY into the camera lens with an attentive, fair, subtly encouraging interview expression.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Manager Arthur cleanly in the left-center (~28–36% from the left edge) beside a sunlit café window on the far left and the CV folder on the table below, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the warm café seating, blurred espresso counter, and darker shaded wood wall into the right half so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich warm wood, paper, and cotton textures, cozy afternoon café lighting, cinematic depth of field.
```

---

### Stage 25 — `bg_25.webp` | First Shift Rush (اولین شیفت کاری و مشتری عجول)
- **ID:** `stage-25-first-shift-rush` | **Character:** Customer Alex (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person barista point of view (POV) standing BEHIND a busy campus café counter during a bustling lunchtime rush. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV from behind the espresso counter looking across at the impatient customer standing in front of the till.
- In the lower-left foreground, include the top edge of the café counter with a chrome espresso tamper, a steaming takeaway cup lid, and the point-of-sale screen edge—grounding that YOU are the barista working the shift.
- Behind Customer Alex in the café, a long lively lunchtime queue of softly blurred students waiting with backpacks and books, creating authentic rush-hour pressure.

Main Character & Action:
- Customer Alex, a hurried, slightly tense university student in his early 20s with tousled dark blond hair, wearing a tweed/wool autumn coat over a hoodie with a backpack strap over one shoulder, holding a phone in one hand and glancing down slightly at his wristwatch with the other while waiting for his coffee before class.
- EYE CONTACT: Alex looks up directly into the camera lens with an impatient, pressed-for-time yet polite expression, expecting quick service.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Customer Alex cleanly in the left-center (~28–36% from the left edge) across the counter with the café entrance daylight on the far left and the barista counter props at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the busy café queue and softly blurred interior into the right half with strong depth-of-field blur and slightly darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, dynamic lunchtime café energy, warm wood, wool coat, and gleaming espresso counter textures, cinematic depth of field.
```

---

### Stage 26 — `bg_26.webp` | Kitchen Chore Conflict (حل اختلاف و نظافت آشپزخانه)
- **ID:** `stage-26-kitchen-chore-conflict` | **Character:** Flatmate Lucas (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person flatmate point of view (POV) inside a shared student dorm kitchen with an untidy sink area. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing in the shared kitchen facing your flatmate near the kitchen counter and sink.
- On the foreground-left/side counter and sink, include a realistic small stack of unwashed plates, mugs, a frying pan, and a yellow dish sponge—grounding the conflict visually without cluttering the character's face.
- On the wall or fridge edge nearby, a simple blank magnetic weekly chore grid/notepad with a marker.

Main Character & Action:
- Flatmate Lucas, an easygoing, slightly sheepish British/European student in his early 20s with messy brown curls, wearing a cozy relaxed gray hoodie and sweatpants, leaning casually against the kitchen counter with one hand scratching the back of his neck or holding a mug apologetically.
- EYE CONTACT: Lucas is looking DIRECTLY into the camera lens with a slightly guilty yet friendly, approachable expression ready to talk it out.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Flatmate Lucas cleanly in the left-center (~28–38% from the left edge) beside the kitchen sink/counter with dishes at the lower-left and soft overcast daylight from the kitchen window on the far left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the kitchen cabinets, dining nook, and softly blurred evening interior into the right half with calmer, darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, authentic lived-in student apartment textures, natural indoor lighting, cinematic depth of field.
```

---

### Stage 27 — `bg_27.webp` | Exam Cramming Night (شب امتحان و مرور جمعی جزوات)
- **ID:** `stage-27-exam-cramming-night` | **Character:** Study Partner Liam (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student point of view (POV) sitting at a table inside a cozy late-night university study lounge before final exams. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated at a wooden study table lit by warm desk lamps, looking across at your study partner.
- On the foreground-left table sit thick open textbooks, colorful highlighted paper notes, a yellow highlighter, an open laptop, and two half-empty ceramic coffee mugs.
- Behind Liam, dark rainy night campus windows reflecting warm lamp light, bookshelves, and a few other softly blurred tired students quietly cramming at distant tables.

Main Character & Action:
- Study Partner Liam, a slightly tired yet dedicated 21-year-old student with tousled dark hair, slightly tired eyes, wearing a comfortable navy fleece/knit sweater with pushed-up sleeves, leaning over his open study notes holding a highlighter pen.
- EYE CONTACT: Liam looks up from his notes DIRECTLY into the camera lens with an earnest, determined, supportive expression as if reviewing a tough exam question together.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Study Partner Liam cleanly in the left-center (~28–36% from the left edge) lit by the warm golden desk lamp on the far left with the textbooks and mugs at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the dimly lit night study lounge, dark windows, and softly blurred distant students into the right half with deep cozy night shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, dramatic warm desk-lamp glow contrasting with deep midnight blue night windows, paper and knit textures, cinematic depth of field.
```

---

### Stage 28 — `bg_28.webp` | Final Project Presentation (ارائه نهایی سمینار ترم اول)
- **ID:** `stage-28-final-project-presentation` | **Character:** Professor Clark (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person student presenter point of view (POV) standing behind a wooden seminar podium looking out toward the academic committee and audience in a prestigious British university hall. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing at the speaker's lectern looking out into the seminar room.
- In the lower-left foreground, include the top edge of the wooden podium with a small microphone and printed presentation note cards—grounding that YOU are giving the presentation.
- In the front row seats facing you, Professor Clark sits at the committee table alongside two softly blurred colleagues and a row of attentive students watching from behind/side in the background.

Main Character & Action:
- Professor Clark (same distinguished senior British professor as Stage 20: neat silver-gray hair, neatly trimmed silver beard and mustache, wire-rimmed glasses, classic brown tweed blazer over shirt and tie), seated in the front committee row with an open evaluation notepad and pen in front of him.
- EYE CONTACT: Professor Clark is looking DIRECTLY into the camera lens with an attentive, respectful, intellectually engaged expression—listening closely and asking a sharp follow-up question.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Professor Clark cleanly in the left-center (~28–36% from the left edge) framed by tall wood-paneled seminar room windows on the far left and the foreground podium edge at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the wood-paneled lecture room, committee colleagues, and softly blurred seated audience into the right half with stronger depth-of-field blur and darker warm shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, rich oak wood paneling, tweed wool, and warm academic spotlighting, cinematic depth of field.
```

---

### Stage 29 — `bg_29.webp` | Christmas Market Shopping (خرید در بازارچه کریسمس)
- **ID:** `stage-29-christmas-market-shopping` | **Character:** Stall Owner Hans (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person shopper point of view (POV) standing before a charming wooden artisan stall at a snowy London Christmas market at night. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV standing in front of a festively decorated timber market stall dusted with soft snow.
- On the foreground-left wooden stall counter sit handcrafted wooden ornaments, wool scarves, wrapped small souvenirs, and a steaming ceramic mug of spiced apple cider/hot chocolate topped with cinnamon.
- Behind and across the market square, glowing warm fairy string lights, festive fir garlands, falling soft snowflakes, and softly blurred bundled-up shoppers strolling happily through the winter evening.

Main Character & Action:
- Stall Owner Hans, a cheerful, rosy-cheeked European artisan in his late 40s with curly salt-and-pepper hair and a warm friendly mustache/beard, wearing a cozy dark green knit winter sweater, wool scarf, and leather craft apron, holding out a charming handcrafted souvenir ornament and a warm festive drink.
- EYE CONTACT: Hans is looking DIRECTLY into the camera lens with a hearty, jolly, welcoming holiday smile.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Stall Owner Hans cleanly in the left-center (~28–36% from the left edge) framed by glowing golden fairy lights, pine garlands, and falling snow on the far left and the wooden craft counter at the bottom-left, leaving comfortable headroom for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the snowy evening Christmas market lane and softly blurred festive lights/shoppers into the right half with dreamy bokeh blur and deep cool-indigo/warm-amber night shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, magical golden Christmas bokeh against crisp winter snow, rich knit wool and carved wood textures, cinematic depth of field.
```

---

### Stage 30 — `bg_30.webp` | End of Term Celebration (شام جشن پایان ترم و خداحافظی)
- **ID:** `stage-30-end-of-term-celebration` | **Character:** Flatmate Mateo (Man)
```text
Create a 16:9 widescreen Pixar-style 3D animated illustration from a first-person friend point of view (POV) seated at a warm, celebratory dinner table inside a cozy festive London restaurant at night. No text, no UI elements, no watermarks.

Camera & Spatial Orientation (CRITICAL):
- Eye-level first-person POV seated at a candlelit wooden dinner table surrounded by friends celebrating the end of the first semester.
- On the foreground-left table sit warm plates of celebratory dinner food, flickering table candles, and raised glasses of sparkling juice/lemonade for a toast.
- Around the right side of the table and restaurant background, 3–4 softly blurred close college friends smiling and raising glasses, warm fairy lights, festive winter decor, and dark London evening windows outside.

Main Character & Action:
- Flatmate Mateo (same character as Stage 6: energetic, warm 22-year-old Spanish student with olive skin, wavy dark brown hair, neat light stubble, expressive brown eyes), dressed in a smart-casual dark navy knit sweater over a crisp white collared shirt, raising his glass warmly toward you for a celebratory toast.
- EYE CONTACT: Mateo is looking DIRECTLY into the camera lens with a proud, joyful, heartfelt smile celebrating a great semester together.

16:9 Framing for Mobile & Desktop Dual Use:
- Left-half focal zone (0% to 50% width): Position Mateo cleanly in the left-center (~28–36% from the left edge) beside the warm candlelit restaurant window and glowing fairy lights on the far left, with his raised glass and dinner plates clearly framed and comfortable headroom above his head for 9:16 mobile cropping.
- Right-half atmospheric zone (50% to 100% width): Extend the dinner table, softly blurred celebrating friends, and warm shadowy restaurant interior into the right half with rich golden bokeh and darker cozy ambient shadows so a dark frosted glass UI card sits cleanly on the right.

Visual style: High-end Pixar/Disney 3D animation aesthetic, warm golden candlelight and festive bokeh, rich fabric and food textures, emotional celebratory atmosphere, cinematic depth of field.
```
