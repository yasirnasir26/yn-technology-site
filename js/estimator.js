/**
 * ============================================================================
 * YN TECHNOLOGY — INTERACTIVE SOLUTION ARCHITECT & SCOPE ESTIMATOR
 * Computes real-time indicative squad composition, sprint duration, and
 * investment range, and submits full RFP deep-analysis telemetry to Google Sheets.
 * ============================================================================
 */
window.YN_ESTIMATOR = (function () {
  const deliveryModels = [
    {
      id: 'turnkey',
      title: 'Fixed-Scope Turnkey Delivery',
      sub: 'End-to-end architecture, build, QA, and production rollout under strict milestone SLAs.',
      costMultiplier: 1.0,
      weekMultiplier: 1.0
    },
    {
      id: 'dedicated-pod',
      title: 'Dedicated Engineering Pod / Staff Augmentation',
      sub: 'Embedded senior developers, DevOps, and QA integrated directly into your sprints.',
      costMultiplier: 0.82,
      weekMultiplier: 0.9
    },
    {
      id: 'managed-ops',
      title: 'Managed Enterprise & BPO Operations',
      sub: '24/7 cloud NOC/SOC, ERP AMS, omnichannel contact centers, or back-office pods.',
      costMultiplier: 0.78,
      weekMultiplier: 0.75
    },
    {
      id: 'bot-gcc',
      title: 'Global Capability Center (Build-Operate-Transfer)',
      sub: 'Launch a captive offshore engineering hub that transfers legally to your entity.',
      costMultiplier: 1.25,
      weekMultiplier: 1.2
    }
  ];

  const state = {
    step: 1,
    selectedPracticeIds: new Set(['digital-engineering']),
    deliveryModelId: 'turnkey'
  };

  function formatMoney(num) {
    if (num >= 1000000) return '$' + (num / 1000000).toFixed(1) + 'M';
    return '$' + Math.round(num / 1000) + 'k';
  }

  function calculateBlueprint() {
    const practices = window.YN_DATA.practices.filter((p) => state.selectedPracticeIds.has(p.id));
    const activePractices = practices.length ? practices : [window.YN_DATA.practices[0]];
    const model = deliveryModels.find((m) => m.id === state.deliveryModelId) || deliveryModels[0];

    const sizeVal = document.getElementById('estCompanySize')?.value || 'Mid-Market (50–249)';
    const timelineVal = document.getElementById('estTimeline')?.value || 'Standard (3–6 Months)';
    const industryVal = document.getElementById('estIndustry')?.value || 'Banking & Financial Services';

    let sizeFactor = 1.0;
    if (sizeVal.includes('1,000+') || sizeVal.includes('Public Sector')) sizeFactor = 1.45;
    else if (sizeVal.includes('250–999')) sizeFactor = 1.2;
    else if (sizeVal.includes('1–49')) sizeFactor = 0.75;

    let urgencyFactor = 1.0;
    let timeDivider = 1.0;
    if (timelineVal.includes('Immediate')) {
      urgencyFactor = 1.25;
      timeDivider = 0.65;
    } else if (timelineVal.includes('Multi-Year')) {
      urgencyFactor = 1.5;
      timeDivider = 1.65;
    } else if (timelineVal.includes('6–12')) {
      urgencyFactor = 1.2;
      timeDivider = 1.3;
    }

    const cartCount = window.YN_APP ? window.YN_APP.getBriefCart().length : 0;
    const cartFactor = 1 + Math.min(0.4, cartCount * 0.06);

    const rawMin = activePractices.reduce((sum, p) => sum + p.baseCostMin, 0);
    const rawMax = activePractices.reduce((sum, p) => sum + p.baseCostMax, 0);
    // Multi-practice efficiency discount (shared architecture/PMO)
    const synergy = activePractices.length > 1 ? 0.85 : 1.0;

    const finalMin = rawMin * synergy * model.costMultiplier * sizeFactor * urgencyFactor * cartFactor;
    const finalMax = rawMax * synergy * model.costMultiplier * sizeFactor * urgencyFactor * cartFactor;

    const maxBaseWeeks = Math.max(...activePractices.map((p) => p.baseWeeks));
    const extraWeeks = (activePractices.length - 1) * 3;
    const finalWeeks = Math.max(4, Math.round((maxBaseWeeks + extraWeeks) * model.weekMultiplier * timeDivider));

    const totalEngineers = Math.max(2, activePractices.length * 2 + (sizeFactor > 1.1 ? 2 : 0));
    const squadStr = `1 Principal · ${totalEngineers} Specialists · 1 QA/PMO`;

    return {
      costRange: `${formatMoney(finalMin)} – ${formatMoney(finalMax)}`,
      weeksLabel: `${finalWeeks} Wks`,
      squadStr,
      modelTitle: model.title,
      industryLabel: industryVal,
      sizeLabel: sizeVal,
      practiceNames: activePractices.map((p) => p.shortName),
      cartCount
    };
  }

  function updateBlueprintUI() {
    const bp = calculateBlueprint();
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set('bpCost', bp.costRange);
    set('bpWeeks', bp.weeksLabel);
    set('bpPracticesCount', `${bp.practiceNames.length} Practice${bp.practiceNames.length === 1 ? '' : 's'}`);
    set('bpCartCount', `${bp.cartCount} Sub-Service${bp.cartCount === 1 ? '' : 's'}`);
    set('bpSquad', bp.squadStr);
    set('bpModel', bp.modelTitle.split(' ')[0] + ' ' + bp.modelTitle.split(' ')[1]);
    set('bpIndustry', bp.industryLabel.split('&')[0].trim());
  }

  function renderPracticeOptions() {
    const container = document.getElementById('estPracticeOptions');
    if (!container) return;

    container.innerHTML = window.YN_DATA.practices
      .map((p) => {
        const selected = state.selectedPracticeIds.has(p.id);
        return `
          <button type="button" class="option-tile ${selected ? 'is-selected' : ''}" data-est-practice="${p.id}">
            <div class="option-tile__top">
              <span class="option-tile__title">${p.shortName}</span>
              <span class="mono" style="font-size: 0.7rem; color: var(--accent-vermilion);">${selected ? 'SELECTED' : p.index}</span>
            </div>
            <span class="option-tile__sub">${p.originTag}</span>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('[data-est-practice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.estPractice;
        if (state.selectedPracticeIds.has(id) && state.selectedPracticeIds.size > 1) {
          state.selectedPracticeIds.delete(id);
        } else {
          state.selectedPracticeIds.add(id);
        }
        renderPracticeOptions();
        updateBlueprintUI();
      });
    });
  }

  function renderDeliveryOptions() {
    const container = document.getElementById('estDeliveryOptions');
    if (!container) return;

    container.innerHTML = deliveryModels
      .map((m) => {
        const selected = state.deliveryModelId === m.id;
        return `
          <button type="button" class="option-tile ${selected ? 'is-selected' : ''}" data-est-delivery="${m.id}">
            <div class="option-tile__top">
              <span class="option-tile__title">${m.title}</span>
              <span class="mono" style="font-size: 0.7rem; color: var(--accent-vermilion);">${selected ? 'ACTIVE' : 'SELECT'}</span>
            </div>
            <span class="option-tile__sub">${m.sub}</span>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('[data-est-delivery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.deliveryModelId = btn.dataset.estDelivery;
        renderDeliveryOptions();
        updateBlueprintUI();
      });
    });
  }

  function goToStep(stepNum) {
    state.step = Math.min(4, Math.max(1, stepNum));

    document.querySelectorAll('[data-step-panel]').forEach((panel) => {
      panel.classList.toggle('is-active', Number(panel.dataset.stepPanel) === state.step);
    });

    document.querySelectorAll('[data-step-jump]').forEach((btn) => {
      const n = Number(btn.dataset.stepJump);
      btn.classList.toggle('is-active', n === state.step);
      btn.classList.toggle('is-complete', n < state.step);
    });

    const prevBtn = document.getElementById('estPrevBtn');
    const nextBtn = document.getElementById('estNextBtn');
    const finishBtn = document.getElementById('estFinishBtn');

    if (prevBtn) prevBtn.disabled = state.step === 1;
    if (nextBtn) nextBtn.style.display = state.step < 4 ? 'inline-flex' : 'none';
    if (finishBtn) finishBtn.style.display = state.step === 4 ? 'inline-flex' : 'none';

    updateBlueprintUI();
  }

  function syncWithBriefCart(cartItems) {
    if (Array.isArray(cartItems) && cartItems.length) {
      cartItems.forEach((item) => {
        if (item.practiceId) state.selectedPracticeIds.add(item.practiceId);
      });
      renderPracticeOptions();
    }
    updateBlueprintUI();
  }

  function init() {
    renderPracticeOptions();
    renderDeliveryOptions();
    updateBlueprintUI();

    document.getElementById('estPrevBtn')?.addEventListener('click', () => goToStep(state.step - 1));
    document.getElementById('estNextBtn')?.addEventListener('click', () => goToStep(state.step + 1));

    document.querySelectorAll('[data-step-jump]').forEach((btn) => {
      btn.addEventListener('click', () => goToStep(Number(btn.dataset.stepJump)));
    });

    ['estIndustry', 'estCompanySize', 'estTimeline', 'estBudget'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', updateBlueprintUI);
    });

    const form = document.getElementById('estimatorSubmitForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const finishBtn = document.getElementById('estFinishBtn');
        finishBtn.disabled = true;
        finishBtn.textContent = 'Logging Blueprint...';

        const bp = calculateBlueprint();
        const cart = window.YN_APP ? window.YN_APP.getBriefCart() : [];
        const fd = new FormData(form);

        const payload = {
          fullName: fd.get('fullName'),
          workEmail: fd.get('workEmail'),
          companyName: fd.get('companyName'),
          jobTitle: fd.get('jobTitle'),
          phone: fd.get('phone'),
          countryRegion: fd.get('countryRegion'),
          industry: document.getElementById('estIndustry').value,
          companySize: document.getElementById('estCompanySize').value,
          targetTimeline: document.getElementById('estTimeline').value,
          budgetBand: document.getElementById('estBudget').value,
          projectDescription: document.getElementById('estNotes').value,
          selectedPractices: bp.practiceNames,
          selectedSubServices: cart.map((c) => c.title),
          deliveryModel: bp.modelTitle,
          estimatedInvestment: bp.costRange,
          estimatedSquad: bp.squadStr,
          estimatedWeeks: bp.weeksLabel
        };

        const saved = await window.YN_SHEETS.submitRecord('rfp_estimator', payload);

        finishBtn.disabled = false;
        finishBtn.textContent = 'Submit Brief & Request Proposal';
        form.reset();
        goToStep(1);

        const banner = document.getElementById('estimatorSuccessBanner');
        if (banner) {
          banner.hidden = false;
          banner.innerHTML = `
            <div>
              <div class="inline-success-banner__title">&#10003; Project Brief Submitted Successfully</div>
              <div class="inline-success-banner__msg">
                Thank you. Your scope blueprint has been received under Reference ID <strong class="mono">${saved.submissionId}</strong>. Our principal architects will follow up within 4 business hours.
              </div>
            </div>
          `;
        }

        if (window.YN_APP) {
          window.YN_APP.showToast(
            'Form Submitted Successfully',
            `Reference ID: ${saved.submissionId}. Our architects will respond shortly.`,
            true
          );
          window.YN_APP.renderTrackerDrawer();
        }
      });
    }
  }

  return { init, syncWithBriefCart, updateBlueprintUI };
})();
