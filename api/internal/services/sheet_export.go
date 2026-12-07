package services

import (
	"bytes"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"serptrail/internal/database"
	"serptrail/internal/models"

	"github.com/xuri/excelize/v2"
)

// Rank cell fills, the same light colors the team's Google Sheet uses.
const (
	fillBetter = "D9EAD3" // green: rank improved vs the previous date column
	fillWorse  = "F4CCCC" // red: rank dropped
	fillSame   = "FFF2CC" // yellow: unchanged
	headerFill = "1F3A5F" // navy header rows
	borderGray = "D0D7E2"
	dateNumFmt = "m/d/yyyy"
	exportFont = "Arial"
)

// Trend values returned by RankTrend
const (
	TrendBetter = "better"
	TrendWorse  = "worse"
	TrendSame   = "same"
)

var fileNameUnsafe = regexp.MustCompile(`[^A-Za-z0-9._-]+`)

// RankTrend compares a rank with the previous date column: lower is better. Empty when either
// value is missing (first column, failed cell).
func RankTrend(prev, cur *int) string {
	if prev == nil || cur == nil {
		return ""
	}
	switch {
	case *cur < *prev:
		return TrendBetter
	case *cur > *prev:
		return TrendWorse
	default:
		return TrendSame
	}
}

func trendFill(trend string) string {
	switch trend {
	case TrendBetter:
		return fillBetter
	case TrendWorse:
		return fillWorse
	case TrendSame:
		return fillSame
	}
	return ""
}

// exportData is everything needed to write a project's sheet.
type exportData struct {
	project models.Project
	rows    []models.TrackedUrl
	dates   []string                // sorted YYYY-MM-DD
	ranks   map[uint]map[string]int // rowID → date → rank; failed cells are absent
	sheet   *models.ProjectSheet
}

// BuildExport returns the project's .xlsx and its download file name. A project with an uploaded
// sheet gets a copy of that file with new date columns appended; otherwise a sheet in the team's
// layout is generated. The stored original is never modified, so every download is rebuilt the same way.
func BuildExport(project models.Project) ([]byte, string, error) {
	data, err := loadExportData(project)
	if err != nil {
		return nil, "", err
	}

	var out []byte
	if data.sheet != nil {
		out, err = appendToUploadedSheet(data)
	} else {
		out, err = generateSheet(data)
	}
	if err != nil {
		return nil, "", err
	}
	return out, exportFileName(project.Name), nil
}

func loadExportData(project models.Project) (*exportData, error) {
	data := &exportData{project: project, ranks: map[uint]map[string]int{}}

	if err := database.DB.Where("project_id = ?", project.ID).Order("position asc, id asc").Find(&data.rows).Error; err != nil {
		return nil, err
	}
	rowIDs := make([]uint, len(data.rows))
	for i, r := range data.rows {
		rowIDs[i] = r.ID
	}

	dateSet := map[string]bool{}
	if len(rowIDs) > 0 {
		var results []models.RankResult
		if err := database.DB.Where("tracked_url_id IN ?", rowIDs).Find(&results).Error; err != nil {
			return nil, err
		}
		for _, r := range results {
			dateSet[r.RankDate] = true
			if r.Status == models.RankStatusFailed {
				continue
			}
			if data.ranks[r.TrackedUrlID] == nil {
				data.ranks[r.TrackedUrlID] = map[string]int{}
			}
			data.ranks[r.TrackedUrlID][r.RankDate] = r.Rank
		}
	}
	for d := range dateSet {
		data.dates = append(data.dates, d)
	}
	sort.Strings(data.dates)

	var sheet models.ProjectSheet
	if err := database.DB.Where("project_id = ?", project.ID).Limit(1).Find(&sheet).Error; err != nil {
		return nil, err
	}
	if sheet.ID != 0 {
		data.sheet = &sheet
	}
	return data, nil
}

func (d *exportData) rankAt(rowID uint, date string) *int {
	if v, ok := d.ranks[rowID][date]; ok {
		return &v
	}
	return nil
}

// ── Generated sheet (projects without an upload) ─────────────────────────────

func generateSheet(d *exportData) ([]byte, error) {
	f := excelize.NewFile()
	defer f.Close()
	sh := "Rankings"
	if err := f.SetSheetName("Sheet1", sh); err != nil {
		return nil, err
	}

	st, err := newGeneratedStyles(f)
	if err != nil {
		return nil, err
	}

	headers := append([]string{"SN", "Keywords", "Urls", "Search Volume"}, d.project.ImportedHeaders...)
	firstDateCol := len(headers) + 1
	lastCol := len(headers) + len(d.dates)

	// Row 1: day names over date columns; row 2: headers and dates
	for col := 1; col <= max(lastCol, len(headers)); col++ {
		setStyle(f, sh, col, 1, st.header)
	}
	for i, h := range headers {
		setValue(f, sh, i+1, 2, h)
		setStyle(f, sh, i+1, 2, st.header)
	}
	for i, date := range d.dates {
		col := firstDateCol + i
		t, _ := time.Parse(DateLayout, date)
		setValue(f, sh, col, 1, t.Weekday().String())
		setValue(f, sh, col, 2, t)
		setStyle(f, sh, col, 2, st.headerDate)
	}

	for i, row := range d.rows {
		r := i + 3
		setValue(f, sh, 1, r, i+1)
		setValue(f, sh, 2, r, row.Keyword)
		setValue(f, sh, 3, r, row.Url)
		if cell, err := excelize.CoordinatesToCellName(3, r); err == nil {
			f.SetCellHyperLink(sh, cell, row.Url, "External")
		}
		if row.SearchVolume != nil {
			setValue(f, sh, 4, r, *row.SearchVolume)
		}
		setStyle(f, sh, 1, r, st.center)
		setStyle(f, sh, 2, r, st.text)
		setStyle(f, sh, 3, r, st.link)
		setStyle(f, sh, 4, r, st.number)
		for j := range d.project.ImportedHeaders {
			col := 5 + j
			if j < len(row.ImportedValues) {
				setValue(f, sh, col, r, numberOrText(row.ImportedValues[j]))
			}
			setStyle(f, sh, col, r, st.center)
		}

		var prev *int
		for k, date := range d.dates {
			col := firstDateCol + k
			cur := d.rankAt(row.ID, date)
			if cur != nil {
				setValue(f, sh, col, r, *cur)
			}
			setStyle(f, sh, col, r, st.rank[RankTrend(prev, cur)])
			prev = cur
		}
	}

	widths := map[int]float64{1: 6, 2: 30, 3: 44, 4: 15}
	for col, w := range widths {
		name, _ := excelize.ColumnNumberToName(col)
		f.SetColWidth(sh, name, name, w)
	}
	if lastCol >= 5 {
		from, _ := excelize.ColumnNumberToName(5)
		to, _ := excelize.ColumnNumberToName(lastCol)
		f.SetColWidth(sh, from, to, 13)
	}
	f.SetRowHeight(sh, 1, 22)
	f.SetRowHeight(sh, 2, 22)
	f.SetPanes(sh, &excelize.Panes{Freeze: true, XSplit: 4, YSplit: 2, TopLeftCell: "E3", ActivePane: "bottomRight"})

	buf, err := f.WriteToBuffer()
	if err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

type generatedStyles struct {
	header, headerDate, center, text, link, number int
	rank                                           map[string]int // trend → style
}

func newGeneratedStyles(f *excelize.File) (*generatedStyles, error) {
	border := []excelize.Border{
		{Type: "left", Color: borderGray, Style: 1}, {Type: "right", Color: borderGray, Style: 1},
		{Type: "top", Color: borderGray, Style: 1}, {Type: "bottom", Color: borderGray, Style: 1},
	}
	center := &excelize.Alignment{Horizontal: "center", Vertical: "center"}
	headerFont := &excelize.Font{Bold: true, Color: "FFFFFF", Family: exportFont, Size: 11}
	bodyFont := &excelize.Font{Family: exportFont, Size: 10}
	fmtDate := dateNumFmt

	specs := []*excelize.Style{
		{Font: headerFont, Fill: solidFill(headerFill), Alignment: center, Border: border},
		{Font: headerFont, Fill: solidFill(headerFill), Alignment: center, Border: border, CustomNumFmt: &fmtDate},
		{Font: bodyFont, Alignment: center, Border: border},
		{Font: bodyFont, Alignment: &excelize.Alignment{Vertical: "center", WrapText: true}, Border: border},
		{Font: &excelize.Font{Family: exportFont, Size: 10, Color: "1155CC", Underline: "single"}, Alignment: &excelize.Alignment{Vertical: "center"}, Border: border},
		{Font: bodyFont, Alignment: center, Border: border, NumFmt: 3}, // #,##0
	}
	ids := make([]int, len(specs))
	for i, s := range specs {
		id, err := f.NewStyle(s)
		if err != nil {
			return nil, err
		}
		ids[i] = id
	}
	st := &generatedStyles{header: ids[0], headerDate: ids[1], center: ids[2], text: ids[3], link: ids[4], number: ids[5], rank: map[string]int{}}
	for _, trend := range []string{"", TrendBetter, TrendWorse, TrendSame} {
		s := &excelize.Style{Font: bodyFont, Alignment: center, Border: border}
		if fill := trendFill(trend); fill != "" {
			s.Fill = solidFill(fill)
		}
		id, err := f.NewStyle(s)
		if err != nil {
			return nil, err
		}
		st.rank[trend] = id
	}
	return st, nil
}

// ── Uploaded sheet (append new date columns to the user's own file) ─────────

func appendToUploadedSheet(d *exportData) ([]byte, error) {
	f, err := excelize.OpenReader(bytes.NewReader(d.sheet.FileData))
	if err != nil {
		return nil, err
	}
	defer f.Close()
	s := d.sheet
	sh := s.SheetName
	dayRow := s.HeaderRow - 1 // 0 when the header is the first row (no day-name row)

	// Date columns already in the file: a scraped date that's there is filled in place, not duplicated
	dateCols := existingDateColumns(f, sh, s.HeaderRow, s.LastCol)
	isDateCol := map[int]bool{}
	for _, col := range dateCols {
		isDateCol[col] = true
	}
	nextCol := s.LastCol + 1
	for _, date := range d.dates {
		if _, ok := dateCols[date]; !ok {
			dateCols[date] = nextCol
			isDateCol[nextCol] = true
			nextCol++
		}
	}
	lastCol := max(nextCol-1, s.LastCol)

	styler := newStyleCopier(f, sh)
	templateCol := s.LastCol

	// Headers of new columns copy the style of the file's last header column
	for _, date := range d.dates {
		col := dateCols[date]
		if col <= s.LastCol {
			continue
		}
		t, _ := time.Parse(DateLayout, date)
		if dayRow >= 1 {
			setValue(f, sh, col, dayRow, t.Weekday().String())
			setStyle(f, sh, col, dayRow, styler.copyStyle(templateCol, dayRow, styleOpts{keepFill: true}))
		}
		setValue(f, sh, col, s.HeaderRow, t)
		setStyle(f, sh, col, s.HeaderRow, styler.copyStyle(templateCol, s.HeaderRow, styleOpts{keepFill: true, asDate: true}))
		copyColWidth(f, sh, templateCol, col)
	}

	// Rows added in the app go below the sheet's last row, styled like that row, numbered after
	// the sheet's last SN
	nextRow := s.LastRow + 1
	nextSerial := lastSerial(f, sh, s)
	for _, row := range d.rows {
		r := 0
		if row.SheetRow != nil {
			r = *row.SheetRow
		} else {
			r = nextRow
			nextRow++
			for col := 1; col <= s.LastCol; col++ {
				setStyle(f, sh, col, r, styler.copyStyle(col, s.LastRow, styleOpts{}))
			}
			if s.SerialCol > 0 && nextSerial > 0 {
				setValue(f, sh, s.SerialCol, r, nextSerial)
				nextSerial++
			}
			setValue(f, sh, s.KeywordCol, r, row.Keyword)
			setValue(f, sh, s.UrlCol, r, row.Url)
			if cell, err := excelize.CoordinatesToCellName(s.UrlCol, r); err == nil {
				f.SetCellHyperLink(sh, cell, row.Url, "External")
			}
			if s.VolumeCol > 0 && row.SearchVolume != nil {
				setValue(f, sh, s.VolumeCol, r, *row.SearchVolume)
			}
		}

		// Write ranks left to right so each trend compares with the column just before it
		for col := s.LastCol + 1; col <= lastCol; col++ {
			setStyle(f, sh, col, r, styler.copyStyle(templateCol, rowForTemplate(r, s.LastRow), styleOpts{}))
		}
		for _, date := range d.dates {
			col := dateCols[date]
			cur := d.rankAt(row.ID, date)
			if cur == nil {
				continue
			}
			setValue(f, sh, col, r, *cur)
			var prev *int
			if isDateCol[col-1] {
				prev = numericCell(f, sh, col-1, r)
			}
			// A date already in the file keeps that cell's own look; new columns copy the last column
			source := templateCol
			if col <= s.LastCol {
				source = col
			}
			setStyle(f, sh, col, r, styler.copyStyle(source, rowForTemplate(r, s.LastRow), styleOpts{fill: trendFill(RankTrend(prev, cur))}))
		}
	}

	buf, err := f.WriteToBuffer()
	if err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// lastSerial returns the next SN after the highest one in the sheet, or 0 when there's no SN column.
func lastSerial(f *excelize.File, sh string, s *models.ProjectSheet) int {
	if s.SerialCol == 0 {
		return 0
	}
	highest := 0
	for r := s.HeaderRow + 1; r <= s.LastRow; r++ {
		if v := numericCell(f, sh, s.SerialCol, r); v != nil && *v > highest {
			highest = *v
		}
	}
	return highest + 1
}

// rowForTemplate picks the row whose style a cell copies: the row itself inside the original
// data range, the last original row for rows appended below it.
func rowForTemplate(r, lastRow int) int {
	if r > lastRow {
		return lastRow
	}
	return r
}

// existingDateColumns maps YYYY-MM-DD → column for header cells that hold a date.
func existingDateColumns(f *excelize.File, sh string, headerRow, lastCol int) map[string]int {
	out := map[string]int{}
	for col := 1; col <= lastCol; col++ {
		cell, err := excelize.CoordinatesToCellName(col, headerRow)
		if err != nil {
			continue
		}
		raw, err := f.GetCellValue(sh, cell, excelize.Options{RawCellValue: true})
		if err != nil || strings.TrimSpace(raw) == "" {
			continue
		}
		if date, ok := parseHeaderDate(raw); ok {
			if _, dup := out[date]; !dup {
				out[date] = col
			}
		}
	}
	return out
}

// parseHeaderDate reads an Excel date serial (e.g. 46058) or a text date like "2/5/2026" or "2026-02-05".
func parseHeaderDate(raw string) (string, bool) {
	raw = strings.TrimSpace(raw)
	if serial, err := strconv.ParseFloat(raw, 64); err == nil {
		// Plausible serials only (years ~2000-2100), so rank-like numbers aren't read as dates
		if serial < 36526 || serial > 73051 {
			return "", false
		}
		t, err := excelize.ExcelDateToTime(serial, false)
		if err != nil {
			return "", false
		}
		return t.Format(DateLayout), true
	}
	for _, layout := range []string{"1/2/2006", "2006-01-02", "01/02/2006"} {
		if t, err := time.Parse(layout, raw); err == nil {
			return t.Format(DateLayout), true
		}
	}
	return "", false
}

func numericCell(f *excelize.File, sh string, col, row int) *int {
	cell, err := excelize.CoordinatesToCellName(col, row)
	if err != nil {
		return nil
	}
	raw, err := f.GetCellValue(sh, cell, excelize.Options{RawCellValue: true})
	if err != nil {
		return nil
	}
	v, err := strconv.ParseFloat(strings.TrimSpace(raw), 64)
	if err != nil {
		return nil
	}
	n := int(v)
	return &n
}

// styleCopier derives new cell styles from existing cells (keeping fonts, borders, alignment)
// and caches them so the workbook doesn't fill up with duplicate styles.
type styleCopier struct {
	f     *excelize.File
	sh    string
	cache map[string]int
}

func newStyleCopier(f *excelize.File, sh string) *styleCopier {
	return &styleCopier{f: f, sh: sh, cache: map[string]int{}}
}

// styleOpts says how a copied style differs from its source cell.
type styleOpts struct {
	keepFill bool   // header cells keep their own fill
	fill     string // data cells: trend fill, or none so an old red/green doesn't leak into a new cell
	asDate   bool   // header date cells get a date number format
}

// copyStyle returns the style of (col,row) adjusted by opts.
func (s *styleCopier) copyStyle(col, row int, opts styleOpts) int {
	cell, err := excelize.CoordinatesToCellName(col, row)
	if err != nil {
		return 0
	}
	baseID, err := s.f.GetCellStyle(s.sh, cell)
	if err != nil {
		return 0
	}
	key := fmt.Sprintf("%d|%+v", baseID, opts)
	if id, ok := s.cache[key]; ok {
		return id
	}
	style, err := s.f.GetStyle(baseID)
	if err != nil || style == nil {
		style = &excelize.Style{}
	}
	if !opts.keepFill {
		style.Fill = excelize.Fill{}
		if opts.fill != "" {
			style.Fill = solidFill(opts.fill)
		}
	}
	if opts.asDate {
		format := dateNumFmt
		style.NumFmt = 0
		style.CustomNumFmt = &format
	}
	id, err := s.f.NewStyle(style)
	if err != nil {
		return baseID
	}
	s.cache[key] = id
	return id
}

func copyColWidth(f *excelize.File, sh string, fromCol, toCol int) {
	from, err1 := excelize.ColumnNumberToName(fromCol)
	to, err2 := excelize.ColumnNumberToName(toCol)
	if err1 != nil || err2 != nil {
		return
	}
	if w, err := f.GetColWidth(sh, from); err == nil {
		f.SetColWidth(sh, to, to, w)
	}
}

// ── Helpers ──────────────────────────────────────────────────────────────────

func solidFill(color string) excelize.Fill {
	return excelize.Fill{Type: "pattern", Pattern: 1, Color: []string{color}}
}

func setValue(f *excelize.File, sh string, col, row int, v interface{}) {
	if cell, err := excelize.CoordinatesToCellName(col, row); err == nil {
		f.SetCellValue(sh, cell, v)
	}
}

func setStyle(f *excelize.File, sh string, col, row, style int) {
	if cell, err := excelize.CoordinatesToCellName(col, row); err == nil {
		f.SetCellStyle(sh, cell, cell, style)
	}
}

// numberOrText writes "101" as a number (so Excel can sort/compare it) and anything else as text.
func numberOrText(v string) interface{} {
	if n, err := strconv.ParseFloat(strings.ReplaceAll(v, ",", ""), 64); err == nil && v != "" {
		return n
	}
	return v
}

func exportFileName(projectName string) string {
	name := strings.Trim(fileNameUnsafe.ReplaceAllString(strings.ToLower(projectName), "-"), "-.")
	if name == "" {
		name = "project"
	}
	if len(name) > 60 {
		name = name[:60]
	}
	return fmt.Sprintf("%s-ranks-%s.xlsx", name, Today())
}
