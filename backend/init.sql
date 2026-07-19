-- ==========================================
-- 日事清 — 数据库初始化脚本
-- 使用方式: mysql -u root -p < init.sql
-- ==========================================

CREATE DATABASE IF NOT EXISTS rishiqing
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rishiqing;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(50)   NOT NULL UNIQUE   COMMENT '用户名',
  hashed_password VARCHAR(200)  NOT NULL          COMMENT 'bcrypt 哈希密码',
  created_at      DATETIME      DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 任务表
CREATE TABLE IF NOT EXISTS tasks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL              COMMENT '所属用户',
  title       VARCHAR(200)  NOT NULL,
  description TEXT          NULL,
  quadrant    VARCHAR(10)   DEFAULT 'q3'          COMMENT 'q1重要紧急 q2重要不紧急 q3不重要紧急 q4不重要不紧急',
  status      VARCHAR(10)   DEFAULT 'todo'        COMMENT 'todo待办 doing进行中 done已完成',
  date        VARCHAR(10)   NOT NULL              COMMENT '日期 YYYY-MM-DD',
  sort_order  INT           DEFAULT 0,
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_date (date),
  INDEX idx_user_date (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 工作日志表
CREATE TABLE IF NOT EXISTS journals (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL              COMMENT '所属用户',
  date        VARCHAR(10)   NOT NULL              COMMENT '日期 YYYY-MM-DD',
  content     TEXT          NULL,
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_date (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 标签表
CREATE TABLE IF NOT EXISTS tags (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL              COMMENT '所属用户',
  name        VARCHAR(50)   NOT NULL              COMMENT '标签名',
  color       VARCHAR(20)   NOT NULL DEFAULT 'bg-blue-500' COMMENT '颜色CSS类',
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
