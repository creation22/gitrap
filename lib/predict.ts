// The 2027 call. A transparent scoring model, not a black box: every bucket
// shows the signals that pushed it up, and the odds always add to 100.

import type { Analysis } from "./analyze";
import { fmt } from "./analyze";

export type Bet = {
  key: string;
  odds: number;
  title: string;
  companies: string;
  because: string;
};

export type Mover = { label: string; text: string };

export type Prediction = {
  bets: Bet[];
  headline: { odds: number; title: string; body: string };
  archetype: string;
  movers: Mover[];
  signals: { label: string; value: number; note: string }[];
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));

const PAYMENT_WORDS = ["payment", "pay", "stripe", "billing", "invoice", "checkout", "refund", "subscription", "gateway", "wallet", "upi", "ledger"];
const SYSTEMS = ["Python", "Go", "Rust", "C", "C++", "Zig", "Java", "Scala", "Elixir", "Ruby"];
const WEB = ["JavaScript", "TypeScript", "CSS", "HTML", "Svelte", "Vue", "Astro"];

export function predict(a: Analysis): Prediction {
  const langShare = (names: string[]) =>
    a.languages.filter((l) => names.includes(l.name)).reduce((s, l) => s + l.share, 0) / 100;

  const paymentish =
    a.topScopes.some((s) => PAYMENT_WORDS.some((w) => s.name.includes(w))) ||
    a.prByRepo.some((r) => PAYMENT_WORDS.some((w) => r.name.toLowerCase().includes(w)));

  const s = {
    velocity: clamp(a.total / 1200),
    prVolume: clamp(a.prTotal / 250),
    merge: a.mergeRate === null ? 0.5 : a.mergeRate / 100,
    employed: clamp(a.privateShare / 35),
    concentration: clamp(a.orgPrShare / 70),
    reviewing: clamp(a.reviews / 80),
    oss: clamp(a.ossPrs / 12),
    product: clamp(a.shippedShare / 55),
    reputation: clamp((a.stars + a.profile.followers * 2) / 600),
    newRepos: clamp(a.createdThisYear / 22),
    systems: langShare(SYSTEMS),
    web: langShare(WEB),
    payments: paymentish ? 1 : 0,
    grind: clamp((a.longestStreak?.length ?? 0) / 60),
    tenure: clamp((Date.now() - new Date(a.profile.createdAt).getTime()) / (1000 * 60 * 60 * 24 * 365 * 6)),
  };

  const raw: { key: string; title: string; companies: string; score: number; because: string }[] = [
    {
      key: "stay",
      title: "stays put, and the title finally catches up to the scope",
      companies: "the company already in the commit log",
      score:
        6 +
        s.employed * 30 +
        s.concentration * 22 +
        s.velocity * 8 +
        s.merge * 6 -
        s.product * 8 -
        s.oss * 6,
      because: a.employedSignal
        ? `${a.privateShare.toFixed(0)}% of the year is in private repos and ${a.orgPrShare.toFixed(0)}% of the pull requests go to one owner. that is someone with a job and the keys to it.`
        : `no strong employer signal in the graph, so this one is mostly a floor, not a read.`,
    },
    {
      key: "founding",
      title: "founding or first-five engineer at a funded startup",
      companies: "seed to series a, consumer ai or developer product, remote first",
      score:
        8 +
        s.velocity * 26 +
        s.prVolume * 16 +
        s.product * 14 +
        s.grind * 8 +
        s.employed * 6 -
        s.reviewing * 4,
      because: `${fmt(a.prTotal)} pull requests and ${fmt(a.total)} contributions in one year is the throughput an early team is actually buying.${a.shippedCount > 3 ? ` ${a.shippedCount} repos point at a live url, so the shipping instinct is already there.` : ""}`,
    },
    {
      key: "founder",
      title: "goes back to building their own thing full time",
      companies: "one of their own repos, with a landing page and a price on it",
      score:
        4 +
        s.product * 24 +
        s.newRepos * 16 +
        s.reputation * 10 +
        s.velocity * 6 -
        s.employed * 10 -
        s.concentration * 6,
      because: `${a.createdThisYear} new repos this year, and ${a.shippedCount} repos across the account point at a live url. ${a.shippedShare > 35 ? "this account treats a repo as a product, not an exercise." : "the instinct is there, though most repos stay unshipped."}`,
    },
    {
      key: "devtools",
      title: "developer tools company, on the product side",
      companies: "vercel, supabase, clerk, linear, firecrawl, cursor",
      score:
        3 +
        s.oss * 22 +
        s.web * 14 +
        s.reputation * 12 +
        s.reviewing * 8 +
        s.velocity * 4,
      because:
        a.ossPrs > 0
          ? `${a.ossPrs} pull requests into repos they do not own. that is the only door into this one and it is already ajar.`
          : `zero pull requests into anybody else's repo this year. this bucket mostly hires from open source, so the odds stay low until that changes.`,
    },
    {
      key: "lab",
      title: "product engineering at a frontier ai lab",
      companies: "anthropic, openai, deepmind, mistral",
      score:
        1.5 +
        s.systems * 16 +
        s.oss * 14 +
        s.reviewing * 12 +
        s.reputation * 10 +
        s.velocity * 5,
      because: `${(s.systems * 100).toFixed(0)}% of the public bytes are python or another systems language, and ${a.reviews === 0 ? "no code was reviewed for anybody else this year" : `${fmt(a.reviews)} reviews were given`}. labs weight both heavily.`,
    },
    {
      key: "fintech",
      title: "payments or money infrastructure",
      companies: "stripe, razorpay, adyen, cashfree",
      score: 1 + s.payments * 20 + s.systems * 5 + s.merge * 3,
      because: paymentish
        ? "there is real payments work in this year's titles: gateways, refunds, billing. that becomes a specialism whether or not it was chosen."
        : "nothing in the year touches money movement, so this stays a long shot.",
    },
    {
      key: "bigtech",
      title: "a large engineering organisation",
      companies: "google, microsoft, amazon, atlassian",
      score: 3 + s.tenure * 6 + (1 - s.product) * 7 + (1 - s.velocity) * 6 + s.reviewing * 4,
      because:
        "nothing here rules it out, but a profile this independent usually reads as a bad fit for a structured loop, and the loop usually agrees.",
    },
  ];

  // Normalise to whole percentages that add to exactly 100.
  const sum = raw.reduce((t, r) => t + Math.max(r.score, 0.5), 0);
  const scaled = raw
    .map((r) => ({ ...r, exact: (Math.max(r.score, 0.5) / sum) * 100 }))
    .sort((x, y) => y.exact - x.exact);

  let allocated = 0;
  const bets: Bet[] = scaled.map((r, i) => {
    const odds = i === scaled.length - 1 ? 100 - allocated : Math.max(1, Math.round(r.exact));
    allocated += odds;
    return { key: r.key, odds, title: r.title, companies: r.companies, because: r.because };
  });

  // Rounding can overshoot; take the difference off the leader.
  const drift = bets.reduce((t, b) => t + b.odds, 0) - 100;
  if (drift !== 0) bets[0].odds -= drift;
  bets.sort((x, y) => y.odds - x.odds);

  const top = bets[0];
  const second = bets[1];

  const headline = {
    odds: top.odds + second.odds,
    title: `${top.title}, then ${second.title}`,
    body: `the likeliest single outcome is the first one: ${top.title}. the one that follows it is the second: ${second.title}. together they are a ${top.odds + second.odds} percent bet, and everything below splits the rest. ${
      a.reviews === 0
        ? "the cheapest thing on this page that would move all of it is reviewing somebody else's code, because right now that number is zero."
        : "the strongest lever left is depth: one project carried further than the rest."
    }`,
  };

  const archetype = pickArchetype(a, s);
  return { bets, headline, archetype, movers: movers(a), signals: signalTable(a, s) };
}

function pickArchetype(a: Analysis, s: Record<string, number>): string {
  if (a.fixCount > a.featCount && a.prTotal > 40) return "the janitor with root access";
  if (s.product > 0.6 && a.createdThisYear > 12) return "the serial shipper";
  if (s.employed > 0.9 && a.reviews === 0) return "the one man backend";
  if (s.oss > 0.5) return "the open source regular";
  if (a.createdThisYear > 20) return "the idea machine";
  if (s.grind > 0.8) return "the streak keeper";
  if (a.total < 120) return "the lurker with a day job";
  return "the quiet compounder";
}

function movers(a: Analysis): Mover[] {
  const out: Mover[] = [];

  if (a.reviews < 25) {
    out.push({
      label: "review other people's code",
      text: `${a.reviews === 0 ? "zero" : fmt(a.reviews)} pull requests reviewed this year against ${fmt(a.prTotal)} opened. this is the single line that separates a fast engineer from a lead, and the cheapest one to fix.`,
    });
  }
  if (a.ossPrs < 5) {
    out.push({
      label: "land one upstream pull request",
      text: `${a.ossPrs === 0 ? "nothing" : `only ${a.ossPrs} pull requests`} went into a repo they do not own. one merged fix in a project other people use changes how every hiring manager reads this profile.`,
    });
  }
  if (a.privateShare > 50) {
    out.push({
      label: "make some of it public",
      text: `${a.privateShare.toFixed(0)}% of this year is behind a private wall. the best work on this account is invisible to anybody who has not hired them yet.`,
    });
  }
  if (a.shippedShare < 30 && a.nonForkCount > 10) {
    out.push({
      label: "give the good ones a url",
      text: `${a.shippedCount} of ${a.nonForkCount} repos point at anything live. a repo without a link reads as practice, whatever is inside it.`,
    });
  }
  if (a.createdThisYear > 14) {
    out.push({
      label: "pick one and go deeper",
      text: `${a.createdThisYear} new repos this year. breadth is already proven. the founding engineer and founder paths both pay for depth instead.`,
    });
  }
  if (a.stars < 60) {
    out.push({
      label: "write the fixes down",
      text: `${fmt(a.stars)} stars across ${fmt(a.repoCount)} repos. the work is better than the distribution. one good writeup of this year's hardest bug is worth more than the next ten repos.`,
    });
  }
  if ((a.longestStreak?.length ?? 0) > 45 && a.weekendShare > 22) {
    out.push({
      label: "keep the streak, drop the 3am",
      text: `a ${a.longestStreak?.length}-day streak and ${a.weekendShare.toFixed(0)}% of the year landing on weekends. this pace bought the best year on the account and it will not buy another one unchanged.`,
    });
  }
  if (out.length < 3) {
    out.push({
      label: "stay boring about it",
      text: `the graph is already doing the work: ${fmt(a.total)} contributions and ${a.mergeRate !== null ? `${a.mergeRate.toFixed(0)}% of pull requests merged` : "a clean log"}. the risk here is a quiet year, not a bad one.`,
    });
  }

  return out.slice(0, 6);
}

function signalTable(a: Analysis, s: Record<string, number>): Prediction["signals"] {
  return [
    { label: "throughput", value: Math.round(s.velocity * 100), note: `${fmt(a.total)} contributions` },
    { label: "shipped-ness", value: Math.round(s.product * 100), note: `${a.shippedCount} repos with a live url` },
    { label: "employed", value: Math.round(s.employed * 100), note: `${a.privateShare.toFixed(0)}% private` },
    { label: "open source", value: Math.round(s.oss * 100), note: `${a.ossPrs} outside pull requests` },
    { label: "leadership", value: Math.round(s.reviewing * 100), note: `${fmt(a.reviews)} reviews given` },
    { label: "reputation", value: Math.round(s.reputation * 100), note: `${fmt(a.stars)} stars, ${fmt(a.profile.followers)} followers` },
  ];
}
