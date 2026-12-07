package controllers

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strings"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// xlsxMagic is the zip signature every .xlsx starts with.
var xlsxMagic = []byte("PK\x03\x04")

// UploadSheet imports the user's own .xlsx into a project. The original file is stored untouched,
// so exports can append new date columns to it without dropping anything.
// Allowed once per project and only before the first scrape: replacing a sheet later would break
// the mapping between stored ranks and sheet rows.
func UploadSheet(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "File is too large (max 5 MB)"})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": "Choose an .xlsx file to upload"})
		return
	}
	if strings.ToLower(filepath.Ext(fileHeader.Filename)) != ".xlsx" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Only .xlsx files are supported. In Google Sheets use File → Download → Microsoft Excel (.xlsx)"})
		return
	}
	if fileHeader.Size > config.MaxUploadBytes {
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "File is too large (max 5 MB)"})
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Could not read the file"})
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, config.MaxUploadBytes+1))
	if err != nil || len(data) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Could not read the file"})
		return
	}
	if !bytes.HasPrefix(data, xlsxMagic) {
		c.JSON(http.StatusBadRequest, gin.H{"error": capitalizeFirst(services.ErrSheetUnreadable.Error())})
		return
	}

	// Project state checks (after the cheap file checks, before the expensive parse)
	if services.IsRunInProgress(project.ID) {
		c.JSON(http.StatusConflict, gin.H{"error": "A scrape is in progress. Try again when it finishes."})
		return
	}
	var sheetCount, runCount int64
	database.DB.Model(&models.ProjectSheet{}).Where("project_id = ?", project.ID).Count(&sheetCount)
	if sheetCount > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "This project already has a sheet. Create a new project to upload another one."})
		return
	}
	database.DB.Model(&models.ScrapeRun{}).Where("project_id = ?", project.ID).Count(&runCount)
	if runCount > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "A sheet can only be uploaded before the first scrape. Create a new project to upload it."})
		return
	}

	parsed, err := services.ParseSheet(data)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": capitalizeFirst(err.Error())})
		return
	}

	var manualRows []models.TrackedUrl
	if err := database.DB.Where("project_id = ?", project.ID).Order("position asc").Find(&manualRows).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to import sheet"})
		return
	}
	if len(manualRows)+len(parsed.Rows) > config.MaxRowsPerProject {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("The sheet has %d rows and the project already has %d; a project can have at most %d", len(parsed.Rows), len(manualRows), config.MaxRowsPerProject)})
		return
	}

	sheet := models.ProjectSheet{
		ProjectID:  project.ID,
		FileName:   filepath.Base(fileHeader.Filename),
		FileData:   data,
		SheetName:  parsed.SheetName,
		HeaderRow:  parsed.HeaderRow,
		KeywordCol: parsed.KeywordCol,
		UrlCol:     parsed.UrlCol,
		VolumeCol:  parsed.VolumeCol,
		SerialCol:  parsed.SerialCol,
		LastCol:    parsed.LastCol,
		LastRow:    parsed.LastRow,
	}

	// Sheet rows come first (they are the top of the file); rows added by hand earlier move below them,
	// which is also where the export writes them.
	newRows := make([]models.TrackedUrl, len(parsed.Rows))
	for i, r := range parsed.Rows {
		sheetRow := r.SheetRow
		newRows[i] = models.TrackedUrl{
			ProjectID:      project.ID,
			Position:       i + 1,
			Keyword:        r.Row.Keyword,
			Url:            r.Row.Url,
			NormalizedUrl:  r.Row.NormalizedUrl,
			SearchVolume:   r.Row.SearchVolume,
			SheetRow:       &sheetRow,
			ImportedValues: models.StringArray(r.ImportedValues),
			Source:         models.RowSourceUpload,
		}
	}

	err = database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&sheet).Error; err != nil {
			return err
		}
		if err := tx.Create(&newRows).Error; err != nil {
			return err
		}
		for i, m := range manualRows {
			if err := tx.Model(&models.TrackedUrl{}).Where("id = ?", m.ID).UpdateColumn("position", len(newRows)+i+1).Error; err != nil {
				return err
			}
		}
		return tx.Model(&project).UpdateColumn("imported_headers", models.StringArray(parsed.ImportedHeaders)).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to import sheet"})
		return
	}

	skipped := parsed.Skipped
	if skipped == nil {
		skipped = []services.SkippedRow{}
	}
	c.JSON(http.StatusCreated, gin.H{
		"imported":  len(newRows),
		"skipped":   skipped,
		"file_name": sheet.FileName,
	})
}

func capitalizeFirst(s string) string {
	if s == "" {
		return s
	}
	return strings.ToUpper(s[:1]) + s[1:]
}
