import React, { useMemo, useState } from 'react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { QCDDWeights, Supplier } from '../../types/srm';
import { computeQcddScore } from '../../utils/qcddEngine';

interface QcddRechartsRadarProps {
  suppliers: Supplier[];
  primarySupplier: Supplier | null;
  weights: QCDDWeights;
  onSelectPrimaryId: (id: string) => void;
}

export const QcddRechartsRadar: React.FC<QcddRechartsRadarProps> = ({
  suppliers,
  primarySupplier,
  weights,
  onSelectPrimaryId,
}) => {
  const [compareTargetId, setCompareTargetId] = useState<string>('benchmark');

  const activePrimary = primarySupplier ?? suppliers[0] ?? null;
  const compareSupplier =
    compareTargetId === 'benchmark'
      ? null
      : suppliers.find((s) => s.id === compareTargetId) ?? null;

  const compareLabel = compareSupplier
    ? `${compareSupplier.shortName}`
    : '行业标杆基准 (85)';

  const chartData = useMemo(() => {
    if (!activePrimary) return [];
    const getCompareVal = (key: 'quality' | 'cost' | 'delivery' | 'service') =>
      compareSupplier ? compareSupplier.scores[key] : 85;

    return [
      {
        dimension: '质量 (Q)',
        weightPct: weights.quality,
        primary: activePrimary.scores.quality,
        compare: getCompareVal('quality'),
      },
      {
        dimension: '成本 (C)',
        weightPct: weights.cost,
        primary: activePrimary.scores.cost,
        compare: getCompareVal('cost'),
      },
      {
        dimension: '交付 (D)',
        weightPct: weights.delivery,
        primary: activePrimary.scores.delivery,
        compare: getCompareVal('delivery'),
      },
      {
        dimension: '开发 (D)',
        weightPct: weights.service,
        primary: activePrimary.scores.service,
        compare: getCompareVal('service'),
      },
    ];
  }, [activePrimary, compareSupplier, weights]);

  if (!activePrimary) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
        当前切片暂无可对比的供应商数据。
      </div>
    );
  }

  const primaryComposite = computeQcddScore(activePrimary, weights);
  const compareComposite = compareSupplier
    ? computeQcddScore(compareSupplier, weights)
    : 85;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            QCDD 四维交互雷达对比（质量 · 成本 · 交付 · 开发）
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            悬停雷达节点可查看四维具体数值与对标差值，支持切换任意两家供应商横向对比
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 whitespace-nowrap">主对比对象:</span>
            <select
              value={activePrimary.id}
              onChange={(e) => onSelectPrimaryId(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900 text-xs"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}（{computeQcddScore(s, weights)}分）
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 whitespace-nowrap">对标基准:</span>
            <select
              value={compareTargetId}
              onChange={(e) => setCompareTargetId(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900 text-xs"
            >
              <option value="benchmark">行业标杆基准（85分）</option>
              {suppliers
                .filter((s) => s.id !== activePrimary.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}（{computeQcddScore(s, weights)}分）
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-4">
        <div className="lg:col-span-7 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="74%" data={chartData}>
              <PolarGrid stroke="#E2E8F0" />
              <PolarAngleAxis
                dataKey="dimension"
                tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tickCount={5}
                tick={{ fill: '#94A3B8', fontSize: 10 }}
              />
              <Radar
                name={activePrimary.shortName}
                dataKey="primary"
                stroke="#1E3A5F"
                fill="#1E3A5F"
                fillOpacity={0.22}
                strokeWidth={2}
                dot={{ r: 3.5, fill: '#1E3A5F' }}
                activeDot={{ r: 5 }}
              />
              <Radar
                name={compareLabel}
                dataKey="compare"
                stroke="#0284C7"
                fill="#0284C7"
                fillOpacity={0.1}
                strokeWidth={1.8}
                strokeDasharray="4 3"
                dot={{ r: 3, fill: '#0284C7' }}
                activeDot={{ r: 4.5 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(value, name) => [`${value} 分`, String(name)]}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
            <span className="font-semibold text-slate-800">四维得分明细对照</span>
            <span className="font-mono tabular-nums text-slate-600">
              加权总分：{primaryComposite} vs {compareComposite}
            </span>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
            <div className="grid grid-cols-4 bg-slate-50 py-2 px-3 font-medium text-slate-500">
              <span>维度（权重）</span>
              <span className="text-right">{activePrimary.shortName}</span>
              <span className="text-right">{compareSupplier ? compareSupplier.shortName : '标杆'}</span>
              <span className="text-right">差值</span>
            </div>
            {chartData.map((row) => {
              const diff = row.primary - row.compare;
              return (
                <div key={row.dimension} className="grid grid-cols-4 py-2.5 px-3 items-center">
                  <span className="font-medium text-slate-800">
                    {row.dimension}
                    <span className="text-slate-400 font-normal ml-1">({row.weightPct}%)</span>
                  </span>
                  <span className="text-right font-mono font-semibold tabular-nums text-[#1E3A5F]">
                    {row.primary}
                  </span>
                  <span className="text-right font-mono tabular-nums text-sky-700">
                    {row.compare}
                  </span>
                  <span
                    className={`text-right font-mono font-semibold tabular-nums ${
                      diff > 0
                        ? 'text-emerald-700'
                        : diff < 0
                        ? 'text-rose-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
