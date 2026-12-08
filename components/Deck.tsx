"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Waveform from "./Waveform";
import { Dial, Donut, Heat, HeatKey, HBar, Legend, Picto, Ring, Stack } from "./Charts";
import { fmt, fmtDate, fmtBytes, type Analysis } from "@/lib/analyze";
import type { Prediction } from "@/lib/predict";
import type { Match } from "@/lib/companies";
import type { WorkProfile } from "@/lib/work";

type Rap = { title: string; hook: Verse; verses: Verse[] };
type Verse = { label: string; bars: string[]; cites: string[] };
type Track = { name: string; note: string; value: string };

type Card = { key: string; label: string; node: React.ReactNode; dark?: boolean };

export default function Deck({
  a,
  rap,
  tracks,
  p,
  burn,
  w,
  m,
  sectors,
  pool,
}: {
  a: Analysis;
  rap: Rap;
  tracks: Track[];
  p: Prediction;
  burn: string;
  w: WorkProfile;
  m: Match[];
  sectors: { sector: string; fit: number }[];
  pool: number;
}) {
  const cards = buildCards({ a, rap, tracks, p, burn, w, m, sectors, pool });
  const [i, setI] = useState(0);
  const [copied, setCopied] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (step: number) => setI((n) => Math.min(Math.max(n + step, 0), cards.length - 1)),
    [cards.length],
  );

  useEffect(() => {
    document.body.classList.add("locked");
    return () => document.body.classList.remove("locked");
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
      if (e.key === "Home") setI(0);
      if (e.key === "End") setI(cards.length - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, cards.length]);

  const card = cards[i];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={`story${card.dark ? " dark" : ""}`}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <header className="story-top">
        <div className="segs" role="presentation">
          {cards.map((c, n) => (
            <button
              key={c.key}
              className={`seg${n === i ? " on" : ""}${n < i ? " done" : ""}`}
              onClick={() => setI(n)}
              aria-label={`card ${n + 1}: ${c.label}`}
              aria-current={n === i}
            />
          ))}
        </div>
        <div className="story-meta">
          <a className="brand" href="/">
            git<span>rap</span>
          </a>
          <span className="sep" />
          <span className="mt">
            wrapped {a.year} / @{a.login}
          </span>
          <span className="count num">
            {i + 1} / {cards.length}
          </span>
        </div>
      </header>

      <main className="stage">
        <button className="edge left" onClick={() => go(-1)} disabled={i === 0} aria-label="previous card">
          <span>‹</span>
        </button>

        <div className="scard" key={card.key}>
          {card.node}
        </div>

        <button
          className="edge right"
          onClick={() => go(1)}
          disabled={i === cards.length - 1}
          aria-label="next card"
        >
          <span>›</span>
        </button>
      </main>

      <footer className="story-bottom">
        <span className="where">{card.label}</span>
        <div className="controls">
          <button className="btn ghost" onClick={copyLink}>
            {copied ? "link copied" : "copy link"}
          </button>
          <a className="btn ghost" href="/">
            wrap someone else
          </a>
          <button className="btn solid" onClick={() => go(1)} disabled={i === cards.length - 1}>
            {i === cards.length - 1 ? "that's the year" : "next"}
          </button>
        </div>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------- the cards */

function buildCards({
  a,
  rap,
  tracks,
  p,
  burn,
  w,
  m,
  sectors,
  pool,
}: {
  a: Analysis;
  rap: Rap;
  tracks: Track[];
  p: Prediction;
  burn: string;
  w: WorkProfile;
  m: Match[];
  sectors: { sector: string; fit: number }[];
  pool: number;
}): Card[] {
  const cards: Card[] = [];
  const monthMax = Math.max(...a.byMonth.map((m) => m.count), 1);

  // 1 -------------------------------------------------- cover
  cards.push({
    key: "cover",
    label: "the cover",
    node: (
      <div className="c-cover">
        <div className="who">
          <img src={a.profile.avatarUrl} alt="" width={52} height={52} />
          <div>
            <b>{a.name}</b>
            <span>
              @{a.login}
              {a.profile.location ? ` / ${a.profile.location.trim().toLowerCase()}` : ""}
            </span>
          </div>
        </div>
        <p className="kicker">github wrapped {a.year}</p>
        <h1 className="big-serif">{rap.title}</h1>
        <span className="chip">{p.archetype}</span>
        <p className="say">
          {a.growth
            ? `${fmt(a.total)} contributions, ${a.growth.toFixed(1)} times last year.`
            : `${fmt(a.total)} contributions this year.`}{" "}
          {a.privateCount > 0 ? `${fmt(a.privateCount)} of them nobody else can see.` : "every one of them public."}
        </p>
        <p className="hint">press the arrows, or use your keyboard</p>
      </div>
    ),
  });

  // 2 -------------------------------------------------- the numbers
  cards.push({
    key: "numbers",
    label: "the numbers",
    node: (
      <div className="c-pad">
        <p className="kicker">the numbers</p>
        <h2>
          this is what {a.year} <span className="it">actually weighed.</span>
        </h2>
        <div className="quad">
          <div>
            <b className="num">{fmt(a.total)}</b>
            <i>contributions</i>
          </div>
          <div>
            <b className="num">{fmt(a.prTotal)}</b>
            <i>pull requests opened</i>
          </div>
          <div>
            <b className="num">{a.mergeRate !== null ? `${a.mergeRate.toFixed(0)}%` : fmt(a.publicCommits)}</b>
            <i>{a.mergeRate !== null ? "of them merged" : "public commits"}</i>
          </div>
          <div>
            <b className="num">{fmt(a.repoCount)}</b>
            <i>public repos, {a.createdThisYear} new</i>
          </div>
        </div>
      </div>
    ),
  });

  // 3 -------------------------------------------------- the waveform
  cards.push({
    key: "wave",
    label: "the year",
    node: (
      <div className="c-pad">
        <p className="kicker">the year as one waveform</p>
        <h2>
          {a.daysTracked} days, <span className="it">drawn as sound.</span>
        </h2>
        <div className="wavehold">
          <Waveform counts={a.calendarCounts} peaks={a.peaks} />
          <div className="axis">
            <span>jan</span>
            <span>apr</span>
            <span>jul</span>
            <span>oct</span>
            <span>{fmtDate(a.fetchedAt.slice(0, 10))}</span>
          </div>
        </div>
        <div className="trio">
          <div>
            <b className="num">{fmt(a.busiestDay?.count ?? 0)}</b>
            <i>loudest day{a.busiestDay ? `, ${fmtDate(a.busiestDay.date)}` : ""}</i>
          </div>
          <div>
            <b className="num">{a.longestStreak?.length ?? 0}</b>
            <i>
              day streak
              {a.longestStreak ? `, ${fmtDate(a.longestStreak.start)} to ${fmtDate(a.longestStreak.end)}` : ""}
            </i>
          </div>
          <div>
            <b className="num">{fmt(a.zeroDays)}</b>
            <i>days with nothing at all</i>
          </div>
        </div>
      </div>
    ),
  });

  // 3b ------------------------------------------------- the heatmap
  cards.push({
    key: "heat",
    label: "every day",
    node: (
      <div className="c-pad">
        <p className="kicker">every day of {a.year}</p>
        <h2>
          {a.daysTracked - a.zeroDays} days on, <span className="it">{a.zeroDays} off.</span>
        </h2>
        <div className="heathold">
          <Heat counts={a.calendarCounts} firstDate={a.calendarFirstDate} peaks={a.peaks.map((k) => k.index)} />
          <HeatKey max={a.busiestDay?.count ?? 0} />
        </div>
        <div className="trio">
          <div>
            <b className="num">{a.longestStreak?.length ?? 0}</b>
            <i>longest streak</i>
          </div>
          <div>
            <b className="num">{a.currentStreak}</b>
            <i>running now</i>
          </div>
          <div>
            <b className="num">{Math.round(a.total / Math.max(a.daysTracked, 1))}</b>
            <i>average day</i>
          </div>
        </div>
      </div>
    ),
  });

  // 4 -------------------------------------------------- rhythm
  cards.push({
    key: "rhythm",
    label: "the rhythm",
    node: (
      <div className="c-pad">
        <p className="kicker">the rhythm</p>
        <h2>
          {a.byWeekday[0].name} carries it. <span className="it">the week has no edges.</span>
        </h2>
        <div className="two">
          <div className="minichart">
            {a.byMonth.map((m) => (
              <div className="mbar" key={m.month} title={`${m.label}: ${m.count}`}>
                <i style={{ height: `${Math.max((m.count / monthMax) * 100, 2)}%` }} />
                <em>{m.label.slice(0, 1)}</em>
              </div>
            ))}
          </div>
          <div className="dialhold">
            <Dial days={a.byWeekday} />
            <p className="tiny">
              {a.weekendShare.toFixed(0)}% weekend
              {a.inflection ? ` / gear change in ${a.inflection.label}` : ""}
            </p>
          </div>
        </div>
      </div>
    ),
  });

  // 5 -------------------------------------------------- languages
  if (a.languages.length) {
    cards.push({
      key: "langs",
      label: "written in",
      node: (
        <div className="c-pad">
          <p className="kicker">written in</p>
          <h2>
            {fmtBytes(a.totalBytes)} of <span className="it">your own handwriting.</span>
          </h2>
          <div className="rows">
            {a.languages.slice(0, 5).map((l, n) => (
              <div className="r" key={l.name}>
                <span>{l.name.toLowerCase()}</span>
                <span className="t">
                  <i className={n < 2 ? "" : "d"} style={{ width: `${l.share}%` }} />
                </span>
                <span className="num">{l.share.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <p className="foot">
            across {a.nonForkCount} repos you own.
            {a.privateShare > 25
              ? ` ${a.privateShare.toFixed(0)}% of this year is private, so the day job is not in this chart.`
              : " nothing hidden, so this is the whole picture."}
          </p>
        </div>
      ),
    });
  }

  // 5b ------------------------------------------------- what you work on
  if (w.domains.length) {
    cards.push({
      key: "work",
      label: "what you work on",
      node: (
        <div className="c-pad">
          <p className="kicker">what you work on</p>
          <h2>
            {w.domains[0].label}, <span className="it">{w.domains[0].mix.toFixed(0)}% of it.</span>
          </h2>
          <div className="two tight">
            <Donut slices={w.domains.slice(0, 7).map((d) => ({ label: d.label, value: d.count }))} />
            <Legend slices={w.domains.slice(0, 7).map((d) => ({ label: d.label, value: d.count }))} />
          </div>
          <div className="chiprow">
            {w.domains[0].examples.slice(0, 2).map((ex) => (
              <span className="chip sm" key={ex}>
                {ex.toLowerCase()}
              </span>
            ))}
          </div>
        </div>
      ),
    });
  }

  // 6 -------------------------------------------------- fix or feat
  if (a.topPrefixes.length) {
    cards.push({
      key: "fixfeat",
      label: "fix or feat",
      node: (
        <div className="c-pad">
          <p className="kicker">fix or feat</p>
          <h2>
            {a.fixCount > a.featCount ? (
              <>
                you repair more <span className="it">than you decorate.</span>
              </>
            ) : (
              <>
                you build first, <span className="it">sweep up later.</span>
              </>
            )}
          </h2>
          <Picto
            groups={w.kinds.slice(0, 4).map((k) => ({ label: k.label, count: k.count }))}
            per={Math.max(1, Math.round(a.prSampled / 70))}
          />
          <HBar
            rows={w.kinds
              .map((k) => ({ label: k.label, value: Math.round(k.share) }))
              .filter((r) => r.value > 0)
              .slice(0, 5)}
          />
        </div>
      ),
    });
  }

  // 7 -------------------------------------------------- tracklist
  cards.push({
    key: "tracks",
    label: "the tracklist",
    node: (
      <div className="c-pad">
        <p className="kicker">the tracklist</p>
        <h2>
          {tracks.length} tracks. <span className="it">all of them true.</span>
        </h2>
        <div className="tlist">
          {tracks.map((t, n) => (
            <div className="tl" key={t.name + n}>
              <span className="n">{String(n + 1).padStart(2, "0")}</span>
              <span className="nm">{t.name}</span>
              <span className="v num">{t.value}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  // 8 -------------------------------------------------- the hook
  cards.push({
    key: "hook",
    label: "the hook",
    dark: true,
    node: (
      <div className="c-bars">
        <p className="kicker on-dark">{rap.title} / hook</p>
        <div className="barlines big">
          {rap.hook.bars.map((line, n) => (
            <span key={n}>{line}</span>
          ))}
        </div>
        <p className="cites">{rap.hook.cites.join(" / ")}</p>
      </div>
    ),
  });

  // 9..12 ----------------------------------------------- the verses
  for (const v of rap.verses) {
    cards.push({
      key: v.label,
      label: v.label,
      node: (
        <div className="c-bars light">
          <p className="kicker">{v.label}</p>
          <div className="barlines">
            {v.bars.map((line, n) => (
              <span key={n}>{line}</span>
            ))}
          </div>
          <p className="cites">{v.cites.join(" / ")}</p>
        </div>
      ),
    });
  }

  // 13 -------------------------------------------------- the roast
  cards.push({
    key: "roast",
    label: "the roast",
    node: (
      <div className="c-roast">
        <p className="kicker">the roast</p>
        <p className="burn">{burn}</p>
      </div>
    ),
  });

  // 14 -------------------------------------------------- the call
  cards.push({
    key: "call",
    label: `the ${a.year + 1} call`,
    node: (
      <div className="c-pad">
        <p className="kicker">side b / the forecast</p>
        <h2>
          where you land <span className="it">in {a.year + 1}.</span>
        </h2>
        <div className="callbox">
          <span className="odds num">{p.bets[0].odds}%</span>
          <div>
            <b>{p.bets[0].title}</b>
            <em>{p.bets[0].companies}</em>
            <small>{p.bets[0].because}</small>
          </div>
        </div>
      </div>
    ),
  });

  // 15 -------------------------------------------------- the whole board
  cards.push({
    key: "board",
    label: "the odds",
    node: (
      <div className="c-pad">
        <p className="kicker">seven outcomes, adding to 100</p>
        <h2>
          the whole board, <span className="it">with its maths shown.</span>
        </h2>
        <div className="two tight">
          <Stack parts={p.bets.map((b) => ({ label: b.title, value: b.odds }))} />
        </div>
      </div>
    ),
  });

  // 16 -------------------------------------------------- movers
  cards.push({
    key: "movers",
    label: "what would move it",
    node: (
      <div className="c-pad">
        <p className="kicker">what would move it</p>
        <h2>
          the cheapest things <span className="it">to change.</span>
        </h2>
        <div className="mvs">
          {p.movers.slice(0, 4).map((m) => (
            <div key={m.label}>
              <b>{m.label}</b>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  // 16b ------------------------------------------------ the shortlist
  cards.push({
    key: "fit",
    label: "the shortlist",
    node: (
      <div className="c-pad">
        <p className="kicker">{pool.toLocaleString("en")} employers scored</p>
        <h2>
          your twelve <span className="it">closest fits.</span>
        </h2>
        <div className="fitgrid">
          {m.slice(0, 12).map((c) => (
            <div className="fitile" key={c.name}>
              <Ring value={c.fit} />
              <div>
                <b>{c.name}</b>
                <i>{c.sector}</i>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  // 16c ------------------------------------------------ sector fit
  cards.push({
    key: "sectors",
    label: "by sector",
    node: (
      <div className="c-pad">
        <p className="kicker">average fit, top five firms per sector</p>
        <h2>
          {sectors[0].sector} <span className="it">wants you most.</span>
        </h2>
        <HBar rows={sectors.slice(0, 9).map((s) => ({ label: s.sector, value: s.fit }))} scale="relative" />
        <p className="foot">
          <a className="more" href={`/${a.login}/companies`}>
            see all {pool.toLocaleString("en")} ranked
          </a>
        </p>
      </div>
    ),
  });

  // 17 -------------------------------------------------- the end
  cards.push({
    key: "end",
    label: "the end",
    dark: true,
    node: (
      <div className="c-end">
        <p className="kicker on-dark">that was {a.year}</p>
        <h2 className="on-dark">
          {fmt(a.total)} contributions. <span className="it on-dark">{rap.title}.</span>
        </h2>
        <div className="endstats">
          <div>
            <b className="num">{fmt(a.prTotal)}</b>
            <i>pull requests</i>
          </div>
          <div>
            <b className="num">{a.longestStreak?.length ?? 0}</b>
            <i>day streak</i>
          </div>
          <div>
            <b className="num">{fmt(a.reviews)}</b>
            <i>reviews given</i>
          </div>
          <div>
            <b className="num">{p.bets[0].odds}%</b>
            <i>{a.year + 1} top call</i>
          </div>
        </div>
        <p className="method">
          counted {a.fetchedAt.slice(0, 10)} from the public github api. {fmt(a.prTotal)} pull requests found,{" "}
          {a.prSampled} read in detail. the {a.year + 1} call is a scoring model over public signals, not advice.
        </p>
      </div>
    ),
  });

  return cards;
}
