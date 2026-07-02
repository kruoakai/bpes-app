/**
 * middleware/auth.js — ตรวจสอบ JWT Token + สิทธิ์ตาม role
 * (จำลองแทนโค้ด Middleware ที่กรรมการสอบเตรียมให้ในสถานการณ์จริง)
 */
const jwt = require('jsonwebtoken');
const { fail } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token)
    return fail(res, 'กรุณาเข้าสู่ระบบก่อน (ไม่พบ Token)', 401);

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return fail(res, 'Token ไม่ถูกต้องหรือหมดอายุ', 401);
  }
}

/**
 * @param {...string} roles  role ที่อนุญาต เช่น requireRole('admin')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return fail(res, 'กรุณาเข้าสู่ระบบก่อน', 401);
    if (!roles.includes(req.user.role))
      return fail(res, 'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้', 403);
    next();
  };
}

module.exports = { verifyToken, requireRole, JWT_SECRET };
