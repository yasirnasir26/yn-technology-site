/**
 * ============================================================================
 * YN TECHNOLOGY — GOOGLE SHEETS DEEP-ANALYSIS DATA STORE (Apps Script)
 * ============================================================================
 * Paste this entire file into Extensions -> Apps Script inside your Google Sheet.
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 * Paste the resulting /exec URL into js/config.js (or via Ctrl+Shift+D Console).
 *
 * Automatically creates & styles 6 tabs on first run:
 *   1. Executive_Dashboard     (Live KPI formulas & tier breakdown)
 *   2. Master_Leads_Analytics  (Unified deep-analysis table for Pivot / Looker)
 *   3. RFP_Project_Estimates   (Solution Workbench RFP & architecture blueprints)
 *   4. Consultation_Inquiries  (Direct executive consultations)
 *   5. Career_Applications     (Talent pipeline & portfolio links)
 *   6. Content_and_Newsletter  (Whitepaper downloads & briefing subscribers)
 */

const SHARED_TOKEN = 'YNT-DEEP-ANALYTICS-2026';

const MASTER_HEADERS = [
  'Submission ID',
  'Timestamp (ISO)',
  'Form Type',
  'Status',
  'Lead Score (0-100)',
  'Qualification Tier',
  'Full Name',
  'Work Email',
  'Phone',
  'Company Name',
  'Job Title',
  'Company Size',
  'Industry',
  'Country / Region',
  'Selected Practices',
  'Selected Sub-Services',
  'Delivery Model',
  'Budget Band',
  'Target Timeline',
  'Estimated Investment',
  'Estimated Squad',
  'Estimated Weeks',
  'Role Applied',
  'Portfolio URL',
  'Whitepaper Requested',
  'Project Description / Notes',
  'Session ID',
  'Time On Site (sec)',
  'Sections Viewed',
  'Practices Inspected',
  'Case Studies Viewed',
  'Insights Viewed',
  'Search Queries Used',
  'Brief Cart Count',
  'Referrer',
  'UTM Source',
  'UTM Medium',
  'UTM Campaign',
  'Device Type',
  'Screen Resolution',
  'Browser Language',
  'Client Timezone'
];

const TAB_MAP = {
  rfp_estimator: 'RFP_Project_Estimates',
  consultation: 'Consultation_Inquiries',
  career_application: 'Career_Applications',
  whitepaper_download: 'Content_and_Newsletter',
  newsletter: 'Content_and_Newsletter'
};

/**
 * Run once manually from the Apps Script toolbar (optional) to pre-build all tabs,
 * or let the first website submission initialize everything automatically.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureDataSheet(ss, 'Master_Leads_Analytics', '#121517');
  ensureDataSheet(ss, 'RFP_Project_Estimates', '#C63A27');
  ensureDataSheet(ss, 'Consultation_Inquiries', '#0F4C5C');
  ensureDataSheet(ss, 'Career_Applications', '#242A30');
  ensureDataSheet(ss, 'Content_and_Newsletter', '#434B52');
  ensureExecutiveDashboard(ss);
}

function ensureDataSheet(ss, name, headerHex) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(MASTER_HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, MASTER_HEADERS.length);
    headerRange
      .setBackground(headerHex)
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setFontFamily('Arial')
      .setFontSize(10);
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 16);
  }
  return sheet;
}

function ensureExecutiveDashboard(ss) {
  let dash = ss.getSheetByName('Executive_Dashboard');
  if (!dash) {
    dash = ss.insertSheet('Executive_Dashboard', 0);
  }
  if (dash.getLastRow() === 0) {
    dash.getRange('A1:C1').setValues([['YN TECHNOLOGY — EXECUTIVE DEEP-ANALYSIS DASHBOARD', '', '']]);
    dash.getRange('A1:C1').setBackground('#121517').setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(12);

    const rows = [
      ['Metric', 'Live Value', 'Notes'],
      ['Total Captured Submissions', '=COUNTA(Master_Leads_Analytics!A2:A)', 'All forms combined'],
      ['RFP Solution Blueprints', '=COUNTIF(Master_Leads_Analytics!C2:C,"rfp_estimator")', 'From Scope Estimator Workbench'],
      ['Executive Consultations', '=COUNTIF(Master_Leads_Analytics!C2:C,"consultation")', 'Direct mandate inquiries'],
      ['Tier 1 Enterprise Priority Leads', '=COUNTIF(Master_Leads_Analytics!F2:F,"Tier 1*")', 'Score >= 78 / 100'],
      ['Tier 2 Commercial Qualified Leads', '=COUNTIF(Master_Leads_Analytics!F2:F,"Tier 2*")', 'Score 55 - 77 / 100'],
      ['Average Lead Intent Score', '=IFERROR(ROUND(AVERAGE(Master_Leads_Analytics!E2:E),1),0)', '0 - 100 automated scoring'],
      ['Avg. Customer Time on Site (sec)', '=IFERROR(ROUND(AVERAGE(Master_Leads_Analytics!AB2:AB),0),0)', 'Behavioral engagement depth'],
      ['Career Applications', '=COUNTIF(Master_Leads_Analytics!C2:C,"career_application")', 'Global talent pipeline'],
      ['Whitepaper & Newsletter Signups', '=COUNTIF(Master_Leads_Analytics!C2:C,"whitepaper_download")+COUNTIF(Master_Leads_Analytics!C2:C,"newsletter")', 'Research & briefing reach']
    ];

    dash.getRange(3, 1, rows.length, 3).setValues(rows);
    dash.getRange('A3:C3').setBackground('#0F4C5C').setFontColor('#FFFFFF').setFontWeight('bold');
    dash.setColumnWidth(1, 310);
    dash.setColumnWidth(2, 160);
    dash.setColumnWidth(3, 300);
  }
  return dash;
}

function recordToRow(r) {
  return [
    r.submissionId || '',
    r.timestampISO || new Date().toISOString(),
    r.formType || 'general',
    r.status || 'Received — Initial Technical Triage',
    Number(r.leadScore) || 0,
    r.leadTier || '',
    r.fullName || '',
    r.workEmail || '',
    r.phone || '',
    r.companyName || '',
    r.jobTitle || '',
    r.companySize || '',
    r.industry || '',
    r.countryRegion || '',
    r.selectedPractices || '',
    r.selectedSubServices || '',
    r.deliveryModel || '',
    r.budgetBand || '',
    r.targetTimeline || '',
    r.estimatedInvestment || '',
    r.estimatedSquad || '',
    r.estimatedWeeks || '',
    r.roleApplied || '',
    r.portfolioUrl || '',
    r.whitepaperRequested || '',
    r.projectDescription || '',
    r.sessionId || '',
    Number(r.timeOnSiteSeconds) || 0,
    r.sectionsViewed || '',
    r.practicesInspected || '',
    r.caseStudiesViewed || '',
    r.insightsViewed || '',
    r.searchQueriesUsed || '',
    Number(r.briefCartCount) || 0,
    r.referrer || '',
    r.utmSource || '',
    r.utmMedium || '',
    r.utmCampaign || '',
    r.deviceType || '',
    r.screenResolution || '',
    r.browserLanguage || '',
    r.localTimezone || ''
  ];
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!body || body.token !== SHARED_TOKEN) {
      return jsonOut({ ok: false, error: 'Unauthorized token' });
    }

    const record = body.record || {};
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const row = recordToRow(record);

    // 1. Always write to Master_Leads_Analytics
    const masterSheet = ensureDataSheet(ss, 'Master_Leads_Analytics', '#121517');
    masterSheet.appendRow(row);

    // 2. Route to specialized form tab
    const targetTab = TAB_MAP[record.formType];
    if (targetTab) {
      const subSheet = ensureDataSheet(ss, targetTab, '#0F4C5C');
      subSheet.appendRow(row);
    }

    // 3. Ensure live KPI dashboard exists
    ensureExecutiveDashboard(ss);

    return jsonOut({ ok: true, submissionId: record.submissionId });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

/**
 * Supports live Reference ID status lookup from the frontend Client Request Tracker.
 * Whenever you update Column D ("Status") inside Master_Leads_Analytics,
 * your customer immediately sees the updated status on the website!
 */
function doGet(e) {
  try {
    const action = (e.parameter.action || '').toLowerCase();
    const token = e.parameter.token || '';
    if (token !== SHARED_TOKEN) {
      return jsonOut({ ok: false, error: 'Unauthorized' });
    }

    if (action === 'lookup') {
      const id = (e.parameter.id || '').trim().toUpperCase();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('Master_Leads_Analytics');
      if (!sheet) return jsonOut({ ok: true, found: false });

      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toUpperCase() === id) {
          return jsonOut({
            ok: true,
            found: true,
            record: {
              submissionId: data[i][0],
              timestampISO: data[i][1],
              formType: data[i][2],
              status: data[i][3],
              leadScore: data[i][4],
              leadTier: data[i][5],
              fullName: data[i][6],
              companyName: data[i][9],
              selectedPractices: data[i][14]
            }
          });
        }
      }
      return jsonOut({ ok: true, found: false });
    }

    return jsonOut({ ok: true, service: 'YN Technology Deep-Analysis Sheets Store', status: 'operational' });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
