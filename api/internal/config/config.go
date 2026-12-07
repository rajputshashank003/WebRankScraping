package config

import (
	"log"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

var (
	// Database
	PostgresDSN string

	// App
	Port        string
	CORSOrigins []string
	// ClientIPHeader names a proxy header carrying the real client IP (e.g. "CF-Connecting-IP").
	// Empty means the right-most X-Forwarded-For entry is used.
	ClientIPHeader string

	// SERP provider (Serper.dev)
	SerperAPIKey   string
	SerperEndpoint string // empty = Serper's public API; set only to test against a local mock
	SerpMaxResults int    // how deep to look for a URL; "not found" is stored as SerpMaxResults + 1
	SerpCountry    string // Google country code, e.g. "in"
	SerpLanguage   string // Google interface language, e.g. "en"

	// Limits (no login yet, so these protect the shared credit budget)
	MaxRowsPerProject   int
	DailyRowCheckLimit  int
	ScrapeConcurrency   int
	MaxUploadBytes      int64
	MaxRequestBodyBytes int64

	// AppLocation is the timezone that decides "today" for the once-per-day scrape rule.
	AppLocation *time.Location
)

// Load initializes all environment variables once at startup.
func Load() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on environment variables.")
	}

	PostgresDSN = getEnvOrDefault("POSTGRES_DSN", "host=localhost user=postgres password=postgres dbname=serptrail port=5432 sslmode=disable")
	Port = getEnvOrDefault("PORT", "8081")
	CORSOrigins = splitList(getEnvOrDefault("CORS_ORIGINS", "http://localhost:5173"))
	ClientIPHeader = strings.TrimSpace(getEnvOrDefault("CLIENT_IP_HEADER", ""))

	SerperAPIKey = strings.TrimSpace(getEnvOrDefault("SERPER_API_KEY", ""))
	SerperEndpoint = strings.TrimSpace(getEnvOrDefault("SERPER_ENDPOINT", ""))
	SerpMaxResults = getIntOrDefault("SERP_MAX_RESULTS", 100, 10, 100)
	SerpCountry = getEnvOrDefault("SERP_COUNTRY", "in")
	SerpLanguage = getEnvOrDefault("SERP_LANGUAGE", "en")

	MaxRowsPerProject = getIntOrDefault("MAX_ROWS_PER_PROJECT", 100, 1, 1000)
	DailyRowCheckLimit = getIntOrDefault("DAILY_ROW_CHECK_LIMIT", 100, 1, 100000)
	ScrapeConcurrency = getIntOrDefault("SCRAPE_CONCURRENCY", 3, 1, 10)
	MaxUploadBytes = 5 << 20
	MaxRequestBodyBytes = 1 << 20

	loc, err := time.LoadLocation(getEnvOrDefault("APP_TIMEZONE", "Asia/Kolkata"))
	if err != nil {
		log.Fatalf("Invalid APP_TIMEZONE: %v", err)
	}
	AppLocation = loc

	if SerperAPIKey == "" {
		log.Println("[CONFIG WARNING] SERPER_API_KEY is not set; Scrape Now will return 503 until it is configured.")
	}
}

func getEnvOrDefault(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}

// getIntOrDefault reads an int env var and clamps it to [min, max]; invalid values use the fallback.
func getIntOrDefault(key string, fallback, min, max int) int {
	v, err := strconv.Atoi(strings.TrimSpace(os.Getenv(key)))
	if err != nil {
		return fallback
	}
	if v < min {
		return min
	}
	if v > max {
		return max
	}
	return v
}

func splitList(raw string) []string {
	var out []string
	for _, part := range strings.Split(raw, ",") {
		if p := strings.TrimRight(strings.TrimSpace(part), "/"); p != "" {
			out = append(out, p)
		}
	}
	return out
}
