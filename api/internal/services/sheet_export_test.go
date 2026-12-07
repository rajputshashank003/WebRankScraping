package services

import (
	"bytes"
	"testing"

	"serptrail/internal/config"
	"serptrail/internal/models"

	"github.com/xuri/excelize/v2"
)

func intPtr(n int) *int { return &n }

func cellFill(t *testing.T, f *excelize.File, sh, cell string) string {
	t.Helper()
	id, err := f.GetCellStyle(sh, cell)
	if err != nil {
		t.Fatal(err)
	}
	st, err := f.GetStyle(id)
	if err != nil || st == nil || len(st.Fill.Color) == 0 {
		return ""
	}
	return st.Fill.Color[0]
}

func cellValue(t *testing.T, f *excelize.File, sh, cell string) string {
	t.Helper()
	v, err := f.GetCellValue(sh, cell)
	if err != nil {
		t.Fatal(err)
	}
	return v
}

func TestRankTrend(t *testing.T) {
	cases := []struct {
		prev, cur *int
		want      string
	}{
		{intPtr(10), intPtr(5), TrendBetter},
		{intPtr(5), intPtr(10), TrendWorse},
		{intPtr(5), intPtr(5), TrendSame},
		{nil, intPtr(5), ""},
		{intPtr(5), nil, ""},
	}
	for _, tc := range cases {
		if got := RankTrend(tc.prev, tc.cur); got != tc.want {
			t.Errorf("RankTrend = %q, want %q", got, tc.want)
		}
	}
}

func TestGenerateSheet(t *testing.T) {
	vol := int64(823000)
	d := &exportData{
		project: models.Project{Name: "Demo"},
		rows: []models.TrackedUrl{
			{ID: 1, Keyword: "Indiranagar Bangalore", Url: "https://example.com/a", SearchVolume: &vol},
			{ID: 2, Keyword: "Powai Mumbai", Url: "https://example.com/b"},
		},
		dates: []string{"2026-02-05", "2026-02-06", "2026-02-07"},
		ranks: map[uint]map[string]int{
			1: {"2026-02-05": 4, "2026-02-06": 5, "2026-02-07": 5},
			2: {"2026-02-05": 43, "2026-02-07": 39}, // 02-06 failed → empty
		},
	}
	out, err := generateSheet(d)
	if err != nil {
		t.Fatal(err)
	}
	f, err := excelize.OpenReader(bytes.NewReader(out))
	if err != nil {
		t.Fatal(err)
	}
	sh := "Rankings"
	checks := map[string]string{"A2": "SN", "B2": "Keywords", "E1": "Thursday", "E2": "2/5/2026", "G1": "Saturday",
		"A3": "1", "B3": "Indiranagar Bangalore", "D3": "823,000", "E3": "4", "F3": "5", "F4": "", "G4": "39"}
	for cell, want := range checks {
		if got := cellValue(t, f, sh, cell); got != want {
			t.Errorf("%s = %q, want %q", cell, got, want)
		}
	}
	fills := map[string]string{"E3": "", "F3": fillWorse, "G3": fillSame, "G4": "", "E2": headerFill}
	for cell, want := range fills {
		if got := cellFill(t, f, sh, cell); got != want {
			t.Errorf("fill %s = %q, want %q", cell, got, want)
		}
	}
	if ok, link, _ := f.GetCellHyperLink(sh, "C3"); !ok || link != "https://example.com/a" {
		t.Errorf("C3 hyperlink = %v %q", ok, link)
	}
}

func TestAppendToUploadedSheet(t *testing.T) {
	config.MaxRowsPerProject = 100
	original := buildSampleSheet(t)
	parsed, err := ParseSheet(original)
	if err != nil {
		t.Fatal(err)
	}
	sheet := &models.ProjectSheet{FileData: original, SheetName: parsed.SheetName, HeaderRow: parsed.HeaderRow,
		KeywordCol: parsed.KeywordCol, UrlCol: parsed.UrlCol, VolumeCol: parsed.VolumeCol, SerialCol: parsed.SerialCol, LastCol: parsed.LastCol, LastRow: parsed.LastRow}

	var rows []models.TrackedUrl
	for i, r := range parsed.Rows {
		sheetRow := r.SheetRow
		rows = append(rows, models.TrackedUrl{ID: uint(i + 1), Keyword: r.Row.Keyword, Url: r.Row.Url, SheetRow: &sheetRow})
	}
	vol := int64(5000)
	rows = append(rows, models.TrackedUrl{ID: 99, Keyword: "Manual kw", Url: "https://example.org/m", SearchVolume: &vol})

	d := &exportData{
		project: models.Project{Name: "Upload"},
		rows:    rows,
		// 2026-02-06 is already a column (G) in the file → filled in place; 2026-12-07 is new → H
		dates: []string{"2026-02-06", "2026-12-07"},
		ranks: map[uint]map[string]int{
			1:  {"2026-02-06": 6, "2026-12-07": 3},
			2:  {"2026-12-07": 39},
			4:  {"2026-12-07": 101},
			99: {"2026-12-07": 1},
		},
		sheet: sheet,
	}
	out, err := appendToUploadedSheet(d)
	if err != nil {
		t.Fatal(err)
	}
	f, err := excelize.OpenReader(bytes.NewReader(out))
	if err != nil {
		t.Fatal(err)
	}
	sh := parsed.SheetName
	checks := map[string]string{
		// untouched original content
		"B3": "Indiranagar Bangalore", "E3": "23", "F3": "4", "F1": "Thursday", "G5": "22",
		// in-place fill of the existing 2/6 column, then the new column
		"G3": "6", "H1": "Monday", "H2": "12/7/2026", "H3": "3", "H4": "39", "H5": "", "H6": "101",
		// manual row appended below the sheet's last row (8)
		"A9": "6", "B9": "Manual kw", "D9": "5000", "H9": "1",
		"I2": "",
	}
	for cell, want := range checks {
		if got := cellValue(t, f, sh, cell); got != want {
			t.Errorf("%s = %q, want %q", cell, got, want)
		}
	}
	fills := map[string]string{
		"F3": "D9EAD3",   // original green kept
		"G3": fillWorse,  // 4 → 6
		"H3": fillBetter, // 6 → 3
		"H4": fillSame,   // 39 → 39 (G4 original value)
		"H6": fillSame,   // 101 → 101
		"H9": "",         // manual row: no previous value
		"H2": "203864",   // header keeps the sheet's navy fill
	}
	for cell, want := range fills {
		if got := cellFill(t, f, sh, cell); got != want {
			t.Errorf("fill %s = %q, want %q", cell, got, want)
		}
	}
}

func TestParseHeaderDate(t *testing.T) {
	cases := map[string]string{"46058": "2026-02-05", "2/5/2026": "2026-02-05", "2026-02-05": "2026-02-05"}
	for in, want := range cases {
		if got, ok := parseHeaderDate(in); !ok || got != want {
			t.Errorf("parseHeaderDate(%q) = %q %v", in, got, ok)
		}
	}
	for _, in := range []string{"101", "JanRanking", ""} {
		if _, ok := parseHeaderDate(in); ok {
			t.Errorf("parseHeaderDate(%q) should fail", in)
		}
	}
}

func TestExportFileName(t *testing.T) {
	config.Load()
	if got := exportFileName("  Panda / Ranks: Feb!! "); got != "panda-ranks-feb-ranks-"+Today()+".xlsx" {
		t.Errorf("file name = %q", got)
	}
	if got := exportFileName("हिंदी"); got != "project-ranks-"+Today()+".xlsx" {
		t.Errorf("unicode file name = %q", got)
	}
}
