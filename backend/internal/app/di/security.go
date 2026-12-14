package di

import (
	"context"
	"crypto/subtle"
	"net/http"
	"sync"
	"sync/atomic"
	"time"

	"github.com/jmoiron/sqlx"
	"github.com/tokushun109/tocoriri/backend/internal/infra/config"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/security"
	"github.com/tokushun109/tocoriri/backend/internal/infra/notification/slack"
	"github.com/tokushun109/tocoriri/backend/internal/shared/logger"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type Runtime struct {
	db                   *sqlx.DB
	store                *security.Store
	notifier             *slack.SecurityNotifier
	token                string
	evaluated, delivered atomic.Int64
	cancel               context.CancelFunc
	wg                   sync.WaitGroup
}

func newRuntime(cfg *config.Config, db *sqlx.DB) *Runtime {
	r := &Runtime{db: db}
	sec := cfg.Security
	if sec.Enabled {
		r.store = &security.Store{DB: db, Key: sec.Key, OldKey: sec.Previous, Notify: sec.Alerts}
		r.token = sec.MonitorToken
		if sec.Alerts {
			r.notifier = slack.NewSecurityNotifier(sec.Webhook, cfg.Env)
		}
	}
	return r
}

func (r *Runtime) recorder() audit.Recorder {
	if r.store == nil {
		return nil
	}
	return r.store
}

func (r *Runtime) Start() {
	if r.store == nil {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	r.cancel = cancel
	r.run(ctx, "evaluate", &r.evaluated, r.store.Evaluate)
	if r.notifier != nil {
		r.run(ctx, "deliver", &r.delivered, r.deliver)
	} else {
		r.run(ctx, "pause", &r.delivered, func(ctx context.Context) (bool, error) { return false, r.store.Hold(ctx) })
	}
	r.wg.Add(1)
	go func() {
		defer r.wg.Done()
		timer := time.NewTimer(0)
		defer timer.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-timer.C:
			}
			c, stop := context.WithTimeout(ctx, 15*time.Second)
			if err := r.store.Purge(c); err != nil && ctx.Err() == nil {
				logger.Errorf("security retention failed")
				r.store.FailedAt.Store(time.Now().Unix())
			}
			stop()
			timer.Reset(time.Hour)
		}
	}()
}

func (r *Runtime) run(ctx context.Context, name string, beat *atomic.Int64, work func(context.Context) (bool, error)) {
	r.wg.Add(1)
	go func() {
		defer r.wg.Done()
		timer := time.NewTimer(0)
		defer timer.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-timer.C:
			}
			if ctx.Err() != nil {
				return
			}
			c, stop := context.WithTimeout(context.Background(), 10*time.Second)
			more, err := work(c)
			stop()
			delay := 2 * time.Second
			if err != nil {
				logger.Errorf("security worker failed: %s", name)
				r.store.FailedAt.Store(time.Now().Unix())
			} else {
				beat.Store(time.Now().Unix())
				if more {
					delay = 0
				}
			}
			timer.Reset(delay)
		}
	}()
}

func (r *Runtime) deliver(ctx context.Context) (bool, error) {
	d, ok, err := r.store.Claim(ctx)
	if err != nil || !ok {
		return false, err
	}
	reason, delay := r.notifier.Send(ctx, d.Alert)
	return true, r.store.Complete(ctx, d, reason, delay)
}

func (r *Runtime) Close() {
	if r.cancel != nil {
		r.cancel()
		r.wg.Wait()
	}
	r.db.Close()
}

func (r *Runtime) monitor(next http.Handler) http.Handler {
	if r.store == nil {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		if req.URL.Path != "/api/security/health" {
			next.ServeHTTP(w, req)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		if req.Method != "GET" || subtle.ConstantTimeCompare([]byte(req.Header.Get("Authorization")), []byte("Bearer "+r.token)) != 1 {
			w.WriteHeader(404)
			return
		}
		now := time.Now().Unix()
		c, stop := context.WithTimeout(req.Context(), 3*time.Second)
		defer stop()
		if now-r.evaluated.Load() > 180 || now-r.delivered.Load() > 180 || !r.store.Healthy(c) {
			w.WriteHeader(503)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		if r.notifier == nil {
			w.Write([]byte(`{"mode":"audit"}`))
		} else {
			w.Write([]byte(`{"mode":"alerts"}`))
		}
	})
}
