package services

import (
	"sort"

	"serptrail/internal/database"
	"serptrail/internal/models"
)

// RecentAvgDays is how many daily averages the project cards show as a trend line.
const RecentAvgDays = 7

// IsRunInProgress reports whether the project has a scrape running right now. Rows and sheets
// can't change while a run is in progress, so its total and the row ↔ rank mapping stay correct.
func IsRunInProgress(projectID uint) bool {
	var n int64
	database.DB.Model(&models.ScrapeRun{}).
		Where("project_id = ? AND status = ?", projectID, models.RunStatusRunning).
		Count(&n)
	return n > 0
}

// EnrichProjects fills the virtual fields of project cards in bulk (no N+1):
// row count, whether a sheet was uploaded, last scrape date and recent daily average ranks.
func EnrichProjects(projects []models.Project) []models.Project {
	if len(projects) == 0 {
		return projects
	}
	ids := make([]uint, len(projects))
	for i, p := range projects {
		ids[i] = p.ID
	}

	var rowCounts []struct {
		ProjectID uint
		N         int
	}
	database.DB.Model(&models.TrackedUrl{}).Select("project_id, count(*) AS n").
		Where("project_id IN ?", ids).Group("project_id").Scan(&rowCounts)
	rowCountMap := make(map[uint]int, len(rowCounts))
	for _, r := range rowCounts {
		rowCountMap[r.ProjectID] = r.N
	}

	var sheetProjectIDs []uint
	database.DB.Model(&models.ProjectSheet{}).Where("project_id IN ?", ids).Pluck("project_id", &sheetProjectIDs)
	sheetMap := make(map[uint]bool, len(sheetProjectIDs))
	for _, id := range sheetProjectIDs {
		sheetMap[id] = true
	}

	// Daily average of found ranks, joined through rows so deleted rows don't count
	var avgs []struct {
		ProjectID uint
		RankDate  string
		Avg       float64
	}
	database.DB.Table("rank_results r").
		Select("t.project_id, r.rank_date, avg(r.rank) AS avg").
		Joins("JOIN tracked_urls t ON t.id = r.tracked_url_id AND t.deleted_at IS NULL").
		Where("t.project_id IN ? AND r.status = ? AND r.deleted_at IS NULL", ids, models.RankStatusFound).
		Group("t.project_id, r.rank_date").
		Scan(&avgs)
	avgMap := make(map[uint][]struct {
		date string
		avg  float64
	})
	for _, a := range avgs {
		avgMap[a.ProjectID] = append(avgMap[a.ProjectID], struct {
			date string
			avg  float64
		}{a.RankDate, a.Avg})
	}

	var lastRuns []struct {
		ProjectID uint
		RunDate   string
	}
	database.DB.Model(&models.ScrapeRun{}).Select("project_id, max(run_date) AS run_date").
		Where("project_id IN ?", ids).Group("project_id").Scan(&lastRuns)
	lastRunMap := make(map[uint]string, len(lastRuns))
	for _, r := range lastRuns {
		lastRunMap[r.ProjectID] = r.RunDate
	}

	for i, p := range projects {
		projects[i].RowCount = rowCountMap[p.ID]
		projects[i].HasSheet = sheetMap[p.ID]
		projects[i].LastScrapedOn = lastRunMap[p.ID]
		projects[i].RecentAvgRanks = []float64{}

		days := avgMap[p.ID]
		sort.Slice(days, func(a, b int) bool { return days[a].date < days[b].date })
		if len(days) > RecentAvgDays {
			days = days[len(days)-RecentAvgDays:]
		}
		for _, d := range days {
			projects[i].RecentAvgRanks = append(projects[i].RecentAvgRanks, d.avg)
		}
		if len(days) > 0 && days[len(days)-1].date == projects[i].LastScrapedOn {
			latest := days[len(days)-1].avg
			projects[i].AvgRank = &latest
		}
	}
	return projects
}
