// All GitHub access lives here. One GraphQL call gets the profile, the
// contribution calendar and the repository languages; a second set of calls
// pages through the year's pull requests so we can read their titles.
//
// GraphQL needs a token (it refuses anonymous requests), so GITHUB_TOKEN is
// not optional. A classic token with no scopes is enough for public data.

export type CalendarDay = { date: string; count: number; weekday: number };

export type RepoCommits = {
  nameWithOwner: string;
  isPrivate: boolean;
  owner: string;
  language: string | null;
  commits: number;
};

export type PullRequest = {
  title: string;
  repo: string;
  createdAt: string;
  state: "OPEN" | "CLOSED" | "MERGED";
};

export type OwnRepo = {
  name: string;
  createdAt: string;
  pushedAt: string | null;
  stars: number;
  forks: number;
  isFork: boolean;
  hasHomepage: boolean;
  description: string | null;
  languages: { name: string; size: number }[];
};

export type Profile = {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  websiteUrl: string | null;
  twitter: string | null;
  createdAt: string;
  followers: number;
  following: number;
  publicRepos: number;
};

export type YearStats = {
  totalContributions: number;
  restrictedContributions: number;
  commits: number;
  pullRequests: number;
  reviews: number;
  issues: number;
  repositoriesCreated: number;
  calendar: CalendarDay[];
  byRepo: RepoCommits[];
};

export type Wrap = {
  year: number;
  profile: Profile;
  thisYear: YearStats;
  history: { year: number; total: number }[];
  repos: OwnRepo[];
  prs: PullRequest[];
  prTotal: number;
  prSampled: number;
  fetchedAt: string;
};

export class WrapError extends Error {
  constructor(
    message: string,
    readonly code: "no_token" | "not_found" | "rate_limited" | "upstream" | "empty",
  ) {
    super(message);
  }
}

const ENDPOINT = "https://api.github.com/graphql";

function token(): string {
  const t = process.env.GITHUB_TOKEN;
  if (!t) {
    throw new WrapError(
      "GITHUB_TOKEN is not set. The contribution calendar only exists in GitHub's GraphQL API, and that API refuses requests without a token.",
      "no_token",
    );
  }
  return t;
}

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `bearer ${token()}`,
      "Content-Type": "application/json",
      // GitHub asks every client to identify itself.
      "User-Agent": "gitrap",
    },
    body: JSON.stringify({ query, variables }),
    // Results are stable for a day; a repeat look at the same user is free.
    next: { revalidate: 3600 },
  });

  if (res.status === 401 || res.status === 403) {
    const body = await res.text();
    if (body.includes("rate limit") || res.headers.get("x-ratelimit-remaining") === "0") {
      throw new WrapError("GitHub's API rate limit is used up. Try again in an hour.", "rate_limited");
    }
    throw new WrapError("GitHub rejected the token. Check GITHUB_TOKEN.", "no_token");
  }
  if (!res.ok) {
    throw new WrapError(`GitHub returned ${res.status}.`, "upstream");
  }

  const json = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (json.errors?.length) {
    const first = json.errors[0];
    if (first.type === "NOT_FOUND") {
      throw new WrapError("No GitHub account with that username.", "not_found");
    }
    if (first.type === "RATE_LIMITED") {
      throw new WrapError("GitHub's API rate limit is used up. Try again in an hour.", "rate_limited");
    }
    throw new WrapError(first.message, "upstream");
  }
  if (!json.data) throw new WrapError("GitHub returned no data.", "upstream");
  return json.data;
}

const PROFILE_QUERY = `
query Wrap($login: String!, $from: DateTime!, $to: DateTime!, $cursor: String) {
  user(login: $login) {
    login name avatarUrl bio company location websiteUrl twitterUsername createdAt
    followers { totalCount }
    following { totalCount }
    repositories(privacy: PUBLIC) { totalCount }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner isPrivate owner { login } primaryLanguage { name } }
        contributions { totalCount }
      }
    }
    repos: repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: {field: PUSHED_AT, direction: DESC}, after: $cursor) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name createdAt pushedAt isFork homepageUrl description
        stargazerCount forkCount
        languages(first: 8, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

const HISTORY_QUERY = `
query History($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar { totalContributions }
    }
  }
}`;

const PR_QUERY = `
query Prs($q: String!, $cursor: String) {
  search(query: $q, type: ISSUE, first: 100, after: $cursor) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on PullRequest {
        title createdAt state
        repository { nameWithOwner }
      }
    }
  }
}`;

type ProfileResponse = {
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    company: string | null;
    location: string | null;
    websiteUrl: string | null;
    twitterUsername: string | null;
    createdAt: string;
    followers: { totalCount: number };
    following: { totalCount: number };
    repositories: { totalCount: number };
    contributionsCollection: {
      totalCommitContributions: number;
      totalPullRequestContributions: number;
      totalPullRequestReviewContributions: number;
      totalIssueContributions: number;
      totalRepositoryContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: { contributionDays: { date: string; contributionCount: number; weekday: number }[] }[];
      };
      commitContributionsByRepository: {
        repository: {
          nameWithOwner: string;
          isPrivate: boolean;
          owner: { login: string };
          primaryLanguage: { name: string } | null;
        };
        contributions: { totalCount: number };
      }[];
    };
    repos: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: {
        name: string;
        createdAt: string;
        pushedAt: string | null;
        isFork: boolean;
        homepageUrl: string | null;
        description: string | null;
        stargazerCount: number;
        forkCount: number;
        languages: { edges: { size: number; node: { name: string } }[] };
      }[];
    };
  } | null;
};

export function wrapYear(): number {
  const override = Number(process.env.WRAP_YEAR);
  if (Number.isInteger(override) && override > 2007) return override;
  return new Date().getUTCFullYear();
}

function bounds(year: number) {
  const now = new Date();
  const start = `${year}-01-01T00:00:00Z`;
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const end = now < yearEnd ? now : yearEnd;
  return { from: start, to: end.toISOString() };
}

export function cleanUsername(raw: string): string | null {
  const name = raw
    .trim()
    .replace(/^@/, "")
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .split(/[/?#]/)[0];
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name)) return null;
  return name;
}

export async function getWrap(username: string): Promise<Wrap> {
  const login = cleanUsername(username);
  if (!login) throw new WrapError("That is not a GitHub username.", "not_found");

  const year = wrapYear();
  const { from, to } = bounds(year);

  const first = await gql<ProfileResponse>(PROFILE_QUERY, { login, from, to, cursor: null });
  const u = first.user;
  if (!u) throw new WrapError("No GitHub account with that username.", "not_found");

  // Pages 2 and 3 of repositories, which covers 300 repos. Past that the tail
  // is noise for every stat we compute.
  const repoNodes = [...u.repos.nodes];
  let cursor = u.repos.pageInfo.endCursor;
  let more = u.repos.pageInfo.hasNextPage;
  for (let page = 0; page < 2 && more && cursor; page++) {
    const next = await gql<ProfileResponse>(PROFILE_QUERY, { login, from, to, cursor });
    if (!next.user) break;
    repoNodes.push(...next.user.repos.nodes);
    cursor = next.user.repos.pageInfo.endCursor;
    more = next.user.repos.pageInfo.hasNextPage;
  }

  const c = u.contributionsCollection;

  const calendar: CalendarDay[] = c.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const thisYear: YearStats = {
    totalContributions: c.contributionCalendar.totalContributions,
    restrictedContributions: c.restrictedContributionsCount,
    commits: c.totalCommitContributions,
    pullRequests: c.totalPullRequestContributions,
    reviews: c.totalPullRequestReviewContributions,
    issues: c.totalIssueContributions,
    repositoriesCreated: c.totalRepositoryContributions,
    calendar,
    byRepo: c.commitContributionsByRepository
      .map((r) => ({
        nameWithOwner: r.repository.nameWithOwner,
        isPrivate: r.repository.isPrivate,
        owner: r.repository.owner.login,
        language: r.repository.primaryLanguage?.name ?? null,
        commits: r.contributions.totalCount,
      }))
      .sort((a, b) => b.commits - a.commits),
  };

  const profile: Profile = {
    login: u.login,
    name: u.name,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    company: u.company,
    location: u.location,
    websiteUrl: u.websiteUrl,
    twitter: u.twitterUsername,
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    following: u.following.totalCount,
    publicRepos: u.repositories.totalCount,
  };

  const repos: OwnRepo[] = repoNodes.map((r) => ({
    name: r.name,
    createdAt: r.createdAt,
    pushedAt: r.pushedAt,
    stars: r.stargazerCount,
    forks: r.forkCount,
    isFork: r.isFork,
    hasHomepage: Boolean(r.homepageUrl),
    description: r.description,
    languages: r.languages.edges.map((e) => ({ name: e.node.name, size: e.size })),
  }));

  const [{ prs, prTotal }, history] = await Promise.all([
    getPullRequests(login, year),
    getHistory(login, new Date(u.createdAt).getUTCFullYear(), year),
  ]);

  const wrap: Wrap = {
    year,
    profile,
    thisYear,
    history,
    repos,
    prs,
    prTotal,
    prSampled: prs.length,
    fetchedAt: new Date().toISOString(),
  };

  if (wrap.thisYear.totalContributions === 0 && repos.length === 0) {
    throw new WrapError(`${login} has nothing on GitHub in ${year}. There is no year to wrap.`, "empty");
  }

  return wrap;
}

async function getPullRequests(login: string, year: number) {
  const q = `author:${login} type:pr created:${year}-01-01..${year}-12-31`;
  const prs: PullRequest[] = [];
  let cursor: string | null = null;
  let prTotal = 0;

  // Five pages, 500 PRs. Past that the merge rate has long since settled.
  for (let page = 0; page < 5; page++) {
    const data: { search: { issueCount: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: ({ title: string; createdAt: string; state: PullRequest["state"]; repository: { nameWithOwner: string } } | Record<string, never>)[] } } =
      await gql(PR_QUERY, { q, cursor });
    prTotal = data.search.issueCount;
    for (const n of data.search.nodes) {
      if (!("title" in n) || typeof n.title !== "string") continue;
      prs.push({
        title: n.title,
        repo: n.repository.nameWithOwner,
        createdAt: n.createdAt,
        state: n.state,
      });
    }
    if (!data.search.pageInfo.hasNextPage) break;
    cursor = data.search.pageInfo.endCursor;
    if (!cursor) break;
  }

  return { prs, prTotal };
}

async function getHistory(login: string, joinedYear: number, year: number) {
  const years: number[] = [];
  for (let y = Math.max(joinedYear, year - 4); y <= year - 1; y++) years.push(y);

  const results = await Promise.all(
    years.map(async (y) => {
      const data = await gql<{ user: { contributionsCollection: { contributionCalendar: { totalContributions: number } } } | null }>(
        HISTORY_QUERY,
        { login, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` },
      );
      return { year: y, total: data.user?.contributionsCollection.contributionCalendar.totalContributions ?? 0 };
    }),
  );

  return results;
}
