# API Specification — Basic Performance Evaluation System

Base URL: `http://localhost:3001/api`
Auth: `Authorization: Bearer <JWT>` (ยกเว้น `POST /auth/login`)
Response envelope (ทุก endpoint):
```json
{ "status": "success" | "error", "message": "string", "data": <any|null> }
```

## Auth

| Method | Path | Role | Body | Response data |
|---|---|---|---|---|
| POST | /auth/login | ทุกคน | `{ username, password }` | `{ token, user:{id,username,full_name,role} }` |
| GET  | /auth/me | ทุกคนที่ login แล้ว | – | `{ id, username, full_name, role, iat, exp }` |

## Users (admin เท่านั้น — จัดการบัญชี evaluatee/evaluator)

| Method | Path | Body | Response data |
|---|---|---|---|
| GET    | /users?role=evaluatee\|evaluator | – | `User[]` |
| POST   | /users | `{ username, password, full_name, role, department?, position? }` | `User` (201) |
| PUT    | /users/:id | `{ full_name, department?, position?, password? }` | – |
| DELETE | /users/:id | – | – |

## Criteria (หัวข้อ/ตัวชี้วัด)

| Method | Path | Role | Body | Response data |
|---|---|---|---|---|
| GET    | /criteria | ทุกคนที่ login แล้ว | – | `Criterion[]` |
| POST   | /criteria | admin | `{ name, description?, weight }` | `Criterion` (201) |
| PUT    | /criteria/:id | admin | `{ name, description?, weight }` | – |
| DELETE | /criteria/:id | admin | – | – |

## Evaluations

### Evaluatee (ประเมินตนเอง)

| Method | Path | Body | Response data |
|---|---|---|---|
| GET | /evaluations/me?year=Y | – | `[{ criterion_id, criterion_name, description, weight, self_score, evidence_url, evaluator_score }]` |
| PUT | /evaluations/me | `{ criterion_id, self_score (1-4), evidence_url, eval_year? }` | – (201) |

### Evaluator / Admin (ให้คะแนน + สรุปผล)

| Method | Path | Body | Response data |
|---|---|---|---|
| GET  | /evaluations/evaluatees?year=Y | – | `[{ id, full_name, department, position, self_filled, evaluator_filled, criteria_total, submitted_at }]` |
| GET  | /evaluations/:evaluateeId?year=Y | – | `{ evaluatee, criteria:[...], summary:{overall_feedback, submitted_at}\|null }` |
| PUT  | /evaluations/:evaluateeId | `{ criterion_id, evaluator_score (1-4), eval_year? }` | – (201) |
| POST | /evaluations/:evaluateeId/submit | `{ overall_feedback, eval_year? }` | – (201) |

## Report (admin, evaluator)

| Method | Path | Response data |
|---|---|---|
| GET | /report?year=Y | `[{ id, username, full_name, department, position, criteria_filled, criteria_total, percentage, result, passed, submitted, overall_feedback }]` |

`result` คำนวณจากร้อยละถ่วงน้ำหนัก (evaluator_score/4 × weight ของแต่ละหัวข้อ):
- `>= 90%` → ดีเยี่ยม
- `>= 75%` → ดี
- `>= 60%` → ผ่าน
- `< 60%`  → ไม่ผ่าน

## HTTP Status Codes

| Code | ความหมาย |
|---|---|
| 200 | สำเร็จ (GET/PUT/DELETE) |
| 201 | สร้าง/บันทึกสำเร็จ (POST) |
| 400 | ข้อมูลไม่ถูกต้อง/ไม่ครบ |
| 401 | ไม่ได้ login หรือ token หมดอายุ |
| 403 | ไม่มีสิทธิ์ (role ไม่ตรง) |
| 404 | ไม่พบข้อมูล |
| 409 | ข้อมูลซ้ำ (เช่น username) |
| 500 | ข้อผิดพลาดฝั่งเซิร์ฟเวอร์ |
