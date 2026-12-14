package middleware

import (
	"net/http"

	"github.com/google/uuid"
	"github.com/gorilla/mux"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type observedWriter struct {
	*ResponseWriter
	result string
}

func (w *observedWriter) Write(b []byte) (int, error) {
	n, err := w.ResponseWriter.Write(b)
	switch {
	case w.result == "partial" || w.result == "failed":
		return n, err
	case n == 0 && err != nil:
		w.result = "failed"
	case n < len(b) || err != nil:
		w.result = "partial"
	default:
		w.result = "written"
	}
	return n, err
}

func Observe(store audit.Recorder, next http.Handler) http.Handler {
	if store == nil {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		route := mux.CurrentRoute(r)
		if route == nil {
			http.Error(w, "internal error", 500)
			return
		}
		path, err := route.GetPathTemplate()
		if err != nil {
			http.Error(w, "internal error", 500)
			return
		}
		ctx, op := audit.Start(r.Context(), store, r.Method+" "+path)
		for _, key := range []string{"product_image_uuid", "product_uuid", "category_uuid", "target_uuid", "tag_uuid", "sns_uuid", "sales_site_uuid", "skill_market_uuid"} {
			if id, err := uuid.Parse(mux.Vars(r)[key]); err == nil {
				op.Target = id.String()
				break
			}
		}
		writer := &observedWriter{NewResponseWriter(w), "unknown"}
		defer func() {
			if failure := recover(); failure != nil {
				op.Finish(ctx, 500, "failed")
				panic(failure)
			}
			op.Finish(ctx, writer.Status(), writer.result)
		}()
		next.ServeHTTP(writer, r.WithContext(ctx))
	})
}
