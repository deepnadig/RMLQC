import React, { useMemo, useState } from 'react';
import { Analyte, QCLot, QCRun, SixSigmaMetrics } from '../types';
import { calculateSixSigmaMetrics } from '../utils/statistics';
import {
  BarChart3,
  Award,
  TrendingUp,
  HelpCircle,
  ShieldCheck,
  Zap,
  Layers,
  ArrowUpRight,
  Compass,
} from 'lucide-react';

interface SixSigmaDashboardProps {
  analytes: Analyte[];
  qcLots: QCLot[];
  allRuns: QCRun[];
  selectedAnalyteId: string;
  onSelectAnalyte: (analyteId: string) => void;
}

export const SixSigmaDashboard: React.FC<SixSigmaDashboardProps> = ({
  analytes,
  qcLots,
  allRuns,
  selectedAnalyteId,
  onSelectAnalyte,
}) => {
  const currentAnalyte = analytes.find((a) => a.id === selectedAnalyteId) || analytes[0];
  const analyteLots = qcLots.filter((l) => l.analyteId === currentAnalyte.id);
  const [selectedLotId, setSelectedLotId] = useState<string>(analyteLots[0]?.id || '');

  const currentLot = analyteLots.find((l) => l.id === selectedLotId) || analyteLots[0];

  // Compute metrics for the active lot
  const activeMetrics: SixSigmaMetrics = useMemo(() => {
    if (!currentAnalyte || !currentLot) {
      return {} as SixSigmaMetrics;
    }
    const lotRuns = allRuns.filter((r) => r.lotId === currentLot.id && !r.isSoftDeleted);
    return calculateSixSigmaMetrics(lotRuns, currentAnalyte, currentLot);
  }, [currentAnalyte, currentLot, allRuns]);

  // Compute metrics across all analytes for the comparison table
  const allAnalytesMetrics = useMemo(() => {
    return analytes.map((ana) => {
      const lots = qcLots.filter((l) => l.analyteId === ana.id);
      const primaryLot = lots[0];
      if (!primaryLot) return null;
      const runs = allRuns.filter((r) => r.lotId === primaryLot.id && !r.isSoftDeleted);
      const metrics = calculateSixSigmaMetrics(runs, ana, primaryLot);
      return {
        analyte: ana,
        lot: primaryLot,
        metrics,
      };
    }).filter(Boolean);
  }, [analytes, qcLots, allRuns]);

  // OPSpecs Normalized Method Decision Chart plotting math
  const opspecsWidth = 460;
  const opspecsHeight = 280;
  const opspecsPadding = { top: 20, right: 25, bottom: 40, left: 45 };
  const chartW = opspecsWidth - opspecsPadding.left - opspecsPadding.right;
  const chartH = opspecsHeight - opspecsPadding.top - opspecsPadding.bottom;

  // Normalized axes: X = (CV% / TEa%) * 100 [0 to 50%], Y = (|Bias%| / TEa%) * 100 [0 to 100%]
  const maxNormX = 50; // max normalized CV%
  const maxNormY = 100; // max normalized Bias%

  const normX = activeMetrics.teaPercent > 0
    ? (activeMetrics.cvPercent / activeMetrics.teaPercent) * 100
    : 0;
  const normY = activeMetrics.teaPercent > 0
    ? (Math.abs(activeMetrics.biasPercent) / activeMetrics.teaPercent) * 100
    : 0;

  const scaleNormX = (val: number) => {
    const clamped = Math.max(0, Math.min(maxNormX, val));
    return opspecsPadding.left + (clamped / maxNormX) * chartW;
  };

  const scaleNormY = (val: number) => {
    const clamped = Math.max(0, Math.min(maxNormY, val));
    return opspecsPadding.top + chartH * (1 - clamped / maxNormY);
  };

  // Six Sigma Benchmark Color
  const getSigmaBadgeClass = (category: SixSigmaMetrics['performanceCategory']) => {
    if (category.startsWith('World Class')) return 'bg-emerald-950 text-emerald-300 border-emerald-700/80';
    if (category.startsWith('Excellent')) return 'bg-teal-950 text-teal-300 border-teal-700/80';
    if (category.startsWith('Good')) return 'bg-blue-950 text-blue-300 border-blue-700/80';
    if (category.startsWith('Marginal')) return 'bg-amber-950 text-amber-300 border-amber-700/80';
    if (category.startsWith('Poor')) return 'bg-orange-950 text-orange-300 border-orange-700/80';
    return 'bg-rose-950 text-rose-300 border-rose-700/80';
  };

  return (
    <div id="six-sigma-dashboard" className="space-y-5">
      {/* Top Header & Analyte Switcher */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-teal-950 border border-teal-800/60 flex items-center justify-center">
              <Award className="w-4 h-4 text-teal-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Six Sigma Quality & ISO 15189 Metrology</h2>
              <p className="text-xs text-slate-400">Total Allowable Error Budgeting & Expanded Measurement Uncertainty</p>
            </div>
          </div>
        </div>

        {/* Analyte Selection Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {analytes.map((ana) => (
            <button
              key={ana.id}
              onClick={() => {
                onSelectAnalyte(ana.id);
                const lots = qcLots.filter((l) => l.analyteId === ana.id);
                if (lots.length > 0) setSelectedLotId(lots[0].id);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                ana.id === currentAnalyte.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              {ana.code}
            </button>
          ))}
        </div>
      </div>

      {/* Main Analytics Grid: Sigma Metric Gauge, Method Decision Chart, Measurement Uncertainty */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Six Sigma Performance & QGI (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Zap className="w-4 h-4 text-teal-400" />
              Six Sigma Performance Index
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              TEa: ±{currentAnalyte.teaPercent}% ({currentAnalyte.teaSource})
            </span>
          </div>

          {/* Sigma Metric Hero Display */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-center space-y-2">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Calculated Sigma Metric (σ)
            </div>
            <div className="flex items-baseline justify-center space-x-1">
              <span className="text-4xl font-extrabold text-slate-100 font-mono tracking-tight">
                {activeMetrics.sigmaMetric ? activeMetrics.sigmaMetric.toFixed(2) : '6.00'}
              </span>
              <span className="text-xl font-bold text-teal-400 font-mono">σ</span>
            </div>

            <div className="flex justify-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getSigmaBadgeClass(
                  activeMetrics.performanceCategory
                )}`}
              >
                <Award className="w-3.5 h-3.5" />
                {activeMetrics.performanceCategory}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 pt-1 leading-relaxed">
              Formula: <code className="text-slate-300 font-mono font-semibold">Σ = (TEa% - |Bias%|) / CV%</code> = ({activeMetrics.teaPercent}% - {Math.abs(activeMetrics.biasPercent).toFixed(2)}%) / {activeMetrics.cvPercent.toFixed(2)}%
            </p>
          </div>

          {/* Quality Goal Index (QGI) Diagnosis */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                Quality Goal Index (QGI) Root Cause
              </span>
              <span className="font-mono text-xs font-bold text-cyan-400">
                {activeMetrics.qualityGoalIndex.toFixed(2)}
              </span>
            </div>

            <div className="text-xs text-slate-300 bg-slate-900/80 p-2.5 rounded border border-slate-800">
              <div className="font-semibold text-slate-200">
                Diagnostic Assessment: <span className="text-teal-400">{activeMetrics.qgiDiagnosis}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {activeMetrics.qualityGoalIndex < 0.8
                  ? 'QGI < 0.8: Primary contributor to total error is analytical imprecision (random variance). Focus on pipette maintenance and vial reconstitution.'
                  : activeMetrics.qualityGoalIndex > 1.2
                  ? 'QGI > 1.2: Primary contributor is systematic inaccuracy (bias/shift). Perform calibration verification with fresh standards.'
                  : 'QGI 0.8 - 1.2: Both imprecision and bias are contributing equally, or method is well-controlled (>5σ).'}
              </p>
            </div>
          </div>

          {/* Level Switcher */}
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-slate-400">Target Level:</span>
            <div className="flex space-x-1">
              {analyteLots.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setSelectedLotId(l.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                    l.id === currentLot.id
                      ? 'bg-teal-600 text-white font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {l.level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Center/Right Column: Method Decision Chart (OPSpecs) & ISO 15189 Uncertainty (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Method Decision Chart (OPSpecs Plot) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-teal-400" />
                  Normalized Method Decision Chart (OPSpecs)
                </h3>
                <p className="text-[11px] text-slate-400">Allowable Total Error Boundary Plot (CV% vs Bias%)</p>
              </div>
              <span className="text-xs text-teal-400 font-mono font-bold">
                (CV: {activeMetrics.cvPercent.toFixed(2)}%, Bias: {activeMetrics.biasPercent.toFixed(2)}%)
              </span>
            </div>

            <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-2 flex justify-center">
              <svg viewBox={`0 0 ${opspecsWidth} ${opspecsHeight}`} className="w-full h-auto max-w-lg select-none">
                {/* Six Sigma Zones Lines (Normalized slopes) */}
                {/* 6 Sigma Line (Slope: Y = 100 - 6*X) */}
                <polygon
                  points={`${scaleNormX(0)},${scaleNormY(100)} ${scaleNormX(16.66)},${scaleNormY(0)} ${scaleNormX(0)},${scaleNormY(0)}`}
                  fill="#10b981"
                  fillOpacity="0.18"
                />
                {/* 5 Sigma Line */}
                <polygon
                  points={`${scaleNormX(16.66)},${scaleNormY(0)} ${scaleNormX(20)},${scaleNormY(0)} ${scaleNormX(0)},${scaleNormY(100)}`}
                  fill="#06b6d4"
                  fillOpacity="0.15"
                />
                {/* 4 Sigma Line */}
                <polygon
                  points={`${scaleNormX(20)},${scaleNormY(0)} ${scaleNormX(25)},${scaleNormY(0)} ${scaleNormX(0)},${scaleNormY(100)}`}
                  fill="#3b82f6"
                  fillOpacity="0.12"
                />
                {/* 3 Sigma Line */}
                <polygon
                  points={`${scaleNormX(25)},${scaleNormY(0)} ${scaleNormX(33.33)},${scaleNormY(0)} ${scaleNormX(0)},${scaleNormY(100)}`}
                  fill="#f59e0b"
                  fillOpacity="0.10"
                />
                {/* 2 Sigma Line */}
                <polygon
                  points={`${scaleNormX(33.33)},${scaleNormY(0)} ${scaleNormX(50)},${scaleNormY(0)} ${scaleNormX(0)},${scaleNormY(100)}`}
                  fill="#ef4444"
                  fillOpacity="0.12"
                />

                {/* Boundary Lines */}
                <line x1={scaleNormX(0)} y1={scaleNormY(100)} x2={scaleNormX(16.66)} y2={scaleNormY(0)} stroke="#10b981" strokeWidth="1.5" strokeDasharray="3 2" />
                <line x1={scaleNormX(0)} y1={scaleNormY(100)} x2={scaleNormX(20)} y2={scaleNormY(0)} stroke="#06b6d4" strokeWidth="1.2" strokeDasharray="3 2" />
                <line x1={scaleNormX(0)} y1={scaleNormY(100)} x2={scaleNormX(25)} y2={scaleNormY(0)} stroke="#3b82f6" strokeWidth="1" strokeDasharray="3 2" />
                <line x1={scaleNormX(0)} y1={scaleNormY(100)} x2={scaleNormX(33.33)} y2={scaleNormY(0)} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />
                <line x1={scaleNormX(0)} y1={scaleNormY(100)} x2={scaleNormX(50)} y2={scaleNormY(0)} stroke="#ef4444" strokeWidth="1.5" />

                {/* Zone Labels */}
                <text x={scaleNormX(5)} y={scaleNormY(15)} fill="#10b981" fontSize="9" fontWeight="bold">World Class (≥6σ)</text>
                <text x={scaleNormX(15)} y={scaleNormY(25)} fill="#06b6d4" fontSize="8">Excellent (5σ)</text>
                <text x={scaleNormX(20)} y={scaleNormY(38)} fill="#3b82f6" fontSize="8">Good (4σ)</text>
                <text x={scaleNormX(27)} y={scaleNormY(55)} fill="#f59e0b" fontSize="8">Marginal (3σ)</text>
                <text x={scaleNormX(37)} y={scaleNormY(75)} fill="#ef4444" fontSize="8">Unacceptable</text>

                {/* Operating Point of Active Analyte */}
                <circle
                  cx={scaleNormX(normX)}
                  cy={scaleNormY(normY)}
                  r="7"
                  fill="#38bdf8"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  className="animate-pulse"
                />
                <text
                  x={scaleNormX(normX) + 10}
                  y={scaleNormY(normY) - 4}
                  fill="#ffffff"
                  fontSize="10"
                  fontFamily="sans-serif"
                  fontWeight="bold"
                >
                  {currentAnalyte.code} ({activeMetrics.sigmaMetric.toFixed(1)}σ)
                </text>

                {/* Chart Axes */}
                <line x1={scaleNormX(0)} y1={scaleNormY(0)} x2={scaleNormX(maxNormX)} y2={scaleNormY(0)} stroke="#64748b" strokeWidth="1.5" />
                <line x1={scaleNormX(0)} y1={scaleNormY(0)} x2={scaleNormX(0)} y2={scaleNormY(maxNormY)} stroke="#64748b" strokeWidth="1.5" />

                {/* Axis Labels */}
                <text x={opspecsPadding.left + chartW / 2} y={opspecsHeight - 8} fill="#94a3b8" fontSize="10" textAnchor="middle">
                  Normalized Imprecision: (CV% / TEa%) × 100
                </text>
                <text
                  x={-opspecsHeight / 2}
                  y={14}
                  fill="#94a3b8"
                  fontSize="10"
                  textAnchor="middle"
                  transform="rotate(-90)"
                >
                  Normalized Inaccuracy: (|Bias%| / TEa%) × 100
                </text>
              </svg>
            </div>
          </div>

          {/* ISO 15189 Metrology Measurement Uncertainty (MU) Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                ISO 15189:2022 Measurement Uncertainty (GUM / Nordtest)
              </h3>
              <span className="text-[11px] font-mono bg-purple-950 text-purple-300 px-2 py-0.5 rounded border border-purple-800/60">
                k = 2 (95% Confidence)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Combined Uncertainty (uc):</span>
                <span className="text-base font-bold text-slate-100 font-mono">
                  ±{activeMetrics.standardUncertainty_uc.toFixed(2)}%
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  √(CV² + [Bias/√3]²)
                </span>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Expanded Uncertainty (U):</span>
                <span className="text-base font-bold text-purple-300 font-mono">
                  ±{activeMetrics.expandedUncertainty_U.toFixed(2)}%
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  U = 2 × uc (95% CI)
                </span>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Clinically Reported Result:</span>
                <span className="text-xs font-bold text-cyan-300 font-mono block mt-1">
                  x ± {(activeMetrics.expandedUncertainty_U).toFixed(1)}% ({currentAnalyte.unit})
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  ISO 15189 Clause 7.3.4
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Laboratory Multi-Analyte Benchmarking Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Complete Laboratory Quality & Sigma Benchmarking Matrix
          </h3>
          <span className="text-xs text-slate-400">All Instruments & Methods</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-medium font-mono text-[11px]">
                <th className="py-2.5 px-3">Analyte</th>
                <th className="py-2.5 px-3">Methodology</th>
                <th className="py-2.5 px-3 text-right">TEa Limit</th>
                <th className="py-2.5 px-3 text-right">Observed CV%</th>
                <th className="py-2.5 px-3 text-right">Bias %</th>
                <th className="py-2.5 px-3 text-right">Total Error</th>
                <th className="py-2.5 px-3 text-center">Sigma Metric</th>
                <th className="py-2.5 px-3 text-center">ISO 15189 U (95%)</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {allAnalytesMetrics.map((item) => {
                if (!item) return null;
                const { analyte, metrics } = item;
                const isSelected = analyte.id === currentAnalyte.id;

                return (
                  <tr
                    key={analyte.id}
                    className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-800/60' : ''
                    }`}
                    onClick={() => onSelectAnalyte(analyte.id)}
                  >
                    <td className="py-2.5 px-3 font-semibold text-slate-100">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-cyan-400 font-bold">{analyte.code}</span>
                        <span className="text-slate-300 font-sans">{analyte.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{analyte.methodology}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold">±{analyte.teaPercent}%</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">{metrics.cvPercent.toFixed(2)}%</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-medium ${
                        Math.abs(metrics.biasPercent) > 2.0 ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {metrics.biasPercent >= 0 ? `+${metrics.biasPercent.toFixed(2)}%` : `${metrics.biasPercent.toFixed(2)}%`}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                      {metrics.totalErrorObserved.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border font-mono ${getSigmaBadgeClass(
                          metrics.performanceCategory
                        )}`}
                      >
                        {metrics.sigmaMetric.toFixed(1)}σ
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-purple-300">
                      ±{metrics.expandedUncertainty_U.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAnalyte(analyte.id);
                        }}
                        className="text-cyan-400 hover:text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1 mx-auto"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
