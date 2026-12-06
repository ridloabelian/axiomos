/**
 * AxiomOS Core Engine
 * Pure domain logic implementing the 4 upstream-to-downstream (Hulu-Hilir) pillars:
 * 1. First Principles Deconstructor & Idiocy Index Calculator
 * 2. 5-Minute Micro-Block Time Engine & Context-Switch Shield
 * 3. Flat-Org DRI Graph & Autonomous Micro-ERP Ledger
 * 4. Anti-Meeting Burn-Rate Gatekeeper, Walk-Out Protocol & Decision Velocity Tracker
 */

/**
 * Formats a minute offset from midnight (00:00) into HH:MM, clamping negative
 * values to 0 and wrapping past 24 hours.
 */
export function formatMinutesToClock(totalMinutes) {
  const safe = Math.max(0, Math.floor(Number(totalMinutes) || 0)) % 1440;
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * MODULE 1 (HULU): First Principles Thinking & Idiocy Index Calculator
 * Elon Musk's "Idiocy Index" = (Finished Product Market Price) / (Raw Material / Fundamental Component Cost).
 * A high ratio indicates massive inefficiency caused by reasoning by analogy rather than physical fundamentals.
 */
export function calculateFirstPrinciplesMetrics(canvas) {
  const safeCanvas = canvas || {};
  const marketPrice = Number(safeCanvas.marketPrice) || 0;
  const components = Array.isArray(safeCanvas.components) ? safeCanvas.components : [];
  const rawMaterialCost = components.reduce((sum, item) => sum + (Number(item?.cost) || 0), 0);

  if (marketPrice <= 0 || rawMaterialCost <= 0) {
    return {
      rawMaterialCost,
      rawCostPercentage: 0,
      idiocyIndex: 0,
      targetBuildCost: Number(safeCanvas.targetBuildCost) || 0,
      savingsAmount: 0,
      potentialSavingsPercent: 0,
      verdict: 'DATA_INCOMPLETE'
    };
  }

  const rawCostPercentage = Number(((rawMaterialCost / marketPrice) * 100).toFixed(2));
  const idiocyIndex = Number((marketPrice / rawMaterialCost).toFixed(2));
  const targetBuildCost = Number(safeCanvas.targetBuildCost) || rawMaterialCost * 2.5;
  const savingsAmount = Math.max(0, Number((marketPrice - targetBuildCost).toFixed(2)));
  const potentialSavingsPercent = Math.max(
    0,
    Number((((marketPrice - targetBuildCost) / marketPrice) * 100).toFixed(1))
  );

  let verdict = 'INCREMENTAL';
  if (idiocyIndex >= 10) {
    verdict = 'RADICAL_BREAKTHROUGH_OPPORTUNITY'; // e.g. SpaceX rocket (raw materials ~2% -> index 50x)
  } else if (idiocyIndex >= 3) {
    verdict = 'HIGH_OPTIMIZATION_POTENTIAL';
  }

  return {
    rawMaterialCost,
    rawCostPercentage,
    idiocyIndex,
    targetBuildCost,
    savingsAmount,
    potentialSavingsPercent,
    verdict
  };
}

/**
 * MODULE 2 (HULU-TENGAH): 5-Minute Time Blocking & Context-Switch Shield
 * Evaluates a daily schedule of 5-minute granularity blocks against:
 * - 5-minute alignment discipline
 * - One-Day-One-Company/Context focus rule
 * - Morning cognitive peak allocation (07:00 - 11:00 for deep technical/decision work)
 * - Sleep guardrail (minimum 6 hours = 360 minutes)
 * - Overlapping timeblock detection
 */
export function evaluateDailyTimeBlocks(schedule) {
  const safeSchedule = schedule || {};
  const designatedContext = (safeSchedule.designatedContext || 'General').trim();
  const sleepHours = Number(safeSchedule.sleepHours) || 0;
  const blocks = Array.isArray(safeSchedule.blocks) ? safeSchedule.blocks : [];

  let totalScheduledMinutes = 0;
  let fiveMinAlignedCount = 0;
  let contextSwitchViolations = 0;
  let contextTransitions = 0;
  let morningDeepWorkMinutes = 0;
  let previousContext = null;

  let overlapCount = 0;
  const overlappingBlockIds = new Set();
  let activeBlock = null;
  let activeEnd = -1;

  const sortedBlocks = [...blocks].sort((a, b) => (Number(a.startMinute) || 0) - (Number(b.startMinute) || 0));

  for (const block of sortedBlocks) {
    const startMinute = Number(block.startMinute) || 0;
    const duration = Number(block.durationMinutes) || 0;
    const context = (block.context || '').trim();
    const category = block.category || 'DEEP_TECH';
    const blockEnd = startMinute + Math.max(0, duration);

    totalScheduledMinutes += duration;

    if (duration > 0 && duration % 5 === 0 && startMinute % 5 === 0) {
      fiveMinAlignedCount += 1;
    }

    if (activeBlock && duration > 0 && startMinute < activeEnd) {
      overlapCount += 1;
      if (activeBlock.id) overlappingBlockIds.add(activeBlock.id);
      if (block.id) overlappingBlockIds.add(block.id);
    }
    if (duration > 0 && blockEnd > activeEnd) {
      activeBlock = block;
      activeEnd = blockEnd;
    }

    if (context && context !== designatedContext && category !== 'RECOVERY') {
      contextSwitchViolations += 1;
    }

    if (previousContext && context && context !== previousContext && category !== 'RECOVERY') {
      contextTransitions += 1;
    }
    if (category !== 'RECOVERY' && context) {
      previousContext = context;
    }

    // Morning peak window: 07:00 (420m) to 11:00 (660m)
    const isMorningWindow = startMinute >= 420 && startMinute < 660;
    if (isMorningWindow && (category === 'DEEP_TECH' || category === 'CRITICAL_DECISION')) {
      morningDeepWorkMinutes += duration;
    }
  }

  const fiveMinuteSlotCount = Math.floor(totalScheduledMinutes / 5);
  const sleepCompliant = sleepHours >= 6;
  const contextPenaltyPoints = contextSwitchViolations * 15 + contextTransitions * 8;
  const sleepPenaltyPoints = sleepCompliant ? 0 : Math.round((6 - sleepHours) * 20);
  const morningBonusPoints = Math.min(20, Math.floor(morningDeepWorkMinutes / 15) * 4);

  const focusEfficiencyScore = Math.max(
    0,
    Math.min(100, 85 - contextPenaltyPoints - sleepPenaltyPoints + morningBonusPoints)
  );

  return {
    designatedContext,
    totalScheduledMinutes,
    fiveMinuteSlotCount,
    fiveMinAlignedRatio: blocks.length ? Number(((fiveMinAlignedCount / blocks.length) * 100).toFixed(0)) : 100,
    contextSwitchViolations,
    contextTransitions,
    morningDeepWorkMinutes,
    sleepHours,
    sleepCompliant,
    focusEfficiencyScore,
    overlapCount,
    overlappingBlockIds: Array.from(overlappingBlockIds)
  };
}

/**
 * MODULE 3 (TENGAH): Flat-Org & Autonomous Micro-ERP Engine
 * Enforces flat hierarchy (max 2 layers from Maker to CEO/Lead),
 * high A-player density, direct DRI ownership, and real-time ERP resource tracking.
 */
export function evaluateOrgAndErpState(pods) {
  const podList = Array.isArray(pods) ? pods : [];
  let totalBudgetAllocated = 0;
  let totalBudgetSpent = 0;
  let maxHierarchyDepth = 0;
  let autonomousPodCount = 0;
  let overBudgetPodCount = 0;
  let totalOutputScore = 0;
  let totalHoursLogged = 0;

  const evaluatedPods = podList.map((pod) => {
    const allocated = Number(pod.budgetAllocated) || 0;
    const spent = Number(pod.budgetSpent) || 0;
    const depth = Number(pod.hierarchyLayers) || 1;
    const teamSize = Number(pod.teamSize) || 1;
    const outputUnits = Number(pod.outputUnits) || 0;
    const hoursLogged = Math.max(1, Number(pod.hoursLogged) || 1);

    totalBudgetAllocated += allocated;
    totalBudgetSpent += spent;
    if (depth > maxHierarchyDepth) maxHierarchyDepth = depth;

    const isFlatCompliant = depth <= 2;
    const isSmallTeamCompliant = teamSize <= 8;
    const hasClearDri = Boolean(pod.driName && pod.driName.trim().length > 0);
    const isAutonomous = isFlatCompliant && isSmallTeamCompliant && hasClearDri;
    const isOverBudget = allocated > 0 && spent > allocated;

    const complianceIssues = [];
    if (!isFlatCompliant) {
      complianceIssues.push(`Layer birokrasi terlalu dalam (${depth} > maks 2 layer).`);
    }
    if (!isSmallTeamCompliant) {
      complianceIssues.push(`Ukuran tim terlalu besar (${teamSize} > maks 8 A-Players).`);
    }
    if (!hasClearDri) {
      complianceIssues.push('DRI (Directly Responsible Individual) belum ditentukan.');
    }
    if (isOverBudget) {
      complianceIssues.push(`Anggaran terpakai melebihi alokasi (${spent} > ${allocated}).`);
    }

    if (isAutonomous) autonomousPodCount += 1;
    if (isOverBudget) overBudgetPodCount += 1;

    const outputPerHour = Number((outputUnits / hoursLogged).toFixed(2));
    totalOutputScore += outputUnits;
    totalHoursLogged += hoursLogged;

    return {
      ...pod,
      budgetUtilizationPercent: allocated > 0 ? Number(((spent / allocated) * 100).toFixed(1)) : 0,
      isFlatCompliant,
      isSmallTeamCompliant,
      hasClearDri,
      isAutonomous,
      isOverBudget,
      complianceIssues,
      outputPerHour
    };
  });

  return {
    pods: evaluatedPods,
    totalBudgetAllocated,
    totalBudgetSpent,
    budgetHealthPercent:
      totalBudgetAllocated > 0
        ? Number((((totalBudgetAllocated - totalBudgetSpent) / totalBudgetAllocated) * 100).toFixed(1))
        : 100,
    maxHierarchyDepth,
    isOrgFlat: maxHierarchyDepth <= 2,
    autonomyRatioPercent:
      podList.length > 0 ? Number(((autonomousPodCount / podList.length) * 100).toFixed(0)) : 100,
    overBudgetPodCount,
    avgOutputPerHour: totalHoursLogged > 0 ? Number((totalOutputScore / totalHoursLogged).toFixed(2)) : 0
  };
}

/**
 * MODULE 4 (HILIR): Anti-Meeting Gatekeeper, Walk-Out Protocol & Decision Velocity
 */
export function validateMeetingProposal(proposal) {
  const safeProposal = proposal || {};
  const issues = [];
  const decisionGoal = (safeProposal.expectedDecision || '').trim();
  const participants = Array.isArray(safeProposal.participants) ? safeProposal.participants : [];
  const durationMinutes = Number(safeProposal.durationMinutes) || 0;

  if (decisionGoal.length < 10) {
    issues.push('Rapat wajib memiliki 1 keputusan/output konkret yang jelas (minimal 10 karakter).');
  }

  if (participants.length === 0) {
    issues.push('Rapat membutuhkan minimal 1 kontributor langsung.');
  }

  if (participants.length > 6) {
    issues.push('Terlalu banyak peserta (>6 orang). Pangkas menjadi tim kecil yang berkontribusi langsung.');
  }

  const passiveParticipants = participants.filter(
    (p) => !p.contributionRole || p.contributionRole.trim().length === 0 || p.isSpectator
  );
  if (passiveParticipants.length > 0) {
    issues.push(
      `${passiveParticipants.length} peserta tidak memiliki peran kontribusi langsung (penonton pasif dilarang).`
    );
  }

  if (durationMinutes > 30) {
    issues.push('Durasi rapat melebihi 30 menit. Pecah atau persingkat menjadi blok 5-25 menit yang to-the-point.');
  }

  const totalHourlyRate = participants.reduce((sum, p) => sum + (Number(p.hourlyRateCost) || 0), 0);
  const burnRatePerMinute = Number((totalHourlyRate / 60).toFixed(2));
  const burnRatePerSecond = Number((totalHourlyRate / 3600).toFixed(2));
  const projectedTotalCost = Number((burnRatePerMinute * durationMinutes).toFixed(2));

  const activeParticipants = participants.filter((p) => !p.walkedOut);
  const activeHourlyRate = activeParticipants.reduce((sum, p) => sum + (Number(p.hourlyRateCost) || 0), 0);
  const activeBurnRatePerMinute = Number((activeHourlyRate / 60).toFixed(2));
  const activeBurnRatePerSecond = Number((activeHourlyRate / 3600).toFixed(2));

  return {
    approved: issues.length === 0,
    issues,
    burnRatePerMinute,
    burnRatePerSecond,
    projectedTotalCost,
    activeParticipantCount: activeParticipants.length,
    activeBurnRatePerMinute,
    activeBurnRatePerSecond
  };
}

export function calculateWalkOutSavings(meeting, walkOutMinute, participantHourlyRate) {
  const totalDuration = Number(meeting?.durationMinutes) || 30;
  const elapsed = Math.max(0, Math.min(totalDuration, Number(walkOutMinute) || 0));
  const minutesSaved = Math.max(0, totalDuration - elapsed);
  const costSaved = Number(((minutesSaved / 60) * (Number(participantHourlyRate) || 0)).toFixed(2));

  return {
    minutesSaved,
    costSaved,
    message: `Walk-Out berhasil menghemat ${minutesSaved} menit waktu produktif.`
  };
}

export function computeDecisionGrade(hoursToDecide) {
  const hours = Number(hoursToDecide) || 0;
  if (hours <= 6) return 'S';
  if (hours <= 24) return 'A';
  if (hours <= 48) return 'B';
  return 'C';
}

export function evaluateDecisionVelocity(decisions) {
  const list = Array.isArray(decisions) ? decisions : [];
  if (list.length === 0) {
    return {
      averageHoursToDecide: 0,
      fastDecisionRatioPercent: 100,
      velocityGrade: 'S (Instant Execution)'
    };
  }

  let totalHours = 0;
  let fastCount = 0;

  for (const d of list) {
    const hours = Number(d.hoursToDecide) || 0;
    totalHours += hours;
    // Decisions taken within 24 hours count as high-velocity
    if (hours <= 24) {
      fastCount += 1;
    }
  }

  const averageHoursToDecide = Number((totalHours / list.length).toFixed(1));
  const fastDecisionRatioPercent = Number(((fastCount / list.length) * 100).toFixed(0));

  let velocityGrade = 'C (Lambat / Birokratis)';
  if (averageHoursToDecide <= 6) {
    velocityGrade = 'S (Kecepatan Ekstrem ala Elon Musk)';
  } else if (averageHoursToDecide <= 24) {
    velocityGrade = 'A (Agile & Cepat)';
  } else if (averageHoursToDecide <= 48) {
    velocityGrade = 'B (Moderat)';
  }

  return {
    averageHoursToDecide,
    fastDecisionRatioPercent,
    velocityGrade
  };
}

/**
 * Evaluates unified Hulu-to-Hilir organizational & execution health across all 4 AxiomOS pillars.
 */
export function evaluateAxiomOsHealth(state) {
  const safeState = state || {};
  const fpList = Array.isArray(safeState.firstPrinciples) ? safeState.firstPrinciples : [];
  const bestIdiocyIndex = fpList.reduce(
    (max, item) => Math.max(max, calculateFirstPrinciplesMetrics(item).idiocyIndex),
    0
  );

  let fpScore = 20;
  if (bestIdiocyIndex >= 10) {
    fpScore = 100;
  } else if (bestIdiocyIndex >= 3) {
    fpScore = 80;
  } else if (bestIdiocyIndex > 1) {
    fpScore = 55;
  }

  const timeEval = evaluateDailyTimeBlocks(safeState.dailySchedule || {});
  const timeScore = Math.max(
    0,
    Math.min(100, timeEval.focusEfficiencyScore - Math.min(20, timeEval.overlapCount * 10))
  );

  const erpEval = evaluateOrgAndErpState(safeState.erpPods || []);
  const erpScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(erpEval.autonomyRatioPercent * 0.7 + (erpEval.isOrgFlat ? 30 : 0) - erpEval.overBudgetPodCount * 10)
    )
  );

  const md = safeState.meetingsAndDecisions || {};
  const meetingValidation = validateMeetingProposal(md.activeMeeting || {});
  const decisionEval = evaluateDecisionVelocity(md.decisions || []);
  const decisionScore = Math.max(
    0,
    Math.min(100, Math.round(decisionEval.fastDecisionRatioPercent * 0.6 + (meetingValidation.approved ? 40 : 15)))
  );

  const overallScore = Math.round((fpScore + timeScore + erpScore + decisionScore) / 4);
  let grade = 'C';
  if (overallScore >= 90) {
    grade = 'S';
  } else if (overallScore >= 75) {
    grade = 'A';
  } else if (overallScore >= 60) {
    grade = 'B';
  }

  return {
    overallScore,
    grade,
    pillars: {
      firstPrinciples: fpScore,
      timeEngine: timeScore,
      erpOrg: erpScore,
      decisionVelocity: decisionScore
    }
  };
}
