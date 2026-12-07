package serp

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

func newTestSerper(t *testing.T, h http.HandlerFunc) *Serper {
	t.Helper()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	s := NewSerper("test-key", srv.URL)
	return s
}

func TestSerperSearchPage(t *testing.T) {
	s := newTestSerper(t, func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-API-KEY") != "test-key" {
			t.Errorf("missing api key header")
		}
		var body serperRequest
		json.NewDecoder(r.Body).Decode(&body)
		if body.Q != "powai mumbai" || body.Gl != "in" || body.Hl != "en" || body.Page != 2 || body.Num != 10 {
			t.Errorf("unexpected request %+v", body)
		}
		w.Write([]byte(`{"organic":[{"link":"https://a.com"},{"link":""},{"link":"https://b.com"}],"credits":1}`))
	})
	page, err := s.SearchPage(context.Background(), Query{Keyword: "powai mumbai", Country: "in", Language: "en", Page: 2})
	if err != nil || len(page.Links) != 2 || page.Credits != 1 {
		t.Fatalf("page = %+v, err = %v", page, err)
	}
}

func TestSerperErrors(t *testing.T) {
	cases := map[int]error{401: ErrAuth, 403: ErrAuth, 402: ErrAuth, 429: ErrTemporary, 503: ErrTemporary, 400: ErrBadResponse}
	for status, want := range cases {
		s := newTestSerper(t, func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(status) })
		if _, err := s.SearchPage(context.Background(), Query{Keyword: "x", Page: 1}); !errors.Is(err, want) {
			t.Errorf("status %d: err = %v, want %v", status, err, want)
		}
	}
	s := newTestSerper(t, func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("not json")) })
	if _, err := s.SearchPage(context.Background(), Query{Keyword: "x", Page: 1}); !errors.Is(err, ErrBadResponse) {
		t.Errorf("bad json: %v", err)
	}
}
