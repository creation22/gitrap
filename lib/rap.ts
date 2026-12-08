// The bars. Deterministic: the same account always gets the same verses, so a
// shared link reads the same for everybody. Every figure in a line is real,
// and each verse carries the figures it used underneath it.

import type { Analysis } from "./analyze";
import { fmt, fmtDate, fmtBytes } from "./analyze";

export type Verse = { label: string; bars: string[]; cites: string[] };

const MONTHS_LONG = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

function monthName(ym: string): string {
  return MONTHS_LONG[Number(ym.slice(5, 7)) - 1] ?? ym;
}

function ord(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function dayOf(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return `${ord(d.getUTCDate())} of ${MONTHS_LONG[d.getUTCMonth()]}`;
}

export function writeRap(a: Analysis): { title: string; hook: Verse; verses: Verse[] } {
  return {
    title: albumTitle(a),
    hook: hook(a),
    verses: [verseOne(a), verseTwo(a), verseThree(a), verseFour(a)].filter((v) => v.bars.length > 0),
  };
}

export function albumTitle(a: Analysis): string {
  if (a.prTotal > 30 && a.fixCount > a.featCount) return "fix more";
  if (a.createdThisYear >= 15) return "new repo, same me";
  if ((a.longestStreak?.length ?? 0) >= 50) return "no days off";
  if (a.privateShare > 60) return "behind closed doors";
  if (a.featCount > a.fixCount && a.prTotal > 30) return "ship it anyway";
  if (a.total < 150) return "quiet year, loud plans";
  return "merge before the dawn";
}

function hook(a: Analysis): Verse {
  if (a.privateShare > 25) {
    return {
      label: "hook",
      bars: [
        `${fmt(a.total)} on the board for the year,`,
        `${fmt(a.privateCount)} of it never left here.`,
        `push at midnight, merge before the dawn,`,
        `log says i was never really gone.`,
      ],
      cites: [`${fmt(a.total)} contributions`, `${fmt(a.privateCount)} in private repos`],
    };
  }
  return {
    label: "hook",
    bars: [
      `${fmt(a.total)} on the board and all of it in the light,`,
      `${fmt(a.nonForkCount)} repos open, nothing here to hide.`,
      `push at midnight, merge before the dawn,`,
      `log says i was never really gone.`,
    ],
    cites: [`${fmt(a.total)} contributions`, `${fmt(a.nonForkCount)} own repos`, "all public"],
  };
}

function verseOne(a: Analysis): Verse {
  const joined = new Date(a.profile.createdAt);
  const joinedStr = `${MONTHS_LONG[joined.getUTCMonth()]} ${joined.getUTCFullYear()}`;
  const prev = a.history.find((h) => h.year === a.year - 1);
  const first = a.history[0];
  const l1 = a.languages[0];
  const l2 = a.languages[1];
  const cites = [
    `joined ${joinedStr}`,
    ...a.history.map((h) => `${h.year}: ${fmt(h.total)}`),
  ];

  if (prev && prev.total > 0 && a.growth && a.growth >= 1.4) {
    return {
      label: "verse 1 / the climb",
      bars: [
        `signed up ${joinedStr}, left a single green square,`,
        `${fmt(first.total)} that first year, i was barely even there.`,
        `${prev.year} brought ${fmt(prev.total)} and i started finding shape,`,
        `now ${fmt(a.total)} on the board and there ain't no escape.`,
        `${fmt(a.nonForkCount)} repos mine, ${a.createdThisYear} of them born this year,`,
        `${fmtBytes(a.totalBytes)} of my own handwriting sitting here.`,
        l1 && l2
          ? `${l1.name.toLowerCase()} at ${l1.share.toFixed(0)}, ${l2.name.toLowerCase()} takes the rest,`
          : `one language carries all of it, i gave it my best,`,
        `${a.growth.toFixed(1)} times last year, go on and call it my best.`,
      ],
      cites: [...cites, `${a.growth.toFixed(1)}x growth`, l1 ? `${l1.name} ${l1.share.toFixed(1)}%` : ""].filter(Boolean),
    };
  }

  if (prev && a.growth && a.growth < 0.8) {
    return {
      label: "verse 1 / the dip",
      bars: [
        `${prev.year} ran ${fmt(prev.total)}, this one came in light,`,
        `${fmt(a.total)} on the board, i won't pretend it's right.`,
        `${a.zeroDays} days with nothing, that's the part that's true,`,
        `graph don't know the reason, it just counts what you do.`,
        `${fmt(a.nonForkCount)} repos still standing, ${a.createdThisYear} fresh off the line,`,
        `a slow year on the chart ain't the same as a decline.`,
      ],
      cites: [...cites, `${a.zeroDays} zero days`],
    };
  }

  return {
    label: "verse 1 / the arrival",
    bars: [
      `signed up ${joinedStr} and i've been here since,`,
      `${fmt(a.total)} contributions, ${a.daysTracked} days in the ledger.`,
      `${fmt(a.nonForkCount)} repos mine, ${a.createdThisYear} of them new,`,
      `${fmtBytes(a.totalBytes)} of handwriting, all of it true.`,
      l1 ? `${l1.name.toLowerCase()} runs ${l1.share.toFixed(0)} percent of everything i press,` : `one language all year, i gave it my best,`,
      `${fmt(a.stars)} stars on the pile, i'll take that, i guess.`,
    ],
    cites: [...cites, l1 ? `${l1.name} ${l1.share.toFixed(1)}%` : "", `${fmt(a.stars)} stars`].filter(Boolean),
  };
}

function verseTwo(a: Analysis): Verse {
  const top = a.prByRepo[0];
  const second = a.prByRepo[1];

  if (a.prTotal >= 20 && top) {
    const firstPr = a.byMonth.find((m) => m.count > 0);
    const bigMonth = a.biggestPrMonth;
    return {
      label: "verse 2 / the volume",
      bars: [
        `${firstPr ? monthName(firstPr.month) : "january"} was the first pull request through the door,`,
        `by december i was sitting on ${fmt(a.prTotal)} more.`,
        a.mergeRate !== null
          ? `${fmt(a.prMerged)} of them merged, call it ${a.mergeRate.toFixed(0)} percent in,`
          : `most of them merged, that's the shape of the win,`,
        `${a.prClosed} closed unmerged, that's the cost of the win.`,
        second
          ? `${top.name.split("/")[1] ?? top.name} took ${top.count}, ${second.name.split("/")[1] ?? second.name} took the rest,`
          : `${top.name.split("/")[1] ?? top.name} took ${top.count} of them, that one got my best,`,
        a.privateShare > 20
          ? `${a.privateShare.toFixed(0)} percent locked up, you can't read my best.`
          : `every line of it public, you can audit my best.`,
        bigMonth
          ? `${monthName(bigMonth.month)} ran ${bigMonth.count}, highest on the chart,`
          : `one month carried most of it, right off the start,`,
        `that wasn't a ceiling, that was where i start.`,
      ],
      cites: [
        `${fmt(a.prTotal)} pull requests`,
        `${fmt(a.prMerged)} merged of ${a.prSampled} read`,
        `${a.prClosed} closed unmerged`,
        top ? `${top.name}: ${top.count}` : "",
        bigMonth ? `${monthName(bigMonth.month)}: ${bigMonth.count} PRs` : "",
      ].filter(Boolean),
    };
  }

  // No meaningful PR trail: talk about the workshop instead.
  const topRepo = a.topRepos[0];
  return {
    label: "verse 2 / the workshop",
    bars: [
      `${a.createdThisYear} new repos this year, i don't sit on an idea,`,
      `${a.shippedCount} of them pointing at a url, that's the career.`,
      topRepo && topRepo.stars > 0
        ? `${topRepo.name} caught ${topRepo.stars}, somebody out there cared,`
        : `nobody starred it yet and honestly i don't care,`,
      `${fmt(a.publicCommits)} public commits, every one of them dared.`,
      a.prTotal > 0
        ? `${fmt(a.prTotal)} pull requests, small number, big swings,`
        : `no pull requests to speak of, i just push the thing,`,
      `main branch, my branch, same branch, i'm the king.`,
    ],
    cites: [
      `${a.createdThisYear} repos created in ${a.year}`,
      `${a.shippedCount} with a homepage`,
      `${fmt(a.publicCommits)} public commits`,
      `${fmt(a.prTotal)} pull requests`,
    ],
  };
}

function verseThree(a: Analysis): Verse {
  const streak = a.longestStreak;
  const heavy = a.byWeekday[0];
  const busy = a.busiestDay;
  const second = a.secondBusiestDay;
  const quiet = [...a.byMonth].sort((x, y) => x.count - y.count)[0];

  if (streak && streak.length >= 14 && busy) {
    return {
      label: "verse 3 / studio hours",
      bars: [
        `${streak.length} days unbroken, ${fmtDate(streak.start)} to ${fmtDate(streak.end)},`,
        `${a.zeroDays} days off the whole year, that's the trend.`,
        `${busy.count} on the ${dayOf(busy.date)}, highest spike i pressed,`,
        second
          ? `${second.count} on the ${dayOf(second.date)} when i wouldn't take a rest.`
          : `and the day right after it i still wouldn't rest.`,
        `${heavy.name} is the heavy day, ${fmt(heavy.count)} on the board,`,
        `${a.weekendShare.toFixed(0)} percent on weekends, there's no such thing as reward.`,
        quiet ? `${quiet.label} went quiet, ${quiet.count} and that was all,` : `one month went quiet and i let the silence fall,`,
        a.inflection
          ? `then ${monthName(a.inflection.month)} hit different and i answered the call.`
          : `then i picked the thing back up and answered the call.`,
      ],
      cites: [
        `longest streak ${streak.length} days (${streak.start} to ${streak.end})`,
        `${a.zeroDays} zero days of ${a.daysTracked}`,
        `peak ${busy.count} on ${busy.date}`,
        `${heavy.name} heaviest: ${fmt(heavy.count)}`,
        `${a.weekendShare.toFixed(1)}% on weekends`,
      ],
    };
  }

  return {
    label: "verse 3 / the pattern",
    bars: [
      `${a.zeroDays} empty days out of ${a.daysTracked} on the sheet,`,
      streak ? `${streak.length} in a row was the longest i could keep.` : `never strung a week of it, that's the part i keep.`,
      busy ? `${busy.count} on the ${dayOf(busy.date)}, that's the loudest i got,` : `no single loud day, just a steady little plot,`,
      `${heavy.name} does the heavy lifting, ${fmt(heavy.count)} on the clock.`,
      `${a.weekendShare.toFixed(0)} percent on a weekend, so the week don't really end,`,
      `i don't code for the squares, but i'll take 'em as a friend.`,
    ],
    cites: [
      `${a.zeroDays} zero days of ${a.daysTracked}`,
      streak ? `longest streak ${streak.length} days` : "no streak over 14 days",
      `${a.weekendShare.toFixed(1)}% on weekends`,
    ],
  };
}

function verseFour(a: Analysis): Verse {
  const scope = a.topScopes[0];
  const prefix = a.topPrefixes[0];
  const tail = [
    a.reviews === 0
      ? `zero reviews given though, that's the bar that stings,`
      : `${fmt(a.reviews)} reviews given, so i read as well as i swing,`,
    a.reviews === 0
      ? `can't lead a room you only ever ship things in.`
      : `that's the part of the job that nobody sings.`,
    a.ossPrs === 0
      ? `no outside pull requests, that's the door i ain't tried,`
      : `${a.ossPrs} outside pull requests, so the door's open wide,`,
    `${a.year} was the volume, next one's for the pride.`,
  ];

  if (a.fixCount > a.featCount && a.prTotal > 15) {
    return {
      label: "verse 4 / fix more",
      bars: [
        `${a.fixCount} fixes stacked against ${a.featCount} brand new,`,
        `i don't throw the party, i clean up after you.`,
        scope
          ? `${a.fixCount + a.featCount} titled with intent, ${scope.count} of them one scope,`
          : `every title says the thing, no guessing and no hope,`,
        prefix ? `"${prefix.name}" on the front of ${prefix.count} of them, that's the rope.` : `the prefix tells the story, that's the rope.`,
        ...tail,
      ],
      cites: [
        `${a.fixCount} fix vs ${a.featCount} feat PRs`,
        scope ? `top scope (${scope.name}): ${scope.count}` : "",
        `${fmt(a.reviews)} reviews given`,
        `${a.ossPrs} outside PRs`,
      ].filter(Boolean),
    };
  }

  if (a.featCount >= a.fixCount && a.prTotal > 15) {
    return {
      label: "verse 4 / build more",
      bars: [
        `${a.featCount} features against ${a.fixCount} repairs,`,
        `i'd rather build the room than go and fix the stairs.`,
        scope ? `${scope.count} of them scoped to ${scope.name}, i stayed in that lane,` : `one lane all year, i stayed in that lane,`,
        `shipping is the habit, the cleanup is the chain.`,
        ...tail,
      ],
      cites: [
        `${a.featCount} feat vs ${a.fixCount} fix PRs`,
        scope ? `top scope (${scope.name}): ${scope.count}` : "",
        `${fmt(a.reviews)} reviews given`,
        `${a.ossPrs} outside PRs`,
      ].filter(Boolean),
    };
  }

  return {
    label: "verse 4 / the verdict",
    bars: [
      `${fmt(a.total)} contributions and ${fmt(a.repoCount)} repos deep,`,
      `${a.createdThisYear} started this year, so i don't do a lot of sleep.`,
      `${fmt(a.stars)} stars, ${fmt(a.profile.followers)} following the feed,`,
      `small room right now, but it's the room that i need.`,
      ...tail,
    ],
    cites: [
      `${fmt(a.total)} contributions`,
      `${fmt(a.repoCount)} repos, ${a.createdThisYear} new`,
      `${fmt(a.stars)} stars, ${fmt(a.profile.followers)} followers`,
      `${fmt(a.reviews)} reviews given`,
    ],
  };
}

// The ten "tracks": the year's numbers, each with a one-line reading.
export function tracklist(a: Analysis) {
  const rows: { name: string; note: string; value: string }[] = [];

  rows.push({
    name: numberName(a.total),
    note: `contributions in ${a.year}${a.growth ? `, ${a.growth.toFixed(1)}x last year` : ""}`,
    value: fmt(a.total),
  });

  if (a.privateCount > 0) {
    rows.push({
      name: "behind closed doors",
      note: "of those, this many were in private repos",
      value: fmt(a.privateCount),
    });
  }

  if (a.prTotal > 0) {
    rows.push({
      name: a.mergeRate !== null ? `${a.mergeRate.toFixed(0)} percent` : "shipped",
      note: `${fmt(a.prTotal)} pull requests opened, ${fmt(a.prMerged)} of the ${a.prSampled} read were merged`,
      value: fmt(a.prMerged),
    });
  }

  if (a.longestStreak) {
    rows.push({
      name: `${a.longestStreak.length} days`,
      note: `longest streak, ${fmtDate(a.longestStreak.start)} to ${fmtDate(a.longestStreak.end)}`,
      value: String(a.longestStreak.length),
    });
  }

  if (a.busiestDay) {
    rows.push({
      name: "loudest day",
      note: `the ${dayOf(a.busiestDay.date)}${a.secondBusiestDay ? `, with the next loudest at ${fmt(a.secondBusiestDay.count)}` : ""}`,
      value: fmt(a.busiestDay.count),
    });
  }

  rows.push({
    name: "the quiet half",
    note: `days in ${a.year} with nothing at all, out of ${a.daysTracked}`,
    value: fmt(a.zeroDays),
  });

  rows.push({
    name: "the week has no edges",
    note: "share of the year landing on a saturday or sunday",
    value: `${a.weekendShare.toFixed(0)}%`,
  });

  rows.push({
    name: `${fmt(a.repoCount)} repos`,
    note: `public repos, ${a.createdThisYear} of them started this year`,
    value: `+${a.createdThisYear}`,
  });

  if (a.topScopes[0]) {
    rows.push({
      name: "same lane all year",
      note: `pull requests scoped (${a.topScopes[0].name}), out of ${a.prSampled} read`,
      value: fmt(a.topScopes[0].count),
    });
  } else if (a.languages[0]) {
    rows.push({
      name: a.languages[0].name.toLowerCase(),
      note: `share of ${fmtBytes(a.totalBytes)} written across ${a.nonForkCount} own repos`,
      value: `${a.languages[0].share.toFixed(0)}%`,
    });
  }

  rows.push({
    name: "reviews given",
    note: "pull requests read for somebody other than themselves",
    value: fmt(a.reviews),
  });

  return rows.slice(0, 10);
}

function numberName(n: number): string {
  const names: Record<string, string> = {
    "1": "one", "2": "two", "3": "three", "4": "four", "5": "five",
    "6": "six", "7": "seven", "8": "eight", "9": "nine", "0": "oh",
  };
  if (n < 1000) return `${n} on the board`;
  return String(n)
    .split("")
    .map((d) => names[d])
    .join(" ");
}

export function roast(a: Analysis): string {
  if (a.reviews === 0 && a.prTotal > 50) {
    return `${fmt(a.prTotal)} pull requests opened and not one read for anybody else. you are not a teammate, you are a very productive weather event.`;
  }
  if (a.createdThisYear > 18 && a.shippedShare < 25) {
    return `${a.createdThisYear} new repos this year and ${a.shippedCount} of them point at anything live. you do not have a portfolio, you have a graveyard with good intentions.`;
  }
  if (a.privateShare > 70) {
    return `${a.privateShare.toFixed(0)} percent of your year is private. your best work this year was seen by four people and one of them was a load balancer.`;
  }
  if (a.zeroDays > a.daysTracked * 0.6) {
    return `${a.zeroDays} empty days out of ${a.daysTracked}. the graph is less of a contribution chart and more of a heart monitor on a bad night.`;
  }
  if (a.fixCount > a.featCount * 1.5) {
    return `more fixes than features, by a lot. somewhere there is a codebase that thinks of you as its emergency contact.`;
  }
  if (a.weekendShare > 28) {
    return `${a.weekendShare.toFixed(0)} percent of your year landed on a weekend. saturday called, it would like to be used as intended.`;
  }
  if (a.stars < 10 && a.repoCount > 40) {
    return `${fmt(a.repoCount)} repos and ${fmt(a.stars)} stars. you are writing a lot of code for an audience of one, and that one is reviewing it at 2am.`;
  }
  return `${fmt(a.total)} contributions and a clean log. honestly there is not much to roast here, which is its own kind of insult: nothing you did this year was risky enough to be funny.`;
}
