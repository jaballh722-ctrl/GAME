import { DailyNewsItem, NPCData, PlayerState } from './game';
import { GROQ_API_KEY, GROQ_ENDPOINT, GROQ_MODEL } from './ai';

export interface DialogueEvaluationResult {
  replyAr: string;
  affectionDelta: number;
  patienceDelta: number;
  reputationDelta: number;
  shouldWalkAway: boolean;
  specialAction?:
    | { type: 'offer_job'; wage: number }
    | { type: 'reject_job'; reasonAr: string }
    | { type: 'share_tip'; tipAr: string }
    | { type: 'accept_engagement' }
    | { type: 'start_marriage' }
    | { type: 'trade_discount'; active: boolean }
    | { type: 'stall_buy'; itemId: string; offeredPrice: number }
    | { type: 'alert_guard' }
    | { type: 'request_loan'; amount: number }
    | { type: 'repay_loan'; amount: number }
    | { type: 'give_money'; amount: number }
    | { type: 'request_food'; itemId: 'bread' | 'dates' | 'grilled_fish' | 'spiced_meat' };
}

// Check if host environment provides window.claude.complete or user saved an API key
declare global {
  interface Window {
    claude?: {
      complete?: (prompt: string) => Promise<string>;
    };
  }
}

const PRAISE_WORDS = [
  'سلام',
  'مرحبا',
  'صباح',
  'مساء',
  'بارك',
  'شكر',
  'جزاك',
  'أحسنت',
  'حكمة',
  'كرم',
  'طيب',
  'شريف',
  'فضلك',
  'سمعة',
  'أستاذ',
  'يا شيخ',
  'يا سيدتي',
  'احترام',
  'شرف',
  'peace',
  'hello',
  'thanks',
];

const INSULT_WORDS = [
  'غبي',
  'أحمق',
  'كذاب',
  'لص',
  'خائن',
  'قذر',
  'اسكت',
  'اخرس',
  'تافه',
  'حقير',
  'أكرهك',
  'اغرب',
  'يلعن',
  'حمار',
  'كلب',
  'وقح',
  'سخيف',
  'stupid',
  'idiot',
  'shut up',
];

const JOB_WORDS = [
  'عمل',
  'وظيفة',
  'شغل',
  'أجري',
  'أجير',
  'توظيف',
  'أعمل',
  'مهمة',
  'يومية',
  'أحتاج عمل',
  'job',
  'work',
];

const ENGAGE_WORDS = [
  'خطبة',
  'أتزوج',
  'زواج',
  'أهلك',
  'مهر',
  'بيت',
  'شريكة',
  'حلال',
  'marry',
  'engage',
];

const HAGGLE_WORDS = [
  'خصم',
  'سعر',
  'غالي',
  'درهم',
  'دراهم',
  'أرخص',
  'بع',
  'شراء',
  'تاجر',
  'ربح',
  'سلعة',
  'بضاعة',
];

const WISDOM_WORDS = [
  'علم',
  'كتاب',
  'قوافل',
  'تاريخ',
  'أدب',
  'شعر',
  'فلك',
  'طب',
  'صبر',
  'عدل',
  'أمانة',
  'دار الحكمة',
  'رحلة',
];

const SECRET_TIPS = [
  'سمعت من قوافل الشام أن أسعار الحرير والزعفران ستقفز قريباً؛ اشترِ الآن قبل الظهر!',
  'نصيحة بين الأصدقاء: تفقد بسطتك في السوق المسقوف، الزبائن يدفعون بسخاء اليوم مقابل الفخار والقناديل.',
  'خبر لم يُعلن بعد: في واحة النخيل تمور ناضجة مجاناً، يمكنك قطفها وبيعها أو أكلها في السفر.',
  'إياك والخروج من بوابات المدينة بعد المغرب دون سيف مسلّت؛ لصان يتربصان قرب الكثبان الشرقية.',
  'إذا اشتريت صك الأرض من دار القضاء وزرعت قمحاً، ستجني ضعف ثمن البذور في موسمين فقط.',
];

function detectMatches(text: string, list: string[]): number {
  const normalized = text.trim().toLowerCase();
  let count = 0;
  for (const w of list) {
    if (normalized.includes(w)) count++;
  }
  return count;
}

export async function evaluateDialogue(params: {
  playerText: string;
  npc: NPCData;
  player: PlayerState;
  todayNews: DailyNewsItem;
  isStallCustomer?: boolean;
  stallListingItemId?: string;
  stallListingPrice?: number;
  anthropicApiKey?: string;
}): Promise<DialogueEvaluationResult> {
  const {
    playerText,
    npc,
    player,
    todayNews,
    stallListingItemId,
    stallListingPrice,
    anthropicApiKey,
  } = params;
  const isStallCustomer = Boolean(params.isStallCustomer);

  const praiseCount = detectMatches(playerText, PRAISE_WORDS);
  const insultCount = detectMatches(playerText, INSULT_WORDS);
  const jobCount = detectMatches(playerText, JOB_WORDS);
  const engageCount = detectMatches(playerText, ENGAGE_WORDS);
  const haggleCount = detectMatches(playerText, HAGGLE_WORDS);
  const wisdomCount = detectMatches(playerText, WISDOM_WORDS);

  const isLowHygiene = player.hygiene < 30;
  const isWearingFineRobe = player.equippedRobeId === 'fine_silk_robe' || player.equippedRobeId === 'scholar_robe';

  let affectionDelta = 0;
  let patienceDelta = 0;
  let reputationDelta = 0;
  let specialAction: DialogueEvaluationResult['specialAction'] = undefined;

  // 1. Hygiene reaction
  if (isLowHygiene && !isStallCustomer) {
    affectionDelta -= 6;
    patienceDelta -= 12;
  }

  // 2. Insult / Threat / Arrogance
  if (insultCount > 0) {
    const mult = npc.personality === 'short_tempered' ? 2.1 : npc.personality === 'pious' ? 1.6 : 1.3;
    affectionDelta -= Math.round(22 * mult);
    patienceDelta -= Math.round(38 * mult);
    reputationDelta -= 4;
    if (npc.role === 'guard' || npc.role === 'qadi') {
      specialAction = { type: 'alert_guard' };
    }
  } else {
    // Positive / respectful dialogue
    if (praiseCount > 0) {
      affectionDelta += npc.personality === 'greedy' ? 5 : 9;
      patienceDelta += 10;
      reputationDelta += 1;
    }
    if (wisdomCount > 0) {
      const bonus = npc.role === 'scholar' || npc.personality === 'wise' || player.booksStudied > 0 ? 11 : 6;
      affectionDelta += bonus;
      patienceDelta += 8;
      reputationDelta += 1;
    }
    if (isWearingFineRobe) {
      affectionDelta += 2;
    }
    if (praiseCount === 0 && wisdomCount === 0 && jobCount === 0 && engageCount === 0 && haggleCount === 0) {
      // Neutral free-text chat: still evaluate length & tone
      if (playerText.trim().length >= 10) {
        affectionDelta += 3;
        patienceDelta += 2;
      } else if (playerText.trim().length <= 2) {
        patienceDelta -= 10;
      }
    }
  }

  // 3. Job Application Logic
  if (jobCount > 0 && !insultCount) {
    if (!npc.hireable) {
      affectionDelta += 2;
    } else if (player.reputation < 25) {
      specialAction = {
        type: 'reject_job',
        reasonAr: 'سمعتُ عن سيرتك في المدينة، وسمعتك لا تسمح لي بتوليّك هذا العمل الآن. أصلح حالك وعُد إليّ.',
      };
    } else if (player.job && player.job.employerId === npc.id) {
      specialAction = {
        type: 'reject_job',
        reasonAr: `أنت تعمل معي بالفعل يا ${player.nameAr}! لا تتكاسل عن وردية اليوم (${player.job.taskDescriptionAr}).`,
      };
    } else if (npc.personality === 'greedy' && player.reputation < 45) {
      specialAction = {
        type: 'reject_job',
        reasonAr: 'لدي عمال يكفونني في الوقت الحالي، ولستُ بحاجة لمساعد إضافي إلا لأصحاب السمعة العالية.',
      };
    } else {
      affectionDelta += 8;
      specialAction = {
        type: 'offer_job',
        wage: npc.dailyWage ?? 24,
      };
    }
  }

  // 4. Stall Haggling Logic
  if (isStallCustomer && stallListingItemId && stallListingPrice !== undefined) {
    const fairBase = 35;
    if (stallListingPrice <= fairBase * 1.15) {
      affectionDelta += 12;
      specialAction = { type: 'stall_buy', itemId: stallListingItemId, offeredPrice: stallListingPrice };
    } else if (stallListingPrice <= fairBase * 1.7) {
      if (haggleCount > 0 && praiseCount > 0) {
        const negotiated = Math.round(stallListingPrice * 0.85);
        affectionDelta += 6;
        specialAction = { type: 'stall_buy', itemId: stallListingItemId, offeredPrice: negotiated };
      } else {
        affectionDelta -= 4;
        patienceDelta -= 15;
      }
    } else {
      affectionDelta -= 12;
      patienceDelta -= 30;
    }
  }

  // 5. Friend Secret Tip / Discount
  if (
    !insultCount &&
    !isStallCustomer &&
    (npc.affection + affectionDelta >= 65) &&
    (haggleCount > 0 || praiseCount > 0) &&
    !npc.secretTipShared
  ) {
    const tip = SECRET_TIPS[Math.abs(npc.age + player.day) % SECRET_TIPS.length];
    specialAction = { type: 'share_tip', tipAr: tip };
  } else if (!insultCount && haggleCount > 0 && npc.affection >= 60 && !isStallCustomer) {
    specialAction = { type: 'trade_discount', active: true };
  }

  // 6. Honorable Engagement & Marriage Logic
  if (engageCount > 0 && !insultCount && npc.eligibleSpouse) {
    if (player.marriage.spouseId) {
      affectionDelta -= 12;
      patienceDelta -= 20;
    } else if (player.reputation < 40) {
      specialAction = { type: 'reject_job', reasonAr: 'أقدّر تهذيبك، لكن أهلي يشترطون سمعة طيبة في المدينة (40 فأكثر) قبل الحديث في الخطبة.' };
    } else if (!player.marriage.ownsHouse) {
      specialAction = { type: 'reject_job', reasonAr: 'الخطبة ميثاق غليظ؛ لا بد أولاً أن تؤمّن بيتاً كريماً تأوين إليه زوجتك قبل التقدم لأهلي.' };
    } else if (player.dirhams < (npc.maharRequired ?? 100)) {
      specialAction = {
        type: 'reject_job',
        reasonAr: `أهلي يقدّرون أخلاقك، ولكن المهر المتواضع المتفق عليه هو ${npc.maharRequired ?? 100} درهماً لتأسيس بيت كريم.`,
      };
    } else if (npc.affection + affectionDelta < 75) {
      specialAction = {
        type: 'reject_job',
        reasonAr: 'أسأل الله لك الخير، لكننا لا نزال في بداية المعرفة؛ لنتعارف أكثر باحترام قبل التقدم للخطبة.',
      };
    } else if (player.marriage.engagedToId !== npc.id) {
      affectionDelta += 18;
      specialAction = { type: 'accept_engagement' };
    } else {
      affectionDelta += 22;
      reputationDelta += 8;
      specialAction = { type: 'start_marriage' };
    }
  }

  // Clamp deltas
  affectionDelta = Math.max(-35, Math.min(25, affectionDelta));
  patienceDelta = Math.max(-50, Math.min(20, patienceDelta));

  const nextPatience = Math.max(0, Math.min(100, npc.patience + patienceDelta));
  const shouldWalkAway =
    nextPatience <= 12 ||
    (insultCount > 0 && (npc.personality === 'short_tempered' || npc.personality === 'wise' || npc.personality === 'pious')) ||
    (isStallCustomer && stallListingPrice !== undefined && stallListingPrice > 60);

  // Attempt Claude AI live generation if available or API key supplied
  let aiText: string | null = null;
  const systemPrompt = `أنت تلعب دور شخصية تاريخية في مدينة إسلامية عام 360 هـ (القرن العاشر الميلادي) في لعبة واقعية محترمة.
اسمك: ${npc.nameAr} (${npc.titleAr})، عمرك ${npc.age}، شخصيتك: ${npc.personalityAr}.
اسم اللاعب: ${player.nameAr}، سمعته: ${player.reputation}/100، نظافته: ${player.hygiene}/100، المودة الحالية بينكما: ${npc.affection}/100، مال اللاعب: ${player.dirhams} درهماً.
مال الشخصية المتاح تقريباً: ${npc.walletBalance ?? (npc.role === 'merchant' || npc.role === 'innkeeper' ? 180 : npc.role === 'blacksmith' || npc.role === 'apothecary' ? 100 : 45)} درهماً. الدين المستحق على اللاعب لهذه الشخصية: ${npc.loanOutstanding ?? 0} درهماً.
لا توافق على سلفة إذا كانت المودة أقل من 35 أو كان هناك دين سابق أو لا يكفي مالك. لا تقبل هدية أو سداداً أكبر من مال اللاعب. الطعام المجاني فقط إذا كانت المودة 65 فأكثر، وإلا فليكن شراءً بسعر السلعة المعتاد.
خبر اليوم في السوق: ${todayNews.headlineAr}.
تحدث باللغة العربية الفصحى الرشيقة والطبيعية بإيجاز (جملتان إلى 3 جمل)، مع التزام تام بالأدب والوقار التاريخي.
افهم المعنى المقصود حتى لو صيغ باللهجة المصرية أو بالفصحى أو بأخطاء إملائية، ولا تعتمد على كلمات مفتاحية ثابتة. ميّز بين طلب سلفة، وردّ دين، وإعطاء مال للشخصية، وطلب الطعام، وطلب أي عمل، والحديث العادي. قرّر الأفعال وفق شخصية NPC وعلاقته باللاعب وحالته وموارده. لا تخترع تنفيذ فعل غير مسموح. لا ترفض طلب اللاعب إلا لسبب منطقي داخل اللعبة. لا تكرر نفس العبارات. لا تذكر أنك نموذج ذكاء اصطناعي أبداً.
أعد النتيجة بصيغة JSON فقط بهذا الشكل: {"replyAr":"رد طبيعي من الشخصية","intent":"none|request_loan|repay_loan|give_money|request_food|request_work","amount":0,"itemId":"bread"}. إذا طلب اللاعب طعاماً فاختر itemId واحداً من bread أو dates أو grilled_fish أو spiced_meat. استخرج المبلغ المذكور بدقة، وإن لم يذكر مبلغاً فاجعل amount=0. لا تعتبر مجرد ذكر المال طلباً لتحويله.
${shouldWalkAway ? 'لقد نفد صبرك من اللاعب، فأنهِ الحديث بحزم وأخبره أنك ستنصرف الآن.' : ''}
${isLowHygiene ? 'لاحظ أن رائحة اللاعب غير نظيفة وعلّق بأدب أو اشمئزاز خفيف طالباً منه زيارة الحمام العام.' : ''}
${specialAction?.type === 'offer_job' ? `وافق على توظيف اللاعب بأجر يومي ${specialAction.wage} درهماً.` : ''}
${specialAction?.type === 'reject_job' ? `اذكر هذا العذر بلسانك: ${specialAction.reasonAr}` : ''}
${specialAction?.type === 'accept_engagement' ? 'وافق باحترام ووقار على طلب الخطبة المبدئي واطلب منه العودة لإتمام عقد الزواج.' : ''}
${specialAction?.type === 'start_marriage' ? 'بارك الزواج الكريم بحفاوة ووقار وأعلن بدء حياتكما معاً في بيتكما.' : ''}
${specialAction?.type === 'share_tip' ? `شارك هذه النصيحة السرية مع صديقك: ${specialAction.tipAr}` : ''}
${specialAction?.type === 'stall_buy' ? `أعجبك السعر (${specialAction.offeredPrice} درهماً) ووافقت على الشراء من بسطته بابتسامة.` : ''}
${npc.relations?.length ? `علاقاتك بأهل المدينة: ${npc.relations.map((r) => r.kind).join('، ')}.` : ''}
ما تفعله الآن: ${npc.activityAr ?? 'عملك المعتاد'}.
رد اللاعب الأخير: "${playerText}"`;

  // PRIMARY: Groq LLM with per-NPC personality + short conversation memory.
  // If the local key is missing or rejected, report the reason in DevTools instead of failing silently.
  try {
    if (!GROQ_API_KEY) {
      console.warn('[NPC AI] Missing VITE_GROQ_API_KEY. Add it to .env.local and restart Vite.');
    } else {
    const memory = npc.chatHistory
      .filter((m) => m.sender !== 'system')
      .slice(-8)
      .map((m) => ({
        role: m.sender === 'player' ? ('user' as const) : ('assistant' as const),
        content: m.text,
      }));
    const groqRes = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.85,
        max_completion_tokens: 900,
        reasoning_effort: 'low',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          ...memory,
          { role: 'user', content: playerText },
        ],
      }),
    });
    if (groqRes.ok) {
      const data = await groqRes.json();
      const text = data?.choices?.[0]?.message?.content;
      if (text && String(text).trim().length > 4) aiText = String(text).trim();
    } else {
      const errorBody = await groqRes.text().catch(() => '');
      console.warn('[NPC AI] Groq request failed:', groqRes.status, errorBody.slice(0, 240));
    }
    }
  } catch (error) {
    console.warn('[NPC AI] Groq request error:', error instanceof Error ? error.message : 'Unknown network error');
  }

  try {
    if (!aiText && typeof window !== 'undefined' && window.claude?.complete) {
      const response = await window.claude.complete(systemPrompt);
      if (response && response.trim().length > 4) {
        aiText = response.trim();
      }
    } else if (anthropicApiKey && anthropicApiKey.trim().startsWith('sk-ant-')) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicApiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 220,
          messages: [{ role: 'user', content: systemPrompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.content?.[0]?.text;
        if (text && text.trim().length > 4) aiText = text.trim();
      }
    }
  } catch {
    // Gracefully fall back to our rich local Arabic AI dialogue engine
  }

  if (aiText) {
    let replyAr = aiText;
    try {
      const cleaned = aiText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const parsed = JSON.parse(cleaned) as { replyAr?: string; intent?: string; amount?: number; itemId?: string };
      if (typeof parsed.replyAr === 'string' && parsed.replyAr.trim()) replyAr = parsed.replyAr.trim();
      const amount = Number.isFinite(Number(parsed.amount)) ? Math.max(0, Math.min(500, Math.floor(Number(parsed.amount)))) : 0;
      if (parsed.intent === 'request_loan') specialAction = { type: 'request_loan', amount: amount || 20 };
      else if (parsed.intent === 'repay_loan') specialAction = { type: 'repay_loan', amount: amount || 0 };
      else if (parsed.intent === 'give_money') specialAction = { type: 'give_money', amount };
      else if (parsed.intent === 'request_food' && ['bread', 'dates', 'grilled_fish', 'spiced_meat'].includes(parsed.itemId ?? '')) {
        specialAction = { type: 'request_food', itemId: parsed.itemId as 'bread' | 'dates' | 'grilled_fish' | 'spiced_meat' };
      } else if (parsed.intent === 'request_work' && npc.hireable && !player.job && player.reputation >= 25) {
        specialAction = { type: 'offer_job', wage: npc.dailyWage ?? 24 };
      }
    } catch {
      // Backward-compatible fallback if the provider returns ordinary prose instead of JSON.
    }
    return {
      replyAr,
      affectionDelta,
      patienceDelta,
      reputationDelta,
      shouldWalkAway,
      specialAction,
    };
  }

  // Rich authentic Arabic behavioral fallback dialogue
  const replyAr = buildRichLocalReply({
    npc,
    player,
    todayNews,
    praiseCount,
    insultCount,
    jobCount,
    engageCount,
    haggleCount,
    wisdomCount,
    isLowHygiene,
    shouldWalkAway,
    specialAction,
    playerText,
  });

  return {
    replyAr,
    affectionDelta,
    patienceDelta,
    reputationDelta,
    shouldWalkAway,
    specialAction,
  };
}

function buildRichLocalReply(opts: {
  npc: NPCData;
  player: PlayerState;
  todayNews: DailyNewsItem;
  praiseCount: number;
  insultCount: number;
  jobCount: number;
  engageCount: number;
  haggleCount: number;
  wisdomCount: number;
  isLowHygiene: boolean;
  shouldWalkAway: boolean;
  specialAction?: DialogueEvaluationResult['specialAction'];
  playerText: string;
}): string {
  const {
    npc,
    player,
    todayNews,
    praiseCount,
    insultCount,
    jobCount,
    engageCount,
    haggleCount,
    wisdomCount,
    isLowHygiene,
    shouldWalkAway,
    specialAction,
  } = opts;

  if (shouldWalkAway) {
    if (specialAction?.type === 'stall_buy') {
      return `والله إن بضاعتك لزينة، وسعرك (${specialAction.offeredPrice} درهماً) منصف جداً! هاك الدراهم، بارك الله لك في تجارتك يا ${player.nameAr}.`;
    }
    if (npc.personality === 'short_tempered') {
      return `كفى! لن أحتمل هذا التجاوز والوقاحة بعد الآن. سأغادر مكاني حالاً، ولا تحاول مخاطبتي اليوم!`;
    }
    if (npc.personality === 'greedy') {
      return `واضح أنك لا تقدّر وقت التجار ولا تعرف أصول التخاطب. سأدير ظهري وأنصرف، يومك سعيد!`;
    }
    return `أستغفر الله من هذا الكلام الجافي. لا خير في مجالسة من لا يحفظ حرمة اللسان؛ سأستأذنك في الانصراف الآن.`;
  }

  if (isLowHygiene && insultCount === 0) {
    return `أهلاً بك يا ${player.nameAr}... لكن اعذرني إن ابتعدت قليلاً؛ عبق العرق والغبار يفوح منك بشدة! أنصحك بقصد الحمام العام أو استعمال صابون الزيتون قبل مخالطة الناس في السوق.`;
  }

  if (insultCount > 0) {
    if (npc.role === 'guard') {
      return `احذر يا ${player.nameAr}! أنت تخاطب رجلاً من عسس المدينة! إن لم تضبط لسانك سأقتادك إلى القاضي عثمان في دار القضاء!`;
    }
    if (npc.personality === 'shy') {
      return `يا للطف... لم أتوقع منك هذا الكلام القاسي! لقد جرحت خاطري حقاً، وأتمنى ألا تعيد ذلك.`;
    }
    return `مهلاً يا ${player.nameAr}! السمك لا يُداس، وأهل هذه المدينة لا يقبلون الإهانة. أعتذر منك، لكن كلمة كهذه تنقص من قدرك وتضر بسمعتك.`;
  }

  if (specialAction?.type === 'offer_job') {
    return `ما شاء الله، يبدو عليك الصدق والنشاط يا ${player.nameAr}. أوافق على تشغيلك في عملي (${npc.jobTitleAr}) بأجر يومي قدره ${specialAction.wage} درهماً! لكن تذكّر: للوردية اليومية واجب لا بد من إتمامه، ومن تغيب يومين متتاليين عن العمل فسأضطر لصرفه.`;
  }

  if (specialAction?.type === 'reject_job') {
    return specialAction.reasonAr;
  }

  if (specialAction?.type === 'accept_engagement') {
    return `لقد لمستُ فيك الصدق والوقار وحسن السيرة يا ${player.nameAr}، وبيتك الكريم وسمعتك الطيبة يشرّفان أهلي. أوافق مبدئياً على الخطبة، وحين تكون مستعداً أخبرني لنقيم عقد الزواج ووليمة مباركة بحضرة الأهل!`;
  }

  if (specialAction?.type === 'start_marriage') {
    return `بارك الله لنا ولك وجمع بينكما في خير ومودة ورحمة! من هذا اليوم أصبحت دارنا دارك، وأنا شريكك الدائم في البيت والحياة، نسأل الله لنا الرزق الحلال والستر.`;
  }

  if (specialAction?.type === 'share_tip') {
    return `يا هلا بصديقي العزيز ${player.nameAr}! لأنك من أهل الثقة عندي، سأهمس لك بسرّ السوق اليوم: ${specialAction.tipAr}`;
  }

  if (specialAction?.type === 'trade_discount') {
    return `لأجلك يا ${player.nameAr} ولحسن صحبتنا، لك عندي تخفيض خاص في تعاملات اليوم! تجار المدينة يعرفون قدر أصدقائهم.`;
  }

  if (engageCount > 0 && !npc.eligibleSpouse) {
    return `بارك الله فيك يا ${player.nameAr}، لكن الحديث في الخطبة والزواج يكون مع الصالحات من بنات المدينة كالسيدة زهراء في دار الحكمة أو السيدة ليلى في السوق أو السيدة مريم العطّارة.`;
  }

  if (jobCount > 0 && !npc.hireable) {
    return `ليتني أملك ورشة لأوظفك فيها يا ${player.nameAr}! لكن يمكنك سؤال ضرّار الحدّاد في الحدادة، أو الحارث التاجر في السوق، أو منصور الفلّاح في المزرعة، أو سالم الصياد عند البحيرة، أو طريف في الإسطبلات.`;
  }

  if (haggleCount > 0) {
    const mult = todayNews.priceMultipliers.silk_bolt ?? 1;
    if (mult > 1.3) {
      return `صدقني يا ${player.nameAr}، لستُ مغالياً! ألم تسمع نداء أبي الخطاب هذا الصباح؟ "${todayNews.headlineAr}". السوق اليوم يشتعل طلباً والأسعار تتحرك مع القوافل!`;
    }
    return `التجارة أمانة ورضى يا ${player.nameAr}، وأسعار اليوم في السوق المسقوف معتدلة جداً. إن أردت الربح الوفير، افتح بسطتك الخاصة واعرض بضاعتك بأسعار مدروسة.`;
  }

  if (wisdomCount > 0) {
    return `كلامك يفيض رزانة يا ${player.nameAr}! في دار الحكمة والجامع الكبير مجالس تُحيي العقل؛ احرص على اقتناء المخطوطات وقراءتها، فالمال يفنى والعلم والسمعة الحسنة يبقيان.`;
  }

  if (praiseCount > 0) {
    if (npc.affection >= 65) {
      return `وعليكم السلام ورحمة الله يا صديقي الغالي ${player.nameAr}! ما أجمل طيبتك ووقارك. هل سمعت نداء اليوم في السوق؟ "${todayNews.headlineAr}".` ;
    }
    return `وعليكم السلام وبارك الله فيك يا ${player.nameAr}. يسعدني لقاؤك في هذا الصباح المبارك؛ الناس هنا يذكرون حسن خلقك.`;
  }

  // Context-aware ambient response
  const traitFlair: Record<string, string> = {
    greedy: `الوقت من ذهب يا ${player.nameAr}، واليوم في السوق: "${todayNews.headlineAr}". إن جئت لتجارة رابحة فهاتِ ما عندك!`,
    honest: `أهلاً بك يا ${player.nameAr}. الرزق الحلال يحتاج صبراً وإخلاصاً، وأنا أراك تسعى بجد في دروب المدينة.`,
    shy: `أهلاً بك يا ${player.nameAr}... يشرفني حديثك الهادئ. أرجو أن تجد يوماً مباركاً في أرجاء الحاضرة.`,
    short_tempered: `نعم يا ${player.nameAr}؟ قل ما عندك باختصار، فالعمل في ${npc.workZoneId === 'forge' ? 'الحدادة' : 'المدينة'} لا ينتظر!`,
    wise: `مرحباً بك يا طالب التجربة يا ${player.nameAr}. لقد قال الحكماء: من عرف قيمة الوقت والسمعة ملك قلب المدينة.`,
    pious: `السلام عليك يا ${player.nameAr} ورحمة الله وبركاته. لا تنسَ نصيبك من الطمأنينة في صحن الجامع الكبير وشكر النعم.`,
    jovial: `أهلاً أهلاً بـ ${player.nameAr}! نورت أرجاء الحاضرة! ألا تستريح قليلاً في خان القوافل أو تتبادل أطراف الحديث مع أهل السوق؟`,
  };

  return traitFlair[npc.personality] || `أهلاً بك يا ${player.nameAr}، يومك مبارك في دروب القوافل!`;
}
