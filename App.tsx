import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Gamepad2,
  Hand,
  MessageSquare,
  Scale,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  createInitialNPCs,
  createInitialPlayer,
  INITIAL_NEWS,
  ITEMS,
} from './gameData';
import {
  DailyNewsItem,
  LandmarkZone,
  NearbyInteraction,
  NPCData,
  PlayerState,
  WeatherType,
} from './game';
import { GameEngine } from './GameEngine';
import { DailyNewsEngine } from './DailyNewsEngine';
import { evaluateDialogue } from './AIDialogueEngine';
import { soundEngine } from './SoundEngine';
import { LifePanel } from './LifePanel';
import { GUARD_BONUS, GUARD_COST_RATE, LOANS, ROUTES, todaysEvent } from './LifeSystems';
import { TopHUD } from './TopHUD';
import { MiniMap } from './MiniMap';
import { DialogueModal } from './DialogueModal';
import { InventoryModal } from './InventoryModal';
import { CommitmentsModal } from './CommitmentsModal';
import { ZoneActionModal } from './ZoneActionModal';
import { TouchControls } from './TouchControls';
import { PermadeathScreen, TitleScreen } from './TitleAndDeathScreens';
import { careerForRole, getDailyCareerTasks, type CareerTask } from './CareerTaskSystem';

const SAVE_KEY = 'douroub_al_qawafil_360ah_v2';


interface SavedBundle {
  player: PlayerState;
  npcs: NPCData[];
  todayNews: DailyNewsItem;
  pastNews: DailyNewsItem[];
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const newsEngineRef = useRef(new DailyNewsEngine());

  // Game lifecycle
  const [started, setStarted] = useState(false);
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [savedName, setSavedName] = useState<string | undefined>(undefined);

  // Authoritative Game State
  const [player, setPlayer] = useState<PlayerState>(() => createInitialPlayer());
  const [npcs, setNpcs] = useState<NPCData[]>(() => createInitialNPCs());
  const [todayNews, setTodayNews] = useState<DailyNewsItem>(INITIAL_NEWS);
  const [pastNews, setPastNews] = useState<DailyNewsItem[]>([INITIAL_NEWS]);
  const [activeWeather, setActiveWeather] = useState<WeatherType>('clear');

  // Live HUD & Proximity
  const [nearbyInteractions, setNearbyInteractions] = useState<NearbyInteraction[]>([]);
  const [currentZoneNameAr, setCurrentZoneNameAr] = useState('السوق المسقوف');
  const [muted, setMuted] = useState(false);
  const [touchMode, setTouchMode] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 820)
  );

  // Active Modals & Narrative Alerts
  const [activeDialogueNpcId, setActiveDialogueNpcId] = useState<string | null>(null);
  const [inventoryTab, setInventoryTab] = useState<'bag' | 'stall' | null>(null);
  const [commitmentsOpen, setCommitmentsOpen] = useState(false);
  const [lifeOpen, setLifeOpen] = useState(false);
  const [activeZoneModalId, setActiveZoneModalId] = useState<string | null>(null);
  const [crierBanner, setCrierBanner] = useState<{ titleAr: string; bodyAr: string } | null>(null);
  const [toasts, setToasts] = useState<
    { id: string; titleAr: string; messageAr: string; tone: 'gold' | 'emerald' | 'crimson' | 'lapis' }[]
  >([]);

  // Optional Claude API Key for live AI dialogue
  const [anthropicApiKey, setAnthropicApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('douroub_claude_key') || '';
    } catch {
      return '';
    }
  });

  // Refs for fresh state inside Three.js callbacks & timers
  const playerRef = useRef(player);
  const npcsRef = useRef(npcs);
  const todayNewsRef = useRef(todayNews);
  const startedRef = useRef(started);
  const activeModalRef = useRef(false);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);
  useEffect(() => {
    npcsRef.current = npcs;
  }, [npcs]);
  useEffect(() => {
    todayNewsRef.current = todayNews;
  }, [todayNews]);
  useEffect(() => {
    startedRef.current = started;
  }, [started]);
  useEffect(() => {
    const modalOpen =
      Boolean(activeDialogueNpcId) ||
      Boolean(inventoryTab) ||
      commitmentsOpen ||
      lifeOpen ||
      Boolean(activeZoneModalId) ||
      player.law.inTrial ||
      player.law.inPrison;
    activeModalRef.current = modalOpen;
    engineRef.current?.setPaused(modalOpen);
  }, [activeDialogueNpcId, inventoryTab, commitmentsOpen, lifeOpen, activeZoneModalId, player.law.inTrial, player.law.inPrison]);

  // Check existing saved game on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed: SavedBundle = JSON.parse(raw);
        if (parsed?.player && parsed.player.health > 0) {
          setHasSavedGame(true);
          setSavedName(parsed.player.nameAr);
        }
      }
    } catch {
      // Ignore corrupt save
    }
  }, []);

  const pushToast = useCallback(
    (titleAr: string, messageAr: string, tone: 'gold' | 'emerald' | 'crimson' | 'lapis' = 'gold') => {
      const id = `t_${Date.now()}_${Math.random()}`;
      setToasts((prev) => [{ id, titleAr, messageAr, tone }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5200);
    },
    []
  );

  const addItemToInventory = (inv: PlayerState['inventory'], itemId: string, qty = 1) => {
    const existing = inv.find((s) => s.itemId === itemId);
    if (existing) {
      return inv.map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity + qty } : s));
    }
    return [...inv, { itemId, quantity: qty }];
  };

  const removeItemFromInventory = (inv: PlayerState['inventory'], itemId: string, qty = 1) => {
    return inv
      .map((s) => (s.itemId === itemId ? { ...s, quantity: Math.max(0, s.quantity - qty) } : s))
      .filter((s) => s.quantity > 0);
  };

  // Permadeath Handler
  const triggerPermadeath = useCallback((reasonAr: string) => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setActiveDialogueNpcId(null);
    setInventoryTab(null);
    setCommitmentsOpen(false);
      setLifeOpen(false);
    setActiveZoneModalId(null);
    setPlayer((p) => ({ ...p, health: 0 }));
    pushToast('انطوت صحيفة السيرة', reasonAr, 'crimson');
  }, [pushToast]);

  // Dawn / New Day Progression Handler (News + Economy + Job Evaluation + Farm Growth + Upkeep)
  const advanceToNextDawn = useCallback(() => {
    const cur = playerRef.current;
    const nextDay = cur.day + 1;
    const nextChallenge = Math.min(10, 1 + Math.floor(cur.score / 160) + Math.floor(nextDay / 3));
    const nextNews = newsEngineRef.current.generateNewsForDay(nextDay, nextChallenge);

    setTodayNews(nextNews);
    setPastNews((prev) => [nextNews, ...prev].slice(0, 12));
    setActiveWeather(nextNews.weatherHint);
    engineRef.current?.setWeather(nextNews.weatherHint);

    soundEngine.playCrierChime();
    setCrierBanner({
      titleAr: `📜 نداء المنادي عند الفجر — اليوم ${nextDay} هـ (${nextNews.categoryAr})`,
      bodyAr: `${nextNews.headlineAr}. ${nextNews.detailAr}`,
    });

    // Work is contract-based now; no button or automatic shift payout.
    // Keep unfinished deliveries in progress, and refresh the three daily contracts at dawn.
    let jobMsg = '';
    let jobRepDelta = 0;
    let jobScoreDelta = 0;

    setPlayer((prev) => {
      let nextJob = prev.job ? { ...prev.job } : null;
      if (nextJob && nextJob.dailyTaskDay !== nextDay) {
        nextJob.dailyTaskDay = nextDay;
        nextJob.dailyTaskIds = [];
        nextJob.dailyTasksCompleted = 0;
      }

      // Farm overnight growth
      const nextFarm = { ...prev.farm };
      if (nextFarm.owned && nextFarm.stage === 'watered') {
        nextFarm.stage = 'grown';
      }

      // Daily land & house upkeep
      const upkeep = prev.marriage.houseUpkeepPerDay + (prev.farm.owned ? 3 : 0);
      const spouseEnergyBonus = prev.marriage.spouseId ? 18 : 0;

      return {
        ...prev,
        day: nextDay,
        daysSurvived: prev.daysSurvived + 1,
        hour: 6.0,
        energy: Math.min(100, prev.energy + 55 + spouseEnergyBonus),
        hunger: Math.max(0, prev.hunger - (8 + nextChallenge)),
        dirhams: Math.max(0, prev.dirhams - upkeep - 5),
        reputation: Math.max(0, Math.min(100, prev.reputation + jobRepDelta)),
        score: prev.score + jobScoreDelta + 25,
        challengeLevel: nextChallenge,
        job: nextJob,
        farm: nextFarm,
        stall: { ...prev.stall, customerCountToday: 0 },
      };
    });

    if (jobMsg) {
      pushToast('تقرير الوردية اليومية', jobMsg, jobRepDelta > 0 ? 'emerald' : 'crimson');
    }

    // Caravans return and debts fall due
    const life = cur.life;
    const back = life.caravans.filter((c) => c.returnDay <= nextDay);
    let income = 0;
    back.forEach((c) => {
      const route = ROUTES.find((r) => r.id === c.routeId)!;
      const ok = Math.random() < c.chance;
      if (ok) income += Math.round(c.invested * route.mult);
      pushToast(ok ? 'وصلت القافلة 🐪' : 'خبر سيئ 🐪', ok ? `${route.name} عادت بربح ${Math.round(c.invested * route.mult)} درهم.` : `${route.name} نهبها قطاع الطرق وضاع مالك.`, ok ? 'emerald' : 'crimson');
    });
    const late = life.loan ? nextDay - life.loan.dueDay : 0;
    if (late > 0) pushToast('دين متأخر ⚠️', late > 2 ? 'الصرّاف أبلغ العسس!' : 'سدّد دينك، سمعتك تتراجع.', 'crimson');
    setPlayer((p) => ({
      ...p,
      dirhams: p.dirhams + income,
      reputation: Math.max(0, p.reputation - (late > 0 ? 8 : 0)),
      law: late === 3 ? { ...p.law, wantedLevel: 2, finesOwed: p.law.finesOwed + 40 } : p.law,
      life: { ...p.life, caravans: p.life.caravans.filter((c) => c.returnDay > nextDay) },
    }));

    // Rival enemies spread rumors lowering reputation
    setNpcs((prevNpcs) =>
      prevNpcs.map((n) => {
        if (n.role === 'bandit') return n;
        const healthReset = n.health <= 0 ? n.maxHealth : n.health;
        const rumorDrop = n.isEnemy ? -3 : 0;
        return {
          ...n,
          health: healthReset,
          reputationDropApplied: undefined,
          ...(rumorDrop ? {} : {}),
        } as NPCData;
      })
    );

    const enemyCount = npcsRef.current.filter((n) => n.isEnemy && n.role !== 'bandit').length;
    if (enemyCount > 0) {
      setPlayer((p) => ({ ...p, reputation: Math.max(0, p.reputation - enemyCount * 2) }));
    }
  }, [pushToast]);

  // Guard Catch -> Qadi Trial
  const handleGuardCatch = useCallback(() => {
    if (playerRef.current.law.inTrial || playerRef.current.law.inPrison) return;
    setActiveDialogueNpcId(null);
    setActiveZoneModalId(null);
    setInventoryTab(null);
    soundEngine.playGuardWhistle();
    setPlayer((p) => ({
      ...p,
      law: {
        ...p.law,
        inTrial: true,
      },
    }));
  }, []);

  // Mount Three.js WebGL GameEngine once
  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new GameEngine(mountRef.current, {
      onInteractNPC: (npcId) => {
        soundEngine.unlock();
        setActiveDialogueNpcId(npcId);
      },
      onInteractZone: (zone: LandmarkZone) => {
        soundEngine.unlock();
        if (zone.id === 'player_stall') {
          setInventoryTab('stall');
        } else {
          setActiveZoneModalId(zone.id);
        }
      },
      onPetCat: (catNameAr) => {
        setPlayer((p) => ({
          ...p,
          energy: Math.min(100, p.energy + 5),
          score: p.score + 10,
        }));
        pushToast('رفق بالحيوان 🐱', `داعبت ${catNameAr} فخرخر بسعادة! (+5 طاقة، +10 نقاط سيرة)`, 'emerald');
      },
      onNpcStrikeResult: (res) => {
        // Severe consequences: reputation drops, wanted level triggers City Watch!
        setPlayer((p) => {
          const nextHp = Math.max(0, p.health - res.damageToPlayer);
          if (nextHp <= 0) {
            setTimeout(() => triggerPermadeath(`قُتلت في شجار عنيف بعد الاعتداء على ${res.npcNameAr}.`), 100);
          }
          return {
            ...p,
            health: nextHp,
            reputation: Math.max(0, p.reputation - (res.npcDefeated ? 25 : 14)),
            law: {
              ...p.law,
              wantedLevel: 2,
              finesOwed: p.law.finesOwed + (res.npcDefeated ? 80 : 45),
              pendingCharges: [...p.law.pendingCharges, `الاعتداء على ${res.npcNameAr}`],
            },
          };
        });
        engine.setWantedLevel(2);

        if (res.npcDefeated) {
          pushToast(
            'جريمة اعتداء خطيرة!',
            `أسقطت ${res.npcNameAr} أرضاً! سمعتك هبطت بشدة والعسس يلاحقونك الآن!`,
            'crimson'
          );
        } else if (res.npcFoughtBack) {
          pushToast(
            'مقاومة شرسة!',
            `${res.npcNameAr} ردّ عليك الضربة وأصابك! العسس في طريقهم للقبض عليك!`,
            'crimson'
          );
        } else {
          pushToast(
            'صراخ في الأزقة!',
            `هرب ${res.npcNameAr} يصرخ طالباً النجدة! العسس يطاردونك الآن!`,
            'crimson'
          );
        }

        // Sync injured/fleeing state back to React NPC list
        setNpcs((prev) =>
          prev.map((n) => {
            const rt = engine['npcRuntime'].get(n.id);
            if (!rt) return n;
            return {
              ...n,
              health: rt.data.health,
              affection: rt.data.affection,
              isEnemy: rt.data.isEnemy,
              isFighting: rt.data.isFighting,
              isFleeing: rt.data.isFleeing,
            };
          })
        );
      },
      onGuardCatchPlayer: () => {
        handleGuardCatch();
      },
      onBanditAttackPlayer: (damage, attackerNameAr) => {
        setPlayer((p) => {
          const nextHp = Math.max(0, p.health - damage);
          if (nextHp <= 0) {
            setTimeout(
              () =>
                triggerPermadeath(
                  `لقيت حتفك متأثراً بجراحك في مواجهة ${attackerNameAr}${
                    Math.abs(p.x) > 62 || Math.abs(p.z) > 62 ? ' خارج أسوار المدينة' : ''
                  }.`
                ),
              100
            );
          }
          return { ...p, health: nextHp };
        });
        pushToast('خطر الموت!', `هاجمك ${attackerNameAr} وتسبب لك بـ ${damage} ضرر! دافع عن نفسك أو اهرب داخل الأسوار!`, 'crimson');
      },
      onProximityChange: (nearby, zoneName) => {
        setNearbyInteractions(nearby);
        setCurrentZoneNameAr(zoneName);
      },
      onPlayerMoveSync: (x, z, rotY, dt, isSprinting, isMoving) => {
        const cur = playerRef.current;
        if (!startedRef.current || cur.health <= 0 || cur.law.inPrison || cur.law.inTrial) return;

        const diffMult = 1 + (cur.challengeLevel - 1) * 0.14;
        const hoursDelta = dt * 0.036; // ~27s per in-game hour
        const newHour = cur.hour + hoursDelta;
        const dayPassed = newHour >= 24;

        const hungerDrain = (isMoving ? (isSprinting ? 0.8 : 0.42) : 0.18) * dt * diffMult;
        const energyDrain = (isMoving ? (isSprinting ? 1.5 : 0.45) : -0.08) * dt * diffMult;
        const hygieneDrain = (isMoving ? (isSprinting ? 0.38 : 0.16) : 0.05) * dt * diffMult;

        const nextHunger = Math.max(0, cur.hunger - hungerDrain);
        const nextEnergy = Math.max(0, Math.min(100, cur.energy - energyDrain));
        const nextHygiene = Math.max(0, cur.hygiene - hygieneDrain);

        // Starvation drains health realistically
        const starvationDmg = nextHunger <= 0.5 ? 1.8 * dt * diffMult : 0;
        const nextHealth = Math.max(0, cur.health - starvationDmg);

        if (nextHealth <= 0) {
          triggerPermadeath('توفيت بسبب الجوع الشديد والإعياء الطويل دون طعام أو علاج.');
          return;
        }

        // Rare controlled greeting from a close friend or spouse (no spam!)
        if (Math.random() < dt * 0.008) {
          const friend = npcsRef.current.find(
            (n) =>
              (n.isFriend || n.id === cur.marriage.spouseId) &&
              Math.hypot(n.x - x, n.z - z) < 6.5
          );
          if (friend) {
            pushToast(
              `${friend.nameAr} يلوّح لك 👋`,
              friend.id === cur.marriage.spouseId
                ? `«أهلاً بعودتك إلى الدار يا زوجي العزيز، أتمنى لك يوماً مباركاً!»`
                : `«السلام عليكم يا صديقي ${cur.nameAr}! السوق نشيط اليوم، مرّ عليّ متى شئت.»`,
              'lapis'
            );
          }
        }

        setPlayer((prev) => ({
          ...prev,
          x,
          z,
          rotationY: rotY,
          health: nextHealth,
          hunger: nextHunger,
          energy: nextEnergy,
          hygiene: nextHygiene,
          hour: dayPassed ? 0.05 : newHour,
          daysSurvived: dayPassed ? prev.daysSurvived + 1 : prev.daysSurvived,
        }));

        if (dayPassed) {
          advanceToNextDawn();
        }
      },
      onArcheryResult: (points, hitLabelAr) => {
        if (points > 0) {
          setPlayer((p) => ({
            ...p,
            energy: Math.max(0, p.energy - 4),
            reputation: Math.min(100, p.reputation + (points >= 50 ? 3 : 1)),
            score: p.score + points,
            archeryBestScore: Math.max(p.archeryBestScore, points),
          }));
          pushToast('إصابة في ميدان الرماية! 🏹', hitLabelAr, 'emerald');
        } else {
          setPlayer((p) => ({ ...p, energy: Math.max(0, p.energy - 4) }));
          pushToast('تدريب الرماية 🏹', hitLabelAr, 'gold');
        }
      },
    });

    engine.setTitleOrbit(true);
    engine.syncNPCs(npcsRef.current);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [advanceToNextDawn, handleGuardCatch, pushToast, triggerPermadeath]);

  // Keep engine visuals synchronized with state
  useEffect(() => {
    engineRef.current?.syncPlayerVisuals(player);
    engineRef.current?.setWantedLevel(player.law.wantedLevel);
  }, [player]);

  useEffect(() => {
    engineRef.current?.syncNPCs(npcs);
  }, [npcs]);

  useEffect(() => {
    engineRef.current?.syncFarmVisuals(player.farm);
  }, [player.farm]);

  useEffect(() => {
    engineRef.current?.syncPlayerStallVisuals(player.stall.listings);
  }, [player.stall.listings]);

  // Auto-save living chronicle periodically
  useEffect(() => {
    if (!started || player.health <= 0) return;
    const timer = window.setInterval(() => {
      try {
        const bundle: SavedBundle = {
          player: playerRef.current,
          npcs: npcsRef.current,
          todayNews: todayNewsRef.current,
          pastNews,
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(bundle));
      } catch {
        // storage full or disabled
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [started, pastNews, player.health]);

  // Start / Continue handlers
  const handleStartNew = (nameAr: string, originAr: string) => {
    soundEngine.unlock();
    const freshPlayer = createInitialPlayer(nameAr, originAr);
    const freshNpcs = createInitialNPCs();
    setPlayer(freshPlayer);
    setNpcs(freshNpcs);
    setTodayNews(INITIAL_NEWS);
    setPastNews([INITIAL_NEWS]);
    setActiveWeather('clear');
    setStarted(true);
    setHasSavedGame(false);
    engineRef.current?.setTitleOrbit(false);
    engineRef.current?.teleportPlayer(freshPlayer.x, freshPlayer.z);
    engineRef.current?.syncNPCs(freshNpcs);
    engineRef.current?.syncFarmVisuals(freshPlayer.farm);
    engineRef.current?.syncPlayerStallVisuals([]);
    engineRef.current?.setWeather('clear');
    setCrierBanner({
      titleAr: '📜 نداء المنادي — صباح اليوم الأول (360 هـ)',
      bodyAr: `${INITIAL_NEWS.headlineAr}. ${INITIAL_NEWS.detailAr}`,
    });
    pushToast('أهلاً بك في حاضرة القوافل!', 'اقترب من السوق المسقوف أو الجامع الكبير وتفاعل بحرية تامة.', 'gold');
  };

  const handleContinueSaved = () => {
    soundEngine.unlock();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed: SavedBundle = JSON.parse(raw);
      setPlayer(parsed.player);
      setNpcs(parsed.npcs);
      setTodayNews(parsed.todayNews);
      setPastNews(parsed.pastNews || [parsed.todayNews]);
      setActiveWeather(parsed.todayNews.weatherHint || 'clear');
      setStarted(true);
      engineRef.current?.setTitleOrbit(false);
      engineRef.current?.teleportPlayer(parsed.player.x, parsed.player.z);
      engineRef.current?.syncNPCs(parsed.npcs);
      engineRef.current?.syncFarmVisuals(parsed.player.farm);
      engineRef.current?.syncPlayerStallVisuals(parsed.player.stall.listings);
      engineRef.current?.setWeather(parsed.todayNews.weatherHint || 'clear');
      pushToast('عوداً حميداً!', `تم استئناف سيرة ${parsed.player.nameAr} في اليوم ${parsed.player.day} هـ.`, 'emerald');
    } catch {
      handleStartNew('ابن كثير الرحّالة', 'تاجر قوافل متجول');
    }
  };

  // Global Keyboard Shortcuts (E, 1, 2, 3, I, C, M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started || player.health <= 0) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'KeyM') {
      const m = soundEngine.toggleMute();
      setMuted(m);
      return;
    }
    if (e.code === 'Escape') {
      setActiveDialogueNpcId(null);
      setInventoryTab(null);
      setCommitmentsOpen(false);
      setLifeOpen(false);
      setActiveZoneModalId(null);
      return;
    }
    if (e.code === 'KeyI') {
      setInventoryTab((cur) => (cur ? null : 'bag'));
      return;
    }
    if (e.code === 'KeyJ') {
      setLifeOpen((cur) => !cur);
      return;
    }
    if (e.code === 'KeyC') {
      setCommitmentsOpen((cur) => !cur);
      return;
    }

    if (activeModalRef.current) return;

    const nearNpc = nearbyInteractions.find((i) => i.type === 'npc');
    const nearCat = nearbyInteractions.find((i) => i.type === 'cat');
    const nearZone = nearbyInteractions.find((i) => i.type === 'zone');

    if (e.code === 'Digit1' || e.code === 'KeyE') {
      if (nearNpc) setActiveDialogueNpcId(nearNpc.id);
      else if (nearZone) {
        if (nearZone.id === 'player_stall') setInventoryTab('stall');
        else setActiveZoneModalId(nearZone.id);
      } else if (nearCat) engineRef.current?.triggerCatPet(nearCat.id);
    } else if (e.code === 'Digit2') {
      if (nearNpc) engineRef.current?.triggerPlayerStrike(nearNpc.id);
      else if (nearZone) {
        if (nearZone.id === 'player_stall') setInventoryTab('stall');
        else setActiveZoneModalId(nearZone.id);
      } else if (nearCat) engineRef.current?.triggerCatPet(nearCat.id);
    } else if (e.code === 'Digit3') {
      if (nearZone) {
        if (nearZone.id === 'player_stall') setInventoryTab('stall');
        else setActiveZoneModalId(nearZone.id);
      }
    }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, player.health, nearbyInteractions]);

  // Direct, deterministic career-task interaction (does not depend on AI wording).
  const handleTaskAction = (npcId: string, action: 'pickup' | 'deliver') => {
    const current = playerRef.current;
    const job = current.job;
    const task = job?.activeTask;
    if (!job || !task) {
      pushToast('لا توجد مهمة نشطة', 'اطلب تكليفاً جديداً من صاحب عملك أولاً.', 'gold');
      return;
    }

    if (action === 'pickup') {
      if (npcId !== job.employerId || task.status !== 'awaiting_pickup') {
        pushToast('لا يمكن استلام الطرد', 'ارجع إلى صاحب العمل المحدد في بطاقة المهمة.', 'crimson');
        return;
      }
      setPlayer((p) => {
        const currentTask = p.job?.activeTask;
        if (!p.job || !currentTask || currentTask.status !== 'awaiting_pickup' || p.job.employerId !== npcId) return p;
        return {
          ...p,
          inventory: addItemToInventory(p.inventory, 'career_parcel', 1),
          job: { ...p.job, activeTask: { ...currentTask, status: 'carrying' } },
        };
      });
      setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
        ...n,
        chatHistory: [...n.chatHistory, {
          id: `task_pickup_${Date.now()}`,
          sender: 'npc' as const,
          text: `هذا هو الطرد المختوم الخاص بتكليف «${task.titleAr}». احمله الآن إلى ${task.targetNpcNameAr} في ${task.targetZoneAr}، ثم اضغط زر تنفيذ وتسليم المهمة عند مقابلته.`,
          timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        }],
      }));
      pushToast('استلمت طرد المهمة 📦', `تمت إضافته إلى حقيبتك. الوجهة: ${task.targetNpcNameAr} — ${task.targetZoneAr}. افتح حواره لإتمام المهمة.`, 'emerald');
      soundEngine.playCoins();
      return;
    }

    if (npcId !== task.targetNpcId || task.status !== 'carrying') {
      pushToast('المستلم غير صحيح', `سلّم الطرد إلى ${task.targetNpcNameAr} فقط.`, 'crimson');
      return;
    }

    const parcelExists = current.inventory.some((slot) => slot.itemId === 'career_parcel' && slot.quantity > 0);
    if (!parcelExists) {
      pushToast('الطرد غير موجود', 'ارجع إلى صاحب العمل واستلم طرد هذه المهمة أولاً.', 'crimson');
      return;
    }
    const reward = task.reward;
    setPlayer((p) => {
      const currentTask = p.job?.activeTask;
      const parcel = p.inventory.find((slot) => slot.itemId === 'career_parcel' && slot.quantity > 0);
      if (!p.job || !currentTask || currentTask.status !== 'carrying' || currentTask.targetNpcId !== npcId || !parcel) return p;
      return {
        ...p,
        inventory: removeItemFromInventory(p.inventory, 'career_parcel', 1),
        dirhams: p.dirhams + currentTask.reward,
        reputation: Math.min(100, p.reputation + 3),
        score: p.score + currentTask.reward * 2,
        energy: Math.max(0, p.energy - 4),
        job: {
          ...p.job,
          activeTask: null,
          dailyTasksCompleted: (p.job.dailyTaskDay === p.day ? p.job.dailyTasksCompleted ?? 0 : 0) + 1,
          dailyTaskDay: p.day,
        },
      };
    });
    if (reward <= 0) {
      pushToast('تعذّر إتمام المهمة', 'تأكد أنك استلمت طرد المهمة من صاحب العمل قبل الوصول إلى المستفيد.', 'crimson');
      return;
    }

    const eventText = task.eventAr || `استلم ${task.targetNpcNameAr} الأمانة «${task.titleAr}» وتأكد من اكتمالها.`;
    setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
      ...n,
      chatHistory: [...n.chatHistory, {
        id: `task_event_${Date.now()}`,
        sender: 'npc' as const,
        text: eventText,
        timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      }],
    }));
    soundEngine.playCoins();
    soundEngine.playCelebration();
    pushToast('اكتمل الحدث والمهمة بنجاح! 🎉', `${eventText} حصلت على ${reward} درهماً وسمعة ونقاطاً إضافية.`, 'emerald');
  };

  // Dialogue Outcome Handler (Real Social Impact, Walk-Away, Hiring, Marriage, Haggling)
  const handleDialogueOutcome: React.ComponentProps<typeof DialogueModal>['onDialogueOutcome'] = ({
    npcId,
    playerText,
    npcReply,
    affectionDelta,
    patienceDelta,
    reputationDelta,
    walkedAway,
    specialAction,
  }) => {
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    const currentPlayer = playerRef.current;
    const currentJob = currentPlayer.job;
    const normalizedPlayerText = playerText.trim().toLowerCase();
    const asksForTask = ['مهمة جديدة', 'مهمة', 'تكليف', 'عمل إضافي', 'شغل اليوم'].some((word) => normalizedPlayerText.includes(word));
    const asksForPickup = ['استلمت الطرد', 'استلم الطرد', 'أعطني الطرد', 'هات الطرد', 'استلام الأمانة'].some((word) => normalizedPlayerText.includes(word));
    const asksForDelivery = ['جئت بالطرد', 'سلمت الأمانة', 'تفضل الأمانة', 'استلم الطلبية', 'هذه الأمانة'].some((word) => normalizedPlayerText.includes(word));
    let taskIntent: 'offer' | 'pickup' | 'deliver' | 'limit' | null = null;
    let taskToOffer: CareerTask | null = null;
    let taskRecipient: NPCData | null = null;
    let taskCareerId: ReturnType<typeof careerForRole> = currentJob?.careerId ?? 'merchant';
    let effectiveNpcReply = npcReply;

    if (!walkedAway && currentJob) {
      const activeTask = currentJob.activeTask ?? null;
      if (activeTask?.status === 'awaiting_pickup' && npcId === currentJob.employerId) {
        if (asksForPickup) {
          taskIntent = 'pickup';
          effectiveNpcReply = `حسنًا يا ${currentPlayer.nameAr}، هذا طرد العمل المختوم. احمله بأمانة إلى ${activeTask.targetNpcNameAr} في ${activeTask.targetZoneAr}، وعد إليّ بعد التسليم إن أردت تكليفًا آخر.`;
        } else {
          effectiveNpcReply = `لديك تكليف قائم بالفعل: «${activeTask.titleAr}». ارجع إليّ واطلب استلام الطرد، ثم أوصله إلى ${activeTask.targetNpcNameAr}.`;
        }
      } else if (activeTask?.status === 'carrying' && npcId === activeTask.targetNpcId) {
        if (asksForDelivery) {
          taskIntent = 'deliver';
          effectiveNpcReply = `وصلت الأمانة سليمة، أحسنت يا ${currentPlayer.nameAr}. هذا أجرك المتفق عليه وقدره ${activeTask.reward} درهمًا.`;
        } else {
          effectiveNpcReply = `أرى أنك تحمل طردًا مختومًا. هل جئت لتسليم أمانة ${activeTask.titleAr}؟ أخبرني أنك جئت بالطرد.`;
        }
      } else if (npcId === currentJob.employerId && !activeTask && asksForTask) {
        const employer = npcsRef.current.find((n) => n.id === npcId);
        taskCareerId = currentJob.careerId ?? careerForRole(employer?.role ?? 'merchant');
        const usedToday = currentJob.dailyTaskDay === currentPlayer.day ? currentJob.dailyTaskIds ?? [] : [];
        taskToOffer = getDailyCareerTasks(taskCareerId, currentPlayer.day, 3).find((task) => !usedToday.includes(task.id)) ?? null;
        if (taskToOffer) {
          const zoneToWorkId: Record<string, string> = {
            'السوق المسقوف': 'souk', 'الورشة': 'forge', 'خان القوافل': 'khan',
            'المزرعة': 'farm', 'بوابة المدينة': 'souk', 'دار الحكمة': 'library',
            'الإسطبل': 'stables', 'البيوت': 'home', 'السبيل': 'mosque', 'ساحة الحرفيين': 'souk',
          };
          const candidates = npcsRef.current.filter((n) => n.id !== npcId && !['bandit', 'guard', 'qadi'].includes(n.role));
          const preferred = candidates.filter((n) => n.workZoneId === zoneToWorkId[taskToOffer!.targetZoneAr]);
          const pool = preferred.length ? preferred : candidates;
          const seed = [...taskToOffer.id].reduce((sum, char) => sum + char.charCodeAt(0), currentPlayer.day);
          taskRecipient = pool.length ? pool[seed % pool.length] : null;
           if (taskRecipient) {
             const recipientZone = LANDMARK_ZONES.find((zone) => zone.id === taskRecipient!.workZoneId);
             if (recipientZone) taskToOffer = { ...taskToOffer!, targetZoneAr: recipientZone.nameAr };
           }
           if (taskRecipient) {
             const recipientZone = LANDMARK_ZONES.find((zone) => zone.id === taskRecipient!.workZoneId);
             if (recipientZone) taskToOffer = { ...taskToOffer!, targetZoneAr: recipientZone.nameAr };
           }
          if (taskRecipient) {
            taskIntent = 'offer';
            effectiveNpcReply = `لديّ لك تكليف اليوم: «${taskToOffer.titleAr}». عليك استلام الطرد مني أولًا، ثم إيصاله إلى ${taskRecipient.nameAr} في ${taskToOffer.targetZoneAr}. أجر المهمة ${taskToOffer.reward} درهمًا، ولا تُدفع المكافأة إلا بعد تسليم الأمانة.`;
          } else {
            taskIntent = 'limit';
            effectiveNpcReply = 'لا أجد من يستلم هذه الأمانة الآن. عد إليّ لاحقًا.';
          }
        } else {
          taskIntent = 'limit';
          effectiveNpcReply = 'أحسنت في عملك اليوم؛ أنجزت المهام الثلاث المتاحة لهذا اليوم. عد إليّ بعد الفجر لتكليفات جديدة.';
        }
      }
    }

    setNpcs((prev) =>
      prev.map((n) => {
        if (n.id !== npcId) return n;
        const nextAff = Math.max(0, Math.min(100, n.affection + affectionDelta));
        const nextPat = Math.max(0, Math.min(100, n.patience + patienceDelta));
        const nextHistory = [
          ...n.chatHistory,
          { id: `m_${Date.now()}_p`, sender: 'player' as const, text: playerText, timestamp: nowTime },
          {
            id: `m_${Date.now()}_n`,
            sender: 'npc' as const,
            text: effectiveNpcReply,
            timestamp: nowTime,
            moodDelta: affectionDelta,
          },
        ];
        if (walkedAway) {
          nextHistory.push({
            id: `m_${Date.now()}_sys`,
            sender: 'system' as const,
            text: `أنهى ${n.nameAr} الحديث بنفسه وانصرف عنك غاضباً!`,
            timestamp: nowTime,
          });
        }
        return {
          ...n,
          affection: nextAff,
          patience: nextPat,
          isFriend: nextAff >= 62,
          isEnemy: nextAff <= 22,
          secretTipShared: n.secretTipShared || specialAction?.type === 'share_tip',
          walkAwayUntilHour: walkedAway ? playerRef.current.hour + 2.5 : n.walkAwayUntilHour,
          chatHistory: nextHistory,
        };
      })
    );

    // Apply Reputation, Score & Special Actions
    if (specialAction?.type === 'stall_buy') {
      const item = ITEMS[specialAction.itemId];
      soundEngine.playCoins();
      setPlayer((p) => {
        const nextListings = p.stall.listings
          .map((l) =>
            l.itemId === specialAction.itemId ? { ...l, quantity: Math.max(0, l.quantity - 1) } : l
          )
          .filter((l) => l.quantity > 0);
        return {
          ...p,
          dirhams: p.dirhams + specialAction.offeredPrice,
          reputation: Math.min(100, p.reputation + 2),
          score: p.score + specialAction.offeredPrice,
          stall: {
            ...p.stall,
            listings: nextListings,
            totalEarned: p.stall.totalEarned + specialAction.offeredPrice,
            customerCountToday: p.stall.customerCountToday + 1,
          },
        };
      });
      pushToast('تم البيع من بسطتك! 💰', `اشترى الزبون ${item?.nameAr ?? ''} مقابل ${specialAction.offeredPrice} درهماً!`, 'emerald');
    } else {
      setPlayer((p) => ({
        ...p,
        reputation: Math.max(0, Math.min(100, p.reputation + reputationDelta)),
        score: p.score + (affectionDelta > 0 ? 8 : 0),
        activeTipAr: specialAction?.type === 'share_tip' ? specialAction.tipAr : p.activeTipAr,
      }));
    }

    if (taskIntent === 'offer' && taskToOffer && taskRecipient) {
      setPlayer((p) => {
        if (!p.job || p.job.activeTask) return p;
        const used = p.job.dailyTaskDay === p.day ? p.job.dailyTaskIds ?? [] : [];
        if (used.length >= 3) return p;
        return {
          ...p,
          job: {
            ...p.job,
            careerId: taskCareerId,
            activeTask: {
              taskId: taskToOffer!.id,
              titleAr: taskToOffer!.titleAr,
              briefAr: taskToOffer!.briefAr,
              itemAr: taskToOffer!.itemAr,
              eventAr: taskToOffer!.eventAr,
              targetNpcId: taskRecipient!.id,
              targetNpcNameAr: taskRecipient!.nameAr,
              targetZoneAr: taskToOffer!.targetZoneAr,
              reward: taskToOffer!.reward,
              status: 'awaiting_pickup',
              acceptedDay: p.day,
            },
            dailyTaskDay: p.day,
            dailyTaskIds: [...used, taskToOffer!.id],
            dailyTasksCompleted: p.job.dailyTaskDay === p.day ? p.job.dailyTasksCompleted ?? 0 : 0,
          },
        };
      });
      pushToast('تكليف جديد 📦', `استلم الطرد من ${currentJob?.employerNameAr} ثم أوصله إلى ${taskRecipient.nameAr}. المكافأة: ${taskToOffer.reward} درهم.`, 'gold');
    } else if (taskIntent === 'pickup') {
      setPlayer((p) => {
        const job = p.job;
        if (!job?.activeTask || job.activeTask.status !== 'awaiting_pickup' || job.employerId !== npcId) return p;
        return {
          ...p,
          inventory: addItemToInventory(p.inventory, 'career_parcel', 1),
          job: { ...job, activeTask: { ...job.activeTask, status: 'carrying' } },
        };
      });
      pushToast('استلمت الأمانة 📦', 'أُضيف طرد العمل إلى حقيبتك. سلّمه إلى الشخص المحدد لتحصل على أجرك.', 'emerald');
    } else if (taskIntent === 'deliver') {
      let deliveredReward = 0;
      setPlayer((p) => {
        const job = p.job;
        const active = job?.activeTask;
        const parcel = p.inventory.find((slot) => slot.itemId === 'career_parcel' && slot.quantity > 0);
        if (!job || !active || active.status !== 'carrying' || active.targetNpcId !== npcId || !parcel) return p;
        deliveredReward = active.reward;
        return {
          ...p,
          inventory: removeItemFromInventory(p.inventory, 'career_parcel', 1),
          dirhams: p.dirhams + active.reward,
          reputation: Math.min(100, p.reputation + 2),
          score: p.score + active.reward * 2,
          energy: Math.max(0, p.energy - 6),
          job: {
            ...job,
            activeTask: null,
            dailyTasksCompleted: (job.dailyTaskDay === p.day ? job.dailyTasksCompleted ?? 0 : 0) + 1,
            dailyTaskDay: p.day,
          },
        };
      });
      if (deliveredReward > 0) {
        soundEngine.playCoins();
        pushToast('تم تسليم المهمة بنجاح!', `استلم المستفيد الأمانة وربحت ${deliveredReward} درهمًا (+سمعة ونقاط سيرة).`, 'emerald');
      } else {
        pushToast('تعذّر التسليم', 'تأكد أنك تحمل طرد المهمة الصحيح قبل التسليم.', 'crimson');
      }
    } else if (taskIntent === 'limit') {
      pushToast('لا توجد مهمة متاحة', effectiveNpcReply, 'gold');
    }

    if (specialAction?.type === 'offer_job') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      if (npc) {
        setPlayer((p) => ({
          ...p,
          job: {
            employerId: npc.id,
            employerNameAr: npc.nameAr,
            titleAr: npc.jobTitleAr || 'مساعد عمل',
            zoneId: npc.workZoneId,
            dailyWage: specialAction.wage,
            taskDescriptionAr:
              npc.role === 'blacksmith'
                ? 'صهر وطرْق المعادن في حدادة المدينة'
                : npc.role === 'farmer'
                ? 'سقي وخدمة الأرض في المزرعة الخصبة'
                : npc.role === 'fisherman'
                ? 'صيد الأسماك من بحيرة المدينة'
                : npc.role === 'stablemaster'
                ? 'رعاية الخيول والإبل في الإسطبلات'
                : 'ترتيب وتحميل صناديق التوابل في السوق المسقوف',
            requiredActions: 1,
            completedActionsToday: 0,
            shiftEndHour: 19,
            consecutiveMissedDays: 0,
            totalShiftsCompleted: 0,
            careerId: careerForRole(npc.role),
            activeTask: null,
            dailyTaskIds: [],
            dailyTaskDay: p.day,
            dailyTasksCompleted: 0,
          },
        }));
        soundEngine.playCoins();
        pushToast('تم توظيفك! 💼', `التحقت بعمل لدى ${npc.nameAr}. تحدث معه واطلب تكليفك الأول؛ الأجر يُدفع عند تسليم المهمة.`, 'emerald');
      }
    } else if (specialAction?.type === 'share_tip') {
      pushToast('سرّ تجاري من صديق 🤝', specialAction.tipAr, 'lapis');
    } else if (specialAction?.type === 'trade_discount') {
      pushToast('خصم الأصدقاء 🏷️', 'منحك صديقك خصماً 15% في السوق المسقوف اليوم!', 'emerald');
    } else if (specialAction?.type === 'accept_engagement') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      if (npc) {
        soundEngine.playCelebration();
        setPlayer((p) => ({
          ...p,
          marriage: { ...p.marriage, engagedToId: npc.id },
        }));
        pushToast('تمت الخطبة المباركة! 💍', `وافقت ${npc.nameAr} وأهلها على خطبتك! تحدث معها مجدداً لإتمام عقد الزواج ووليمة العرس.`, 'gold');
      }
    } else if (specialAction?.type === 'start_marriage') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      if (npc) {
        const mahar = npc.maharRequired ?? 100;
        soundEngine.playCelebration();
        setPlayer((p) => ({
          ...p,
          dirhams: Math.max(0, p.dirhams - mahar),
          reputation: Math.min(100, p.reputation + 12),
          score: p.score + 180,
          marriage: {
            ...p.marriage,
            spouseId: npc.id,
            spouseNameAr: npc.nameAr,
            weddingDay: p.day,
          },
        }));
        pushToast('ألف مبروك الزواج المبارك! 🎉', `تم عقد قرانك على ${npc.nameAr} وإقامة وليمة العرس بحضرة أهل الحاضرة (+180 نقطة سيرة)!`, 'emerald');
      }
    } else if (specialAction?.type === 'alert_guard') {
      setPlayer((p) => ({
        ...p,
        law: { ...p.law, wantedLevel: Math.max(1, p.law.wantedLevel) },
      }));
      pushToast('بلاغ للعسس!', 'أبلغت الشخصية حرس المدينة عن سلوكك الوقح!', 'crimson');
    } else if (specialAction?.type === 'request_loan') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      if (npc) {
        const available = npc.walletBalance ?? (npc.role === 'merchant' || npc.role === 'innkeeper' ? 180 : npc.role === 'blacksmith' || npc.role === 'apothecary' ? 100 : 45);
        const requested = Math.max(1, Math.min(100, specialAction.amount));
        if (npc.affection < 35 || (npc.loanOutstanding ?? 0) > 0 || available < requested) {
          pushToast('تعذّر الحصول على السلفة', npc.affection < 35 ? 'لا يثق بك بما يكفي لإقراضك الآن.' : (npc.loanOutstanding ?? 0) > 0 ? 'لديك دين سابق لهذه الشخصية؛ سدّده أولاً.' : 'ليس معه مال كافٍ لإقراضك.', 'crimson');
        } else {
          setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
            ...n,
            walletBalance: available - requested,
            loanOutstanding: (n.loanOutstanding ?? 0) + requested,
          }));
          setPlayer((p) => ({ ...p, dirhams: p.dirhams + requested }));
          soundEngine.playCoins();
          pushToast('تمت السلفة 💰', `أقرضك ${npc.nameAr} مبلغ ${requested} درهماً. تذكّر أن تردّه إليه لاحقاً.`, 'emerald');
        }
      }
    } else if (specialAction?.type === 'repay_loan') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      const debt = npc?.loanOutstanding ?? 0;
      const requested = specialAction.amount > 0 ? specialAction.amount : debt;
      const paid = Math.min(debt, requested, currentPlayer.dirhams);
      if (!npc || debt <= 0 || paid <= 0) {
        pushToast('لا يوجد سداد ممكن', debt <= 0 ? 'لا يوجد دين مسجل لهذه الشخصية.' : 'ليس معك مال كافٍ للسداد.', 'gold');
      } else {
        setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
          ...n,
          walletBalance: (n.walletBalance ?? 0) + paid,
          loanOutstanding: Math.max(0, (n.loanOutstanding ?? 0) - paid),
        }));
        setPlayer((p) => ({ ...p, dirhams: p.dirhams - paid }));
        soundEngine.playCoins();
        pushToast('تم سداد الدين', `أعدت إلى ${npc.nameAr} مبلغ ${paid} درهماً.`, 'emerald');
      }
    } else if (specialAction?.type === 'give_money') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      const amount = Math.max(0, Math.min(500, specialAction.amount));
      if (!npc || amount <= 0) {
        pushToast('حدد مبلغاً أولاً', 'اذكر كم درهماً تريد أن تعطيه لهذه الشخصية.', 'gold');
      } else if (currentPlayer.dirhams < amount) {
        pushToast('لا تملك هذا المبلغ', `معك ${currentPlayer.dirhams} درهماً فقط.`, 'crimson');
      } else {
        setPlayer((p) => ({ ...p, dirhams: p.dirhams - amount }));
        setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
          ...n,
          walletBalance: (n.walletBalance ?? (n.role === 'merchant' || n.role === 'innkeeper' ? 180 : 45)) + amount,
          affection: Math.min(100, n.affection + (amount >= 20 ? 5 : 2)),
        }));
        soundEngine.playCoins();
        pushToast('وصلت الهدية 💝', `أعطيت ${npc.nameAr} مبلغ ${amount} درهماً.`, 'emerald');
      }
    } else if (specialAction?.type === 'request_food') {
      const npc = npcsRef.current.find((n) => n.id === npcId);
      const food = ITEMS[specialAction.itemId];
      if (npc && food) {
        const wallet = npc.walletBalance ?? (npc.role === 'innkeeper' || npc.role === 'merchant' || npc.role === 'farmer' || npc.role === 'fisherman' ? 100 : 25);
        const price = npc.affection >= 65 ? 0 : food.basePrice;
        if (wallet < price) {
          pushToast('ليس لديه طعام فائض', `${npc.nameAr} لا يستطيع توفير ${food.nameAr} الآن.`, 'gold');
        } else if (price > 0 && currentPlayer.dirhams < price) {
          pushToast('لا تملك ثمن الطعام', `ثمن ${food.nameAr} هو ${price} دراهم.`, 'crimson');
        } else {
          setNpcs((prev) => prev.map((n) => n.id !== npcId ? n : {
            ...n,
            walletBalance: Math.max(0, (n.walletBalance ?? wallet) - price),
            affection: price === 0 ? Math.min(100, n.affection + 2) : n.affection,
          }));
          setPlayer((p) => ({
            ...p,
            dirhams: p.dirhams - price,
            inventory: addItemToInventory(p.inventory, food.id, 1),
          }));
          if (price > 0) soundEngine.playCoins();
          pushToast(price === 0 ? 'ضيافة كريمة 🍞' : 'اشتريت الطعام 🍞', `${npc.nameAr} أعطاك ${food.nameAr}${price > 0 ? ` مقابل ${price} دراهم` : ' مجاناً تقديراً لصداقتك'}.`, 'emerald');
        }
      }
    }

    if (walkedAway) {
      window.setTimeout(() => {
        setActiveDialogueNpcId(null);
      }, 1750);
    }
  };

  // Spawn Real AI Souk Customer to Inspect & Haggle at Player Stall!
  const handleSpawnStallCustomer = async () => {
    const listing = player.stall.listings[0];
    if (!listing) return;
    const customerNpc = npcsRef.current.find((n) => n.role === 'citizen' || n.role === 'merchant') || npcsRef.current[0];
    if (!customerNpc) return;

    setInventoryTab(null);
    // Move customer right next to player stall
    const updatedNpcs = npcsRef.current.map((n) =>
      n.id === customerNpc.id ? { ...n, x: 9.2, z: 3.4 } : n
    );
    setNpcs(updatedNpcs);

    const item = ITEMS[listing.itemId];
    const greetingText = `يا أهل السوق، أرى على بسطتكم «${item?.nameAr}» بسعر ${listing.customPrice} درهماً! ${
      listing.customPrice > (item?.basePrice ?? 20) * 1.55
        ? 'أليس هذا السعر مبالغاً فيه يا صاحبي؟ خفّض لي قليلاً!'
        : 'سلعة جميلة وسعرها مغرٍ، هل تحدثني عنها لنتمم البيع؟'
    }`;

    const evalRes = await evaluateDialogue({
      playerText: 'أهلاً بك في بسطتي، تفقد البضاعة بنفسك!',
      npc: customerNpc,
      player,
      todayNews,
      isStallCustomer: true,
      stallListingItemId: listing.itemId,
      stallListingPrice: listing.customPrice,
      anthropicApiKey,
    });

    // Append customer's real inspection & haggle prompt into chat so player can negotiate live!
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    setNpcs((prev) =>
      prev.map((n) =>
        n.id === customerNpc.id
          ? {
              ...n,
              chatHistory: [
                ...n.chatHistory,
                {
                  id: `stall_intro_${Date.now()}`,
                  sender: 'npc',
                  text: greetingText,
                  timestamp: nowTime,
                },
              ],
            }
          : n
      )
    );
    if (evalRes.specialAction?.type === 'stall_buy') {
      handleDialogueOutcome({
        npcId: customerNpc.id,
        playerText: `سعري هو ${listing.customPrice} درهماً، تفضل بالسلعة!`,
        npcReply: evalRes.replyAr,
        affectionDelta: evalRes.affectionDelta,
        patienceDelta: evalRes.patienceDelta,
        reputationDelta: evalRes.reputationDelta,
        walkedAway: evalRes.shouldWalkAway,
        specialAction: evalRes.specialAction,
      });
    } else {
      pushToast('زبون يتفقد بسطتك! ⚖️', greetingText, 'gold');
    }
    setActiveDialogueNpcId(customerNpc.id);
  };

  // Qadi Trial Verdicts
  const handleTrialPayFine = () => {
    const fine = Math.max(35, player.law.finesOwed);
    soundEngine.playCoins();
    setPlayer((p) => ({
      ...p,
      x: -20,
      z: -22,
      dirhams: Math.max(0, p.dirhams - fine),
      law: {
        wantedLevel: 0,
        pendingCharges: [],
        finesOwed: 0,
        inTrial: false,
        inPrison: false,
        prisonDaysRemaining: 0,
        prisonTotalDays: 0,
      },
    }));
    pushToast('حكم القاضي عثمان ⚖️', `دفعت الغرامة (${fine} درهم) وأُغلقت قضيتك أمام العدالة.`, 'gold');
  };

  const handleTrialAcceptPrison = () => {
    setPlayer((p) => ({
      ...p,
      x: -37,
      z: -16,
      reputation: Math.max(0, p.reputation - 12),
      law: {
        ...p.law,
        wantedLevel: 0,
        inTrial: false,
        inPrison: true,
        prisonDaysRemaining: 2,
        prisonTotalDays: 2,
      },
    }));
    setActiveZoneModalId('prison');
    pushToast('حكم بالسجن ⛓️', 'أصدر القاضي عثمان بحبسك يومين في سجن المدينة تأديباً لك.', 'crimson');
  };

  const handleServePrisonDay = () => {
    setPlayer((p) => {
      const rem = Math.max(0, p.law.prisonDaysRemaining - 1);
      return {
        ...p,
        hunger: Math.max(5, p.hunger - 16),
        hygiene: Math.max(10, p.hygiene - 18),
        law: {
          ...p.law,
          prisonDaysRemaining: rem,
          inPrison: rem > 0,
          finesOwed: rem === 0 ? 0 : p.law.finesOwed,
        },
      };
    });
    advanceToNextDawn();
    if (player.law.prisonDaysRemaining <= 1) {
      setActiveZoneModalId(null);
      pushToast('انتهاء عقوبة السجن', 'خرجت من سجن المدينة! احرص على كسب الرزق الحلال واحترام القانون.', 'gold');
    }
  };

  // Zone & Item Action Handlers
  const handleUseItem = (itemId: string) => {
    const item = ITEMS[itemId];
    if (!item) return;
    soundEngine.unlock();
    if (item.hygieneRestore) soundEngine.playWash();
    else soundEngine.playCoins();

    setPlayer((p) => ({
      ...p,
      inventory: removeItemFromInventory(p.inventory, itemId, 1),
      hunger: Math.min(100, p.hunger + (item.hungerRestore ?? 0)),
      health: Math.min(100, p.health + (item.healthRestore ?? 0)),
      energy: Math.min(100, p.energy + (item.energyRestore ?? 0)),
      hygiene: Math.min(100, p.hygiene + (item.hygieneRestore ?? 0)),
    }));
    pushToast(`استخدمت ${item.nameAr}`, 'تم تطبيق أثر السلعة على احتياجاتك فوراً.', 'emerald');
  };

  const handleEquipItem = (itemId: string) => {
    const item = ITEMS[itemId];
    if (!item || !item.equippable) return;
    setPlayer((p) => ({
      ...p,
      equippedRobeId: item.equippable === 'robe' ? item.id : p.equippedRobeId,
      equippedWeaponId: item.equippable === 'weapon' ? item.id : p.equippedWeaponId,
      reputation: Math.min(100, p.reputation + (item.reputationBonus ? 4 : 0)),
    }));
    pushToast('تم التجهيز', `جهّزت ${item.nameAr} على شخصيتك ثلاثية الأبعاد.`, 'lapis');
  };

  const handleBuyItem = (itemId: string, price: number) => {
    if (player.dirhams < price) return;
    const item = ITEMS[itemId];
    soundEngine.playCoins();
    setPlayer((p) => {
      let nextFarm = p.farm;
      let hasRod = p.hasRod;
      let hasHammer = p.hasHammer;
      let hasBooks = p.hasBooks;
      if (itemId === 'land_deed') nextFarm = { ...p.farm, owned: true };
      if (itemId === 'fishing_rod') hasRod = true;
      if (itemId === 'blacksmith_hammer') hasHammer = true;
      if (itemId === 'classic_book') hasBooks = true;

      return {
        ...p,
        dirhams: p.dirhams - price,
        inventory: addItemToInventory(p.inventory, itemId, 1),
        farm: nextFarm,
        hasRod,
        hasHammer,
        hasBooks,
      };
    });
    pushToast('تم الشراء 💰', `اشتريت ${item.nameAr} مقابل ${price} درهماً.`, 'emerald');
  };

  const activeDialogueNpc = activeDialogueNpcId
    ? npcs.find((n) => n.id === activeDialogueNpcId) || null
    : null;

  const hasFriendDiscount = npcs.some((n) => n.isFriend);
  const nearNpc = nearbyInteractions.find((n) => n.type === 'npc');
  const nearZone = nearbyInteractions.find((n) => n.type === 'zone');
  const nearCat = nearbyInteractions.find((n) => n.type === 'cat');

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120b07]">
      {/* LIVE 3D THREE.JS WEBGL CANVAS */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {/* TITLE SCREEN OVER LIVE 3D GOLDEN AGE CITY */}
      {!started && (
        <TitleScreen
          hasSavedGame={hasSavedGame}
          savedPlayerName={savedName}
          onStartNew={handleStartNew}
          onContinueSaved={handleContinueSaved}
        />
      )}

      {/* MAIN IN-GAME HUD & SYSTEMS */}
      {started && player.health > 0 && (
        <>
          <TopHUD
            player={player}
            activeWeather={activeWeather}
            muted={muted}
            onToggleMute={() => {
              soundEngine.unlock();
              setMuted(soundEngine.toggleMute());
            }}
            onOpenInventory={() => setInventoryTab('bag')}
            onOpenCommitments={() => setCommitmentsOpen(true)}
          />

          {player.job?.activeTask && (
            <div className="fixed top-24 left-3 z-20 w-[min(340px,calc(100vw-24px))] islamic-panel rounded-2xl p-3 border border-emerald-400/45 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-emerald-200">📜 المهمة الحالية</strong>
                <span className="text-[10px] text-amber-200/75">{player.job.activeTask.status === 'awaiting_pickup' ? 'الخطوة 1 من 2' : 'الخطوة 2 من 2'}</span>
              </div>
              <div className="mt-1 text-sm font-bold text-amber-100">{player.job.activeTask.titleAr}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">{player.job.activeTask.briefAr}</p>
              <div className="mt-2 text-[11px] text-teal-200">
                {player.job.activeTask.status === 'awaiting_pickup'
                  ? `المطلوب الآن: تحدث مع صاحب العمل ${player.job.employerNameAr} لاستلام الطرد.`
                  : `الوجهة: ${player.job.activeTask.targetNpcNameAr} — ${player.job.activeTask.targetZoneAr}.`}
              </div>
              <button
                onClick={() => setActiveDialogueNpcId(player.job!.activeTask!.status === 'awaiting_pickup' ? player.job!.employerId : player.job!.activeTask!.targetNpcId)}
                className="brass-btn w-full mt-2 py-2 rounded-lg text-xs font-extrabold cursor-pointer"
              >
                {player.job.activeTask.status === 'awaiting_pickup' ? 'فتح حوار صاحب العمل' : 'فتح حوار المستلم'}
              </button>
            </div>
          )}

          <MiniMap
            playerX={player.x}
            playerZ={player.z}
            playerRotY={player.rotationY}
            npcs={npcs}
            currentZoneNameAr={currentZoneNameAr}
            wantedLevel={player.law.wantedLevel}
            onCameraPreset={(preset) => engineRef.current?.setCameraPreset(preset)}
          />

          {/* Town Crier Dawn Announcement Banner */}
          {crierBanner && (
            <div className="fixed top-20 right-3 z-20 max-w-xs sm:max-w-sm islamic-panel rounded-2xl p-3 border border-amber-400/55 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{crierBanner.titleAr}</span>
                </div>
                <button
                  onClick={() => setCrierBanner(null)}
                  className="text-amber-300/70 hover:text-amber-100 text-xs px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-amber-100/90 mt-1 leading-relaxed">{crierBanner.bodyAr}</p>
            </div>
          )}

          {/* Toast Notifications */}
          <div className="fixed bottom-24 right-3 z-30 flex flex-col gap-2 max-w-xs sm:max-w-sm pointer-events-none">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl px-3.5 py-2.5 shadow-xl border backdrop-blur-md text-xs ${
                  t.tone === 'crimson'
                    ? 'bg-rose-950/92 border-rose-400/60 text-rose-100'
                    : t.tone === 'emerald'
                    ? 'bg-emerald-950/92 border-emerald-400/55 text-emerald-100'
                    : t.tone === 'lapis'
                    ? 'bg-[#123645]/92 border-teal-400/55 text-teal-50'
                    : 'bg-[#24150c]/92 border-amber-400/55 text-amber-100'
                }`}
              >
                <div className="font-extrabold text-amber-300">{t.titleAr}</div>
                <div className="mt-0.5 leading-snug">{t.messageAr}</div>
              </div>
            ))}
          </div>

          {/* Desktop Context-Sensitive Action Bar + Controls Hint */}
          {!activeModalRef.current && (
            <div className="fixed bottom-4 inset-x-0 z-20 flex flex-col items-center gap-2 px-3 pointer-events-none">
              {/* Context Interaction Dock */}
              {(nearNpc || nearZone || nearCat) && (
                <div className="pointer-events-auto islamic-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-2.5 shadow-2xl border border-amber-400/50">
                  {nearNpc && (
                    <div className="flex items-center gap-2 pl-2 border-l border-amber-500/25">
                      <div className="text-right">
                        <div className="text-xs font-extrabold text-amber-100">{nearNpc.labelAr}</div>
                        <div className="text-[10px] text-amber-300/80">{nearNpc.sublabelAr}</div>
                      </div>
                      <button
                        onClick={() => setActiveDialogueNpcId(nearNpc.id)}
                        className="brass-btn px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>كلّم [1]</span>
                      </button>
                      <button
                        onClick={() => engineRef.current?.triggerPlayerStrike(nearNpc.id)}
                        className="crimson-btn px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                        title="الاعتداء يسبب عواقب قانونية خطيرة!"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>اضرب [2]</span>
                      </button>
                    </div>
                  )}

                  {nearCat && (
                    <button
                      onClick={() => engineRef.current?.triggerCatPet(nearCat.id)}
                      className="lapis-btn px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Hand className="w-3.5 h-3.5 text-amber-300" />
                      <span>داعب {nearCat.labelAr}</span>
                    </button>
                  )}

                  {nearZone && (
                    <button
                      onClick={() => {
                        if (nearZone.id === 'player_stall') setInventoryTab('stall');
                        else setActiveZoneModalId(nearZone.id);
                      }}
                      className="lapis-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>
                        {nearZone.id === 'player_stall' ? 'افرش بسطتك' : `دخول ${nearZone.labelAr}`} [
                        {nearNpc ? '3' : 'E'}]
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Subtle Keyboard & Touch Toggle Bar */}
              <div className="pointer-events-auto flex items-center gap-2 text-[11px] text-amber-200/75 bg-[#140c08]/80 border border-amber-500/25 rounded-full px-3.5 py-1">
                <span className="hidden md:inline">
                  WASD حركة • Shift ركض • سحب الفأرة لتدوير الكاميرا • عجلة الفأرة للتقريب • I الحقيبة • C الالتزامات
                </span>
                {player.mountedAnimal && (
                  <button
                    onClick={() =>
                      setPlayer((p) => ({
                        ...p,
                        mountedAnimal: null,
                      }))
                    }
                    className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold hover:bg-amber-500/35 cursor-pointer"
                  >
                    النزول عن {player.mountedAnimal === 'horse' ? 'الجواد' : 'الجمل'}
                  </button>
                )}
                <button
                  onClick={() => setTouchMode((t) => !t)}
                  className={`px-2 py-0.5 rounded-full border flex items-center gap-1 font-bold cursor-pointer ${
                    touchMode
                      ? 'bg-teal-500/25 border-teal-400/50 text-teal-200'
                      : 'bg-black/40 border-amber-500/30 text-amber-300/80 hover:text-amber-100'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{touchMode ? 'إخفاء أذرع اللمس' : 'أذرع اللمس'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Dual Virtual Thumbsticks (Mobile & Touch Mode) */}
          <TouchControls
            visible={touchMode && !activeModalRef.current}
            nearbyInteractions={nearbyInteractions}
            onMoveChange={(x, z) => engineRef.current?.setTouchMove(x, z)}
            onCameraDelta={(dx, dy) => engineRef.current?.addTouchCameraDelta(dx, dy)}
            onTalkNPC={(npcId) => setActiveDialogueNpcId(npcId)}
            onInteractZone={(zoneId) => {
              if (zoneId === 'player_stall') setInventoryTab('stall');
              else setActiveZoneModalId(zoneId);
            }}
            onStrikeNPC={(npcId) => engineRef.current?.triggerPlayerStrike(npcId)}
            onPetCat={(catId) => engineRef.current?.triggerCatPet(catId)}
          />

          {/* FREE-TEXT AI DIALOGUE MODAL */}
          {activeDialogueNpc && (
            <DialogueModal
              npc={activeDialogueNpc}
              player={player}
              todayNews={todayNews}
              anthropicApiKey={anthropicApiKey}
              onSaveApiKey={(key) => {
                setAnthropicApiKey(key);
                try {
                  localStorage.setItem('douroub_claude_key', key);
                } catch {
                  // ignore
                }
              }}
              onClose={() => {
                setActiveDialogueNpcId(null);
              }}
              onTaskAction={handleTaskAction}
              onDialogueOutcome={handleDialogueOutcome}
            />
          )}

          {/* INVENTORY & PLAYER STALL MODAL */}
          {inventoryTab && (
            <InventoryModal
              player={player}
              todayNews={todayNews}
              initialTab={inventoryTab}
              onClose={() => setInventoryTab(null)}
              onUseItem={handleUseItem}
              onEquipItem={handleEquipItem}
              onClaimStall={() => {
                if (player.dirhams < 15) return;
                soundEngine.playCoins();
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - 15,
                  stall: { ...p.stall, claimed: true },
                }));
                pushToast('مبارك البسطة الجديدة! ⚖️', 'يمكنك الآن عرض بضائعك وتحديد أسعارك في السوق المسقوف.', 'emerald');
              }}
              onAddToStall={(itemId, customPrice) => {
                setPlayer((p) => {
                  const existing = p.stall.listings.find((l) => l.itemId === itemId);
                  return {
                    ...p,
                    inventory: removeItemFromInventory(p.inventory, itemId, 1),
                    stall: {
                      ...p.stall,
                      listings: existing
                        ? p.stall.listings.map((l) =>
                            l.itemId === itemId ? { ...l, quantity: l.quantity + 1, customPrice } : l
                          )
                        : [...p.stall.listings, { itemId, quantity: 1, customPrice }],
                    },
                  };
                });
              }}
              onRemoveFromStall={(itemId) => {
                setPlayer((p) => {
                  const listing = p.stall.listings.find((l) => l.itemId === itemId);
                  if (!listing) return p;
                  return {
                    ...p,
                    inventory: addItemToInventory(p.inventory, itemId, listing.quantity),
                    stall: {
                      ...p.stall,
                      listings: p.stall.listings.filter((l) => l.itemId !== itemId),
                    },
                  };
                });
              }}
              onUpdateStallPrice={(itemId, newPrice) => {
                setPlayer((p) => ({
                  ...p,
                  stall: {
                    ...p.stall,
                    listings: p.stall.listings.map((l) =>
                      l.itemId === itemId ? { ...l, customPrice: newPrice } : l
                    ),
                  },
                }));
                pushToast('تم تحديث السعر', `تم تحديد السعر الجديد بـ ${newPrice} درهماً.`, 'gold');
              }}
              onSpawnStallCustomer={handleSpawnStallCustomer}
            />
          )}

          {/* COMMITMENTS LEDGER MODAL */}
          {commitmentsOpen && (
            <CommitmentsModal
              player={player}
              todayNews={todayNews}
              pastNews={pastNews}
              onClose={() => setCommitmentsOpen(false)}
            />
          )}

          <button
            onClick={() => setLifeOpen(true)}
            className="fixed left-2 bottom-44 sm:bottom-4 z-30 brass-btn px-3 py-2 rounded-xl text-xs font-extrabold"
          >
            الديوان [J]
          </button>

          {lifeOpen && (
            <LifePanel
              player={player}
              npcs={npcs}
              onClose={() => setLifeOpen(false)}
              onBorrow={(i) => {
                const l = LOANS[i];
                setPlayer((p) => ({ ...p, dirhams: p.dirhams + l.amount, life: { ...p.life, loan: { amount: l.amount, repay: l.repay, dueDay: p.day + l.days } } }));
              }}
              onRepay={() =>
                setPlayer((p) =>
                  p.life.loan && p.dirhams >= p.life.loan.repay
                    ? { ...p, dirhams: p.dirhams - p.life.loan.repay, reputation: Math.min(100, p.reputation + 3), life: { ...p.life, loan: null } }
                    : p
                )
              }
              onCaravan={(i, guarded) => {
                const r = ROUTES[i];
                const cost = Math.round(r.cost * (guarded ? 1 + GUARD_COST_RATE : 1));
                if (player.dirhams < cost) return;
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - cost,
                  life: {
                    ...p.life,
                    caravans: [...p.life.caravans, { id: `c${Date.now()}`, routeId: r.id, invested: r.cost, returnDay: p.day + r.days, chance: r.chance + (guarded ? GUARD_BONUS : 0) }],
                  },
                }));
                pushToast('انطلقت القافلة 🐪', `${r.name} ترجع بعد ${r.days} أيام.`, 'gold');
              }}
              onEvent={() => {
                const ev = todaysEvent(player.day);
                const win = Math.random() < ev.winChance;
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - ev.cost + (win ? ev.reward : 0),
                  energy: Math.max(0, p.energy - ev.energy),
                  hunger: ev.id === 'feast' ? Math.min(100, p.hunger + 50) : p.hunger,
                  reputation: Math.min(100, p.reputation + (win ? ev.rep : 1)),
                  score: p.score + (win ? 60 : 15),
                  life: { ...p.life, eventDay: p.day },
                }));
                pushToast(ev.name, win ? 'كان يومك! ربحت المشاركة.' : 'لم تفز هذه المرة.', win ? 'emerald' : 'gold');
              }}
            />
          )}

          {/* LANDMARK ZONE INTERACTION MODAL */}
          {activeZoneModalId && (
            <ZoneActionModal
              zoneId={activeZoneModalId}
              player={player}
              todayNews={todayNews}
              hasFriendDiscount={hasFriendDiscount}
              onClose={() => setActiveZoneModalId(null)}
              onBuyItem={handleBuyItem}
              onOpenStallManager={() => {
                setActiveZoneModalId(null);
                setInventoryTab('stall');
              }}
              onFarmAction={(action) => {
                if (action === 'plant') {
                  setPlayer((p) => ({
                    ...p,
                    inventory: removeItemFromInventory(p.inventory, 'wheat_seeds', 1),
                    farm: { ...p.farm, stage: 'planted', plantedDay: p.day },
                    score: p.score + 15,
                  }));
                  pushToast('بذر القمح 🌱', 'تم بذر الأرض! اسقِ المحصول الآن لتنمو السنابل.', 'emerald');
                } else if (action === 'water') {
                  soundEngine.playSplash();
                  setPlayer((p) =>
                    ({
                      ...p,
                      energy: Math.max(0, p.energy - 10),
                      farm: { ...p.farm, stage: 'watered', wateredDay: p.day },
                      score: p.score + 20,
                    })
                  );
                  pushToast('تم سقي المزرعة 💧', 'ستنمو السنابل الذهبية وتصبح جاهزة للحصاد صباح الغد!', 'emerald');
                } else if (action === 'harvest') {
                  soundEngine.playCelebration();
                  setPlayer((p) => ({
                    ...p,
                    inventory: addItemToInventory(p.inventory, 'wheat_harvest', 3),
                    farm: { ...p.farm, stage: 'empty' },
                    score: p.score + 55,
                    reputation: Math.min(100, p.reputation + 3),
                  }));
                  pushToast('حصاد مبارك! 🌾', 'جنيت 3 أكياس من القمح الذهبي! يمكنك أكلها أو بيعها في السوق أو بسطتك.', 'emerald');
                }
              }}
              onForgeItem={(recipeId) => {
                const ironCost = recipeId === 'forged_sword' ? 3 : recipeId === 'forged_dagger' ? 2 : 1;
                const woodCost = recipeId === 'forged_sword' ? 2 : 1;
                soundEngine.playAnvil();
                setPlayer((p) => {
                  let inv = removeItemFromInventory(p.inventory, 'iron_ore', ironCost);
                  inv = removeItemFromInventory(inv, 'firewood', woodCost);
                  inv = addItemToInventory(inv, recipeId, 1);
                  return ({
                    ...p,
                    energy: Math.max(0, p.energy - 14),
                    inventory: inv,
                    score: p.score + 50,
                  });
                });
                pushToast('صناعة متقنة! ⚒️', `طرقت الحديد وصنعت ${ITEMS[recipeId].nameAr}!`, 'emerald');
              }}
              onFishCatch={() => {
                soundEngine.playSplash();
                setPlayer((p) =>
                  ({
                    ...p,
                    energy: Math.max(0, p.energy - 8),
                    inventory: addItemToInventory(
                      removeItemFromInventory(p.inventory, 'fish_bait', 1),
                      'grilled_fish',
                      1
                    ),
                    score: p.score + 25,
                  })
                );
                pushToast('صيد موفق! 🐟', 'اصطدت سمكة طازجة من بحيرة المدينة وأضفتها إلى حقيبتك.', 'emerald');
              }}
              onArcheryShoot={(aimX, aimY) => {
                engineRef.current?.shootArcheryArrow(aimX, aimY);
              }}
              onStudyBook={() => {
                soundEngine.playWash();
                setPlayer((p) => ({
                  ...p,
                  hasBooks: true,
                  booksStudied: p.booksStudied + 1,
                  energy: Math.max(0, p.energy - 8),
                  reputation: Math.min(100, p.reputation + 6),
                  score: p.score + 45,
                }));
                pushToast('ازددت علماً ووقاراً 📚', 'قرأت في مخطوطات دار الحكمة (+6 سمعة، +45 نقاط سيرة).', 'lapis');
              }}
              onHammamBath={() => {
                if (player.dirhams < 10) return;
                soundEngine.playWash();
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - 10,
                  hygiene: 100,
                  health: Math.min(100, p.health + 15),
                  energy: Math.min(100, p.energy + 15),
                  score: p.score + 15,
                }));
                pushToast('انتعاش كامل ♨️', 'استعدت نظافتك الكاملة (100%) وصحتك وطاقتك في الحمام العام.', 'emerald');
              }}
              onHarvestDates={() => {
                const cur = playerRef.current;
                const picked = cur.life.groveDay === cur.day ? cur.life.groveCount : 0;
                if (picked >= 3 || cur.energy < 12) {
                  pushToast('لا يمكن القطف الآن 🌴', picked >= 3 ? 'قطفت ثلاث مرات اليوم.' : 'تحتاج 12 طاقة.', 'crimson');
                  return;
                }
                soundEngine.playWash();
                setPlayer((p) => ({
                  ...p,
                  energy: Math.max(0, p.energy - 12),
                  life: { ...p.life, groveDay: p.day, groveCount: picked + 1 },
                  inventory: addItemToInventory(p.inventory, 'dates', 1),
                  score: p.score + 10,
                }));
                pushToast('قطف التمر 🌴', `قطفت تمرة طازجة (+1 تمر). المتبقي اليوم: ${2 - picked} قطفات.`, 'emerald');
              }}
              onSleepAtKhan={() => {
                if (!player.marriage.ownsHouse && player.dirhams < 8) return;
                if (!player.marriage.ownsHouse) {
                  setPlayer((p) => ({ ...p, dirhams: p.dirhams - 8 }));
                }
                advanceToNextDawn();
                setActiveZoneModalId(null);
              }}
              onBuyHouse={() => {
                if (player.dirhams < 220) return;
                soundEngine.playCelebration();
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - 220,
                  reputation: Math.min(100, p.reputation + 10),
                  score: p.score + 120,
                  marriage: {
                    ...p.marriage,
                    ownsHouse: true,
                    houseUpkeepPerDay: 4,
                  },
                }));
                pushToast('مبارك الدار الجديدة! 🏡', 'أصبحت مالك داراً في الحاضرة! يمكنك الاستراحة مجاناً والتفكير في الزواج.', 'gold');
              }}
              onRestAtMosque={() => {
                soundEngine.playWash();
                setPlayer((p) => ({
                  ...p,
                  energy: Math.min(100, p.energy + 20),
                  hygiene: Math.min(100, p.hygiene + 8),
                  reputation: Math.min(100, p.reputation + 2),
                  score: p.score + 12,
                }));
                pushToast('سكينة وطمأنينة 🕌', 'توضأت وصليت في صحن الجامع الكبير (+20 طاقة، +8 نظافة، +2 سمعة).', 'lapis');
              }}
              onPayCourtFine={() => {
                const fine = Math.max(30, player.law.finesOwed);
                if (player.dirhams < fine) return;
                soundEngine.playCoins();
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - fine,
                  law: {
                    wantedLevel: 0,
                    pendingCharges: [],
                    finesOwed: 0,
                    inTrial: false,
                    inPrison: false,
                    prisonDaysRemaining: 0,
                    prisonTotalDays: 0,
                  },
                }));
                pushToast('تصفية السجل ⚖️', `سددت الغرامة (${fine} درهم) وأصبحت مواطناً آمناً.`, 'emerald');
              }}
              onBuyMount={(mount, price) => {
                if (player.dirhams < price) return;
                soundEngine.playCoins();
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - price,
                  ownsMount: mount,
                  mountedAnimal: mount,
                  score: p.score + 75,
                }));
                pushToast('مبارك المطية! 🐪', `اشتريت ${mount === 'horse' ? 'جواداً عربياً أصيلاً' : 'جمل قوافل'} وأنت الآن تمتطيه!`, 'gold');
              }}
              onToggleMount={(mount) => {
                setPlayer((p) => ({ ...p, mountedAnimal: mount }));
              }}
              onServePrisonDay={handleServePrisonDay}
              onOpenLife={() => {
                setActiveZoneModalId(null);
                setLifeOpen(true);
              }}
              onPlaceAction={(a) => {
                if (player.dirhams < a.cost) return;
                soundEngine.playCoins();
                const add = (v: number, d = 0) => Math.max(0, Math.min(100, v + d));
                setPlayer((p) => ({
                  ...p,
                  dirhams: p.dirhams - a.cost,
                  hour: Math.min(23.9, p.hour + a.minutes / 60),
                  health: add(p.health, a.health),
                  energy: add(p.energy, a.energy),
                  hunger: add(p.hunger, a.hunger),
                  hygiene: add(p.hygiene, a.hygiene),
                  reputation: add(p.reputation, a.rep),
                }));
                pushToast(a.label, 'تم.', 'emerald');
              }}
            />
          )}

          {/* QADI COURTROOM TRIAL MODAL (Triggered when arrested by City Watch) */}
          {player.law.inTrial && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
              <div className="islamic-panel w-full max-w-lg rounded-3xl overflow-hidden border border-amber-400/60 text-center">
                <div className="islamic-tile-bar px-6 py-4 border-b border-amber-500/35">
                  <Scale className="w-10 h-10 text-amber-400 mx-auto mb-1.5" />
                  <h2 className="font-amiri text-3xl font-bold text-amber-100">محاكمة أمام القاضي عثمان</h2>
                  <p className="text-xs text-amber-200/80 mt-1">دار القضاء • حاضرة القوافل (360 هـ)</p>
                </div>
                <div className="p-6 space-y-4">
                  <p className="font-amiri text-lg text-amber-100 leading-relaxed">
                    «يا {player.nameAr}، لقد قُبض عليك بتهمة الإخلال بأمن المدينة والاعتداء على أهلها. الشرع والقانون لا يجاملان أحداً؛ فإما أن تؤدي الغرامة كاملة الآن أو تقضي عقوبة السجن يومين!»
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      onClick={handleTrialPayFine}
                      disabled={player.dirhams < Math.max(35, player.law.finesOwed)}
                      className="brass-btn px-5 py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      دفع الغرامة فوراً ({Math.max(35, player.law.finesOwed)} درهماً)
                    </button>
                    <button
                      onClick={handleTrialAcceptPrison}
                      className="crimson-btn px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      قبول حكم السجن (يومان في السجن)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* HARDCORE PERMADEATH OBITUARY SCREEN */}
      {started && player.health <= 0 && (
        <PermadeathScreen
          player={player}
          deathReasonAr={
            player.hunger <= 2
              ? 'توفيت جوعاً بعد نفاد المؤونة وإهمال الجسد.'
              : 'فارقت الحياة متأثراً بجراحك الغائرة دون علاج.'
          }
          onRestartFresh={() => {
            const fresh = createInitialPlayer();
            setPlayer(fresh);
            setStarted(false);
            engineRef.current?.setTitleOrbit(true);
          }}
        />
      )}
    </div>
  );
}

export default App;
