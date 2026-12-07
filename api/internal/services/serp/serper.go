package serp

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

const (
	serperEndpoint = "https://google.serper.dev/search"
	requestTimeout = 20 * time.Second
	maxBodyBytes   = 2 << 20
)

// Serper calls the Serper.dev Google Search API.
type Serper struct {
	apiKey   string
	endpoint string
	client   *http.Client
}

// NewSerper creates a Serper client. An empty endpoint uses Serper's public API; a custom one is
// only for local testing against a mock server.
func NewSerper(apiKey, endpoint string) *Serper {
	if endpoint == "" {
		endpoint = serperEndpoint
	}
	return &Serper{apiKey: apiKey, endpoint: endpoint, client: &http.Client{Timeout: requestTimeout}}
}

type serperRequest struct {
	Q    string `json:"q"`
	Gl   string `json:"gl"`
	Hl   string `json:"hl"`
	Num  int    `json:"num"`
	Page int    `json:"page"`
}

type serperResponse struct {
	Organic []struct {
		Link string `json:"link"`
	} `json:"organic"`
	Credits int `json:"credits"`
}

// SearchPage fetches one page of 10 organic results. The API key is sent only in the header
// and never logged.
func (s *Serper) SearchPage(ctx context.Context, q Query) (Page, error) {
	body, _ := json.Marshal(serperRequest{Q: q.Keyword, Gl: q.Country, Hl: q.Language, Num: PageSize, Page: q.Page})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.endpoint, bytes.NewReader(body))
	if err != nil {
		return Page{}, err
	}
	req.Header.Set("X-API-KEY", s.apiKey)
	req.Header.Set("Content-Type", "application/json")

	res, err := s.client.Do(req)
	if err != nil {
		if ctx.Err() != nil {
			return Page{}, ctx.Err()
		}
		return Page{}, fmt.Errorf("%w: %v", ErrTemporary, err)
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(res.Body, maxBodyBytes))
	if err != nil {
		return Page{}, fmt.Errorf("%w: %v", ErrTemporary, err)
	}

	switch {
	case res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden || res.StatusCode == http.StatusPaymentRequired:
		return Page{}, ErrAuth
	case res.StatusCode == http.StatusTooManyRequests || res.StatusCode >= 500:
		return Page{}, fmt.Errorf("%w: status %d", ErrTemporary, res.StatusCode)
	case res.StatusCode != http.StatusOK:
		return Page{}, fmt.Errorf("%w: status %d", ErrBadResponse, res.StatusCode)
	}

	var parsed serperResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return Page{}, fmt.Errorf("%w: %v", ErrBadResponse, err)
	}
	page := Page{Links: make([]string, 0, len(parsed.Organic)), Credits: parsed.Credits}
	if page.Credits <= 0 {
		page.Credits = 1
	}
	for _, o := range parsed.Organic {
		if o.Link != "" {
			page.Links = append(page.Links, o.Link)
		}
	}
	return page, nil
}
