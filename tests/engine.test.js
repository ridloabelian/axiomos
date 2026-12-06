import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMinutesToClock,
  calculateFirstPrinciplesMetrics,
  evaluateDailyTimeBlocks,
  evaluateOrgAndErpState,
  validateMeetingProposal,
  calculateWalkOutSavings,
  computeDecisionGrade,
  evaluateDecisionVelocity,
  evaluateAxiomOsHealth
} from '../src/core/engine.js';
import {
  escapeHtml,
  escapeXml,
  sanitizeXmlId,
  validateStatePayload,
  generateOdooSeedXml
} from '../src/core/io.js';
import { SEED_PRESETS } from '../src/data/seed.js';

test('Module 1 (Hulu): First Principles Calculator identifies SpaceX 2% raw material breakthrough', () => {
  const spaceXCanvas = SEED_PRESETS.elon_musk.firstPrinciples[0];
  const metrics = calculateFirstPrinciplesMetrics(spaceXCanvas);

  assert.equal(metrics.rawMaterialCost, 1300000);
  assert.equal(metrics.rawCostPercentage, 2);
  assert.equal(metrics.idiocyIndex, 50);
  assert.equal(metrics.verdict, 'RADICAL_BREAKTHROUGH_OPPORTUNITY');
  assert.ok(metrics.potentialSavingsPercent >= 85);
});

test('Module 2 (Hulu-Tengah): 5-Minute Time Engine rewards single-context focus and penalizes context switching', () => {
  const cleanSchedule = SEED_PRESETS.elon_musk.dailySchedule;
  const cleanResult = evaluateDailyTimeBlocks(cleanSchedule);

  assert.equal(cleanResult.contextSwitchViolations, 0);
  assert.equal(cleanResult.sleepCompliant, true);
  assert.equal(cleanResult.fiveMinAlignedRatio, 100);
  assert.ok(cleanResult.focusEfficiencyScore >= 90);

  // Inject context switching & sleep deprivation
  const messySchedule = {
    ...cleanSchedule,
    sleepHours: 4.5,
    blocks: [
      ...cleanSchedule.blocks,
      {
        id: 'tb-violation',
        startMinute: 600,
        durationMinutes: 25,
        title: 'Urus Iklan Perusahaan Lain Mendadak',
        context: 'Perusahaan_Lain',
        category: 'OPS_SYNC'
      }
    ]
  };
  const messyResult = evaluateDailyTimeBlocks(messySchedule);
  assert.equal(messyResult.contextSwitchViolations, 1);
  assert.equal(messyResult.sleepCompliant, false);
  assert.ok(messyResult.focusEfficiencyScore < cleanResult.focusEfficiencyScore);
});

test('Module 3 (Tengah): Flat-Org & Micro-ERP Engine validates DRI autonomy and hierarchy depth', () => {
  const erpState = evaluateOrgAndErpState(SEED_PRESETS.elon_musk.erpPods);

  assert.equal(erpState.isOrgFlat, true);
  assert.equal(erpState.autonomyRatioPercent, 100);
  assert.ok(erpState.avgOutputPerHour > 2);
});

test('Module 4 (Hilir): Anti-Meeting Gatekeeper blocks bloated/spectator meetings and calculates Walk-Out savings', () => {
  const validMeeting = SEED_PRESETS.elon_musk.meetingsAndDecisions.activeMeeting;
  const checkValid = validateMeetingProposal(validMeeting);
  assert.equal(checkValid.approved, true);
  assert.equal(checkValid.issues.length, 0);

  const bloatedMeeting = {
    expectedDecision: 'Rapat', // Too vague
    durationMinutes: 60, // Too long
    participants: [
      { name: 'A', contributionRole: 'Spec', hourlyRateCost: 100, isSpectator: false },
      { name: 'B', contributionRole: '', hourlyRateCost: 100, isSpectator: true }
    ]
  };
  const checkBloated = validateMeetingProposal(bloatedMeeting);
  assert.equal(checkBloated.approved, false);
  assert.ok(checkBloated.issues.length >= 3);

  const walkOut = calculateWalkOutSavings({ durationMinutes: 30 }, 5, 600);
  assert.equal(walkOut.minutesSaved, 25);
  assert.equal(walkOut.costSaved, 250);

  const velocity = evaluateDecisionVelocity(SEED_PRESETS.elon_musk.meetingsAndDecisions.decisions);
  assert.equal(velocity.fastDecisionRatioPercent, 100);
  assert.match(velocity.velocityGrade, /^S/);
});

test('Module 1 Edge Cases: handles zero/incomplete inputs, all verdicts, and savingsAmount', () => {
  const incomplete = calculateFirstPrinciplesMetrics({ marketPrice: 0, components: [] });
  assert.equal(incomplete.verdict, 'DATA_INCOMPLETE');
  assert.equal(incomplete.savingsAmount, 0);

  const incremental = calculateFirstPrinciplesMetrics({
    marketPrice: 200,
    targetBuildCost: 140,
    components: [{ name: 'A', cost: 100 }]
  });
  assert.equal(incremental.idiocyIndex, 2);
  assert.equal(incremental.verdict, 'INCREMENTAL');
  assert.equal(incremental.savingsAmount, 60);

  const highOpt = calculateFirstPrinciplesMetrics({
    marketPrice: 500,
    targetBuildCost: 150,
    components: [{ name: 'A', cost: 100 }]
  });
  assert.equal(highOpt.idiocyIndex, 5);
  assert.equal(highOpt.verdict, 'HIGH_OPTIMIZATION_POTENTIAL');
  assert.equal(highOpt.savingsAmount, 350);
});

test('Module 2 Extended: RECOVERY exemption, overlap detection, and clock formatting', () => {
  assert.equal(formatMinutesToClock(-15), '00:00');
  assert.equal(formatMinutesToClock(425), '07:05');
  assert.equal(formatMinutesToClock(1500), '01:00');

  const res = evaluateDailyTimeBlocks({
    designatedContext: 'SpaceX',
    sleepHours: 7,
    blocks: [
      { id: 'b1', startMinute: 420, durationMinutes: 30, title: 'Deep Work', context: 'SpaceX', category: 'DEEP_TECH' },
      { id: 'b2', startMinute: 435, durationMinutes: 30, title: 'Overlap Work', context: 'SpaceX', category: 'CRITICAL_DECISION' },
      { id: 'b3', startMinute: 480, durationMinutes: 15, title: 'Makan Siang', context: 'Personal', category: 'RECOVERY' }
    ]
  });

  assert.equal(res.contextSwitchViolations, 0);
  assert.equal(res.overlapCount, 1);
  assert.deepEqual(res.overlappingBlockIds, ['b1', 'b2']);
});

test('Module 3 Extended: detects flat-org, team-size, missing DRI, and over-budget violations', () => {
  const res = evaluateOrgAndErpState([
    {
      id: 'pod-bad',
      name: 'Bloat Pod',
      driName: '',
      teamSize: 12,
      hierarchyLayers: 4,
      budgetAllocated: 1000,
      budgetSpent: 1250,
      outputUnits: 10,
      hoursLogged: 5
    }
  ]);

  assert.equal(res.isOrgFlat, false);
  assert.equal(res.autonomyRatioPercent, 0);
  assert.equal(res.overBudgetPodCount, 1);
  assert.equal(res.pods[0].isOverBudget, true);
  assert.equal(res.pods[0].complianceIssues.length, 4);
});

test('Module 4 & Unified Health: walkedOut active burn-rate, computeDecisionGrade, and Health Score', () => {
  const mtg = validateMeetingProposal({
    expectedDecision: 'Setujui arsitektur aktuator pendaratan',
    durationMinutes: 20,
    participants: [
      { name: 'Lead', contributionRole: 'Decision', hourlyRateCost: 1200, isSpectator: false, walkedOut: false },
      { name: 'Supp', contributionRole: 'Spec', hourlyRateCost: 600, isSpectator: false, walkedOut: true }
    ]
  });

  assert.equal(mtg.approved, true);
  assert.equal(mtg.burnRatePerMinute, 30);
  assert.equal(mtg.activeParticipantCount, 1);
  assert.equal(mtg.activeBurnRatePerMinute, 20);
  assert.equal(mtg.activeBurnRatePerSecond, 0.33);

  assert.equal(computeDecisionGrade(3), 'S');
  assert.equal(computeDecisionGrade(18), 'A');
  assert.equal(computeDecisionGrade(36), 'B');
  assert.equal(computeDecisionGrade(72), 'C');

  const healthy = evaluateAxiomOsHealth(SEED_PRESETS.elon_musk);
  assert.ok(healthy.overallScore >= 90);
  assert.equal(healthy.grade, 'S');

  const degraded = evaluateAxiomOsHealth({
    firstPrinciples: [{ marketPrice: 100, components: [{ name: 'X', cost: 80 }] }],
    dailySchedule: { designatedContext: 'A', sleepHours: 3, blocks: [{ id: '1', startMinute: 420, durationMinutes: 30, context: 'B', category: 'OPS_SYNC' }] },
    erpPods: [{ driName: '', teamSize: 15, hierarchyLayers: 5, budgetAllocated: 100, budgetSpent: 300 }],
    meetingsAndDecisions: {
      activeMeeting: { expectedDecision: 'short', durationMinutes: 60, participants: [] },
      decisions: [{ hoursToDecide: 96 }]
    }
  });
  assert.ok(degraded.overallScore < 40);
  assert.equal(degraded.grade, 'C');
});

test('Security & IO Bridge: XSS escaping, v1 payload normalization, and Odoo 20 XML export', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(escapeXml(`A & B < C > "D" 'E'`), 'A &amp; B &lt; C &gt; &quot;D&quot; &apos;E&apos;');
  assert.equal(sanitizeXmlId('99-Pod Test!'), 'id_99_pod_test');

  const badCheck = validateStatePayload({ firstPrinciples: [] });
  assert.equal(badCheck.valid, false);

  // v1 legacy state (missing walkedOut, driName on decisions, sourceCanvasId on pods)
  const v1Checked = validateStatePayload(SEED_PRESETS.elon_musk);
  assert.equal(v1Checked.valid, true);
  assert.equal(v1Checked.state.meetingsAndDecisions.activeMeeting.participants[0].walkedOut, false);
  assert.equal(v1Checked.state.meetingsAndDecisions.decisions[0].driName, 'DRI');

  const xml = generateOdooSeedXml({
    ...v1Checked.state,
    erpPods: [
      ...v1Checked.state.erpPods,
      {
        id: 'pod-linked',
        name: 'Pod Linked <Test & Co>',
        driName: 'Budi',
        teamSize: 3,
        hierarchyLayers: 1,
        budgetAllocated: 1000,
        budgetSpent: 200,
        outputUnits: 10,
        hoursLogged: 5,
        sourceCanvasId: 'fp-spacex-rocket'
      }
    ]
  });

  assert.match(xml, /<\?xml version="1\.0" encoding="utf-8"\?>/);
  assert.match(xml, /model="axiomos\.first\.principles"/);
  assert.match(xml, /model="axiomos\.time\.schedule"/);
  assert.match(xml, /model="axiomos\.time\.block"/);
  assert.match(xml, /model="axiomos\.erp\.pod"/);
  assert.match(xml, /model="axiomos\.meeting"/);
  assert.match(xml, /model="axiomos\.meeting\.participant"/);
  assert.match(xml, /model="axiomos\.decision"/);
  assert.match(xml, /Pod Linked &lt;Test &amp; Co&gt;/);
  assert.match(xml, /<field name="source_canvas_id" ref="axiomos_fp_fp_spacex_rocket"\/>/);
});
