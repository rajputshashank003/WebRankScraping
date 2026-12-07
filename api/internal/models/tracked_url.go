package models

import (
	"time"

	"gorm.io/gorm"
)

// Row sources
const (
	RowSourceManual = "manual"
	RowSourceUpload = "upload"
)

// TrackedUrl is one keyword + URL row of a project (one row of the sheet).
// NormalizedUrl is used for matching against Google results and duplicate checks.
// SheetRow is the 1-based row in the uploaded sheet; nil for manually added rows.
type TrackedUrl struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	ProjectID      uint           `gorm:"index;not null" json:"project_id"`
	Position       int            `gorm:"not null" json:"position"`
	Keyword        string         `gorm:"not null" json:"keyword"`
	Url            string         `gorm:"not null" json:"url"`
	NormalizedUrl  string         `gorm:"not null" json:"-"`
	SearchVolume   *int64         `json:"search_volume"`
	SheetRow       *int           `json:"-"`
	ImportedValues StringArray    `gorm:"type:text;default:'[]'" json:"imported_values"`
	Source         string         `gorm:"not null;default:'manual'" json:"source"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}
