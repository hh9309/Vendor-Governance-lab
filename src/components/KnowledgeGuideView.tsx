import React, { useState } from 'react';
import { ModuleKey } from '../types/srm';
import { ArrowRight, BookOpen } from 'lucide-react';

interface KnowledgeGuideViewProps {
  onNavigateModule: (mod: ModuleKey) => void;
}

type StageKey = '全部' | '寻源过滤' | '审厂准入' | '绩效代数' | '风控熔断';

interface TheorySlice {
  id: string;
  stage: Exclude<StageKey, '全部'>;
  index: string;
  title: string;
  theoryOrigin: string;
  coreFormulaOrRule: string;
  projectApplication: string;
  targetModule: ModuleKey;
  targetLabel: string;
}

const THEORY_SLICES: TheorySlice[] = [
  {
    id: 'th-1',
    stage: '寻源过滤',
    index: '01',
    title: '卡拉杰克矩阵（Kraljic Matrix）与差异化审批流',
    theoryOrigin: '供应风险 × 采购影响二维分类模型',
    coreFormulaOrRule: '关键/瓶颈物料 → 关键件双审流（SQE+采购）；常规物料 → 标准快速流',
    projectApplication:
      '区分标准件与车规/危化等高风险物料，避免“一刀切”审批导致寻源低效或关键件漏检；同时识别单源占比 >70% 品类触发二供认证。',
    targetModule: 'sourcing',
    targetLabel: '前往 03 · 寻源与自助准入',
  },
  {
    id: 'th-2',
    stage: '寻源过滤',
    index: '02',
    title: '总拥有成本（TCO）横向比价与资质 OCR 校验',
    theoryOrigin: '全周期采购总成本模型（Total Cost of Ownership）',
    coreFormulaOrRule: 'TCO = 含税单价 × 批量 + 模具摊销 + 资金账期成本 + 质量隐性损失',
    projectApplication:
      '在 RFQ 比价矩阵中同步穿透单价、MOQ、交期、模具费与账期，并结合 OCR 自动提取证照有效期，从源头拦截“低价但资质临期”的伪最优供应商。',
    targetModule: 'sourcing',
    targetLabel: '前往 03 · RFQ 横向比价',
  },
  {
    id: 'th-3',
    stage: '审厂准入',
    index: '03',
    title: '10C 准入评估与三维数字化现场审厂（CAPA 闭环）',
    theoryOrigin: 'Ray Carter 10C 供应商评估准则 + PDCA 持续改善环',
    coreFormulaOrRule: '质量体系（40分）+ 产能设备（35分）+ EHS环保（25分）≥ 80 分准予转正',
    projectApplication:
      '将制程 SPC 能力（CPK ≥ 1.33）、峰值冗余产能（≥20%）及危废合规量化打分，凡低于 85% 的条款自动拆解生成 CAPA 整改追踪单直至核准闭环。',
    targetModule: 'audit',
    targetLabel: '前往 04 · 现场审厂引擎',
  },
  {
    id: 'th-4',
    stage: '绩效代数',
    index: '04',
    title: '多属性效用评价（MAUT）与 QCDD 加权分级代数',
    theoryOrigin: '多准则决策分析（MCDA）加权评分法',
    coreFormulaOrRule: 'Score = 0.35·Q + 0.25·C + 0.25·D + 0.15·S（DPPM ≥ 1200 一票否决）',
    projectApplication:
      '量化品质（DPPM）、成本（降本率）、交期（OTIF）与服务（8D时效），自动映射 A/B/C/D 四级并联动订单配额增减（+15% / -20% / 停单）及 8D 整改。',
    targetModule: 'qcdd',
    targetLabel: '前往 06 · QCDD 绩效分级',
  },
  {
    id: 'th-5',
    stage: '风控熔断',
    index: '05',
    title: '有限状态机（FSM）守卫与资质到期穿透锁定',
    theoryOrigin: '状态驱动架构（State-Driven Governance）',
    coreFormulaOrRule: '潜在 → 认证 → 合格 → 冻结 / 淘汰（禁止跨级激活，T+0 过期自动冻结）',
    projectApplication:
      '解决传统 SRM“评价归评价、下单归下单”的脱节痛点：状态机守卫强制校验准入门槛，一旦资质逾期或环保红警即刻冻结并阻断新 PO 下发。',
    targetModule: 'algebra',
    targetLabel: '前往 01 · 代数与状态机',
  },
  {
    id: 'th-6',
    stage: '风控熔断',
    index: '06',
    title: '赫芬达尔指数（HHI）与断供缓冲天数仿真',
    theoryOrigin: '产业集中度 HHI 测度 + 供应链韧性 TTR/TTS 模型',
    coreFormulaOrRule: 'HHI = Σ(Share_i²)；净断供缺口 = 有效恢复天数 - 安全库存天数',
    projectApplication:
      '以 HHI 与 70% 单源上限扫描脆弱品类，并通过 Python 仿真脚本批量测算断链停线天数，主动驱动“70/30 双源切分”与安全库存调优。',
    targetModule: 'python',
    targetLabel: '前往 08 · Python 仿真引擎',
  },
];

const STAGES: { key: StageKey; title: string; subtitle: string; x: number }[] = [
  { key: '寻源过滤', title: '1. 寻源过滤', subtitle: 'Kraljic · TCO · OCR', x: 30 },
  { key: '审厂准入', title: '2. 审厂准入', subtitle: '10C · 三维Audit · CAPA', x: 215 },
  { key: '绩效代数', title: '3. 绩效代数', subtitle: 'QCDD加权 · 配额 · 8D', x: 400 },
  { key: '风控熔断', title: '4. 风控熔断', subtitle: 'FSM状态机 · HHI · 仿真', x: 585 },
];

export const KnowledgeGuideView: React.FC<KnowledgeGuideViewProps> = ({
  onNavigateModule,
}) => {
  const [stageFilter, setStageFilter] = useState<StageKey>('全部');

  const visibleSlices =
    stageFilter === '全部'
      ? THEORY_SLICES
      : THEORY_SLICES.filter((s) => s.stage === stageFilter);

  return (
    <div className="space-y-6">
      {/* Methodology Spine Visual Diagram */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1E3A5F]" />
              <h2 className="text-base font-semibold text-slate-900">
                供应商选择与全生命周期治理 · 理论脉络切片
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              点击脉络图中的任意阶段节点，可即时切片聚焦对应的核心理论、量化公式与系统落点
            </p>
          </div>
          {stageFilter !== '全部' && (
            <button
              type="button"
              onClick={() => setStageFilter('全部')}
              className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap"
            >
              显示全部 6 项核心理论
            </button>
          )}
        </div>

        {/* SVG Methodology Flow */}
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 770 96" className="w-full min-w-[620px] h-auto select-none">
            <defs>
              <marker id="kg-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#94A3B8" />
              </marker>
            </defs>

            <line x1="185" y1="48" x2="210" y2="48" stroke="#94A3B8" strokeWidth="1.5" markerEnd="url(#kg-arrow)" />
            <line x1="370" y1="48" x2="395" y2="48" stroke="#94A3B8" strokeWidth="1.5" markerEnd="url(#kg-arrow)" />
            <line x1="555" y1="48" x2="580" y2="48" stroke="#94A3B8" strokeWidth="1.5" markerEnd="url(#kg-arrow)" />

            {STAGES.map((st) => {
              const selected = stageFilter === st.key;
              return (
                <g
                  key={st.key}
                  transform={`translate(${st.x}, 18)`}
                  onClick={() => setStageFilter(selected ? '全部' : st.key)}
                  className="cursor-pointer"
                >
                  <rect
                    x="0"
                    y="0"
                    width="155"
                    height="60"
                    rx="8"
                    fill={selected ? '#1E3A5F' : '#F8FAFC'}
                    stroke={selected ? '#1E3A5F' : '#CBD5E1'}
                    strokeWidth={selected ? 1.5 : 1}
                  />
                  <text
                    x="14"
                    y="25"
                    fontSize="12.5"
                    fontWeight="600"
                    fill={selected ? '#FFFFFF' : '#0F172A'}
                  >
                    {st.title}
                  </text>
                  <text
                    x="14"
                    y="45"
                    fontSize="10.5"
                    fill={selected ? '#CBD5E1' : '#64748B'}
                  >
                    {st.subtitle}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Theory Slices Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleSlices.map((slice) => (
          <div
            key={slice.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {slice.index}. {slice.stage} · {slice.theoryOrigin}
                </span>
              </div>

              <h3 className="text-base font-semibold text-slate-900">{slice.title}</h3>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 font-mono text-xs text-[#1E3A5F]">
                {slice.coreFormulaOrRule}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {slice.projectApplication}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => onNavigateModule(slice.targetModule)}
                className="text-xs font-medium text-[#1E3A5F] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>{slice.targetLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Concise Knowledge-to-Implementation Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            知识点 — 工程落点速查脉络表
          </h3>
          <span className="text-xs text-slate-500">理论与系统模块一一映射</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-4 whitespace-nowrap">治理阶段</th>
                <th className="py-2.5 px-3 whitespace-nowrap">核心管理理论</th>
                <th className="py-2.5 px-3 whitespace-nowrap">量化判据 / 阈值</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">系统对应模块</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {THEORY_SLICES.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                    {s.stage}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{s.theoryOrigin}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">{s.coreFormulaOrRule}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onNavigateModule(s.targetModule)}
                      className="font-medium text-[#1E3A5F] hover:underline"
                    >
                      {s.targetLabel}
                    </button>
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
