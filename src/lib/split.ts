// Bagi Tagihan (spec F6): whole rupiah, always summing exactly to the total.
// The remainder goes one rupiah at a time to the first people:
// 100.003 / 3 → 33.335 + 33.334 + 33.334.

import { id, type Messages } from '../i18n/messages/id';
import { onlyDigits } from './format';

export const MAX_TOTAL = 999_999_999_999; // under Number.MAX_SAFE_INTEGER with room to spare
export const MAX_ORANG = 100;

export function splitBill(total: number, orang: number): number[] {
  if (!Number.isSafeInteger(total) || total <= 0) throw new RangeError('total harus bilangan bulat positif');
  if (!Number.isSafeInteger(orang) || orang < 1) throw new RangeError('jumlah orang minimal 1');
  const base = Math.floor(total / orang);
  const remainder = total - base * orang;
  return Array.from({ length: orang }, (_, i) => (i < remainder ? base + 1 : base));
}

export interface SplitInput {
  total: string;
  orang: string;
}

export interface SplitResult {
  errors: { total?: string; orang?: string };
  shares: number[] | null;
  total: number | null;
}

/**
 * Validates raw text from the two fields. Never throws, whatever she types.
 * Any separator works in the total ("100.003", "100,003"): rupiah has no cents.
 */
export function computeSplit(input: SplitInput, say: Messages['bill']['errors'] = id.bill.errors): SplitResult {
  const errors: SplitResult['errors'] = {};
  const totalDigits = onlyDigits(input.total);
  const total = totalDigits ? Number(totalDigits) : NaN;
  if (!totalDigits || !Number.isFinite(total) || total <= 0) {
    errors.total = say.totalInvalid;
  } else if (total > MAX_TOTAL) {
    errors.total = say.totalTooBig;
  }

  const orangText = input.orang.trim();
  const orang = /^\d+$/.test(orangText) ? Number(orangText) : NaN;
  if (!Number.isInteger(orang) || orang < 1) {
    errors.orang = say.peopleMin;
  } else if (orang > MAX_ORANG) {
    errors.orang = say.peopleMax(MAX_ORANG);
  }

  if (errors.total || errors.orang) return { errors, shares: null, total: null };
  return { errors, shares: splitBill(total, orang), total };
}

/** Groups equal shares for display: [{ amount: 33335, count: 1 }, { amount: 33334, count: 2 }]. */
export function groupShares(shares: number[]): Array<{ amount: number; count: number }> {
  const groups: Array<{ amount: number; count: number }> = [];
  for (const s of shares) {
    const last = groups[groups.length - 1];
    if (last && last.amount === s) last.count++;
    else groups.push({ amount: s, count: 1 });
  }
  return groups;
}
