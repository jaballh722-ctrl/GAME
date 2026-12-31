import { useEffect, useRef, useState } from 'react';
import { LANDMARK_ZONES } from '../data/gameData';
import { NPCData, PlayerState } from '../types/game';
import { GUARD_BONUS, GUARD_COST_RATE, JOBS, Job, LOANS, ROUTES, todaysEvent } from '../systems/LifeSystems';

interface Props {
  player: PlayerState;
  npcs: NPCData[];
  onClose: () => void;
  onHire: (job: Job) => void;
  onQuit: () => void;
  onShiftDone: (hits: number) => void;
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

function WorkGame({ level, onDone }: { level: number; onDone: (hits: number) => void }) {
  const [pos, setPos] = useState(0);
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const posRef = useRef(0);
  const width = Math.max(10, 24 - level * 2);
  const start = 50 - width / 2;

  useEffect(() => {
    let frame = 0;
    const t0 = performance.now();
    const speed = 0.11 + level * 0.014 + round * 0.012;
    const tick = (t: number) => {
      const v = ((t - t0) * speed) % 200;
      posRef.current = v > 100 ? 200 - v : v;
      setPos(posRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [round, level]);

  const press = () => {
    const ok = posRef.current >= start && posRef.current <= start + width;
    const total = hits + (ok ? 1 : 0);
    if (round >= 4) onDone(total);
    else {
      setHits(total);
      setRound(round + 1);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-sm">اضغط لما المؤشر يكون في المنطقة الخضراء — المحاولة {round + 1}/5 · نجحت {hits}</p>
      <div dir="ltr" className="relative h-8 rounded-lg bg-black/60 overflow-hidden">
        <div className="absolute inset-y-0 bg-emerald-600" style={{ left: `${start}%`, width: `${width}%` }} />
        <div className="absolute inset-y-0 w-1.5 bg-amber-200" style={{ left: `${pos}%` }} />
      </div>
      <button onPointerDown={press} className="brass-btn w-full py-3 rounded-xl font-extrabold">اعمل!</button>
    </div>
  );
}

export function LifePanel(props: Props) {
  const { player: p, npcs } = props;
  const [tab, setTab] = useState<'work' | 'loan' | 'caravan' | 'event' | 'people'>('work');
  const [working, setWorking] = useState(false);
  const event = todaysEvent(p.day);
  const tabs = [
    ['work', 'الشغل'],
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
          <h2 className="font-amiri text-2xl font-bold">ديوان المعيشة · {p.dirhams} درهم</h2>
          <button onClick={props.onClose} className="px-3 py-1 rounded-lg bg-black/40">✕</button>
        </div>
        <div className="flex gap-1 p-2">
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); setWorking(false); }} className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${tab === id ? 'brass-btn' : 'bg-black/35'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto p-3 space-y-2">
          {tab === 'work' && (
            working && p.job ? (
              <WorkGame level={p.challengeLevel} onDone={(h) => { setWorking(false); props.onShiftDone(h); }} />
            ) : p.job ? (
              <div className={card}>
                <p className="font-bold text-sm">{p.job.titleAr} — {p.job.dailyWage} درهم</p>
                <p>المكان: {zoneOf(p.job.zoneId).nameAr} · المهمة: {p.job.taskDescriptionAr}</p>
                {p.life.workDay === p.day ? (
                  <p className="text-emerald-300">خلصت وردية اليوم، ارجع بكرة.</p>
                ) : (
                  <>
                    {!isAt(p, p.job.zoneId) && <p className="text-amber-300">لازم تروح مكان الشغل الأول (شوف الخريطة).</p>}
                    {(p.hour < 6 || p.hour > 19) && <p className="text-amber-300">الوردية من 6 الصبح لحد 7 المغرب.</p>}
                    <button className={btn} disabled={!isAt(p, p.job.zoneId) || p.energy < 25 || p.hour < 6 || p.hour > 19} onClick={() => setWorking(true)}>
                      ابدأ الوردية (-25 طاقة)
                    </button>
                  </>
                )}
                <button className="block text-rose-300 underline" onClick={props.onQuit}>ترك الشغل</button>
              </div>
            ) : (
              JOBS.map((j) => (
                <div key={j.zoneId} className={card}>
                  <p className="font-bold text-sm">{j.title} — {j.wage} درهم/يوم</p>
                  <p>{j.employerName} · {zoneOf(j.zoneId).nameAr} · سمعة {j.minRep}+</p>
                  <button className={btn} disabled={p.reputation < j.minRep} onClick={() => props.onHire(j)}>تقدّم للشغل</button>
                </div>
              ))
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
