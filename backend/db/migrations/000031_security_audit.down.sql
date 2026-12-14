-- 履歴の保全と承認を確認した場合のみ実行する。
DROP TABLE security_alerts;
DROP TABLE security_suppression;
DROP TABLE security_events;
DROP TABLE security_cursor;
ALTER TABLE session DROP COLUMN audit_trace;
