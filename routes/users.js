/**
 * routes/users.js — จัดการบัญชี evaluatee/evaluator (admin เท่านั้น)
 * GET    /api/users?role=evaluatee|evaluator
 * POST   /api/users
 * PUT    /api/users/:id
 * DELETE /api/users/:id
 */
const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const { pool } = require('../db');
const { ok, fail } = require('../utils/response');
const { verifyToken, requireRole } = require('../middleware/auth');

const ALLOWED_ROLES = ['evaluatee', 'evaluator'];

router.use(verifyToken, requireRole('admin'));

router.get('/', async (req, res) => {
  try {
    const { role } = req.query;
    let sql = 'SELECT id, username, full_name, role, department, position, created_at FROM users WHERE role != "admin"';
    const params = [];
    if (role && ALLOWED_ROLES.includes(role)) {
      sql += ' AND role = ?';
      params.push(role);
    }
    sql += ' ORDER BY id';
    const [rows] = await pool.query(sql, params);
    return ok(res, rows);
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { username, password, full_name, role, department, position } = req.body;
    if (!username || !password || !full_name || !role)
      return fail(res, 'ข้อมูลไม่ครบ (username, password, full_name, role)', 400);
    if (!ALLOWED_ROLES.includes(role))
      return fail(res, 'role ต้องเป็น evaluatee หรือ evaluator', 400);

    const hash = await bcrypt.hash(password, 10);
    const [r] = await pool.query(
      'INSERT INTO users (username, password, full_name, role, department, position) VALUES (?,?,?,?,?,?)',
      [username.trim(), hash, full_name.trim(), role, department?.trim() || null, position?.trim() || null]
    );
    return ok(res, { id: r.insertId, username, full_name, role, department, position }, 'เพิ่มผู้ใช้งานสำเร็จ', 201);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return fail(res, 'username นี้มีอยู่แล้ว', 409);
    return fail(res, err.message, 500);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { full_name, department, position, password } = req.body;
    if (!full_name)
      return fail(res, 'กรุณากรอกชื่อ-นามสกุล', 400);

    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE users SET full_name=?, department=?, position=?, password=? WHERE id=? AND role != "admin"',
        [full_name.trim(), department?.trim() || null, position?.trim() || null, hash, req.params.id]
      );
    } else {
      await pool.query(
        'UPDATE users SET full_name=?, department=?, position=? WHERE id=? AND role != "admin"',
        [full_name.trim(), department?.trim() || null, position?.trim() || null, req.params.id]
      );
    }
    return ok(res, null, 'แก้ไขสำเร็จ');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM users WHERE id=? AND role != "admin"', [req.params.id]);
    if (r.affectedRows === 0) return fail(res, 'ไม่พบผู้ใช้งาน', 404);
    return ok(res, null, 'ลบสำเร็จ');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

module.exports = router;
