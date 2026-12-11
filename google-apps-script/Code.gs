const SHARED_TOKEN = 'YNT-DEEP-ANALYTICS-2026';

const TAB_MAP = {
  rfp_estimator: 'RFP_Project_Estimates',
  consultation: 'Consultation_Inquiries',
  career_application: 'Career_Applications',
  whitepaper_download: 'Content_and_Newsletter',
  newsletter: 'Content_and_Newsletter'
};

const VISITOR_HEADERS = [
  'Visit ID', 'Session ID', 'Arrival Time (ISO)', 'Last Activity (ISO)', 'Visitor Type',
  'Approx. Country', 'Approx. City', 'Client Timezone', 'Landing Page', 'Referrer',
  'UTM Source', 'UTM Medium', 'UTM Campaign', 'Device Type', 'Browser & OS',
  'Screen Resolution', 'Time On Site (sec)', 'Max Scroll Depth (%)', 'Sections Viewed',
  'Practices Inspected', 'Case Studies & Searches'
];

function recordToRow(r) {
  return [
    r.submissionId || '', r.timestampISO || new Date().toISOString(), r.formType || 'general',
    r.status || 'Received — Initial Technical Triage', Number(r.leadScore) || 0, r.leadTier || '',
    r.fullName || '', r.workEmail || '', r.phone || '', r.companyName || '', r.jobTitle || '',
    r.companySize || '', r.industry || '', r.countryRegion || '', r.selectedPractices || '',
    r.selectedSubServices || '', r.deliveryModel || '', r.budgetBand || '', r.targetTimeline || '',
    r.estimatedInvestment || '', r.estimatedSquad || '', r.estimatedWeeks || '', r.roleApplied || '',
    r.portfolioUrl || '', r.whitepaperRequested || '', r.projectDescription || '', r.sessionId || '',
    Number(r.timeOnSiteSeconds) || 0, r.sectionsViewed || '', r.practicesInspected || '',
    r.caseStudiesViewed || '', r.insightsViewed || '', r.searchQueriesUsed || '',
    Number(r.briefCartCount) || 0, r.referrer || '', r.utmSource || '', r.utmMedium || '',
    r.utmCampaign || '', r.deviceType || '', r.screenResolution || '', r.browserLanguage || '',
    r.localTimezone || ''
  ];
}

function visitToRow(v) {
  return [
    v.visitId || '', v.sessionId || '', v.arrivalISO || new Date().toISOString(),
    v.lastActivityISO || new Date().toISOString(), v.visitorType || 'New Visitor',
    v.approxCountry || '', v.approxCity || '', v.localTimezone || '', v.landingPath || '/',
    v.referrer || 'Direct', v.utmSource || 'organic', v.utmMedium || 'direct',
    v.utmCampaign || 'none', v.deviceType || '', v.browserOS || '', v.screenResolution || '',
    Number(v.timeOnSiteSeconds) || 1, Number(v.maxScrollPercent) || 0,
    v.sectionsViewed || 'hero', v.practicesInspected || 'None',
    v.caseStudiesAndSearches || 'None'
  ];
}

function upsertVisitLog(ss, v) {
  let sheet = ss.getSheetByName('Visitor_Traffic_Logs');
  if (!sheet) {
    sheet = ss.insertSheet('Visitor_Traffic_Logs');
    sheet.appendRow(VISITOR_HEADERS);
    sheet.getRange(1, 1, 1, VISITOR_HEADERS.length).setBackground('#0D2131').setFontColor('#FFFFFF').setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  const row = visitToRow(v);
  const visitId = String(v.visitId || '').trim();
  const lastRow = sheet.getLastRow();

  // Check last 150 rows for matching Visit ID so exit engagement updates the SAME row cleanly
  if (visitId && lastRow > 1) {
    const startRow = Math.max(2, lastRow - 150);
    const ids = sheet.getRange(startRow, 1, lastRow - startRow + 1, 1).getValues();
    for (let i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0]) === visitId) {
        sheet.getRange(startRow + i, 1, 1, row.length).setValues([row]);
        return { updated: true, visitId: visitId };
      }
    }
  }

  sheet.appendRow(row);
  return { inserted: true, visitId: visitId };
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!body || body.token !== SHARED_TOKEN) return jsonOut({ ok: false, error: 'Unauthorized' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // Handle silent website visitor traffic & engagement logs
    if (body.action === 'visit_log' && body.visit) {
      const res = upsertVisitLog(ss, body.visit);
      return jsonOut({ ok: true, ...res });
    }

    // Handle lead / RFP / consultation / career / whitepaper form submissions
    const record = body.record || {};
    const row = recordToRow(record);
    ss.getSheetByName('Master_Leads_Analytics').appendRow(row);
    const targetTab = TAB_MAP[record.formType];
    if (targetTab && ss.getSheetByName(targetTab)) ss.getSheetByName(targetTab).appendRow(row);
    return jsonOut({ ok: true, submissionId: record.submissionId });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function doGet(e) {
  try {
    if ((e.parameter.token || '') !== SHARED_TOKEN) return jsonOut({ ok: false, error: 'Unauthorized' });
    if ((e.parameter.action || '').toLowerCase() === 'lookup') {
      const id = (e.parameter.id || '').trim().toUpperCase();
      const data = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Master_Leads_Analytics').getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).toUpperCase() === id) {
          return jsonOut({ ok: true, found: true, record: { submissionId: data[i][0], timestampISO: data[i][1], formType: data[i][2], status: data[i][3], fullName: data[i][6], companyName: data[i][9], selectedPractices: data[i][14] } });
        }
      }
      return jsonOut({ ok: true, found: false });
    }
    return jsonOut({ ok: true, status: 'operational' });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
