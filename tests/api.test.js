/**
 * tests/api.test.js
 * Integration Test — supertest (JWT-based auth)
 *
 * ต้องมี MySQL (XAMPP) รันอยู่ + import schema.sql แล้ว ก่อนรัน test ชุดนี้
 *
 * TPQI 10302: Test Plan + Go live / No go live
 *
 * Test Plan:
 * ┌─────┬────────────────────────────────────────────┬──────────┬──────────────┐
 * │  #  │ Test Case                                  │ Method   │ Expected     │
 * ├─────┼────────────────────────────────────────────┼──────────┼──────────────┤
 * │  1  │ GET /api/auth/me (ไม่มี token)              │ GET      │ 401          │
 * │  2  │ POST /api/auth/login รหัสผิด                │ POST     │ 401          │
 * │  3  │ POST /api/auth/login ถูกต้อง (admin)         │ POST     │ 200 + token  │
 * │  4  │ GET /api/auth/me (มี token)                 │ GET      │ 200 role     │
 * │  5  │ GET /api/criteria                           │ GET      │ 200 array    │
 * │  6  │ POST /api/criteria (admin)                  │ POST     │ 201 + id     │
 * │  7  │ POST /api/users สร้าง evaluatee ใหม่         │ POST     │ 201 + id     │
 * │  8  │ POST /api/users username ซ้ำ                │ POST     │ 409          │
 * │  9  │ PUT /api/evaluations/me (evaluatee)          │ PUT      │ 201          │
 * │ 10  │ PUT /api/evaluations/:id (evaluator)         │ PUT      │ 201          │
 * │ 11  │ POST submit ก่อนให้คะแนนครบทุกหัวข้อ          │ POST     │ 400          │
 * │ 12  │ PUT ให้คะแนนกรรมการครบทุกหัวข้อที่เหลือ       │ PUT      │ 201          │
 * │ 13  │ POST /api/evaluations/:id/submit (ครบแล้ว)   │ POST     │ 201          │
 * │ 14  │ GET /api/report (admin) → มี field result    │ GET      │ 200          │
 * └─────┴────────────────────────────────────────────┴──────────┴──────────────┘
 *
 * Go live / No go live:
 *   ผ่านทั้งหมด → ✅ Go live ได้
 *   ไม่ผ่าน      → ❌ No go live — ต้องแก้ไขก่อน
 */

const request = require('supertest');
const app     = require('../index');

let adminToken, evaluatorToken, evaluateeToken;
let createdCriterionId, createdEvaluateeId;

async function loginAs(username, password) {
  const res = await request(app).post('/api/auth/login').send({ username, password });
  return res.body.data.token;
}

// ─────────────────────────────────────
//  Auth
// ─────────────────────────────────────
describe('Auth', () => {
  test('TC1: GET /api/auth/me ไม่มี token → 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.status).toBe('error');
  });

  test('TC2: POST /api/auth/login รหัสผิด → 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('TC3: POST /api/auth/login ถูกต้อง → 200 + token', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'admin1234' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('token');
    adminToken = res.body.data.token;
  });

  test('TC4: GET /api/auth/me มี token → 200 + role admin', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('admin');
  });
});

// ─────────────────────────────────────
//  Criteria (admin)
// ─────────────────────────────────────
describe('Criteria', () => {
  test('TC5: GET /api/criteria → 200 array (>= 5 รายการ)', async () => {
    const res = await request(app).get('/api/criteria').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
  });

  test('TC6: POST /api/criteria (admin) → 201 + id', async () => {
    const res = await request(app).post('/api/criteria')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ทดสอบ Unit Test', description: 'สร้างจาก Test', weight: 10 });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('id');
    createdCriterionId = res.body.data.id;
  });
});

// ─────────────────────────────────────
//  Users (admin สร้าง evaluatee/evaluator)
// ─────────────────────────────────────
describe('Users', () => {
  test('TC7: POST /api/users สร้าง evaluatee ใหม่ → 201', async () => {
    const res = await request(app).post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ username: 'test_emp', password: 'test1234', full_name: 'ทดสอบ ยูนิตเทส', role: 'evaluatee', department: 'ฝ่ายทดสอบ', position: 'นักทดสอบระบบ' });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('id');
    createdEvaluateeId = res.body.data.id;
  });

  test('TC8: POST /api/users username ซ้ำ → 409', async () => {
    const res = await request(app).post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ username: 'test_emp', password: 'test1234', full_name: 'ซ้ำ', role: 'evaluatee' });
    expect(res.status).toBe(409);
  });
});

// ─────────────────────────────────────
//  Evaluations — self (evaluatee) + evaluator
// ─────────────────────────────────────
describe('Evaluations', () => {
  test('TC9: PUT /api/evaluations/me (evaluatee ให้คะแนนตนเอง) → 201', async () => {
    evaluateeToken = await loginAs('test_emp', 'test1234');
    const res = await request(app).put('/api/evaluations/me')
      .set('Authorization', `Bearer ${evaluateeToken}`)
      .send({ criterion_id: createdCriterionId, self_score: 3, evidence_url: 'https://drive.google.com/test' });
    expect(res.status).toBe(201);
  });

  test('TC10: PUT /api/evaluations/:id (evaluator ให้คะแนนหัวข้อเดียว) → 201', async () => {
    evaluatorToken = await loginAs('eval01', 'eval1234');
    const res = await request(app).put(`/api/evaluations/${createdEvaluateeId}`)
      .set('Authorization', `Bearer ${evaluatorToken}`)
      .send({ criterion_id: createdCriterionId, evaluator_score: 4 });
    expect(res.status).toBe(201);
  });

  test('TC11: POST submit ก่อนให้คะแนนครบทุกหัวข้อ → 400', async () => {
    const res = await request(app).post(`/api/evaluations/${createdEvaluateeId}/submit`)
      .set('Authorization', `Bearer ${evaluatorToken}`)
      .send({ overall_feedback: 'ยังให้คะแนนไม่ครบ' });
    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  test('TC12: PUT ให้คะแนนกรรมการครบทุกหัวข้อที่เหลือ → 201', async () => {
    const allCriteria = (await request(app).get('/api/criteria').set('Authorization', `Bearer ${adminToken}`)).body.data;
    for (const c of allCriteria) {
      if (c.id === createdCriterionId) continue; // ให้คะแนนไปแล้วใน TC10
      const res = await request(app).put(`/api/evaluations/${createdEvaluateeId}`)
        .set('Authorization', `Bearer ${evaluatorToken}`)
        .send({ criterion_id: c.id, evaluator_score: 3 });
      expect(res.status).toBe(201);
    }
  });

  test('TC13: POST /api/evaluations/:id/submit (ให้คะแนนครบแล้ว) → 201', async () => {
    const res = await request(app).post(`/api/evaluations/${createdEvaluateeId}/submit`)
      .set('Authorization', `Bearer ${evaluatorToken}`)
      .send({ overall_feedback: 'ทำงานดี มีความรับผิดชอบ' });
    expect(res.status).toBe(201);
  });
});

// ─────────────────────────────────────
//  Report
// ─────────────────────────────────────
describe('Report', () => {
  test('TC14: GET /api/report → 200 + มีฟิลด์ result/percentage/submitted', async () => {
    const res = await request(app).get('/api/report').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const emp = res.body.data.find(r => r.username === 'test_emp');
    expect(emp).toBeDefined();
    expect(emp).toHaveProperty('result');
    expect(emp).toHaveProperty('percentage');
    expect(emp.submitted).toBe(true);
  });
});

// ─────────────────────────────────────
//  Cleanup
// ─────────────────────────────────────
describe('Cleanup', () => {
  test('ลบผู้ใช้งานทดสอบ', async () => {
    const res = await request(app).delete(`/api/users/${createdEvaluateeId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  test('ลบหัวข้อทดสอบ', async () => {
    const res = await request(app).delete(`/api/criteria/${createdCriterionId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});
