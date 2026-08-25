import React, { useState } from 'react';
import { RuleConfiguration, WestgardRule, UserRole } from '../types';
import { ShieldCheck, AlertCircle, AlertTriangle, Settings2, HelpCircle, Check, Sparkles } from 'lucide-react';

interface WestgardInspectorProps {
  ruleConfigs: RuleConfiguration[];
  onUpdateRuleConfigs: (configs: RuleConfiguration[], reason: string) => void;
  userRole: UserRole;
  activeViolationsSummary: {
    rule: WestgardRule;
    count: number;
    lastTriggeredRun?: number;
  }[];
}

export const WestgardInspector: React.FC<WestgardInspectorProps> = ({
  ruleConfigs,
  onUpdateRuleConfigs,
  userRole,
  activeViolationsSummary,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftConfigs, setDraftConfigs] = useState<RuleConfiguration[]>(ruleConfigs);
  const [changeReason, setChangeReason] = useState('');
  const [showReasonModal, setShowReasonModal] = useState(false);

  const canConfigure = userRole === 'quality_manager' || userRole === 'lab_director' || userRole === 'admin';

  const violationMap = new Map<WestgardRule, { rule: WestgardRule; count: number; lastTriggeredRun?: number }>(
    activeViolationsSummary.map((v) => [v.rule, v])
  );

  const handleToggleRule = (rule: WestgardRule) => {
    setDraftConfigs((prev) =>
      prev.map((c) => (c.rule === rule ? { ...c, enabled: !c.enabled } : c))
    );
  };

  const handleSaveConfigs = () => {
    if (!changeReason.trim()) {
      alert('21 CFR Part 11 Requirement: An audit justification reason is mandatory when modifying analytical rule sets.');
      return;
    }
    onUpdateRuleConfigs(draftConfigs, changeReason);
    setIsEditing(false);
    setShowReasonModal(false);
    setChangeReason('');
  };

  return (
    <div id="westgard-inspector" className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800/60 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100">Westgard Multi-Rule Evaluation Matrix</h3>
            <p className="text-xs text-slate-400">Clinical Decision Tree & Real-Time Error Detection</p>
          </div>
        </div>

        {canConfigure && (
          <div>
            {!isEditing ? (
              <button
                onClick={() => {
                  setDraftConfigs([...ruleConfigs]);
                  setIsEditing(true);
                }}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Configure Rules</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowReasonModal(true)}
                  className="px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rules Grid / Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(isEditing ? draftConfigs : ruleConfigs).map((config) => {
          const violationInfo = violationMap.get(config.rule);
          const hasActiveViolation = violationInfo && violationInfo.count > 0;

          return (
            <div
              key={config.rule}
              className={`rounded-lg p-3.5 border transition-all ${
                !config.enabled
                  ? 'bg-slate-950/40 border-slate-800/50 opacity-60'
                  : hasActiveViolation
                  ? 'bg-rose-950/30 border-rose-800/80 shadow-md shadow-rose-950/20'
                  : 'bg-slate-950/70 border-slate-800/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                      hasActiveViolation
                        ? 'bg-rose-900 text-rose-200 border border-rose-700'
                        : config.isRejection
                        ? 'bg-slate-800 text-slate-200 border border-slate-700'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {config.rule.replace(/_/g, '-')}
                  </span>
                  <span className="text-xs font-bold text-slate-200">{config.name}</span>
                </div>

                {isEditing && (
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      onChange={() => handleToggleRule(config.rule)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-cyan-600"></div>
                  </label>
                )}
              </div>

              <div className="mt-2 space-y-1 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Classification:</span>
                  <span
                    className={`font-semibold ${
                      config.errorType === 'Random Error'
                        ? 'text-rose-400'
                        : config.errorType === 'Warning'
                        ? 'text-amber-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {config.errorType}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400 font-sans">Formula:</span>
                  <span className="text-slate-300 bg-slate-900 px-1.5 py-0.2 rounded border border-slate-800">
                    {config.formula}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{config.description}</p>
              </div>

              {/* Live Trigger Status */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Current Status:</span>
                {hasActiveViolation ? (
                  <span className="text-rose-400 font-bold flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {violationInfo.count} Triggered in Series
                  </span>
                ) : (
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Passed (In Control)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 21 CFR Mandatory Reason Modal */}
      {showReasonModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              21 CFR Part 11 Audit Justification
            </h4>
            <p className="text-xs text-slate-300">
              Please enter the clinical/regulatory reason for modifying the active Westgard rule set. This entry will be permanently recorded in the immutable audit ledger.
            </p>

            <textarea
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="e.g. Annual protocol review per ISO 15189 clause 7.3; activated 7-T trend rule for high-precision immunoassay."
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 rounded-md p-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowReasonModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfigs}
                className="px-3.5 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-sm cursor-pointer"
              >
                Sign & Commit Rule Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
