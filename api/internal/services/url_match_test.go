package services

import "testing"

func TestNormalizeUrl(t *testing.T) {
	cases := map[string]string{
		"https://www.Example.com/Page/":                     "example.com/page",
		"example.com":                                       "example.com",
		"http://example.com:80/a?utm_source=x&b=2&a=1#top":  "example.com/a?a=1&b=2",
		"https://example.com/indiranagar-bangalore?gclid=1": "example.com/indiranagar-bangalore",
		"https://example.com:8443/x":                        "example.com:8443/x",
		"  https://sub.example.com/x  ":                     "sub.example.com/x",
	}
	for in, want := range cases {
		got, err := NormalizeUrl(in)
		if err != nil || got != want {
			t.Errorf("NormalizeUrl(%q) = %q, %v; want %q", in, got, err, want)
		}
	}
}

func TestNormalizeUrlRejects(t *testing.T) {
	for _, in := range []string{"", "not a url", "ftp://example.com", "localhost", "https://.com", "javascript:alert(1)"} {
		if _, err := NormalizeUrl(in); err == nil {
			t.Errorf("NormalizeUrl(%q) should fail", in)
		}
	}
}

func TestCleanUrlAddsScheme(t *testing.T) {
	got, err := CleanUrl("example.com/a")
	if err != nil || got != "https://example.com/a" {
		t.Fatalf("CleanUrl = %q, %v", got, err)
	}
}

func TestMatchesTarget(t *testing.T) {
	page, _ := NormalizeUrl("https://example.com/indiranagar")
	domain, _ := NormalizeUrl("example.com")
	cases := []struct {
		target, link string
		want         bool
	}{
		{page, "https://www.example.com/indiranagar/", true},
		{page, "https://example.com/indiranagar?utm_medium=x", true},
		{page, "https://example.com/indiranagar-2", false},
		{page, "https://other.com/indiranagar", false},
		{domain, "https://www.example.com/any/page", true},
		{domain, "https://blog.example.com/", false},
		{page, "::bad::", false},
	}
	for _, tc := range cases {
		if got := MatchesTarget(tc.target, tc.link); got != tc.want {
			t.Errorf("MatchesTarget(%q, %q) = %v; want %v", tc.target, tc.link, got, tc.want)
		}
	}
}
