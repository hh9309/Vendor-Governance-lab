import {
  AsnNotice,
  AuditChecklistItem,
  CapaRecord,
  CircuitBreakerThresholds,
  EightDRecord,
  GovernanceCase,
  KnowledgeSlice,
  PurchaseOrder,
  QCDDWeights,
  ReconciliationItem,
  RfqQuote,
  RiskAlert,
  Supplier,
} from '../types/srm';

export const DEFAULT_WEIGHTS: QCDDWeights = {
  quality: 35,
  cost: 25,
  delivery: 25,
  service: 15,
};

export const DEFAULT_THRESHOLDS: CircuitBreakerThresholds = {
  minPassScore: 72,
  freezeDppmLimit: 1200,
  maxSingleSourceShare: 70,
  certExpiryWarnDays: 30,
};

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-01',
    code: 'VC-AUTO-018',
    name: '华瑞精密压铸科技有限公司',
    shortName: '华瑞压铸',
    industry: '汽车零部件',
    region: '江苏 · 苏州',
    state: '合格',
    tierLevel: '战略核心',
    singleSourceShare: 78,
    annualSpendWan: 4860,
    safetyStockDays: 12,
    leadTimeDays: 28,
    scores: {
      quality: 94,
      cost: 86,
      delivery: 95,
      service: 91,
      dppm: 185,
      otif: 97.4,
      costReductionPct: 4.2,
      eightDClosureHours: 36,
    },
    riskLevel: '蓝警',
    riskImpactScore: 84,
    riskProbabilityScore: 38,
    lastAuditScore: 92,
    quotaPct: 78,
    monthlyOtifHistory: [95, 96, 94, 97, 98, 97.4],
    primaryCategory: '新能源电机铝壳体',
    contactPerson: '陈建国 · 质量总监',
    creditCode: '91320506MA1X892K4P',
    certificates: [
      {
        id: 'cert-101',
        name: 'IATF 16949 汽车质量体系认证',
        code: 'IATF-CN-2024-8821',
        issuer: 'TÜV 莱茵',
        expiryDate: '2027-08-15',
        daysRemaining: 253,
        mandatory: true,
        verified: true,
      },
      {
        id: 'cert-102',
        name: 'ISO 14001 环境管理体系',
        code: 'ISO14-SZ-0491',
        issuer: 'SGS 通标',
        expiryDate: '2027-03-10',
        daysRemaining: 95,
        mandatory: false,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-02',
    code: 'VC-ELEC-042',
    name: '锐芯微电子封装股份有限公司',
    shortName: '锐芯微电子',
    industry: '电子元器件',
    region: '广东 · 深圳',
    state: '合格',
    tierLevel: '主力优选',
    singleSourceShare: 62,
    annualSpendWan: 3420,
    safetyStockDays: 9,
    leadTimeDays: 35,
    scores: {
      quality: 74,
      cost: 88,
      delivery: 83,
      service: 79,
      dppm: 960,
      otif: 88.2,
      costReductionPct: 3.1,
      eightDClosureHours: 68,
    },
    riskLevel: '黄警',
    riskImpactScore: 76,
    riskProbabilityScore: 64,
    lastAuditScore: 81,
    quotaPct: 62,
    monthlyOtifHistory: [93, 91, 90, 89, 87, 88.2],
    primaryCategory: '车规级功率 MOSFET',
    contactPerson: '林志远 · 客户质量经理',
    creditCode: '91440300791234581W',
    certificates: [
      {
        id: 'cert-201',
        name: 'AEC-Q101 车规可靠性报告',
        code: 'AEC-SZ-2025-119',
        issuer: '中国赛宝实验室',
        expiryDate: '2026-12-26',
        daysRemaining: 21,
        mandatory: true,
        verified: true,
      },
      {
        id: 'cert-202',
        name: 'RoHS / REACH 有害物质豁免声明',
        code: 'ROHS-2026-0092',
        issuer: 'Intertek',
        expiryDate: '2027-06-01',
        daysRemaining: 178,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-03',
    code: 'VC-CHEM-009',
    name: '蓝海精细化工新材料有限公司',
    shortName: '蓝海化工',
    industry: '化工材料',
    region: '山东 · 淄博',
    state: '冻结',
    tierLevel: '备选观察',
    singleSourceShare: 48,
    annualSpendWan: 1950,
    safetyStockDays: 15,
    leadTimeDays: 21,
    scores: {
      quality: 85,
      cost: 90,
      delivery: 72,
      service: 64,
      dppm: 410,
      otif: 76.5,
      costReductionPct: 5.5,
      eightDClosureHours: 112,
    },
    riskLevel: '红警',
    riskImpactScore: 88,
    riskProbabilityScore: 86,
    lastAuditScore: 68,
    quotaPct: 0,
    monthlyOtifHistory: [91, 88, 84, 80, 74, 76.5],
    primaryCategory: '导热阻燃灌封胶',
    contactPerson: '王德明 · EHS 安全总监',
    creditCode: '91370303684211903M',
    certificates: [
      {
        id: 'cert-301',
        name: '危险化学品安全生产许可证',
        code: 'WH-SD-2023-0318',
        issuer: '应急管理厅',
        expiryDate: '2026-11-28',
        daysRemaining: -7,
        mandatory: true,
        verified: false,
      },
      {
        id: 'cert-302',
        name: '排污许可证（重点管理类）',
        code: 'PW-3703-00412',
        issuer: '生态环境局',
        expiryDate: '2027-01-18',
        daysRemaining: 44,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-04',
    code: 'VC-FMCG-027',
    name: '禾润生物包装制品有限公司',
    shortName: '禾润包装',
    industry: '跨境快消',
    region: '浙江 · 宁波',
    state: '合格',
    tierLevel: '战略核心',
    singleSourceShare: 45,
    annualSpendWan: 2680,
    safetyStockDays: 18,
    leadTimeDays: 14,
    scores: {
      quality: 92,
      cost: 91,
      delivery: 96,
      service: 94,
      dppm: 120,
      otif: 98.1,
      costReductionPct: 4.8,
      eightDClosureHours: 22,
    },
    riskLevel: '正常',
    riskImpactScore: 42,
    riskProbabilityScore: 22,
    lastAuditScore: 95,
    quotaPct: 55,
    monthlyOtifHistory: [96, 97, 97.5, 98, 98.4, 98.1],
    primaryCategory: 'FDA食品级阻隔软包材',
    contactPerson: '周雅静 · 出口合规主管',
    creditCode: '91330206MA2H77319E',
    certificates: [
      {
        id: 'cert-401',
        name: 'FDA 21 CFR 食品接触合规认证',
        code: 'FDA-FCN-2025-774',
        issuer: 'UL Solutions',
        expiryDate: '2027-09-30',
        daysRemaining: 299,
        mandatory: true,
        verified: true,
      },
      {
        id: 'cert-402',
        name: 'BRCGS 全球包装材料标准 AA级',
        code: 'BRC-NB-99210',
        issuer: 'BSI',
        expiryDate: '2027-04-12',
        daysRemaining: 128,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-05',
    code: 'VC-MACH-014',
    name: '天工五轴数控机械制造厂',
    shortName: '天工数控',
    industry: '机械加工',
    region: '上海 · 嘉定',
    state: '认证',
    tierLevel: '准入评审',
    singleSourceShare: 18,
    annualSpendWan: 920,
    safetyStockDays: 10,
    leadTimeDays: 18,
    scores: {
      quality: 89,
      cost: 84,
      delivery: 90,
      service: 88,
      dppm: 260,
      otif: 93.0,
      costReductionPct: 2.5,
      eightDClosureHours: 40,
    },
    riskLevel: '正常',
    riskImpactScore: 48,
    riskProbabilityScore: 28,
    lastAuditScore: 87,
    quotaPct: 20,
    monthlyOtifHistory: [88, 90, 91, 92, 92.5, 93],
    primaryCategory: '精密减速机行星架',
    contactPerson: '赵强 · 工艺总工',
    creditCode: '91310114671198204B',
    certificates: [
      {
        id: 'cert-501',
        name: 'ISO 9001:2015 质量体系认证',
        code: 'ISO9-SH-2025-441',
        issuer: 'CQC',
        expiryDate: '2027-07-20',
        daysRemaining: 227,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-06',
    code: 'VC-AUTO-051',
    name: '博远轻量化铸铝有限公司',
    shortName: '博远铸铝',
    industry: '汽车零部件',
    region: '安徽 · 合肥',
    state: '潜在',
    tierLevel: '准入评审',
    singleSourceShare: 0,
    annualSpendWan: 0,
    safetyStockDays: 14,
    leadTimeDays: 24,
    scores: {
      quality: 86,
      cost: 92,
      delivery: 85,
      service: 87,
      dppm: 310,
      otif: 91.5,
      costReductionPct: 6.2,
      eightDClosureHours: 44,
    },
    riskLevel: '正常',
    riskImpactScore: 35,
    riskProbabilityScore: 24,
    lastAuditScore: 84,
    quotaPct: 0,
    monthlyOtifHistory: [89, 90, 91, 90.5, 91, 91.5],
    primaryCategory: '电机铝壳体二供候选',
    contactPerson: '孙立峰 · 商务总监',
    creditCode: '91340100MA8N40218C',
    certificates: [
      {
        id: 'cert-601',
        name: 'IATF 16949 质量体系认证',
        code: 'IATF-AH-2026-109',
        issuer: 'BV 必维',
        expiryDate: '2028-02-14',
        daysRemaining: 436,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-07',
    code: 'VC-ELEC-063',
    name: '华科传感模组科技有限公司',
    shortName: '华科传感',
    industry: '电子元器件',
    region: '江苏 · 无锡',
    state: '合格',
    tierLevel: '主力优选',
    singleSourceShare: 82,
    annualSpendWan: 4100,
    safetyStockDays: 7,
    leadTimeDays: 42,
    scores: {
      quality: 91,
      cost: 79,
      delivery: 86,
      service: 85,
      dppm: 215,
      otif: 92.8,
      costReductionPct: 1.8,
      eightDClosureHours: 32,
    },
    riskLevel: '黄警',
    riskImpactScore: 91,
    riskProbabilityScore: 55,
    lastAuditScore: 89,
    quotaPct: 82,
    monthlyOtifHistory: [94, 93, 92, 93, 92.4, 92.8],
    primaryCategory: '高精度温度与霍尔传感器',
    contactPerson: '钱敏 · 大客户总监',
    creditCode: '91320211MA1Y99031A',
    certificates: [
      {
        id: 'cert-701',
        name: 'ISO 9001 & ISO 14001 双体系',
        code: 'WX-DUAL-2025-883',
        issuer: 'SGS 通标',
        expiryDate: '2027-05-19',
        daysRemaining: 165,
        mandatory: true,
        verified: true,
      },
    ],
  },
  {
    id: 'sup-08',
    code: 'VC-MACH-039',
    name: '宏达热处理表面工程有限公司',
    shortName: '宏达表面',
    industry: '机械加工',
    region: '广东 · 东莞',
    state: '淘汰',
    tierLevel: '备选观察',
    singleSourceShare: 0,
    annualSpendWan: 380,
    safetyStockDays: 5,
    leadTimeDays: 20,
    scores: {
      quality: 61,
      cost: 83,
      delivery: 66,
      service: 58,
      dppm: 1840,
      otif: 71.2,
      costReductionPct: 0.5,
      eightDClosureHours: 168,
    },
    riskLevel: '红警',
    riskImpactScore: 68,
    riskProbabilityScore: 90,
    lastAuditScore: 59,
    quotaPct: 0,
    monthlyOtifHistory: [82, 79, 76, 74, 72, 71.2],
    primaryCategory: '齿轮渗碳热处理',
    contactPerson: '刘伟 · 运营负责人',
    creditCode: '91441900559182736X',
    certificates: [
      {
        id: 'cert-801',
        name: '电镀热处理环保排污许可',
        code: 'DG-EP-2022-112',
        issuer: '环保局',
        expiryDate: '2026-10-15',
        daysRemaining: -51,
        mandatory: true,
        verified: false,
      },
    ],
  },
];

export const INITIAL_RFQS: RfqQuote[] = [
  {
    id: 'rfq-1',
    rfqCode: 'RFQ-2026-118',
    materialName: '新能源电机铝壳体（二供开发）',
    industry: '汽车零部件',
    supplierId: 'sup-06',
    supplierName: '博远轻量化铸铝有限公司',
    unitPriceCny: 214.5,
    moq: 500,
    leadTimeDays: 24,
    toolingCostWan: 38,
    paymentTermDays: 60,
    certCompletenessPct: 100,
    approvalRoute: '关键件双审流',
    status: '初筛通过',
  },
  {
    id: 'rfq-2',
    rfqCode: 'RFQ-2026-118',
    materialName: '新能源电机铝壳体（二供开发）',
    industry: '汽车零部件',
    supplierId: 'sup-01',
    supplierName: '华瑞精密压铸科技有限公司',
    unitPriceCny: 226.0,
    moq: 800,
    leadTimeDays: 28,
    toolingCostWan: 0,
    paymentTermDays: 45,
    certCompletenessPct: 100,
    approvalRoute: '关键件双审流',
    status: '已定标',
  },
  {
    id: 'rfq-3',
    rfqCode: 'RFQ-2026-124',
    materialName: '五轴行星架精加工件',
    industry: '机械加工',
    supplierId: 'sup-05',
    supplierName: '天工五轴数控机械制造厂',
    unitPriceCny: 168.0,
    moq: 200,
    leadTimeDays: 18,
    toolingCostWan: 12,
    paymentTermDays: 60,
    certCompletenessPct: 92,
    approvalRoute: '标准快速审批流',
    status: '待比价',
  },
  {
    id: 'rfq-4',
    rfqCode: 'RFQ-2026-129',
    materialName: '跨境出口阻隔立式包装袋',
    industry: '跨境快消',
    supplierId: 'sup-04',
    supplierName: '禾润生物包装制品有限公司',
    unitPriceCny: 1.82,
    moq: 20000,
    leadTimeDays: 14,
    toolingCostWan: 2.4,
    paymentTermDays: 60,
    certCompletenessPct: 100,
    approvalRoute: '标准快速审批流',
    status: '已定标',
  },
];

export const INITIAL_AUDIT_ITEMS: AuditChecklistItem[] = [
  {
    id: 'aud-1',
    dimension: '质量体系',
    clause: 'Q-01 来料检验与追溯',
    criterion: '关键元器件/原材料建立批次条码追溯，IQC 抽检标准符合 AQL 0.65 且记录完整。',
    maxScore: 20,
    score: 18,
    findingNote: '抽查 3 批原料记录完整，建议补充异常隔离区电子看板。',
  },
  {
    id: 'aud-2',
    dimension: '质量体系',
    clause: 'Q-02 制程 SPC 与防呆控制',
    criterion: '关键工序 CTQ 参数实施 SPC 实时监控，CPK ≥ 1.33，工装具备防错防呆机制。',
    maxScore: 20,
    score: 15,
    findingNote: 'CNC 二号机台 CPK 为 1.24，需调整刀具更换频次。',
  },
  {
    id: 'aud-3',
    dimension: '产能设备',
    clause: 'C-01 关键设备 OEE 与冗余度',
    criterion: '核心瓶颈工序具备 ≥ 20% 峰值冗余产能，关键设备备品备件安全库存完备。',
    maxScore: 20,
    score: 17,
    findingNote: '主压铸机台 OEE 84%，备机已就绪，模具保养台账齐全。',
  },
  {
    id: 'aud-4',
    dimension: '产能设备',
    clause: 'C-02 季节性波动快速爬坡能力',
    criterion: '具备弹性班次与外协备案机制，支持 14 天内拉升 35% 交付产能。',
    maxScore: 15,
    score: 13,
    findingNote: '具备夜班轮换预案，核心技工储备充足。',
  },
  {
    id: 'aud-5',
    dimension: 'EHS环保',
    clause: 'E-01 危废处置与排污合规',
    criterion: '排污许可证在有效期内，危废暂存间防渗漏及台账转移联单合规率 100%。',
    maxScore: 15,
    score: 12,
    findingNote: '危废间通风标识局部磨损，已现场提示限期 7 日更新。',
  },
  {
    id: 'aud-6',
    dimension: 'EHS环保',
    clause: 'E-02 消防与职业健康安全',
    criterion: '消防通道畅通，特种设备操作人员持证上岗率 100%，劳保佩戴规范。',
    maxScore: 10,
    score: 9,
    findingNote: '行车工证件均在有效期内，应急演练记录完整。',
  },
];

export const INITIAL_CAPAS: CapaRecord[] = [
  {
    id: 'capa-1',
    supplierId: 'sup-02',
    supplierName: '锐芯微电子封装股份有限公司',
    auditClause: 'Q-02 制程 SPC 与防呆控制',
    issueSummary: '焊线拉力测试 SPC 均值漂移未触发自动停机联锁',
    severity: '严重不符合',
    owner: '林志远（供应商质量经理）',
    dueDate: '2026-12-18',
    status: '验证中',
  },
  {
    id: 'capa-2',
    supplierId: 'sup-03',
    supplierName: '蓝海精细化工新材料有限公司',
    auditClause: 'E-01 危废处置与排污合规',
    issueSummary: '危险化学品安全生产许可证到期未完成换证备案',
    severity: '严重不符合',
    owner: '王德明（EHS 总监）',
    dueDate: '2026-12-12',
    status: '待整改',
  },
  {
    id: 'capa-3',
    supplierId: 'sup-05',
    supplierName: '天工五轴数控机械制造厂',
    auditClause: 'Q-01 来料检验与追溯',
    issueSummary: '铝棒材质证明书与炉号系统关联存在手工录入延迟',
    severity: '一般不符合',
    owner: '赵强（工艺总工）',
    dueDate: '2026-12-25',
    status: '已闭环',
  },
];

export const INITIAL_POS: PurchaseOrder[] = [
  {
    id: 'po-1',
    poNumber: 'PO-202612-8801',
    supplierId: 'sup-01',
    supplierName: '华瑞精密压铸科技有限公司',
    material: '电机铝壳体 V3.2',
    qty: 1200,
    unit: '件',
    amountWan: 27.1,
    deliveryDate: '2026-12-15',
    status: '待确认',
  },
  {
    id: 'po-2',
    poNumber: 'PO-202612-8804',
    supplierId: 'sup-02',
    supplierName: '锐芯微电子封装股份有限公司',
    material: '车规 MOSFET 120V/80A',
    qty: 25000,
    unit: '颗',
    amountWan: 38.5,
    deliveryDate: '2026-12-18',
    status: '已确认',
  },
  {
    id: 'po-3',
    poNumber: 'PO-202612-8809',
    supplierId: 'sup-04',
    supplierName: '禾润生物包装制品有限公司',
    material: 'FDA 阻隔立式软包材',
    qty: 120000,
    unit: '只',
    amountWan: 21.8,
    deliveryDate: '2026-12-12',
    status: '部分发运',
  },
];

export const INITIAL_ASNS: AsnNotice[] = [
  {
    id: 'asn-1',
    asnNumber: 'ASN-261205-01',
    poNumber: 'PO-202612-8804',
    supplierName: '锐芯微电子封装股份有限公司',
    batchNo: 'LOT-RX-2612A',
    shipQty: 12500,
    etaDate: '2026-12-08',
    dockWindow: 'B2月台 · 09:30-11:00',
    status: '在途预约',
  },
  {
    id: 'asn-2',
    asnNumber: 'ASN-261205-02',
    poNumber: 'PO-202612-8809',
    supplierName: '禾润生物包装制品有限公司',
    batchNo: 'LOT-HR-8821',
    shipQty: 60000,
    etaDate: '2026-12-06',
    dockWindow: 'A1月台 · 14:00-15:30',
    status: '已到货待检',
  },
];

export const INITIAL_RECONCILIATIONS: ReconciliationItem[] = [
  {
    id: 'rec-1',
    statementNo: 'STMT-202611-018',
    supplierName: '华瑞精密压铸科技有限公司',
    period: '2026年11月',
    poAmountWan: 412.5,
    receivedAmountWan: 412.5,
    invoiceAmountWan: 412.5,
    discrepancyWan: 0,
    status: '已核准付款',
  },
  {
    id: 'rec-2',
    statementNo: 'STMT-202611-042',
    supplierName: '锐芯微电子封装股份有限公司',
    period: '2026年11月',
    poAmountWan: 286.0,
    receivedAmountWan: 279.4,
    invoiceAmountWan: 286.0,
    discrepancyWan: 6.6,
    status: '差异待核对',
  },
  {
    id: 'rec-3',
    statementNo: 'STMT-202611-027',
    supplierName: '禾润生物包装制品有限公司',
    period: '2026年11月',
    poAmountWan: 224.8,
    receivedAmountWan: 224.8,
    invoiceAmountWan: 224.8,
    discrepancyWan: 0,
    status: '三单匹配',
  },
];

export const INITIAL_EIGHT_DS: EightDRecord[] = [
  {
    id: '8d-1',
    code: '8D-2026-119',
    supplierId: 'sup-02',
    supplierName: '锐芯微电子封装股份有限公司',
    triggerReason: '来料 DPPM 升至 960（超 800 阈值），引脚共面度不良批退 2 批',
    d3Containment: '已完成库内 42,000 颗全检分选，隔离可疑批次 1,850 颗',
    d4RootCause: '编带热封温度波动 ±12°C 导致塑封体微变形',
    d5Action: '升级温控 PID 闭环模块并增加激光共面度 100% 在线检测',
    stage: 'D5纠正',
    dueDate: '2026-12-16',
  },
  {
    id: '8d-2',
    code: '8D-2026-108',
    supplierId: 'sup-03',
    supplierName: '蓝海精细化工新材料有限公司',
    triggerReason: '交期 OTIF 跌至 76.5% 且连续两月迟交超 5 天',
    d3Containment: '启用安全库存托底，暂停新订单切分',
    d4RootCause: '反应釜环保整改停产限负荷，未提前 30 天预警',
    d5Action: '需完成合规换证与第三方产能复核后方可申请解冻',
    stage: 'D4根因',
    dueDate: '2026-12-20',
  },
];

export const INITIAL_RISK_ALERTS: RiskAlert[] = [
  {
    id: 'risk-1',
    supplierId: 'sup-03',
    supplierName: '蓝海精细化工新材料有限公司',
    category: '环保处罚',
    level: '红警',
    title: '危化品安全生产许可证已逾期 7 天，触发环保停限产核查',
    detail: '系统自动监测到应急管理备案许可证于 2026-11-28 到期，已触发状态机自动熔断冻结。',
    detectedAt: '2026-12-05 08:15',
    circuitBroken: true,
    secondSourceTaskCreated: false,
  },
  {
    id: 'risk-2',
    supplierId: 'sup-07',
    supplierName: '华科传感模组科技有限公司',
    category: '单源集中度',
    level: '黄警',
    title: '单一来源采购占比达 82%，安全库存仅 7 天（断供敞口 35 天）',
    detail: '高精度霍尔传感器品类 HHI 集中度超标，一旦无锡园区受限电或物流波动影响，产线面临停线风险。',
    detectedAt: '2026-12-05 09:40',
    circuitBroken: false,
    secondSourceTaskCreated: false,
  },
  {
    id: 'risk-3',
    supplierId: 'sup-02',
    supplierName: '锐芯微电子封装股份有限公司',
    category: '资质失效',
    level: '黄警',
    title: 'AEC-Q101 车规可靠性报告将在 21 天后到期，且来料 DPPM 逼近熔断线',
    detail: '需在 15 个工作日内上传复测报告；若 DPPM 突破 1200 将自动触发冻结与二供分流。',
    detectedAt: '2026-12-05 11:20',
    circuitBroken: false,
    secondSourceTaskCreated: false,
  },
  {
    id: 'risk-4',
    supplierId: 'sup-01',
    supplierName: '华瑞精密压铸科技有限公司',
    category: '单源集中度',
    level: '蓝警',
    title: '铝壳体供应份额 78% 略高于 70% 治理红线，建议加速二供博远铸铝转产',
    detail: '华瑞压铸自身 QCDD 表现优异（A级），但品类集中度偏高，需通过 RFQ-2026-118 推进 70/30 双源切分。',
    detectedAt: '2026-12-04 16:50',
    circuitBroken: false,
    secondSourceTaskCreated: true,
  },
];

export const GOVERNANCE_CASES: GovernanceCase[] = [
  {
    id: 'case-1',
    title: '汽车零部件双源开发与配额切分',
    industry: '汽车零部件',
    scenarioTag: '单源依赖治理 · 70/30 切分',
    painPoint: '新能源电机铝壳体长期由单一供应商供应（占比 78%），压铸模具切换周期长达 28 天，价格议价权丧失且面临区域断链风险。',
    stateRule: '主供维持「合格」但配额封顶 70%；同步将二供由「潜在 → 认证」并锁定 IATF 16949 + PPAP 准入门槛。',
    qcddFocus: '强化成本降本（30%）与交付韧性（30%），将二供认证周期纳入采购 KPI 考核。',
    recommendedWeights: { quality: 35, cost: 30, delivery: 25, service: 10 },
    metrics: [
      { label: '单源集中度', before: '78%', after: '62%' },
      { label: '断供缓冲天数', before: '12 天', after: '26 天' },
      { label: '单件采购降本', before: '基准价', after: '-5.1%' },
    ],
    actionSummary: '应用该案例规则：切换 QCDD 权重至汽车双源模型，并在寻源模块核验博远铸铝 RFQ 报价。',
  },
  {
    id: 'case-2',
    title: '电子元器件来料品质管控与 8D 闭环',
    industry: '电子元器件',
    scenarioTag: 'IQC 波动 · DPPM 熔断防线',
    painPoint: '车规级功率器件出现隐性批次漂移，DPPM 从 240 攀升至 960，传统月后统计滞后导致不良品流入产线。',
    stateRule: '设置 DPPM ≥ 1200 自动熔断冻结规则；DPPM ≥ 800 触发 C 级限采并强制生成 8D 整改单。',
    qcddFocus: '大幅提升品质权重至 45%，建立周度 SPC 趋势切片监控。',
    recommendedWeights: { quality: 45, cost: 15, delivery: 25, service: 15 },
    metrics: [
      { label: '来料 DPPM', before: '960', after: '190' },
      { label: '8D 闭环时长', before: '120 小时', after: '32 小时' },
      { label: '产线停线次数', before: '3 次/季', after: '0 次' },
    ],
    actionSummary: '应用该案例规则：拉高品控权重至 45%，在 QCDD 与 8D 面板中聚焦电子类供应商。',
  },
  {
    id: 'case-3',
    title: '跨境快消包材资质合规与到期拦截',
    industry: '跨境快消',
    scenarioTag: 'OCR 资质识别 · 到期自动冻结',
    painPoint: '出口食品级包材涉及 FDA、BRCGS 多国法规，人工台账漏检证书过期曾导致整柜货物在目的港滞留扣关。',
    stateRule: '准入阶段启用 OCR 自动解析有效期；到期前 30 天自动黄警，T+0 过期未续证状态机自动流转为「冻结」。',
    qcddFocus: '品质与合规文档完整性绑定，零容忍资质缺失供应商承接 PO。',
    recommendedWeights: { quality: 40, cost: 20, delivery: 25, service: 15 },
    metrics: [
      { label: '资质过期漏检率', before: '14%', after: '0%' },
      { label: '准入材料核验耗时', before: '4.5 天', after: '0.5 小时' },
      { label: '清关一次通过率', before: '91.2%', after: '99.8%' },
    ],
    actionSummary: '应用该案例规则：前往 360 协同台运行一键资质到期巡检，或在准入工作流体验 OCR 解析。',
  },
  {
    id: 'case-4',
    title: '化工材料环保风控与穿透式熔断',
    industry: '化工材料',
    scenarioTag: 'EHS 红线 · 工商环保雷达',
    painPoint: '化工辅材供应商因危废违规或排污超标被环保部门突击停产，采购端常在交期违约后才被动知晓。',
    stateRule: '对接全天候风险雷达，一旦出现行政处罚或危化证过期，绕过人工审批直接触发「红警熔断」，阻断新 PO 下发。',
    qcddFocus: '审厂 EHS 维度设为一票否决项，未闭环严重不符合项不得转正。',
    recommendedWeights: { quality: 35, cost: 20, delivery: 25, service: 20 },
    metrics: [
      { label: '环保风险提前预警', before: '滞后 18 天', after: '实时 T+0' },
      { label: '停产断供损失', before: '380 万/次', after: '可控缓冲' },
      { label: 'EHS 整改闭环率', before: '68%', after: '100%' },
    ],
    actionSummary: '应用该案例规则：跳转风险雷达控制台查看蓝海化工红警熔断联动效果。',
  },
  {
    id: 'case-5',
    title: '机械加工数字化现场审厂与 CAPA 追踪',
    industry: '机械加工',
    scenarioTag: '移动审厂 · 工序 CPK 核查',
    painPoint: '精密机加件工艺隐蔽性强，纸质审厂报告流于形式，设备老化与夹具磨损问题无人跟进整改落地。',
    stateRule: '认证阶段必须通过质量/产能/EHS 三维现场数字化评分（≥80 分），并自动拆解生成 CAPA 闭环任务后方可转为「合格」。',
    qcddFocus: '将审厂复核得分与制程能力 CPK 直接映射至质量与服务得分。',
    recommendedWeights: { quality: 40, cost: 20, delivery: 25, service: 15 },
    metrics: [
      { label: '审厂报告出具效率', before: '5 个工作日', after: '现场即时生成' },
      { label: 'CAPA 按期闭环率', before: '54%', after: '96%' },
      { label: '批量加工尺寸不良', before: '1.8%', after: '0.25%' },
    ],
    actionSummary: '应用该案例规则：进入数字化审厂引擎对天工数控开展在线评分并生成 CAPA 清单。',
  },
  {
    id: 'case-6',
    title: '旺季峰值产能协同与 ASN 月台排程',
    industry: '跨境快消',
    scenarioTag: '双端门户 · PO/ASN 协同',
    painPoint: '大促及旺季订单激增 40%，邮件/微信确认交期混乱，到货车辆扎堆月台导致卸货拥堵与对账扯皮。',
    stateRule: '启用双端门户隔离协同：供应商门户强制在线确认 PO 交期并提前 48 小时发起 ASN 送货预约，联动三单自动对账。',
    qcddFocus: '拉高交期权重至 35%，精确追踪 OTIF 与 ASN 预约准点率。',
    recommendedWeights: { quality: 30, cost: 20, delivery: 35, service: 15 },
    metrics: [
      { label: '旺季交付 OTIF', before: '81.4%', after: '96.8%' },
      { label: '月台等待时长', before: '4.2 小时', after: '0.6 小时' },
      { label: '财务对账周期', before: '15 天', after: '2 天' },
    ],
    actionSummary: '应用该案例规则：切换「供应商协同门户」视角体验 PO 确认、ASN 预约与对账核验。',
  },
];

export const KNOWLEDGE_SLICES: KnowledgeSlice[] = [
  {
    id: 'ks-1',
    title: '资质审查盲区：重主体执照、轻核心工艺与到期联动',
    category: '准入风控切片',
    blindSpot: '仅核验营业执照导致危化证、IATF16949 或 FDA 认证在合作期内悄悄过期，直到客户验货或海关抽检才暴雷。',
    governanceRule: '必须将强制性资质有效期与状态机绑定，T-30 黄警催办，T+0 过期自动触发 PO 冻结锁。',
    promptTemplate: '请诊断电子与化工类供应商资质到期前的排查盲区，并设计一份 T-30 到 T+0 的自动熔断与应急备货动作清单。',
  },
  {
    id: 'ks-2',
    title: 'QCDD 权重失衡：唯低价论引发的隐性质量雪崩',
    category: '绩效代数切片',
    blindSpot: '当成本权重超过 40% 且未设置品质否决下限时，供应商会通过降配原料维持报价，最终以高 DPPM 与产线返工吞噬采购降本。',
    governanceRule: '核心生产物料质量权重应 ≥ 35%，且在代数模型中嵌入 DPPM 一票否决熔断线。',
    promptTemplate: '如果某核心供应商报价极具竞争力但来料 DPPM 升至 960，请从 QCDD 权重设计与配额切分角度分析应对策略。',
  },
  {
    id: 'ks-3',
    title: '单源依赖陷阱：高绩效掩盖下的脆弱集中度',
    category: '供应链韧性切片',
    blindSpot: 'A 级主力供应商表现优异，采购团队因懒惰或模具成本未开发二供，当单一份额超过 75% 时突发自然灾害或停产将直接停线。',
    governanceRule: '对单源占比 > 70% 且安全库存 < 14 天的物料，无论主供评分多高，强制生成二供认证 RFQ 任务。',
    promptTemplate: '针对单源集中度达 82%、安全库存仅 7 天而认证二供需 42 天的传感模组，请给出分阶段降风险路线图。',
  },
  {
    id: 'ks-4',
    title: '8D 形式主义：只有围堵替换、缺乏防呆根因锁定',
    category: '品质改善切片',
    blindSpot: '供应商提交的 8D 报告常把原因归结为“员工操作粗心、加强培训”，未触及工装防错、参数联锁与系统监控，导致问题反复复发。',
    governanceRule: 'D4/D5 审核必须要求工程物理防呆或 SPC 自动拦截证据，未通过SQE验证不得解除 C 级限采。',
    promptTemplate: '请帮我审查电子封装件引脚共面度不良的 8D 改善要点，列出识别供应商“形式主义敷衍整改”的 4 个核心追问。',
  },
];

export const PYTHON_SCRIPTS = [
  {
    id: 'py-qcdd',
    filename: 'qcdd_batch_scorer.py',
    title: 'QCDD 加权算分与 ABCD 自动分级脚本',
    description: '独立可运行脚本：支持本地或项目内直接运行，输出分级结果并绘制英文 QCDD 对比柱状图。',
    code: `"""VendorCore 360 - Standalone QCDD Scorer & Visualizer"""
import json

WEIGHTS = {"Q": 0.35, "C": 0.25, "D": 0.25, "S": 0.15}
MIN_PASS = 72.0
FREEZE_DPPM = 1200

SUPPLIERS = [
    {"code": "VC-AUTO-018", "name": "Huarui Die-Casting", "Q": 94, "C": 86, "D": 95, "S": 91, "dppm": 185, "otif": 97.4},
    {"code": "VC-ELEC-042", "name": "Ruixin Micro", "Q": 74, "C": 88, "D": 83, "S": 79, "dppm": 960, "otif": 88.2},
    {"code": "VC-CHEM-009", "name": "Lanhai Chemical", "Q": 85, "C": 90, "D": 72, "S": 64, "dppm": 410, "otif": 76.5},
    {"code": "VC-FMCG-027", "name": "Herun Packaging", "Q": 92, "C": 91, "D": 96, "S": 94, "dppm": 120, "otif": 98.1},
    {"code": "VC-MACH-014", "name": "Tiangong CNC", "Q": 89, "C": 84, "D": 90, "S": 88, "dppm": 260, "otif": 93.0},
    {"code": "VC-ELEC-063", "name": "Huake Sensor", "Q": 91, "C": 79, "D": 86, "S": 85, "dppm": 215, "otif": 92.8},
]

def evaluate_qcdd(suppliers, weights=WEIGHTS):
    results = []
    for s in suppliers:
        score = round(
            s["Q"] * weights["Q"] + s["C"] * weights["C"] + s["D"] * weights["D"] + s["S"] * weights["S"], 1
        )
        if s["dppm"] >= FREEZE_DPPM or score < MIN_PASS - 15:
            grade, action = "D", "Freeze & Hold PO"
        elif score >= 90 and s["otif"] >= 95.0:
            grade, action = "A", "Quota +15%"
        elif score >= 80:
            grade, action = "B", "Maintain Quota"
        elif score >= MIN_PASS:
            grade, action = "C", "Quota -20% & 8D"
        else:
            grade, action = "D", "Freeze & Hold PO"
        results.append({
            "code": s["code"], "name": s["name"], "score": score,
            "grade": grade, "dppm": s["dppm"], "otif": s["otif"], "action": action
        })
    return results

def plot_qcdd_chart(results):
    try:
        import matplotlib.pyplot as plt
        codes = [r["code"] for r in results]
        scores = [r["score"] for r in results]
        otifs = [r["otif"] for r in results]
        x = range(len(codes))
        fig, ax = plt.subplots(figsize=(9, 4.5))
        ax.bar([i - 0.18 for i in x], scores, width=0.36, label="QCDD Score", color="#1E3A5F")
        ax.bar([i + 0.18 for i in x], otifs, width=0.36, label="OTIF Rate (%)", color="#0284C7")
        ax.axhline(MIN_PASS, color="#D97706", linestyle="--", linewidth=1.2, label="Pass Threshold (72)")
        ax.set_title("Supplier QCDD Score vs OTIF Performance")
        ax.set_xlabel("Supplier Code")
        ax.set_ylabel("Score / Percentage (%)")
        ax.set_xticks(list(x))
        ax.set_xticklabels(codes, rotation=15)
        ax.set_ylim(0, 108)
        ax.legend(loc="lower right")
        plt.tight_layout()
        plt.show()
    except ImportError:
        pass

if __name__ == "__main__":
    output = evaluate_qcdd(SUPPLIERS)
    print(json.dumps(output, indent=2))
    plot_qcdd_chart(output)`,
  },
  {
    id: 'py-disruption',
    filename: 'supply_disruption_days.py',
    title: '断供影响天数测算与安全库存缺口仿真',
    description: '独立可运行脚本：测算净断供停线敞口天数，并绘制英文安全缓冲 vs 净缺口堆叠图。',
    code: `"""VendorCore 360 - Standalone Supply Disruption Gap Simulator"""
import json

ALT_QUAL_DAYS = 36
RECOVERY_FACTOR = 1.0

SUPPLIERS = [
    {"code": "VC-AUTO-018", "name": "Huarui Die-Casting", "safety_days": 12, "lead_time": 28},
    {"code": "VC-ELEC-042", "name": "Ruixin Micro", "safety_days": 9, "lead_time": 35},
    {"code": "VC-CHEM-009", "name": "Lanhai Chemical", "safety_days": 15, "lead_time": 21},
    {"code": "VC-FMCG-027", "name": "Herun Packaging", "safety_days": 18, "lead_time": 14},
    {"code": "VC-MACH-014", "name": "Tiangong CNC", "safety_days": 10, "lead_time": 18},
    {"code": "VC-ELEC-063", "name": "Huake Sensor", "safety_days": 7, "lead_time": 42},
]

def simulate_disruption(suppliers, alt_qual_days=ALT_QUAL_DAYS, recovery_factor=RECOVERY_FACTOR):
    results = []
    for s in suppliers:
        effective_recovery = round(min(s["lead_time"] * 1.4, alt_qual_days) * recovery_factor)
        net_gap = max(0, effective_recovery - s["safety_days"])
        tier = "Critical Gap" if net_gap >= 20 else "Moderate Warning" if net_gap >= 7 else "Buffered"
        results.append({
            "code": s["code"],
            "name": s["name"],
            "safety_buffer_days": s["safety_days"],
            "effective_recovery_days": effective_recovery,
            "net_disruption_days": net_gap,
            "risk_tier": tier,
        })
    return results

def plot_disruption_chart(results):
    try:
        import matplotlib.pyplot as plt
        codes = [r["code"] for r in results]
        buffers = [r["safety_buffer_days"] for r in results]
        gaps = [r["net_disruption_days"] for r in results]
        fig, ax = plt.subplots(figsize=(9, 4.5))
        ax.bar(codes, buffers, label="Safety Stock Buffer (Days)", color="#16A34A")
        ax.bar(codes, gaps, bottom=buffers, label="Net Disruption Gap (Days)", color="#DC2626")
        ax.set_title("Supply Disruption Exposure: Buffer vs Net Gap Days")
        ax.set_xlabel("Supplier Code")
        ax.set_ylabel("Days")
        ax.legend(loc="upper left")
        plt.xticks(rotation=15)
        plt.tight_layout()
        plt.show()
    except ImportError:
        pass

if __name__ == "__main__":
    output = simulate_disruption(SUPPLIERS)
    print(json.dumps(output, indent=2))
    plot_disruption_chart(output)`,
  },
  {
    id: 'py-hhi',
    filename: 'concentration_hhi_scanner.py',
    title: '品类单源集中度 (HHI) 全网扫描脚本',
    description: '独立可运行脚本：扫描单一来源采购份额与 HHI 指数，输出英文集中度风险警戒图表。',
    code: `"""VendorCore 360 - Standalone Single-Source & HHI Scanner"""
import json

THRESHOLD_PCT = 70.0

CATEGORIES = [
    {"code": "VC-ELEC-063", "category": "Hall Sensors", "top_share": 82, "alt_share": 18},
    {"code": "VC-AUTO-018", "category": "Motor Housing", "top_share": 78, "alt_share": 22},
    {"code": "VC-ELEC-042", "category": "Auto MOSFET", "top_share": 62, "alt_share": 38},
    {"code": "VC-CHEM-009", "category": "Potting Resin", "top_share": 48, "alt_share": 52},
    {"code": "VC-FMCG-027", "category": "Barrier Pouch", "top_share": 45, "alt_share": 55},
    {"code": "VC-MACH-014", "category": "Planetary Carrier", "top_share": 18, "alt_share": 82},
]

def scan_concentration(categories, threshold_pct=THRESHOLD_PCT):
    results = []
    for c in categories:
        hhi = round(c["top_share"] ** 2 + c["alt_share"] ** 2)
        over = c["top_share"] > threshold_pct or hhi > 5500
        results.append({
            "code": c["code"],
            "category": c["category"],
            "top_share_pct": c["top_share"],
            "hhi_index": hhi,
            "over_threshold": over,
            "recommendation": "Dispatch 2nd-Source RFQ" if over else "Within Limit",
        })
    return results

def plot_concentration_chart(results):
    try:
        import matplotlib.pyplot as plt
        labels = [r["category"] for r in results]
        shares = [r["top_share_pct"] for r in results]
        colors = ["#DC2626" if r["over_threshold"] else "#1E3A5F" for r in results]
        fig, ax = plt.subplots(figsize=(9, 4.5))
        ax.barh(labels, shares, color=colors, label="Primary Supplier Share (%)")
        ax.axvline(THRESHOLD_PCT, color="#D97706", linestyle="--", linewidth=1.4, label="Redline Threshold (70%)")
        ax.set_title("Single-Source Procurement Concentration by Category")
        ax.set_xlabel("Share Percentage (%)")
        ax.set_ylabel("Material Category")
        ax.set_xlim(0, 100)
        ax.legend(loc="lower right")
        plt.tight_layout()
        plt.show()
    except ImportError:
        pass

if __name__ == "__main__":
    output = scan_concentration(CATEGORIES)
    print(json.dumps(output, indent=2))
    plot_concentration_chart(output)`,
  },
];
