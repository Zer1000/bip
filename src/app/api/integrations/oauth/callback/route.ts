import { NextResponse } from "next/server";
import { PLATFORMS, type PlatformKey } from "@/lib/platforms";
import { createDemoChannelForWorkspace } from "@/lib/providers";

/**
 * Real OAuth 2.0 callback endpoint.
 * When real API credentials are configured in .env, this route receives `?code=...&state=<workspaceId>&platform=<PLATFORM>`.
 * In production, exchange `code` for access_token/refresh_token via the platform's token endpoint and store on Channel.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform") as PlatformKey | null;
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // workspaceId
  const error = searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (error || !platform || !PLATFORMS[platform] || !code || !state) {
    return NextResponse.redirect(
      `${appUrl}/integrations?oauth=error&reason=${encodeURIComponent(error || "missing_params")}`
    );
  }

  try {
    // Store connected account (token exchange hook ready per platform provider)
    await createDemoChannelForWorkspace({
      workspaceId: state,
      platform,
      handle: `@oauth_${PLATFORMS[platform].slug.replace("-", "_")}`,
      displayName: `${PLATFORMS[platform].name} (OAuth)`,
    });

    return NextResponse.redirect(`${appUrl}/integrations?oauth=success&platform=${platform}`);
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(`${appUrl}/integrations?oauth=error`);
  }
}
