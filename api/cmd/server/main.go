package main

import (
	"log"
	"time"

	"serptrail/internal/config"
	"serptrail/internal/database"
	"serptrail/internal/routes"
	"serptrail/internal/services"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	config.Load()

	database.Connect()

	// Continue runs a restart interrupted (Render free tier sleeps and redeploys)
	services.ResumeInterruptedRuns()

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins: config.CORSOrigins,
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Origin", "Content-Type", "Accept"},
		// Content-Disposition must be exposed or the browser can't read the export file name
		ExposeHeaders: []string{"Content-Length", "Content-Disposition"},
		MaxAge:        12 * time.Hour,
	}))

	routes.SetupRoutes(r)

	log.Printf("Server is running on port %s\n", config.Port)
	if err := r.Run(":" + config.Port); err != nil {
		log.Fatalf("Server stopped: %v", err)
	}
}
