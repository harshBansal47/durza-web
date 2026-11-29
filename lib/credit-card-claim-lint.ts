/** Test-facing guardrails for credit-card copy. Never fetches or renders. */
export interface ClaimPattern {
  name: string;
  phrases: string[];
}

export const BANNED_CLAIM_PATTERNS: ClaimPattern[] = [
  { name: "instant approval", phrases: ["instant approval", "instant approved", "instantly approved", "instantly approval"] },
  { name: "guaranteed", phrases: ["guaranteed"] },
  { name: "pre-approved", phrases: ["pre-approved", "pre approved", "preapproved"] },
  { name: "free for life", phrases: ["free for life"] },
  { name: "limited time", phrases: ["limited time"] },
  { name: "hurry", phrases: ["hurry"] },
  { name: "best without criterion", phrases: [] },
  { name: "risk free", phrases: ["risk free", "risk-free", "riskfree"] },
  { name: "trending", phrases: ["trending"] },
  { name: "popular", phrases: ["popular"] },
  { name: "top pick", phrases: ["top pick"] },
  { name: "hot", phrases: [] },
];

export const APPROVED_CARD_COPY = [
  "See costs and eligibility",
  "Apply on {issuer}\u0027s site",
  "Good for {need}",
  "Verified {date}",
  "Not verified yet",
  "How we chose",
  "How we earn",
] as const;

export interface ClaimViolation {
  name: string;
  phrase: string;
  index: number;
}

function isWordAt(text: string, index: number, word: string): boolean {
  if (text.slice(index, index + word.length) !== word) return false;
  const before = index === 0 ? "" : text[index - 1];
  const after = text[index + word.length] ?? "";
  return !/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after);
}

export function findBannedClaims(text: string | null | undefined): ClaimViolation[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const violations: ClaimViolation[] = [];
  const add = (name: string, phrase: string, index: number) => violations.push({ name, phrase, index });

  for (const pattern of BANNED_CLAIM_PATTERNS) {
    if (!pattern.phrases.length) continue;
    for (const phrase of pattern.phrases) {
      let from = 0;
      while (true) {
        const index = lower.indexOf(phrase, from);
        if (index < 0) break;
        add(pattern.name, text.slice(index, index + phrase.length), index);
        from = index + phrase.length;
      }
    }
  }

  for (let count = 1; count <= 99; count += 1) {
    const phrase = "only " + count + " left";
    let from = 0;
    while (true) {
      const index = lower.indexOf(phrase, from);
      if (index < 0) break;
      add("only N left", text.slice(index, index + phrase.length), index);
      from = index + phrase.length;
    }
  }

  let bestFrom = 0;
  while (true) {
    const index = lower.indexOf("best", bestFrom);
    if (index < 0) break;
    if (isWordAt(lower, index, "best")) {
      const tail = lower.slice(index + 4).trimStart();
      const hasCriterion = ["for ", "among ", "within ", "suited "].some((prefix) => tail.startsWith(prefix));
      if (!hasCriterion) add("best without criterion", text.slice(index, index + 4), index);
    }
    bestFrom = index + 4;
  }

  let hotFrom = 0;
  while (true) {
    const index = lower.indexOf("hot", hotFrom);
    if (index < 0) break;
    if (isWordAt(lower, index, "hot")) add("hot", text.slice(index, index + 3), index);
    hotFrom = index + 3;
  }

  return violations.sort((a, b) => a.index - b.index || a.name.localeCompare(b.name));
}
