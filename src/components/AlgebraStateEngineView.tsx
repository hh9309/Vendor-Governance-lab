import React, { useState } from 'react';
import {
  CircuitBreakerThresholds,
  LifecycleState,
  QCDDWeights,
  Supplier,
} from '../types/srm';
import {
  computeGrade,
  computeQcddScore,
  evaluateStateTransition,
} from '../utils/qcddEngine';
import { LifecycleStateFlowSvg } from './charts/SrmCharts';

interface AlgebraStateEngineViewProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
  onUpdateWeights: (w: QCDDWeights) => void;
  onUpdateThresholds: (t: CircuitBreakerThresholds) => void;
  onTransitionSupplier: (supplierId: string, nextState: LifecycleState) => void;
}

const ALL_STATES: LifecycleState[] = ['潜在', '认证', '合格', '冻结', '淘汰'];

export const AlgebraStateEngineView: React.FC<AlgebraStateEngineViewProps> = ({
  suppliers,
  weights,
  thresholds,
  onUpdateWeights,
  onUpdateThresholds,
  onTransitionSupplier,
}) => {
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    suppliers[1]?.id ?? suppliers[0]?.id ?? ''
  );
  const [targetState, setTargetState] = useState<LifecycleState>('认证');
  const [transitionFeedback, setTransitionFeedback] = useState<string | null>(null);

  const totalWeight =
    weights.quality + weights.cost + weights.delivery + weights.service;

  const selectedSupplier =
    suppliers.find((s) => s.id === selectedSupplierId) ?? suppliers[0];
  const selectedScore = selectedSupplier
    ? computeQcddScore(selectedSupplier, weights)
    : 0;
  const guardCheck = selectedSupplier
    ? evaluateStateTransition(selectedSupplier, targetState, selectedScore, thresholds)
    : { allowed: false, reason: '' };

  const handleSliderChange = (key: keyof QCDDWeights, value: number) => {
    onUpdateWeights({
      ...weights,
      [key]: value,
    });
  };

  const normalizeWeights = () => {
    if (totalWeight === 0) {
      onUpdateWeights({ quality: 35, cost: 25, delivery: 25, service: 15 });
      return;
    }
    const q = Math.round((weights.quality / totalWeight) * 100);
    const c = Math.round((weights.cost / totalWeight) * 100);
    const d = Math.round((weights.delivery / totalWeight) * 100);
    const s = 100 - q - c - d;
    onUpdateWeights({ quality: q, cost: c, delivery: d, service: Math.max(0, s) });
  };

  return (
    <div className="space-y-6">
      {/* Formal algebraic definition banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              评价代数与风险熔断形式化模型
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              实时调整四维权重与熔断阈值，全平台 QCDD 分级、配额策略与状态机准入校验同步重算
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateWeights({ quality: 35, cost: 25, delivery: 25, service: 15 });
              onUpdateThresholds({
                minPassScore: 72,
                freezeDppmLimit: 1200,
                maxSingleSourceShare: 70,
                certExpiryWarnDays: 30,
              });
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            恢复基准代数参数
          </button>
        </div>

        <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200/80 font-mono text-xs text-slate-800 space-y-1.5 overflow-x-auto">
          <div>
            QCDD_Score(s) = ({weights.quality}·Q + {weights.cost}·C + {weights.delivery}·D +{' '}
            {weights.service}·S) / {totalWeight || 100}
          </div>
          <div>
            CircuitBreaker(s) ⇔ (DPPM ≥ {thresholds.freezeDppmLimit}) ∨ (MandatoryCertDays ≤ 0) ∨
            (QCDD &lt; {thresholds.minPassScore - 15}) ⇒ State → 冻结
          </div>
          <div>
            DualSourceAlert(c) ⇔ Share(s, c) &gt; {thresholds.maxSingleSourceShare}% ⇒ Trigger(二供 RFQ 寻源)
          </div>
        </div>
      </div>

      {/* Weight Sliders + Circuit Breaker Thresholds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              QCDD 权重配置（当前总和：
              <span
                className={`tabular-nums ml-1 ${
                  totalWeight === 100 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {totalWeight}%
              </span>
              ）
            </h3>
            {totalWeight !== 100 && (
              <button
                type="button"
                onClick={normalizeWeights}
                className="text-xs font-medium text-[#1E3A5F] hover:underline"
              >
                一键归一化至 100%
              </button>
            )}
          </div>

          {(
            [
              { key: 'quality', label: '品质维度 (Quality · DPPM/批退率)' },
              { key: 'cost', label: '成本维度 (Cost · 降本率/账期)' },
              { key: 'delivery', label: '交期维度 (Delivery · OTIF 准交率)' },
              { key: 'service', label: '服务协同 (Service · 8D闭环时效)' },
            ] as const
          ).map((item) => (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">{item.label}</span>
                <span className="font-mono font-semibold text-[#1E3A5F] tabular-nums">
                  {weights[item.key]}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={weights[item.key]}
                onChange={(e) => handleSliderChange(item.key, Number(e.target.value))}
                className="w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            自动化风险熔断与准入阈值
          </h3>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">合格准入最低 QCDD 分数线</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {thresholds.minPassScore} 分
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={85}
                step={1}
                value={thresholds.minPassScore}
                onChange={(e) =>
                  onUpdateThresholds({ ...thresholds, minPassScore: Number(e.target.value) })
                }
                className="w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">来料不良 DPPM 自动熔断阈值</span>
                <span className="font-mono font-semibold tabular-nums text-rose-700">
                  {thresholds.freezeDppmLimit} DPPM
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={2000}
                step={50}
                value={thresholds.freezeDppmLimit}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    freezeDppmLimit: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">单一来源采购集中度告警上限</span>
                <span className="font-mono font-semibold tabular-nums text-amber-700">
                  {thresholds.maxSingleSourceShare}%
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={90}
                step={5}
                value={thresholds.maxSingleSourceShare}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    maxSingleSourceShare: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">强制性资质到期提前预警窗口</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {thresholds.certExpiryWarnDays} 天
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={90}
                step={5}
                value={thresholds.certExpiryWarnDays}
                onChange={(e) =>
                  onUpdateThresholds({
                    ...thresholds,
                    certExpiryWarnDays: Number(e.target.value),
                  })
                }
                className="w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* State Machine Transition Sandbox */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            生命周期状态机守卫（State Guard）与沙盒流转测试
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            验证“潜在 → 认证 → 合格 → 冻结 / 淘汰”跨级拦截、资质到期锁定与 CAPA 复审解冻规则
          </p>
        </div>

        <LifecycleStateFlowSvg
          suppliers={suppliers}
          activeState={selectedSupplier?.state ?? '全部'}
          onSelectState={() => {}}
        />

        {selectedSupplier && (
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4 space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                选择测试供应商主体
              </label>
              <select
                value={selectedSupplier.id}
                onChange={(e) => {
                  setSelectedSupplierId(e.target.value);
                  setTransitionFeedback(null);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.state}] {s.name}（{computeQcddScore(s, weights)}分 / {computeGrade(computeQcddScore(s, weights), s, thresholds)}级）
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5 space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                目标状态切换（当前：{selectedSupplier.state}）
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_STATES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setTargetState(st);
                      setTransitionFeedback(null);
                    }}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      targetState === st
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 flex justify-end">
              <button
                type="button"
                disabled={!guardCheck.allowed}
                onClick={() => {
                  onTransitionSupplier(selectedSupplier.id, targetState);
                  setTransitionFeedback(
                    `已将「${selectedSupplier.shortName}」状态由 ${selectedSupplier.state} 正式流转为 ${targetState}。`
                  );
                }}
                className={`w-full px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  guardCheck.allowed
                    ? 'bg-[#1E3A5F] hover:bg-[#162C49] text-white cursor-pointer'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                执行状态机流转
              </button>
            </div>
          </div>
        )}

        {selectedSupplier && (
          <div
            className={`p-3.5 rounded-lg border text-xs ${
              guardCheck.allowed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-amber-50/70 border-amber-200 text-amber-900'
            }`}
          >
            <span className="font-semibold">
              {guardCheck.allowed ? '守卫校验通过：' : '守卫规则拦截：'}
            </span>
            <span>{guardCheck.reason}</span>
            {transitionFeedback && (
              <div className="mt-1 font-medium text-[#1E3A5F]">{transitionFeedback}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
