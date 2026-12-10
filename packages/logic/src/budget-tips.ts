/**
 * Budget optimization tips (Feature A).
 * Pure rules engine over this month's category spend, budgets, trend and VAT gaps.
 * Returns ranked, actionable tips like the ones on the Overview screen.
 */
export type TipSeverity = 'warn' | 'info' | 'opportunity';

export interface CategorySpendPoint {
  categoryId: string | null;
  name: string;
  spend: number;
  budget: number;
  prevSpend: number; // previous month, for trend
}

export interface VatGap {
  nonCompliantCount: number;
  recoverableVat: number;
}

export interface BudgetTip {
  id: string;
  severity: TipSeverity;
  title: string;
  detail: string;
  estimatedSavings?: number;
  categoryId?: string | null;
}

function fmt(n: number): string {
  return 'KSh ' + Math.round(n).toLocaleString('en-KE');
}

export function generateBudgetTips(
  categories: CategorySpendPoint[],
  vatGap?: VatGap
): BudgetTip[] {
  const tips: BudgetTip[] = [];

  for (const c of categories) {
    // Over budget
    if (c.budget > 0 && c.spend > c.budget) {
      const over = c.spend - c.budget;
      tips.push({
        id: `over-${c.categoryId ?? c.name}`,
        severity: 'warn',
        title: `${c.name} is over budget`,
        detail: `Spent ${fmt(c.spend)} against a ${fmt(c.budget)} cap. Trim ~${fmt(over)} to get back on track.`,
        estimatedSavings: over,
        categoryId: c.categoryId,
      });
      continue;
    }

    // Trending up sharply vs last month
    if (c.prevSpend > 0) {
      const growth = (c.spend - c.prevSpend) / c.prevSpend;
      if (growth >= 0.2) {
        const pct = Math.round(growth * 100);
        tips.push({
          id: `trend-${c.categoryId ?? c.name}`,
          severity: 'info',
          title: `${c.name} is ${pct}% over trend`,
          detail: `Up from ${fmt(c.prevSpend)} last month. A tighter cap could save ~${fmt(c.spend - c.prevSpend)}/mo.`,
          estimatedSavings: c.spend - c.prevSpend,
          categoryId: c.categoryId,
        });
      }
    }
  }

  // VAT recovery opportunity
  if (vatGap && vatGap.nonCompliantCount > 0) {
    tips.push({
      id: 'vat-gap',
      severity: 'opportunity',
      title: `${vatGap.nonCompliantCount} receipts miss a tax invoice`,
      detail: `Chase proper ETIMS invoices to reclaim ~${fmt(vatGap.recoverableVat)} in input VAT.`,
      estimatedSavings: vatGap.recoverableVat,
    });
  }

  // Rank: warnings first, then by estimated savings desc.
  const weight: Record<TipSeverity, number> = { warn: 0, info: 1, opportunity: 2 };
  return tips
    .sort((a, b) => weight[a.severity] - weight[b.severity] || (b.estimatedSavings ?? 0) - (a.estimatedSavings ?? 0))
    .slice(0, 5);
}
