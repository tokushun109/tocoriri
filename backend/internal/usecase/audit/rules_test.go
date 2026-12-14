package audit

import (
	"context"
	"fmt"
	"strings"
	"testing"
	"time"
)

func TestDecision(t *testing.T) {
	now := time.Date(2026, 12, 14, 0, 1, 0, 0, time.UTC)
	r := Record{Event: Event{Action: Login, Result: "credentials", Account: "a"}, At: now, Seq: 10}
	history := []Record{}
	for i := 0; i < 5; i++ {
		h := r
		h.Seq = int64(i)
		h.At = now.Add(-time.Duration(i) * time.Minute)
		history = append(history, h)
	}
	if decide(r, history[:4]).Kind != "" || len(decide(r, history).Scopes) != 2 {
		t.Fatal("login threshold")
	}
	r.Result = "success"
	if decide(r, history).Kind != "after_failure" {
		t.Fatal("same account")
	}
	r.Account = "b"
	if decide(r, history).Kind != "login" {
		t.Fatal("other account")
	}
	r.Account = "a"
	history[4].At = now.Add(-Window)
	if decide(r, history).Kind != "login" {
		t.Fatal("left edge must be excluded")
	}
	history[4].At = now
	history[4].Seq = 11
	if decide(r, history).Kind != "login" {
		t.Fatal("future sequence")
	}
	r.Action = Delete
	for i := range history {
		h := r
		h.Target = fmt.Sprint(i)
		history[i] = h
	}
	if decide(r, history).Kind != "deletes" {
		t.Fatal("distinct deletion")
	}
	history[4].Target = "1"
	if decide(r, history).Kind != "" {
		t.Fatal("duplicate product")
	}
	history[4].Target = "4"
	history[4].Action = Delete + "/product_image/{product_image_uuid}"
	if decide(r, history).Kind != "" {
		t.Fatal("image deletion")
	}
	r.Result = "role"
	history = make([]Record, 10)
	for i := range history {
		history[i] = r
	}
	if decide(r, history[:9]).Kind != "" || decide(r, history).Kind != "denied" {
		t.Fatal("denial threshold")
	}
	history[0].Result = "internal"
	if decide(r, history).Kind != "" {
		t.Fatal("server error counted")
	}
	for action, want := range map[string]string{Contacts: "contacts", Export: "export", Import: "import", "POST /api/contact": "", "private_product": ""} {
		r.Action = action
		r.Phase = "start"
		r.Result = "success"
		if decide(r, nil).Kind != want {
			t.Errorf("%s", action)
		}
	}
}

type capture struct {
	events       []Event
	current, old string
}

func (c *capture) Keys() (string, string)                { return c.current, c.old }
func (c *capture) Save(_ context.Context, e Event) error { c.events = append(c.events, e); return nil }
func TestRotationAndPrivacy(t *testing.T) {
	c := &capture{current: "fixture-old"}
	for i := 0; i < 2; i++ {
		ctx, o := Start(context.Background(), c, Login)
		Unknown(ctx, "test@example.invalid")
		o.Finish(ctx, 401, "written")
		c.current, c.old = "fixture-new", "fixture-old"
	}
	if !same(c.events[0], c.events[1]) || strings.Contains(fmt.Sprint(c.events), "@") {
		t.Fatal("rotation / privacy")
	}
}

func decide(r Record, history []Record) Match {
	stats := NewWindow(r)
	for _, h := range history {
		stats.Add(h)
	}
	return stats.Decide()
}
