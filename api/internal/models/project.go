package models

import (
	"time"

	"gorm.io/gorm"
)

// DeviceDesktop is the only device searched in the MVP.
const DeviceDesktop = "desktop"

// Project groups the keyword + URL rows that are ranked together and exported as one sheet.
// Country/Device are fixed to "in"/"desktop" in the MVP but stored per project so a future
// per-project location setting needs no migration.
// ImportedHeaders holds the extra column titles of an uploaded sheet (e.g. "JanRanking", old dates),
// in sheet order; each row's values live in TrackedUrl.ImportedValues at the same index.
type Project struct {
	ID              uint           `gorm:"primaryKey" json:"id"`
	Name            string         `gorm:"not null" json:"name"`
	Description     string         `json:"description"`
	Country         string         `gorm:"not null;default:'in'" json:"country"`
	Device          string         `gorm:"not null;default:'desktop'" json:"device"`
	ImportedHeaders StringArray    `gorm:"type:text;default:'[]'" json:"imported_headers"`
	CreatedAt       time.Time      `json:"created_at"`
	UpdatedAt       time.Time      `json:"updated_at"`
	DeletedAt       gorm.DeletedAt `gorm:"index" json:"-"`

	// Virtual fields, filled at query time
	RowCount       int       `gorm:"-" json:"row_count"`
	HasSheet       bool      `gorm:"-" json:"has_sheet"`
	LastScrapedOn  string    `gorm:"-" json:"last_scraped_on"`  // YYYY-MM-DD, empty when never scraped
	AvgRank        *float64  `gorm:"-" json:"avg_rank"`         // average of found ranks on LastScrapedOn
	RecentAvgRanks []float64 `gorm:"-" json:"recent_avg_ranks"` // up to 7 latest daily averages, oldest first
}
