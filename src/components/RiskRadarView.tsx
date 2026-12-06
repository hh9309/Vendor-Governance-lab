import React, { useMemo, useState } from 'react';
import { CircuitBreakerThresholds, RiskAlert, RiskLevel, Supplier } from '../types/srm';
import { computeHHI, estimateDisruptionDays } from '../utils/qcddEngine';
import { RiskScatterMatrixSvg } from './charts/SrmCharts';

interface RiskRadarViewProps {
  suppliers: Supplier[];
  alerts: RiskAlert[];
  thresholds: CircuitBreakerThresholds;
  onCircuitBreak: (alertId: string, supplierId: string) => void;
  onDispatchSecondSource: (alertId: string, supplier: Supplier) => void;
}

export const RiskRadarView: React.FC<RiskRadarViewProps> = ({
  suppliers,
  alerts,
  thresholds,
  onCircuitBreak,
  onDispatchSecondSource,
}) => {
  const [levelFilter, setLevelFilter] = useState<RiskLevel | '全部'>('全部');
  const [selectedSupId, setSelectedSupId] = useState<string | null>(suppliers[2]?.id ?? null);

  const visibleAlerts =
    levelFilter === '全部' ? alerts : alerts.filter((a) => a.level === levelFilter);

  const concentrationRows = useMemo(() => {
    return suppliers
      .filter((s) => s.singleSourceShare > 0)
      .sort((a, b) => b.singleSourceShare - a.singleSourceShare)
      .map((s) => {
        const altShare = Math.max(0, 100 - s.singleSourceShare);
        const hhi = computeHHI([s.singleSourceShare, altShare]);
        const gap = estimateDisruptionDays(s.safetyStockDays, s.leadTimeDays, 35);
        return { supplier: s, hhi, gap };
      });
  }, [suppliers]);

  return (
    <div className="space-y-6">
      {/* Top slice + Risk Matrix + Concentration Pareto */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                全天候风险暴露雷达矩阵
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                工商司法、环保处罚、区域断链与品质漂移综合定位
              </p>
            </div>
          </div>
          <RiskScatterMatrixSvg
            suppliers={suppliers}
            selectedId={selectedSupId}
            onSelectSupplier={(s) => setSelectedSupId(s.id)}
          />
        </div>

        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                单一来源集中度与断链敞口切片
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                红线阈值：{thresholds.maxSingleSourceShare}%；超出自动触发二供开发告警
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {concentrationRows.map(({ supplier, hhi, gap }) => {
              const overLimit = supplier.singleSourceShare > thresholds.maxSingleSourceShare;
              return (
                <div key={supplier.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {supplier.shortName} · {supplier.primaryCategory}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      份额 <strong className={overLimit ? 'text-rose-700' : 'text-slate-900'}>{supplier.singleSourceShare}%</strong> · HHI {hhi} · 净断供缺口 {gap.netGapDays}天
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${overLimit ? 'bg-rose-600' : 'bg-[#1E3A5F]'}`}
                      style={{ width: `${supplier.singleSourceShare}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-amber-600"
                      style={{ left: `${thresholds.maxSingleSourceShare}%` }}
                      title={`集中度红线 ${thresholds.maxSingleSourceShare}%`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alert feed and Circuit Breaker Console */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              红黄蓝风险预警与熔断控制台
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              支持一键执行状态机熔断冻结，或向寻源池派发二供认证 RFQ 任务
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['全部', '红警', '黄警', '蓝警'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1 text-xs rounded-md whitespace-nowrap ${
                  levelFilter === lvl
                    ? 'bg-[#1E3A5F] text-white font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleAlerts.map((alert) => {
            const sup = suppliers.find((s) => s.id === alert.supplierId);
            const lvlCls =
              alert.level === '红警'
                ? 'text-rose-700'
                : alert.level === '黄警'
                ? 'text-amber-700'
                : 'text-sky-700';

            return (
              <div
                key={alert.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-3xl">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${lvlCls}`}>{alert.level}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-slate-700">{alert.category}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{alert.supplierName}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-slate-400">{alert.detectedAt}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{alert.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{alert.detail}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {alert.circuitBroken || sup?.state === '冻结' ? (
                    <span className="px-3 py-1.5 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg whitespace-nowrap">
                      已熔断冻结
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCircuitBreak(alert.id, alert.supplierId)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg whitespace-nowrap"
                    >
                      触发熔断冻结
                    </button>
                  )}

                  {alert.secondSourceTaskCreated ? (
                    <span className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap">
                      已派发二供 RFQ
                    </span>
                  ) : (
                    sup && (
                      <button
                        type="button"
                        onClick={() => onDispatchSecondSource(alert.id, sup)}
                        className="px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                      >
                        派发二供开发任务
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
