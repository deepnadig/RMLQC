export type UserRole = 'technician' | 'quality_manager' | 'lab_director' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  role: UserRole;
  email: string;
  department: string;
  signatureId: string;
  pin: string; // Used for 21 CFR Part 11 electronic signature confirmation
}

export interface Instrument {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  manufacturer: string;
  department: string;
  location: string;
  status: 'operational' | 'maintenance' | 'offline';
  lastCalibrationDate: string;
}

export interface Analyte {
  id: string;
  code: string;
  name: string;
  unit: string;
  department: string;
  methodology: string;
  instrumentId: string;
  // Clinical Regulatory & Metrology Limits
  teaPercent: number; // Allowable Total Error (CLIA '88 / 2024 or Ricos Biological Variation)
  teaSource: 'CLIA 2024' | 'Ricos Desirable' | 'CAP' | 'Custom Lab';
  peerGroupMean?: number;
  peerGroupSD?: number;
  allowableBiasPercent?: number;
  clinicalSignificance: string;
}

export type QCLevel = 'Level 1' | 'Level 2' | 'Level 3';

export interface QCLot {
  id: string;
  analyteId: string;
  lotNumber: string;
  level: QCLevel;
  levelDescription: string; // e.g. "Normal", "Pathological High", "Low Abnormal"
  targetMean: number;
  targetSD: number;
  targetCV: number; // Calculated (%): (SD/Mean)*100
  manufacturer: string;
  expirationDate: string;
  openedDate: string;
  status: 'active' | 'expired' | 'depleted' | 'archived';
  matrix: 'Human Serum' | 'Whole Blood' | 'Plasma' | 'Urine' | 'CSF' | 'Aqueous';
}

export type WestgardRule = 
  | '1_2s'      // 1 point > 2SD (Warning)
  | '1_3s'      // 1 point > 3SD (Random error - Reject)
  | '2_2s'      // 2 consecutive points > 2SD on same side (Systematic error - Reject)
  | 'R_4s'      // Difference between consecutive points or between levels exceeds 4SD (Random error - Reject)
  | '4_1s'      // 4 consecutive points > 1SD on same side (Systematic error - Reject)
  | '10_x'      // 10 consecutive points on same side of mean (Systematic shift - Reject)
  | '2_of_3_2s' // 2 out of 3 points > 2SD on same side (Optional reject)
  | '7_T'       // 7 consecutive points strictly increasing or strictly decreasing (Trend - Reject)
  | '12_x';     // 12 consecutive points on same side of mean

export type WestgardErrorType = 
  | 'None' 
  | 'Warning' 
  | 'Random Error' 
  | 'Systematic Error' 
  | 'Systematic Shift' 
  | 'Systematic Trend' 
  | 'Multi-Rule Failure';

export interface WestgardEvaluationResult {
  isWarning: boolean;
  isViolation: boolean;
  triggeredRules: WestgardRule[];
  pointsInvolved: number[]; // Indices of points involved in this violation
  errorType: WestgardErrorType;
  summary: string;
  recommendedAction: string;
}

export interface QCRun {
  id: string;
  analyteId: string;
  lotId: string;
  level: QCLevel;
  timestamp: string; // ISO 8601
  runNumber: number;
  value: number;
  zScore: number; // (value - targetMean) / targetSD
  westgard: WestgardEvaluationResult;
  operatorId: string;
  operatorName: string;
  status: 'accepted' | 'warning' | 'rejected' | 're-run';
  comment?: string;
  capaId?: string; // Linked CAPA if rejected
  isSoftDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;
}

export type CAPAStatus = 'open' | 'under_investigation' | 'correction_applied' | 'verified' | 'closed';

export type RootCauseCategory = 
  | 'calibration_drift'
  | 'reagent_lot_degradation'
  | 'control_reconstitution_error'
  | 'pipetting_dilution_error'
  | 'instrument_optics_hardware'
  | 'temperature_environmental'
  | 'operator_technique'
  | 'maintenance_overdue'
  | 'other';

export interface CAPARecord {
  id: string;
  qcRunId: string;
  analyteId: string;
  analyteName: string;
  lotId: string;
  lotNumber: string;
  level: QCLevel;
  violatedRules: WestgardRule[];
  errorType: string;
  qcValue: number;
  targetMean: number;
  targetSD: number;
  zScore: number;
  status: CAPAStatus;
  rootCauseCategory: RootCauseCategory;
  rootCauseDetails: string;
  immediateCorrection: string;
  preventiveAction: string;
  verificationRunId?: string;
  verificationValue?: number;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  signedOffBy?: string;
  signedOffByName?: string;
  signedOffAt?: string;
  electronicSignatureHash?: string;
  investigationNotes?: string;
  aiTroubleshootingAdvice?: string[];
}

export type AuditAction = 
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'SOFT_DELETE'
  | 'REACTIVATE'
  | 'SIGN_OFF'
  | 'EXPORT_BACKUP'
  | 'IMPORT_BACKUP'
  | 'RULE_CONFIG_CHANGE'
  | 'CAPA_UPDATE'
  | 'AUTHENTICATION';

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: AuditAction;
  entityType: 'QCRun' | 'CAPA' | 'Analyte' | 'QCLot' | 'Instrument' | 'DatabaseBackup' | 'RuleConfig' | 'Auth' | 'User';
  entityId: string;
  previousValue?: string;
  newValue?: string;
  reason: string;
  signatureId?: string;
  ipAddress?: string;
}

export interface SixSigmaMetrics {
  analyteId: string;
  lotId: string;
  sampleCount: number;
  observedMean: number;
  targetMean: number;
  observedSD: number;
  targetSD: number;
  cvPercent: number; // (SD / Mean) * 100
  biasPercent: number; // ((ObservedMean - TargetMean) / TargetMean) * 100
  totalErrorObserved: number; // Bias% + 1.65 * CV% (90% confidence) or Bias% + 2 * CV%
  teaPercent: number; // Allowable Total Error
  sigmaMetric: number; // (TEa% - |Bias%|) / CV%
  qualityGoalIndex: number; // Bias% / (1.5 * CV%)
  qgiDiagnosis: 'Imprecision Problem' | 'Inaccuracy (Bias) Problem' | 'Both Imprecision & Inaccuracy' | 'Well Controlled';
  performanceCategory: 'World Class (>6σ)' | 'Excellent (5-6σ)' | 'Good (4-5σ)' | 'Marginal (3-4σ)' | 'Poor (2-3σ)' | 'Unacceptable (<2σ)';
  // ISO 15189 Metrology Uncertainty
  standardUncertainty_uc: number; // Combined standard uncertainty
  expandedUncertainty_U: number; // U = k * u_c (k=2 for 95% CI)
  coverageFactor_k: number;
}

export interface RuleConfiguration {
  rule: WestgardRule;
  enabled: boolean;
  isRejection: boolean; // true = Rejection, false = Warning
  name: string;
  formula: string;
  errorType: 'Warning' | 'Random Error' | 'Systematic Error' | 'Systematic Shift' | 'Trend';
  description: string;
}

export interface DatabaseBackupContainer {
  format: 'PQBAK-CLINICAL-QC';
  version: '1.0.0';
  exportedAt: string;
  exportedBy: string;
  checksum: string;
  recordCounts: {
    analytes: number;
    instruments: number;
    qcLots: number;
    qcRuns: number;
    capas: number;
    auditLogs: number;
  };
  payload: {
    analytes: Analyte[];
    instruments: Instrument[];
    qcLots: QCLot[];
    qcRuns: QCRun[];
    capas: CAPARecord[];
    auditLogs: AuditLog[];
    ruleConfigs: RuleConfiguration[];
  };
}

export type AuditLogEntry = AuditLog;

export interface AppState {
  users: UserProfile[];
  activeUser: UserProfile;
  instruments: Instrument[];
  analytes: Analyte[];
  qcLots: QCLot[];
  qcRuns: QCRun[];
  capaRecords: CAPARecord[];
  auditLogs: AuditLog[];
  ruleConfigurations: RuleConfiguration[];
}
