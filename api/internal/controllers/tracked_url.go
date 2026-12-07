package controllers

import (
	"errors"
	"fmt"
	"net/http"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// maxRowsPerRequest caps one "Add URLs" submit; the per-project cap still applies on top.
const maxRowsPerRequest = 200

// AddTrackedUrls adds one or many keyword + URL rows to a project.
// The whole batch is rejected if any row is invalid or duplicated, and the error names the row,
// so the user fixes it and submits again without half the batch being saved.
func AddTrackedUrls(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	var input struct {
		Rows []struct {
			Keyword      string `json:"keyword"`
			Url          string `json:"url"`
			SearchVolume *int64 `json:"search_volume"`
		} `json:"rows"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid rows"})
		return
	}
	if len(input.Rows) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Add at least one keyword and URL"})
		return
	}
	if len(input.Rows) > maxRowsPerRequest {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("You can add up to %d rows at once", maxRowsPerRequest)})
		return
	}
	if services.IsRunInProgress(project.ID) {
		c.JSON(http.StatusConflict, gin.H{"error": "A scrape is in progress. Add rows when it finishes."})
		return
	}

	var existing []models.TrackedUrl
	if err := database.DB.Select("id, keyword, normalized_url, position").Where("project_id = ?", project.ID).Find(&existing).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add rows"})
		return
	}
	if len(existing)+len(input.Rows) > config.MaxRowsPerProject {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("A project can have at most %d rows (it has %d)", config.MaxRowsPerProject, len(existing))})
		return
	}

	seen := make(map[string]bool, len(existing)+len(input.Rows))
	nextPosition := 0
	for _, e := range existing {
		seen[services.RowKey(e.Keyword, e.NormalizedUrl)] = true
		nextPosition = max(nextPosition, e.Position)
	}

	newRows := make([]models.TrackedUrl, 0, len(input.Rows))
	for i, r := range input.Rows {
		clean, err := services.ValidateRow(r.Keyword, r.Url, r.SearchVolume)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Row %d: %s", i+1, rowErrorMessage(err))})
			return
		}
		key := services.RowKey(clean.Keyword, clean.NormalizedUrl)
		if seen[key] {
			c.JSON(http.StatusConflict, gin.H{"error": fmt.Sprintf("Row %d: \"%s\" with this URL is already in the project", i+1, clean.Keyword)})
			return
		}
		seen[key] = true
		nextPosition++
		newRows = append(newRows, models.TrackedUrl{
			ProjectID:      project.ID,
			Position:       nextPosition,
			Keyword:        clean.Keyword,
			Url:            clean.Url,
			NormalizedUrl:  clean.NormalizedUrl,
			SearchVolume:   clean.SearchVolume,
			ImportedValues: models.StringArray{},
			Source:         models.RowSourceManual,
		})
	}

	if err := database.DB.Transaction(func(tx *gorm.DB) error {
		return tx.Create(&newRows).Error
	}); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add rows"})
		return
	}

	c.JSON(http.StatusCreated, newRows)
}

// DeleteTrackedUrl removes a manually added row. Rows from an uploaded sheet stay, because they
// remain in the user's file anyway and deleting them would leave blank cells in new columns.
func DeleteTrackedUrl(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}
	rowID, ok := parseUintParam(c, "url_id")
	if !ok {
		return
	}

	var row models.TrackedUrl
	if err := database.DB.Where("id = ? AND project_id = ?", rowID, project.ID).Limit(1).Find(&row).Error; err != nil || row.ID == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Row not found"})
		return
	}
	if row.Source == models.RowSourceUpload {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Rows from the uploaded sheet can't be deleted"})
		return
	}
	if services.IsRunInProgress(project.ID) {
		c.JSON(http.StatusConflict, gin.H{"error": "A scrape is in progress. Try again when it finishes."})
		return
	}

	if err := database.DB.Delete(&row).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete row"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Row deleted"})
}

// rowErrorMessage turns a validation sentinel into a user-facing sentence.
func rowErrorMessage(err error) string {
	if errors.Is(err, services.ErrInvalidUrl) {
		return "URL is not valid (example: https://example.com/page)"
	}
	return capitalizeFirst(err.Error())
}
