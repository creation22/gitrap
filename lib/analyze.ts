// Everything derived from the raw GitHub data. No network, no randomness:
// the same account always produces the same report.

import type { Wrap } from "./github";

export type Streak = { length: number; start: string; end: string };

export type Analysis = {
  year: number;
  login: string;
  name: string;
  daysTracked: number;

  total: number;
  privateCount: number;
  privateShare: number;
  publicCommits: number;
  reposCreated: number;
  reviews: number;

  prTotal: number;
  prSampled: number;
  prMerged: number;
  prOpen: number;
  prClosed: number;
  mergeRate: number | null;
  fixCount: number;
  featCount: number;
  topPrefixes: { name: string; count: number }[];
  topScopes: { name: string; count: number }[];
  prByRepo: { name: string; count: number }[];
  prTitles: string[];
  outsidePrs: number;
  dominantOrg: string | null;
  orgPrShare: number;
  ossPrs: number;
  biggestPrMonth: { month: string; count: number } | null;

  longestStreak: Streak | null;
  currentStreak: number;
  zeroDays: number;
  busiestDay: { date: string; count: number } | null;
  secondBusiestDay: { date: string; count: number } | null;
  byWeekday: { name: string; count: number }[];
  weekendShare: number;
  byMonth: { month: string; label: string; count: number }[];
  calendarCounts: number[];
  calendarFirstDate: string;
  peaks: { index: number; label: string }[];
  inflection: { month: string; label: string; before: number; after: number } | null;

  history: { year: number; total: number }[];
  growth: number | null;

  languages: { name: string; bytes: number; share: number }[];
  totalBytes: number;

  repoCount: number;
  nonForkCount: number;
  forkCount: number;
  createdThisYear: number;
  stars: number;
  topRepos: { name: string; stars: number; language: string | null; description: string | null }[];
  shippedShare: number;
  shippedCount: number;

  topWorkRepos: { name: string; commits: number; isPrivate: boolean; language: string | null }[];
  ownerSpread: number;
  employedSignal: boolean;

  profile: Wrap["profile"];
  fetchedAt: string;
};

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function pct(part: number, whole: number) {
  if (!whole) return 0;
  return (part / whole) * 100;
}

export function analyze(wrap: Wrap): Analysis {
  const { profile, thisYear, repos, prs, year } = wrap;
  const days = thisYear.calendar;

  // ---- streaks and days ----
  let longest: Streak | null = null;
  let run = 0;
  let runStart = "";
  for (const d of days) {
    if (d.count > 0) {
      run += 1;
      if (run === 1) runStart = d.date;
      if (!longest || run > longest.length) longest = { length: run, start: runStart, end: d.date };
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    // Today may simply not have happened yet, so it does not break a streak.
    if (i === days.length - 1 && days[i].count === 0) continue;
    if (days[i].count > 0) currentStreak += 1;
    else break;
  }

  const ranked = [...days].sort((a, b) => b.count - a.count || a.date.localeCompare(b.date));
  const busiestDay = ranked[0]?.count ? { date: ranked[0].date, count: ranked[0].count } : null;
  const secondBusiestDay = ranked[1]?.count ? { date: ranked[1].date, count: ranked[1].count } : null;

  const weekdayTotals = new Array(7).fill(0) as number[];
  for (const d of days) weekdayTotals[d.weekday] += d.count;
  const byWeekday = weekdayTotals
    .map((count, i) => ({ name: WEEKDAYS[i], count }))
    .sort((a, b) => b.count - a.count);
  const weekendShare = pct(weekdayTotals[0] + weekdayTotals[6], thisYear.totalContributions);

  const monthTotals = new Map<string, number>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    monthTotals.set(key, (monthTotals.get(key) ?? 0) + d.count);
  }
  const byMonth = [...monthTotals.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, label: MONTHS[Number(month.slice(5, 7)) - 1], count }));

  // The month where the year changes gear: the biggest jump in trailing
  // average, measured against everything that came before it.
  let inflection: Analysis["inflection"] = null;
  if (byMonth.length >= 4) {
    let bestLift = 0;
    for (let i = 1; i < byMonth.length; i++) {
      const before = byMonth.slice(0, i).reduce((s, m) => s + m.count, 0) / i;
      const after = byMonth.slice(i).reduce((s, m) => s + m.count, 0) / (byMonth.length - i);
      const lift = after - before;
      if (lift > bestLift && after > before * 2.2 && after > 40) {
        bestLift = lift;
        inflection = {
          month: byMonth[i].month,
          label: byMonth[i].label,
          before: Math.round(before),
          after: Math.round(after),
        };
      }
    }
  }

  // ---- pull requests ----
  const prMerged = prs.filter((p) => p.state === "MERGED").length;
  const prOpen = prs.filter((p) => p.state === "OPEN").length;
  const prClosed = prs.filter((p) => p.state === "CLOSED").length;

  const prefixes = new Map<string, number>();
  const scopes = new Map<string, number>();
  const prRepos = new Map<string, number>();
  const prMonths = new Map<string, number>();
  let outsidePrs = 0;

  for (const p of prs) {
    const prefix = /^([a-z]+)[(:]/.exec(p.title.trim().toLowerCase());
    if (prefix) prefixes.set(prefix[1], (prefixes.get(prefix[1]) ?? 0) + 1);
    const scope = /^[a-z]+\(([^)]{1,30})\)/.exec(p.title.trim().toLowerCase());
    if (scope) scopes.set(scope[1], (scopes.get(scope[1]) ?? 0) + 1);
    prRepos.set(p.repo, (prRepos.get(p.repo) ?? 0) + 1);
    const m = p.createdAt.slice(0, 7);
    prMonths.set(m, (prMonths.get(m) ?? 0) + 1);
    if (p.repo.split("/")[0].toLowerCase() !== profile.login.toLowerCase()) outsidePrs += 1;
  }

  const sortMap = (m: Map<string, number>) =>
    [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  const prMonthRanked = sortMap(prMonths);

  // Which owner takes most of the year's pull requests, ignoring the user's
  // own account. That owner is the employer, as far as the graph can tell.
  const ownerPrs = new Map<string, number>();
  for (const p of prs) {
    const owner = p.repo.split("/")[0].toLowerCase();
    if (owner === profile.login.toLowerCase()) continue;
    ownerPrs.set(owner, (ownerPrs.get(owner) ?? 0) + 1);
  }
  const ownerRanked = sortMap(ownerPrs);
  const dominantOrg = ownerRanked[0]?.name ?? null;
  const orgPrShare = dominantOrg ? pct(ownerRanked[0].count, Math.max(prs.length, 1)) : 0;
  // Open source, strictly: somebody else's repo that is not the employer's.
  const ossPrs = ownerRanked.slice(1).reduce((t, o) => t + o.count, 0);

  // ---- languages ----
  const langBytes = new Map<string, number>();
  for (const r of repos) {
    if (r.isFork) continue;
    for (const l of r.languages) langBytes.set(l.name, (langBytes.get(l.name) ?? 0) + l.size);
  }
  const totalBytes = [...langBytes.values()].reduce((s, v) => s + v, 0);
  const languages = [...langBytes.entries()]
    .map(([name, bytes]) => ({ name, bytes, share: pct(bytes, totalBytes) }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 8);

  // ---- repos ----
  const nonFork = repos.filter((r) => !r.isFork);
  const createdThisYear = repos.filter((r) => r.createdAt.startsWith(String(year))).length;
  const stars = repos.reduce((s, r) => s + r.stars, 0);
  const shippedCount = nonFork.filter((r) => r.hasHomepage).length;

  const topRepos = [...repos]
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 6)
    .map((r) => ({
      name: r.name,
      stars: r.stars,
      language: r.languages[0]?.name ?? null,
      description: r.description,
    }));

  // ---- where the work went ----
  const topWorkRepos = thisYear.byRepo.slice(0, 8).map((r) => ({
    name: r.nameWithOwner,
    commits: r.commits,
    isPrivate: r.isPrivate,
    language: r.language,
  }));
  const owners = new Set(thisYear.byRepo.map((r) => r.owner.toLowerCase()));
  owners.delete(profile.login.toLowerCase());

  const privateShare = pct(thisYear.restrictedContributions, thisYear.totalContributions);
  const prev = wrap.history.find((h) => h.year === year - 1);
  const growth = prev && prev.total > 0 ? thisYear.totalContributions / prev.total : null;

  const concentrated = prRepos.size > 0 && sortMap(prRepos)[0].count / Math.max(prs.length, 1) > 0.25;

  return {
    year,
    login: profile.login,
    name: profile.name?.trim() || profile.login,
    daysTracked: days.length,

    total: thisYear.totalContributions,
    privateCount: thisYear.restrictedContributions,
    privateShare,
    publicCommits: thisYear.commits,
    reposCreated: thisYear.repositoriesCreated,
    reviews: thisYear.reviews,

    prTotal: wrap.prTotal,
    prSampled: prs.length,
    prMerged,
    prOpen,
    prClosed,
    mergeRate: prs.length ? pct(prMerged, prs.length) : null,
    fixCount: prefixes.get("fix") ?? 0,
    featCount: (prefixes.get("feat") ?? 0) + (prefixes.get("feature") ?? 0),
    topPrefixes: sortMap(prefixes).slice(0, 6),
    topScopes: sortMap(scopes).slice(0, 8),
    prByRepo: sortMap(prRepos).slice(0, 8),
    prTitles: prs.map((p) => p.title),
    outsidePrs,
    dominantOrg,
    orgPrShare,
    ossPrs,
    biggestPrMonth: prMonthRanked[0]
      ? { month: prMonthRanked[0].name, count: prMonthRanked[0].count }
      : null,

    longestStreak: longest,
    currentStreak,
    zeroDays: days.filter((d) => d.count === 0).length,
    busiestDay,
    secondBusiestDay,
    byWeekday,
    weekendShare,
    byMonth,
    calendarCounts: days.map((d) => d.count),
    calendarFirstDate: days[0]?.date ?? "",
    peaks: [busiestDay, secondBusiestDay]
      .filter((d): d is { date: string; count: number } => Boolean(d))
      .map((d) => ({
        index: days.findIndex((x) => x.date === d.date),
        label: `${fmtDate(d.date)} / ${d.count}`,
      }))
      .filter((d) => d.index >= 0),
    inflection,

    history: [...wrap.history, { year, total: thisYear.totalContributions }],
    growth,

    languages,
    totalBytes,

    repoCount: repos.length,
    nonForkCount: nonFork.length,
    forkCount: repos.length - nonFork.length,
    createdThisYear,
    stars,
    topRepos,
    shippedShare: pct(shippedCount, Math.max(nonFork.length, 1)),
    shippedCount,

    topWorkRepos,
    ownerSpread: owners.size,
    employedSignal: privateShare > 35 || (owners.size > 0 && concentrated),

    profile,
    fetchedAt: wrap.fetchedAt,
  };
}

export function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00Z" : ""));
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function fmtBytes(n: number): string {
  if (n > 1_000_000) return `${(n / 1_000_000).toFixed(2)} mb`;
  if (n > 1000) return `${(n / 1000).toFixed(0)} kb`;
  return `${n} b`;
}
