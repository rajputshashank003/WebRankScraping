package models

import (
	"time"

	"gorm.io/gorm"
)

// Scrape run statuses
const (
	RunStatusRunning   = "running"
	RunStatusCompleted = "completed" // every row has a found / not_found result
	RunStatusPartial   = "partial"   // some rows failed
	RunStatusFailed    = "failed"    // every row failed, or the run could not start
)

// ScrapeRun is one "Scrape Now" for a project on one day.
// The unique (project_id, run_date) index enforces "once per day per project" in the database,
// so two simultaneous clicks cannot both start a run. RunDate is YYYY-MM-DD in config.AppLocation.
type ScrapeRun struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	ProjectID   uint           `gorm:"uniqueIndex:idx_run_project_date;not null" json:"project_id"`
	RunDate     string         `gorm:"type:varchar(10);uniqueIndex:idx_run_project_date;not null" json:"run_date"`
	Status      string         `gorm:"not null;default:'running'" json:"status"`
	Total       int            `json:"total"`
	Done        int            `json:"done"`
	Failed      int            `json:"failed"`
	CreditsUsed int            `json:"credits_used"`
	Error       string         `json:"error"`
	StartedAt   time.Time      `json:"started_at"`
	FinishedAt  *time.Time     `json:"finished_at"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}
