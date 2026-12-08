# gitrap

Type a GitHub username, get that account's year read back to it: the numbers, the
waveform, four verses of rap written from the commit log, a roast, and odds on
where the person lands next year.

Built as a landing page plus one dynamic report route. No database, no accounts,
nothing stored. Every figure on a report comes from the public GitHub API and is
cited on the page next to the claim it supports.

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

`lib/analyze.ts` turns the raw data into the report: streaks, the quiet days,
the loudest day, weekday and monthly splits, the month the year changed gear,
language byte shares, merge rate, the fix-to-feat split, the busiest scope tag,
which owner takes most of the pull requests, and how many went anywhere else.

`lib/rap.ts` writes the bars. It is a fixed set of rules over those numbers, not
a model call, so the same account always gets the same verses and a shared link
never changes under the person who shared it. Each verse prints the figures it
used underneath itself.

`lib/predict.ts` is the next-year call. Fifteen signals are normalised to 0..1,
seven outcomes score as weighted sums of them, and the scores are scaled to whole
percentages that add to exactly 100. Every bucket shows the sentence explaining
what pushed it up, and the page ends with the list of things that would move the
odds, which is the only genuinely useful part of it.

It is a reading of a contribution graph. It is not advice, and no company named
in a report has been contacted.

## Routes

| route | what it is |
| --- | --- |
| `/` | the landing page |
| `/[user]` | the report, server rendered, cached an hour |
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

## Changing the voice

The bars live in `lib/rap.ts` as verse variants chosen by condition: the climb
or the dip, the volume or the workshop, studio hours or the pattern, fix more or
build more. Add a variant, give it a condition, and it enters the rotation for
every account that matches.

The roast is one function at the bottom of the same file, ordered most specific
first.

## Known edges

- Merge rate and the fix-to-feat split describe the 500 most recent pull
  requests of the year, not all of them, for anybody who opened more than that.
  The page says so in the method note.
- Organisations have no contribution graph, so organisation names do not work.
- Language shares cover public non-fork repos only. For anybody whose year is
  mostly private, the languages chart is not their real stack, and the page says
  that where it matters.
- The commit-hour chart from a local clone is not in here. GitHub's API does not
  expose commit timestamps cheaply enough to do it for an arbitrary user.
