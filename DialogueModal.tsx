import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Heart,
  KeyRound,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { DailyNewsItem, NPCData, PlayerState } from './game';
import { evaluateDialogue } from './AIDialogueEngine';

interface DialogueModalProps {
  npc: NPCData;
  player: PlayerState;
  todayNews: DailyNewsItem;
  anthropicApiKey: string;
  onSaveApiKey: (key: string) => void;
  onClose: () => void;
  onTaskAction: (npcId: string, action: 'pickup' | 'deliver') => void;
  onDialogueOutcome: (params: {
    npcId: string;
    playerText: string;
    npcReply: string;
    affectionDelta: number;
    patienceDelta: number;
    reputationDelta: number;
    walkedAway: boolean;
    specialAction?: Awaited<ReturnType<typeof evaluateDialogue>>['specialAction'];
  }) => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  npc,
  player,
  todayNews,
  anthropicApiKey,
  onSaveApiKey,
  onClose,
  onTaskAction,
  onDialogueOutcome,
}) => {
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [showApiField, setShowApiField] = useState(false);
  const [apiDraft, setApiDraft] = useState(anthropicApiKey);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [npc.chatHistory, isThinking]);

  const careerPrompt =
    player.job?.activeTask?.status === 'awaiting_pickup' && player.job.employerId === npc.id
      ? 'استلمت الطرد، أعطني الأمانة'
      : player.job?.activeTask?.status === 'carrying' && player.job.activeTask.targetNpcId === npc.id
      ? 'جئت بالطرد، تفضل استلم الأمانة'
      : player.job?.employerId === npc.id && !player.job.activeTask
      ? 'هل لديك مهمة جديدة لي اليوم؟'
      : null;
  const activeTask = player.job?.activeTask ?? null;
  const taskAction: 'pickup' | 'deliver' | null =
    activeTask && player.job?.employerId === npc.id && activeTask.status === 'awaiting_pickup'
      ? 'pickup'
      : activeTask && activeTask.targetNpcId === npc.id && activeTask.status === 'carrying'
      ? 'deliver'
      : null;

  const quickPrompts = [
    'السلام عليكم ورحمة الله، كيف حالك اليوم؟',
    'هل لديك عمل يومي أو وردية أستطيع القيام بها؟',
    ...(careerPrompt ? [careerPrompt] : []),
    'ما رأيك بأخبار السوق والقوافل اليوم؟',
    npc.eligibleSpouse ? 'أرغب في التقدم لطلب الخطبة بالحلال والاحترام' : 'حدثني عن حكمة الحياة في هذه المدينة',
    'هل من خصم للتجار الأصدقاء؟',
  ];

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? inputText).trim();
    if (!text || isThinking) return;
    setInputText('');
    setIsThinking(true);

    const result = await evaluateDialogue({
      playerText: text,
      npc,
      player,
      todayNews,
      anthropicApiKey,
    });

    setIsThinking(false);
    onDialogueOutcome({
      npcId: npc.id,
      playerText: text,
      npcReply: result.replyAr,
      affectionDelta: result.affectionDelta,
      patienceDelta: result.patienceDelta,
      reputationDelta: result.reputationDelta,
      walkedAway: result.shouldWalkAway,
      specialAction: result.specialAction,
    });
  };

  const relationshipLabel =
    npc.affection >= 75
      ? 'صديق مقرب جداً'
      : npc.affection >= 60
      ? 'صديق موثوق'
      : npc.isEnemy || npc.affection <= 22
      ? 'خصم / عدو'
      : 'معارف محترم';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/55 backdrop-blur-[3px]">
      <div className="islamic-panel w-full max-w-xl rounded-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Header */}
        <div className="islamic-tile-bar px-4 py-3 border-b border-amber-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl border-2 border-amber-400/70 flex items-center justify-center shadow-inner shrink-0"
              style={{ backgroundColor: npc.appearance.robePrimary }}
            >
              <User className="w-6 h-6 text-amber-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-amiri text-xl font-bold text-amber-100 leading-tight">{npc.nameAr}</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300">
                  {npc.personalityAr}
                </span>
              </div>
              <p className="text-xs text-amber-200/75">
                {npc.titleAr} • {npc.age} عاماً • يسكن في {npc.homeNameAr}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowApiField((s) => !s)}
              title="ربط مفتاح Claude API (اختياري)"
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                anthropicApiKey
                  ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-300'
                  : 'border-amber-500/30 bg-black/30 text-amber-300 hover:bg-amber-500/15'
              }`}
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-black/40 border border-amber-500/30 text-amber-200 hover:bg-rose-900/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Claude API Config */}
        {showApiField && (
          <div className="px-4 py-2.5 bg-[#120b07] border-b border-amber-500/25 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-amber-300 font-bold">مفتاح Claude API (اختياري لتوليد حوار ذكاء اصطناعي حي):</span>
            <input
              type="password"
              value={apiDraft}
              onChange={(e) => setApiDraft(e.target.value)}
              placeholder="sk-ant-... (اتركه فارغاً للذكاء المحلي الفوري)"
              className="flex-1 min-w-[180px] bg-black/50 border border-amber-500/35 rounded-lg px-2.5 py-1 text-amber-100 focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={() => {
                onSaveApiKey(apiDraft);
                setShowApiField(false);
              }}
              className="brass-btn px-3 py-1 rounded-lg font-bold cursor-pointer"
            >
              حفظ
            </button>
          </div>
        )}

        {/* Live Social Meters */}
        <div className="px-4 py-2 bg-black/35 border-b border-amber-500/20 grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px]">
          <div>
            <div className="flex items-center justify-between text-amber-100/85 font-semibold">
              <span className="flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-400" /> المودة والاحترام
              </span>
              <span className="text-amber-300 tabular-nums">{Math.round(npc.affection)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-black/60 mt-1 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-emerald-400 to-amber-400 transition-all duration-300"
                style={{ width: `${npc.affection}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-amber-100/85 font-semibold">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" /> الصبر والمزاج
              </span>
              <span className="text-teal-300 tabular-nums">{Math.round(npc.patience)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-black/60 mt-1 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  npc.patience < 35 ? 'bg-rose-500' : 'bg-teal-400'
                }`}
                style={{ width: `${npc.patience}%` }}
              />
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 flex items-center justify-end sm:justify-center">
            <span
              className={`px-2.5 py-1 rounded-full font-bold border ${
                npc.isEnemy
                  ? 'bg-rose-950/70 border-rose-400/50 text-rose-200'
                  : npc.affection >= 60
                  ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200'
                  : 'bg-amber-950/50 border-amber-500/30 text-amber-200'
              }`}
            >
              {relationshipLabel}
            </span>
          </div>
        </div>

        {/* Hygiene Warning if Dirty */}
        {player.hygiene < 30 && (
          <div className="px-4 py-1.5 bg-amber-950/80 border-b border-amber-500/30 text-[11px] text-amber-200 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>تنبيه: نظافتك منخفضة ({Math.round(player.hygiene)}%) — الشخصيات تنفر من رائحة الغبار! زر الحمام العام أو استخدم صابون الزيتون.</span>
          </div>
        )}

        {/* Conversation History */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[210px]">
          {npc.chatHistory.length === 0 && (
            <div className="text-center py-6 px-4 rounded-xl bg-black/25 border border-amber-500/20">
              <MessageSquare className="w-7 h-7 text-amber-400/70 mx-auto mb-2" />
              <p className="font-amiri text-lg text-amber-100">
                توقّف {npc.nameAr} والتفت إليك بانتظار حديثك...
              </p>
              <p className="text-xs text-amber-200/70 mt-1">
                اكتب بحرية باللغة العربية بأسلوب مهذب أو حكيم أو اسأل عن عمل أو تجارة أو خطبة. تذكّر أن الإهانة تُغضبه وتدفعه للانصراف!
              </p>
            </div>
          )}

          {npc.chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'player' ? 'items-start' : 'items-end'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow ${
                  msg.sender === 'player'
                    ? 'bg-[#174a5c]/90 border border-teal-400/35 text-[#f7ecd7]'
                    : msg.sender === 'system'
                    ? 'bg-amber-950/70 border border-amber-400/40 text-amber-200 text-xs text-center mx-auto'
                    : 'bg-[#2b1a10]/95 border border-amber-500/35 text-amber-50'
                }`}
              >
                {msg.sender !== 'system' && (
                  <div className="text-[10px] font-bold text-amber-300/80 mb-1 flex items-center justify-between gap-3">
                    <span>{msg.sender === 'player' ? player.nameAr : npc.nameAr}</span>
                    {msg.moodDelta !== undefined && msg.moodDelta !== 0 && (
                      <span className={msg.moodDelta > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {msg.moodDelta > 0 ? `+${msg.moodDelta} مودة` : `${msg.moodDelta} مودة`}
                      </span>
                    )}
                  </div>
                )}
                <p>{msg.text}</p>
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-end">
              <div className="bg-[#2b1a10] border border-amber-500/30 rounded-2xl px-4 py-2 text-xs text-amber-300 animate-pulse">
                {npc.nameAr} يفكر في الرد...
              </div>
            </div>
          )}
        </div>

        {taskAction && activeTask && (
          <div className="px-4 py-3 bg-emerald-950/45 border-t border-emerald-400/35">
            <div className="text-xs text-emerald-100 mb-2 leading-relaxed">
              <strong className="text-emerald-300">مهمة نشطة: {activeTask.titleAr}</strong>
              <p className="mt-1">{taskAction === 'pickup' ? 'هذا هو صاحب العمل. اضغط لاستلام الأمانة وبدء المهمة.' : activeTask.briefAr}</p>
            </div>
            <button
              onClick={() => onTaskAction(npc.id, taskAction)}
              className="w-full brass-btn py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
            >
              {taskAction === 'pickup' ? '📦 استلام طرد المهمة' : '✅ تنفيذ وتسليم المهمة'}
            </button>
          </div>
        )}

        {/* Quick Prompt Chips */}
        <div className="px-3 py-2 bg-black/35 border-t border-amber-500/20 flex gap-1.5 overflow-x-auto">
          {quickPrompts.map((q) => (
            <button
              key={q}
              disabled={isThinking}
              onClick={() => handleSend(q)}
              className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 transition cursor-pointer flex items-center gap-1"
            >
              {q.includes('عمل') && <Briefcase className="w-3 h-3 text-amber-400" />}
              <span>{q}</span>
            </button>
          ))}
        </div>

        {/* Free-Text Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-[#120a06] border-t border-amber-500/30 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isThinking}
            placeholder={`اكتب رسالتك بحرية إلى ${npc.nameAr}...`}
            className="flex-1 bg-black/55 border border-amber-500/40 rounded-xl px-3.5 py-2.5 text-sm text-[#f7ecd7] placeholder:text-amber-200/40 focus:outline-none focus:border-amber-400"
            autoFocus
          />
          <button
            type="submit"
            disabled={isThinking || !inputText.trim()}
            className="brass-btn px-4 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>إرسال</span>
          </button>
        </form>
      </div>
    </div>
  );
};
