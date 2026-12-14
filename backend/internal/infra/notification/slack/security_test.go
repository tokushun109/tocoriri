package slack

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

func TestDelivery(t *testing.T) {
	for _, tt := range []struct {
		status int
		want   string
		delay  time.Duration
	}{{200, "", 0}, {429, "rate_limit", 12 * time.Second}, {503, "temporary", time.Second}, {400, "rejected", 0}, {302, "rejected", 0}} {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			b, _ := io.ReadAll(r.Body)
			if !strings.Contains(string(b), "通知ID sample") || !strings.Contains(string(b), "JST") {
				t.Error("missing fields")
			}
			w.Header().Set("Retry-After", "12")
			w.Header().Set("Location", "/unexpected")
			w.WriteHeader(tt.status)
			io.WriteString(w, "ok")
		}))
		n := NewSecurityNotifier(srv.URL, "test")
		reason, delay := n.Send(context.Background(), audit.Alert{ID: "sample", Kind: "login", At: time.Now()})
		srv.Close()
		if reason != tt.want || delay != tt.delay {
			t.Fatalf("%d: %s %v", tt.status, reason, delay)
		}
	}
	c, stop := context.WithCancel(context.Background())
	stop()
	if why, _ := NewSecurityNotifier("https://example.invalid", "test").Send(c, audit.Alert{}); why != "transport" {
		t.Fatal("cancelled")
	}
}
