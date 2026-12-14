package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"github.com/tokushun109/tocoriri/backend/internal/domain/primitive"
	domain "github.com/tokushun109/tocoriri/backend/internal/domain/session"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type SessionRepository struct {
	db *sqlx.DB
}

func NewSessionRepository(db *sqlx.DB) *SessionRepository {
	return &SessionRepository{db: db}
}

func (r *SessionRepository) Create(ctx context.Context, s *domain.Session) (*domain.Session, error) {
	executor := getExecutor(ctx, r.db)

	if op := audit.Current(ctx); op != nil {
		op.Trace = uuid.NewString()
	}
	_, err := executor.ExecContext(
		ctx,
		`INSERT INTO session (uuid, user_uuid, created_at)
		 VALUES (?, ?, UTC_TIMESTAMP())
		 ON DUPLICATE KEY UPDATE
		     uuid = VALUES(uuid),
		     created_at = VALUES(created_at)`,
		s.UUID().Value(),
		s.UserUUID().Value(),
	)
	if err != nil {
		return nil, err
	}

	if op := audit.Current(ctx); op != nil {
		if _, err := executor.ExecContext(ctx, "UPDATE session SET audit_trace=? WHERE uuid=?", op.Trace, s.UUID().Value()); err != nil {
			return nil, err
		}
	}
	var row struct {
		ID        uint      `db:"id"`
		UUID      string    `db:"uuid"`
		UserUUID  string    `db:"user_uuid"`
		CreatedAt time.Time `db:"created_at"`
	}
	if err := executor.GetContext(
		ctx,
		&row,
		`SELECT id, uuid, user_uuid, created_at FROM session WHERE user_uuid = ?`,
		s.UserUUID().Value(),
	); err != nil {
		return nil, err
	}

	created, err := domain.Rebuild(row.ID, row.UUID, row.UserUUID, row.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("invalid session row: %w", err)
	}
	return created, nil
}

func (r *SessionRepository) FindByUUID(ctx context.Context, uuid primitive.UUID) (*domain.Session, error) {
	var rrow struct {
		ID        uint      `db:"id"`
		UUID      string    `db:"uuid"`
		UserUUID  string    `db:"user_uuid"`
		CreatedAt time.Time `db:"created_at"`
		Trace     string    `db:"audit_trace"`
	}
	// 無効時は移行前のスキーマでも稼働できる。
	columns := "s.id, s.uuid, s.user_uuid, s.created_at"
	op := audit.Current(ctx)
	if op != nil {
		columns += ", COALESCE(s.audit_trace,'') AS audit_trace"
	}
	err := getExecutor(ctx, r.db).GetContext(ctx, &rrow, "SELECT "+columns+" FROM session s WHERE s.uuid = ?", uuid.Value())
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	if op != nil {
		op.Trace = rrow.Trace
	}
	sess, err := domain.Rebuild(rrow.ID, rrow.UUID, rrow.UserUUID, rrow.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("invalid session row: %w", err)
	}
	return sess, nil
}

func (r *SessionRepository) DeleteByUUID(ctx context.Context, uuid primitive.UUID) error {
	_, err := getExecutor(ctx, r.db).ExecContext(ctx, `DELETE FROM session WHERE uuid = ?`, uuid.Value())
	return err
}

func (r *SessionRepository) DeleteByUserUUID(ctx context.Context, userUUID primitive.UUID) error {
	_, err := getExecutor(ctx, r.db).ExecContext(
		ctx,
		`DELETE FROM session WHERE user_uuid = ?`,
		userUUID.Value(),
	)
	return err
}

// RevokeTrace は運用担当が指定したログインだけを失効する。再ログイン後は何も消さない。
func (r *SessionRepository) RevokeTrace(ctx context.Context, account, trace string) (bool, error) {
	if account == "" || trace == "" {
		return false, nil
	}
	res, err := getExecutor(ctx, r.db).ExecContext(ctx, "DELETE FROM session WHERE user_uuid=? AND audit_trace=?", account, trace)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	return n == 1, err
}
