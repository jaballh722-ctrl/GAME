import React, { useState } from 'react';
import {
  BookOpen,
  Coins,
  Flame,
  Gavel,
  Home,
  Moon,
  Scale,
  ShieldAlert,
  Sparkles,
  Store,
  Target,
  X,
} from 'lucide-react';
import { ITEMS, LANDMARK_ZONES } from '../data/gameData';
import { PLACE_ACTIONS, PlaceAction } from '../data/cityExpansion';
import { DailyNewsItem, PlayerState } from '../types/game';
import { getDynamicItemPrice } from '../systems/DailyNewsEngine';

interface ZoneActionModalProps {
  zoneId: string;
  player: PlayerState;
  todayNews: DailyNewsItem;
  hasFriendDiscount: boolean;
  onClose: () => void;
  onBuyItem: (itemId: string, price: number) => void;
  onOpenStallManager: () => void;
  onFarmAction: (action: 'plant' | 'water' | 'harvest') => void;
  onForgeItem: (recipeId: 'forged_dagger' | 'forged_sword' | 'iron_lamp') => void;
  onFishCatch: () => void;
  onArcheryShoot: (aimX: number, aimY: number) => void;
  onStudyBook: () => void;
  onHammamBath: () => void;
  onHarvestDates: () => void;
  onSleepAtKhan: () => void;
  onBuyHouse: () => void;
  onRestAtMosque: () => void;
  onPayCourtFine: () => void;
  onBuyMount: (mount: 'camel' | 'horse', price: number) => void;
  onToggleMount: (mount: 'camel' | 'horse' | null) => void;
  onServePrisonDay: () => void;
  onPlaceAction: (a: PlaceAction) => void;
  onOpenLife: () => void;
}

export const ZoneActionModal: React.FC<ZoneActionModalProps> = ({
  zoneId,
  player,
  todayNews,
  hasFriendDiscount,
  onClose,
  onBuyItem,
  onOpenStallManager,
  onFarmAction,
  onForgeItem,
  onFishCatch,
  onArcheryShoot,
  onStudyBook,
  onHammamBath,
  onHarvestDates,
  onSleepAtKhan,
  onBuyHouse,
  onRestAtMosque,
  onPayCourtFine,
  onBuyMount,
  onToggleMount,
  onServePrisonDay,
  onPlaceAction,
  onOpenLife,
}) => {
  const zone = LANDMARK_ZONES.find((z) => z.id === zoneId);
  const [aimX, setAimX] = useState(0);
  const [aimY, setAimY] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(5);
  const [roundScore, setRoundScore] = useState(0);

  if (!zone) return null;

  const getQty = (id: string) => player.inventory.find((s) => s.itemId === id)?.quantity ?? 0;

  const handleArcheryFire = () => {
    if (shotsLeft <= 0) return;
    // Add subtle desert breeze sway
    const swayX = aimX + (Math.random() - 0.5) * 0.28;
    const swayY = aimY + (Math.random() - 0.5) * 0.22;
    onArcheryShoot(swayX, swayY);
    setShotsLeft((s) => s - 1);
    setRoundScore((r) => r + 20);
  };

  const shopItems = Object.values(ITEMS).filter((i) => i.shopAvailable);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm">
      <div className="islamic-panel w-full max-w-3xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Zone Header */}
        <div className="islamic-tile-bar px-5 py-3.5 border-b border-amber-500/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl w-11 h-11 rounded-xl bg-black/45 border border-amber-400/45 flex items-center justify-center">
              {zone.icon}
            </span>
            <div>
              <h2 className="font-amiri text-2xl font-bold text-amber-100 leading-none">{zone.nameAr}</h2>
              <p className="text-xs text-amber-200/75 mt-1">{zone.subtitleAr}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
              <Coins className="w-4 h-4" /> {player.dirhams} درهم
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-black/40 border border-amber-500/30 text-amber-200 hover:bg-rose-900/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <button onClick={onOpenLife} className="lapis-btn w-full mb-3 py-2 rounded-xl text-xs font-bold">
            الشغل والسلف والقوافل والفعاليات
          </button>
          {PLACE_ACTIONS[zoneId]?.map((a) => (
            <button
              key={a.label}
              onClick={() => onPlaceAction(a)}
              disabled={player.dirhams < a.cost || player.energy < -(a.energy ?? 0)}
              className="brass-btn w-full mb-2 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-35"
            >
              {a.label} ({a.cost} درهم)
            </button>
          ))}

          {/* 1. COVERED SOUK SHOP */}
          {zone.category === 'souk' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#162d36]/65 border border-teal-400/35 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-teal-100">
                  <strong className="text-amber-300">أسعار اليوم في السوق:</strong> {todayNews.headlineAr}
                  {hasFriendDiscount && (
                    <span className="mr-2 px-2 py-0.5 rounded-full bg-emerald-900/70 text-emerald-200 font-bold">
                      خصم الأصدقاء 15% مفعّل!
                    </span>
                  )}
                </div>
                <button
                  onClick={onOpenStallManager}
                  className="brass-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  <span>افرش بسطتك</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shopItems.map((item) => {
                  const dynamicPrice = getDynamicItemPrice(item.basePrice, item.id, todayNews, hasFriendDiscount);
                  const isSurging = dynamicPrice > item.basePrice * 1.15;
                  const isCheap = dynamicPrice < item.basePrice * 0.88;
                  const owned = getQty(item.id);

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-black/35 border border-amber-500/25 p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{item.icon}</span>
                          <div>
                            <h3 className="text-sm font-bold text-amber-100">{item.nameAr}</h3>
                            <p className="text-[10px] text-amber-200/65">في حقيبتك: {owned}</p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-xs font-extrabold ${
                            isSurging
                              ? 'bg-rose-950/70 text-rose-300 border border-rose-400/40'
                              : isCheap
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-400/40'
                              : 'bg-amber-950/60 text-amber-300 border border-amber-400/35'
                          }`}
                        >
                          {dynamicPrice} درهم
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-100/75 leading-relaxed">{item.descriptionAr}</p>
                      <button
                        onClick={() => onBuyItem(item.id, dynamicPrice)}
                        disabled={player.dirhams < dynamicPrice}
                        className="brass-btn w-full py-1.5 rounded-lg text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                      >
                        شراء (1)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. FERTILE FARM */}
          {zone.category === 'farm' && (
            <div className="space-y-4 text-center py-3">
              {!player.farm.owned ? (
                <div className="rounded-2xl bg-black/35 border border-amber-500/30 p-6 space-y-3">
                  <h3 className="font-amiri text-2xl text-amber-100">الأرض الزراعية غير مملوكة لك بعد</h3>
                  <p className="text-xs text-amber-200/80 max-w-md mx-auto leading-relaxed">
                    لا شيء مجاني في دروب القوافل! لشراء هذه الأرض الخصبة وتوفير صك الملكية الرسمي، اجمع <strong>150 درهماً</strong> واشترِ <strong>صك ملكية أرض زراعية</strong> من السوق المسقوف.
                  </p>
                  <p className="text-sm font-bold text-amber-300">رصيدك الحالي: {player.dirhams} / 150 درهم</p>
                </div>
              ) : (
                <div className="rounded-2xl bg-black/35 border border-emerald-400/35 p-6 space-y-4">
                  <h3 className="font-amiri text-2xl text-emerald-200">أرضك الخصبة المباركة 🌾</h3>
                  <p className="text-sm text-amber-100">
                    الحالة الحالية:{' '}
                    <strong className="text-amber-300">
                      {player.farm.stage === 'empty'
                        ? 'أرض محروثة جاهزة للبذر'
                        : player.farm.stage === 'planted'
                        ? 'تم بذر القمح — تحتاج إلى سقي'
                        : player.farm.stage === 'watered'
                        ? 'مسقيّة وتنمو — نم حتى صباح الغد أو بعد ساعات!'
                        : 'سنابل ذهبية ناضجة جاهزة للحصاد!'}
                    </strong>
                  </p>
                  <p className="text-xs text-amber-200/75">
                    بذور القمح في حقيبتك: <strong>{getQty('wheat_seeds')}</strong>
                  </p>

                  <div className="flex flex-wrap justify-center gap-3">
                    {player.farm.stage === 'empty' && (
                      <button
                        onClick={() => onFarmAction('plant')}
                        disabled={getQty('wheat_seeds') < 1}
                        className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                      >
                        بذر القمح (يستهلك 1 بذور قمح)
                      </button>
                    )}
                    {player.farm.stage === 'planted' && (
                      <button
                        onClick={() => onFarmAction('water')}
                        disabled={player.energy < 10}
                        className="lapis-btn px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 cursor-pointer"
                      >
                        سقي الأرض من الساقية (-10 طاقة)
                      </button>
                    )}
                    {player.farm.stage === 'grown' && (
                      <button
                        onClick={() => onFarmAction('harvest')}
                        className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
                      >
                        حصاد القمح الذهبي (+3 أكياس قمح!)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. BLACKSMITH FORGE */}
          {zone.category === 'forge' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-orange-950/35 border border-orange-400/35 p-3 text-xs text-orange-100 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <strong>متطلبات الفرن:</strong> مطرقة حدادة ({getQty('blacksmith_hammer') > 0 || player.hasHammer ? '✓' : '✗'}) • خام الحديد ({getQty('iron_ore')}) • حطب سنط ({getQty('firewood')})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'iron_lamp' as const,
                    name: 'قنديل نحاسي مزخرف',
                    icon: '🪔',
                    iron: 1,
                    wood: 1,
                    desc: 'قطعة فنية تُباع بربح ممتاز في السوق.',
                  },
                  {
                    id: 'forged_dagger' as const,
                    name: 'خنجر عربي مسلّت',
                    icon: '🗡️',
                    iron: 2,
                    wood: 1,
                    desc: '+18 هجوم، +10 دفاع ضد لصوص الليل.',
                  },
                  {
                    id: 'forged_sword' as const,
                    name: 'سيف عربي دمشقي',
                    icon: '⚔️',
                    iron: 3,
                    wood: 2,
                    desc: '+34 هجوم، +24 دفاع — أقوى سلاح في الحاضرة.',
                  },
                ].map((recipe) => {
                  const hasHammer = player.hasHammer || getQty('blacksmith_hammer') > 0;
                  const canCraft =
                    hasHammer &&
                    getQty('iron_ore') >= recipe.iron &&
                    getQty('firewood') >= recipe.wood &&
                    player.energy >= 14;

                  return (
                    <div
                      key={recipe.id}
                      className="rounded-xl bg-black/40 border border-amber-500/30 p-4 flex flex-col justify-between gap-3 text-center"
                    >
                      <div>
                        <div className="text-3xl mb-2">{recipe.icon}</div>
                        <h3 className="font-bold text-sm text-amber-100">{recipe.name}</h3>
                        <p className="text-[11px] text-amber-200/75 mt-1">{recipe.desc}</p>
                        <p className="text-[11px] text-teal-300 mt-2 font-semibold">
                          يحتاج: {recipe.iron} خام حديد + {recipe.wood} حطب + 14 طاقة
                        </p>
                      </div>
                      <button
                        onClick={() => onForgeItem(recipe.id)}
                        disabled={!canCraft}
                        className="brass-btn py-2 rounded-xl text-xs font-extrabold disabled:opacity-35 cursor-pointer"
                      >
                        {!hasHammer ? 'تحتاج مطرقة حدادة أولاً' : 'اطرق على السندان واصنع'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. FISHING POND */}
          {zone.category === 'pond' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#13323d]/65 border border-teal-400/35 p-6 max-w-lg mx-auto space-y-3">
                <div className="text-5xl">🎣</div>
                <h3 className="font-amiri text-2xl text-amber-100">بحيرة الصيد العذبة</h3>
                <p className="text-xs text-teal-100/85 leading-relaxed">
                  يتطلب الصيد امتلاك <strong>صنارة صيد</strong> واستهلاك <strong>طُعم صيد</strong> في كل رمية. السمك المشوي يشبع الجوع بقوة أو يُباع للتجار بسعر رائع!
                </p>
                <div className="flex justify-center gap-4 text-xs font-bold">
                  <span className="text-amber-300">
                    الصنارة: {player.hasRod || getQty('fishing_rod') > 0 ? '✓ متوفرة' : '✗ اشترها من السوق'}
                  </span>
                  <span className="text-teal-300">الطُعم المتوفر: {getQty('fish_bait')}</span>
                </div>
                <button
                  onClick={onFishCatch}
                  disabled={(!player.hasRod && getQty('fishing_rod') < 1) || getQty('fish_bait') < 1 || player.energy < 8}
                  className="brass-btn px-7 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-35 cursor-pointer"
                >
                  ألقِ الصنارة واصطد سمكة (-8 طاقة، -1 طُعم)
                </button>
              </div>
            </div>
          )}

          {/* 5. PLAYABLE ARCHERY RANGE */}
          {zone.category === 'archery' && (
            <div className="space-y-4 text-center">
              <div className="rounded-2xl bg-black/40 border border-amber-500/35 p-5 space-y-4">
                <div className="flex items-center justify-center gap-2 text-amber-300 font-bold">
                  <Target className="w-5 h-5" />
                  <h3 className="font-amiri text-2xl">اختبار دقة السهم في ميدان الرماية</h3>
                </div>
                <p className="text-xs text-amber-200/80">
                  اضبط التصويب الأفقي والارتفاع مع مراعاة نسيم الصحراء ثم أطلق السهم نحو أهداف القش! رصيدك الأفضل: <strong>{player.archeryBestScore}</strong>
                </p>

                {/* Visual Aim Preview */}
                <div className="relative mx-auto w-56 h-44 rounded-xl bg-gradient-to-b from-[#3d2b1b] to-[#1e140c] border border-amber-500/40 overflow-hidden flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full bg-[#f5ecd7] flex items-center justify-center shadow-lg">
                    <div className="w-20 h-20 rounded-full bg-[#1b4e6b] flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-[#b8293d] flex items-center justify-center">
                        <div className="w-5 h-5 rounded-full bg-[#f2b738]" />
                      </div>
                    </div>
                  </div>
                  {/* Crosshair */}
                  <div
                    className="absolute w-6 h-6 rounded-full border-2 border-emerald-300 shadow-[0_0_10px_#34d399] pointer-events-none transition-transform duration-75"
                    style={{
                      transform: `translate(${aimX * 52}px, ${-aimY * 46}px)`,
                    }}
                  />
                </div>

                <div className="max-w-sm mx-auto space-y-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-24 text-right text-amber-200">الاتجاه الأفقي:</span>
                    <input
                      type="range"
                      min={-1.4}
                      max={1.4}
                      step={0.05}
                      value={aimX}
                      onChange={(e) => setAimX(parseFloat(e.target.value))}
                      className="flex-1 accent-amber-400"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-24 text-right text-amber-200">ارتفاع القوس:</span>
                    <input
                      type="range"
                      min={-0.6}
                      max={0.9}
                      step={0.05}
                      value={aimY}
                      onChange={(e) => setAimY(parseFloat(e.target.value))}
                      className="flex-1 accent-amber-400"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={handleArcheryFire}
                    disabled={shotsLeft <= 0 || player.energy < 4}
                    className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                  >
                    أطلق السهم! (المتبقي: {shotsLeft})
                  </button>
                  {shotsLeft === 0 && (
                    <button
                      onClick={() => {
                        setShotsLeft(5);
                        setRoundScore(0);
                      }}
                      className="lapis-btn px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      جولة جديدة
                    </button>
                  )}
                </div>
                {roundScore > 0 && (
                  <p className="text-xs text-emerald-300 font-bold">تم إطلاق {5 - shotsLeft} أسهم — شاهد مسار السهم ثلاثي الأبعاد في الميدان!</p>
                )}
              </div>
            </div>
          )}

          {/* 6. GRAND LIBRARY */}
          {zone.category === 'library' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#142a3d]/65 border border-blue-400/35 p-6 max-w-lg mx-auto space-y-3">
                <BookOpen className="w-12 h-12 text-amber-300 mx-auto" />
                <h3 className="font-amiri text-2xl text-amber-100">دار الحكمة والمكتبة الكبرى</h3>
                <p className="text-xs text-amber-100/85 leading-relaxed">
                  مطالعة الكتب في الفلك والطب والفقه والأدب ترفع سمعتك بين العلماء وتمنحك حكمة تفتح لك أبواب الحوار الراقي.
                </p>
                <p className="text-xs text-amber-300 font-bold">
                  الكتب المملوكة: {getQty('classic_book')} • مجالس العلم المنجزة: {player.booksStudied}
                </p>
                <button
                  onClick={onStudyBook}
                  disabled={!player.hasBooks && getQty('classic_book') < 1}
                  className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-35 cursor-pointer"
                >
                  {player.hasBooks || getQty('classic_book') > 0
                    ? 'اجلس للمطالعة والبحث العلمي (+6 سمعة، +45 نقطة سيرة)'
                    : 'تحتاج شراء مخطوطة من السوق أولاً'}
                </button>
              </div>
            </div>
          )}

          {/* 7. PUBLIC BATHHOUSE / HAMMAM */}
          {zone.category === 'hammam' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#14373b]/65 border border-teal-400/35 p-6 max-w-lg mx-auto space-y-3">
                <div className="text-5xl">♨️</div>
                <h3 className="font-amiri text-2xl text-amber-100">الحمام العام ذو القبة الرخامية</h3>
                <p className="text-xs text-teal-100/85 leading-relaxed">
                  استمتع بماء دافئ وبخار عطري يزيل عنك تعب السفر وغبار الصحراء، ويعيد نظافتك إلى 100% وصحتك وطاقتك لتكسب احترام الناس في المجالس.
                </p>
                <button
                  onClick={onHammamBath}
                  disabled={player.dirhams < 10}
                  className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  استحمام عطري كامل (10 دراهم)
                </button>
              </div>
            </div>
          )}

          {/* 8. DATE PALM GROVE */}
          {zone.category === 'grove' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#183823]/65 border border-emerald-400/35 p-6 max-w-lg mx-auto space-y-3">
                <div className="text-5xl">🌴</div>
                <h3 className="font-amiri text-2xl text-amber-100">واحة النخيل المثمرة</h3>
                <p className="text-xs text-emerald-100/85 leading-relaxed">
                  ظلال وارفة ونخيل باسق يثمر أطيب التمور الذهبية. يمكنك قطف التمر لاستعادة طاقتك أو بيعه في السوق!
                </p>
                <button
                  onClick={onHarvestDates}
                  disabled={player.energy < 8}
                  className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  قطف تمرة طازجة (+1 تمر، -12 طاقة، 3 مرات يومياً)
                </button>
              </div>
            </div>
          )}

          {/* 9. CARAVANSERAI / KHAN & HOME PURCHASE */}
          {zone.category === 'khan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-black/40 border border-amber-500/30 p-5 text-center space-y-3">
                <Moon className="w-10 h-10 text-amber-300 mx-auto" />
                <h3 className="font-amiri text-xl text-amber-100">المبيت في خان القوافل</h3>
                <p className="text-xs text-amber-200/80 leading-relaxed">
                  احجز غرفة آمنة في الخان لتستعيد طاقتك وتقطع الليل بسلام حتى أذان الفجر ونشرة المنادي الجديدة.
                </p>
                <button
                  onClick={onSleepAtKhan}
                  disabled={!player.marriage.ownsHouse && player.dirhams < 8}
                  className="brass-btn w-full py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  {player.marriage.ownsHouse ? 'الاستراحة حتى الفجر (مجاناً في دارك)' : 'المبيت حتى الفجر (8 دراهم)'}
                </button>
              </div>

              <div className="rounded-xl bg-[#182f38]/60 border border-teal-400/35 p-5 text-center space-y-3">
                <Home className="w-10 h-10 text-teal-300 mx-auto" />
                <h3 className="font-amiri text-xl text-amber-100">شراء دار خاصة في الحاضرة</h3>
                <p className="text-xs text-teal-100/80 leading-relaxed">
                  امتلك داراً عربية بفناء ونخلة مقابل <strong>220 درهماً</strong> (نفقة صيانة 4 دراهم/يوم). ضرورية للاستقرار وبناء أسرة محترمة!
                </p>
                <button
                  onClick={onBuyHouse}
                  disabled={player.marriage.ownsHouse || player.dirhams < 220}
                  className="lapis-btn w-full py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  {player.marriage.ownsHouse ? '✓ أنت تملك داراً بالفعل' : 'شراء صك الدار (220 درهماً)'}
                </button>
              </div>
            </div>
          )}

          {/* 10. STABLES (CAMELS & HORSES) */}
          {zone.category === 'stables' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-black/40 border border-amber-500/30 p-5 text-center space-y-3">
                  <div className="text-5xl">🐪</div>
                  <h3 className="font-amiri text-xl text-amber-100">جمل قوافل صبور</h3>
                  <p className="text-xs text-amber-200/80">
                    يمنحك سرعة تنقل عالية وهيبة في درب القوافل والصحراء الواسعة.
                  </p>
                  {player.ownsMount === 'camel' ? (
                    <button
                      onClick={() => onToggleMount(player.mountedAnimal === 'camel' ? null : 'camel')}
                      className="lapis-btn w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {player.mountedAnimal === 'camel' ? 'النزول عن الجمل' : 'ركوب الجمل الآن'}
                    </button>
                  ) : (
                    <button
                      onClick={() => onBuyMount('camel', 110)}
                      disabled={player.dirhams < 110}
                      className="brass-btn w-full py-2 rounded-xl text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      شراء جمل (110 دراهم)
                    </button>
                  )}
                </div>

                <div className="rounded-xl bg-black/40 border border-amber-500/30 p-5 text-center space-y-3">
                  <div className="text-5xl">🐎</div>
                  <h3 className="font-amiri text-xl text-amber-100">جواد عربي أصيل</h3>
                  <p className="text-xs text-amber-200/80">
                    أسرع مطية في أرجاء الحاضرة والصحراء، مثالي للرحلات السريعة ومطاردة اللصوص.
                  </p>
                  {player.ownsMount === 'horse' ? (
                    <button
                      onClick={() => onToggleMount(player.mountedAnimal === 'horse' ? null : 'horse')}
                      className="lapis-btn w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {player.mountedAnimal === 'horse' ? 'النزول عن الجواد' : 'ركوب الجواد الآن'}
                    </button>
                  ) : (
                    <button
                      onClick={() => onBuyMount('horse', 190)}
                      disabled={player.dirhams < 190}
                      className="brass-btn w-full py-2 rounded-xl text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      شراء جواد عربي (190 درهماً)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 11. GRAND MOSQUE */}
          {zone.category === 'mosque' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-[#13323b]/65 border border-teal-400/35 p-6 max-w-lg mx-auto space-y-3">
                <Sparkles className="w-12 h-12 text-amber-300 mx-auto" />
                <h3 className="font-amiri text-2xl text-amber-100">صحن الجامع الكبير والميضأة</h3>
                <p className="text-xs text-teal-100/85 leading-relaxed">
                  توضّأ من الميضأة المثمّنة وصلّ ركعتين في خشوع تحت القبة الفيروزية لتطمئن نفسك وتستعيد طاقتك وترفع قدرك بين أهل الحاضرة.
                </p>
                <button
                  onClick={onRestAtMosque}
                  className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
                >
                  وضوء وصلاة وسكينة (+20 طاقة، +8 نظافة، +2 سمعة)
                </button>
              </div>
            </div>
          )}

          {/* 12. COURTHOUSE — DAR AL-QADA */}
          {zone.category === 'courthouse' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-black/40 border border-amber-500/35 p-6 max-w-lg mx-auto space-y-3">
                <Gavel className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="font-amiri text-2xl text-amber-100">مجلس القاضي عثمان في دار القضاء</h3>
                {player.law.finesOwed > 0 || player.law.wantedLevel > 0 ? (
                  <>
                    <p className="text-xs text-rose-200 leading-relaxed">
                      عليك غرامة قضائية مستحقة قدرها <strong>{Math.max(30, player.law.finesOwed)} درهماً</strong> بسبب مخالفات سابقة. ادفع الغرامة فوراً لتصفو صحيفتك أمام العسس!
                    </p>
                    <button
                      onClick={onPayCourtFine}
                      disabled={player.dirhams < Math.max(30, player.law.finesOwed)}
                      className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      دفع الغرامة وتصفية السجل ({Math.max(30, player.law.finesOwed)} درهم)
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-emerald-200 leading-relaxed">
                    صحيفتك نظيفة يا {player.nameAr}! دار القضاء تضمن الحقوق وتوثّق صكوك الأراضي والبيوت بالعدل.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 13. CITY PRISON */}
          {zone.category === 'prison' && (
            <div className="text-center py-4 space-y-4">
              <div className="rounded-2xl bg-rose-950/50 border border-rose-400/45 p-6 max-w-lg mx-auto space-y-3">
                <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto" />
                <h3 className="font-amiri text-2xl text-rose-100">سجن المدينة المحصّن</h3>
                {player.law.inPrison ? (
                  <>
                    <p className="text-xs text-rose-100 leading-relaxed">
                      أنت تقضي عقوبة السجن بأمر القاضي. الأيام المتبقية: <strong>{player.law.prisonDaysRemaining} أيام</strong>. وخلال فترة السجن تتدهور ورديات عملك وعلاقاتك!
                    </p>
                    <button
                      onClick={onServePrisonDay}
                      className="crimson-btn px-6 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
                    >
                      قضاء يوم في السجن (تخطي إلى اليوم التالي)
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-amber-200/80">
                    لا توجد أحكام سجن نافذة بحقك حالياً. حافظ على هدوئك واحترم قانون المدينة!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 14. PLAYER STALL SHORTCUT */}
          {zone.category === 'player_stall' && (
            <div className="text-center py-6 space-y-4">
              <Scale className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="font-amiri text-2xl text-amber-100">بسطتك التجارية في قلب السوق المسقوف</h3>
              <p className="text-xs text-amber-200/80 max-w-md mx-auto">
                اعرض بضاعتك وحدّد أسعارك بالدراهم بنفسك ليجتذب السوق زبائنك!
              </p>
              <button
                onClick={onOpenStallManager}
                className="brass-btn px-7 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
              >
                فتح إدارة البسطة والأسعار
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
