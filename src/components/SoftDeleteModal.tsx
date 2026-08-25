import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, Trash2, X } from 'lucide-react';
import { QCRun, UserProfile } from '../types';

interface SoftDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  run: QCRun | null;
  activeUser: UserProfile;
  onConfirmSoftDelete: (runId: string, reason: string) => void;
}

export const SoftDeleteModal: React.FC<SoftDeleteModalProps> = ({
  isOpen,
  onClose,
  run,
  activeUser,
  onConfirmSoftDelete,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen || !run) return null;

  const handleConfirm = () => {
    if (!reason.trim() || reason.trim().length < 10) {
      setError('21 CFR Part 11 Mandate: You must provide a detailed justification (at least 10 characters).');
      return;
    }
    onConfirmSoftDelete(run.id, reason.trim());
    setReason('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-lg w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-rose-950 border border-rose-800/60 flex items-center justify-center">
              <Trash2 className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Soft-Delete QC Observation</h3>
              <p className="text-[11px] text-slate-400">21 CFR Part 11 Audit Retention Protected</p>
            </div>
          </div>

          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-1.5 font-mono text-slate-300">
          <div className="flex justify-between">
            <span className="text-slate-400">Run Number:</span>
            <span className="font-bold text-white">#{run.runNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Measured Concentration:</span>
            <span className="font-bold text-cyan-400">{run.value} (Z = {run.zScore}σ)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Recorded Timestamp:</span>
            <span className="text-slate-400">{new Date(run.timestamp).toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Original Operator:</span>
            <span className="text-slate-200">{run.operatorName}</span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-slate-200 block">
            Mandatory Regulatory Justification for Deletion:
          </label>
          <textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Sample aspiration bubble detected in sample probe; immediate repeat aliquot was within 0.5 SD."
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 rounded-md p-2.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
          />
        </div>

        {error && (
          <div className="text-xs text-rose-400 bg-rose-950/50 p-2 rounded border border-rose-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <div className="text-[11px] text-slate-400">
            Authorized by: <span className="text-slate-200">{activeUser.name}</span> ({activeUser.signatureId})
          </div>

          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              className="px-4 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              Confirm Soft-Delete & Log Audit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
