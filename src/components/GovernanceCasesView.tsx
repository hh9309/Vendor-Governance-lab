import React, { useState } from 'react';
import { GOVERNANCE_CASES } from '../data/srmData';
import { IndustryCategory, ModuleKey, QCDDWeights } from '../types/srm';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

interface GovernanceCasesViewProps {
  onApplyCaseWeights: (weights: QCDDWeights, caseTitle: string) => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

export const GovernanceCasesView: React.FC<GovernanceCasesViewProps> = ({
  onApplyCaseWeights,
  onNavigateModule,
}) => {
  const [industryFilter, setIndustryFilter] = useState<IndustryCategory | '全部'>('全部');
  const [activeCaseId, setActiveCaseId] = useState<string>(GOVERNANCE_CASES[0].id);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const visibleCases =
    industryFilter === '全部'
      ? GOVERNANCE_CASES
      : GOVERNANCE_CASES.filter((c) => c.industry === industryFilter);

  const activeCase =
    visibleCases.find((c) => c.id === activeCaseId) ?? visibleCases[0] ?? GOVERNANCE_CASES[0];

  const targetModuleForCase = (caseId: string): ModuleKey => {
    switch (caseId) {
      case 'case-1':
        return 'sourcing';
      case 'case-2':
        return 'qcdd';
      case 'case-3':
        return 'sourcing';
      case 'case-4':
        return 'risk';
      case 'case-5':
        return 'audit';
      case 'case-6':
        return 'profile';
      default:
        return 'overview';
    }
  };

  return (
    <div className="space-y-6">
      {/* Slice selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-700 mr-1">实战案例行业切片：</span>
          {(['全部', '汽车零部件', '电子元器件', '跨境快消', '化工材料', '机械加工'] as const).map(
            (ind) => (
              <button
                key={ind}
                type="button"
                onClick={() => setIndustryFilter(ind)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap ${
                  industryFilter === ind
                    ? 'bg-[#1E3A5F] text-white font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ind}
              </button>
            )
          )}
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          共 {visibleCases.length} 个闭环治理解法
        </span>
      </div>

      {/* Master-Detail split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left list */}
        <div className="lg:col-span-5 space-y-2.5">
          {visibleCases.map((c, idx) => {
            const selected = c.id === activeCase.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveCaseId(c.id);
                  setAppliedBanner(null);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  selected
                    ? 'bg-white border-[#1E3A5F] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs text-slate-500">
                  0{idx + 1}. {c.industry} · {c.scenarioTag}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {c.title}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {c.painPoint}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right deep-dive panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <div className="text-xs text-slate-500">
              {activeCase.industry} · {activeCase.scenarioTag}
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mt-1">
              {activeCase.title}
            </h2>
          </div>

          <div className="space-y-4 text-sm">
            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-1">
                业务痛点与治理盲区
              </div>
              <p className="text-slate-700 leading-relaxed">{activeCase.painPoint}</p>
            </div>

            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-1">
                状态机与风控刚性约束
              </div>
              <p className="text-slate-700 leading-relaxed">{activeCase.stateRule}</p>
            </div>

            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-1">
                QCDD 绩效重心配置
              </div>
              <p className="text-slate-700 leading-relaxed">{activeCase.qcddFocus}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-mono text-[#1E3A5F]">
                <span>品质 {activeCase.recommendedWeights.quality}%</span>
                <span>·</span>
                <span>成本 {activeCase.recommendedWeights.cost}%</span>
                <span>·</span>
                <span>交期 {activeCase.recommendedWeights.delivery}%</span>
                <span>·</span>
                <span>服务 {activeCase.recommendedWeights.service}%</span>
              </div>
            </div>
          </div>

          {/* Before / After visual metrics slice */}
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-3">
              治理前后量化成效对比切片
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {activeCase.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80"
                >
                  <div className="text-xs text-slate-500">{m.label}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-400 line-through tabular-nums">
                      {m.before}
                    </span>
                    <span className="font-semibold text-emerald-700 text-sm tabular-nums">
                      {m.after}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {appliedBanner && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{appliedBanner}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onApplyCaseWeights(activeCase.recommendedWeights, activeCase.title);
                setAppliedBanner(
                  `已将「${activeCase.title}」推荐权重 (${activeCase.recommendedWeights.quality}/${activeCase.recommendedWeights.cost}/${activeCase.recommendedWeights.delivery}/${activeCase.recommendedWeights.service}) 下发至全平台评价引擎。`
                );
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap"
            >
              一键载入该案例 QCDD 权重模型
            </button>

            <button
              type="button"
              onClick={() => onNavigateModule(targetModuleForCase(activeCase.id))}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>前往对应业务模块实操</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
