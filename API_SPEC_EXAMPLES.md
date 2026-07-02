# ตัวอย่าง API Specification — 15 Endpoints (ไม่ซ้ำกัน)

ตัวอย่างคำตอบสำหรับโจทย์ข้อ 3.4 (API Specification) — ออกแบบ RESTful API พร้อมระบุ HTTP Method, Parameter, และรูปแบบ Response ให้ชัดเจน โดยดึงจากระบบจริงที่ออกแบบไว้ (Basic Performance Evaluation System)

รูปแบบ Response มาตรฐานทุก endpoint: `{ "status": "success" | "error", "message": "string", "data": any | null }`

---

## 1. POST /api/auth/login
- **Parameter (Body):** `{ "username": "string", "password": "string" }`
- **Response:**
```json
{ "status": "success", "message": "เข้าสู่ระบบสำเร็จ",
  "data": { "token": "eyJhbGci...", "user": { "id": 1, "username": "admin", "full_name": "ผู้ดูแลระบบ", "role": "admin" } } }
```

## 2. GET /api/criteria
- **Parameter:** ไม่มี (ต้องแนบ `Authorization: Bearer <token>`)
- **Response:**
```json
{ "status": "success", "message": "สำเร็จ",
  "data": [ { "id": 1, "name": "ความรู้และทักษะในงาน", "description": "...", "weight": 20 } ] }
```

## 3. POST /api/criteria
- **Parameter (Body):** `{ "name": "string", "description": "string", "weight": number }`
- **Response:**
```json
{ "status": "success", "message": "เพิ่มหัวข้อสำเร็จ",
  "data": { "id": 6, "name": "ความคิดสร้างสรรค์", "description": "...", "weight": 10 } }
```

## 4. PUT /api/criteria/:id
- **Parameter (Path):** `id` = รหัสหัวข้อ | **(Body):** `{ "name", "description", "weight" }`
- **Response:**
```json
{ "status": "success", "message": "แก้ไขสำเร็จ", "data": null }
```

## 5. DELETE /api/criteria/:id
- **Parameter (Path):** `id` = รหัสหัวข้อ
- **Response:**
```json
{ "status": "success", "message": "ลบหัวข้อสำเร็จ", "data": null }
```

## 6. GET /api/users?role=evaluatee
- **Parameter (Query, ไม่บังคับ):** `role` = `evaluatee` หรือ `evaluator`
- **Response:**
```json
{ "status": "success", "message": "สำเร็จ",
  "data": [ { "id": 3, "username": "emp001", "full_name": "สมชาย ใจดี", "role": "evaluatee",
              "department": "ฝ่ายเทคโนโลยีสารสนเทศ", "position": "นักพัฒนาระบบ" } ] }
```

## 7. POST /api/users
- **Parameter (Body):** `{ "username", "password", "full_name", "role", "department", "position" }`
- **Response:**
```json
{ "status": "success", "message": "เพิ่มผู้ใช้งานสำเร็จ",
  "data": { "id": 5, "username": "emp003", "full_name": "วิชัย มุ่งมั่น", "role": "evaluatee" } }
```

## 8. PUT /api/users/:id
- **Parameter (Path):** `id` = รหัสผู้ใช้ | **(Body):** `{ "full_name", "department", "position", "password"(ไม่บังคับ) }`
- **Response:**
```json
{ "status": "success", "message": "แก้ไขสำเร็จ", "data": null }
```

## 9. DELETE /api/users/:id
- **Parameter (Path):** `id` = รหัสผู้ใช้
- **Response:**
```json
{ "status": "success", "message": "ลบสำเร็จ", "data": null }
```

## 10. GET /api/evaluations/me?year=2568
- **Parameter (Query, ไม่บังคับ):** `year` (ค่าเริ่มต้น = ปีปัจจุบัน)
- **Response:**
```json
{ "status": "success", "message": "สำเร็จ",
  "data": [ { "criterion_id": 1, "criterion_name": "ความรู้และทักษะในงาน", "weight": 20,
              "self_score": 3, "evidence_url": "https://drive.google.com/...", "evaluator_score": null } ] }
```

## 11. PUT /api/evaluations/me
- **Parameter (Body):** `{ "criterion_id": number, "self_score": 1-4, "evidence_url": "string", "eval_year": number }`
- **Response:**
```json
{ "status": "success", "message": "บันทึกคะแนนประเมินตนเองสำเร็จ", "data": null }
```

## 12. GET /api/evaluations/evaluatees?year=2568
- **Parameter (Query, ไม่บังคับ):** `year`
- **Response:**
```json
{ "status": "success", "message": "สำเร็จ",
  "data": [ { "id": 3, "full_name": "สมชาย ใจดี", "self_filled": 5, "evaluator_filled": 2,
              "criteria_total": 5, "submitted_at": null } ] }
```

## 13. GET /api/evaluations/:evaluateeId?year=2568
- **Parameter (Path):** `evaluateeId` = รหัสผู้รับการประเมิน | **(Query, ไม่บังคับ):** `year`
- **Response:**
```json
{ "status": "success", "message": "สำเร็จ",
  "data": { "evaluatee": { "id": 3, "full_name": "สมชาย ใจดี" },
            "criteria": [ { "criterion_id": 1, "self_score": 3, "evidence_url": "...", "evaluator_score": 4 } ],
            "summary": null } }
```

## 14. PUT /api/evaluations/:evaluateeId
- **Parameter (Path):** `evaluateeId` | **(Body):** `{ "criterion_id": number, "evaluator_score": 1-4, "eval_year": number }`
- **Response:**
```json
{ "status": "success", "message": "บันทึกคะแนนสำเร็จ", "data": null }
```

## 15. POST /api/evaluations/:evaluateeId/submit
- **Parameter (Path):** `evaluateeId` | **(Body):** `{ "overall_feedback": "string", "eval_year": number }`
- **Response:**
```json
{ "status": "success", "message": "ยืนยันและส่งผลการประเมินสำเร็จ", "data": null }
```

---

**หมายเหตุ:** ระบบจริงมีทั้งหมด 17 endpoints (เพิ่มเติมจาก 15 ข้างต้นคือ `GET /api/auth/me` และ `GET /api/report` — ดูรายละเอียดครบใน [`API_SPEC.md`](./API_SPEC.md)) ทุก endpoint คืนค่า error รูปแบบเดียวกันเมื่อล้มเหลว เช่น:
```json
{ "status": "error", "message": "ไม่มีสิทธิ์เข้าถึงข้อมูลนี้", "data": null }
```
