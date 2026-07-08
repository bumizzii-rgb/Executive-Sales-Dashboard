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
  TOP_SELLING_PRODUCTS: "Product.Sale.RawData",
  COMPANY_SALES: "Company.Sale.RawData",
  COMPANY_CUSTOMERS: "Company.Cust.RawData",
  COMPANY_RETURNS: "Company.Return.RawData",
  IMPORT_HISTORY: "ImportHistory",
  COMPANY_NAME: "Company.Name"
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
function readRows(sheetName) {
  var values = getSheet(sheetName).getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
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

function toTrend(row) {
  if (!row.trend_direction) return undefined;
  return {
    direction: row.trend_direction,
    percent: Number(row.trend_percent),
    positiveDirection: row.trend_positive_direction || undefined,
  };
}

// ---------------------------------------------------------------------
// Endpoint handlers — one per row in ARCHITECTURE's service layer
// ---------------------------------------------------------------------

function getMonthlyKpis(period) {
  return filterByPeriod(readRows(SHEET_NAMES.MONTHLY_KPI), period).map(
    function (row) {
      return {
        id: period + "-" + row.kpi_key,
        kpi_key: row.kpi_key,
        kpi_label: row.kpi_label,
        kpi_value: Number(row.kpi_value),
        unit: row.unit,
        trend: toTrend(row),
      };
    }
  );
}

// Trailing-12-month series for one kpi_key, ending at `period` — Revenue/
// Customer/Bus Trend all read the same MonthlyKPI tab as the Executive KPI
// cards so the numbers never disagree.
function getTrend(kpiKey, period) {
  var rows = readRows(SHEET_NAMES.MONTHLY_KPI).filter(function (row) {
    return row.kpi_key === kpiKey;
  });
  rows.sort(function (a, b) {
    return String(a.period).localeCompare(String(b.period));
  });

  var periods = rows.map(function (row) {
    return String(row.period);
  });
  var endIndex = period ? periods.indexOf(String(period)) : periods.length - 1;
  if (endIndex === -1) endIndex = periods.length - 1;
  var startIndex = Math.max(0, endIndex - 11);

  return rows.slice(startIndex, endIndex + 1).map(function (row) {
    return { label: monthLabel(row.period), value: Number(row.kpi_value) };
  });
}

function monthLabel(period) {
  var monthIndex = Number(String(period).split("-")[1]) - 1;
  var names = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return names[monthIndex] || period;
}

function getSalesByDepartment(period) {
  return filterByPeriod(
    readRows(SHEET_NAMES.SALES_BY_DEPARTMENT),
    period
  ).map(function (row) {
    return {
      label: row.label,
      value: Number(row.value),
      units: Number(row.units),
    };
  });
}

function getTopSellingProducts(period) {
  return filterByPeriod(
    readRows(SHEET_NAMES.TOP_SELLING_PRODUCTS),
    period
  ).map(function (row) {
    return {
      product_code: row.product_code,
      product_name: row.product_name,
      units_sold: Number(row.units_sold),
      total_sale: Number(row.total_sale),
    };
  });
}

function getCompanySales(period) {
  return filterByPeriod(readRows(SHEET_NAMES.COMPANY_SALES), period).map(
    function (row) {
      return {
        id: String(row.id),
        company: row.company,
        customers: Number(row.customers),
        total_sale: Number(row.total_sale),
      };
    }
  );
}

function getCompanyCustomers(period) {
  return filterByPeriod(readRows(SHEET_NAMES.COMPANY_CUSTOMERS), period).map(
    function (row) {
      return {
        id: String(row.id),
        metric_key: row.metric_key,
        metric_label: row.metric_label,
        metric_value: Number(row.metric_value),
        trend: toTrend(row),
      };
    }
  );
}

function getCompanyReturns(period) {
  return filterByPeriod(readRows(SHEET_NAMES.COMPANY_RETURNS), period).map(
    function (row) {
      return {
        id: String(row.id),
        company: row.company,
        reason: row.reason,
        returns_units: Number(row.returns_units),
        returns_value: Number(row.returns_value),
        return_rate_pct: Number(row.return_rate_pct),
      };
    }
  );
}

function getImportHistory() {
  return readRows(SHEET_NAMES.IMPORT_HISTORY).map(function (row) {
    return {
      id: String(row.id),
      file_name: row.file_name,
      target_month: row.target_month,
      uploaded_by: row.uploaded_by,
      status: row.status,
      row_count: Number(row.row_count),
      success_count: Number(row.success_count),
      error_count: Number(row.error_count),
      created_at:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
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
