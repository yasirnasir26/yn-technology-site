/**
 * ============================================================================
 * YN TECHNOLOGY — DEEP CUSTOMER ANALYSIS, VISITOR TELEMETRY & LEAD SCORING
 * Silently captures behavioral intent signals + visitor traffic logs
 * (Arrival + Exit Engagement Update via sendBeacon) for Google Sheets BI.
 * ============================================================================
 */
window.YN_ANALYTICS = (function () {
  const startTime = Date.now();
  const params = new URLSearchParams(window.location.search);

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { /* ignore */ }
  }

  function detectVisitorType() {
    const prev = safeGet('ynt_visitor_seen_v1');
    safeSet('ynt_visitor_seen_v1', new Date().toISOString());
    return prev ? 'Returning Visitor' : 'New Visitor';
  }

  function detectBrowserOS() {
    const ua = navigator.userAgent || '';
    let browser = 'Other';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';

    let os = 'Unknown OS';
    if (/Windows/i.test(ua)) os = 'Windows';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    return `${browser} · ${os}`;
  }

  const state = {
    visitId: 'VIS-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000),
    sessionId: 'SES-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    visitorType: detectVisitorType(),
    pageEntryISO: new Date(startTime).toISOString(),
    referrer: document.referrer || 'Direct / Bookmark',
    landingPath: (window.location.pathname || '/') + (window.location.hash || ''),
    utmSource: params.get('utm_source') || 'organic',
    utmMedium: params.get('utm_medium') || 'direct',
    utmCampaign: params.get('utm_campaign') || 'none',
    deviceType: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile/Tablet' : 'Desktop',
    browserOS: detectBrowserOS(),
    screenResolution: window.screen.width + 'x' + window.screen.height,
    browserLanguage: navigator.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    approxCountry: '',
    approxCity: '',
    maxScrollPercent: 0,
    sectionsViewed: new Set(),
    practicesInspected: new Set(),
    caseStudiesViewed: new Set(),
    insightsViewed: new Set(),
    searchQueries: [],
    briefItemsAdded: [],
    arrivalLogged: false,
    exitLogged: false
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

  function updateScrollDepth() {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (docH > 0) {
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docH) * 100)));
      if (pct > state.maxScrollPercent) state.maxScrollPercent = pct;
    }
  }

  /**
   * Computes a 0-100 commercial intent score + qualification tier
   * for immediate prioritization inside Google Sheets.
   */
  function computeLeadScore(payload) {
    let score = 20;

    const sizeWeights = {
      'Enterprise (1,000+ employees)': 25,
      'Upper Mid-Market (250–999)': 20,
      'Mid-Market (50–249)': 14,
      'Growth / Startup (1–49)': 8,
      'Public Sector / Government': 24
    };
    score += sizeWeights[payload.companySize] || 10;

    const budget = (payload.budgetBand || '').toLowerCase();
    if (budget.includes('250k') || budget.includes('350k') || budget.includes('500k') || budget.includes('$1m')) score += 25;
    else if (budget.includes('100k') || budget.includes('150k')) score += 20;
    else if (budget.includes('50k')) score += 14;
    else if (budget.includes('25k')) score += 10;
    else score += 6;

    const email = (payload.workEmail || '').toLowerCase();
    const freeDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
    if (email.includes('@') && !freeDomains.some((d) => email.endsWith('@' + d))) {
      score += 10;
    }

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
    updateScrollDepth();
    return {
      visitId: state.visitId,
      sessionId: state.sessionId,
      visitorType: state.visitorType,
      pageEntryISO: state.pageEntryISO,
      lastActivityISO: new Date().toISOString(),
      approxCountry: state.approxCountry || (state.timezone.split('/')[0] || 'Unknown'),
      approxCity: state.approxCity || (state.timezone.split('/')[1] || '').replace(/_/g, ' ') || 'Unknown',
      landingPath: state.landingPath,
      timeOnSiteSeconds: Math.max(1, Math.round((Date.now() - startTime) / 1000)),
      maxScrollPercent: state.maxScrollPercent,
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
      browserOS: state.browserOS,
      screenResolution: state.screenResolution,
      browserLanguage: state.browserLanguage,
      localTimezone: state.timezone
    };
  }

  /**
   * Non-blocking approximate Geo-IP lookup (2s timeout, fails silently if blocked by VPN/adblock).
   */
  async function resolveApproxGeo() {
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 2000) : null;
      const res = await fetch('https://ipwho.is/', { signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const geo = await res.json();
        if (geo && geo.success !== false) {
          if (geo.country) state.approxCountry = geo.country;
          if (geo.city) state.approxCity = geo.city;
        }
      }
    } catch (e) {
      // Silently fall back to timezone-derived location
    }
  }

  function dispatchVisitLog(isExitUpdate) {
    if (!window.YN_SHEETS || typeof window.YN_SHEETS.logVisit !== 'function') return;
    if (!window.YN_CONFIG || !window.YN_CONFIG.ENABLE_BEHAVIORAL_TELEMETRY) return;

    const snap = getSnapshot();
    const activities = [];
    if (snap.caseStudiesViewed !== 'None') activities.push('Cases: ' + snap.caseStudiesViewed);
    if (snap.insightsViewed !== 'None') activities.push('Insights: ' + snap.insightsViewed);
    if (snap.searchQueriesUsed !== 'None') activities.push('Search: ' + snap.searchQueriesUsed);

    window.YN_SHEETS.logVisit(
      {
        visitId: snap.visitId,
        sessionId: snap.sessionId,
        arrivalISO: snap.pageEntryISO,
        lastActivityISO: snap.lastActivityISO,
        visitorType: snap.visitorType,
        approxCountry: snap.approxCountry,
        approxCity: snap.approxCity,
        localTimezone: snap.localTimezone,
        landingPath: snap.landingPath,
        referrer: snap.referrer,
        utmSource: snap.utmSource,
        utmMedium: snap.utmMedium,
        utmCampaign: snap.utmCampaign,
        deviceType: snap.deviceType,
        browserOS: snap.browserOS,
        screenResolution: snap.screenResolution,
        timeOnSiteSeconds: snap.timeOnSiteSeconds,
        maxScrollPercent: snap.maxScrollPercent,
        sectionsViewed: snap.sectionsViewed,
        practicesInspected: snap.practicesInspected,
        caseStudiesAndSearches: activities.join(' | ') || 'None'
      },
      Boolean(isExitUpdate)
    );
  }

  function initVisitorLogging() {
    window.addEventListener('scroll', updateScrollDepth, { passive: true });

    // Log arrival cleanly ~2.2s after load (after Geo-IP lookup resolves or times out)
    resolveApproxGeo().finally(() => {
      setTimeout(() => {
        if (!state.arrivalLogged) {
          state.arrivalLogged = true;
          dispatchVisitLog(false);
        }
      }, 600);
    });

    // Silently update the SAME visit row with final engagement metrics when user leaves/switches tab
    const sendExitUpdate = () => {
      if (!state.arrivalLogged || state.exitLogged) return;
      state.exitLogged = true;
      dispatchVisitLog(true);
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (state.arrivalLogged) dispatchVisitLog(true);
      }
    });
    window.addEventListener('pagehide', sendExitUpdate);
  }

  function initObserver() {
    initVisitorLogging();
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
