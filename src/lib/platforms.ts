export type PlatformKey =
  | "YOUTUBE_SHORTS"
  | "TIKTOK"
  | "INSTAGRAM_REELS"
  | "VK_CLIPS"
  | "SNAPCHAT_SPOTLIGHT"
  | "LIKEE"
  | "RUTUBE_SHORTS";

export interface PlatformMeta {
  key: PlatformKey;
  slug: string;
  name: string;
  shortName: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  aspectRatio: string;
  maxDurationSec: number;
  oauthProviderName: string;
  oauthDocsUrl: string;
  envClientIdKey: string;
  envClientSecretKey: string;
  scopes: string[];
  description: string;
}

export const PLATFORMS: Record<PlatformKey, PlatformMeta> = {
  YOUTUBE_SHORTS: {
    key: "YOUTUBE_SHORTS",
    slug: "youtube-shorts",
    name: "YouTube Shorts",
    shortName: "Shorts",
    color: "#FF0033",
    bgClass: "bg-red-500/15",
    textClass: "text-red-400",
    borderClass: "border-red-500/30",
    badgeClass: "bg-red-500/15 text-red-300 border border-red-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 180,
    oauthProviderName: "Google YouTube Data & Analytics API v3",
    oauthDocsUrl: "https://developers.google.com/youtube/analytics",
    envClientIdKey: "YOUTUBE_CLIENT_ID",
    envClientSecretKey: "YOUTUBE_CLIENT_SECRET",
    scopes: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/yt-analytics.readonly",
      "https://www.googleapis.com/auth/yt-analytics-monetary.readonly",
    ],
    description: "Удержание, свайпы, подписки с ленты Shorts и доход AdSense/RPM",
  },
  TIKTOK: {
    key: "TIKTOK",
    slug: "tiktok",
    name: "TikTok",
    shortName: "TikTok",
    color: "#00F2EA",
    bgClass: "bg-cyan-500/15",
    textClass: "text-cyan-300",
    borderClass: "border-cyan-500/30",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 600,
    oauthProviderName: "TikTok Display & Research API v2",
    oauthDocsUrl: "https://developers.tiktok.com/doc/overview/",
    envClientIdKey: "TIKTOK_CLIENT_KEY",
    envClientSecretKey: "TIKTOK_CLIENT_SECRET",
    scopes: ["user.info.basic", "user.info.stats", "video.list"],
    description: "Рекомендации FYP, досмотры, репосты, переходы по ссылке в профиле",
  },
  INSTAGRAM_REELS: {
    key: "INSTAGRAM_REELS",
    slug: "instagram-reels",
    name: "Instagram Reels",
    shortName: "Reels",
    color: "#E1306C",
    bgClass: "bg-pink-500/15",
    textClass: "text-pink-400",
    borderClass: "border-pink-500/30",
    badgeClass: "bg-pink-500/15 text-pink-300 border border-pink-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 90,
    oauthProviderName: "Meta Instagram Graph API",
    oauthDocsUrl: "https://developers.facebook.com/docs/instagram-api/",
    envClientIdKey: "INSTAGRAM_APP_ID",
    envClientSecretKey: "INSTAGRAM_APP_SECRET",
    scopes: ["instagram_basic", "instagram_manage_insights", "pages_show_list"],
    description: "Охваты, сохранения, пересылки в Direct и клики по офферу",
  },
  VK_CLIPS: {
    key: "VK_CLIPS",
    slug: "vk-clips",
    name: "VK Клипы",
    shortName: "VK Клипы",
    color: "#0077FF",
    bgClass: "bg-blue-500/15",
    textClass: "text-blue-400",
    borderClass: "border-blue-500/30",
    badgeClass: "bg-blue-500/15 text-blue-300 border border-blue-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 180,
    oauthProviderName: "VK ID & VK Video/Clips API",
    oauthDocsUrl: "https://dev.vk.com/ru/reference",
    envClientIdKey: "VK_APP_ID",
    envClientSecretKey: "VK_APP_SECRET",
    scopes: ["video", "stats", "groups", "offline"],
    description: "Просмотры ленты клипов, ER, переходы в сообщества и РФ-трафик",
  },
  SNAPCHAT_SPOTLIGHT: {
    key: "SNAPCHAT_SPOTLIGHT",
    slug: "snapchat-spotlight",
    name: "Snapchat Spotlight",
    shortName: "Spotlight",
    color: "#FFFC00",
    bgClass: "bg-yellow-400/15",
    textClass: "text-yellow-300",
    borderClass: "border-yellow-400/30",
    badgeClass: "bg-yellow-400/15 text-yellow-200 border border-yellow-400/30",
    aspectRatio: "9:16",
    maxDurationSec: 60,
    oauthProviderName: "Snap Kit & Creator Insights API",
    oauthDocsUrl: "https://developers.snap.com/",
    envClientIdKey: "SNAPCHAT_CLIENT_ID",
    envClientSecretKey: "SNAPCHAT_CLIENT_SECRET",
    scopes: ["snapchat-profile-api", "snapchat-marketing-api"],
    description: "Tier-1 трафик (US/EU), высокий RPM и вирусные досмотры",
  },
  LIKEE: {
    key: "LIKEE",
    slug: "likee",
    name: "Likee",
    shortName: "Likee",
    color: "#FF2E93",
    bgClass: "bg-fuchsia-500/15",
    textClass: "text-fuchsia-400",
    borderClass: "border-fuchsia-500/30",
    badgeClass: "bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 60,
    oauthProviderName: "Likee Creator Open API",
    oauthDocsUrl: "https://likee.video/",
    envClientIdKey: "LIKEE_APP_ID",
    envClientSecretKey: "LIKEE_APP_SECRET",
    scopes: ["creator.profile", "creator.analytics"],
    description: "Высокая виральность на молодёжной и СНГ/LATAM аудитории",
  },
  RUTUBE_SHORTS: {
    key: "RUTUBE_SHORTS",
    slug: "rutube-shorts",
    name: "Rutube Shorts",
    shortName: "Rutube",
    color: "#10B981",
    bgClass: "bg-emerald-500/15",
    textClass: "text-emerald-400",
    borderClass: "border-emerald-500/30",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
    aspectRatio: "9:16",
    maxDurationSec: 60,
    oauthProviderName: "Rutube Studio API",
    oauthDocsUrl: "https://rutube.ru/info/api/",
    envClientIdKey: "RUTUBE_CLIENT_ID",
    envClientSecretKey: "RUTUBE_CLIENT_SECRET",
    scopes: ["studio.read", "analytics.read"],
    description: "Органический RU-трафик и монетизация коротких роликов",
  },
};

export const PLATFORM_LIST: PlatformMeta[] = Object.values(PLATFORMS);

export function getPlatformBySlug(slug: string): PlatformMeta | undefined {
  return PLATFORM_LIST.find((p) => p.slug === slug || p.key === slug);
}

export function getPlatformMeta(key: string): PlatformMeta {
  return PLATFORMS[key as PlatformKey] ?? PLATFORMS.TIKTOK;
}

export function isPlatformOAuthConfigured(key: PlatformKey): boolean {
  const meta = PLATFORMS[key];
  const id = process.env[meta.envClientIdKey];
  const secret = process.env[meta.envClientSecretKey];
  return Boolean(id && id.trim().length > 0 && secret && secret.trim().length > 0);
}
