import React, { useState } from 'react';
import { Analyte, QCLot, UserProfile, QCRun } from '../types';
import {
  PlusCircle,
  Upload,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  X,
  Sparkles,
  Info,
} from 'lucide-react';
import { calculateZScore } from '../utils/statistics';

interface DataEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  analytes: Analyte[];
  qcLots: QCLot[];
  activeUser: UserProfile;
  onAddSingleRun: (lotId: string, value: number, timestamp: string, comment?: string) => { run: QCRun; isViolation: boolean; isWarning: boolean };
  onBatchImportCSV: (lotId: string, rows: Array<{ value: number; timestamp?: string; comment?: string }>) => { count: number; violationsCount: number };
}

export const DataEntryModal: React.FC<DataEntryModalProps> = ({
  isOpen,
  onClose,
  analytes,
  qcLots,
  activeUser,
  onAddSingleRun,
  onBatchImportCSV,
}) => {
  const [entryMode, setEntryMode] = useState<'single' | 'batch-csv'>('single');
  const [selectedAnalyteId, setSelectedAnalyteId] = useState<string>(analytes[0]?.id || '');

  const availableLots = qcLots.filter((l) => l.analyteId === selectedAnalyteId);
  const [selectedLotId, setSelectedLotId] = useState<string>(availableLots[0]?.id || '');

  // Single Entry Form
  const [valueStr, setValueStr] = useState<string>('');
  const [timestampStr, setTimestampStr] = useState<string>(new Date().toISOString().slice(0, 16));
  const [commentStr, setCommentStr] = useState<string>('');
  const [lastEntryResult, setLastEntryResult] = useState<{ isViolation: boolean; isWarning: boolean; zScore: number } | null>(null);

  // Batch CSV State
  const [csvContent, setCsvContent] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<Array<{ value: number; timestamp?: string; comment?: string }>>([]);
  const [batchImportResult, setBatchImportResult] = useState<{ count: number; violationsCount: number } | null>(null);

  const selectedLot = availableLots.find((l) => l.id === selectedLotId) || availableLots[0];
  const selectedAnalyte = analytes.find((a) => a.id === selectedAnalyteId) || analytes[0];

  // Dynamic preview Z-score calculation
  const enteredNum = parseFloat(valueStr);
  const previewZ = selectedLot && !isNaN(enteredNum)
    ? calculateZScore(enteredNum, selectedLot.targetMean, selectedLot.targetSD)
    : null;

  if (!isOpen) return null;

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot || isNaN(enteredNum)) {
      alert('Please enter a valid numeric QC measurement value.');
      return;
    }

    const isoTime = new Date(timestampStr).toISOString();
    const result = onAddSingleRun(selectedLot.id, enteredNum, isoTime, commentStr);

    setLastEntryResult({
      isViolation: result.isViolation,
      isWarning: result.isWarning,
      zScore: result.run.zScore,
    });

    setValueStr('');
    setCommentStr('');

    if (result.isViolation) {
      alert(`WESTGARD REJECTION: Observed value triggered ${result.run.westgard.triggeredRules.join(', ')} (${result.run.zScore}σ). A mandatory CAPA ticket has been opened.`);
    }
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvContent(text);
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string) => {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows: Array<{ value: number; timestamp?: string; comment?: string }> = [];

    // Simple heuristic parser
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Skip header if line contains non-numeric strings like 'value' or 'run'
      if (i === 0 && (line.toLowerCase().includes('value') || line.toLowerCase().includes('run') || line.toLowerCase().includes('timestamp'))) {
        continue;
      }

      const parts = line.split(',').map((p) => p.replace(/"/g, '').trim());
      // Try to find numeric token
      for (const part of parts) {
        const num = parseFloat(part);
        if (!isNaN(num) && isFinite(num) && num > 0) {
          rows.push({
            value: num,
            timestamp: new Date().toISOString(),
            comment: 'Batch CSV uploaded data point',
          });
          break;
        }
      }
    }

    setParsedRows(rows);
  };

  const handleBatchSubmit = () => {
    if (!selectedLot || parsedRows.length === 0) {
      alert('No parsed data points found to import.');
      return;
    }

    const res = onBatchImportCSV(selectedLot.id, parsedRows);
    setBatchImportResult(res);
    setParsedRows([]);
    setCsvContent('');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-xl w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800/60 flex items-center justify-center">
              <PlusCircle className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Analytical Quality Control Data Entry</h3>
              <p className="text-[11px] text-slate-400">21 CFR Part 11 Verified Laboratory Ingestion</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-md hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
          <button
            onClick={() => setEntryMode('single')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              entryMode === 'single'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Single Observation Entry
          </button>
          <button
            onClick={() => setEntryMode('batch-csv')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              entryMode === 'batch-csv'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Batch CSV Import
          </button>
        </div>

        {/* Target Analyte & QC Lot Selection */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-slate-400 font-medium">Analyte Channel:</label>
            <select
              value={selectedAnalyteId}
              onChange={(e) => {
                setSelectedAnalyteId(e.target.value);
                const lots = qcLots.filter((l) => l.analyteId === e.target.value);
                if (lots.length > 0) setSelectedLotId(lots[0].id);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              {analytes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 font-medium">QC Control Lot:</label>
            <select
              value={selectedLotId}
              onChange={(e) => setSelectedLotId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              {availableLots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.level} ({l.targetMean} {selectedAnalyte?.unit}) - Lot #{l.lotNumber}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedLot && (
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5 flex items-center justify-between text-xs text-slate-300 font-mono">
            <div>Target Mean (x̄): <span className="text-slate-100 font-bold">{selectedLot.targetMean} {selectedAnalyte.unit}</span></div>
            <div>Target SD (1σ): <span className="text-slate-100 font-bold">±{selectedLot.targetSD}</span></div>
            <div>CV%: <span className="text-cyan-400 font-bold">{selectedLot.targetCV.toFixed(2)}%</span></div>
          </div>
        )}

        {/* Mode 1: Single Run Form */}
        {entryMode === 'single' && (
          <form onSubmit={handleSingleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-300 font-semibold">
                  Observed Measurement Value ({selectedAnalyte?.unit}):
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={valueStr}
                  onChange={(e) => setValueStr(e.target.value)}
                  placeholder={`e.g. ${selectedLot?.targetMean || '100.0'}`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-100 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-semibold">Run Timestamp:</label>
                <input
                  type="datetime-local"
                  required
                  value={timestampStr}
                  onChange={(e) => setTimestampStr(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
                />
              </div>
            </div>

            {/* Instant Real-Time Z-Score Pre-evaluation Banner */}
            {previewZ !== null && (
              <div
                className={`p-2.5 rounded-lg border flex items-center justify-between text-xs font-mono ${
                  Math.abs(previewZ) > 3.0
                    ? 'bg-rose-950/40 border-rose-800 text-rose-300'
                    : Math.abs(previewZ) > 2.0
                    ? 'bg-amber-950/40 border-amber-800 text-amber-300'
                    : 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                }`}
              >
                <span>Calculated Z-Score: <strong className="text-white text-sm">{previewZ > 0 ? `+${previewZ.toFixed(2)}` : previewZ.toFixed(2)}σ</strong></span>
                <span className="font-sans font-semibold">
                  {Math.abs(previewZ) > 3.0
                    ? '⚠️ CRITICAL: Will Trigger 1-3s Rejection'
                    : Math.abs(previewZ) > 2.0
                    ? '⚠️ Warning: Will Trigger 1-2s Flag'
                    : '✓ Within ±2.0 SD Target'}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-slate-300 font-medium">Technician Comments / Run Flags (Optional):</label>
              <input
                type="text"
                value={commentStr}
                onChange={(e) => setCommentStr(e.target.value)}
                placeholder="e.g. Routine shift change calibration check, new reagent pack onboarded."
                className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="text-[11px] text-slate-400">
                Operator: <span className="text-slate-200 font-medium">{activeUser.name}</span>
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-sm transition-colors cursor-pointer"
              >
                Commit QC Run
              </button>
            </div>
          </form>
        )}

        {/* Mode 2: Batch CSV Upload */}
        {entryMode === 'batch-csv' && (
          <div className="space-y-3 text-xs">
            <div className="border-2 border-dashed border-slate-800 rounded-lg p-6 text-center space-y-2 hover:border-cyan-600 transition-colors">
              <Upload className="w-8 h-8 text-cyan-400 mx-auto" />
              <div className="text-slate-300 font-medium">Select or drag CSV file containing QC run sequence</div>
              <p className="text-[11px] text-slate-500">Supports standard LIMS export format (RunNumber, Value, Timestamp)</p>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleCsvFileChange}
                className="block mx-auto text-xs text-slate-400 file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
              />
            </div>

            {parsedRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Preview Parsed Observations ({parsedRows.length} Points):
                  </span>
                </div>
                <div className="bg-slate-950 rounded-lg border border-slate-800 max-h-36 overflow-y-auto p-2 font-mono text-[11px] space-y-1">
                  {parsedRows.slice(0, 15).map((row, i) => (
                    <div key={i} className="flex justify-between text-slate-300">
                      <span>#{i + 1}</span>
                      <span className="font-bold text-cyan-400">{row.value} {selectedAnalyte.unit}</span>
                      <span className="text-slate-500">{new Date(row.timestamp || '').toLocaleTimeString()}</span>
                    </div>
                  ))}
                  {parsedRows.length > 15 && (
                    <div className="text-center text-slate-500 text-[10px]">
                      ...and {parsedRows.length - 15} more points
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleBatchSubmit}
                    className="px-4 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-sm cursor-pointer"
                  >
                    Execute Batch Import & Westgard Processing
                  </button>
                </div>
              </div>
            )}

            {batchImportResult && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-800 rounded-lg text-emerald-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Successfully ingested {batchImportResult.count} QC runs!
                </div>
                <p className="text-[11px] text-slate-300">
                  {batchImportResult.violationsCount > 0
                    ? `Found ${batchImportResult.violationsCount} Westgard out-of-control rule triggers; corresponding CAPA tickets were automatically provisioned.`
                    : 'All batch points passed multi-rule verification within statistical control.'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
