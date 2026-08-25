import React, { useState } from 'react';
import {
  UserProfile,
  Analyte,
  QCLot,
  Instrument,
  QCRun,
  UserRole,
} from '../types';
import {
  Users,
  Activity,
  Layers,
  Cpu,
  Plus,
  Edit2,
  ShieldCheck,
  Key,
  Mail,
  Building,
  Target,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Search,
  Sliders,
  UserPlus,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { UserModal } from './modals/UserModal';
import { AnalyteModal } from './modals/AnalyteModal';
import { QCLotModal } from './modals/QCLotModal';

interface LabMasterManagerProps {
  users: UserProfile[];
  analytes: Analyte[];
  qcLots: QCLot[];
  instruments: Instrument[];
  qcRuns: QCRun[];
  activeUser: UserProfile;
  onSaveUser: (userData: Omit<UserProfile, 'id'> | UserProfile, reason: string) => void;
  onDeleteUser: (userId: string, reason: string) => { success: boolean; message: string };
  onSwitchUser: (userId: string) => void;
  onSaveAnalyte: (analyteData: Omit<Analyte, 'id'> | Analyte, reason: string) => void;
  onSaveQCLot: (lotData: Omit<QCLot, 'id'> | QCLot, reason: string) => void;
  initialSubTab?: 'users' | 'analytes' | 'lots';
}

export const LabMasterManager: React.FC<LabMasterManagerProps> = ({
  users,
  analytes,
  qcLots,
  instruments,
  qcRuns,
  activeUser,
  onSaveUser,
  onDeleteUser,
  onSwitchUser,
  onSaveAnalyte,
  onSaveQCLot,
  initialSubTab = 'users',
}) => {
  const [subTab, setSubTab] = useState<'users' | 'analytes' | 'lots' | 'instruments'>(initialSubTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<UserProfile | null>(null);

  const [analyteModalOpen, setAnalyteModalOpen] = useState(false);
  const [analyteToEdit, setAnalyteToEdit] = useState<Analyte | null>(null);

  const [lotModalOpen, setLotModalOpen] = useState(false);
  const [lotToEdit, setLotToEdit] = useState<QCLot | null>(null);
  const [lotPreselectedAnalyteId, setLotPreselectedAnalyteId] = useState<string | undefined>(undefined);

  // Deletion confirmation
  const [deleteConfirmUserId, setDeleteConfirmUserId] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'lab_director':
        return 'bg-purple-950 text-purple-300 border-purple-800';
      case 'quality_manager':
        return 'bg-blue-950 text-blue-300 border-blue-800';
      case 'technician':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';
      case 'admin':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'lab_director':
        return 'Lab Director / Pathologist';
      case 'quality_manager':
        return 'Quality Assurance Manager';
      case 'technician':
        return 'Medical Technologist';
      case 'admin':
        return 'LIMS / System Admin';
      default:
        return role;
    }
  };

  const handleDeleteUserSubmit = (userId: string) => {
    if (!deleteReason.trim()) {
      setFeedbackMessage({
        type: 'error',
        text: 'A formal reason is required by 21 CFR Part 11 for removing user accounts.',
      });
      return;
    }
    const result = onDeleteUser(userId, deleteReason.trim());
    if (result.success) {
      setFeedbackMessage({ type: 'success', text: result.message });
      setDeleteConfirmUserId(null);
      setDeleteReason('');
    } else {
      setFeedbackMessage({ type: 'error', text: result.message });
    }
  };

  // Filtered Users
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.signatureId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filtered Analytes
  const filteredAnalytes = analytes.filter(
    (a) =>
      a.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.methodology.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filtered QC Lots
  const filteredLots = qcLots.filter((l) => {
    const analyte = analytes.find((a) => a.id === l.analyteId);
    return (
      l.lotNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.level.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.manufacturer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (analyte && (analyte.code.toLowerCase().includes(searchQuery.toLowerCase()) || analyte.name.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Banner & Sub-Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800 flex items-center justify-center text-cyan-400">
              <Sliders className="w-4 h-4" />
            </div>
            <h1 className="text-base font-bold text-slate-100 tracking-tight">
              RMH Lab QC — Master Data &amp; Personnel Administration
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure clinical laboratory personnel, authorized signature profiles, analytical assay channels, and QC control lots.
          </p>
        </div>

        {/* Action Quick Bar */}
        <div className="flex items-center space-x-2">
          {subTab === 'users' && (
            <button
              onClick={() => {
                setUserToEdit(null);
                setUserModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Personnel</span>
            </button>
          )}

          {subTab === 'analytes' && (
            <button
              onClick={() => {
                setAnalyteToEdit(null);
                setAnalyteModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Analyte</span>
            </button>
          )}

          {subTab === 'lots' && (
            <button
              onClick={() => {
                setLotToEdit(null);
                setLotPreselectedAnalyteId(analytes[0]?.id);
                setLotModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add QC Lot</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Toast Banner */}
      {feedbackMessage && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/60 border-rose-800 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-slate-400 hover:text-slate-200 text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-Tabs & Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3">
        {/* Navigation buttons */}
        <div className="flex items-center space-x-1.5 overflow-x-auto">
          <button
            onClick={() => setSubTab('users')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              subTab === 'users'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Personnel &amp; Users</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 font-mono">
              {users.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('analytes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              subTab === 'analytes'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Analytes &amp; Methodologies</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 font-mono">
              {analytes.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('lots')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              subTab === 'lots'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>QC Control Lots</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 font-mono">
              {qcLots.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('instruments')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              subTab === 'instruments'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Analyzers &amp; Instruments</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 font-mono">
              {instruments.length}
            </span>
          </button>
        </div>

        {/* Live Filter Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${subTab}...`}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* SUBTAB 1: Personnel & Users */}
      {subTab === 'users' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Authorized Clinical Laboratory Personnel Directory ({filteredUsers.length})
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Active Session: <strong className="text-cyan-300">{activeUser.name}</strong>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  <th className="py-3 px-4">Personnel &amp; Title</th>
                  <th className="py-3 px-4">Role &amp; Permissions</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">21 CFR Signature ID</th>
                  <th className="py-3 px-4 text-center">PIN Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUsers.map((u) => {
                  const isCurrent = u.id === activeUser.id;
                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isCurrent ? 'bg-cyan-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                          <span>{u.name}</span>
                          {isCurrent && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-cyan-900 text-cyan-200 border border-cyan-700">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{u.title}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${getRoleBadgeColor(
                            u.role
                          )}`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {getRoleLabel(u.role)}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-300">{u.department}</td>

                      <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">{u.email}</td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-cyan-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[11px]">
                          {u.signatureId}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/60">
                          <Key className="w-3 h-3" />
                          Configured
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {!isCurrent && (
                            <button
                              onClick={() => onSwitchUser(u.id)}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer"
                              title="Switch active session identity to this user"
                            >
                              Switch
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setUserToEdit(u);
                              setUserModalOpen(true);
                            }}
                            className="p-1.5 rounded bg-slate-800 hover:bg-cyan-900/50 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                            title="Edit user profile & PIN"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {users.length > 1 && !isCurrent && (
                            <button
                              onClick={() => setDeleteConfirmUserId(u.id)}
                              className="p-1.5 rounded bg-slate-800 hover:bg-rose-900/50 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                              title="Delete user record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Delete User Confirmation Drawer */}
          {deleteConfirmUserId && (
            <div className="p-4 bg-rose-950/40 border-t border-rose-900/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <span className="font-bold text-rose-200">
                    Confirm deletion of user:{' '}
                    {users.find((u) => u.id === deleteConfirmUserId)?.name}
                  </span>
                  <p className="text-slate-400 text-[11px]">
                    This action will be logged in the immutable 21 CFR Part 11 audit ledger.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Audit reason for user removal"
                  className="px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-xs flex-1 sm:w-64"
                />
                <button
                  onClick={() => handleDeleteUserSubmit(deleteConfirmUserId)}
                  className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  onClick={() => {
                    setDeleteConfirmUserId(null);
                    setDeleteReason('');
                  }}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: Analytes & Methodologies */}
      {subTab === 'analytes' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Clinical Analyte Menu &amp; Metrology Limits ({filteredAnalytes.length})
              </span>
            </div>
            <button
              onClick={() => {
                setAnalyteToEdit(null);
                setAnalyteModalOpen(true);
              }}
              className="px-3 py-1 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Analyte</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  <th className="py-3 px-4">Assay Code &amp; Name</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Analytical Methodology</th>
                  <th className="py-3 px-4">Allowable Total Error (TEa%)</th>
                  <th className="py-3 px-4">Primary Analyzer</th>
                  <th className="py-3 px-4 text-center">Active QC Lots</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredAnalytes.map((a) => {
                  const inst = instruments.find((i) => i.id === a.instrumentId);
                  const analyteLots = qcLots.filter((l) => l.analyteId === a.id);
                  return (
                    <tr key={a.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-100 flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono border border-cyan-800/60 text-[11px]">
                            {a.code}
                          </span>
                          <span>{a.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">
                          {a.clinicalSignificance}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-200">{a.unit}</td>

                      <td className="py-3 px-4 text-slate-300">{a.department}</td>

                      <td className="py-3 px-4 text-slate-300 text-[11px]">{a.methodology}</td>

                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-cyan-300">
                          ±{a.teaPercent}%
                        </div>
                        <div className="text-[10px] text-slate-400">{a.teaSource}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-300 text-[11px]">
                        {inst ? inst.name : 'Unassigned'}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono font-bold text-teal-300">
                          {analyteLots.length} Lots
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => {
                              setLotToEdit(null);
                              setLotPreselectedAnalyteId(a.id);
                              setLotModalOpen(true);
                            }}
                            className="px-2 py-1 rounded bg-teal-900/40 hover:bg-teal-900/80 text-teal-300 border border-teal-800/50 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                            title="Add QC Lot for this analyte"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Lot</span>
                          </button>
                          <button
                            onClick={() => {
                              setAnalyteToEdit(a);
                              setAnalyteModalOpen(true);
                            }}
                            className="p-1.5 rounded bg-slate-800 hover:bg-cyan-900/50 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                            title="Edit analyte parameters"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: QC Control Lots */}
      {subTab === 'lots' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                QC Control Material Lots &amp; Assigned Targets ({filteredLots.length})
              </span>
            </div>
            <button
              onClick={() => {
                setLotToEdit(null);
                setLotPreselectedAnalyteId(analytes[0]?.id);
                setLotModalOpen(true);
              }}
              className="px-3 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add QC Lot</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  <th className="py-3 px-4">Analyte Channel</th>
                  <th className="py-3 px-4">Lot Number &amp; Level</th>
                  <th className="py-3 px-4">Matrix &amp; Manufacturer</th>
                  <th className="py-3 px-4 text-center">Assigned Mean (x̄)</th>
                  <th className="py-3 px-4 text-center">Assigned SD (1σ)</th>
                  <th className="py-3 px-4 text-center">Target CV%</th>
                  <th className="py-3 px-4">Expiration Date</th>
                  <th className="py-3 px-4 text-center">QC Runs</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLots.map((l) => {
                  const analyte = analytes.find((a) => a.id === l.analyteId);
                  const lotRuns = qcRuns.filter((r) => r.lotId === l.id && !r.isSoftDeleted);
                  return (
                    <tr key={l.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-100">
                          {analyte ? analyte.code : 'Unknown'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {analyte ? analyte.name : ''}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-100">{l.lotNumber}</div>
                        <div className="text-[11px] text-teal-300 font-medium">
                          {l.level} — {l.levelDescription}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-slate-300">{l.matrix}</div>
                        <div className="text-[11px] text-slate-400">{l.manufacturer}</div>
                      </td>

                      <td className="py-3 px-4 text-center font-mono font-bold text-cyan-300 bg-slate-950/30">
                        {l.targetMean} {analyte?.unit}
                      </td>

                      <td className="py-3 px-4 text-center font-mono font-bold text-teal-300 bg-slate-950/30">
                        ±{l.targetSD} {analyte?.unit}
                      </td>

                      <td className="py-3 px-4 text-center font-mono text-slate-300">
                        {l.targetCV.toFixed(2)}%
                      </td>

                      <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{l.expirationDate}</span>
                        </div>
                        <span
                          className={`inline-block px-1.5 py-0.2 rounded text-[10px] mt-0.5 ${
                            l.status === 'active'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                              : 'bg-rose-950 text-rose-300 border border-rose-800/50'
                          }`}
                        >
                          {l.status.toUpperCase()}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono font-semibold text-slate-200">
                          {lotRuns.length} runs
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setLotToEdit(l);
                            setLotModalOpen(true);
                          }}
                          className="p-1.5 rounded bg-slate-800 hover:bg-cyan-900/50 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                          title="Edit QC lot specifications"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 4: Instruments & Analyzers */}
      {subTab === 'instruments' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {instruments.map((inst) => {
            const assignedAnalytes = analytes.filter((a) => a.instrumentId === inst.id);
            return (
              <div
                key={inst.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/60 text-[10px] font-bold uppercase">
                    {inst.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-100 text-sm">{inst.name}</h3>
                  <p className="text-xs text-slate-400">{inst.model}</p>
                </div>

                <div className="space-y-1 text-xs text-slate-300 pt-2 border-t border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Serial #:</span>
                    <span className="font-mono text-slate-200">{inst.serialNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Manufacturer:</span>
                    <span>{inst.manufacturer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Location:</span>
                    <span>{inst.location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Last Calibrated:</span>
                    <span className="font-mono">{inst.lastCalibrationDate}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-semibold text-slate-400 mb-1">
                    Assigned Clinical Channels ({assignedAnalytes.length}):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {assignedAnalytes.map((a) => (
                      <span
                        key={a.id}
                        className="px-2 py-0.5 rounded bg-slate-950 text-cyan-300 font-mono text-[10px] border border-slate-800"
                      >
                        {a.code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* User Modal */}
      <UserModal
        isOpen={userModalOpen}
        onClose={() => {
          setUserModalOpen(false);
          setUserToEdit(null);
        }}
        userToEdit={userToEdit}
        onSaveUser={(userData, reason) => {
          onSaveUser(userData, reason);
          setFeedbackMessage({
            type: 'success',
            text: userToEdit
              ? `Updated personnel record for ${userToEdit.name}.`
              : 'Successfully added new clinical laboratory personnel.',
          });
        }}
        currentUser={activeUser}
      />

      {/* Analyte Modal */}
      <AnalyteModal
        isOpen={analyteModalOpen}
        onClose={() => {
          setAnalyteModalOpen(false);
          setAnalyteToEdit(null);
        }}
        analyteToEdit={analyteToEdit}
        instruments={instruments}
        onSaveAnalyte={(analyteData, reason) => {
          onSaveAnalyte(analyteData, reason);
          setFeedbackMessage({
            type: 'success',
            text: analyteToEdit
              ? `Updated specifications for analyte ${analyteToEdit.code}.`
              : 'Successfully registered new clinical analyte assay channel.',
          });
        }}
        currentUser={activeUser}
      />

      {/* QC Lot Modal */}
      <QCLotModal
        isOpen={lotModalOpen}
        onClose={() => {
          setLotModalOpen(false);
          setLotToEdit(null);
        }}
        lotToEdit={lotToEdit}
        analytes={analytes}
        preselectedAnalyteId={lotPreselectedAnalyteId}
        onSaveLot={(lotData, reason) => {
          onSaveQCLot(lotData, reason);
          setFeedbackMessage({
            type: 'success',
            text: lotToEdit
              ? `Updated target mean & SD for lot ${lotToEdit.lotNumber}.`
              : 'Successfully registered new QC control lot.',
          });
        }}
        currentUser={activeUser}
      />
    </div>
  );
};
