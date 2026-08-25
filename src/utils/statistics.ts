import { QCRun, SixSigmaMetrics, Analyte, QCLot } from '../types';

/**
 * Calculates arithmetic mean
 */
export function calculateMean(values: number[]): number {
  if (!values || values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

/**
 * Calculates sample standard deviation (n-1 degrees of freedom for clinical QC)
 */
export function calculateSD(values: number[], mean?: number): number {
  if (!values || values.length < 2) return 0;
  const m = mean !== undefined ? mean : calculateMean(values);
  const variance = values.reduce((acc, val) => acc + Math.pow(val - m, 2), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Calculates Coefficient of Variation % (CV% = (SD / Mean) * 100)
 */
export function calculateCV(mean: number, sd: number): number {
  if (mean === 0) return 0;
  return (sd / mean) * 100;
}

/**
 * Calculates standard Z-score: Z = (x - mean) / SD
 */
export function calculateZScore(value: number, targetMean: number, targetSD: number): number {
  if (targetSD === 0) return 0;
  return (value - targetMean) / targetSD;
}

/**
 * Computes clinical Six Sigma metrics, Quality Goal Index, and ISO 15189 Measurement Uncertainty
 */
export function calculateSixSigmaMetrics(
  runs: QCRun[],
  analyte: Analyte,
  lot: QCLot
): SixSigmaMetrics {
  const activeRuns = runs.filter(r => !r.isSoftDeleted);
  const values = activeRuns.map(r => r.value);
  const sampleCount = values.length;

  if (sampleCount === 0) {
    return {
      analyteId: analyte.id,
      lotId: lot.id,
      sampleCount: 0,
      observedMean: lot.targetMean,
      targetMean: lot.targetMean,
      observedSD: lot.targetSD,
      targetSD: lot.targetSD,
      cvPercent: lot.targetCV,
      biasPercent: 0,
      totalErrorObserved: 0,
      teaPercent: analyte.teaPercent,
      sigmaMetric: 6.0,
      qualityGoalIndex: 0,
      qgiDiagnosis: 'Well Controlled',
      performanceCategory: 'World Class (>6σ)',
      standardUncertainty_uc: 0,
      expandedUncertainty_U: 0,
      coverageFactor_k: 2,
    };
  }

  const observedMean = calculateMean(values);
  const observedSD = sampleCount >= 2 ? calculateSD(values, observedMean) : lot.targetSD;
  const cvPercent = calculateCV(observedMean, observedSD);

  // Bias % relative to target mean or peer group
  const referenceTarget = analyte.peerGroupMean || lot.targetMean;
  const biasPercent = referenceTarget !== 0 
    ? ((observedMean - referenceTarget) / referenceTarget) * 100 
    : 0;

  const teaPercent = analyte.teaPercent || 10.0;
  
  // Total Error Observed (TE_obs = |Bias%| + 1.65 * CV%) [Standard 95% single-tail / 90% double-tail]
  const totalErrorObserved = Math.abs(biasPercent) + 1.65 * cvPercent;

  // Six Sigma Metric = (TEa - |Bias%|) / CV%
  let sigmaMetric = 0;
  if (cvPercent > 0) {
    sigmaMetric = (teaPercent - Math.abs(biasPercent)) / cvPercent;
  }

  // Quality Goal Index (QGI) = |Bias%| / (1.5 * CV%)
  let qualityGoalIndex = 0;
  let qgiDiagnosis: SixSigmaMetrics['qgiDiagnosis'] = 'Well Controlled';
  if (cvPercent > 0) {
    qualityGoalIndex = Math.abs(biasPercent) / (1.5 * cvPercent);
    if (sigmaMetric < 5.0) {
      if (qualityGoalIndex < 0.8) {
        qgiDiagnosis = 'Imprecision Problem';
      } else if (qualityGoalIndex > 1.2) {
        qgiDiagnosis = 'Inaccuracy (Bias) Problem';
      } else {
        qgiDiagnosis = 'Both Imprecision & Inaccuracy';
      }
    }
  }

  // Performance category classification based on Westgard & Six Sigma Benchmarks
  let performanceCategory: SixSigmaMetrics['performanceCategory'] = 'World Class (>6σ)';
  if (sigmaMetric >= 6.0) {
    performanceCategory = 'World Class (>6σ)';
  } else if (sigmaMetric >= 5.0) {
    performanceCategory = 'Excellent (5-6σ)';
  } else if (sigmaMetric >= 4.0) {
    performanceCategory = 'Good (4-5σ)';
  } else if (sigmaMetric >= 3.0) {
    performanceCategory = 'Marginal (3-4σ)';
  } else if (sigmaMetric >= 2.0) {
    performanceCategory = 'Poor (2-3σ)';
  } else {
    performanceCategory = 'Unacceptable (<2σ)';
  }

  // ISO 15189 Measurement Uncertainty (GUM / Nordtest approach)
  // u_c = sqrt( u(Rw)^2 + u(bias)^2 )
  // where u(Rw) = CV% and u(bias) = |Bias%| / sqrt(3) (rectangular distribution)
  const u_imprecision = cvPercent;
  const u_bias = Math.abs(biasPercent) / Math.sqrt(3);
  const standardUncertainty_uc = Math.sqrt(Math.pow(u_imprecision, 2) + Math.pow(u_bias, 2));
  const coverageFactor_k = 2; // 95% Confidence Interval for normal distribution
  const expandedUncertainty_U = coverageFactor_k * standardUncertainty_uc;

  return {
    analyteId: analyte.id,
    lotId: lot.id,
    sampleCount,
    observedMean,
    targetMean: lot.targetMean,
    observedSD,
    targetSD: lot.targetSD,
    cvPercent,
    biasPercent,
    totalErrorObserved,
    teaPercent,
    sigmaMetric,
    qualityGoalIndex,
    qgiDiagnosis,
    performanceCategory,
    standardUncertainty_uc,
    expandedUncertainty_U,
    coverageFactor_k,
  };
}
