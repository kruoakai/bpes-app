/**
 * db.js — เชื่อมต่อ MySQL (XAMPP) + ฟังก์ชันคำนวณผลประเมิน
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               process.env.DB_PORT     || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'bpes_db',
  waitForConnections: true,
  connectionLimit:    10,
  charset:            'utf8mb4',
});

// ════════════════════════════════════════════
//  ฟังก์ชันแปลงเปอร์เซ็นต์ → ผลประเมิน
//  ใช้ใน routes/report.js และ Unit Test
// ════════════════════════════════════════════

/**
 * @param {number} pct  เปอร์เซ็นต์ 0–100
 * @returns {string}   'ดีเยี่ยม' | 'ดี' | 'ผ่าน' | 'ไม่ผ่าน'
 */
function calculateResult(pct) {
  if (pct >= 90) return 'ดีเยี่ยม';
  if (pct >= 75) return 'ดี';
  if (pct >= 60) return 'ผ่าน';
  return 'ไม่ผ่าน';
}

/**
 * @param {string} result  ผลประเมิน
 * @returns {boolean}
 */
function isPassed(result) {
  return result !== 'ไม่ผ่าน';
}

// ════════════════════════════════════════════
//  แปลงคะแนนกรรมการ (สเกล 1-4) ต่อตัวชี้วัด + น้ำหนัก → ร้อยละรวม
//  SCALE_MAX = 4 เพราะโจทย์กำหนดสเกลคะแนน 1-4 ต่อตัวชี้วัด
// ════════════════════════════════════════════
const SCALE_MAX = 4;

/**
 * @param {Array<{evaluator_score: number|null, weight: number}>} rows
 * @returns {number|null}  ร้อยละ 0-100 หรือ null ถ้ายังไม่มีคะแนนกรรมการเลย
 */
function calculateWeightedPercentage(rows) {
  const scored = rows.filter(r => r.evaluator_score !== null && r.evaluator_score !== undefined);
  if (scored.length === 0) return null;

  const totalWeight   = rows.reduce((sum, r) => sum + r.weight, 0);
  const earnedWeight  = scored.reduce((sum, r) => sum + (r.evaluator_score / SCALE_MAX) * r.weight, 0);
  if (totalWeight === 0) return null;

  return parseFloat(((earnedWeight / totalWeight) * 100).toFixed(1));
}

module.exports = { pool, calculateResult, isPassed, calculateWeightedPercentage, SCALE_MAX };
