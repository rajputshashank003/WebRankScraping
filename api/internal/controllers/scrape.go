package controllers

import (
	"errors"
	"net/http"

	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services"

	"github.com/gin-gonic/gin"
)

// StartScrape starts today's "Scrape Now" run for a project. Responds 202 at once; the client
// polls GetScrapeState for progress.
func StartScrape(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	run, err := services.StartScrape(project.ID)
	if err != nil {
		writeScrapeError(c, err)
		return
	}

	c.JSON(http.StatusAccepted, run)
}

// RetryFailedScrape re-runs only today's failed rows (does not count as a second scrape).
func RetryFailedScrape(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	run, err := services.RetryFailedRows(project.ID)
	if err != nil {
		writeScrapeError(c, err)
		return
	}

	c.JSON(http.StatusAccepted, run)
}

// GetScrapeState returns the latest run and whether Scrape Now is available (polled while running).
func GetScrapeState(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	var rowCount int64
	if err := database.DB.Model(&models.TrackedUrl{}).Where("project_id = ?", project.ID).Count(&rowCount).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load scrape status"})
		return
	}

	c.JSON(http.StatusOK, services.GetScrapeState(project.ID, int(rowCount)))
}

func writeScrapeError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, services.ErrNotConfigured):
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Scraping isn't configured on the server yet (missing SERP API key)."})
	case errors.Is(err, services.ErrNoRows):
		c.JSON(http.StatusBadRequest, gin.H{"error": "Add at least one keyword and URL before scraping."})
	case errors.Is(err, services.ErrAlreadyScraped):
		c.JSON(http.StatusConflict, gin.H{"error": "This project was already scraped today. You can scrape again tomorrow."})
	case errors.Is(err, services.ErrRunInProgress):
		c.JSON(http.StatusConflict, gin.H{"error": "A scrape is already in progress."})
	case errors.Is(err, services.ErrNothingToRetry):
		c.JSON(http.StatusConflict, gin.H{"error": "There are no failed rows to retry today."})
	case errors.Is(err, services.ErrDailyLimit):
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Today's scraping limit is reached. Please try again tomorrow."})
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start the scrape"})
	}
}
