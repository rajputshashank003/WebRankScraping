package controllers

import (
	"fmt"
	"log"
	"net/http"

	"serptrail/internal/services"

	"github.com/gin-gonic/gin"
)

const xlsxContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

// ExportProject downloads the project's rank sheet as .xlsx.
func ExportProject(c *gin.Context) {
	project, ok := loadProject(c)
	if !ok {
		return
	}

	data, fileName, err := services.BuildExport(project)
	if err != nil {
		log.Printf("[EXPORT] Project %d: %v\n", project.ID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to build the Excel file"})
		return
	}

	c.Header("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, fileName))
	c.Header("Cache-Control", "no-store")
	c.Data(http.StatusOK, xlsxContentType, data)
}
