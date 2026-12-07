package services

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"serptrail/internal/models"
)

// fakePages serves `total` organic results 10 per page; result n links to https://site<n>.com/p.
func fakePages(total int, calls *int) PageFetcher {
	return func(ctx context.Context, page int) ([]string, int, error) {
		*calls++
		var links []string
		for i := (page-1)*10 + 1; i <= page*10 && i <= total; i++ {
			links = append(links, fmt.Sprintf("https://site%d.com/p", i))
		}
		return links, 1, nil
	}
}

func norm(t *testing.T, raw string) string {
	t.Helper()
	n, err := NormalizeUrl(raw)
	if err != nil {
		t.Fatal(err)
	}
	return n
}

func TestRankTargetsStopsWhenAllFound(t *testing.T) {
	calls := 0
	a, b := norm(t, "site3.com/p"), norm(t, "https://www.site24.com/p/")
	out, credits, err := RankTargets(context.Background(), fakePages(100, &calls), []string{a, b, a}, 100)
	if err != nil {
		t.Fatal(err)
	}
	if out[a].Rank != 3 || out[a].Status != models.RankStatusFound || out[b].Rank != 24 {
		t.Fatalf("outcomes = %+v", out)
	}
	if calls != 3 || credits != 3 {
		t.Fatalf("calls = %d credits = %d; want 3 pages", calls, credits)
	}
}

func TestRankTargetsNotFound(t *testing.T) {
	calls := 0
	target := norm(t, "missing.com/p")
	out, _, err := RankTargets(context.Background(), fakePages(100, &calls), []string{target}, 100)
	if err != nil || out[target].Rank != 101 || out[target].Status != models.RankStatusNotFound || calls != 10 {
		t.Fatalf("out = %+v err = %v calls = %d", out, err, calls)
	}
}

func TestRankTargetsDepthAndShortResults(t *testing.T) {
	calls := 0
	target := norm(t, "site15.com/p")
	out, _, _ := RankTargets(context.Background(), fakePages(100, &calls), []string{target}, 10)
	if out[target].Rank != 11 || out[target].Status != models.RankStatusNotFound || calls != 1 {
		t.Fatalf("depth 10: out = %+v calls = %d", out, calls)
	}

	calls = 0
	out, _, _ = RankTargets(context.Background(), fakePages(25, &calls), []string{norm(t, "x.com")}, 100)
	if calls != 4 { // pages 1-3 have results, page 4 is empty → stop
		t.Fatalf("calls = %d; want 4", calls)
	}
}

func TestRankTargetsError(t *testing.T) {
	boom := errors.New("boom")
	fetch := func(ctx context.Context, page int) ([]string, int, error) { return nil, 0, boom }
	if _, _, err := RankTargets(context.Background(), fetch, []string{"a.com"}, 100); !errors.Is(err, boom) {
		t.Fatalf("err = %v", err)
	}
}
