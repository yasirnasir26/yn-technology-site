/**
 * ============================================================================
 * YN TECHNOLOGY — FLAGSHIP APPLICATION CONTROLLER
 * Handles Mega-Menu, Practice Explorer, Brief Cart, Case Study Dossiers,
 * Insights Reader, Live Global Clocks, Careers, Search (Ctrl+K), and Data Console.
 * ============================================================================
 */
window.YN_APP = (function () {
  const DATA = window.YN_DATA;
  const CFG = window.YN_CONFIG;

  let activePracticeId = DATA.practices[0].id;
  let activeCaseFilter = 'All';
  let activeCareerFilter = 'All';
  let activeMegaTab = null;
  let activeVoiceIndex = 0;
  let activeDispatchIndex = 0;
  let activeHubId = DATA.globalHubs[0].id;
  let briefCart = loadBriefCart();
  const selectedConsultationPractices = new Set();

  function loadBriefCart() {
    try {
      const raw = localStorage.getItem(CFG.STORAGE_KEYS.BRIEF_CART);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveBriefCart() {
    try {
      localStorage.setItem(CFG.STORAGE_KEYS.BRIEF_CART, JSON.stringify(briefCart));
    } catch (e) { /* ignore storage restrictions */ }
    window.YN_ANALYTICS.setBriefItems(briefCart);
    updateBriefBadges();
    if (window.YN_ESTIMATOR) window.YN_ESTIMATOR.syncWithBriefCart(briefCart);
  }

  function getBriefCart() {
    return briefCart;
  }

  function updateBriefBadges() {
    const count = briefCart.length;
    const badge = document.getElementById('briefCountBadge');
    const drawerCount = document.getElementById('drawerCartCount');
    if (badge) badge.textContent = count;
    if (drawerCount) drawerCount.textContent = count;
  }

  function toggleBriefItem(item) {
    const existsIdx = briefCart.findIndex((x) => x.id === item.id);
    if (existsIdx >= 0) {
      briefCart.splice(existsIdx, 1);
      showToast('Removed from Brief', item.title);
    } else {
      briefCart.push(item);
      showToast('Added to Project Brief', `${item.title} queued for your RFP & Scope Estimator.`, true);
    }
    saveBriefCart();
    renderPracticeDetail();
    renderTrackerDrawer();
  }

  /* --------------------------------------------------------------------------
     TOAST NOTIFICATIONS
     -------------------------------------------------------------------------- */
  function showToast(title, message, isSuccess = false) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = `toast ${isSuccess ? 'toast--success' : ''}`;
    toast.innerHTML = `<div class="toast__title">${escapeHtml(title)}</div><div class="toast__msg">${escapeHtml(message)}</div>`;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 220ms ease';
      setTimeout(() => toast.remove(), 240);
    }, 4400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     MODALS & DRAWERS ENGINE
     -------------------------------------------------------------------------- */
  function closeAllOverlays() {
    document.querySelectorAll('.drawer.is-open, .modal.is-open').forEach((el) => {
      el.classList.remove('is-open');
      el.setAttribute('aria-hidden', 'true');
    });
    document.getElementById('overlayBackdrop')?.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    closeMegaMenu();
  }

  function openDrawer(drawerId) {
    closeAllOverlays();
    const drawer = document.getElementById(drawerId);
    if (!drawer) return;
    if (drawerId === 'trackerDrawer') renderTrackerDrawer();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.getElementById('overlayBackdrop')?.classList.add('is-open');
    document.body.classList.add('no-scroll');
  }

  function openModal(modalId) {
    closeAllOverlays();
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (modalId === 'dataConsoleModal') renderDataConsole();
    if (modalId === 'searchModal') {
      renderSearchResults('');
      setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 60);
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('overlayBackdrop')?.classList.add('is-open');
    document.body.classList.add('no-scroll');
  }

  /* --------------------------------------------------------------------------
     ARCHITECTURAL MEGA MENU
     -------------------------------------------------------------------------- */
  function closeMegaMenu() {
    activeMegaTab = null;
    document.getElementById('megaMenuPanel')?.classList.remove('is-open');
    document.querySelectorAll('[data-mega-trigger]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }

  function openMegaMenu(tab) {
    const panel = document.getElementById('megaMenuPanel');
    const content = document.getElementById('megaMenuContent');
    if (!panel || !content) return;

    if (activeMegaTab === tab) {
      closeMegaMenu();
      return;
    }

    activeMegaTab = tab;
    document.querySelectorAll('[data-mega-trigger]').forEach((b) => {
      b.setAttribute('aria-expanded', b.dataset.megaTrigger === tab ? 'true' : 'false');
    });

    if (tab === 'capabilities') {
      content.innerHTML = `
        <div class="mega-menu__aside">
          <div>
            <span class="eyebrow" style="margin-bottom: 0.75rem;">ENTERPRISE PORTFOLIO</span>
            <h3 class="display-serif" style="font-size: 2rem;">9 Practice Pillars</h3>
            <p style="font-size: 0.84rem; color: var(--ink-secondary); margin-top: 0.65rem;">
              Combining Microsoft 365 &amp; Azure Cloud, core ERP, and data transformation with full-stack software, commerce packaging, growth, BPO, and dedicated pods.
            </p>
          </div>
          <a href="#workbench" class="btn btn--vermilion btn--sm" id="megaGoWorkbench">Launch Scope Estimator</a>
        </div>
        <div class="mega-menu__grid">
          ${DATA.practices
            .map(
              (p) => `
            <button type="button" class="mega-card" data-mega-practice="${p.id}">
              <span class="mega-card__idx">${p.index} // ${p.originTag}</span>
              <span class="mega-card__title">${p.shortName}</span>
              <span class="mega-card__desc">${p.tagline}</span>
            </button>
          `
            )
            .join('')}
        </div>
      `;

      content.querySelectorAll('[data-mega-practice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectPractice(btn.dataset.megaPractice);
          closeMegaMenu();
          document.getElementById('capabilities')?.scrollIntoView({ behavior: 'smooth' });
        });
      });
      document.getElementById('megaGoWorkbench')?.addEventListener('click', closeMegaMenu);
    } else if (tab === 'industries') {
      content.innerHTML = `
        <div class="mega-menu__aside">
          <div>
            <span class="eyebrow" style="margin-bottom: 0.75rem;">VERTICAL EXPERTISE</span>
            <h3 class="display-serif" style="font-size: 2rem;">Regulated &amp; Growth Sectors</h3>
            <p style="font-size: 0.84rem; color: var(--ink-secondary); margin-top: 0.65rem;">
              Dedicated domain architects supporting banking, telecom, retail, healthcare, real estate, energy, education, and sovereign agencies.
            </p>
          </div>
          <a href="#case-studies" class="btn btn--primary btn--sm" id="megaGoCases">View Case Studies</a>
        </div>
        <div class="mega-menu__grid">
          ${DATA.industries
            .map(
              (ind) => `
            <a href="#industries" class="mega-card" data-mega-close>
              <span class="mega-card__idx">${ind.num} // ${ind.metric}</span>
              <span class="mega-card__title">${ind.name}</span>
              <span class="mega-card__desc">${ind.desc}</span>
            </a>
          `
            )
            .join('')}
        </div>
      `;
      content.querySelectorAll('[data-mega-close], #megaGoCases').forEach((el) => {
        el.addEventListener('click', closeMegaMenu);
      });
    }

    panel.classList.add('is-open');
  }

  /* --------------------------------------------------------------------------
     RENDER ALLIANCES, PRACTICE EXPLORER & INDUSTRIES
     -------------------------------------------------------------------------- */
  function renderAlliances() {
    const el = document.getElementById('allianceStrip');
    if (!el) return;
    const items = [...DATA.alliances, ...DATA.alliances];
    el.innerHTML = items.map((a) => `<span class="alliance-item">${a}</span>`).join('');
  }

  function renderLifecycle() {
    const grid = document.getElementById('lifecycleGrid');
    if (!grid || !DATA.lifecycleStages) return;
    grid.innerHTML = DATA.lifecycleStages
      .map(
        (stage) => `
      <article class="lifecycle-card">
        <div>
          <div class="lifecycle-card__num">${stage.num}</div>
          <h4 class="lifecycle-card__title">${stage.title}</h4>
          <p class="lifecycle-card__desc">${stage.desc}</p>
        </div>
        <div class="lifecycle-card__deliverable">${stage.deliverable}</div>
      </article>
    `
      )
      .join('');
  }

  function initHeroDispatch() {
    const cases = DATA.caseStudies;
    if (!cases.length) return;
    const progressEl = document.getElementById('dispatchProgress');
    let timer = null;

    function showDispatch(idx) {
      activeDispatchIndex = (idx + cases.length) % cases.length;
      const cs = cases[activeDispatchIndex];
      const kicker = document.getElementById('dispatchKicker');
      const title = document.getElementById('dispatchTitle');
      const meta = document.getElementById('dispatchMeta');
      if (kicker) kicker.textContent = `FLAGSHIP MANDATE · ${cs.industry.toUpperCase()}`;
      if (title) title.textContent = cs.title;
      if (meta) meta.textContent = cs.kpis.map((k) => `${k.val} ${k.lbl}`).join(' · ');

      if (progressEl) {
        progressEl.style.transition = 'none';
        progressEl.style.width = '0%';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            progressEl.style.transition = 'width 6200ms linear';
            progressEl.style.width = '100%';
          });
        });
      }
    }

    function restartCycle() {
      clearInterval(timer);
      timer = setInterval(() => showDispatch(activeDispatchIndex + 1), 6200);
    }

    document.getElementById('dispatchNextBtn')?.addEventListener('click', () => {
      showDispatch(activeDispatchIndex + 1);
      restartCycle();
    });

    document.getElementById('dispatchInspectBtn')?.addEventListener('click', () => {
      openCaseStudyDossier(cases[activeDispatchIndex].id);
    });

    showDispatch(0);
    restartCycle();
  }

  function initCountUpMetrics() {
    const els = document.querySelectorAll('[data-count-target]');
    if (!els.length) return;

    function animateNum(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';
      const target = parseFloat(el.dataset.countTarget);
      const decimals = parseInt(el.dataset.countDecimals || '0', 10);
      const duration = 1250;
      const start = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        const current = target * eased;
        el.textContent = decimals > 0
          ? current.toFixed(decimals)
          : Math.round(current).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateNum(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.35 }
      );
      els.forEach((el) => obs.observe(el));
    } else {
      els.forEach(animateNum);
    }
  }

  function renderVoices() {
    const voices = DATA.executiveVoices;
    if (!voices || !voices.length) return;
    const active = voices[activeVoiceIndex];

    const tagEl = document.getElementById('voiceOutcomeTag');
    const quoteEl = document.getElementById('voiceQuoteText');
    const personEl = document.getElementById('voicePersonName');
    const roleEl = document.getElementById('voicePersonRole');
    const selectorEl = document.getElementById('voicesSelector');

    if (tagEl) tagEl.textContent = active.outcome;
    if (quoteEl) {
      quoteEl.style.animation = 'none';
      quoteEl.offsetHeight;
      quoteEl.style.animation = '';
      quoteEl.innerHTML = `&ldquo;${active.quote}&rdquo;`;
    }
    if (personEl) personEl.textContent = active.person;
    if (roleEl) roleEl.textContent = `${active.role} · ${active.company}`;

    if (selectorEl) {
      selectorEl.innerHTML = voices
        .map(
          (v, idx) => `
        <button type="button" class="voice-tab ${idx === activeVoiceIndex ? 'is-active' : ''}" data-voice-idx="${idx}">
          <div class="voice-tab__company">${v.company}</div>
          <div class="voice-tab__role">${v.person} · ${v.outcome}</div>
        </button>
      `
        )
        .join('');

      selectorEl.querySelectorAll('[data-voice-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeVoiceIndex = Number(btn.dataset.voiceIdx);
          renderVoices();
        });
      });
    }
  }

  function initVoicesControls() {
    renderVoices();
    document.getElementById('voicePrevBtn')?.addEventListener('click', () => {
      activeVoiceIndex = (activeVoiceIndex - 1 + DATA.executiveVoices.length) % DATA.executiveVoices.length;
      renderVoices();
    });
    document.getElementById('voiceNextBtn')?.addEventListener('click', () => {
      activeVoiceIndex = (activeVoiceIndex + 1) % DATA.executiveVoices.length;
      renderVoices();
    });
  }

  function selectPractice(id) {
    activePracticeId = id;
    const found = DATA.practices.find((p) => p.id === id);
    if (found) window.YN_ANALYTICS.trackPractice(found.shortName);
    renderPracticeTabs();
    renderPracticeDetail();
  }

  function renderPracticeTabs() {
    const tabs = document.getElementById('practiceTabs');
    if (!tabs) return;
    tabs.innerHTML = DATA.practices
      .map(
        (p) => `
      <button
        type="button"
        role="tab"
        aria-selected="${p.id === activePracticeId}"
        class="practice-tab ${p.id === activePracticeId ? 'is-active' : ''}"
        data-practice-id="${p.id}"
      >
        <span class="practice-tab__idx">${p.index}</span>
        <div class="practice-tab__body">
          <div class="practice-tab__title">${p.shortName}</div>
          <div class="practice-tab__meta">${p.originTag}</div>
        </div>
      </button>
    `
      )
      .join('');

    tabs.querySelectorAll('[data-practice-id]').forEach((btn) => {
      btn.addEventListener('click', () => selectPractice(btn.dataset.practiceId));
    });
  }

  function renderPracticeDetail() {
    const detail = document.getElementById('practiceDetail');
    const practice = DATA.practices.find((p) => p.id === activePracticeId);
    if (!detail || !practice) return;

    detail.innerHTML = `
      <div>
        <div class="practice-detail__head">
          <div>
            <span class="tag tag--petroleum">${practice.index} // ${practice.sla}</span>
            <h3 class="h3" style="margin-top: 0.75rem;">${practice.name}</h3>
            <p class="practice-detail__summary">${practice.summary}</p>
          </div>
        </div>

        <div class="capability-grid" style="margin-top: 1.75rem;">
          ${practice.capabilities
            .map((cap) => {
              const isAdded = briefCart.some((x) => x.id === cap.id);
              return `
              <div class="capability-item">
                <div>
                  <div class="capability-item__title">${cap.title}</div>
                  <p class="capability-item__desc">${cap.desc}</p>
                </div>
                <div class="capability-item__foot">
                  <span class="mono" style="font-size: 0.68rem; color: var(--ink-muted);">${cap.deliverable}</span>
                  <button
                    type="button"
                    class="capability-add-btn ${isAdded ? 'is-added' : ''}"
                    data-add-cap="${cap.id}"
                  >
                    ${isAdded ? '&#10003; In Brief' : '+ Add to Brief'}
                  </button>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>

      <div class="practice-detail__footer">
        <div class="stack-chips">
          ${practice.stack.map((s) => `<span class="tag">${s}</span>`).join('')}
        </div>
        <a href="#workbench" class="btn btn--primary btn--sm" data-estimate-practice="${practice.id}">
          Estimate This Practice &rarr;
        </a>
      </div>
    `;

    detail.querySelectorAll('[data-add-cap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cap = practice.capabilities.find((c) => c.id === btn.dataset.addCap);
        if (cap) {
          toggleBriefItem({
            id: cap.id,
            title: cap.title,
            practiceId: practice.id,
            practiceName: practice.shortName
          });
        }
      });
    });

    detail.querySelector('[data-estimate-practice]')?.addEventListener('click', () => {
      if (window.YN_ESTIMATOR) {
        window.YN_ESTIMATOR.syncWithBriefCart([{ practiceId: practice.id }]);
      }
    });
  }

  function renderIndustries() {
    const grid = document.getElementById('industriesGrid');
    if (!grid) return;
    grid.innerHTML = DATA.industries
      .map(
        (ind) => `
      <article class="industry-cell">
        <div>
          <span class="industry-cell__num">${ind.num} // SECTOR</span>
          <h3 class="industry-cell__title">${ind.name}</h3>
          <p class="industry-cell__desc">${ind.desc}</p>
        </div>
        <div class="industry-cell__metric">
          <span>${ind.metric}</span>
          <a href="#consultation" class="industry-cell__cta" data-prefill-industry="${ind.name}">Brief Us &nearr;</a>
        </div>
      </article>
    `
      )
      .join('');

    grid.querySelectorAll('[data-prefill-industry]').forEach((link) => {
      link.addEventListener('click', () => {
        const select = document.getElementById('conIndustry');
        if (select) select.value = link.dataset.prefillIndustry;
      });
    });
  }

  /* --------------------------------------------------------------------------
     CASE STUDIES & EXECUTIVE DOSSIER MODAL
     -------------------------------------------------------------------------- */
  function renderCaseStudies() {
    const filterBar = document.getElementById('caseStudyFilters');
    const grid = document.getElementById('caseStudyGrid');
    if (!filterBar || !grid) return;

    const categories = ['All', ...new Set(DATA.caseStudies.map((c) => c.practice))];
    filterBar.innerHTML = categories
      .map(
        (cat) => `
      <button type="button" class="filter-pill ${activeCaseFilter === cat ? 'is-active' : ''}" data-cs-filter="${cat}">
        ${cat}
      </button>
    `
      )
      .join('');

    filterBar.querySelectorAll('[data-cs-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCaseFilter = btn.dataset.csFilter;
        renderCaseStudies();
      });
    });

    const filtered =
      activeCaseFilter === 'All'
        ? DATA.caseStudies
        : DATA.caseStudies.filter((c) => c.practice === activeCaseFilter);

    grid.innerHTML = filtered
      .map(
        (cs) => `
      <article class="case-card spotlight-surface">
        <div class="case-card__media">
          <img src="${cs.image}" alt="${escapeHtml(cs.title)}" loading="lazy" />
          <div class="case-card__badge-row">
            <span class="tag tag--dark">${cs.practice}</span>
            <span class="tag tag--dark">${cs.industry}</span>
          </div>
          <span class="case-card__hover-pill">Inspect Architecture &nearr;</span>
        </div>
        <div class="case-card__body">
          <div>
            <div class="case-card__client">${cs.client}</div>
            <h3 class="case-card__title">${cs.title}</h3>
            <p class="case-card__excerpt">${cs.excerpt}</p>
          </div>
          <div>
            <div class="case-card__kpis">
              ${cs.kpis
                .map(
                  (k) => `
                <div>
                  <div class="kpi-item__val">${k.val}</div>
                  <div class="kpi-item__lbl">${k.lbl}</div>
                </div>
              `
                )
                .join('')}
            </div>
            <div class="case-card__actions" style="margin-top: 1.25rem;">
              <button type="button" class="btn btn--outline-dark btn--sm" data-open-cs="${cs.id}">
                Read Architecture Dossier &rarr;
              </button>
              <a href="#consultation" class="mono" style="font-size: 0.72rem; color: #e26d5c;" data-request-similar="${cs.id}">
                Request Similar Build
              </a>
            </div>
          </div>
        </div>
      </article>
    `
      )
      .join('');

    grid.querySelectorAll('[data-open-cs]').forEach((btn) => {
      btn.addEventListener('click', () => openCaseStudyDossier(btn.dataset.openCs));
    });

    grid.querySelectorAll('[data-request-similar]').forEach((link) => {
      link.addEventListener('click', () => {
        const cs = DATA.caseStudies.find((c) => c.id === link.dataset.requestSimilar);
        if (cs) prefillConsultationFromContext(`Interested in a similar architecture to "${cs.title}" (${cs.practice}).`);
      });
    });
  }

  function openCaseStudyDossier(id) {
    const cs = DATA.caseStudies.find((c) => c.id === id);
    if (!cs) return;
    window.YN_ANALYTICS.trackCaseStudy(cs.title);

    document.getElementById('csModalMeta').textContent = `${cs.client} · ${cs.industry}`;
    document.getElementById('csModalTitle').textContent = cs.title;
    document.getElementById('csModalBody').innerHTML = `
      <img src="${cs.image}" alt="${escapeHtml(cs.title)}" style="width: 100%; max-height: 290px; object-fit: cover; border: 1px solid var(--line-light);" />
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; padding: 1.2rem; background-color: var(--bg-canvas); border: 1px solid var(--line-light);">
        ${cs.kpis
          .map(
            (k) => `
          <div>
            <div class="display-serif" style="font-size: 2rem; color: var(--accent-vermilion); line-height: 1;">${k.val}</div>
            <div class="mono" style="font-size: 0.7rem; color: var(--ink-muted); margin-top: 0.25rem;">${k.lbl}</div>
          </div>
        `
          )
          .join('')}
      </div>
      <div>
        <h4 class="h4">01 // Business &amp; Technical Challenge</h4>
        <p style="margin-top: 0.45rem; color: var(--ink-secondary);">${cs.challenge}</p>
      </div>
      <div>
        <h4 class="h4">02 // Delivered Architecture</h4>
        <p style="margin-top: 0.45rem; color: var(--ink-secondary);">${cs.architecture}</p>
      </div>
      <div>
        <h4 class="h4">03 // Verified Production Outcomes</h4>
        <ul style="margin-top: 0.5rem; display: flex; flex-direction: column; gap: 0.45rem; color: var(--ink-secondary); list-style: disc; padding-left: 1.25rem;">
          ${cs.outcomes.map((o) => `<li>${o}</li>`).join('')}
        </ul>
      </div>
      <div>
        <h4 class="h4" style="margin-bottom: 0.6rem;">Technology Stack</h4>
        <div class="stack-chips">${cs.stack.map((s) => `<span class="tag">${s}</span>`).join('')}</div>
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--line-light);">
        <button type="button" class="btn btn--outline" data-close-all>Close</button>
        <a href="#consultation" class="btn btn--vermilion" id="csModalActionBtn">Discuss Similar Mandate</a>
      </div>
    `;

    document.getElementById('csModalActionBtn')?.addEventListener('click', () => {
      closeAllOverlays();
      prefillConsultationFromContext(`Requesting briefing based on case study: "${cs.title}" (${cs.practice}).`);
    });

    openModal('caseStudyModal');
  }

  /* --------------------------------------------------------------------------
     GLOBAL DELIVERY HUBS WITH LIVE LOCAL CLOCKS
     -------------------------------------------------------------------------- */
  function renderGlobalHubs() {
    const grid = document.getElementById('globalHubsGrid');
    const beaconsGroup = document.getElementById('corridorBeacons');
    const banner = document.getElementById('activeHubBanner');
    if (!grid) return;

    function setActiveHub(hubId) {
      activeHubId = hubId;
      const hub = DATA.globalHubs.find((h) => h.id === hubId) || DATA.globalHubs[0];
      if (banner) banner.textContent = `ACTIVE HUB: ${hub.city.toUpperCase()} (${hub.headcount.toUpperCase()})`;
      grid.querySelectorAll('.hub-card').forEach((c) => {
        c.classList.toggle('is-active', c.dataset.hubId === hubId);
      });
      if (beaconsGroup) {
        beaconsGroup.querySelectorAll('.map-beacon').forEach((g) => {
          g.classList.toggle('is-active', g.dataset.hubId === hubId);
        });
      }
    }

    grid.innerHTML = DATA.globalHubs
      .map(
        (hub) => `
      <article class="hub-card ${hub.id === activeHubId ? 'is-active' : ''}" data-hub-id="${hub.id}">
        <div>
          <div class="hub-card__top">
            <span class="hub-card__region">${hub.region}</span>
            <span class="hub-card__clock" data-clock-tz="${hub.timezone}">--:--</span>
          </div>
          <h3 class="hub-card__city" style="margin-top: 0.5rem;">${hub.city}</h3>
          <p class="mono" style="font-size: 0.7rem; color: var(--ink-muted); margin-bottom: 0.65rem;">${hub.country} · ${hub.headcount}</p>
          <p class="hub-card__focus">${hub.focus}</p>
        </div>
        <div class="hub-card__addr">${hub.address}</div>
      </article>
    `
      )
      .join('');

    if (beaconsGroup) {
      beaconsGroup.innerHTML = DATA.globalHubs
        .map(
          (hub) => `
        <g class="map-beacon ${hub.id === activeHubId ? 'is-active' : ''}" data-hub-id="${hub.id}" transform="translate(${hub.mapX}, ${hub.mapY})" style="cursor: pointer; pointer-events: all;">
          <circle r="18" fill="transparent"></circle>
          <circle class="map-beacon__pulse" r="6"></circle>
          <circle class="map-beacon__core" r="4.5" fill="#8fd3e2" stroke="#101315" stroke-width="1.5"></circle>
          <text x="9" y="4" fill="#f4f2ec" font-family="IBM Plex Mono, monospace" font-size="9" style="user-select: none;">${hub.city.split('&')[0].trim()}</text>
        </g>
      `
        )
        .join('');

      beaconsGroup.querySelectorAll('.map-beacon').forEach((g) => {
        g.addEventListener('click', () => setActiveHub(g.dataset.hubId));
        g.addEventListener('mouseenter', () => setActiveHub(g.dataset.hubId));
      });
    }

    grid.querySelectorAll('.hub-card').forEach((card) => {
      card.addEventListener('click', () => setActiveHub(card.dataset.hubId));
      card.addEventListener('mouseenter', () => setActiveHub(card.dataset.hubId));
    });

    setActiveHub(activeHubId);
    updateHubClocks();
    setInterval(updateHubClocks, 15000);
  }

  function updateHubClocks() {
    document.querySelectorAll('[data-clock-tz]').forEach((el) => {
      try {
        const tz = el.dataset.clockTz;
        const formatted = new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: tz
        }).format(new Date());
        el.textContent = formatted.toUpperCase();
      } catch (e) {
        el.textContent = 'LIVE';
      }
    });
  }

  /* --------------------------------------------------------------------------
     INSIGHTS & GATED WHITEPAPER DOWNLOAD (STORES TO GOOGLE SHEETS)
     -------------------------------------------------------------------------- */
  function renderInsights() {
    const grid = document.getElementById('insightsGrid');
    if (!grid) return;

    grid.innerHTML = DATA.insights
      .map(
        (ins) => `
      <article class="insight-card">
        <div>
          <div class="insight-card__meta">
            <span class="tag tag--petroleum">${ins.category}</span>
            <span>${ins.date} · ${ins.readTime}</span>
          </div>
          <h3 class="insight-card__title">${ins.title}</h3>
          <p class="insight-card__summary">${ins.summary}</p>
        </div>
        <div class="insight-card__foot">
          <span class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">${ins.whitepaperCode}</span>
          <button type="button" class="btn btn--outline btn--sm" data-open-insight="${ins.id}">
            Read &amp; Download Brief
          </button>
        </div>
      </article>
    `
      )
      .join('');

    grid.querySelectorAll('[data-open-insight]').forEach((btn) => {
      btn.addEventListener('click', () => openInsightModal(btn.dataset.openInsight));
    });
  }

  function openInsightModal(id) {
    const ins = DATA.insights.find((x) => x.id === id);
    if (!ins) return;
    window.YN_ANALYTICS.trackInsight(ins.title);

    document.getElementById('insModalMeta').textContent = `${ins.category} · ${ins.date} · ${ins.whitepaperCode}`;
    document.getElementById('insModalTitle').textContent = ins.title;
    document.getElementById('insModalBody').innerHTML = `
      <p class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">Author: ${ins.author}</p>
      <div style="display: flex; flex-direction: column; gap: 1rem; color: var(--ink-secondary); line-height: 1.75;">
        ${ins.body.map((p) => `<p>${p}</p>`).join('')}
      </div>

      <form id="whitepaperForm" class="form-card" style="background-color: var(--bg-canvas); padding: 1.35rem;">
        <span class="tag tag--vermilion">EXECUTIVE MONOGRAPH DOWNLOAD</span>
        <h4 class="h4" style="margin-top: 0.65rem;">Download Full Architecture Checklist (${ins.whitepaperCode})</h4>
        <p class="form-hint" style="margin-top: 0.25rem; margin-bottom: 1rem;">
          Enter your work email to download the complete executive summary file directly.
        </p>
        <div class="form-grid">
          <div class="form-field">
            <label class="form-label" for="wpName">Full Name <span>*</span></label>
            <input class="form-input" id="wpName" name="fullName" type="text" required style="background: #fff;" />
          </div>
          <div class="form-field">
            <label class="form-label" for="wpEmail">Work Email <span>*</span></label>
            <input class="form-input" id="wpEmail" name="workEmail" type="email" required style="background: #fff;" />
          </div>
          <div class="form-field form-field--full">
            <label class="form-label" for="wpCompany">Organization</label>
            <input class="form-input" id="wpCompany" name="companyName" type="text" style="background: #fff;" />
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--sm" style="margin-top: 1rem;">
          Download Briefing &amp; Log Access
        </button>
      </form>
    `;

    document.getElementById('whitepaperForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const saved = await window.YN_SHEETS.submitRecord('whitepaper_download', {
        fullName: fd.get('fullName'),
        workEmail: fd.get('workEmail'),
        companyName: fd.get('companyName'),
        whitepaperRequested: `${ins.whitepaperCode} — ${ins.title}`,
        projectDescription: `Downloaded executive whitepaper: ${ins.title}`
      });

      // Trigger real executive briefing download
      const txt = [
        `YN TECHNOLOGY — EXECUTIVE ARCHITECTURAL BRIEFING`,
        `Document Code: ${ins.whitepaperCode}`,
        `Title: ${ins.title}`,
        `Author: ${ins.author}`,
        `Prepared For: ${fd.get('fullName')} (${fd.get('workEmail')})`,
        `Reference ID: ${saved.submissionId}`,
        `------------------------------------------------------------------------`,
        '',
        ...ins.body,
        '',
        `To schedule an executive architecture review, reply with Reference ID ${saved.submissionId}.`
      ].join('\n\n');

      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${ins.whitepaperCode}-YN-Technology.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      showToast('Whitepaper Downloaded', `Logged under Reference ${saved.submissionId}.`, true);
      closeAllOverlays();
    });

    openModal('insightModal');
  }

  /* --------------------------------------------------------------------------
     CAREERS PORTAL & APPLICATION DRAWER
     -------------------------------------------------------------------------- */
  function renderCareers() {
    const filters = document.getElementById('careerFilters');
    const list = document.getElementById('careersList');
    if (!filters || !list) return;

    const depts = ['All', ...new Set(DATA.careers.map((c) => c.department))];
    filters.innerHTML = depts
      .map(
        (d) => `
      <button type="button" class="filter-pill filter-pill--light ${activeCareerFilter === d ? 'is-active' : ''}" data-career-filter="${d}">
        ${d}
      </button>
    `
      )
      .join('');

    filters.querySelectorAll('[data-career-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCareerFilter = btn.dataset.careerFilter;
        renderCareers();
      });
    });

    const filtered =
      activeCareerFilter === 'All'
        ? DATA.careers
        : DATA.careers.filter((c) => c.department === activeCareerFilter);

    list.innerHTML = filtered
      .map(
        (job) => `
      <div class="career-row">
        <div>
          <div class="career-row__title">${job.title}</div>
          <div class="career-row__dept">${job.department}</div>
        </div>
        <div class="career-row__meta">${job.location}</div>
        <div class="career-row__meta">${job.type} · ${job.experience}</div>
        <div>
          <button type="button" class="btn btn--outline btn--sm" data-apply-job="${job.id}">Apply Now</button>
        </div>
      </div>
    `
      )
      .join('');

    list.querySelectorAll('[data-apply-job]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const job = DATA.careers.find((j) => j.id === btn.dataset.applyJob);
        if (!job) return;
        document.getElementById('careerDrawerRoleTitle').textContent = job.title;
        document.getElementById('careerDrawerRoleMeta').textContent = `${job.department} · ${job.location} · ${job.experience}`;
        document.getElementById('careerRoleInput').value = `${job.title} (${job.location})`;
        openDrawer('careerDrawer');
      });
    });
  }

  /* --------------------------------------------------------------------------
     CONSULTATION FORM & NEWSLETTER
     -------------------------------------------------------------------------- */
  function renderConsultationPracticeChips() {
    const container = document.getElementById('consultationPracticeChips');
    if (!container) return;

    container.innerHTML = DATA.practices
      .map(
        (p) => `
      <button
        type="button"
        class="chip-toggle ${selectedConsultationPractices.has(p.shortName) ? 'is-selected' : ''}"
        data-con-chip="${p.shortName}"
      >
        ${p.shortName}
      </button>
    `
      )
      .join('');

    container.querySelectorAll('[data-con-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.dataset.conChip;
        if (selectedConsultationPractices.has(name)) selectedConsultationPractices.delete(name);
        else selectedConsultationPractices.add(name);
        renderConsultationPracticeChips();
      });
    });
  }

  function prefillConsultationFromContext(text) {
    const desc = document.getElementById('conDesc');
    if (desc && !desc.value.includes(text)) {
      desc.value = desc.value ? `${desc.value}\n${text}` : text;
    }
  }

  function initForms() {
    renderConsultationPracticeChips();

    // Main Executive Consultation Form
    document.getElementById('consultationForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('consultationSubmitBtn');
      const banner = document.getElementById('consultationSuccessBanner');
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Submitting...';

      const fd = new FormData(e.target);
      const saved = await window.YN_SHEETS.submitRecord('consultation', {
        fullName: fd.get('fullName'),
        workEmail: fd.get('workEmail'),
        phone: fd.get('phone'),
        companyName: fd.get('companyName'),
        jobTitle: fd.get('jobTitle'),
        companySize: fd.get('companySize'),
        industry: fd.get('industry'),
        budgetBand: fd.get('budgetBand'),
        selectedPractices: Array.from(selectedConsultationPractices),
        selectedSubServices: briefCart.map((c) => c.title),
        projectDescription: fd.get('projectDescription')
      });

      btn.disabled = false;
      btn.querySelector('span').textContent = 'Submit Executive Brief';
      e.target.reset();
      selectedConsultationPractices.clear();
      renderConsultationPracticeChips();
      renderTrackerDrawer();

      if (banner) {
        banner.hidden = false;
        banner.innerHTML = `
          <div>
            <div class="inline-success-banner__title">&#10003; Form Submitted Successfully</div>
            <div class="inline-success-banner__msg">
              Thank you. Your executive brief has been received under Reference ID <strong class="mono">${escapeHtml(saved.submissionId)}</strong>. Our practice lead will respond within 4 business hours.
            </div>
          </div>
        `;
      }

      showToast(
        'Form Submitted Successfully',
        `Reference ID: ${saved.submissionId}. Our team will get back to you shortly.`,
        true
      );
    });

    // Career Application Form
    document.getElementById('careerApplicationForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const saved = await window.YN_SHEETS.submitRecord('career_application', {
        fullName: fd.get('fullName'),
        workEmail: fd.get('workEmail'),
        phone: fd.get('phone'),
        countryRegion: fd.get('countryRegion'),
        roleApplied: fd.get('roleApplied'),
        portfolioUrl: fd.get('portfolioUrl'),
        projectDescription: fd.get('projectDescription')
      });
      e.target.reset();
      closeAllOverlays();
      showToast('Application Submitted', `Candidate Reference: ${saved.submissionId}. Our global talent team will review your profile shortly.`, true);
    });

    // Footer Newsletter Form
    document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletterEmail');
      if (!input || !input.value) return;
      const saved = await window.YN_SHEETS.submitRecord('newsletter', {
        workEmail: input.value,
        projectDescription: 'Quarterly Architecture Briefings Newsletter Subscription'
      });
      input.value = '';
      showToast('Subscribed to Briefings', `Confirmed for YN Technology Quarterly Briefings (${saved.submissionId}).`, true);
    });
  }

  /* --------------------------------------------------------------------------
     CLIENT WORKSPACE: BRIEF CART & REQUEST TRACKER DRAWER
     -------------------------------------------------------------------------- */
  function renderTrackerDrawer() {
    updateBriefBadges();

    // 1. Brief Cart Items
    const listEl = document.getElementById('drawerBriefList');
    if (listEl) {
      if (!briefCart.length) {
        listEl.innerHTML = `<p class="form-hint">No capabilities queued yet. Click "+ Add to Brief" in any Practice Area to assemble a multi-practice RFP.</p>`;
      } else {
        listEl.innerHTML = briefCart
          .map(
            (item) => `
          <div class="submission-card" style="padding: 0.8rem; margin-bottom: 0.5rem;">
            <div class="submission-card__head">
              <div>
                <div style="font-size: 0.85rem; font-weight: 600;">${escapeHtml(item.title)}</div>
                <div class="mono" style="font-size: 0.68rem; color: var(--accent-petroleum);">${escapeHtml(item.practiceName)}</div>
              </div>
              <button type="button" class="btn btn--ghost btn--sm" data-remove-brief="${item.id}">Remove</button>
            </div>
          </div>
        `
          )
          .join('');

        listEl.querySelectorAll('[data-remove-brief]').forEach((btn) => {
          btn.addEventListener('click', () => {
            briefCart = briefCart.filter((x) => x.id !== btn.dataset.removeBrief);
            saveBriefCart();
            renderPracticeDetail();
            renderTrackerDrawer();
          });
        });
      }
    }

    // 2. Recent Submissions
    const recentEl = document.getElementById('trackerRecentList');
    if (recentEl) {
      const records = window.YN_SHEETS.getLocalRecords().slice(0, 6);
      if (!records.length) {
        recentEl.innerHTML = `<p class="form-hint">Your submitted consultations, RFP estimates, and downloads will appear here with their live Reference IDs.</p>`;
      } else {
        recentEl.innerHTML = records
          .map(
            (r) => `
          <div class="submission-card">
            <div class="submission-card__head">
              <span class="mono" style="font-size: 0.76rem; font-weight: 600; color: var(--accent-vermilion);">${escapeHtml(r.submissionId)}</span>
              <span class="tag tag--petroleum">Received · Under Review</span>
            </div>
            <div style="font-size: 0.84rem; font-weight: 600;">${escapeHtml(r.companyName || r.fullName || r.workEmail)}</div>
            <div class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">
              ${escapeHtml(r.formType.replace('_', ' ').toUpperCase())} · ${new Date(r.timestampISO).toLocaleString()}
            </div>
            <div style="display: flex; gap: 0.5rem; margin-top: 0.25rem;">
              <button type="button" class="btn btn--outline btn--sm" data-dl-brief="${escapeHtml(r.submissionId)}">
                Download Summary (.txt)
              </button>
            </div>
          </div>
        `
          )
          .join('');

        recentEl.querySelectorAll('[data-dl-brief]').forEach((btn) => {
          btn.addEventListener('click', () => downloadSubmissionSummary(btn.dataset.dlBrief));
        });
      }
    }
  }

  function downloadSubmissionSummary(refId) {
    const rec = window.YN_SHEETS.getLocalRecords().find((r) => r.submissionId === refId);
    if (!rec) return;
    const summary = [
      'YN TECHNOLOGY — EXECUTIVE SUBMISSION RECEIPT',
      '==================================================',
      `Reference ID:        ${rec.submissionId}`,
      `Submitted At:        ${rec.timestampISO}`,
      `Submission Type:     ${rec.formType.replace('_', ' ').toUpperCase()}`,
      `Status:              ${rec.status}`,
      '',
      'CLIENT DETAILS',
      `Name:                ${rec.fullName}`,
      `Work Email:          ${rec.workEmail}`,
      `Organization:        ${rec.companyName} (${rec.companySize})`,
      `Industry:            ${rec.industry}`,
      '',
      'SCOPE & ARCHITECTURE',
      `Practices:           ${rec.selectedPractices}`,
      `Sub-Services:        ${rec.selectedSubServices}`,
      `Delivery Model:      ${rec.deliveryModel}`,
      `Budget Band:         ${rec.budgetBand}`,
      `Estimated Range:     ${rec.estimatedInvestment}`,
      `Estimated Squad:     ${rec.estimatedSquad}`,
      `Notes:               ${rec.projectDescription}`
    ].join('\n');

    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.submissionId}-Summary.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function initTrackerLookup() {
    document.getElementById('clearBriefCartBtn')?.addEventListener('click', () => {
      briefCart = [];
      saveBriefCart();
      renderPracticeDetail();
      renderTrackerDrawer();
    });

    document.getElementById('trackerLookupForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('trackerLookupInput');
      const resultEl = document.getElementById('trackerLookupResult');
      if (!input || !resultEl) return;

      resultEl.innerHTML = `<p class="form-hint">Checking mandate status...</p>`;
      const found = await window.YN_SHEETS.lookupSubmission(input.value);

      if (!found) {
        resultEl.innerHTML = `<div class="submission-card"><p class="form-hint">No active record found for <strong>${escapeHtml(input.value)}</strong>. Please verify your Reference ID or email enterprise@yntechnology.com.</p></div>`;
        return;
      }

      resultEl.innerHTML = `
        <div class="submission-card" style="border-color: var(--accent-petroleum);">
          <div class="submission-card__head">
            <strong class="mono">${escapeHtml(found.submissionId)}</strong>
            <span class="tag tag--petroleum">${escapeHtml(found.status || 'Received · Under Review')}</span>
          </div>
          <div style="font-size: 0.84rem;"><strong>${escapeHtml(found.companyName || found.fullName)}</strong> — ${escapeHtml(found.selectedPractices || found.formType)}</div>
          <div class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">
            Submitted: ${found.timestampISO ? new Date(found.timestampISO).toLocaleString() : 'Active Mandate'} · Practice Desk Assigned
          </div>
        </div>
      `;
    });
  }

  /* --------------------------------------------------------------------------
     GLOBAL COMMAND SEARCH (CTRL+K)
     -------------------------------------------------------------------------- */
  function buildSearchIndex() {
    const items = [];
    DATA.practices.forEach((p) => {
      items.push({ type: 'Practice', title: p.name, sub: p.tagline, action: () => { selectPractice(p.id); jumpTo('#capabilities'); } });
      p.capabilities.forEach((c) => {
        items.push({ type: 'Capability', title: c.title, sub: `${p.shortName} · ${c.deliverable}`, action: () => { selectPractice(p.id); jumpTo('#capabilities'); } });
      });
    });
    DATA.industries.forEach((ind) => {
      items.push({ type: 'Industry', title: ind.name, sub: ind.metric, action: () => jumpTo('#industries') });
    });
    DATA.caseStudies.forEach((cs) => {
      items.push({ type: 'Case Study', title: cs.title, sub: `${cs.client} · ${cs.practice}`, action: () => openCaseStudyDossier(cs.id) });
    });
    DATA.insights.forEach((ins) => {
      items.push({ type: 'Insight', title: ins.title, sub: `${ins.category} · ${ins.whitepaperCode}`, action: () => openInsightModal(ins.id) });
    });
    DATA.careers.forEach((job) => {
      items.push({ type: 'Career', title: job.title, sub: `${job.location} · ${job.department}`, action: () => jumpTo('#careers') });
    });
    return items;
  }

  function jumpTo(selector) {
    closeAllOverlays();
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
  }

  const searchIndex = buildSearchIndex();

  function renderSearchResults(query) {
    const container = document.getElementById('globalSearchResults');
    if (!container) return;

    const q = (query || '').trim().toLowerCase();
    if (q) window.YN_ANALYTICS.trackSearch(q);

    const matches = q
      ? searchIndex.filter((item) => item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q) || item.type.toLowerCase().includes(q))
      : searchIndex.slice(0, 8);

    if (!matches.length) {
      container.innerHTML = `<p class="form-hint" style="padding: 1rem;">No matches found for "${escapeHtml(query)}". Try searching SAP, Mobile, Packaging, BPO, Cloud, or Banking.</p>`;
      return;
    }

    container.innerHTML = matches
      .slice(0, 12)
      .map(
        (m, idx) => `
      <button type="button" class="cmd-item" data-cmd-idx="${idx}">
        <div>
          <div style="font-size: 0.9rem; font-weight: 600; color: var(--ink-primary);">${escapeHtml(m.title)}</div>
          <div style="font-size: 0.78rem; color: var(--ink-muted);">${escapeHtml(m.sub)}</div>
        </div>
        <span class="tag">${m.type}</span>
      </button>
    `
      )
      .join('');

    container.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = matches[Number(btn.dataset.cmdIdx)];
        if (item) item.action();
      });
    });
  }

  /* --------------------------------------------------------------------------
     GOOGLE SHEETS & DEEP-ANALYSIS DATA CONSOLE MODAL
     -------------------------------------------------------------------------- */
  function renderDataConsole() {
    const input = document.getElementById('sheetsUrlInput');
    const status = document.getElementById('sheetsConsoleStatus');
    const stats = document.getElementById('consoleRecordStats');
    const tbody = document.getElementById('consoleTableBody');

    const currentUrl = window.YN_SHEETS.getActiveEndpoint();
    if (input) input.value = currentUrl;

    const connected = window.YN_SHEETS.isLiveConnected();
    const records = window.YN_SHEETS.getLocalRecords();
    const pending = records.filter((r) => r.syncStatus !== 'synced_google_sheets').length;

    if (status) {
      status.innerHTML = connected
        ? `<strong style="color: var(--status-success);">CONNECTED LIVE:</strong> Submissions transmit automatically to your Google Sheet Web App (${pending} pending in retry queue).`
        : `<strong style="color: var(--status-warning);">AWAITING GOOGLE SHEET URL:</strong> Paste your deployed Google Apps Script Web App URL above (see <code>GOOGLE_SHEETS_SETUP.md</code>) or drop it into <code>js/config.js</code>. Meanwhile, all ${records.length} records are safely captured below and exportable as CSV.`;
    }

    if (stats) {
      const avgScore = records.length
        ? Math.round(records.reduce((s, r) => s + (Number(r.leadScore) || 0), 0) / records.length)
        : 0;
      stats.textContent = `${records.length} Total Records · ${pending} Queued · Avg Lead Score: ${avgScore}/100`;
    }

    if (tbody) {
      if (!records.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 1.5rem; color: var(--ink-muted);">No customer submissions captured yet. Submit the Scope Estimator, Consultation Form, Whitepaper, or Career Application to inspect live deep-analysis rows.</td></tr>`;
      } else {
        tbody.innerHTML = records
          .map(
            (r) => `
          <tr>
            <td class="mono" style="font-weight: 600;">${escapeHtml(r.submissionId)}</td>
            <td><span class="tag">${escapeHtml(r.formType)}</span></td>
            <td class="mono" style="font-weight: 600; color: ${r.leadScore >= 75 ? 'var(--accent-vermilion)' : 'var(--accent-petroleum)'};">${r.leadScore}/100</td>
            <td>${escapeHtml(r.leadTier)}</td>
            <td><strong>${escapeHtml(r.fullName || 'Subscriber')}</strong><br/><span style="color: var(--ink-muted);">${escapeHtml(r.companyName || r.workEmail)}</span></td>
            <td>${escapeHtml(r.selectedPractices || r.roleApplied || r.whitepaperRequested || 'General')}<br/><span class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">${escapeHtml(
              r.estimatedInvestment && r.budgetBand
                ? `Est: ${r.estimatedInvestment} · Stated: ${r.budgetBand}`
                : r.estimatedInvestment || r.budgetBand || ''
            )}</span></td>
            <td class="mono">${r.timeOnSiteSeconds}s · ${escapeHtml(r.deviceType)}</td>
            <td style="max-width: 240px; white-space: normal;">${escapeHtml(r.sectionsViewed)} / ${escapeHtml(r.practicesInspected)}</td>
            <td><span class="tag ${r.syncStatus === 'synced_google_sheets' ? 'tag--petroleum' : 'tag--vermilion'}">${r.syncStatus === 'synced_google_sheets' ? 'SYNCED' : 'QUEUED'}</span></td>
          </tr>
        `
          )
          .join('');
      }
    }
  }

  function initDataConsoleEvents() {
    document.getElementById('saveSheetsUrlBtn')?.addEventListener('click', () => {
      const val = document.getElementById('sheetsUrlInput')?.value || '';
      window.YN_SHEETS.setCustomEndpoint(val);
      renderDataConsole();
      showToast(
        window.YN_SHEETS.isLiveConnected() ? 'Google Sheets Connected' : 'Endpoint Cleared',
        window.YN_SHEETS.isLiveConnected()
          ? 'All future customer submissions will stream directly into your Google Sheet.'
          : 'Reverted to Local Mirror mode.',
        window.YN_SHEETS.isLiveConnected()
      );
    });

    document.getElementById('syncPendingBtn')?.addEventListener('click', async () => {
      const res = await window.YN_SHEETS.syncPendingQueue();
      if (res.error) {
        showToast('Connection Required', res.error);
      } else {
        renderDataConsole();
        renderTrackerDrawer();
        showToast('Sync Complete', `Transmitted ${res.synced} queued customer record(s) to Google Sheets.`, true);
      }
    });

    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
      const ok = window.YN_SHEETS.exportToCSV();
      if (!ok) showToast('No Records Yet', 'Submit a form first to export deep-analysis CSV.');
      else showToast('CSV Exported', 'Ready to import directly into Google Sheets or Looker Studio.', true);
    });
  }

  /* --------------------------------------------------------------------------
     SCROLL REVEAL & GLOBAL EVENT WIRING
     -------------------------------------------------------------------------- */
  /* --------------------------------------------------------------------------
     SCROLL PROGRESS, PARALLAX, SPOTLIGHT SHEEN & EDITORIAL POINTER
     -------------------------------------------------------------------------- */
  function initPremiumInteractions() {
    const progressEl = document.getElementById('scrollProgress');
    const heroImg = document.getElementById('heroParallaxImg');
    const header = document.getElementById('siteHeader');

    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        header?.classList.toggle('is-scrolled', y > 24);

        if (progressEl) {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docH > 0 ? Math.min(100, (y / docH) * 100) : 0;
          progressEl.style.width = pct + '%';
        }

        if (heroImg && y < 900) {
          const shift = Math.min(28, y * 0.045);
          heroImg.style.transform = `translateY(calc(-4% + ${shift}px)) scale(1.02)`;
        }
      },
      { passive: true }
    );

    // Delegated brushed-metal spotlight tracking on .spotlight-surface panels
    document.addEventListener(
      'pointermove',
      (e) => {
        const surface = e.target.closest('.spotlight-surface');
        if (surface) {
          const rect = surface.getBoundingClientRect();
          surface.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          surface.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }
      },
      { passive: true }
    );

    // Refined Desktop Editorial Pointer Ring
    const cursor = document.getElementById('editorialCursor');
    if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let cx = -100, cy = -100, tx = -100, ty = -100;
      let visible = false;

      document.addEventListener(
        'mousemove',
        (e) => {
          tx = e.clientX;
          ty = e.clientY;
          if (!visible) {
            visible = true;
            cursor.classList.add('is-visible');
          }
          const interactive = e.target.closest('a, button, .case-card, .industry-cell, .hub-card, .capability-item, .insight-card');
          cursor.classList.toggle('is-active', Boolean(interactive));
        },
        { passive: true }
      );

      document.addEventListener('mouseleave', () => {
        visible = false;
        cursor.classList.remove('is-visible');
      });

      function follow() {
        cx += (tx - cx) * 0.22;
        cy += (ty - cy) * 0.22;
        cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
        requestAnimationFrame(follow);
      }
      requestAnimationFrame(follow);
    }
  }

  function initScrollAndGlobalEvents() {
    initPremiumInteractions();

    // Scroll reveal observer
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
    } else {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    }

    // Mega menu triggers & outside click
    document.querySelectorAll('[data-mega-trigger]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMegaMenu(btn.dataset.megaTrigger);
      });
    });

    document.addEventListener('click', (e) => {
      if (activeMegaTab && !e.target.closest('#siteHeader')) {
        closeMegaMenu();
      }
    });

    // Footer jump links to specific practices
    document.querySelectorAll('[data-jump-practice]').forEach((link) => {
      link.addEventListener('click', () => selectPractice(link.dataset.jumpPractice));
    });

    // Delegated drawer/modal triggers
    document.addEventListener('click', (e) => {
      const drawerTrigger = e.target.closest('[data-open-drawer]');
      if (drawerTrigger) {
        e.preventDefault();
        openDrawer(drawerTrigger.dataset.openDrawer);
        return;
      }
      const modalTrigger = e.target.closest('[data-open-modal]');
      if (modalTrigger) {
        e.preventDefault();
        openModal(modalTrigger.dataset.openModal);
        return;
      }
      if (e.target.closest('[data-close-all]') || e.target.id === 'overlayBackdrop') {
        closeAllOverlays();
      }
    });

    // Global Search input & keyboard shortcuts
    document.getElementById('globalSearchInput')?.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openModal('searchModal');
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        openModal('dataConsoleModal');
      } else if (e.key === 'Escape') {
        closeAllOverlays();
      }
    });
  }

  function init() {
    document.getElementById('footerYear').textContent = new Date().getFullYear();
    renderAlliances();
    renderPracticeTabs();
    renderPracticeDetail();
    renderLifecycle();
    renderIndustries();
    renderCaseStudies();
    initVoicesControls();
    renderGlobalHubs();
    renderInsights();
    renderCareers();
    initForms();
    initTrackerLookup();
    initDataConsoleEvents();
    initScrollAndGlobalEvents();
    initHeroDispatch();
    initCountUpMetrics();
    updateBriefBadges();
    window.YN_ANALYTICS.initObserver();
    window.YN_SHEETS.updateSyncStatusBadges();
    window.YN_ESTIMATOR.init();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    getBriefCart,
    showToast,
    openDrawer,
    openModal,
    renderTrackerDrawer
  };
})();
