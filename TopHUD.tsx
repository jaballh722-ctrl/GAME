import React from 'react';
import {
  AlertTriangle,
  Backpack,
  Coins,
  Droplets,
  Flame,
  Heart,
  ScrollText,
  ShieldAlert,
  Star,
  Trophy,
  Utensils,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { PlayerState, WeatherType } from '../types/game';

interface TopHUDProps {
  player: PlayerState;
  activeWeather: WeatherType;
  muted: boolean;
  onToggleMute: () => void;
  onOpenInventory: () => void;
  onOpenCommitments: () => void;
}

function formatHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getTimePeriodAr(hour: number): string {
  if (hour >= 5 && hour < 8.5) return 'الفجر والصباح';
  if (hour >= 8.5 && hour < 12) return 'الضحى';
  if (hour >= 12 && hour < 16) return 'الظهيرة';
  if (hour >= 16 && hour < 19) return 'العصر والغروب';
  return 'الليل';
}

function getWeatherLabelAr(w: WeatherType): string {
  if (w === 'sandstorm') return '🌪️ عاصفة رملية';
  if (w === 'breeze') return '🍃 نسيم لطيف';
  if (w === 'golden_haze') return '🌤️ غبار ذهبي';
  return '☀️ صحو';
}

export const TopHUD: React.FC<TopHUDProps> = ({
  player,
  activeWeather,
  muted,
  onToggleMute,
  onOpenInventory,
  onOpenCommitments,
}) => {
  const urgentCommitments =
    (player.job ? 1 : 0) +
    (player.law.finesOwed > 0 ? 1 : 0) +
    (player.hunger < 30 ? 1 : 0) +
    (player.hygiene < 30 ? 1 : 0) +
    (player.health < 40 ? 1 : 0) +
    (player.marriage.ownsHouse ? 1 : 0);

  const stats = [
    { label: 'الصحة', value: Math.round(player.health), color: 'bg-rose-500', icon: Heart },
    { label: 'الطاقة', value: Math.round(player.energy), color: 'bg-amber-400', icon: Zap },
    { label: 'الجوع', value: Math.round(player.hunger), color: 'bg-orange-500', icon: Utensils },
    { label: 'النظافة', value: Math.round(player.hygiene), color: 'bg-teal-400', icon: Droplets },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-30 pointer-events-none p-2 sm:p-2.5">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Core Survival Bars */}
        <div className="pointer-events-auto islamic-panel rounded-xl px-2.5 py-1.5 flex items-center gap-2.5 sm:gap-3.5">
          {stats.map((st) => {
            const Icon = st.icon;
            const low = st.value < 28;
            return (
              <div key={st.label} className="flex flex-col min-w-[56px] sm:min-w-[74px]">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
                  <span className={`flex items-center gap-1 ${low ? 'text-rose-300 animate-pulse' : 'text-amber-100/90'}`}>
                    <Icon className="w-3 h-3" />
                    <span className="hidden md:inline">{st.label}</span>
                  </span>
                  <span className="text-amber-200 tabular-nums">{st.value}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden mt-0.5 border border-white/10">
                  <div
                    className={`h-full ${st.color} transition-all duration-300`}
                    style={{ width: `${Math.max(0, Math.min(100, st.value))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Economy, Reputation, Legacy Score & Challenge Level */}
        <div className="pointer-events-auto islamic-panel rounded-xl px-3 py-1.5 flex items-center gap-3 text-xs font-bold">
          <div className="flex items-center gap-1 text-amber-300" title="الدراهم الفضية">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="tabular-nums">{player.dirhams}</span>
            <span className="text-[11px] text-amber-200/80">درهم</span>
          </div>

          <div className="h-4 w-px bg-amber-500/25" />

          <div className="flex items-center gap-1 text-teal-300" title="السمعة في المدينة">
            <Star className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline text-[11px] text-teal-100/80">السمعة:</span>
            <span className="tabular-nums">{Math.round(player.reputation)}</span>
          </div>

          <div className="h-4 w-px bg-amber-500/25" />

          <div className="flex items-center gap-1 text-amber-200" title="نقاط السيرة ومستوى صعوبة الحياة">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="tabular-nums">{player.score}</span>
            <span className="px-1.5 py-0.5 rounded bg-crimson-btn text-[10px] text-amber-100 bg-[#8f222e] border border-amber-400/40">
              مستوى {player.challengeLevel}
            </span>
          </div>
        </div>

        {/* Time, Day, Audio, Commitments & Inventory */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="islamic-panel rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs font-bold">
            <span className="text-amber-300">اليوم {player.day} هـ</span>
            <span className="text-amber-100/50">|</span>
            <span className="tabular-nums text-[#f7ecd7]">{formatHour(player.hour)}</span>
            <span className="hidden lg:inline text-[10px] text-teal-300">({getTimePeriodAr(player.hour)})</span>
            <span className="hidden xl:inline text-[10px] text-amber-200/80">{getWeatherLabelAr(activeWeather)}</span>
          </div>

          <button
            onClick={onOpenCommitments}
            className="lapis-btn rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 relative cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-amber-300" />
            <span>الالتزامات</span>
            {urgentCommitments > 0 && (
              <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-rose-600 border border-amber-200 text-[10px] flex items-center justify-center font-extrabold">
                {urgentCommitments}
              </span>
            )}
          </button>

          <button
            onClick={onOpenInventory}
            className="brass-btn rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
            <span>حقيبتي</span>
          </button>

          <button
            onClick={onToggleMute}
            title={muted ? 'تشغيل الصوت والموسيقى' : 'كتم الصوت'}
            className="islamic-panel rounded-xl p-2 text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Contextual Status Strips: Wanted Alert / Active Job Shift / Mounted Status */}
      <div className="max-w-[1440px] mx-auto mt-1.5 flex flex-wrap items-center justify-center gap-2 pointer-events-none">
        {player.law.wantedLevel > 0 && (
          <div className="pointer-events-auto px-3.5 py-1 rounded-full bg-rose-950/95 border border-rose-400 text-rose-100 text-xs font-extrabold flex items-center gap-2 shadow-lg animate-pulse">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>مطلوب للعدالة! العسس يلاحقونك — سلم نفسك في دار القضاء أو اهرب!</span>
          </div>
        )}
        {player.job && (
          <div className="px-3 py-0.5 rounded-full bg-[#19100a]/85 border border-amber-500/35 text-[11px] text-amber-200 font-semibold flex items-center gap-1.5">
            <Flame className="w-3 h-3 text-orange-400" />
            <span>
              عملك: {player.job.titleAr} ({player.job.completedActionsToday}/{player.job.requiredActions}) • أجر {player.job.dailyWage} درهم
            </span>
            {player.job.consecutiveMissedDays > 0 && (
              <span className="text-rose-300 flex items-center gap-0.5 font-bold">
                <AlertTriangle className="w-3 h-3" /> إنذار غياب!
              </span>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
