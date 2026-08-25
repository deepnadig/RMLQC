import React, { useState, useEffect } from 'react';
import { Analyte, Instrument, UserProfile } from '../../types';
import { X, Plus, Edit2, Activity, Cpu, Percent, FileText, AlertCircle, Info } from 'lucide-react';

interface AnalyteModalProps {
  isOpen: boolean;
  onClose: () => void;
  analyteToEdit: Analyte | null;
  instruments: Instrument[];
  onSaveAnalyte: (analyteData: Omit<Analyte, 'id'> | Analyte, reason: string) => void;
  currentUser: UserProfile;
}

export const AnalyteModal: React.FC<AnalyteModalProps> = ({
  isOpen,
  onClose,
  analyteToEdit,
  instruments,
  onSaveAnalyte,
  currentUser,
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('mg/dL');
  const [department, setDepartment] = useState('Clinical Chemistry');
  const [methodology, setMethodology] = useState('');
  const [instrumentId, setInstrumentId] = useState(instruments[0]?.id || 'inst-01');
  const [teaPercent, setTeaPercent] = useState<number>(8.0);
  const [teaSource, setTeaSource] = useState<'CLIA 2024' | 'Ricos Desirable' | 'CAP' | 'Custom Lab'>('CLIA 2024');
  const [allowableBiasPercent, setAllowableBiasPercent] = useState<number>(2.5);
  const [peerGroupMean, setPeerGroupMean] = useState<string>('');
  const [peerGroupSD, setPeerGroupSD] = useState<string>('');
  const [clinicalSignificance, setClinicalSignificance] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (analyteToEdit) {
      setCode(analyteToEdit.code);
      setName(analyteToEdit.name);
      setUnit(analyteToEdit.unit);
      setDepartment(analyteToEdit.department);
      setMethodology(analyteToEdit.methodology);
      setInstrumentId(analyteToEdit.instrumentId);
      setTeaPercent(analyteToEdit.teaPercent);
      setTeaSource(analyteToEdit.teaSource);
      setAllowableBiasPercent(analyteToEdit.allowableBiasPercent ?? 2.5);
      setPeerGroupMean(analyteToEdit.peerGroupMean !== undefined ? String(analyteToEdit.peerGroupMean) : '');
      setPeerGroupSD(analyteToEdit.peerGroupSD !== undefined ? String(analyteToEdit.peerGroupSD) : '');
      setClinicalSignificance(analyteToEdit.clinicalSignificance);
      setReason(`Metrology & TEa threshold calibration for ${analyteToEdit.code}`);
    } else {
      setCode('');
      setName('');
      setUnit('mg/dL');
      setDepartment('Clinical Chemistry');
      setMethodology('Enzymatic UV Spectrophotometry');
      setInstrumentId(instruments[0]?.id || 'inst-01');
      setTeaPercent(8.0);
      setTeaSource('CLIA 2024');
      setAllowableBiasPercent(2.5);
      setPeerGroupMean('');
      setPeerGroupSD('');
      setClinicalSignificance('Routine clinical diagnostic and monitoring test.');
      setReason('New clinical assay channel commissioned in laboratory test menu');
    }
    setError(null);
  }, [analyteToEdit, isOpen, instruments]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Analyte assay code is required (e.g. GLU, CREA, TROP-I).');
      return;
    }
    if (!name.trim()) {
      setError('Full clinical analyte name is required.');
      return;
    }
    if (!unit.trim()) {
      setError('Measurement unit is required (e.g. mg/dL, mmol/L, U/L).');
      return;
    }
    if (!methodology.trim()) {
      setError('Analytical methodology is required for ISO 15189 compliance.');
      return;
    }
    if (isNaN(teaPercent) || teaPercent <= 0) {
      setError('Total Allowable Error (TEa%) must be a positive number.');
      return;
    }
    if (!reason.trim()) {
      setError('21 CFR Part 11 compliance requires a reason for assay definition changes.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      unit: unit.trim(),
      department: department.trim(),
      methodology: methodology.trim(),
      instrumentId,
      teaPercent: Number(teaPercent),
      teaSource,
      allowableBiasPercent: allowableBiasPercent ? Number(allowableBiasPercent) : undefined,
      peerGroupMean: peerGroupMean ? Number(peerGroupMean) : undefined,
      peerGroupSD: peerGroupSD ? Number(peerGroupSD) : undefined,
      clinicalSignificance: clinicalSignificance.trim(),
    };

    if (analyteToEdit) {
      onSaveAnalyte(
        {
          ...analyteToEdit,
          ...payload,
        },
        reason.trim()
      );
    } else {
      onSaveAnalyte(payload, reason.trim());
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        id="analyte-form-modal"
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {analyteToEdit ? `Edit Analyte Channel: ${analyteToEdit.code}` : 'Add New Clinical Analyte Channel'}
              </h2>
              <p className="text-xs text-slate-400">
                ISO 15189 Metrology Specifications &amp; CLIA Allowable Total Error (TEa)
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
            {/* Analyte Code */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Assay Code</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., CREA, K+, TROP"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono uppercase focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* Analyte Full Name */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Analyte Full Descriptive Name</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Creatinine (Enzymatic Rate-Blanked)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* Unit */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Unit of Measure</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g., mg/dL, mmol/L, %"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs font-mono"
                required
              />
            </div>

            {/* Department */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="Clinical Chemistry">Clinical Chemistry</option>
                <option value="Immunochemistry &amp; Serology">Immunochemistry &amp; Serology</option>
                <option value="Hematology &amp; Coagulation">Hematology &amp; Coagulation</option>
                <option value="Endocrinology">Endocrinology</option>
                <option value="Therapeutic Drug Monitoring">Therapeutic Drug Monitoring</option>
                <option value="Point-of-Care Testing">Point-of-Care Testing</option>
              </select>
            </div>

            {/* Assigned Instrument */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Primary Analyzer</span>
              </label>
              <select
                value={instrumentId}
                onChange={(e) => setInstrumentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                {instruments.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Methodology */}
            <div className="space-y-1.5 sm:col-span-3">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>Analytical Methodology</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={methodology}
                onChange={(e) => setMethodology(e.target.value)}
                placeholder="e.g., Hexokinase Enzymatic UV / Ion Selective Electrode (ISE) Indirect"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* TEa% */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <Percent className="w-3.5 h-3.5 text-cyan-400" />
                <span>Allowable Total Error (TEa%)</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="50"
                value={teaPercent}
                onChange={(e) => setTeaPercent(parseFloat(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* TEa Source */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">TEa Regulatory Source</label>
              <select
                value={teaSource}
                onChange={(e) => setTeaSource(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="CLIA 2024">CLIA &apos;88 / 2024 Final Rule</option>
                <option value="Ricos Desirable">Ricos / EFLM Biological Variation</option>
                <option value="CAP">CAP Survey Precision Limits</option>
                <option value="Custom Lab">Custom In-House Metrology Limit</option>
              </select>
            </div>

            {/* Allowable Bias % */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Allowable Bias %</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="25"
                value={allowableBiasPercent}
                onChange={(e) => setAllowableBiasPercent(parseFloat(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* Clinical Significance */}
            <div className="space-y-1.5 sm:col-span-3">
              <label className="font-semibold text-slate-300">Clinical Significance &amp; Medical Utility</label>
              <textarea
                rows={2}
                value={clinicalSignificance}
                onChange={(e) => setClinicalSignificance(e.target.value)}
                placeholder="Clinical indications, diagnostic utility, critical action levels..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* 21 CFR Audit Trail Justification */}
            <div className="space-y-1.5 sm:col-span-3">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <span>21 CFR Part 11 Audit Trail Change Justification</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Clinical reason for addition / adjustment of analyte specifications"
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
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer text-xs"
            >
              <Activity className="w-4 h-4" />
              <span>{analyteToEdit ? 'Save Analyte Changes' : 'Register New Analyte'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
