import React, { useState } from 'react';
import {
  AsnNotice,
  PortalMode,
  PurchaseOrder,
  QCDDWeights,
  ReconciliationItem,
  Supplier,
} from '../types/srm';
import { computeQcddScore } from '../utils/qcddEngine';
import { QcddRadarSvg } from './charts/SrmCharts';
import { ShieldAlert } from 'lucide-react';

interface ProfileCollabViewProps {
  portalMode: PortalMode;
  suppliers: Supplier[];
  selectedSupplierId: string;
  onSelectSupplierId: (id: string) => void;
  weights: QCDDWeights;
  pos: PurchaseOrder[];
  asns: AsnNotice[];
  reconciliations: ReconciliationItem[];
  onConfirmPo: (poId: string) => void;
  onCreateAsn: (po: PurchaseOrder) => void;
  onApproveReconciliation: (recId: string) => void;
  onRunExpirySweep: () => number;
}

export const ProfileCollabView: React.FC<ProfileCollabViewProps> = ({
  portalMode,
  suppliers,
  selectedSupplierId,
  onSelectSupplierId,
  weights,
  pos,
  asns,
  reconciliations,
  onConfirmPo,
  onCreateAsn,
  onApproveReconciliation,
  onRunExpirySweep,
}) => {
  const [collabTab, setCollabTab] = useState<'po' | 'asn' | 'recon'>('po');
  const [sweepMsg, setSweepMsg] = useState<string | null>(null);

  const supplier = suppliers.find((s) => s.id === selectedSupplierId) ?? suppliers[0];

  const handleSweep = () => {
    const frozenCount = onRunExpirySweep();
    if (frozenCount > 0) {
      setSweepMsg(
        `巡检完成：发现 ${frozenCount} 家供应商存在已过期强制性资质，状态机已自动执行「冻结」拦截新 PO 下发。`
      );
    } else {
      setSweepMsg('巡检完成：所有在营合格供应商强制性资质均在有效期内（部分临期已进入黄警催办）。');
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector + Cert Expiry Sweep Action */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-slate-700">一企一档切换：</span>
          <select
            value={supplier?.id ?? ''}
            onChange={(e) => onSelectSupplierId(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}（{s.state}）
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSweep}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>执行全库资质到期自动巡检与冻结</span>
        </button>
      </div>

      {sweepMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {sweepMsg}
        </div>
      )}

      {/* 360 Panoramic Entity Profile */}
      {supplier && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="text-xs text-slate-500">
                {supplier.code} · 信用代码 {supplier.creditCode}
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mt-1">{supplier.name}</h2>
              <div className="mt-1 text-xs text-slate-600">
                {supplier.industry} · {supplier.region} · 主供：{supplier.primaryCategory}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100">
              <div>
                <div className="text-xs text-slate-500">生命周期状态</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {supplier.state}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">QCDD 综合分</div>
                <div className="text-sm font-semibold text-[#1E3A5F] tabular-nums mt-0.5">
                  {computeQcddScore(supplier, weights)} 分
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">年度采购额</div>
                <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                  {supplier.annualSpendWan} 万元
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">核心资质证照有效期矩阵</div>
              {supplier.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-100 last:border-b-0"
                >
                  <div>
                    <div className="font-medium text-slate-800">{cert.name}</div>
                    <div className="text-slate-500 font-mono">
                      {cert.code} · 到期 {cert.expiryDate}
                    </div>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                      cert.daysRemaining <= 0
                        ? 'text-rose-700'
                        : cert.daysRemaining <= 30
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {cert.daysRemaining <= 0
                      ? `已逾期 ${Math.abs(cert.daysRemaining)} 天`
                      : `余 ${cert.daysRemaining} 天`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <QcddRadarSvg supplier={supplier} />
          </div>

          <div className="lg:col-span-3 space-y-3 text-xs border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-5">
            <div className="font-semibold text-slate-800">核心运营指标切片</div>
            <div className="flex justify-between">
              <span className="text-slate-500">来料 DPPM</span>
              <span className="font-mono font-semibold tabular-nums">{supplier.scores.dppm}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">准时交付 OTIF</span>
              <span className="font-mono font-semibold tabular-nums">{supplier.scores.otif}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">年度降本贡献</span>
              <span className="font-mono font-semibold tabular-nums">
                {supplier.scores.costReductionPct}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">8D 平均闭环时长</span>
              <span className="font-mono font-semibold tabular-nums">
                {supplier.scores.eightDClosureHours} 小时
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">安全库存 / 前置期</span>
              <span className="font-mono font-semibold tabular-nums">
                {supplier.safetyStockDays}天 / {supplier.leadTimeDays}天
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">对接责任人</span>
              <span className="text-slate-800">{supplier.contactPerson}</span>
            </div>
          </div>
        </div>
      )}

      {/* Daily Collaboration Workbench (PO / ASN / Reconciliation) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { key: 'po', label: `PO 订单协同 (${pos.length})` },
              { key: 'asn', label: `ASN 送货预约 (${asns.length})` },
              { key: 'recon', label: `在线三单对账 (${reconciliations.length})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setCollabTab(t.key as 'po' | 'asn' | 'recon')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  collabTab === t.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            门户权限模式：{portalMode === 'supplier' ? '供应商自服务协同视图' : '采购方订单监管视图'}
          </span>
        </div>

        {collabTab === 'po' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">PO 单号 / 物料</th>
                  <th className="py-3 px-3 whitespace-nowrap">供应商</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">数量 / 金额(万)</th>
                  <th className="py-3 px-3 whitespace-nowrap">要求交期</th>
                  <th className="py-3 px-3 whitespace-nowrap">协同状态</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {pos.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-500">{po.poNumber}</div>
                      <div className="font-medium text-slate-900">{po.material}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{po.supplierName}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                      {po.qty.toLocaleString()} {po.unit} · ¥{po.amountWan}万
                    </td>
                    <td className="py-3 px-3 text-xs font-mono tabular-nums text-slate-600">
                      {po.deliveryDate}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-slate-800">{po.status}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {po.status === '待确认' && (
                        <button
                          type="button"
                          onClick={() => onConfirmPo(po.id)}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-[#1E3A5F] rounded-md"
                        >
                          在线确认 PO
                        </button>
                      )}
                      {po.status === '已确认' && (
                        <button
                          type="button"
                          onClick={() => onCreateAsn(po)}
                          className="px-2.5 py-1 text-xs font-medium text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          发起 ASN 预约
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {collabTab === 'asn' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">ASN 预约单 / 关联 PO</th>
                  <th className="py-3 px-3 whitespace-nowrap">供应商 / 批次号</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">发货数量</th>
                  <th className="py-3 px-3 whitespace-nowrap">预计到厂与月台时段</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {asns.map((asn) => (
                  <tr key={asn.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-500">{asn.asnNumber}</div>
                      <div className="text-xs font-medium text-slate-900">{asn.poNumber}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">
                      <div>{asn.supplierName}</div>
                      <div className="font-mono text-slate-500">批次 {asn.batchNo}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {asn.shipQty.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">
                      {asn.etaDate} · {asn.dockWindow}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-medium text-[#1E3A5F]">
                      {asn.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {collabTab === 'recon' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">对账单号 / 账期</th>
                  <th className="py-3 px-3 whitespace-nowrap">供应商</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">入库实收 (万)</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">开票金额 (万)</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">差异额 (万)</th>
                  <th className="py-3 px-3 whitespace-nowrap">三单状态</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">动作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reconciliations.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-500">{rec.statementNo}</div>
                      <div className="text-xs font-medium text-slate-900">{rec.period}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{rec.supplierName}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {rec.receivedAmountWan.toFixed(1)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {rec.invoiceAmountWan.toFixed(1)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold ${
                        rec.discrepancyWan > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {rec.discrepancyWan.toFixed(1)}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-slate-800">{rec.status}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {rec.status !== '已核准付款' ? (
                        <button
                          type="button"
                          onClick={() => onApproveReconciliation(rec.id)}
                          className="text-xs font-medium text-[#1E3A5F] hover:underline"
                        >
                          确认平账核准
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-700">已核准</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
