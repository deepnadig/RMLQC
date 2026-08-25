import React, { useState, useEffect, useMemo } from 'react';
import { Analyte, QCLot, QCLevel, UserProfile } from '../../types';
import { X, Layers, Target, Calendar, AlertCircle, Info, Calculator } from 'lucide-react';

interface QCLotModalProps {
  isOpen: boolean;
  onClose: () => void;
  lotToEdit: QCLot | null;
  analytes: Analyte[];
  preselectedAnalyteId?: string;
  onSaveLot: (lotData: Omit<QCLot, 'id'> | QCLot, reason: string) => void;
  currentUser: UserProfile;
}

export const QCLotModal: React.FC<QCLotModalProps> = ({
  isOpen,
  onClose,
  lotToEdit,
  analytes,
  preselectedAnalyteId,
  onSaveLot,
  currentUser,
}) => {
  const [analyteId, setAnalyteId] = useState(preselectedAnalyteId || analytes[0]?.id || '');
  const [lotNumber, setLotNumber] = useState('');
  const [level, setLevel] = useState<QCLevel>('Level 1');
  const [levelDescription, setLevelDescription] = useState('Normal Control');
  const [targetMean, setTargetMean] = useState<string>('');
  const [targetSD, setTargetSD] = useState<string>('');
  const [manufacturer, setManufacturer] = useState('Bio-Rad Laboratories');
  const [matrix, setMatrix] = useState<QCLot['matrix']>('Human Serum');
  const [expirationDate, setExpirationDate] = useState('2027-12-31');
  const [openedDate, setOpenedDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<QCLot['status']>('active');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lotToEdit) {
      setAnalyteId(lotToEdit.analyteId);
      setLotNumber(lotToEdit.lotNumber);
      setLevel(lotToEdit.level);
      setLevelDescription(lotToEdit.levelDescription);
      setTargetMean(String(lotToEdit.targetMean));
      setTargetSD(String(lotToEdit.targetSD));
      setManufacturer(lotToEdit.manufacturer);
      setMatrix(lotToEdit.matrix);
      setExpirationDate(lotToEdit.expirationDate);
      setOpenedDate(lotToEdit.openedDate);
      setStatus(lotToEdit.status);
      setReason(`Target mean & SD update for lot ${lotToEdit.lotNumber}`);
    } else {
      setAnalyteId(preselectedAnalyteId || analytes[0]?.id || '');
      setLotNumber(`QC-${Math.floor(100000 + Math.random() * 900000)}`);
      setLevel('Level 1');
      setLevelDescription('Normal Control');
      setTargetMean('100.0');
      setTargetSD('2.5');
      setManufacturer('Bio-Rad Laboratories');
      setMatrix('Human Serum');
      setExpirationDate('2027-12-31');
      setOpenedDate(new Date().toISOString().slice(0, 10));
      setStatus('active');
      setReason('New commercial QC lot received & validated');
    }
    setError(null);
  }, [lotToEdit, isOpen, preselectedAnalyteId, analytes]);

  // Selected analyte details
  const selectedAnalyte = useMemo(() => {
    return analytes.find((a) => a.id === analyteId) || analytes[0];
  }, [analytes, analyteId]);

  // Auto calculate CV%
  const calculatedCV = useMemo(() => {
    const mean = parseFloat(targetMean);
    const sd = parseFloat(targetSD);
    if (!isNaN(mean) && !isNaN(sd) && mean > 0 && sd > 0) {
      return ((sd / mean) * 100).toFixed(2);
    }
    return '0.00';
  }, [targetMean, targetSD]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lotNumber.trim()) {
      setError('Lot identifier number is required.');
      return;
    }
    const meanVal = parseFloat(targetMean);
    const sdVal = parseFloat(targetSD);
    if (isNaN(meanVal) || meanVal <= 0) {
      setError('Target mean must be a positive number.');
      return;
    }
    if (isNaN(sdVal) || sdVal <= 0) {
      setError('Target standard deviation (SD) must be a positive number.');
      return;
    }
    if (!expirationDate) {
      setError('Expiration date is required.');
      return;
    }
    if (!reason.trim()) {
      setError('21 CFR Part 11 audit reason is required for lot registration or adjustments.');
      return;
    }

    const payload = {
      analyteId,
      lotNumber: lotNumber.trim(),
      level,
      levelDescription: levelDescription.trim(),
      targetMean: meanVal,
      targetSD: sdVal,
      targetCV: Number(((sdVal / meanVal) * 100).toFixed(2)),
      manufacturer: manufacturer.trim(),
      expirationDate,
      openedDate,
      status,
      matrix,
    };

    if (lotToEdit) {
      onSaveLot(
        {
          ...lotToEdit,
          ...payload,
        },
        reason.trim()
      );
    } else {
      onSaveLot(payload, reason.trim());
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        id="qc-lot-modal"
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-teal-950/80 border border-teal-800/80 flex items-center justify-center text-teal-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lotToEdit ? `Edit QC Lot: ${lotToEdit.lotNumber}` : 'Add New QC Control Lot'}
              </h2>
              <p className="text-xs text-slate-400">
                Assay Target Mean (x̄), Expected SD (σ), and Expiration Ledger
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-300 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Target Analyte Channel */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Target Analyte Channel</span>
                <span className="text-rose-400">*</span>
              </label>
              <select
                value={analyteId}
                onChange={(e) => setAnalyteId(e.target.value)}
                disabled={!!lotToEdit}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer disabled:opacity-60"
              >
                {analytes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name} ({a.unit})
                  </option>
                ))}
              </select>
            </div>

            {/* QC Level */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>QC Control Level</span>
                <span className="text-rose-400">*</span>
              </label>
              <select
                value={level}
                onChange={(e) => {
                  const val = e.target.value as QCLevel;
                  setLevel(val);
                  if (val === 'Level 1') setLevelDescription('Normal Control');
                  else if (val === 'Level 2') setLevelDescription('Abnormal High Control');
                  else if (val === 'Level 3') setLevelDescription('Pathological Low Control');
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="Level 1">Level 1 (Normal)</option>
                <option value="Level 2">Level 2 (Abnormal High)</option>
                <option value="Level 3">Level 3 (Pathological Low)</option>
              </select>
            </div>

            {/* Lot Number */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Manufacturer Lot #</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={lotNumber}
                onChange={(e) => setLotNumber(e.target.value)}
                placeholder="e.g., BIO-94820"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono uppercase focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* Level Description */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-slate-300">Level Clinical Description</label>
              <input
                type="text"
                value={levelDescription}
                onChange={(e) => setLevelDescription(e.target.value)}
                placeholder="e.g., Normal Physiologic Control / High Cardiac Risk"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* Target Mean */}
            <div className="space-y-1.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
              <label className="font-semibold text-cyan-300 flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-cyan-400" />
                <span>Assigned Target Mean (x̄)</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={targetMean}
                  onChange={(e) => setTargetMean(e.target.value)}
                  placeholder="e.g., 100.0"
                  className="w-full px-3 py-2 rounded-md bg-slate-900 border border-slate-700 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500 text-xs pr-12"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[10px] text-slate-400 font-mono">
                  {selectedAnalyte?.unit}
                </span>
              </div>
            </div>

            {/* Target SD */}
            <div className="space-y-1.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
              <label className="font-semibold text-teal-300 flex items-center gap-1">
                <span>Expected SD (1σ)</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={targetSD}
                  onChange={(e) => setTargetSD(e.target.value)}
                  placeholder="e.g., 2.5"
                  className="w-full px-3 py-2 rounded-md bg-slate-900 border border-slate-700 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500 text-xs pr-12"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[10px] text-slate-400 font-mono">
                  {selectedAnalyte?.unit}
                </span>
              </div>
            </div>

            {/* Calculated CV% Display */}
            <div className="space-y-1.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 flex flex-col justify-center">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-cyan-400" />
                <span>Calculated Target CV%</span>
              </span>
              <div className="text-base font-mono font-bold text-cyan-300 mt-1">
                {calculatedCV}%
              </div>
            </div>

            {/* Manufacturer */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Manufacturer</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="e.g., Bio-Rad, Roche, Randox"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* Matrix */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Sample Matrix</label>
              <select
                value={matrix}
                onChange={(e) => setMatrix(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="Human Serum">Human Serum</option>
                <option value="Whole Blood">Whole Blood</option>
                <option value="Plasma">Plasma</option>
                <option value="Urine">Urine</option>
                <option value="CSF">CSF</option>
                <option value="Aqueous">Aqueous Buffer</option>
              </select>
            </div>

            {/* Lot Status */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Lot Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="active">Active (Ready for QC Testing)</option>
                <option value="expired">Expired</option>
                <option value="depleted">Depleted</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {/* Expiration Date */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-rose-400" />
                <span>Expiration Date</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* Opened Date */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <span>Date Opened / Reconstituted</span>
              </label>
              <input
                type="date"
                value={openedDate}
                onChange={(e) => setOpenedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* 21 CFR Audit Trail Reason */}
            <div className="space-y-1.5 sm:col-span-3">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>21 CFR Part 11 Audit Trail Change Justification</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for lot assignment, package insert mean updates, or crossover study results"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
              <p className="text-[11px] text-slate-500">
                Action recorded by: {currentUser.name} ({currentUser.role})
              </p>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer text-xs"
            >
              <Layers className="w-4 h-4" />
              <span>{lotToEdit ? 'Save QC Lot Changes' : 'Register QC Lot'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
