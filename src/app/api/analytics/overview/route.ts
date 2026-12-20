import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { PLATFORM_LIST, getPlatformMeta } from "@/lib/platforms";
import { calcEr, calcRoi, calcRpm } from "@/lib/format";

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const days = Math.min(90, Math.max(7, Number(searchParams.get("days") || 30)));
  const projectId = searchParams.get("projectId") || undefined;
  const platform = searchParams.get("platform") || undefined;

  const sinceDate = new Date(Date.now() - (days - 1) * 86400000)
    .toISOString()
    .slice(0, 10);

  const channelWhere = {
    workspaceId: ctx.workspace.id,
    ...(projectId ? { projectId } : {}),
    ...(platform ? { platform } : {}),
  };

  const [projects, channels, dailyStats, videos] = await Promise.all([
    prisma.project.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "asc" },
    }),
    prisma.channel.findMany({
      where: channelWhere,
      include: {
        project: true,
        _count: { select: { videos: true } },
      },
      orderBy: { totalViews: "desc" },
    }),
    prisma.channelDailyStat.findMany({
      where: {
        channel: channelWhere,
        date: { gte: sinceDate },
      },
      include: {
        channel: { select: { platform: true } },
      },
      orderBy: { date: "asc" },
    }),
    prisma.video.findMany({
      where: { channel: channelWhere },
      include: {
        channel: {
          select: { id: true, handle: true, displayName: true, platform: true, projectId: true },
        },
        creative: { select: { id: true, title: true } },
      },
      orderBy: { views: "desc" },
      take: 100,
    }),
  ]);

  // Aggregate daily stats
  const byDate = new Map<
    string,
    {
      date: string;
      views: number;
      likes: number;
      comments: number;
      shares: number;
      saves: number;
      followersDelta: number;
      linkClicks: number;
      conversions: number;
      adRevenue: number;
      affiliateRevenue: number;
      revenue: number;
      spend: number;
      watchTimeHours: number;
      [platformKey: string]: string | number;
    }
  >();

  for (const row of dailyStats) {
    let entry = byDate.get(row.date);
    if (!entry) {
      entry = {
        date: row.date,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        followersDelta: 0,
        linkClicks: 0,
        conversions: 0,
        adRevenue: 0,
        affiliateRevenue: 0,
        revenue: 0,
        spend: 0,
        watchTimeHours: 0,
      };
      for (const p of PLATFORM_LIST) {
        entry[p.key] = 0;
      }
      byDate.set(row.date, entry);
    }
    entry.views += row.views;
    entry.likes += row.likes;
    entry.comments += row.comments;
    entry.shares += row.shares;
    entry.saves += row.saves;
    entry.followersDelta += row.followersDelta;
    entry.linkClicks += row.linkClicks;
    entry.conversions += row.conversions;
    entry.adRevenue = Number((entry.adRevenue + row.adRevenue).toFixed(2));
    entry.affiliateRevenue = Number(
      (entry.affiliateRevenue + row.affiliateRevenue).toFixed(2)
    );
    entry.revenue = Number(
      (entry.revenue + row.adRevenue + row.affiliateRevenue).toFixed(2)
    );
    entry.spend = Number((entry.spend + row.spend).toFixed(2));
    entry.watchTimeHours = Number(
      (entry.watchTimeHours + row.watchTimeHours).toFixed(1)
    );
    const pKey = row.channel.platform;
    entry[pKey] = Number(entry[pKey] || 0) + row.views;
  }

  const timeSeries = Array.from(byDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Totals from selected period
  const totals = timeSeries.reduce(
    (acc, d) => {
      acc.views += d.views;
      acc.likes += d.likes;
      acc.comments += d.comments;
      acc.shares += d.shares;
      acc.saves += d.saves;
      acc.followersDelta += d.followersDelta;
      acc.linkClicks += d.linkClicks;
      acc.conversions += d.conversions;
      acc.adRevenue += d.adRevenue;
      acc.affiliateRevenue += d.affiliateRevenue;
      acc.spend += d.spend;
      acc.watchTimeHours += d.watchTimeHours;
      return acc;
    },
    {
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      followersDelta: 0,
      linkClicks: 0,
      conversions: 0,
      adRevenue: 0,
      affiliateRevenue: 0,
      spend: 0,
      watchTimeHours: 0,
    }
  );

  const totalRevenue = Number((totals.adRevenue + totals.affiliateRevenue).toFixed(2));
  const totalFollowers = channels.reduce((s, c) => s + c.followers, 0);
  const avgCompletion =
    channels.length > 0
      ? Number(
          (
            channels.reduce((s, c) => s + c.avgCompletion, 0) / channels.length
          ).toFixed(1)
        )
      : 0;
  const avgEr = Number(
    calcEr(
      totals.views,
      totals.likes,
      totals.comments,
      totals.shares,
      totals.saves
    ).toFixed(2)
  );
  const roi = Number(calcRoi(totalRevenue, totals.spend).toFixed(1));
  const rpm = Number(calcRpm(totalRevenue, totals.views).toFixed(2));
  const ctr =
    totals.views > 0
      ? Number(((totals.linkClicks / totals.views) * 100).toFixed(2))
      : 0;
  const cr =
    totals.linkClicks > 0
      ? Number(((totals.conversions / totals.linkClicks) * 100).toFixed(2))
      : 0;

  // Platform breakdown
  const platformMap = new Map<
    string,
    {
      platform: string;
      name: string;
      slug: string;
      color: string;
      channelsCount: number;
      videosCount: number;
      followers: number;
      views: number;
      likes: number;
      comments: number;
      shares: number;
      saves: number;
      linkClicks: number;
      conversions: number;
      revenue: number;
      spend: number;
      avgCompletion: number;
    }
  >();

  for (const ch of channels) {
    const meta = getPlatformMeta(ch.platform);
    let item = platformMap.get(ch.platform);
    if (!item) {
      item = {
        platform: ch.platform,
        name: meta.name,
        slug: meta.slug,
        color: meta.color,
        channelsCount: 0,
        videosCount: 0,
        followers: 0,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        linkClicks: 0,
        conversions: 0,
        revenue: 0,
        spend: 0,
        avgCompletion: 0,
      };
      platformMap.set(ch.platform, item);
    }
    item.channelsCount += 1;
    item.videosCount += ch._count.videos;
    item.followers += ch.followers;
    item.views += ch.totalViews;
    item.likes += ch.totalLikes;
    item.comments += ch.totalComments;
    item.shares += ch.totalShares;
    item.saves += ch.totalSaves;
    item.linkClicks += ch.linkClicks;
    item.conversions += ch.conversions;
    item.revenue = Number((item.revenue + ch.adRevenue + ch.affiliateRevenue).toFixed(2));
    item.spend = Number((item.spend + ch.adSpend).toFixed(2));
    item.avgCompletion += ch.avgCompletion;
  }

  const platformBreakdown = Array.from(platformMap.values())
    .map((p) => ({
      ...p,
      avgCompletion:
        p.channelsCount > 0
          ? Number((p.avgCompletion / p.channelsCount).toFixed(1))
          : 0,
      er: Number(calcEr(p.views, p.likes, p.comments, p.shares, p.saves).toFixed(2)),
      rpm: Number(calcRpm(p.revenue, p.views).toFixed(2)),
      roi: Number(calcRoi(p.revenue, p.spend).toFixed(1)),
    }))
    .sort((a, b) => b.views - a.views);

  const viralVideos = videos.filter((v) => v.isViral).slice(0, 6);

  return NextResponse.json({
    days,
    kpis: {
      views: totals.views,
      likes: totals.likes,
      comments: totals.comments,
      shares: totals.shares,
      saves: totals.saves,
      followers: totalFollowers,
      followersDelta: totals.followersDelta,
      watchTimeHours: Number(totals.watchTimeHours.toFixed(1)),
      linkClicks: totals.linkClicks,
      conversions: totals.conversions,
      adRevenue: Number(totals.adRevenue.toFixed(2)),
      affiliateRevenue: Number(totals.affiliateRevenue.toFixed(2)),
      totalRevenue,
      spend: Number(totals.spend.toFixed(2)),
      profit: Number((totalRevenue - totals.spend).toFixed(2)),
      roi,
      rpm,
      avgEr,
      avgCompletion,
      ctr,
      cr,
      channelsCount: channels.length,
      videosCount: videos.length,
    },
    timeSeries,
    platformBreakdown,
    topChannels: channels.slice(0, 10),
    topVideos: videos.slice(0, 12),
    viralVideos,
    projects,
  });
}
