package routes

import (
	"net/http"
	"time"

	"serptrail/internal/config"
	"serptrail/internal/controllers"
	"serptrail/internal/middleware"

	"github.com/gin-gonic/gin"
)

// SetupRoutes configures all endpoints for the API.
// Body limits are set per group (not globally) so the upload route can accept a larger file.
func SetupRoutes(r *gin.Engine) {
	api := r.Group("/api")
	{
		// Health Check
		api.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"status": "ok"})
		}) // GET /api/health

		ip := middleware.KeyByIP
		jsonBody := middleware.BodyLimit(config.MaxRequestBodyBytes)

		// ── Projects ──────────────────────────────────────────────────────────
		projects := api.Group("/projects")
		{
			projects.GET("", controllers.GetProjects)                                                                         // GET    /api/projects
			projects.POST("", jsonBody, middleware.RateLimit("create-project", 20, time.Hour, ip), controllers.CreateProject) // POST   /api/projects
			projects.GET("/:id", controllers.GetProject)                                                                      // GET    /api/projects/:id
			projects.DELETE("/:id", middleware.RateLimit("delete-project", 30, time.Hour, ip), controllers.DeleteProject)     // DELETE /api/projects/:id

			// ── Rows (keyword + URL) ──────────────────────────────────────────
			projects.POST("/:id/urls", jsonBody, middleware.RateLimit("add-urls", 60, time.Hour, ip), controllers.AddTrackedUrls) // POST   /api/projects/:id/urls
			projects.DELETE("/:id/urls/:url_id", controllers.DeleteTrackedUrl)                                                    // DELETE /api/projects/:id/urls/:url_id

			// ── Scraping ──────────────────────────────────────────────────────
			projects.POST("/:id/scrape", middleware.RateLimit("scrape", 30, time.Hour, ip), controllers.StartScrape)                   // POST /api/projects/:id/scrape
			projects.POST("/:id/scrape/retry-failed", middleware.RateLimit("retry", 30, time.Hour, ip), controllers.RetryFailedScrape) // POST /api/projects/:id/scrape/retry-failed
			projects.GET("/:id/scrape-runs/latest", controllers.GetScrapeState)                                                        // GET  /api/projects/:id/scrape-runs/latest

			// ── Excel export ──────────────────────────────────────────────────
			projects.GET("/:id/export", middleware.RateLimit("export", 120, time.Hour, ip), controllers.ExportProject) // GET /api/projects/:id/export

			// ── Sheet upload ──────────────────────────────────────────────────
			// Body cap = file cap + room for the multipart envelope
			projects.POST("/:id/upload", middleware.BodyLimit(config.MaxUploadBytes+64<<10), middleware.RateLimit("upload", 20, time.Hour, ip), controllers.UploadSheet) // POST /api/projects/:id/upload
		}
	}
}
