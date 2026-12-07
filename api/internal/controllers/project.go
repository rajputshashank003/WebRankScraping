package controllers

import (
	"net/http"
	"sort"
	"strings"
	"unicode/utf8"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/models"
	"serptrail/internal/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const (
	maxProjectNameLength        = 80
	maxProjectDescriptionLength = 300
)

// rankCell is one date cell of the rank table.
type rankCell struct {
	Rank   int    `json:"rank"`
	Status string `json:"status"`
}

// GetProjects lists all projects (no login yet, so everyone sees every project), newest first.
func GetProjects(c *gin.Context) {
	query := database.DB.Order("created_at desc")
	if search := strings.TrimSpace(c.Query("search")); search != "" {
		query = query.Where("name ILIKE ?", "%"+search+"%")
	}

	var projects []models.Project
	if err := query.Find(&projects).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch projects"})
		return
	}

	c.JSON(http.StatusOK, services.EnrichProjects(projects))
}

// CreateProject creates an empty project. Country/device are fixed to India desktop in the MVP.
func CreateProject(c *gin.Context) {
	var input struct {
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid project"})
		return
	}

	name := strings.Join(strings.Fields(input.Name), " ")
	description := strings.TrimSpace(input.Description)
	if name == "" || utf8.RuneCountInString(name) > maxProjectNameLength {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project name is required (max 80 characters)"})
		return
	}
	if utf8.RuneCountInString(description) > maxProjectDescriptionLength {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Description is too long (max 300 characters)"})
		return
	}

	project := models.Project{
		Name:            name,
		Description:     description,
		Country:         config.SerpCountry,
		Device:          models.DeviceDesktop,
		ImportedHeaders: models.StringArray{},
	}
	if err := database.DB.Create(&project).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create project"})
		return
	}

	project.RecentAvgRanks = []float64{}
	c.JSON(http.StatusCreated, project)
}

// GetProject returns everything the project page needs in one call: the project, its rows,
// the date columns, every rank cell, the latest run and whether Scrape Now is available.
func GetProject(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	var rows []models.TrackedUrl
	if err := database.DB.Where("project_id = ?", project.ID).Order("position asc, id asc").Find(&rows).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch rows"})
		return
	}

	rowIDs := make([]uint, len(rows))
	for i, r := range rows {
		rowIDs[i] = r.ID
	}

	var results []models.RankResult
	if len(rowIDs) > 0 {
		if err := database.DB.Where("tracked_url_id IN ?", rowIDs).Find(&results).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch ranks"})
			return
		}
	}

	// ranks[rowID][date] = cell; dates = every date that has at least one cell
	ranks := make(map[uint]map[string]rankCell, len(rows))
	dateSet := map[string]bool{}
	for _, r := range results {
		if ranks[r.TrackedUrlID] == nil {
			ranks[r.TrackedUrlID] = map[string]rankCell{}
		}
		ranks[r.TrackedUrlID][r.RankDate] = rankCell{Rank: r.Rank, Status: r.Status}
		dateSet[r.RankDate] = true
	}
	dates := make([]string, 0, len(dateSet))
	for d := range dateSet {
		dates = append(dates, d)
	}
	sort.Strings(dates)

	var sheet *models.ProjectSheet
	var storedSheet models.ProjectSheet
	if err := database.DB.Select("id, project_id, file_name, created_at, updated_at").
		Where("project_id = ?", project.ID).Limit(1).Find(&storedSheet).Error; err == nil && storedSheet.ID != 0 {
		sheet = &storedSheet
	}

	enriched := services.EnrichProjects([]models.Project{project})[0]

	c.JSON(http.StatusOK, gin.H{
		"project":     enriched,
		"rows":        rows,
		"dates":       dates,
		"ranks":       ranks,
		"sheet":       sheet,
		"scrape":      services.GetScrapeState(project.ID, len(rows)),
		"max_results": config.SerpMaxResults,
		"max_rows":    config.MaxRowsPerProject,
	})
}

// DeleteProject soft-deletes a project and its rows. Blocked while a scrape is running so the
// background run doesn't keep writing into a deleted project.
func DeleteProject(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}
	if services.IsRunInProgress(project.ID) {
		c.JSON(http.StatusConflict, gin.H{"error": "A scrape is in progress. Try again when it finishes."})
		return
	}

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("project_id = ?", project.ID).Delete(&models.TrackedUrl{}).Error; err != nil {
			return err
		}
		return tx.Delete(&project).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete project"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Project deleted"})
}
