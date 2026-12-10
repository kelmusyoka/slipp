import { test } from 'node:test';
import assert from 'node:assert/strict';
import { financialHealth } from './health';
import { checkReclaimable, splitInclusive, applyExclusive } from './vat';

test('health: under budget + compliant = high score', () => {
  const r = financialHealth({
    totalSpend: 80000, totalBudget: 100000,
    reclaimableInvoices: 14, nonCompliantInvoices: 0,
    receiptsThisMonth: 20,
  });
  assert.ok(r.score >= 85, `expected excellent, got ${r.score}`);
});

test('health: over budget + non-compliant = lower score', () => {
  const r = financialHealth({
    totalSpend: 150000, totalBudget: 100000,
    reclaimableInvoices: 4, nonCompliantInvoices: 6,
    receiptsThisMonth: 5,
  });
  assert.ok(r.score < 60, `expected low, got ${r.score}`);
});

test('vat: 16% inclusive split round-trips', () => {
  const { subtotal, vat_amount } = splitInclusive(4250, 'standard_16');
  assert.ok(Math.abs(subtotal + vat_amount - 4250) < 0.01);
  assert.ok(Math.abs(vat_amount - 586.21) < 1);
});

test('vat: exclusive apply', () => {
  const { total } = applyExclusive(3664, 'standard_16');
  assert.ok(Math.abs(total - 4250.24) < 1);
});

test('reclaim: needs tax invoice + etims + seller pin', () => {
  assert.equal(
    checkReclaimable({ document_type: 'receipt', vat_amount: 100 }).valid,
    false
  );
  assert.equal(
    checkReclaimable({
      document_type: 'tax_invoice',
      etims_invoice_no: '0240081234000045',
      merchant_kra_pin: 'P051987654Z',
      vat_amount: 586,
    }).valid,
    true
  );
});
