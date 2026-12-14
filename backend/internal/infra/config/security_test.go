package config

import (
	"strings"
	"testing"
)

func TestSecuritySettings(t *testing.T) {
	for _, env := range []string{"development", "production"} {
		t.Run(env, func(t *testing.T) {
			t.Setenv("ENV", env)
			for _, s := range []string{"AUDIT_ENABLED", "ALERTS_ENABLED", "AUDIT_HMAC_KEY", "AUDIT_PREVIOUS_HMAC_KEY", "MONITOR_TOKEN", "SLACK_WEBHOOK_URL"} {
				t.Setenv("SECURITY_"+s, "")
			}
			expect := func(ok bool) {
				t.Helper()
				_, err := loadSecurity()
				if (err == nil) != ok {
					t.Fatal("unexpected result")
				}
			}
			expect(true)
			t.Setenv("SECURITY_ALERTS_ENABLED", "true")
			expect(false)
			t.Setenv("SECURITY_AUDIT_ENABLED", "true")
			expect(false)
			t.Setenv("SECURITY_AUDIT_HMAC_KEY", strings.Repeat("a", 32))
			t.Setenv("SECURITY_MONITOR_TOKEN", strings.Repeat("b", 32))
			expect(false)
			t.Setenv("SECURITY_SLACK_WEBHOOK_URL", "https://example.invalid/services/test")
			expect(false)
			t.Setenv("SECURITY_SLACK_WEBHOOK_URL", "https://hooks.slack.com/services/test/demo/fixture")
			expect(true)
			t.Setenv("CONTACT_SLACK_WEBHOOK_URL", "https://hooks.slack.com/services/test/demo/fixture")
			expect(false)
		})
	}
}
