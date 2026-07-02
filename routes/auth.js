/**
 * routes/auth.js — เข้าสู่ระบบด้วย JWT
 * POST /api/auth/login
 * GET  /api/auth/me
 */
const express  = require('express');
const router   = express.Router();
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcryptjs');
const { pool } = require('../db');
const { ok, fail } = require('../utils/response');
const { verifyToken, JWT_SECRET } = require('../middleware/auth');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return fail(res, 'กรุณากรอก username และ password', 400);

    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0)
      return fail(res, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return fail(res, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);

    const payload = { id: user.id, username: user.username, full_name: user.full_name, role: user.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });

    return ok(res, { token, user: payload }, 'เข้าสู่ระบบสำเร็จ');
  } catch (err) {
    return fail(res, err.message, 500);
  }
});

router.get('/me', verifyToken, (req, res) => {
  return ok(res, req.user);
});

module.exports = router;
