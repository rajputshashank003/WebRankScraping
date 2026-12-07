package models

import (
	"time"

	"gorm.io/gorm"
)

// SerpCache stores one page of organic result links for a query on a given day, so the same
// keyword searched twice on one day (in one project or across projects) costs credits only once.
type SerpCache struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Query     string         `gorm:"uniqueIndex:idx_serp_cache_key;not null" json:"query"`
	Country   string         `gorm:"uniqueIndex:idx_serp_cache_key;not null" json:"country"`
	Language  string         `gorm:"uniqueIndex:idx_serp_cache_key;not null" json:"language"`
	Device    string         `gorm:"uniqueIndex:idx_serp_cache_key;not null" json:"device"`
	Date      string         `gorm:"type:varchar(10);uniqueIndex:idx_serp_cache_key;not null" json:"date"`
	Page      int            `gorm:"uniqueIndex:idx_serp_cache_key;not null" json:"page"`
	Links     StringArray    `gorm:"type:text;default:'[]'" json:"links"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}
