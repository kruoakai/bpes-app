/**
 * routes/report.js — รายงานผลการประเมินทั้งหมด (admin, evaluator)
 * GET /api/report?year=Y
 */
const express = require('express');
const router  = express.Router();
const { pool, calculateResult, isPassed, calculateWeightedPercentage } = require('../db');
const { ok, fail } = require('../utils/response');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, requireRole('admin', 'evaluator'), async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const [evaluatees] = await pool.query(`
      SELECT id, username, full_name, department, position FROM users WHERE role='evaluatee' ORDER BY id
    `);
    const [criteria] = await pool.query('SELECT id, weight FROM criteria');
    const [evalRows] = await pool.query(
      'SELECT evaluatee_id, criterion_id, evaluator_score FROM evaluations WHERE eval_year=?',
      [year]
    );
    const [summaries] = await pool.query(
      'SELECT evaluatee_id, overall_feedback, submitted_at FROM evaluation_summaries WHERE eval_year=?',
      [year]
    );

    const report = evaluatees.map(emp => {
      const rows = criteria.map(c => {
        const found = evalRows.find(e => e.evaluatee_id === emp.id && e.criterion_id === c.id);
        return { evaluator_score: found ? found.evaluator_score : null, weight: c.weight };
      });
      const filled  = rows.filter(r => r.evaluator_score !== null).length;
      const pct     = calculateWeightedPercentage(rows);
      const result  = pct !== null ? calculateResult(pct) : 'ยังไม่ประเมิน';
      const summary = summaries.find(s => s.evaluatee_id === emp.id);

      return {
        id:               emp.id,
        username:         emp.username,
        full_name:        emp.full_name,
        department:       emp.department,
        position:         emp.position,
        criteria_filled:  filled,
        criteria_total:   criteria.length,
        percentage:       pct,
        result,
        passed:           pct !== null ? isPassed(result) : null,
        submitted:        !!summary,
        overall_feedback: summary ? summary.overall_feedback : null,
      };
    });

    return ok(res, report);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

module.exports = router;
