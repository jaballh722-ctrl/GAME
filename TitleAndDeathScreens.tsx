import React, { useState } from 'react';
import { Compass, Keyboard, Play, RotateCcw, ShieldAlert, Smartphone, Sparkles } from 'lucide-react';
import { PlayerState } from '../types/game';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedPlayerName?: string;
  onStartNew: (nameAr: string, originAr: string) => void;
  onContinueSaved: () => void;
}

const ORIGINS = [
  { titleAr: 'تاجر قوافل متجول', desc: 'خبير بالطرق والأسعار، يطمح لفتح بسطته وتجارة الحرير والتوابل.' },
  { titleAr: 'حرفي حدّاد طموح', desc: 'يعشق صوت السندان وصهر الحديد لصناعة السيوف والقناديل.' },
  { titleAr: 'طالب علم وأدب', desc: 'يقصد دار الحكمة والجامع الكبير طلباً للمعرفة والوقار.' },
  { titleAr: 'مزارع ورحّالة حرّ', desc: 'يحلم بامتلاك صك أرض خصبة وبناء دار هادئة قرب الواحة.' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedPlayerName,
  onStartNew,
  onContinueSaved,
}) => {
  const [nameAr, setNameAr] = useState('ابن كثير الرحّالة');
  const [selectedOrigin, setSelectedOrigin] = useState(ORIGINS[0].titleAr);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-gradient-to-t from-[#120a06]/90 via-[#120a06]/55 to-[#120a06]/70 backdrop-blur-[2px]">
      <div className="islamic-panel w-full max-w-2xl max-h-[94vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-amber-500/50">
        {/* Top Ornamental Banner */}
        <div className="islamic-tile-bar px-4 sm:px-6 py-3.5 sm:py-5 text-center border-b border-amber-500/35 relative shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-[11px] font-bold text-amber-300 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>العالم الإسلامي القديم • عام 360 هـ (القرن العاشر الميلادي)</span>
          </div>
          <h1 className="font-amiri text-4xl sm:text-5xl font-bold text-amber-100 tracking-wide drop-shadow">
            دروب القوافل <span className="text-amber-400">3D</span>
          </h1>
          <p className="text-xs sm:text-sm text-amber-200/85 mt-1.5 max-w-lg mx-auto">
            محاكاة حياة واقعية مفتوحة العالم بلا أهداف مفروضة — اصنع مصيرك كتاجراً أو مزارعاً أو حدّاداً أو عالماً في حاضرة نابضة بالحياة والعدل.
          </p>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {hasSavedGame && (
            <button
              onClick={onContinueSaved}
              className="brass-btn w-full py-3 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>متابعة سيرة المحفوظة: {savedPlayerName || 'رحّالة الحاضرة'}</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-amber-300 mb-1.5">اسم شخصيتك في الحاضرة:</label>
              <input
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                maxLength={28}
                className="w-full bg-black/50 border border-amber-500/40 rounded-xl px-3.5 py-2.5 text-sm text-amber-100 focus:outline-none focus:border-amber-300"
                placeholder="اكتب اسمك العربي..."
              />
            </div>
            <div className="rounded-xl bg-black/35 border border-teal-400/30 p-2.5 text-[11px] text-teal-100/90 flex flex-col justify-center gap-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span>واقعية صارمة وموت نهائي (Permadeath):</span>
              </div>
              <p className="text-amber-200/75 leading-snug">
                احذر الجوع الشديد، الجروح المهملة، وقطاع الطرق خارج الأسوار ليلاً، واحترم قانون القاضي والعسس.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-300 mb-1.5">خلفية سيرتك (حرية كاملة في اللعب):</label>
            <div className="grid grid-cols-2 gap-2">
              {ORIGINS.map((o) => {
                const active = selectedOrigin === o.titleAr;
                return (
                  <button
                    key={o.titleAr}
                    onClick={() => setSelectedOrigin(o.titleAr)}
                    className={`text-right rounded-xl p-2.5 border transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-black/35 border-amber-500/20 text-amber-200/80 hover:border-amber-500/45'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-amber-300">{o.titleAr}</div>
                    <div className="text-[10px] opacity-80 mt-0.5 leading-snug">{o.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls Quick Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] bg-black/35 rounded-xl p-3 border border-amber-500/20">
            <div className="flex items-start gap-2 text-amber-100/85">
              <Keyboard className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300">لوحة المفاتيح والفأرة:</strong> WASD للحركة، Shift للركض، سحب الفأرة لتدوير الكاميرا، E أو 1/2/3 للتفاعل، I للحقيبة، C للالتزامات.
              </div>
            </div>
            <div className="flex items-start gap-2 text-amber-100/85">
              <Smartphone className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-teal-300">شاشات اللمس والجوال:</strong> ذراعان افتراضيان (الحركة والكاميرا) مع أزرار تفاعل ديناميكية (كلّم / تفاعل / اضرب).
              </div>
            </div>
          </div>

          <button
            onClick={() => onStartNew(nameAr.trim() || 'ابن كثير الرحّالة', selectedOrigin)}
            className="w-full py-3 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer lapis-btn shadow-xl"
          >
            <Compass className="w-5 h-5 text-amber-300" />
            <span>{hasSavedGame ? 'بدء حياة جديدة من الصفر' : 'ادخل حاضرة القوافل (ابدأ رحلتك)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PermadeathScreenProps {
  player: PlayerState;
  deathReasonAr: string;
  onRestartFresh: () => void;
}

export const PermadeathScreen: React.FC<PermadeathScreenProps> = ({
  player,
  deathReasonAr,
  onRestartFresh,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c0605]/92 backdrop-blur-md">
      <div className="islamic-panel w-full max-w-lg rounded-3xl overflow-hidden border border-rose-500/50 text-center">
        <div className="px-6 py-5 bg-gradient-to-b from-rose-950/75 to-transparent border-b border-rose-500/35">
          <p className="font-amiri text-lg text-rose-300">﴿ كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ ﴾</p>
          <h2 className="font-amiri text-4xl font-bold text-amber-100 mt-1">انطوت صحيفة السيرة</h2>
          <p className="text-sm text-rose-200 mt-1 font-semibold">{player.nameAr} — {player.originAr}</p>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-rose-950/45 border border-rose-400/35 p-3.5 text-xs text-rose-100 leading-relaxed">
            <strong>سبب الوفاة:</strong> {deathReasonAr}
            <br />
            <span className="text-amber-200/75 text-[11px]">
              (الموت النهائي مفعّل — تم مسح المدخرات والأرض والممتلكات والعلاقات بالكامل لبدء قدر جديد من الصفر.)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-black/45 border border-amber-500/25 p-3">
              <div className="text-amber-400/80 text-[11px]">الأيام المعيشة</div>
              <div className="text-xl font-extrabold text-amber-100 mt-0.5">{player.daysSurvived}</div>
            </div>
            <div className="rounded-xl bg-black/45 border border-amber-500/25 p-3">
              <div className="text-amber-400/80 text-[11px]">نقاط السيرة</div>
              <div className="text-xl font-extrabold text-amber-300 mt-0.5">{player.score}</div>
            </div>
            <div className="rounded-xl bg-black/45 border border-amber-500/25 p-3">
              <div className="text-amber-400/80 text-[11px]">مستوى الصعوبة</div>
              <div className="text-xl font-extrabold text-teal-300 mt-0.5">{player.challengeLevel}</div>
            </div>
          </div>

          <button
            onClick={onRestartFresh}
            className="brass-btn w-full py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بدء سيرة جديدة كشخصية جديدة</span>
          </button>
        </div>
      </div>
    </div>
  );
};
