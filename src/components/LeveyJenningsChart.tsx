import React, { useState, useMemo, useRef } from 'react';
import {
  QCRun,
  QCLot,
  Analyte,
  WestgardRule,
} from '../types';
import {
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  Maximize2,
  Filter,
  Eye,
  Trash2,
  Layers,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
} from 'lucide-react';
import { calculateMean, calculateSD, calculateCV } from '../utils/statistics';

interface LeveyJenningsChartProps {
  analyte: Analyte;
  lot: QCLot;
  allLotsForAnalyte: QCLot[];
  runs: QCRun[];
  onSelectRun: (run: QCRun) => void;
  onOpenCapa: (capaId: string) => void;
  onSoftDeleteRun: (runId: string) => void;
  onSwitchLot: (lotId: string) => void;
}

export const LeveyJenningsChart: React.FC<LeveyJenningsChartProps> = ({
  analyte,
  lot,
  allLotsForAnalyte,
  runs,
  onSelectRun,
  onOpenCapa,
  onSoftDeleteRun,
  onSwitchLot,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<QCRun | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<QCRun | null>(null);
  const [runWindowSize, setRunWindowSize] = useState<number>(40);
  const [highlightedRule, setHighlightedRule] = useState<WestgardRule | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'concentration' | 'z-score'>('concentration');

  // Filter active runs (not soft-deleted)
  const activeRuns = useMemo(() => {
    return runs.filter((r) => !r.isSoftDeleted);
  }, [runs]);

  // Sliced runs according to view window
  const visibleRuns = useMemo(() => {
    if (activeRuns.length <= runWindowSize) return activeRuns;
    return activeRuns.slice(activeRuns.length - runWindowSize);
  }, [activeRuns, runWindowSize]);

  // Real-time dynamic statistical computations
  const stats = useMemo(() => {
    const values = visibleRuns.map((r) => r.value);
    const obsMean = calculateMean(values);
    const obsSD = visibleRuns.length >= 2 ? calculateSD(values, obsMean) : lot.targetSD;
    const obsCV = calculateCV(obsMean, obsSD);
    const bias = ((obsMean - lot.targetMean) / lot.targetMean) * 100;
    const violations = visibleRuns.filter((r) => r.westgard.isViolation).length;
    const warnings = visibleRuns.filter((r) => r.westgard.isWarning).length;
    const accepted = visibleRuns.filter((r) => r.status === 'accepted').length;
    const controlRate = visibleRuns.length > 0 ? (accepted / visibleRuns.length) * 100 : 100;

    return {
      obsMean,
      obsSD,
      obsCV,
      bias,
      violations,
      warnings,
      accepted,
      controlRate,
      count: visibleRuns.length,
    };
  }, [visibleRuns, lot]);

  // Chart dimensions & plotting math
  const width = 860;
  const height = 360;
  const padding = { top: 30, right: 40, bottom: 45, left: 65 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  // Limits
  const mean = viewMode === 'concentration' ? lot.targetMean : 0;
  const sd = viewMode === 'concentration' ? lot.targetSD : 1;
  const maxZ = 4.2; // Maximum visible Z-score limit
  const minZ = -4.2;

  const getYVal = (zScore: number) => {
    if (viewMode === 'concentration') {
      return mean + zScore * sd;
    }
    return zScore;
  };

  const scaleY = (z: number) => {
    const clampedZ = Math.max(minZ, Math.min(maxZ, z));
    const normalized = (clampedZ - minZ) / (maxZ - minZ);
    return padding.top + plotHeight * (1 - normalized);
  };

  const scaleX = (index: number, total: number) => {
    if (total <= 1) return padding.left + plotWidth / 2;
    return padding.left + (index / (total - 1)) * plotWidth;
  };

  // Generate sequence highlight clusters for multi-run rules
  const sequenceClusters = useMemo(() => {
    const clusters: Array<{
      rule: WestgardRule;
      indices: number[];
      errorType: string;
      color: string;
    }> = [];

    visibleRuns.forEach((run, visibleIdx) => {
      if (run.westgard.isViolation && run.westgard.pointsInvolved && run.westgard.pointsInvolved.length > 1) {
        // Calculate offset relative to visible slice
        const totalActive = activeRuns.length;
        const sliceStart = Math.max(0, totalActive - runWindowSize);

        const involvedVisibleIndices = run.westgard.pointsInvolved
          .map((globalIdx) => globalIdx - sliceStart)
          .filter((idx) => idx >= 0 && idx < visibleRuns.length);

        if (involvedVisibleIndices.length > 1) {
          run.westgard.triggeredRules.forEach((rule) => {
            if (highlightedRule === 'ALL' || highlightedRule === rule) {
              clusters.push({
                rule,
                indices: involvedVisibleIndices,
                errorType: run.westgard.errorType,
                color: rule === '10_x' || rule === '4_1s' ? '#f59e0b' : '#ef4444',
              });
            }
          });
        }
      }
    });

    return clusters;
  }, [visibleRuns, activeRuns, runWindowSize, highlightedRule]);

  return (
    <div id="levey-jennings-container" className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
      {/* Top Header & Analyte / Lot Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-base font-bold text-slate-100">{analyte.name}</h2>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-mono">
              {analyte.code}
            </span>
            <span className="text-xs text-slate-400">({analyte.methodology})</span>
          </div>
          <div className="flex items-center space-x-2 mt-1 text-xs text-slate-400">
            <span>Regulatory Limit TEa:</span>
            <span className="font-semibold text-slate-200">±{analyte.teaPercent}%</span>
            <span className="text-slate-500">({analyte.teaSource})</span>
            <span className="text-slate-600">•</span>
            <span>Decision Matrix:</span>
            <span className="text-slate-300">{lot.matrix}</span>
          </div>
        </div>

        {/* Level / Lot Switcher Tabs */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-medium">Control Lot:</span>
          <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            {allLotsForAnalyte.map((l) => (
              <button
                key={l.id}
                onClick={() => onSwitchLot(l.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  l.id === lot.id
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {l.level} ({l.targetMean} {analyte.unit})
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800 ml-2">
            <button
              onClick={() => setViewMode('concentration')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                viewMode === 'concentration'
                  ? 'bg-slate-800 text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Show exact concentration values on Y-axis"
            >
              {analyte.unit}
            </button>
            <button
              onClick={() => setViewMode('z-score')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                viewMode === 'z-score'
                  ? 'bg-slate-800 text-cyan-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Show normalized Z-scores (SD units)"
            >
              Z-Score (σ)
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Statistical Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Target Mean (x̄)</div>
          <div className="text-sm font-bold text-slate-100 font-mono mt-0.5">
            {lot.targetMean.toFixed(2)} <span className="text-[11px] text-slate-400 font-sans">{analyte.unit}</span>
          </div>
          <div className="text-[10px] text-slate-400">Obs: {stats.obsMean.toFixed(2)}</div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Standard Dev (1σ)</div>
          <div className="text-sm font-bold text-slate-100 font-mono mt-0.5">
            ±{lot.targetSD.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-400">Obs: ±{stats.obsSD.toFixed(2)}</div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Coefficient of Var</div>
          <div className="text-sm font-bold font-mono mt-0.5 text-cyan-400">
            {stats.obsCV.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-400">Target: {lot.targetCV.toFixed(2)}%</div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Dynamic Bias %</div>
          <div
            className={`text-sm font-bold font-mono mt-0.5 ${
              Math.abs(stats.bias) > 2.0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {stats.bias >= 0 ? `+${stats.bias.toFixed(2)}%` : `${stats.bias.toFixed(2)}%`}
          </div>
          <div className="text-[10px] text-slate-400">vs Target Mean</div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Westgard Status</div>
          <div className="flex items-center space-x-1 mt-0.5">
            {stats.violations > 0 ? (
              <span className="text-sm font-bold text-rose-400 font-mono flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {stats.violations} Rejected
              </span>
            ) : stats.warnings > 0 ? (
              <span className="text-sm font-bold text-amber-400 font-mono flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {stats.warnings} Warning
              </span>
            ) : (
              <span className="text-sm font-bold text-emerald-400 font-mono flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                In Control
              </span>
            )}
          </div>
          <div className="text-[10px] text-slate-400">{stats.count} Runs in Series</div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400 uppercase tracking-wider">Control Rate</div>
          <div className="text-sm font-bold font-mono mt-0.5 text-emerald-400">
            {stats.controlRate.toFixed(1)}%
          </div>
          <div className="text-[10px] text-slate-400">Target: &gt;95.0%</div>
        </div>
      </div>

      {/* Main Interactive Chart Canvas Area */}
      <div className="relative bg-slate-950 border border-slate-800/90 rounded-lg p-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          style={{ minWidth: '700px' }}
        >
          <defs>
            {/* Shaded standard deviation zones */}
            <linearGradient id="zone-green" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.10" />
            </linearGradient>
            <linearGradient id="zone-yellow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="zone-red" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          {/* Shaded SD Background Zones */}
          {/* +3SD to +2SD (Amber / Red warning zone) */}
          <rect
            x={padding.left}
            y={scaleY(3)}
            width={plotWidth}
            height={scaleY(2) - scaleY(3)}
            fill="url(#zone-red)"
          />
          {/* +2SD to +1SD (Yellow warning zone) */}
          <rect
            x={padding.left}
            y={scaleY(2)}
            width={plotWidth}
            height={scaleY(1) - scaleY(2)}
            fill="url(#zone-yellow)"
          />
          {/* +1SD to -1SD (Green Optimal Zone) */}
          <rect
            x={padding.left}
            y={scaleY(1)}
            width={plotWidth}
            height={scaleY(-1) - scaleY(1)}
            fill="url(#zone-green)"
          />
          {/* -1SD to -2SD (Yellow warning zone) */}
          <rect
            x={padding.left}
            y={scaleY(-1)}
            width={plotWidth}
            height={scaleY(-2) - scaleY(-1)}
            fill="url(#zone-yellow)"
          />
          {/* -2SD to -3SD (Amber / Red warning zone) */}
          <rect
            x={padding.left}
            y={scaleY(-2)}
            width={plotWidth}
            height={scaleY(-3) - scaleY(-2)}
            fill="url(#zone-red)"
          />

          {/* Horizontal Levey-Jennings Reference Lines */}
          {/* +3SD (Rejection Limit - Crimson) */}
          <line
            x1={padding.left}
            y1={scaleY(3)}
            x2={padding.left + plotWidth}
            y2={scaleY(3)}
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text
            x={padding.left - 8}
            y={scaleY(3) + 4}
            fill="#ef4444"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
            fontWeight="bold"
          >
            +3SD ({getYVal(3).toFixed(1)})
          </text>

          {/* +2SD (Warning Limit - Amber) */}
          <line
            x1={padding.left}
            y1={scaleY(2)}
            x2={padding.left + plotWidth}
            y2={scaleY(2)}
            stroke="#f59e0b"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <text
            x={padding.left - 8}
            y={scaleY(2) + 4}
            fill="#f59e0b"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            +2SD ({getYVal(2).toFixed(1)})
          </text>

          {/* +1SD (Subtle Gray) */}
          <line
            x1={padding.left}
            y1={scaleY(1)}
            x2={padding.left + plotWidth}
            y2={scaleY(1)}
            stroke="#475569"
            strokeWidth="0.8"
            strokeDasharray="2 2"
          />
          <text
            x={padding.left - 8}
            y={scaleY(1) + 4}
            fill="#64748b"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            +1SD ({getYVal(1).toFixed(1)})
          </text>

          {/* Mean (x̄) Center Line (Bold Teal/Emerald) */}
          <line
            x1={padding.left}
            y1={scaleY(0)}
            x2={padding.left + plotWidth}
            y2={scaleY(0)}
            stroke="#06b6d4"
            strokeWidth="2"
          />
          <text
            x={padding.left - 8}
            y={scaleY(0) + 4}
            fill="#06b6d4"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
            fontWeight="bold"
          >
            x̄ ({getYVal(0).toFixed(1)})
          </text>

          {/* -1SD */}
          <line
            x1={padding.left}
            y1={scaleY(-1)}
            x2={padding.left + plotWidth}
            y2={scaleY(-1)}
            stroke="#475569"
            strokeWidth="0.8"
            strokeDasharray="2 2"
          />
          <text
            x={padding.left - 8}
            y={scaleY(-1) + 4}
            fill="#64748b"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            -1SD ({getYVal(-1).toFixed(1)})
          </text>

          {/* -2SD */}
          <line
            x1={padding.left}
            y1={scaleY(-2)}
            x2={padding.left + plotWidth}
            y2={scaleY(-2)}
            stroke="#f59e0b"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <text
            x={padding.left - 8}
            y={scaleY(-2) + 4}
            fill="#f59e0b"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
          >
            -2SD ({getYVal(-2).toFixed(1)})
          </text>

          {/* -3SD */}
          <line
            x1={padding.left}
            y1={scaleY(-3)}
            x2={padding.left + plotWidth}
            y2={scaleY(-3)}
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text
            x={padding.left - 8}
            y={scaleY(-3) + 4}
            fill="#ef4444"
            fontSize="10"
            fontFamily="monospace"
            textAnchor="end"
            fontWeight="bold"
          >
            -3SD ({getYVal(-3).toFixed(1)})
          </text>

          {/* Sequence Violation Overlays (Shaded boundary halos for multi-run rules like 10_x, 4_1s, 2_2s) */}
          {sequenceClusters.map((cluster, cIdx) => {
            const points = cluster.indices.map((idx) => ({
              x: scaleX(idx, visibleRuns.length),
              y: scaleY(visibleRuns[idx].zScore),
            }));

            if (points.length < 2) return null;

            const minX = Math.min(...points.map((p) => p.x)) - 8;
            const maxX = Math.max(...points.map((p) => p.x)) + 8;
            const minY = Math.min(...points.map((p) => p.y)) - 8;
            const maxY = Math.max(...points.map((p) => p.y)) + 8;

            return (
              <g key={`cluster-${cIdx}`} className="animate-pulse opacity-90">
                <rect
                  x={minX}
                  y={minY}
                  width={maxX - minX}
                  height={maxY - minY}
                  rx="6"
                  fill={cluster.color}
                  fillOpacity="0.15"
                  stroke={cluster.color}
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <text
                  x={minX + 4}
                  y={minY - 4}
                  fill={cluster.color}
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  Westgard {cluster.rule} ({cluster.errorType})
                </text>
              </g>
            );
          })}

          {/* Continuous Trend Line Connecting Observed Points */}
          {visibleRuns.length > 1 && (
            <path
              d={visibleRuns
                .map((r, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(i, visibleRuns.length)} ${scaleY(r.zScore)}`)
                .join(' ')}
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Plotted QC Run Points */}
          {visibleRuns.map((run, i) => {
            const cx = scaleX(i, visibleRuns.length);
            const cy = scaleY(run.zScore);
            const isViolation = run.westgard.isViolation;
            const isWarning = run.westgard.isWarning;

            let pointColor = '#10b981'; // Green (accepted)
            if (isViolation) pointColor = '#ef4444'; // Red (rejected)
            else if (isWarning) pointColor = '#f59e0b'; // Amber (warning)

            return (
              <g key={run.id} className="cursor-pointer transition-transform">
                {/* Outer halo if violation */}
                {isViolation && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="8"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    className="animate-ping opacity-75"
                  />
                )}

                {/* Point circle */}
                <circle
                  id={`qc-point-${run.runNumber}`}
                  cx={cx}
                  cy={cy}
                  r={hoveredPoint?.id === run.id || selectedPoint?.id === run.id ? 6.5 : 4.5}
                  fill={pointColor}
                  stroke="#0f172a"
                  strokeWidth="2"
                  onMouseEnter={(e) => {
                    setHoveredPoint(run);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoverPos({ x: rect.left, y: rect.top });
                  }}
                  onMouseLeave={() => setHoveredPoint(null)}
                  onClick={() => {
                    setSelectedPoint(run);
                    onSelectRun(run);
                  }}
                />

                {/* Run index tick on X-axis */}
                <text
                  x={cx}
                  y={height - padding.bottom + 16}
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  #{run.runNumber}
                </text>
              </g>
            );
          })}

          {/* X Axis Label */}
          <text
            x={padding.left + plotWidth / 2}
            y={height - 8}
            fill="#64748b"
            fontSize="11"
            fontFamily="sans-serif"
            textAnchor="middle"
          >
            Analytical QC Run Sequence (Chronological)
          </text>
        </svg>

        {/* Floating Tooltip upon Point Hover */}
        {hoveredPoint && (
          <div className="absolute top-3 right-3 bg-slate-900/95 border border-slate-700 rounded-lg p-3 shadow-2xl backdrop-blur-sm text-xs space-y-1.5 z-20 pointer-events-none max-w-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1">
              <span className="font-bold text-slate-200">Run #{hoveredPoint.runNumber}</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  hoveredPoint.westgard.isViolation
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : hoveredPoint.westgard.isWarning
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {hoveredPoint.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-slate-300 font-mono">
              <div>
                Value: <span className="font-bold text-white">{hoveredPoint.value} {analyte.unit}</span>
              </div>
              <div>
                Z-Score: <span className="font-bold text-cyan-400">{hoveredPoint.zScore > 0 ? `+${hoveredPoint.zScore}` : hoveredPoint.zScore}σ</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400">
              Operator: <span className="text-slate-200 font-sans">{hoveredPoint.operatorName}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Time: {new Date(hoveredPoint.timestamp).toLocaleString()}
            </div>

            {hoveredPoint.westgard.triggeredRules.length > 0 && (
              <div className="text-[11px] text-rose-400 font-semibold border-t border-slate-800/80 pt-1">
                Violations: {hoveredPoint.westgard.triggeredRules.join(', ')} ({hoveredPoint.westgard.errorType})
              </div>
            )}

            {hoveredPoint.capaId && (
              <div className="text-[10px] text-amber-400 font-mono">
                Linked CAPA Ticket: #{hoveredPoint.capaId}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chart Control Bar: Window Size, Rule Highlight Filter, Selected Point Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 pt-1">
        {/* Sequence Highlight Filter */}
        <div className="flex items-center space-x-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span>Highlight Rule Overlay:</span>
          <select
            id="rule-highlight-select"
            value={highlightedRule}
            onChange={(e) => setHighlightedRule(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
          >
            <option value="ALL">All Active Violations</option>
            <option value="1_3s">1-3s (Random Error)</option>
            <option value="2_2s">2-2s (Systematic Error)</option>
            <option value="R_4s">R-4s (Span ≥ 4SD)</option>
            <option value="4_1s">4-1s (Systematic Shift)</option>
            <option value="10_x">10-x (Mean Shift)</option>
            <option value="7_T">7-T (Trend)</option>
          </select>
        </div>

        {/* Run Window Size Selector */}
        <div className="flex items-center space-x-2">
          <span>Display Range:</span>
          <div className="flex rounded bg-slate-950 border border-slate-800 p-0.5">
            {[20, 40, 60, 100].map((size) => (
              <button
                key={size}
                onClick={() => setRunWindowSize(size)}
                className={`px-2 py-0.5 text-xs rounded transition-colors cursor-pointer ${
                  runWindowSize === size
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Last {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Run Deep Inspection Panel */}
      {selectedPoint && (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-slate-100 text-sm">
                Run #{selectedPoint.runNumber} Deep Inspection
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  selectedPoint.westgard.isViolation
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : selectedPoint.westgard.isWarning
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {selectedPoint.status.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              {selectedPoint.capaId && (
                <button
                  onClick={() => onOpenCapa(selectedPoint.capaId!)}
                  className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Open Linked CAPA</span>
                </button>
              )}

              <button
                onClick={() => onSoftDeleteRun(selectedPoint.id)}
                className="px-2.5 py-1 rounded bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                title="Soft-delete this run with 21 CFR Part 11 audit reason"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Soft-Delete</span>
              </button>

              <button
                onClick={() => setSelectedPoint(null)}
                className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-400 block">Analytical Observation:</span>
              <span className="text-slate-200 font-bold font-mono text-sm">
                {selectedPoint.value} {analyte.unit} (Z = {selectedPoint.zScore > 0 ? `+${selectedPoint.zScore}` : selectedPoint.zScore}σ)
              </span>
              <span className="text-slate-400 block mt-1">
                Target: {lot.targetMean} ± {lot.targetSD} (CV {lot.targetCV}%)
              </span>
            </div>

            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-400 block">Operator & Chain of Custody:</span>
              <span className="text-slate-200 font-medium block">{selectedPoint.operatorName}</span>
              <span className="text-slate-400 font-mono text-[11px]">
                {new Date(selectedPoint.timestamp).toLocaleString()}
              </span>
            </div>

            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-400 block">Westgard Multi-Rule Evaluation:</span>
              <span className="text-slate-200 font-semibold block">
                {selectedPoint.westgard.triggeredRules.length > 0
                  ? selectedPoint.westgard.triggeredRules.join(', ')
                  : 'All Rules Passed (In Control)'}
              </span>
              <span className="text-slate-400 text-[11px]">
                {selectedPoint.westgard.summary}
              </span>
            </div>
          </div>

          {selectedPoint.comment && (
            <div className="text-xs text-slate-300 bg-slate-900 p-2 rounded border border-slate-800/80">
              <span className="font-semibold text-slate-400">Technician Note: </span>
              {selectedPoint.comment}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
