package config

import (
	"errors"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
)

type Security struct {
	Enabled, Alerts                      bool
	Key, Previous, Webhook, MonitorToken string
}

func loadSecurity() (Security, error) {
	var c Security
	var err error
	c.Enabled, err = strconv.ParseBool(getEnv("SECURITY_AUDIT_ENABLED", "false"))
	if err != nil {
		return c, errors.New("invalid SECURITY_AUDIT_ENABLED")
	}
	c.Alerts, err = strconv.ParseBool(getEnv("SECURITY_ALERTS_ENABLED", "false"))
	if err != nil || c.Alerts && !c.Enabled {
		return c, errors.New("invalid SECURITY_ALERTS_ENABLED")
	}
	if !c.Enabled {
		return c, nil
	}
	c.Key = os.Getenv("SECURITY_AUDIT_HMAC_KEY")
	c.Previous = os.Getenv("SECURITY_AUDIT_PREVIOUS_HMAC_KEY")
	c.MonitorToken = os.Getenv("SECURITY_MONITOR_TOKEN")
	if len(strings.TrimSpace(c.Key)) < 32 || len(strings.TrimSpace(c.MonitorToken)) < 32 || c.Key == c.MonitorToken || c.Previous != "" && (len(strings.TrimSpace(c.Previous)) < 32 || c.Previous == c.Key || c.Previous == c.MonitorToken) {
		return c, errors.New("invalid audit keys or monitor token")
	}
	if c.Alerts {
		c.Webhook = os.Getenv("SECURITY_SLACK_WEBHOOK_URL")
		u, err := url.Parse(c.Webhook)
		validPath := regexp.MustCompile(`^/services/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+$`)
		if err != nil || u.Scheme != "https" || u.Host != "hooks.slack.com" || u.User != nil ||
			u.RawQuery != "" || u.Fragment != "" || u.RawPath != "" || !validPath.MatchString(u.Path) ||
			c.Webhook == strings.TrimSpace(os.Getenv("CONTACT_SLACK_WEBHOOK_URL")) ||
			!regexp.MustCompile("^[a-zA-Z0-9_-]{1,32}$").MatchString(getEnv("ENV", "local")) {
			return c, errors.New("invalid security webhook or environment")
		}
	}
	return c, nil
}
