/**
 * routes/evaluations.js — บันทึกผลการประเมิน (self + evaluator แยกกัน)
 *
 * ฝั่งผู้รับการประเมิน (evaluatee):
 *   GET /api/evaluations/me?year=Y            ดูแบบฟอร์มของตนเอง
 *   PUT /api/evaluations/me                   บันทึกคะแนนตนเอง + ลิงก์หลักฐาน (UPSERT)
 *
 * ฝั่งกรรมการ (evaluator) / admin:
 *   GET  /api/evaluations/evaluatees?year=Y          รายชื่อผู้รับการประเมิน + สถานะ
 *   GET  /api/evaluations/:evaluateeId?year=Y        รายละเอียดของผู้รับการประเมินคนหนึ่ง
 *   PUT  /api/evaluations/:evaluateeId               ให้คะแนนตัวชี้วัด (UPSERT)
 *   POST /api/evaluations/:evaluateeId/submit        ยืนยันส่งผล + ข้อเสนอแนะสรุปภาพรวม
 */
const express = require('express');
const router  = express.Router();
const { pool, SCALE_MAX } = require('../db');
const { ok, fail } = require('../utils/response');
const { verifyToken, requireRole } = require('../middleware/auth');

function currentYear() { return new Date().getFullYear(); }

function validScore(v) {
  const n = parseInt(v);
  return Number.isInteger(n) && n >= 1 && n <= SCALE_MAX;
}

// ════════════════════════════════════════════
//  Evaluatee — ประเมินตนเอง
// ════════════════════════════════════════════

router.get('/me', verifyToken, requireRole('evaluatee'), async (req, res) => {
  try {
    const year = parseInt(req.query.year) || currentYear();
    const [rows] = await pool.query(`
      SELECT c.id AS criterion_id, c.name AS criterion_name, c.description, c.weight,
             e.self_score, e.evidence_url, e.evaluator_score
      FROM   criteria c
      LEFT JOIN evaluations e
             ON e.criterion_id = c.id AND e.evaluatee_id = ? AND e.eval_year = ?
      ORDER BY c.id
    `, [req.user.id, year]);
    return ok(res, rows);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/me', verifyToken, requireRole('evaluatee'), async (req, res) => {
  try {
    const { criterion_id, self_score, evidence_url, eval_year } = req.body;
    if (!criterion_id || self_score === undefined)
      return fail(res, 'ข้อมูลไม่ครบ (criterion_id, self_score)', 400);
    if (!validScore(self_score))
      return fail(res, `คะแนนต้องเป็นจำนวนเต็ม 1-${SCALE_MAX}`, 400);

    const [[crit]] = await pool.query('SELECT id FROM criteria WHERE id=?', [criterion_id]);
    if (!crit) return fail(res, 'ไม่พบหัวข้อการประเมิน', 404);

    const year = parseInt(eval_year) || currentYear();
    await pool.query(`
      INSERT INTO evaluations (evaluatee_id, criterion_id, eval_year, self_score, evidence_url)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE self_score = VALUES(self_score), evidence_url = VALUES(evidence_url)
    `, [req.user.id, criterion_id, year, parseInt(self_score), evidence_url?.trim() || null]);

    return ok(res, null, 'บันทึกคะแนนประเมินตนเองสำเร็จ', 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// ════════════════════════════════════════════
//  Evaluator / Admin — ให้คะแนน + สรุปภาพรวม
// ════════════════════════════════════════════

router.get('/evaluatees', verifyToken, requireRole('evaluator', 'admin'), async (req, res) => {
  try {
    const year = parseInt(req.query.year) || currentYear();
    const [rows] = await pool.query(`
      SELECT u.id, u.username, u.full_name, u.department, u.position,
             COUNT(DISTINCT CASE WHEN e.self_score      IS NOT NULL THEN e.criterion_id END) AS self_filled,
             COUNT(DISTINCT CASE WHEN e.evaluator_score IS NOT NULL THEN e.criterion_id END) AS evaluator_filled,
             (SELECT COUNT(*) FROM criteria) AS criteria_total,
             s.submitted_at
      FROM users u
      LEFT JOIN evaluations e ON e.evaluatee_id = u.id AND e.eval_year = ?
      LEFT JOIN evaluation_summaries s ON s.evaluatee_id = u.id AND s.eval_year = ?
      WHERE u.role = 'evaluatee'
      GROUP BY u.id
      ORDER BY u.id
    `, [year, year]);
    return ok(res, rows);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/:evaluateeId', verifyToken, requireRole('evaluator', 'admin'), async (req, res) => {
  try {
    const year = parseInt(req.query.year) || currentYear();
    const { evaluateeId } = req.params;

    const [[evaluatee]] = await pool.query(
      'SELECT id, username, full_name, department, position FROM users WHERE id=? AND role="evaluatee"',
      [evaluateeId]
    );
    if (!evaluatee) return fail(res, 'ไม่พบผู้รับการประเมิน', 404);

    const [rows] = await pool.query(`
      SELECT c.id AS criterion_id, c.name AS criterion_name, c.description, c.weight,
             e.self_score, e.evidence_url, e.evaluator_score
      FROM   criteria c
      LEFT JOIN evaluations e
             ON e.criterion_id = c.id AND e.evaluatee_id = ? AND e.eval_year = ?
      ORDER BY c.id
    `, [evaluateeId, year]);

    const [[summary]] = await pool.query(
      'SELECT overall_feedback, submitted_at FROM evaluation_summaries WHERE evaluatee_id=? AND eval_year=?',
      [evaluateeId, year]
    );

    return ok(res, { evaluatee, criteria: rows, summary: summary || null });
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/:evaluateeId', verifyToken, requireRole('evaluator', 'admin'), async (req, res) => {
  try {
    const { criterion_id, evaluator_score, eval_year } = req.body;
    if (!criterion_id || evaluator_score === undefined)
      return fail(res, 'ข้อมูลไม่ครบ (criterion_id, evaluator_score)', 400);
    if (!validScore(evaluator_score))
      return fail(res, `คะแนนต้องเป็นจำนวนเต็ม 1-${SCALE_MAX}`, 400);

    const { evaluateeId } = req.params;
    const [[evaluatee]] = await pool.query('SELECT id FROM users WHERE id=? AND role="evaluatee"', [evaluateeId]);
    if (!evaluatee) return fail(res, 'ไม่พบผู้รับการประเมิน', 404);

    const [[crit]] = await pool.query('SELECT id FROM criteria WHERE id=?', [criterion_id]);
    if (!crit) return fail(res, 'ไม่พบหัวข้อการประเมิน', 404);

    const year = parseInt(eval_year) || currentYear();
    await pool.query(`
      INSERT INTO evaluations (evaluatee_id, criterion_id, eval_year, evaluator_score)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE evaluator_score = VALUES(evaluator_score)
    `, [evaluateeId, criterion_id, year, parseInt(evaluator_score)]);

    return ok(res, null, 'บันทึกคะแนนสำเร็จ', 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/:evaluateeId/submit', verifyToken, requireRole('evaluator', 'admin'), async (req, res) => {
  try {
    const { evaluateeId } = req.params;
    const { overall_feedback, eval_year } = req.body;

    const [[evaluatee]] = await pool.query('SELECT id FROM users WHERE id=? AND role="evaluatee"', [evaluateeId]);
    if (!evaluatee) return fail(res, 'ไม่พบผู้รับการประเมิน', 404);

    const year = parseInt(eval_year) || currentYear();

    // ต้องให้คะแนนกรรมการครบทุกหัวข้อก่อน จึงจะยืนยันส่งผลได้
    const [[{ criteria_total }]] = await pool.query('SELECT COUNT(*) AS criteria_total FROM criteria');
    const [[{ evaluator_filled }]] = await pool.query(
      'SELECT COUNT(*) AS evaluator_filled FROM evaluations WHERE evaluatee_id=? AND eval_year=? AND evaluator_score IS NOT NULL',
      [evaluateeId, year]
    );
    if (criteria_total === 0 || evaluator_filled < criteria_total)
      return fail(res, `กรุณาให้คะแนนกรรมการให้ครบทุกหัวข้อก่อนยืนยันส่งผล (${evaluator_filled}/${criteria_total})`, 400);

    await pool.query(`
      INSERT INTO evaluation_summaries (evaluatee_id, evaluator_id, eval_year, overall_feedback)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE overall_feedback = VALUES(overall_feedback), evaluator_id = VALUES(evaluator_id), submitted_at = CURRENT_TIMESTAMP
    `, [evaluateeId, req.user.id, year, overall_feedback?.trim() || '']);

    return ok(res, null, 'ยืนยันและส่งผลการประเมินสำเร็จ', 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

module.exports = router;
