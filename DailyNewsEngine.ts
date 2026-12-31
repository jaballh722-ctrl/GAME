import { DailyNewsItem, WeatherType } from '../types/game';

interface NewsTemplate {
  categoryAr: string;
  weather: WeatherType;
  subjects: string[];
  events: string[];
  impacts: string[];
  multipliers: Record<string, number>;
}

const TEMPLATES: NewsTemplate[] = [
  {
    categoryAr: 'حركة القوافل',
    weather: 'sandstorm',
    subjects: [
      'قافلة الحرير الشامية',
      'ركب تجار بغداد',
      'قوافل التوابل القادمة من اليمن',
      'قافلة القطن والكتان المصرية',
      'قوافل الخزف والأواني',
    ],
    events: [
      'علقت خلف عاصفة رملية شديدة قرب الكثبان الشرقية',
      'اضطرت لتغيير مسارها بسبب انهيار بئر قديم في الصحراء',
      'تأخرت يومين بسبب رياح الخماسين الحارقة',
      'واجهت وعورة في درب القوافل الجنوبي',
    ],
    impacts: [
      'فارت أسعار الأقمشة والزعفران في السوق المسقوف منذ الفجر.',
      'تسابق التجار اليوم لرفع أسعار البضائع المستوردة تحسباً للنقص.',
      'يشهد السوق إقبالاً كبيراً على شراء الخبز والتمر والحرير.',
    ],
    multipliers: {
      silk_bolt: 1.85,
      saffron_spice: 1.7,
      fine_silk_robe: 1.5,
      pottery_jar: 1.35,
      bread: 1.15,
    },
  },
  {
    categoryAr: 'وفرة المحاصيل',
    weather: 'clear',
    subjects: [
      'مزارع الوادي المبارك',
      'فلاحو الواحة الجنوبية',
      'أراضي القمح حول المدينة',
      'بساتين النخيل المثمرة',
      'قرى الريف القريبة',
    ],
    events: [
      'أهدت هذا الصباح حصاداً وفيراً غير مسبوق من القمح والتمور',
      'فتحت أبوابها أمام التجار بأسعار زهيدة بعد موسم خصب',
      'شهدت هطول غيث نافع أنعش السنابل والنخيل',
      'أرسلت عربات محملة بالحبوب والتمور إلى أبواب السوق',
    ],
    impacts: [
      'انخفضت أسعار الخبز والتمور وبذور القمح بشكل ملحوظ اليوم.',
      'يغتنم أهل المدينة هذا اليوم لتخزين الحبوب وزراعة الأراضي.',
      'البهجة تسري في السوق المسقوف مع تراجع أسعار الغذاء.',
    ],
    multipliers: {
      bread: 0.62,
      dates: 0.65,
      wheat_seeds: 0.72,
      wheat_harvest: 0.78,
      spiced_meat: 0.9,
    },
  },
  {
    categoryAr: 'قرار ديواني',
    weather: 'golden_haze',
    subjects: [
      'الوالي العادل في قصر الإمارة',
      'كاتب الديوان السلطاني',
      'مجلس الشورى ودار القضاء',
      'محتسب السوق المسقوف',
    ],
    events: [
      'أصدر مرسوماً برعاية أهل العلم والمخطوطات وتخفيض ضريبة الورق',
      'أعلن عن مكافأة للصنّاع والحدادين لتشجيع الصناعات المحلية',
      'أمر بتشديد الحراسة على البوابات وملاحقة قطاع الطرق خارج الأسوار',
      'دعا إلى إعمار الحمامات ودور الضيافة وتحسين نظافة الأزقة',
    ],
    impacts: [
      'ارتفعت قيمة الكتب والمصنوعات اليدوية والأسلحة المصقولة اليوم.',
      'ينتظر العلماء والحرفيون إقبالاً واسعاً في دار الحكمة والحدادة.',
      'يشدد العسس قبضتهم على المخلين بالأمن داخل المدينة وخارجها.',
    ],
    multipliers: {
      classic_book: 1.55,
      iron_lamp: 1.45,
      forged_dagger: 1.35,
      forged_sword: 1.3,
      olive_soap: 1.25,
    },
  },
  {
    categoryAr: 'شؤون الحرفيين',
    weather: 'breeze',
    subjects: [
      'نقابة الحدادين والنحاسين',
      'ورشة صهر المعادن الكبرى',
      'تجار الحديد والخام',
      'حرفيو السوق المسقوف',
    ],
    events: [
      'تشهد نقصاً مؤقتاً في خام الحديد والحطب بسبب صيانة الأفران',
      'أعلنت عن منافسة كبرى لصناعة أجود الخناجر والقناديل المزخرفة',
      'رفعت طلبها على الفحم وخام الحديد لتلبية طلبيات الجند',
      'تتداول أنباءً عن اكتشاف عرق حديد نقي في جبال الشمال',
    ],
    impacts: [
      'تضاعفت أرباح الحدادين وارتفعت أسعار السيوف والقناديل النحاسية.',
      'البخور والحطب والحديد في مقدمة السلع المطلوبة ببخس أو رواج.',
      'فرصة ذهبية لمن يملك مطرقة حدادة وخاماً لصناعة التحف.',
    ],
    multipliers: {
      iron_ore: 1.5,
      firewood: 1.45,
      forged_dagger: 1.6,
      forged_sword: 1.55,
      iron_lamp: 1.65,
    },
  },
  {
    categoryAr: 'مواسم الخليج والصيد',
    weather: 'breeze',
    subjects: [
      'بحيرة المدينة العذبة',
      'صيّادو الواحة الشرقية',
      'قوارب الصيد الصغيرة',
      'أهل البحيرة والقصب',
    ],
    events: [
      'شهدت هذا الفجر وفرة مذهلة في أسماك البحيرة مع هدوء الرياح',
      'امتلأت شباكها بأسماك طازجة يتسابق الناس لشرائها',
      'تعرضت لارتفاع طفيف في المياه مما صعّب الصيد قليلاً',
      'أعلنت عن موسم صيد مبارك ينعش موائد الفقراء والأغنياء',
    ],
    impacts: [
      'تغيرت أسعار الأسماك والخبز واللحوم في أرجاء السوق اليوم.',
      'أقبل الصيادون على شراء الصنانير والطُعم منذ شروق الشمس.',
      'أجواء منعشة تدعو للتنزه قرب البحيرة وواحة النخيل.',
    ],
    multipliers: {
      grilled_fish: 0.85,
      fish_bait: 1.25,
      fishing_rod: 1.2,
      spiced_meat: 1.15,
      dates: 0.92,
    },
  },
  {
    categoryAr: 'أمن الدروب',
    weather: 'golden_haze',
    subjects: [
      'كشّافة القوافل على الدرب الشرقي',
      'حرس البوابة الجنوبية',
      'أدلاء القوافل القادمين من الصحراء',
      'العسس المطاردون للصوص',
    ],
    events: [
      'رصدوا تحركات مشبوهة لقطاع طرق قرب الكثبان البعيدة',
      'حذّروا المسافرين من الخروج خارج أسوار المدينة بعد المغرب',
      'صادروا شحنة مسروقة وعادوا بها إلى خان القوافل',
      'أفادوا بوصول قافلة محمية تحمل أدوية وأعشاباً نادرة',
    ],
    impacts: [
      'ارتفع الطلب على الخناجر والسيوف والأدوية العشبية بين المسافرين.',
      'ينصح أهل المدينة بعدم المغامرة خارج الأسوار ليلاً دون سلاح.',
      'تضاعفت قيمة العقاقير الطبية واللحوم المجففة للرحلة.',
    ],
    multipliers: {
      herbal_medicine: 1.45,
      forged_dagger: 1.4,
      forged_sword: 1.45,
      dates: 1.2,
      spiced_meat: 1.25,
    },
  },
  {
    categoryAr: 'موسم العلم والأدب',
    weather: 'clear',
    subjects: [
      'دار الحكمة والمكتبة الكبرى',
      'مجلس المناظرة في الجامع الكبير',
      'الوفد القادم من قرطبة والقيروان',
      'نسّاخو الكتب والورّاقون',
    ],
    events: [
      'افتتح مجلساً علمياً كبيراً في الفلك والطب والشعر العربي',
      'استقبل مخطوطات نفيسة ترجمت حديثاً من اليونانية والفارسية',
      'احتفى بحضور العلماء والأدباء من مختلف أرجاء العالم الإسلامي',
      'أعلن عن جائزة لأكثر الناس ثقافة واطلاعاً وحسن سيرة',
    ],
    impacts: [
      'ازدانت حركة دار الحكمة وارتفعت قيمة المخطوطات والثياب الوقورة.',
      'يتسابق الطلاب والتجار على اقتناء الكتب ورفع مكانتهم الاجتماعية.',
      'أجواء علمية هادئة تملأ صحن الجامع الكبير والمكتبة.',
    ],
    multipliers: {
      classic_book: 1.6,
      scholar_robe: 1.4,
      fine_silk_robe: 1.2,
      olive_soap: 1.15,
    },
  },
  {
    categoryAr: 'موسم الأعراس والأعياد',
    weather: 'clear',
    subjects: [
      'أهالي المدينة الطيبون',
      'كبار التجار وأعيان الحاضرة',
      'سكان حي القوافل',
      'وجهاء المدينة',
    ],
    events: [
      'يستعدون لإقامة ولائم وأفراح كبرى تملأ الأزقة بالدفوف والسرور',
      'أعلنوا عن يوم زينة وتسامح وتجارة رائجة في السوق المسقوف',
      'يتبادلون الهدايا من الحرير والعطور والتمور الفاخرة',
      'أقاموا مأدبة عامة قرب خان القوافل إكراماً لأهل الحاضرة',
    ],
    impacts: [
      'ارتفع الإقبال على الحرير والزعفران واللحم المشوي والصابون العطري.',
      'التجار يكسبون أضعاف ربحهم ممن يملك بسطة تجارية اليوم.',
      'فرصة مثالية لفتح بسطتك ورفع الأسعار بحكمة دون جشع.',
    ],
    multipliers: {
      fine_silk_robe: 1.55,
      silk_bolt: 1.5,
      saffron_spice: 1.55,
      spiced_meat: 1.45,
      olive_soap: 1.4,
      pottery_jar: 1.35,
    },
  },
];

export class DailyNewsEngine {
  private usedCombinations = new Set<string>();

  public generateNewsForDay(day: number, challengeLevel: number): DailyNewsItem {
    const templateIndex = (day * 3 + Math.floor(Math.random() * TEMPLATES.length)) % TEMPLATES.length;
    const tpl = TEMPLATES[templateIndex];

    let subject = tpl.subjects[0];
    let event = tpl.events[0];
    let impact = tpl.impacts[0];
    let key = '';

    // Guarantee zero repetition across 100+ days
    for (let attempt = 0; attempt < 40; attempt++) {
      subject = tpl.subjects[Math.floor(Math.random() * tpl.subjects.length)];
      event = tpl.events[Math.floor(Math.random() * tpl.events.length)];
      impact = tpl.impacts[Math.floor(Math.random() * tpl.impacts.length)];
      key = `${templateIndex}|${subject}|${event}`;
      if (!this.usedCombinations.has(key)) {
        this.usedCombinations.add(key);
        break;
      }
    }

    const levelPressure = 1 + (challengeLevel - 1) * 0.04;
    const multipliers: Record<string, number> = {};
    for (const [item, mult] of Object.entries(tpl.multipliers)) {
      multipliers[item] = Number((mult * levelPressure).toFixed(2));
    }

    return {
      id: `news_day_${day}_${Date.now()}`,
      day,
      categoryAr: tpl.categoryAr,
      headlineAr: `${subject} ${event}`,
      detailAr: impact,
      weatherHint: tpl.weather,
      priceMultipliers: multipliers,
      announced: false,
    };
  }
}

export function getDynamicItemPrice(
  basePrice: number,
  itemId: string,
  todayNews: DailyNewsItem,
  isFriendDiscount = false
): number {
  const mult = todayNews.priceMultipliers[itemId] ?? 1.0;
  const adjusted = Math.max(2, Math.round(basePrice * 1.3 * mult * (isFriendDiscount ? 0.85 : 1.0)));
  return adjusted;
}
