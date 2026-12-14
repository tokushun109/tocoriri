package security

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type Delivery struct {
	audit.Alert
	Lease   string
	Attempt int
}

// Hold は配信停止中に再起動されたプロセスから実行する。期限内の処理権を奪わない。
func (s *Store) Hold(ctx context.Context) error {
	_, err := s.DB.ExecContext(ctx, `UPDATE security_alerts SET state='held',lease='',reason='paused'
 WHERE state='waiting' OR (state='sending' AND due<=UTC_TIMESTAMP(6))`)
	return err
}

func (s *Store) Claim(ctx context.Context) (d Delivery, ok bool, err error) {
	tx, err := s.DB.BeginTxx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return d, false, err
	}
	defer tx.Rollback()
	var seq int64
	err = tx.QueryRowContext(ctx, `SELECT id,seq,kind,amount,details,attempts FROM security_alerts
 WHERE state IN ('waiting','sending') AND due<=UTC_TIMESTAMP(6)
 ORDER BY due,id LIMIT 1 FOR UPDATE SKIP LOCKED`).Scan(&d.ID, &seq, &d.Kind, &d.Count, &d.Details, &d.Attempt)
	if errors.Is(err, sql.ErrNoRows) {
		return d, false, nil
	}
	if err != nil {
		return d, false, err
	}
	if d.Attempt >= 5 {
		_, err = tx.ExecContext(ctx, "UPDATE security_alerts SET state='review',reason='expired' WHERE id=?", d.ID)
		if err != nil {
			return d, false, err
		}
		return d, false, tx.Commit()
	}
	if err = tx.QueryRowContext(ctx, "SELECT recorded,role_name FROM security_events WHERE seq=?", seq).Scan(&d.At, &d.Role); err != nil {
		return d, false, err
	}
	d.Lease = uuid.NewString()
	d.Attempt++
	_, err = tx.ExecContext(ctx, "UPDATE security_alerts SET state='sending',lease=?,attempts=?,due=UTC_TIMESTAMP(6)+INTERVAL 30 SECOND WHERE id=?", d.Lease, d.Attempt, d.ID)
	if err != nil {
		return d, false, err
	}
	return d, true, tx.Commit()
}

func (s *Store) Complete(ctx context.Context, d Delivery, reason string, delay time.Duration) error {
	state := "sent"
	if reason != "" {
		state = "review"
		if delay > 0 && d.Attempt < 5 {
			state = "waiting"
			delay = max(delay, time.Second<<d.Attempt)
		}
	}
	res, err := s.DB.ExecContext(ctx, `UPDATE security_alerts SET state=?,reason=?,due=UTC_TIMESTAMP(6)+INTERVAL ? SECOND,lease=''
 WHERE id=? AND state='sending' AND lease=? AND due>UTC_TIMESTAMP(6)`, state, reason, int64(delay/time.Second), d.ID, d.Lease)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil || n != 1 {
		return errors.New("delivery lease expired")
	}
	return nil
}

func (s *Store) Healthy(ctx context.Context) bool {
	var bad int
	err := s.DB.GetContext(ctx, &bad, `SELECT
 (SELECT COUNT(*)<>2 FROM security_cursor) OR
 EXISTS (SELECT 1 FROM security_cursor w JOIN security_cursor r ON w.name='write' AND r.name='evaluate' WHERE r.position_id<w.position_id AND NOT EXISTS (SELECT 1 FROM security_events WHERE seq=r.position_id+1)) OR
 EXISTS (SELECT 1 FROM security_events e JOIN security_cursor c ON c.name='evaluate' AND e.seq>c.position_id
 WHERE e.recorded < UTC_TIMESTAMP()-INTERVAL 5 MINUTE) OR
 EXISTS (SELECT 1 FROM security_alerts a JOIN security_events e ON e.seq=a.seq WHERE a.state='review'
 OR (a.state IN ('waiting','sending') AND e.recorded<UTC_TIMESTAMP()-INTERVAL 5 MINUTE)) OR
 EXISTS (SELECT 1 FROM security_events e WHERE e.phase='start' AND e.recorded<UTC_TIMESTAMP()-INTERVAL 5 MINUTE
 AND NOT EXISTS(SELECT 1 FROM security_events x WHERE x.operation_id=e.operation_id AND x.phase='end'))`)
	return err == nil && bad == 0 && time.Now().Unix()-s.FailedAt.Load() > 300
}
