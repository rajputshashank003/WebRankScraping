package services

import (
	"bytes"
	"errors"
	"fmt"
	"strconv"
	"strings"

	"serptrail/internal/config"

	"github.com/xuri/excelize/v2"
)

// headerSearchRows is how many rows from the top are scanned for the header row.
const headerSearchRows = 10

var (
	ErrSheetUnreadable = errors.New("the file could not be read as an Excel (.xlsx) workbook")
	ErrHeaderNotFound  = errors.New(`no header row found: the sheet needs columns named "Keywords" and "Urls" in its first 10 rows`)
	ErrNoValidRows     = errors.New("no valid rows found: every row needs a keyword and a URL")
)

// Header names accepted for each known column, compared after removing spaces, dots and case.
var (
	keywordHeaders = map[string]bool{"keywords": true, "keyword": true}
	urlHeaders     = map[string]bool{"urls": true, "url": true}
	volumeHeaders  = map[string]bool{"searchvolume": true, "volume": true}
	serialHeaders  = map[string]bool{"sn": true, "sno": true, "srno": true, "serialno": true}
)

// ImportedRow is one valid data row of an uploaded sheet.
type ImportedRow struct {
	SheetRow       int // 1-based row in the sheet
	Row            CleanRow
	ImportedValues []string // aligned with SheetImport.ImportedHeaders
}

// SkippedRow is a data row that was not imported, with the reason shown to the user.
type SkippedRow struct {
	SheetRow int    `json:"row"`
	Reason   string `json:"reason"`
}

// SheetImport is the parsed layout and rows of an uploaded sheet.
// Column/row numbers are 1-based, matching Excel.
type SheetImport struct {
	SheetName       string
	HeaderRow       int
	KeywordCol      int
	UrlCol          int
	VolumeCol       int // 0 when absent
	SerialCol       int // "SN" column, 0 when absent
	LastCol         int // last non-empty column of the header row
	LastRow         int // last row that has any content
	ImportedHeaders []string
	Rows            []ImportedRow
	Skipped         []SkippedRow

	importedCols []int // 1-based columns of ImportedHeaders, same order
}

// ParseSheet reads an uploaded workbook in the team's sheet layout: the first worksheet whose first
// 10 rows contain a header row with "Keywords" and "Urls". Other columns (SN, Search Volume aside)
// such as "JanRanking" or earlier dates are kept as read-only imported columns.
func ParseSheet(data []byte) (*SheetImport, error) {
	f, err := excelize.OpenReader(bytes.NewReader(data))
	if err != nil {
		return nil, ErrSheetUnreadable
	}
	defer f.Close()

	for _, sheetName := range f.GetSheetList() {
		rows, err := f.GetRows(sheetName)
		if err != nil {
			continue
		}
		result, found := parseRows(f, sheetName, rows)
		if !found {
			continue
		}
		if len(result.Rows) == 0 {
			return nil, ErrNoValidRows
		}
		if len(result.Rows) > config.MaxRowsPerProject {
			return nil, fmt.Errorf("the sheet has %d rows; a project can have at most %d", len(result.Rows), config.MaxRowsPerProject)
		}
		return result, nil
	}
	return nil, ErrHeaderNotFound
}

func parseRows(f *excelize.File, sheetName string, rows [][]string) (*SheetImport, bool) {
	result := &SheetImport{SheetName: sheetName}

	// Find the header row and the known columns
	for r := 0; r < len(rows) && r < headerSearchRows; r++ {
		keywordCol, urlCol, volumeCol, serialCol := 0, 0, 0, 0
		for c, cell := range rows[r] {
			name := headerKey(cell)
			switch {
			case keywordHeaders[name] && keywordCol == 0:
				keywordCol = c + 1
			case urlHeaders[name] && urlCol == 0:
				urlCol = c + 1
			case volumeHeaders[name] && volumeCol == 0:
				volumeCol = c + 1
			case serialHeaders[name] && serialCol == 0:
				serialCol = c + 1
			}
		}
		if keywordCol > 0 && urlCol > 0 {
			result.HeaderRow = r + 1
			result.KeywordCol, result.UrlCol, result.VolumeCol, result.SerialCol = keywordCol, urlCol, volumeCol, serialCol
			result.collectImportedColumns(rows[r])
			break
		}
	}
	if result.HeaderRow == 0 {
		return nil, false
	}

	for r := result.HeaderRow; r < len(rows); r++ {
		cells := rows[r]
		sheetRow := r + 1
		if rowHasContent(cells) {
			result.LastRow = sheetRow
		}

		keyword := cellAt(cells, result.KeywordCol)
		rawUrl := urlFromCell(f, sheetName, result.UrlCol, sheetRow, cellAt(cells, result.UrlCol))
		if strings.TrimSpace(keyword) == "" && strings.TrimSpace(rawUrl) == "" {
			continue // blank or notes-only row
		}

		clean, err := ValidateRow(keyword, rawUrl, parseVolume(cellAt(cells, result.VolumeCol)))
		if err != nil {
			result.Skipped = append(result.Skipped, SkippedRow{SheetRow: sheetRow, Reason: importErrorReason(err)})
			continue
		}

		values := make([]string, len(result.importedCols))
		for i, col := range result.importedCols {
			values[i] = strings.TrimSpace(cellAt(cells, col))
		}
		result.Rows = append(result.Rows, ImportedRow{SheetRow: sheetRow, Row: clean, ImportedValues: values})
	}
	if result.LastRow < result.HeaderRow {
		result.LastRow = result.HeaderRow
	}
	return result, true
}

// collectImportedColumns records the header titles (and positions) of every non-empty column other
// than SN, Keywords, Urls and Search Volume, and the last used header column.
func (s *SheetImport) collectImportedColumns(header []string) {
	s.ImportedHeaders = []string{}
	for c, cell := range header {
		col := c + 1
		title := strings.TrimSpace(cell)
		if title == "" {
			continue
		}
		s.LastCol = col
		if col == s.KeywordCol || col == s.UrlCol || col == s.VolumeCol || col == s.SerialCol {
			continue
		}
		s.ImportedHeaders = append(s.ImportedHeaders, strings.Join(strings.Fields(title), " "))
		s.importedCols = append(s.importedCols, col)
	}
}

// urlFromCell prefers the hyperlink target: sheets often show a shortened link text.
func urlFromCell(f *excelize.File, sheetName string, col, row int, text string) string {
	cellName, err := excelize.CoordinatesToCellName(col, row)
	if err != nil {
		return text
	}
	if ok, target, err := f.GetCellHyperLink(sheetName, cellName); err == nil && ok {
		if t := strings.TrimSpace(target); strings.HasPrefix(strings.ToLower(t), "http") {
			return t
		}
	}
	return text
}

// parseVolume reads "823,000" or "823000"; anything else (empty, "N/A") is treated as unknown.
func parseVolume(raw string) *int64 {
	s := strings.ReplaceAll(strings.TrimSpace(raw), ",", "")
	if s == "" {
		return nil
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil || v < 0 {
		return nil
	}
	n := int64(v)
	return &n
}

func importErrorReason(err error) string {
	switch {
	case errors.Is(err, ErrKeywordRequired):
		return "missing keyword"
	case errors.Is(err, ErrUrlRequired):
		return "missing URL"
	case errors.Is(err, ErrInvalidUrl):
		return "URL is not valid"
	default:
		return err.Error()
	}
}

func headerKey(cell string) string {
	r := strings.NewReplacer(" ", "", ".", "", "_", "", "-", "", "\n", "", "\t", "")
	return strings.ToLower(r.Replace(strings.TrimSpace(cell)))
}

func cellAt(cells []string, col int) string {
	if col <= 0 || col > len(cells) {
		return ""
	}
	return cells[col-1]
}

func rowHasContent(cells []string) bool {
	for _, c := range cells {
		if strings.TrimSpace(c) != "" {
			return true
		}
	}
	return false
}
