import {
  calculateFirstPrinciplesMetrics,
  evaluateDailyTimeBlocks,
  evaluateOrgAndErpState,
  validateMeetingProposal,
  calculateWalkOutSavings,
  evaluateDecisionVelocity,
  evaluateAxiomOsHealth
} from './core/engine.js';
import {
  validateStatePayload,
  generateOdooSeedXml
} from './core/io.js';
import { SEED_PRESETS } from './data/seed.js';
import { renderFirstPrinciplesView } from './ui/renderFirstPrinciples.js';
import { renderTimeEngineView } from './ui/renderTimeEngine.js';
import { renderErpPodsView } from './ui/renderErpPods.js';
import { renderDecisionEngineView } from './ui/renderDecisionEngine.js';

const STORAGE_KEY = 'axiomos_state_v1';

let state = loadState();
let activeTab = 'hulu-fp';
let activeFpIndex = 0;
let editingPodId = null;
let meetingTimerInterval = null;
let meetingElapsedSeconds = 0;
let meetingAccruedCost = 0;
let walkOutLog = [];

function normalizePreset(presetKey) {
  const base = SEED_PRESETS[presetKey] || SEED_PRESETS.elon_musk;
  const checked = validateStatePayload(structuredClone(base));
  return checked.valid ? checked.state : structuredClone(base);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const checked = validateStatePayload(parsed);
      if (checked.valid) {
        return checked.state;
      }
    }
  } catch (_) {
    // ignore storage errors and fall back to default preset
  }
  return normalizePreset('elon_musk');
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // ignore storage quota errors
  }
}

function clearMeetingTimer() {
  if (meetingTimerInterval) {
    clearInterval(meetingTimerInterval);
    meetingTimerInterval = null;
  }
}

function showToast(message, type = 'ok') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function syncPresetSelector() {
  const presetSelector = document.getElementById('preset-selector');
  if (!presetSelector) return;

  const existingCustomOpt = presetSelector.querySelector('option[value="__custom__"]');
  if (SEED_PRESETS[state.id]) {
    if (existingCustomOpt) existingCustomOpt.remove();
    presetSelector.value = state.id;
  } else {
    if (!existingCustomOpt) {
      const opt = document.createElement('option');
      opt.value = '__custom__';
      opt.textContent = state.label || 'Workspace Kustom (Impor JSON)';
      presetSelector.appendChild(opt);
    } else {
      existingCustomOpt.textContent = state.label || 'Workspace Kustom (Impor JSON)';
    }
    presetSelector.value = '__custom__';
  }
}

function parseClockToMinutes(clockValue) {
  const match = /^(\d{1,2}):(\d{2})$/.exec((clockValue || '').trim());
  if (!match) return null;
  const hrs = Number(match[1]);
  const mins = Number(match[2]);
  if (Number.isNaN(hrs) || Number.isNaN(mins) || hrs < 0 || hrs > 23 || mins < 0 || mins > 59) {
    return null;
  }
  return hrs * 60 + mins;
}

function updateHealthAndPipelineMetrics(fpMetrics, timeMetrics, erpMetrics, decisionMetrics) {
  const health = evaluateAxiomOsHealth(state);
  const healthBadge = document.getElementById('health-score-badge');
  if (healthBadge) {
    healthBadge.textContent = `Health: ${health.overallScore}/100 (${health.grade})`;
    healthBadge.className = `health-badge ${
      health.overallScore >= 75 ? '' : health.overallScore >= 60 ? 'health-warn' : 'health-danger'
    }`.trim();
    healthBadge.title = `FP: ${health.pillars.firstPrinciples} | Time: ${health.pillars.timeEngine} | ERP: ${health.pillars.erpOrg} | Decision: ${health.pillars.decisionVelocity}`;
  }

  document.getElementById('metric-fp').textContent =
    `Idiocy Index: ${fpMetrics.idiocyIndex}x (${fpMetrics.rawCostPercentage}% bahan dasar)`;
  document.getElementById('metric-time').textContent =
    `Fokus: ${timeMetrics.focusEfficiencyScore}/100 | ${timeMetrics.fiveMinuteSlotCount} blok 5-mnt`;
  document.getElementById('metric-erp').textContent =
    `Otonomi: ${erpMetrics.autonomyRatioPercent}% | Layer: ${erpMetrics.maxHierarchyDepth}`;
  document.getElementById('metric-decision').textContent =
    `Grade: ${decisionMetrics.velocityGrade.split(' ')[0]} | Rata-rata ${decisionMetrics.averageHoursToDecide} jam`;
}

function bindFirstPrinciplesHandlers(fpCanvas) {
  document.querySelectorAll('.canvas-tab[data-fp-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFpIndex = Number(btn.getAttribute('data-fp-index')) || 0;
      renderApp();
    });
  });

  document.getElementById('btn-new-fp-canvas')?.addEventListener('click', () => {
    const num = state.firstPrinciples.length + 1;
    state.firstPrinciples.push({
      id: `fp-custom-${Date.now()}`,
      title: `Analisis First Principles #${num}`,
      analogyAssumption: 'Asumsi pasar menyatakan komponen ini mahal dan hanya bisa dibeli jadi.',
      marketPrice: 100000,
      targetBuildCost: 30000,
      currency: state.firstPrinciples[0]?.currency || 'USD',
      components: [{ name: 'Bahan Baku Utama', cost: 15000 }],
      fromScratchSolution: 'Rakit komponen dasar secara mandiri dengan otomasi proses inti.'
    });
    activeFpIndex = state.firstPrinciples.length - 1;
    saveState();
    renderApp();
    showToast('Canvas First Principles baru ditambahkan.');
  });

  document.getElementById('btn-delete-fp-canvas')?.addEventListener('click', () => {
    if (state.firstPrinciples.length <= 1) {
      showToast('Minimal 1 canvas First Principles harus tersisa.', 'warn');
      return;
    }
    state.firstPrinciples.splice(activeFpIndex, 1);
    activeFpIndex = Math.max(0, activeFpIndex - 1);
    saveState();
    renderApp();
    showToast('Canvas First Principles dihapus.', 'warn');
  });

  const saveCanvasDetails = (toastMsg) => {
    const title = document.getElementById('input-fp-title')?.value.trim();
    const marketPrice = Number(document.getElementById('input-fp-market-price')?.value);
    const targetBuildCost = Number(document.getElementById('input-fp-target-cost')?.value);
    const currency = document.getElementById('input-fp-currency')?.value.trim();
    const analogyAssumption = document.getElementById('input-fp-assumption')?.value.trim();
    const fromScratchSolution = document.getElementById('input-fp-solution')?.value.trim();

    if (!title) {
      showToast('Judul masalah/produk tidak boleh kosong.', 'danger');
      return;
    }
    fpCanvas.title = title;
    fpCanvas.marketPrice = Number.isFinite(marketPrice) && marketPrice >= 0 ? marketPrice : fpCanvas.marketPrice;
    fpCanvas.targetBuildCost =
      Number.isFinite(targetBuildCost) && targetBuildCost >= 0 ? targetBuildCost : fpCanvas.targetBuildCost;
    fpCanvas.currency = currency || 'USD';
    fpCanvas.analogyAssumption = analogyAssumption ?? fpCanvas.analogyAssumption;
    fpCanvas.fromScratchSolution = fromScratchSolution ?? fpCanvas.fromScratchSolution;

    saveState();
    renderApp();
    showToast(toastMsg);
  };

  document.getElementById('btn-save-fp-details')?.addEventListener('click', () => {
    saveCanvasDetails('Detail asumsi & harga canvas diperbarui.');
  });

  document.getElementById('btn-save-fp-solution')?.addEventListener('click', () => {
    saveCanvasDetails('Solusi rekayasa First Principles disimpan.');
  });

  document.getElementById('btn-add-fp-comp')?.addEventListener('click', () => {
    const name = document.getElementById('input-fp-comp-name')?.value.trim();
    const cost = Number(document.getElementById('input-fp-comp-cost')?.value);
    if (!name) {
      showToast('Nama komponen bahan baku wajib diisi.', 'danger');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      showToast('Biaya komponen harus berupa angka >= 0.', 'danger');
      return;
    }
    fpCanvas.components.push({ name, cost });
    saveState();
    renderApp();
    showToast(`Komponen "${name}" ditambahkan.`);
  });

  document.querySelectorAll('.btn-del-fp-comp').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-comp-index'));
      if (Number.isInteger(idx) && idx >= 0 && idx < fpCanvas.components.length) {
        fpCanvas.components.splice(idx, 1);
        saveState();
        renderApp();
        showToast('Komponen dihapus dari BoM.', 'warn');
      }
    });
  });

  document.getElementById('btn-spawn-pod')?.addEventListener('click', () => {
    const newPodName = `Pod Inovasi: ${fpCanvas.title.slice(0, 28)}`;
    const budgetAllocated = Number(fpCanvas.targetBuildCost) || 100000;
    state.erpPods.push({
      id: `pod-${Date.now()}`,
      name: newPodName,
      mission: fpCanvas.fromScratchSolution || fpCanvas.title,
      driName: 'Lead Engineer (DRI Baru)',
      teamSize: 4,
      hierarchyLayers: 1,
      budgetAllocated,
      budgetSpent: Math.round(budgetAllocated * 0.15),
      outputUnits: 50,
      hoursLogged: 20,
      erpModuleStatus: 'Odoo/ERP Synced: BoM First-Principles Terhubung',
      sourceCanvasId: fpCanvas.id
    });
    saveState();
    switchTab('tengah-erp');
    showToast(`DRI Pod "${newPodName}" dibuat dari First Principles Lab.`);
  });
}

function bindTimeEngineHandlers(timeMetrics) {
  document.getElementById('btn-save-schedule')?.addEventListener('click', () => {
    const dayLabel = document.getElementById('input-sched-label')?.value.trim();
    const designatedContext = document.getElementById('input-sched-context')?.value.trim();
    const sleepHours = Number(document.getElementById('input-sched-sleep')?.value);

    if (!designatedContext) {
      showToast('Konteks tunggal harian wajib diisi.', 'danger');
      return;
    }
    if (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 24) {
      showToast('Jam tidur harus berada di rentang 0 - 24 jam.', 'danger');
      return;
    }

    state.dailySchedule.dayLabel = dayLabel || state.dailySchedule.dayLabel;
    state.dailySchedule.designatedContext = designatedContext;
    state.dailySchedule.sleepHours = sleepHours;
    saveState();
    renderApp();
    showToast('Guardrail harian & konteks tunggal diperbarui.');
  });

  const durSelect = document.getElementById('input-tb-duration');
  const customDurRow = document.getElementById('row-tb-custom-duration');
  if (durSelect && customDurRow) {
    durSelect.addEventListener('change', () => {
      customDurRow.style.display = durSelect.value === 'custom' ? 'flex' : 'none';
    });
  }

  document.getElementById('btn-add-timeblock')?.addEventListener('click', () => {
    const title = document.getElementById('input-tb-title')?.value.trim() || 'Eksekusi Fokus Mikro';
    const startClock = document.getElementById('input-tb-start')?.value;
    const rawDurationVal = durSelect?.value;
    const durationMinutes =
      rawDurationVal === 'custom'
        ? Number(document.getElementById('input-tb-custom-duration')?.value)
        : Number(rawDurationVal);
    const category = document.getElementById('input-tb-category')?.value || 'DEEP_TECH';
    const context = document.getElementById('input-tb-context')?.value.trim() || timeMetrics.designatedContext;

    const parsedStart = parseClockToMinutes(startClock);
    const startMinute = parsedStart !== null ? parsedStart : 420;

    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      showToast('Durasi blok waktu harus lebih dari 0 menit.', 'danger');
      return;
    }

    state.dailySchedule.blocks.push({
      id: `tb-${Date.now()}`,
      startMinute,
      durationMinutes: Math.round(durationMinutes),
      title,
      context,
      category
    });
    saveState();
    renderApp();
    showToast(`Blok "${title}" (${Math.round(durationMinutes)} mnt) dijadwalkan.`);
  });

  document.querySelectorAll('.btn-del-tb').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tbId = btn.getAttribute('data-tb-id');
      const idx = state.dailySchedule.blocks.findIndex((b) => b.id === tbId);
      if (idx !== -1) {
        state.dailySchedule.blocks.splice(idx, 1);
        saveState();
        renderApp();
        showToast('Blok waktu dihapus.', 'warn');
      }
    });
  });
}

function bindErpPodsHandlers() {
  document.querySelectorAll('.btn-edit-pod').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingPodId = btn.getAttribute('data-pod-id');
      renderApp();
      document.getElementById('input-pod-name')?.focus();
    });
  });

  document.querySelectorAll('.btn-del-pod').forEach((btn) => {
    btn.addEventListener('click', () => {
      const podId = btn.getAttribute('data-pod-id');
      const idx = state.erpPods.findIndex((p) => p.id === podId);
      if (idx !== -1) {
        const removed = state.erpPods.splice(idx, 1)[0];
        if (editingPodId === podId) editingPodId = null;
        saveState();
        renderApp();
        showToast(`Pod "${removed.name}" dihapus.`, 'warn');
      }
    });
  });

  document.getElementById('btn-cancel-edit-pod')?.addEventListener('click', () => {
    editingPodId = null;
    renderApp();
  });

  document.getElementById('btn-save-pod')?.addEventListener('click', () => {
    const name = document.getElementById('input-pod-name')?.value.trim();
    const driName = document.getElementById('input-pod-dri')?.value.trim();
    const erpModuleStatus =
      document.getElementById('input-pod-erp-status')?.value.trim() || 'Odoo ERP: Aktif';
    const teamSize = Math.max(1, Math.floor(Number(document.getElementById('input-pod-size')?.value) || 1));
    const hierarchyLayers = Math.max(1, Math.floor(Number(document.getElementById('input-pod-layers')?.value) || 1));
    const budgetAllocated = Math.max(0, Number(document.getElementById('input-pod-allocated')?.value) || 0);
    const budgetSpent = Math.max(0, Number(document.getElementById('input-pod-spent')?.value) || 0);
    const outputUnits = Math.max(0, Number(document.getElementById('input-pod-output')?.value) || 0);
    const hoursLogged = Math.max(1, Number(document.getElementById('input-pod-hours')?.value) || 1);

    if (!name) {
      showToast('Nama Pod wajib diisi.', 'danger');
      return;
    }

    if (editingPodId) {
      const target = state.erpPods.find((p) => p.id === editingPodId);
      if (target) {
        target.name = name;
        target.driName = driName;
        target.erpModuleStatus = erpModuleStatus;
        target.teamSize = teamSize;
        target.hierarchyLayers = hierarchyLayers;
        target.budgetAllocated = budgetAllocated;
        target.budgetSpent = budgetSpent;
        target.outputUnits = outputUnits;
        target.hoursLogged = hoursLogged;
        showToast(`Pod "${name}" berhasil diperbarui.`);
      }
      editingPodId = null;
    } else {
      state.erpPods.push({
        id: `pod-${Date.now()}`,
        name,
        mission: name,
        driName,
        teamSize,
        hierarchyLayers,
        budgetAllocated,
        budgetSpent,
        outputUnits,
        hoursLogged,
        erpModuleStatus,
        sourceCanvasId: null
      });
      showToast(`Pod baru "${name}" ditambahkan ke Micro-ERP.`);
    }

    saveState();
    renderApp();
  });
}

function bindDecisionEngineHandlers() {
  const activeMeeting = state.meetingsAndDecisions.activeMeeting;

  document.getElementById('btn-save-meeting')?.addEventListener('click', () => {
    const title = document.getElementById('input-mtg-title')?.value.trim();
    const expectedDecision = document.getElementById('input-mtg-decision')?.value.trim();
    const durationMinutes = Math.max(1, Math.floor(Number(document.getElementById('input-mtg-duration')?.value) || 15));

    if (!title) {
      showToast('Judul rapat wajib diisi.', 'danger');
      return;
    }

    activeMeeting.title = title;
    activeMeeting.expectedDecision = expectedDecision || '';
    activeMeeting.durationMinutes = durationMinutes;
    saveState();
    renderApp();
    showToast('Parameter rapat diperbarui & divalidasi ulang.');
  });

  document.getElementById('btn-toggle-timer')?.addEventListener('click', () => {
    if (meetingTimerInterval) {
      clearMeetingTimer();
    } else {
      meetingTimerInterval = setInterval(() => {
        meetingElapsedSeconds += 1;
        const currentValidation = validateMeetingProposal(state.meetingsAndDecisions.activeMeeting);
        meetingAccruedCost = Number((meetingAccruedCost + currentValidation.activeBurnRatePerSecond).toFixed(4));
        const burnEl = document.getElementById('live-burn-display');
        const elapsedEl = document.getElementById('live-elapsed-display');
        if (burnEl) {
          burnEl.textContent = meetingAccruedCost.toFixed(2);
        }
        if (elapsedEl) {
          elapsedEl.textContent = `${meetingElapsedSeconds} dtk (${currentValidation.activeBurnRatePerMinute.toFixed(2)}/mnt · ${currentValidation.activeParticipantCount} aktif)`;
        }
      }, 1000);
    }
    renderApp();
  });

  document.getElementById('btn-reset-timer')?.addEventListener('click', () => {
    clearMeetingTimer();
    meetingElapsedSeconds = 0;
    meetingAccruedCost = 0;
    walkOutLog = [];
    renderApp();
    showToast('Timer & biaya rapat direset.');
  });

  document.getElementById('btn-finish-meeting-decision')?.addEventListener('click', () => {
    clearMeetingTimer();
    const activeNonSpectators = activeMeeting.participants.filter((p) => !p.walkedOut && !p.isSpectator);
    const fallbackParticipant = activeNonSpectators[0] || activeMeeting.participants[0];
    const driName = fallbackParticipant?.name || 'DRI Rapat';
    const hoursToDecide = Math.max(0.25, Number((Math.max(meetingElapsedSeconds, 900) / 3600).toFixed(2)));
    const newDecision = {
      id: `dec-${Date.now()}`,
      title: activeMeeting.title,
      driName,
      dataBasis: `Putusan rapat (${activeMeeting.participants.filter((p) => !p.walkedOut).length} aktif, biaya ${meetingAccruedCost.toFixed(2)})`,
      hoursToDecide,
      status: 'DECIDED_FAST',
      outcome: activeMeeting.expectedDecision || 'Dieksekusi langsung oleh DRI.'
    };
    state.meetingsAndDecisions.decisions.unshift(newDecision);
    meetingElapsedSeconds = 0;
    meetingAccruedCost = 0;
    saveState();
    renderApp();
    showToast(`Keputusan dari "${newDecision.title}" dicatat ke Decision Log.`);
  });

  document.querySelectorAll('.btn-walkout').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-index'));
      const participant = activeMeeting.participants[idx];
      if (!participant || participant.walkedOut) return;
      const walkOutMin = Math.floor(meetingElapsedSeconds / 60);
      const savings = calculateWalkOutSavings(activeMeeting, walkOutMin, participant.hourlyRateCost);
      participant.walkedOut = true;
      participant.walkOutMinute = walkOutMin;
      walkOutLog.push(
        `${participant.name} Walk-Out: hemat ${savings.minutesSaved} mnt (${savings.costSaved.toLocaleString()})`
      );
      saveState();
      renderApp();
      showToast(`${participant.name} Walk-Out (${savings.message})`);
    });
  });

  document.querySelectorAll('.btn-rejoin-participant').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-index'));
      const participant = activeMeeting.participants[idx];
      if (!participant) return;
      participant.walkedOut = false;
      participant.walkOutMinute = null;
      saveState();
      renderApp();
    });
  });

  document.querySelectorAll('.btn-del-participant').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-index'));
      if (Number.isInteger(idx) && idx >= 0 && idx < activeMeeting.participants.length) {
        const removed = activeMeeting.participants.splice(idx, 1)[0];
        saveState();
        renderApp();
        showToast(`Peserta "${removed.name}" dihapus dari rapat.`, 'warn');
      }
    });
  });

  document.getElementById('btn-add-participant')?.addEventListener('click', () => {
    const name = document.getElementById('input-part-name')?.value.trim();
    const contributionRole = document.getElementById('input-part-role')?.value.trim() || '';
    const hourlyRateCost = Math.max(0, Number(document.getElementById('input-part-rate')?.value) || 0);
    const isSpectator = Boolean(document.getElementById('input-part-spectator')?.checked);

    if (!name) {
      showToast('Nama peserta wajib diisi.', 'danger');
      return;
    }

    activeMeeting.participants.push({
      name,
      contributionRole,
      hourlyRateCost,
      isSpectator,
      walkedOut: false,
      walkOutMinute: null
    });
    saveState();
    renderApp();
    showToast(`Peserta "${name}" ditambahkan.`);
  });

  document.getElementById('btn-add-decision')?.addEventListener('click', () => {
    const title = document.getElementById('input-dec-title')?.value.trim();
    const driName = document.getElementById('input-dec-dri')?.value.trim() || 'DRI';
    const hoursToDecide = Math.max(0.1, Number(document.getElementById('input-dec-hours')?.value) || 2);
    const dataBasis = document.getElementById('input-dec-data')?.value.trim();
    const outcome = document.getElementById('input-dec-outcome')?.value.trim();

    if (!title) {
      showToast('Judul keputusan wajib diisi.', 'danger');
      return;
    }

    state.meetingsAndDecisions.decisions.unshift({
      id: `dec-${Date.now()}`,
      title,
      driName,
      dataBasis: dataBasis || 'Data telemetri & eksperimen langsung',
      hoursToDecide,
      status: 'DECIDED_FAST',
      outcome: outcome || 'Langsung dieksekusi & diiterasi oleh DRI Pod.'
    });
    saveState();
    renderApp();
    showToast(`Keputusan "${title}" dicatat.`);
  });

  document.querySelectorAll('.btn-toggle-dec-status').forEach((btn) => {
    btn.addEventListener('click', () => {
      const decId = btn.getAttribute('data-dec-id');
      const dec = state.meetingsAndDecisions.decisions.find((d) => d.id === decId);
      if (!dec) return;
      dec.status = dec.status === 'VALIDATED' ? 'DECIDED_FAST' : 'VALIDATED';
      saveState();
      renderApp();
    });
  });

  document.querySelectorAll('.btn-del-dec').forEach((btn) => {
    btn.addEventListener('click', () => {
      const decId = btn.getAttribute('data-dec-id');
      const idx = state.meetingsAndDecisions.decisions.findIndex((d) => d.id === decId);
      if (idx !== -1) {
        state.meetingsAndDecisions.decisions.splice(idx, 1);
        saveState();
        renderApp();
        showToast('Catatan keputusan dihapus.', 'warn');
      }
    });
  });
}

export function renderApp() {
  if (activeFpIndex >= state.firstPrinciples.length) {
    activeFpIndex = Math.max(0, state.firstPrinciples.length - 1);
  }

  const fpCanvas = state.firstPrinciples[activeFpIndex];
  const fpMetrics = calculateFirstPrinciplesMetrics(fpCanvas);
  const timeMetrics = evaluateDailyTimeBlocks(state.dailySchedule);
  const erpMetrics = evaluateOrgAndErpState(state.erpPods);
  const meetingValidation = validateMeetingProposal(state.meetingsAndDecisions.activeMeeting);
  const decisionMetrics = evaluateDecisionVelocity(state.meetingsAndDecisions.decisions);

  updateHealthAndPipelineMetrics(fpMetrics, timeMetrics, erpMetrics, decisionMetrics);

  const fpContainer = document.getElementById('fp-content');
  if (fpContainer) {
    renderFirstPrinciplesView({ container: fpContainer, state, activeFpIndex, fpMetrics });
    bindFirstPrinciplesHandlers(fpCanvas);
  }

  const timeContainer = document.getElementById('time-content');
  if (timeContainer) {
    renderTimeEngineView({ container: timeContainer, state, timeMetrics });
    bindTimeEngineHandlers(timeMetrics);
  }

  const erpContainer = document.getElementById('erp-content');
  if (erpContainer) {
    renderErpPodsView({ container: erpContainer, state, erpMetrics, editingPodId });
    bindErpPodsHandlers();
  }

  const decisionContainer = document.getElementById('decision-content');
  if (decisionContainer) {
    renderDecisionEngineView({
      container: decisionContainer,
      state,
      meetingValidation,
      decisionMetrics,
      meetingTimerInterval,
      meetingElapsedSeconds,
      meetingAccruedCost,
      walkOutLog
    });
    bindDecisionEngineHandlers();
  }
}

function switchTab(tabId) {
  activeTab = tabId;
  document.querySelectorAll('.pipeline-step').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-tab') === tabId);
  });
  document.querySelectorAll('.module-panel').forEach((el) => {
    el.classList.toggle('active', el.id === `panel-${tabId}`);
  });
  renderApp();
}

export function initApp() {
  document.querySelectorAll('.pipeline-step').forEach((el) => {
    const activate = () => switchTab(el.getAttribute('data-tab'));
    el.addEventListener('click', activate);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });

  const presetSelector = document.getElementById('preset-selector');
  if (presetSelector) {
    syncPresetSelector();
    presetSelector.addEventListener('change', (e) => {
      const key = e.target.value;
      if (SEED_PRESETS[key]) {
        clearMeetingTimer();
        state = normalizePreset(key);
        activeFpIndex = 0;
        editingPodId = null;
        walkOutLog = [];
        meetingElapsedSeconds = 0;
        meetingAccruedCost = 0;
        saveState();
        syncPresetSelector();
        renderApp();
        showToast(`Preset "${SEED_PRESETS[key].label}" dimuat.`);
      }
    });
  }

  document.getElementById('btn-reset-preset')?.addEventListener('click', () => {
    clearMeetingTimer();
    const targetKey = SEED_PRESETS[state.id] ? state.id : 'elon_musk';
    state = normalizePreset(targetKey);
    activeFpIndex = 0;
    editingPodId = null;
    walkOutLog = [];
    meetingElapsedSeconds = 0;
    meetingAccruedCost = 0;
    saveState();
    syncPresetSelector();
    renderApp();
    showToast('Workspace dikembalikan ke data preset awal.', 'warn');
  });

  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      `axiomos-workspace-${state.id || 'backup'}-${stamp}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    showToast('Backup JSON workspace diunduh.');
  });

  const importInput = document.getElementById('input-import-json');
  document.getElementById('btn-import-json')?.addEventListener('click', () => {
    importInput?.click();
  });

  importInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const checked = validateStatePayload(parsed);
      if (!checked.valid) {
        showToast(`Gagal impor JSON: ${checked.error}`, 'danger');
        return;
      }
      clearMeetingTimer();
      state = checked.state;
      activeFpIndex = 0;
      editingPodId = null;
      walkOutLog = [];
      meetingElapsedSeconds = 0;
      meetingAccruedCost = 0;
      saveState();
      syncPresetSelector();
      renderApp();
      showToast(`Workspace "${state.label}" berhasil diimpor.`);
    } catch (_) {
      showToast('File JSON tidak valid atau rusak.', 'danger');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('btn-export-odoo')?.addEventListener('click', () => {
    const xml = generateOdooSeedXml(state);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`axiomos-odoo20-data-${stamp}.xml`, xml, 'application/xml');
    showToast('Data XML Odoo 20 (axiomos_erp) berhasil diekspor.');
  });

  renderApp();
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
}
