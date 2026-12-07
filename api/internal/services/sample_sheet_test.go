package services

import (
	"os"
	"testing"
	"time"

	"github.com/xuri/excelize/v2"
)

// buildSampleSheet recreates the team's ranking sheet layout from the screenshot:
// row 1 = day names over date columns, row 2 = headers, then data rows with hyperlinked URLs,
// a wrapped keyword, a "101" (not in top 100), an empty row and a row missing its URL.
func buildSampleSheet(t *testing.T) []byte {
	t.Helper()
	f := excelize.NewFile()
	defer f.Close()
	sh := "Sheet1"

	headerStyle, _ := f.NewStyle(&excelize.Style{
		Font: &excelize.Font{Bold: true, Color: "FFFFFF"},
		Fill: excelize.Fill{Type: "pattern", Pattern: 1, Color: []string{"203864"}},
	})
	dateStyle, _ := f.NewStyle(&excelize.Style{
		Font:         &excelize.Font{Bold: true, Color: "FFFFFF"},
		Fill:         excelize.Fill{Type: "pattern", Pattern: 1, Color: []string{"203864"}},
		CustomNumFmt: strPtr("m/d/yyyy"),
	})
	green, _ := f.NewStyle(&excelize.Style{Fill: excelize.Fill{Type: "pattern", Pattern: 1, Color: []string{"D9EAD3"}}})

	for i, h := range []string{"SN", "Keywords", "Urls", "Search Volume", "JanRanking"} {
		cell, _ := excelize.CoordinatesToCellName(i+1, 2)
		f.SetCellValue(sh, cell, h)
	}
	f.SetCellValue(sh, "F1", "Thursday")
	f.SetCellValue(sh, "G1", "Friday")
	f.SetCellValue(sh, "F2", time.Date(2026, 2, 5, 0, 0, 0, 0, time.UTC))
	f.SetCellValue(sh, "G2", time.Date(2026, 2, 6, 0, 0, 0, 0, time.UTC))
	f.SetCellStyle(sh, "A1", "G1", headerStyle)
	f.SetCellStyle(sh, "A2", "E2", headerStyle)
	f.SetCellStyle(sh, "F2", "G2", dateStyle)

	rows := [][]interface{}{
		{1, "Indiranagar Bangalore", "https://example.com/indiranagar-bangalore", 823000, 23, 4, 5},
		{2, "Marathahalli Bangalore", "https://example.com/marathahalli-bangalore", 823000, 45, 43, 39},
		{3, "Dwarka Mor Del\nhi", "https://example.com/dwarka-mor-delhi", 246000, 13, 34, 22},
		{4, "Jayanagar Bangalore", "https://example.com/jayanagar-bangalore", 301000, 101, 29, 101},
	}
	for r, vals := range rows {
		for c, v := range vals {
			cell, _ := excelize.CoordinatesToCellName(c+1, r+3)
			f.SetCellValue(sh, cell, v)
		}
		// URL cell shows short text but links to the full URL, like the real sheet
		urlCell, _ := excelize.CoordinatesToCellName(3, r+3)
		f.SetCellValue(sh, urlCell, "om/link")
		f.SetCellHyperLink(sh, urlCell, vals[2].(string), "External")
	}
	f.SetCellStyle(sh, "F3", "G6", green)
	// row 7 left empty; row 8 has a keyword but no URL
	f.SetCellValue(sh, "A8", 5)
	f.SetCellValue(sh, "B8", "Powai Mumbai")

	buf, err := f.WriteToBuffer()
	if err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func strPtr(s string) *string { return &s }

// TestWriteSampleSheet writes the fixture for manual testing: SAMPLE_SHEET_OUT=/path/sample.xlsx go test -run TestWriteSampleSheet
func TestWriteSampleSheet(t *testing.T) {
	out := os.Getenv("SAMPLE_SHEET_OUT")
	if out == "" {
		t.Skip("set SAMPLE_SHEET_OUT to write the sample sheet")
	}
	if err := os.WriteFile(out, buildSampleSheet(t), 0o644); err != nil {
		t.Fatal(err)
	}
}
