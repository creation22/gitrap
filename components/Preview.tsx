// The sample wrap on the landing page. Real data for a real account, pulled
// at revalidate time, so the card on the front page is the product rather
// than a drawing of it.

import { Heat } from "./Charts";
import { fmt, type Analysis } from "@/lib/analyze";
import type { Prediction } from "@/lib/predict";

/** One true, checkable superlative for the blue badge. */
function highlight(a: Analysis) {
  if (a.growth && a.growth >= 1.5) return `${a.growth.toFixed(1)} times last year`;
  if (a.longestStreak && a.longestStreak.length >= 30) return `${a.longestStreak.length} days without a break`;
  if (a.busiestDay) return `${a.busiestDay.count} contributions in one day`;
  return `${fmt(a.total)} contributions`;
}

function line(a: Analysis, domain: string | null) {
  const where =
    a.privateShare > 40
      ? `${a.privateShare.toFixed(0)}% of it behind a company wall`
      : "all of it in the open";
  const lang = a.languages[0] ? `, mostly ${a.languages[0].name.toLowerCase()}` : "";
  return `${fmt(a.total)} contributions, ${where}${domain ? `, ${domain}` : lang}.`;
}

export default function Preview({
  a,
  p,
  domain,
  topPr,
}: {
  a: Analysis;
  p: Prediction;
  domain: string | null;
  topPr: string | null;
}) {
  return (
    <article className="pv">
      <header className="pv-top">
        <span>
          <b>gitrap</b>
          <i>wrapped</i>
        </span>
        <span className="pv-yr">
          {a.year} on github
        </span>
      </header>

      <div className="pv-who">
        <img src={a.profile.avatarUrl} alt="" width={44} height={44} />
        <div>
          <b>@{a.login}</b>
          <span>{a.name !== a.login ? a.name.toLowerCase() : `${a.nonForkCount} repos of their own`}</span>
        </div>
      </div>

      <p className="pv-arch">{p.archetype}</p>

      <p className="pv-badge">{highlight(a)}</p>

      <p className="pv-line">{line(a, domain)}</p>

      <div className="pv-heat">
        <Heat counts={a.calendarCounts} firstDate={a.calendarFirstDate} />
      </div>

      <div className="pv-stats">
        <div>
          <b>{fmt(a.total)}</b>
          <i>contributions</i>
        </div>
        <div>
          <b>{fmt(a.prTotal > 20 ? a.prTotal : a.publicCommits)}</b>
          <i>{a.prTotal > 20 ? "pull requests" : "public commits"}</i>
        </div>
        <div>
          <b>{a.longestStreak?.length ?? 0} days</b>
          <i>best streak</i>
        </div>
        <div>
          <b>{a.byMonth.reduce((t, m) => (m.count > t.count ? m : t), a.byMonth[0]).label}</b>
          <i>loudest month</i>
        </div>
      </div>

      {topPr ? (
        <div className="pv-quote">
          <header>
            <span>a pull request from the year</span>
            <span>{a.prByRepo[0] ? a.prByRepo[0].name.split("/").pop() : ""}</span>
          </header>
          <p>{topPr}</p>
        </div>
      ) : null}

      <footer className="pv-foot">
        <span>get yours</span>
        <span>gitrap</span>
      </footer>
    </article>
  );
}
