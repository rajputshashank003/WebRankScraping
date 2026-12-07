package services

import (
	"errors"
	"testing"

	"serptrail/internal/config"

	"github.com/xuri/excelize/v2"
)

func TestParseSheetSampleLayout(t *testing.T) {
	config.MaxRowsPerProject = 100
	got, err := ParseSheet(buildSampleSheet(t))
	if err != nil {
		t.Fatal(err)
	}
	if got.HeaderRow != 2 || got.KeywordCol != 2 || got.UrlCol != 3 || got.VolumeCol != 4 || got.LastCol != 7 {
		t.Fatalf("layout = %+v", got)
	}
	if len(got.Rows) != 4 {
		t.Fatalf("rows = %d, want 4", len(got.Rows))
	}
	first := got.Rows[0]
	if first.SheetRow != 3 || first.Row.Url != "https://example.com/indiranagar-bangalore" || *first.Row.SearchVolume != 823000 {
		t.Fatalf("first row = %+v", first)
	}
	if got.Rows[2].Row.Keyword != "Dwarka Mor Del hi" {
		t.Fatalf("wrapped keyword = %q", got.Rows[2].Row.Keyword)
	}
	if len(got.ImportedHeaders) != 3 || got.ImportedHeaders[0] != "JanRanking" {
		t.Fatalf("imported headers = %v", got.ImportedHeaders)
	}
	if v := got.Rows[3].ImportedValues; v[0] != "101" || v[2] != "101" {
		t.Fatalf("imported values = %v", v)
	}
	if len(got.Skipped) != 1 || got.Skipped[0].SheetRow != 8 || got.Skipped[0].Reason != "missing URL" {
		t.Fatalf("skipped = %+v", got.Skipped)
	}
	if got.LastRow != 8 {
		t.Fatalf("last row = %d", got.LastRow)
	}
}

func TestParseSheetErrors(t *testing.T) {
	config.MaxRowsPerProject = 100
	if _, err := ParseSheet([]byte("not a zip")); !errors.Is(err, ErrSheetUnreadable) {
		t.Fatalf("garbage: %v", err)
	}

	f := excelize.NewFile()
	f.SetCellValue("Sheet1", "A1", "Name")
	f.SetCellValue("Sheet1", "B1", "Link")
	buf, _ := f.WriteToBuffer()
	if _, err := ParseSheet(buf.Bytes()); !errors.Is(err, ErrHeaderNotFound) {
		t.Fatalf("no header: %v", err)
	}

	f2 := excelize.NewFile()
	f2.SetCellValue("Sheet1", "A1", "Keywords")
	f2.SetCellValue("Sheet1", "B1", "Urls")
	f2.SetCellValue("Sheet1", "A2", "only keyword")
	buf2, _ := f2.WriteToBuffer()
	if _, err := ParseSheet(buf2.Bytes()); !errors.Is(err, ErrNoValidRows) {
		t.Fatalf("no valid rows: %v", err)
	}

	config.MaxRowsPerProject = 2
	if _, err := ParseSheet(buildSampleSheet(t)); err == nil {
		t.Fatal("expected row limit error")
	}
	config.MaxRowsPerProject = 100
}
