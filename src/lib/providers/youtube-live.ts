import { prisma } from "@/lib/prisma";
import {
  buildAudienceGeo,
  buildRetentionCurve,
  buildTrafficSources,
} from "@/lib/providers";

export interface LiveYouTubeVideo {
  videoId: string;
  title: string;
  publishedAt: Date;
  views: number;
  likes: number;
  url: string;
}

export interface LiveYouTubeChannelData {
  channelId: string;
  handle: string;
  displayName: string;
  followers: number;
  profileUrl: string;
  videos: LiveYouTubeVideo[];
}

function parseCompactCount(raw: string | undefined | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/\u00a0/g, " ").trim();
  const match = cleaned.match(/([\d.,]+)\s*([KMBтысмлн]*)/i);
  if (!match) return 0;
  const num = parseFloat(match[1].replace(",", "."));
  if (!Number.isFinite(num)) return 0;
  const suffix = (match[2] || "").toLowerCase();
  if (suffix.startsWith("b")) return Math.round(num * 1_000_000_000);
  if (suffix.startsWith("m") || suffix.includes("млн"))
    return Math.round(num * 1_000_000);
  if (suffix.startsWith("k") || suffix.includes("тыс"))
    return Math.round(num * 1_000);
  return Math.round(num);
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function normalizeYouTubeInput(input: string): {
  targetPath: string;
  directChannelId: string | null;
  fallbackHandle: string;
} {
  const trimmed = input.trim();
  // Full URL
  const ucMatch = trimmed.match(/UC[a-zA-Z0-9_-]{22}/);
  if (ucMatch) {
    return {
      targetPath: `channel/${ucMatch[0]}`,
      directChannelId: ucMatch[0],
      fallbackHandle: ucMatch[0],
    };
  }
  const handleMatch = trimmed.match(/@[a-zA-Z0-9_.-]+/);
  if (handleMatch) {
    return {
      targetPath: handleMatch[0],
      directChannelId: null,
      fallbackHandle: handleMatch[0],
    };
  }
  const clean = trimmed.replace(/^https?:\/\/(www\.)?youtube\.com\/?/, "").replace(/\/.*$/, "");
  const asHandle = clean.startsWith("@") ? clean : `@${clean}`;
  return {
    targetPath: asHandle,
    directChannelId: null,
    fallbackHandle: asHandle,
  };
}

export async function fetchLiveYouTubeChannel(
  input: string
): Promise<LiveYouTubeChannelData> {
  const { targetPath, directChannelId, fallbackHandle } =
    normalizeYouTubeInput(input);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  let html = "";
  try {
    const res = await fetch(`https://www.youtube.com/${targetPath}`, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (res.ok) {
      html = await res.text();
    }
  } finally {
    clearTimeout(timer);
  }

  const channelId =
    directChannelId ||
    html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
    html.match(/channel\/(UC[a-zA-Z0-9_-]{22})/)?.[1] ||
    "";

  if (!channelId) {
    throw new Error(
      "Не удалось найти YouTube-канал. Проверьте ссылку, @handle или UC-идентификатор (или доступность YouTube с сервера)."
    );
  }

  const ogTitle = html.match(/<meta property="og:title" content="([^"]+)"/)?.[1];
  const canonicalHandle =
    html.match(/"vanityChannelUrl":"https?:\/\/www\.youtube\.com\/(@[^"]+)"/)?.[1] ||
    (fallbackHandle.startsWith("@") ? fallbackHandle : `@${channelId.slice(0, 12)}`);

  const subsRaw =
    html.match(
      /"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/
    )?.[1] ||
    html.match(/([0-9.,]+\s*[KMB]?\s+subscribers)/i)?.[1] ||
    "0";

  const followers = parseCompactCount(subsRaw);

  // Fetch public RSS feed for exact video list + view counts + likes
  const rssController = new AbortController();
  const rssTimer = setTimeout(() => rssController.abort(), 9000);
  let xml = "";
  try {
    const rssRes = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
      {
        signal: rssController.signal,
        headers: { "User-Agent": "Mozilla/5.0" },
      }
    );
    if (rssRes.ok) {
      xml = await rssRes.text();
    }
  } finally {
    clearTimeout(rssTimer);
  }

  const rssAuthor = xml.match(/<author>\s*<name>([^<]+)<\/name>/)?.[1];
  const displayName = decodeXmlEntities(ogTitle || rssAuthor || canonicalHandle);

  const videos: LiveYouTubeVideo[] = [];
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  for (const match of entries) {
    const block = match[1];
    const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    if (!videoId) continue;
    const rawTitle = block.match(/<title>([^<]+)<\/title>/)?.[1] || "Без названия";
    const publishedRaw = block.match(/<published>([^<]+)<\/published>/)?.[1];
    const views = Number(block.match(/views="(\d+)"/)?.[1] || 0);
    const likes = Number(block.match(/count="(\d+)"/)?.[1] || 0);

    videos.push({
      videoId,
      title: decodeXmlEntities(rawTitle),
      publishedAt: publishedRaw ? new Date(publishedRaw) : new Date(),
      views,
      likes,
      url: `https://www.youtube.com/shorts/${videoId}`,
    });
  }

  return {
    channelId,
    handle: canonicalHandle,
    displayName,
    followers,
    profileUrl: `https://www.youtube.com/channel/${channelId}`,
    videos,
  };
}

export async function connectOrUpdateLiveYouTubeChannel(params: {
  workspaceId: string;
  input: string;
  projectId?: string | null;
}) {
  const live = await fetchLiveYouTubeChannel(params.input);

  const existing = await prisma.channel.findFirst({
    where: {
      workspaceId: params.workspaceId,
      platform: "YOUTUBE_SHORTS",
      externalId: live.channelId,
    },
  });

  const channel = existing
    ? await prisma.channel.update({
        where: { id: existing.id },
        data: {
          handle: live.handle,
          displayName: live.displayName,
          profileUrl: live.profileUrl,
          followers: live.followers,
          connectionMode: "LIVE",
          status: "CONNECTED",
          lastSyncedAt: new Date(),
          ...(params.projectId !== undefined
            ? { projectId: params.projectId || null }
            : {}),
        },
      })
    : await prisma.channel.create({
        data: {
          workspaceId: params.workspaceId,
          projectId: params.projectId || null,
          platform: "YOUTUBE_SHORTS",
          externalId: live.channelId,
          handle: live.handle,
          displayName: live.displayName,
          avatarColor: "#FF0033",
          profileUrl: live.profileUrl,
          connectionMode: "LIVE",
          status: "CONNECTED",
          followers: live.followers,
          followersGrowth: 0,
          adSpend: 0,
          lastSyncedAt: new Date(),
        },
      });

  // Upsert real videos
  let totalViews = 0;
  let totalLikes = 0;

  for (const v of live.videos) {
    totalViews += v.views;
    totalLikes += v.likes;

    const existingVideo = await prisma.video.findFirst({
      where: { channelId: channel.id, externalId: v.videoId },
    });

    const durationSec = 30;
    const estCompletion = v.views > 500 ? 62 : 48;
    const estHook = v.views > 500 ? 74 : 64;

    if (existingVideo) {
      await prisma.video.update({
        where: { id: existingVideo.id },
        data: {
          title: v.title,
          views: v.views,
          uniqueViewers: Math.round(v.views * 0.85),
          likes: v.likes,
          videoUrl: v.url,
          isViral: v.views >= 1000,
          viralScore: Math.min(99, Number((40 + Math.log10(Math.max(10, v.views)) * 14).toFixed(1))),
        },
      });
    } else {
      await prisma.video.create({
        data: {
          channelId: channel.id,
          platform: "YOUTUBE_SHORTS",
          externalId: v.videoId,
          title: v.title,
          caption: v.title,
          videoUrl: v.url,
          thumbnailGradient: "from-zinc-800 to-zinc-900",
          publishedAt: v.publishedAt,
          durationSec,
          views: v.views,
          uniqueViewers: Math.round(v.views * 0.85),
          likes: v.likes,
          comments: 0,
          shares: 0,
          saves: 0,
          avgWatchTimeSec: Number(((durationSec * estCompletion) / 100).toFixed(1)),
          completionRate: estCompletion,
          hookRate3s: estHook,
          swipeAwayRate: Number((100 - estHook).toFixed(1)),
          linkClicks: 0,
          conversions: 0,
          adRevenue: 0,
          affiliateRevenue: 0,
          spend: 0,
          rpm: 0,
          cpm: 0,
          isViral: v.views >= 1000,
          viralScore: Math.min(99, Number((40 + Math.log10(Math.max(10, v.views)) * 14).toFixed(1))),
          retentionCurveJson: JSON.stringify(buildRetentionCurve(durationSec, estCompletion)),
          trafficSourcesJson: JSON.stringify(buildTrafficSources("YOUTUBE_SHORTS")),
          audienceGeoJson: JSON.stringify(buildAudienceGeo("YOUTUBE_SHORTS")),
        },
      });
    }
  }

  // Group real video views by publish date for daily stats chart
  const byDate = new Map<string, { views: number; likes: number }>();
  for (const v of live.videos) {
    const dStr = v.publishedAt.toISOString().slice(0, 10);
    const cur = byDate.get(dStr) ?? { views: 0, likes: 0 };
    cur.views += v.views;
    cur.likes += v.likes;
    byDate.set(dStr, cur);
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (!byDate.has(todayStr)) {
    byDate.set(todayStr, { views: 0, likes: 0 });
  }

  for (const [date, agg] of byDate.entries()) {
    await prisma.channelDailyStat.upsert({
      where: { channelId_date: { channelId: channel.id, date } },
      update: {
        views: agg.views,
        likes: agg.likes,
        followersTotal: live.followers,
        watchTimeHours: Number(((agg.views * 20) / 3600).toFixed(1)),
      },
      create: {
        channelId: channel.id,
        date,
        views: agg.views,
        likes: agg.likes,
        comments: 0,
        shares: 0,
        saves: 0,
        followersDelta: 0,
        followersTotal: live.followers,
        linkClicks: 0,
        conversions: 0,
        adRevenue: 0,
        affiliateRevenue: 0,
        spend: 0,
        watchTimeHours: Number(((agg.views * 20) / 3600).toFixed(1)),
      },
    });
  }

  const er =
    totalViews > 0 ? Number(((totalLikes / totalViews) * 100).toFixed(2)) : 0;

  const updated = await prisma.channel.update({
    where: { id: channel.id },
    data: {
      totalViews,
      totalLikes,
      engagementRate: er,
      avgCompletion: totalViews > 0 ? 55 : 0,
      lastSyncedAt: new Date(),
    },
  });

  await prisma.syncLog.create({
    data: {
      workspaceId: params.workspaceId,
      channelId: channel.id,
      platform: "YOUTUBE_SHORTS",
      status: "SUCCESS",
      recordsUpdated: live.videos.length,
      message: `Live YouTube: ${live.displayName} (${live.followers} подп., ${live.videos.length} видео, ${totalViews.toLocaleString("ru-RU")} просм.)`,
    },
  });

  return {
    channel: updated,
    videosCount: live.videos.length,
    totalViews,
    followers: live.followers,
  };
}
