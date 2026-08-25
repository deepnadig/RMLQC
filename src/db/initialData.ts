import { UserProfile, Instrument, Analyte, QCLot, QCRun, CAPARecord, AuditLog } from '../types';
import { evaluateWestgardRules, DEFAULT_RULE_CONFIGS } from '../utils/westgardEngine';

export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'usr-tech-01',
    name: 'Sarah Chen, MLS(ASCP)ᶜᵐ',
    title: 'Medical Laboratory Scientist / QC Lead',
    role: 'technician',
    email: 's.chen@metrolab.org',
    department: 'Clinical Chemistry & Immunoassay',
    signatureId: 'SIG-SC-88392',
    pin: '1234',
  },
  {
    id: 'usr-qm-01',
    name: 'Dr. Marcus Vance, PhD, NRCC',
    title: 'Quality Assurance Manager & Metrologist',
    role: 'quality_manager',
    email: 'm.vance@metrolab.org',
    department: 'Quality Management & Compliance',
    signatureId: 'SIG-MV-99104',
    pin: '2345',
  },
  {
    id: 'usr-dir-01',
    name: 'Dr. Eleanor Reyes, MD, FCAP',
    title: 'Laboratory Medical Director / Pathologist',
    role: 'lab_director',
    email: 'e.reyes@metrolab.org',
    department: 'Pathology & Laboratory Medicine',
    signatureId: 'SIG-ER-10294',
    pin: '3456',
  },
  {
    id: 'usr-admin-01',
    name: 'David Thorne, CISA',
    title: 'LIMS System & 21 CFR Compliance Administrator',
    role: 'admin',
    email: 'admin@metrolab.org',
    department: 'Laboratory Informatics & Compliance',
    signatureId: 'SIG-DT-55102',
    pin: '4567',
  },
];

export const INITIAL_INSTRUMENTS: Instrument[] = [
  {
    id: 'inst-01',
    name: 'Roche Cobas 8000 (c702/e801)',
    model: 'Cobas 8000 Modular Analyzer',
    serialNumber: 'COB-8000-USA-4491',
    manufacturer: 'Roche Diagnostics',
    department: 'Core Laboratory Chemistry',
    location: 'Main Lab - Bay 4',
    status: 'operational',
    lastCalibrationDate: '2026-08-15',
  },
  {
    id: 'inst-02',
    name: 'Beckman Coulter DxC 700 AU',
    model: 'DxC 700 AU Clinical Chemistry System',
    serialNumber: 'BC-DXC700-8812',
    manufacturer: 'Beckman Coulter',
    department: 'Clinical Chemistry',
    location: 'Main Lab - Bay 2',
    status: 'operational',
    lastCalibrationDate: '2026-08-10',
  },
  {
    id: 'inst-03',
    name: 'Abbott Alinity ci-series',
    model: 'Alinity c/i Integrated Core System',
    serialNumber: 'ABB-ALN-7731',
    manufacturer: 'Abbott Laboratories',
    department: 'Immunochemistry',
    location: 'Main Lab - Bay 6',
    status: 'operational',
    lastCalibrationDate: '2026-08-18',
  },
];

export const INITIAL_ANALYTES: Analyte[] = [
  {
    id: 'ana-01',
    code: 'GLU',
    name: 'Glucose (Hexokinase)',
    unit: 'mg/dL',
    department: 'Clinical Chemistry',
    methodology: 'Hexokinase / G6PD Enzymatic UV',
    instrumentId: 'inst-01',
    teaPercent: 8.0, // CLIA 2024 standard
    teaSource: 'CLIA 2024',
    peerGroupMean: 100.2,
    peerGroupSD: 2.1,
    allowableBiasPercent: 2.5,
    clinicalSignificance: 'Diagnosis & monitoring of diabetes mellitus, hypoglycemia, and metabolic disorders.',
  },
  {
    id: 'ana-02',
    code: 'hs-cTnI',
    name: 'High-Sensitivity Troponin I',
    unit: 'ng/L',
    department: 'Immunochemistry',
    methodology: 'High-Sensitivity ECLIA Sandwich',
    instrumentId: 'inst-01',
    teaPercent: 20.0,
    teaSource: 'Ricos Desirable',
    peerGroupMean: 12.4,
    peerGroupSD: 0.65,
    allowableBiasPercent: 4.0,
    clinicalSignificance: 'Rapid triage and diagnosis of acute myocardial infarction (NSTEMI/STEMI).',
  },
  {
    id: 'ana-03',
    code: 'HbA1c',
    name: 'Hemoglobin A1c',
    unit: '%',
    department: 'Special Chemistry',
    methodology: 'Ion-Exchange HPLC (NGSP Certified)',
    instrumentId: 'inst-02',
    teaPercent: 6.0,
    teaSource: 'CLIA 2024',
    peerGroupMean: 5.42,
    peerGroupSD: 0.12,
    allowableBiasPercent: 1.8,
    clinicalSignificance: 'Gold standard 3-month glycemic control monitoring.',
  },
  {
    id: 'ana-04',
    code: 'K+',
    name: 'Potassium (ISE Direct)',
    unit: 'mmol/L',
    department: 'Clinical Chemistry',
    methodology: 'Ion Selective Electrode (Direct Potentiometry)',
    instrumentId: 'inst-01',
    teaPercent: 5.8, // ±0.3 mmol/L or 5.8%
    teaSource: 'CLIA 2024',
    peerGroupMean: 4.08,
    peerGroupSD: 0.08,
    allowableBiasPercent: 1.5,
    clinicalSignificance: 'Critical electrolyte assessing cardiac rhythm stability, renal function, and acid-base status.',
  },
  {
    id: 'ana-05',
    code: 'CREAT',
    name: 'Creatinine (IDMS-Traceable Enzymatic)',
    unit: 'mg/dL',
    department: 'Clinical Chemistry',
    methodology: 'Enzymatic Amidohydrolase IDMS-Traceable',
    instrumentId: 'inst-01',
    teaPercent: 10.0,
    teaSource: 'CLIA 2024',
    peerGroupMean: 0.96,
    peerGroupSD: 0.03,
    allowableBiasPercent: 2.0,
    clinicalSignificance: 'Renal clearance assessment, eGFR calculation, acute kidney injury staging.',
  },
  {
    id: 'ana-06',
    code: 'TSH',
    name: 'Thyroid Stimulating Hormone (3rd Gen)',
    unit: 'mIU/L',
    department: 'Immunochemistry',
    methodology: 'Chemiluminescent Microparticle Immunoassay',
    instrumentId: 'inst-03',
    teaPercent: 15.0,
    teaSource: 'CAP',
    peerGroupMean: 1.48,
    peerGroupSD: 0.05,
    allowableBiasPercent: 3.5,
    clinicalSignificance: 'Primary screening test for primary hypothyroidism and hyperthyroidism.',
  },
];

export const INITIAL_QC_LOTS: QCLot[] = [
  // Glucose Lots (Level 1 & Level 2)
  {
    id: 'lot-glu-l1',
    analyteId: 'ana-01',
    lotNumber: 'BIO-GLU-L1-2026A',
    level: 'Level 1',
    levelDescription: 'Normal Physiological Control',
    targetMean: 100.0,
    targetSD: 2.2,
    targetCV: 2.2,
    manufacturer: 'Bio-Rad Liquichek Assayed Plus',
    expirationDate: '2027-04-30',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
  {
    id: 'lot-glu-l2',
    analyteId: 'ana-01',
    lotNumber: 'BIO-GLU-L2-2026A',
    level: 'Level 2',
    levelDescription: 'Pathological High Glycemic Control',
    targetMean: 245.0,
    targetSD: 4.9,
    targetCV: 2.0,
    manufacturer: 'Bio-Rad Liquichek Assayed Plus',
    expirationDate: '2027-04-30',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
  // hs-cTnI Lots
  {
    id: 'lot-ctni-l1',
    analyteId: 'ana-02',
    lotNumber: 'BIO-CTNI-L1-9921',
    level: 'Level 1',
    levelDescription: 'Normal 99th Percentile Decision Limit',
    targetMean: 12.0,
    targetSD: 0.60,
    targetCV: 5.0,
    manufacturer: 'Bio-Rad Liquichek Cardiac Plus',
    expirationDate: '2027-06-30',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
  {
    id: 'lot-ctni-l2',
    analyteId: 'ana-02',
    lotNumber: 'BIO-CTNI-L2-9921',
    level: 'Level 2',
    levelDescription: 'Elevated Ischemic Threshold',
    targetMean: 85.0,
    targetSD: 3.4,
    targetCV: 4.0,
    manufacturer: 'Bio-Rad Liquichek Cardiac Plus',
    expirationDate: '2027-06-30',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
  // Potassium Lot
  {
    id: 'lot-k-l1',
    analyteId: 'ana-04',
    lotNumber: 'BIO-K-L1-4402',
    level: 'Level 1',
    levelDescription: 'Normal Electrolyte Control',
    targetMean: 4.10,
    targetSD: 0.08,
    targetCV: 1.95,
    manufacturer: 'Bio-Rad Liquichek ISE Electrolytes',
    expirationDate: '2027-03-31',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Aqueous',
  },
  {
    id: 'lot-k-l2',
    analyteId: 'ana-04',
    lotNumber: 'BIO-K-L2-4402',
    level: 'Level 2',
    levelDescription: 'Critical Hyperkalemia Control',
    targetMean: 6.80,
    targetSD: 0.12,
    targetCV: 1.76,
    manufacturer: 'Bio-Rad Liquichek ISE Electrolytes',
    expirationDate: '2027-03-31',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Aqueous',
  },
  // Creatinine Lot
  {
    id: 'lot-creat-l1',
    analyteId: 'ana-05',
    lotNumber: 'BIO-CR-L1-3310',
    level: 'Level 1',
    levelDescription: 'Normal Renal Function',
    targetMean: 0.95,
    targetSD: 0.03,
    targetCV: 3.16,
    manufacturer: 'Bio-Rad Multiqual Chemistry',
    expirationDate: '2027-05-31',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
  // HbA1c Lot
  {
    id: 'lot-hba1c-l1',
    analyteId: 'ana-03',
    lotNumber: 'BIO-A1C-L1-7782',
    level: 'Level 1',
    levelDescription: 'Normal Glycemic Status',
    targetMean: 5.40,
    targetSD: 0.11,
    targetCV: 2.04,
    manufacturer: 'Bio-Rad Lyphochek Diabetes Control',
    expirationDate: '2027-02-28',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Whole Blood',
  },
  // TSH Lot
  {
    id: 'lot-tsh-l1',
    analyteId: 'ana-06',
    lotNumber: 'BIO-TSH-L1-1190',
    level: 'Level 1',
    levelDescription: 'Euthyroid Physiological Level',
    targetMean: 1.50,
    targetSD: 0.05,
    targetCV: 3.33,
    manufacturer: 'Bio-Rad Liquichek Immunoassay Plus',
    expirationDate: '2027-08-31',
    openedDate: '2026-08-01',
    status: 'active',
    matrix: 'Human Serum',
  },
];

// Helper to generate realistic historical QC runs
function generateHistoricalRuns(): { runs: QCRun[]; capas: CAPARecord[]; auditLogs: AuditLog[] } {
  const allRuns: QCRun[] = [];
  const allCapas: CAPARecord[] = [];
  const allAuditLogs: AuditLog[] = [];

  // Seed Glucose Level 1 runs with clean data, a 1_2s warning, a 1_3s violation with CAPA, and a 10_x shift sequence
  const gluL1 = INITIAL_QC_LOTS[0]; // Glucose Level 1 (targetMean: 100.0, targetSD: 2.2)
  const baseDate = new Date('2026-08-01T07:00:00Z');

  // Multiplier offsets to create realistic clinical events
  // Runs 1-14: In control (Z between -1.2 and +1.1)
  // Run 15: Warning (1_2s, Z = +2.25)
  // Runs 16-20: In control return
  // Run 21: Out of control (1_3s, Z = +3.32) -> Triggers CAPA #CAPA-2026-001
  // Run 22: Repeat / verification run after reagent pack swap (Z = +0.45)
  // Runs 23-32: Systematic shift on positive side (Z between +1.1 and +1.8, triggering 4_1s and 10_x)
  // Run 33: Recalibration run (Z = -0.15)
  // Runs 34-40: Stable post-calibration
  const zOffsets = [
    0.2, -0.4, 0.7, -0.1, 0.5, -0.8, 0.3, 0.9, -0.3, 0.1,
    -0.6, 0.8, -0.2, 0.4, 
    2.25, // Run 15: 1_2s warning
    -0.3, 0.5, -0.7, 0.2, 0.6,
    3.35, // Run 21: 1_3s Rejection
    0.45, // Run 22: Post-CAPA verification
    1.25, 1.40, 1.30, 1.55, 1.15, 1.45, 1.20, 1.35, 1.50, 1.25, // Runs 23-32: 10_x & 4_1s shift
    -0.15, // Run 33: Recalibration
    0.10, -0.35, 0.25, -0.10, 0.40, -0.20, 0.05 // Runs 34-40
  ];

  const historicalSlice: Array<{ value: number; zScore: number; runNumber: number }> = [];

  for (let i = 0; i < zOffsets.length; i++) {
    const runNum = i + 1;
    const runTime = new Date(baseDate.getTime() + i * 12 * 60 * 60 * 1000); // Every 12 hours
    const z = zOffsets[i];
    const val = Number((gluL1.targetMean + z * gluL1.targetSD).toFixed(1));
    const runId = `run-glu-l1-${String(runNum).padStart(3, '0')}`;

    const currentSliceItem = { value: val, zScore: z, runNumber: runNum };
    historicalSlice.push(currentSliceItem);

    const westgard = evaluateWestgardRules(currentSliceItem, historicalSlice, DEFAULT_RULE_CONFIGS);

    let status: QCRun['status'] = 'accepted';
    let capaId: string | undefined = undefined;

    if (westgard.isViolation) {
      status = 'rejected';
      if (runNum === 21) {
        capaId = 'capa-2026-001';
      } else if (runNum >= 26 && runNum <= 32) {
        capaId = 'capa-2026-002';
      }
    } else if (westgard.isWarning) {
      status = 'warning';
    }

    const run: QCRun = {
      id: runId,
      analyteId: gluL1.analyteId,
      lotId: gluL1.id,
      level: gluL1.level,
      timestamp: runTime.toISOString(),
      runNumber: runNum,
      value: val,
      zScore: Number(z.toFixed(2)),
      westgard,
      operatorId: i % 2 === 0 ? 'usr-tech-01' : 'usr-qm-01',
      operatorName: i % 2 === 0 ? 'Sarah Chen, MLS(ASCP)ᶜᵐ' : 'Dr. Marcus Vance, PhD',
      status,
      comment: runNum === 21 ? 'Random spike. Pipette micro-bubble or reconstitute error suspected.' : undefined,
      capaId,
    };

    allRuns.push(run);

    // Initial audit log for run creation
    allAuditLogs.push({
      id: `audit-${runId}`,
      timestamp: runTime.toISOString(),
      userId: run.operatorId,
      userName: run.operatorName,
      userRole: i % 2 === 0 ? 'technician' : 'quality_manager',
      action: 'CREATE',
      entityType: 'QCRun',
      entityId: runId,
      newValue: JSON.stringify({ value: val, zScore: z, status }),
      reason: 'Routine scheduled analytical QC run (Shift Start)',
      signatureId: i % 2 === 0 ? 'SIG-SC-88392' : 'SIG-MV-99104',
      ipAddress: '10.240.12.88',
    });
  }

  // Pre-seed CAPA #1 for Run 21
  const capa1: CAPARecord = {
    id: 'capa-2026-001',
    qcRunId: 'run-glu-l1-021',
    analyteId: 'ana-01',
    analyteName: 'Glucose (Hexokinase)',
    lotId: gluL1.id,
    lotNumber: gluL1.lotNumber,
    level: 'Level 1',
    violatedRules: ['1_3s'],
    errorType: 'Random Error',
    qcValue: 107.4,
    targetMean: 100.0,
    targetSD: 2.2,
    zScore: 3.35,
    status: 'closed',
    rootCauseCategory: 'control_reconstitution_error',
    rootCauseDetails: 'Micro-bubble aspiration in sample probe due to insufficient control vial resting time after inversion. Pipette tip had slight fluid meniscus lag.',
    immediateCorrection: 'Patient testing channel suspended immediately. Fresh vial of Liquichek Level 1 thawed, rested for 15 minutes, and tested.',
    preventiveAction: 'Refreshed standard operating procedure (SOP CH-204) requiring 15-minute standing time post-mixing for all proteinaceous controls.',
    verificationRunId: 'run-glu-l1-022',
    verificationValue: 101.0,
    createdBy: 'usr-tech-01',
    createdByName: 'Sarah Chen, MLS(ASCP)ᶜᵐ',
    createdAt: '2026-08-11T07:15:00Z',
    updatedAt: '2026-08-11T08:30:00Z',
    signedOffBy: 'usr-dir-01',
    signedOffByName: 'Dr. Eleanor Reyes, MD, FCAP',
    signedOffAt: '2026-08-11T08:45:00Z',
    electronicSignatureHash: 'SHA256:e8b19a77c320d9124401fae91845bb08c',
    investigationNotes: 'Verified that probe wash cycle was clean and subsequent 3 runs remained strictly within ±1.0 SD.',
    aiTroubleshootingAdvice: [
      'Random error pattern is characteristic of sample pipetting inconsistency or vial particulate.',
      'Check aspiration probe pressure transducer profile for micro-clot or air bubble flags.',
      'Confirm water filtration resistivity exceeds 18.2 MΩ·cm.',
    ],
  };
  allCapas.push(capa1);

  // Pre-seed CAPA #2 for 10_x Shift
  const capa2: CAPARecord = {
    id: 'capa-2026-002',
    qcRunId: 'run-glu-l1-032',
    analyteId: 'ana-01',
    analyteName: 'Glucose (Hexokinase)',
    lotId: gluL1.id,
    lotNumber: gluL1.lotNumber,
    level: 'Level 1',
    violatedRules: ['10_x', '4_1s'],
    errorType: 'Systematic Shift',
    qcValue: 102.8,
    targetMean: 100.0,
    targetSD: 2.2,
    zScore: 1.25,
    status: 'closed',
    rootCauseCategory: 'calibration_drift',
    rootCauseDetails: 'Calibrator lot assignation had subtle positive bias after photometer lamp replacement on 2026-08-12.',
    immediateCorrection: 'Recalibrated Glucose Hexokinase channel with fresh multi-point Calibrator Set Lot #C-8819.',
    preventiveAction: 'Updated instrument maintenance checklist to mandate immediate 2-point calibration post-photometer maintenance.',
    verificationRunId: 'run-glu-l1-033',
    verificationValue: 99.7,
    createdBy: 'usr-qm-01',
    createdByName: 'Dr. Marcus Vance, PhD',
    createdAt: '2026-08-16T19:20:00Z',
    updatedAt: '2026-08-16T20:10:00Z',
    signedOffBy: 'usr-dir-01',
    signedOffByName: 'Dr. Eleanor Reyes, MD, FCAP',
    signedOffAt: '2026-08-16T20:30:00Z',
    electronicSignatureHash: 'SHA256:99f302aa4411de52033bc712e984cc09a',
    investigationNotes: 'Post-calibration runs restored mean to 99.9 mg/dL with CV% = 1.6%. Patient batches cleared for release.',
  };
  allCapas.push(capa2);

  // Pre-seed Level 2 Glucose runs (30 runs in control)
  const gluL2 = INITIAL_QC_LOTS[1];
  const l2Slice: Array<{ value: number; zScore: number; runNumber: number }> = [];
  const l2Offsets = [
    0.1, -0.3, 0.4, -0.2, 0.6, -0.5, 0.2, 0.8, -0.4, 0.3,
    -0.2, 0.5, -0.1, 0.3, 0.7, -0.6, 0.2, -0.3, 0.4, 0.1,
    -0.5, 0.3, -0.2, 0.6, -0.4, 0.1, 0.5, -0.3, 0.2, -0.1
  ];
  for (let i = 0; i < l2Offsets.length; i++) {
    const runNum = i + 1;
    const runTime = new Date(baseDate.getTime() + i * 12 * 60 * 60 * 1000);
    const z = l2Offsets[i];
    const val = Number((gluL2.targetMean + z * gluL2.targetSD).toFixed(1));
    const runId = `run-glu-l2-${String(runNum).padStart(3, '0')}`;
    const sliceItem = { value: val, zScore: z, runNumber: runNum };
    l2Slice.push(sliceItem);
    const westgard = evaluateWestgardRules(sliceItem, l2Slice, DEFAULT_RULE_CONFIGS);

    allRuns.push({
      id: runId,
      analyteId: gluL2.analyteId,
      lotId: gluL2.id,
      level: gluL2.level,
      timestamp: runTime.toISOString(),
      runNumber: runNum,
      value: val,
      zScore: Number(z.toFixed(2)),
      westgard,
      operatorId: 'usr-tech-01',
      operatorName: 'Sarah Chen, MLS(ASCP)ᶜᵐ',
      status: 'accepted',
    });
  }

  // Pre-seed Troponin I Level 1 runs
  const ctniL1 = INITIAL_QC_LOTS[2];
  const ctniSlice: Array<{ value: number; zScore: number; runNumber: number }> = [];
  const ctniOffsets = [
    -0.2, 0.3, -0.1, 0.4, -0.3, 0.2, 0.6, -0.4, 0.1, -0.5,
    0.3, -0.2, 0.5, -0.1, 0.2, -0.3, 0.4, 2.15, -0.2, 0.3,
    -0.4, 0.2, 0.1, -0.3, 0.4, -0.2, 0.3, 0.1, -0.4, 0.2
  ];
  for (let i = 0; i < ctniOffsets.length; i++) {
    const runNum = i + 1;
    const runTime = new Date(baseDate.getTime() + i * 12 * 60 * 60 * 1000);
    const z = ctniOffsets[i];
    const val = Number((ctniL1.targetMean + z * ctniL1.targetSD).toFixed(2));
    const runId = `run-ctni-l1-${String(runNum).padStart(3, '0')}`;
    const sliceItem = { value: val, zScore: z, runNumber: runNum };
    ctniSlice.push(sliceItem);
    const westgard = evaluateWestgardRules(sliceItem, ctniSlice, DEFAULT_RULE_CONFIGS);

    allRuns.push({
      id: runId,
      analyteId: ctniL1.analyteId,
      lotId: ctniL1.id,
      level: ctniL1.level,
      timestamp: runTime.toISOString(),
      runNumber: runNum,
      value: val,
      zScore: Number(z.toFixed(2)),
      westgard,
      operatorId: 'usr-tech-01',
      operatorName: 'Sarah Chen, MLS(ASCP)ᶜᵐ',
      status: westgard.isWarning ? 'warning' : 'accepted',
    });
  }

  // Pre-seed Potassium Level 1 runs
  const kL1 = INITIAL_QC_LOTS[4];
  const kSlice: Array<{ value: number; zScore: number; runNumber: number }> = [];
  const kOffsets = [
    0.1, -0.2, 0.3, -0.1, 0.2, -0.3, 0.1, -0.2, 0.4, -0.1,
    0.2, -0.3, 0.1, 0.3, -0.2, 0.1, -0.1, 0.2, -0.2, 0.3,
    -0.1, 0.2, -0.2, 0.1, -0.3, 0.2, 0.1, -0.2, 0.3, -0.1
  ];
  for (let i = 0; i < kOffsets.length; i++) {
    const runNum = i + 1;
    const runTime = new Date(baseDate.getTime() + i * 12 * 60 * 60 * 1000);
    const z = kOffsets[i];
    const val = Number((kL1.targetMean + z * kL1.targetSD).toFixed(2));
    const runId = `run-k-l1-${String(runNum).padStart(3, '0')}`;
    const sliceItem = { value: val, zScore: z, runNumber: runNum };
    kSlice.push(sliceItem);
    const westgard = evaluateWestgardRules(sliceItem, kSlice, DEFAULT_RULE_CONFIGS);

    allRuns.push({
      id: runId,
      analyteId: kL1.analyteId,
      lotId: kL1.id,
      level: kL1.level,
      timestamp: runTime.toISOString(),
      runNumber: runNum,
      value: val,
      zScore: Number(z.toFixed(2)),
      westgard,
      operatorId: 'usr-tech-01',
      operatorName: 'Sarah Chen, MLS(ASCP)ᶜᵐ',
      status: 'accepted',
    });
  }

  return { runs: allRuns, capas: allCapas, auditLogs: allAuditLogs };
}

export const INITIAL_DATA = {
  users: INITIAL_USERS,
  instruments: INITIAL_INSTRUMENTS,
  analytes: INITIAL_ANALYTES,
  qcLots: INITIAL_QC_LOTS,
  ...generateHistoricalRuns(),
  ruleConfigs: DEFAULT_RULE_CONFIGS,
};
