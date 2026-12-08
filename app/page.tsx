import Form from "@/components/Form";
import Preview from "@/components/Preview";
import { analyze } from "@/lib/analyze";
import { getWrap, wrapYear } from "@/lib/github";
import { predict } from "@/lib/predict";
import { profileWork } from "@/lib/work";

// The hero card is a real wrap, refreshed with the page.
export const revalidate = 3600;

// A busy account makes a better shop window than a famous quiet one:
// torvalds opens about two pull requests a year.
const SHOWCASE = "sindresorhus";

const year = wrapYear();

const SAMPLES = [
  { login: "torvalds", note: "the one everybody asks for first" },
  { login: "gaearon", note: "a react year, read back" },
  { login: "sindresorhus", note: "a thousand packages deep" },
  { login: "creation22", note: "410 pull requests in ten weeks" },
];

const GETS: [string, string, string][] = [
  ["01", "your numbers", "contributions, commits, pull requests, repos, stars, followers. the whole count, not a badge."],
  ["02", "the year as one waveform", "every day of the year drawn as a single wave, with the loudest days labelled."],
  ["03", "your loudest day", "the exact date you went hardest, and the one right behind it."],
  ["04", "your streak", "longest run of days without a break, where it started and where it broke."],
  ["05", "the quiet half", "how many days you touched nothing at all. the number nobody puts on a resume."],
  ["06", "your heavy day", "which weekday carries your year, and how much of it lands on a weekend."],
  ["07", "the inflection", "the month the year changed gear, found by comparing everything before it to everything after."],
  ["08", "your languages", "real byte shares across every repo you own, not a coloured bar you cannot read."],
  ["09", "fix or feat", "whether you build things or repair them, read off your own pull request titles."],
  ["10", "what you actually work on", "every pull request title scored into twelve domains, drawn as a donut you can read in a second."],
  ["11", "three employers that fit", "2,346 real companies scored against your year. the top three, with their logos."],
  ["12", `${year + 1}, predicted`, "seven outcomes with odds that add to 100, the signals behind them, and what would move them."],
];

const STEPS: [string, string, string][] = [
  ["1", "type a username", "yours, your tech lead's, the person whose profile you keep opening at midnight. public data only, no login, nothing stored."],
  ["2", "we read the whole year", `the contribution calendar, every repo you own, and up to 500 pull request titles from ${year}. under ten seconds.`],
  ["3", "read it, then share it", "copy the bars, send the link. it reads the same for everybody who opens it."],
];

const FAQ: [string, string[]][] = [
  [
    "is it free?",
    [
      "yes. it runs on the public github api with a read-only token, so there is nothing to charge for and nothing to buy.",
      "there is no account, no email field and no paywall at the end of the scroll.",
    ],
  ],
  [
    "what does it actually read?",
    [
      `the public github api, and only what your profile already shows anybody: your contribution calendar for ${year}, the repos you own, their languages and stars, and the titles of pull requests you opened.`,
      "it never sees private code. it can see the count of your private contributions, because github publishes that number itself, and it says so when it uses it.",
    ],
  ],
  [
    "can i wrap someone else?",
    [
      "yes, and most people do. type any public username. the report reads the same for them as it does for you, which is the point.",
      "nothing is sent to the person you wrapped.",
    ],
  ],
  [
    "how are the company matches worked out?",
    [
      "2,346 real employers are each tagged with the kind of engineer they hire and how high their bar is. your pull request titles, languages and throughput are scored against those tags.",
      "the tags are per sector rather than per company, so the model cannot tell two firms in the same sector apart. that is why you get the leading company of each of your three best sectors, not three names from one sector.",
    ],
  ],
  [
    `how seriously should i take the ${year + 1} prediction?`,
    [
      "not very. it is a scoring model over public signals: throughput, how much of your year is private, whether you review other people's code, whether anything you built has a url, and how much of your output leaves your own account.",
      "it is a mirror held up to a contribution graph, not a recruiter. the useful part is the list at the bottom of what would move the odds, because that part is just arithmetic.",
    ],
  ],
  [
    "it says my year is quiet and i had a hard year.",
    [
      "a contribution graph measures pushes to github, not work, not health and not worth. people with the best years of their career have empty graphs.",
      "the report says what the graph says. that is all it can say.",
    ],
  ],
];

export default async function Home() {
  // If the token is missing or github is down, the hero simply loses its
  // sample card. The page still works, which is the point of it.
  let sample: React.ReactNode = null;
  try {
    const a = analyze(await getWrap(SHOWCASE));
    const w = profileWork(a);
    sample = (
      <Preview
        a={a}
        p={predict(a)}
        domain={w.domains[0]?.label ?? null}
        topPr={a.prTitles.find((title) => title.length > 24 && title.length < 118) ?? null}
      />
    );
  } catch {
    sample = null;
  }

  return (
    <>
      <div className="navwrap">
        <div className="page">
          <nav className="nav">
            <a className="brand" href="/">
              git<span>rap</span>
            </a>
            <div className="navlinks">
              <a href="#what">what you get</a>
              <a href="#how">how it works</a>
              <a href="#faq">questions</a>
              <a href="#top">wrap mine</a>
            </div>
          </nav>
        </div>
      </div>

      <div className="page" id="top">
        <header className="hero2">
          <div className="hcopy">
            <p className="eyebrow sq">github wrapped {year}</p>

            <h1>
              <span>your year on github,</span>
              <span className="it">read back to you.</span>
            </h1>

            <p className="lede">
              type a username. get <b>your numbers</b>, <b>what you actually work on</b>, <b>your era</b>, a
              roast, and <b>three employers</b> out of 2,346 that fit you.
            </p>

            <Form autoFocus id="hero" />

            <ul className="trust2">
              <li className="on">free, no credits</li>
              <li>no login</li>
              <li>public data only</li>
              <li>any public account</li>
              <li>about five seconds</li>
            </ul>
          </div>

          <div className="hshow">
            <div className="stack">
              <span className="sh sh3" />
              <span className="sh sh2" />
              <span className="sh sh1" />
              {sample ?? <div className="pv pv-empty">set GITHUB_TOKEN to see a live wrap here</div>}
            </div>

            <div className="chips">
              {SAMPLES.map((s) => (
                <a className="chip2" key={s.login} href={`/${s.login}`}>
                  <img src={`https://github.com/${s.login}.png?size=72`} alt="" width={30} height={30} />
                  <b>@{s.login}</b>
                </a>
              ))}
            </div>

            <p className="shownote">
              real wraps from the public api. open <a href={`/${SHOWCASE}`}>@{SHOWCASE}</a>
            </p>
          </div>
        </header>

        <section className="sec center" id="what">
          <p className="eyebrow">twelve things</p>
          <h2>
            what you get. <span className="it">all of it from the log.</span>
          </h2>
          <div className="numlist" style={{ textAlign: "left" }}>
            {GETS.map(([n, title, body]) => (
              <div className="item" key={n}>
                <i>{n}</i>
                <b>{title}</b>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="sec center" id="how">
          <p className="eyebrow">three steps</p>
          <h2>
            how it <span className="it">works.</span>
          </h2>
          <div className="steps" style={{ textAlign: "left" }}>
            {STEPS.map(([n, title, body]) => (
              <div className="step" key={n}>
                <i>{n}</i>
                <b>{title}</b>
                <p>{body}</p>
              </div>
            ))}
          </div>
          <p className="pull">every number on the report links back to a number on your profile.</p>
        </section>

        <section className="sec center" id="faq">
          <p className="eyebrow">before you ask</p>
          <h2>
            questions, <span className="it">answered.</span>
          </h2>
          <div className="faq narrow" style={{ textAlign: "left", marginLeft: "auto", marginRight: "auto" }}>
            {FAQ.map(([q, answers]) => (
              <details key={q}>
                <summary>{q}</summary>
                <div className="ans">
                  {answers.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      </div>

      <div className="closer">
        <div className="page narrow">
          <h2>
            go on. <span className="it">it&apos;s your year.</span>
          </h2>
          <Form id="closer" />
        </div>
      </div>

      <div className="page">
        <footer>
          <p>
            <b>gitrap</b> reads the public github api and nothing else. it is not affiliated with github, and
            github is a trademark of its owner. no account, no tracking, nothing stored between visits.
          </p>
          <p>
            <b>the {year + 1} prediction is a forecast,</b> produced by a scoring model over public signals. it is
            a reading of a contribution graph, not advice, and no company named in a report has been contacted.
          </p>
          <p>
            built with <a href="https://nextjs.org">next.js</a> / data from the{" "}
            <a href="https://docs.github.com/graphql">github graphql api</a>
          </p>
        </footer>
      </div>
    </>
  );
}
