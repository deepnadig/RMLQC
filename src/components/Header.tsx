import React from 'react';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Database,
  UserCheck,
  PlusCircle,
  BarChart3,
  ListTree,
  FileCheck2,
  Sliders,
  Settings,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';

export type MainTabType = 'levey-jennings' | 'six-sigma' | 'capa' | 'audit' | 'backup' | 'master-data';

interface HeaderProps {
  activeTab: MainTabType;
  setActiveTab: (tab: MainTabType) => void;
  activeUser: UserProfile;
  allUsers: UserProfile[];
  onSwitchUser: (userId: string) => void;
  openNewRunModal: () => void;
  openCapasCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  activeUser,
  allUsers,
  onSwitchUser,
  openNewRunModal,
  openCapasCount,
}) => {
  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'lab_director':
        return 'bg-purple-900/40 text-purple-300 border-purple-700/50';
      case 'quality_manager':
        return 'bg-blue-900/40 text-blue-300 border-blue-700/50';
      case 'technician':
        return 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50';
      case 'admin':
        return 'bg-amber-900/40 text-amber-300 border-amber-700/50';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <header id="main-app-header" className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 shadow-lg">
      {/* Top Compliance & Identity Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-cyan-600 to-teal-500 flex items-center justify-center shadow-md shadow-cyan-900/30">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-slate-100 text-base tracking-tight">RMH Lab QC™</span>
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                v2.5 Metrology Engine
              </span>
            </div>
            <p className="text-[12px] text-slate-400">Clinical Laboratory Quality Control &amp; Accreditation Analytics</p>
          </div>
        </div>

        {/* Regulatory Accreditation Badges */}
        <div className="hidden lg:flex items-center space-x-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ISO 15189:2022
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            CLIA &apos;88 / 2024
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            CAP Validated
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70">
            <FileCheck2 className="w-3.5 h-3.5 text-purple-400" />
            21 CFR Part 11
          </span>
        </div>

        {/* User Identity & Fast Role Switcher */}
        <div className="flex items-center space-x-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-medium text-slate-200">{activeUser.name}</div>
            <div className="text-[11px] text-slate-400 font-mono flex items-center justify-end gap-1">
              <span>{activeUser.signatureId}</span>
            </div>
          </div>

          <div className="relative flex items-center">
            <select
              id="role-switcher-select"
              value={activeUser.id}
              onChange={(e) => onSwitchUser(e.target.value)}
              className={`text-xs font-medium px-2.5 py-1.5 rounded-md border focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer ${getRoleBadgeColor(
                activeUser.role
              )}`}
              title="Switch user identity for 21 CFR Part 11 authorization"
            >
              {allUsers.map((u) => (
                <option key={u.id} value={u.id} className="bg-slate-900 text-slate-200">
                  {u.name} ({u.role.replace('_', ' ').toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <button
            id="quick-add-qc-btn"
            onClick={openNewRunModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Enter QC Run</span>
          </button>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <nav className="flex space-x-1 sm:space-x-4 py-2 overflow-x-auto">
          <button
            id="tab-levey-jennings"
            onClick={() => setActiveTab('levey-jennings')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'levey-jennings'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Levey-Jennings &amp; Westgard</span>
          </button>

          <button
            id="tab-six-sigma"
            onClick={() => setActiveTab('six-sigma')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'six-sigma'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Six Sigma &amp; ISO 15189 Metrology</span>
          </button>

          <button
            id="tab-capa"
            onClick={() => setActiveTab('capa')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'capa'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>CAPA &amp; RCA Workflows</span>
            {openCapasCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-rose-900/80 text-rose-300 text-[10px] font-bold border border-rose-700/60">
                {openCapasCount} Active
              </span>
            )}
          </button>

          <button
            id="tab-audit"
            onClick={() => setActiveTab('audit')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'audit'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>21 CFR Part 11 Audit Trail</span>
          </button>

          <button
            id="tab-master-data"
            onClick={() => setActiveTab('master-data')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'master-data'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Master Data &amp; Users</span>
          </button>

          <button
            id="tab-backup"
            onClick={() => setActiveTab('backup')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'backup'
                ? 'bg-slate-800 text-cyan-400 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>.pqbak Database &amp; Backups</span>
          </button>
        </nav>
      </div>
    </header>
  );
};

