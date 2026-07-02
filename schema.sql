-- ================================================================
-- schema.sql — ระบบประเมินผลการปฏิบัติงานเบื้องต้น (Basic Performance Evaluation System)
-- TPQI: สมรรถนะที่ 4 (10301 วิเคราะห์ความต้องการ+พัฒนาระบบ) + สมรรถนะที่ 5 (10302 Unit Test)
--
-- วิธีนำเข้า:
--   1. เปิด phpMyAdmin → http://localhost/phpmyadmin
--   2. คลิก "Import" → เลือก schema.sql → กด "Go"
-- ================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS bpes_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bpes_db;

-- ── 1. ตาราง users (ผู้ใช้งานระบบ — รวม 3 สิทธิ์) ───────────────
CREATE TABLE IF NOT EXISTS users (
  id         INT          AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50)  UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  full_name  VARCHAR(100) NOT NULL,
  role       ENUM('admin','evaluatee','evaluator') NOT NULL COMMENT 'admin=ฝ่ายบุคลากร, evaluatee=ผู้รับการประเมิน, evaluator=กรรมการ',
  department VARCHAR(100) COMMENT 'แผนก/ฝ่าย (ใช้กับ evaluatee)',
  position   VARCHAR(100) COMMENT 'ตำแหน่ง (ใช้กับ evaluatee)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── 2. ตาราง criteria (หัวข้อ/ตัวชี้วัดการประเมิน) ──────────────
CREATE TABLE IF NOT EXISTS criteria (
  id          INT          AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(200) NOT NULL COMMENT 'ชื่อหัวข้อ/ตัวชี้วัด',
  description TEXT                  COMMENT 'รายละเอียด',
  weight      INT          NOT NULL DEFAULT 1 COMMENT 'น้ำหนักคะแนน (ตายตัว = 1 ทุกหัวข้อ ไม่ให้แก้ไข)',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── 3. ตาราง evaluations (คะแนนต่อตัวชี้วัด — แยก self / evaluator) ─
CREATE TABLE IF NOT EXISTS evaluations (
  id              INT       AUTO_INCREMENT PRIMARY KEY,
  evaluatee_id    INT       NOT NULL,
  criterion_id    INT       NOT NULL,
  eval_year       INT       NOT NULL DEFAULT (YEAR(CURDATE())),
  self_score      TINYINT   NULL COMMENT 'ประเมินตนเอง สเกล 1-4',
  evidence_url    VARCHAR(500) NULL COMMENT 'ลิงก์หลักฐานประกอบ (เช่น Google Drive)',
  evaluator_score TINYINT   NULL COMMENT 'กรรมการให้คะแนน สเกล 1-4',
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_eval (evaluatee_id, criterion_id, eval_year),
  CONSTRAINT chk_self_score      CHECK (self_score      IS NULL OR self_score      BETWEEN 1 AND 4),
  CONSTRAINT chk_evaluator_score CHECK (evaluator_score IS NULL OR evaluator_score BETWEEN 1 AND 4),
  FOREIGN KEY (evaluatee_id) REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (criterion_id) REFERENCES criteria(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── 4. ตาราง evaluation_summaries (การส่งผลของกรรมการ + ข้อเสนอแนะภาพรวม) ─
CREATE TABLE IF NOT EXISTS evaluation_summaries (
  id                INT       AUTO_INCREMENT PRIMARY KEY,
  evaluatee_id      INT       NOT NULL,
  evaluator_id      INT       NOT NULL,
  eval_year         INT       NOT NULL DEFAULT (YEAR(CURDATE())),
  overall_feedback  TEXT      COMMENT 'ข้อเสนอแนะสรุปภาพรวมจากกรรมการ',
  submitted_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_summary (evaluatee_id, eval_year),
  FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Seed Data ─────────────────────────────────────────────────

-- ผู้ใช้งาน (รหัสผ่านทั้งหมด hash ด้วย bcrypt)
--   admin     / admin1234   → role: admin
--   eval01    / eval1234    → role: evaluator (กรรมการ)
--   emp001    / emp1234     → role: evaluatee (ผู้รับการประเมิน)
--   emp002    / emp1234     → role: evaluatee (ผู้รับการประเมิน)
INSERT IGNORE INTO users (username, password, full_name, role, department, position) VALUES
('admin',  '$2a$10$Arj92hZKiIiLqdz6/sT0E.uXtIdY6cEDhQUlMIVZ3WeqP.qcLcjLy', 'ผู้ดูแลระบบ',      'admin',     NULL,                     NULL),
('eval01', '$2a$10$Arj92hZKiIiLqdz6/sT0E.4SSmmcUAbz03KhZ8LiRITmRYLfUWHGG', 'กรรมการประเมิน หนึ่ง', 'evaluator', NULL,                     NULL),
('emp001', '$2a$10$Arj92hZKiIiLqdz6/sT0E.8SQ8SpHZkiRulM6IY2Dh05mnfOXSw5K', 'สมชาย ใจดี',       'evaluatee', 'ฝ่ายเทคโนโลยีสารสนเทศ', 'นักพัฒนาระบบ'),
('emp002', '$2a$10$Arj92hZKiIiLqdz6/sT0E.8SQ8SpHZkiRulM6IY2Dh05mnfOXSw5K', 'สมหญิง รักงาน',    'evaluatee', 'ฝ่ายเทคโนโลยีสารสนเทศ', 'นักวิเคราะห์ระบบ');

-- เกณฑ์การประเมิน 5 ด้าน (ทุกหัวข้อน้ำหนักเท่ากัน = 1 ตายตัว)
INSERT IGNORE INTO criteria (id, name, description, weight) VALUES
(1, 'ความรู้และทักษะในงาน',     'ความสามารถปฏิบัติงานตามหน้าที่ที่ได้รับมอบหมาย',        1),
(2, 'การปฏิบัติงานตามขั้นตอน', 'ปฏิบัติงานถูกต้องตามขั้นตอนและมาตรฐานที่กำหนด',           1),
(3, 'ความรับผิดชอบ',            'ส่งงานทันเวลา มีความรับผิดชอบต่อหน้าที่',                 1),
(4, 'การทำงานร่วมกับผู้อื่น',   'ทำงานร่วมกับทีม มีมนุษยสัมพันธ์ที่ดี',                    1),
(5, 'ความประพฤติและวินัย',      'มาทำงานตรงเวลา แต่งกายถูกต้อง ปฏิบัติตามระเบียบ',          1);
