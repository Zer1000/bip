import { prisma } from "@/lib/prisma";
import {
  PLATFORMS,
  type PlatformKey,
  isPlatformOAuthConfigured,
} from "@/lib/platforms";
import { connectOrUpdateLiveYouTubeChannel } from "@/lib/providers/youtube-live";

const GRADIENTS = [
  "from-violet-600 via-fuchsia-600 to-pink-500",
  "from-cyan-500 via-blue-600 to-indigo-700",
  "from-rose-500 via-orange-500 to-amber-500",
  "from-emerald-500 via-teal-600 to-cyan-700",
  "from-amber-500 via-pink-600 to-purple-700",
  "from-blue-600 via-indigo-600 to-violet-700",
];

const DEMO_TITLES = [
  "Этот AI-инструмент заменяет целую команду монтажа за 30 секунд",
  "Почему 90% креативов сливают бюджет в первые 3 секунды",
  "Как мы залили 1.2M просмотров на бесплатном трафике без вложений",
  "Тест нового хука: удержание 84% на 9:16 ролике",
  "Разбор связки: 1 видео → 7 платформ → $3,400 за неделю",
  "Секретная фишка алгоритмов рекомендаций в 2026",
  "Топ-3 ошибки при перезаливе Reels и Shorts",
];

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

export function buildRetentionCurve(durationSec: number, completionRate: number) {
  const points: { second: number; pct: number }[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const pctProgress = i / steps;
    const second = Math.round(durationSec * pctProgress);
    let pct: number;
    if (i === 0) {
      pct = 100;
    } else if (i === 1) {
      pct = Math.round(Math.min(96, Math.max(58, completionRate + 26 + rand(-4, 4))));
    } else {
      const decay = Math.pow(1 - pctProgress, 0.72);
      pct = Math.round(
        Math.max(
          completionRate * 0.75,
          completionRate + (92 - completionRate) * decay * 0.65 + rand(-3, 3)
        )
      );
    }
    points.push({ second, pct: Math.min(100, Math.max(8, pct)) });
  }
  return points;
}

export function buildTrafficSources(platform: PlatformKey) {
  switch (platform) {
    case "YOUTUBE_SHORTS":
      return [
        { source: "Лента Shorts", pct: 76 },
        { source: "Поиск YouTube", pct: 11 },
        { source: "Страница канала", pct: 7 },
        { source: "Внешние / Репосты", pct: 6 },
      ];
    case "TIKTOK":
      return [
        { source: "Для вас (FYP)", pct: 81 },
        { source: "Профиль", pct: 8 },
        { source: "Поиск", pct: 6 },
        { source: "Звуки / Хештеги", pct: 5 },
      ];
    case "INSTAGRAM_REELS":
      return [
        { source: "Лента Reels", pct: 68 },
        { source: "Интересное (Explore)", pct: 17 },
        { source: "Репосты в Direct", pct: 10 },
        { source: "Профиль", pct: 5 },
      ];
    case "VK_CLIPS":
      return [
        { source: "Лента VK Клипов", pct: 72 },
        { source: "Сообщество", pct: 14 },
        { source: "Рекомендации", pct: 9 },
        { source: "Репосты", pct: 5 },
      ];
    default:
      return [
        { source: "Лента рекомендаций", pct: 78 },
        { source: "Профиль", pct: 11 },
        { source: "Поиск", pct: 6 },
        { source: "Репосты", pct: 5 },
      ];
  }
}

export function buildAudienceGeo(platform: PlatformKey) {
  if (platform === "VK_CLIPS" || platform === "RUTUBE_SHORTS") {
    return [
      { country: "Россия", pct: 74 },
      { country: "Казахстан", pct: 11 },
      { country: "Беларусь", pct: 8 },
      { country: "Другие", pct: 7 },
    ];
  }
  if (platform === "SNAPCHAT_SPOTLIGHT") {
    return [
      { country: "США", pct: 52 },
      { country: "Великобритания", pct: 16 },
      { country: "Германия", pct: 12 },
      { country: "Канада", pct: 10 },
      { country: "Другие", pct: 10 },
    ];
  }
  return [
    { country: "США", pct: 34 },
    { country: "Россия", pct: 22 },
    { country: "Германия", pct: 11 },
    { country: "Бразилия", pct: 10 },
    { country: "Казахстан", pct: 8 },
    { country: "Другие", pct: 15 },
  ];
}

export function getOAuthAuthorizationUrl(
  platform: PlatformKey,
  state: string
): { configured: boolean; url: string | null; providerName: string } {
  const meta = PLATFORMS[platform];
  const configured = isPlatformOAuthConfigured(platform);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const redirectUri = encodeURIComponent(
    `${appUrl}/api/integrations/oauth/callback?platform=${platform}`
  );

  if (!configured) {
    return { configured: false, url: null, providerName: meta.oauthProviderName };
  }

  const clientId = encodeURIComponent(process.env[meta.envClientIdKey] || "");
  const scope = encodeURIComponent(meta.scopes.join(" "));

  const urls: Record<PlatformKey, string> = {
    YOUTUBE_SHORTS: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}`,
    TIKTOK: `https://www.tiktok.com/v2/auth/authorize/?client_key=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${encodeURIComponent(meta.scopes.join(","))}&state=${state}`,
    INSTAGRAM_REELS: `https://www.facebook.com/v21.0/dialog/oauth?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${encodeURIComponent(meta.scopes.join(","))}&response_type=code&state=${state}`,
    VK_CLIPS: `https://oauth.vk.com/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&display=page&scope=${encodeURIComponent(meta.scopes.join(","))}&response_type=code&v=5.199&state=${state}`,
    SNAPCHAT_SPOTLIGHT: `https://accounts.snapchat.com/login/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`,
    LIKEE: `https://open.likee.video/oauth/authorize?app_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`,
    RUTUBE_SHORTS: `https://rutube.ru/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`,
  };

  return {
    configured: true,
    url: urls[platform],
    providerName: meta.oauthProviderName,
  };
}

export async function createDemoChannelForWorkspace(params: {
  workspaceId: string;
  platform: PlatformKey;
  handle: string;
  displayName: string;
  projectId?: string | null;
}) {
  const { workspaceId, platform, handle, displayName, projectId } = params;
  const meta = PLATFORMS[platform];
  const cleanHandle = handle.startsWith("@") ? handle : `@${handle}`;

  const followers = randInt(12000, 185000);
  const followersGrowth = randInt(800, 14500);
  const adSpend = Number(rand(120, 650).toFixed(2));

  const channel = await prisma.channel.create({
    data: {
      workspaceId,
      projectId: projectId || null,
      platform,
      externalId: `demo_${platform.toLowerCase()}_${Date.now()}`,
      handle: cleanHandle,
      displayName: displayName || cleanHandle.replace("@", ""),
      avatarColor: meta.color,
      profileUrl: `https://bip.app/channel/${cleanHandle.replace("@", "")}`,
      connectionMode: "DEMO",
      status: "CONNECTED",
      followers,
      followersGrowth,
      adSpend,
      lastSyncedAt: new Date(),
    },
  });

  // Generate 6 videos
  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalShares = 0;
  let totalSaves = 0;
  let totalClicks = 0;
  let totalConversions = 0;
  let totalAdRev = 0;
  let totalAffRev = 0;
  let completionSum = 0;

  const videoCount = 6;
  for (let i = 0; i < videoCount; i++) {
    const isViral = i === 0 && Math.random() > 0.35;
    const views = isViral ? randInt(180000, 640000) : randInt(14000, 95000);
    const likes = Math.round(views * rand(0.055, 0.11));
    const comments = Math.round(views * rand(0.004, 0.012));
    const shares = Math.round(views * rand(0.008, 0.025));
    const saves = Math.round(views * rand(0.012, 0.032));
    const durationSec = randInt(16, 48);
    const completionRate = Number(rand(isViral ? 58 : 34, isViral ? 82 : 62).toFixed(1));
    const hookRate3s = Number(rand(62, 86).toFixed(1));
    const swipeAwayRate = Number((100 - hookRate3s).toFixed(1));
    const avgWatchTimeSec = Number(((durationSec * completionRate) / 100).toFixed(1));
    const linkClicks = Math.round(views * rand(0.006, 0.018));
    const conversions = Math.max(1, Math.round(linkClicks * rand(0.04, 0.11)));
    const adRevenue = Number(((views / 1000) * rand(0.18, 0.85)).toFixed(2));
    const affiliateRevenue = Number((conversions * rand(4.5, 16)).toFixed(2));
    const spend = Number(rand(15, 75).toFixed(2));
    const totalRev = adRevenue + affiliateRevenue;
    const rpm = Number(((totalRev / views) * 1000).toFixed(2));
    const cpm = Number(((spend / views) * 1000).toFixed(2));

    const publishedAt = new Date(Date.now() - (i * 3 + randInt(1, 3)) * 86400000);

    await prisma.video.create({
      data: {
        channelId: channel.id,
        platform,
        externalId: `vid_${channel.id}_${i}`,
        title: DEMO_TITLES[(i + randInt(0, DEMO_TITLES.length - 1)) % DEMO_TITLES.length],
        caption: `#shorts #reels #traffic #9x16 ${cleanHandle}`,
        thumbnailGradient: GRADIENTS[i % GRADIENTS.length],
        publishedAt,
        durationSec,
        views,
        uniqueViewers: Math.round(views * rand(0.78, 0.92)),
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
        viralScore: isViral ? Number(rand(84, 98).toFixed(1)) : Number(rand(42, 76).toFixed(1)),
        isViral,
        retentionCurveJson: JSON.stringify(buildRetentionCurve(durationSec, completionRate)),
        trafficSourcesJson: JSON.stringify(buildTrafficSources(platform)),
        audienceGeoJson: JSON.stringify(buildAudienceGeo(platform)),
      },
    });

    totalViews += views;
    totalLikes += likes;
    totalComments += comments;
    totalShares += shares;
    totalSaves += saves;
    totalClicks += linkClicks;
    totalConversions += conversions;
    totalAdRev += adRevenue;
    totalAffRev += affiliateRevenue;
    completionSum += completionRate;
  }

  // Generate 30 days of ChannelDailyStat
  const today = new Date();
  let runningFollowers = Math.max(1000, followers - followersGrowth);
  const dailyStepFollowers = Math.round(followersGrowth / 30);

  for (let d = 29; d >= 0; d--) {
    const dt = new Date(today.getTime() - d * 86400000);
    const dateStr = dt.toISOString().slice(0, 10);
    const weight = rand(0.6, 1.55) / 30;
    const dViews = Math.max(300, Math.round(totalViews * weight));
    const dLikes = Math.round(dViews * 0.075);
    const dComments = Math.round(dViews * 0.007);
    const dShares = Math.round(dViews * 0.015);
    const dSaves = Math.round(dViews * 0.02);
    const dDelta = Math.max(10, Math.round(dailyStepFollowers * rand(0.6, 1.5)));
    runningFollowers += dDelta;

    await prisma.channelDailyStat.create({
      data: {
        channelId: channel.id,
        date: dateStr,
        views: dViews,
        likes: dLikes,
        comments: dComments,
        shares: dShares,
        saves: dSaves,
        followersDelta: dDelta,
        followersTotal: runningFollowers,
        linkClicks: Math.round(dViews * 0.011),
        conversions: Math.max(0, Math.round(dViews * 0.0007)),
        adRevenue: Number((totalAdRev * weight).toFixed(2)),
        affiliateRevenue: Number((totalAffRev * weight).toFixed(2)),
        spend: Number((adSpend / 30).toFixed(2)),
        watchTimeHours: Number(((dViews * 21) / 3600).toFixed(1)),
      },
    });
  }

  const engagementRate =
    totalViews > 0
      ? Number((((totalLikes + totalComments + totalShares + totalSaves) / totalViews) * 100).toFixed(2))
      : 0;

  const updated = await prisma.channel.update({
    where: { id: channel.id },
    data: {
      totalViews,
      totalLikes,
      totalComments,
      totalShares,
      totalSaves,
      engagementRate,
      avgCompletion: Number((completionSum / videoCount).toFixed(1)),
      adRevenue: Number(totalAdRev.toFixed(2)),
      affiliateRevenue: Number(totalAffRev.toFixed(2)),
      linkClicks: totalClicks,
      conversions: totalConversions,
    },
  });

  await prisma.syncLog.create({
    data: {
      workspaceId,
      channelId: channel.id,
      platform,
      status: "SUCCESS",
      recordsUpdated: videoCount,
      message: `Подключён аккаунт ${cleanHandle} (${meta.name}) в Demo-режиме`,
    },
  });

  return updated;
}

export async function syncChannelMetrics(channelId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: { videos: { orderBy: { publishedAt: "desc" }, take: 5 } },
  });

  if (!channel) throw new Error("Channel not found");

  if (channel.connectionMode === "LIVE" && channel.platform === "YOUTUBE_SHORTS") {
    const prevViews = channel.totalViews;
    const res = await connectOrUpdateLiveYouTubeChannel({
      workspaceId: channel.workspaceId,
      input: channel.externalId,
    });
    return {
      channel: res.channel,
      addedViews: Math.max(0, res.totalViews - prevViews),
      addedRevenue: 0,
    };
  }

  let addedViews = 0;
  let addedLikes = 0;
  let addedComments = 0;
  let addedShares = 0;
  let addedSaves = 0;
  let addedClicks = 0;
  let addedConversions = 0;
  let addedAdRev = 0;
  let addedAffRev = 0;

  for (const video of channel.videos) {
    const dv = randInt(450, 6800);
    const dl = Math.round(dv * rand(0.06, 0.1));
    const dc = Math.round(dv * rand(0.004, 0.01));
    const dsh = Math.round(dv * rand(0.01, 0.022));
    const dsv = Math.round(dv * rand(0.012, 0.025));
    const dcl = Math.round(dv * rand(0.008, 0.016));
    const dcv = Math.max(0, Math.round(dcl * rand(0.04, 0.09)));
    const dar = Number(((dv / 1000) * rand(0.25, 0.75)).toFixed(2));
    const dafr = Number((dcv * rand(5, 14)).toFixed(2));

    const newViews = video.views + dv;
    const newTotalRev = video.adRevenue + dar + video.affiliateRevenue + dafr;

    await prisma.video.update({
      where: { id: video.id },
      data: {
        views: newViews,
        uniqueViewers: video.uniqueViewers + Math.round(dv * 0.84),
        likes: video.likes + dl,
        comments: video.comments + dc,
        shares: video.shares + dsh,
        saves: video.saves + dsv,
        linkClicks: video.linkClicks + dcl,
        conversions: video.conversions + dcv,
        adRevenue: Number((video.adRevenue + dar).toFixed(2)),
        affiliateRevenue: Number((video.affiliateRevenue + dafr).toFixed(2)),
        rpm: Number(((newTotalRev / newViews) * 1000).toFixed(2)),
      },
    });

    addedViews += dv;
    addedLikes += dl;
    addedComments += dc;
    addedShares += dsh;
    addedSaves += dsv;
    addedClicks += dcl;
    addedConversions += dcv;
    addedAdRev += dar;
    addedAffRev += dafr;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const followersDelta = randInt(15, 240);

  await prisma.channelDailyStat.upsert({
    where: { channelId_date: { channelId: channel.id, date: todayStr } },
    update: {
      views: { increment: addedViews },
      likes: { increment: addedLikes },
      comments: { increment: addedComments },
      shares: { increment: addedShares },
      saves: { increment: addedSaves },
      followersDelta: { increment: followersDelta },
      followersTotal: channel.followers + followersDelta,
      linkClicks: { increment: addedClicks },
      conversions: { increment: addedConversions },
      adRevenue: { increment: addedAdRev },
      affiliateRevenue: { increment: addedAffRev },
    },
    create: {
      channelId: channel.id,
      date: todayStr,
      views: addedViews,
      likes: addedLikes,
      comments: addedComments,
      shares: addedShares,
      saves: addedSaves,
      followersDelta,
      followersTotal: channel.followers + followersDelta,
      linkClicks: addedClicks,
      conversions: addedConversions,
      adRevenue: addedAdRev,
      affiliateRevenue: addedAffRev,
      spend: 0,
      watchTimeHours: Number(((addedViews * 20) / 3600).toFixed(1)),
    },
  });

  const newTotalViews = channel.totalViews + addedViews;
  const newTotalLikes = channel.totalLikes + addedLikes;
  const newTotalComments = channel.totalComments + addedComments;
  const newTotalShares = channel.totalShares + addedShares;
  const newTotalSaves = channel.totalSaves + addedSaves;

  const updatedChannel = await prisma.channel.update({
    where: { id: channel.id },
    data: {
      followers: channel.followers + followersDelta,
      followersGrowth: channel.followersGrowth + followersDelta,
      totalViews: newTotalViews,
      totalLikes: newTotalLikes,
      totalComments: newTotalComments,
      totalShares: newTotalShares,
      totalSaves: newTotalSaves,
      engagementRate: Number(
        (
          ((newTotalLikes + newTotalComments + newTotalShares + newTotalSaves) /
            Math.max(1, newTotalViews)) *
          100
        ).toFixed(2)
      ),
      adRevenue: Number((channel.adRevenue + addedAdRev).toFixed(2)),
      affiliateRevenue: Number((channel.affiliateRevenue + addedAffRev).toFixed(2)),
      linkClicks: channel.linkClicks + addedClicks,
      conversions: channel.conversions + addedConversions,
      lastSyncedAt: new Date(),
      status: "CONNECTED",
    },
  });

  await prisma.syncLog.create({
    data: {
      workspaceId: channel.workspaceId,
      channelId: channel.id,
      platform: channel.platform,
      status: "SUCCESS",
      recordsUpdated: channel.videos.length,
      message: `Синхронизировано +${addedViews.toLocaleString("ru-RU")} просмотров для ${channel.handle}`,
    },
  });

  return {
    channel: updatedChannel,
    addedViews,
    addedRevenue: Number((addedAdRev + addedAffRev).toFixed(2)),
  };
}
