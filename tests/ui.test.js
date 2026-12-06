import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFirstPrinciplesMetrics,
  evaluateDailyTimeBlocks,
  evaluateOrgAndErpState,
  validateMeetingProposal,
  evaluateDecisionVelocity
} from '../src/core/engine.js';
import { SEED_PRESETS } from '../src/data/seed.js';
import { renderFirstPrinciplesView } from '../src/ui/renderFirstPrinciples.js';
import { renderTimeEngineView } from '../src/ui/renderTimeEngine.js';
import { renderErpPodsView } from '../src/ui/renderErpPods.js';
import { renderDecisionEngineView } from '../src/ui/renderDecisionEngine.js';

const XSS_PAYLOAD = '<script>alert(1)</script>';
const XSS_ESCAPED = '&lt;script&gt;alert(1)&lt;/script&gt;';

test('UI Module 1: renderFirstPrinciplesView renders multi-canvas tabs, linked pods, and escapes XSS', () => {
  const container = { innerHTML: '' };
  const state = structuredClone(SEED_PRESETS.elon_musk);
  state.firstPrinciples[0].title = `Roket ${XSS_PAYLOAD}`;
  state.firstPrinciples[0].analogyAssumption = `Asumsi ${XSS_PAYLOAD}`;
  state.firstPrinciples[0].components[0].name = `Alum ${XSS_PAYLOAD}`;
  state.firstPrinciples[0].fromScratchSolution = `Solusi ${XSS_PAYLOAD}`;
  state.erpPods[0].sourceCanvasId = state.firstPrinciples[0].id;

  const fpMetrics = calculateFirstPrinciplesMetrics(state.firstPrinciples[0]);
  renderFirstPrinciplesView({ container, state, activeFpIndex: 0, fpMetrics });

  assert.match(container.innerHTML, /Tesla Gigafactory/);
  assert.match(container.innerHTML, /Terhubung ke 1 Pod ERP/);
  assert.equal(container.innerHTML.includes(XSS_PAYLOAD), false);
  assert.equal(container.innerHTML.includes(XSS_ESCAPED), true);
});

test('UI Module 2: renderTimeEngineView exempts RECOVERY from context violations, marks overlaps, and escapes XSS', () => {
  const container = { innerHTML: '' };
  const state = {
    dailySchedule: {
      dayLabel: 'Test Hari',
      designatedContext: 'SpaceX',
      sleepHours: 7,
      blocks: [
        {
          id: 'tb-rec',
          startMinute: 720,
          durationMinutes: 30,
          title: `Makan Siang ${XSS_PAYLOAD}`,
          context: `Personal ${XSS_PAYLOAD}`,
          category: 'RECOVERY'
        }
      ]
    }
  };
  let timeMetrics = evaluateDailyTimeBlocks(state.dailySchedule);
  renderTimeEngineView({ container, state, timeMetrics });

  assert.equal(container.innerHTML.includes('badge-danger'), false);
  assert.equal(container.innerHTML.includes(XSS_PAYLOAD), false);
  assert.equal(container.innerHTML.includes(XSS_ESCAPED), true);

  // Add overlapping work blocks
  state.dailySchedule.blocks.push(
    { id: 'tb-o1', startMinute: 420, durationMinutes: 30, title: 'Blok A', context: 'SpaceX', category: 'DEEP_TECH' },
    { id: 'tb-o2', startMinute: 430, durationMinutes: 20, title: 'Blok B', context: 'SpaceX', category: 'CRITICAL_DECISION' }
  );
  timeMetrics = evaluateDailyTimeBlocks(state.dailySchedule);
  renderTimeEngineView({ container, state, timeMetrics });
  assert.match(container.innerHTML, /Overlap!/);
});

test('UI Module 3: renderErpPodsView shows over-budget bar, violations, and escapes XSS', () => {
  const container = { innerHTML: '' };
  const state = {
    firstPrinciples: [{ id: 'fp-1', title: 'Canvas Test' }],
    erpPods: [
      {
        id: 'pod-x',
        name: `Pod X ${XSS_PAYLOAD}`,
        driName: `DRI ${XSS_PAYLOAD}`,
        teamSize: 10,
        hierarchyLayers: 4,
        budgetAllocated: 1000,
        budgetSpent: 1500,
        outputUnits: 12,
        hoursLogged: 4,
        erpModuleStatus: 'Odoo Test',
        sourceCanvasId: 'fp-1'
      }
    ]
  };
  const erpMetrics = evaluateOrgAndErpState(state.erpPods);
  renderErpPodsView({ container, state, erpMetrics, editingPodId: null });

  assert.match(container.innerHTML, /progress-fill over-budget/);
  assert.match(container.innerHTML, /3 Pelanggaran/);
  assert.match(container.innerHTML, /FP: Canvas Test/);
  assert.equal(container.innerHTML.includes(XSS_PAYLOAD), false);
  assert.equal(container.innerHTML.includes(XSS_ESCAPED), true);
});

test('UI Module 4: renderDecisionEngineView shows Gatekeeper rejections, row-muted walkouts, grades, and escapes XSS', () => {
  const container = { innerHTML: '' };
  const state = {
    meetingsAndDecisions: {
      activeMeeting: {
        title: `Rapat ${XSS_PAYLOAD}`,
        expectedDecision: 'Pendek', // Triggers gatekeeper violation (<10 chars)
        durationMinutes: 45, // Triggers gatekeeper violation (>30 mins)
        participants: [
          {
            name: 'Budi',
            contributionRole: 'Lead',
            hourlyRateCost: 600,
            isSpectator: false,
            walkedOut: true,
            walkOutMinute: 5
          }
        ]
      },
      decisions: [
        {
          id: 'd1',
          title: `Putusan ${XSS_PAYLOAD}`,
          driName: 'Budi',
          dataBasis: 'Telemetry',
          hoursToDecide: 3,
          status: 'VALIDATED',
          outcome: 'Selesai'
        },
        {
          id: 'd2',
          title: 'Putusan Lambat',
          driName: 'Andi',
          dataBasis: 'Audit',
          hoursToDecide: 72,
          status: 'DECIDED_FAST',
          outcome: 'Revisi'
        }
      ]
    }
  };

  const meetingValidation = validateMeetingProposal(state.meetingsAndDecisions.activeMeeting);
  const decisionMetrics = evaluateDecisionVelocity(state.meetingsAndDecisions.decisions);
  renderDecisionEngineView({
    container,
    state,
    meetingValidation,
    decisionMetrics,
    meetingTimerInterval: null,
    meetingElapsedSeconds: 120,
    meetingAccruedCost: 15.5,
    walkOutLog: [`Budi ${XSS_PAYLOAD}`]
  });

  assert.match(container.innerHTML, /DITOLAK GATEKEEPER/);
  assert.match(container.innerHTML, /class="row-muted"/);
  assert.match(container.innerHTML, /Grade S/);
  assert.match(container.innerHTML, /Grade C/);
  assert.equal(container.innerHTML.includes(XSS_PAYLOAD), false);
  assert.equal(container.innerHTML.includes(XSS_ESCAPED), true);
});
