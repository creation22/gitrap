import type { Metadata } from "next";
import Bars from "@/components/Bars";
import Form from "@/components/Form";
import Share from "@/components/Share";
import Waveform from "@/components/Waveform";
import { analyze, fmt, fmtBytes, fmtDate, type Analysis } from "@/lib/analyze";
import { getWrap, WrapError, wrapYear } from "@/lib/github";
import { predict } from "@/lib/predict";
import { albumTitle, roast, tracklist, writeRap } from "@/lib/rap";

type Params = { params: Promise<{ user: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { user } = await params;
  const name = decodeURIComponent(user);
  return {
    title: `@${name} on gitrap: a github ${wrapYear()} in bars`,
    description: `${name}'s year on github, read back to them: numbers, streak, languages, four verses, a roast, and the odds on ${wrapYear() + 1}.`,
  };
}

export default async function Report({ params }: Params) {
  const { user } = await params;
  const login = decodeURIComponent(user);

  let analysis: Analysis;
  try {
    analysis = analyze(await getWrap(login));
  } catch (error) {
    return <Failure error={error} login={login} />;
  }

  const a = analysis;
  const rap = writeRap(a);
  const tracks = tracklist(a);
  const p = predict(a);
  const burn = roast(a);

  return <ReportBody a={a} rap={rap} tracks={tracks} p={p} burn={burn} />;
}

function ReportBody({
  a,
  rap,
  tracks,
  p,
  burn,
}: {
  a: Analysis;
  rap: ReturnType<typeof writeRap>;
  tracks: ReturnType<typeof tracklist>;
  p: ReturnType<typeof predict>;
  burn: string;
}) {
  const days = a.calendarCounts;
  const peaks = a.peaks;

  const monthMax = Math.max(...a.byMonth.map((m) => m.count), 1);
  const historyMax = Math.max(...a.history.map((h) => h.total), 1);

  const shareText = [
    `my github ${a.year}, read back to me by gitrap:`,
    "",
    ...rap.hook.bars,
    "",
    `${fmt(a.total)} contributions / ${fmt(a.prTotal)} pull requests / ${a.longestStreak?.length ?? 0}-day streak`,
    `${a.year + 1} call: ${p.bets[0].title} (${p.bets[0].odds}%)`,
  ].join("\n");

  return (
    <>
      <div className="navwrap">
        <div className="page">
          <nav className="nav">
            <a className="brand" href="/">
              git<span>rap</span>
            </a>
            <div className="navlinks">
              <a href="#bars">the bars</a>
              <a href="#breakdown">breakdown</a>
              <a href="#sideb">{a.year + 1}</a>
            </div>
          </nav>
        </div>
      </div>

      <div className="page">

        {/* ---------------- side a: cover ---------------- */}
        <header className="rhead">
          <div className="ident">
            <img src={a.profile.avatarUrl} alt="" width={58} height={58} />
            <div className="who">
              <b>{a.name}</b>
              <span>
                @{a.login}
                {a.profile.location ? ` / ${a.profile.location.trim().toLowerCase()}` : ""}
                {a.profile.company ? ` / ${a.profile.company.trim().toLowerCase()}` : ""}
              </span>
            </div>
            <span className="badge" style={{ marginLeft: "auto" }}>
              <span className="dot" /> {p.archetype}
            </span>
          </div>

          <div className="albumline">
            <div className="album">
              <p className="eyebrow" style={{ marginBottom: 14 }}>
                side a / github wrapped {a.year}
              </p>
              <h1>
                {rap.title}
                <span className="it">.</span>
              </h1>
              <p className="sub">
                {a.daysTracked} days pressed / {fmt(a.total)} contributions / counted {fmtDate(a.fetchedAt.slice(0, 10))}
              </p>
            </div>
          </div>

          <div className="tiles">
            <div className="tile">
              <b className="num">{fmt(a.total)}</b>
              <i>contributions</i>
            </div>
            <div className="tile">
              <b className="num">{fmt(a.prTotal)}</b>
              <i>pull requests</i>
            </div>
            <div className="tile">
              <b className="num">{a.mergeRate !== null ? `${a.mergeRate.toFixed(0)}%` : fmt(a.publicCommits)}</b>
              <i>{a.mergeRate !== null ? "of them merged" : "public commits"}</i>
            </div>
            <div className="tile">
              <b className="num">{a.longestStreak?.length ?? 0}</b>
              <i>day streak</i>
            </div>
          </div>

          <div className="wavebox">
            <div className="wavehead">
              <span>the year as one waveform</span>
              <span>
                each spike = one day, 0 to {fmt(a.busiestDay?.count ?? 0)}
              </span>
            </div>
            <Waveform counts={days} peaks={peaks} />
            <div className="axis">
              <span>jan</span>
              <span>mar</span>
              <span>may</span>
              <span>jul</span>
              <span>sep</span>
              <span>nov</span>
              <span>{fmtDate(a.fetchedAt.slice(0, 10))}</span>
            </div>
          </div>
        </header>

        {/* ---------------- tracklist ---------------- */}
        <section className="sec">
          <p className="eyebrow">side a / tracklist</p>
          <h2>
            {tracks.length} tracks. <span className="it">all of them true.</span>
          </h2>
          <div className="tracks">
            {tracks.map((t, i) => (
              <div className="track" key={t.name + i}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span className="t">
                  {t.name}
                  <small>{t.note}</small>
                </span>
                <span className="v">{t.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- the bars ---------------- */}
        <section className="sec" id="bars">
          <p className="eyebrow">side a / lyric sheet</p>
          <h2>
            {rap.title}, <span className="it">in four verses.</span>
          </h2>
          <p className="mute" style={{ marginTop: 14 }}>
            every number in these bars came off the account. nothing rounded up for the rhyme, and what each
            verse used is printed underneath it.
          </p>

          <div className="verses">
            <div className="verse hook">
              <h3>{rap.hook.label}</h3>
              <div className="bars">{rap.hook.bars.map((line, i) => (<span className="bar" key={i}>{line}</span>))}</div>
              <p className="cites">{rap.hook.cites.join(" / ")}</p>
            </div>
            {rap.verses.map((v) => (
              <div className="verse" key={v.label}>
                <h3>{v.label}</h3>
                <div className="bars">{v.bars.map((line, i) => (<span className="bar" key={i}>{line}</span>))}</div>
                <p className="cites">{v.cites.join(" / ")}</p>
              </div>
            ))}
          </div>

          <div className="roast">
            <p className="eyebrow">the roast</p>
            <p>{burn}</p>
          </div>
        </section>

        {/* ---------------- breakdown ---------------- */}
        <section className="sec" id="breakdown">
          <p className="eyebrow">side a / the breakdown</p>
          <h2>
            what the numbers look like <span className="it">when you draw them.</span>
          </h2>

          <div className="cards">
            <div className="card">
              <h3>the climb</h3>
              <p className="cs">total contributions per year</p>
              <Bars
                max={historyMax}
                rows={a.history.map((h) => ({
                  label: String(h.year),
                  value: h.total,
                  tone: h.year === a.year ? "hot" : "dim",
                }))}
              />
              <p className="note">
                joined {fmtDate(a.profile.createdAt.slice(0, 10))} {new Date(a.profile.createdAt).getUTCFullYear()}.
                {a.growth ? ` ${a.year} is ${a.growth.toFixed(1)}x ${a.year - 1}.` : ` ${a.year} is the first full year with real volume.`}
              </p>
            </div>

            <div className="card">
              <h3>month by month</h3>
              <p className="cs">contributions in {a.year}</p>
              <Bars
                max={monthMax}
                rows={a.byMonth.map((m) => ({
                  label: m.label,
                  value: m.count,
                  tone: m.count > monthMax * 0.55 ? "hot" : "dim",
                }))}
              />
              <p className="note">
                {a.inflection
                  ? `the year changes gear in ${a.inflection.label}: ${a.inflection.before} a month before it, ${a.inflection.after} a month after.`
                  : "no single month changes the shape of the year; the pace is fairly even."}
              </p>
            </div>

            <div className="card">
              <h3>which day carries it</h3>
              <p className="cs">contributions per weekday</p>
              <Bars
                rows={a.byWeekday.map((d, i) => ({ label: d.name, value: d.count, tone: i === 0 ? "hot" : "dim" }))}
              />
              <p className="note">
                {a.byWeekday[0].name} is the heavy day. {a.weekendShare.toFixed(0)}% of the year lands on a
                saturday or sunday, and the quietest day of the week still carries{" "}
                {fmt(a.byWeekday[a.byWeekday.length - 1].count)}.
              </p>
            </div>

            {a.languages.length > 0 ? (
              <div className="card">
                <h3>written in</h3>
                <p className="cs">
                  share of {fmtBytes(a.totalBytes)} across {a.nonForkCount} own repos
                </p>
                <Bars
                  max={100}
                  rows={a.languages.slice(0, 6).map((l, i) => ({
                    label: l.name.toLowerCase(),
                    value: l.share,
                    display: `${l.share.toFixed(1)}%`,
                    tone: i < 2 ? "hot" : "dim",
                  }))}
                />
                <p className="note">
                  public repos only.
                  {a.privateShare > 25
                    ? ` ${a.privateShare.toFixed(0)}% of this year is private, so whatever the day job is written in does not appear here.`
                    : " nothing is hidden behind a private wall, so this is the whole picture."}
                </p>
              </div>
            ) : null}

            {a.prByRepo.length > 0 ? (
              <div className="card">
                <h3>where the pull requests went</h3>
                <p className="cs">
                  {fmt(a.prTotal)} opened, {a.prSampled} read in detail
                </p>
                <Bars
                  rows={a.prByRepo.slice(0, 7).map((r, i) => ({
                    label: r.name.split("/")[1] ?? r.name,
                    value: r.count,
                    tone: i < 2 ? "hot" : "dim",
                  }))}
                />
                <p className="note">
                  {a.dominantOrg
                    ? `${a.orgPrShare.toFixed(0)}% of them go to one owner (${a.dominantOrg}). ${a.ossPrs} went into a repo that is neither theirs nor that owner's.`
                    : `every pull request this year went into their own repos.`}
                </p>
              </div>
            ) : null}

            {a.topPrefixes.length > 0 ? (
              <div className="card">
                <h3>fix or feat</h3>
                <p className="cs">first word of {a.prSampled} pull request titles</p>
                <Bars
                  rows={a.topPrefixes.slice(0, 6).map((pre, i) => ({
                    label: pre.name,
                    value: pre.count,
                    tone: i === 0 ? "hot" : "dim",
                  }))}
                />
                <p className="note">
                  {a.fixCount > a.featCount
                    ? `${a.fixCount} fixes against ${a.featCount} features. this is a repairer, not a decorator.`
                    : `${a.featCount} features against ${a.fixCount} fixes. this one builds first and sweeps up later.`}
                  {a.topScopes[0] ? ` the busiest scope is (${a.topScopes[0].name}) with ${a.topScopes[0].count}.` : ""}
                </p>
              </div>
            ) : null}

            {a.topWorkRepos.length > 0 ? (
              <div className="card">
                <h3>where the commits went</h3>
                <p className="cs">commits per repo in {a.year}</p>
                <Bars
                  rows={a.topWorkRepos.slice(0, 7).map((r, i) => ({
                    label: r.name.split("/")[1] ?? r.name,
                    value: r.commits,
                    tone: i < 2 ? "hot" : "dim",
                  }))}
                />
                <p className="note">
                  {a.topWorkRepos.filter((r) => r.isPrivate).length} of these are private.
                  {a.ownerSpread > 0 ? ` work spread across ${a.ownerSpread} owner${a.ownerSpread === 1 ? "" : "s"} other than their own account.` : ""}
                </p>
              </div>
            ) : null}

            {a.topRepos.length > 0 && a.topRepos[0].stars > 0 ? (
              <div className="card">
                <h3>the ones people found</h3>
                <p className="cs">stars, all time</p>
                <Bars
                  rows={a.topRepos
                    .filter((r) => r.stars > 0)
                    .slice(0, 6)
                    .map((r, i) => ({ label: r.name, value: r.stars, tone: i === 0 ? "hot" : "dim" }))}
                />
                <p className="note">
                  {fmt(a.stars)} stars across {fmt(a.repoCount)} repos, and {fmt(a.profile.followers)} followers.{" "}
                  {a.shippedCount} repos point at a live url.
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* ---------------- side b ---------------- */}
      <section className="sideb">
        <div className="page sec" id="sideb">
          <p className="eyebrow">side b / the forecast</p>
          <h2>
            where @{a.login} lands in {a.year + 1}. <span className="it">a guess with its maths shown.</span>
          </h2>

          <div className="verdict">
            <div className="big num">
              {p.headline.odds}
              <small>combined</small>
            </div>
            <div>
              <h3>{p.headline.title}</h3>
              <p>{p.headline.body}</p>
            </div>
          </div>

          <div className="board">
            {p.bets.map((b) => (
              <div className="bet" key={b.key}>
                <span className="o">{b.odds}%</span>
                <span className="w">
                  <b>{b.title}</b>
                  <em>{b.companies}</em>
                  <small>{b.because}</small>
                </span>
                <span className="m">
                  <i style={{ width: `${b.odds}%` }} />
                </span>
              </div>
            ))}
          </div>

          <p className="eyebrow" style={{ marginTop: 52 }}>
            side b / the signals behind it
          </p>
          <div className="signals">
            {p.signals.map((s) => (
              <div className="sig" key={s.label}>
                <b>{s.label}</b>
                <span className="meter">
                  <i style={{ width: `${Math.max(s.value, 1)}%` }} />
                </span>
                <small>
                  {s.value} / 100 / {s.note}
                </small>
              </div>
            ))}
          </div>

          <p className="eyebrow" style={{ marginTop: 52 }}>
            side b / what would move it
          </p>
          <div className="movers">
            {p.movers.map((m) => (
              <div className="mv" key={m.label}>
                <b>{m.label}</b>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="page">
        <section className="sec-tight" style={{ borderTop: 0 }}>
          <Share text={shareText} login={a.login} />
        </section>

        <section className="sec-tight">
          <h3>wrap somebody else.</h3>
          <Form id="again" />
        </section>

        <footer>
          <p>
            <b>method.</b> counted {a.fetchedAt.slice(0, 10)} from the github graphql api for @{a.login}.
            contribution totals, streaks, weekday splits and monthly figures come from the contribution calendar
            for 1 jan {a.year} to now ({a.daysTracked} days). pull request counts come from a search across every
            repository the token can see: {fmt(a.prTotal)} were found and the most recent {a.prSampled} were read
            for titles, states and scopes, so merge rate and the fix-to-feat split describe that sample rather
            than the whole year. language shares are bytes across {a.nonForkCount} non-fork repos they own.
            {a.privateCount > 0
              ? ` github publishes the count of private contributions (${fmt(a.privateCount)}) but not their contents, and nothing private was read.`
              : ""}
          </p>
          <p>
            <b>side b is a forecast.</b> the odds come from a scoring model over the public signals listed above
            them, normalised so they add to 100. they are a reading of a contribution graph, not advice, and no
            company named on this page has been contacted.
          </p>
          <p>
            <a href="/">gitrap</a> / not affiliated with github / <a href={`https://github.com/${a.login}`}>@{a.login}</a>
          </p>
        </footer>
      </div>
    </>
  );
}

function Failure({ error, login }: { error: unknown; login: string }) {
  const e = error instanceof WrapError ? error : null;
  const code = e?.code ?? "upstream";

  const copy: Record<string, { title: string; body: string; extra?: React.ReactNode }> = {
    no_token: {
      title: "this instance has no github token.",
      body: "the contribution calendar only exists in github's graphql api, and that api refuses requests without a token. set one and restart.",
      extra: (
        <div className="notice" style={{ marginTop: 24 }}>
          <ol>
            <li>
              make a token at <code>github.com/settings/tokens</code>. a classic token with no scopes ticked is
              enough for public data.
            </li>
            <li>
              put it in <code>.env.local</code> as <code>GITHUB_TOKEN=ghp_...</code>
            </li>
            <li>
              restart with <code>npm run dev</code>, or add the same variable in the vercel project settings.
            </li>
          </ol>
        </div>
      ),
    },
    not_found: {
      title: `there is no github account called @${login}.`,
      body: "check the spelling. organisations do not have contribution graphs, so they will not work here either.",
    },
    rate_limited: {
      title: "github is rate limiting us.",
      body: "the token has used its hour. this resets on the hour, every hour. try again shortly.",
    },
    empty: {
      title: `@${login} has nothing to wrap this year.`,
      body: "no contributions, no repos. an empty graph is not a verdict on anybody, but there is nothing here to write bars about.",
    },
    upstream: {
      title: "github did not answer properly.",
      body: e?.message ?? "something upstream broke. trying again usually works.",
    },
  };

  const c = copy[code];

  return (
    <div className="page">
      <nav className="nav">
        <a className="brand" href="/">
          git<span>rap</span>
        </a>
        <div className="navlinks">
          <a href="/">start over</a>
        </div>
      </nav>
      <section className="sec sec-first">
        <p className="eyebrow">no record pressed</p>
        <h2>
          {c.title}
        </h2>
        <p className="lede" style={{ marginTop: 18 }}>
          {c.body}
        </p>
        {c.extra}
        <Form autoFocus id="retry" />
      </section>
    </div>
  );
}
