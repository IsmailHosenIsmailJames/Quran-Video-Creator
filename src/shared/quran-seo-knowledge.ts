import { getSurahByNumber } from './surahs';

export type SeoLanguage = 'bn' | 'en' | 'ar';

export interface TrilingualText {
  bn: string;
  en: string;
  ar: string;
}

export interface FamousPassageMeta {
  id: string;
  surah: number;
  startAyah: number;
  endAyah: number;
  name: TrilingualText;
  shortHook: TrilingualText;
  summary: TrilingualText;
  hadithRef?: TrilingualText;
  virtue?: TrilingualText;
  keywords: {
    bn: string[];
    en: string[];
    ar: string[];
  };
}

export interface SurahThemeEntry {
  theme: TrilingualText;
}

export interface AuthenticSurahVirtue {
  virtue: TrilingualText;
  hadithRef: TrilingualText;
  benefit: TrilingualText;
}

/**
 * Arabic names for all supported Qaris/Reciters
 */
export const ARABIC_RECITER_NAME_MAP: Record<string, string> = {
  'Mishari Rashid Alafasy': 'مشاري راشد العفاسي',
  'Mishary Rashid Alafasy': 'مشاري راشد العفاسي',
  'Mishari Rashid Al-Afasy': 'مشاري راشد العفاسي',
  'Abdul Basit Abdus Samad': 'عبد الباسط عبد الصمد',
  'Abdullah Basfar': 'عبد الله بصفر',
  'Abdur-Rahman as-Sudais': 'عبد الرحمن السديس',
  'Abu Bakr al-Shatri': 'أبو بكر الشاطري',
  'Ahmed ibn Ali al-Ajamy': 'أحمد بن علي العجمي',
  'Saad Al-Ghamdi': 'سعد الغامدي',
  'Hani ar-Rifai': 'هاني الرفاعي',
  'Mahmoud Khalil Al-Husary': 'محمود خليل الحصري',
  'Ali Al-Hudhaify': 'علي الحذيفي',
  'Ibrahim Akhdar': 'إبراهيم الأخضر',
  'Maher Al Muaiqly': 'ماهر المعيقلي',
  'Mohamed Siddiq al-Minshawi': 'محمد صديق المنشاوي',
  'Muhammad Ayyoub': 'محمد أيوب',
  'Muhammad Jibreel': 'محمد جبريل',
  'Mustafa Ismail': 'مصطفى إسماعيل',
  "Sa'ud ash-Shuraym": 'سعود الشريم',
  'Salah Bukhatir': 'صلاح بو خاطر',
  'Muhsin Al Qasim': 'عبد المحسن القاسم',
  'Abdullah Awad Al-Juhani': 'عبد الله عواد الجهني',
  'Salah Al Budair': 'صلاح البدير',
  'Abdullah Matroud': 'عبد الله المطرود',
  'Ahmed Nuaina': 'أحمد نعينع',
  'Muhammad AbdulKareem': 'محمد عبد الكريم',
  'Khalifa Al-Tunaiji': 'خليفة الطنيجي',
  'Mahmoud Ali Al-Banna': 'محمود علي البنا',
  'Ibrahim Al-Dosary': 'إبراهيم الدوسري',
  'Yassin Al-Jazaery': 'ياسين الجزائري',
  'Khalid Abdullah al-Qahtani': 'خالد عبد الله القحطاني',
  'Yasser Ad-Dussary': 'ياسر الدوسري',
  'Nasser Al Qatami': 'ناصر القطامي',
  'Sahl Yassin': 'سهل ياسين',
  'Aziz Alili': 'عزيز عليلي',
  'Yaser Salamah': 'ياسر سلامة',
  'Akram Al Alaqimy': 'أكرم العلاقمي',
  'Ali Jaber': 'علي جابر',
  'Fares Abbad': 'فارس عباد',
  'Ayman Sowaid': 'أيمن سويد',
  'Mohamed al-Tablawi': 'محمد محمود الطبلاوي',
  'Ahmad Al-Nufais': 'أحمد النفيس',
  'Haitham Al-Dukhin': 'هيثم الدخين',
  'Omar Hisham Al Arabi': 'عمر هشام العربي',
  'Muhammad Dibirov': 'محمد ديبيروف',
};

export function getArabicReciterName(name?: string): string {
  if (!name || !name.trim()) return 'قارئ القرآن الكريم';
  const clean = name.trim();
  if (ARABIC_RECITER_NAME_MAP[clean]) return ARABIC_RECITER_NAME_MAP[clean];

  const lower = clean.toLowerCase();
  for (const [key, arName] of Object.entries(ARABIC_RECITER_NAME_MAP)) {
    const keyLower = key.toLowerCase();
    if (lower.includes(keyLower) || keyLower.includes(lower)) {
      return arName;
    }
  }
  return clean;
}

/**
 * Well-known Quranic passages with accurate Ayah ranges and verified Hadith references only where authentic.
 */
export const FAMOUS_QURAN_PASSAGES: FamousPassageMeta[] = [
  {
    id: 'ayat-al-kursi',
    surah: 2,
    startAyah: 255,
    endAyah: 255,
    name: {
      bn: 'আয়াতুল কুরসি',
      en: 'Ayat al-Kursi',
      ar: 'آية الكرسي',
    },
    shortHook: {
      bn: 'কুরআনের সর্বশ্রেষ্ঠ আয়াত',
      en: 'The Greatest Verse in the Quran',
      ar: 'أعظم آية في كتاب الله',
    },
    summary: {
      bn: 'সূরা আল-বাকারার ২৫৫ নম্বর আয়াত, যাতে মহান আল্লাহর একত্ববাদ, চিরঞ্জীব সত্তা ও সর্বব্যাপী ক্ষমতার ঘোষণা রয়েছে।',
      en: 'Verse 255 of Surah Al-Baqarah proclaiming the absolute sovereignty, knowledge, and Majesty of Allah.',
      ar: 'الآية ٢٥٥ من سورة البقرة، أعظم آية في القرآن الكريم بما فيها من توحيد الله وعظمته.',
    },
    virtue: {
      bn: 'প্রত্যেক ফরজ সালাতের পর এবং রাতে শয়নের পূর্বে আয়াতুল কুরসি পাঠ করা আল্লাহর পক্ষ থেকে বিশেষ হেফাজতের মাধ্যম।',
      en: 'Reciting Ayat al-Kursi before sleep brings divine protection throughout the night, and reciting it after obligatory prayers leads toward Paradise.',
      ar: 'من قرأ آية الكرسي دبر كل صلاة مكتوبة وعند النوم لم يزل عليه من الله حافظ.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ২৩১১, সুনান আন-নাসায়ী ৯৯২৮',
      en: 'Sahih al-Bukhari 2311, Sunan an-Nasa’i 9928',
      ar: 'صحيح البخاري ٢٣١١، سنن النسائي ٩٩٢٨',
    },
    keywords: {
      bn: ['আয়াতুল কুরসি', 'সূরা বাকারা আয়াত ২৫৫', 'কুরআনের শ্রেষ্ঠ আয়াত'],
      en: ['Ayat al-Kursi', 'Ayatul Kursi', 'Surah Baqarah 255', 'Greatest Verse Quran'],
      ar: ['آية الكرسي', 'سورة البقرة ٢٥٥', 'أعظم آية في القرآن'],
    },
  },
  {
    id: 'baqarah-last-two',
    surah: 2,
    startAyah: 285,
    endAyah: 286,
    name: {
      bn: 'সূরা বাকারার শেষ দুই আয়াত',
      en: 'Last 2 Verses of Al-Baqarah',
      ar: 'خواتيم سورة البقرة',
    },
    shortHook: {
      bn: 'রাতের হেফাজত ও কল্যাণের দুআ',
      en: 'Protection & Duas of Faith',
      ar: 'أمان وكفاية في الليل',
    },
    summary: {
      bn: 'ঈমানের ঘোষণা এবং ক্ষমা ও রহমতের এক অনন্য কুরআনিক দুআ (আয়াত ২৮৫-২৮৬)।',
      en: 'The closing verses of Surah Al-Baqarah (2:285–286) affirming faith and offering deeply moving prayers for mercy and ease.',
      ar: 'الآيتان ٢٨٥ و٢٨٦ من سورة البقرة وفيهما إعلان الإيمان والدعاء بطلب المغفرة والرحمة.',
    },
    virtue: {
      bn: 'যে ব্যক্তি রাতে সূরা আল-বাকারার শেষ দুটি আয়াত পাঠ করবে, তার জন্য তা যথেষ্ট হয়ে যাবে।',
      en: 'Whoever recites the last two verses of Surah Al-Baqarah at night, they will suffice for him as protection and blessing.',
      ar: 'من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০০৯, সহীহ মুসলিম ৮০৮',
      en: 'Sahih al-Bukhari 5009, Sahih Muslim 808',
      ar: 'صحيح البخاري ٥٠٠٩، صحيح مسلم ٨٠٨',
    },
    keywords: {
      bn: ['বাকারার শেষ দুই আয়াত', 'আমানার রাসূলু', 'রাব্বানা লা তুআখিজনা'],
      en: ['Last 2 verses of Surah Baqarah', 'Amanar Rasulu', 'Baqarah 285 286'],
      ar: ['خواتيم سورة البقرة', 'آمن الرسول', 'آخر آيتين من البقرة'],
    },
  },
  {
    id: 'ali-imran-reflection',
    surah: 3,
    startAyah: 190,
    endAyah: 194,
    name: {
      bn: 'আসমান-জমিন সৃষ্টি ও জ্ঞানীদের দুআ',
      en: 'Signs of Creation & Ulul-Albab',
      ar: 'تفكر أولي الألباب ودعاؤهم',
    },
    shortHook: {
      bn: 'সৃষ্টি নিয়ে গভীর চিন্তা ও দুআ',
      en: 'Contemplating Creation & Sincere Dua',
      ar: 'التفكر في خلق السماوات والأرض',
    },
    summary: {
      bn: 'আকাশ ও পৃথিবীর সৃষ্টি এবং দিবারাত্রির আবর্তনে জ্ঞানীদের জন্য নিদর্শন ও তাহাজ্জুদের দুআ।',
      en: 'Surah Ali \'Imran 3:190–194 highlighting reflection upon creation and sincere supplications of the people of understanding.',
      ar: 'آيات التفكر في خلق السماوات والأرض ودعاء أولي الألباب في ختام سورة آل عمران.',
    },
    keywords: {
      bn: ['সূরা আল ইমরান ১৯০-১৯৪', 'আসমান জমিন সৃষ্টি'],
      en: ['Ali Imran 190 194', 'Signs in Creation Quran', 'Ulul Albab Dua'],
      ar: ['إن في خلق السماوات والأرض', 'دعاء أولي الألباب', 'آل عمران ١٩٠'],
    },
  },
  {
    id: 'isra-parents',
    surah: 17,
    startAyah: 23,
    endAyah: 24,
    name: {
      bn: 'পিতামাতার প্রতি সদ্ব্যবহার ও দুআ',
      en: 'Kindness to Parents & Dua',
      ar: 'بر الوالدين والدعاء لهما',
    },
    shortHook: {
      bn: 'মা-বাবার জন্য কুরআনের দুআ',
      en: 'Quranic Command on Honoring Parents',
      ar: 'وصية الله بالوالدين',
    },
    summary: {
      bn: 'পিতামাতার প্রতি সম্মান, নম্র আচরণ এবং তাঁদের জন্য রহমতের দুআ "রাব্বির হামহুমা" সম্পর্কিত আয়াত।',
      en: 'Surah Al-Isra 17:23–24 teaching utmost kindness to parents and the timeless prayer for divine mercy upon them.',
      ar: 'الآيتان ٢٣ و٢٤ من سورة الإسراء في الإحسان إلى الوالدين والدعاء لهما بالرحمة.',
    },
    keywords: {
      bn: ['মা বাবার দুআ', 'রাব্বির হামহুমা', 'সূরা বনী ইসরাঈল ২৩-২৪'],
      en: ['Kindness to parents Quran', 'Rabbir Hamhuma', 'Al Isra 23 24'],
      ar: ['بر الوالدين في القرآن', 'رب ارحمهما', 'سورة الإسراء ٢٣'],
    },
  },
  {
    id: 'kahf-first-ten',
    surah: 18,
    startAyah: 1,
    endAyah: 10,
    name: {
      bn: 'সূরা কাহফের প্রথম ১০ আয়াত',
      en: 'First 10 Verses of Surah Al-Kahf',
      ar: 'أول عشر آيات من سورة الكهف',
    },
    shortHook: {
      bn: 'দাজ্জালের ফিতনা থেকে সুরক্ষা',
      en: 'Protection From the Trial of Dajjal',
      ar: 'العصمة من فتنة الدجال',
    },
    summary: {
      bn: 'সূরা আল-কাহফের প্রারম্ভিক ১০টি আয়াত ও আসহাবে কাহফের ঈমানদীপ্ত দুআ।',
      en: 'The opening 10 verses of Surah Al-Kahf including the young believers’ supplication for mercy and steadfast guidance.',
      ar: 'أول عشر آيات من سورة الكهف وما فيها من دعاء أصحاب الكهف بالرحمة والرشد.',
    },
    virtue: {
      bn: 'যে ব্যক্তি সূরা আল-কাহফের প্রথম দশটি আয়াত মুখস্থ করবে, সে দাজ্জালের ফিতনা থেকে নিরাপদ থাকবে।',
      en: 'Whoever memorizes the first ten verses of Surah Al-Kahf will be protected from the trial of Dajjal.',
      ar: 'من حفظ عشر آيات من أول سورة الكهف عُصم من الدجال.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮০৯',
      en: 'Sahih Muslim 809',
      ar: 'صحيح مسلم ٨٠٩',
    },
    keywords: {
      bn: ['সূরা কাহফ প্রথম ১০ আয়াত', 'জুমার দিনের আমল'],
      en: ['First 10 verses Surah Kahf', 'Surah Al Kahf 1-10', 'Friday Sunnah'],
      ar: ['أول عشر آيات من الكهف', 'سورة الكهف ١-١٠', 'سنة يوم الجمعة'],
    },
  },
  {
    id: 'kahf-last-ten',
    surah: 18,
    startAyah: 101,
    endAyah: 110,
    name: {
      bn: 'সূরা কাহফের শেষ ১০ আয়াত',
      en: 'Last 10 Verses of Surah Al-Kahf',
      ar: 'أواخر سورة الكهف',
    },
    shortHook: {
      bn: 'ইখলাস ও জান্নাতুল ফিরদাউসের সুসংবাদ',
      en: 'Sincerity & Glad Tidings of Firdaws',
      ar: 'البشارة بجنات الفردوس',
    },
    summary: {
      bn: 'সৎ আমল, ইখলাস এবং আল্লাহর সন্তুষ্টির কামনায় সূরা আল-কাহফের সমাপনী ১০টি আয়াত।',
      en: 'The concluding verses of Surah Al-Kahf (18:101–110) on righteousness, eternal Paradise, and pure devotion to Allah.',
      ar: 'خواتيم سورة الكهف في الإخلاص والعمل الصالح والبشارة بجنات الفردوس.',
    },
    keywords: {
      bn: ['সূরা কাহফ শেষ ১০ আয়াত', 'জান্নাতুল ফিরদাউস'],
      en: ['Last 10 verses Surah Kahf', 'Surah Al Kahf 101-110'],
      ar: ['أواخر سورة الكهف', 'خواتيم الكهف'],
    },
  },
  {
    id: 'musa-dua',
    surah: 20,
    startAyah: 25,
    endAyah: 28,
    name: {
      bn: 'হযরত মূসা (আ.)-এর দুআ',
      en: 'Dua of Prophet Musa (AS)',
      ar: 'دعاء نبي الله موسى عليه السلام',
    },
    shortHook: {
      bn: 'বক্ষ প্রশস্ততা ও বাগ্মিতার দুআ',
      en: 'Ease of Task & Clarity of Speech',
      ar: 'رب اشرح لي صدري ويسر لي أمري',
    },
    summary: {
      bn: 'সূরা ত্ব-হার ২৫-২৮ আয়াতে বর্ণিত "রাব্বিশ রাহলী ছাদরী" — অন্তর প্রশস্ত ও কাজ সহজ করার দুআ।',
      en: 'Surah Taha 20:25–28: Prophet Musa’s timeless prayer asking Allah for an open heart, ease of mission, and clear speech.',
      ar: 'دعاء موسى عليه السلام في سورة طه بطلب انشراح الصدر وتيسير الأمر وحل عقدة اللسان.',
    },
    keywords: {
      bn: ['মূসা আ এর দুআ', 'রাব্বিশ রাহলি ছাদরি'],
      en: ['Musa Dua', 'Rabbi Ishrahli Sadri', 'Surah Taha 25 28'],
      ar: ['رب اشرح لي صدري', 'دعاء موسى', 'سورة طه ٢٥'],
    },
  },
  {
    id: 'yunus-dua',
    surah: 21,
    startAyah: 87,
    endAyah: 88,
    name: {
      bn: 'হযরত ইউনুস (আ.)-এর দুআ',
      en: 'Dua of Prophet Yunus (AS)',
      ar: 'دعاء ذي النون عليه السلام',
    },
    shortHook: {
      bn: 'বিপদ ও দুশ্চিন্তা থেকে মুক্তির দুআ',
      en: 'Prayer in Times of Distress',
      ar: 'دعاء الفرج وتفريج الكربات',
    },
    summary: {
      bn: '"লা ইলাহা ইল্লা আনতা সুবহানাকা ইন্নী কুনতু মিনায যালিমীন" — সংকটমোচনে তাওবা ও তাসবীহের আয়াত।',
      en: 'Surah Al-Anbiya 21:87–88: "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers."',
      ar: 'دعاء ذي النون: لا إله إلا أنت سبحانك إني كنت من الظالمين واستجابة الله له.',
    },
    virtue: {
      bn: 'কোনো মুসলিম বিপদে পড়ে যুন-নূন (ইউনুস আ.)-এর এই দুআ পাঠ করলে আল্লাহ অবশ্যই তার দুআ কবুল করেন।',
      en: 'No Muslim calls upon Allah with the supplication of Dhun-Nun for any matter except that Allah responds to him.',
      ar: 'دعوة ذي النون ما دعا بها رجل مسلم في شيء قط إلا استجاب الله له.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ৩৫০৫',
      en: 'Jami` at-Tirmidhi 3505',
      ar: 'جامع الترمذي ٣٥٠٥',
    },
    keywords: {
      bn: ['ইউনুস আ এর দুআ', 'লা ইলাহা ইল্লা আনতা সুবহানাকা'],
      en: ['Dua of Yunus', 'La ilaha illa anta subhanaka', 'Surah Anbiya 87'],
      ar: ['دعاء ذي النون', 'لا إله إلا أنت سبحانك', 'دعاء يونس'],
    },
  },
  {
    id: 'ayat-an-nur',
    surah: 24,
    startAyah: 35,
    endAyah: 35,
    name: {
      bn: 'আয়াতুন নূর (আলোর আয়াত)',
      en: 'Ayat an-Nur (Verse of Light)',
      ar: 'آية النور',
    },
    shortHook: {
      bn: 'আল্লাহ আসমান ও জমিনের নূর',
      en: 'Allah is the Light of the Heavens & Earth',
      ar: 'الله نور السماوات والأرض',
    },
    summary: {
      bn: 'সূরা আন-নূরের ৩৫ নম্বর আয়াত, যাতে মহান আল্লাহর হিদায়াতের নূরের অনন্য উপমা বর্ণিত হয়েছে।',
      en: 'Surah An-Nur 24:35 — one of the most radiant verses depicting Allah’s light of guidance in the believer’s heart.',
      ar: 'الآية ٣٥ من سورة النور وفيها مثل نور الله وهدايته في قلب المؤمن.',
    },
    keywords: {
      bn: ['আয়াতুন নূর', 'আল্লাহু নূরুস সামাওয়াতি ওয়াল আরদ'],
      en: ['Ayat an Nur', 'Allahu Nurus Samawati', 'Surah An Nur 35'],
      ar: ['آية النور', 'الله نور السماوات والأرض', 'سورة النور ٣٥'],
    },
  },
  {
    id: 'ibadur-rahman',
    surah: 25,
    startAyah: 63,
    endAyah: 77,
    name: {
      bn: 'রহমানের বান্দাদের গুণাবলি (ইবাদুর রহমান)',
      en: 'Servants of the Most Merciful (Ibadur-Rahman)',
      ar: 'صفات عباد الرحمن',
    },
    shortHook: {
      bn: 'প্রকৃত মুমিনের বিনয়, সালাত ও দুআ',
      en: 'Humility, Night Prayer & Family Dua',
      ar: 'تواضع المؤمنين وقيامهم ودعاؤهم',
    },
    summary: {
      bn: 'সূরা আল-ফুরকানের ৬৩-৭৭ আয়াতে রহমানের প্রিয় বান্দাদের চরিত্র, রাতের ইবাদত এবং "রাব্বানা হাব লানা" দুআ।',
      en: 'Surah Al-Furqan 25:63–77 describing the noble qualities of the servants of the Most Merciful and their devotion.',
      ar: 'خواتيم سورة الفرقان في بيان صفات عباد الرحمن وتضرعهم ودعائهم بالذرية الصالحة.',
    },
    keywords: {
      bn: ['ইবাদুর রহমান', 'সূরা ফুরকান ৬৩-৭৭', 'রহমানের বান্দা'],
      en: ['Ibadur Rahman', 'Servants of the Most Merciful', 'Surah Furqan 63 77'],
      ar: ['صفات عباد الرحمن', 'سورة الفرقان ٦٣', 'عباد الرحمن'],
    },
  },
  {
    id: 'luqman-advice',
    surah: 31,
    startAyah: 12,
    endAyah: 19,
    name: {
      bn: 'হযরত লুকমান (আ.)-এর মূল্যবান উপদেশ',
      en: 'Wise Counsel of Luqman',
      ar: 'وصايا لقمان لابنه',
    },
    shortHook: {
      bn: 'সন্তানের প্রতি ঈমান ও চরিত্র গঠনের উপদেশ',
      en: 'Timeless Advice on Faith & Humility',
      ar: 'توجيهات في العقيدة والأخلاق',
    },
    summary: {
      bn: 'তাওহীদ, পিতামাতার প্রতি কৃতজ্ঞতা, সালাত কায়েম এবং বিনয়ী আচরণের কালজয়ী কুরআনিক শিক্ষা।',
      en: 'Surah Luqman 31:12–19 presenting Luqman’s enduring moral guidance on Tawhid, prayer, patience, and humility.',
      ar: 'وصايا لقمان الحكيم لابنه في التوحيد وشكر الوالدين وإقامة الصلاة وخفض الصوت.',
    },
    keywords: {
      bn: ['লুকমান আ এর উপদেশ', 'সূরা লুকমান ১২-১৯'],
      en: ['Luqman advice', 'Surah Luqman 12 19', 'Quranic parenting wisdom'],
      ar: ['وصايا لقمان لابنه', 'سورة لقمان ١٢'],
    },
  },
  {
    id: 'ahzab-salawat',
    surah: 33,
    startAyah: 56,
    endAyah: 56,
    name: {
      bn: 'নবী কারীম (সা.)-এর প্রতি দরূদ ও সালাম',
      en: 'Blessings & Peace Upon the Prophet (SAW)',
      ar: 'آية الصلاة على النبي ﷺ',
    },
    shortHook: {
      bn: 'দরূদ ও সালামের নির্দেশনামূলক আয়াত',
      en: 'Command to Send Salawat Upon the Prophet',
      ar: 'إن الله وملائكته يصلون على النبي',
    },
    summary: {
      bn: 'সূরা আল-আহযাবের ৫৬ নম্বর আয়াত — আল্লাহ ও ফেরেশতারা নবীর প্রতি দরূদ পাঠান, মুমিনদেরও দরূদ পাঠানোর নির্দেশ।',
      en: 'Surah Al-Ahzab 33:56 commanding believers to send peace and blessings upon Prophet Muhammad (peace be upon him).',
      ar: 'الآية ٥٦ من سورة الأحزاب التي تأمر المؤمنين بالصلاة والتسليم على النبي ﷺ.',
    },
    keywords: {
      bn: ['দরূদ শরীফ আয়াত', 'সূরা আহযাব ৫৬'],
      en: ['Surah Ahzab 56', 'Salawat Quran verse'],
      ar: ['إن الله وملائكته يصلون على النبي', 'سورة الأحزاب ٥٦'],
    },
  },
  {
    id: 'zumar-mercy',
    surah: 39,
    startAyah: 53,
    endAyah: 55,
    name: {
      bn: 'আল্লাহর রহমত ও আশা-ভালোবাসার আয়াত',
      en: 'Verses of Infinite Hope & Divine Mercy',
      ar: 'آيات الرجاء والرحمة في سورة الزمر',
    },
    shortHook: {
      bn: 'আল্লাহর রহমত থেকে নিরাশ না হওয়ার ঘোষণা',
      en: 'Never Despair of the Mercy of Allah',
      ar: 'لا تقنطوا من رحمة الله',
    },
    summary: {
      bn: '"লা তাকনাতু মির রাহমাতিল্লাহ" — তাওবাকারীদের প্রতি আল্লাহর অসীম ক্ষমা ও ভালোবাসার আহ্বান।',
      en: 'Surah Az-Zumar 39:53–55 — the most hopeful call in the Quran reassuring every repentant soul of Allah’s forgiveness.',
      ar: 'قل يا عبادي الذين أسرفوا على أنفسهم لا تقنطوا من رحمة الله — نداء الأمل والتوبة.',
    },
    keywords: {
      bn: ['আল্লাহর রহমত থেকে নিরাশ হয়ো না', 'সূরা যুমার ৫৩'],
      en: ['La taqnatu min rahmatillah', 'Never despair of mercy of Allah', 'Zumar 53'],
      ar: ['لا تقنطوا من رحمة الله', 'سورة الزمر ٥٣'],
    },
  },
  {
    id: 'hashr-last-three',
    surah: 59,
    startAyah: 22,
    endAyah: 24,
    name: {
      bn: 'সূরা হাশরের শেষ তিন আয়াত',
      en: 'Last 3 Verses of Surah Al-Hashr',
      ar: 'خواتيم سورة الحشر',
    },
    shortHook: {
      bn: 'আল্লাহর সুন্দরতম নামসমূহের মহিমা',
      en: 'The Most Beautiful Names of Allah',
      ar: 'هو الله الذي لا إله إلا هو — الأسماء الحسنى',
    },
    summary: {
      bn: 'সূরা আল-হাশরের ২২-২৪ নম্বর আয়াত, যাতে মহান আল্লাহর আসমাউল হুসনার মহিমান্বিত বর্ণনা রয়েছে।',
      en: 'Surah Al-Hashr 59:22–24 glorifying Allah through His Most Beautiful Names and Attributes (Al-Asma ul-Husna).',
      ar: 'الآيات ٢٢-٢٤ من سورة الحشر المشتملة على صفات الله تعالى وأسمائه الحسنى.',
    },
    keywords: {
      bn: ['সূরা হাশরের শেষ তিন আয়াত', 'আল্লাহর সুন্দর নামসমূহ'],
      en: ['Last 3 verses Surah Hashr', 'Al Hashr 22 24', 'Huwallahulladhi'],
      ar: ['خواتيم سورة الحشر', 'آخر ثلاث آيات من الحشر', 'هو الله الذي لا إله إلا هو'],
    },
  },
  {
    id: 'talaq-tawakkul',
    surah: 65,
    startAyah: 2,
    endAyah: 3,
    name: {
      bn: 'তাকওয়া, উত্তরণ ও তাওয়াক্কুলের আয়াত',
      en: 'Taqwa & Reliance Upon Allah (Tawakkul)',
      ar: 'آية التقوى والتوكل والرزق',
    },
    shortHook: {
      bn: 'আল্লাহর ওপর ভরসাকারীর জন্য পথ খুলে যায়',
      en: 'Whoever Relies Upon Allah — He is Sufficient',
      ar: 'ومن يتق الله يجعل له مخرجاً',
    },
    summary: {
      bn: 'যে আল্লাহকে ভয় করে, আল্লাহ তার জন্য উত্তরণের পথ ও অকল্পনীয় রিযিকের ব্যবস্থা করে দেন (আয়াত ২-৩)।',
      en: 'Surah At-Talaq 65:2–3 reminding believers that God-consciousness and trust in Allah open unexpected doors of relief.',
      ar: 'الآيتان ٢ و٣ من سورة الطلاق في ثمرة التقوى والتوكل على الله.',
    },
    keywords: {
      bn: ['সূরা তালাক ২-৩', 'তাওয়াক্কুল আয়াত', 'তাকওয়ার পুরস্কার'],
      en: ['Surah Talaq 2 3', 'Wamayyataqillaha', 'Tawakkul Quran verse'],
      ar: ['ومن يتق الله يجعل له مخرجا', 'سورة الطلاق ٢-٣'],
    },
  },
  {
    id: 'sharh-ease',
    surah: 94,
    startAyah: 5,
    endAyah: 6,
    name: {
      bn: 'কষ্টের পরই স্বস্তি — সূরা আশ-শারহ',
      en: 'Verily With Hardship Comes Ease',
      ar: 'فإن مع العسر يسرا',
    },
    shortHook: {
      bn: 'দুঃখ-কষ্টের মাঝে আশার বাণী',
      en: 'Divine Comfort in Hardship',
      ar: 'بشارة اليسر بعد العسر',
    },
    summary: {
      bn: '"নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি" — হৃদয়ে প্রশান্তি ও ধৈর্য আনয়নকারী কুরআনের বাণী।',
      en: 'Surah Ash-Sharh 94:5–6 — Allah’s repeated promise that ease is intertwined with every hardship.',
      ar: 'آيتا البشارة في سورة الشرح بأن مع كل عسر يسراً.',
    },
    keywords: {
      bn: ['কষ্টের পর স্বস্তি', 'ইন্না মাআল উসরি ইউসরা'],
      en: ['With hardship comes ease', 'Inna maal usri yusra', 'Surah Sharh 5 6'],
      ar: ['فإن مع العسر يسرا', 'سورة الشرح ٥-٦'],
    },
  },
];

/**
 * Matches a curated famous passage when selected ayah bounds match or tightly frame it.
 */
export function detectFamousPassage(
  surahNumber: number,
  fromAyah: number,
  toAyah: number
): FamousPassageMeta | null {
  const exact = FAMOUS_QURAN_PASSAGES.find(
    (p) => p.surah === surahNumber && p.startAyah === fromAyah && p.endAyah === toAyah
  );
  if (exact) return exact;

  // Tightly framed range (e.g., 1-2 extra context verses around the core passage, but not whole long Surah)
  const span = Math.max(0, toAyah - fromAyah);
  const meta = getSurahByNumber(surahNumber);
  const isWholeSurah = fromAyah === 1 && toAyah === meta.totalAyahs;
  if (isWholeSurah && meta.totalAyahs > 15) return null;

  return (
    FAMOUS_QURAN_PASSAGES.find(
      (p) =>
        p.surah === surahNumber &&
        fromAyah <= p.startAyah &&
        toAyah >= p.endAyah &&
        span <= p.endAyah - p.startAyah + 2
    ) || null
  );
}

/**
 * Authentic Surah virtues and explicit Hadith citations (verified references only, trilingual).
 */
export const AUTHENTIC_SURAH_VIRTUES: Record<number, AuthenticSurahVirtue> = {
  1: {
    virtue: {
      bn: 'সূরা আল-ফাতিহা পবিত্র কুরআনের সর্বশ্রেষ্ঠ সূরা, যা উম্মুল কিতাব (কিতাবের মূল) এবং আশ-শিফা (রোগমুক্তি ও প্রশান্তির মাধ্যম) নামে পরিচিত।',
      en: 'Surah Al-Fatihah (The Opening) is the greatest chapter in the Holy Quran, known as Umm al-Kitab (Mother of the Book) and Ash-Shifa (The Spiritual Cure).',
      ar: 'سورة الفاتحة هي أعظم سورة في القرآن الكريم، وتُسمى أم الكتاب والسبع المثاني والشفاء.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০০৬',
      en: 'Sahih al-Bukhari 5006',
      ar: 'صحيح البخاري ٥٠٠٦',
    },
    benefit: {
      bn: 'অন্তরের প্রশান্তি, প্রতিটি সালাতে আল্লাহর সাথে নিবিড় সংযোগ এবং হিদায়াতের দুআ।',
      en: 'Spiritual healing, guidance in daily prayers, and direct communion with Allah.',
      ar: 'الشفاء الروحي، والهداية في كل صلاة، ومناجاة الله تعالى.',
    },
  },
  2: {
    virtue: {
      bn: 'যে ঘরে সূরা আল-বাকারা তিলাওয়াত করা হয়, শয়তান সে ঘর থেকে পালিয়ে যায়। এতে কুরআনের সর্বশ্রেষ্ঠ আয়াত "আয়াতুল কুরসি" ও শেষ দুটি আয়াত রয়েছে।',
      en: 'Satan flees from the home in which Surah Al-Baqarah is recited. It contains Ayat al-Kursi, the greatest verse in the Quran, and its final two verses.',
      ar: 'إن الشيطان ينفر من البيت الذي تُقرأ فيه سورة البقرة، وفيها آية الكرسي وخواتيم البقرة.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৭৮০',
      en: 'Sahih Muslim 780',
      ar: 'صحيح مسلم ٧٨٠',
    },
    benefit: {
      bn: 'ঘরে বরকত, অকল্যাণ থেকে সুরক্ষা এবং পূর্ণাঙ্গ জীবনবিধানের দিকনির্দেশনা।',
      en: 'Household barakah, protection from harm, and comprehensive guidance for believers.',
      ar: 'البركة في البيت والحفظ من الشرور والهداية الشاملة.',
    },
  },
  3: {
    virtue: {
      bn: 'সূরা আল-বাকারা ও সূরা আলে-ইমরান কিয়ামতের দিন দুটি মেঘখণ্ড বা ছায়ার ন্যায় উপস্থিত হয়ে এদের পাঠকারীর পক্ষে সুপারিশ করবে।',
      en: 'Surah Al-Baqarah and Surah Ali \'Imran (Al-Zahrawan) will come on the Day of Resurrection like two shading clouds pleading for their reciters.',
      ar: 'تأتي البقرة وآل عمران يوم القيامة كأنهما غمامتان تحاجان عن أصحابهما.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮০৪',
      en: 'Sahih Muslim 804',
      ar: 'صحيح مسلم ٨٠٤',
    },
    benefit: {
      bn: 'ঈমানের দৃঢ়তা, ঐক্য এবং সত্যের পথে অবিচল থাকার প্রেরণা।',
      en: 'Steadfastness in faith, clarity of heart, and resilience upon truth.',
      ar: 'الثبات على الإيمان والاستقامة على الحق.',
    },
  },
  18: {
    virtue: {
      bn: 'যে ব্যক্তি জুমুআর দিন সূরা আল-কাহফ পাঠ করবে, তার জন্য এক জুমুআ থেকে অপর জুমুআ পর্যন্ত বিশেষ নূর উদ্ভাসিত হবে।',
      en: 'Whoever recites Surah Al-Kahf on Friday will have a light shining for him between the two Fridays, and its opening verses safeguard from the trial of Dajjal.',
      ar: 'من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮০৯, সুনান আল-কুবরা (বাইহাকী ৫৯৯৬)',
      en: 'Sahih Muslim 809, Sunan al-Kubra (al-Bayhaqi)',
      ar: 'صحيح مسلم ٨٠٩، السنن الكبرى للبيهقي',
    },
    benefit: {
      bn: 'ফিতনা থেকে সুরক্ষা, জুমুআর বরকত এবং আল্লাহভীরুতার আলো লাভ।',
      en: 'Protection from trials, Friday spiritual light, and humble reliance on Allah.',
      ar: 'الحفظ من الفتن ونور يوم الجمعة والاعتصام بالله.',
    },
  },
  32: {
    virtue: {
      bn: 'নবী কারীম (সা.) প্রতি শুক্রবার ফজরের সালাতে সূরা আস-সাজদাহ ও সূরা আল-ইনসান তিলাওয়াত করতেন এবং অনেক সময় রাতে সূরা সাজদাহ ও সূরা মুলক পাঠ করে ঘুমাতেন।',
      en: 'The Prophet (SAW) regularly recited Surah As-Sajdah and Surah Al-Insan in the Friday Fajr prayer, and often recited As-Sajdah before sleeping.',
      ar: 'كان النبي ﷺ يقرأ في فجر الجمعة سورة السجدة وسورة الإنسان، وكان يقرأ السجدة والملك قبل النوم.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৮৯১, জামে তিরমিযী ২৮৯২',
      en: 'Sahih al-Bukhari 891, Jami` at-Tirmidhi 2892',
      ar: 'صحيح البخاري ٨٩١، جامع الترمذي ٢٨٩٢',
    },
    benefit: {
      bn: 'আল্লাহর সামনে সিজদার বিনয়, সৃষ্টির সূচনা ও পরকালের স্মরণ।',
      en: 'Humility before Allah, reflection on creation, and preparation for the Hereafter.',
      ar: 'الخشوع لله وتذكر البعث والاستعداد للآخرة.',
    },
  },
  36: {
    virtue: {
      bn: 'সূরা ইয়াসিনকে তাওহীদ, রিসালাত ও আখিরাতের মর্মবাণী ধারণকারী অন্যতম প্রধান সূরা হিসেবে উল্লেখ করা হয়, যা হৃদয়ে গভীর প্রশান্তি ও পরকালের স্মরণ জাগ্রত করে।',
      en: 'Surah Ya-Sin beautifully weaves the proofs of Tawhid, Prophethood, and Resurrection, awakening deep reflection and tranquility in the believer’s heart.',
      ar: 'سورة يس تركز على أصول الإيمان من التوحيد والرسالة والبعث، وتبعث في القلب الطمأنينة والتدبر.',
    },
    hadithRef: {
      bn: 'সুনান আদ-দারিমী ৩৪১৬ (সনদ সংক্রান্ত পর্যালোচনাসহ তাফসীরে বর্ণিত)',
      en: 'Mentioned in Sunan al-Darimi (classical tafsir tradition)',
      ar: 'ورد ذكرها في سنن الدارمي وكتب التفسير',
    },
    benefit: {
      bn: 'আখিরাতের স্মরণ, কৃতজ্ঞতা বোধ এবং সৃষ্টিকর্তার কুদরত নিয়ে গভীর উপলব্ধি।',
      en: 'Comfort of heart, contemplation of Allah’s signs, and remembrance of the Hereafter.',
      ar: 'طمأنينة القلب والتأمل في آيات الله وتذكر الآخرة.',
    },
  },
  55: {
    virtue: {
      bn: 'সূরা আর-রহমান আল্লাহর অগণিত নেয়ামত, সৃষ্টিজগতের ভারসাম্য এবং জান্নাতের প্রশান্তিময় বর্ণনায় সমৃদ্ধ, যেখানে বারবার কৃতজ্ঞতার আহ্বান জানানো হয়েছে।',
      en: 'Surah Ar-Rahman is renowned for its rhythmic reminder of Allah’s countless blessings: "So which of the favors of your Lord would you deny?"',
      ar: 'سورة الرحمن تعدد نعم الله في الدنيا والآخرة وتدعو العباد إلى الشكر بقوله تعالى: فبأي آلاء ربكما تكذبان.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ৩২৯১ (জিন ও মানুষের সম্মিলিত পাঠের ঘটনা)',
      en: 'Jami` at-Tirmidhi 3291',
      ar: 'جامع الترمذي ٣٢٩١',
    },
    benefit: {
      bn: 'কৃতজ্ঞতা, হৃদয়ের কোমলতা এবং আল্লাহর রহমতের প্রতি ভালোবাসা বৃদ্ধি।',
      en: 'Gratitude, tenderness of heart, and contemplation of Allah’s mercy.',
      ar: 'الشكر، ورقة القلب، والتأمل في رحمة الله الواسعة.',
    },
  },
  56: {
    virtue: {
      bn: 'সূরা আল-ওয়াকিয়াহ কিয়ামতের বাস্তবতা ও মানুষের তিনটি শ্রেণির পরিণতি এবং রিযিক ও সৃষ্টির ওপর আল্লাহর একচ্ছত্র ক্ষমতার সুস্পষ্ট বর্ণনা দেয়।',
      en: 'Surah Al-Waqi\'ah vividly portrays the Day of Judgment, the three ranks of humanity, and reminds that all sustenance and life come solely from Allah.',
      ar: 'سورة الواقعة تصف أهوال القيامة وأصناف الناس الثلاثة وتذكر بقدرة الله في الخلق والرزق.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ৩২৯৭ (নবী সা. যে সূরাগুলোর ভয়াবহতা উল্লেখ করেছেন তার অন্যতম)',
      en: 'Jami` at-Tirmidhi 3297',
      ar: 'جامع الترمذي ٣٢٩٧',
    },
    benefit: {
      bn: 'পরকালের প্রস্তুতি, রিযিকের ক্ষেত্রে আল্লাহর ওপর ভরসা এবং কৃতজ্ঞতা।',
      en: 'Mindfulness of the Hereafter, reliance on Allah as Provider, and gratitude.',
      ar: 'الاستعداد للآخرة والتوكل على الله الرزاق.',
    },
  },
  67: {
    virtue: {
      bn: 'কুরআনে ৩০ আয়াত বিশিষ্ট একটি সূরা রয়েছে (তাবারাকাল্লাযী বিয়াদিহিল মুলক), যা পাঠকারীর জন্য সুপারিশ করবে যতক্ষণ না তাকে ক্ষমা করা হয়।',
      en: 'There is a Surah of thirty verses which intercedes for its reciter until he is forgiven: "Blessed is He in whose hand is dominion" (Surah Al-Mulk).',
      ar: 'إن سورة من القرآن ثلاثون آية شفعت لرجل حتى غفر له وهي سورة تبارك الذي بيده الملك.',
    },
    hadithRef: {
      bn: 'জামে তিরমিযী ২৮৯১, সুনান আবী দাউদ ১৪০০',
      en: 'Jami` at-Tirmidhi 2891, Sunan Abi Dawud 1400',
      ar: 'جامع الترمذي ٢٨٩١، سنن أبي داود ١٤٠٠',
    },
    benefit: {
      bn: 'কবরের আজাব থেকে সুরক্ষা, কিয়ামতে সুপারিশ এবং রাতে প্রশান্ত হৃদয়ে শয়ন।',
      en: 'Protection in the grave, intercession, and peaceful night reflection.',
      ar: 'الوقاية من عذاب القبر والشفاعة لصاحبها والسكينة قبل النوم.',
    },
  },
  76: {
    virtue: {
      bn: 'নবী (সা.) জুমুআর দিন ফজরের সালাতে সূরা আস-সাজদাহ ও সূরা আল-ইনসান তিলাওয়াত করতেন; এতে নেককার বান্দাদের ধৈর্য, দান ও জান্নাতের অপূর্ব বর্ণনা রয়েছে।',
      en: 'Recited regularly by the Prophet (SAW) in Friday Fajr prayer alongside Surah As-Sajdah, praising selfless charity, patience, and the reward of Paradise.',
      ar: 'كان النبي ﷺ يقرؤها في فجر الجمعة، وتبين أخلاق الأبرار وإخلاصهم وجزاءهم في الجنة.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৮৯১, সহীহ মুসলিম ৮৮০',
      en: 'Sahih al-Bukhari 891, Sahih Muslim 880',
      ar: 'صحيح البخاري ٨٩١، صحيح مسلم ٨٨٠',
    },
    benefit: {
      bn: 'ইখলাস, ধৈর্য এবং কেবল আল্লাহর সন্তুষ্টির জন্য দান করার প্রেরণা।',
      en: 'Sincerity in charity, patience, and longing for Allah’s pleasure.',
      ar: 'الإخلاص والصبر والإنفاق ابتغاء وجه الله.',
    },
  },
  97: {
    virtue: {
      bn: 'সূরা আল-কদর কুরআন অবতীর্ণ হওয়ার মহিমান্বিত রজনী লাইলাতুল কদরের মর্যাদা বর্ণনা করে, যা হাজার মাসের চেয়েও উত্তম।',
      en: 'Surah Al-Qadr reveals the majesty of Laylatul Qadr — the Night of Decree in which the Quran was revealed, better than a thousand months.',
      ar: 'سورة القدر تبيّن فضل ليلة القدر التي أُنزل فيها القرآن الكريم وهي خير من ألف شهر.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ২০১৪ (লাইলাতুল কদরের ফজিলত)',
      en: 'Sahih al-Bukhari 2014',
      ar: 'صحيح البخاري ٢٠١٤',
    },
    benefit: {
      bn: 'কুরআনের মর্যাদা উপলব্ধি এবং রমজানের ইবাদতে গভীর আগ্রহ।',
      en: 'Reverence for the revelation of the Quran and devotion in Ramadan.',
      ar: 'تعظيم القرآن الكريم واغتنام ليالي رمضان بالعبادة.',
    },
  },
  109: {
    virtue: {
      bn: 'নবী (সা.) ফজরের সুন্নাত ও বিতর সালাতে সূরা আল-কাফিরুন ও সূরা আল-ইখলাস পাঠ করতেন; এটি শিরক থেকে মুক্ত থাকার ঘোষণা।',
      en: 'The Prophet (SAW) recited Surah Al-Kafirun and Surah Al-Ikhlas in Sunnah of Fajr and Witr; it is a clear declaration of pure monotheism.',
      ar: 'كان النبي ﷺ يقرأ بها في سنة الفجر والوتر، وهي براءة من الشرك وإعلان للتوحيد.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৭২৬, সুনান আবী দাউদ ৫০৫৫',
      en: 'Sahih Muslim 726, Sunan Abi Dawud 5055',
      ar: 'صحيح مسلم ٧٢٦، سنن أبي داود ٥٠٥٥',
    },
    benefit: {
      bn: 'আকীদার বিশুদ্ধতা এবং তাওহীদের ওপর দৃঢ় অবস্থান।',
      en: 'Purity of creed and clarity in faith.',
      ar: 'صفاء العقيدة والثبات على التوحيد.',
    },
  },
  112: {
    virtue: {
      bn: 'সূরা আল-ইখলাস সওয়াবের দিক থেকে সমগ্র পবিত্র কুরআনের এক-তৃতীয়াংশের সমতুল্য এবং এতে আল্লাহর একত্ববাদের (তাওহীদ) চূড়ান্ত ঘোষণা রয়েছে।',
      en: 'Surah Al-Ikhlas is equivalent to one-third of the Holy Quran in reward and affirms pure Islamic monotheism (Tawhid).',
      ar: 'سورة الإخلاص تعدل ثلث القرآن الكريم وفيها إخلاص التوحيد لله الأحد الصمد.',
    },
    hadithRef: {
      bn: 'সহীহ বুখারী ৫০১৩, সহীহ মুসলিম ৮১১',
      en: 'Sahih al-Bukhari 5013, Sahih Muslim 811',
      ar: 'صحيح البخاري ٥٠١٣، صحيح مسلم ٨١١',
    },
    benefit: {
      bn: 'আল্লাহর প্রতি ভালোবাসা, আকীদার দৃঢ়তা এবং সকাল-সন্ধ্যার সুরক্ষা।',
      en: 'Love for Allah, pure Tawhid, and daily spiritual protection.',
      ar: 'محبة الله تعالى وترسيخ التوحيد والحفظ اليومي.',
    },
  },
  113: {
    virtue: {
      bn: 'সূরা আল-ফালাক ও সূরা আন-নাস (মুআউবিযাতাইন) হলো আশ্রয় প্রার্থনার সর্বোত্তম দুটি সূরা, যা নবী (সা.) প্রতিদিন সকাল-সন্ধ্যায় ও ঘুমানোর আগে পাঠ করতেন।',
      en: 'Surah Al-Falaq is among the finest chapters with which to seek refuge in Allah from darkness, envy, and hidden harm.',
      ar: 'سورة الفلق من المعوذتين اللتين كان النبي ﷺ يقرؤهما صباحاً ومساءً وعند النوم طلباً للحفظ.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮১৪, সহীহ বুখারী ৫০১৭',
      en: 'Sahih Muslim 814, Sahih al-Bukhari 5017',
      ar: 'صحيح مسلم ٨١٤، صحيح البخاري ٥٠١٧',
    },
    benefit: {
      bn: 'হিংসা, কুদৃষ্টি ও রাতের অনিষ্ট থেকে আল্লাহর আশ্রয় লাভ।',
      en: 'Seeking Allah’s shelter from envy and hidden harm.',
      ar: 'الاستعاذة بالله من الحسد والشرور الخفية.',
    },
  },
  114: {
    virtue: {
      bn: 'সূরা আন-নাস মানুষের অন্তরে শয়তানের কুমন্ত্রণা (ওয়াসওয়াসা) ও অনিষ্ট থেকে মহান আল্লাহর আশ্রয় চাওয়ার শ্রেষ্ঠ সূরাগুলোর অন্যতম।',
      en: 'Surah An-Nas teaches believers to seek refuge in the Lord of mankind from evil whispers and inner anxiety.',
      ar: 'سورة الناس تعلّم المؤمن الاستعاذة برب الناس ومالكهم وإلههم من وساوس الشيطان.',
    },
    hadithRef: {
      bn: 'সহীহ মুসলিম ৮১৪, সহীহ বুখারী ৫০১৭',
      en: 'Sahih Muslim 814, Sahih al-Bukhari 5017',
      ar: 'صحيح مسلم ٨١٤، صحيح البخاري ٥٠١٧',
    },
    benefit: {
      bn: 'অন্তরের প্রশান্তি, ওয়াসওয়াসা থেকে মুক্তি এবং আল্লাহর নিকট আশ্রয়।',
      en: 'Peace of heart and refuge from intrusive whispers.',
      ar: 'طمأنينة القلب والنجاة من الوساوس.',
    },
  },
};

/**
 * Concise, accurate, dignified thematic summaries for ALL 114 Surahs (Bengali, English, Arabic).
 * Strictly describes the core Quranic themes of each Surah without fabricating Hadith claims.
 */
export const SURAH_THEMES_114: Record<number, SurahThemeEntry> = {
  1: { theme: { bn: 'আল্লাহর প্রশংসা, একত্ববাদ, ইবাদত এবং সরল পথের প্রার্থনা।', en: 'Praise of Allah, His sovereignty, worship, and the daily prayer for straight guidance.', ar: 'الثناء على الله وتوحيده والاستعانة به وطلب الهداية إلى الصراط المستقيم.' } },
  2: { theme: { bn: 'ঈমান, তাকওয়া, পূর্ববর্তী উম্মতের শিক্ষা ও ইসলামী শরীয়াহর পূর্ণাঙ্গ বিধান।', en: 'Guidance for the God-conscious, lessons from earlier nations, creed, and comprehensive Islamic laws.', ar: 'معالم الهداية للمتقين وأحكام العقيدة والشريعة وقصص بني إسرائيل وبناء الأمة المسلمة.' } },
  3: { theme: { bn: 'তাওহীদ, আহলে কিতাবের সাথে সংলাপ এবং সত্যের পথে ধৈর্য ও দৃঢ়তা।', en: 'Steadfastness in faith, unity of the Muslim community, and lessons from Badr and Uhud.', ar: 'الثبات على العقيدة ووحدة الصف ودروس غزوتي بدر وأحد.' } },
  4: { theme: { bn: 'পারিবারিক বন্ধন, নারী ও এতিমের অধিকার, ন্যায়বিচার ও সামাজিক সম্প্রীতি।', en: 'Social justice, rights of orphans and women, family harmony, and integrity in leadership.', ar: 'العدل الاجتماعي وحقوق اليتامى والنساء وأحكام الأسرة والأمانة.' } },
  5: { theme: { bn: 'অঙ্গীকার পূরণ, হালাল-হারামের বিধান, ন্যায়বিচার এবং আহলে কিতাবের প্রতি আহ্বান।', en: 'Fulfilling sacred covenants, lawful sustenance, justice, and moral accountability.', ar: 'الوفاء بالعقود وأحكام الحلال والحرام والعدل والشهادة لله.' } },
  6: { theme: { bn: 'তাওহীদের বুদ্ধিবৃত্তিক প্রমাণ, আল্লাহর সৃষ্টিশৈলী এবং শিরকমুক্ত ইবাদতের আহ্বান।', en: 'Clear proofs of Allah’s Oneness in creation and Prophetic perseverance in delivering truth.', ar: 'براهين التوحيد في الكون ورفض الشرك وتثبيت النبي ﷺ.' } },
  7: { theme: { bn: 'আদম (আ.) থেকে শুরু করে নবী-রাসূলদের দাওয়াত এবং সত্য-মিথ্যার চিরন্তন সংগ্রাম।', en: 'Chronicles of earlier Prophets calling humanity back to Allah, gratitude, and warning against arrogance.', ar: 'قصص الأنبياء مع أقوامهم والصراع بين الحق والباطل والعبرة من الأمم السابقة.' } },
  8: { theme: { bn: 'বদর যুদ্ধের শিক্ষা, তাকওয়া, আল্লাহর ওপর ভরসা ও মুমিনের অন্তরের ঐক্য।', en: 'Lessons of victory at Badr, sincere reliance upon Allah, and discipline within the community.', ar: 'دروس غزوة بدر والتقوى والتوكل على الله ووحدة قلوب المؤمنين.' } },
  9: { theme: { bn: 'খাঁটি তাওবা, তাবূক অভিযানের পরীক্ষা এবং মুনাফিক ও নিষ্ঠাবান মুমিনদের পার্থক্য।', en: 'Sincere repentance, loyalty to faith in times of hardship, and distinction between sincerity and hypocrisy.', ar: 'التوبة النصوح وتمييز الصادقين عن المنافقين ودروس غزوة تبوك.' } },
  10: { theme: { bn: 'আল্লাহর ওহী ও হিকমত, আল্লাহর রহমতের আহ্বান এবং হযরত ইউনুস (আ.)-এর কওমের মুক্তি।', en: 'Wisdom of the Quran, proofs of creation, and how sincere repentance averted punishment for Yunus’s people.', ar: 'وحي القرآن وحكمته وآيات الله الكونية وقصة توبة قوم يونس عليه السلام.' } },
  11: { theme: { bn: 'সত্যের ওপর অবিচল থাকা, নূহ ও হুদ (আ.)-সহ নবীদের ধৈর্য ও তাওবা-ইস্তিগফারের সুফল।', en: 'Steadfastness upon revelation through the stories of Nuh, Hud, Salih, Ibrahim, and Shu’ayb.', ar: 'الاستقامة على أمر الله وتثبيت المؤمنين عبر قصص الأنبياء صلوات الله عليهم.' } },
  12: { theme: { bn: 'হযরত ইউসুফ (আ.)-এর জীবনের অপূর্ব কাহিনী — ধৈর্য, চরিত্রের পবিত্রতা, ক্ষমা ও আল্লাহর পরিকল্পনা।', en: 'The complete narrative of Prophet Yusuf (AS): patience in trial, chastity, forgiveness, and divine wisdom.', ar: 'قصة نبي الله يوسف عليه السلام وما فيها من الصبر والعفة والعفو وتدبير الله اللطيف.' } },
  13: { theme: { bn: 'সত্যের দৃঢ়তা ও বাতিলের ক্ষণস্থায়িত্ব এবং "আল্লাহর স্মরণেই অন্তর প্রশান্ত হয়"।', en: 'Truth enduring like beneficial rain while falsehood fades, and tranquility through remembering Allah.', ar: 'رسوخ الحق وزوال الباطل وطمأنينة القلوب بذكر الله.' } },
  14: { theme: { bn: 'কৃতজ্ঞতা ও অন্ধকার থেকে আলোর পথে যাত্রা এবং হযরত ইবরাহীম (আ.)-এর হৃদয়গ্রাহী দুআ।', en: 'Bringing humanity from darkness to light, gratitude for blessings, and Ibrahim’s timeless supplications.', ar: 'إخراج الناس من الظلمات إلى النور وشكر النعم ودعاء إبراهيم عليه السلام.' } },
  15: { theme: { bn: 'পবিত্র কুরআন সংরক্ষণের ঐশী প্রতিশ্রুতি এবং সৃষ্টিজগতে আল্লাহর নিদর্শন।', en: 'Allah’s promise to preserve the Quran, creation of humanity, and solace for the Messenger.', ar: 'حفظ الله للقرآن الكريم وآيات الكون وتسلية النبي ﷺ بالسبع المثاني.' } },
  16: { theme: { bn: 'মানুষের প্রতি আল্লাহর অগণিত নেয়ামত, প্রজ্ঞার সাথে দাওয়াত ও ন্যায়বিচারের নির্দেশ।', en: 'Countless blessings of Allah in nature, justice, kindness, and inviting to truth with wisdom.', ar: 'نعم الله المتعددة على الإنسان والدعوة بالحكمة والموعظة الحسنة.' } },
  17: { theme: { bn: 'ইসরা ও মিরাজ, পিতামাতার প্রতি সদ্ব্যবহার, নৈতিক মূল্যবোধ ও কুরআনের মহিমা।', en: 'The Night Journey, honoring parents, ethical pillars, and the healing mercy of the Quran.', ar: 'الإسراء بالرسول ﷺ والوصايا الأخلاقية وبر الوالدين وهداية القرآن.' } },
  18: { theme: { bn: 'আসহাবে কাহফ, খিজির ও মূসা (আ.) এবং যুলকারনাইনের ঘটনার মাধ্যমে ঈমান ও প্রজ্ঞার পরীক্ষা।', en: 'Stories guarding faith against trials: the Youth of the Cave, Prophet Musa and Al-Khidr, and Dhul-Qarnayn.', ar: 'العصمة من الفتن من خلال قصص أصحاب الكهف وموسى مع الخضر وذي القرنين.' } },
  19: { theme: { bn: 'আল্লাহর রহমত, যাকারিয়া, মারইয়াম ও ঈসা (আ.)-এর অলৌকিক বিবরণ এবং সৎকর্মশীলদের মর্যাদা।', en: 'Mercy of Allah through the stories of Zakariyya, Maryam, Isa, and Ibrahim (peace be upon them).', ar: 'رحمة الله بعباده الصالحين وقصص زكريا ومريم وعيسى وإبراهيم عليهم السلام.' } },
  20: { theme: { bn: 'কুরআন প্রশান্তির উৎস, এবং হযরত মূসা (আ.)-এর নবুওয়াত ও ধৈর্যের বিস্তারিত বর্ণনা।', en: 'The Quran sent as guidance and mercy rather than hardship, detailing the mission of Prophet Musa.', ar: 'القرآن تذكرة وهداية لا مشقة وقصة كليم الله موسى عليه السلام.' } },
  21: { theme: { bn: 'সকল নবীর একক তাওহীদের মিশন, হিসাব-নিকাশের নিকটবর্তিতা এবং আল্লাহর রহমত।', en: 'The unified message of all Prophets calling to One Allah, and mercy sent to all worlds.', ar: 'وحدة رسالة الأنبياء في التوحيد واقتراب الحساب ورحمة الله بالعالمين.' } },
  22: { theme: { bn: 'হজ ও কুরবানির তাৎপর্য, অন্তরের তাকওয়া এবং আল্লাহর নিদর্শনসমূহের প্রতি সম্মান।', en: 'Sacred rites of Hajj, devotion of the heart behind sacrifice, and standing firm for truth.', ar: 'شعائر الحج وتعظيم حرمات الله وتقوى القلوب.' } },
  23: { theme: { bn: 'সফলকাম মুমিনদের চরিত্র, মানব সৃষ্টির বিস্ময়কর ধাপ এবং পরকালের জবাবদিহিতা।', en: 'Qualities of truly successful believers, stages of human creation, and accountability before Allah.', ar: 'صفات المؤمنين المفلحين وأطوار خلق الإنسان واليقين بالبعث.' } },
  24: { theme: { bn: 'পারিবারিক পবিত্রতা, শালীনতা, সামাজিক শিষ্টাচার এবং "আল্লাহ আসমান-জমিনের নূর"।', en: 'Moral purity, modesty, social dignity, and the radiant parable of Allah’s Light.', ar: 'آداب الأسرة والمجتمع والعفة ونور الله في قلوب المؤمنين.' } },
  25: { theme: { bn: 'সত্য-মিথ্যার পার্থক্যকারী কুরআন এবং "ইবাদুর রহমান" বা রহমানের প্রিয় বান্দাদের গুণাবলি।', en: 'The Quran as Criterion between truth and falsehood, crowned by the traits of Ibadur-Rahman.', ar: 'القرآن فرقاناً بين الحق والباطل وختامها بأخلاق عباد الرحمن.' } },
  26: { theme: { bn: 'সত্য প্রত্যাখ্যানের পরিণতি ও ঈমানদারদের প্রতি আল্লাহর সাহায্য — সাতজন নবীর ইতিবৃত্ত।', en: 'Seven prophetic accounts reassuring believers that sincere faith triumphs with Allah’s help.', ar: 'تسلية النبي ﷺ بقصص سبعة من الأنبياء وعاقبة المكذبين.' } },
  27: { theme: { bn: 'সুলাইমান (আ.)-এর প্রজ্ঞা ও কৃতজ্ঞতা এবং কুরআন আল্লাহর অসীম জ্ঞানের নিদর্শন।', en: 'Wisdom and gratitude of Prophets Dawud and Sulayman, and reflection on Allah’s design.', ar: 'حكمة سليمان عليه السلام وشكره لنعم الله وآيات الله الباهرة.' } },
  28: { theme: { bn: 'হযরত মূসা (আ.)-এর শৈশব থেকে নবুওয়াত, দুর্বলদের প্রতি আল্লাহর সাহায্য ও কারুনের পরিণতি।', en: 'From Musa’s infancy to Prophethood, showing Allah lifts the humble and checks tyranny like Qarun’s.', ar: 'قصة موسى منذ ولادته ونصر المستضعفين وعاقبة طغيان قارون.' } },
  29: { theme: { bn: 'ঈমানের পরীক্ষা ও ধৈর্য, বাতিলের দুর্বল ভিত্তি এবং আল্লাহর পথে সংগ্রামকারীদের হিদায়াত।', en: 'Trials that refine sincere faith, the fragility of false supports, and divine guidance for strivers.', ar: 'سنة الابتلاء لتمحيص الإيمان ووهن الشرك وهداية المجاهدين.' } },
  30: { theme: { bn: 'সময়ের পরিবর্তনে আল্লাহর নিদর্শন, সৃষ্টিজগতের ভারসাম্য এবং হৃদয়ে ভালোবাসা ও রহমত।', en: 'Signs of Allah across history, nature, and human bonds of tranquility, love, and mercy.', ar: 'آيات الله في الأنفس والآفاق ونصر المؤمنين ومودة الأسرة.' } },
  31: { theme: { bn: 'হযরত লুকমান (আ.)-এর প্রজ্ঞাপূর্ণ উপদেশ — তাওহীদ, কৃতজ্ঞতা, সালাত ও বিনয়।', en: 'Wisdom of Luqman guiding his son on gratitude to Allah, honoring parents, prayer, and humility.', ar: 'الحكمة العملية في وصايا لقمان لابنه بالعقيدة والأخلاق القويمة.' } },
  32: { theme: { bn: 'ওহীর সত্যতা, সৃষ্টির সূচনা ও পরকালে মুমিনদের মর্যাদা ও জান্নাতের প্রতিদান।', en: 'Certainty of revelation, humility in nightly prostration, and the honored reward of believers.', ar: 'يقين التنزيل وقيام الليل بالسجود وجزاء المؤمنين عند ربهم.' } },
  33: { theme: { bn: 'খন্দকের যুদ্ধের শিক্ষা, রাসূল (সা.)-এর উত্তম আদর্শ এবং মুমিনদের সামাজিক ও নৈতিক বিধান।', en: 'Lessons of the Battle of the Trench, Prophet Muhammad as the finest example, and community ethics.', ar: 'دروس غزوة الأحزاب والأسوة الحسنة في رسول الله ﷺ وأحكام الأسرة المسلمة.' } },
  34: { theme: { bn: 'দাউদ ও সুলাইমান (আ.)-এর কৃতজ্ঞতা এবং সাবা জাতির অকৃতজ্ঞতার শিক্ষা।', en: 'Gratitude of Dawud and Sulayman contrasted with the decline of Sheba through ingratitude.', ar: 'شكر داود وسليمان عليهما السلام وعبرة سيل العرم لقوم سبأ.' } },
  35: { theme: { bn: 'সৃষ্টিকর্তা আল্লাহর অসীম কুদরত, রহমতের দ্বার উন্মুক্ত থাকা এবং কুরআন অনুসারীদের মর্যাদা।', en: 'Allah as Originator of heavens and earth, angels as messengers, and hope in His vast mercy.', ar: 'قدرة الله الفاطر للخلق وفضل حملة كتاب الله وسعة رحمته.' } },
  36: { theme: { bn: 'তাওহীদ, রিসালাত ও পুনরুত্থানের জোরালো প্রমাণ এবং সত্যের পথে অবিচল বিশ্বাসীর কাহিনী।', en: 'Proofs of Prophethood, resurrection, nature’s signs, and the devoted believer of the town.', ar: 'إثبات الرسالة والبعث بالبراهين الكونية وقصة المؤمن الناصح لقومه.' } },
  37: { theme: { bn: 'ফেরেশতাদের শৃঙ্খলা, ইবরাহীম ও ইসমাঈল (আ.)-এর আত্মত্যাগ এবং আল্লাহর ওহীর বিজয়।', en: 'Devotion of the angels, Ibrahim and Isma’il’s great sacrifice, and triumph of the Prophets.', ar: 'تسبيح الملائكة وقصة الذبح العظيم لإبراهيم وإسماعيل وانتصار الرسل.' } },
  38: { theme: { bn: 'দাউদ, সুলাইমান ও আইয়ুব (আ.)-এর তাওবা ও ধৈর্য এবং মানুষের আত্মিক পরিশুদ্ধি।', en: 'Repentance and patience of Prophets Dawud, Sulayman, and Ayyub under testing and honor.', ar: 'إنابة داود وسليمان وصبر أيوب عليهم السلام على البلاء.' } },
  39: { theme: { bn: 'একমাত্র আল্লাহর জন্য ইখলাসপূর্ণ ইবাদত এবং গুনাহগারের জন্য আল্লাহর ক্ষমার অসীম আশা।', en: 'Pure sincerity in worship (Ikhlas) and the Quran’s great call never to despair of Allah’s mercy.', ar: 'إخلاص الدين لله وحده والنداء العظيم بالرجاء في رحمة الله.' } },
  40: { theme: { bn: 'আল্লাহ গুনাহ ক্ষমাকারী ও তাওবা কবুলকারী, এবং ফেরাউনের দরবারে গোপন মুমিনের সাহসিকতা।', en: 'Allah the Forgiver of sins, and the courageous believer of Pharaoh’s court calling to truth.', ar: 'غفران الله وقبول التوبة وقصة مؤمن آل فرعون المدافع عن الحق.' } },
  41: { theme: { bn: 'স্পষ্ট আরবি কুরআনের দাওয়াত, ধৈর্য ও উত্তম আচরণের মাধ্যমে মন্দকে প্রতিহত করার শিক্ষা।', en: 'Clarity of the Quranic message and repelling ill conduct with what is noble and patient.', ar: 'تفصيل آيات القرآن والدفاع بالتي هي أحسن وتثبيت المستقيمين.' } },
  42: { theme: { bn: 'ওহীর ঐক্য, মুমিনদের পারস্পরিক পরামর্শ (শূরা), ক্ষমাশীলতা ও আল্লাহর ওপর ভরসা।', en: 'Shared Prophetic revelation, mutual consultation (Shura), forgiveness, and unity of faith.', ar: 'وحدة الوحي والشورى بين المؤمنين والعفو والصفح.' } },
  43: { theme: { bn: 'পার্থিব চাকচিক্যের চেয়ে আখিরাতের শ্রেষ্ঠত্ব এবং হযরত ইবরাহীম (আ.)-এর তাওহীদ।', en: 'Enduring value of the Hereafter over fleeting gold and adornment, and true reverence.', ar: 'التمييز بين زخرف الدنيا الفاني ونعيم الآخرة الباقي.' } },
  44: { theme: { bn: 'বরকতময় রাতে (লাইলাতুল কদর) কুরআন অবতরণ এবং অহংকার বর্জনের আহ্বান।', en: 'Descent of the Quran on the Blessed Night and warning against arrogance toward revelation.', ar: 'نزول القرآن في الليلة المباركة والعبرة من مصير فرعون وقومه.' } },
  45: { theme: { bn: 'আসমান-জমিনের নিদর্শন, কুরআনের সঠিক পথনির্দেশ ও কিয়ামতের দিন আমলনামার প্রদর্শন।', en: 'Signs of Allah throughout creation and the certainty of each soul meeting its record.', ar: 'آيات الله في الكون والكتاب وقيام الأمم يوم الحساب.' } },
  46: { theme: { bn: 'সত্যের ওপর দৃঢ়তা, পিতামাতার প্রতি সদাচরণ ও চল্লিশ বছরে পৌঁছানোর পর কৃতজ্ঞতার দুআ।', en: 'Steadfastness on the straight path, honoring parents, and gratitude upon reaching maturity.', ar: 'الاستقامة على الحق والإحسان إلى الوالدين ودعاء الشكر.' } },
  47: { theme: { bn: 'ঈমান ও সৎ আমলের মাধ্যমে পাপ মোচন এবং অন্তর থেকে কুরআন নিয়ে গভীর তাদাব্বুরের আহ্বান।', en: 'Faith coupled with good deeds, inner state transformation, and deep reflection upon the Quran.', ar: 'الإيمان والعمل الصالح والتدبر في آيات القرآن الكريم.' } },
  48: { theme: { bn: 'হুদায়বিয়ার সন্ধিকে "সুস্পষ্ট বিজয়" ঘোষণা এবং রাসূল (সা.) ও সাহাবীদের প্রশংসা।', en: 'Treaty of Hudaybiyyah proclaimed a clear victory, peace sent down into hearts, and the Companions’ virtue.', ar: 'الفتح المبين في صلح الحديبية ونزول السكينة وثناء الله على الصحابة.' } },
  49: { theme: { bn: 'ইসলামী সমাজের শিষ্টাচার — রাসূলের প্রতি সম্মান, গীবত বর্জন ও তাকওয়ার ভিত্তিতে মর্যাদা।', en: 'Social ethics of Islam: verifying news, peacemaking, avoiding mockery/backbiting, and nobility by Taqwa.', ar: 'أدب المجتمع المسلم والتثبت من الأخبار والأخوة وميزان التفاضل بالتقوى.' } },
  50: { theme: { bn: 'পুনরুত্থানের অকাট্য প্রমাণ, মৃত্যু ও কিয়ামতের বাস্তবতা এবং মানুষের প্রতিটি কথার সংরক্ষণ।', en: 'Proofs of resurrection in revival of dead earth, closeness of Allah, and recording of every word.', ar: 'إثبات البعث وإحياء الموتى وعظمة المراقبة الإلهية للإنسان.' } },
  51: { theme: { bn: 'আল্লাহর প্রতিশ্রুতি সত্য, প্রকৃত রিযিকদাতা একমাত্র আল্লাহ এবং মানুষ ও জিন সৃষ্টির উদ্দেশ্য।', en: 'Allah as the sole Sustainer and the true purpose for which jinn and humankind were created: worship.', ar: 'تحقيق الرزق من الله وحده وبيان الغاية من خلق الجن والإنس في عبادته.' } },
  52: { theme: { bn: 'অন্যায়ের পরিণতি ও মুত্তাকীদের জান্নাতের নিরাপত্তা এবং প্রভুর প্রশংসাসহ রাত্রি জাগরণ।', en: 'Certainty of accountability, peace of the righteous in Paradise, and patient trust in Allah.', ar: 'حتمية الحساب ونعيم المتقين في الجنة والتسبيح بالصبر.' } },
  53: { theme: { bn: 'রাসূল (সা.)-এর মিরাজের সত্যতা, আল্লাহর অসীম প্রজ্ঞা ও প্রত্যেক মানুষের নিজ নিজ প্রচেষ্টার ফল।', en: 'Truthfulness of the Messenger’s vision, and the principle that every soul earns what it strives for.', ar: 'صدق الوحي ومعراج النبي ﷺ وأن لكل إنسان ما سعى.' } },
  54: { theme: { bn: '"আমি কুরআনকে উপদেশ গ্রহণের জন্য সহজ করে দিয়েছি" — অতীত জাতির শিক্ষামূলক দৃষ্টান্ত।', en: 'Past nations warned through signs, and the repeated refrain: "We have made the Quran easy for remembrance."', ar: 'العبر من الأمم السابقة وتيسير القرآن للذكر والتدبر.' } },
  55: { theme: { bn: 'মহান আল্লাহর অগণিত নেয়ামত, সৃষ্টিজগতের ভারসাম্য ও জান্নাতের অনুপম শান্তি।', en: 'Allah’s boundless mercy and favors upon creation, inviting heartfelt gratitude.', ar: 'استعراض نعم الله وآلائه في الدنيا والآخرة والدعوة إلى شكرها.' } },
  56: { theme: { bn: 'কিয়ামতের দিনে মানুষের তিন শ্রেণি (মুক্বাররাবীন, আসহাবুল ইয়ামীন) এবং সৃষ্টির নিদর্শন।', en: 'The three groups on the Day of Judgment and signs of Allah in life, sustenance, and death.', ar: 'أحوال الناس الثلاثة يوم القيامة والدلائل على البعث والرزق.' } },
  57: { theme: { bn: 'আসমান-জমিনের তাসবীহ, আল্লাহর পথে ব্যয় ও বিনয়ী হৃদয়ের সাথে কুরআন গ্রহণের আহ্বান।', en: 'Glorification of all creation, spending in charity, and softening hearts for remembrance of Allah.', ar: 'تسبيح الكون والإنفاق في سبيل الله وخشوع القلوب لذكر الله.' } },
  58: { theme: { bn: 'আল্লাহর সর্বশ্রোতা গুণ, ন্যায়বিচার এবং আল্লাহর দল ও সত্যনিষ্ঠ মুমিনদের মর্যাদা।', en: 'Allah hears every plea of the oppressed, ethics of private counsel, and honor of faithful believers.', ar: 'سعة علم الله وسمعه لشكوى المؤمنة وآداب المجالس.' } },
  59: { theme: { bn: 'ভ্রাতৃত্ব ও আত্মত্যাগ, আত্মবিচার ("প্রত্যেক ব্যক্তি দেখুক আগামীকালের জন্য কী পাঠিয়েছে") এবং আসমাউল হুসনা।', en: 'Selflessness of the Ansar, self-reflection for the Hereafter, and Allah’s Most Beautiful Names.', ar: 'الإيثار والمحاسبة للغد وختامها بالأسماء الحسنى.' } },
  60: { theme: { bn: 'ঈমান ও আনুগত্যের ভারসাম্য এবং ভিন্নমতের মানুষদের প্রতি ন্যায়বিচার ও সদাচরণের বিধান।', en: 'Loyalty to faith paired with fairness and kindness toward peaceful people of other backgrounds.', ar: 'الولاء للإيمان مع العدل والبر لمن لم يقاتل المؤمنين.' } },
  61: { theme: { bn: 'কথা ও কাজের মিল রাখা, সত্যের পথে সীসাঢালা প্রাচীরের ন্যায় ঐক্যবদ্ধ হওয়া।', en: 'Aligning words with action and standing united in firm ranks for righteousness.', ar: 'تطابق القول مع العمل والاصطفاف في سبيل الحق.' } },
  62: { theme: { bn: 'নবী (সা.)-এর শিক্ষা ও আত্মশুদ্ধিমূলক দায়িত্ব এবং জুমুআর সালাতের অপরিসীম গুরুত্ব।', en: 'The Messenger’s mission of purifying hearts with wisdom and the sacred call to Friday prayer.', ar: 'مهمة الرسول ﷺ في التزكية والتعليم وفضل صلاة الجمعة.' } },
  63: { theme: { bn: 'মৌখিক ও আন্তরিক ঈমানের পার্থক্য এবং মৃত্যু আসার পূর্বেই দান-সদকার তাগিদ।', en: 'Warning against hypocrisy and the urgent call to spend in goodness before life concludes.', ar: 'التحذير من النفاق والحث على الإنفاق قبل حلول الأجل.' } },
  64: { theme: { bn: 'দুনিয়া ও আখিরাতের প্রকৃত লাভ-ক্ষতি এবং পারিবারিক জীবনে ক্ষমা ও আল্লাহর ওপর ভরসা।', en: 'Realizing true gain vs loss in eternity, forgiving loved ones, and trusting Allah in trials.', ar: 'بيان الغبن الحقيقي يوم القيامة والتغافل عن زلات الأهل والتوكل.' } },
  65: { theme: { bn: 'দাম্পত্য সমস্যার মর্যাদাপূর্ণ সমাধান এবং তাকওয়া ও তাওয়াক্কুলের মাধ্যমে রিযিক ও মুক্তি।', en: 'Dignified regulations for family separation and Allah’s promise of relief through Taqwa.', ar: 'أحكام الطلاق بضوابطها الأخلاقية ووعد الله للمتقين بالفرج والرزق.' } },
  66: { theme: { bn: 'নবীর গৃহে নৈতিক আদর্শ, নিজেদের ও পরিবারকে জাহান্নাম থেকে রক্ষা করা ও খাঁটি তাওবা।', en: 'Guarding one’s household in righteousness, sincere repentance, and models of faithful women.', ar: 'حماية الأهل وتربيتهم والتوبة النصوح وضرب المثل بنساء مؤمنات.' } },
  67: { theme: { bn: 'মহান আল্লাহর সার্বভৌমত্ব, জীবন-মৃত্যুর পরীক্ষা, মহাবিশ্বের নিখুঁত সৃষ্টি এবং কৃতজ্ঞতা।', en: 'Allah’s supreme dominion, the test of life and death, perfection of creation, and gratitude.', ar: 'ملك الله المطلق وابتلاء الحياة والموت وإتقان خلق السماوات.' } },
  68: { theme: { bn: 'কলম ও জ্ঞানের শপথ, রাসূল (সা.)-এর মহান চরিত্রের সাক্ষ্য এবং ধৈর্য ধারণের নির্দেশ।', en: 'Oath by the Pen, divine testimony to the Prophet’s sublime character, and patient perseverance.', ar: 'تكريم القلم وشهادة الله لنبيه بالخلق العظيم والصبر لحكمه.' } },
  69: { theme: { bn: 'কিয়ামতের অমোঘ সত্যতা, সৌভাগ্যবান ও হতভাগাদের পরিণাম এবং কুরআনের ঐশী মর্যাদা।', en: 'The Inevitable Reality of Judgment Day, contrasting outcomes of records, and truth of the Quran.', ar: 'اليقين بيوم القيامة وتفاوت المآلات وتنزيه القرآن الكريم.' } },
  70: { theme: { bn: 'ধৈর্যশীল ও নামাজি মুমিনদের প্রকৃত গুণাবলি — যারা সালাতে অটল, আমানত ও অঙ্গীকার রক্ষা করে।', en: 'Steadfastness of true worshippers who guard their prayers, charity, chastity, and trusts.', ar: 'الصبر الجميل وأوصاف المصلين الخاشعين الحافظين للأمانة والعهد.' } },
  71: { theme: { bn: 'হযরত নূহ (আ.)-এর দীর্ঘ দাওয়াত ও ধৈর্য এবং ইস্তিগফারের মাধ্যমে বরকত ও রিযিক লাভ।', en: 'Prophet Nuh’s centuries of tireless invitation and how seeking forgiveness brings rain and blessing.', ar: 'صبر نوح عليه السلام في الدعوة وفضل الاستغفار في الرزق والبركة.' } },
  72: { theme: { bn: 'জিন জাতির কুরআন শ্রবণ ও মুগ্ধতা এবং ইবাদত ও দুআ কেবল একমাত্র আল্লাহরই প্রাপ্য।', en: 'A group of jinn marveling at the Quran and affirmation that all mosques belong to Allah alone.', ar: 'استماع الجن للقرآن وتأثرهم به وإفراد المساجد والدعاء لله وحده.' } },
  73: { theme: { bn: 'রাতের তাহাজ্জুদে দাঁড়ানো, তারতীলসহ কুরআন তিলাওয়াত ও কঠিন দায়িত্ব পালনের আত্মিক শক্তি।', en: 'Standing in night prayer, measured recitation of the Quran (Tartil), and inner spiritual strength.', ar: 'قيام الليل وترتيل القرآن وتزويد الداعية بالزاد الروحي.' } },
  74: { theme: { bn: 'দাওয়াতের সূচনা, বাহ্যিক ও অভ্যন্তরীণ পবিত্রতা এবং নিজের আমলের প্রতি দায়বদ্ধতা।', en: 'Rise to warn humanity, purify heart and conduct, and remember each soul is pledged for its deeds.', ar: 'انطلاق الدعوة والتطهر المعنوي والحسي ومسؤولية كل نفس عما كسبت.' } },
  75: { theme: { bn: 'কিয়ামত দিবস ও মানুষের বিবেকের (নাফসে লাওয়ামা) শপথ এবং পুনরুত্থানে আল্লাহর কুদরত।', en: 'Oath by the Day of Resurrection and the self-reproaching conscience affirming bodily revival.', ar: 'اليقين بالبعث وشهادة النفس اللوامة وقدرة الله على إعادة الخلق.' } },
  76: { theme: { bn: 'মানব সৃষ্টির সূচনা, নিঃস্বার্থ দানশীলতা ও ধৈর্য এবং জান্নাতের প্রশান্তিময় বর্ণনা।', en: 'Human origin, selfless charity solely for Allah’s countenance, patience, and serenity of Paradise.', ar: 'أصل خلق الإنسان وإخلاص الأبرار في العطاء ونعيم الجنة.' } },
  77: { theme: { bn: 'কিয়ামতের সত্যতা অস্বীকারকারীদের প্রতি সতর্কবার্তা এবং সৃষ্টিকর্তার কুদরতের স্মরণ।', en: 'Solemn reminder of the Day of Decision and Allah’s creative power in earth, mountains, and life.', ar: 'تأكيد يوم الفصل وعرض نعم الله وآياته للمتفكرين.' } },
  78: { theme: { bn: 'মহা সংবাদ (কিয়ামত) সম্পর্কে কৌতূহলের জবাব, প্রকৃতির নিদর্শন এবং ন্যায়বিচারের দিন।', en: 'Addressing curiosity about the Great News with signs in earth, sleep, skies, and the Day of Truth.', ar: 'النبأ العظيم وآيات الله في الكون وجزاء المتقين يوم الحق.' } },
  79: { theme: { bn: 'পুনরুত্থানের সত্যতা, ফেরাউন ও মূসা (আ.)-এর শিক্ষণীয় ঘটনা এবং নাফসকে সংযত করার পুরস্কার।', en: 'Musa before Pharaoh, reminder of the Resurrection, and Paradise for whoever restrains base desires.', ar: 'حتمية البعث وموعظة فرعون وجزاء من خاف مقام ربه ونهى النفس عن الهوى.' } },
  80: { theme: { bn: 'দাওয়াতে সমতা ও আন্তরিকতার শিক্ষা, মানুষের প্রতি আল্লাহর অনুগ্রহ এবং কিয়ামতের ব্যস্ততা।', en: 'Treating every sincere seeker equally, reflection on human sustenance, and the urgency of Judgment.', ar: 'ميزان التكريم في الدعوة وتذكير الإنسان بنعم الله وهول يوم القيامة.' } },
  81: { theme: { bn: 'কিয়ামতের মহাজাগতিক পরিবর্তন এবং পবিত্র কুরআনের মহিমান্বিত ও বিশ্বস্ত উৎস।', en: 'Cosmic signs preceding Judgment Day and affirmation of the Quran as honorable revelation.', ar: 'مشاهد يوم القيامة الكونية وتأكيد صدق الوحي ورفعة القرآن.' } },
  82: { theme: { bn: 'মানুষকে দয়ালু প্রভুর করুণার কথা স্মরণ করিয়ে দেওয়া এবং সম্মানিত ফেরেশতাদের আমল লিপিবদ্ধকরণ।', en: 'Gentle appeal not to be deceived regarding the Generous Lord, with noble angels recording deeds.', ar: 'نداء الإنسان للتفكر في كرم ربه ومراقبة الملائكة الكرام الكاتبين.' } },
  83: { theme: { bn: 'ওজন ও লেনদেনে সততা, পাপীদের হৃদয়ের মরিচা এবং নেককারদের জান্নাতি মর্যাদা।', en: 'Honesty in measure and dealings, warning against spiritual rust, and honoring the righteous.', ar: 'الأمانة في الكيل والميزان والنهي عن التطفيف وجزاء الأبرار.' } },
  84: { theme: { bn: 'মানুষের অবিরাম প্রভুর দিকে যাত্রা ("হে মানুষ, তুমি তোমার প্রভুর দিকে প্রচেষ্টারত")।', en: 'Every human being is laboring toward meeting their Lord, receiving their book in joy or regret.', ar: 'سعي الإنسان الحثيث إلى لقاء ربه وحتمية العرض والحساب.' } },
  85: { theme: { bn: 'আসহাবুল উখদূদের ঈমানী অবিচলতা এবং সংরক্ষিত ফলকে (লাওহে মাহফুয) কুরআনের মর্যাদা।', en: 'Steadfastness of the People of the Trench under persecution and the Quran on the Preserved Tablet.', ar: 'ثبات أصحاب الأخدود على الإيمان وحفظ القرآن في لوح محفوظ.' } },
  86: { theme: { bn: 'অতিথি নক্ষত্রের শপথ, প্রতিটি প্রাণের ওপর তত্ত্বাবধায়ক এবং কুরআনের চূড়ান্ত বাণী।', en: 'Oath by the bright piercing star: every soul has a watcher over it, and the Quran is decisive.', ar: 'إحاطة حفظ الله بكل نفس وصدق القرآن الفاصل بين الحق والباطل.' } },
  87: { theme: { bn: 'সর্বোচ্চ প্রভুর তাসবীহ, সৃষ্টির পরিপূর্ণতা, হৃদয়ের পরিশুদ্ধি ও পরকালের স্থায়িত্ব।', en: 'Glorify the Most High, purify the soul, remember Allah, and prefer the lasting Hereafter.', ar: 'تسبيح الله الأعلى وتزكية النفس وتفضيل الآخرة الباقية.' } },
  88: { theme: { bn: 'আখিরাতের দুটি বিপরীত পরিণতি এবং উট, আকাশ, পাহাড় ও জমিন সৃষ্টির ওপর চিন্তা করার আহ্বান।', en: 'Contrasting destinies of the Hereafter and invitation to reflect on camels, sky, mountains, and earth.', ar: 'مآل الناس يوم القيامة والدعوة للتأمل في مخلوقات الله.' } },
  89: { theme: { bn: 'প্রাচীন শক্তিশালী জাতিসমূহের পরিণতি, মানব হৃদয়ের পরীক্ষা ও "নাফসে মুতমাইন্নাহ"-এর প্রশান্ত আমন্ত্রণ।', en: 'Downfall of tyrannical empires, test of wealth and scarcity, and the serene return of the tranquil soul.', ar: 'عبر الأمم الطاغية وابتلاء الغنى والفقر ودعوة النفس المطمئنة إلى الجنة.' } },
  90: { theme: { bn: 'জীবনের সংগ্রাম, মানুষের দুটি পথ এবং এতিম ও দরিদ্রের পাশে দাঁড়ানোর কঠিন অথচ মহৎ ঘাঁটি।', en: 'Human life’s struggle and the noble ascent: freeing captives and feeding orphans and the needy.', ar: 'مكابدة الحياة واختيار العقبة المنجية في الإحسان إلى اليتيم والمسكين.' } },
  91: { theme: { bn: 'প্রাকৃতিক শপথের মাধ্যমে আত্মশুদ্ধির ঘোষণা — যে নিজের আত্মাকে পরিশুদ্ধ করে সে-ই সফল।', en: 'Grand cosmic oaths framing one timeless truth: he succeeds who purifies the soul.', ar: 'أقسام كونية تؤكد أن الفلاح في تزكية النفس والخيبة في دساها.' } },
  92: { theme: { bn: 'মানুষের কর্মপ্রচেষ্টার বৈচিত্র্য এবং দানশীল ও তাকওয়াবান ব্যক্তির জন্য সহজ সরল পথের ঘোষণা।', en: 'Diversity of human efforts and Allah making ease the path for those who give and fear Him.', ar: 'سعي الناس شتى وتيسير اليسرى لمن أعطى واتقى وصدق بالحسنى.' } },
  93: { theme: { bn: 'কঠিন সময়ে নবী (সা.)-কে আল্লাহর সান্ত্বনা ও ভবিষ্যতের আশ্বাস এবং এতিম ও প্রার্থীর প্রতি দয়া।', en: 'Warm reassurance that the Lord has never forsaken His servant, urging gratitude and care for orphans.', ar: 'تطمين الله لنبيه وتذكيره بنعمه وتوجيهه للرفق باليتيم والسائل.' } },
  94: { theme: { bn: 'হৃদয়ের প্রশস্ততা, বোঝা লাঘব এবং "নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি" — চিরন্তন আশার বাণী।', en: 'Expansion of the chest, relief of burden, and Allah’s double promise that with hardship comes ease.', ar: 'شرح الصدر وحط الوزر والبشارة المتكررة بأن مع العسر يسراً.' } },
  95: { theme: { bn: 'সর্বোত্তম আকৃতিতে মানব সৃষ্টি এবং ঈমান ও সৎকর্মই মানুষের প্রকৃত মর্যাদা নির্ধারক।', en: 'Humanity created in the finest mold, honored through enduring faith and righteous deeds.', ar: 'تكريم الإنسان في أحسن تقويم ورفعة أهل الإيمان والعمل الصالح.' } },
  96: { theme: { bn: 'সর্বপ্রথম ওহী — সৃষ্টিকর্তা প্রভুর নামে "পড়ো" (ইকরা) এবং কলম ও জ্ঞানের মাধ্যমে শিক্ষাদান।', en: 'First revelation commanding "Read in the name of your Lord", honoring the Pen and humble worship.', ar: 'أول ما نزل من القرآن في الدعوة إلى القراءة والعلم والسجود والقرب من الله.' } },
  97: { theme: { bn: 'হাজার মাসের চেয়েও উত্তম লাইলাতুল কদর — যে মহিমান্বিত রাতে পবিত্র কুরআন অবতীর্ণ হয়েছে।', en: 'Celebrating Laylatul Qadr — the Night of Decree when the Quran descended, better than a thousand months.', ar: 'عظمة ليلة القدر ونزول القرآن الكريم والملائكة بالسلام حتى الفجر.' } },
  98: { theme: { bn: 'সুস্পষ্ট প্রমাণ কুরআনের আগমন, ইখলাসপূর্ণ ইবাদত ও সৎকর্মশীলদের চিরন্তন সন্তুষ্টি।', en: 'The Clear Evidence bringing purified scripture and sincere worship of Allah alone.', ar: 'الرسالة الواضحة وإخلاص العبادة وجزاء المؤمنين برضوان الله.' } },
  99: { theme: { bn: 'কিয়ামতের ভূকম্পন এবং অণু পরিমাণ ভালো বা মন্দ কাজও সেদিন প্রদর্শিত হওয়ার নিশ্চয়তা।', en: 'The final earthquake and absolute justice: even an atom’s weight of good or evil will be seen.', ar: 'زلزلة الأرض يوم القيامة وحتمية رؤية مثقال الذرة من خير أو شر.' } },
  100: { theme: { bn: 'দুর্বার অশ্বের শপথের মাধ্যমে মানুষের অকৃতজ্ঞতা ও ধন-সম্পদের আসক্তি সম্পর্কে সতর্কবার্তা।', en: 'Urgent reflection on human ingratitude and attachment to wealth before secrets are laid bare.', ar: 'تنبيه الإنسان على كفرانه للنعم وحبه للخير مع يقظة يوم الحساب.' } },
  101: { theme: { bn: 'কিয়ামতের ভয়াবহ মহাপ্রলয় এবং সৎকর্মের পাল্লা ভারী হওয়ার ওপর সাফল্যের নির্ভরতা।', en: 'The Striking Calamity when deeds are weighed, rewarding those whose good scale weighs heavy.', ar: 'وصف القارعة وميزان الأعمال يوم القيامة ونجاة من ثقلت موازينه.' } },
  102: { theme: { bn: 'প্রাচুর্যের প্রতিযোগিতায় গাফেল হওয়ার নিন্দা এবং আল্লাহর প্রতিটি নেয়ামত সম্পর্কে জিজ্ঞাসাবাদ।', en: 'Cautioning against being distracted by rivalry for worldly increase until reaching the graves.', ar: 'التحذير من التلهي بالتكاثر الدنيوي والتذكير بالسؤال عن النعيم.' } },
  103: { theme: { bn: 'সময়ের শপথ — ঈমান, সৎকর্ম এবং পরস্পরকে সত্য ও ধৈর্যের উপদেশ ছাড়া সকল মানুষ ক্ষতিগ্রস্ত।', en: 'By Time: humanity is in loss except those with faith, righteous action, truth, and patience.', ar: 'أقصر دستور للنجاة في الإيمان والعمل الصالح والتواصي بالحق والصبر.' } },
  104: { theme: { bn: 'পরনিন্দা, দোষারোপ এবং সম্পদ জমানোকেই অমরত্ব ভাবার নিন্দা ও তার পরিণতি।', en: 'Condemning slander, backbiting, and the illusion that hoarded wealth grants immortality.', ar: 'التنفير من الغيبة والهمز واللمز والاغترار بجمع المال.' } },
  105: { theme: { bn: 'পবিত্র কা’বা শরীফের ওপর আসহাবে ফীলের আক্রমণ থেকে মহান আল্লাহর অলৌকিক রক্ষা।', en: 'Allah’s miraculous protection of the Sacred Ka’bah against the Army of the Elephant.', ar: 'حماية الله لبيته الحرام ورد كيد أصحاب الفيل.' } },
  106: { theme: { bn: 'কুরাইশদের নিরাপত্তা ও বাণিজ্যিক স্বচ্ছলতার স্মরণ এবং পবিত্র ঘরের প্রভুর ইবাদতের আহ্বান।', en: 'Reminding Quraysh of security and provision, calling them to worship the Lord of the Sacred House.', ar: 'تذكير قريش بنعمة الأمن والرزق ودعوتهم لعبادة رب البيت.' } },
  107: { theme: { bn: 'দ্বীন অস্বীকারের লক্ষণ, এতিম-মিসকীনকে অবহেলা, উদাসীন সালাত ও লোকদেখানো কাজের নিন্দা।', en: 'Connecting true faith to compassion for orphans and needy, heedful prayer, and small kindnesses.', ar: 'ربط الإيمان برعاية اليتيم والمسكين والخشوع في الصلاة وبذل المعروف.' } },
  108: { theme: { bn: 'নবী (সা.)-কে প্রদত্ত অশেষ কল্যাণ (হাউজে কাউসার), প্রভুর উদ্দেশ্যে সালাত ও কুরবানির নির্দেশ।', en: 'Bestowal of Al-Kawthar upon the Prophet (SAW), paired with prayer and sacrifice solely for Allah.', ar: 'بشارة النبي ﷺ بالكوثر والأمر بإخلاص الصلاة والنحر لله.' } },
  109: { theme: { bn: 'শিরক থেকে চূড়ান্ত সম্পর্কচ্ছেদ এবং তাওহীদ ও বিশ্বাসের স্বাধীনতার স্পষ্ট ঘোষণা।', en: 'Uncompromising declaration of pure monotheism and freedom from polytheism.', ar: 'إعلان البراءة من الشرك وثبات المؤمن على دينه.' } },
  110: { theme: { bn: 'আল্লাহর সাহায্য ও বিজয় লাভ, মানুষের দলে দলে ইসলাম গ্রহণ এবং তাসবীহ ও ক্ষমা প্রার্থনার নির্দেশ।', en: 'Triumph of truth, crowds entering faith, and glorifying Allah while seeking His forgiveness.', ar: 'نصر الله والفتح ودخول الناس في الدين والأمر بالتسبيح والاستغفار.' } },
  111: { theme: { bn: 'সত্যের বিরুদ্ধাচরণ ও অহংকারের অনিবার্য পরিণতি — ধন-সম্পদ বা ক্ষমতা কিছুই বাঁচাতে পারবে না।', en: 'Inevitable failure of arrogant hostility against the Prophet’s message regardless of wealth or status.', ar: 'مآل الكبر ومعاداة الحق وأن المال والجاه لا يغنيان من الله شيئاً.' } },
  112: { theme: { bn: 'তাওহীদের বিশুদ্ধতম পরিচয় — আল্লাহ এক ও অদ্বিতীয়, অমুখাপেক্ষী, তাঁর কোনো সমকক্ষ নেই।', en: 'The purest declaration of Islamic monotheism: Allah is One, Eternal Refuge, with none comparable.', ar: 'أصفى بيان للتوحيد وتنزيه الله الأحد الصمد عن المثيل والولد.' } },
  113: { theme: { bn: 'ভোরের আলোর প্রভুর নিকট রাতের অন্ধকার, হিংসুক ও সকল অনিষ্ট থেকে আশ্রয় প্রার্থনা।', en: 'Seeking refuge in the Lord of Daybreak from hidden harm, darkness, and envy.', ar: 'الاستعاذة برب الفلق من شرور الليل والسحر والحاسدين.' } },
  114: { theme: { bn: 'মানবজাতির প্রভু, অধিপতি ও উপাস্য আল্লাহর নিকট শয়তানের কুমন্ত্রণা থেকে আশ্রয় প্রার্থনা।', en: 'Seeking refuge in the Lord, Sovereign, and God of mankind from unseen evil whispers.', ar: 'الاستعاذة برب الناس ومالكهم وإلههم من شر الوسواس الخناس.' } },
};

/**
 * Common spelling and transliteration search variants for popular Surahs and Reciters.
 */
export const SURAH_PHONETIC_VARIANTS: Partial<Record<number, { bn?: string[]; en?: string[]; ar?: string[] }>> = {
  1: { bn: ['সূরা ফাতিহা', 'সুরা ফাতেহা', 'আল ফাতিহা'], en: ['Surah Fatiha', 'Surah Al Fatiha', 'Sura Fatiha'], ar: ['سورة الفاتحة', 'الفاتحة'] },
  2: { bn: ['সূরা বাকারা', 'সুরা বাকারা'], en: ['Surah Baqara', 'Surah Al Baqara', 'Baqarah'], ar: ['سورة البقرة'] },
  3: { bn: ['সূরা আলে ইমরান', 'সূরা আল ইমরান'], en: ['Surah Al Imran', 'Surah Aali Imran'], ar: ['سورة آل عمران'] },
  12: { bn: ['সূরা ইউসুফ', 'সুরা ইউসুফ'], en: ['Surah Yousuf', 'Surah Joseph'], ar: ['سورة يوسف'] },
  18: { bn: ['সূরা কাহাফ', 'সুরা কাহফ', 'সূরা আল কাহাফ'], en: ['Surah Kahf', 'Surah Kahaf', 'Surah Al Kahf', 'Sura Kahf'], ar: ['سورة الكهف', 'الكهف'] },
  19: { bn: ['সূরা মারইয়াম', 'সূরা মরিয়ম'], en: ['Surah Maryam', 'Surah Mariam'], ar: ['سورة مريم'] },
  20: { bn: ['সূরা ত্বহা', 'সূরা ত্ব-হা', 'সূরা তোহা'], en: ['Surah Taha', 'Surah Ta Ha'], ar: ['سورة طه'] },
  32: { bn: ['সূরা সাজদা', 'সূরা সাজদাহ'], en: ['Surah Sajda', 'Surah As Sajdah'], ar: ['سورة السجدة'] },
  36: { bn: ['সূরা ইয়াসিন', 'সুরা ইয়াসীন', 'সূরা ইয়াসীন'], en: ['Surah Yasin', 'Surah Yaseen', 'Surah Ya Sin', 'Yaseen'], ar: ['سورة يس', 'يس'] },
  48: { bn: ['সূরা ফাতহ', 'সূরা ফাতাহ'], en: ['Surah Fath', 'Surah Al Fath'], ar: ['سورة الفتح'] },
  55: { bn: ['সূরা রহমান', 'সূরা আর রহমান', 'সুরা রহমান'], en: ['Surah Rahman', 'Surah Ar Rahman', 'Sura Rahman'], ar: ['سورة الرحمن', 'الرحمن'] },
  56: { bn: ['সূরা ওয়াকিয়া', 'সূরা ওয়াকিয়াহ', 'সূরা আল ওয়াকিয়া'], en: ['Surah Waqiah', 'Surah Waqia', 'Surah Al Waqiah', 'Waqia'], ar: ['سورة الواقعة', 'الواقعة'] },
  67: { bn: ['সূরা মুলক', 'সুরা মুলক', 'সূরা আল মুলক', 'তাবারাকাল্লাযী'], en: ['Surah Mulk', 'Surah Al Mulk', 'Sura Mulk', 'Tabarak'], ar: ['سورة الملك', 'تبارك الذي بيده الملك'] },
  73: { bn: ['সূরা মুযযাম্মিল', 'সূরা মুজ্জাম্মিল'], en: ['Surah Muzzammil', 'Surah Muzammil'], ar: ['سورة المزمل'] },
  78: { bn: ['সূরা নাবা', 'সুরা নাবা'], en: ['Surah Naba', 'Surah An Naba', 'Amma Yatasaalun'], ar: ['سورة النبأ'] },
  87: { bn: ['সূরা আ\'লা', 'সূরা আলা'], en: ['Surah Ala', 'Surah Al Ala'], ar: ['سورة الأعلى'] },
  89: { bn: ['সূরা ফজর', 'সুরা ফজর'], en: ['Surah Fajr', 'Surah Al Fajr'], ar: ['سورة الفجر'] },
  93: { bn: ['সূরা দুহা', 'সুরা দোহা', 'ওয়াদ্দুহা'], en: ['Surah Duha', 'Surah Ad Duha', 'Surah Dhuha'], ar: ['سورة الضحى'] },
  94: { bn: ['সূরা ইনশিরাহ', 'সূরা আশ শারহ', 'আলাম নাশরাহ'], en: ['Surah Sharh', 'Surah Inshirah', 'Alam Nashrah'], ar: ['سورة الشرح', 'ألم نشرح'] },
  97: { bn: ['সূরা কদর', 'সূরা ক্বদর'], en: ['Surah Qadr', 'Surah Al Qadr', 'Laylatul Qadr'], ar: ['سورة القدر'] },
  108: { bn: ['সূরা কাউসার', 'সূরা কাওসার'], en: ['Surah Kawthar', 'Surah Kauthar', 'Surah Kausar'], ar: ['سورة الكوثر'] },
  109: { bn: ['সূরা কাফিরুন'], en: ['Surah Kafirun', 'Surah Kafiroon'], ar: ['سورة الكافرون'] },
  112: { bn: ['সূরা ইখলাস', 'সুরা এখলাস', 'কুল হুয়াল্লাহ'], en: ['Surah Ikhlas', 'Surah Al Ikhlas', 'Surah Ikhlaas'], ar: ['سورة الإخلاص', 'قل هو الله أحد'] },
  113: { bn: ['সূরা ফালাক', 'সূরা ফালাক্ব'], en: ['Surah Falaq', 'Surah Al Falaq'], ar: ['سورة الفلق'] },
  114: { bn: ['সূরা নাস', 'সুরা নাস'], en: ['Surah Nas', 'Surah An Nas', 'Surah Naas'], ar: ['سورة الناس'] },
};

export const RECITER_PHONETIC_VARIANTS: Record<string, string[]> = {
  'Alafasy': ['Mishary Alafasy', 'Mishari Al Afasy', 'Sheikh Alafasy', 'মিশারী আল আফাসী', 'العفاسي'],
  'Sudais': ['Abdul Rahman Al Sudais', 'Sheikh Sudais', 'আব্দুর রহমান সুদাইস', 'السديس'],
  'Husary': ['Mahmoud Khalil Al Husary', 'Sheikh Husary', 'হুসারি', 'الحصري'],
  'Minshawi': ['Muhammad Siddiq Al Minshawi', 'Minshawi', 'মিনশাবী', 'المنشاوي'],
  'Muaiqly': ['Maher Al Muaiqly', 'Sheikh Maher', 'মাহের আল মুয়াইকলি', 'المعيقلي'],
  'Dussary': ['Yasser Al Dosari', 'Yasser Ad Dussary', 'ইয়াসির আল দোসারি', 'الدوسري'],
  'Qatami': ['Nasser Al Qatami', 'নাসের আল কাতামি', 'القطامي'],
  'Nufais': ['Ahmad Al Nufais', 'আহমদ আল নুফাইস', 'أحمد النفيس'],
  'Dukhin': ['Haitham Al Dukhin', 'হাইছাম আল দুখাইন', 'هيثم الدخين'],
  'Ghamdi': ['Saad Al Ghamdi', 'সাদ আল গামদি', 'الغامدي'],
  'Basit': ['Abdul Basit', 'Qari Abdul Basit', 'আব্দুল বাসিত', 'عبد الباسط'],
  'Shuraym': ['Saud Al Shuraim', 'সউদ আল শুরাইম', 'الشريم'],
  'Juhani': ['Abdullah Al Juhani', 'আল জুহানী', 'الجهني'],
  'Ajamy': ['Ahmed Al Ajmi', 'আহমদ আল আজমি', 'العجمي'],
};

/**
 * Deterministically computes deduplicated phonetic & spelling variants for Surah + Reciter.
 */
export function getPhoneticSearchVariants(
  surahNumber: number,
  reciterName?: string,
  lang: SeoLanguage = 'bn'
): string[] {
  const variants: string[] = [];
  const meta = getSurahByNumber(surahNumber);
  const surahEntry = SURAH_PHONETIC_VARIANTS[surahNumber];

  if (surahEntry) {
    if (surahEntry[lang]) variants.push(...surahEntry[lang]!);
    if (lang === 'bn' && surahEntry.en) variants.push(...surahEntry.en.slice(0, 2));
    if (lang === 'ar' && surahEntry.en) variants.push(...surahEntry.en.slice(0, 1));
  }

  // Generic hyphen/apostrophe-free English variant for all 114 Surahs
  if (meta?.nameTransliterated) {
    const simplified = meta.nameTransliterated.replace(/['’-]/g, ' ').replace(/\s+/g, ' ').trim();
    const compact = simplified.replace(/^Al\s+/i, '').replace(/^As\s+/i, '').replace(/^Ar\s+/i, '').replace(/^An\s+/i, '').replace(/^At\s+/i, '').replace(/^Az\s+/i, '').replace(/^Adh\s+/i, '').replace(/^Ash\s+/i, '');
    if (simplified !== meta.nameTransliterated) {
      variants.push(`Surah ${simplified}`);
    }
    if (compact && compact !== meta.nameTransliterated) {
      variants.push(`Surah ${compact}`);
    }
  }

  if (reciterName) {
    const cleanReciter = reciterName.trim();
    const reciterSimplified = cleanReciter.replace(/['’-]/g, ' ').replace(/\s+/g, ' ').trim();
    if (reciterSimplified !== cleanReciter) {
      variants.push(reciterSimplified);
    }
    const lower = cleanReciter.toLowerCase();
    for (const [key, list] of Object.entries(RECITER_PHONETIC_VARIANTS)) {
      if (lower.includes(key.toLowerCase())) {
        variants.push(...list);
      }
    }
  }

  const seen = new Set<string>();
  return variants.filter((item) => {
    const normalized = item.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}
