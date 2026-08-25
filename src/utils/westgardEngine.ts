import { QCRun, WestgardRule, WestgardEvaluationResult, RuleConfiguration } from '../types';

export const DEFAULT_RULE_CONFIGS: RuleConfiguration[] = [
  {
    rule: '1_2s',
    enabled: true,
    isRejection: false,
    name: '1-2s Warning Rule',
    formula: '|Z| > 2.0',
    errorType: 'Warning',
    description: 'One control observation exceeds the mean ± 2SD. Acts as a warning flag to inspect current run and multi-rule sequences.',
  },
  {
    rule: '1_3s',
    enabled: true,
    isRejection: true,
    name: '1-3s Rejection Rule',
    formula: '|Z| > 3.0',
    errorType: 'Random Error',
    description: 'One control observation exceeds the mean ± 3SD. Highly sensitive to random error or large systematic spikes. Run must be rejected.',
  },
  {
    rule: '2_2s',
    enabled: true,
    isRejection: true,
    name: '2-2s Rejection Rule',
    formula: '2 consecutive Z > +2.0 or 2 consecutive Z < -2.0',
    errorType: 'Systematic Error',
    description: 'Two consecutive control observations exceed the same +2SD or -2SD limit. Detects systematic bias/shift. Run must be rejected.',
  },
  {
    rule: 'R_4s',
    enabled: true,
    isRejection: true,
    name: 'R-4s Rejection Rule',
    formula: '|Z_t - Z_{t-1}| ≥ 4.0 or range across levels ≥ 4SD',
    errorType: 'Random Error',
    description: 'One observation exceeds +2SD and another exceeds -2SD (span ≥ 4SD). Detects excessive random imprecision. Run must be rejected.',
  },
  {
    rule: '4_1s',
    enabled: true,
    isRejection: true,
    name: '4-1s Rejection Rule',
    formula: '4 consecutive Z > +1.0 or 4 consecutive Z < -1.0',
    errorType: 'Systematic Shift',
    description: 'Four consecutive control observations exceed the same +1SD or -1SD limit. Detects persistent systematic bias. Run must be rejected.',
  },
  {
    rule: '10_x',
    enabled: true,
    isRejection: true,
    name: '10-x Rejection Rule',
    formula: '10 consecutive Z on same side of Mean',
    errorType: 'Systematic Shift',
    description: 'Ten consecutive control observations fall on the same side of the mean (either all positive or all negative). Detects calibration shift.',
  },
  {
    rule: '7_T',
    enabled: true,
    isRejection: true,
    name: '7-T Trend Rule',
    formula: '7 consecutive points strictly increasing or decreasing',
    errorType: 'Trend',
    description: 'Seven consecutive control observations exhibit a continuous upward or downward trajectory. Detects reagent or standard deterioration.',
  },
  {
    rule: '2_of_3_2s',
    enabled: false,
    isRejection: true,
    name: '2 of 3-2s Rule',
    formula: '2 out of 3 consecutive points > 2SD on same side',
    errorType: 'Systematic Error',
    description: 'Two out of three consecutive control measurements exceed the same +2SD or -2SD limit.',
  },
  {
    rule: '12_x',
    enabled: false,
    isRejection: true,
    name: '12-x Rule',
    formula: '12 consecutive Z on same side of Mean',
    errorType: 'Systematic Shift',
    description: 'Twelve consecutive control observations fall on the same side of the mean.',
  },
];

/**
 * Evaluates Westgard Multi-Rules for a single run given its historical sequence of runs (sorted chronologically)
 * @param currentRun The run being evaluated
 * @param historicalRuns Array of active previous runs (including the current run as the last element)
 * @param configs Active rule configurations
 */
export function evaluateWestgardRules(
  currentRun: { value: number; zScore: number; runNumber: number },
  historicalRuns: Array<{ value: number; zScore: number; runNumber: number }>,
  configs: RuleConfiguration[] = DEFAULT_RULE_CONFIGS
): WestgardEvaluationResult {
  const triggeredRules: WestgardRule[] = [];
  const pointsInvolvedSet = new Set<number>();
  let isWarning = false;
  let isViolation = false;
  let errorType: WestgardEvaluationResult['errorType'] = 'None';
  const summaries: string[] = [];

  const enabledRules = new Map(configs.map(c => [c.rule, c]));
  const n = historicalRuns.length;
  const currentIndex = n - 1;
  const currentZ = currentRun.zScore;

  // 1. Rule 1_3s (|Z| > 3.0) - Rejection (Random Error)
  if (enabledRules.get('1_3s')?.enabled && Math.abs(currentZ) > 3.0) {
    triggeredRules.push('1_3s');
    pointsInvolvedSet.add(currentIndex);
    isViolation = true;
    errorType = 'Random Error';
    summaries.push(`1_3s Violated: Current observation (${currentZ.toFixed(2)}σ) exceeds ±3SD threshold.`);
  }

  // 2. Rule 1_2s (|Z| > 2.0) - Warning
  if (enabledRules.get('1_2s')?.enabled && Math.abs(currentZ) > 2.0) {
    triggeredRules.push('1_2s');
    pointsInvolvedSet.add(currentIndex);
    isWarning = true;
    if (!isViolation) {
      errorType = 'Warning';
      summaries.push(`1_2s Warning: Current observation (${currentZ.toFixed(2)}σ) exceeds ±2SD warning threshold.`);
    }
  }

  // 3. Rule 2_2s (2 consecutive points > +2.0 or 2 consecutive points < -2.0) - Rejection (Systematic Error)
  if (enabledRules.get('2_2s')?.enabled && n >= 2) {
    const prevZ = historicalRuns[currentIndex - 1].zScore;
    const bothHigh = currentZ > 2.0 && prevZ > 2.0;
    const bothLow = currentZ < -2.0 && prevZ < -2.0;
    if (bothHigh || bothLow) {
      triggeredRules.push('2_2s');
      pointsInvolvedSet.add(currentIndex);
      pointsInvolvedSet.add(currentIndex - 1);
      isViolation = true;
      errorType = 'Systematic Error';
      summaries.push(`2_2s Violated: Last 2 consecutive runs exceed ${bothHigh ? '+2SD' : '-2SD'} (${prevZ.toFixed(2)}σ, ${currentZ.toFixed(2)}σ).`);
    }
  }

  // 4. Rule R_4s (Difference between 2 consecutive points >= 4.0SD) - Rejection (Random Error)
  if (enabledRules.get('R_4s')?.enabled && n >= 2) {
    const prevZ = historicalRuns[currentIndex - 1].zScore;
    const rangeSpan = Math.abs(currentZ - prevZ);
    // Standard R4s: one point > +2SD and other < -2SD or span >= 4SD
    if (rangeSpan >= 4.0 || ((currentZ > 2.0 && prevZ < -2.0) || (currentZ < -2.0 && prevZ > 2.0))) {
      triggeredRules.push('R_4s');
      pointsInvolvedSet.add(currentIndex);
      pointsInvolvedSet.add(currentIndex - 1);
      isViolation = true;
      errorType = errorType === 'Systematic Error' ? 'Multi-Rule Failure' : 'Random Error';
      summaries.push(`R_4s Violated: Span between consecutive points is ${rangeSpan.toFixed(2)}σ (≥ 4.0σ limit).`);
    }
  }

  // 5. Rule 4_1s (4 consecutive points > +1.0 or 4 consecutive points < -1.0) - Rejection (Systematic Shift)
  if (enabledRules.get('4_1s')?.enabled && n >= 4) {
    const last4 = historicalRuns.slice(currentIndex - 3, currentIndex + 1);
    const allHigh1s = last4.every(r => r.zScore > 1.0);
    const allLow1s = last4.every(r => r.zScore < -1.0);
    if (allHigh1s || allLow1s) {
      triggeredRules.push('4_1s');
      for (let i = currentIndex - 3; i <= currentIndex; i++) {
        pointsInvolvedSet.add(i);
      }
      isViolation = true;
      errorType = 'Systematic Shift';
      summaries.push(`4_1s Violated: 4 consecutive runs consistently exceed ${allHigh1s ? '+1SD' : '-1SD'}.`);
    }
  }

  // 6. Rule 10_x (10 consecutive points on same side of mean) - Rejection (Systematic Shift)
  if (enabledRules.get('10_x')?.enabled && n >= 10) {
    const last10 = historicalRuns.slice(currentIndex - 9, currentIndex + 1);
    const allPositive = last10.every(r => r.zScore > 0);
    const allNegative = last10.every(r => r.zScore < 0);
    if (allPositive || allNegative) {
      triggeredRules.push('10_x');
      for (let i = currentIndex - 9; i <= currentIndex; i++) {
        pointsInvolvedSet.add(i);
      }
      isViolation = true;
      errorType = 'Systematic Shift';
      summaries.push(`10_x Violated: 10 consecutive runs fall on the ${allPositive ? 'positive' : 'negative'} side of the mean.`);
    }
  }

  // 7. Rule 7_T (7 consecutive points strictly increasing or decreasing) - Rejection (Trend)
  if (enabledRules.get('7_T')?.enabled && n >= 7) {
    const last7 = historicalRuns.slice(currentIndex - 6, currentIndex + 1);
    let isStrictlyIncreasing = true;
    let isStrictlyDecreasing = true;
    for (let i = 1; i < 7; i++) {
      if (last7[i].zScore <= last7[i - 1].zScore) isStrictlyIncreasing = false;
      if (last7[i].zScore >= last7[i - 1].zScore) isStrictlyDecreasing = false;
    }
    if (isStrictlyIncreasing || isStrictlyDecreasing) {
      triggeredRules.push('7_T');
      for (let i = currentIndex - 6; i <= currentIndex; i++) {
        pointsInvolvedSet.add(i);
      }
      isViolation = true;
      errorType = 'Systematic Trend';
      summaries.push(`7_T Violated: 7 consecutive runs show a systematic ${isStrictlyIncreasing ? 'upward' : 'downward'} trend.`);
    }
  }

  // 8. Rule 2_of_3_2s (2 out of 3 consecutive points > +2.0 or < -2.0)
  if (enabledRules.get('2_of_3_2s')?.enabled && n >= 3) {
    const last3 = historicalRuns.slice(currentIndex - 2, currentIndex + 1);
    const highCount = last3.filter(r => r.zScore > 2.0).length;
    const lowCount = last3.filter(r => r.zScore < -2.0).length;
    if (highCount >= 2 || lowCount >= 2) {
      triggeredRules.push('2_of_3_2s');
      for (let i = currentIndex - 2; i <= currentIndex; i++) {
        pointsInvolvedSet.add(i);
      }
      isViolation = true;
      errorType = 'Systematic Error';
      summaries.push(`2 of 3_2s Violated: 2 of last 3 points exceed ${highCount >= 2 ? '+2SD' : '-2SD'}.`);
    }
  }

  // Recommended clinical actions based on error classification
  let recommendedAction = 'Result is in statistical control. Proceed with patient specimen testing.';
  if (isViolation) {
    if (errorType === 'Random Error') {
      recommendedAction = 'MANDATORY HOLD: Random error detected. Inspect for bubbles, pipette imprecision, or sample mix error. Thaw fresh QC vial and re-run.';
    } else if (errorType === 'Systematic Shift' || errorType === 'Systematic Trend' || errorType === 'Systematic Error') {
      recommendedAction = 'MANDATORY HOLD: Systematic error detected. Inspect reagent onboard stability, recalibrate instrument channel, or clean optical/ISE sensors.';
    } else {
      recommendedAction = 'MANDATORY HOLD: Multi-rule rejection. Patient testing suspended. Initiate formal CAPA investigation.';
    }
  } else if (isWarning) {
    recommendedAction = 'WARNING: 1_2s warning flagged. Verify patient batch consistency and inspect upcoming QC runs for shift/trend.';
  }

  return {
    isWarning,
    isViolation,
    triggeredRules,
    pointsInvolved: Array.from(pointsInvolvedSet).sort((a, b) => a - b),
    errorType,
    summary: summaries.length > 0 ? summaries.join(' | ') : 'In Control',
    recommendedAction,
  };
}

/**
 * Re-evaluates all runs in a lot in chronological sequence to maintain continuous state
 */
export function batchEvaluateLotRuns(
  runs: QCRun[],
  configs: RuleConfiguration[] = DEFAULT_RULE_CONFIGS
): QCRun[] {
  const activeRuns = runs.filter(r => !r.isSoftDeleted);
  const evaluatedRuns: QCRun[] = [];

  for (let i = 0; i < activeRuns.length; i++) {
    const currentRun = activeRuns[i];
    const historicalSlice = activeRuns.slice(0, i + 1);
    
    const westgard = evaluateWestgardRules(
      currentRun,
      historicalSlice,
      configs
    );

    let status: QCRun['status'] = 'accepted';
    if (westgard.isViolation) {
      status = 'rejected';
    } else if (westgard.isWarning) {
      status = 'warning';
    }

    evaluatedRuns.push({
      ...currentRun,
      westgard,
      status,
    });
  }

  // Combine with soft-deleted runs preserved
  const softDeleted = runs.filter(r => r.isSoftDeleted);
  return [...evaluatedRuns, ...softDeleted].sort((a, b) => a.runNumber - b.runNumber);
}
