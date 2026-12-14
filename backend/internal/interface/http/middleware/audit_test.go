package middleware

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gorilla/mux"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type memoryRecorder struct{ events []audit.Event }

func (r *memoryRecorder) Keys() (string, string) { return "", "" }
func (r *memoryRecorder) Save(_ context.Context, e audit.Event) error {
	r.events = append(r.events, e)
	return nil
}

func TestReasonFromInnerMiddleware(t *testing.T) {
	for _, tc := range []struct {
		origin, reason string
		admin          bool
		status         int
	}{
		{"", "origin", true, 403}, {"https://example.invalid", "role", false, 403}, {"https://example.invalid", "success", true, 200},
	} {
		r := mux.NewRouter()
		origin, err := NewOriginMiddleware("https://example.invalid")
		if err != nil {
			t.Fatal(err)
		}
		auth := NewAuthMiddleware(&stubUserUC{user: mustBuildUser(t, tc.admin)})
		rec := &memoryRecorder{}
		h := NewAdminMiddleware().RequireAdmin(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(200) }))
		r.Handle("/api/category", Observe(rec, auth.RequireSession(origin.RequireTrustedOrigin(h))))
		req := httptest.NewRequest("POST", "/api/category", nil)
		req.Header.Set("Origin", tc.origin)
		req.AddCookie(&http.Cookie{Name: "__sess__", Value: "fixture"})
		rr := httptest.NewRecorder()
		r.ServeHTTP(rr, req)
		if rr.Code != tc.status || len(rec.events) != 1 || rec.events[0].Result != tc.reason || rec.events[0].Account == "" {
			t.Fatalf("unexpected result for %s", tc.reason)
		}
	}
}
