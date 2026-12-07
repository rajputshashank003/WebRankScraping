package services

import (
	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
)

// Reasons Scrape Now is unavailable; the client maps each code to a message.
const (
	BlockReasonInProgress     = "in_progress"
	BlockReasonAlreadyScraped = "already_scraped"
	BlockReasonNoRows         = "no_rows"
	BlockReasonNotConfigured  = "not_configured"
	BlockReasonDailyLimit     = "daily_limit"
)

// ScrapeState tells the project page whether Scrape Now / Retry failed can be clicked, and why not.
type ScrapeState struct {
	Today          string            `json:"today"`
	LatestRun      *models.ScrapeRun `json:"latest_run"`
	CanScrape      bool              `json:"can_scrape"`
	BlockReason    string            `json:"block_reason"`
	CanRetryFailed bool              `json:"can_retry_failed"`
	DailyRemaining int               `json:"daily_remaining"`
}

// DailyRowChecksUsed is how many row checks all projects have started today (global free-tier budget).
func DailyRowChecksUsed(today string) int {
	var used int64
	database.DB.Model(&models.ScrapeRun{}).Where("run_date = ?", today).
		Select("COALESCE(SUM(total), 0)").Scan(&used)
	return int(used)
}

// LatestRun returns the project's most recent run, or nil.
func LatestRun(projectID uint) *models.ScrapeRun {
	var run models.ScrapeRun
	if err := database.DB.Where("project_id = ?", projectID).Order("run_date desc").Limit(1).Find(&run).Error; err != nil || run.ID == 0 {
		return nil
	}
	return &run
}

// GetScrapeState computes the Scrape Now availability for a project with rowCount rows.
// Order matters: the most useful reason is reported first.
func GetScrapeState(projectID uint, rowCount int) ScrapeState {
	today := Today()
	state := ScrapeState{Today: today, LatestRun: LatestRun(projectID)}
	state.DailyRemaining = max(config.DailyRowCheckLimit-DailyRowChecksUsed(today), 0)

	run := state.LatestRun
	switch {
	case run != nil && run.Status == models.RunStatusRunning:
		state.BlockReason = BlockReasonInProgress
	case run != nil && run.RunDate == today:
		state.BlockReason = BlockReasonAlreadyScraped
		state.CanRetryFailed = run.Failed > 0 && config.SerperAPIKey != ""
	case rowCount == 0:
		state.BlockReason = BlockReasonNoRows
	case config.SerperAPIKey == "":
		state.BlockReason = BlockReasonNotConfigured
	case rowCount > state.DailyRemaining:
		state.BlockReason = BlockReasonDailyLimit
	default:
		state.CanScrape = true
	}
	return state
}
