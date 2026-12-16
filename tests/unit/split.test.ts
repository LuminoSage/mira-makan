import { describe, expect, it } from 'vitest';
import { formatAngka } from '../../src/lib/format';
import { computeSplit, groupShares, splitBill } from '../../src/lib/split';

describe('Bagi Tagihan rounding (acceptance §8.7)', () => {
  it('splits Rp 100.003 among 3 as 33.335 + 33.334 + 33.334', () => {
    const shares = splitBill(100003, 3);
    expect(shares).toEqual([33335, 33334, 33334]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100003);
    expect(shares.map(formatAngka).join(' + ')).toBe('33.335 + 33.334 + 33.334');
  });

  it('always sums exactly, differs by at most 1, and gives the extra to the first people', () => {
    for (let i = 0; i < 2000; i++) {
      const total = 1 + Math.floor(Math.random() * 5_000_000);
      const people = 1 + Math.floor(Math.random() * 40);
      const shares = splitBill(total, people);
      expect(shares).toHaveLength(people);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
      expect([...shares].sort((a, b) => b - a)).toEqual(shares);
      expect(shares.every(Number.isInteger)).toBe(true);
    }
  });

  it('rejects impossible input when called directly', () => {
    expect(() => splitBill(0, 2)).toThrow();
    expect(() => splitBill(100, 0)).toThrow();
    expect(() => splitBill(10.5, 2)).toThrow();
  });
});

describe('Bagi Tagihan validation from raw text', () => {
  it('accepts formatted input', () => {
    const r = computeSplit({ total: '100.003', orang: '3' });
    expect(r.errors).toEqual({});
    expect(r.shares).toEqual([33335, 33334, 33334]);
  });

  it('shows the Indonesian error for total ≤ 0 or empty', () => {
    expect(computeSplit({ total: '0', orang: '2' }).errors.total).toBe('Masukkan total tagihan yang valid');
    expect(computeSplit({ total: '', orang: '2' }).errors.total).toBe('Masukkan total tagihan yang valid');
  });

  it('never throws on non-numeric input', () => {
    expect(() => computeSplit({ total: 'abc', orang: 'xyz' })).not.toThrow();
    const r = computeSplit({ total: 'abc', orang: 'xyz' });
    expect(r.shares).toBeNull();
    expect(r.errors.total).toBeTruthy();
    expect(r.errors.orang).toBeTruthy();
  });

  it('shows an inline error when people < 1', () => {
    expect(computeSplit({ total: '50000', orang: '0' }).errors.orang).toBe('Jumlah orang minimal 1, ya');
    expect(computeSplit({ total: '50000', orang: '' }).errors.orang).toBe('Jumlah orang minimal 1, ya');
  });

  it('groups equal shares for display', () => {
    expect(groupShares([33335, 33334, 33334])).toEqual([
      { amount: 33335, count: 1 },
      { amount: 33334, count: 2 },
    ]);
  });
});
