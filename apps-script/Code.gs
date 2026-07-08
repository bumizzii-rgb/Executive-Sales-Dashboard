/**
 * Executive Sales Dashboard — Apps Script Web App.
 *
 * Serves the React service layer (src/services/googleSheets/*.ts) with JSON
 * reads from this spreadsheet's tabs. Every endpoint the frontend calls is
 * routed in doGet() below — see apps-script/README.md for the tab/column
 * layout each one reads from and how to deploy this script.
 *
 * Response contract: { data: <T> } on success, { data: null, error: <msg> }
 * on failure — matches callAppsScript() in
 * src/services/googleSheets/appsScriptClient.ts.
 */

var SHEET_NAMES = {
  MONTHLY_KPI: "Monthly.KPI",
  SALES_BY_DEPARTMENT: "Product.Department",
  // NOTE: trailing space is part of the real tab name in the spreadsheet.
  TOP_SELLING_PRODUCTS: "Product.Sale.RawData ",
  COMPANY_SALES: "Company.Sale.RawData",
  // Confirmed real header: Month/Company/Customers/Sales/Per head — a
  // per-company customer count, not the total/new/returning/churned
  // breakdown getCompanyCustomers() needs. See that function's comment.
  COMPANY_CUSTOMERS: "Company.Cust.RawData",
  // NOTE: trailing space is part of the real tab name in the spreadsheet.
  // Confirmed real header: Month/Company/Sales — no reason/returns_units/
  // return_rate_pct. See getCompanyReturns()'s comment.
  COMPANY_RETURNS: "Company.Return.RawData ",
  IMPORT_HISTORY: "ImportHistory",
  // Not yet read by any endpoint — no page in src/pages consumes an org/company
  // display name today, and this tab's real structure is unconfirmed.
  COMPANY_NAME: "Company.Name",
};

function doGet(e) {
  try {
    var endpoint = e.parameter.endpoint;
    var period = e.parameter.period;
    var data = routeEndpoint(endpoint, period);
    return jsonResponse({ data: data });
  } catch (err) {
    return jsonResponse({ data: null, error: err.message });
  }
}

// Apps Script web apps never receive a real CORS preflight for the plain
// GET requests this frontend sends today (no custom headers), so this isn't
// load-bearing yet — but it's here so a future POST/custom-header call
// doesn't silently break. Same JSON-only contract as every other endpoint:
// no HtmlService, no redirect.
function doOptions() {
  return jsonResponse({ data: null });
}

function routeEndpoint(endpoint, period) {
  switch (endpoint) {
    case "dashboard/revenueTrend":
      return getTrend("total_sales", period);
    case "dashboard/customerTrend":
      return getTrend("customers", period);
    case "dashboard/busTrend":
      return getTrend("bus_count", period);
    case "dashboard/salesByDepartment":
      return getSalesByDepartment(period);
    case "monthlyKpi/kpis":
      return getMonthlyKpis(period);
    case "products/topSelling":
      return getTopSellingProducts(period);
    case "companySales/list":
      return getCompanySales(period);
    case "companyCustomers/metrics":
      return getCompanyCustomers(period);
    case "companyReturns/list":
      return getCompanyReturns(period);
    case "import/history":
      return getImportHistory();
    case "sheetsStatus/current":
      return getSheetsStatus();
    default:
      throw new Error('Unknown endpoint "' + endpoint + '"');
  }
}

// ---------------------------------------------------------------------
// Sheet reading helpers
// ---------------------------------------------------------------------

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getSheet(name) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Sheet tab "' + name + '" not found.');
  return sheet;
}

// Reads a tab's header row + data rows into an array of plain objects keyed
// by header name, so every getX() below is decoupled from column order —
// reordering or adding a column in the sheet never requires touching the
// row-parsing logic, only the header row itself.
//
// `headerRowIndex` (0-based, default 0) skips leading rows above the real
// header — the three Company.*.RawData tabs each have a merged title string
// ("Company Sale Raw Data ยอดขายแต่ละบริษัท...") on row 1, with the actual
// header (Month, Company, Customers, Sales, Per head) on row 2.
function readRows(sheetName, headerRowIndex) {
  var startAt = headerRowIndex || 0;
  var values = getSheet(sheetName).getDataRange().getValues();
  if (values.length < startAt + 2) return [];
  var headers = values[startAt];
  var rows = [];
  for (var i = startAt + 1; i < values.length; i++) {
    var row = values[i];
    var isBlank = row.every(function (cell) {
      return cell === "" || cell === null;
    });
    if (isBlank) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
    rows.push(obj);
  }
  return rows;
}

function filterByPeriod(rows, period) {
  return rows.filter(function (row) {
    return String(row.period) === String(period);
  });
}

// Spreadsheet date cells come back from getValues() as objects that are
// date-shaped (real getFullYear/getMonth/getDate methods, correct
// toString() output) but FAIL `instanceof Date` in this runtime — a V8
// Apps Script realm quirk, not a bug in the data. Duck-typing instead of
// `instanceof` is the reliable way to detect them.
function isDateValue(value) {
  return (
    !!value &&
    typeof value.getFullYear === "function" &&
    typeof value.getMonth === "function" &&
    typeof value.getDate === "function"
  );
}

var MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Every "Month" column across the real sheets (Monthly.KPI, Product.
// Department, Product.Sale.RawData, Company.*.RawData) turned out to hold
// actual Date-typed cells, not the "Jan-2026" text originally assumed —
// getValues() returns those as real JS Date objects, and Date#toString()
// doesn't split on "-" the way the old text-only parser expected, so every
// row was silently being dropped as unparseable. Utilities.formatDate with
// the script's own time zone (Asia/Bangkok, per appsscript.json) avoids any
// UTC-conversion day-shift near midnight. The "Jan-2026" text branch is kept
// as a fallback in case a tab is ever entered as plain text instead of a
// real date, and returns null for anything unparseable so stray legend/
// summary rows mixed into a sheet are skipped rather than crashing the read.
function monthKeyFromLabel(raw) {
  if (isDateValue(raw)) {
    return Utilities.formatDate(raw, Session.getScriptTimeZone(), "yyyy-MM");
  }
  var str = String(raw || "").trim();
  var parts = str.split("-");
  if (parts.length !== 2) return null;
  var monthIndex = MONTH_ABBR.indexOf(parts[0]);
  if (monthIndex === -1) return null;
  var year = Number(parts[1]);
  if (!year) return null;
  var month = String(monthIndex + 1);
  if (month.length < 2) month = "0" + month;
  return year + "-" + month;
}

// Reads a tab and attaches a normalized `.period` ("2026-01") field derived
// from `monthColumn`, dropping any row whose value there isn't a parseable
// month (legend cells, section headers, blank trailing rows, etc).
// `headerRowIndex` is forwarded to readRows() — see its comment.
function readRowsWithPeriod(sheetName, monthColumn, headerRowIndex) {
  var rows = readRows(sheetName, headerRowIndex);
  var withPeriod = [];
  for (var i = 0; i < rows.length; i++) {
    var period = monthKeyFromLabel(rows[i][monthColumn]);
    if (!period) continue;
    rows[i].period = period;
    withPeriod.push(rows[i]);
  }
  return withPeriod;
}

// ---------------------------------------------------------------------
// Endpoint handlers — one per row in ARCHITECTURE's service layer
// ---------------------------------------------------------------------

// Monthly.KPI is a WIDE table on the real sheet — one row per month, one
// column per metric — not the long/key-value shape this app was originally
// built against. This list is the confirmed mapping from the real column
// headers to the kpi_key set src/hooks/useMonthlyKPI.ts already knows how to
// display (KPI_DISPLAY_META there has an icon/gradient for exactly these 9
// keys), so nothing on the React side needs to change.
var MONTHLY_KPI_METRICS = [
  { column: "Bus count", kpi_key: "bus_count", kpi_label: "Bus Count", unit: "count" },
  { column: "Customers", kpi_key: "customers", kpi_label: "Customers", unit: "count" },
  { column: "Units Sold", kpi_key: "units_sold", kpi_label: "Units Sold", unit: "count" },
  { column: "Bills", kpi_key: "bills", kpi_label: "Bills", unit: "count" },
  { column: "Total Sale", kpi_key: "total_sales", kpi_label: "Total Sales", unit: "currency" },
  { column: "Return Units", kpi_key: "return_units", kpi_label: "Return Units", unit: "count" },
  { column: "Return Amount", kpi_key: "return_amount", kpi_label: "Return Amount", unit: "currency" },
  { column: "AOV(Avg.Sale/Bill", kpi_key: "avg_sale_per_bill", kpi_label: "Average Sale per Bill", unit: "currency" },
  { column: "Return%", kpi_key: "return_pct", kpi_label: "Return %", unit: "percent" },
];

// For these KPIs a decrease is the good outcome (fewer/cheaper returns) —
// mirrors NEGATIVE_IS_GOOD-style handling already used on the frontend.
var NEGATIVE_IS_GOOD_KPIS = { return_units: true, return_amount: true, return_pct: true };

// The sheet has a single "MoM %" column plus a "%Diff"/"Return % criteria"
// pair that looks like a red/orange/green threshold legend bleeding into the
// export, not a real per-KPI trend figure — neither is unambiguous enough to
// map to one specific KPI's trend, so trend is instead computed here by
// comparing each KPI's value to its own prior-month value, which works
// uniformly for all 9 KPIs and never needs the legend parsed at all.
function readMonthlyKpiRows() {
  var rows = readRowsWithPeriod(SHEET_NAMES.MONTHLY_KPI, "Month");
  rows.sort(function (a, b) {
    return a.period.localeCompare(b.period);
  });
  return rows;
}

function buildKpiRow(row, metric, previousRow) {
  var value = Number(row[metric.column]);
  var kpiRow = {
    id: row.period + "-" + metric.kpi_key,
    kpi_key: metric.kpi_key,
    kpi_label: metric.kpi_label,
    kpi_value: value,
    unit: metric.unit,
  };

  if (previousRow) {
    var prevValue = Number(previousRow[metric.column]);
    if (prevValue) {
      var changePercent = ((value - prevValue) / Math.abs(prevValue)) * 100;
      kpiRow.trend = {
        direction: changePercent > 0 ? "up" : changePercent < 0 ? "down" : "flat",
        percent: Math.abs(Math.round(changePercent * 10) / 10),
        positiveDirection: NEGATIVE_IS_GOOD_KPIS[metric.kpi_key] ? "down" : undefined,
      };
    }
  }

  return kpiRow;
}

function getMonthlyKpis(period) {
  var rows = readMonthlyKpiRows();
  var targetIndex = -1;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].period === period) {
      targetIndex = i;
      break;
    }
  }
  if (targetIndex === -1) return [];

  var targetRow = rows[targetIndex];
  var previousRow = targetIndex > 0 ? rows[targetIndex - 1] : null;
  var result = [];
  for (var m = 0; m < MONTHLY_KPI_METRICS.length; m++) {
    result.push(buildKpiRow(targetRow, MONTHLY_KPI_METRICS[m], previousRow));
  }
  return result;
}

// Trailing-12-month series for one kpi_key, ending at `period` — Revenue/
// Customer/Bus Trend all read the same Monthly.KPI tab as the Executive KPI
// cards so the numbers never disagree.
function getTrend(kpiKey, period) {
  var metric = null;
  for (var m = 0; m < MONTHLY_KPI_METRICS.length; m++) {
    if (MONTHLY_KPI_METRICS[m].kpi_key === kpiKey) {
      metric = MONTHLY_KPI_METRICS[m];
      break;
    }
  }
  if (!metric) return [];

  var rows = readMonthlyKpiRows();
  var periods = rows.map(function (row) {
    return row.period;
  });
  var endIndex = period ? periods.indexOf(period) : periods.length - 1;
  if (endIndex === -1) endIndex = periods.length - 1;
  var startIndex = Math.max(0, endIndex - 11);

  return rows.slice(startIndex, endIndex + 1).map(function (row) {
    return { label: monthLabel(row.period), value: Number(row[metric.column]) };
  });
}

function monthLabel(period) {
  var monthIndex = Number(String(period).split("-")[1]) - 1;
  return MONTH_ABBR[monthIndex] || period;
}

// Product.Department's real headers are Thai — confirmed via direct
// inspection: "Month", "ชื่อแผนกสินค้า" (department name), "ยอดขาย (บาท)"
// (sales value, THB), "% ยอดขาย" (sales %, not needed — DepartmentSales has
// no pct field), "จำนวน (ชิ้น)" (units sold), "รวมข้อมูลทั้งหมด" (a
// pre-formatted summary string, not needed).
function getSalesByDepartment(period) {
  return filterByPeriod(
    readRowsWithPeriod(SHEET_NAMES.SALES_BY_DEPARTMENT, "Month"),
    period
  ).map(function (row) {
    return {
      label: row["ชื่อแผนกสินค้า"],
      value: Number(row["ยอดขาย (บาท)"]),
      units: Number(row["จำนวน (ชิ้น)"]),
    };
  });
}

// Product.Sale.RawData's real headers are Thai — confirmed via direct
// inspection: "เดือน" (date — one row per sale, not per month), "รหัสสินค้า"
// (product code), "สินค้า" (product name), "จำนวน" (units), "ยอดขาย(บัญชี)"
// (sale amount). It's transaction-level raw data (multiple rows per product
// per month), not a pre-aggregated monthly total, so this aggregates by
// product_code within the period before returning — matching the
// RawTopSellingProduct[] shape src/hooks/useProducts.ts already sorts/ranks
// client-side.
function getTopSellingProducts(period) {
  var rows = filterByPeriod(
    readRowsWithPeriod(SHEET_NAMES.TOP_SELLING_PRODUCTS, "เดือน"),
    period
  );

  var totalsByCode = {};
  var order = [];
  rows.forEach(function (row) {
    var code = String(row["รหัสสินค้า"]);
    if (!totalsByCode[code]) {
      totalsByCode[code] = {
        product_code: code,
        product_name: row["สินค้า"],
        units_sold: 0,
        total_sale: 0,
      };
      order.push(code);
    }
    totalsByCode[code].units_sold += Number(row["จำนวน"]) || 0;
    totalsByCode[code].total_sale += Number(row["ยอดขาย(บัญชี)"]) || 0;
  });

  return order.map(function (code) {
    return totalsByCode[code];
  });
}

// Company.Sale.RawData's real layout: row 1 is a merged title string
// ("Company Sale Raw Data ยอดขายแต่ละบริษัทเรียงตามลำดับ"), row 2 is the
// real header (Month, Company, Customers, Sales, Per head — "Per head" is
// re-derived client-side per CompanySalesRow's doc comment, so it's not read
// here). No "id" column exists, so one is synthesized from period + company,
// which is unique per row and stable across re-reads.
function getCompanySales(period) {
  return filterByPeriod(
    readRowsWithPeriod(SHEET_NAMES.COMPANY_SALES, "Month", 1),
    period
  )
    // A future month can have its date cell filled in on this sheet before
    // the Company/Customers/Sales cells are entered — readRows() only skips
    // rows that are *entirely* blank, so that row survives with a real
    // period but an empty Company. Drop it rather than surface a phantom
    // zero-value company entry.
    .filter(function (row) {
      return row.Company;
    })
    .map(function (row) {
      return {
        id: row.period + "-" + row.Company,
        company: row.Company,
        customers: Number(row.Customers),
        total_sale: Number(row.Sales),
      };
    });
}

// Company.Cust.RawData's real header (row 2, after a merged title row) is
// Month/Company/Customers/Sales/Per head — a per-company customer count.
// There is no new/returning/churned breakdown anywhere in this sheet, so
// those 3 metrics cannot be produced without inventing numbers — they're
// intentionally not in this function's output. The one metric that IS a
// real, non-fabricated figure is the total customer count for the period,
// which is a straight sum of the sheet's own "Customers" column (no
// classification/assumption involved), so that's the only element this
// returns.
function getCompanyCustomers(period) {
  var rows = filterByPeriod(
    readRowsWithPeriod(SHEET_NAMES.COMPANY_CUSTOMERS, "Month", 1),
    period
  ).filter(function (row) {
    return row.Company;
  });

  if (rows.length === 0) return [];

  var totalCustomers = rows.reduce(function (sum, row) {
    return sum + (Number(row.Customers) || 0);
  }, 0);

  return [
    {
      id: period + "-total_customers",
      metric_key: "total_customers",
      metric_label: "Total Customers",
      metric_value: totalCustomers,
    },
  ];
}

// Company.Return.RawData's real header (row 2, after a merged "Top Company
// Return" title row) is just Month/Company/Sales — one aggregate return
// value per company. There is no reason, no unit count, and no rate
// anywhere in this sheet, so returns_units/return_rate_pct/reason are
// intentionally omitted from the response rather than invented — the
// frontend (CompanyReturns.tsx, Dashboard.tsx) has been updated to treat
// them as optional and render "no data" instead of a fabricated number.
// "Sales" here is genuinely the return value, so it maps to returns_value
// with no transformation.
function getCompanyReturns(period) {
  return filterByPeriod(
    readRowsWithPeriod(SHEET_NAMES.COMPANY_RETURNS, "Month", 1),
    period
  )
    .filter(function (row) {
      return row.Company;
    })
    .map(function (row) {
      return {
        id: row.period + "-" + row.Company,
        company: row.Company,
        returns_value: Number(row.Sales),
      };
    });
}

// ImportHistory's real columns: ImportID, ImportDate, User, SourceSheet,
// RecordsImported, Status, Message. There's no uploaded-filename or
// target-month column as such, so file_name reuses SourceSheet's real value
// (which tab the import came from) and target_month is a plain reformat of
// the real ImportDate — neither invents a new fact, both are the sheet's
// own data under the frontend's field names. success_count/error_count are
// NOT included: the sheet has only one aggregate RecordsImported count and
// a single Status per import, with no per-row success/failure breakdown, so
// there is no real value to report for those two fields — see
// ImportBatch's comment in src/features/import/types.ts for the frontend
// contract this leaves those fields absent from.
var IMPORT_STATUS_KEYWORDS = [
  { match: "partial", status: "partial" },
  { match: "fail", status: "failed" },
  { match: "error", status: "failed" },
  { match: "process", status: "processing" },
  { match: "pend", status: "pending" },
];

function normalizeImportStatus(raw) {
  var s = String(raw || "").trim().toLowerCase();
  for (var i = 0; i < IMPORT_STATUS_KEYWORDS.length; i++) {
    if (s.indexOf(IMPORT_STATUS_KEYWORDS[i].match) !== -1) {
      return IMPORT_STATUS_KEYWORDS[i].status;
    }
  }
  return "completed";
}

function getImportHistory() {
  return readRows(SHEET_NAMES.IMPORT_HISTORY).map(function (row) {
    var importDate = row.ImportDate;

    return {
      id: String(row.ImportID),
      file_name: row.SourceSheet,
      target_month:
        isDateValue(importDate)
          ? Utilities.formatDate(importDate, Session.getScriptTimeZone(), "MMMM yyyy")
          : String(importDate),
      uploaded_by: row.User,
      status: normalizeImportStatus(row.Status),
      row_count: Number(row.RecordsImported) || 0,
      created_at:
        isDateValue(importDate)
          ? importDate.toISOString()
          : String(importDate),
    };
  });
}

// Computed live from the spreadsheet itself rather than a maintained tab —
// "connected" and "rows loaded" should reflect reality automatically, not
// require someone to remember to update a status row every sync.
function getSheetsStatus() {
  var sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  var rowsLoaded = 0;
  sheets.forEach(function (sheet) {
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) rowsLoaded += lastRow - 1;
  });
  return {
    connectionStatus: "connected",
    lastSyncedAt: new Date().toISOString(),
    connectedSheets: sheets.length,
    rowsLoaded: rowsLoaded,
    health: "Healthy",
  };
}
