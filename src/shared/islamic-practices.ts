import { TrilingualText } from './quran-seo-knowledge';
import { ThumbnailBadgeId } from './thumbnail-types';
import { ColorGradePresetId, TitleCardPresetId } from './types';

export type IslamicPracticeCategory =
  | 'friday'
  | 'sleep'
  | 'daily'
  | 'prayer'
  | 'healing'
  | 'seasonal';

export type HadithAuthenticityGrade =
  | 'sahih'
  | 'hasan'
  | 'popular-no-specific-hadith';

export interface IslamicPracticePreset {
  id: string;
  category: IslamicPracticeCategory;
  authenticity: HadithAuthenticityGrade;
  surah: number;
  fromAyah: number;
  toAyah: number;
  name: TrilingualText;
  occasionLabel: TrilingualText; // Short badge / header chip
  timing: TrilingualText;        // When to recite
  hookTitle: TrilingualText;     // Dignified thumbnail hook title
  hookSubtitle: TrilingualText;  // Dignified thumbnail subtitle
  summary: TrilingualText;       // Brief accurate description
  virtue?: TrilingualText;       // Only verified/established virtues or honest reflection notes
  hadithRef?: TrilingualText;    // Only for sahih / hasan narrations
  authenticityNote: TrilingualText; // Transparent scholarly note
  keywords: {
    bn: string[];
    en: string[];
    ar: string[];
  };
  hashtags: {
    bn: string[];
    en: string[];
    ar: string[];
  };
  recommendedVideoPresetId: string;
  recommendedBadgeId: ThumbnailBadgeId;
  recommendedColorGrade: ColorGradePresetId;
  recommendedThemeColor: string;
  recommendedTitleCardPreset: TitleCardPresetId;
}

export const ISLAMIC_PRACTICE_CATEGORIES: Array<{
  id: IslamicPracticeCategory;
  label: string;
}> = [
  { id: 'friday', label: 'Friday' },
  { id: 'sleep', label: 'Sleep / Night' },
  { id: 'daily', label: 'Morning & Daily' },
  { id: 'prayer', label: 'Salah & Sunnah' },
  { id: 'healing', label: 'Protection & Ruqyah' },
  { id: 'seasonal', label: 'Ramadan & Ease' },
];

export const AUTHENTICITY_GRADE_META: Record<
  HadithAuthenticityGrade,
  { label: string; shortLabel: string; className: string }
> = {
  sahih: {
    label: 'Sahih Sunnah',
    shortLabel: 'Sahih',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
  hasan: {
    label: 'Hasan / Established',
    shortLabel: 'Hasan',
    className: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  'popular-no-specific-hadith': {
    label: 'Popular Practice (General Reward)',
    shortLabel: 'Popular',
    className: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
  },
};

/**
 * Curated catalog of Islamic recitation occasions and practices.
 * Strictly distinguishes authentic Sahih/Hasan Sunnah reports from popular customary practices
 * so creators never misattribute weak or unverified promises to the Prophet (SAW).
 */
export const ISLAMIC_PRACTICE_PRESETS: IslamicPracticePreset[] = [
  // =========================================================================
  // 1. FRIDAY (JUMU'AH)
  // =========================================================================
  {
    id: 'friday-kahf',
    category: 'friday',
    authenticity: 'sahih',
    surah: 18,
    fromAyah: 1,
    toAyah: 110,
    name: {
      bn: 'জুমার দিন — সূরা আল-কাহফ',
      en: 'Friday (Jumu’ah) — Surah Al-Kahf',
      ar: 'يوم الجمعة — سورة الكهف',
    },
    occasionLabel: {
      bn: 'জুমার সুন্নাহ',
      en: 'Jumu’ah Sunnah',
      ar: 'سنة يوم الجمعة',
    },
    timing: {
      bn: 'বৃহস্পতিবার সূর্যাস্ত থেকে শুক্রবার সূর্যাস্ত পর্যন্ত',
      en: 'Thursday sunset until Friday sunset',
      ar: 'من غروب شمس الخميس إلى غروب شمس الجمعة',
    },
    hookTitle: {
      bn: 'জুমার দিনের বিশেষ আমল',
      en: 'FRIDAY SUNNAH • LIGHT & GUIDANCE',
      ar: 'نور ما بين الجمعتين',
    },
    hookSubtitle: {
      bn: 'Thursday Maghrib to Friday Maghrib',
      en: 'Recite Surah Al-Kahf Every Friday',
      ar: 'تلاوة سورة الكهف يوم الجمعة',
    },
    summary: {
      bn: 'প্রতি জুমুআর দিন সূরা আল-কাহফ তিলাওয়াত করা একটি প্রতিষ্ঠিত সুন্নাহ। বৃহস্পতিবার সূর্যাস্তের পর থেকে শুক্রবার সূর্যাস্ত পর্যন্ত যেকোনো সময় পাঠ করা যায়।',
      en: 'Reciting Surah Al-Kahf between Thursday sunset and Friday sunset is an established Friday Sunnah bringing light and reflection between the two Fridays.',
      ar: 'قراءة سورة الكهف في ليلة الجمعة أو يومها سنة ثابتة تضيء للمؤمن نوراً ما بين الجمعتين.',
    },
    virtue: {
      bn: 'যে ব্যক্তি জুমুআর দিন সূরা আল-কাহফ পাঠ করবে, তার জন্য এক জুমুআ থেকে অপর জুমুআ পর্যন্ত বিশেষ নূর উদ্ভাসিত হবে।',
      en: 'Whoever recites Surah Al-Kahf on Friday will have a light shining for him between the two Fridays.',
      ar: 'من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين.',
    },
    hadithRef: {
      bn: 'আল-হাকিম (মুসতাদরাক ২/৩৯৯), বায়হাকী; সহীহুল জামে ৬৪৭০ (আলবানী)',
      en: 'Al-Hakim 2/399, al-Bayhaqi; Sahih al-Jami‘ 6470 (authenticated by al-Albani)',
      ar: 'الحاكم والبيهقي؛ صححه الألباني في صحيح الجامع ٦٤٧٠',
    },
    authenticityNote: {
      bn: 'সহীহ/হাসান হাদিস দ্বারা প্রমাণিত জুমার আমল। পাশাপাশি বেশি করে দরুদ পাঠ করুন।',
      en: 'Authenticated Friday Sunnah report. Pair your upload with a reminder to send Salawat upon the Prophet (SAW).',
      ar: 'ثابت في فضل سورة الكهف يوم الجمعة مع استحباب الإكثار من الصلاة على النبي ﷺ.',
    },
    keywords: {
      bn: ['সূরা কাহফ জুমার দিন', 'জুমার দিনের আমল', 'জুমুআ মোবারক সূরা কাহফ', 'সূরা আল কাহফ সম্পূর্ণ'],
      en: ['Surah Al Kahf Friday', 'Surah Kahf Jumuah', 'Friday Sunnah Recitation', 'Surah Kahf Full'],
      ar: ['سورة الكهف يوم الجمعة', 'سورة الكهف كاملة', 'سنن يوم الجمعة', 'نور ما بين الجمعتين'],
    },
    hashtags: {
      bn: ['#সূরা_কাহফ', '#জুমার_আমল', '#জুমুআ_সুন্নাহ'],
      en: ['#SurahKahf', '#FridaySunnah', '#Jumuah'],
      ar: ['#سورة_الكهف', '#يوم_الجمعة', '#سنة_الجمعة'],
    },
    recommendedVideoPresetId: 'single-photo-golden-rays',
    recommendedBadgeId: 'friday-kahf',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'kahf-dajjal-protection',
    category: 'friday',
    authenticity: 'sahih',
    surah: 18,
    fromAyah: 1,
    toAyah: 10,
    name: {
      bn: 'দাজ্জালের ফিতনা থেকে সুরক্ষা — কাহফ ১-১০',
      en: 'Protection from Dajjal — Kahf 1–10',
      ar: 'العصمة من الدجال — أول ١٠ آيات من الكهف',
    },
    occasionLabel: {
      bn: 'দাজ্জাল থেকে সুরক্ষা',
      en: 'First 10 of Al-Kahf',
      ar: 'العصمة من فتنة الدجال',
    },
    timing: {
      bn: 'মুখস্থ ও নিয়মিত তিলাওয়াত (বিশেষ করে শুক্রবার)',
      en: 'Memorize & recite regularly (especially Friday)',
      ar: 'الحفظ والمواظبة عليها لا سيما يوم الجمعة',
    },
    hookTitle: {
      bn: 'কাহফের প্রথম ১০ আয়াত',
      en: 'FIRST 10 VERSES OF AL-KAHF',
      ar: 'أول عشر آيات من سورة الكهف',
    },
    hookSubtitle: {
      bn: 'Memorize for Protection (Sahih Muslim 809)',
      en: 'Protection from the Trial of Dajjal',
      ar: 'عصمة من فتنة الدجال بإذن الله',
    },
    summary: {
      bn: 'সহীহ মুসলিমে বর্ণিত, সূরা আল-কাহফের প্রথম ১০টি আয়াত মুখস্থ ও আমল করলে দাজ্জালের ফিতনা থেকে সুরক্ষা পাওয়া যায়।',
      en: 'Narrated in Sahih Muslim: memorizing the first ten verses of Surah Al-Kahf safeguards the believer from the trial of Dajjal.',
      ar: 'ثبت في صحيح مسلم أن حفظ عشر آيات من أول سورة الكهف عصمة من فتنة الدجال.',
    },
    virtue: {
      bn: 'যে ব্যক্তি সূরা আল-কাহফের প্রথম দশটি আয়াত মুখস্থ করবে, সে দাজ্জালের ফিতনা থেকে নিরাপদ থাকবে।',
      en: 'Whoever memorizes the first ten verses of Surah Al-Kahf will be protected from the trial of Dajjal.',
      ar: 'من حفظ عشر آيات من أول سورة الكهف عُصم من الدجال.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮০৯, সুনান আবু দাউদ ৪৩২৩',
      en: 'Sahih Muslim 809, Sunan Abi Dawud 4323',
      ar: 'صحيح مسلم ٨٠٩، سنن أبي داود ٤٣٢٣',
    },
    authenticityNote: {
      bn: 'সহীহ মুসলিম দ্বারা প্রমাণিত। (অন্য বর্ণনায় শেষ ১০ আয়াতের কথাও এসেছে।)',
      en: 'Directly established in Sahih Muslim (another authentic variant also mentions the last 10 verses).',
      ar: 'ثابت في صحيح مسلم (وجاء في رواية أخرى أواخر سورة الكهف).',
    },
    keywords: {
      bn: ['সূরা কাহফ প্রথম ১০ আয়াত', 'দাজ্জাল থেকে বাঁচার আমল', 'কাহফ মুখস্থ'],
      en: ['First 10 verses Surah Kahf', 'Protection from Dajjal', 'Surah Kahf 1-10 memorize'],
      ar: ['أول عشر آيات من الكهف', 'العصمة من الدجال', 'سورة الكهف ١-١٠'],
    },
    hashtags: {
      bn: ['#সূরা_কাহফ', '#দাজ্জাল_থেকে_সুরক্ষা', '#জুমার_সুন্নাহ'],
      en: ['#SurahKahf', '#First10Verses', '#FridaySunnah'],
      ar: ['#سورة_الكهف', '#أول_عشر_آيات', '#يوم_الجمعة'],
    },
    recommendedVideoPresetId: 'royal-gold',
    recommendedBadgeId: 'friday-kahf',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#FBBF24',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'friday-fajr-sajdah',
    category: 'friday',
    authenticity: 'sahih',
    surah: 32,
    fromAyah: 1,
    toAyah: 30,
    name: {
      bn: 'জুমার ফজর — সূরা আস-সাজদাহ',
      en: 'Friday Fajr Sunnah — Surah As-Sajdah',
      ar: 'فجر الجمعة — سورة السجدة',
    },
    occasionLabel: {
      bn: 'জুমার ফজরের সুন্নাহ',
      en: 'Friday Fajr Sunnah',
      ar: 'سنة فجر الجمعة',
    },
    timing: {
      bn: 'শুক্রবার ফজরের সালাতের প্রথম রাকাত (সাথে সূরা আল-ইনসান)',
      en: 'First rak‘ah of Friday Fajr prayer (paired with Al-Insan)',
      ar: 'الركعة الأولى من صلاة فجر الجمعة (مع سورة الإنسان)',
    },
    hookTitle: {
      bn: 'জুমার ফজরের সুন্নাহ তিলাওয়াত',
      en: 'FRIDAY FAJR SUNNAH RECITATION',
      ar: 'قراءة فجر الجمعة المبارك',
    },
    hookSubtitle: {
      bn: 'Paired with Surah Al-Insan in 2nd Rak‘ah',
      en: 'Surah As-Sajdah • Sahih al-Bukhari 891',
      ar: 'سورة السجدة — صحيح البخاري ٨٩١',
    },
    summary: {
      bn: 'নবী কারীম (সা.) শুক্রবার ফজরের সালাতে সূরা আস-সাজদাহ ও সূরা আল-ইনসান তিলাওয়াত করতেন।',
      en: 'The Prophet (SAW) regularly recited Surah As-Sajdah (1st rak‘ah) and Surah Al-Insan (2nd rak‘ah) in Friday Fajr prayer.',
      ar: 'كان النبي ﷺ يقرأ في فجر الجمعة سورة السجدة وسورة الإنسان.',
    },
    virtue: {
      bn: 'শুক্রবার ফজরের সালাতে সূরা আস-সাজদাহ এবং সূরা আল-ইনসান পাঠ করা নবীজী (সা.)-এর নিয়মিত সুন্নাহ।',
      en: 'Reciting Surah As-Sajdah and Surah Al-Insan in Friday Fajr is established in Sahih al-Bukhari and Muslim.',
      ar: 'ثبت في الصحيحين قراءة السجدة والإنسان في صلاة فجر الجمعة.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৮৯১, সহীহ মুসলিম ৮৮০',
      en: 'Sahih al-Bukhari 891, Sahih Muslim 880',
      ar: 'صحيح البخاري ٨٩١، صحيح مسلم ٨٨٠',
    },
    authenticityNote: {
      bn: 'সহীহ বুখারী ও মুসলিম দ্বারা প্রমাণিত। (মাঝেমধ্যে অন্য সূরা পড়াও ভালো যাতে মানুষ একে ফরজ না ভাবে।)',
      en: 'Established in Sahih al-Bukhari & Muslim. Scholars note omitting occasionally so it is not mistaken as obligatory.',
      ar: 'متفق عليه؛ ويُستحب تركها أحياناً لئلا يُظن وجوبها.',
    },
    keywords: {
      bn: ['জুমার ফজরের সূরা', 'সূরা আস সাজদাহ', 'ফজরের সুন্নাহ তিলাওয়াত'],
      en: ['Friday Fajr Surah Sajdah', 'Surah As Sajdah Full', 'Jumuah Fajr Sunnah'],
      ar: ['سورة السجدة فجر الجمعة', 'قراءة فجر الجمعة', 'سورة السجدة كاملة'],
    },
    hashtags: {
      bn: ['#সূরা_সাজদাহ', '#জুমার_ফজর', '#সুন্নাহ'],
      en: ['#SurahSajdah', '#FridayFajr', '#Sunnah'],
      ar: ['#سورة_السجدة', '#فجر_الجمعة', '#سنة'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'jumuah-salat',
    recommendedColorGrade: 'fajr-mist',
    recommendedThemeColor: '#34D399',
    recommendedTitleCardPreset: 'celestial-emerald',
  },
  {
    id: 'friday-fajr-insan',
    category: 'friday',
    authenticity: 'sahih',
    surah: 76,
    fromAyah: 1,
    toAyah: 31,
    name: {
      bn: 'জুমার ফজর — সূরা আল-ইনসান (আদ-দাহর)',
      en: 'Friday Fajr Sunnah — Surah Al-Insan',
      ar: 'فجر الجمعة — سورة الإنسان',
    },
    occasionLabel: {
      bn: 'জুমার ফজরের সুন্নাহ',
      en: 'Friday Fajr Sunnah',
      ar: 'سنة فجر الجمعة',
    },
    timing: {
      bn: 'শুক্রবার ফজরের সালাতের দ্বিতীয় রাকাত',
      en: 'Second rak‘ah of Friday Fajr prayer',
      ar: 'الركعة الثانية من صلاة فجر الجمعة',
    },
    hookTitle: {
      bn: 'জুমার ফজরের তিলাওয়াত',
      en: 'SURAH AL-INSAN • FRIDAY FAJR',
      ar: 'سورة الإنسان — فجر الجمعة',
    },
    hookSubtitle: {
      bn: '2nd Rak‘ah Sunnah • Sahih al-Bukhari 891',
      en: 'Recited by the Prophet (SAW) on Fridays',
      ar: 'من هدي النبي ﷺ في فجر الجمعة',
    },
    summary: {
      bn: 'শুক্রবার ফজরের সালাতের দ্বিতীয় রাকাতে সূরা আল-ইনসান তিলাওয়াত করা সহীহ হাদিস দ্বারা প্রমাণিত সুন্নাহ।',
      en: 'Surah Al-Insan (Ad-Dahr) was regularly recited by the Prophet (SAW) in the second rak‘ah of Friday Fajr prayer.',
      ar: 'ثبت في الصحيحين قراءة سورة الإنسان في الركعة الثانية من صلاة فجر الجمعة.',
    },
    virtue: {
      bn: 'মানুষের সৃষ্টি, কৃতজ্ঞতা এবং জান্নাতিদের নেয়ামতের অনন্য বর্ণনা সমৃদ্ধ সূরা আল-ইনসান।',
      en: 'Reflects on human origin, gratitude, steadfastness, and the serene rewards of Paradise.',
      ar: 'تتحدث عن خلق الإنسان والشكر والجزاء الكريم للأبرار في الجنة.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৮৯১, সহীহ মুসলিম ৮৮০',
      en: 'Sahih al-Bukhari 891, Sahih Muslim 880',
      ar: 'صحيح البخاري ٨٩١، صحيح مسلم ٨٨٠',
    },
    authenticityNote: {
      bn: 'সহীহ বুখারী ও মুসলিম দ্বারা প্রমাণিত।',
      en: 'Authentic Sunnah established in Sahih al-Bukhari & Muslim.',
      ar: 'ثابت في الصحيحين.',
    },
    keywords: {
      bn: ['সূরা ইনসান জুমার ফজর', 'সূরা দাহর', 'ফজর তিলাওয়াত'],
      en: ['Surah Al Insan Friday Fajr', 'Surah Ad Dahr', 'Friday Fajr Recitation'],
      ar: ['سورة الإنسان فجر الجمعة', 'سورة الدهر', 'قراءة فجر الجمعة'],
    },
    hashtags: {
      bn: ['#সূরা_ইনসান', '#জুমার_ফজর', '#কুরআন'],
      en: ['#SurahInsan', '#FridayFajr', '#Quran'],
      ar: ['#سورة_الإنسان', '#فجر_الجمعة', '#قرآن'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'jumuah-salat',
    recommendedColorGrade: 'fajr-mist',
    recommendedThemeColor: '#38BDF8',
    recommendedTitleCardPreset: 'sacred-medina',
  },

  // =========================================================================
  // 2. BEFORE SLEEP / NIGHT
  // =========================================================================
  {
    id: 'night-mulk',
    category: 'sleep',
    authenticity: 'hasan',
    surah: 67,
    fromAyah: 1,
    toAyah: 30,
    name: {
      bn: 'প্রতি রাতে ঘুমানোর আগে — সূরা আল-মুলক',
      en: 'Every Night Before Sleep — Surah Al-Mulk',
      ar: 'قبل النوم كل ليلة — سورة الملك',
    },
    occasionLabel: {
      bn: 'রাতের আমল • শয়নের পূর্বে',
      en: 'Before Sleep • Nightly',
      ar: 'قبل النوم كل ليلة',
    },
    timing: {
      bn: 'প্রতি রাতে ঘুমানোর আগে (বা রাতের যেকোনো সময়)',
      en: 'Every night before sleeping',
      ar: 'كل ليلة قبل النوم',
    },
    hookTitle: {
      bn: 'প্রতি রাতে ঘুমানোর আগের আমল',
      en: 'RECITE EVERY NIGHT BEFORE SLEEP',
      ar: 'سورة الملك قبل النوم',
    },
    hookSubtitle: {
      bn: 'Intercessor for Its Reciter (Tirmidhi 2891)',
      en: 'Peaceful Nightly Sunnah • 30 Verses',
      ar: 'المنجية والشفيعة لصاحبها بإذن الله',
    },
    summary: {
      bn: 'সূরা আল-মুলক (৩০ আয়াত) প্রতি রাতে ঘুমানোর পূর্বে তিলাওয়াত করা নবী কারীম (সা.)-এর সুন্দর সুন্নাহ, যা পাঠকারীর পক্ষে সুপারিশ করে।',
      en: 'Surah Al-Mulk (30 verses) is a cherished nightly Sunnah recitation that intercedes for its reciter until they are forgiven.',
      ar: 'سورة الملك (٣٠ آية) من سنن قبل النوم المباركة، وتشفع لصاحبها حتى يُغفر له.',
    },
    virtue: {
      bn: 'কুরআনে ত্রিশ আয়াত বিশিষ্ট এমন একটি সূরা রয়েছে, যা তার পাঠকারীর পক্ষে সুপারিশ করতে থাকবে যতক্ষণ না তাকে ক্ষমা করে দেওয়া হয় — সেটি সূরা আল-মুলক।',
      en: 'There is a Surah of thirty verses in the Quran that intercedes for its companion until he is forgiven — Surah Tabarak (Al-Mulk).',
      ar: 'سورة من القرآن ثلاثون آية شفعت لرجل حتى غُفر له، وهي تبارك الذي بيده الملك.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ২৮৯১ ও ৩৪০৪ (হাসান, আলবানী)',
      en: 'Jami‘ at-Tirmidhi 2891 & 3404 (Hasan, al-Albani)',
      ar: 'جامع الترمذي ٢٨٩١ و٣٤٠٤ (حسنه الألباني)',
    },
    authenticityNote: {
      bn: 'হাসান/সহীহ হিসেবে প্রসিদ্ধ ও প্রমাণিত রাতের আমল।',
      en: 'Established Hasan/Sahih nightly Sunnah recitation.',
      ar: 'سنة نبوية ثابتة قبل النوم.',
    },
    keywords: {
      bn: ['সূরা মুলক ঘুমানোর আগে', 'রাতের আমল সূরা মুলক', 'কবরের আজাব থেকে মুক্তি সূরা মুলক', 'সূরা আল মুলক সম্পূর্ণ'],
      en: ['Surah Al Mulk before sleep', 'Surah Mulk every night', 'Nightly Quran recitation', 'Surah Mulk Full'],
      ar: ['سورة الملك قبل النوم', 'سورة تبارك كل ليلة', 'سورة الملك كاملة', 'تلاوة للنوم'],
    },
    hashtags: {
      bn: ['#সূরা_মুলক', '#রাতের_আমল', '#ঘুমানোর_আগে'],
      en: ['#SurahMulk', '#BeforeSleep', '#NightlySunnah'],
      ar: ['#سورة_الملك', '#قبل_النوم', '#تلاوة_ليلية'],
    },
    recommendedVideoPresetId: 'single-photo-midnight-stars',
    recommendedBadgeId: 'before-sleep',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#93C5FD',
    recommendedTitleCardPreset: 'sacred-medina',
  },
  {
    id: 'night-baqarah-last-two',
    category: 'sleep',
    authenticity: 'sahih',
    surah: 2,
    fromAyah: 285,
    toAyah: 286,
    name: {
      bn: 'রাতে শয়নের পূর্বে — বাকারার শেষ ২ আয়াত',
      en: 'Before Sleep — Last 2 Verses of Al-Baqarah',
      ar: 'قبل النوم — خواتيم سورة البقرة',
    },
    occasionLabel: {
      bn: 'রাতের হেফাজত',
      en: 'Night Protection',
      ar: 'أمان وكفاية بالليل',
    },
    timing: {
      bn: 'প্রতি রাতে ঘুমানোর পূর্বে',
      en: 'Every night before sleep',
      ar: 'كل ليلة قبل النوم',
    },
    hookTitle: {
      bn: 'আমানার রাসূলু — রাতের হেফাজত',
      en: 'LAST 2 VERSES OF AL-BAQARAH',
      ar: 'خواتيم سورة البقرة قبل النوم',
    },
    hookSubtitle: {
      bn: 'They Will Suffice You (Sahih al-Bukhari 5009)',
      en: 'Recite Every Night • Protection & Dua',
      ar: 'من قرأهما في ليلة كفتاه — متفق عليه',
    },
    summary: {
      bn: 'সূরা আল-বাকারার শেষ দুটি আয়াত (২:২৮৫–২৮৬) রাতে পাঠ করলে তা পাঠকারীর জন্য সুরক্ষা ও কল্যাণে যথেষ্ট হয়ে যায়।',
      en: 'Whoever recites the last two verses of Surah Al-Baqarah (2:285–286) at night, they will suffice for him.',
      ar: 'من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه من الشر والأذى.',
    },
    virtue: {
      bn: 'নবী কারীম (সা.) বলেছেন: "যে ব্যক্তি রাতে সূরা আল-বাকারার শেষ দুটি আয়াত পাঠ করবে, তা তার জন্য যথেষ্ট হবে।"',
      en: 'The Prophet (SAW) said: "Whoever recites the last two verses of Surah Al-Baqarah at night, they will suffice him."',
      ar: 'من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০০৯, সহীহ মুসলিম ৮০৮',
      en: 'Sahih al-Bukhari 5009, Sahih Muslim 808',
      ar: 'صحيح البخاري ٥٠٠٩، صحيح مسلم ٨٠٨',
    },
    authenticityNote: {
      bn: 'সহীহ বুখারী ও মুসলিম (মুত্তাফাকুন আলাইহি)।',
      en: 'Agreed upon (Sahih al-Bukhari & Sahih Muslim).',
      ar: 'حديث صحيح متفق عليه.',
    },
    keywords: {
      bn: ['বাকারার শেষ দুই আয়াত', 'আমানার রাসূলু', 'ঘুমানোর আগের আমল'],
      en: ['Last 2 verses of Surah Baqarah', 'Amanar Rasulu before sleep', 'Baqarah 285 286'],
      ar: ['خواتيم سورة البقرة', 'آمن الرسول قبل النوم', 'آخر آيتين من البقرة'],
    },
    hashtags: {
      bn: ['#সূরা_বাকারা', '#আমানার_রাসূলু', '#রাতের_আমল'],
      en: ['#SurahBaqarah', '#AmanarRasulu', '#NightProtection'],
      ar: ['#خواتيم_البقرة', '#آمن_الرسول', '#قبل_النوم'],
    },
    recommendedVideoPresetId: 'single-photo-midnight-stars',
    recommendedBadgeId: 'before-sleep',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#60A5FA',
    recommendedTitleCardPreset: 'cinematic-glass',
  },
  {
    id: 'night-sajdah',
    category: 'sleep',
    authenticity: 'hasan',
    surah: 32,
    fromAyah: 1,
    toAyah: 30,
    name: {
      bn: 'শয়নের পূর্বে — সূরা আস-সাজদাহ',
      en: 'Before Sleep — Surah As-Sajdah',
      ar: 'قبل النوم — سورة السجدة',
    },
    occasionLabel: {
      bn: 'শয়নের পূর্বে সুন্নাহ',
      en: 'Before Sleep Sunnah',
      ar: 'سنة قبل النوم',
    },
    timing: {
      bn: 'রাতে ঘুমানোর পূর্বে (সূরা মুলকের সাথে)',
      en: 'Before sleeping (alongside Surah Al-Mulk)',
      ar: 'قبل النوم مع سورة الملك',
    },
    hookTitle: {
      bn: 'ঘুমানোর আগের সুন্নাহ — সূরা সাজদাহ',
      en: 'SURAH AS-SAJDAH BEFORE SLEEP',
      ar: 'سورة السجدة قبل النوم',
    },
    hookSubtitle: {
      bn: 'Paired with Surah Al-Mulk • Tirmidhi 3404',
      en: 'Tranquil Night Recitation',
      ar: 'كان النبي ﷺ يقرأ السجدة والملك قبل النوم',
    },
    summary: {
      bn: 'হাদিসে বর্ণিত, নবী কারীম (সা.) সূরা আস-সাজদাহ এবং সূরা আল-মুলক পাঠ না করে ঘুমাতেন না।',
      en: 'Narrated that the Prophet (SAW) would not sleep until he recited Surah As-Sajdah and Surah Al-Mulk.',
      ar: 'كان النبي ﷺ لا ينام حتى يقرأ ألم تنزيل السجدة وتبارك الذي بيده الملك.',
    },
    virtue: {
      bn: 'রাতে শয়নের পূর্বে বিনয়, সৃষ্টির চিন্তা ও আখিরাতের স্মরণের সাথে তিলাওয়াতের সুন্নাহ।',
      en: 'An established nightly Sunnah inviting humility and reflection before rest.',
      ar: 'سنة ليلية ثابتة تبعث الخشوع والتدبر قبل النوم.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ৩৪০৪ (হাসান/সহীহ, আলবানী)',
      en: 'Jami‘ at-Tirmidhi 3404 (Hasan/Sahih, al-Albani)',
      ar: 'جامع الترمذي ٣٤٠٤ (صححه الألباني)',
    },
    authenticityNote: {
      bn: 'হাসান/সহীহ সূত্রে প্রমাণিত।',
      en: 'Graded Hasan/Sahih by scholars including al-Albani.',
      ar: 'ثابت عن النبي ﷺ بسند صحيح/حسن.',
    },
    keywords: {
      bn: ['সূরা সাজদাহ ঘুমানোর আগে', 'রাতের সুন্নাহ তিলাওয়াত'],
      en: ['Surah Sajdah before sleep', 'Surah As Sajdah night recitation'],
      ar: ['سورة السجدة قبل النوم', 'سنن النوم'],
    },
    hashtags: {
      bn: ['#সূরা_সাজদাহ', '#রাতের_আমল', '#সুন্নাহ'],
      en: ['#SurahSajdah', '#BeforeSleep', '#Sunnah'],
      ar: ['#سورة_السجدة', '#قبل_النوم', '#سنة'],
    },
    recommendedVideoPresetId: 'single-photo-midnight-stars',
    recommendedBadgeId: 'before-sleep',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#818CF8',
    recommendedTitleCardPreset: 'sacred-medina',
  },
  {
    id: 'night-isra',
    category: 'sleep',
    authenticity: 'hasan',
    surah: 17,
    fromAyah: 1,
    toAyah: 111,
    name: {
      bn: 'শয়নের পূর্বে — সূরা বনী ইসরাঈল (আল-ইসরা)',
      en: 'Before Sleep — Surah Al-Isra',
      ar: 'قبل النوم — سورة الإسراء',
    },
    occasionLabel: {
      bn: 'শয়নের পূর্বে সুন্নাহ',
      en: 'Before Sleep Sunnah',
      ar: 'سنة قبل النوم',
    },
    timing: {
      bn: 'রাতে ঘুমানোর পূর্বে (সূরা আয-যুমারের সাথে)',
      en: 'Before sleep (paired with Surah Az-Zumar)',
      ar: 'قبل النوم مع سورة الزمر',
    },
    hookTitle: {
      bn: 'রাতে শয়নের পূর্বে — সূরা আল-ইসরা',
      en: 'SURAH AL-ISRA • NIGHTLY SUNNAH',
      ar: 'سورة الإسراء قبل النوم',
    },
    hookSubtitle: {
      bn: 'Tirmidhi 2920 • Paired with Az-Zumar',
      en: 'Prophetic Habit Before Sleep',
      ar: 'كان النبي ﷺ يقرأ بني إسرائيل والزمر قبل النوم',
    },
    summary: {
      bn: 'আয়েশা (রা.) বর্ণনা করেন, নবী কারীম (সা.) সূরা আল-ইসরা ও সূরা আয-যুমার তিলাওয়াত না করে ঘুমাতেন না।',
      en: 'Aisha (RA) reported the Prophet (SAW) would not sleep until he recited Surah Al-Isra and Surah Az-Zumar.',
      ar: 'عن عائشة رضي الله عنها أن النبي ﷺ كان لا ينام حتى يقرأ بني إسرائيل والزمر.',
    },
    virtue: {
      bn: 'রাতে কুরআন তিলাওয়াতের মাধ্যমে অন্তর শান্ত ও তাওহীদের স্মরণে পরিপূর্ণ রাখার সুন্নাহ।',
      en: 'A lesser-known authentic Prophetic nightly habit fostering peace and remembrance.',
      ar: 'من سنن قبل النوم النبوية الثابتة.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ২৯২০ (হাসান গারীব; আলবানী সহীহ)',
      en: 'Jami‘ at-Tirmidhi 2920 (Hasan Gharib; Sahih per al-Albani, Silsilah 641)',
      ar: 'جامع الترمذي ٢٩٢٠ (صححه الألباني في السلسلة الصحيحة ٦٤١)',
    },
    authenticityNote: {
      bn: 'তিরমিযী ২৯২০ — হাসান/সহীহ হিসেবে গৃহীত।',
      en: 'Graded Hasan Gharib by Tirmidhi; authenticated in Silsilat al-Ahadith al-Sahihah 641.',
      ar: 'حسن صحيح عند جمع من المحدثين.',
    },
    keywords: {
      bn: ['সূরা আল ইসরা ঘুমানোর আগে', 'সূরা বনী ইসরাঈল তিলাওয়াত'],
      en: ['Surah Al Isra before sleep', 'Surah Bani Israil night'],
      ar: ['سورة الإسراء قبل النوم', 'سورة بني إسرائيل'],
    },
    hashtags: {
      bn: ['#সূরা_ইসরা', '#রাতের_আমল', '#সুন্নাহ'],
      en: ['#SurahIsra', '#NightlySunnah', '#Quran'],
      ar: ['#سورة_الإسراء', '#قبل_النوم', '#قرآن'],
    },
    recommendedVideoPresetId: 'single-photo-midnight-stars',
    recommendedBadgeId: 'before-sleep',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#60A5FA',
    recommendedTitleCardPreset: 'sacred-medina',
  },
  {
    id: 'night-kafirun',
    category: 'sleep',
    authenticity: 'sahih',
    surah: 109,
    fromAyah: 1,
    toAyah: 6,
    name: {
      bn: 'শয়নের পূর্বে — সূরা আল-কাফিরুন',
      en: 'Before Sleep — Surah Al-Kafirun',
      ar: 'قبل النوم — سورة الكافرون',
    },
    occasionLabel: {
      bn: 'শিরক থেকে মুক্তি',
      en: 'Clearance from Shirk',
      ar: 'براءة من الشرك',
    },
    timing: {
      bn: 'প্রতি রাতে ঘুমানোর ঠিক আগে',
      en: 'Immediately before going to sleep',
      ar: 'عند النوم',
    },
    hookTitle: {
      bn: 'ঘুমানোর আগে সূরা আল-কাফিরুন',
      en: 'RECITE BEFORE SLEEP • AL-KAFIRUN',
      ar: 'براءة من الشرك عند النوم',
    },
    hookSubtitle: {
      bn: 'Clearance From Shirk (Abu Dawud 5055)',
      en: 'Short Nightly Sunnah • 6 Verses',
      ar: 'سورة الكافرون — سنن أبي داود ٥٠٥٥',
    },
    summary: {
      bn: 'নবী কারীম (সা.) ঘুমানোর পূর্বে সূরা আল-কাফিরুন পাঠের নির্দেশ দিয়েছেন, কারণ এটি শিরক থেকে মুক্তির ঘোষণা।',
      en: 'The Prophet (SAW) instructed reciting Surah Al-Kafirun before sleeping, declaring it a disavowal of shirk.',
      ar: 'أوصى النبي ﷺ بقراءة سورة الكافرون عند النوم فإنها براءة من الشرك.',
    },
    virtue: {
      bn: '"কুল ইয়া আইয়্যুহাল কাফিরুন" পাঠ করে ঘুমাও; এটি শিরক থেকে মুক্তির ঘোষণা।',
      en: '"Recite Qul ya ayyuhal-kafirun, then go to sleep upon its conclusion, for it is a clearance from shirk."',
      ar: 'اقرأ قل يا أيها الكافرون ثم نم على خاتمتها فإنها براءة من الشرك.',
    },
    hadithRef: {
      bn: 'সুনান আবু দাউদ ৫০৫৫; সহীহুল জামে ২৯২ (আলবানী)',
      en: 'Sunan Abi Dawud 5055; Sahih al-Jami‘ 292 (authenticated by al-Albani)',
      ar: 'سنن أبي داود ٥٠٥٥؛ صححه الألباني في صحيح الجامع ٢٩٢',
    },
    authenticityNote: {
      bn: 'সহীহ সূত্রে প্রমাণিত।',
      en: 'Authenticated by al-Albani in Sahih Abi Dawud.',
      ar: 'ثابت عن النبي ﷺ.',
    },
    keywords: {
      bn: ['সূরা কাফিরুন ঘুমানোর আগে', 'শিরক থেকে মুক্তির আমল'],
      en: ['Surah Al Kafirun before sleep', 'Clearance from shirk'],
      ar: ['سورة الكافرون قبل النوم', 'براءة من الشرك'],
    },
    hashtags: {
      bn: ['#সূরা_কাফিরুন', '#রাতের_আমল', '#তাওহীদ'],
      en: ['#SurahKafirun', '#BeforeSleep', '#Tawhid'],
      ar: ['#سورة_الكافرون', '#قبل_النوم', '#التوحيد'],
    },
    recommendedVideoPresetId: 'classic-mushaf',
    recommendedBadgeId: 'before-sleep',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#E5E7EB',
    recommendedTitleCardPreset: 'minimal-noir',
  },

  // =========================================================================
  // 3. MORNING, EVENING & DAILY
  // =========================================================================
  {
    id: 'daily-kursi',
    category: 'daily',
    authenticity: 'sahih',
    surah: 2,
    fromAyah: 255,
    toAyah: 255,
    name: {
      bn: 'সকাল-সন্ধ্যা, ফরজ সালাত ও ঘুম — আয়াতুল কুরসি',
      en: 'Morning, Evening & After Salah — Ayat al-Kursi',
      ar: 'أذكار الصباح والمساء وبعد الصلاة — آية الكرسي',
    },
    occasionLabel: {
      bn: 'সকাল-সন্ধ্যা ও ফরজ নামাজের পর',
      en: 'Daily Adhkar & After Salah',
      ar: 'أذكار الصباح والمساء',
    },
    timing: {
      bn: 'সকাল-সন্ধ্যা, প্রতি ফরজ সালাতের পর এবং ঘুমানোর আগে',
      en: 'Morning, evening, after every obligatory prayer & before sleep',
      ar: 'صباحاً ومساءً ودبر كل صلاة مكتوبة وعند النوم',
    },
    hookTitle: {
      bn: 'আয়াতুল কুরসি — প্রতিদিনের হেফাজত',
      en: 'AYAT AL-KURSI • DAILY PROTECTION',
      ar: 'آية الكرسي — أعظم آية في القرآن',
    },
    hookSubtitle: {
      bn: 'Morning, Evening, After Salah & Before Sleep',
      en: 'The Greatest Verse • Surah Al-Baqarah 2:255',
      ar: 'حرز من الله صباحاً ومساءً وعند النوم',
    },
    summary: {
      bn: 'কুরআনের সর্বশ্রেষ্ঠ আয়াত (২:২৫৫)। সকাল-সন্ধ্যা, প্রত্যেক ফরজ সালাতের পর এবং শয়নের পূর্বে পাঠ করা অত্যন্ত ফজিলতপূর্ণ সহীহ সুন্নাহ।',
      en: 'The greatest verse in the Quran (2:255), authentically recommended in morning/evening adhkar, after obligatory prayers, and before sleep.',
      ar: 'أعظم آية في كتاب الله، وتُقرأ في أذكار الصباح والمساء ودبر كل صلاة مكتوبة وعند النوم.',
    },
    virtue: {
      bn: 'রাতে পাঠ করলে সকাল পর্যন্ত আল্লাহর পক্ষ থেকে হেফাজতকারী থাকেন, আর প্রত্যেক ফরজ সালাতের পর পাঠ করলে জান্নাতে প্রবেশে মৃত্যু ছাড়া কোনো বাধা থাকে না।',
      en: 'Brings a guardian from Allah through the night when recited before sleep, and after obligatory prayers nothing stands between the believer and Paradise except death.',
      ar: 'من قرأها دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا الموت، وعند النوم لا يزال عليه من الله حافظ.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ২৩১১, সুনান আন-নাসায়ী ৯৯২৮',
      en: 'Sahih al-Bukhari 2311, Sunan an-Nasa’i 9928',
      ar: 'صحيح البخاري ٢٣١١، سنن النسائي ٩٩٢٨',
    },
    authenticityNote: {
      bn: 'সহীহ হাদিস দ্বারা প্রমাণিত প্রতিদিনের অন্যতম শ্রেষ্ঠ আমল।',
      en: 'Among the strongest authenticated daily Quranic practices.',
      ar: 'من أعظم الأذكار اليومية الثابتة.',
    },
    keywords: {
      bn: ['আয়াতুল কুরসি', 'সকাল সন্ধ্যার আমল', 'নামাজের পর আয়াতুল কুরসি'],
      en: ['Ayat al Kursi daily', 'Morning evening adhkar', 'Ayatul Kursi protection'],
      ar: ['آية الكرسي', 'أذكار الصباح والمساء', 'آية الكرسي بعد الصلاة'],
    },
    hashtags: {
      bn: ['#আয়াতুল_কুরসি', '#সকাল_সন্ধ্যার_আমল', '#হেফাজত'],
      en: ['#AyatAlKursi', '#MorningEveningAdhkar', '#DailySunnah'],
      ar: ['#آية_الكرسي', '#أذكار_الصباح_والمساء', '#تحصين'],
    },
    recommendedVideoPresetId: 'single-photo-golden-rays',
    recommendedBadgeId: 'after-salah',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'daily-ikhlas-three-quls',
    category: 'daily',
    authenticity: 'sahih',
    surah: 112,
    fromAyah: 1,
    toAyah: 4,
    name: {
      bn: 'সকাল-সন্ধ্যা ৩ বার — সূরা ইখলাস (কুরআনের এক-তৃতীয়াংশ)',
      en: 'Daily 3× — Surah Al-Ikhlas (1/3 of Quran)',
      ar: 'صباحاً ومساءً — سورة الإخلاص (ثلث القرآن)',
    },
    occasionLabel: {
      bn: 'দৈনিক যিকির • ৩ বার',
      en: 'Morning & Evening • 3×',
      ar: 'تعديل ثلث القرآن',
    },
    timing: {
      bn: 'সকাল-সন্ধ্যা ও ঘুমের আগে ৩ বার (ফালাক ও নাস সহ)',
      en: '3× morning, evening & sleep (with Al-Falaq & An-Nas)',
      ar: 'ثلاث مرات صباحاً ومساءً وعند النوم مع المعوذتين',
    },
    hookTitle: {
      bn: 'সূরা আল-ইখলাস — কুরআনের ১/৩ সমতুল্য',
      en: 'SURAH AL-IKHLAS • 1/3 OF QURAN',
      ar: 'سورة الإخلاص تعدل ثلث القرآن',
    },
    hookSubtitle: {
      bn: 'Recite 3× Morning, Evening & Sleep',
      en: 'Sahih al-Bukhari 5013 & 5017',
      ar: 'ثلاث مرات صباحاً ومساءً وعند النوم',
    },
    summary: {
      bn: 'সকাল-সন্ধ্যা ও ঘুমানোর পূর্বে সূরা ইখলাস, ফালাক ও নাস ৩ বার করে পাঠ করা নবীজী (সা.)-এর সুন্নাহ।',
      en: 'Surah Al-Ikhlas equals one-third of the Quran in reward, and is recited 3× with Al-Falaq and An-Nas morning, evening, and before sleep.',
      ar: 'سورة الإخلاص تعدل ثلث القرآن، وتُقرأ مع الفلق والناس ثلاث مرات صباحاً ومساءً وعند النوم.',
    },
    virtue: {
      bn: 'সূরা আল-ইখলাস পাঠ করা সওয়াবের দিক থেকে কুরআনের এক-তৃতীয়াংশের সমতুল্য।',
      en: 'The Prophet (SAW) affirmed that Surah Al-Ikhlas (Qul Huwa Allahu Ahad) equals one-third of the Quran in reward.',
      ar: 'قل هو الله أحد تعدل ثلث القرآن.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০১৩, ৫০১৭; সহীহ মুসলিম ৮১১',
      en: 'Sahih al-Bukhari 5013, 5017; Sahih Muslim 811',
      ar: 'صحيح البخاري ٥٠١٣، ٥٠١٧؛ صحيح مسلم ٨١١',
    },
    authenticityNote: {
      bn: 'সহীহ বুখারী ও মুসলিম দ্বারা প্রমাণিত।',
      en: 'Directly established in Sahih al-Bukhari and Muslim.',
      ar: 'ثابت في الصحيحين.',
    },
    keywords: {
      bn: ['সূরা ইখলাস', 'তিন কুল', 'সকাল সন্ধ্যার আমল'],
      en: ['Surah Al Ikhlas', 'One third of Quran', 'Three Quls morning evening'],
      ar: ['سورة الإخلاص', 'ثلث القرآن', 'المعوذات ثلاث مرات'],
    },
    hashtags: {
      bn: ['#সূরা_ইখলাস', '#তিন_কুল', '#সকাল_সন্ধ্যা'],
      en: ['#SurahIkhlas', '#DailySunnah', '#MorningAdhkar'],
      ar: ['#سورة_الإخلاص', '#ثلث_القرآن', '#أذكار'],
    },
    recommendedVideoPresetId: 'royal-gold',
    recommendedBadgeId: 'daily-sunnah',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'morning-yasin',
    category: 'daily',
    authenticity: 'popular-no-specific-hadith',
    surah: 36,
    fromAyah: 1,
    toAyah: 83,
    name: {
      bn: 'সকালের তিলাওয়াত (প্রচলিত আমল) — সূরা ইয়াসিন',
      en: 'Morning Recitation (Popular) — Surah Ya-Sin',
      ar: 'تلاوة صباحية (شائعة) — سورة يس',
    },
    occasionLabel: {
      bn: 'সকালের তিলাওয়াত',
      en: 'Morning Recitation',
      ar: 'تلاوة صباحية',
    },
    timing: {
      bn: 'সকালে বা দিনের যেকোনো সময় সাধারণ তিলাওয়াত হিসেবে',
      en: 'Morning or any time of day for general reward & reflection',
      ar: 'في الصباح أو أي وقت بنية التلاوة العامة والتدبر',
    },
    hookTitle: {
      bn: 'সূরা ইয়াসিন — সকালের প্রশান্তিময় তিলাওয়াত',
      en: 'SURAH YA-SIN • MORNING RECITATION',
      ar: 'سورة يس — تلاوة صباحية هادئة',
    },
    hookSubtitle: {
      bn: 'Taohid, Mercy & Resurrection • 83 Verses',
      en: 'Peaceful Start to the Day • Full Surah',
      ar: 'تلاوة كاملة للتدبر والسكينة',
    },
    summary: {
      bn: 'অনেক মানুষ ফজরের পর বা সকালে সূরা ইয়াসিন তিলাওয়াত করে থাকেন। এতে তাওহীদ, রিসালাত ও আখিরাতের মর্মবাণী রয়েছে; প্রতিটি অক্ষরে রয়েছে সাধারণ কুরআন তিলাওয়াতের বিপুল সওয়াব।',
      en: 'Widely recited in the morning across many Muslim communities. Surah Ya-Sin reflects deeply on Tawhid, mercy, and the Hereafter, carrying the immense general reward of reciting the Quran.',
      ar: 'يعتاد كثير من المسلمين تلاوة سورة يس صباحاً، وهي سورة عظيمة تتناول التوحيد والرسالة والبعث، ولها أجر تلاوة القرآن الكريم.',
    },
    authenticityNote: {
      bn: 'সতর্কতা: সকালের নির্দিষ্ট ফজিলত বা "কুরআনের হৃদয়" সম্পর্কিত বর্ণনাগুলো হাদিস বিশারদদের মতে সহীহ নয় (যঈফ)। তাই নির্দিষ্ট ওয়াদা দাবি না করে সাধারণ কুরআন তিলাওয়াতের সওয়াবের উদ্দেশ্যে পাঠ করা উত্তম।',
      en: 'Scholarly Note: Specific promises for reading Ya-Sin every morning and the "heart of the Quran" narration are graded weak by major hadith critics. Frame your video around its themes and general Quranic reward.',
      ar: 'تنبيه علمي: لم يصح حديث مرفوع يخص سورة يس بفضل محدد في الصباح؛ وتُقرأ بنية أجر تلاوة القرآن الكريم والتدبر.',
    },
    keywords: {
      bn: ['সূরা ইয়াসিন', 'সূরা ইয়াসিন সকালের তিলাওয়াত', 'সূরা ইয়াসিন ফজরের পর', 'সূরা ইয়াসিন সম্পূর্ণ'],
      en: ['Surah Yasin morning recitation', 'Surah Ya Sin full', 'Surah Yaseen peaceful'],
      ar: ['سورة يس تلاوة صباحية', 'سورة يس كاملة', 'تلاوة سورة يس بعد الفجر'],
    },
    hashtags: {
      bn: ['#সূরা_ইয়াসিন', '#সকালের_তিলাওয়াত', '#কুরআন_তিলাওয়াত'],
      en: ['#SurahYasin', '#MorningRecitation', '#Quran'],
      ar: ['#سورة_يس', '#تلاوة_صباحية', '#القرآن_الكريم'],
    },
    recommendedVideoPresetId: 'single-photo-golden-rays',
    recommendedBadgeId: 'morning-recitation',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'evening-waqiah',
    category: 'daily',
    authenticity: 'popular-no-specific-hadith',
    surah: 56,
    fromAyah: 1,
    toAyah: 96,
    name: {
      bn: 'সন্ধ্যা/রাতের তিলাওয়াত (প্রচলিত) — সূরা আল-ওয়াকিয়া',
      en: 'Evening / Night Recitation (Popular) — Surah Al-Waqi’ah',
      ar: 'تلاوة مسائية (شائعة) — سورة الواقعة',
    },
    occasionLabel: {
      bn: 'সন্ধ্যা ও রাতের তিলাওয়াত',
      en: 'Evening Recitation',
      ar: 'تلاوة مسائية',
    },
    timing: {
      bn: 'মাগরিবের পর বা রাতে সাধারণ তিলাওয়াত হিসেবে',
      en: 'Evening or night as general Quranic reflection',
      ar: 'في المساء أو الليل بنية التلاوة العامة',
    },
    hookTitle: {
      bn: 'সূরা আল-ওয়াকিয়া — সন্ধ্যা ও রাতের তিলাওয়াত',
      en: 'SURAH AL-WAQI’AH • EVENING REFLECTION',
      ar: 'سورة الواقعة — تلاوة مسائية خاشعة',
    },
    hookSubtitle: {
      bn: 'A Reminder of Gratitude & the Hereafter',
      en: '96 Verses • Peaceful Recitation',
      ar: 'تذكير بالنعم والآخرة — ٩٦ آية',
    },
    summary: {
      bn: 'অনেক পরিবারে মাগরিব বা রাতে সূরা আল-ওয়াকিয়া পাঠের প্রচলন রয়েছে। এটি পরকাল, মানুষের অবস্থান ও আল্লাহর রিজিক নিয়ে গভীর চিন্তা জাগ্রত করে।',
      en: 'Commonly recited in the evening or at night, Surah Al-Waqi‘ah awakens deep reflection on the Hereafter, gratitude, and Allah as the ultimate Sustainer.',
      ar: 'تشتهر قراءتها مساءً وليلاً لدى كثير من الناس، وهي تذكّر بأحوال الآخرة وتوحيد الرزاق سبحانه.',
    },
    authenticityNote: {
      bn: 'সতর্কতা: "প্রতি রাতে পড়লে দারিদ্র্য আসবে না" হাদিসটি অধিকাংশ মুহাদ্দিসের মতে যঈফ (দুর্বল)। তাই অভাবমুক্তির নিশ্চিত গ্যারান্টি হিসেবে না লিখে আল্লাহর ওপর তাওয়াক্কুল ও সাধারণ তিলাওয়াত হিসেবে তুলে ধরা উত্তম।',
      en: 'Scholarly Note: The report claiming nightly recitation guarantees freedom from poverty is graded weak by most hadith scholars. Avoid promising guaranteed wealth; focus on reflection and general Quranic reward.',
      ar: 'تنبيه علمي: حديث منع الفقر بقراءة سورة الواقعة كل ليلة ضعفه أكثر أهل الحديث؛ تُقرأ للأجر العام والتدبر.',
    },
    keywords: {
      bn: ['সূরা ওয়াকিয়া', 'সূরা ওয়াকিয়া সন্ধ্যা', 'সূরা আল ওয়াকিয়া সম্পূর্ণ'],
      en: ['Surah Al Waqiah evening', 'Surah Waqiah night', 'Surah Waqiah full'],
      ar: ['سورة الواقعة مساء', 'سورة الواقعة كاملة', 'سورة الواقعة قبل النوم'],
    },
    hashtags: {
      bn: ['#সূরা_ওয়াকিয়া', '#সন্ধ্যার_তিলাওয়াত', '#কুরআন'],
      en: ['#SurahWaqiah', '#EveningRecitation', '#Quran'],
      ar: ['#سورة_الواقعة', '#تلاوة_مسائية', '#قرآن'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'evening-recitation',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#10B981',
    recommendedTitleCardPreset: 'celestial-emerald',
  },

  // =========================================================================
  // 4. SALAH & SUNNAH PRAYERS
  // =========================================================================
  {
    id: 'jumuah-eid-ala',
    category: 'prayer',
    authenticity: 'sahih',
    surah: 87,
    fromAyah: 1,
    toAyah: 19,
    name: {
      bn: 'জুমুআ, ঈদ ও বিতর — সূরা আল-আলা',
      en: 'Jumu’ah, Eid & Witr Sunnah — Surah Al-A’la',
      ar: 'الجمعة والعيدين والوتر — سورة الأعلى',
    },
    occasionLabel: {
      bn: 'জুমুআ, ঈদ ও বিতর',
      en: 'Jumu’ah & Eid Sunnah',
      ar: 'سنة الجمعة والعيد والوتر',
    },
    timing: {
      bn: 'জুমুআ, দুই ঈদ ও বিতর সালাতের প্রথম রাকাত',
      en: 'First rak‘ah of Jumu‘ah, Eid & Witr prayers',
      ar: 'الركعة الأولى من صلاة الجمعة والعيدين والوتر',
    },
    hookTitle: {
      bn: 'জুমুআ, ঈদ ও বিতরের সুন্নাহ তিলাওয়াত',
      en: 'SURAH AL-A’LA • JUMU’AH, EID & WITR',
      ar: 'سورة الأعلى — سنة الجمعة والعيدين',
    },
    hookSubtitle: {
      bn: 'Sahih Muslim 878 • Often Paired with Al-Ghashiyah',
      en: 'Beloved Prophetic Prayer Recitation',
      ar: 'من القراءة النبوية في الجمعة والعيد والوتر',
    },
    summary: {
      bn: 'নবী কারীম (সা.) জুমুআ ও দুই ঈদের সালাতে সূরা আল-আলা ও সূরা আল-গাশিয়াহ তিলাওয়াত করতেন (এবং বিতরেও প্রথম রাকাতে)।',
      en: 'The Prophet (SAW) recited Surah Al-A‘la (paired with Al-Ghashiyah) in Jumu‘ah and Eid prayers, and in the first rak‘ah of Witr.',
      ar: 'كان النبي ﷺ يقرأ في العيدين والجمعة بسبح اسم ربك الأعلى وهل أتاك حديث الغاشية.',
    },
    virtue: {
      bn: 'জুমুআ, ঈদ ও বিতরের সালাতে সূরা আল-আলা পাঠ করা সহীহ মুসলিমে বর্ণিত একটি সুন্নাহ।',
      en: 'Authentically recorded in Sahih Muslim 878 for Jumu‘ah and Eid prayers.',
      ar: 'ثابت في صحيح مسلم ٨٧٨ في صلاتي الجمعة والعيدين.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮৭৮',
      en: 'Sahih Muslim 878',
      ar: 'صحيح مسلم ٨٧٨',
    },
    authenticityNote: {
      bn: 'সহীহ মুসলিম দ্বারা প্রমাণিত।',
      en: 'Established in Sahih Muslim.',
      ar: 'حديث صحيح في صحيح مسلم.',
    },
    keywords: {
      bn: ['সূরা আলা জুমার নামাজ', 'ঈদের নামাজের সূরা', 'বিতর নামাজের সূরা'],
      en: ['Surah Al Ala Jumuah Eid', 'Witr prayer Surah Ala', 'Sunnah recitation'],
      ar: ['سورة الأعلى الجمعة', 'سورة الأعلى العيدين', 'سورة الأعلى الوتر'],
    },
    hashtags: {
      bn: ['#সূরা_আলা', '#জুমার_সালাত', '#বিতর'],
      en: ['#SurahAla', '#Jumuah', '#WitrSunnah'],
      ar: ['#سورة_الأعلى', '#صلاة_الجمعة', '#الوتر'],
    },
    recommendedVideoPresetId: 'royal-gold',
    recommendedBadgeId: 'jumuah-salat',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'sunnah-fajr-maghrib',
    category: 'prayer',
    authenticity: 'sahih',
    surah: 109,
    fromAyah: 1,
    toAyah: 6,
    name: {
      bn: 'ফজর ও মাগরিবের সুন্নাহ — সূরা আল-কাফিরুন',
      en: 'Sunnah of Fajr & Maghrib — Surah Al-Kafirun',
      ar: 'سنة الفجر والمغرب — سورة الكافرون',
    },
    occasionLabel: {
      bn: 'ফজর ও মাগরিব সুন্নাহ',
      en: 'Fajr & Maghrib Sunnah',
      ar: 'سنة الفجر والمغرب',
    },
    timing: {
      bn: 'ফজরের পূর্বের ২ রাকাত ও মাগরিবের পরের ২ রাকাত সুন্নাহ',
      en: '2 Sunnah rak‘ahs before Fajr & 2 after Maghrib',
      ar: 'ركعتا الفجر القبلية وركعتا المغرب البعدية',
    },
    hookTitle: {
      bn: 'ফজর ও মাগরিবের সুন্নাহ নামাজের সূরা',
      en: 'FAJR & MAGHRIB SUNNAH RECITATION',
      ar: 'قراءة سنتي الفجر والمغرب',
    },
    hookSubtitle: {
      bn: 'Paired with Surah Al-Ikhlas in 2nd Rak‘ah',
      en: 'Surah Al-Kafirun • Sunan an-Nasa’i 944',
      ar: 'مع سورة الإخلاص في الركعة الثانية',
    },
    summary: {
      bn: 'ইবনু উমর (রা.) বলেন, আমি নবীজী (সা.)-কে বহুবার ফজরের পূর্বের ও মাগরিবের পরের দুই রাকাত সুন্নাহতে সূরা কাফিরুন ও ইখলাস পড়তে দেখেছি।',
      en: 'Ibn ‘Umar (RA) observed the Prophet (SAW) reciting Al-Kafirun and Al-Ikhlas in the two Sunnah rak‘ahs before Fajr and after Maghrib.',
      ar: 'عن ابن عمر رضي الله عنهما قال: رمقت النبي ﷺ يقرأ في الركعتين قبل الفجر وبعد المغرب بقل يا أيها الكافرون وقل هو الله أحد.',
    },
    virtue: {
      bn: 'তাওহীদের ঘোষণা দিয়ে দিন শুরু ও শেষ করার এক অনুপম নববী সুন্নাহ।',
      en: 'An authentic Sunnah opening and closing the day upon pure Tawhid.',
      ar: 'سنة ثابتة تفتتح بها النهار وتختمه بالتوحيد الخالص.',
    },
    hadithRef: {
      bn: 'সুনান আন-নাসায়ী ৯৪৪, তিরমিযী ৪১৭ (সহীহ)',
      en: 'Sunan an-Nasa’i 944, Jami‘ at-Tirmidhi 417 (Sahih)',
      ar: 'سنن النسائي ٩٤٤، الترمذي ٤١٧ (صحيح)',
    },
    authenticityNote: {
      bn: 'সহীহ হাদিস দ্বারা প্রমাণিত সুন্নাহ।',
      en: 'Authenticated Sunnah.',
      ar: 'سنة صحيحة ثابتة.',
    },
    keywords: {
      bn: ['ফজরের সুন্নাহ নামাজের সূরা', 'মাগরিবের সুন্নাহ', 'সূরা কাফিরুন ও ইখলাস'],
      en: ['Sunnah of Fajr Surah Kafirun', 'Maghrib Sunnah recitation'],
      ar: ['سنة الفجر الكافرون والإخلاص', 'سنة المغرب'],
    },
    hashtags: {
      bn: ['#ফজরের_সুন্নাহ', '#মাগরিব', '#সূরা_কাফিরুন'],
      en: ['#FajrSunnah', '#MaghribSunnah', '#Tawhid'],
      ar: ['#سنة_الفجر', '#سنة_المغرب', '#سورة_الكافرون'],
    },
    recommendedVideoPresetId: 'classic-mushaf',
    recommendedBadgeId: 'daily-sunnah',
    recommendedColorGrade: 'fajr-mist',
    recommendedThemeColor: '#38BDF8',
    recommendedTitleCardPreset: 'sacred-medina',
  },

  // =========================================================================
  // 5. PROTECTION & RUQYAH
  // =========================================================================
  {
    id: 'home-protection-baqarah',
    category: 'healing',
    authenticity: 'sahih',
    surah: 2,
    fromAyah: 1,
    toAyah: 286,
    name: {
      bn: 'ঘরের বরকত ও শয়তান থেকে সুরক্ষা — সূরা আল-বাকারা',
      en: 'Home Protection & Barakah — Surah Al-Baqarah',
      ar: 'تحصين البيت والبركة — سورة البقرة',
    },
    occasionLabel: {
      bn: 'ঘরের বরকত ও সুরক্ষা',
      en: 'Home Protection',
      ar: 'تحصين البيت والبركة',
    },
    timing: {
      bn: 'নিয়মিত ঘরে তিলাওয়াত বা অডিও চালানো',
      en: 'Play / recite regularly inside the home',
      ar: 'تلاوتها وتشغيلها في البيت بانتظام',
    },
    hookTitle: {
      bn: 'ঘরের বরকত ও হেফাজতের জন্য সূরা বাকারা',
      en: 'HOUSEHOLD BARAKAH & PROTECTION',
      ar: 'سورة البقرة لتحصين البيت',
    },
    hookSubtitle: {
      bn: 'Shaytan Flees From This Home (Sahih Muslim 780)',
      en: 'Full Surah Al-Baqarah • 286 Verses',
      ar: 'إن الشيطان ينفر من البيت الذي تُقرأ فيه البقرة',
    },
    summary: {
      bn: 'সহীহ মুসলিমে এসেছে, যে ঘরে সূরা আল-বাকারা তিলাওয়াত করা হয় শয়তান সেই ঘর থেকে পালিয়ে যায় এবং এটি গ্রহণে রয়েছে বরকত।',
      en: 'Sahih Muslim reports that Shaytan flees from a home in which Surah Al-Baqarah is recited, and taking it brings blessing and protection.',
      ar: 'ثبت في صحيح مسلم أن الشيطان ينفر من البيت الذي تُقرأ فيه سورة البقرة، وأن أخذها بركة.',
    },
    virtue: {
      bn: '"তোমাদের ঘরগুলোকে কবরস্থানে পরিণত করো না। নিশ্চয়ই যে ঘরে সূরা আল-বাকারা পড়া হয়, শয়তান সে ঘর থেকে পালিয়ে যায়।"',
      en: '"Do not turn your houses into graves. Verily, Shaytan flees from a house in which Surah Al-Baqarah is recited."',
      ar: 'لا تجعلوا بيوتكم مقابر، إن الشيطان ينفر من البيت الذي تُقرأ فيه سورة البقرة.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৭৮০ ও ৮০৪',
      en: 'Sahih Muslim 780 & 804',
      ar: 'صحيح مسلم ٧٨٠ و٨٠٤',
    },
    authenticityNote: {
      bn: 'সহীহ মুসলিম দ্বারা প্রমাণিত।',
      en: 'Directly established in Sahih Muslim.',
      ar: 'ثابت في صحيح مسلم.',
    },
    keywords: {
      bn: ['সূরা বাকারা সম্পূর্ণ', 'ঘরে বরকতের সূরা', 'জাদু ও শয়তান থেকে সুরক্ষা'],
      en: ['Surah Baqarah home protection', 'Surah Al Baqarah full', 'Play in house'],
      ar: ['سورة البقرة كاملة للبيت', 'تحصين البيت سورة البقرة', 'طرد الشياطين'],
    },
    hashtags: {
      bn: ['#সূরা_বাকারা', '#ঘরের_বরকত', '#রুকইয়াহ'],
      en: ['#SurahBaqarah', '#HomeProtection', '#Ruqyah'],
      ar: ['#سورة_البقرة', '#تحصين_البيت', '#رقية_شرعية'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'ruqyah-protection',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#10B981',
    recommendedTitleCardPreset: 'celestial-emerald',
  },
  {
    id: 'ruqyah-fatihah',
    category: 'healing',
    authenticity: 'sahih',
    surah: 1,
    fromAyah: 1,
    toAyah: 7,
    name: {
      bn: 'রুকইয়াহ ও শিফা — সূরা আল-ফাতিহা',
      en: 'Ruqyah & Spiritual Healing — Surah Al-Fatihah',
      ar: 'الرقية والشفاء — سورة الفاتحة',
    },
    occasionLabel: {
      bn: 'রুকইয়াহ ও শিফা',
      en: 'Ruqyah & Healing',
      ar: 'الرقية الشرعية والشفاء',
    },
    timing: {
      bn: 'রোগীর জন্য দুআ, রুকইয়াহ এবং প্রতি রাকাতে তিলাওয়াত',
      en: 'Used in Ruqyah, comfort & every rak‘ah of Salah',
      ar: 'في الرقية الشرعية والدعاء وفي كل ركعة',
    },
    hookTitle: {
      bn: 'সূরা আল-ফাতিহা — রুকইয়াহ ও শিফা',
      en: 'SURAH AL-FATIHAH • RUQYAH & HEALING',
      ar: 'سورة الفاتحة — الشفاء والرقية',
    },
    hookSubtitle: {
      bn: 'Umm al-Kitab & Ash-Shifa (Bukhari 5006 & 5736)',
      en: 'The Greatest Surah of the Quran',
      ar: 'أعظم سورة في القرآن الكريم',
    },
    summary: {
      bn: 'সূরা আল-ফাতিহা কুরআনের সর্বশ্রেষ্ঠ সূরা এবং সাহাবীগণের আমলে এটি রুকইয়াহ ও আরোগ্যের অন্যতম প্রধান মাধ্যম হিসেবে ব্যবহৃত হয়েছে।',
      en: 'Surah Al-Fatihah is the greatest Surah in the Quran and an authentic chapter for Ruqyah and seeking healing by Allah’s permission.',
      ar: 'أعظم سورة في القرآن، وهي من أعظم سور الرقية الشرعية والاستشفاء بإذن الله.',
    },
    virtue: {
      bn: 'আল্লাহর অনুমতিক্রমে সূরা আল-ফাতিহা অন্তরের প্রশান্তি ও শারীরিক/আত্মিক রুকইয়াহ হিসেবে প্রমাণিত।',
      en: 'Established in Sahih al-Bukhari as the greatest Surah and a valid Ruqyah recitation.',
      ar: 'ثبت في صحيح البخاري أنها أعظم سورة في القرآن وتُرقى بها الأمراض بإذن الله.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০০৬ ও ৫৭৩৬',
      en: 'Sahih al-Bukhari 5006 & 5736',
      ar: 'صحيح البخاري ٥٠٠٦ و٥٧٣٦',
    },
    authenticityNote: {
      bn: 'সহীহ বুখারী দ্বারা প্রমাণিত।',
      en: 'Directly established in Sahih al-Bukhari.',
      ar: 'ثابت في صحيح البخاري.',
    },
    keywords: {
      bn: ['সূরা ফাতিহা রুকইয়াহ', 'রোগ মুক্তির দুআ ও তিলাওয়াত', 'রুকইয়াহ শারইয়াহ'],
      en: ['Surah Fatihah Ruqyah', 'Healing Quran recitation', 'Ash Shifa'],
      ar: ['سورة الفاتحة رقية', 'الرقية الشرعية', 'الشافية'],
    },
    hashtags: {
      bn: ['#সূরা_ফাতিহা', '#রুকইয়াহ', '#শিফা'],
      en: ['#SurahFatihah', '#Ruqyah', '#Healing'],
      ar: ['#سورة_الفاتحة', '#الرقية_الشرعية', '#شفاء'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'ruqyah-protection',
    recommendedColorGrade: 'fajr-mist',
    recommendedThemeColor: '#34D399',
    recommendedTitleCardPreset: 'celestial-emerald',
  },
  {
    id: 'zahrawayn-ali-imran',
    category: 'healing',
    authenticity: 'sahih',
    surah: 3,
    fromAyah: 1,
    toAyah: 200,
    name: {
      bn: 'আজ-যাহরাওয়াইন (সুপারিশকারী) — সূরা আলে-ইমরান',
      en: 'Al-Zahrawayn (Intercessor) — Surah Ali ‘Imran',
      ar: 'الزهراوان — سورة آل عمران',
    },
    occasionLabel: {
      bn: 'আজ-যাহরাওয়াইন',
      en: 'Al-Zahrawayn',
      ar: 'الزهراوان',
    },
    timing: {
      bn: 'নিয়মিত তিলাওয়াত ও হিফজ (সূরা আল-বাকারার সাথে)',
      en: 'Regular recitation & reflection (paired with Al-Baqarah)',
      ar: 'تلاوتها ومراجعتها مع سورة البقرة',
    },
    hookTitle: {
      bn: 'আজ-যাহরাওয়াইন — কিয়ামতের সুপারিশকারী',
      en: 'AL-ZAHRAWAYN • SURAH ALI ‘IMRAN',
      ar: 'الزهراوان — البقرة وآل عمران',
    },
    hookSubtitle: {
      bn: 'Two Shading Clouds on Judgment Day',
      en: 'Sahih Muslim 804 • Full Surah',
      ar: 'تحاجّان عن أصحابهما يوم القيامة',
    },
    summary: {
      bn: 'সহীহ মুসলিমে বর্ণিত, সূরা আল-বাকারা ও সূরা আলে-ইমরান কিয়ামতের দিন পাঠকারীর পক্ষে ছায়া হয়ে সুপারিশ করবে।',
      en: 'Sahih Muslim 804 describes Al-Baqarah and Ali ‘Imran as "Al-Zahrawayn" (the two radiant ones) pleading for their companions.',
      ar: 'قال النبي ﷺ: اقرؤوا الزهراوين البقرة وسورة آل عمران فإنهما تأتيان يوم القيامة كأنهما غمامتان.',
    },
    virtue: {
      bn: '"তোমরা দুটি উজ্জ্বল সূরা—বাকারা ও আলে-ইমরান—পাঠ করো; কিয়ামতের দিন তারা দুটি মেঘখণ্ডের মতো এসে পাঠকারীর পক্ষে সুপারিশ করবে।"',
      en: '"Read the two radiant ones, Al-Baqarah and Ali ‘Imran, for they will come on the Day of Resurrection like two shading clouds pleading for their reciters."',
      ar: 'اقرؤوا الزهراوين البقرة وسورة آل عمران فإنهما تأتيان يوم القيامة كأنهما غمامتان تحاجان عن أصحابهما.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮০৪',
      en: 'Sahih Muslim 804',
      ar: 'صحيح مسلم ٨٠٤',
    },
    authenticityNote: {
      bn: 'সহীহ মুসলিম দ্বারা প্রমাণিত।',
      en: 'Directly established in Sahih Muslim.',
      ar: 'ثابت في صحيح مسلم.',
    },
    keywords: {
      bn: ['সূরা আলে ইমরান', 'যাহরাওয়াইন', 'কিয়ামতের সুপারিশকারী সূরা'],
      en: ['Surah Ali Imran', 'Al Zahrawayn', 'Sahih Muslim 804'],
      ar: ['سورة آل عمران', 'الزهراوان', 'صحيح مسلم ٨٠٤'],
    },
    hashtags: {
      bn: ['#সূরা_আলে_ইমরান', '#যাহরাওয়াইন', '#কুরআন'],
      en: ['#SurahAliImran', '#Zahrawayn', '#Quran'],
      ar: ['#سورة_آل_عمران', '#الزهراوان', '#قرآن'],
    },
    recommendedVideoPresetId: 'royal-gold',
    recommendedBadgeId: 'protection',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#F59E0B',
    recommendedTitleCardPreset: 'royal-gold',
  },

  // =========================================================================
  // 6. SEASONAL, RAMADAN & HEART EASE
  // =========================================================================
  {
    id: 'ramadan-laylatul-qadr',
    category: 'seasonal',
    authenticity: 'sahih',
    surah: 97,
    fromAyah: 1,
    toAyah: 5,
    name: {
      bn: 'রমজান ও শবে কদর — সূরা আল-কদর',
      en: 'Ramadan & Laylatul Qadr — Surah Al-Qadr',
      ar: 'رمضان وليلة القدر — سورة القدر',
    },
    occasionLabel: {
      bn: 'রমজান ও লাইলাতুল কদর',
      en: 'Laylatul Qadr',
      ar: 'ليلة القدر • رمضان',
    },
    timing: {
      bn: 'রমজানের শেষ দশকের বিজোড় রাতসমূহ',
      en: 'Odd nights of the last 10 days of Ramadan',
      ar: 'العشر الأواخر من رمضان',
    },
    hookTitle: {
      bn: 'লাইলাতুল কদর — হাজার মাসের চেয়ে উত্তম',
      en: 'BETTER THAN 1,000 MONTHS',
      ar: 'ليلة القدر خير من ألف شهر',
    },
    hookSubtitle: {
      bn: 'Ramadan Last 10 Nights • Surah Al-Qadr',
      en: 'Quran 97:1–5 • Night of Decree',
      ar: 'تلاوة خاشعة لليالي العشر الأواخر',
    },
    summary: {
      bn: 'লাইলাতুল কদর হাজার মাসের চেয়েও উত্তম রাত, যে রাতে পবিত্র কুরআন অবতীর্ণ হয়েছে।',
      en: 'Surah Al-Qadr celebrates the Night of Decree in Ramadan — better than a thousand months.',
      ar: 'سورة القدر في فضل الليلة المباركة التي نزل فيها القرآن الكريم، وهي خير من ألف شهر.',
    },
    virtue: {
      bn: 'কুরআনের স্পষ্ট ঘোষণা: লাইলাতুল কদর হাজার মাসের চেয়েও উত্তম (সূরা আল-কদর: ৩)।',
      en: 'The Night of Decree is better than a thousand months (Quran 97:3).',
      ar: 'ليلة القدر خير من ألف شهر (القدر: ٣).',
    },
    hadithRef: {
      bn: 'সূরা আল-কদর ৯৭:১-৫; সহীহ বুখারী ২০১৭',
      en: 'Quran 97:1–5; Sahih al-Bukhari 2017 (seeking Laylatul Qadr in odd nights)',
      ar: 'سورة القدر؛ صحيح البخاري ٢٠١٧',
    },
    authenticityNote: {
      bn: 'কুরআন ও সহীহ বুখারীর আলোকে রমজানের শেষ দশকের রাতের স্মরণিকা।',
      en: 'Grounded in Quran 97 and Sahih al-Bukhari regarding the last ten odd nights.',
      ar: 'ثابت بنص القرآن وصحيح البخاري.',
    },
    keywords: {
      bn: ['সূরা কদর', 'লাইলাতুল কদর', 'শবে কদরের আমল', 'রমজান তিলাওয়াত'],
      en: ['Surah Al Qadr', 'Laylatul Qadr recitation', 'Ramadan last 10 nights'],
      ar: ['سورة القدر', 'ليلة القدر', 'العشر الأواخر من رمضان'],
    },
    hashtags: {
      bn: ['#লাইলাতুল_কদর', '#রমজান', '#সূরা_কদর'],
      en: ['#LaylatulQadr', '#Ramadan', '#SurahQadr'],
      ar: ['#ليلة_القدر', '#رمضان', '#سورة_القدر'],
    },
    recommendedVideoPresetId: 'single-photo-midnight-stars',
    recommendedBadgeId: 'ramadan-special',
    recommendedColorGrade: 'midnight-tahajjud',
    recommendedThemeColor: '#FDE68A',
    recommendedTitleCardPreset: 'royal-gold',
  },
  {
    id: 'heart-peace-rahman',
    category: 'seasonal',
    authenticity: 'popular-no-specific-hadith',
    surah: 55,
    fromAyah: 1,
    toAyah: 78,
    name: {
      bn: 'কৃতজ্ঞতা ও মানসিক প্রশান্তি (প্রচলিত) — সূরা আর-রাহমান',
      en: 'Gratitude & Peace (Popular) — Surah Ar-Rahman',
      ar: 'التدبر والطمأنينة — سورة الرحمن',
    },
    occasionLabel: {
      bn: 'কৃতজ্ঞতা ও প্রশান্তি',
      en: 'Gratitude & Peace',
      ar: 'السكينة والشكر',
    },
    timing: {
      bn: 'যেকোনো সময় প্রশান্তি ও আল্লাহর নেয়ামত স্মরণের জন্য',
      en: 'Anytime for gratitude, reflection & calm listening',
      ar: 'في أي وقت لتذكر نعم الله والطمأنينة',
    },
    hookTitle: {
      bn: 'সূরা আর-রাহমান — হৃদয় প্রশান্তির তিলাওয়াত',
      en: 'SURAH AR-RAHMAN • GRATITUDE & CALM',
      ar: 'سورة الرحمن — فبأي آلاء ربكما تكذبان',
    },
    hookSubtitle: {
      bn: 'Which of Your Lord’s Favors Will You Deny?',
      en: '78 Verses • Soothing Recitation',
      ar: 'تلاوة هادئة تبعث الشكر والسكينة',
    },
    summary: {
      bn: 'আল্লাহর অসংখ্য নেয়ামত ও করুণার অপূর্ব ছন্দময় বর্ণনা রয়েছে সূরা আর-রাহমানে, যা হৃদয়ে কৃতজ্ঞতা ও প্রশান্তি এনে দেয়।',
      en: 'A deeply moving recitation reminding believers of the countless mercies of the Most Merciful, fostering calm and gratitude.',
      ar: 'تُذكّر بسعة رحمة الله وآلائه وتبعث في القلب الشكر والسكينة.',
    },
    authenticityNote: {
      bn: 'সতর্কতা: "কুরআনের নববধূ" উপাধি বা শুক্রবারের নির্দিষ্ট ফজিলতের বর্ণনা সহীহ নয়। এর বিষয়বস্তু ও সাধারণ কুরআন তিলাওয়াতের সওয়াব নিয়ে প্রচার করা উত্তম।',
      en: 'Scholarly Note: The title "Bride of the Quran" and time-specific Friday reports are weak. Focus on its authentic themes of Allah’s mercies and general reward.',
      ar: 'تنبيه علمي: لقب "عروس القرآن" لم يصح سنده؛ وتُقرأ لتدبر معاني الرحمة وأجر التلاوة العام.',
    },
    keywords: {
      bn: ['সূরা আর রাহমান', 'মন শান্ত করার তিলাওয়াত', 'সূরা রহমান সম্পূর্ণ'],
      en: ['Surah Ar Rahman peaceful', 'Heart soothing Surah Rahman', 'Full Surah Rahman'],
      ar: ['سورة الرحمن هادئة', 'سورة الرحمن كاملة', 'تلاوة مريحة للقلب'],
    },
    hashtags: {
      bn: ['#সূরা_আর_রাহমান', '#মানসিক_প্রশান্তি', '#কুরআন'],
      en: ['#SurahRahman', '#Gratitude', '#PeacefulQuran'],
      ar: ['#سورة_الرحمن', '#السكينة', '#القرآن'],
    },
    recommendedVideoPresetId: 'emerald-dawn',
    recommendedBadgeId: 'heart-soothing',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#34D399',
    recommendedTitleCardPreset: 'celestial-emerald',
  },
  {
    id: 'relief-ease-inshirah',
    category: 'seasonal',
    authenticity: 'sahih',
    surah: 94,
    fromAyah: 1,
    toAyah: 8,
    name: {
      bn: 'কষ্ট ও দুশ্চিন্তায় সান্ত্বনা — সূরা আশ-শারহ',
      en: 'Ease in Hardship — Surah Ash-Sharh (Al-Inshirah)',
      ar: 'التفريج والسكينة — سورة الشرح',
    },
    occasionLabel: {
      bn: 'কষ্টের পর স্বস্তি',
      en: 'Ease After Hardship',
      ar: 'إن مع العسر يسراً',
    },
    timing: {
      bn: 'দুশ্চিন্তা, মন খারাপের সময় বা সাধারণ তিলাওয়াত হিসেবে',
      en: 'During anxiety, stress, or reflective reminders',
      ar: 'للتدبر والسكينة عند الشدائد',
    },
    hookTitle: {
      bn: 'নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি',
      en: 'WITH HARDSHIP COMES EASE',
      ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    },
    hookSubtitle: {
      bn: 'Surah Ash-Sharh (94:1–8) • Comfort for the Heart',
      en: 'Quranic Reminder in Difficult Times',
      ar: 'سورة الشرح — طمأنينة للقلوب المتعبة',
    },
    summary: {
      bn: 'কুরআনের প্রত্যক্ষ বাণী: "নিশ্চয়ই কষ্টের সাথেই স্বস্তি রয়েছে" — দুশ্চিন্তাগ্রস্ত হৃদয়ের জন্য গভীর আশ্বাস।',
      en: 'Direct Quranic comfort: "Indeed, with hardship comes ease" (94:5–6), bringing serenity to anxious hearts.',
      ar: 'رسالة ربانية صريحة بالفرج واليسر بعد كل عسر.',
    },
    virtue: {
      bn: 'আল্লাহর পক্ষ থেকে দুশ্চিন্তা দূরীকরণ ও ধৈর্যের আশ্বাস: "অবশ্যই কষ্টের সাথে স্বস্তি আছে" (সূরা আশ-শারহ ৯৪:৫-৬)।',
      en: 'Direct promise of the Quran: "For indeed, with hardship [will be] ease" (Quran 94:5–6).',
      ar: 'قال تعالى: فإن مع العسر يسراً، إن مع العسر يسراً.',
    },
    hadithRef: {
      bn: 'কুরআন ৯৪:৫-৬',
      en: 'Quran 94:5–6',
      ar: 'سورة الشرح ٥-٦',
    },
    authenticityNote: {
      bn: 'কুরআনের প্রত্যক্ষ আয়াত ও অর্থের ওপর ভিত্তি করে।',
      en: 'Grounded directly in the explicit meaning of Surah Ash-Sharh (94:1–8).',
      ar: 'مبني مباشرة على النص القرآني الصريح.',
    },
    keywords: {
      bn: ['সূরা ইনশিরাহ', 'দুশ্চিন্তা দূর করার সূরা', 'কষ্টের পর স্বস্তি'],
      en: ['Surah Ash Sharh ease', 'With hardship comes ease', 'Surah Inshirah'],
      ar: ['سورة الشرح', 'إن مع العسر يسرا', 'الفرج بعد الضيق'],
    },
    hashtags: {
      bn: ['#সূরা_আশ_শারহ', '#স্বস্তি', '#কুরআন'],
      en: ['#SurahAshSharh', '#WithHardshipComesEase', '#Quran'],
      ar: ['#سورة_الشرح', '#مع_العسر_يسرا', '#قرآن'],
    },
    recommendedVideoPresetId: 'single-photo-golden-rays',
    recommendedBadgeId: 'heart-soothing',
    recommendedColorGrade: 'madinah-gold',
    recommendedThemeColor: '#FDE68A',
    recommendedTitleCardPreset: 'cinematic-glass',
  },
];

export function getIslamicPracticeById(id?: string | null): IslamicPracticePreset | undefined {
  if (!id) return undefined;
  return ISLAMIC_PRACTICE_PRESETS.find((p) => p.id === id);
}

/**
 * Returns practices that match the currently selected Surah & Ayah range (exact range first, then Surah).
 */
export function getMatchingPracticesForSelection(
  surah: number,
  fromAyah: number,
  toAyah: number
): IslamicPracticePreset[] {
  const exact = ISLAMIC_PRACTICE_PRESETS.filter(
    (p) => p.surah === surah && p.fromAyah === fromAyah && p.toAyah === toAyah
  );
  if (exact.length > 0) return exact;
  return ISLAMIC_PRACTICE_PRESETS.filter((p) => p.surah === surah);
}
