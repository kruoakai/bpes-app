/**
 * utils/response.js — Response envelope กลาง
 * ตามโจทย์: { status, message, data }
 */

function ok(res, data = null, message = 'สำเร็จ', code = 200) {
  return res.status(code).json({ status: 'success', message, data });
}

function fail(res, message = 'เกิดข้อผิดพลาด', code = 400) {
  return res.status(code).json({ status: 'error', message, data: null });
}

module.exports = { ok, fail };
