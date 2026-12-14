package security

import (
	"context"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"github.com/tokushun109/tocoriri/backend/internal/domain/session"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/repository"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/txctx"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// 接続先をループバックと使い捨てDBに限定する。既存のテーブルは破棄しない。
func testDB(t *testing.T) *sqlx.DB {
	addr := os.Getenv("AUDIT_TEST_ADDR")
	if addr == "" {
		t.Skip("set AUDIT_TEST_ADDR for isolated MySQL 8.4")
	}
	if !strings.HasPrefix(addr, "127.0.0.1:") {
		t.Fatal("loopback required")
	}
	cfg := mysql.NewConfig()
	cfg.User = "root"
	cfg.Net = "tcp"
	cfg.Addr = addr
	cfg.DBName = "audit_test"
	cfg.ParseTime = true
	cfg.MultiStatements = true
	db, err := sqlx.Connect("mysql", cfg.FormatDSN())
	must(t, err)
	t.Cleanup(func() { db.Close() })
	up, err := os.ReadFile("../../../../../db/migrations/000031_security_audit.up.sql")
	must(t, err)
	down, err := os.ReadFile("../../../../../db/migrations/000031_security_audit.down.sql")
	must(t, err)
	db.MustExec("CREATE TABLE session(id INT AUTO_INCREMENT PRIMARY KEY,uuid CHAR(36) UNIQUE,user_uuid CHAR(36) UNIQUE,created_at DATETIME)")
	db.MustExec(string(up))
	t.Cleanup(func() { db.MustExec(string(down)); db.MustExec("DROP TABLE session") })
	return db
}

func TestMySQLAudit(t *testing.T) {
	db := testDB(t)
	ctx := context.Background()
	s := &Store{DB: db, Notify: true}
	repo := repository.NewSessionRepository(db)
	id := uuid.NewString()
	login := func(rollback bool) (string, *session.Session) {
		c, op := audit.Start(ctx, s, audit.Login)
		tx, err := db.BeginTxx(c, nil)
		must(t, err)
		defer tx.Rollback()
		tc := txctx.WithTx(c, tx)
		sess, err := session.New(uuid.NewString(), id, time.Now())
		must(t, err)
		saved, err := repo.Create(tc, sess)
		must(t, err)
		audit.Identity(tc, id, true)
		must(t, audit.Commit(tc, 1))
		if rollback {
			must(t, tx.Rollback())
		} else {
			must(t, tx.Commit())
		}
		return op.Trace, saved
	}
	login(true)
	var n int
	check := func(query string, want int) {
		t.Helper()
		must(t, db.Get(&n, query))
		if n != want {
			t.Fatalf("%s: got %d, want %d", query, n, want)
		}
	}
	check("SELECT COUNT(*) FROM session", 0)
	check("SELECT COUNT(*) FROM security_events", 0)
	trace, old := login(false)
	fresh, current := login(false)
	if trace == fresh || fresh == "" {
		t.Fatal("trace not rotated")
	}
	c, op := audit.Start(ctx, s, audit.Contacts)
	v, err := repo.FindByUUID(c, old.UUID())
	must(t, err)
	if v != nil {
		t.Fatal("old token accepted")
	}
	if changed, err := repo.RevokeTrace(ctx, id, trace); err != nil || changed {
		t.Fatal("stale login revoked")
	}
	v, err = repo.FindByUUID(c, current.UUID())
	must(t, err)
	if v == nil || op.Trace != fresh {
		t.Fatal("new login lost")
	}
	if changed, err := repo.RevokeTrace(ctx, id, fresh); err != nil || !changed {
		t.Fatal("current login not revoked")
	}
	v, err = repo.FindByUUID(c, current.UUID())
	must(t, err)
	if v != nil {
		t.Fatal("revoked token accepted")
	}
	var wg sync.WaitGroup
	parallel := func(f func() error) {
		for i := 0; i < 12; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				if err := f(); err != nil {
					t.Error(err)
				}
			}()
		}
		wg.Wait()
	}
	parallel(func() error {
		return s.Save(ctx, audit.Event{Operation: uuid.NewString(), Action: audit.Login, Phase: "result", Result: "credentials", Account: id})
	})
	parallel(func() error {
		for {
			ok, err := s.Evaluate(ctx)
			if err != nil || !ok {
				return err
			}
		}
	})
	check("SELECT COUNT(*) FROM security_events", 14)
	check("SELECT COUNT(*) FROM security_alerts WHERE kind='failures'", 1)
	check("SELECT COUNT(*) FROM security_suppression", 2)
	d, ok, err := s.Claim(ctx)
	must(t, err)
	if !ok {
		t.Fatal("no alert")
	}
	db.MustExec("UPDATE security_alerts SET due=UTC_TIMESTAMP()-INTERVAL 1 MINUTE WHERE id=?", d.ID)
	d2, ok, err := s.Claim(ctx)
	must(t, err)
	if !ok || d2.ID != d.ID || d2.Lease == d.Lease {
		t.Fatal("lease recovery")
	}
	if s.Complete(ctx, d, "", 0) == nil {
		t.Fatal("stale delivery")
	}
	must(t, s.Complete(ctx, d2, "", 0))
	check("SELECT COUNT(*) FROM security_alerts WHERE state='sent'", 1)
	if !s.Healthy(ctx) {
		t.Fatal("unexpected alarm")
	}
	db.MustExec("UPDATE security_events SET recorded=UTC_TIMESTAMP()-INTERVAL 91 DAY WHERE seq<14")
	if s.Healthy(ctx) {
		t.Fatal("old backlog not detected")
	}
	must(t, s.Purge(ctx))
	check("SELECT COUNT(*) FROM security_alerts WHERE state='waiting'", 2)
	check("SELECT COUNT(*) FROM security_alerts WHERE state='sent'", 0)
	s.Notify = false
	must(t, s.Hold(ctx))
	check("SELECT COUNT(*) FROM security_alerts WHERE state='held'", 2)
	if _, ok, err := s.Claim(ctx); err != nil || ok {
		t.Fatal("held message sent")
	}
	if !s.Healthy(ctx) {
		t.Fatal("planned hold raised alarm")
	}
	for i := 0; i < 3; i++ {
		must(t, s.Save(ctx, audit.Event{Operation: uuid.NewString(), Action: audit.Import, Phase: "result", Result: "success", Amount: i}))
		_, err = s.Evaluate(ctx)
		must(t, err)
	}
	check("SELECT COUNT(*) FROM security_alerts WHERE kind='import'", 0)
	db.MustExec("DELETE FROM security_cursor WHERE name='write'")
	c, _ = audit.Start(ctx, s, audit.Delete)
	if audit.Commit(c, 1) == nil {
		t.Fatal("failed audit accepted")
	}
	if s.FailedAt.Load() == 0 {
		t.Fatal("missing failure signal")
	}
}
