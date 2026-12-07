package services

import (
	"errors"
	"net/url"
	"sort"
	"strings"
)

var (
	ErrInvalidUrl = errors.New("invalid url")
)

// trackingParams are dropped before comparing URLs; they never change which page is shown.
var trackingParams = map[string]bool{"gclid": true, "fbclid": true, "msclkid": true, "ref": true, "srsltid": true}

// CleanUrl validates a user-supplied URL and returns it with a scheme (https:// is added when missing).
func CleanUrl(raw string) (string, error) {
	u, err := parseWebUrl(raw)
	if err != nil {
		return "", err
	}
	return u.String(), nil
}

// NormalizeUrl reduces a URL to the form used for matching and duplicate checks:
// lowercase host without "www." or default ports, lowercase path without trailing slash,
// no scheme, no fragment, no tracking params, remaining query params sorted.
// "https://www.Site.com/Page/?utm_source=x" → "site.com/page".
func NormalizeUrl(raw string) (string, error) {
	u, err := parseWebUrl(raw)
	if err != nil {
		return "", err
	}

	host := strings.TrimPrefix(strings.ToLower(u.Hostname()), "www.")
	if port := u.Port(); port != "" && port != "80" && port != "443" {
		host += ":" + port
	}

	path := strings.TrimRight(strings.ToLower(u.Path), "/")

	query := u.Query()
	keys := make([]string, 0, len(query))
	for k := range query {
		lk := strings.ToLower(k)
		if strings.HasPrefix(lk, "utm_") || trackingParams[lk] {
			continue
		}
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var parts []string
	for _, k := range keys {
		for _, v := range query[k] {
			parts = append(parts, url.QueryEscape(k)+"="+url.QueryEscape(v))
		}
	}

	out := host + path
	if len(parts) > 0 {
		out += "?" + strings.Join(parts, "&")
	}
	return out, nil
}

// MatchesTarget reports whether a Google result link is the tracked URL.
// A target without a path (just a domain) matches any page on that domain;
// a target with a path matches only that exact page.
func MatchesTarget(normalizedTarget, resultLink string) bool {
	normalizedResult, err := NormalizeUrl(resultLink)
	if err != nil {
		return false
	}
	if !strings.ContainsAny(normalizedTarget, "/?") {
		return hostOf(normalizedResult) == normalizedTarget
	}
	return normalizedResult == normalizedTarget
}

func hostOf(normalized string) string {
	if i := strings.IndexAny(normalized, "/?"); i >= 0 {
		return normalized[:i]
	}
	return normalized
}

func parseWebUrl(raw string) (*url.URL, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" || strings.ContainsAny(raw, " \t\n") {
		return nil, ErrInvalidUrl
	}
	if !strings.Contains(raw, "://") {
		raw = "https://" + raw
	}
	u, err := url.Parse(raw)
	if err != nil {
		return nil, ErrInvalidUrl
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return nil, ErrInvalidUrl
	}
	host := u.Hostname()
	if host == "" || !strings.Contains(host, ".") || strings.HasPrefix(host, ".") || strings.HasSuffix(host, ".") {
		return nil, ErrInvalidUrl
	}
	u.Scheme = strings.ToLower(u.Scheme)
	u.Host = strings.ToLower(u.Host)
	return u, nil
}
