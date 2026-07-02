# ระบบประเมินผลการปฏิบัติงานเบื้องต้น (Basic Performance Evaluation System)

Template ฝึกปฏิบัติสำหรับ TPQI นักพัฒนาระบบ ระดับ 3
สมรรถนะที่ 4 (10301 พัฒนาโปรแกรมตามผังงาน) + สมรรถนะที่ 5 (10302 Unit Test)

รันด้วย **XAMPP (Apache + MySQL)** — ไม่ต้องใช้ Docker

---

## 1. เตรียมเครื่องมือ (ติดตั้งครั้งเดียว)

| โปรแกรม | เวอร์ชันที่แนะนำ | ใช้ตรวจสอบด้วย |
|---|---|---|
| Node.js | 18 ขึ้นไป (แนะนำ 20 LTS) | `node -v` |
| npm | มากับ Node.js อยู่แล้ว | `npm -v` |
| XAMPP | เวอร์ชันล่าสุด (มี MySQL/MariaDB) | เปิด XAMPP Control Panel |
| VS Code (ไม่บังคับ) | ล่าสุด | — |

## 2. โครงสร้างโปรเจค

```
bpes-app/
├── index.js              # จุดเริ่มต้น Express server
├── db.js                 # MySQL connection pool + calculateResult()
├── schema.sql             # โครงสร้างตาราง + seed data (import ผ่าน phpMyAdmin)
├── .env                   # ค่าตั้งค่า DB/PORT/JWT (แก้ตามเครื่องตัวเอง)
├── middleware/
│   └── auth.js             # ตรวจสอบ JWT Token + สิทธิ์ตาม role
├── utils/
│   └── response.js         # กำหนดรูปแบบ response { status, message, data }
├── routes/
│   ├── auth.js              # POST /login, GET /me
│   ├── users.js             # admin จัดการบัญชี evaluatee/evaluator
│   ├── criteria.js          # จัดการหัวข้อ/ตัวชี้วัดการประเมิน
│   ├── evaluations.js       # บันทึกคะแนน self/evaluator + ยืนยันส่งผล
│   └── report.js            # รายงานผลรวม
├── public/                 # Frontend (Vue 3 CDN + Bootstrap 5 — ไม่มี build step)
│   ├── index.html
│   ├── js/app.js
│   └── css/style.css
├── tests/
│   ├── evaluate.test.js     # Unit Test (ไม่ต้องต่อ DB)
│   └── api.test.js          # Integration Test (ต้องต่อ DB จริง)
└── API_SPEC.md             # เอกสาร API ทั้งหมด
```

## 3. ขั้นตอนติดตั้งและรัน

### 3.1 เปิด XAMPP
1. เปิด **XAMPP Control Panel** → กด **Start** ที่แถว `Apache` และ `MySQL`

### 3.2 สร้างฐานข้อมูล
1. เปิดเบราว์เซอร์ไปที่ `http://localhost/phpmyadmin`
2. คลิกแท็บ **Import** → เลือกไฟล์ `schema.sql` ในโฟลเดอร์นี้ → กด **Go**
3. จะได้ฐานข้อมูลชื่อ `bpes_db` พร้อมตาราง 4 ตัว และข้อมูลตัวอย่าง (ผู้ใช้ 4 คน + เกณฑ์ประเมิน 5 ข้อ)

### 3.3 ตั้งค่าไฟล์ .env
ไฟล์ `.env` มีมาให้แล้ว ค่ามาตรฐานใช้ได้ทันทีถ้า XAMPP ใช้ค่า default (`root` ไม่มีรหัสผ่าน, พอร์ต 3306):
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=bpes_db
PORT=3001
JWT_SECRET=bpes-tpqi-level3-2568
JWT_EXPIRES_IN=1h
```
> ถ้าเครื่องไหนตั้งรหัสผ่าน MySQL ไว้ ให้แก้ `DB_PASSWORD` ให้ตรงกัน

### 3.4 ติดตั้ง dependencies และรัน
```bash
cd bpes-app
npm install
npm start
```
เปิดเบราว์เซอร์ไปที่ **http://localhost:3001**

สำหรับพัฒนา/แก้โค้ดแล้วอยากให้ server รีสตาร์ทอัตโนมัติ ใช้ `npm run dev` แทน

## 4. บัญชีผู้ใช้เริ่มต้น (สำหรับทดสอบ 3 สิทธิ์)

| Username | Password | สิทธิ์ | ใช้ทำอะไร |
|---|---|---|---|
| `admin`  | `admin1234` | ฝ่ายบุคลากร (Admin) | จัดการหัวข้อ/เกณฑ์ประเมิน, เพิ่มผู้ใช้งาน, ดูรายงานผล |
| `eval01` | `eval1234`  | กรรมการ (Evaluator) | ให้คะแนนผู้รับการประเมิน, เขียนสรุปภาพรวม, ยืนยันส่งผล |
| `emp001` | `emp1234`   | ผู้รับการประเมิน (Evaluatee) | กรอกคะแนนตนเอง + แนบลิงก์หลักฐาน |
| `emp002` | `emp1234`   | ผู้รับการประเมิน (Evaluatee) | เหมือน emp001 |

## 5. การทดสอบ (Unit Test / Integration Test)

```bash
npm test
```
รันด้วย Jest + Supertest — มี 2 ไฟล์:
- `tests/evaluate.test.js` — ทดสอบฟังก์ชันคำนวณผล (`calculateResult`, `calculateWeightedPercentage`) ด้วย Boundary Value Analysis + Equivalence Partitioning — **ไม่ต้องเปิด XAMPP ก็รันได้**
- `tests/api.test.js` — ทดสอบ API ทั้งระบบผ่าน HTTP จริง — **ต้องเปิด XAMPP + import schema.sql ก่อน**

ผลลัพธ์ที่ควรได้: `Tests: 26 passed, 26 total`

## 6. เอกสารอ้างอิงเพิ่มเติม

- [`API_SPEC.md`](./API_SPEC.md) — รายละเอียด endpoint ทั้งหมด (method, body, response)
- [`schema.sql`](./schema.sql) — โครงสร้างฐานข้อมูลแบบเต็ม พร้อมคอมเมนต์อธิบายแต่ละคอลัมน์

## 7. ปัญหาที่พบบ่อย (Troubleshooting)

| อาการ | สาเหตุที่เป็นไปได้ | วิธีแก้ |
|---|---|---|
| `Error: connect ECONNREFUSED 127.0.0.1:3306` | MySQL ใน XAMPP ยังไม่ได้ start | เปิด XAMPP Control Panel → Start MySQL |
| Login ไม่ผ่านทุก account | ยังไม่ได้ import `schema.sql` หรือ import ไม่ครบ | Import ใหม่ผ่าน phpMyAdmin อีกครั้ง |
| ข้อความภาษาไทยเพี้ยนเป็นอักขระแปลกๆ | เบราว์เซอร์/บรรทัดคำสั่ง encoding ไม่ตรง | ตรวจว่า import schema.sql ผ่าน phpMyAdmin (มี `SET NAMES utf8mb4;` ในไฟล์แล้ว) |
| พอร์ต 3001 ถูกใช้งานอยู่ | มีโปรแกรมอื่นใช้พอร์ตนี้ | แก้ `PORT` ใน `.env` เป็นค่าอื่น เช่น `3002` |
| `npm install` ค้าง/error | เน็ตช้า หรือ npm cache เพี้ยน | ลอง `npm cache clean --force` แล้ว `npm install` ใหม่ |
