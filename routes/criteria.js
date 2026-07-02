/**
 * routes/criteria.js — จัดการหัวข้อ/ตัวชี้วัดการประเมิน
 * GET    /api/criteria            (ทุก role ที่ login แล้ว)
 * POST   /api/criteria            (admin)
 * PUT    /api/criteria/:id        (admin)
 * DELETE /api/criteria/:id        (admin)
 */
const express = require('express');
const router  = express.Router();
const { pool } = require('../db');
const { ok, fail } = require('../utils/response');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM criteria ORDER BY id');
    return ok(res, rows);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

// หมายเหตุ: weight ตายตัว = 1 ทุกหัวข้อเสมอ ไม่รับค่าจาก client (ทุกหัวข้อมีน้ำหนักเท่ากัน)
const FIXED_WEIGHT = 1;

router.post('/', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name)
      return fail(res, 'กรุณากรอกชื่อหัวข้อ', 400);

    const [r] = await pool.query(
      'INSERT INTO criteria (name, description, weight) VALUES (?,?,?)',
      [name.trim(), description?.trim() || '', FIXED_WEIGHT]
    );
    return ok(res, { id: r.insertId, name, description, weight: FIXED_WEIGHT }, 'เพิ่มหัวข้อสำเร็จ', 201);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.put('/:id', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name)
      return fail(res, 'กรุณากรอกชื่อหัวข้อ', 400);

    const [r] = await pool.query(
      'UPDATE criteria SET name=?, description=? WHERE id=?',
      [name.trim(), description?.trim() || '', req.params.id]
    );
    if (r.affectedRows === 0) return fail(res, 'ไม่พบหัวข้อ', 404);
    return ok(res, null, 'แก้ไขสำเร็จ');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/:id', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM criteria WHERE id=?', [req.params.id]);
    if (r.affectedRows === 0) return fail(res, 'ไม่พบหัวข้อ', 404);
    return ok(res, null, 'ลบหัวข้อสำเร็จ');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

module.exports = router;
