import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Deterministic pseudo-random generator for consistent realistic data
let seedVal = 4219;
function rng() {
  seedVal = (seedVal * 16807) % 2147483647;
  return (seedVal - 1) / 2147483646;
}
function rand(min: number, max: number) {
  return rng() * (max - min) + min;
}
function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}

function makeRetentionCurve(durationSec: number, completionRate: number) {
  const points: { second: number; pct: number }[] = [];
  for (let i = 0; i <= 10; i++) {
    const progress = i / 10;
    const second = Math.round(durationSec * progress);
    let pct: number;
    if (i === 0) pct = 100;
    else if (i === 1)
      pct = Math.round(Math.min(96, Math.max(60, completionRate + 24 + rand(-3, 3))));
    else {
      const decay = Math.pow(1 - progress, 0.7);
      pct = Math.round(
        Math.max(
          completionRate * 0.8,
          completionRate + (90 - completionRate) * decay * 0.6 + rand(-2, 2)
        )
      );
    }
    points.push({ second, pct: Math.min(100, Math.max(10, pct)) });
  }
  return points;
}

function makeTrafficSources(platform: string) {
  switch (platform) {
    case "YOUTUBE_SHORTS":
      return [
        { source: "Лента Shorts", pct: 78 },
        { source: "Поиск YouTube", pct: 10 },
        { source: "Страница канала", pct: 7 },
        { source: "Внешние / Репосты", pct: 5 },
      ];
    case "TIKTOK":
      return [
        { source: "Для вас (FYP)", pct: 83 },
        { source: "Профиль", pct: 7 },
        { source: "Поиск", pct: 6 },
        { source: "Звуки / Хештеги", pct: 4 },
      ];
    case "INSTAGRAM_REELS":
      return [
        { source: "Лента Reels", pct: 69 },
        { source: "Интересное (Explore)", pct: 16 },
        { source: "Репосты в Direct", pct: 10 },
        { source: "Профиль", pct: 5 },
      ];
    case "VK_CLIPS":
      return [
        { source: "Лента VK Клипов", pct: 74 },
        { source: "Сообщество", pct: 13 },
        { source: "Рекомендации", pct: 8 },
        { source: "Репосты", pct: 5 },
      ];
    default:
      return [
        { source: "Лента рекомендаций", pct: 79 },
        { source: "Профиль", pct: 10 },
        { source: "Поиск", pct: 6 },
        { source: "Репосты", pct: 5 },
      ];
  }
}

function makeAudienceGeo(platform: string) {
  if (platform === "VK_CLIPS" || platform === "RUTUBE_SHORTS") {
    return [
      { country: "Россия", pct: 76 },
      { country: "Казахстан", pct: 10 },
      { country: "Беларусь", pct: 8 },
      { country: "Другие", pct: 6 },
    ];
  }
  if (platform === "SNAPCHAT_SPOTLIGHT") {
    return [
      { country: "США", pct: 54 },
      { country: "Великобритания", pct: 16 },
      { country: "Германия", pct: 12 },
      { country: "Канада", pct: 9 },
      { country: "Другие", pct: 9 },
    ];
  }
  return [
    { country: "США", pct: 36 },
    { country: "Россия", pct: 21 },
    { country: "Германия", pct: 11 },
    { country: "Бразилия", pct: 10 },
    { country: "Казахстан", pct: 8 },
    { country: "Другие", pct: 14 },
  ];
}

async function main() {
  console.log("Seeding bip database...");

  // Clear existing data in dependency order
  await prisma.videoDailyStat.deleteMany();
  await prisma.channelDailyStat.deleteMany();
  await prisma.syncLog.deleteMany();
  await prisma.video.deleteMany();
  await prisma.creative.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.project.deleteMany();
  await prisma.workspaceInvite.deleteMany();
  await prisma.workspaceMember.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const demoUser = await prisma.user.create({
    data: {
      email: "demo@bip.app",
      name: "Никита (Media Buyer)",
      passwordHash,
      avatarColor: "#6366f1",
    },
  });

  const alexUser = await prisma.user.create({
    data: {
      email: "alex@bip.app",
      name: "Алексей (Head of Traffic)",
      passwordHash,
      avatarColor: "#06b6d4",
    },
  });

  const kateUser = await prisma.user.create({
    data: {
      email: "kate@bip.app",
      name: "Екатерина (Аналитик)",
      passwordHash,
      avatarColor: "#ec4899",
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "BIP Traffic Studio",
      slug: "bip-traffic-studio",
      members: {
        create: [
          { userId: demoUser.id, role: "OWNER" },
          { userId: alexUser.id, role: "ADMIN" },
          { userId: kateUser.id, role: "ANALYST" },
        ],
      },
      invites: {
        create: [
          {
            email: "editor@bip.app",
            role: "EDITOR",
            token: "inv_demo_editor_916",
            status: "PENDING",
          },
        ],
      },
    },
  });

  // 3 Projects / Traffic Networks
  const projAi = await prisma.project.create({
    data: {
      workspaceId: workspace.id,
      name: "AI Tools & SaaS",
      niche: "AI / Нейросети",
      offerName: "AI Video Suite — 35% RevShare",
      offerUrl: "https://offer.bip.app/ai-suite",
      color: "#8b5cf6",
      targetRoi: 240,
    },
  });

  const projEcom = await prisma.project.create({
    data: {
      workspaceId: workspace.id,
      name: "E-com Гаджеты 9:16",
      niche: "Товарка / Гаджеты",
      offerName: "Smart Desk Gadgets — CPA $18",
      offerUrl: "https://offer.bip.app/gadgets",
      color: "#06b6d4",
      targetRoi: 185,
    },
  });

  const projFintech = await prisma.project.create({
    data: {
      workspaceId: workspace.id,
      name: "Финтех & Крипто",
      niche: "Финансы / Web3",
      offerName: "Nova Wallet — CPI $4.50",
      offerUrl: "https://offer.bip.app/nova-wallet",
      color: "#f59e0b",
      targetRoi: 210,
    },
  });

  // 10 Channels across all 7 9:16 vertical platforms
  const channelDefs = [
    {
      platform: "TIKTOK",
      handle: "@ai.tools.daily",
      displayName: "AI Tools Daily",
      projectId: projAi.id,
      avatarColor: "#00F2EA",
      followers: 284500,
      followersGrowth: 24300,
      adSpend: 680,
      scale: 1.45,
    },
    {
      platform: "YOUTUBE_SHORTS",
      handle: "@ai_hacks_shorts",
      displayName: "AI Hacks Shorts",
      projectId: projAi.id,
      avatarColor: "#FF0033",
      followers: 192400,
      followersGrowth: 18900,
      adSpend: 520,
      scale: 1.35,
    },
    {
      platform: "INSTAGRAM_REELS",
      handle: "@ai.reels.lab",
      displayName: "AI Reels Lab",
      projectId: projAi.id,
      avatarColor: "#E1306C",
      followers: 148200,
      followersGrowth: 12600,
      adSpend: 440,
      scale: 1.15,
    },
    {
      platform: "VK_CLIPS",
      handle: "@vk_ai_clips",
      displayName: "Нейросети и AI Клипы",
      projectId: projAi.id,
      avatarColor: "#0077FF",
      followers: 96400,
      followersGrowth: 8400,
      adSpend: 260,
      scale: 0.85,
    },
    {
      platform: "SNAPCHAT_SPOTLIGHT",
      handle: "@snap.viral.tech",
      displayName: "Viral Tech Spotlight",
      projectId: projEcom.id,
      avatarColor: "#FFFC00",
      followers: 112800,
      followersGrowth: 15200,
      adSpend: 490,
      scale: 1.2,
    },
    {
      platform: "TIKTOK",
      handle: "@smart.finds.tt",
      displayName: "Smart Finds 9:16",
      projectId: projEcom.id,
      avatarColor: "#00F2EA",
      followers: 215000,
      followersGrowth: 19400,
      adSpend: 590,
      scale: 1.25,
    },
    {
      platform: "YOUTUBE_SHORTS",
      handle: "@gadgets_unbox_yt",
      displayName: "Gadgets Unbox Shorts",
      projectId: projEcom.id,
      avatarColor: "#FF0033",
      followers: 164000,
      followersGrowth: 11200,
      adSpend: 410,
      scale: 1.05,
    },
    {
      platform: "LIKEE",
      handle: "@likee_gadgets_top",
      displayName: "Top Gadgets Likee",
      projectId: projEcom.id,
      avatarColor: "#FF2E93",
      followers: 74500,
      followersGrowth: 6100,
      adSpend: 190,
      scale: 0.72,
    },
    {
      platform: "INSTAGRAM_REELS",
      handle: "@crypto.pulse.reels",
      displayName: "Crypto Pulse Reels",
      projectId: projFintech.id,
      avatarColor: "#E1306C",
      followers: 129300,
      followersGrowth: 14100,
      adSpend: 560,
      scale: 1.1,
    },
    {
      platform: "RUTUBE_SHORTS",
      handle: "@rutube_fintech_916",
      displayName: "Финтех Коротко",
      projectId: projFintech.id,
      avatarColor: "#10B981",
      followers: 58900,
      followersGrowth: 5400,
      adSpend: 180,
      scale: 0.65,
    },
  ];

  const channels: Array<
    Awaited<ReturnType<typeof prisma.channel.create>> & { scale: number }
  > = [];
  for (const def of channelDefs) {
    const ch = await prisma.channel.create({
      data: {
        workspaceId: workspace.id,
        projectId: def.projectId,
        platform: def.platform,
        externalId: `ext_${def.handle.replace("@", "")}`,
        handle: def.handle,
        displayName: def.displayName,
        avatarColor: def.avatarColor,
        profileUrl: `https://bip.app/c/${def.handle.replace("@", "")}`,
        connectionMode: "DEMO",
        status: "CONNECTED",
        followers: def.followers,
        followersGrowth: def.followersGrowth,
        adSpend: def.adSpend,
        lastSyncedAt: new Date(Date.now() - randInt(4, 45) * 60000),
      },
    });
    channels.push({ ...ch, scale: def.scale });
  }

  // 5 Cross-Platform Creatives (same video reuploaded to multiple 9:16 platforms)
  const creativeDefs = [
    {
      title: "AI клонирует голос и монтирует Reels за 20 секунд",
      hookText: "Удали CapCut — эта нейросеть делает монтаж сама за 20 сек",
      durationSec: 24,
      tags: "ai,монтаж,нейросети,9:16",
      offerName: "AI Video Suite — 35% RevShare",
      productionCost: 140,
      accentColor: "#8b5cf6",
      projectId: projAi.id,
      gradient: "from-violet-600 via-fuchsia-600 to-pink-500",
      channelIndices: [0, 1, 2, 3], // TikTok, YouTube Shorts, Instagram Reels, VK Clips
    },
    {
      title: "3 секретных промпта для генерации видео 4K",
      hookText: "Вот почему твои AI-ролики выглядят дёшево (исправь 1 слово)",
      durationSec: 31,
      tags: "промты,ai,видео",
      offerName: "AI Video Suite — 35% RevShare",
      productionCost: 110,
      accentColor: "#6366f1",
      projectId: projAi.id,
      gradient: "from-indigo-600 via-purple-600 to-cyan-500",
      channelIndices: [0, 1, 2, 3],
    },
    {
      title: "Карманный мини-проектор 4K — тест в полной темноте",
      hookText: "Экран 120 дюймов из кармана за $39? Проверяем вживую",
      durationSec: 19,
      tags: "гаджеты,распаковка,товарка",
      offerName: "Smart Desk Gadgets — CPA $18",
      productionCost: 185,
      accentColor: "#06b6d4",
      projectId: projEcom.id,
      gradient: "from-cyan-500 via-blue-600 to-indigo-700",
      channelIndices: [4, 5, 6, 7], // Snapchat Spotlight, TikTok, YouTube Shorts, Likee
    },
    {
      title: "Умная магнитная зарядка 3-в-1 для стола",
      hookText: "Один гаджет, который убрал все провода со стола",
      durationSec: 22,
      tags: "desksetup,гаджеты,обзор",
      offerName: "Smart Desk Gadgets — CPA $18",
      productionCost: 130,
      accentColor: "#ec4899",
      projectId: projEcom.id,
      gradient: "from-rose-500 via-pink-600 to-purple-700",
      channelIndices: [4, 5, 6, 7],
    },
    {
      title: "Как переводить USDT без комиссий в 2026",
      hookText: "Перестань терять $15 на каждой транзакции — вот способ",
      durationSec: 27,
      tags: "крипто,финтех,usdt",
      offerName: "Nova Wallet — CPI $4.50",
      productionCost: 160,
      accentColor: "#f59e0b",
      projectId: projFintech.id,
      gradient: "from-amber-500 via-orange-600 to-red-600",
      channelIndices: [8, 9, 0, 1], // Instagram Reels, Rutube Shorts, TikTok, YouTube Shorts
    },
  ];

  const standaloneTitles = [
    "Разбор хука на 1.8M просмотров: что сработало в первые 2 секунды",
    "Сравниваем удержание TikTok vs Shorts на одном ролике",
    "Топ-5 бесплатных нейросетей для вертикального контента",
    "Анбоксинг самого вирусного гаджета недели",
    "Почему Reels пробивают потолок в 100K только при репостах в Direct",
    "Как автоматизировать перезалив 9:16 на 7 площадок",
    "Тест нового оффера: $480 за 24 часа с органики",
    "Ошибки в субтитрах, которые убивают досмотры",
    "Как поднять RPM в YouTube Shorts в 2.5 раза",
    "Что заливать в VK Клипы и Rutube Shorts в этом месяце",
  ];

  const gradients = [
    "from-violet-600 via-fuchsia-600 to-pink-500",
    "from-cyan-500 via-blue-600 to-indigo-700",
    "from-rose-500 via-orange-500 to-amber-500",
    "from-emerald-500 via-teal-600 to-cyan-700",
    "from-amber-500 via-pink-600 to-purple-700",
    "from-blue-600 via-indigo-600 to-violet-700",
  ];

  // Track totals per channel
  const channelTotals = new Map<
    string,
    {
      views: number;
      likes: number;
      comments: number;
      shares: number;
      saves: number;
      clicks: number;
      conversions: number;
      adRev: number;
      affRev: number;
      completionSum: number;
      videoCount: number;
    }
  >();

  for (const ch of channels) {
    channelTotals.set(ch.id, {
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      clicks: 0,
      conversions: 0,
      adRev: 0,
      affRev: 0,
      completionSum: 0,
      videoCount: 0,
    });
  }

  async function createVideoWithStats(opts: {
    channel: (typeof channels)[number];
    creativeId?: string;
    title: string;
    durationSec: number;
    gradient: string;
    daysAgo: number;
    forceViral?: boolean;
  }) {
    const { channel, creativeId, title, durationSec, gradient, daysAgo, forceViral } = opts;
    const isViral = forceViral ?? rng() > 0.78;
    const baseViews = isViral
      ? randInt(280000, 1250000)
      : randInt(24000, 165000);
    const views = Math.round(baseViews * channel.scale);
    const uniqueViewers = Math.round(views * rand(0.79, 0.93));
    const likes = Math.round(views * rand(0.055, 0.115));
    const comments = Math.round(views * rand(0.004, 0.013));
    const shares = Math.round(views * rand(0.01, 0.028));
    const saves = Math.round(views * rand(0.014, 0.036));
    const completionRate = Number(
      rand(isViral ? 61 : 36, isViral ? 88 : 64).toFixed(1)
    );
    const hookRate3s = Number(rand(isViral ? 74 : 58, isViral ? 91 : 79).toFixed(1));
    const swipeAwayRate = Number((100 - hookRate3s).toFixed(1));
    const avgWatchTimeSec = Number(((durationSec * completionRate) / 100).toFixed(1));
    const linkClicks = Math.round(views * rand(0.007, 0.02));
    const conversions = Math.max(1, Math.round(linkClicks * rand(0.045, 0.11)));

    // Platform-aware monetization
    const rpmFactor =
      channel.platform === "SNAPCHAT_SPOTLIGHT"
        ? 0.95
        : channel.platform === "YOUTUBE_SHORTS"
        ? 0.65
        : channel.platform === "TIKTOK"
        ? 0.55
        : 0.35;

    const adRevenue = Number(((views / 1000) * rand(0.25, 0.9) * rpmFactor).toFixed(2));
    const affiliateRevenue = Number((conversions * rand(5.5, 16.5)).toFixed(2));
    const spend = Number(rand(25, 115).toFixed(2));
    const totalRev = adRevenue + affiliateRevenue;
    const rpm = Number(((totalRev / views) * 1000).toFixed(2));
    const cpm = Number(((spend / views) * 1000).toFixed(2));
    const viralScore = isViral
      ? Number(rand(85, 99).toFixed(1))
      : Number(rand(44, 77).toFixed(1));

    const publishedAt = new Date(Date.now() - daysAgo * 86400000);

    const video = await prisma.video.create({
      data: {
        channelId: channel.id,
        creativeId: creativeId ?? null,
        platform: channel.platform,
        externalId: `v_${channel.platform.toLowerCase()}_${randInt(100000, 999999)}`,
        title,
        caption: `${title} #9x16 #shorts #reels #traffic`,
        videoUrl: `https://bip.app/v/${channel.handle.replace("@", "")}`,
        thumbnailGradient: gradient,
        publishedAt,
        durationSec,
        views,
        uniqueViewers,
        likes,
        comments,
        shares,
        saves,
        avgWatchTimeSec,
        completionRate,
        hookRate3s,
        swipeAwayRate,
        linkClicks,
        conversions,
        adRevenue,
        affiliateRevenue,
        spend,
        rpm,
        cpm,
        viralScore,
        isViral,
        retentionCurveJson: JSON.stringify(makeRetentionCurve(durationSec, completionRate)),
        trafficSourcesJson: JSON.stringify(makeTrafficSources(channel.platform)),
        audienceGeoJson: JSON.stringify(makeAudienceGeo(channel.platform)),
      },
    });

    // Generate 14 days of VideoDailyStat (exponential decay + spike)
    const today = new Date();
    const statDays = Math.min(14, Math.max(3, daysAgo + 1));
    const weights: number[] = [];
    for (let d = 0; d < statDays; d++) {
      // Viral spike around day 1-3 after publish
      const w = Math.exp(-Math.abs(d - 1.5) * 0.35) + rand(0.05, 0.25);
      weights.push(w);
    }
    const weightSum = weights.reduce((a, b) => a + b, 0);

    for (let d = 0; d < statDays; d++) {
      const dt = new Date(today.getTime() - (statDays - 1 - d) * 86400000);
      const dateStr = dt.toISOString().slice(0, 10);
      const ratio = weights[d] / weightSum;
      await prisma.videoDailyStat.create({
        data: {
          videoId: video.id,
          date: dateStr,
          views: Math.max(50, Math.round(views * ratio)),
          likes: Math.round(likes * ratio),
          comments: Math.round(comments * ratio),
          shares: Math.round(shares * ratio),
          saves: Math.round(saves * ratio),
          linkClicks: Math.round(linkClicks * ratio),
          conversions: Math.round(conversions * ratio),
          revenue: Number((totalRev * ratio).toFixed(2)),
        },
      });
    }

    const agg = channelTotals.get(channel.id)!;
    agg.views += views;
    agg.likes += likes;
    agg.comments += comments;
    agg.shares += shares;
    agg.saves += saves;
    agg.clicks += linkClicks;
    agg.conversions += conversions;
    agg.adRev += adRevenue;
    agg.affRev += affiliateRevenue;
    agg.completionSum += completionRate;
    agg.videoCount += 1;
  }

  // Create Creatives and their cross-platform reupload videos
  for (let ci = 0; ci < creativeDefs.length; ci++) {
    const cDef = creativeDefs[ci];
    const creative = await prisma.creative.create({
      data: {
        workspaceId: workspace.id,
        projectId: cDef.projectId,
        title: cDef.title,
        hookText: cDef.hookText,
        durationSec: cDef.durationSec,
        tags: cDef.tags,
        offerName: cDef.offerName,
        productionCost: cDef.productionCost,
        accentColor: cDef.accentColor,
      },
    });

    for (let j = 0; j < cDef.channelIndices.length; j++) {
      const ch = channels[cDef.channelIndices[j]];
      await createVideoWithStats({
        channel: ch,
        creativeId: creative.id,
        title: cDef.title,
        durationSec: cDef.durationSec,
        gradient: cDef.gradient,
        daysAgo: 3 + ci * 3 + j,
        forceViral: j === 0 && ci < 3,
      });
    }
  }

  // Create additional standalone videos per channel (2 per channel = 20 more videos)
  for (let i = 0; i < channels.length; i++) {
    const ch = channels[i];
    for (let k = 0; k < 2; k++) {
      const titleIdx = (i * 2 + k) % standaloneTitles.length;
      await createVideoWithStats({
        channel: ch,
        title: standaloneTitles[titleIdx],
        durationSec: randInt(15, 45),
        gradient: gradients[(i + k) % gradients.length],
        daysAgo: randInt(1, 24),
      });
    }
  }

  // Finalize channel totals & create 30 days of ChannelDailyStat
  const today = new Date();
  for (const ch of channels) {
    const agg = channelTotals.get(ch.id)!;
    const er =
      agg.views > 0
        ? Number(
            (
              ((agg.likes + agg.comments + agg.shares + agg.saves) / agg.views) *
              100
            ).toFixed(2)
          )
        : 0;
    const avgComp =
      agg.videoCount > 0
        ? Number((agg.completionSum / agg.videoCount).toFixed(1))
        : 45;

    await prisma.channel.update({
      where: { id: ch.id },
      data: {
        totalViews: agg.views,
        totalLikes: agg.likes,
        totalComments: agg.comments,
        totalShares: agg.shares,
        totalSaves: agg.saves,
        engagementRate: er,
        avgCompletion: avgComp,
        adRevenue: Number(agg.adRev.toFixed(2)),
        affiliateRevenue: Number(agg.affRev.toFixed(2)),
        linkClicks: agg.clicks,
        conversions: agg.conversions,
      },
    });

    // Generate 30 days of realistic upward-trending daily metrics
    let runningFollowers = Math.max(2000, ch.followers - ch.followersGrowth);
    const dayWeights: number[] = [];
    for (let d = 0; d < 30; d++) {
      const trend = 0.72 + (d / 30) * 0.58;
      const wave = 1 + Math.sin(d * 0.65) * 0.22;
      const spike = d === 22 || d === 26 ? 1.55 : 1;
      dayWeights.push(trend * wave * spike * rand(0.82, 1.18));
    }
    const totalW = dayWeights.reduce((a, b) => a + b, 0);

    for (let d = 0; d < 30; d++) {
      const dt = new Date(today.getTime() - (29 - d) * 86400000);
      const dateStr = dt.toISOString().slice(0, 10);
      const r = dayWeights[d] / totalW;
      const dViews = Math.max(400, Math.round(agg.views * r));
      const dLikes = Math.round(agg.likes * r);
      const dComments = Math.round(agg.comments * r);
      const dShares = Math.round(agg.shares * r);
      const dSaves = Math.round(agg.saves * r);
      const dFollowers = Math.max(15, Math.round(ch.followersGrowth * r));
      runningFollowers += dFollowers;

      await prisma.channelDailyStat.create({
        data: {
          channelId: ch.id,
          date: dateStr,
          views: dViews,
          likes: dLikes,
          comments: dComments,
          shares: dShares,
          saves: dSaves,
          followersDelta: dFollowers,
          followersTotal: runningFollowers,
          linkClicks: Math.round(agg.clicks * r),
          conversions: Math.round(agg.conversions * r),
          adRevenue: Number((agg.adRev * r).toFixed(2)),
          affiliateRevenue: Number((agg.affRev * r).toFixed(2)),
          spend: Number((ch.adSpend / 30).toFixed(2)),
          watchTimeHours: Number(((dViews * 22) / 3600).toFixed(1)),
        },
      });
    }

    await prisma.syncLog.create({
      data: {
        workspaceId: workspace.id,
        channelId: ch.id,
        platform: ch.platform,
        status: "SUCCESS",
        recordsUpdated: agg.videoCount,
        message: `Импортировано ${agg.videoCount} роликов 9:16 и 30 дней статистики (${ch.handle})`,
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
