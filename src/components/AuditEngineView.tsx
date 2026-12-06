import React, { useMemo, useState } from 'react';
import { AuditChecklistItem, CapaRecord, Supplier } from '../types/srm';
import { ClipboardCheck } from 'lucide-react';

interface AuditEngineViewProps {
  suppliers: Supplier[];
  auditItems: AuditChecklistItem[];
  capas: CapaRecord[];
  onUpdateAuditScore: (itemId: string, score: number) => void;
  onGenerateCapas: (supplier: Supplier, newCapas: CapaRecord[]) => void;
  onAdvanceCapaStatus: (capaId: string) => void;
}

export const AuditEngineView: React.FC<AuditEngineViewProps> = ({
  suppliers,
  auditItems,
  capas,
  onUpdateAuditScore,
  onGenerateCapas,
  onAdvanceCapaStatus,
}) => {
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    suppliers.find((s) => s.state === '认证')?.id ?? suppliers[0]?.id ?? ''
  );
  const [dimensionSlice, setDimensionSlice] = useState<
    '全部' | '质量体系' | '产能设备' | 'EHS环保'
  >('全部');
  const [generatedNotice, setGeneratedNotice] = useState<string | null>(null);

  const selectedSupplier =
    suppliers.find((s) => s.id === selectedSupplierId) ?? suppliers[0];

  const totalScore = useMemo(
    () => auditItems.reduce((sum, item) => sum + item.score, 0),
    [auditItems]
  );
  const maxTotal = useMemo(
    () => auditItems.reduce((sum, item) => sum + item.maxScore, 0),
    [auditItems]
  );

  const dimStats = useMemo(() => {
    const dims: ('质量体系' | '产能设备' | 'EHS环保')[] = [
      '质量体系',
      '产能设备',
      'EHS环保',
    ];
    return dims.map((dim) => {
      const items = auditItems.filter((i) => i.dimension === dim);
      const got = items.reduce((s, i) => s + i.score, 0);
      const max = items.reduce((s, i) => s + i.maxScore, 0) || 1;
      return { dim, got, max, pct: Math.round((got / max) * 100) };
    });
  }, [auditItems]);

  const visibleItems =
    dimensionSlice === '全部'
      ? auditItems
      : auditItems.filter((i) => i.dimension === dimensionSlice);

  const auditVerdict =
    totalScore >= 85
      ? { label: '审厂通过（准予合格转正）', cls: 'text-emerald-700' }
      : totalScore >= 72
      ? { label: '有条件通过（须闭环 CAPA 后转正）', cls: 'text-amber-700' }
      : { label: '审厂不通过（驳回准入或冻结）', cls: 'text-rose-700' };

  const handleGenerateCapaList = () => {
    if (!selectedSupplier) return;
    const weakItems = auditItems.filter((i) => i.score / i.maxScore < 0.85);
    if (weakItems.length === 0) {
      setGeneratedNotice('所有核查项均 ≥ 85%，无需生成强制整改单。');
      return;
    }
    const newRecords: CapaRecord[] = weakItems.map((item, idx) => ({
      id: `capa-${Date.now()}-${idx}`,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      auditClause: item.clause,
      issueSummary: `${item.findingNote}（现场实得 ${item.score}/${item.maxScore} 分）`,
      severity: item.score / item.maxScore < 0.7 ? '严重不符合' : '一般不符合',
      owner: selectedSupplier.contactPerson,
      dueDate: '2026-12-22',
      status: '待整改',
    }));
    onGenerateCapas(selectedSupplier, newRecords);
    setGeneratedNotice(
      `已针对「${selectedSupplier.shortName}」自动生成 ${newRecords.length} 条 CAPA 整改追踪任务。`
    );
  };

  return (
    <div className="space-y-6">
      {/* Audit header & real-time score summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              数字化现场审厂（Audit）评分台
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              支持移动端/平板现场打分，低分条款自动拆解 CAPA 整改追踪单
            </p>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700">
              当前受审供应商实体
            </label>
            <select
              value={selectedSupplier?.id ?? ''}
              onChange={(e) => {
                setSelectedSupplierId(e.target.value);
                setGeneratedNotice(null);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.state}] {s.name} · {s.industry}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-3 gap-3">
          {dimStats.map((d) => (
            <div key={d.dim} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-xs text-slate-500">{d.dim}</div>
              <div className="mt-1.5 text-lg font-semibold tabular-nums text-slate-900">
                {d.got}
                <span className="text-xs font-normal text-slate-500">/{d.max}</span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E3A5F]"
                  style={{ width: `${d.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-3">
          <div className="lg:text-right">
            <div className="text-xs text-slate-500">本次现场审厂总分</div>
            <div className="text-3xl font-semibold text-[#1E3A5F] tabular-nums">
              {totalScore}
              <span className="text-sm font-normal text-slate-500"> / {maxTotal}</span>
            </div>
            <div className={`text-xs font-medium mt-0.5 ${auditVerdict.cls}`}>
              {auditVerdict.label}
            </div>
          </div>
          <button
            type="button"
            onClick={handleGenerateCapaList}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>自动生成 CAPA 整改单</span>
          </button>
        </div>
      </div>

      {generatedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {generatedNotice}
        </div>
      )}

      {/* Checklist items */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-slate-700 mr-1">检查维度切片：</span>
            {(['全部', '质量体系', '产能设备', 'EHS环保'] as const).map((dim) => (
              <button
                key={dim}
                type="button"
                onClick={() => setDimensionSlice(dim)}
                className={`px-3 py-1 text-xs rounded-md whitespace-nowrap ${
                  dimensionSlice === dim
                    ? 'bg-[#1E3A5F] text-white font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dim}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">拖动滑块实时模拟现场检查打分</span>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleItems.map((item) => {
            const ratio = item.score / item.maxScore;
            return (
              <div
                key={item.id}
                className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
              >
                <div className="lg:col-span-7 space-y-1">
                  <div className="text-xs text-slate-500">
                    {item.dimension} · {item.clause}
                  </div>
                  <div className="text-sm font-medium text-slate-900">{item.criterion}</div>
                  <div className="text-xs text-slate-500">现场记录：{item.findingNote}</div>
                </div>
                <div className="lg:col-span-3 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={item.maxScore}
                    step={1}
                    value={item.score}
                    onChange={(e) => onUpdateAuditScore(item.id, Number(e.target.value))}
                    className="w-full accent-[#1E3A5F] cursor-pointer"
                  />
                </div>
                <div className="lg:col-span-2 flex items-center justify-between lg:justify-end gap-3">
                  <span
                    className={`text-xs font-medium ${
                      ratio >= 0.85
                        ? 'text-emerald-700'
                        : ratio >= 0.7
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {ratio >= 0.85 ? '符合' : ratio >= 0.7 ? '部分符合' : '不符合'}
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {item.score}/{item.maxScore}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CAPA Tracking Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            审厂不符合项 CAPA 整改追踪清单
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">共 {capas.length} 条</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">供应商 / 条款</th>
                <th className="py-3 px-3 whitespace-nowrap">不符合问题描述</th>
                <th className="py-3 px-3 whitespace-nowrap">严重度</th>
                <th className="py-3 px-3 whitespace-nowrap">责任人 / 期限</th>
                <th className="py-3 px-3 whitespace-nowrap">整改状态</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">流转动作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {capas.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{c.supplierName}</div>
                    <div className="text-xs text-slate-500">{c.auditClause}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 max-w-md">{c.issueSummary}</td>
                  <td
                    className={`py-3 px-3 text-xs whitespace-nowrap font-medium ${
                      c.severity === '严重不符合' ? 'text-rose-700' : 'text-amber-700'
                    }`}
                  >
                    {c.severity}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {c.owner} · {c.dueDate}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium whitespace-nowrap text-slate-800">
                    {c.status}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {c.status !== '已闭环' ? (
                      <button
                        type="button"
                        onClick={() => onAdvanceCapaStatus(c.id)}
                        className="text-xs font-medium text-[#1E3A5F] hover:underline"
                      >
                        {c.status === '待整改' ? '提交验证' : '核准闭环'}
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-700">已归档</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
