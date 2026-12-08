import type { Metadata } from "next";
import Deck from "@/components/Deck";
import Form from "@/components/Form";
import { analyze, type Analysis } from "@/lib/analyze";
import { getWrap, WrapError, wrapYear } from "@/lib/github";
import { predict } from "@/lib/predict";
import { roast, tracklist, writeRap } from "@/lib/rap";
import { COMPANY_COUNT, matchCompanies, sectorFit, spread } from "@/lib/companies";
import { profileWork } from "@/lib/work";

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

  let a: Analysis;
  try {
    a = analyze(await getWrap(login));
  } catch (error) {
    return <Failure error={error} login={login} />;
  }

  const p = predict(a);
  const w = profileWork(a);
  const all = matchCompanies(a, w, p);

  return (
    <Deck
      a={a}
      rap={writeRap(a)}
      tracks={tracklist(a)}
      p={p}
      burn={roast(a)}
      w={w}
      m={spread(all, 2, 12)}
      sectors={sectorFit(all)}
      pool={COMPANY_COUNT}
    />
  );
}

/* ------------------------------------------------------------- failures */

function Failure({ error, login }: { error: unknown; login: string }) {
  const e = error instanceof WrapError ? error : null;
  const code = e?.code ?? "upstream";

  const copy: Record<string, { title: string; body: string; extra?: React.ReactNode }> = {
    no_token: {
      title: "this instance has no github token.",
      body: "the contribution calendar only exists in github's graphql api, and that api refuses requests without a token. set one and restart.",
      extra: (
        <ol>
          <li>
            make a token at <code>github.com/settings/tokens</code>. a classic token with no scopes ticked is enough
            for public data.
          </li>
          <li>
            put it in <code>.env.local</code> as <code>GITHUB_TOKEN=ghp_...</code>
          </li>
          <li>
            restart with <code>npm run dev</code>, or add the same variable in the vercel project settings.
          </li>
        </ol>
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
    <div className="failpage">
      <div className="failcard">
        <a className="brand" href="/">
          git<span>rap</span>
        </a>
        <p className="kicker" style={{ marginTop: 26 }}>
          no record pressed
        </p>
        <h2>{c.title}</h2>
        <p className="lede" style={{ marginTop: 14 }}>
          {c.body}
        </p>
        {c.extra ? <div className="notice">{c.extra}</div> : null}
        <Form autoFocus id="retry" />
      </div>
    </div>
  );
}
