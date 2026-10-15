export type RateRow = {
  userId: string;
  projectId: string | null;
  amountCents: number;
  currency: string;
  validFrom: Date;
};

export type ResolvedAmount = { amountCents: number; currency: string };

/**
 * Resolves the rate in effect for a user (optionally scoped to a project) at a given instant,
 * from a pre-fetched list of rate rows (bill or cost). Falls back through:
 *   1. the most recent project+user rate valid on or before `at`
 *   2. the most recent user-only rate (projectId null) valid on or before `at`
 *   3. `orgDefaultCurrency` at zero amount, if nothing applies yet
 */
export function resolveAmount(
  rates: RateRow[],
  userId: string,
  projectId: string | null,
  at: Date,
  orgDefaultCurrency: string
): ResolvedAmount {
  if (projectId) {
    const best = latestValidBefore(rates, (r) => r.userId === userId && r.projectId === projectId, at);
    if (best) return { amountCents: best.amountCents, currency: best.currency };
  }

  const best = latestValidBefore(rates, (r) => r.userId === userId && r.projectId === null, at);
  if (best) return { amountCents: best.amountCents, currency: best.currency };

  return { amountCents: 0, currency: orgDefaultCurrency };
}

function latestValidBefore(rates: RateRow[], match: (r: RateRow) => boolean, at: Date): RateRow | null {
  let best: RateRow | null = null;
  for (const r of rates) {
    if (!match(r) || r.validFrom > at) continue;
    if (!best || r.validFrom > best.validFrom) best = r;
  }
  return best;
}

/** cents, rounded to the nearest cent */
export function amountForHours(hours: number, rate: ResolvedAmount): number {
  return Math.round(hours * rate.amountCents);
}
