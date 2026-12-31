import React, { useState } from 'react';
import {
  Check,
  Coins,
  Scale,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import { ITEMS } from './gameData';
import { DailyNewsItem, PlayerState } from './game';
import { getDynamicItemPrice } from './DailyNewsEngine';

interface InventoryModalProps {
  player: PlayerState;
  todayNews: DailyNewsItem;
  initialTab?: 'bag' | 'stall';
  onClose: () => void;
  onUseItem: (itemId: string) => void;
  onEquipItem: (itemId: string) => void;
  onClaimStall: () => void;
  onAddToStall: (itemId: string, customPrice: number) => void;
  onRemoveFromStall: (itemId: string) => void;
  onUpdateStallPrice: (itemId: string, newPrice: number) => void;
  onSpawnStallCustomer: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  player,
  todayNews,
  initialTab = 'bag',
  onClose,
  onUseItem,
  onEquipItem,
  onClaimStall,
  onAddToStall,
  onRemoveFromStall,
  onUpdateStallPrice,
  onSpawnStallCustomer,
}) => {
  const [tab, setTab] = useState<'bag' | 'stall'>(initialTab);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [stallPriceInput, setStallPriceInput] = useState<string>('24');

  const inventoryItems = player.inventory.filter((slot) => slot.quantity > 0);
  const sellableItems = inventoryItems.filter((slot) => slot.itemId !== 'career_parcel');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm">
      <div className="islamic-panel w-full max-w-3xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header & Tabs */}
        <div className="islamic-tile-bar px-4 py-3 border-b border-amber-500/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('bag')}
              className={`px-4 py-1.5 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                tab === 'bag' ? 'brass-btn' : 'bg-black/35 text-amber-200 border border-amber-500/30 hover:bg-amber-500/15'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>حقيبتي ({player.inventory.reduce((s, i) => s + i.quantity, 0)})</span>
            </button>
            <button
              onClick={() => setTab('stall')}
              className={`px-4 py-1.5 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                tab === 'stall' ? 'brass-btn' : 'bg-black/35 text-amber-200 border border-amber-500/30 hover:bg-amber-500/15'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>افرش بسطتك ({player.stall.listings.length})</span>
            </button>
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

        {/* Equipped Summary Bar */}
        <div className="px-4 py-2 bg-black/35 border-b border-amber-500/20 flex flex-wrap items-center gap-4 text-xs text-amber-100/90">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <strong>اللباس:</strong> {ITEMS[player.equippedRobeId]?.nameAr ?? 'ثوب قطني'}
          </span>
          <span className="flex items-center gap-1.5">
            <Sword className="w-3.5 h-3.5 text-teal-400" />
            <strong>السلاح:</strong> {player.equippedWeaponId ? ITEMS[player.equippedWeaponId]?.nameAr : 'أعزل (بلا سلاح)'}
          </span>
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <strong>الدفاع:</strong> +{player.equippedWeaponId ? ITEMS[player.equippedWeaponId]?.defenseBonus ?? 0 : 0}
          </span>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'bag' ? (
            inventoryItems.length === 0 ? (
              <div className="text-center py-12 text-amber-200/70">
                <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="font-amiri text-xl">حقيبتك فارغة حالياً.</p>
                <p className="text-xs mt-1">تسوّق من السوق المسقوف أو اصنع وحصد مواردك لتكسب الدراهم.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {inventoryItems.map((slot) => {
                  const item = ITEMS[slot.itemId];
                  if (!item) return null;
                  const isEquipped =
                    player.equippedRobeId === item.id || player.equippedWeaponId === item.id;
                  const marketVal = getDynamicItemPrice(item.basePrice, item.id, todayNews);

                  return (
                    <div
                      key={slot.itemId}
                      className="rounded-xl bg-black/35 border border-amber-500/25 p-3 flex flex-col justify-between gap-2.5 hover:border-amber-400/50 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                            {item.icon}
                          </span>
                          <div>
                            <h3 className="font-bold text-sm text-amber-100">{item.nameAr}</h3>
                            <p className="text-[11px] text-amber-200/70">
                              الكمية: <strong className="text-amber-300">{slot.quantity}</strong> • سعر السوق اليوم: {marketVal} درهم
                            </p>
                          </div>
                        </div>
                        {isEquipped && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-900/70 border border-emerald-400/50 text-[10px] text-emerald-200 font-bold flex items-center gap-1">
                            <Check className="w-3 h-3" /> مُجهّز
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-amber-100/80 leading-relaxed">{item.descriptionAr}</p>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-500/15">
                        <div className="text-[11px] text-teal-300 font-semibold flex flex-wrap gap-2">
                          {item.hungerRestore && <span>+{item.hungerRestore} شبع</span>}
                          {item.healthRestore && <span>+{item.healthRestore} صحة</span>}
                          {item.energyRestore && <span>+{item.energyRestore} طاقة</span>}
                          {item.hygieneRestore && <span>+{item.hygieneRestore} نظافة</span>}
                          {item.attackBonus && <span>+{item.attackBonus} هجوم</span>}
                          {item.reputationBonus && <span>+{item.reputationBonus} سمعة</span>}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {(item.hungerRestore || item.healthRestore || item.hygieneRestore || item.energyRestore) && (
                            <button
                              onClick={() => onUseItem(item.id)}
                              className="brass-btn px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer"
                            >
                              استخدام
                            </button>
                          )}
                          {item.equippable && !isEquipped && (
                            <button
                              onClick={() => onEquipItem(item.id)}
                              className="lapis-btn px-3 py-1 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              ارتداء / تجهيز
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* PLAYER MARKET STALL TAB */
            <div className="space-y-4">
              {!player.stall.claimed ? (
                <div className="text-center py-8 px-4 rounded-2xl bg-black/35 border border-amber-500/30 space-y-3">
                  <Scale className="w-12 h-12 text-amber-400 mx-auto" />
                  <h3 className="font-amiri text-2xl font-bold text-amber-100">
                    افتح بسطتك التجارية في السوق المسقوف!
                  </h3>
                  <p className="text-xs text-amber-200/80 max-w-md mx-auto leading-relaxed">
                    احصل على ترخيص بسطة من محتسب السوق مقابل 15 درهماً فقط. اعرض بضائعك وحدّد السعر الذي تريده بالدراهم، وسيتوقف الزبائن لشراء بضاعتك أو مساومتك!
                  </p>
                  <button
                    onClick={onClaimStall}
                    disabled={player.dirhams < 15}
                    className="brass-btn px-6 py-2.5 rounded-xl text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                  >
                    استلام البسطة (15 درهم)
                  </button>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-[#182f38]/60 border border-teal-400/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-amiri text-lg font-bold text-amber-100">
                        {player.stall.stallNameAr}
                      </h3>
                      <p className="text-xs text-teal-200/85">
                        إجمالي أرباح البسطة: <strong className="text-amber-300">{player.stall.totalEarned} درهم</strong> • زبائن اليوم: {player.stall.customerCountToday}
                      </p>
                    </div>
                    <button
                      onClick={onSpawnStallCustomer}
                      disabled={player.stall.listings.length === 0}
                      className="brass-btn px-4 py-2 rounded-xl text-xs font-extrabold disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                    >
                      <Store className="w-4 h-4" />
                      <span>نادِ زبوناً لتفقد البسطة</span>
                    </button>
                  </div>

                  {/* Active Stall Listings with Editable Custom Dirham Pricing */}
                  <div>
                    <h4 className="text-xs font-bold text-amber-300 mb-2">البضائع المعروضة حالياً على بسطتك:</h4>
                    {player.stall.listings.length === 0 ? (
                      <p className="text-xs text-amber-200/60 bg-black/25 rounded-xl p-3 border border-amber-500/15">
                        لم تعرض أي سلعة بعد. اختر من حقيبتك بالأسفل وحدد السعر بالدراهم.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {player.stall.listings.map((listing) => {
                          const item = ITEMS[listing.itemId];
                          if (!item) return null;
                          const suggested = getDynamicItemPrice(item.basePrice, item.id, todayNews);
                          const draft = priceDrafts[listing.itemId] ?? String(listing.customPrice);

                          return (
                            <div
                              key={listing.itemId}
                              className="rounded-xl bg-black/40 border border-amber-500/30 p-3 flex flex-col gap-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-xl">{item.icon}</span>
                                  <div>
                                    <p className="text-sm font-bold text-amber-100">{item.nameAr}</p>
                                    <p className="text-[10px] text-amber-200/70">
                                      المعروض: {listing.quantity} • السعر العادل اليوم ~{suggested} درهم
                                    </p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => onRemoveFromStall(listing.itemId)}
                                  title="إرجاع إلى الحقيبة"
                                  className="p-1.5 rounded-lg bg-rose-950/60 border border-rose-400/30 text-rose-300 hover:bg-rose-900/80 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <label className="text-[11px] text-amber-200/80">سعرك (درهم):</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={999}
                                  value={draft}
                                  onChange={(e) => {
                                    setPriceDrafts((p) => ({ ...p, [listing.itemId]: e.target.value }));
                                  }}
                                  className="w-20 bg-black/60 border border-amber-500/45 rounded-lg px-2 py-1 text-xs text-amber-100 font-bold tabular-nums focus:outline-none focus:border-amber-300"
                                />
                                <button
                                  onClick={() => {
                                    const val = Math.max(1, parseInt(draft, 10) || suggested);
                                    onUpdateStallPrice(listing.itemId, val);
                                  }}
                                  className="lapis-btn px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  تثبيت السعر
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Add from Inventory to Stall */}
                  <div className="pt-2 border-t border-amber-500/20">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h4 className="text-xs font-bold text-amber-300">إضافة بضاعة من حقيبتك إلى البسطة:</h4>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-amber-200/80">السعر الابتدائي:</span>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={stallPriceInput}
                          onChange={(e) => setStallPriceInput(e.target.value)}
                          className="w-20 bg-black/55 border border-amber-500/40 rounded-lg px-2 py-1 text-amber-100 font-bold"
                        />
                        <span className="text-amber-300">درهم</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {sellableItems.map((slot) => {
                        const item = ITEMS[slot.itemId];
                        if (!item) return null;
                        const fair = getDynamicItemPrice(item.basePrice, item.id, todayNews);
                        return (
                          <button
                            key={slot.itemId}
                            onClick={() => {
                              const p = Math.max(1, parseInt(stallPriceInput, 10) || fair);
                              onAddToStall(slot.itemId, p);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/40 text-xs text-amber-100 font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>{item.icon}</span>
                            <span>{item.nameAr}</span>
                            <span className="text-[10px] text-amber-300">(عادل: {fair} د)</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
