import { validateMeetingProposal } from './engine.js';

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

const XML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
};

const VALID_BLOCK_CATEGORIES = new Set(['DEEP_TECH', 'CRITICAL_DECISION', 'OPS_SYNC', 'RECOVERY']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Escapes untrusted strings before interpolation into HTML templates.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Escapes strings for safe embedding inside XML text nodes or attributes.
 */
export function escapeXml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => XML_ESCAPE_MAP[ch]);
}

/**
 * Normalizes an arbitrary string into a valid Odoo external XML ID token ([a-z0-9_]+).
 */
export function sanitizeXmlId(raw, fallback = 'record') {
  const safeFallback = String(fallback || 'record')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'record';

  let token = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!token) token = safeFallback;
  if (/^[0-9]/.test(token)) token = `id_${token}`;
  return token;
}

/**
 * Validates and normalizes an AxiomOS state payload (JSON import or legacy localStorage).
 * Ensures backward compatibility with v1.0 payloads.
 */
export function validateStatePayload(payload) {
  if (!isPlainObject(payload)) {
    return { valid: false, error: 'Payload state harus berupa objek JSON yang valid.' };
  }

  if (!Array.isArray(payload.firstPrinciples) || payload.firstPrinciples.length === 0) {
    return { valid: false, error: 'State wajib memiliki minimal 1 canvas pada firstPrinciples.' };
  }

  if (!isPlainObject(payload.dailySchedule) || !Array.isArray(payload.dailySchedule.blocks)) {
    return { valid: false, error: 'State wajib memiliki dailySchedule dengan daftar blocks.' };
  }

  if (!Array.isArray(payload.erpPods)) {
    return { valid: false, error: 'State wajib memiliki daftar erpPods.' };
  }

  if (
    !isPlainObject(payload.meetingsAndDecisions) ||
    !isPlainObject(payload.meetingsAndDecisions.activeMeeting) ||
    !Array.isArray(payload.meetingsAndDecisions.decisions)
  ) {
    return {
      valid: false,
      error: 'State wajib memiliki meetingsAndDecisions (activeMeeting dan decisions).'
    };
  }

  const normalizedFp = payload.firstPrinciples.map((fp, idx) => {
    const safeFp = isPlainObject(fp) ? fp : {};
    const components = Array.isArray(safeFp.components)
      ? safeFp.components.map((c, cIdx) => ({
          name: String(c?.name ?? `Komponen ${cIdx + 1}`),
          cost: Math.max(0, Number(c?.cost) || 0)
        }))
      : [];

    return {
      id: String(safeFp.id || `fp-${idx + 1}`),
      title: String(safeFp.title || `Analisis First Principles #${idx + 1}`),
      analogyAssumption: String(safeFp.analogyAssumption || ''),
      marketPrice: Math.max(0, Number(safeFp.marketPrice) || 0),
      targetBuildCost: Math.max(0, Number(safeFp.targetBuildCost) || 0),
      currency: String(safeFp.currency || 'USD'),
      components,
      fromScratchSolution: String(safeFp.fromScratchSolution || '')
    };
  });

  const designatedContext = String(payload.dailySchedule.designatedContext || 'General').trim() || 'General';
  const normalizedBlocks = payload.dailySchedule.blocks.map((b, idx) => {
    const safeB = isPlainObject(b) ? b : {};
    const rawCat = String(safeB.category || 'DEEP_TECH');
    return {
      id: String(safeB.id || `tb-${idx + 1}`),
      startMinute: Math.max(0, Math.min(1435, Math.floor(Number(safeB.startMinute) || 0))),
      durationMinutes: Math.max(5, Math.floor(Number(safeB.durationMinutes) || 15)),
      title: String(safeB.title || 'Blok Fokus Mikro'),
      context: String(safeB.context || designatedContext),
      category: VALID_BLOCK_CATEGORIES.has(rawCat) ? rawCat : 'DEEP_TECH'
    };
  });

  const normalizedSchedule = {
    dayLabel: String(payload.dailySchedule.dayLabel || 'Jadwal Eksekusi Harian'),
    designatedContext,
    sleepHours: Math.max(0, Math.min(24, Number(payload.dailySchedule.sleepHours ?? 6.5) || 0)),
    blocks: normalizedBlocks
  };

  const normalizedPods = payload.erpPods.map((pod, idx) => {
    const safePod = isPlainObject(pod) ? pod : {};
    return {
      id: String(safePod.id || `pod-${idx + 1}`),
      name: String(safePod.name || `DRI Pod #${idx + 1}`),
      mission: String(safePod.mission || ''),
      driName: String(safePod.driName || ''),
      teamSize: Math.max(1, Math.floor(Number(safePod.teamSize) || 1)),
      hierarchyLayers: Math.max(1, Math.floor(Number(safePod.hierarchyLayers) || 1)),
      budgetAllocated: Math.max(0, Number(safePod.budgetAllocated) || 0),
      budgetSpent: Math.max(0, Number(safePod.budgetSpent) || 0),
      outputUnits: Math.max(0, Number(safePod.outputUnits) || 0),
      hoursLogged: Math.max(1, Number(safePod.hoursLogged) || 1),
      erpModuleStatus: String(safePod.erpModuleStatus || 'Odoo ERP: Sinkronisasi Aktif'),
      sourceCanvasId: safePod.sourceCanvasId ? String(safePod.sourceCanvasId) : null
    };
  });

  const activeMtg = payload.meetingsAndDecisions.activeMeeting;
  const participants = Array.isArray(activeMtg.participants)
    ? activeMtg.participants.map((p, idx) => {
        const safeP = isPlainObject(p) ? p : {};
        return {
          name: String(safeP.name || `Peserta ${idx + 1}`),
          contributionRole: String(safeP.contributionRole || ''),
          hourlyRateCost: Math.max(0, Number(safeP.hourlyRateCost) || 0),
          isSpectator: Boolean(safeP.isSpectator),
          walkedOut: Boolean(safeP.walkedOut),
          walkOutMinute:
            safeP.walkOutMinute === null || safeP.walkOutMinute === undefined
              ? null
              : Math.max(0, Math.floor(Number(safeP.walkOutMinute) || 0))
        };
      })
    : [];

  const normalizedMeeting = {
    title: String(activeMtg.title || 'Rapat Keputusan Cepat'),
    expectedDecision: String(activeMtg.expectedDecision || ''),
    durationMinutes: Math.max(1, Math.floor(Number(activeMtg.durationMinutes) || 15)),
    participants
  };

  const normalizedDecisions = payload.meetingsAndDecisions.decisions.map((d, idx) => {
    const safeD = isPlainObject(d) ? d : {};
    return {
      id: String(safeD.id || `dec-${idx + 1}`),
      title: String(safeD.title || `Keputusan #${idx + 1}`),
      driName: String(safeD.driName || 'DRI'),
      dataBasis: String(safeD.dataBasis || 'Data telemetri & eksperimen langsung'),
      hoursToDecide: Math.max(0.1, Number(safeD.hoursToDecide) || 1),
      status: safeD.status === 'VALIDATED' ? 'VALIDATED' : 'DECIDED_FAST',
      outcome: String(safeD.outcome || 'Langsung dieksekusi oleh DRI Pod.')
    };
  });

  return {
    valid: true,
    state: {
      id: String(payload.id || 'custom_workspace'),
      label: String(payload.label || 'Workspace Kustom AxiomOS'),
      firstPrinciples: normalizedFp,
      dailySchedule: normalizedSchedule,
      erpPods: normalizedPods,
      meetingsAndDecisions: {
        activeMeeting: normalizedMeeting,
        decisions: normalizedDecisions
      }
    }
  };
}

/**
 * Generates an Odoo 20 data XML document representing the full AxiomOS Web state
 * so users can import Web OS workspaces directly into the axiomos_erp Odoo addon.
 */
export function generateOdooSeedXml(state) {
  const checked = validateStatePayload(state);
  const safeState = checked.valid
    ? checked.state
    : {
        firstPrinciples: [],
        dailySchedule: { dayLabel: 'Jadwal Eksekusi', designatedContext: 'General', sleepHours: 6.5, blocks: [] },
        erpPods: [],
        meetingsAndDecisions: {
          activeMeeting: { title: 'Rapat', expectedDecision: '', durationMinutes: 15, participants: [] },
          decisions: []
        }
      };

  const usedIds = new Set();
  const nextXmlId = (prefix, raw) => {
    const base = sanitizeXmlId(`${prefix}_${raw}`, prefix);
    let candidate = base;
    let counter = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}_${counter}`;
      counter += 1;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const lines = ['<?xml version="1.0" encoding="utf-8"?>', '<odoo noupdate="1">'];
  const canvasXmlIdBySourceId = new Map();

  // Module 1: First Principles Canvases & BoM Lines
  safeState.firstPrinciples.forEach((fp, fpIdx) => {
    const canvasXmlId = nextXmlId('axiomos_fp', fp.id || String(fpIdx + 1));
    canvasXmlIdBySourceId.set(fp.id, canvasXmlId);
    const fundamentalSummary =
      fp.components.length > 0
        ? `Komponen dasar (${fp.currency}): ${fp.components.map((c) => `${c.name} (${c.cost})`).join(', ')}`
        : fp.analogyAssumption;

    lines.push(`  <record id="${escapeXml(canvasXmlId)}" model="axiomos.first.principles">`);
    lines.push(`    <field name="name">${escapeXml(fp.title)}</field>`);
    lines.push(`    <field name="industry_assumption">${escapeXml(fp.analogyAssumption)}</field>`);
    lines.push(`    <field name="fundamental_truth">${escapeXml(fundamentalSummary)}</field>`);
    lines.push(`    <field name="new_solution">${escapeXml(fp.fromScratchSolution)}</field>`);
    lines.push(`    <field name="market_price">${fp.marketPrice}</field>`);
    lines.push(`    <field name="target_build_cost">${fp.targetBuildCost}</field>`);
    lines.push('  </record>');

    fp.components.forEach((comp, lineIdx) => {
      const lineXmlId = nextXmlId('axiomos_fp_line', `${fpIdx + 1}_${lineIdx + 1}`);
      lines.push(`  <record id="${escapeXml(lineXmlId)}" model="axiomos.first.principles.line">`);
      lines.push(`    <field name="canvas_id" ref="${escapeXml(canvasXmlId)}"/>`);
      lines.push(`    <field name="name">${escapeXml(comp.name)}</field>`);
      lines.push(`    <field name="cost">${comp.cost}</field>`);
      lines.push('  </record>');
    });
  });

  // Module 2: Time Schedule & 5-Min Blocks
  const scheduleXmlId = nextXmlId('axiomos_schedule', safeState.dailySchedule.designatedContext);
  lines.push(`  <record id="${escapeXml(scheduleXmlId)}" model="axiomos.time.schedule">`);
  lines.push(`    <field name="name">${escapeXml(safeState.dailySchedule.dayLabel)}</field>`);
  lines.push(`    <field name="designated_context">${escapeXml(safeState.dailySchedule.designatedContext)}</field>`);
  lines.push(`    <field name="sleep_hours">${safeState.dailySchedule.sleepHours}</field>`);
  lines.push('  </record>');

  safeState.dailySchedule.blocks.forEach((block, idx) => {
    const blockXmlId = nextXmlId('axiomos_tb', block.id || String(idx + 1));
    lines.push(`  <record id="${escapeXml(blockXmlId)}" model="axiomos.time.block">`);
    lines.push(`    <field name="schedule_id" ref="${escapeXml(scheduleXmlId)}"/>`);
    lines.push(`    <field name="name">${escapeXml(block.title)}</field>`);
    lines.push(`    <field name="start_minute">${block.startMinute}</field>`);
    lines.push(`    <field name="duration_minutes">${block.durationMinutes}</field>`);
    lines.push(`    <field name="context">${escapeXml(block.context)}</field>`);
    lines.push(`    <field name="category">${escapeXml(block.category)}</field>`);
    lines.push('  </record>');
  });

  // Module 3: Flat-Org DRI Pods
  safeState.erpPods.forEach((pod, idx) => {
    const podXmlId = nextXmlId('axiomos_pod', pod.id || String(idx + 1));
    const missionText = [pod.mission, pod.erpModuleStatus].filter(Boolean).join(' — ');
    lines.push(`  <record id="${escapeXml(podXmlId)}" model="axiomos.erp.pod">`);
    lines.push(`    <field name="name">${escapeXml(pod.name)}</field>`);
    lines.push(`    <field name="mission">${escapeXml(missionText)}</field>`);
    lines.push(`    <field name="dri_name">${escapeXml(pod.driName || 'DRI')}</field>`);
    lines.push(`    <field name="team_size">${pod.teamSize}</field>`);
    lines.push(`    <field name="hierarchy_layers">${pod.hierarchyLayers}</field>`);
    lines.push(`    <field name="budget_allocated">${pod.budgetAllocated}</field>`);
    lines.push(`    <field name="budget_spent">${pod.budgetSpent}</field>`);
    lines.push(`    <field name="output_units">${pod.outputUnits}</field>`);
    lines.push(`    <field name="hours_logged">${pod.hoursLogged}</field>`);
    if (pod.sourceCanvasId && canvasXmlIdBySourceId.has(pod.sourceCanvasId)) {
      lines.push(`    <field name="source_canvas_id" ref="${escapeXml(canvasXmlIdBySourceId.get(pod.sourceCanvasId))}"/>`);
    }
    lines.push('  </record>');
  });

  // Module 4A: Active Meeting & Participants
  const mtg = safeState.meetingsAndDecisions.activeMeeting;
  const mtgValidation = validateMeetingProposal(mtg);
  const mtgXmlId = nextXmlId('axiomos_meeting', mtg.title || 'active');
  lines.push(`  <record id="${escapeXml(mtgXmlId)}" model="axiomos.meeting">`);
  lines.push(`    <field name="name">${escapeXml(mtg.title)}</field>`);
  lines.push(`    <field name="expected_decision">${escapeXml(mtg.expectedDecision)}</field>`);
  lines.push(`    <field name="duration_minutes">${mtg.durationMinutes}</field>`);
  lines.push(`    <field name="state">${mtgValidation.approved ? 'approved' : 'draft'}</field>`);
  lines.push('  </record>');

  mtg.participants.forEach((p, idx) => {
    const partXmlId = nextXmlId('axiomos_participant', `${p.name}_${idx + 1}`);
    lines.push(`  <record id="${escapeXml(partXmlId)}" model="axiomos.meeting.participant">`);
    lines.push(`    <field name="meeting_id" ref="${escapeXml(mtgXmlId)}"/>`);
    lines.push(`    <field name="name">${escapeXml(p.name)}</field>`);
    lines.push(`    <field name="contribution_role">${escapeXml(p.contributionRole || 'Kontributor')}</field>`);
    lines.push(`    <field name="hourly_rate_cost">${p.hourlyRateCost}</field>`);
    lines.push(`    <field name="is_spectator" eval="${p.isSpectator ? 'True' : 'False'}"/>`);
    lines.push(`    <field name="walked_out" eval="${p.walkedOut ? 'True' : 'False'}"/>`);
    lines.push(`    <field name="walk_out_minute">${p.walkOutMinute ?? 5}</field>`);
    lines.push('  </record>');
  });

  // Module 4B: High-Velocity Decisions
  safeState.meetingsAndDecisions.decisions.forEach((dec, idx) => {
    const decXmlId = nextXmlId('axiomos_decision', dec.id || String(idx + 1));
    const statusVal = dec.status === 'VALIDATED' ? 'validated' : 'decided_fast';
    lines.push(`  <record id="${escapeXml(decXmlId)}" model="axiomos.decision">`);
    lines.push(`    <field name="name">${escapeXml(dec.title)}</field>`);
    lines.push(`    <field name="dri_name">${escapeXml(dec.driName || 'DRI')}</field>`);
    lines.push(`    <field name="hours_to_decide">${dec.hoursToDecide}</field>`);
    lines.push(`    <field name="data_basis">${escapeXml(dec.dataBasis)}</field>`);
    lines.push(`    <field name="impact_summary">${escapeXml(dec.outcome)}</field>`);
    lines.push(`    <field name="status">${statusVal}</field>`);
    lines.push('  </record>');
  });

  lines.push('</odoo>');
  return lines.join('\n');
}
