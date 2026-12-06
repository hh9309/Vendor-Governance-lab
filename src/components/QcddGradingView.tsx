import React, { useMemo, useState } from 'react';
import {
  CircuitBreakerThresholds,
  EightDRecord,
  GradeTier,
  QCDDWeights,
  Supplier,
} from '../types/srm';
import {
  computeGrade,
  computeQcddScore,
  getQuotaRecommendation,
} from '../utils/qcddEngine';
import { GradeSliceDistribution } from './charts/SrmCharts';

interface QcddGradingViewProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
  eightDs: EightDRecord[];
  onTrigger8D: (supplier: Supplier) => void;
  onAdvance8D: (id: string) => void;
}

export const QcddGradingView: React.FC<QcddGradingViewProps> = ({
  suppliers,
  weights,
  thresholds,
  eightDs,
  onTrigger8D,
  onAdvance8D,
}) => {
  const [gradeSlice, setGradeSlice] = useState<GradeTier | '全部'>('全部');

  const gradedList = useMemo(() => {
    return suppliers
      .map((s) => {
        const score = computeQcddScore(s, weights);
        const grade = computeGrade(score, s, thresholds);
        const rec = getQuotaRecommendation(grade);
        return { supplier: s, score, grade, rec };
      })
      .filter((item) => (gradeSlice === '全部' ? true : item.grade === gradeSlice))
      .sort((a, b) => b.score - a.score);
  }, [suppliers, weights, thresholds, gradeSlice]);

  return (
    <div className="space-y-6">
      {/* Grade slice summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              QCDD 多维绩效考核与 ABCD 分级配额联动器
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              当前权重配置：品质 {weights.quality}% · 成本 {weights.cost}% · 交期{' '}
              {weights.delivery}% · 服务 {weights.service}%
            </p>
          </div>
          {gradeSlice !== '全部' && (
            <button
              type="button"
              onClick={() => setGradeSlice('全部')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline"
            >
              显示全部等级 ({suppliers.length})
            </button>
          )}
        </div>

        <GradeSliceDistribution
          suppliers={suppliers}
          weights={weights}
          thresholds={thresholds}
          activeGrade={gradeSlice}
          onSelectGrade={setGradeSlice}
        />
      </div>

      {/* Scorecard matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            月度 QCDD 绩效计分卡与订单配额策略表
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            命中 {gradedList.length} 家供应商
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">供应商</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">品质 Q</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">成本 C</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">交期 D</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">服务 S</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">综合分</th>
                <th className="py-3 px-3 whitespace-nowrap text-center">分级</th>
                <th className="py-3 px-3 whitespace-nowrap">配额联动建议</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">8D 改善动作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {gradedList.map(({ supplier, score, grade, rec }) => {
                const gradeTextCls =
                  grade === 'A'
                    ? 'text-emerald-700'
                    : grade === 'B'
                    ? 'text-sky-700'
                    : grade === 'C'
                    ? 'text-amber-700'
                    : 'text-rose-700';
                return (
                  <tr key={supplier.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{supplier.name}</div>
                      <div className="text-xs text-slate-500">
                        DPPM {supplier.scores.dppm} · OTIF {supplier.scores.otif}% · 状态{' '}
                        {supplier.state}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {supplier.scores.quality}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {supplier.scores.cost}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {supplier.scores.delivery}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {supplier.scores.service}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#1E3A5F]">
                      {score}
                    </td>
                    <td className={`py-3 px-3 text-center font-semibold ${gradeTextCls}`}>
                      {grade}级
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-medium text-slate-800">{rec.deltaLabel}</div>
                      <div className="text-slate-500">{rec.policyNote}</div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTrigger8D(supplier)}
                        className="px-2.5 py-1 text-xs font-medium text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        发起 8D 改善
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 8D Improvement Tracker */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            8D 质量与交付改善闭环台账
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">共 {eightDs.length} 单</span>
        </div>

        <div className="divide-y divide-slate-100">
          {eightDs.map((d) => (
            <div
              key={d.id}
              className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
            >
              <div className="lg:col-span-4 space-y-1">
                <div className="font-mono text-xs text-slate-500">
                  {d.code} · 期限 {d.dueDate}
                </div>
                <div className="text-sm font-semibold text-slate-900">{d.supplierName}</div>
                <div className="text-xs text-rose-700">触发原因：{d.triggerReason}</div>
              </div>

              <div className="lg:col-span-6 space-y-1 text-xs text-slate-600">
                <div>
                  <span className="font-semibold text-slate-800">D3 围堵：</span>
                  {d.d3Containment}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">D4 根因：</span>
                  {d.d4RootCause}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">D5 纠防：</span>
                  {d.d5Action}
                </div>
              </div>

              <div className="lg:col-span-2 flex flex-col items-start lg:items-end gap-2">
                <span className="text-xs font-semibold text-[#1E3A5F]">当前：{d.stage}</span>
                {d.stage !== 'D8闭环' ? (
                  <button
                    type="button"
                    onClick={() => onAdvance8D(d.id)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md whitespace-nowrap"
                  >
                    推进至下一阶段
                  </button>
                ) : (
                  <span className="text-xs text-emerald-700 font-medium">已验证结案</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
