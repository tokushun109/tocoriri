package security

import (
	"context"
	"database/sql"
	"errors"
	"sync/atomic"
	"time"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/txctx"
	"github.com/tokushun109/tocoriri/backend/internal/shared/logger"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type Store struct {
	DB          *sqlx.DB
	Key, OldKey string
	Notify      bool
	FailedAt    atomic.Int64
}

func (s *Store) Keys() (string, string) { return s.Key, s.OldKey }

func (s *Store) Save(parent context.Context, e audit.Event) (err error) {
	ctx, cancel := context.WithTimeout(parent, 2*time.Second)
	defer cancel()
	defer func() {
		if err != nil {
			s.FailedAt.Store(time.Now().Unix())
			logger.Errorf("audit save failed operation=%s action=%s", e.Operation, e.Action)
			err = audit.ErrRecord
		}
	}()
	tx, shared := txctx.TxFromContext(ctx)
	if !shared {
		tx, err = s.DB.BeginTxx(ctx, nil)
		if err != nil {
			return err
		}
		defer tx.Rollback()
	}
	// 更新トランザクションの末尾で採番し、未確定イベントの追い越しを防ぐ。
	_, err = tx.ExecContext(ctx, "UPDATE security_cursor SET position_id=position_id+1 WHERE name='write'")
	if err != nil {
		return err
	}
	res, err := tx.ExecContext(ctx, `INSERT INTO security_events
 (seq,event_id,operation_id,recorded,action,result,phase,account,role_name,trace,target,amount,subject,previous_subject,notify)
 SELECT position_id,?,?,UTC_TIMESTAMP(6),?,?,?,?,?,?,?,?,?,?,? FROM security_cursor WHERE name='write'`,
		uuid.NewString(), e.Operation, e.Action, e.Result, e.Phase, e.Account, e.Role, e.Trace, e.Target, e.Amount, e.Subject, e.Previous, s.Notify)
	if err != nil {
		return err
	}
	if n, ex := res.RowsAffected(); ex != nil || n != 1 {
		return audit.ErrRecord
	}
	if shared {
		return nil
	}
	return tx.Commit()
}

const columns = "seq,operation_id,recorded,action,result,phase,account,role_name,target,amount,subject,previous_subject,notify"

func scan(row interface{ Scan(...any) error }) (r audit.Record, err error) {
	err = row.Scan(&r.Seq, &r.Operation, &r.At, &r.Action, &r.Result, &r.Phase, &r.Account, &r.Role, &r.Target, &r.Amount, &r.Subject, &r.Previous, &r.Notify)
	return
}

func (s *Store) Evaluate(ctx context.Context) (bool, error) {
	tx, err := s.DB.BeginTxx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return false, err
	}
	defer tx.Rollback()
	var seq int64
	if err = tx.GetContext(ctx, &seq, "SELECT position_id FROM security_cursor WHERE name='evaluate' FOR UPDATE"); err != nil {
		return false, err
	}
	r, err := scan(tx.QueryRowContext(ctx, "SELECT "+columns+" FROM security_events WHERE seq=?", seq+1))
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	rows, err := tx.QueryContext(ctx, "SELECT "+columns+" FROM security_events WHERE recorded>? AND seq<=? AND (result IN ('credentials','role','origin','expired_session','invalid_session','missing_session') OR (action=? AND result='success' AND account=?))", r.At.Add(-audit.Window), r.Seq, audit.Delete, r.Account)
	if err != nil {
		return false, err
	}
	defer rows.Close()
	stats := audit.NewWindow(r)
	for rows.Next() {
		h, err := scan(rows)
		if err != nil {
			return false, err
		}
		stats.Add(h)
	}
	if err = rows.Err(); err != nil {
		return false, err
	}
	match := stats.Decide()
	if match.Kind != "" && r.Notify {
		if err = reserve(ctx, tx, r, match, s.Notify); err != nil {
			return false, err
		}
	}
	if _, err = tx.ExecContext(ctx, "UPDATE security_cursor SET position_id=? WHERE name='evaluate'", r.Seq); err != nil {
		return false, err
	}
	return true, tx.Commit()
}

func reserve(ctx context.Context, tx *sqlx.Tx, r audit.Record, a audit.Match, enabled bool) error {
	// 評価カーソルの行ロック下で初回作成と全体・対象別の抑制をまとめて確定。
	send := len(a.Scopes) == 0
	for _, scope := range a.Scopes {
		var last time.Time
		err := tx.GetContext(ctx, &last, "SELECT last_sent FROM security_suppression WHERE scope_key=?", scope)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return err
		}
		if r.Previous != "" && scope == "login:"+r.Subject {
			var prev time.Time
			err = tx.GetContext(ctx, &prev, "SELECT last_sent FROM security_suppression WHERE scope_key=?", "login:"+r.Previous)
			if err != nil && !errors.Is(err, sql.ErrNoRows) {
				return err
			}
			if prev.After(last) {
				last = prev
			}
		}
		if last.After(r.At.Add(-audit.Window)) {
			continue
		}
		send = true
		if _, err = tx.ExecContext(ctx, `INSERT INTO security_suppression VALUES (?,?) ON DUPLICATE KEY UPDATE last_sent=?`, scope, r.At, r.At); err != nil {
			return err
		}
	}
	if !send {
		return nil
	}
	state := "waiting"
	if !enabled {
		state = "held"
	}
	_, err := tx.ExecContext(ctx, `INSERT INTO security_alerts (id,seq,operation_id,kind,amount,details,due,state) VALUES(?,?,?,?,?,?,UTC_TIMESTAMP(6),?)`, uuid.NewString(), r.Seq, r.Operation, a.Kind, a.Count, a.Details, state)
	return err
}

// Purge は処理待ちの判定に必要な5分間も保護する。
func (s *Store) Purge(ctx context.Context) error {
	var cutoff time.Time
	err := s.DB.GetContext(ctx, &cutoff, `SELECT COALESCE((SELECT recorded FROM security_events WHERE seq=position_id+1),UTC_TIMESTAMP(6)) FROM security_cursor WHERE name='evaluate' AND position_id>0`)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	safe := cutoff.Add(-audit.Window)
	queries := []string{
		"UPDATE security_events SET subject='',previous_subject='' WHERE recorded<? AND recorded<UTC_TIMESTAMP()-INTERVAL 1 DAY AND subject<>'' LIMIT 500",
		"DELETE FROM security_suppression WHERE last_sent<? AND last_sent<UTC_TIMESTAMP()-INTERVAL 1 DAY LIMIT 500",
		"DELETE FROM security_alerts WHERE state IN ('sent','skipped') AND seq IN (SELECT seq FROM security_events WHERE recorded<? AND recorded<UTC_TIMESTAMP()-INTERVAL 90 DAY) LIMIT 500",
		"DELETE FROM security_events WHERE recorded<? AND recorded<UTC_TIMESTAMP()-INTERVAL 90 DAY AND seq<=(SELECT position_id FROM security_cursor WHERE name='evaluate') AND NOT EXISTS (SELECT 1 FROM security_alerts a WHERE a.operation_id=security_events.operation_id) LIMIT 500",
	}
	for _, q := range queries {
		if _, err := s.DB.ExecContext(ctx, q, safe); err != nil {
			return err
		}
	}
	return nil
}
