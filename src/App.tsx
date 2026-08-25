import React, { useState, useEffect, useMemo } from 'react';
import { storageEngine } from './db/storageEngine';
import { AppState, Analyte, QCLot, QCRun, UserProfile, RuleConfiguration, WestgardRule } from './types';
import { Header, MainTabType } from './components/Header';
import { LeveyJenningsChart } from './components/LeveyJenningsChart';
import { WestgardInspector } from './components/WestgardInspector';
import { SixSigmaDashboard } from './components/SixSigmaDashboard';
import { CAPAManager } from './components/CAPAManager';
import { AuditTrailViewer } from './components/AuditTrailViewer';
import { BackupManager } from './components/BackupManager';
import { LabMasterManager } from './components/LabMasterManager';
import { DataEntryModal } from './components/DataEntryModal';
import { SoftDeleteModal } from './components/SoftDeleteModal';
import { AnalyteModal } from './components/modals/AnalyteModal';
import { QCLotModal } from './components/modals/QCLotModal';
import { AlertCircle, AlertTriangle, ArrowRight, ShieldCheck, Sparkles, Activity, Plus, Sliders } from 'lucide-react';

export default function App() {
  const [appState, setAppState] = useState<AppState>(storageEngine.getState());
  const [activeTab, setActiveTab] = useState<MainTabType>('levey-jennings');
  const [selectedAnalyteId, setSelectedAnalyteId] = useState<string>(
    storageEngine.getState().analytes[0]?.id || ''
  );
  const [selectedLotId, setSelectedLotId] = useState<string>(
    storageEngine.getState().qcLots.find((l) => l.analyteId === storageEngine.getState().analytes[0]?.id)?.id || ''
  );

  // Modals
  const [isDataEntryOpen, setIsDataEntryOpen] = useState(false);
  const [softDeleteRun, setSoftDeleteRun] = useState<QCRun | null>(null);
  const [selectedCapaId, setSelectedCapaId] = useState<string | null>(null);

  // Quick modals from Levey-Jennings
  const [quickAnalyteModalOpen, setQuickAnalyteModalOpen] = useState(false);
  const [quickLotModalOpen, setQuickLotModalOpen] = useState(false);

  // Subscribe to storage engine updates
  useEffect(() => {
    const unsubscribe = storageEngine.subscribe((newState) => {
      setAppState(newState);
    });
    return () => unsubscribe();
  }, []);

  // Ensure selected analyte and lot stay valid if master data changes
  useEffect(() => {
    if (!appState.analytes.some((a) => a.id === selectedAnalyteId)) {
      const firstAna = appState.analytes[0];
      if (firstAna) {
        setSelectedAnalyteId(firstAna.id);
        const firstLot = appState.qcLots.find((l) => l.analyteId === firstAna.id);
        if (firstLot) setSelectedLotId(firstLot.id);
      }
    }
  }, [appState.analytes, selectedAnalyteId]);

  // Current Analyte & Lots
  const currentAnalyte = useMemo(() => {
    return appState.analytes.find((a) => a.id === selectedAnalyteId) || appState.analytes[0];
  }, [appState.analytes, selectedAnalyteId]);

  const currentLots = useMemo(() => {
    if (!currentAnalyte) return [];
    return appState.qcLots.filter((l) => l.analyteId === currentAnalyte.id);
  }, [appState.qcLots, currentAnalyte]);

  const currentLot = useMemo(() => {
    return currentLots.find((l) => l.id === selectedLotId) || currentLots[0];
  }, [currentLots, selectedLotId]);

  // Current runs for the active lot
  const currentLotRuns = useMemo(() => {
    if (!currentLot) return [];
    return appState.qcRuns.filter((r) => r.lotId === currentLot.id);
  }, [appState.qcRuns, currentLot]);

  // Active open CAPAs
  const openCapasCount = useMemo(() => {
    return appState.capaRecords.filter((c) => c.status !== 'closed').length;
  }, [appState.capaRecords]);

  // Active violations summary for current lot
  const activeViolationsSummary = useMemo(() => {
    const activeRuns = currentLotRuns.filter((r) => !r.isSoftDeleted);
    const ruleCountMap = new Map<WestgardRule, number>();

    activeRuns.forEach((run) => {
      if (run.westgard.isViolation) {
        run.westgard.triggeredRules.forEach((rule) => {
          ruleCountMap.set(rule, (ruleCountMap.get(rule) || 0) + 1);
        });
      }
    });

    return Array.from(ruleCountMap.entries()).map(([rule, count]) => ({
      rule,
      count,
    }));
  }, [currentLotRuns]);

  // Check if current lot has active violation
  const latestViolationRun = useMemo(() => {
    const activeRuns = currentLotRuns.filter((r) => !r.isSoftDeleted);
    return [...activeRuns].reverse().find((r) => r.westgard.isViolation);
  }, [currentLotRuns]);

  // Handlers
  const handleSwitchUser = (userId: string) => {
    storageEngine.switchUser(userId);
  };

  const handleSaveUser = (userData: Omit<UserProfile, 'id'> | UserProfile, reason: string) => {
    if ('id' in userData && userData.id) {
      storageEngine.updateUser(userData as UserProfile, reason);
    } else {
      storageEngine.addUser(userData as Omit<UserProfile, 'id'>, reason);
    }
  };

  const handleDeleteUser = (userId: string, reason: string) => {
    return storageEngine.deleteUser(userId, reason);
  };

  const handleSaveAnalyte = (analyteData: Omit<Analyte, 'id'> | Analyte, reason: string) => {
    if ('id' in analyteData && analyteData.id) {
      storageEngine.updateAnalyte(analyteData as Analyte, reason);
    } else {
      const created = storageEngine.addAnalyte(analyteData as Omit<Analyte, 'id'>, reason);
      setSelectedAnalyteId(created.id);
    }
  };

  const handleSaveQCLot = (lotData: Omit<QCLot, 'id'> | QCLot, reason: string) => {
    if ('id' in lotData && lotData.id) {
      storageEngine.updateQCLot(lotData as QCLot, reason);
    } else {
      const created = storageEngine.addQCLot(lotData as Omit<QCLot, 'id'>, reason);
      setSelectedLotId(created.id);
      setSelectedAnalyteId(created.analyteId);
    }
  };

  const handleSwitchLot = (lotId: string) => {
    setSelectedLotId(lotId);
  };

  const handleSelectAnalyte = (analyteId: string) => {
    setSelectedAnalyteId(analyteId);
    const lots = appState.qcLots.filter((l) => l.analyteId === analyteId);
    if (lots.length > 0) {
      setSelectedLotId(lots[0].id);
    }
  };

  const handleAddSingleRun = (lotId: string, value: number, timestamp: string, comment?: string) => {
    return storageEngine.addQCRun(lotId, value, timestamp, comment);
  };

  const handleBatchImportCSV = (lotId: string, rows: Array<{ value: number; timestamp?: string; comment?: string }>) => {
    return storageEngine.batchImportQCRuns(lotId, rows);
  };

  const handleUpdateRuleConfigs = (configs: RuleConfiguration[], reason: string) => {
    storageEngine.updateRuleConfigurations(configs, reason);
  };

  const handleUpdateCapa = (capa: any, reason: string) => {
    storageEngine.updateCAPA(capa, reason);
  };

  const handleSignOffCapa = (capaId: string, pin: string, investigationNotes: string) => {
    return storageEngine.signOffCAPA(capaId, pin, investigationNotes);
  };

  const handleSoftDeleteRun = (runId: string, reason: string) => {
    storageEngine.softDeleteQCRun(runId, reason);
  };

  const handleExportPQBAK = () => {
    const jsonString = storageEngine.exportDatabaseBackup();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RMH_LAB_QC_${new Date().toISOString().slice(0, 10)}.pqbak`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestorePQBAK = (fileContent: string, reason: string) => {
    return storageEngine.restoreDatabaseBackup(fileContent, reason);
  };

  const handleResetToDemo = () => {
    storageEngine.resetToInitialDemo();
  };

  return (
    <div id="clinical-qc-app-root" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-cyan-500 selection:text-white">
      {/* Top Application Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeUser={appState.activeUser}
        allUsers={appState.users}
        onSwitchUser={handleSwitchUser}
        openNewRunModal={() => setIsDataEntryOpen(true)}
        openCapasCount={openCapasCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Out-of-Control Regulatory Warning Banner if any active violations exist */}
        {latestViolationRun && (
          <div
            id="out-of-control-alert-banner"
            className="bg-rose-950/40 border border-rose-800/90 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-rose-950/20 animate-in fade-in duration-200"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-rose-900/60 border border-rose-700/80 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-rose-300 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-rose-200 text-xs sm:text-sm">
                    Westgard Out-of-Control Rejection Detected on {currentAnalyte?.code} ({currentLot?.level})
                  </span>
                  <span className="px-2 py-0.2 rounded text-[10px] font-mono font-bold bg-rose-900 text-rose-200 border border-rose-700">
                    {latestViolationRun.westgard.triggeredRules.join(', ')}
                  </span>
                </div>
                <p className="text-xs text-rose-300/80">
                  Run #{latestViolationRun.runNumber} observed at {latestViolationRun.value} {currentAnalyte?.unit} (Z = {latestViolationRun.zScore}σ). Release of patient specimens is suspended pending CAPA resolution.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (latestViolationRun.capaId) {
                  setSelectedCapaId(latestViolationRun.capaId);
                  setActiveTab('capa');
                } else {
                  setActiveTab('capa');
                }
              }}
              className="px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <span>Review CAPA Resolution</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab 1: Levey-Jennings & Westgard Multi-Rule Evaluation */}
        {activeTab === 'levey-jennings' && currentAnalyte && currentLot && (
          <div className="space-y-5">
            {/* Analyte Channel Selector Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3.5">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Select Analytical Assay Channel:
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {appState.analytes.map((ana) => {
                  const isSelected = ana.id === currentAnalyte.id;
                  const hasViolation = appState.qcRuns.some(
                    (r) => !r.isSoftDeleted && r.westgard.isViolation && appState.qcLots.some((l) => l.id === r.lotId && l.analyteId === ana.id)
                  );

                  return (
                    <button
                      key={ana.id}
                      onClick={() => handleSelectAnalyte(ana.id)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      <span>{ana.code}</span>
                      <span className="text-[10px] opacity-75">({ana.name})</span>
                      {hasViolation && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                      )}
                    </button>
                  );
                })}

                <button
                  onClick={() => setQuickAnalyteModalOpen(true)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-800/60 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Add a new analytical assay channel"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Assay</span>
                </button>
              </div>
            </div>

            {/* Dynamic Levey-Jennings Chart */}
            <LeveyJenningsChart
              analyte={currentAnalyte}
              lot={currentLot}
              allLotsForAnalyte={currentLots}
              runs={currentLotRuns}
              onSelectRun={(run) => {}}
              onOpenCapa={(capaId) => {
                setSelectedCapaId(capaId);
                setActiveTab('capa');
              }}
              onSoftDeleteRun={(runId) => {
                const run = appState.qcRuns.find((r) => r.id === runId);
                if (run) setSoftDeleteRun(run);
              }}
              onSwitchLot={handleSwitchLot}
            />

            {/* Westgard Multi-Rule Evaluation & Rule Matrix Configurator */}
            <WestgardInspector
              ruleConfigs={appState.ruleConfigurations}
              onUpdateRuleConfigs={handleUpdateRuleConfigs}
              userRole={appState.activeUser.role}
              activeViolationsSummary={activeViolationsSummary}
            />
          </div>
        )}

        {/* Tab 2: Six Sigma & ISO 15189 Metrology Analytics */}
        {activeTab === 'six-sigma' && (
          <SixSigmaDashboard
            analytes={appState.analytes}
            qcLots={appState.qcLots}
            allRuns={appState.qcRuns}
            selectedAnalyteId={selectedAnalyteId}
            onSelectAnalyte={handleSelectAnalyte}
          />
        )}

        {/* Tab 3: CAPA & Root Cause Logging Workflows */}
        {activeTab === 'capa' && (
          <CAPAManager
            capas={appState.capaRecords}
            activeUser={appState.activeUser}
            onUpdateCapa={handleUpdateCapa}
            onSignOffCapa={handleSignOffCapa}
            selectedCapaId={selectedCapaId || undefined}
            onSelectCapa={(id) => setSelectedCapaId(id)}
          />
        )}

        {/* Tab 4: 21 CFR Part 11 Audit Trail */}
        {activeTab === 'audit' && (
          <AuditTrailViewer
            logs={appState.auditLogs}
            users={appState.users}
          />
        )}

        {/* Tab 5: Lab Master Data, Personnel, Analytes & QC Lots */}
        {activeTab === 'master-data' && (
          <LabMasterManager
            users={appState.users}
            analytes={appState.analytes}
            qcLots={appState.qcLots}
            instruments={appState.instruments}
            qcRuns={appState.qcRuns}
            activeUser={appState.activeUser}
            onSaveUser={handleSaveUser}
            onDeleteUser={handleDeleteUser}
            onSwitchUser={handleSwitchUser}
            onSaveAnalyte={handleSaveAnalyte}
            onSaveQCLot={handleSaveQCLot}
          />
        )}

        {/* Tab 6: Database & .pqbak Backup Management */}
        {activeTab === 'backup' && (
          <BackupManager
            appState={appState}
            activeUser={appState.activeUser}
            onExportPQBAK={handleExportPQBAK}
            onRestorePQBAK={handleRestorePQBAK}
            onResetToDemo={handleResetToDemo}
          />
        )}
      </main>

      {/* Global Data Entry & CSV Batch Upload Modal */}
      <DataEntryModal
        isOpen={isDataEntryOpen}
        onClose={() => setIsDataEntryOpen(false)}
        analytes={appState.analytes}
        qcLots={appState.qcLots}
        activeUser={appState.activeUser}
        onAddSingleRun={handleAddSingleRun}
        onBatchImportCSV={handleBatchImportCSV}
      />

      {/* Quick Analyte Modal */}
      <AnalyteModal
        isOpen={quickAnalyteModalOpen}
        onClose={() => setQuickAnalyteModalOpen(false)}
        analyteToEdit={null}
        instruments={appState.instruments}
        onSaveAnalyte={handleSaveAnalyte}
        currentUser={appState.activeUser}
      />

      {/* Quick QC Lot Modal */}
      <QCLotModal
        isOpen={quickLotModalOpen}
        onClose={() => setQuickLotModalOpen(false)}
        lotToEdit={null}
        analytes={appState.analytes}
        preselectedAnalyteId={selectedAnalyteId}
        onSaveLot={handleSaveQCLot}
        currentUser={appState.activeUser}
      />

      {/* 21 CFR Soft-Delete Modal */}
      <SoftDeleteModal
        isOpen={!!softDeleteRun}
        onClose={() => setSoftDeleteRun(null)}
        run={softDeleteRun}
        activeUser={appState.activeUser}
        onConfirmSoftDelete={handleSoftDeleteRun}
      />
    </div>
  );
}

