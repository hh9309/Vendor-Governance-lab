import React, { useMemo, useState } from 'react';
import {
  CircuitBreakerThresholds,
  GradeTier,
  IndustryCategory,
  LifecycleState,
  ModuleKey,
  QCDDWeights,
  RiskLevel,
  Supplier,
} from '../types/srm';
import { computeGrade, computeQcddScore } from '../utils/qcddEngine';
import {
  GradeSliceDistribution,
  LifecycleStateFlowSvg,
  OtifTrendSparklineSvg,
  RiskScatterMatrixSvg,
} from './charts/SrmCharts';
import { QcddRechartsRadar } from './charts/QcddRechartsRadar';
import { SliceBar } from './common/SliceBar';
import { ArrowUpRight } from 'lucide-react';

interface OverviewCockpitProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
  onSelectSupplierForProfile: (id: string) => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

export const OverviewCockpit: React.FC<OverviewCockpitProps> = ({
  suppliers,
  weights,
  thresholds,
  onSelectSupplierForProfile,
  onNavigateModule,
}) => {
  const [industrySlice, setIndustrySlice] = useState<IndustryCategory | '全部'>('全部');
  const [stateSlice, setStateSlice] = useState<LifecycleState | '全部'>('全部');
  const [riskSlice, setRiskSlice] = useState<RiskLevel | '全部'>('全部');
  const [gradeSlice, setGradeSlice] = useState<GradeTier | '全部'>('全部');
  const [focusedSupplierId, setFocusedSupplierId] = useState<string | null>(
    suppliers[0]?.id ?? null
  );

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (industrySlice !== '全部' && s.industry !== industrySlice) return false;
      if (stateSlice !== '全部' && s.state !== stateSlice) return false;
      if (riskSlice !== '全部' && s.riskLevel !== riskSlice) return false;
      if (gradeSlice !== '全部') {
        const sc = computeQcddScore(s, weights);
        const g = computeGrade(sc, s, thresholds);
        if (g !== gradeSlice) return false;
      }
      return true;
    });
  }, [suppliers, industrySlice, stateSlice, riskSlice, gradeSlice, weights, thresholds]);

  const totalSpend = useMemo(
    () => filteredSuppliers.reduce((sum, s) => sum + s.annualSpendWan, 0),
    [filteredSuppliers]
  );

  const avgScore = useMemo(() => {
    if (filteredSuppliers.length === 0) return '0.0';
    const total = filteredSuppliers.reduce(
      (sum, s) => sum + computeQcddScore(s, weights),
      0
    );
    return (total / filteredSuppliers.length).toFixed(1);
  }, [filteredSuppliers, weights]);

  const highRiskCount = useMemo(
    () =>
      filteredSuppliers.filter(
        (s) => s.riskLevel === '红警' || s.riskLevel === '黄警'
      ).length,
    [filteredSuppliers]
  );

  const singleSourceAlertCount = useMemo(
    () =>
      filteredSuppliers.filter(
        (s) => s.singleSourceShare > thresholds.maxSingleSourceShare
      ).length,
    [filteredSuppliers, thresholds.maxSingleSourceShare]
  );

  const focusedSupplier =
    suppliers.find((s) => s.id === focusedSupplierId) ?? filteredSuppliers[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Top slice filter bar */}
      <SliceBar
        industrySlice={industrySlice}
        onIndustryChange={setIndustrySlice}
        stateSlice={stateSlice}
        onStateChange={setStateSlice}
        riskSlice={riskSlice}
        onRiskChange={setRiskSlice}
        totalCount={suppliers.length}
        filteredCount={filteredSuppliers.length}
        onReset={() => {
          setIndustrySlice('全部');
          setStateSlice('全部');
          setRiskSlice('全部');
          setGradeSlice('全部');
        }}
      />

      {/* 4 KPI summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">切片采购总规模</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">
              {totalSpend.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">万元/年</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            覆盖在册实体 {filteredSuppliers.length} 家
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">QCDD 加权均分</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-[#1E3A5F] tabular-nums">
              {avgScore}
            </span>
            <span className="text-xs text-slate-500">/ 100 分</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            当前权重 {weights.quality}/{weights.cost}/{weights.delivery}/{weights.service}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">红黄风险预警实体</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-semibold tabular-nums ${
                highRiskCount > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {highRiskCount}
            </span>
            <span className="text-xs text-slate-500">家需重点督办</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            含环保/资质逾期与 DPPM 波动
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">单源超标（&gt;{thresholds.maxSingleSourceShare}%）</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-semibold tabular-nums ${
                singleSourceAlertCount > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {singleSourceAlertCount}
            </span>
            <span className="text-xs text-slate-500">个核心品类</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            建议在风险雷达派发二供寻源
          </div>
        </div>
      </div>

      {/* Lifecycle state machine slice + Grade distribution slice */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                全生命周期状态机流转视图
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                点击任意状态节点可即时切片筛选下方供应商明细矩阵
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('algebra')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>配置代数与流转规则</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <LifecycleStateFlowSvg
            suppliers={suppliers}
            activeState={stateSlice}
            onSelectState={setStateSlice}
          />
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                QCDD 等级分布切片
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                A/B/C/D 分级与订单配额自动联动（点击可切片过滤）
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('qcdd')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>进入绩效分级器</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <GradeSliceDistribution
            suppliers={suppliers}
            weights={weights}
            thresholds={thresholds}
            activeGrade={gradeSlice}
            onSelectGrade={setGradeSlice}
          />
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>一票否决阈值：DPPM ≥ {thresholds.freezeDppmLimit}</span>
            <span className="tabular-nums">准入及格线：{thresholds.minPassScore} 分</span>
          </div>
        </div>
      </div>

      {/* Risk Scatter Matrix + Focus Inspection */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                供应风险概率 × 断链影响度矩阵
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                气泡半径代表年度采购额；点击气泡查看右侧实体治理快照
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('risk')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>熔断控制台</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <RiskScatterMatrixSvg
            suppliers={filteredSuppliers}
            selectedId={focusedSupplier?.id ?? null}
            onSelectSupplier={(s) => setFocusedSupplierId(s.id)}
          />
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          {focusedSupplier ? (
            <>
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      {focusedSupplier.code} · {focusedSupplier.industry} · {focusedSupplier.region}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">
                      {focusedSupplier.name}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                    状态：{focusedSupplier.state}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 py-3 border-y border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">QCDD 得分</div>
                    <div className="text-lg font-semibold text-[#1E3A5F] tabular-nums mt-0.5">
                      {computeQcddScore(focusedSupplier, weights)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">单源份额</div>
                    <div className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                      {focusedSupplier.singleSourceShare}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">安全库存</div>
                    <div className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                      {focusedSupplier.safetyStockDays} 天
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>主供物料：{focusedSupplier.primaryCategory}</span>
                    <span className="tabular-nums">来料 DPPM：{focusedSupplier.scores.dppm}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>最近审厂得分：{focusedSupplier.lastAuditScore} 分</span>
                    <span>风险评级：{focusedSupplier.riskLevel}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectSupplierForProfile(focusedSupplier.id)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap"
                >
                  打开 360° 一企一档
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('ai')}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  AI 断供问诊
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              当前切片下暂无匹配供应商，请调整筛选条件。
            </div>
          )}
        </div>
      </div>

      {/* Interactive Recharts QCDD Radar Chart */}
      <QcddRechartsRadar
        suppliers={filteredSuppliers.length > 0 ? filteredSuppliers : suppliers}
        primarySupplier={focusedSupplier}
        weights={weights}
        onSelectPrimaryId={(id) => setFocusedSupplierId(id)}
      />

      {/* High-density supplier governance grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">
            供应商治理切片台账
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            共显示 {filteredSuppliers.length} 条记录
          </span>
        </div>

        {filteredSuppliers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">当前多维切片组合无匹配供应商记录。</p>
            <button
              type="button"
              onClick={() => {
                setIndustrySlice('全部');
                setStateSlice('全部');
                setRiskSlice('全部');
                setGradeSlice('全部');
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] rounded-lg"
            >
              清空切片筛选
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">供应商名称与编码</th>
                  <th className="py-3 px-3 whitespace-nowrap">行业 / 区域</th>
                  <th className="py-3 px-3 whitespace-nowrap">状态</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">QCDD 分</th>
                  <th className="py-3 px-3 whitespace-nowrap text-center">等级</th>
                  <th className="py-3 px-3 whitespace-nowrap">近6月 OTIF 趋势</th>
                  <th className="py-3 px-3 whitespace-nowrap text-right">单源占比</th>
                  <th className="py-3 px-3 whitespace-nowrap">风控态势</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSuppliers.map((sup) => {
                  const score = computeQcddScore(sup, weights);
                  const grade = computeGrade(score, sup, thresholds);
                  const riskTextClass =
                    sup.riskLevel === '红警'
                      ? 'text-rose-700 font-medium'
                      : sup.riskLevel === '黄警'
                      ? 'text-amber-700 font-medium'
                      : sup.riskLevel === '蓝警'
                      ? 'text-sky-700 font-medium'
                      : 'text-emerald-700';

                  return (
                    <tr
                      key={sup.id}
                      onClick={() => setFocusedSupplierId(sup.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{sup.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {sup.code} · {sup.primaryCategory}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {sup.industry} · {sup.region}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                        {sup.state}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-[#1E3A5F]">
                        {score}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold tabular-nums text-slate-900">
                        {grade}
                      </td>
                      <td className="py-3 px-3">
                        <OtifTrendSparklineSvg
                          values={sup.monthlyOtifHistory}
                          color={sup.riskLevel === '红警' ? '#DC2626' : '#1E3A5F'}
                        />
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-xs">
                        <span
                          className={
                            sup.singleSourceShare > thresholds.maxSingleSourceShare
                              ? 'text-rose-700 font-semibold'
                              : 'text-slate-700'
                          }
                        >
                          {sup.singleSourceShare}%
                        </span>
                      </td>
                      <td className={`py-3 px-3 text-xs whitespace-nowrap ${riskTextClass}`}>
                        {sup.riskLevel}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSupplierForProfile(sup.id);
                          }}
                          className="text-xs font-medium text-[#1E3A5F] hover:underline"
                        >
                          进入档案
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
