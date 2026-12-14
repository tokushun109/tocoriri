package slack

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

type SecurityNotifier struct {
	URL, Environment string
	Client           *http.Client
}

func NewSecurityNotifier(url, env string) *SecurityNotifier {
	return &SecurityNotifier{url, env, &http.Client{Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
}

var labels = map[string]string{
	"login":         "ログイン成功",
	"after_failure": "要確認・連続失敗後にログイン成功（失敗件数）",
	"failures":      "要確認・ログイン失敗の増加",
	"contacts":      "問い合わせ一覧の提供開始",
	"export":        "商品CSVの出力開始",
	"import":        "商品CSVの取込完了（商品数）",
	"deletes":       "要確認・商品削除の増加",
	"denied":        "要確認・管理操作へのアクセス拒否の増加",
}

// Send はエラー本文や送信先を返さず、再試行可能な失敗のみ待ち時間を返す。
func (n *SecurityNotifier) Send(ctx context.Context, a audit.Alert) (string, time.Duration) {
	role := a.Role
	if role == "" || a.Kind == "failures" || a.Kind == "denied" {
		role = "未判別"
	}
	text := fmt.Sprintf("【%s】%s\n%s JST・%d件 %s\n権限 %s・経路未判別・通知ID %s", n.Environment, labels[a.Kind], a.At.In(time.FixedZone("JST", 9*3600)).Format("2006-01-02 15:04:05"), a.Count, a.Details, role, a.ID)
	if time.Since(a.At) > time.Minute {
		text += "（遅延あり）"
	}
	b, _ := json.Marshal(map[string]string{"text": text})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, n.URL, bytes.NewReader(b))
	if err != nil {
		return "configuration", 0
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := n.Client.Do(req)
	if err != nil {
		return "transport", time.Second
	}
	defer resp.Body.Close()
	if resp.StatusCode == 429 {
		seconds, err := strconv.ParseInt(resp.Header.Get("Retry-After"), 10, 32)
		if err != nil || seconds < 1 {
			seconds = 60
		}
		return "rate_limit", time.Duration(seconds) * time.Second
	}
	if resp.StatusCode >= 500 || resp.StatusCode == 408 {
		return "temporary", time.Second
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 64))
	if resp.StatusCode == 200 && err == nil && string(bytes.TrimSpace(body)) == "ok" {
		return "", 0
	}
	return "rejected", 0
}
