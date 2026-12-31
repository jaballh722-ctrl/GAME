import { LandmarkZone, NPCData, PersonalityTrait } from '../types/game';

export interface PlaceAction {
  label: string;
  cost: number;
  minutes: number;
  health?: number;
  energy?: number;
  hunger?: number;
  hygiene?: number;
  rep?: number;
}

const place = (id: string, nameAr: string, subtitleAr: string, x: number, z: number, icon: string, color: string): LandmarkZone => ({
  id, nameAr, subtitleAr, x, z, radius: 10, icon, color, category: 'place',
});

export const EXTRA_ZONES: LandmarkZone[] = [
  place('bakery', 'المخبز الكبير', 'خبز ساخن وشغل للمبتدئين', 84, -40, '🥖', '#d99830'),
  place('bimaristan', 'البيمارستان', 'علاج المرضى والجرحى', -84, -40, '⚕️', '#3fb0a0'),
  place('kuttab', 'الكُتّاب', 'تعليم القرآن والحساب', -84, 40, '✒️', '#4a7fc0'),
  place('majlis', 'مجلس الأدباء', 'شعر وأخبار وسمر', 84, 40, '🫖', '#b0603a'),
  place('matam', 'مطعم القوافل', 'طعام المسافرين', 40, 84, '🍲', '#c85a2d'),
  place('sarraf', 'دكان الصرّاف', 'السلف والديون', -40, 84, '💰', '#e6a832'),
  place('station', 'محطة القوافل', 'جهّز قافلتك', 40, -84, '🐪', '#b58442'),
  place('arena', 'ميدان السباق', 'سباقات الخيل', -48, -84, '🏇', '#9c5a2a'),
  place('garden', 'بستان الوالي', 'متنزه عام للأهالي', 0, 88, '🌳', '#2d8a4e'),
  { ...place('souk_west', 'سوق الغرب', 'سوق ثانٍ للبيع والشراء', -86, 0, '🛍️', '#e0aa3e'), category: 'souk' },
];

export const PLACE_ACTIONS: Record<string, PlaceAction[]> = {
  bakery: [{ label: 'رغيف ساخن', cost: 7, minutes: 15, hunger: 25 }],
  bimaristan: [{ label: 'علاج الطبيب', cost: 25, minutes: 90, health: 50 }],
  kuttab: [{ label: 'حضور درس', cost: 5, minutes: 120, energy: -12, rep: 4 }],
  majlis: [{ label: 'شراب وسمر', cost: 4, minutes: 60, energy: 14, rep: 1 }],
  matam: [{ label: 'وجبة كاملة', cost: 18, minutes: 45, hunger: 60, energy: 8 }],
  sarraf: [],
  station: [],
  arena: [{ label: 'تمرين الفروسية', cost: 8, minutes: 90, energy: -20, rep: 2 }],
  garden: [{ label: 'استراحة تحت الشجر', cost: 0, minutes: 120, energy: 12 }],
};

const MEN = ['سعيد', 'خالد', 'يحيى', 'عمران', 'هشام', 'نعمان', 'مالك', 'أنس', 'بشر', 'وهب', 'حمزة', 'إياس', 'ليث', 'قتيبة', 'مسلم', 'ثابت', 'عدي', 'فراس', 'نصر', 'رافع', 'صهيب', 'معاذ', 'جرير', 'سهل', 'عاصم', 'حازم', 'داود', 'يزيد', 'أوس', 'شداد', 'كعب', 'لقمان'];
const WOMEN = ['خديجة', 'سلمى', 'أروى', 'هاجر', 'رقية', 'صفية', 'لبابة', 'عزة', 'أسماء', 'ميمونة', 'جمانة', 'وردة', 'حبابة', 'سكينة', 'نائلة', 'رملة'];
const FATHERS = ['بن حسان', 'بن عمار', 'بن نوفل', 'بن الربيع', 'بن سلام', 'بن كثير', 'بن زياد', 'بن منصور'];
const TRAITS: [PersonalityTrait, string][] = [
  ['honest', 'صريح أمين'], ['greedy', 'طمّاع يحب المال'], ['shy', 'خجول قليل الكلام'], ['short_tempered', 'عصبي حاد'],
  ['wise', 'حكيم هادئ'], ['pious', 'ورع متدين'], ['jovial', 'مرح يحب المزاح'],
];
const TITLES = ['تاجر أقمشة', 'سقّاء', 'نجّار', 'فخّاري', 'ورّاق', 'طالب علم', 'حمّال', 'عطّار', 'صائغ', 'دبّاغ', 'راعي إبل', 'بنّاء'];
const PLACES = ['souk', 'mosque', 'library', 'hammam', 'khan', 'grove', 'pond', 'forge', ...EXTRA_ZONES.map((z) => z.id)];
const COLORS = ['#8f2534', '#1b6478', '#1f7a4c', '#9e5a22', '#4b3a6e', '#d9c5a0', '#5c4128', '#27496d', '#a8792a', '#6d2f4f'];
const SKINS = ['#e0b792', '#cfa27c', '#bf855b', '#a86e46', '#8f5937', '#d4a27a'];

export function createExtraNPCs(): NPCData[] {
  const pick = <T,>(list: T[], i: number) => list[i % list.length];
  let men = 0;
  let women = 0;
  const people: NPCData[] = Array.from({ length: 56 }, (_, i) => {
    const female = i % 3 === 1;
    const first = female ? WOMEN[women++ % WOMEN.length] : MEN[men++ % MEN.length];
    const [personality, personalityAr] = pick(TRAITS, i * 3 + 1);
    const work = pick(PLACES, i * 5 + 2);
    const zone = EXTRA_ZONES[i % EXTRA_ZONES.length];
    const x = zone.x + ((i * 7) % 11) - 5;
    const z = zone.z + ((i * 3) % 9) - 4;
    const title = female ? pick(['نسّاجة', 'خبّازة', 'طبيبة أعشاب', 'معلمة', 'بائعة عطور'], i) : pick(TITLES, i);
    return {
      id: `npc_x${i}`,
      nameAr: `${first} ${female ? pick(FATHERS, i).replace('بن', 'بنت') : pick(FATHERS, i)}`,
      titleAr: title,
      age: 18 + ((i * 13) % 47),
      role: 'citizen',
      personality,
      personalityAr,
      homeNameAr: pick(['الحي الشرقي', 'الحي الغربي', 'حي البستان', 'حي القوافل'], i),
      workZoneId: work,
      appearance: {
        heightScale: 0.9 + ((i * 7) % 24) / 100,
        buildScale: 0.86 + ((i * 11) % 34) / 100,
        skinTone: pick(SKINS, i * 5),
        robePrimary: pick(COLORS, i * 3),
        robeSecondary: pick(COLORS, i * 7 + 4),
        sashColor: pick(COLORS, i + 5),
        turbanColor: female ? pick(COLORS, i + 2) : pick(['#f3e5c3', '#e8d7b7', '#faf5e8', '#c9b28a'], i),
        turbanAccent: pick(COLORS, i + 7),
        beardStyle: female ? 'none' : pick(['trimmed', 'full', 'none', 'scholar_long'] as const, i),
        beardColor: pick(['#1c1512', '#3b302a', '#5c5249', '#9a958c'], i),
        headwear: female ? 'hijab_modest' : pick(['imamah_turban', 'kufiyah', 'cap', 'scholar_turban'] as const, i * 3),
        gender: female ? 'female' : 'male',
      },
      schedule: { dawnZone: 'mosque', workZone: work, afternoonZone: pick(PLACES, i * 3), nightZone: zone.id, startHour: 6, endHour: 19 },
      x, z, rotationY: 0, targetX: x, targetZ: z,
      affection: 35 + ((i * 17) % 25),
      patience: 50 + ((i * 19) % 45),
      walkAwayUntilHour: 0,
      isEnemy: false, isFriend: false, isWalking: false, isFleeing: false, isFighting: false,
      health: 90, maxHealth: 90, attackPower: 8 + (i % 12),
      relations: [],
      chatHistory: [],
    };
  });

  const link = (a: number, b: number, ab: string, ba: string) => {
    people[a].relations!.push({ id: people[b].id, kind: ab });
    people[b].relations!.push({ id: people[a].id, kind: ba });
  };
  for (let i = 0; i + 1 < people.length; i += 6) link(i, i + 1, 'زوجته', 'زوجها');
  for (let i = 2; i + 3 < people.length; i += 4) link(i, i + 3, 'صديق', 'صديق');
  for (let i = 5; i + 7 < people.length; i += 9) link(i, i + 7, 'خصم', 'خصم');
  return people;
}
