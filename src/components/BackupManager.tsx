import React, { useState } from 'react';
import { Database, Download, Upload, ShieldCheck, RefreshCw, AlertTriangle, CheckCircle2, HardDrive, FileCheck } from 'lucide-react';
import { AppState, UserProfile } from '../types';

interface BackupManagerProps {
  appState: AppState;
  activeUser: UserProfile;
  onExportPQBAK: () => void;
  onRestorePQBAK: (fileContent: string, reason: string) => { success: boolean; message: string };
  onResetToDemo: () => void;
}

export const BackupManager: React.FC<BackupManagerProps> = ({
  appState,
  activeUser,
  onExportPQBAK,
  onRestorePQBAK,
  onResetToDemo,
}) => {
  const [restoreFileText, setRestoreFileText] = useState<string>('');
  const [restoreFileName, setRestoreFileName] = useState<string>('');
  const [restoreReason, setRestoreReason] = useState<string>('');
  const [restoreResult, setRestoreResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      setRestoreFileText(content);
    };
    reader.readAsText(file);
  };

  const handleExecuteRestore = () => {
    if (!restoreFileText) {
      alert('Please select a valid .pqbak backup archive.');
      return;
    }
    if (!restoreReason.trim()) {
      alert('21 CFR Part 11 Audit Requirement: You must document an authorized reason to perform a database restore.');
      return;
    }

    const result = onRestorePQBAK(restoreFileText, restoreReason);
    setRestoreResult(result);
    if (result.success) {
      setRestoreFileText('');
      setRestoreFileName('');
      setRestoreReason('');
    }
  };

  const activeRunsCount = appState.qcRuns.filter((r) => !r.isSoftDeleted).length;
  const softDeletedCount = appState.qcRuns.filter((r) => r.isSoftDeleted).length;
  const openCapasCount = appState.capaRecords.filter((c) => c.status !== 'closed').length;

  return (
    <div id="backup-manager" className="space-y-5">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-800/60 flex items-center justify-center">
            <Database className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-slate-100">Database Engine & .pqbak Backup Center</h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800/60">
                Sandboxed Offline Engine
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Zero-cloud local storage with SHA-256 cryptographic snapshot backups and disaster recovery
            </p>
          </div>
        </div>

        <button
          onClick={onExportPQBAK}
          className="px-4 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download .pqbak Backup Snapshot</span>
        </button>
      </div>

      {/* Database Telemetry & Storage Health */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Active QC Runs</div>
          <div className="text-xl font-bold font-mono text-slate-100 mt-1">{activeRunsCount}</div>
          <div className="text-[10px] text-slate-500 font-mono">{softDeletedCount} Soft-Deleted</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Analytes & Lots</div>
          <div className="text-xl font-bold font-mono text-cyan-400 mt-1">{appState.analytes.length} Analytes</div>
          <div className="text-[10px] text-slate-500 font-mono">{appState.qcLots.length} Active Control Lots</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">CAPA Incident Records</div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">{appState.capaRecords.length} Total</div>
          <div className="text-[10px] text-slate-500 font-mono">{openCapasCount} Pending Resolution</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Audit Trail Ledger</div>
          <div className="text-xl font-bold font-mono text-purple-400 mt-1">{appState.auditLogs.length} Events</div>
          <div className="text-[10px] text-slate-500 font-mono">21 CFR Part 11 Locked</div>
        </div>
      </div>

      {/* Restore & Disaster Recovery Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Restore from .pqbak */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Upload className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">Restore from .pqbak Archive</h3>
          </div>

          <p className="text-xs text-slate-300">
            Import an encrypted or checksum-validated <code className="text-cyan-400 font-mono">.pqbak</code> file. All existing state will be replaced, and the restore will be recorded in the audit trail.
          </p>

          <div className="border-2 border-dashed border-slate-800 rounded-lg p-4 text-center space-y-2 hover:border-cyan-600 transition-colors">
            <input
              type="file"
              accept=".pqbak,.json"
              onChange={handleFileUpload}
              className="block mx-auto text-xs text-slate-400 file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
            />
            {restoreFileName && (
              <div className="text-xs text-cyan-400 font-mono font-semibold">
                Loaded file: {restoreFileName}
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="font-semibold text-slate-200">
              Mandatory 21 CFR Part 11 Restore Reason:
            </label>
            <input
              type="text"
              value={restoreReason}
              onChange={(e) => setRestoreReason(e.target.value)}
              placeholder="e.g. Disaster recovery test / Restoring verified monthly QC backup."
              className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          {restoreResult && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                restoreResult.success
                  ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-800'
                  : 'bg-rose-950/50 text-rose-300 border border-rose-800'
              }`}
            >
              {restoreResult.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{restoreResult.message}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={handleExecuteRestore}
              disabled={!restoreFileText}
              className="px-4 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              Authorize & Restore Database
            </button>
          </div>
        </div>

        {/* Factory Reset & Regulatory Verification */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
              <RefreshCw className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">Factory Re-Seed & Test Fixtures</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Reset the local database to the pristine clinical dataset containing standardized Westgard violations (1-3s, 2-2s, 4-1s, 10-x, R-4s), complete with pre-seeded CAPA investigations and ISO 15189 measurement uncertainty profiles.
            </p>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1 text-xs text-slate-400">
              <div className="text-slate-300 font-semibold">Included Clinical Analytes:</div>
              <ul className="list-disc list-inside space-y-0.5 font-mono text-[11px]">
                <li>GLUC-P: Glucose (Hexokinase) - 2 Levels</li>
                <li>CHOL-T: Total Cholesterol (CHOD-PAP) - 2 Levels</li>
                <li>POT-ISE: Potassium (Ion-Selective Electrode) - 2 Levels</li>
                <li>HB-A1C: Hemoglobin A1c (HPLC) - 2 Levels</li>
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              onClick={() => {
                if (confirm('Are you sure you want to reset the database to the initial clinical test dataset?')) {
                  onResetToDemo();
                  alert('Database re-seeded with initial clinical dataset.');
                }
              }}
              className="px-4 py-2 rounded-md bg-amber-600/80 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset & Re-Seed Demo Dataset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
