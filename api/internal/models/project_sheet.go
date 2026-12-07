package models

import (
	"time"

	"gorm.io/gorm"
)

// ProjectSheet is the original uploaded .xlsx, kept byte-for-byte so exports can append
// new date columns to a copy of it without dropping anything the user had.
// All row/column numbers are 1-based. VolumeCol/SerialCol are 0 when the sheet has no such column.
// LastCol is the last used column of the header row at upload time; LastRow the last data row.
type ProjectSheet struct {
	ID         uint           `gorm:"primaryKey" json:"id"`
	ProjectID  uint           `gorm:"uniqueIndex;not null" json:"project_id"`
	FileName   string         `gorm:"not null" json:"file_name"`
	FileData   []byte         `gorm:"type:bytea;not null" json:"-"`
	SheetName  string         `gorm:"not null" json:"-"`
	HeaderRow  int            `gorm:"not null" json:"-"`
	KeywordCol int            `gorm:"not null" json:"-"`
	UrlCol     int            `gorm:"not null" json:"-"`
	VolumeCol  int            `json:"-"`
	SerialCol  int            `json:"-"`
	LastCol    int            `gorm:"not null" json:"-"`
	LastRow    int            `gorm:"not null" json:"-"`
	CreatedAt  time.Time      `json:"created_at"`
	UpdatedAt  time.Time      `json:"updated_at"`
	DeletedAt  gorm.DeletedAt `gorm:"index" json:"-"`
}
