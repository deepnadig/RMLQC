import React, { useState } from 'react';
import { CAPARecord, UserProfile, RootCauseCategory } from '../types';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  FileCheck2,
  UserCheck,
  Send,
  PlusCircle,
  Filter,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface CAPAManagerProps {
  capas: CAPARecord[];
  activeUser: UserProfile;
  onUpdateCapa: (capa: CAPARecord, reason: string) => void;
  onSignOffCapa: (capaId: string, pin: string, investigationNotes: string) => { success: boolean; message: string };
  selectedCapaId?: string;
  onSelectCapa: (capaId: string | null) => void;
}

const ROOT_CAUSE_LABELS: Record<RootCauseCategory, string> = {
  calibration_drift: 'Calibration / Standard Curve Drift',
  reagent_lot_degradation: 'Reagent Pack / Lot Expiration or Degradation',
  control_reconstitution_error: 'Control Material Reconstitution / Pipetting Bubble',
  pipetting_dilution_error: 'Pipette / Dilution Volume Imprecision',
  instrument_optics_hardware: 'Analyzer Hardware, Optical Lamp, or ISE Electrode',
  temperature_environmental: 'Incubation / Ambient Temperature Fluctuation',
  operator_technique: 'Operator Technique / SOP Deviation',
  maintenance_overdue: 'Preventative Maintenance Overdue',
  other: 'Other Systemic / Unknown Anomaly',
};

export const CAPAManager: React.FC<CAPAManagerProps> = ({
  capas,
  activeUser,
  onUpdateCapa,
  onSignOffCapa,
  selectedCapaId,
  onSelectCapa,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'details' | 'ai-assistant'>('details');

  // Currently inspected CAPA
  const selectedCapa = capas.find((c) => c.id === selectedCapaId) || (capas.length > 0 ? capas[0] : null);

  // Edit fields
  const [editForm, setEditForm] = useState<{
    rootCauseCategory: RootCauseCategory;
    rootCauseDetails: string;
    immediateCorrection: string;
    preventiveAction: string;
    verificationValue: string;
  }>({
    rootCauseCategory: selectedCapa?.rootCauseCategory || 'calibration_drift',
    rootCauseDetails: selectedCapa?.rootCauseDetails || '',
    immediateCorrection: selectedCapa?.immediateCorrection || '',
    preventiveAction: selectedCapa?.preventiveAction || '',
    verificationValue: selectedCapa?.verificationValue?.toString() || '',
  });

  // Sign-off Modal
  const [showSignOffModal, setShowSignOffModal] = useState(false);
  const [signaturePin, setSignaturePin] = useState('');
  const [signOffNotes, setSignOffNotes] = useState('');
  const [signOffError, setSignOffError] = useState('');

  // AI RCA Diagnostics state
  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<any | null>(null);

  // Filtered list
  const filteredCapas = capas.filter((c) => {
    if (filterStatus === 'ALL') return true;
    return c.status === filterStatus;
  });

  // Sync form when selected CAPA changes
  React.useEffect(() => {
    if (selectedCapa) {
      setEditForm({
        rootCauseCategory: selectedCapa.rootCauseCategory,
        rootCauseDetails: selectedCapa.rootCauseDetails,
        immediateCorrection: selectedCapa.immediateCorrection,
        preventiveAction: selectedCapa.preventiveAction,
        verificationValue: selectedCapa.verificationValue?.toString() || '',
      });
      setAiSuggestions(
        selectedCapa.aiTroubleshootingAdvice
          ? { rootCauseHypotheses: selectedCapa.aiTroubleshootingAdvice.map((a) => ({ category: 'Advice', explanation: a, recommendedActions: [] })) }
          : null
      );
    }
  }, [selectedCapaId, selectedCapa]);

  const handleSaveCAPA = () => {
    if (!selectedCapa) return;
    const updated: CAPARecord = {
      ...selectedCapa,
      rootCauseCategory: editForm.rootCauseCategory,
      rootCauseDetails: editForm.rootCauseDetails,
      immediateCorrection: editForm.immediateCorrection,
      preventiveAction: editForm.preventiveAction,
      verificationValue: editForm.verificationValue ? parseFloat(editForm.verificationValue) : undefined,
      status: selectedCapa.status === 'closed' ? 'closed' : 'correction_applied',
      updatedAt: new Date().toISOString(),
    };
    onUpdateCapa(updated, `Updated CAPA investigation & corrective actions by ${activeUser.name}`);
    alert('CAPA record updated and logged to audit trail.');
  };

  const handleTriggerAI = async () => {
    if (!selectedCapa) return;
    setIsAnalyzingAI(true);
    try {
      const res = await fetch('/api/gemini/analyze-rca', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analyteName: selectedCapa.analyteName,
          level: selectedCapa.level,
          violatedRules: selectedCapa.violatedRules,
          currentValue: selectedCapa.qcValue,
          targetMean: selectedCapa.targetMean,
          targetSD: selectedCapa.targetSD,
          zScore: selectedCapa.zScore,
          observedPattern: selectedCapa.errorType,
        }),
      });

      const data = await res.json();
      setAiSuggestions(data);

      if (data.immediateCorrection && !editForm.immediateCorrection) {
        setEditForm((prev) => ({
          ...prev,
          immediateCorrection: data.immediateCorrection,
          preventiveAction: data.preventiveAction || prev.preventiveAction,
        }));
      }
    } catch (err) {
      console.error('AI RCA request failed:', err);
    } finally {
      setIsAnalyzingAI(false);
    }
  };

  const handlePerformSignOff = () => {
    if (!selectedCapa) return;
    setSignOffError('');
    const res = onSignOffCapa(selectedCapa.id, signaturePin, signOffNotes);
    if (!res.success) {
      setSignOffError(res.message);
    } else {
      setShowSignOffModal(false);
      setSignaturePin('');
      setSignOffNotes('');
      alert(res.message);
    }
  };

  return (
    <div id="capa-manager" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column: CAPA Ticket Directory (4 cols) */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3 flex flex-col h-[740px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-amber-950 border border-amber-800/60 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">CAPA Registry</h3>
              <p className="text-[11px] text-slate-400">Westgard Corrective Action Logs</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-slate-800 text-slate-300">
            {capas.length} Total
          </span>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center space-x-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
          >
            <option value="ALL">All Statuses ({capas.length})</option>
            <option value="open">Open / Action Required</option>
            <option value="correction_applied">Correction Applied</option>
            <option value="closed">Closed & Signed Off</option>
          </select>
        </div>

        {/* Ticket List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredCapas.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No CAPA tickets match selected filter.
            </div>
          ) : (
            filteredCapas.map((capa) => {
              const isSelected = selectedCapa?.id === capa.id;
              const isClosed = capa.status === 'closed';

              return (
                <div
                  key={capa.id}
                  onClick={() => onSelectCapa(capa.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer text-xs space-y-1.5 ${
                    isSelected
                      ? 'bg-slate-800 border-cyan-500 shadow-md shadow-cyan-950/20'
                      : 'bg-slate-950/70 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-slate-200">{capa.analyteName}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        isClosed
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}
                    >
                      {capa.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{capa.level}</span>
                    <span className="text-rose-400 font-bold">
                      {capa.violatedRules.join(', ')} ({capa.zScore > 0 ? `+${capa.zScore}` : capa.zScore}σ)
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 truncate">
                    {ROOT_CAUSE_LABELS[capa.rootCauseCategory] || capa.rootCauseCategory}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800/80 pt-1">
                    <span>#{capa.id}</span>
                    <span>{new Date(capa.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Active CAPA Form & AI Diagnostics (8 cols) */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 flex flex-col h-[740px]">
        {selectedCapa ? (
          <>
            {/* CAPA Details Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-bold text-slate-100">
                    CAPA Ticket #{selectedCapa.id}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      selectedCapa.status === 'closed'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {selectedCapa.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Triggered on {selectedCapa.analyteName} ({selectedCapa.level}) • Lot: {selectedCapa.lotNumber}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleTriggerAI}
                  disabled={isAnalyzingAI}
                  className="px-3 py-1.5 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  title="Generate Gemini AI clinical root-cause hypotheses"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAnalyzingAI ? 'animate-spin' : ''}`} />
                  <span>{isAnalyzingAI ? 'Analyzing...' : 'AI RCA Diagnostic'}</span>
                </button>

                {selectedCapa.status !== 'closed' && (
                  <button
                    onClick={() => setShowSignOffModal(true)}
                    className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>21 CFR Sign-Off</span>
                  </button>
                )}
              </div>
            </div>

            {/* Main Form Fields (Scrollable) */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              {/* Incident Context Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[11px]">Observed Value:</span>
                  <span className="font-bold text-slate-100 font-mono text-sm">{selectedCapa.qcValue}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Target Limit:</span>
                  <span className="font-bold text-slate-100 font-mono text-sm">
                    {selectedCapa.targetMean} ± {selectedCapa.targetSD}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Z-Score:</span>
                  <span className="font-bold text-rose-400 font-mono text-sm">
                    {selectedCapa.zScore > 0 ? `+${selectedCapa.zScore}` : selectedCapa.zScore}σ
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Violated Rules:</span>
                  <span className="font-bold text-amber-300 font-mono text-sm">
                    {selectedCapa.violatedRules.join(', ')}
                  </span>
                </div>
              </div>

              {/* AI Diagnosis Panel (if triggered or exists) */}
              {aiSuggestions && aiSuggestions.rootCauseHypotheses && (
                <div className="bg-purple-950/30 border border-purple-800/70 rounded-lg p-3.5 space-y-2.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-300 flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      Gemini Clinical Pathologist RCA Assessment
                    </span>
                    <span className="text-[10px] text-purple-400 font-mono">
                      Engine: {aiSuggestions.source || 'gemini-3.7-flash'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {aiSuggestions.rootCauseHypotheses.map((hyp: any, i: number) => (
                      <div key={i} className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60 text-slate-300">
                        <div className="flex items-center justify-between text-xs font-semibold text-purple-200">
                          <span>{hyp.category}</span>
                          {hyp.probability && (
                            <span className="text-[10px] text-purple-400 font-mono">{hyp.probability}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{hyp.explanation}</p>
                        {hyp.recommendedActions && hyp.recommendedActions.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-400 list-disc list-inside">
                            {hyp.recommendedActions.map((act: string, aIdx: number) => (
                              <li key={aIdx}>{act}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 1. Root Cause Categorization (Ishikawa / Fishbone) */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-200">
                  1. Root Cause Classification (Ishikawa / ISO 15189):
                </label>
                <select
                  value={editForm.rootCauseCategory}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, rootCauseCategory: e.target.value as RootCauseCategory }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {Object.entries(ROOT_CAUSE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Root Cause Details */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-200">
                  Root Cause Investigation & Technical Findings:
                </label>
                <textarea
                  value={editForm.rootCauseDetails}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, rootCauseDetails: e.target.value }))}
                  rows={2}
                  placeholder="Document specific diagnostic findings (e.g. photometer optical drift, control vial inversion time, reagent pack lot deterioration)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              {/* 2. Immediate Containment Action */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-200">
                  2. Immediate Containment & Correction Action:
                </label>
                <textarea
                  value={editForm.immediateCorrection}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, immediateCorrection: e.target.value }))}
                  rows={2}
                  placeholder="e.g. Channel held for patient specimens. Performed 2-point calibration with Calibrator Lot #C-8819 and re-tested fresh QC aliquot..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              {/* 3. Systemic Preventive Action */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-200">
                  3. Systemic Preventive Action (To Prevent Recurrence):
                </label>
                <textarea
                  value={editForm.preventiveAction}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, preventiveAction: e.target.value }))}
                  rows={2}
                  placeholder="e.g. Scheduled daily maintenance probe wash verification and updated reagent onboard stability counter threshold..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-md p-2.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              {/* 4. Verification Run */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-200">
                  4. Post-Correction Verification Run Result:
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.verificationValue}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, verificationValue: e.target.value }))}
                    placeholder="Enter repeat QC value after correction"
                    className="bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono w-48"
                  />
                  <span className="text-slate-400 text-xs">
                    Target: {selectedCapa.targetMean} ± {selectedCapa.targetSD}
                  </span>
                </div>
              </div>

              {/* Electronic Signature Audit Summary if Closed */}
              {selectedCapa.status === 'closed' && (
                <div className="bg-emerald-950/30 border border-emerald-800/80 rounded-lg p-3.5 space-y-2 text-xs">
                  <div className="flex items-center space-x-2 text-emerald-300 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>21 CFR Part 11 Electronic Signature Verified</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 font-mono">
                    <div>Sign-off Pathologist: <span className="text-white font-sans">{selectedCapa.signedOffByName}</span></div>
                    <div>Timestamp: {new Date(selectedCapa.signedOffAt || '').toLocaleString()}</div>
                    <div className="col-span-2 text-[10px] text-emerald-400 truncate">
                      Signature Hash: {selectedCapa.electronicSignatureHash}
                    </div>
                  </div>
                  {selectedCapa.investigationNotes && (
                    <div className="text-[11px] text-slate-300 pt-1 border-t border-emerald-900/60 font-sans">
                      <span className="font-semibold text-slate-400">Director Sign-off Comment: </span>
                      {selectedCapa.investigationNotes}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <div className="text-[11px] text-slate-400">
                Created by: <span className="text-slate-200 font-medium">{selectedCapa.createdByName}</span> ({new Date(selectedCapa.createdAt).toLocaleDateString()})
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={handleSaveCAPA}
                  className="px-4 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Save CAPA Draft
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-2">
            <CheckCircle2 className="w-12 h-12 text-slate-700" />
            <p className="text-sm font-medium">Select a CAPA ticket from the registry to inspect or resolve.</p>
          </div>
        )}
      </div>

      {/* 21 CFR Part 11 Electronic Signature Sign-off Modal */}
      {showSignOffModal && selectedCapa && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-lg w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-800/60 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">
                  21 CFR Part 11 Electronic Signature Authorization
                </h4>
                <p className="text-[11px] text-slate-400">Legally Binding Medical Director Sign-off</p>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-2 bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-400">Signing User:</span>
                <span className="font-bold text-slate-200">{activeUser.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Title / Role:</span>
                <span className="font-mono text-cyan-400">{activeUser.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Digital ID:</span>
                <span className="font-mono text-slate-400">{activeUser.signatureId}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Director / Pathologist Review Notes:
              </label>
              <textarea
                value={signOffNotes}
                onChange={(e) => setSignOffNotes(e.target.value)}
                placeholder="Document clinical review of corrective actions, repeat verification run acceptability, and authorization to release patient test results..."
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Enter Electronic Signature PIN (User PIN):
              </label>
              <input
                type="password"
                value={signaturePin}
                onChange={(e) => setSignaturePin(e.target.value)}
                placeholder="Enter 4-digit security PIN"
                maxLength={8}
                className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-xs text-slate-200 font-mono tracking-widest focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
              <p className="text-[10px] text-slate-400">
                Demo default PINs: Lab Tech = 1234, Quality Manager = 2345, Lab Director = 3456, Admin = 4567.
              </p>
            </div>

            {signOffError && (
              <div className="text-xs text-rose-400 bg-rose-950/50 p-2 rounded border border-rose-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{signOffError}</span>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowSignOffModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handlePerformSignOff}
                className="px-4 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Execute 21 CFR Sign-Off & Close CAPA</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
