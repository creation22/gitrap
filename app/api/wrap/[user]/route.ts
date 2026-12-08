import { NextResponse } from "next/server";
import { analyze } from "@/lib/analyze";
import { getWrap, WrapError } from "@/lib/github";
import { predict } from "@/lib/predict";
import { albumTitle, roast, tracklist, writeRap } from "@/lib/rap";

export const revalidate = 3600;

// The same report as the page, as json. Useful for a readme badge, an og image
// service, or anybody who wants the numbers without the design.
export async function GET(_req: Request, ctx: { params: Promise<{ user: string }> }) {
  const { user } = await ctx.params;

  try {
    const a = analyze(await getWrap(decodeURIComponent(user)));
    return NextResponse.json(
      {
        login: a.login,
        name: a.name,
        year: a.year,
        album: albumTitle(a),
        numbers: {
          contributions: a.total,
          private: a.privateCount,
          pullRequests: a.prTotal,
          merged: a.prMerged,
          mergeRatePercent: a.mergeRate,
          longestStreak: a.longestStreak,
          zeroDays: a.zeroDays,
          busiestDay: a.busiestDay,
          weekendSharePercent: a.weekendShare,
          reposCreated: a.createdThisYear,
          stars: a.stars,
          reviews: a.reviews,
        },
        languages: a.languages,
        tracklist: tracklist(a),
        rap: writeRap(a),
        roast: roast(a),
        prediction: predict(a),
        fetchedAt: a.fetchedAt,
      },
      { headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    const e = error instanceof WrapError ? error : null;
    const status = e?.code === "not_found" ? 404 : e?.code === "rate_limited" ? 429 : e?.code === "no_token" ? 500 : 502;
    return NextResponse.json({ error: e?.message ?? "upstream failure", code: e?.code ?? "upstream" }, { status });
  }
}
