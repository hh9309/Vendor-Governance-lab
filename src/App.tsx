import React, { useState } from 'react';
import {
  DEFAULT_THRESHOLDS,
  DEFAULT_WEIGHTS,
  INITIAL_ASNS,
  INITIAL_AUDIT_ITEMS,
  INITIAL_CAPAS,
  INITIAL_EIGHT_DS,
  INITIAL_POS,
  INITIAL_RECONCILIATIONS,
  INITIAL_RFQS,
  INITIAL_RISK_ALERTS,
  INITIAL_SUPPLIERS,
} from './data/srmData';
import {
  AsnNotice,
  AuditChecklistItem,
  CapaRecord,
  CircuitBreakerThresholds,
  EightDRecord,
  LifecycleState,
  ModuleKey,
  PortalMode,
  PurchaseOrder,
  QCDDWeights,
  ReconciliationItem,
  RfqQuote,
  RiskAlert,
  Supplier,
} from './types/srm';
import { OverviewCockpit } from './components/OverviewCockpit';
import { AlgebraStateEngineView } from './components/AlgebraStateEngineView';
import { GovernanceCasesView } from './components/GovernanceCasesView';
import { SourcingOnboardingView } from './components/SourcingOnboardingView';
import { AuditEngineView } from './components/AuditEngineView';
import { ProfileCollabView } from './components/ProfileCollabView';
import { QcddGradingView } from './components/QcddGradingView';
import { RiskRadarView } from './components/RiskRadarView';
import { PythonSimulatorView } from './components/PythonSimulatorView';
import { AiDiagnosisView } from './components/AiDiagnosisView';
import { ReportExportView } from './components/ReportExportView';
import { KnowledgeGuideView } from './components/KnowledgeGuideView';
import {
  Award,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Code2,
  Compass,
  FileDown,
  GitBranch,
  LayoutDashboard,
  Menu,
  Radar,
  SearchCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface NavItem {
  key: ModuleKey;
  label: string;
  shortDesc: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: '治理总览切片台', shortDesc: '全局指标与切片', icon: LayoutDashboard },
  { key: 'algebra', label: '01 · 代数与状态机', shortDesc: '权重与熔断流转', icon: GitBranch },
  { key: 'cases', label: '02 · 六大实战案例', shortDesc: '跨行业治理闭环', icon: BookOpenCheck },
  { key: 'sourcing', label: '03 · 寻源与自助准入', shortDesc: 'RFQ比价与OCR', icon: SearchCheck },
  { key: 'audit', label: '04 · 现场审厂引擎', shortDesc: '三维打分与CAPA', icon: ClipboardCheck },
  { key: 'profile', label: '05 · 360档案与协同', shortDesc: 'PO/ASN/对账冻结', icon: Building2 },
  { key: 'qcdd', label: '06 · QCDD 绩效分级', shortDesc: '配额联动与8D', icon: Award },
  { key: 'risk', label: '07 · 风险雷达熔断', shortDesc: '集中度与二供派发', icon: Radar },
  { key: 'python', label: '08 · Python 仿真引擎', shortDesc: '断供天数批量校验', icon: Code2 },
  { key: 'ai', label: '09 · AI 诊断与切片', shortDesc: '智能问诊与盲区', icon: Sparkles },
  { key: 'export', label: '10 · 报告合规导出', shortDesc: 'CSV / MD / PDF', icon: FileDown },
  { key: 'knowledge', label: '11 · 知识导引', shortDesc: '选商理论与脉络', icon: Compass },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleKey>('overview');
  const [portalMode, setPortalMode] = useState<PortalMode>('buyer');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [weights, setWeights] = useState<QCDDWeights>(DEFAULT_WEIGHTS);
  const [thresholds, setThresholds] = useState<CircuitBreakerThresholds>(DEFAULT_THRESHOLDS);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(INITIAL_SUPPLIERS[0].id);

  const [rfqs, setRfqs] = useState<RfqQuote[]>(INITIAL_RFQS);
  const [auditItems, setAuditItems] = useState<AuditChecklistItem[]>(INITIAL_AUDIT_ITEMS);
  const [capas, setCapas] = useState<CapaRecord[]>(INITIAL_CAPAS);
  const [pos, setPos] = useState<PurchaseOrder[]>(INITIAL_POS);
  const [asns, setAsns] = useState<AsnNotice[]>(INITIAL_ASNS);
  const [reconciliations, setReconciliations] = useState<ReconciliationItem[]>(
    INITIAL_RECONCILIATIONS
  );
  const [eightDs, setEightDs] = useState<EightDRecord[]>(INITIAL_EIGHT_DS);
  const [alerts, setAlerts] = useState<RiskAlert[]>(INITIAL_RISK_ALERTS);

  const activeNav = NAV_ITEMS.find((n) => n.key === activeModule) ?? NAV_ITEMS[0];

  const handleTransitionSupplier = (supplierId: string, nextState: LifecycleState) => {
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId
          ? {
              ...s,
              state: nextState,
              quotaPct: nextState === '冻结' || nextState === '淘汰' ? 0 : s.quotaPct,
            }
          : s
      )
    );
  };

  const handleAwardRfq = (rfqId: string) => {
    const target = rfqs.find((r) => r.id === rfqId);
    setRfqs((prev) =>
      prev.map((r) => {
        if (r.id === rfqId) return { ...r, status: '已定标' };
        if (target && r.rfqCode === target.rfqCode && r.status === '已定标') {
          return { ...r, status: '初筛通过' };
        }
        return r;
      })
    );
    if (target) {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === target.supplierId && s.state === '潜在' ? { ...s, state: '认证' } : s
        )
      );
    }
  };

  const handleOnboardSupplier = (newSup: Supplier) => {
    setSuppliers((prev) => [newSup, ...prev]);
  };

  const handleUpdateAuditScore = (itemId: string, score: number) => {
    setAuditItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, score } : i)));
  };

  const handleGenerateCapas = (supplier: Supplier, newCapas: CapaRecord[]) => {
    setCapas((prev) => [...newCapas, ...prev]);
    const total = auditItems.reduce((sum, i) => sum + i.score, 0);
    setSuppliers((prev) =>
      prev.map((s) => (s.id === supplier.id ? { ...s, lastAuditScore: total } : s))
    );
  };

  const handleAdvanceCapaStatus = (capaId: string) => {
    setCapas((prev) =>
      prev.map((c) => {
        if (c.id !== capaId) return c;
        if (c.status === '待整改') return { ...c, status: '验证中' };
        if (c.status === '验证中') return { ...c, status: '已闭环' };
        return c;
      })
    );
  };

  const handleConfirmPo = (poId: string) => {
    setPos((prev) =>
      prev.map((p) => (p.id === poId ? { ...p, status: '已确认' } : p))
    );
  };

  const handleCreateAsn = (po: PurchaseOrder) => {
    const newAsn: AsnNotice = {
      id: `asn-${Date.now()}`,
      asnNumber: `ASN-261205-${String(asns.length + 1).padStart(2, '0')}`,
      poNumber: po.poNumber,
      supplierName: po.supplierName,
      batchNo: `LOT-${po.poNumber.slice(-4)}`,
      shipQty: po.qty,
      etaDate: po.deliveryDate,
      dockWindow: 'A2月台 · 10:00-11:30',
      status: '在途预约',
    };
    setAsns((prev) => [newAsn, ...prev]);
    setPos((prev) =>
      prev.map((p) => (p.id === po.id ? { ...p, status: '部分发运' } : p))
    );
  };

  const handleApproveReconciliation = (recId: string) => {
    setReconciliations((prev) =>
      prev.map((r) =>
        r.id === recId ? { ...r, discrepancyWan: 0, status: '已核准付款' } : r
      )
    );
  };

  const handleRunExpirySweep = (): number => {
    let newlyFrozen = 0;
    setSuppliers((prev) =>
      prev.map((s) => {
        const hasExpiredMandatory = s.certificates.some(
          (c) => c.mandatory && c.daysRemaining <= 0
        );
        if (hasExpiredMandatory && s.state !== '冻结' && s.state !== '淘汰') {
          newlyFrozen += 1;
          return { ...s, state: '冻结', riskLevel: '红警', quotaPct: 0 };
        }
        return s;
      })
    );
    return newlyFrozen;
  };

  const handleTrigger8D = (supplier: Supplier) => {
    const new8D: EightDRecord = {
      id: `8d-${Date.now()}`,
      code: `8D-2026-${120 + eightDs.length}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      triggerReason: `QCDD 绩效巡检发起（DPPM ${supplier.scores.dppm} / OTIF ${supplier.scores.otif}%）`,
      d3Containment: '已通知供应商冻结疑虑批次并提交库存隔离清单',
      d4RootCause: '待 SQE 联合供应商工程团队完成鱼骨图定位',
      d5Action: '需补充防呆防错或 SPC 管控联锁验证',
      stage: 'D3围堵',
      dueDate: '2026-12-24',
    };
    setEightDs((prev) => [new8D, ...prev]);
  };

  const handleAdvance8D = (id: string) => {
    setEightDs((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const order: EightDRecord['stage'][] = ['D3围堵', 'D4根因', 'D5纠正', 'D8闭环'];
        const nextIdx = Math.min(order.length - 1, order.indexOf(d.stage) + 1);
        return { ...d, stage: order[nextIdx] };
      })
    );
  };

  const handleCircuitBreak = (alertId: string, supplierId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, circuitBroken: true } : a))
    );
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId ? { ...s, state: '冻结', riskLevel: '红警', quotaPct: 0 } : s
      )
    );
  };

  const handleDispatchSecondSource = (alertId: string, supplier: Supplier) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, secondSourceTaskCreated: true } : a))
    );
    const newRfq: RfqQuote = {
      id: `rfq-${Date.now()}`,
      rfqCode: `RFQ-2026-${130 + rfqs.length}`,
      materialName: `${supplier.primaryCategory}（二供分流寻源）`,
      industry: supplier.industry,
      supplierId: supplier.id,
      supplierName: '待邀请认证二供候选方',
      unitPriceCny: 0,
      moq: 500,
      leadTimeDays: supplier.leadTimeDays,
      toolingCostWan: 0,
      paymentTermDays: 60,
      certCompletenessPct: 85,
      approvalRoute: '关键件双审流',
      status: '待比价',
    };
    setRfqs((prev) => [newRfq, ...prev]);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          VendorCore 360
        </div>
        <div className="mt-1 text-xs text-slate-500">
          供应商全生命周期与风控平台
        </div>

        {/* Dual-portal isolation switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setPortalMode('buyer')}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              portalMode === 'buyer'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            采购治理端
          </button>
          <button
            type="button"
            onClick={() => setPortalMode('supplier')}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              portalMode === 'supplier'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            供应商门户
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveModule(item.key);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                active
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${active ? 'text-sky-200' : 'text-slate-400'}`}
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{item.label}</div>
                <div
                  className={`text-[11px] truncate ${
                    active ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {item.shortDesc}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-slate-200 text-[11px] text-slate-500">
        <div>门户隔离：{portalMode === 'buyer' ? '内部治理权限' : '外部协同沙箱'}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FB] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/30"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="切换导航菜单"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                VendorCore 360
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-600 truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule('export')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              导出合规报告
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">
          {activeModule === 'overview' && (
            <OverviewCockpit
              suppliers={suppliers}
              weights={weights}
              thresholds={thresholds}
              onSelectSupplierForProfile={(id) => {
                setSelectedProfileId(id);
                setActiveModule('profile');
              }}
              onNavigateModule={setActiveModule}
            />
          )}

          {activeModule === 'algebra' && (
            <AlgebraStateEngineView
              suppliers={suppliers}
              weights={weights}
              thresholds={thresholds}
              onUpdateWeights={setWeights}
              onUpdateThresholds={setThresholds}
              onTransitionSupplier={handleTransitionSupplier}
            />
          )}

          {activeModule === 'cases' && (
            <GovernanceCasesView
              onApplyCaseWeights={(w) => setWeights(w)}
              onNavigateModule={setActiveModule}
            />
          )}

          {activeModule === 'sourcing' && (
            <SourcingOnboardingView
              portalMode={portalMode}
              suppliers={suppliers}
              rfqs={rfqs}
              onAwardRfq={handleAwardRfq}
              onOnboardSupplier={handleOnboardSupplier}
            />
          )}

          {activeModule === 'audit' && (
            <AuditEngineView
              suppliers={suppliers}
              auditItems={auditItems}
              capas={capas}
              onUpdateAuditScore={handleUpdateAuditScore}
              onGenerateCapas={handleGenerateCapas}
              onAdvanceCapaStatus={handleAdvanceCapaStatus}
            />
          )}

          {activeModule === 'profile' && (
            <ProfileCollabView
              portalMode={portalMode}
              suppliers={suppliers}
              selectedSupplierId={selectedProfileId}
              onSelectSupplierId={setSelectedProfileId}
              weights={weights}
              pos={pos}
              asns={asns}
              reconciliations={reconciliations}
              onConfirmPo={handleConfirmPo}
              onCreateAsn={handleCreateAsn}
              onApproveReconciliation={handleApproveReconciliation}
              onRunExpirySweep={handleRunExpirySweep}
            />
          )}

          {activeModule === 'qcdd' && (
            <QcddGradingView
              suppliers={suppliers}
              weights={weights}
              thresholds={thresholds}
              eightDs={eightDs}
              onTrigger8D={handleTrigger8D}
              onAdvance8D={handleAdvance8D}
            />
          )}

          {activeModule === 'risk' && (
            <RiskRadarView
              suppliers={suppliers}
              alerts={alerts}
              thresholds={thresholds}
              onCircuitBreak={handleCircuitBreak}
              onDispatchSecondSource={handleDispatchSecondSource}
            />
          )}

          {activeModule === 'python' && (
            <PythonSimulatorView
              suppliers={suppliers}
              weights={weights}
              thresholds={thresholds}
            />
          )}

          {activeModule === 'ai' && (
            <AiDiagnosisView suppliers={suppliers} weights={weights} />
          )}

          {activeModule === 'export' && (
            <ReportExportView
              suppliers={suppliers}
              weights={weights}
              thresholds={thresholds}
              capas={capas}
              alerts={alerts}
              rfqs={rfqs}
              auditItems={auditItems}
              pos={pos}
              asns={asns}
              reconciliations={reconciliations}
              eightDs={eightDs}
            />
          )}

          {activeModule === 'knowledge' && (
            <KnowledgeGuideView onNavigateModule={setActiveModule} />
          )}
        </main>
      </div>
    </div>
  );
}
