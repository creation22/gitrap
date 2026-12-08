// What kind of work a person actually does, read off the titles of the pull
// requests and issues they opened. Keyword scoring, not a model call, so the
// same account always lands in the same place.

import type { Analysis } from "./analyze";

export type Domain = {
  key: string;
  label: string;
  blurb: string;
  count: number;
  share: number; // of pull request titles read (titles can hit several domains)
  mix: number; // of all domain hits, so the set sums to 100
  examples: string[];
};

export type WorkProfile = {
  domains: Domain[];
  kinds: { key: string; label: string; count: number; share: number }[];
  sampled: number;
  headline: string;
  specialism: Domain | null;
  breadth: number;
};

type Rule = { key: string; label: string; blurb: string; words: RegExp };

// Ordered most specific to least: a title is counted in every domain it hits,
// but the examples go to the first one.
const DOMAINS: Rule[] = [
  {
    key: "payments",
    label: "payments and billing",
    blurb: "money moving: gateways, subscriptions, refunds, invoices, chargebacks.",
    words: /\b(payment|billing|invoice|subscription|subscribe|refund|charge|chargeback|checkout|price|pricing|plan|gateway|stripe|paypal|coinbase|razorpay|wallet|payout|entitlement|dunning|tax|vat)\b/i,
  },
  {
    key: "security",
    label: "security and auth",
    blurb: "who gets in, what leaks: auth, tokens, permissions, secrets, injection.",
    words: /\b(security|secure|auth|oauth|jwt|login|signin|sign-in|session|token|secret|credential|permission|rbac|acl|xss|csrf|injection|sanitiz|sanitis|vulnerab|cve|encrypt|hash|ban|abuse|fraud|moderation|moderat)\b/i,
  },
  {
    key: "ai",
    label: "ai and models",
    blurb: "prompts, inference, model routing, embeddings, evaluation.",
    words: /\b(ai|llm|gpt|claude|gemini|llama|model|models|prompt|prompts|inference|embedding|completion|token(s)?|openai|anthropic|rag|vector|finetune|fine-tune|agent|chatbot|transcrib|whisper|diffusion)\b/i,
  },
  {
    key: "data",
    label: "data and analytics",
    blurb: "events, metrics, queries, schemas, pipelines, reporting.",
    words: /\b(analytic|metric|telemetr|track|tracking|event|events|log|logging|bigquery|sql|query|schema|migration|migrate|etl|pipeline|warehouse|report|reporting|dashboard|funnel|cohort|mixpanel|segment|index)\b/i,
  },
  {
    key: "infra",
    label: "infrastructure and ops",
    blurb: "deploys, containers, pipelines, config, the things that page you.",
    words: /\b(deploy|deployment|docker|kubernetes|k8s|helm|terraform|ci|cd|pipeline|workflow|action|build|release|rollout|config|env|environment|infra|cluster|scal(e|ing)|nginx|proxy|cron|queue|worker|redis|cache|caching)\b/i,
  },
  {
    key: "api",
    label: "apis and services",
    blurb: "endpoints, handlers, contracts, webhooks, the seams between systems.",
    words: /\b(api|endpoint|route|router|handler|controller|service|server|backend|webhook|grpc|rest|graphql|resolver|middleware|client|sdk|integration|rate.?limit)\b/i,
  },
  {
    key: "ui",
    label: "interface and design",
    blurb: "what people look at: layout, components, styles, responsiveness.",
    words: /\b(ui|ux|css|style|styling|theme|layout|responsive|mobile|design|component|button|modal|dialog|popup|banner|card|page|screen|view|render|animation|animate|icon|font|color|colour|dark.?mode|accessib|a11y)\b/i,
  },
  {
    key: "reliability",
    label: "reliability and failure",
    blurb: "crashes, races, timeouts, retries, the fixes nobody sees.",
    words: /\b(crash|error|exception|timeout|retry|retries|race|deadlock|leak|hang|stall|flake|flaky|fallback|failover|recover|resilien|null|undefined|nan|500|502|503|regression|revert|hotfix|outage|stuck|silent)\b/i,
  },
  {
    key: "tests",
    label: "tests and tooling",
    blurb: "coverage, fixtures, harnesses, the scaffolding around the work.",
    words: /\b(test|tests|testing|spec|coverage|mock|stub|fixture|e2e|unit|integration|lint|linter|eslint|prettier|typecheck|types|tsconfig|tooling|script)\b/i,
  },
  {
    key: "perf",
    label: "performance",
    blurb: "latency, memory, bundle size, things that were too slow.",
    words: /\b(perf|performance|optimi[sz]|speed|faster|slow|slower|latency|memory|bundle|lazy|debounce|throttle|batch|parallel|concurren|n\+1|preload|prefetch)\b/i,
  },
  {
    key: "docs",
    label: "docs and copy",
    blurb: "readmes, comments, changelogs, the words users read.",
    words: /\b(doc|docs|documentation|readme|changelog|comment|comments|typo|wording|copy|text|label|translat|i18n|locale|guide|example)\b/i,
  },
  {
    key: "cleanup",
    label: "cleanup and refactors",
    blurb: "deleting, renaming, deduping, paying the interest down.",
    words: /\b(refactor|cleanup|clean.?up|remove|removes|delete|deletes|deprecat|rename|dedupe|duplicate|simplif|tidy|chore|bump|upgrade|dependenc|deps|unused|dead.?code|consolidat|extract|move)\b/i,
  },
];

const KINDS: Rule[] = [
  { key: "fix", label: "fixing", blurb: "", words: /^(fix|bug|hotfix|patch|repair|revert)\b|^fix\(/i },
  { key: "feat", label: "building", blurb: "", words: /^(feat|feature|add|implement|introduce|new|create|support|launch|enable)\b|^feat\(/i },
  { key: "refactor", label: "refactoring", blurb: "", words: /^(refactor|chore|cleanup|clean|remove|delete|rename|move|bump|upgrade|deps)\b/i },
  { key: "test", label: "testing", blurb: "", words: /^(test|tests|spec|ci)\b/i },
  { key: "docs", label: "documenting", blurb: "", words: /^(docs?|readme|comment)\b/i },
  { key: "perf", label: "tuning", blurb: "", words: /^(perf|optimi[sz]e|speed)\b/i },
  { key: "style", label: "polishing", blurb: "", words: /^(style|ui|design|polish|tweak)\b/i },
];

function titlesOf(a: Analysis): string[] {
  const fromPrs = a.prTitles ?? [];
  const fromScopes = a.topScopes.flatMap((s) => new Array(Math.min(s.count, 40)).fill(s.name) as string[]);
  return fromPrs.length ? fromPrs : fromScopes;
}

export function profileWork(a: Analysis): WorkProfile {
  const titles = titlesOf(a);
  const sampled = titles.length;

  const counts = new Map<string, number>();
  const examples = new Map<string, string[]>();

  for (const raw of titles) {
    const title = raw.toLowerCase();
    let first = true;
    for (const d of DOMAINS) {
      if (!d.words.test(title)) continue;
      counts.set(d.key, (counts.get(d.key) ?? 0) + 1);
      if (first) {
        const list = examples.get(d.key) ?? [];
        if (list.length < 3 && raw.length < 92) list.push(raw);
        examples.set(d.key, list);
        first = false;
      }
    }
  }

  const hitTotal = [...counts.values()].reduce((t, n) => t + n, 0) || 1;

  const domains: Domain[] = DOMAINS.map((d) => ({
    key: d.key,
    label: d.label,
    blurb: d.blurb,
    count: counts.get(d.key) ?? 0,
    share: sampled ? ((counts.get(d.key) ?? 0) / sampled) * 100 : 0,
    mix: ((counts.get(d.key) ?? 0) / hitTotal) * 100,
    examples: examples.get(d.key) ?? [],
  }))
    .filter((d) => d.count > 0)
    .sort((x, y) => y.count - x.count);

  const kindCounts = new Map<string, number>();
  for (const raw of titles) {
    for (const k of KINDS) {
      if (k.words.test(raw.trim())) {
        kindCounts.set(k.key, (kindCounts.get(k.key) ?? 0) + 1);
        break;
      }
    }
  }
  const kinds = KINDS.map((k) => ({
    key: k.key,
    label: k.label,
    count: kindCounts.get(k.key) ?? 0,
    share: sampled ? ((kindCounts.get(k.key) ?? 0) / sampled) * 100 : 0,
  }))
    .filter((k) => k.count > 0)
    .sort((x, y) => y.count - x.count);

  const specialism = domains[0] ?? null;
  const breadth = domains.filter((d) => d.share > 6).length;

  const headline = !specialism
    ? "there is not enough titled work this year to read a specialism."
    : specialism.share > 45
      ? `${specialism.share.toFixed(0)}% of the titled work is ${specialism.label}. that is not a preference, that is a job description.`
      : breadth >= 5
        ? `${breadth} domains with real volume. this is a generalist who gets handed whatever is on fire.`
        : `${specialism.label} leads at ${specialism.share.toFixed(0)}%, with ${breadth} domains carrying real weight.`;

  return { domains, kinds, sampled, headline, specialism, breadth };
}
