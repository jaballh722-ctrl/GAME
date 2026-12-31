import type { LifeState } from './LifeSystems';

export type ItemCategory =
  | 'food'
  | 'medicine'
  | 'clothing'
  | 'tool'
  | 'weapon'
  | 'material'
  | 'book'
  | 'hygiene'
  | 'deed'
  | 'craft';

export interface ItemDefinition {
  id: string;
  nameAr: string;
  descriptionAr: string;
  category: ItemCategory;
  basePrice: number;
  icon: string;
  hungerRestore?: number;
  healthRestore?: number;
  energyRestore?: number;
  hygieneRestore?: number;
  reputationBonus?: number;
  defenseBonus?: number;
  attackBonus?: number;
  equippable?: 'robe' | 'weapon';
  shopAvailable?: boolean;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface StallListing {
  itemId: string;
  quantity: number;
  customPrice: number;
}

export interface LandmarkZone {
  id: string;
  nameAr: string;
  subtitleAr: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  icon: string;
  category:
    | 'mosque'
    | 'souk'
    | 'farm'
    | 'forge'
    | 'pond'
    | 'archery'
    | 'stables'
    | 'library'
    | 'hammam'
    | 'grove'
    | 'khan'
    | 'courthouse'
    | 'prison'
    | 'player_stall'
    | 'place'
    | 'home';
}

export type PersonalityTrait =
  | 'honest'
  | 'greedy'
  | 'shy'
  | 'short_tempered'
  | 'wise'
  | 'pious'
  | 'jovial';

export type NPCRole =
  | 'merchant'
  | 'blacksmith'
  | 'farmer'
  | 'fisherman'
  | 'scholar'
  | 'qadi'
  | 'imam'
  | 'apothecary'
  | 'stablemaster'
  | 'innkeeper'
  | 'weaver'
  | 'crier'
  | 'guard'
  | 'citizen'
  | 'bandit';

export type BeardStyle = 'none' | 'trimmed' | 'full' | 'scholar_long';
export type HeadwearStyle = 'imamah_turban' | 'kufiyah' | 'scholar_turban' | 'cap' | 'guard_helm' | 'hijab_modest';

export interface CharacterAppearance {
  heightScale: number;
  buildScale: number;
  skinTone: string;
  robePrimary: string;
  robeSecondary: string;
  sashColor: string;
  turbanColor: string;
  turbanAccent: string;
  beardStyle: BeardStyle;
  beardColor: string;
  headwear: HeadwearStyle;
  gender: 'male' | 'female';
}

export interface NPCSchedule {
  dawnZone: string;
  workZone: string;
  afternoonZone: string;
  nightZone: string;
  startHour: number;
  endHour: number;
}

export interface DialogueMessage {
  id: string;
  sender: 'player' | 'npc' | 'system';
  text: string;
  timestamp: string;
  moodDelta?: number;
}

export interface NPCData {
  id: string;
  nameAr: string;
  titleAr: string;
  age: number;
  role: NPCRole;
  personality: PersonalityTrait;
  personalityAr: string;
  homeNameAr: string;
  workZoneId: string;
  hireable?: boolean;
  jobTitleAr?: string;
  dailyWage?: number;
  eligibleSpouse?: boolean;
  familyNameAr?: string;
  maharRequired?: number;
  appearance: CharacterAppearance;
  schedule: NPCSchedule;
  // Dynamic state
  x: number;
  z: number;
  rotationY: number;
  targetX: number;
  targetZ: number;
  affection: number; // 0..100
  patience: number; // 0..100
  walkAwayUntilHour: number;
  isEnemy: boolean;
  isFriend: boolean;
  isWalking: boolean;
  isFleeing: boolean;
  isFighting: boolean;
  health: number;
  maxHealth: number;
  attackPower: number;
  secretTipShared?: boolean;
  /** Spendable NPC money and outstanding player debt, persisted in NPC state. */
  walletBalance?: number;
  loanOutstanding?: number;
  chatHistory: DialogueMessage[];
  relations?: { id: string; kind: string }[];
  activityAr?: string;
}

export interface CareerTaskProgress {
  taskId: string;
  titleAr: string;
  briefAr: string;
  itemAr: string;
  targetNpcId: string;
  targetNpcNameAr: string;
  targetZoneAr: string;
  reward: number;
  eventAr?: string;
  status: 'awaiting_pickup' | 'carrying';
  acceptedDay: number;
}

export interface JobState {
  employerId: string;
  employerNameAr: string;
  titleAr: string;
  zoneId: string;
  dailyWage: number;
  taskDescriptionAr: string;
  requiredActions: number;
  completedActionsToday: number;
  shiftEndHour: number;
  consecutiveMissedDays: number;
  totalShiftsCompleted: number;
  careerId?: 'blacksmith' | 'merchant' | 'carpenter' | 'builder' | 'farmer' | 'apothecary' | 'porter' | 'scribe' | 'water_carrier' | 'jeweler';
  activeTask?: CareerTaskProgress | null;
  dailyTaskIds?: string[];
  dailyTaskDay?: number;
  dailyTasksCompleted?: number;
}

export interface FarmPlotState {
  owned: boolean;
  stage: 'empty' | 'planted' | 'watered' | 'grown';
  plantedDay: number;
  wateredDay: number;
  cropNameAr: string;
}

export interface PlayerStallState {
  claimed: boolean;
  stallNameAr: string;
  listings: StallListing[];
  totalEarned: number;
  lastCustomerDay: number;
  customerCountToday: number;
}

export interface DailyNewsItem {
  id: string;
  day: number;
  headlineAr: string;
  detailAr: string;
  categoryAr: string;
  weatherHint: WeatherType;
  priceMultipliers: Record<string, number>;
  announced: boolean;
}

export type WeatherType = 'clear' | 'breeze' | 'sandstorm' | 'golden_haze';

export interface LawState {
  wantedLevel: number; // 0 = clean, 1 = minor, 2 = assault/fraud
  pendingCharges: string[];
  finesOwed: number;
  inTrial: boolean;
  inPrison: boolean;
  prisonDaysRemaining: number;
  prisonTotalDays: number;
}

export interface MarriageState {
  engagedToId: string | null;
  spouseId: string | null;
  spouseNameAr: string | null;
  weddingDay: number | null;
  ownsHouse: boolean;
  houseUpkeepPerDay: number;
}

export interface PlayerState {
  nameAr: string;
  originAr: string;
  x: number;
  z: number;
  rotationY: number;
  health: number; // 0..100
  energy: number; // 0..100
  hunger: number; // 0..100 (100 = full, 0 = starving)
  hygiene: number; // 0..100
  dirhams: number;
  reputation: number; // 0..100
  score: number;
  challengeLevel: number; // 1..10 dynamic sandbox difficulty tier
  day: number;
  hour: number; // 0..24 float
  equippedRobeId: string;
  equippedWeaponId: string | null;
  mountedAnimal: 'camel' | 'horse' | null;
  ownsMount: 'camel' | 'horse' | null;
  hasRod: boolean;
  hasHammer: boolean;
  hasBooks: boolean;
  booksStudied: number;
  archeryBestScore: number;
  daysSurvived: number;
  inventory: InventorySlot[];
  job: JobState | null;
  farm: FarmPlotState;
  stall: PlayerStallState;
  law: LawState;
  marriage: MarriageState;
  activeTipAr: string | null;
  life: LifeState;
  appearance: CharacterAppearance;
}

export interface NearbyInteraction {
  type: 'npc' | 'cat' | 'zone' | 'mount';
  id: string;
  labelAr: string;
  sublabelAr?: string;
  distance: number;
  npcData?: NPCData;
  zoneData?: LandmarkZone;
}

export interface NotificationToast {
  id: string;
  titleAr: string;
  messageAr: string;
  tone: 'gold' | 'emerald' | 'crimson' | 'lapis';
  timestamp: number;
}

export interface GameSnapshot {
  player: PlayerState;
  npcs: NPCData[];
  todayNews: DailyNewsItem;
  pastNews: DailyNewsItem[];
  currentZoneNameAr: string;
  nearbyInteractions: NearbyInteraction[];
  isDead: boolean;
  deathReasonAr: string | null;
  activeWeather: WeatherType;
}
