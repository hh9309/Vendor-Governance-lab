import React, { useMemo, useState } from 'react';
import { GOVERNANCE_CASES } from '../data/srmData';
import {
  AsnNotice,
  AuditChecklistItem,
  CapaRecord,
  CircuitBreakerThresholds,
  EightDRecord,
  PurchaseOrder,
  QCDDWeights,
  ReconciliationItem,
  RfqQuote,
  RiskAlert,
  Supplier,
} from '../types/srm';
import {
  computeGrade,
  computeHHI,
  computeQcddScore,
  downloadTextFile,
  getQuotaRecommendation,
} from '../utils/qcddEngine';
import { Database, FileDown, Printer } from 'lucide-react';

interface ReportExportViewProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
  capas: CapaRecord[];
  alerts: RiskAlert[];
  rfqs: RfqQuote[];
  auditItems: AuditChecklistItem[];
  pos: PurchaseOrder[];
  asns: AsnNotice[];
  reconciliations: ReconciliationItem[];
  eightDs: EightDRecord[];
}

type ReportType = 'cases' | 'scorecard' | 'profile360' | 'capa' | 'risk';

interface CaseRawDataset {
  datasetName: string;
  columns: string[];
  rows: (string | number)[][];
  rawJson: Record<string, unknown>;
}

export const ReportExportView: React.FC<ReportExportViewProps> = ({
  suppliers,
  weights,
  thresholds,
  capas,
  alerts,
  rfqs,
  auditItems,
  pos,
  asns,
  reconciliations,
  eightDs,
}) => {
  const [reportType, setReportType] = useState<ReportType>('cases');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(GOVERNANCE_CASES[0].id);
  const [targetSupplierId, setTargetSupplierId] = useState<string>(suppliers[0]?.id ?? '');
  const [sectionJump, setSectionJump] = useState<number | 'all'>('all');

  const activeCase =
    GOVERNANCE_CASES.find((c) => c.id === selectedCaseId) ?? GOVERNANCE_CASES[0];
  const targetSupplier =
    suppliers.find((s) => s.id === targetSupplierId) ?? suppliers[0];

  // Build authentic case-specific raw dataset and related suppliers
  const caseContext = useMemo(() => {
    const caseSuppliers = suppliers.filter((s) => {
      if (activeCase.id === 'case-1') return s.industry === '汽车零部件';
      if (activeCase.id === 'case-2') return s.industry === '电子元器件';
      if (activeCase.id === 'case-3') return s.industry === '跨境快消' || s.certificates.some((c) => c.daysRemaining <= 30);
      if (activeCase.id === 'case-4') return s.industry === '化工材料' || s.riskLevel === '红警';
      if (activeCase.id === 'case-5') return s.industry === '机械加工';
      return s.industry === '跨境快消' || s.state === '合格';
    });

    const scoredRows = caseSuppliers.map((s) => {
      const sc = computeQcddScore(s, activeCase.recommendedWeights);
      const g = computeGrade(sc, s, thresholds);
      const rec = getQuotaRecommendation(g);
      return { supplier: s, score: sc, grade: g, rec };
    });

    let rawDataset: CaseRawDataset;
    if (activeCase.id === 'case-1') {
      const caseRfqs = rfqs.filter((r) => r.industry === '汽车零部件');
      rawDataset = {
        datasetName: '汽车零部件双源开发_RFQ比价与集中度原始台账',
        columns: ['RFQ编号', '物料名称', '报价供应商', '含税单价(¥)', 'MOQ', '交期(天)', '模具费(万)', '状态'],
        rows: caseRfqs.map((r) => [
          r.rfqCode,
          r.materialName,
          r.supplierName,
          r.unitPriceCny.toFixed(2),
          r.moq,
          r.leadTimeDays,
          r.toolingCostWan,
          r.status,
        ]),
        rawJson: {
          caseId: activeCase.id,
          suppliers: caseSuppliers.map((s) => ({
            code: s.code,
            name: s.name,
            singleSourceShare: s.singleSourceShare,
            hhi: computeHHI([s.singleSourceShare, Math.max(0, 100 - s.singleSourceShare)]),
            safetyStockDays: s.safetyStockDays,
          })),
          rfqQuotes: caseRfqs,
        },
      };
    } else if (activeCase.id === 'case-2') {
      rawDataset = {
        datasetName: '电子元器件_IQC来料DPPM与8D改善原始台账',
        columns: ['8D编号', '供应商', '触发原因', 'D3围堵', 'D4根因', '当前阶段', '期限'],
        rows: eightDs.map((d) => [
          d.code,
          d.supplierName,
          d.triggerReason,
          d.d3Containment,
          d.d4RootCause,
          d.stage,
          d.dueDate,
        ]),
        rawJson: {
          caseId: activeCase.id,
          electronicsSuppliers: caseSuppliers,
          eightDRecords: eightDs,
        },
      };
    } else if (activeCase.id === 'case-3') {
      const certRows = suppliers.flatMap((s) =>
        s.certificates.map((c) => [
          s.code,
          s.shortName,
          c.name,
          c.code,
          c.expiryDate,
          c.daysRemaining,
          c.mandatory ? '强制资质' : '一般资质',
        ])
      );
      rawDataset = {
        datasetName: '跨境快消及全库_资质证照有效期原始台账',
        columns: ['供应商编码', '简称', '证照名称', '证书编号', '到期日', '剩余天数', '属性'],
        rows: certRows,
        rawJson: {
          caseId: activeCase.id,
          certificatesLedger: suppliers.map((s) => ({
            code: s.code,
            name: s.name,
            state: s.state,
            certificates: s.certificates,
          })),
        },
      };
    } else if (activeCase.id === 'case-4') {
      rawDataset = {
        datasetName: '化工环保风控_红黄蓝预警与熔断原始事件表',
        columns: ['级别', '风险类别', '供应商', '预警标题', '监测时间', '是否熔断', '二供任务'],
        rows: alerts.map((a) => [
          a.level,
          a.category,
          a.supplierName,
          a.title,
          a.detectedAt,
          a.circuitBroken ? '已熔断' : '未熔断',
          a.secondSourceTaskCreated ? '已派发' : '未派发',
        ]),
        rawJson: {
          caseId: activeCase.id,
          alerts,
          chemicalSuppliers: caseSuppliers,
        },
      };
    } else if (activeCase.id === 'case-5') {
      rawDataset = {
        datasetName: '机械加工_三维现场审厂打分与CAPA原始检查表',
        columns: ['审厂维度', '条款编号', '满分', '实得分', '现场发现记录'],
        rows: auditItems.map((i) => [
          i.dimension,
          i.clause,
          i.maxScore,
          i.score,
          i.findingNote,
        ]),
        rawJson: {
          caseId: activeCase.id,
          auditChecklist: auditItems,
          capaRecords: capas,
        },
      };
    } else {
      rawDataset = {
        datasetName: '旺季产能协同_PO订单与ASN预约及三单对账原始表',
        columns: ['单据类型', '单号', '供应商', '关联信息', '金额/数量', '日期/时段', '状态'],
        rows: [
          ...pos.map((p) => [
            'PO订单',
            p.poNumber,
            p.supplierName,
            p.material,
            `${p.qty}${p.unit} / ¥${p.amountWan}万`,
            p.deliveryDate,
            p.status,
          ]),
          ...asns.map((a) => [
            'ASN预约',
            a.asnNumber,
            a.supplierName,
            a.poNumber,
            `${a.shipQty}件 (${a.batchNo})`,
            `${a.etaDate} ${a.dockWindow}`,
            a.status,
          ]),
          ...reconciliations.map((r) => [
            '在线对账',
            r.statementNo,
            r.supplierName,
            r.period,
            `实收¥${r.receivedAmountWan}万 / 差异¥${r.discrepancyWan}万`,
            r.period,
            r.status,
          ]),
        ],
        rawJson: {
          caseId: activeCase.id,
          purchaseOrders: pos,
          asnNotices: asns,
          reconciliations,
        },
      };
    }

    return { caseSuppliers, scoredRows, rawDataset };
  }, [activeCase, suppliers, thresholds, rfqs, eightDs, alerts, auditItems, capas, pos, asns, reconciliations]);

  const markdownContent = useMemo(() => {
    const today = '2026-12-05';
    if (reportType === 'cases') {
      const { scoredRows, rawDataset } = caseContext;
      return [
        `# VendorCore 360 专项治理报告 — ${activeCase.title}`,
        `- **行业与场景**：${activeCase.industry} · ${activeCase.scenarioTag}`,
        `- **报告日期**：${today}`,
        ``,
        `## 一、案例背景与核心痛点切片`,
        activeCase.painPoint,
        ``,
        `## 二、状态机流转与风控刚性规则`,
        activeCase.stateRule,
        ``,
        `## 三、QCDD 权重模型与关联实体分级`,
        `- 推荐权重：品质 ${activeCase.recommendedWeights.quality}% · 成本 ${activeCase.recommendedWeights.cost}% · 交期 ${activeCase.recommendedWeights.delivery}% · 服务 ${activeCase.recommendedWeights.service}%`,
        `- 考核重心：${activeCase.qcddFocus}`,
        ``,
        `| 编码 | 供应商名称 | 状态 | 专项QCDD分 | 分级 | 配额联动建议 |`,
        `| :--- | :--- | :--- | ---: | :---: | :--- |`,
        ...scoredRows.map(
          ({ supplier, score, grade, rec }) =>
            `| ${supplier.code} | ${supplier.name} | ${supplier.state} | ${score} | ${grade}级 | ${rec.deltaLabel} |`
        ),
        ``,
        `## 四、原始业务台账明细（${rawDataset.datasetName}）`,
        `| ${rawDataset.columns.join(' | ')} |`,
        `| ${rawDataset.columns.map(() => ':---').join(' | ')} |`,
        ...rawDataset.rows.map((r) => `| ${r.join(' | ')} |`),
        ``,
        `## 五、治理前后量化成效对比`,
        ...activeCase.metrics.map((m) => `- **${m.label}**：${m.before} → ${m.after}`),
        ``,
        `## 六、闭环行动建议与合规审计签核`,
        `- 执行摘要：${activeCase.actionSummary}`,
        `- 熔断参数基准：准入 ≥ ${thresholds.minPassScore} 分 · DPPM 熔断 ≥ ${thresholds.freezeDppmLimit} · 单源上限 ${thresholds.maxSingleSourceShare}%`,
      ].join('\n');
    }

    if (reportType === 'profile360' && targetSupplier) {
      const score = computeQcddScore(targetSupplier, weights);
      const grade = computeGrade(score, targetSupplier, thresholds);
      return [
        `# VendorCore 360 供应商全景档案报告`,
        `- **生成日期**：${today}`,
        `- **供应商名称**：${targetSupplier.name}（${targetSupplier.code}）`,
        `- **行业 / 区域**：${targetSupplier.industry} / ${targetSupplier.region}`,
        `- **生命周期状态**：${targetSupplier.state} · **风险态势**：${targetSupplier.riskLevel}`,
        `- **QCDD 综合得分**：${score} 分（${grade} 级）`,
        ``,
        `## 核心运营指标`,
        `- 来料 DPPM：${targetSupplier.scores.dppm}`,
        `- 准时交付 OTIF：${targetSupplier.scores.otif}%`,
        `- 单一来源占比：${targetSupplier.singleSourceShare}%`,
        `- 安全库存 / 前置期：${targetSupplier.safetyStockDays} 天 / ${targetSupplier.leadTimeDays} 天`,
        ``,
        `## 资质证照台账`,
        ...targetSupplier.certificates.map(
          (c) => `- ${c.name}（${c.code}）｜到期：${c.expiryDate}｜剩余 ${c.daysRemaining} 天`
        ),
      ].join('\n');
    }

    if (reportType === 'scorecard') {
      const rows = suppliers.map((s) => {
        const sc = computeQcddScore(s, weights);
        const g = computeGrade(sc, s, thresholds);
        const rec = getQuotaRecommendation(g);
        return `| ${s.code} | ${s.name} | ${s.state} | ${sc} | ${g}级 | ${s.scores.dppm} | ${s.scores.otif}% | ${rec.deltaLabel} |`;
      });
      return [
        `# VendorCore 360 月度 QCDD 绩效计分卡`,
        `> 权重模型：品质 ${weights.quality}% · 成本 ${weights.cost}% · 交期 ${weights.delivery}% · 服务 ${weights.service}%`,
        ``,
        `| 编码 | 供应商名称 | 状态 | 综合分 | 分级 | DPPM | OTIF | 配额联动建议 |`,
        `| :--- | :--- | :--- | ---: | :---: | ---: | ---: | :--- |`,
        ...rows,
      ].join('\n');
    }

    if (reportType === 'capa') {
      return [
        `# 现场审厂与 CAPA 整改追踪报告`,
        `- **导出日期**：${today}`,
        ``,
        `| 供应商 | 审厂条款 | 不符合问题描述 | 严重度 | 责任人 | 期限 | 状态 |`,
        `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
        ...capas.map(
          (c) =>
            `| ${c.supplierName} | ${c.auditClause} | ${c.issueSummary} | ${c.severity} | ${c.owner} | ${c.dueDate} | ${c.status} |`
        ),
      ].join('\n');
    }

    return [
      `# 全天候供应链风险审计与熔断报告`,
      `- **导出日期**：${today}`,
      `- **单源集中度红线**：>${thresholds.maxSingleSourceShare}% ｜ **DPPM 熔断线**：≥${thresholds.freezeDppmLimit}`,
      ``,
      ...alerts.map(
        (a) =>
          `### [${a.level}] ${a.supplierName} — ${a.title}\n- 类别：${a.category} · 监测时间：${a.detectedAt}\n- 详情：${a.detail}\n- 熔断状态：${a.circuitBroken ? '已冻结' : '观察中'} · 二供任务：${a.secondSourceTaskCreated ? '已派发' : '未派发'}\n`
      ),
    ].join('\n');
  }, [reportType, activeCase, caseContext, targetSupplier, suppliers, weights, thresholds, capas, alerts]);

  const handleDownloadCaseRawCsv = () => {
    const { rawDataset } = caseContext;
    const header = rawDataset.columns.map((c) => `"${c}"`).join(',') + '\n';
    const body = rawDataset.rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    downloadTextFile(
      `vendorcore_${activeCase.id}_raw_data_20261205.csv`,
      header + body,
      'text/csv'
    );
  };

  const handleDownloadCaseRawJson = () => {
    downloadTextFile(
      `vendorcore_${activeCase.id}_raw_data_20261205.json`,
      JSON.stringify(caseContext.rawDataset.rawJson, null, 2),
      'application/json'
    );
  };

  const handleExportCsv = () => {
    if (reportType === 'cases') {
      handleDownloadCaseRawCsv();
      return;
    }

    if (reportType === 'scorecard' || reportType === 'profile360') {
      const header = '供应商编码,供应商名称,行业,状态,QCDD总分,等级,DPPM,OTIF%,单源占比%,风险等级\n';
      const body = suppliers
        .map((s) => {
          const sc = computeQcddScore(s, weights);
          const g = computeGrade(sc, s, thresholds);
          return `${s.code},"${s.name}",${s.industry},${s.state},${sc},${g},${s.scores.dppm},${s.scores.otif},${s.singleSourceShare},${s.riskLevel}`;
        })
        .join('\n');
      downloadTextFile(`vendorcore_${reportType}_20261205.csv`, header + body, 'text/csv');
      return;
    }

    if (reportType === 'capa') {
      const header = '供应商,条款,问题摘要,严重度,责任人,截止日期,状态\n';
      const body = capas
        .map(
          (c) =>
            `"${c.supplierName}","${c.auditClause}","${c.issueSummary}",${c.severity},"${c.owner}",${c.dueDate},${c.status}`
        )
        .join('\n');
      downloadTextFile('vendorcore_capa_report_20261205.csv', header + body, 'text/csv');
      return;
    }

    const header = '风险级别,风险类别,供应商,标题,监测时间,是否熔断,二供任务\n';
    const body = alerts
      .map(
        (a) =>
          `${a.level},${a.category},"${a.supplierName}","${a.title}",${a.detectedAt},${
            a.circuitBroken ? '是' : '否'
          },${a.secondSourceTaskCreated ? '是' : '否'}`
      )
      .join('\n');
    downloadTextFile('vendorcore_risk_audit_20261205.csv', header + body, 'text/csv');
  };

  const showSection = (idx: number) => sectionJump === 'all' || sectionJump === idx;

  return (
    <div className="space-y-6">
      {/* Control bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'cases', label: '六大案例专项与原始数据' },
              { key: 'scorecard', label: '月度绩效计分卡' },
              { key: 'profile360', label: '供应商 360° 档案' },
              { key: 'capa', label: '审厂 CAPA 整改单' },
              { key: 'risk', label: '风险审计与熔断报告' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setReportType(tab.key as ReportType)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  reportType === tab.key
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {reportType === 'profile360' && (
              <select
                value={targetSupplier?.id ?? ''}
                onChange={(e) => setTargetSupplierId(e.target.value)}
                className="ml-2 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {reportType === 'cases' ? (
              <>
                <button
                  type="button"
                  onClick={handleDownloadCaseRawCsv}
                  className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Database className="w-3.5 h-3.5 text-[#1E3A5F]" />
                  <span>下载案例原始数据 (CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCaseRawJson}
                  className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Database className="w-3.5 h-3.5 text-[#1E3A5F]" />
                  <span>下载原始数据 (JSON)</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>导出 CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `vendorcore_${reportType === 'cases' ? activeCase.id : reportType}_20261205.md`,
                  markdownContent,
                  'text/markdown'
                )
              }
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>导出 Markdown</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>打印 / 另存 PDF</span>
            </button>
          </div>
        </div>

        {/* 6 Case Slice Switcher + 6-Part Section Preview Switcher */}
        {reportType === 'cases' && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 mr-1">六大案例切片：</span>
              {GOVERNANCE_CASES.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCaseId(c.id)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap ${
                    c.id === activeCase.id
                      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-medium'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  0{idx + 1}. {c.industry} · {c.title.slice(0, 8)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500 mr-1">报告章节预览（6部分）：</span>
              {(
                [
                  { key: 'all', label: '全部 6 部分' },
                  { key: 1, label: '01 痛点切片' },
                  { key: 2, label: '02 状态机规则' },
                  { key: 3, label: '03 QCDD 模型' },
                  { key: 4, label: '04 原始台账' },
                  { key: 5, label: '05 成效对比' },
                  { key: 6, label: '06 闭环签核' },
                ] as const
              ).map((sec) => (
                <button
                  key={String(sec.key)}
                  type="button"
                  onClick={() => setSectionJump(sec.key)}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                    sectionJump === sec.key
                      ? 'bg-slate-900 text-white font-medium'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Print-ready Document Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="border-b border-slate-200 pb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500">
              VendorCore 360 合规审计输出件 ·{' '}
              {reportType === 'cases' ? `${activeCase.industry} · ${activeCase.scenarioTag}` : '标准合规报表'}
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mt-1">
              {reportType === 'cases'
                ? `专项治理与原始数据审计报告 — ${activeCase.title}`
                : reportType === 'scorecard'
                ? '月度供应商 QCDD 绩效计分卡'
                : reportType === 'profile360'
                ? `供应商 360° 数字档案 — ${targetSupplier?.name ?? ''}`
                : reportType === 'capa'
                ? '现场审厂不符合项与 CAPA 整改追踪单'
                : '全天候风险雷达审计与熔断报告'}
            </h2>
          </div>
          <div className="text-xs text-slate-500 font-mono">报告日期：2026-12-05</div>
        </div>

        {/* 6-Part Structured Case Report Preview */}
        {reportType === 'cases' && (
          <div className="space-y-6 text-sm">
            {showSection(1) && (
              <section className="pb-5 border-b border-slate-100 space-y-2">
                <h3 className="text-sm font-semibold text-[#1E3A5F]">
                  01 · 案例背景与核心痛点切片
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{activeCase.painPoint}</p>
                <div className="text-xs text-slate-500">
                  所属行业：{activeCase.industry} · 场景切片：{activeCase.scenarioTag}
                </div>
              </section>
            )}

            {showSection(2) && (
              <section className="pb-5 border-b border-slate-100 space-y-2">
                <h3 className="text-sm font-semibold text-[#1E3A5F]">
                  02 · 状态机流转与风控刚性规则
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{activeCase.stateRule}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    准入最低 QCDD：<span className="font-mono font-semibold tabular-nums">{thresholds.minPassScore} 分</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    DPPM 自动熔断：<span className="font-mono font-semibold tabular-nums">≥ {thresholds.freezeDppmLimit}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    单源集中度红线：<span className="font-mono font-semibold tabular-nums">&gt; {thresholds.maxSingleSourceShare}%</span>
                  </div>
                </div>
              </section>
            )}

            {showSection(3) && (
              <section className="pb-5 border-b border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1E3A5F]">
                    03 · QCDD 权重模型与关联供应商算分基线
                  </h3>
                  <span className="text-xs font-mono text-slate-600">
                    权重：Q {activeCase.recommendedWeights.quality}% / C {activeCase.recommendedWeights.cost}% / D {activeCase.recommendedWeights.delivery}% / S {activeCase.recommendedWeights.service}%
                  </span>
                </div>
                <p className="text-xs text-slate-600">{activeCase.qcddFocus}</p>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3">编码</th>
                        <th className="py-2 px-3">供应商名称</th>
                        <th className="py-2 px-3">状态</th>
                        <th className="py-2 px-3 text-right">专项得分</th>
                        <th className="py-2 px-3 text-center">分级</th>
                        <th className="py-2 px-3">配额联动建议</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {caseContext.scoredRows.map(({ supplier, score, grade, rec }) => (
                        <tr key={supplier.id}>
                          <td className="py-2 px-3 font-mono">{supplier.code}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{supplier.name}</td>
                          <td className="py-2 px-3">{supplier.state}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#1E3A5F]">
                            {score}
                          </td>
                          <td className="py-2 px-3 text-center font-semibold">{grade}级</td>
                          <td className="py-2 px-3 text-slate-700">{rec.deltaLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {showSection(4) && (
              <section className="pb-5 border-b border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1E3A5F]">
                    04 · 案例对应原始业务数据台账（{caseContext.rawDataset.datasetName}）
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    共 {caseContext.rawDataset.rows.length} 条原始记录（支持上方一键下载 CSV / JSON）
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        {caseContext.rawDataset.columns.map((col) => (
                          <th key={col} className="py-2 px-3 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {caseContext.rawDataset.rows.map((row, idx) => (
                        <tr key={idx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-2 px-3 ${
                                typeof cell === 'number' ? 'font-mono tabular-nums' : ''
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {showSection(5) && (
              <section className="pb-5 border-b border-slate-100 space-y-3">
                <h3 className="text-sm font-semibold text-[#1E3A5F]">
                  05 · 治理前后量化成效对比切片
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {activeCase.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"
                    >
                      <div className="text-xs text-slate-500">{m.label}</div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-400 line-through tabular-nums">{m.before}</span>
                        <span className="font-semibold text-emerald-700 text-sm tabular-nums">
                          {m.after}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {showSection(6) && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1E3A5F]">
                  06 · 闭环行动建议与合规审计签核
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{activeCase.actionSummary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-600">
                  <div className="p-3 rounded-lg border border-slate-200">
                    采购治理复核：______________
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200">
                    SQE 质量签核：______________
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200">
                    风控归档日期：2026-12-05
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* Structured printable preview for Scorecard */}
        {reportType === 'scorecard' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600">
                  <th className="py-2.5 px-2">编码</th>
                  <th className="py-2.5 px-2">供应商名称</th>
                  <th className="py-2.5 px-2">状态</th>
                  <th className="py-2.5 px-2 text-right">综合分</th>
                  <th className="py-2.5 px-2 text-center">分级</th>
                  <th className="py-2.5 px-2 text-right">DPPM</th>
                  <th className="py-2.5 px-2 text-right">OTIF</th>
                  <th className="py-2.5 px-2">配额策略</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {suppliers.map((s) => {
                  const sc = computeQcddScore(s, weights);
                  const g = computeGrade(sc, s, thresholds);
                  const rec = getQuotaRecommendation(g);
                  return (
                    <tr key={s.id}>
                      <td className="py-2.5 px-2 font-mono">{s.code}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-900">{s.name}</td>
                      <td className="py-2.5 px-2">{s.state}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums">
                        {sc}
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold">{g}级</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {s.scores.dppm}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {s.scores.otif}%
                      </td>
                      <td className="py-2.5 px-2">{rec.deltaLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {reportType !== 'scorecard' && reportType !== 'cases' && (
          <pre className="p-5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed font-mono">
            {markdownContent}
          </pre>
        )}
      </div>
    </div>
  );
};
