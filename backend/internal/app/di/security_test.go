package di

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/tokushun109/tocoriri/backend/internal/infra/config"
)

func TestMonitorAuthenticationAndStaleWorkers(t *testing.T) {
	cfg := &config.Config{Security: config.Security{Enabled: true, MonitorToken: "test-only"}}
	rt := newRuntime(cfg, nil)
	handler := rt.monitor(http.NotFoundHandler())
	for token, want := range map[string]int{"": 404, "Bearer wrong": 404, "Bearer test-only": 503} {
		req := httptest.NewRequest("GET", "/api/security/health", nil)
		req.Header.Set("Authorization", token)
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, req)
		if w.Code != want || w.Body.Len() != 0 || w.Header().Get("Cache-Control") != "no-store" {
			t.Fatal("unexpected status or data")
		}
	}
}
