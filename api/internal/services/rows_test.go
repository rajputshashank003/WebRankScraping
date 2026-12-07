package services

import (
	"errors"
	"strings"
	"testing"
)

func TestValidateRow(t *testing.T) {
	vol := int64(823000)
	row, err := ValidateRow("  Dwarka Mor Del\nhi ", "example.com/dwarka", &vol)
	if err != nil {
		t.Fatal(err)
	}
	if row.Keyword != "Dwarka Mor Del hi" || row.Url != "https://example.com/dwarka" || row.NormalizedUrl != "example.com/dwarka" || *row.SearchVolume != vol {
		t.Fatalf("unexpected row %+v", row)
	}
}

func TestValidateRowErrors(t *testing.T) {
	neg := int64(-1)
	cases := []struct {
		keyword, url string
		vol          *int64
		want         error
	}{
		{"", "example.com", nil, ErrKeywordRequired},
		{strings.Repeat("a", 201), "example.com", nil, ErrKeywordTooLong},
		{"k", " ", nil, ErrUrlRequired},
		{"k", "nope", nil, ErrInvalidUrl},
		{"k", "example.com", &neg, ErrNegativeVolume},
	}
	for _, tc := range cases {
		if _, err := ValidateRow(tc.keyword, tc.url, tc.vol); !errors.Is(err, tc.want) {
			t.Errorf("ValidateRow(%q, %q) error = %v; want %v", tc.keyword, tc.url, err, tc.want)
		}
	}
}

func TestRowKeyIgnoresKeywordCase(t *testing.T) {
	if RowKey("Powai Mumbai", "a.com/x") != RowKey("powai mumbai", "a.com/x") {
		t.Fatal("RowKey should be case-insensitive on keyword")
	}
}
