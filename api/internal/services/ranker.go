package services

import (
	"context"
	"errors"
	"strings"
	"time"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services/serp"

	"gorm.io/gorm/clause"
)

// retryDelay is the pause before the single retry of a temporary provider failure.
var retryDelay = 2 * time.Second

// RankOutcome is the result for one tracked URL.
type RankOutcome struct {
	Rank       int
	Status     string
	MatchedUrl string
}

// PageFetcher returns the organic links of one 1-based result page and the credits it cost.
type PageFetcher func(ctx context.Context, page int) (links []string, credits int, err error)

// RankTargets walks Google result pages for one keyword until every target URL is found or
// maxResults positions were checked, so a keyword shared by several rows is searched only once.
// Positions count organic results across pages. Targets not found get maxResults+1 (e.g. 101),
// the "not in top N" convention of the team's sheet.
func RankTargets(ctx context.Context, fetch PageFetcher, targets []string, maxResults int) (map[string]RankOutcome, int, error) {
	targets = uniqueStrings(targets) // an uploaded sheet may list the same keyword + URL twice
	outcomes := make(map[string]RankOutcome, len(targets))
	credits := 0
	position := 0
	maxPages := (maxResults + serp.PageSize - 1) / serp.PageSize

	for page := 1; page <= maxPages && len(outcomes) < len(targets); page++ {
		links, cost, err := fetch(ctx, page)
		credits += cost
		if err != nil {
			return outcomes, credits, err
		}
		for _, link := range links {
			position++
			if position > maxResults {
				break
			}
			for _, target := range targets {
				if _, done := outcomes[target]; done {
					continue
				}
				if MatchesTarget(target, link) {
					outcomes[target] = RankOutcome{Rank: position, Status: models.RankStatusFound, MatchedUrl: link}
				}
			}
		}
		if len(links) == 0 || position >= maxResults {
			break // Google has no more results for this keyword, or we reached the depth limit
		}
	}

	for _, target := range targets {
		if _, done := outcomes[target]; !done {
			outcomes[target] = RankOutcome{Rank: maxResults + 1, Status: models.RankStatusNotFound}
		}
	}
	return outcomes, credits, nil
}

// QueryKey is the cache/grouping key of a keyword: lowercase with single spaces.
func QueryKey(keyword string) string {
	return strings.ToLower(CleanKeyword(keyword))
}

// cachedPageFetcher returns a PageFetcher for one keyword on one date that reads the day's
// SerpCache first, calls the provider on a miss (retrying a temporary failure once) and stores
// the page. A cache hit costs no credits.
func cachedPageFetcher(provider serp.Provider, keyword, date string) PageFetcher {
	key := QueryKey(keyword)
	return func(ctx context.Context, page int) ([]string, int, error) {
		var cached models.SerpCache
		database.DB.Where("query = ? AND country = ? AND language = ? AND device = ? AND date = ? AND page = ?",
			key, config.SerpCountry, config.SerpLanguage, models.DeviceDesktop, date, page).Limit(1).Find(&cached)
		if cached.ID != 0 {
			return cached.Links, 0, nil
		}

		q := serp.Query{Keyword: CleanKeyword(keyword), Country: config.SerpCountry, Language: config.SerpLanguage, Page: page}
		result, err := provider.SearchPage(ctx, q)
		if errors.Is(err, serp.ErrTemporary) {
			select {
			case <-ctx.Done():
				return nil, 0, ctx.Err()
			case <-time.After(retryDelay):
			}
			result, err = provider.SearchPage(ctx, q)
		}
		if err != nil {
			return nil, 0, err
		}

		// Two runs may fetch the same page at once; the first insert wins, the other is ignored
		database.DB.Clauses(clause.OnConflict{DoNothing: true}).Create(&models.SerpCache{
			Query: key, Country: config.SerpCountry, Language: config.SerpLanguage, Device: models.DeviceDesktop,
			Date: date, Page: page, Links: models.StringArray(result.Links),
		})
		return result.Links, result.Credits, nil
	}
}

func uniqueStrings(in []string) []string {
	seen := make(map[string]bool, len(in))
	out := make([]string, 0, len(in))
	for _, s := range in {
		if !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	return out
}
