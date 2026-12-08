import type { Metadata } from "next";
import { HBar, Ring } from "@/components/Charts";
import Logo from "@/components/Logo";
import { analyze } from "@/lib/analyze";
import { COMPANY_COUNT, SECTOR_COUNT, matchCompanies, sectorFit } from "@/lib/companies";
import { getWrap, wrapYear } from "@/lib/github";
import { predict } from "@/lib/predict";
import { profileWork } from "@/lib/work";

type Params = { params: Promise<{ user: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { user } = await params;
  const name = decodeURIComponent(user);
  return {
    title: `@${name} against ${COMPANY_COUNT.toLocaleString("en")} employers`,
    description: `every employer in the gitrap set, ranked by how closely it matches @${name}'s ${wrapYear()}.`,
  };
}

export default async function Board({ params }: Params) {
  const { user } = await params;
  const login = decodeURIComponent(user);

  let a;
  try {
    a = analyze(await getWrap(login));
  } catch {
    return (
      <div className="failpage">
        <div className="failcard">
          <a className="brand" href="/">
            git<span>rap</span>
          </a>
          <h2>no board for @{login}.</h2>
          <p className="lede">the report has to work before the ranking can.</p>
        </div>
      </div>
    );
  }

  const p = predict(a);
  const w = profileWork(a);
  const all = matchCompanies(a, w, p);
  const sectors = sectorFit(all);
  const bands = [
    { label: "90+", n: all.filter((m) => m.fit >= 90).length },
    { label: "80-89", n: all.filter((m) => m.fit >= 80 && m.fit < 90).length },
    { label: "70-79", n: all.filter((m) => m.fit >= 70 && m.fit < 80).length },
    { label: "60-69", n: all.filter((m) => m.fit >= 60 && m.fit < 70).length },
    { label: "under 60", n: all.filter((m) => m.fit < 60).length },
  ];

  return (
    <div className="boardpage">
      <header className="bhead">
        <a className="brand" href="/">
          git<span>rap</span>
        </a>
        <a className="back" href={`/${a.login}`}>
          back to the deck
        </a>
      </header>

      <section className="bhero">
        <p className="kicker">the whole board</p>
        <h1>
          {COMPANY_COUNT.toLocaleString("en")} employers, {SECTOR_COUNT} sectors,{" "}
          <span className="it">ranked against @{a.login}.</span>
        </h1>
        <div className="bgrid">
          <div className="bpanel">
            <p className="kicker">fit distribution</p>
            <HBar rows={bands.map((b) => ({ label: b.label, value: b.n }))} unit="" />
          </div>
          <div className="bpanel">
            <p className="kicker">sector pull</p>
            <HBar rows={sectors.slice(0, 10).map((s) => ({ label: s.sector, value: s.fit }))} scale="relative" />
          </div>
        </div>
      </section>

      <section className="btop">
        {all.slice(0, 18).map((m, i) => (
          <div className="btile" key={m.name}>
            <span className="rk">{String(i + 1).padStart(2, "0")}</span>
            <Logo name={m.name} size={38} />
            <Ring value={m.fit} size={52} />
            <div>
              <b>{m.name}</b>
              <i>{m.sector}</i>
              <div className="tagrow">
                {m.why.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="blist">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>employer</th>
              <th>sector</th>
              <th>bar</th>
              <th>fit</th>
            </tr>
          </thead>
          <tbody>
            {all.map((m, i) => (
              <tr key={m.name}>
                <td className="num dim">{i + 1}</td>
                <td className="nm">
                  <Logo name={m.name} size={20} />
                  {m.name}
                </td>
                <td className="sc">{m.sector}</td>
                <td className="br">
                  {"".padEnd(0)}
                  {[1, 2, 3, 4].map((n) => (
                    <i key={n} className={n <= m.bar ? "on" : ""} />
                  ))}
                </td>
                <td className="ft">
                  <span className="t">
                    <i style={{ width: `${m.fit}%` }} />
                  </span>
                  <b className="num">{m.fit}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="bfoot">
        <p>
          fit is a score over what @{a.login} provably did this year, matched to the kind of engineer each employer
          hires. a scoring model, not a recruiter.
        </p>
      </footer>
    </div>
  );
}
