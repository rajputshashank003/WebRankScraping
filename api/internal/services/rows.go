package services

import (
	"errors"
	"strings"
	"unicode/utf8"
)

const (
	MaxKeywordLength = 200
	MaxUrlLength     = 2000
)

var (
	ErrKeywordRequired = errors.New("keyword is required")
	ErrKeywordTooLong  = errors.New("keyword is too long (max 200 characters)")
	ErrUrlRequired     = errors.New("url is required")
	ErrUrlTooLong      = errors.New("url is too long")
	ErrNegativeVolume  = errors.New("search volume cannot be negative")
)

// CleanRow is a validated keyword + URL row, ready to store.
type CleanRow struct {
	Keyword       string
	Url           string
	NormalizedUrl string
	SearchVolume  *int64
}

// CleanKeyword collapses whitespace and line breaks (sheet cells often wrap, e.g. "Dwarka Mor Del\nhi").
func CleanKeyword(raw string) string {
	return strings.Join(strings.Fields(raw), " ")
}

// ValidateRow cleans and validates one keyword + URL row. Used by manual entry and sheet import,
// so both paths store rows the same way.
func ValidateRow(keyword, rawUrl string, volume *int64) (CleanRow, error) {
	keyword = CleanKeyword(keyword)
	if keyword == "" {
		return CleanRow{}, ErrKeywordRequired
	}
	if utf8.RuneCountInString(keyword) > MaxKeywordLength {
		return CleanRow{}, ErrKeywordTooLong
	}
	rawUrl = strings.TrimSpace(rawUrl)
	if rawUrl == "" {
		return CleanRow{}, ErrUrlRequired
	}
	if len(rawUrl) > MaxUrlLength {
		return CleanRow{}, ErrUrlTooLong
	}
	cleanUrl, err := CleanUrl(rawUrl)
	if err != nil {
		return CleanRow{}, err
	}
	normalized, err := NormalizeUrl(rawUrl)
	if err != nil {
		return CleanRow{}, err
	}
	if volume != nil && *volume < 0 {
		return CleanRow{}, ErrNegativeVolume
	}
	return CleanRow{Keyword: keyword, Url: cleanUrl, NormalizedUrl: normalized, SearchVolume: volume}, nil
}

// RowKey identifies a row for duplicate checks: same keyword (any case) + same normalized URL.
func RowKey(keyword, normalizedUrl string) string {
	return strings.ToLower(keyword) + "|" + normalizedUrl
}
