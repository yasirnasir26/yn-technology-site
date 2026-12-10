/**
 * ============================================================================
 * YN TECHNOLOGY — DEEP CUSTOMER ANALYSIS & LEAD SCORING ENGINE
 * Captures privacy-respecting behavioral intent signals so every row sent to
 * Google Sheets empowers deep executive BI analysis (Pivot Tables / Looker).
 * ============================================================================
 */
window.YN_ANALYTICS = (function () {
  const startTime = Date.now();
  const params = new URLSearchParams(window.location.search);

  const state = {
    sessionId: 'SES-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    pageEntryISO: new Date(startTime).toISOString(),
    referrer: document.referrer || 'Direct / Bookmark',
    landingPath: window.location.pathname + window.location.hash,
    utmSource: params.get('utm_source') || 'organic',
    utmMedium: params.get('utm_medium') || 'direct',
    utmCampaign: params.get('utm_campaign') || 'none',
    deviceType: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile/Tablet' : 'Desktop',
    screenResolution: window.screen.width + 'x' + window.screen.height,
    browserLanguage: navigator.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    sectionsViewed: new Set(),
    practicesInspected: new Set(),
    caseStudiesViewed: new Set(),
    insightsViewed: new Set(),
    searchQueries: [],
    briefItemsAdded: []
  };

  function trackSection(sectionId) {
    if (sectionId) state.sectionsViewed.add(sectionId);
  }

  function trackPractice(practiceName) {
    if (practiceName) state.practicesInspected.add(practiceName);
  }

  function trackCaseStudy(title) {
    if (title) state.caseStudiesViewed.add(title);
  }

  function trackInsight(title) {
    if (title) state.insightsViewed.add(title);
  }

  function trackSearch(query) {
    const clean = (query || '').trim();
    if (clean.length >= 2 && !state.searchQueries.includes(clean)) {
      state.searchQueries.push(clean);
      if (state.searchQueries.length > 10) state.searchQueries.shift();
    }
  }

  function setBriefItems(items) {
    state.briefItemsAdded = Array.isArray(items) ? items.map((i) => i.title) : [];
  }

  /**
   * Computes a 0-100 commercial intent score + qualification tier
   * for immediate prioritization inside the user's Google Sheet.
   */
  function computeLeadScore(payload) {
    let score = 20;

    // Company size weighting
    const sizeWeights = {
      'Enterprise (1,000+ employees)': 25,
      'Upper Mid-Market (250–999)': 20,
      'Mid-Market (50–249)': 14,
      'Growth / Startup (1–49)': 8,
      'Public Sector / Government': 24
    };
    score += sizeWeights[payload.companySize] || 10;

    // Budget band weighting
    const budget = (payload.budgetBand || '').toLowerCase();
    if (budget.includes('250k') || budget.includes('500k') || budget.includes('$1m')) score += 25;
    else if (budget.includes('100k') || budget.includes('150k')) score += 20;
    else if (budget.includes('50k')) score += 14;
    else if (budget.includes('25k')) score += 10;
    else score += 6;

    // Corporate work email check (non-freemail bonus)
    const email = (payload.workEmail || '').toLowerCase();
    const freeDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
    if (email.includes('@') && !freeDomains.some((d) => email.endsWith('@' + d))) {
      score += 10;
    }

    // Scope breadth & behavioral depth
    const serviceCount = (payload.selectedPractices || []).length + (payload.selectedSubServices || []).length;
    score += Math.min(12, serviceCount * 3);

    const timeSec = Math.round((Date.now() - startTime) / 1000);
    if (timeSec > 90) score += 5;
    if (state.caseStudiesViewed.size > 0) score += 3;

    const finalScore = Math.min(100, Math.max(10, score));
    let tier = 'Tier 3 — Exploratory / Advisory';
    if (finalScore >= 78) tier = 'Tier 1 — Enterprise Priority';
    else if (finalScore >= 55) tier = 'Tier 2 — Commercial Qualified';

    return { leadScore: finalScore, leadTier: tier };
  }

  function getSnapshot() {
    return {
      sessionId: state.sessionId,
      pageEntryISO: state.pageEntryISO,
      timeOnSiteSeconds: Math.max(1, Math.round((Date.now() - startTime) / 1000)),
      sectionsViewed: Array.from(state.sectionsViewed).join(', ') || 'hero',
      practicesInspected: Array.from(state.practicesInspected).join(', ') || 'None',
      caseStudiesViewed: Array.from(state.caseStudiesViewed).join(', ') || 'None',
      insightsViewed: Array.from(state.insightsViewed).join(', ') || 'None',
      searchQueriesUsed: state.searchQueries.join(' | ') || 'None',
      briefCartCount: state.briefItemsAdded.length,
      referrer: state.referrer,
      utmSource: state.utmSource,
      utmMedium: state.utmMedium,
      utmCampaign: state.utmCampaign,
      deviceType: state.deviceType,
      screenResolution: state.screenResolution,
      browserLanguage: state.browserLanguage,
      localTimezone: state.timezone
    };
  }

  // Automatic section visibility tracking
  function initObserver() {
    if (!('IntersectionObserver' in window)) return;
    const sections = document.querySelectorAll('section[id]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            trackSection(entry.target.id);
          }
        });
      },
      { threshold: 0.25 }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  return {
    initObserver,
    trackSection,
    trackPractice,
    trackCaseStudy,
    trackInsight,
    trackSearch,
    setBriefItems,
    computeLeadScore,
    getSnapshot
  };
})();
