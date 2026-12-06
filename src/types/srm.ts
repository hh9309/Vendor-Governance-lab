export type LifecycleState = '潜在' | '认证' | '合格' | '冻结' | '淘汰';

export type IndustryCategory =
  | '汽车零部件'
  | '电子元器件'
  | '跨境快消'
  | '化工材料'
  | '机械加工';

export type GradeTier = 'A' | 'B' | 'C' | 'D';

export type RiskLevel = '正常' | '蓝警' | '黄警' | '红警';

export type PortalMode = 'buyer' | 'supplier';

export type ModuleKey =
  | 'overview'
  | 'algebra'
  | 'cases'
  | 'sourcing'
  | 'audit'
  | 'profile'
  | 'qcdd'
  | 'risk'
  | 'python'
  | 'ai'
  | 'export'
  | 'knowledge';

export interface QCDDWeights {
  quality: number;
  cost: number;
  delivery: number;
  service: number;
}

export interface CircuitBreakerThresholds {
  minPassScore: number;
  freezeDppmLimit: number;
  maxSingleSourceShare: number;
  certExpiryWarnDays: number;
}

export interface Certificate {
  id: string;
  name: string;
  code: string;
  issuer: string;
  expiryDate: string; // YYYY-MM-DD
  daysRemaining: number;
  mandatory: boolean;
  verified: boolean;
}

export interface SupplierScores {
  quality: number;
  cost: number;
  delivery: number;
  service: number;
  dppm: number;
  otif: number;
  costReductionPct: number;
  eightDClosureHours: number;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  shortName: string;
  industry: IndustryCategory;
  region: string;
  state: LifecycleState;
  tierLevel: '战略核心' | '主力优选' | '备选观察' | '准入评审';
  singleSourceShare: number; // % of category spend
  annualSpendWan: number; // 万元
  safetyStockDays: number;
  leadTimeDays: number;
  scores: SupplierScores;
  riskLevel: RiskLevel;
  riskImpactScore: number; // 1-100
  riskProbabilityScore: number; // 1-100
  lastAuditScore: number;
  quotaPct: number;
  monthlyOtifHistory: number[];
  certificates: Certificate[];
  primaryCategory: string;
  contactPerson: string;
  creditCode: string;
}

export interface RfqQuote {
  id: string;
  rfqCode: string;
  materialName: string;
  industry: IndustryCategory;
  supplierId: string;
  supplierName: string;
  unitPriceCny: number;
  moq: number;
  leadTimeDays: number;
  toolingCostWan: number;
  paymentTermDays: number;
  certCompletenessPct: number;
  approvalRoute: '标准快速审批流' | '关键件双审流';
  status: '待比价' | '初筛通过' | '已定标' | '资质补全中';
}

export interface AuditChecklistItem {
  id: string;
  dimension: '质量体系' | '产能设备' | 'EHS环保';
  clause: string;
  criterion: string;
  maxScore: number;
  score: number;
  findingNote: string;
}

export interface CapaRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  auditClause: string;
  issueSummary: string;
  severity: '严重不符合' | '一般不符合' | '观察项';
  owner: string;
  dueDate: string;
  status: '待整改' | '验证中' | '已闭环';
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  material: string;
  qty: number;
  unit: string;
  amountWan: number;
  deliveryDate: string;
  status: '待确认' | '已确认' | '部分发运' | '已完成';
}

export interface AsnNotice {
  id: string;
  asnNumber: string;
  poNumber: string;
  supplierName: string;
  batchNo: string;
  shipQty: number;
  etaDate: string;
  dockWindow: string;
  status: '在途预约' | '已到货待检' | 'IQC放行';
}

export interface ReconciliationItem {
  id: string;
  statementNo: string;
  supplierName: string;
  period: string;
  poAmountWan: number;
  receivedAmountWan: number;
  invoiceAmountWan: number;
  discrepancyWan: number;
  status: '三单匹配' | '差异待核对' | '已核准付款';
}

export interface EightDRecord {
  id: string;
  code: string;
  supplierId: string;
  supplierName: string;
  triggerReason: string;
  d3Containment: string;
  d4RootCause: string;
  d5Action: string;
  stage: 'D3围堵' | 'D4根因' | 'D5纠正' | 'D8闭环';
  dueDate: string;
}

export interface RiskAlert {
  id: string;
  supplierId: string;
  supplierName: string;
  category: '工商司法' | '环保处罚' | '区域断链' | '单源集中度' | '资质失效';
  level: RiskLevel;
  title: string;
  detail: string;
  detectedAt: string;
  circuitBroken: boolean;
  secondSourceTaskCreated: boolean;
}

export interface GovernanceCase {
  id: string;
  title: string;
  industry: IndustryCategory;
  scenarioTag: string;
  painPoint: string;
  stateRule: string;
  qcddFocus: string;
  recommendedWeights: QCDDWeights;
  metrics: { label: string; before: string; after: string }[];
  actionSummary: string;
}

export interface KnowledgeSlice {
  id: string;
  title: string;
  category: string;
  blindSpot: string;
  governanceRule: string;
  promptTemplate: string;
}

export interface DiagnosisResult {
  riskVerdict: string;
  rootCauses: string[];
  recommendedActions: {
    priority: string;
    action: string;
    owner: string;
    timeline: string;
  }[];
  stateTransitionAdvice: string;
  keyIndicatorsToWatch: string[];
}
