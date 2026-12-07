package models

import (
	"time"

	"gorm.io/gorm"
)

// Rank result statuses
const (
	RankStatusFound    = "found"
	RankStatusNotFound = "not_found" // Rank = SerpMaxResults + 1 (e.g. 101), same convention as the team's sheet
	RankStatusFailed   = "failed"    // provider error; Rank = 0 and the cell stays empty
)

// RankResult is the Google position of one row on one day.
// Unique (tracked_url_id, rank_date) guarantees one value per row per date column.
type RankResult struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	TrackedUrlID uint           `gorm:"uniqueIndex:idx_rank_row_date;not null" json:"tracked_url_id"`
	ScrapeRunID  uint           `gorm:"index;not null" json:"scrape_run_id"`
	RankDate     string         `gorm:"type:varchar(10);uniqueIndex:idx_rank_row_date;not null" json:"rank_date"`
	Rank         int            `json:"rank"`
	Status       string         `gorm:"not null" json:"status"`
	MatchedUrl   string         `json:"matched_url"`
	Error        string         `json:"-"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}
