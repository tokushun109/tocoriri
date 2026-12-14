package security

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/tokushun109/tocoriri/backend/internal/infra/clock"
	"github.com/tokushun109/tocoriri/backend/internal/infra/crypto"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/repository"
	generator "github.com/tokushun109/tocoriri/backend/internal/infra/uuid"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/session"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/user"
)

func TestLoginAcrossEmailCaseAndRollback(t *testing.T) {
	db := testDB(t)
	db.MustExec(`CREATE TABLE user(id INT AUTO_INCREMENT PRIMARY KEY,uuid CHAR(36),name VARCHAR(40),email VARCHAR(255) COLLATE utf8mb4_unicode_ci,password VARCHAR(255),is_admin BOOLEAN,deleted_at DATETIME) DEFAULT CHARSET=utf8mb4`)
	defer db.MustExec("DROP TABLE user")
	hasher := crypto.NewPasswordHasherBcrypt()
	hash, err := hasher.Hash("fixture")
	must(t, err)
	id := uuid.NewString()
	db.MustExec("INSERT INTO user(uuid,name,email,password,is_admin) VALUES(?,?,?,?,true)", id, "test", "test@example.invalid", hash.Value())
	tx, err := mysql.NewTxManager(db)
	must(t, err)
	sessions := repository.NewSessionRepository(db)
	clk := clock.NewClock()
	svc := user.New(repository.NewUserRepository(db), sessions, session.New(sessions, time.Hour, clk), hasher, generator.NewGenerator(), clk, tx)
	store := &Store{DB: db, Notify: true}
	ctx := context.Background()
	for i := 0; i < 5; i++ {
		c, op := audit.Start(ctx, store, audit.Login)
		if _, err := svc.Login(c, "TEST@example.invalid", "mismatch"); err == nil {
			t.Fatal("failed login accepted")
		}
		op.Finish(c, 401, "written")
	}
	c, op := audit.Start(ctx, store, audit.Login)
	sess, err := svc.Login(c, "test@example.invalid", "fixture")
	must(t, err)
	op.Finish(c, 200, "written")
	for i := 0; i < 6; i++ {
		ok, err := store.Evaluate(ctx)
		must(t, err)
		if !ok {
			t.Fatal("missing event")
		}
	}
	var count int
	must(t, db.Get(&count, "SELECT COUNT(*) FROM security_alerts WHERE kind='after_failure'"))
	if count != 1 {
		t.Fatal("account was not matched")
	}
	db.MustExec("DELETE FROM security_cursor WHERE name='write'")
	c, _ = audit.Start(ctx, store, audit.Login)
	if _, err = svc.Login(c, "test@example.invalid", "fixture"); err == nil {
		t.Fatal("missing audit accepted")
	}
	saved, err := sessions.FindByUUID(ctx, sess.UUID())
	must(t, err)
	if saved == nil {
		t.Fatal("login rollback lost previous session")
	}
}
