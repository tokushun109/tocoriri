// Package audit は1操作の監査情報だけを共有し、入力本文や認証値を保持しない。
package audit

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"time"

	"github.com/google/uuid"
)

const (
	Login    = "POST /api/user/login"
	Delete   = "DELETE /api/product/{product_uuid}"
	Import   = "POST /api/csv/product"
	Export   = "GET /api/csv/product"
	Contacts = "GET /api/contact"
	Detail   = "GET /api/product/{product_uuid}"
)

type Event struct {
	Operation, Action, Result, Phase, Account, Role, Trace, Target, Subject, Previous string
	Amount                                                                            int
}

type Recorder interface {
	Save(context.Context, Event) error
	Keys() (string, string)
}

type key struct{}
type Operation struct {
	Event
	store     Recorder
	committed bool
}

func Start(ctx context.Context, store Recorder, action string) (context.Context, *Operation) {
	o := &Operation{Event: Event{Operation: uuid.NewString(), Action: action, Phase: "result", Amount: 1}, store: store}
	return context.WithValue(ctx, key{}, o), o
}

func Current(ctx context.Context) *Operation {
	o, _ := ctx.Value(key{}).(*Operation)
	return o
}

func Reason(ctx context.Context, reason string) {
	if o := Current(ctx); o != nil {
		o.Result = reason
	}
}

func Identity(ctx context.Context, id string, admin bool) {
	if o := Current(ctx); o != nil {
		o.Account = id
		o.Role = "user"
		if admin {
			o.Role = "admin"
		}
	}
}

func hash(key, email string) string {
	if key == "" {
		return ""
	}
	h := hmac.New(sha256.New, []byte(key))
	h.Write([]byte(email))
	return hex.EncodeToString(h.Sum(nil))
}

func Unknown(ctx context.Context, email string) {
	if o := Current(ctx); o != nil {
		k, old := o.store.Keys()
		o.Subject = hash(k, email)
		o.Previous = hash(old, email)
		o.Result = "credentials"
	}
}

var ErrRecord = errors.New("security audit unavailable")

// Commit は更新と同じトランザクション内、またはデータ提供直前に呼ぶ。
func Commit(ctx context.Context, amount int) error {
	o := Current(ctx)
	if o == nil {
		return nil
	}
	e := o.Event
	e.Amount = amount
	e.Result = "success"
	if e.Action == Export || e.Action == Contacts {
		e.Phase = "start"
	}
	if err := o.store.Save(ctx, e); err != nil {
		return ErrRecord
	}
	o.committed = true
	return nil
}

func (o *Operation) Finish(ctx context.Context, status int, writeResult string) {
	// 非公開の場合だけハンドラーが操作名を変更する。
	if o.Action == Detail {
		return
	}
	e := o.Event
	if o.committed && (status < 400 || e.Action == Export || e.Action == Contacts) {
		if e.Action != Export && e.Action != Contacts {
			return
		}
		e.Phase = "end"
		e.Result = writeResult
	} else {
		if status >= 500 {
			e.Result = "internal"
		} else if e.Result == "" {
			switch {
			case status == 401:
				e.Result = "invalid_session"
			case status >= 400:
				e.Result = "rejected"
			default:
				e.Result = "success"
			}
		}
		if e.Action == Import && status >= 400 {
			e.Amount = 0
		}
	}
	c, cancel := context.WithTimeout(context.WithoutCancel(ctx), 2*time.Second)
	defer cancel()
	_ = o.store.Save(c, e) // 保存側が監視経路に失敗を報告する
}
