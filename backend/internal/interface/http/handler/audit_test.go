package handler

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gorilla/mux"
	"github.com/tokushun109/tocoriri/backend/internal/interface/http/middleware"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
	query "github.com/tokushun109/tocoriri/backend/internal/usecase/product/query"
)

type auditSink struct {
	events []audit.Event
	fail   bool
}

func (s *auditSink) Save(_ context.Context, e audit.Event) error {
	if s.fail {
		return audit.ErrRecord
	}
	s.events = append(s.events, e)
	return nil
}

func (s *auditSink) Keys() (string, string) { return "", "" }

type broken struct{ *httptest.ResponseRecorder }

func (w broken) Write(b []byte) (int, error) { return 2, io.ErrShortWrite }

func TestProtectedOutput(t *testing.T) {
	sink := &auditSink{}
	r := mux.NewRouter()
	product := NewProductHandler(&stubProductUC{})
	contact := NewContactHandler(&stubContactUC{})
	for path, h := range map[string]http.HandlerFunc{"/api/csv/product": product.ExportCSV, "/api/contact": contact.List} {
		r.Handle(path, middleware.Observe(sink, h))
		sink.fail = true
		rr := httptest.NewRecorder()
		r.ServeHTTP(rr, httptest.NewRequest("GET", path, nil))
		if rr.Code != 500 || strings.Contains(rr.Body.String(), "UUID") {
			t.Fatal("response without audit")
		}
		sink.fail = false
		sink.events = nil
		r.ServeHTTP(broken{httptest.NewRecorder()}, httptest.NewRequest("GET", path, nil))
		if len(sink.events) != 2 || sink.events[0].Phase != "start" || sink.events[1].Result != "partial" || sink.events[0].Operation != sink.events[1].Operation {
			t.Fatal("partial output")
		}
	}
}

func TestAuditRouteBoundaries(t *testing.T) {
	sink := &auditSink{}
	r := mux.NewRouter()
	r.Handle("/api/user/login", middleware.Observe(sink, http.HandlerFunc(NewUserHandler(nil).Login)))
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("POST", "/api/user/login", strings.NewReader("invalid input")))
	if len(sink.events) != 1 || sink.events[0].Result != "input" {
		t.Fatal("invalid json")
	}
	uc := &stubProductUC{getRes: &query.Product{}}
	r.Handle("/api/product/{product_uuid}", middleware.Observe(sink, http.HandlerFunc(NewProductHandler(uc).Get)))
	for _, admin := range []bool{false, true} {
		req := httptest.NewRequest("GET", "/api/product/11111111-1111-4111-8111-111111111111?test=redact", nil)
		req = req.WithContext(middleware.ContextWithAuthenticatedUser(req.Context(), middleware.AuthenticatedUser{IsAdmin: admin}))
		r.ServeHTTP(httptest.NewRecorder(), req)
	}
	uc.getRes.IsActive = true
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/api/product/public", nil))
	if len(sink.events) != 2 || sink.events[1].Action != "private_product" || strings.Contains(fmt.Sprint(sink.events), "redact") {
		t.Fatal("private detail scope")
	}
}
