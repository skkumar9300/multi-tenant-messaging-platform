CREATE DATABASE IF NOT EXISTS messaging_platform
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE messaging_platform;

CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR(100) PRIMARY KEY,
  tenant_id VARCHAR(100) NOT NULL,
  conversation_id VARCHAR(100) NOT NULL,
  recipient VARCHAR(30) NOT NULL,
  text VARCHAR(5000) NOT NULL,
  status ENUM('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  created_at DATETIME(6) NOT NULL,
  sent_at DATETIME(6) NULL,
  delivered_at DATETIME(6) NULL,
  read_at DATETIME(6) NULL,
  failed_at DATETIME(6) NULL,
  INDEX idx_messages_tenant_conversation_created (tenant_id, conversation_id, created_at, id),
  INDEX idx_messages_tenant_id (tenant_id, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS provider_events (
  id VARCHAR(100) PRIMARY KEY,
  event_id VARCHAR(150) NOT NULL,
  message_id VARCHAR(100) NOT NULL,
  status ENUM('SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL,
  occurred_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  UNIQUE KEY uq_provider_events_event_id (event_id),
  INDEX idx_provider_events_message (message_id),
  CONSTRAINT fk_provider_events_message
    FOREIGN KEY (message_id) REFERENCES messages(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
