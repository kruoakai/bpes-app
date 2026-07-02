# Test Case — Basic Performance Evaluation System

รวมทั้งหมด **26 test cases** | เครื่องมือ: Jest + Supertest
รันด้วยคำสั่ง `npm test` → ผลที่ควรได้ `Tests: 26 passed, 26 total`

---

## 1. `tests/evaluate.test.js` — Unit Test (12 เคส, ไม่ต้องต่อ DB)

ทดสอบฟังก์ชันคำนวณผลใน `db.js` ด้วย Boundary Value Analysis (BVA) + Equivalence Partitioning (EP)

| TC | ทดสอบอะไร | Input ตัวอย่าง | ผลที่คาดหวัง |
|---|---|---|---|
| 1 | `calculateResult` pct ≥ 90 | 90, 95, 100 | ดีเยี่ยม |
| 2 | 75 ≤ pct < 90 | 75, 80, 89 | ดี |
| 3 | 60 ≤ pct < 75 | 60, 65, 74 | ผ่าน |
| 4 | pct < 60 | 59, 30, 0 | ไม่ผ่าน |
| 5 | ค่าขอบ 89 vs 90 | boundary | ดี / ดีเยี่ยม |
| 6 | ค่าขอบ 74 vs 75 | boundary | ผ่าน / ดี |
| 7 | ค่าขอบ 59 vs 60 | boundary | ไม่ผ่าน / ผ่าน |
| 8 | `isPassed` ผลที่ถือว่าผ่าน | ดีเยี่ยม/ดี/ผ่าน | true |
| 9 | `isPassed` ไม่ผ่าน | ไม่ผ่าน | false |
| 10 | `calculateWeightedPercentage` ให้คะแนนเต็มทุกหัวข้อ (4/4) | 3 หัวข้อ score=4 | 100% |
| 11 | ยังไม่มีคะแนนกรรมการเลย | ทุกหัวข้อ score=null | null |
| 12 | ให้คะแนนบางหัวข้อ (คำนวณตามน้ำหนักที่ให้แล้วเทียบน้ำหนักรวม) | หัวข้อเดียว 2/4 น้ำหนัก 50 จาก 100 | 25% |

## 2. `tests/api.test.js` — Integration Test (14 เคส, ต้องมี MySQL พร้อม)

ทดสอบ API จริงผ่าน HTTP ด้วย Supertest ครอบ flow ตั้งแต่ login จนถึงส่งผลประเมิน

| TC | ทดสอบอะไร | Method + Path | ผลที่คาดหวัง |
|---|---|---|---|
| 1 | เรียก `/auth/me` โดยไม่มี token | GET | 401 |
| 2 | Login รหัสผ่านผิด | POST `/auth/login` | 401 |
| 3 | Login ถูกต้อง (admin) | POST `/auth/login` | 200 + token |
| 4 | `/auth/me` หลังมี token | GET | 200 + role=admin |
| 5 | ดูรายการเกณฑ์ประเมิน | GET `/criteria` | 200, ≥5 รายการ |
| 6 | admin เพิ่มเกณฑ์ใหม่ | POST `/criteria` | 201 + id |
| 7 | admin สร้างบัญชี evaluatee ใหม่ | POST `/users` | 201 + id |
| 8 | สร้าง username ซ้ำ | POST `/users` | 409 |
| 9 | evaluatee บันทึกคะแนนตนเอง+หลักฐาน | PUT `/evaluations/me` | 201 |
| 10 | evaluator ให้คะแนนรายหัวข้อ | PUT `/evaluations/:id` | 201 |
| 11 | evaluator ยืนยันส่งผล+สรุปภาพรวม | POST `/evaluations/:id/submit` | 201 |
| 12 | ดูรายงานผลรวม มี field ครบ | GET `/report` | 200 + result/percentage/submitted |
| — | Cleanup: ลบผู้ใช้ทดสอบ | DELETE `/users/:id` | 200 |
| — | Cleanup: ลบเกณฑ์ทดสอบ | DELETE `/criteria/:id` | 200 |
