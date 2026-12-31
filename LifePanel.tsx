import { useState } from 'react';
import { LANDMARK_ZONES } from './gameData';
import { NPCData, PlayerState } from './game';
import { GUARD_BONUS, GUARD_COST_RATE, LOANS, ROUTES, todaysEvent } from './LifeSystems';

interface Props {
  player: PlayerState;
  npcs: NPCData[];
  onClose: () => void;
  onBorrow: (i: number) => void;
  onRepay: () => void;
  onCaravan: (i: number, guarded: boolean) => void;
  onEvent: () => void;
}

const zoneOf = (id: string) => LANDMARK_ZONES.find((z) => z.id === id)!;
const isAt = (p: PlayerState, id: string) => {
  const z = zoneOf(id);
  return Math.hypot(p.x - z.x, p.z - z.z) <= z.radius + 3;
};

export function LifePanel(props: Props) {
  const { player: p, npcs } = props;
  const [tab, setTab] = useState<'work' | 'loan' | 'caravan' | 'event' | 'people'>('work');
  const event = todaysEvent(p.day);
  const tabs = [
    ['work', 'مهنتي'],
    ['loan', 'السلف'],
    ['caravan', 'القوافل'],
    ['event', 'الفعاليات'],
    ['people', 'الناس'],
  ] as const;
  const card = 'rounded-xl bg-black/35 border border-amber-500/30 p-3 space-y-2 text-xs';
  const btn = 'brass-btn px-3 py-1.5 rounded-lg font-extrabold disabled:opacity-35';
  const nameOf = (id: string) => npcs.find((n) => n.id === id)?.nameAr ?? '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-black/70">
      <div className="islamic-panel w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-amber-500/30">
          <h2 className="font-amiri text-2xl font-bold">شؤون المعيشة · {p.dirhams} درهم</h2>
          <button onClick={props.onClose} className="px-3 py-1 rounded-lg bg-black/40">✕</button>
        </div>
        <div className="flex gap-1 p-2">
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${tab === id ? 'brass-btn' : 'bg-black/35'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto p-3 space-y-2">
          {tab === 'work' && (
            p.job ? (
              <div className={card}>
                <p className="font-bold text-sm">{p.job.titleAr}</p>
                <p>صاحب العمل: {p.job.employerNameAr}</p>
                <p>المهام المنجزة اليوم: {p.job.dailyTasksCompleted ?? 0}/3</p>
                {p.job.activeTask ? (
                  <>
                    <p className="font-bold text-amber-300">التكليف: {p.job.activeTask.titleAr}</p>
                    <p>{p.job.activeTask.status === 'awaiting_pickup'
                      ? `ارجع إلى ${p.job.employerNameAr} واطلب استلام الطرد.`
                      : `سلّم الطرد إلى ${p.job.activeTask.targetNpcNameAr} في ${p.job.activeTask.targetZoneAr}.`}</p>
                  </>
                ) : (
                  <p>تحدث إلى صاحب العمل واطلب مهمة جديدة. المكافأة تُدفع بعد تسليم الأمانة.</p>
                )}
              </div>
            ) : (
              <div className={card}>
                <p className="font-bold text-sm">لا تعمل لدى أحد حالياً.</p>
                <p>اقترب من الحرفيين وأصحاب المتاجر وتحدث معهم لطلب وظيفة. كل العروض والمهام تتم عبر الحوار.</p>
              </div>
            )
          )}

          {tab === 'loan' && (
            p.life.loan ? (
              <div className={card}>
                <p>عليك دين {p.life.loan.repay} درهم، آخر موعد يوم {p.life.loan.dueDay}. التأخير يضر سمعتك ويجيب العسس.</p>
                <button className={btn} disabled={p.dirhams < p.life.loan.repay} onClick={props.onRepay}>سدّد الدين</button>
              </div>
            ) : (
              LOANS.map((l, i) => (
                <div key={l.amount} className={card}>
                  <p>استلف {l.amount} درهم وترجّع {l.repay} خلال {l.days} أيام (سمعة {l.minRep}+)</p>
                  <button className={btn} disabled={p.reputation < l.minRep} onClick={() => props.onBorrow(i)}>استلف</button>
                </div>
              ))
            )
          )}

          {tab === 'caravan' && (
            <>
              {p.life.caravans.map((c) => (
                <p key={c.id} className="text-xs text-teal-300">🐪 {ROUTES.find((r) => r.id === c.routeId)?.name} ترجع يوم {c.returnDay}</p>
              ))}
              {ROUTES.map((r, i) => {
                const guarded = Math.round(r.cost * (1 + GUARD_COST_RATE));
                return (
                  <div key={r.id} className={card}>
                    <p className="font-bold text-sm">{r.name}</p>
                    <p>{r.days} أيام · العائد ×{r.mult} · فرصة الوصول {Math.round(r.chance * 100)}% (بالحرس {Math.round((r.chance + GUARD_BONUS) * 100)}%)</p>
                    <div className="flex gap-2">
                      <button className={btn} disabled={p.dirhams < r.cost || p.life.caravans.length >= 2} onClick={() => props.onCaravan(i, false)}>بدون حرس ({r.cost})</button>
                      <button className={btn} disabled={p.dirhams < guarded || p.life.caravans.length >= 2} onClick={() => props.onCaravan(i, true)}>بحرس ({guarded})</button>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'event' && (
            <div className={card}>
              <p className="font-bold text-sm">فعالية اليوم: {event.name}</p>
              <p>{event.text} المكان: {zoneOf(event.zoneId).nameAr}</p>
              <p>التكلفة {event.cost} درهم و{event.energy} طاقة</p>
              {!isAt(p, event.zoneId) && <p className="text-amber-300">روح للمكان عشان تشارك.</p>}
              <button className={btn} disabled={!isAt(p, event.zoneId) || p.life.eventDay === p.day || p.dirhams < event.cost || p.energy < event.energy} onClick={props.onEvent}>
                {p.life.eventDay === p.day ? 'شاركت اليوم' : 'شارك'}
              </button>
            </div>
          )}

          {tab === 'people' && npcs.filter((n) => n.relations?.length).map((n) => (
            <div key={n.id} className="text-xs bg-black/30 rounded-lg p-2">
              <strong>{n.nameAr}</strong> ({n.personalityAr}) — {n.relations!.map((r) => `${r.kind}: ${nameOf(r.id)}`).join('، ')}
              <span className="text-amber-300"> · الآن: {n.activityAr ?? 'في شغله'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
