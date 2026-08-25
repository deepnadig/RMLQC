import React, { useState } from 'react';
import { AuditLogEntry, UserProfile } from '../types';
import {
  FileText,
  ShieldCheck,
  Filter,
  Download,
  Search,
  Eye,
  UserCheck,
  Clock,
  ChevronRight,
  Database,
  Lock,
} from 'lucide-react';

interface AuditTrailViewerProps {
  logs: AuditLogEntry[];
  users: UserProfile[];
}

export const AuditTrailViewer: React.FC<AuditTrailViewerProps> = ({ logs, users }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const filteredLogs = logs.filter((log) => {
    if (filterAction !== 'ALL' && log.action !== filterAction) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.userName.toLowerCase().includes(q) ||
      log.userSignatureId.toLowerCase().includes(q) ||
      log.reason.toLowerCase().includes(q) ||
      log.entityType.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q)
    );
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'QC_RUN_SOFT_DELETED':
        return 'bg-rose-950 text-rose-300 border-rose-800';
      case 'CAPA_SIGNED_OFF':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';
      case 'CAPA_CREATED':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      case 'WESTGARD_RULE_CONFIG_CHANGED':
        return 'bg-purple-950 text-purple-300 border-purple-800';
      case 'DATABASE_RESTORED':
        return 'bg-cyan-950 text-cyan-300 border-cyan-800';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Timestamp', 'User', 'Role', 'SignatureID', 'Action', 'EntityType', 'EntityID', 'Reason'];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.timestamp,
      `"${l.userName}"`,
      l.userRole,
      l.userSignatureId,
      l.action,
      l.entityType,
      l.entityId,
      `"${l.reason.replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `METROLAB_21CFR11_AUDIT_LEDGER_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="audit-trail-viewer" className="space-y-5">
      {/* Top Banner & Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-purple-950 border border-purple-800/60 flex items-center justify-center">
            <Lock className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-slate-100">21 CFR Part 11 Immutable Audit Ledger</h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-purple-950 text-purple-300 border border-purple-800/60">
                Tamper-Evident Chronological Log
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Complete chain of custody with electronic signature verification & reason documentation
            </p>
          </div>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-3.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span>Export Regulatory CSV Ledger</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search audit trail by user, reason, or entity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="ALL">All Actions ({logs.length})</option>
              <option value="QC_RUN_CREATED">QC Ingestion</option>
              <option value="QC_RUN_BATCH_IMPORTED">Batch Ingestion</option>
              <option value="QC_RUN_SOFT_DELETED">Soft-Delete Records</option>
              <option value="WESTGARD_VIOLATION_TRIGGERED">Westgard Triggers</option>
              <option value="CAPA_CREATED">CAPA Ticket Opened</option>
              <option value="CAPA_SIGNED_OFF">CAPA 21 CFR Sign-Offs</option>
              <option value="WESTGARD_RULE_CONFIG_CHANGED">Rule Modifications</option>
              <option value="DATABASE_RESTORED">Database Restores</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-mono">
          Showing {filteredLogs.length} of {logs.length} events
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-medium font-mono text-[11px]">
                <th className="py-3 px-4">Event ID & Timestamp</th>
                <th className="py-3 px-4">Authorized User & Digital ID</th>
                <th className="py-3 px-4">Action Taken</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Audit Justification / Reason</th>
                <th className="py-3 px-4 text-center">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono">
                    <div className="text-slate-200 font-semibold">{log.id}</div>
                    <div className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleString()}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-slate-200 font-medium">{log.userName}</div>
                    <div className="text-[11px] text-cyan-400 font-mono flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      {log.userSignatureId} ({log.userRole.replace('_', ' ')})
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${getActionBadge(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                    {log.entityType} #{log.entityId}
                  </td>

                  <td className="py-3 px-4 text-slate-300 text-xs max-w-xs truncate">
                    {log.reason}
                  </td>

                  <td className="py-3 px-4 text-center">
                    {(log.previousState || log.newState) ? (
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-mono font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Inspect</span>
                      </button>
                    ) : (
                      <span className="text-slate-600 font-mono text-[10px]">--</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Snapshot Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-2xl w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <h4 className="text-sm font-bold text-slate-100">
                  Audit Snapshot Diff: #{selectedLog.id}
                </h4>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Close
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-1">
              <div><strong>Action:</strong> <span className="font-mono text-cyan-400">{selectedLog.action}</span></div>
              <div><strong>User:</strong> {selectedLog.userName} ({selectedLog.userSignatureId})</div>
              <div><strong>Reason:</strong> {selectedLog.reason}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 flex-1 overflow-hidden text-xs">
              <div className="flex flex-col">
                <span className="font-bold text-slate-400 mb-1">Previous State:</span>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] overflow-auto flex-1 text-rose-300/90 whitespace-pre-wrap">
                  {selectedLog.previousState ? JSON.stringify(selectedLog.previousState, null, 2) : '(None - Initial Creation)'}
                </div>
              </div>

              <div className="flex flex-col">
                <span className="font-bold text-slate-400 mb-1">New State:</span>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] overflow-auto flex-1 text-emerald-300/90 whitespace-pre-wrap">
                  {selectedLog.newState ? JSON.stringify(selectedLog.newState, null, 2) : '(None - Deleted)'}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
