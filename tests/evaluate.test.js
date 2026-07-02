/**
 * tests/evaluate.test.js
 * Unit Test — calculateResult(), isPassed(), calculateWeightedPercentage()
 *
 * TPQI 10302: ทดสอบโปรแกรมแบบ Unit Test
 *
 * Test Plan (Equivalence Partitioning + Boundary Value Analysis):
 * ┌──────┬───────────────────────────────┬───────────────┐
 * │  TC  │ Input (%)                     │ Expected      │
 * ├──────┼───────────────────────────────┼───────────────┤
 * │  1   │ pct >= 90  (เช่น 90, 95, 100) │ 'ดีเยี่ยม'    │
 * │  2   │ 75 <= pct < 90 (เช่น 75, 85)  │ 'ดี'          │
 * │  3   │ 60 <= pct < 75 (เช่น 60, 70)  │ 'ผ่าน'        │
 * │  4   │ pct < 60  (เช่น 59, 0)        │ 'ไม่ผ่าน'     │
 * │  5   │ ค่าขอบ 89/90                  │ 'ดี'/'ดีเยี่ยม'│
 * │  6   │ ค่าขอบ 74/75                  │ 'ผ่าน'/'ดี'   │
 * │  7   │ ค่าขอบ 59/60                  │ 'ไม่ผ่าน'/'ผ่าน'│
 * │  8   │ isPassed: ผ่าน → true         │ true          │
 * │  9   │ isPassed: ไม่ผ่าน → false     │ false         │
 * │  10  │ calculateWeightedPercentage: คะแนนเต็ม (4/4 ทุกหัวข้อ) │ 100   │
 * │  11  │ calculateWeightedPercentage: ยังไม่มีคะแนนกรรมการเลย   │ null  │
 * │  12  │ calculateWeightedPercentage: ให้คะแนนบางหัวข้อ          │ ตามน้ำหนักที่ให้แล้ว │
 * └──────┴───────────────────────────────┴───────────────┘
 */

const { calculateResult, isPassed, calculateWeightedPercentage } = require('../db');

// ════════════════════════════════════════
//  calculateResult(pct)
// ════════════════════════════════════════
describe('calculateResult(pct)', () => {

  test('TC1: pct >= 90 → ดีเยี่ยม', () => {
    expect(calculateResult(90)).toBe('ดีเยี่ยม');
    expect(calculateResult(95)).toBe('ดีเยี่ยม');
    expect(calculateResult(100)).toBe('ดีเยี่ยม');
  });

  test('TC2: 75 <= pct < 90 → ดี', () => {
    expect(calculateResult(75)).toBe('ดี');
    expect(calculateResult(80)).toBe('ดี');
    expect(calculateResult(89)).toBe('ดี');
  });

  test('TC3: 60 <= pct < 75 → ผ่าน', () => {
    expect(calculateResult(60)).toBe('ผ่าน');
    expect(calculateResult(65)).toBe('ผ่าน');
    expect(calculateResult(74)).toBe('ผ่าน');
  });

  test('TC4: pct < 60 → ไม่ผ่าน', () => {
    expect(calculateResult(59)).toBe('ไม่ผ่าน');
    expect(calculateResult(30)).toBe('ไม่ผ่าน');
    expect(calculateResult(0)).toBe('ไม่ผ่าน');
  });

  test('TC5: ค่าขอบ 89 vs 90 (ดี / ดีเยี่ยม)', () => {
    expect(calculateResult(89)).toBe('ดี');
    expect(calculateResult(90)).toBe('ดีเยี่ยม');
  });

  test('TC6: ค่าขอบ 74 vs 75 (ผ่าน / ดี)', () => {
    expect(calculateResult(74)).toBe('ผ่าน');
    expect(calculateResult(75)).toBe('ดี');
  });

  test('TC7: ค่าขอบ 59 vs 60 (ไม่ผ่าน / ผ่าน)', () => {
    expect(calculateResult(59)).toBe('ไม่ผ่าน');
    expect(calculateResult(60)).toBe('ผ่าน');
  });
});

// ════════════════════════════════════════
//  isPassed(result)
// ════════════════════════════════════════
describe('isPassed(result)', () => {

  test('TC8: ผลประเมินที่ผ่าน → true', () => {
    expect(isPassed('ดีเยี่ยม')).toBe(true);
    expect(isPassed('ดี')).toBe(true);
    expect(isPassed('ผ่าน')).toBe(true);
  });

  test('TC9: ไม่ผ่าน → false', () => {
    expect(isPassed('ไม่ผ่าน')).toBe(false);
  });
});

// ════════════════════════════════════════
//  calculateWeightedPercentage(rows)
// ════════════════════════════════════════
describe('calculateWeightedPercentage(rows)', () => {

  test('TC10: คะแนนเต็ม (4/4 ทุกหัวข้อ) → 100', () => {
    const rows = [
      { evaluator_score: 4, weight: 20 },
      { evaluator_score: 4, weight: 30 },
      { evaluator_score: 4, weight: 50 },
    ];
    expect(calculateWeightedPercentage(rows)).toBe(100);
  });

  test('TC11: ยังไม่มีคะแนนกรรมการเลย → null', () => {
    const rows = [
      { evaluator_score: null, weight: 20 },
      { evaluator_score: null, weight: 80 },
    ];
    expect(calculateWeightedPercentage(rows)).toBeNull();
  });

  test('TC12: ให้คะแนนบางหัวข้อ → คำนวณตามน้ำหนักที่ให้แล้วเทียบน้ำหนักรวมทั้งหมด', () => {
    // หัวข้อ 1: น้ำหนัก 50, ให้ 2/4 → ได้ 25 คะแนนน้ำหนัก
    // หัวข้อ 2: น้ำหนัก 50, ยังไม่ให้คะแนน → 0
    // รวม = 25 / 100 = 25%
    const rows = [
      { evaluator_score: 2, weight: 50 },
      { evaluator_score: null, weight: 50 },
    ];
    expect(calculateWeightedPercentage(rows)).toBe(25);
  });
});
