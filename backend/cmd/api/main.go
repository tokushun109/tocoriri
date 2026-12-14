package main

import (
	"context"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"github.com/tokushun109/tocoriri/backend/internal/app/di"
	"github.com/tokushun109/tocoriri/backend/internal/shared/logger"
)

func main() {
	cfg, handler, runtime, err := di.BuildServer()
	if err != nil {
		logger.Fatalf("%v", err)
	}

	addr := ":" + cfg.Port
	logger.Infof("server starting on %s", addr)
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
	defer stop()
	srv := &http.Server{Addr: addr, Handler: handler, ReadHeaderTimeout: 10 * time.Second}
	runtime.Start()
	defer runtime.Close()
	done := make(chan error, 1)
	go func() { done <- srv.ListenAndServe() }()
	select {
	case err := <-done:
		logger.Fatalf("server failed: %v", err)
	case <-ctx.Done():
		c, cancel := context.WithTimeout(context.Background(), 12*time.Second)
		defer cancel()
		if err := srv.Shutdown(c); err != nil {
			logger.Warnf("server shutdown timed out")
			_ = srv.Close()
		}
	}
}
