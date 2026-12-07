package services

import (
	"time"

	"serptrail/internal/config"
)

// DateLayout is the storage format for rank and run dates.
const DateLayout = "2006-01-02"

// Today returns today's date in the app timezone (IST by default). It decides the
// "once per day" scrape window and the date column a run writes to.
func Today() string {
	return time.Now().In(config.AppLocation).Format(DateLayout)
}
