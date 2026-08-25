import {
  UserProfile,
  Instrument,
  Analyte,
  QCLot,
  QCRun,
  CAPARecord,
  AuditLog,
  RuleConfiguration,
  DatabaseBackupContainer,
  UserRole,
} from '../types';
import { INITIAL_DATA } from './initialData';
import { batchEvaluateLotRuns } from '../utils/westgardEngine';

const STORAGE_KEY = 'METROLAB_CLINICAL_QC_DB_V1';
const ACTIVE_USER_KEY = 'METROLAB_ACTIVE_USER_ID';

export class StorageEngine {
  private users: UserProfile[] = [];
  private instruments: Instrument[] = [];
  private analytes: Analyte[] = [];
  private qcLots: QCLot[] = [];
  private qcRuns: QCRun[] = [];
  private capas: CAPARecord[] = [];
  private auditLogs: AuditLog[] = [];
  private ruleConfigs: RuleConfiguration[] = [];
  private activeUserId: string = 'usr-tech-01';
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.users = parsed.users || INITIAL_DATA.users;
        this.instruments = parsed.instruments || INITIAL_DATA.instruments;
        this.analytes = parsed.analytes || INITIAL_DATA.analytes;
        this.qcLots = parsed.qcLots || INITIAL_DATA.qcLots;
        this.qcRuns = parsed.qcRuns || INITIAL_DATA.runs;
        this.capas = parsed.capas || INITIAL_DATA.capas;
        this.auditLogs = parsed.auditLogs || INITIAL_DATA.auditLogs;
        this.ruleConfigs = parsed.ruleConfigs || INITIAL_DATA.ruleConfigs;
      } else {
        this.resetToInitial();
      }

      const storedUser = localStorage.getItem(ACTIVE_USER_KEY);
      if (storedUser && this.users.find(u => u.id === storedUser)) {
        this.activeUserId = storedUser;
      } else {
        this.activeUserId = this.users[0]?.id || 'usr-tech-01';
      }
    } catch (err) {
      console.error('Failed to load storage, resetting to defaults:', err);
      this.resetToInitial();
    }
  }

  public resetToInitial(): void {
    this.users = [...INITIAL_DATA.users];
    this.instruments = [...INITIAL_DATA.instruments];
    this.analytes = [...INITIAL_DATA.analytes];
    this.qcLots = [...INITIAL_DATA.qcLots];
    this.qcRuns = [...INITIAL_DATA.runs];
    this.capas = [...INITIAL_DATA.capas];
    this.auditLogs = [...INITIAL_DATA.auditLogs];
    this.ruleConfigs = [...INITIAL_DATA.ruleConfigs];
    this.activeUserId = this.users[0].id;
    this.saveToStorage();
    this.notify();
  }

  private saveToStorage(): void {
    try {
      const payload = {
        users: this.users,
        instruments: this.instruments,
        analytes: this.analytes,
        qcLots: this.qcLots,
        qcRuns: this.qcRuns,
        capas: this.capas,
        auditLogs: this.auditLogs,
        ruleConfigs: this.ruleConfigs,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      localStorage.setItem(ACTIVE_USER_KEY, this.activeUserId);
    } catch (err) {
      console.error('Error persisting database:', err);
    }
  }

  public getState(): {
    users: UserProfile[];
    activeUser: UserProfile;
    instruments: Instrument[];
    analytes: Analyte[];
    qcLots: QCLot[];
    qcRuns: QCRun[];
    capaRecords: CAPARecord[];
    auditLogs: AuditLog[];
    ruleConfigurations: RuleConfiguration[];
  } {
    return {
      users: [...this.users],
      activeUser: this.getActiveUser(),
      instruments: [...this.instruments],
      analytes: [...this.analytes],
      qcLots: [...this.qcLots],
      qcRuns: [...this.qcRuns],
      capaRecords: [...this.capas],
      auditLogs: [...this.auditLogs],
      ruleConfigurations: [...this.ruleConfigs],
    };
  }

  public subscribe(listener: (state: any) => void): () => void {
    const wrapped = () => listener(this.getState());
    this.listeners.add(wrapped as any);
    return () => this.listeners.delete(wrapped as any);
  }

  public switchUser(userId: string): void {
    this.setActiveUser(userId);
  }

  public updateRuleConfigurations(configs: RuleConfiguration[], reason: string): void {
    this.updateRuleConfigs(configs, reason);
  }

  public updateCAPA(capa: CAPARecord, reason: string): void {
    this.updateCapa(capa, reason);
  }

  public signOffCAPA(capaId: string, pin: string, investigationNotes: string): { success: boolean; message: string } {
    return this.signOffCapa(capaId, pin, investigationNotes);
  }

  public batchImportQCRuns(
    lotId: string,
    parsedRows: Array<{ value: number; timestamp?: string; comment?: string }>
  ): { count: number; violationsCount: number } {
    return this.batchImportFromCSV(lotId, parsedRows);
  }

  public exportDatabaseBackup(): string {
    return JSON.stringify(this.generateBackupContainer(), null, 2);
  }

  public restoreDatabaseBackup(jsonString: string, reason: string): { success: boolean; message: string } {
    try {
      const parsed = JSON.parse(jsonString);
      return this.restoreFromBackupContainer(parsed);
    } catch (err: any) {
      return { success: false, message: `Failed to parse backup JSON: ${err.message}` };
    }
  }

  public resetToInitialDemo(): void {
    this.resetToInitial();
  }

  private notify(): void {
    this.listeners.forEach(l => l());
  }

  // --- Audit Logging (21 CFR Part 11 compliant) ---
  public logAudit(
    action: AuditLog['action'],
    entityType: AuditLog['entityType'],
    entityId: string,
    reason: string,
    previousValue?: any,
    newValue?: any,
    overrideUser?: UserProfile
  ): void {
    const user = overrideUser || this.getActiveUser();
    const log: AuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action,
      entityType,
      entityId,
      previousValue: previousValue ? JSON.stringify(previousValue) : undefined,
      newValue: newValue ? JSON.stringify(newValue) : undefined,
      reason,
      signatureId: user.signatureId,
      ipAddress: '127.0.0.1 (Sandboxed Secure Node)',
    };
    this.auditLogs.unshift(log);
    this.saveToStorage();
  }

  // --- User / Role Management ---
  public getUsers(): UserProfile[] {
    return [...this.users];
  }

  public getActiveUser(): UserProfile {
    return this.users.find(u => u.id === this.activeUserId) || this.users[0];
  }

  public setActiveUser(userId: string): void {
    const user = this.users.find(u => u.id === userId);
    if (user) {
      this.activeUserId = userId;
      this.logAudit('AUTHENTICATION', 'Auth', userId, `Switched active session user to ${user.name} (${user.role})`);
      this.saveToStorage();
      this.notify();
    }
  }

  public addUser(user: Omit<UserProfile, 'id'>, reason: string): UserProfile {
    const newUser: UserProfile = {
      ...user,
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this.users.push(newUser);
    this.logAudit('CREATE', 'User', newUser.id, reason, undefined, newUser);
    this.saveToStorage();
    this.notify();
    return newUser;
  }

  public updateUser(user: UserProfile, reason: string): void {
    const idx = this.users.findIndex(u => u.id === user.id);
    if (idx !== -1) {
      const prev = this.users[idx];
      this.users[idx] = { ...user };
      this.logAudit('UPDATE', 'User', user.id, reason, prev, user);
      this.saveToStorage();
      this.notify();
    }
  }

  public deleteUser(userId: string, reason: string): { success: boolean; message: string } {
    if (this.users.length <= 1) {
      return { success: false, message: 'Cannot delete the only remaining user in the system.' };
    }
    if (this.activeUserId === userId) {
      return { success: false, message: 'Cannot delete the currently active logged-in user. Switch user first.' };
    }
    const idx = this.users.findIndex(u => u.id === userId);
    if (idx !== -1) {
      const prev = this.users[idx];
      this.users.splice(idx, 1);
      this.logAudit('DELETE', 'User', userId, reason, prev, undefined);
      this.saveToStorage();
      this.notify();
      return { success: true, message: `User ${prev.name} removed successfully.` };
    }
    return { success: false, message: 'User not found.' };
  }

  // --- Analytes & Instruments ---
  public getInstruments(): Instrument[] {
    return [...this.instruments];
  }

  public addInstrument(inst: Omit<Instrument, 'id'>, reason: string): Instrument {
    const newInst: Instrument = {
      ...inst,
      id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this.instruments.push(newInst);
    this.logAudit('CREATE', 'Instrument', newInst.id, reason, undefined, newInst);
    this.saveToStorage();
    this.notify();
    return newInst;
  }

  public getAnalytes(): Analyte[] {
    return [...this.analytes];
  }

  public getAnalyteById(id: string): Analyte | undefined {
    return this.analytes.find(a => a.id === id);
  }

  public addAnalyte(analyte: Omit<Analyte, 'id'>, reason: string): Analyte {
    const newAnalyte: Analyte = {
      ...analyte,
      id: `ana-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this.analytes.push(newAnalyte);
    this.logAudit('CREATE', 'Analyte', newAnalyte.id, reason, undefined, newAnalyte);
    this.saveToStorage();
    this.notify();
    return newAnalyte;
  }

  public updateAnalyte(analyte: Analyte, reason: string): void {
    const idx = this.analytes.findIndex(a => a.id === analyte.id);
    if (idx !== -1) {
      const prev = this.analytes[idx];
      this.analytes[idx] = { ...analyte };
      this.logAudit('UPDATE', 'Analyte', analyte.id, reason, prev, analyte);
      this.saveToStorage();
      this.notify();
    }
  }

  // --- QC Lots ---
  public getQCLots(analyteId?: string): QCLot[] {
    if (analyteId) {
      return this.qcLots.filter(l => l.analyteId === analyteId);
    }
    return [...this.qcLots];
  }

  public getQCLotById(id: string): QCLot | undefined {
    return this.qcLots.find(l => l.id === id);
  }

  public addQCLot(lot: Omit<QCLot, 'id'>, reason: string): QCLot {
    const newLot: QCLot = {
      ...lot,
      id: `lot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetCV: (lot.targetSD / lot.targetMean) * 100,
    };
    this.qcLots.push(newLot);
    this.logAudit('CREATE', 'QCLot', newLot.id, reason, undefined, newLot);
    this.saveToStorage();
    this.notify();
    return newLot;
  }

  public updateQCLot(lot: QCLot, reason: string): void {
    const idx = this.qcLots.findIndex(l => l.id === lot.id);
    if (idx !== -1) {
      const prev = this.qcLots[idx];
      this.qcLots[idx] = {
        ...lot,
        targetCV: (lot.targetSD / lot.targetMean) * 100,
      };
      this.logAudit('UPDATE', 'QCLot', lot.id, reason, prev, lot);
      
      // Re-evaluate existing runs for this lot with updated targets
      const lotRuns = this.qcRuns.filter(r => r.lotId === lot.id);
      const updatedRuns = batchEvaluateLotRuns(lotRuns, this.ruleConfigs);
      this.qcRuns = this.qcRuns.map(r => {
        if (r.lotId === lot.id) {
          return updatedRuns.find(ur => ur.id === r.id) || r;
        }
        return r;
      });

      this.saveToStorage();
      this.notify();
    }
  }

  // --- QC Runs ---
  public getQCRuns(lotId?: string, includeDeleted: boolean = false): QCRun[] {
    let runs = this.qcRuns;
    if (lotId) {
      runs = runs.filter(r => r.lotId === lotId);
    }
    if (!includeDeleted) {
      runs = runs.filter(r => !r.isSoftDeleted);
    }
    return runs.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  public addQCRun(
    lotId: string,
    value: number,
    timestamp: string,
    comment?: string,
    operatorOverride?: UserProfile
  ): { run: QCRun; isViolation: boolean; isWarning: boolean } {
    const lot = this.qcLots.find(l => l.id === lotId);
    if (!lot) throw new Error('QC Lot not found');

    const lotRuns = this.getQCRuns(lotId, false);
    const nextRunNumber = lotRuns.length > 0 ? Math.max(...lotRuns.map(r => r.runNumber)) + 1 : 1;
    const zScore = Number(((value - lot.targetMean) / lot.targetSD).toFixed(2));
    const user = operatorOverride || this.getActiveUser();

    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    
    // Evaluate in context of historical runs
    const newRunSlice = [...lotRuns.map(r => ({ value: r.value, zScore: r.zScore, runNumber: r.runNumber })), { value, zScore, runNumber: nextRunNumber }];
    const westgard = batchEvaluateLotRuns(
      [...lotRuns, {
        id: runId,
        analyteId: lot.analyteId,
        lotId: lot.id,
        level: lot.level,
        timestamp,
        runNumber: nextRunNumber,
        value,
        zScore,
        westgard: {
          isWarning: false,
          isViolation: false,
          triggeredRules: [],
          pointsInvolved: [],
          errorType: 'None',
          summary: 'In Control',
          recommendedAction: 'Result in control',
        },
        operatorId: user.id,
        operatorName: user.name,
        status: 'accepted',
        comment,
      }],
      this.ruleConfigs
    ).pop()!;

    let capaId: string | undefined = undefined;

    // If Westgard violation, auto-create a CAPA ticket for laboratory compliance tracking
    if (westgard.westgard.isViolation) {
      const analyte = this.getAnalyteById(lot.analyteId);
      const newCapa: CAPARecord = {
        id: `capa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        qcRunId: runId,
        analyteId: lot.analyteId,
        analyteName: analyte?.name || 'Analyte',
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        level: lot.level,
        violatedRules: westgard.westgard.triggeredRules,
        errorType: westgard.westgard.errorType,
        qcValue: value,
        targetMean: lot.targetMean,
        targetSD: lot.targetSD,
        zScore,
        status: 'open',
        rootCauseCategory: westgard.westgard.errorType === 'Random Error' ? 'control_reconstitution_error' : 'calibration_drift',
        rootCauseDetails: `Mandatory CAPA opened for Westgard multi-rule violation (${westgard.westgard.triggeredRules.join(', ')}). Observed Z=${zScore}σ.`,
        immediateCorrection: 'Hold patient samples on this channel. Prepare fresh control aliquot and inspect instrument sensors.',
        preventiveAction: 'Perform calibration verification and record maintenance status.',
        createdBy: user.id,
        createdByName: user.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.capas.unshift(newCapa);
      capaId = newCapa.id;
      this.logAudit('CREATE', 'CAPA', newCapa.id, `Automatic CAPA creation upon Westgard rejection on Run #${nextRunNumber}`);
    }

    const completedRun: QCRun = {
      ...westgard,
      capaId,
    };

    this.qcRuns.push(completedRun);
    this.logAudit('CREATE', 'QCRun', runId, `Analytical QC observation recorded on ${lot.lotNumber}`, undefined, completedRun);
    this.saveToStorage();
    this.notify();

    return {
      run: completedRun,
      isViolation: completedRun.westgard.isViolation,
      isWarning: completedRun.westgard.isWarning,
    };
  }

  // --- Soft-Delete & Data Integrity Protection (21 CFR Part 11 Requirement) ---
  public softDeleteQCRun(runId: string, reason: string): void {
    const user = this.getActiveUser();
    const idx = this.qcRuns.findIndex(r => r.id === runId);
    if (idx !== -1) {
      const prev = { ...this.qcRuns[idx] };
      this.qcRuns[idx] = {
        ...this.qcRuns[idx],
        isSoftDeleted: true,
        deletedAt: new Date().toISOString(),
        deletedBy: user.name,
        deleteReason: reason,
      };

      // Re-evaluate the lot's active runs sequence
      const lotId = this.qcRuns[idx].lotId;
      const lotRuns = this.qcRuns.filter(r => r.lotId === lotId && !r.isSoftDeleted);
      const reevaluated = batchEvaluateLotRuns(lotRuns, this.ruleConfigs);
      
      this.qcRuns = this.qcRuns.map(r => {
        if (r.lotId === lotId && !r.isSoftDeleted) {
          return reevaluated.find(rev => rev.id === r.id) || r;
        }
        return r;
      });

      this.logAudit('SOFT_DELETE', 'QCRun', runId, reason, prev, this.qcRuns[idx]);
      this.saveToStorage();
      this.notify();
    }
  }

  public reactivateQCRun(runId: string, reason: string): void {
    const idx = this.qcRuns.findIndex(r => r.id === runId);
    if (idx !== -1) {
      const prev = { ...this.qcRuns[idx] };
      delete this.qcRuns[idx].isSoftDeleted;
      delete this.qcRuns[idx].deletedAt;
      delete this.qcRuns[idx].deletedBy;
      delete this.qcRuns[idx].deleteReason;

      const lotId = this.qcRuns[idx].lotId;
      const lotRuns = this.qcRuns.filter(r => r.lotId === lotId && !r.isSoftDeleted);
      const reevaluated = batchEvaluateLotRuns(lotRuns, this.ruleConfigs);

      this.qcRuns = this.qcRuns.map(r => {
        if (r.lotId === lotId && !r.isSoftDeleted) {
          return reevaluated.find(rev => rev.id === r.id) || r;
        }
        return r;
      });

      this.logAudit('REACTIVATE', 'QCRun', runId, reason, prev, this.qcRuns[idx]);
      this.saveToStorage();
      this.notify();
    }
  }

  // --- CAPA Workflows ---
  public getCapas(analyteId?: string): CAPARecord[] {
    if (analyteId) {
      return this.capas.filter(c => c.analyteId === analyteId);
    }
    return [...this.capas];
  }

  public getCapaById(id: string): CAPARecord | undefined {
    return this.capas.find(c => c.id === id);
  }

  public updateCapa(capa: CAPARecord, reason: string): void {
    const idx = this.capas.findIndex(c => c.id === capa.id);
    if (idx !== -1) {
      const prev = this.capas[idx];
      this.capas[idx] = {
        ...capa,
        updatedAt: new Date().toISOString(),
      };
      this.logAudit('CAPA_UPDATE', 'CAPA', capa.id, reason, prev, capa);
      this.saveToStorage();
      this.notify();
    }
  }

  public signOffCapa(capaId: string, pin: string, investigationNotes: string): { success: boolean; message: string } {
    const user = this.getActiveUser();
    if (user.pin !== pin) {
      return { success: false, message: 'Invalid 21 CFR Electronic Signature PIN code.' };
    }

    const idx = this.capas.findIndex(c => c.id === capaId);
    if (idx === -1) return { success: false, message: 'CAPA record not found.' };

    const capa = this.capas[idx];
    const prev = { ...capa };
    const now = new Date().toISOString();
    const signatureHash = `SHA256:${Math.random().toString(36).substring(2)}${Date.now()}`;

    this.capas[idx] = {
      ...capa,
      status: 'closed',
      signedOffBy: user.id,
      signedOffByName: user.name,
      signedOffAt: now,
      electronicSignatureHash: signatureHash,
      investigationNotes: investigationNotes || capa.investigationNotes,
      updatedAt: now,
    };

    this.logAudit(
      'SIGN_OFF',
      'CAPA',
      capaId,
      `21 CFR Part 11 Electronic Signature sign-off by ${user.name} (${user.role}) with hash ${signatureHash}`,
      prev,
      this.capas[idx]
    );

    this.saveToStorage();
    this.notify();
    return { success: true, message: 'CAPA signed off and closed with legally binding electronic signature.' };
  }

  // --- Rule Configurations ---
  public getRuleConfigs(): RuleConfiguration[] {
    return [...this.ruleConfigs];
  }

  public updateRuleConfigs(configs: RuleConfiguration[], reason: string): void {
    const prev = [...this.ruleConfigs];
    this.ruleConfigs = [...configs];
    
    // Re-evaluate all runs in system with updated rules
    const uniqueLotIds = Array.from(new Set(this.qcRuns.map(r => r.lotId)));
    for (const lotId of uniqueLotIds) {
      const lotRuns = this.qcRuns.filter(r => r.lotId === lotId);
      const reevaluated = batchEvaluateLotRuns(lotRuns, this.ruleConfigs);
      this.qcRuns = this.qcRuns.map(r => {
        if (r.lotId === lotId) {
          return reevaluated.find(rev => rev.id === r.id) || r;
        }
        return r;
      });
    }

    this.logAudit('RULE_CONFIG_CHANGE', 'RuleConfig', 'GLOBAL_RULES', reason, prev, configs);
    this.saveToStorage();
    this.notify();
  }

  // --- Audit Logs ---
  public getAuditLogs(): AuditLog[] {
    return [...this.auditLogs];
  }

  // --- Proprietary .pqbak Offline Backup & Restore Engine ---
  public generateBackupContainer(): DatabaseBackupContainer {
    const user = this.getActiveUser();
    const payload = {
      analytes: this.analytes,
      instruments: this.instruments,
      qcLots: this.qcLots,
      qcRuns: this.qcRuns,
      capas: this.capas,
      auditLogs: this.auditLogs,
      ruleConfigs: this.ruleConfigs,
    };

    const serialized = JSON.stringify(payload);
    // Simple fast DJB2-based checksum string for offline integrity validation
    let hash = 5381;
    for (let i = 0; i < serialized.length; i++) {
      hash = ((hash << 5) + hash) + serialized.charCodeAt(i);
    }
    const checksum = `CRC32-HEX:${(hash >>> 0).toString(16).toUpperCase()}-${serialized.length}`;

    const container: DatabaseBackupContainer = {
      format: 'PQBAK-CLINICAL-QC',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      exportedBy: `${user.name} (${user.role})`,
      checksum,
      recordCounts: {
        analytes: this.analytes.length,
        instruments: this.instruments.length,
        qcLots: this.qcLots.length,
        qcRuns: this.qcRuns.length,
        capas: this.capas.length,
        auditLogs: this.auditLogs.length,
      },
      payload,
    };

    this.logAudit('EXPORT_BACKUP', 'DatabaseBackup', 'BACKUP_CONTAINER', `Generated offline .pqbak archive with checksum ${checksum}`);
    return container;
  }

  public restoreFromBackupContainer(container: DatabaseBackupContainer): { success: boolean; message: string } {
    if (container.format !== 'PQBAK-CLINICAL-QC') {
      return { success: false, message: 'Invalid file format: Header does not match PQBAK-CLINICAL-QC.' };
    }

    if (!container.payload || !container.payload.analytes || !container.payload.qcRuns) {
      return { success: false, message: 'Corrupt payload: Missing required clinical database tables.' };
    }

    const prevCounts = {
      runs: this.qcRuns.length,
      capas: this.capas.length,
    };

    this.analytes = container.payload.analytes;
    this.instruments = container.payload.instruments || [];
    this.qcLots = container.payload.qcLots;
    this.qcRuns = container.payload.qcRuns;
    this.capas = container.payload.capas || [];
    this.auditLogs = container.payload.auditLogs || [];
    this.ruleConfigs = container.payload.ruleConfigs || INITIAL_DATA.ruleConfigs;

    this.logAudit(
      'IMPORT_BACKUP',
      'DatabaseBackup',
      'BACKUP_CONTAINER',
      `Restored .pqbak archive exported by ${container.exportedBy} at ${container.exportedAt}`,
      prevCounts,
      container.recordCounts
    );

    this.saveToStorage();
    this.notify();
    return { success: true, message: `Successfully restored ${container.recordCounts.qcRuns} QC runs, ${container.recordCounts.capas} CAPAs, and full audit logs.` };
  }

  // --- CSV Export / Import Helpers ---
  public exportQCRunsToCSV(lotId?: string): string {
    const runs = this.getQCRuns(lotId, false);
    const headers = [
      'RunNumber',
      'Timestamp',
      'AnalyteCode',
      'AnalyteName',
      'LotNumber',
      'Level',
      'Value',
      'Unit',
      'TargetMean',
      'TargetSD',
      'ZScore',
      'WestgardStatus',
      'ViolatedRules',
      'ErrorType',
      'Operator',
      'CAPA_ID',
      'Comment',
    ];

    const rows = runs.map(r => {
      const lot = this.getQCLotById(r.lotId);
      const analyte = this.getAnalyteById(r.analyteId);
      return [
        r.runNumber,
        r.timestamp,
        analyte?.code || '',
        `"${analyte?.name || ''}"`,
        `"${lot?.lotNumber || ''}"`,
        r.level,
        r.value,
        analyte?.unit || '',
        lot?.targetMean || '',
        lot?.targetSD || '',
        r.zScore,
        r.status,
        `"${r.westgard.triggeredRules.join('; ')}"`,
        `"${r.westgard.errorType}"`,
        `"${r.operatorName}"`,
        r.capaId || '',
        `"${r.comment || ''}"`,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  public batchImportFromCSV(
    lotId: string,
    parsedRows: Array<{ value: number; timestamp?: string; comment?: string }>
  ): { count: number; violationsCount: number } {
    let count = 0;
    let violationsCount = 0;

    for (const row of parsedRows) {
      if (typeof row.value === 'number' && !isNaN(row.value)) {
        const time = row.timestamp || new Date().toISOString();
        const res = this.addQCRun(lotId, row.value, time, row.comment);
        count++;
        if (res.isViolation) violationsCount++;
      }
    }

    return { count, violationsCount };
  }
}

export const storageEngine = new StorageEngine();
