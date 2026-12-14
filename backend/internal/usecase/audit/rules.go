package audit

import (
	"fmt"
	"time"
)

const Window = 5 * time.Minute

type Record struct {
	Event
	Seq    int64
	At     time.Time
	Notify bool
}

type Alert struct {
	ID, Kind, Details, Role string
	Count                   int
	At                      time.Time
}

type Match struct {
	Alert
	Scopes []string
}

func denied(e Event) bool {
	if e.Action == Login || e.Action == "POST /api/user/logout" || e.Action == "private_product" {
		return false
	}
	switch e.Result {
	case "expired_session", "invalid_session", "missing_session", "origin", "role":
		return true
	}
	return false
}

func same(a, b Event) bool {
	if a.Account != "" || b.Account != "" {
		return a.Account != "" && a.Account == b.Account
	}
	return a.Subject != "" && (a.Subject == b.Subject || a.Subject == b.Previous || a.Previous != "" && (a.Previous == b.Subject || a.Previous == b.Previous))
}

// WindowStats は過去のリクエスト本体を蓄積しない。
type WindowStats struct {
	Current                Record
	failed, total, refused int
	reasons                map[string]int
	deleted                map[string]bool
}

func NewWindow(r Record) *WindowStats {
	return &WindowStats{Current: r, reasons: map[string]int{}, deleted: map[string]bool{}}
}

func (w *WindowStats) Add(h Record) {
	r := w.Current
	if h.Seq > r.Seq || !h.At.After(r.At.Add(-Window)) || h.At.After(r.At) {
		return
	}
	if h.Action == Login && h.Result == "credentials" {
		w.total++
		if same(r.Event, h.Event) {
			w.failed++
		}
	}
	if denied(h.Event) {
		w.refused++
		w.reasons[h.Result]++
	}
	if h.Action == Delete && h.Result == "success" && h.Account == r.Account && h.Target != "" {
		w.deleted[h.Target] = true
	}
}

// Decide は記録時刻で再現する。通知抑制は保存側で処理する。
func (w *WindowStats) Decide() Match {
	r := w.Current
	failed, total, refused := w.failed, w.total, w.refused
	reasons, deleted := w.reasons, w.deleted
	a := Match{Alert: Alert{At: r.At, Role: r.Role, Count: r.Amount}}
	switch {
	case r.Action == Login && r.Result == "credentials":
		if failed >= 5 {
			subject := r.Account
			if subject == "" {
				subject = r.Subject
			}
			a.Scopes = append(a.Scopes, "login:"+subject)
			a.Count = failed
		}
		if total >= 5 {
			a.Scopes = append(a.Scopes, "all")
			a.Count = total
		}
		if len(a.Scopes) > 0 {
			a.Kind = "failures"
			a.Details = fmt.Sprintf("同一識別子 %d件 / 全体 %d件", failed, total)
		}
	case r.Action == Login && r.Result == "success":
		a.Kind = "login"
		if failed >= 5 && r.Account != "" {
			a.Kind = "after_failure"
			a.Count = failed
		}
	case denied(r.Event) && refused >= 10:
		a.Kind = "denied"
		a.Count = refused
		a.Scopes = []string{"denied"}
		a.Details = fmt.Sprintf("未認証 %d / 無効 %d / 期限切れ %d / 権限 %d / Origin %d", reasons["missing_session"], reasons["invalid_session"], reasons["expired_session"], reasons["role"], reasons["origin"])
	case r.Action == Delete && r.Result == "success" && len(deleted) >= 5:
		a.Kind = "deletes"
		a.Count = len(deleted)
		a.Scopes = []string{"delete:" + r.Account}
	case r.Result == "success" && r.Phase == "start" && r.Action == Export:
		a.Kind = "export"
	case r.Result == "success" && r.Phase == "start" && r.Action == Contacts:
		a.Kind = "contacts"
	case r.Result == "success" && r.Action == Import:
		a.Kind = "import"
	}
	return a
}
