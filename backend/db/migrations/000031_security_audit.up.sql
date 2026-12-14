ALTER TABLE session ADD COLUMN audit_trace CHAR(36) NULL;

-- 採番と判定を別々に直列化する。採番は業務トランザクションの末尾だけで行う。
CREATE TABLE security_cursor (
 name VARCHAR(16) PRIMARY KEY,
 position_id BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
INSERT INTO security_cursor(name) VALUES ('write'),('evaluate');

CREATE TABLE security_events (
 seq BIGINT PRIMARY KEY,
 event_id CHAR(36) NOT NULL UNIQUE,
 operation_id CHAR(36) NOT NULL,
 recorded DATETIME(6) NOT NULL,
 action VARCHAR(128) NOT NULL,
 result VARCHAR(32) NOT NULL,
 phase VARCHAR(16) NOT NULL,
 account CHAR(36) NOT NULL,
 role_name VARCHAR(16) NOT NULL,
 trace CHAR(36) NOT NULL,
 target CHAR(36) NOT NULL,
 amount INT NOT NULL,
 subject CHAR(64) NOT NULL,
 previous_subject CHAR(64) NOT NULL,
 notify BOOLEAN NOT NULL,
 UNIQUE KEY operation_phase(operation_id,phase),
 KEY recent(recorded),
 KEY criteria(result,recorded),
 KEY per_account(account,recorded),
 KEY by_trace(trace)
) ENGINE=InnoDB;

CREATE TABLE security_suppression (
 scope_key VARCHAR(100) PRIMARY KEY,
 last_sent DATETIME(6) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE security_alerts (
 id CHAR(36) PRIMARY KEY,
 seq BIGINT NOT NULL,
 operation_id CHAR(36) NOT NULL,
 KEY related_operation(operation_id),
 kind VARCHAR(32) NOT NULL,
 amount INT NOT NULL,
 details VARCHAR(256) NOT NULL,
 state VARCHAR(16) NOT NULL DEFAULT 'waiting',
 attempts INT NOT NULL DEFAULT 0,
 due DATETIME(6) NOT NULL,
 lease CHAR(36) NOT NULL DEFAULT '',
 reason VARCHAR(32) NOT NULL DEFAULT '',
 UNIQUE KEY one_alert(seq,kind),
 KEY ready(state,due),
 FOREIGN KEY(seq) REFERENCES security_events(seq)
) ENGINE=InnoDB;
