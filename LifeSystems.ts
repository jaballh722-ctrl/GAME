export interface Loan {
  amount: number;
  repay: number;
  dueDay: number;
}

export interface Caravan {
  id: string;
  routeId: string;
  invested: number;
  returnDay: number;
  chance: number;
}

export interface LifeState {
  loan: Loan | null;
  caravans: Caravan[];
  groveDay: number;
  groveCount: number;
  eventDay: number;
  workDay: number;
}

export const createLifeState = (): LifeState => ({
  loan: null,
  caravans: [],
  groveDay: 0,
  groveCount: 0,
  eventDay: 0,
  workDay: 0,
});

export const LOANS = [
  { amount: 40, repay: 52, days: 3, minRep: 25 },
  { amount: 120, repay: 160, days: 4, minRep: 45 },
  { amount: 300, repay: 420, days: 6, minRep: 65 },
];

export const ROUTES = [
  { id: 'damascus', name: 'قافلة دمشق', cost: 60, days: 2, chance: 0.75, mult: 1.6 },
  { id: 'egypt', name: 'قافلة الفسطاط', cost: 150, days: 3, chance: 0.64, mult: 2.0 },
  { id: 'india', name: 'قافلة الهند', cost: 350, days: 5, chance: 0.5, mult: 2.9 },
];

export const GUARD_BONUS = 0.17;
export const GUARD_COST_RATE = 0.25;

export interface Job {
  zoneId: string;
  employerId: string;
  employerName: string;
  title: string;
  wage: number;
  minRep: number;
  task: string;
}

export const JOBS: Job[] = [
  { zoneId: 'souk', employerId: 'npc_merchant_harith', employerName: 'الحارث بن سنان', title: 'حمّال في دكان التوابل', wage: 22, minRep: 30, task: 'رصّ أكياس التوابل' },
  { zoneId: 'forge', employerId: 'npc_blacksmith_darim', employerName: 'ضرّار الحدّاد', title: 'صبي الحدّاد', wage: 30, minRep: 45, task: 'طرْق الحديد على السندان' },
  { zoneId: 'farm', employerId: 'npc_farmer_mansour', employerName: 'منصور الفلّاح', title: 'أجير المزرعة', wage: 18, minRep: 15, task: 'عزق الأرض وسقيها' },
  { zoneId: 'pond', employerId: 'npc_fisherman_salim', employerName: 'سالم الصيّاد', title: 'معاون الصيّاد', wage: 20, minRep: 20, task: 'سحب الشباك' },
  { zoneId: 'stables', employerId: 'npc_stablemaster_tarif', employerName: 'طريف الخيّال', title: 'سائس الخيل', wage: 24, minRep: 35, task: 'تنظيف الخيل وإطعامها' },
  { zoneId: 'bakery', employerId: '', employerName: 'خبّاز الحي الشرقي', title: 'عجّان في المخبز', wage: 16, minRep: 0, task: 'عجن الخبز وخبزه' },
];

export interface CityEvent {
  id: string;
  name: string;
  zoneId: string;
  cost: number;
  energy: number;
  winChance: number;
  reward: number;
  rep: number;
  text: string;
}

export const EVENTS: CityEvent[] = [
  { id: 'race', name: 'سباق الخيل', zoneId: 'arena', cost: 15, energy: 25, winChance: 0.35, reward: 70, rep: 5, text: 'ينطلق الفرسان في ميدان السباق.' },
  { id: 'poetry', name: 'مجلس الشعر', zoneId: 'majlis', cost: 3, energy: 8, winChance: 0.45, reward: 25, rep: 7, text: 'يتبارى الشعراء أمام وجهاء المدينة.' },
  { id: 'fair', name: 'سوق الجمعة الكبير', zoneId: 'souk_west', cost: 20, energy: 18, winChance: 0.55, reward: 48, rep: 2, text: 'تجارة سريعة وربح أو خسارة.' },
  { id: 'feast', name: 'وليمة العرس', zoneId: 'garden', cost: 6, energy: 5, winChance: 0.9, reward: 0, rep: 4, text: 'أهل المدينة مجتمعون على وليمة.' },
  { id: 'lesson', name: 'حلقة العلم', zoneId: 'kuttab', cost: 4, energy: 14, winChance: 1, reward: 0, rep: 6, text: 'درس في الحساب والفقه.' },
];

export const todaysEvent = (day: number): CityEvent => EVENTS[(day - 1) % EVENTS.length];
