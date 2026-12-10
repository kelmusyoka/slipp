/**
 * Financial-health score (0..100) that drives the animated gauge (Feature B).
 * Deterministic and pure so both apps show the same number and it is unit-testable.
 *
 * Three weighted components:
 *   - budgetAdherence (50%): how far total spend is under/over budget
 *   - vatCompliance   (30%): share of VAT-bearing receipts that are reclaimable
 *   - captureHabit    (20%): receipts captured this month vs a healthy baseline
 */
export interface HealthInput {
  totalSpend: number;
  totalBudget: number;
  reclaimableInvoices: number;
  nonCompliantInvoices: number;
  receiptsThisMonth: number;
  healthyMonthlyReceipts?: number; // baseline, default 20
}

export interface HealthResult {
  score: number;
  band: 'At risk' | 'Fair' | 'Healthy' | 'Excellent';
  components: { budgetAdherence: number; vatCompliance: number; captureHabit: number };
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

export function financialHealth(input: HealthInput): HealthResult {
  const baseline = input.healthyMonthlyReceipts ?? 20;

  // Budget adherence: 100 when at/under budget, falling off as spend exceeds it.
  let budgetAdherence = 100;
  if (input.totalBudget > 0) {
    const ratio = input.totalSpend / input.totalBudget;
    budgetAdherence = ratio <= 1 ? 100 : clamp(100 - (ratio - 1) * 120);
  }

  // VAT compliance: share of invoices that are reclaimable.
  const totalInvoices = input.reclaimableInvoices + input.nonCompliantInvoices;
  const vatCompliance = totalInvoices === 0 ? 100 : (input.reclaimableInvoices / totalInvoices) * 100;

  // Capture habit: progress toward a healthy capture volume.
  const captureHabit = clamp((input.receiptsThisMonth / baseline) * 100);

  const score = Math.round(
    budgetAdherence * 0.5 + vatCompliance * 0.3 + captureHabit * 0.2
  );

  const band: HealthResult['band'] =
    score >= 85 ? 'Excellent' : score >= 70 ? 'Healthy' : score >= 50 ? 'Fair' : 'At risk';

  return {
    score: clamp(score),
    band,
    components: {
      budgetAdherence: Math.round(budgetAdherence),
      vatCompliance: Math.round(vatCompliance),
      captureHabit: Math.round(captureHabit),
    },
  };
}
