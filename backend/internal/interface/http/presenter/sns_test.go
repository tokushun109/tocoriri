package presenter

import (
	"testing"

	"github.com/tokushun109/tocoriri/backend/internal/domain/primitive"
	domain "github.com/tokushun109/tocoriri/backend/internal/domain/sns"
	"github.com/tokushun109/tocoriri/backend/internal/shared/id"
)

func TestToSnsResponse(t *testing.T) {
	t.Run("Snsを渡したならSnsResponseを返す", func(t *testing.T) {

		u, err := primitive.NewUUID(id.GenerateUUID())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		n, err := domain.NewSnsName("Instagram")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		snsURL, err := primitive.NewURL("https://www.instagram.com")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		sns, err := domain.Rebuild(1, u.Value(), n.Value(), snsURL.Value())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		res := ToSnsResponse(sns)
		if res.UUID != u.Value() || res.Name != n.Value() || res.URL != snsURL.Value() {
			t.Fatalf("unexpected response: %+v", res)
		}
	})

}

func TestToSnsResponses(t *testing.T) {
	t.Run("Sns配列を渡したならSnsResponse配列を返す", func(t *testing.T) {

		u1, err := primitive.NewUUID(id.GenerateUUID())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		u2, err := primitive.NewUUID(id.GenerateUUID())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		n1, err := domain.NewSnsName("a")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		n2, err := domain.NewSnsName("b")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		url1, err := primitive.NewURL("https://example.com/a")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		url2, err := primitive.NewURL("https://example.com/b")
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		sns1, err := domain.Rebuild(1, u1.Value(), n1.Value(), url1.Value())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		sns2, err := domain.Rebuild(2, u2.Value(), n2.Value(), url2.Value())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		res := ToSnsResponses([]*domain.Sns{sns1, sns2})
		if len(res) != 2 {
			t.Fatalf("expected 2, got %d", len(res))
		}
		if res[0].Name != "a" || res[1].Name != "b" {
			t.Fatalf("unexpected response: %+v", res)
		}
	})

}
