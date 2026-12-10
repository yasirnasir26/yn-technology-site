/**
 * ============================================================================
 * YN TECHNOLOGY — GOOGLE SHEETS DATA STORE CONNECTOR
 * Pure frontend (Vanilla JS) persistence bridge to Google Apps Script +
 * resilient local mirror, offline sync queue, live status lookup, and CSV export.
 * ============================================================================
 */
window.YN_SHEETS = (function () {
  const CFG = window.YN_CONFIG;

  function getActiveEndpoint() {
    const saved = localStorage.getItem(CFG.STORAGE_KEYS.CUSTOM_ENDPOINT);
    if (saved && saved.trim()) return saved.trim();
    return (CFG.GOOGLE_SHEETS_WEB_APP_URL || '').trim();
  }

  function setCustomEndpoint(url) {
    const clean = (url || '').trim();
    if (clean) {
      localStorage.setItem(CFG.STORAGE_KEYS.CUSTOM_ENDPOINT, clean);
    } else {
      localStorage.removeItem(CFG.STORAGE_KEYS.CUSTOM_ENDPOINT);
    }
    updateSyncStatusBadges();
  }

  function isLiveConnected() {
    const url = getActiveEndpoint();
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(url);
  }

  function generateReferenceId(prefix) {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `YNT-${prefix}-${year}-${rand}`;
  }

  function getLocalRecords() {
    try {
      const raw = localStorage.getItem(CFG.STORAGE_KEYS.SUBMISSIONS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalRecords(records) {
    try {
      localStorage.setItem(CFG.STORAGE_KEYS.SUBMISSIONS, JSON.stringify(records));
    } catch (e) {
      console.warn('Local mirror storage quota reached:', e);
    }
  }

  /**
   * Core submission method used by ALL forms across the site:
   * - consultation
   * - rfp_estimator
   * - career_application
   * - whitepaper_download
   * - newsletter
   * - tracker_note
   */
  async function submitRecord(formType, data) {
    const prefixMap = {
      rfp_estimator: 'RFP',
      consultation: 'CON',
      career_application: 'CAR',
      whitepaper_download: 'DOC',
      newsletter: 'SUB',
      tracker_note: 'MSG'
    };

    const telemetry = window.YN_ANALYTICS.getSnapshot();
    const scoring = window.YN_ANALYTICS.computeLeadScore(data);
    const submissionId = data.submissionId || generateReferenceId(prefixMap[formType] || 'REQ');

    const record = {
      submissionId,
      timestampISO: new Date().toISOString(),
      formType,
      status: 'Received — Initial Technical Triage',
      // Firmographics
      fullName: data.fullName || '',
      workEmail: data.workEmail || '',
      phone: data.phone || '',
      companyName: data.companyName || '',
      jobTitle: data.jobTitle || '',
      companySize: data.companySize || '',
      industry: data.industry || '',
      countryRegion: data.countryRegion || '',
      // Commercial & Scope Intent
      selectedPractices: Array.isArray(data.selectedPractices)
        ? data.selectedPractices.join('; ')
        : data.selectedPractices || '',
      selectedSubServices: Array.isArray(data.selectedSubServices)
        ? data.selectedSubServices.join('; ')
        : data.selectedSubServices || '',
      deliveryModel: data.deliveryModel || '',
      budgetBand: data.budgetBand || '',
      targetTimeline: data.targetTimeline || '',
      estimatedInvestment: data.estimatedInvestment || '',
      estimatedSquad: data.estimatedSquad || '',
      estimatedWeeks: data.estimatedWeeks || '',
      roleApplied: data.roleApplied || '',
      portfolioUrl: data.portfolioUrl || '',
      whitepaperRequested: data.whitepaperRequested || '',
      projectDescription: data.projectDescription || '',
      // Automated Deep-Analysis Scoring
      leadScore: scoring.leadScore,
      leadTier: scoring.leadTier,
      // Behavioral Journey Telemetry
      ...telemetry,
      // Sync state
      syncStatus: 'pending_sheet_url',
      syncedAtISO: ''
    };

    // Attempt live transmission to Google Sheets if configured
    const endpoint = getActiveEndpoint();
    if (endpoint && isLiveConnected()) {
      try {
        await postToAppsScript(endpoint, record);
        record.syncStatus = 'synced_google_sheets';
        record.syncedAtISO = new Date().toISOString();
      } catch (err) {
        console.warn('Google Sheets live sync deferred to queue:', err);
        record.syncStatus = 'queued_retry';
      }
    }

    // Always persist in local client workspace so Client Request Tracker & Data Console work seamlessly
    const all = getLocalRecords();
    all.unshift(record);
    saveLocalRecords(all);
    updateSyncStatusBadges();

    return record;
  }

  /**
   * Sends JSON payload to Google Apps Script Web App.
   * Uses text/plain CORS-safe POST so browser preflight never blocks static frontend hosting.
   */
  async function postToAppsScript(endpoint, record) {
    const payload = {
      token: CFG.SHARED_SECRET_TOKEN,
      action: 'ingest',
      record
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    // Note: Apps Script with no-cors returns an opaque response (status 0) on success.
    return res;
  }

  /**
   * Flushes all locally queued records to Google Sheets once the user connects their Web App URL.
   */
  async function syncPendingQueue() {
    const endpoint = getActiveEndpoint();
    if (!isLiveConnected()) {
      return { synced: 0, error: 'Enter a valid Google Apps Script Web App URL first.' };
    }

    const records = getLocalRecords();
    const pending = records.filter((r) => r.syncStatus !== 'synced_google_sheets');
    let syncedCount = 0;

    for (const rec of pending) {
      try {
        await postToAppsScript(endpoint, rec);
        rec.syncStatus = 'synced_google_sheets';
        rec.syncedAtISO = new Date().toISOString();
        syncedCount++;
      } catch (err) {
        rec.syncStatus = 'queued_retry';
      }
    }

    saveLocalRecords(records);
    updateSyncStatusBadges();
    return { synced: syncedCount, totalPending: pending.length };
  }

  /**
   * Look up a submission by Reference ID (checks local cache + optional live Google Sheet GET).
   */
  async function lookupSubmission(refId) {
    const cleanId = (refId || '').trim().toUpperCase();
    if (!cleanId) return null;

    const localMatch = getLocalRecords().find((r) => r.submissionId.toUpperCase() === cleanId);
    const endpoint = getActiveEndpoint();

    if (isLiveConnected()) {
      try {
        const res = await fetch(
          `${endpoint}?action=lookup&id=${encodeURIComponent(cleanId)}&token=${encodeURIComponent(CFG.SHARED_SECRET_TOKEN)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (json && json.found && json.record) {
            return { ...localMatch, ...json.record, source: 'google_sheets_live' };
          }
        }
      } catch (e) {
        // Fallback smoothly to local record
      }
    }

    return localMatch ? { ...localMatch, source: 'local_workspace' } : null;
  }

  /**
   * Exports all captured deep-analysis records as a clean UTF-8 CSV ready to import directly into Google Sheets.
   */
  function exportToCSV() {
    const records = getLocalRecords();
    if (!records.length) return false;

    const headers = [
      'submissionId', 'timestampISO', 'formType', 'leadScore', 'leadTier', 'status',
      'fullName', 'workEmail', 'phone', 'companyName', 'jobTitle', 'companySize', 'industry', 'countryRegion',
      'selectedPractices', 'selectedSubServices', 'deliveryModel', 'budgetBand', 'targetTimeline',
      'estimatedInvestment', 'estimatedSquad', 'estimatedWeeks', 'roleApplied', 'whitepaperRequested',
      'projectDescription', 'timeOnSiteSeconds', 'sectionsViewed', 'practicesInspected',
      'caseStudiesViewed', 'searchQueriesUsed', 'referrer', 'utmSource', 'utmMedium', 'utmCampaign',
      'deviceType', 'localTimezone', 'syncStatus'
    ];

    const escapeCell = (val) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return /[",]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const rows = [
      headers.join(','),
      ...records.map((rec) => headers.map((h) => escapeCell(rec[h])).join(','))
    ];

    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `YN-Technology-Deep-Analysis-Leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  }

  function updateSyncStatusBadges() {
    const connected = isLiveConnected();
    const records = getLocalRecords();
    const pending = records.filter((r) => r.syncStatus !== 'synced_google_sheets').length;

    const dot = document.getElementById('sheetStatusDot');
    const label = document.getElementById('sheetStatusText');
    if (dot && label) {
      dot.classList.toggle('status-dot--local', !connected);
      label.textContent = connected
        ? `Google Sheets Live · ${records.length} Logged`
        : `Sheets Ready (Local Mirror · ${pending} Queued)`;
    }
  }

  return {
    getActiveEndpoint,
    setCustomEndpoint,
    isLiveConnected,
    getLocalRecords,
    submitRecord,
    syncPendingQueue,
    lookupSubmission,
    exportToCSV,
    updateSyncStatusBadges
  };
})();
