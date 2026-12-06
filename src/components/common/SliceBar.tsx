import React from 'react';
import { IndustryCategory, LifecycleState, RiskLevel } from '../../types/srm';

interface SliceBarProps {
  industrySlice: IndustryCategory | '全部';
  onIndustryChange: (val: IndustryCategory | '全部') => void;
  stateSlice: LifecycleState | '全部';
  onStateChange: (val: LifecycleState | '全部') => void;
  riskSlice: RiskLevel | '全部';
  onRiskChange: (val: RiskLevel | '全部') => void;
  totalCount: number;
  filteredCount: number;
  onReset: () => void;
}

const INDUSTRIES: (IndustryCategory | '全部')[] = [
  '全部',
  '汽车零部件',
  '电子元器件',
  '跨境快消',
  '化工材料',
  '机械加工',
];

const STATES: (LifecycleState | '全部')[] = ['全部', '潜在', '认证', '合格', '冻结', '淘汰'];
const RISKS: (RiskLevel | '全部')[] = ['全部', '正常', '蓝警', '黄警', '红警'];

export const SliceBar: React.FC<SliceBarProps> = ({
  industrySlice,
  onIndustryChange,
  stateSlice,
  onStateChange,
  riskSlice,
  onRiskChange,
  totalCount,
  filteredCount,
  onReset,
}) => {
  const hasFilter = industrySlice !== '全部' || stateSlice !== '全部' || riskSlice !== '全部';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">治理维度切片</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            命中实体 {filteredCount} / {totalCount} 家
          </span>
        </div>
        {hasFilter && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap"
          >
            重置全部切片
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 mr-1 whitespace-nowrap">行业切片:</span>
          {INDUSTRIES.map((ind) => (
            <button
              key={ind}
              type="button"
              onClick={() => onIndustryChange(ind)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                industrySlice === ind
                  ? 'bg-[#1E3A5F] text-white font-medium'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {ind}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 mr-1 whitespace-nowrap">状态切片:</span>
          {STATES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onStateChange(st)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                stateSlice === st
                  ? 'bg-slate-900 text-white font-medium'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-500 mr-1 whitespace-nowrap">风控切片:</span>
          {RISKS.map((rk) => (
            <button
              key={rk}
              type="button"
              onClick={() => onRiskChange(rk)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                riskSlice === rk
                  ? 'bg-slate-900 text-white font-medium'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {rk}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
