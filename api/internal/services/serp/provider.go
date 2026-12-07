// Package serp fetches Google organic results from a SERP API provider.
// The rest of the app depends only on Provider, so the vendor can be swapped later.
package serp

import (
	"context"
	"errors"
)

// PageSize is how many organic results one provider page holds.
const PageSize = 10

var (
	// ErrAuth means the API key is wrong or the account is out of credits: retrying won't help,
	// so the whole run stops instead of spending time on every remaining row.
	ErrAuth = errors.New("serp provider rejected the API key or has no credits left")
	// ErrTemporary is a timeout, rate limit or server error that may succeed on retry.
	ErrTemporary = errors.New("serp provider is temporarily unavailable")
	// ErrBadResponse means the provider answered with something we couldn't read.
	ErrBadResponse = errors.New("serp provider returned an unexpected response")
)

// Query describes one Google search.
type Query struct {
	Keyword  string
	Country  string // e.g. "in"
	Language string // e.g. "en"
	Page     int    // 1-based
}

// Page is one page of organic result links in Google order.
type Page struct {
	Links   []string
	Credits int // credits the provider charged for this call
}

// Provider fetches one page of Google organic results.
type Provider interface {
	SearchPage(ctx context.Context, q Query) (Page, error)
}
