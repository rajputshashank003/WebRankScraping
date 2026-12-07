package database

import (
	"fmt"
	"log"
	"time"

	"serptrail/internal/config"
	"serptrail/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

// Connect opens the PostgreSQL connection, configures the pool and migrates the schema.
func Connect() {
	// PrepareStmt stays off: Neon's pooled endpoint (PgBouncer) does not keep prepared statements.
	db, err := gorm.Open(postgres.Open(config.PostgresDSN), &gorm.Config{
		PrepareStmt: false,
		// Lets callers detect unique-index conflicts with errors.Is(err, gorm.ErrDuplicatedKey)
		TranslateError: true,
	})
	if err != nil {
		log.Fatalf("Failed to connect to PostgreSQL: %v\n", err)
	}

	sqlDB, err := db.DB()
	if err == nil {
		sqlDB.SetMaxIdleConns(10)
		sqlDB.SetMaxOpenConns(50)
		sqlDB.SetConnMaxLifetime(time.Hour)
	}

	fmt.Println("Connected to PostgreSQL successfully")

	if err := db.AutoMigrate(
		&models.Project{},
		&models.TrackedUrl{},
		&models.ProjectSheet{},
		&models.ScrapeRun{},
		&models.RankResult{},
		&models.SerpCache{},
	); err != nil {
		log.Fatalf("Failed to migrate database: %v\n", err)
	}

	DB = db
}
