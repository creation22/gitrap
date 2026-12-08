# gitrap

Type a GitHub username, get that account's year read back to it as a deck of
full-screen cards: the numbers, a 52-week heatmap, what kind of work the person
actually does, a roast, odds on where they land next year, and the three
employers out of 2,346 that fit them most closely.

No database, no accounts, nothing stored. Every figure comes from the public
GitHub API, and the scoring is deterministic, so a shared link shows the same
thing to everyone who opens it.

```
npm install
echo "GITHUB_TOKEN=ghp_your_token" > .env.local
npm run dev
```

Then open http://localhost:3000 and type a username.

## The token is not optional

The contribution calendar, the streak, the private contribution count and the
per-repo commit counts only exist in GitHub's GraphQL API, and that API refuses
unauthenticated requests. The REST API cannot replace it.

Make one at **github.com/settings/tokens**. A classic token with **no scopes
ticked** is enough, because every field read here is public. A fine-grained token
needs nothing beyond public repository read access.

Without it, every report renders a setup notice instead of a 500.

Rate limit with a token is 5,000 points an hour. One report costs about 8 calls,
and results are cached for an hour per user, so a single token comfortably serves
a few hundred reports an hour.

## What it reads

One report makes roughly eight GraphQL calls:

| call | what it gets |
| --- | --- |
| profile | name, bio, location, followers, join date |
| contribution calendar | every day of the year, including the private contribution count |
| commits by repository | which repos took this year's commits, public and private |
| repositories (3 pages) | up to 300 public repos the user owns, with language bytes and stars |
| pull request search (5 pages) | up to 500 PR titles, states and creation dates for the year |
| history (4 calls, parallel) | the previous four years' contribution totals |

Nothing private is read. GitHub publishes the *count* of a user's private
contributions itself, and the report says so wherever it uses that number.

## What it works out

**`lib/analyze.ts`** turns the raw data into the report: streaks, the quiet days,
the loudest day, weekday and monthly splits, the month the year changed gear,
language byte shares, merge rate, the fix-to-feat split, the busiest scope tag,
which owner takes most of the pull requests, and how many went anywhere else.

**`lib/work.ts`** reads every pull request title and scores it into twelve
domains (payments, security, ai, data, infra, api, ui, reliability, tests, perf,
docs, cleanup) and seven kinds of change. Keyword rules, not a model call. This
is what the donut and the pictograph are drawn from.

**`lib/predict.ts`** is the next-year call. Fifteen signals are normalised to
0..1, seven outcomes score as weighted sums of them, and the scores are scaled to
whole percentages that add to exactly 100. The deck ends with the list of things
that would move the odds, which is the only genuinely useful part of it.

**`lib/companies.ts`** holds 2,346 real employers across 43 sectors, each tagged
with the kind of engineer it hires and how high its bar is. Matching scores the
person's domains, languages and prediction signals against those tags, adds the
bucket affinity from `predict.ts`, and checks the company's bar against how the
person currently reads. Prominence inside a sector breaks ties.

It is a reading of a contribution graph. It is not advice, and no company named
in a report has been contacted.

## Charts

`components/Charts.tsx` holds every chart, all server-rendered SVG with no chart
library and no client JavaScript: a 52-week contribution heatmap, a donut, a
pictograph, horizontal bars, fit rings, a stacked odds column and a weekday dial.

`components/Deck.tsx` is the one client component. It plays 16 cards, each sized
to the viewport so nothing scrolls, driven by arrow keys, swipe or the buttons.

## Logos

`lib/logos.ts` maps a company name to the domain its logo lives on: a rule
(lowercase, strip punctuation, join, add `.com`) plus an override map for the
names the rule gets wrong. Checked against the 426 most prominent names in the
set, 95.5% resolve to a real icon.

`components/Logo.tsx` tries Google's favicon service, then DuckDuckGo's, then
falls back to a monogram tile. Both hosts return 404 for a domain they do not
know rather than serving a placeholder, which is what makes the fallback
detectable. Clearbit's logo API, the obvious choice, is dead. unavatar has the
best coverage but rate-limits hard, which would break the 2,346-row table.

Only the company domain leaves the browser. No user data is sent to either host.

## Routes

| route | what it is |
| --- | --- |
| `/` | the landing page |
| `/[user]` | the report deck, server rendered, cached an hour |
| `/[user]/companies` | all 2,346 employers ranked against that user |
| `/api/wrap/[user]` | the same report as JSON |

## Deploying

It is a stock Next.js app, so Vercel takes it as is:

```
vercel
vercel env add GITHUB_TOKEN
vercel --prod
```

Set `WRAP_YEAR` too if you want to pin the report to a year rather than follow
the clock.

## Known edges

- **Company tags are per sector, not per company.** Every firm inside a sector
  shares a tag list, so the matcher cannot tell Atlassian from Figma from Slack;
  within a sector, name recognition breaks the tie. This is why the deck shows
  the leading company of each of the three best sectors rather than the literal
  top three, which was three names from one sector with identical scores. Giving
  companies their own tags is the obvious next improvement.
- Fit scores are relative to the person, rescaled so the best match reads near
  98. They are an ordering, not a probability.
- Merge rate, the work domains and the fix-to-feat split describe the 500 most
  recent pull requests of the year, not all of them, for anybody who opened more
  than that. The deck says so in the method note.
- Organisations have no contribution graph, so organisation names do not work.
- Language shares cover public non-fork repos only. For anybody whose year is
  mostly private, the languages chart is not their real stack, and the page says
  that where it matters.
- The commit-hour chart from a local clone is not in here. GitHub's API does not
  expose commit timestamps cheaply enough to do it for an arbitrary user.
