import React from 'react';
import {
  AlertTriangle,
  Briefcase,
  Clock,
  Coins,
  Home,
  ScrollText,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { DailyNewsItem, PlayerState } from '../types/game';

interface CommitmentsModalProps {
  player: PlayerState;
  todayNews: DailyNewsItem;
  pastNews: DailyNewsItem[];
  onClose: () => void;
}

export const CommitmentsModal: React.FC<CommitmentsModalProps> = ({
  player,
  todayNews,
  pastNews,
  onClose,
}) => {
  const remainingShiftHours = player.job
    ? Math.max(0, player.job.shiftEndHour - player.hour)
    : 0;

  const urgentNeeds: { label: string; detail: string; severity: 'high' | 'medium' }[] = [];
  if (player.health < 45) {
    urgentNeeds.push({
      label: 'خطر على الصحة',
      detail: 'صحتك منخفضة! استخدم دواءً عشبيّاً أو زر الحمام العام وتجنب قتال اللصوص قبل العلاج.',
      severity: 'high',
    });
  }
  if (player.hunger < 35) {
    urgentNeeds.push({
      label: 'جوع شديد',
      detail: 'تناول خبزاً أو تمراً أو سمكاً مشوياً من حقيبتك وإلا ستتدهور صحتك سريعاً.',
      severity: 'high',
    });
  }
  if (player.energy < 28) {
    urgentNeeds.push({
      label: 'إرهاق وتعب',
      detail: 'استرح في خان القوافل أو بيتك لتستعيد طاقتك قبل الإغماء.',
      severity: 'medium',
    });
  }
  if (player.hygiene < 35) {
    urgentNeeds.push({
      label: 'نظافة شخصية منخفضة',
      detail: 'سكان المدينة ينفرُون من رائحة العرق؛ استعمل صابون الزيتون أو اغتسل في الحمام العام.',
      severity: 'medium',
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm">
      <div className="islamic-panel w-full max-w-3xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="islamic-tile-bar px-5 py-3.5 border-b border-amber-500/35 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ScrollText className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="font-amiri text-2xl font-bold text-amber-100 leading-none">
                سجل الالتزامات والمسؤوليات
              </h2>
              <p className="text-[11px] text-amber-200/75 mt-1">
                اليوم {player.day} هـ • نقاط السيرة: {player.score} • مستوى صعوبة الحياة: {player.challengeLevel}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-black/40 border border-amber-500/30 text-amber-200 hover:bg-rose-900/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Urgent Personal Needs */}
          {urgentNeeds.length > 0 && (
            <section className="rounded-xl bg-rose-950/45 border border-rose-400/45 p-3.5 space-y-2">
              <h3 className="text-sm font-extrabold text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                احتياجات شخصية عاجلة
              </h3>
              <div className="space-y-1.5">
                {urgentNeeds.map((n) => (
                  <div key={n.label} className="text-xs text-rose-100/90 bg-black/30 rounded-lg px-3 py-2">
                    <strong className="text-rose-300">{n.label}:</strong> {n.detail}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2-Column Grid: Job Shift & Debts/Fines */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Active Job Shift */}
            <div className="rounded-xl bg-black/35 border border-amber-500/30 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-amber-400" />
                  الوظيفة والوردية اليومية
                </h3>
                {player.job && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-400/40 text-emerald-300 font-bold">
                    +{player.job.dailyWage} درهم/يوم
                  </span>
                )}
              </div>

              {player.job ? (
                <div className="space-y-2 text-xs text-amber-100/90">
                  <p className="font-bold text-amber-300 text-sm">{player.job.titleAr}</p>
                  <p className="text-amber-200/75">صاحب العمل: {player.job.employerNameAr}</p>
                  <p>المهمة اليومية: {player.job.taskDescriptionAr}</p>
                  <div className="flex items-center justify-between bg-black/40 rounded-lg px-2.5 py-2 border border-amber-500/20">
                    <span>إنجاز اليوم: <strong className="text-amber-300">{player.job.completedActionsToday}/{player.job.requiredActions}</strong></span>
                    <span className="flex items-center gap-1 text-teal-300">
                      <Clock className="w-3.5 h-3.5" />
                      متبقي {remainingShiftHours.toFixed(1)} ساعة
                    </span>
                  </div>
                  {player.job.consecutiveMissedDays > 0 && (
                    <p className="text-rose-300 font-bold">
                      ⚠️ تحذير: تغيبّت {player.job.consecutiveMissedDays} يوم! الغياب يومين متتاليين يعني الطرد وخسارة السمعة.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-amber-200/70 leading-relaxed">
                  أنت تعمل حراً لنفسك حالياً. يمكنك التحدث إلى الحارث التاجر، ضرّار الحدّاد، منصور الفلّاح، سالم الصياد، أو طريف في الإسطبلات وطلب عمل يومي في الحوار الحر.
                </p>
              )}
            </div>

            {/* Debts, Fines & Upkeep */}
            <div className="rounded-xl bg-black/35 border border-amber-500/30 p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" />
                الديون والغرامات ونفقات المعيشة
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between bg-black/40 rounded-lg px-3 py-2 border border-amber-500/15">
                  <span className="text-amber-100/80">الغرامات المستحقة لدار القضاء:</span>
                  <span className={`font-extrabold ${player.law.finesOwed > 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {player.law.finesOwed} درهم
                  </span>
                </div>
                <div className="flex items-center justify-between bg-black/40 rounded-lg px-3 py-2 border border-amber-500/15">
                  <span className="text-amber-100/80">صيانة البيت والأرض اليومية:</span>
                  <span className="font-bold text-amber-300">
                    {player.marriage.houseUpkeepPerDay + (player.farm.owned ? 3 : 0)} درهم / يوم
                  </span>
                </div>
                <div className="flex items-center justify-between bg-black/40 rounded-lg px-3 py-2 border border-amber-500/15">
                  <span className="text-amber-100/80">حالة الأمن والقانون:</span>
                  <span className={`font-bold ${player.law.wantedLevel > 0 ? 'text-rose-400' : 'text-teal-300'}`}>
                    {player.law.wantedLevel > 0 ? 'مطلوب للعسس!' : 'مواطن صالح'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Property, Farm & Family */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-black/35 border border-amber-500/30 p-4 space-y-2">
              <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-emerald-400" />
                الممتلكات والزراعة
              </h3>
              <div className="text-xs space-y-1.5 text-amber-100/85">
                <p>
                  <strong>صك الأرض الزراعية:</strong>{' '}
                  {player.farm.owned
                    ? `مملوكة — حالة المحصول: ${
                        player.farm.stage === 'empty'
                          ? 'أرض جاهزة للزراعة'
                          : player.farm.stage === 'planted'
                          ? 'تم البذر (تحتاج سقياً)'
                          : player.farm.stage === 'watered'
                          ? 'مسقيّة وتنمو'
                          : 'جاهزة للحصاد! 🌾'
                      }`
                    : 'غير مملوكة (اشترِ صك الأرض بـ 150 درهماً من السوق)'}
                </p>
                <p className="flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-amber-400" />
                  <strong>المسكن:</strong>{' '}
                  {player.marriage.ownsHouse
                    ? 'دار خاصة مملوكة في الحاضرة (راحة مجانية)'
                    : 'النوم في خان القوافل (8 دراهم لليلة)'}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-black/35 border border-amber-500/30 p-4 space-y-2">
              <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-teal-400" />
                الأسرة والبيت
              </h3>
              <div className="text-xs space-y-1.5 text-amber-100/85">
                {player.marriage.spouseNameAr ? (
                  <>
                    <p className="text-emerald-300 font-bold">
                      متزوج من: {player.marriage.spouseNameAr} (يوم الزواج: {player.marriage.weddingDay} هـ)
                    </p>
                    <p className="text-amber-200/75">
                      شريكة حياتك تدير شؤون الدار وتمنحك دفئاً وطاقة إضافية عند العودة للبيت.
                    </p>
                  </>
                ) : player.marriage.engagedToId ? (
                  <p className="text-amber-300 font-bold">
                    مخطوب رسمياً! تحدث مجدداً مع مخطوبتك لإتمام عقد الزواج ووليمة العرس.
                  </p>
                ) : (
                  <p className="text-amber-200/70 leading-relaxed">
                    الأعزب الحرّ. لبناء أسرة محترمة، وطّد صلتك بإحدى بنات المدينة الصالحات (السيدة زهراء أو ليلى أو مريم)، وحسّن سمعتك، وامتلك داراً ومهراً كريماً.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Town Crier Daily News Log */}
          <div className="rounded-xl bg-[#162c35]/55 border border-teal-400/35 p-4 space-y-2">
            <h3 className="text-sm font-extrabold text-amber-200">
              📜 نشرة المنادي اليومية (اقتصاد السوق اليوم {player.day} هـ)
            </h3>
            <p className="font-amiri text-lg text-amber-100 leading-snug">«{todayNews.headlineAr}»</p>
            <p className="text-xs text-teal-200/85">{todayNews.detailAr}</p>

            {pastNews.length > 1 && (
              <div className="pt-2 mt-2 border-t border-teal-400/20 space-y-1">
                <p className="text-[11px] font-bold text-amber-300/80">أخبار الأيام السابقة:</p>
                {pastNews.slice(1, 4).map((n) => (
                  <p key={n.id} className="text-[11px] text-amber-200/65">
                    • اليوم {n.day}: {n.headlineAr}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
