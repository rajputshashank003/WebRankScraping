package controllers

import (
	"errors"
	"net/http"
	"strconv"

	"serptrail/internal/database"
	"serptrail/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// parseUintParam reads a positive integer path param; it writes a 400 and returns false when invalid.
func parseUintParam(c *gin.Context, name string) (uint, bool) {
	v, err := strconv.ParseUint(c.Param(name), 10, 64)
	if err != nil || v == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid " + name})
		return 0, false
	}
	return uint(v), true
}

// loadProject fetches the :id project; it writes a 404/500 and returns false when it can't.
func loadProject(c *gin.Context) (models.Project, bool) {
	var project models.Project
	id, ok := parseUintParam(c, "id")
	if !ok {
		return project, false
	}
	if err := database.DB.First(&project, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Project not found"})
			return project, false
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load project"})
		return project, false
	}
	return project, true
}
