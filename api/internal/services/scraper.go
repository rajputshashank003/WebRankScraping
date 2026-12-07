package services

import (
	"context"
	"errors"
	"log"
	"sync"
	"time"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services/serp"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// scrapeLockID is the Postgres advisory lock that serializes run creation, so the global daily
// limit can't be overshot by two projects starting at the same moment.
const scrapeLockID = 4815162342

// keywordTimeout bounds the work for one keyword (up to 10 pages plus retries).
const keywordTimeout = 3 * time.Minute

var (
	ErrNotConfigured  = errors.New("scraping is not configured")
	ErrNoRows         = errors.New("project has no rows")
	ErrAlreadyScraped = errors.New("project was already scraped today")
	ErrRunInProgress  = errors.New("a scrape is already in progress")
	ErrDailyLimit     = errors.New("daily row check limit reached")
	ErrNothingToRetry = errors.New("no failed rows to retry")
)

// newProvider is a variable so tests can swap in a fake SERP provider.
var newProvider = func() serp.Provider { return serp.NewSerper(config.SerperAPIKey, config.SerperEndpoint) }

// runMode says which rows a run execution processes.
type runMode int

const (
	modeFresh       runMode = iota // a new run: every row
	modeResume                     // after a restart: rows without a result yet
	modeRetryFailed                // retry button: rows whose result failed
)

// StartScrape creates today's run for a project and processes it in the background.
// The unique (project_id, run_date) index makes "once per day" hold even for simultaneous clicks.
func StartScrape(projectID uint) (*models.ScrapeRun, error) {
	if config.SerperAPIKey == "" {
		return nil, ErrNotConfigured
	}

	var rowCount int64
	database.DB.Model(&models.TrackedUrl{}).Where("project_id = ?", projectID).Count(&rowCount)
	if rowCount == 0 {
		return nil, ErrNoRows
	}

	today := Today()
	now := time.Now()
	run := models.ScrapeRun{ProjectID: projectID, RunDate: today, Status: models.RunStatusRunning, Total: int(rowCount), StartedAt: now}

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("SELECT pg_advisory_xact_lock(?)", scrapeLockID).Error; err != nil {
			return err
		}

		var latest models.ScrapeRun
		tx.Where("project_id = ?", projectID).Order("run_date desc").Limit(1).Find(&latest)
		if latest.ID != 0 && latest.Status == models.RunStatusRunning {
			return ErrRunInProgress
		}
		if latest.ID != 0 && latest.RunDate == today {
			return ErrAlreadyScraped
		}

		var used int64
		tx.Model(&models.ScrapeRun{}).Where("run_date = ?", today).Select("COALESCE(SUM(total), 0)").Scan(&used)
		if int(used)+int(rowCount) > config.DailyRowCheckLimit {
			return ErrDailyLimit
		}

		if err := tx.Create(&run).Error; err != nil {
			if errors.Is(err, gorm.ErrDuplicatedKey) {
				return ErrAlreadyScraped
			}
			return err
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	go executeRun(run.ID, modeFresh)
	return &run, nil
}

// RetryFailedRows re-runs only the failed rows of today's run. It is not a second scrape:
// the run and its date column stay the same.
func RetryFailedRows(projectID uint) (*models.ScrapeRun, error) {
	if config.SerperAPIKey == "" {
		return nil, ErrNotConfigured
	}
	today := Today()

	var run models.ScrapeRun
	database.DB.Where("project_id = ? AND run_date = ?", projectID, today).Limit(1).Find(&run)
	if run.ID == 0 || run.Failed == 0 {
		return nil, ErrNothingToRetry
	}

	// Flip to running only if it isn't already, so two clicks can't start two retries
	res := database.DB.Model(&models.ScrapeRun{}).
		Where("id = ? AND status <> ?", run.ID, models.RunStatusRunning).
		UpdateColumns(map[string]interface{}{"status": models.RunStatusRunning, "error": "", "finished_at": nil})
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, ErrRunInProgress
	}

	run.Status = models.RunStatusRunning
	go executeRun(run.ID, modeRetryFailed)
	return &run, nil
}

// ResumeInterruptedRuns continues runs left "running" by a restart (Render's free tier sleeps and
// redeploys). A run from an earlier day is closed instead: today's Google results must not be
// written into yesterday's column.
func ResumeInterruptedRuns() {
	var runs []models.ScrapeRun
	database.DB.Where("status = ?", models.RunStatusRunning).Find(&runs)
	today := Today()
	for _, run := range runs {
		if run.RunDate == today && config.SerperAPIKey != "" {
			log.Printf("[SCRAPER] Resuming interrupted run %d (project %d)\n", run.ID, run.ProjectID)
			go executeRun(run.ID, modeResume)
			continue
		}
		log.Printf("[SCRAPER] Closing stale run %d from %s\n", run.ID, run.RunDate)
		finalizeRun(run.ID, "The scrape was interrupted before it finished.")
	}
}

// executeRun processes a run's rows with a small worker pool, grouping rows by keyword so each
// keyword's result pages are fetched once.
func executeRun(runID uint, mode runMode) {
	defer func() {
		if r := recover(); r != nil {
			log.Printf("[SCRAPER] Panic recovered in run %d: %v\n", runID, r)
			finalizeRun(runID, "The scrape stopped because of an internal error.")
		}
	}()

	var run models.ScrapeRun
	if err := database.DB.First(&run, runID).Error; err != nil {
		log.Printf("[SCRAPER] Run %d not found: %v\n", runID, err)
		return
	}

	rows, err := pendingRows(run, mode)
	if err != nil {
		log.Printf("[SCRAPER] Run %d: failed to load rows: %v\n", runID, err)
		finalizeRun(runID, "The scrape could not load its rows.")
		return
	}
	if mode != modeFresh {
		recountRun(runID) // retry/resume: progress starts from what's already stored
	}

	groups := map[string][]models.TrackedUrl{}
	var order []string
	for _, r := range rows {
		key := QueryKey(r.Keyword)
		if _, ok := groups[key]; !ok {
			order = append(order, key)
		}
		groups[key] = append(groups[key], r)
	}

	provider := newProvider()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	var (
		authFailed bool
		mu         sync.Mutex
		wg         sync.WaitGroup
	)
	jobs := make(chan []models.TrackedUrl)
	for w := 0; w < config.ScrapeConcurrency; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for group := range jobs {
				err := scrapeKeywordGroup(ctx, provider, run, group)
				if errors.Is(err, serp.ErrAuth) {
					mu.Lock()
					authFailed = true
					mu.Unlock()
					cancel() // no point calling the API again for the remaining rows
				}
			}
		}()
	}
	for _, key := range order {
		jobs <- groups[key]
	}
	close(jobs)
	wg.Wait()

	message := ""
	if authFailed {
		message = "The SERP API key was rejected or has no credits left."
		markUnfinishedFailed(run, message)
	}
	finalizeRun(runID, message)
}

// scrapeKeywordGroup ranks every row that shares one keyword and stores their results.
func scrapeKeywordGroup(ctx context.Context, provider serp.Provider, run models.ScrapeRun, group []models.TrackedUrl) error {
	if ctx.Err() != nil {
		saveResults(run, group, nil, "Skipped: the scrape was stopped.", 0)
		return ctx.Err()
	}

	targets := make([]string, 0, len(group))
	for _, r := range group {
		targets = append(targets, r.NormalizedUrl)
	}

	keywordCtx, cancel := context.WithTimeout(ctx, keywordTimeout)
	defer cancel()
	outcomes, credits, err := RankTargets(keywordCtx, cachedPageFetcher(provider, group[0].Keyword, run.RunDate), targets, config.SerpMaxResults)
	if err != nil {
		log.Printf("[SCRAPER] Run %d keyword %q failed: %v\n", run.ID, group[0].Keyword, err)
		saveResults(run, group, nil, "Google results could not be fetched.", credits)
		return err
	}
	saveResults(run, group, outcomes, "", credits)
	return nil
}

// saveResults upserts one result per row for the run's date and advances the run's progress.
// outcomes == nil stores every row of the group as failed with errMessage.
func saveResults(run models.ScrapeRun, group []models.TrackedUrl, outcomes map[string]RankOutcome, errMessage string, credits int) {
	results := make([]models.RankResult, 0, len(group))
	for _, r := range group {
		result := models.RankResult{TrackedUrlID: r.ID, ScrapeRunID: run.ID, RankDate: run.RunDate, Status: models.RankStatusFailed, Error: errMessage}
		if outcome, ok := outcomes[r.NormalizedUrl]; ok {
			result.Rank, result.Status, result.MatchedUrl, result.Error = outcome.Rank, outcome.Status, outcome.MatchedUrl, ""
		}
		results = append(results, result)
	}

	err := database.DB.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "tracked_url_id"}, {Name: "rank_date"}},
		DoUpdates: clause.AssignmentColumns([]string{"scrape_run_id", "rank", "status", "matched_url", "error", "updated_at", "deleted_at"}),
	}).Create(&results).Error
	if err != nil {
		log.Printf("[SCRAPER] Run %d: failed to save results: %v\n", run.ID, err)
		return
	}

	database.DB.Model(&models.ScrapeRun{}).Where("id = ?", run.ID).UpdateColumns(map[string]interface{}{
		"done":         gorm.Expr("LEAST(done + ?, total)", len(group)),
		"credits_used": gorm.Expr("credits_used + ?", credits),
	})
}

// pendingRows returns the rows a run execution must process for its mode.
func pendingRows(run models.ScrapeRun, mode runMode) ([]models.TrackedUrl, error) {
	var rows []models.TrackedUrl
	query := database.DB.Where("project_id = ?", run.ProjectID).Order("position asc")
	switch mode {
	case modeResume:
		query = query.Where("id NOT IN (?)", database.DB.Model(&models.RankResult{}).Select("tracked_url_id").Where("rank_date = ?", run.RunDate))
	case modeRetryFailed:
		query = query.Where("id IN (?)", database.DB.Model(&models.RankResult{}).Select("tracked_url_id").Where("rank_date = ? AND status = ?", run.RunDate, models.RankStatusFailed))
	}
	return rows, query.Find(&rows).Error
}

// markUnfinishedFailed stores a failed result for every row of the run that has none yet.
func markUnfinishedFailed(run models.ScrapeRun, message string) {
	rows, err := pendingRows(run, modeResume)
	if err != nil || len(rows) == 0 {
		return
	}
	saveResults(run, rows, nil, message, 0)
}

// recountRun recomputes done/failed from the stored results, which are the source of truth.
func recountRun(runID uint) (done, failed int) {
	var run models.ScrapeRun
	if err := database.DB.First(&run, runID).Error; err != nil {
		return 0, 0
	}
	var counts struct {
		Done   int
		Failed int
	}
	database.DB.Table("rank_results r").
		Select("count(*) AS done, count(*) FILTER (WHERE r.status = ?) AS failed", models.RankStatusFailed).
		Joins("JOIN tracked_urls t ON t.id = r.tracked_url_id AND t.deleted_at IS NULL").
		Where("t.project_id = ? AND r.rank_date = ? AND r.deleted_at IS NULL", run.ProjectID, run.RunDate).
		Scan(&counts)
	database.DB.Model(&models.ScrapeRun{}).Where("id = ?", runID).
		UpdateColumns(map[string]interface{}{"done": counts.Done, "failed": counts.Failed})
	return counts.Done, counts.Failed
}

// finalizeRun sets the final status from the stored results: completed (no failures),
// failed (nothing succeeded) or partial.
func finalizeRun(runID uint, message string) {
	done, failed := recountRun(runID)
	var run models.ScrapeRun
	if err := database.DB.First(&run, runID).Error; err != nil {
		return
	}

	status := models.RunStatusCompleted
	switch {
	case done == 0 || failed >= run.Total:
		status = models.RunStatusFailed
	case failed > 0 || done < run.Total:
		status = models.RunStatusPartial
	}
	if message == "" && status == models.RunStatusFailed {
		message = "No ranks could be fetched."
	}

	now := time.Now()
	database.DB.Model(&models.ScrapeRun{}).Where("id = ?", runID).UpdateColumns(map[string]interface{}{
		"status":      status,
		"error":       message,
		"finished_at": &now,
	})
	log.Printf("[SCRAPER] Run %d finished: %s (%d done, %d failed)\n", runID, status, done, failed)
}
