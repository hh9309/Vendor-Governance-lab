import React from 'react';
import {
  CircuitBreakerThresholds,
  GradeTier,
  LifecycleState,
  QCDDWeights,
  Supplier,
} from '../../types/srm';
import { computeGrade, computeQcddScore } from '../../utils/qcddEngine';

interface LifecycleFlowProps {
  suppliers: Supplier[];
  activeState: LifecycleState | '全部';
  onSelectState: (state: LifecycleState | '全部') => void;
}

export const LifecycleStateFlowSvg: React.FC<LifecycleFlowProps> = ({
  suppliers,
  activeState,
  onSelectState,
}) => {
  const counts: Record<LifecycleState, number> = {
    潜在: suppliers.filter((s) => s.state === '潜在').length,
    认证: suppliers.filter((s) => s.state === '认证').length,
    合格: suppliers.filter((s) => s.state === '合格').length,
    冻结: suppliers.filter((s) => s.state === '冻结').length,
    淘汰: suppliers.filter((s) => s.state === '淘汰').length,
  };

  const nodes: {
    state: LifecycleState;
    x: number;
    y: number;
    desc: string;
    accent: string;
  }[] = [
    { state: '潜在', x: 60, y: 74, desc: '寻源初筛池', accent: '#64748B' },
    { state: '认证', x: 235, y: 74, desc: 'OCR与审厂准入', accent: '#0284C7' },
    { state: '合格', x: 420, y: 74, desc: '日常PO协同与QCDD', accent: '#16A34A' },
    { state: '冻结', x: 605, y: 36, desc: '到期/DPPM熔断锁单', accent: '#D97706' },
    { state: '淘汰', x: 605, y: 114, desc: '清账退出归档', accent: '#DC2626' },
  ];

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox="0 0 760 156" className="w-full min-w-[600px] h-auto select-none">
        <defs>
          <marker id="arrow-muted" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#94A3B8" />
          </marker>
          <marker id="arrow-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#D97706" />
          </marker>
          <marker id="arrow-red" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#DC2626" />
          </marker>
        </defs>

        {/* Main progression links */}
        <line x1="176" y1="74" x2="229" y2="74" stroke="#94A3B8" strokeWidth="1.5" markerEnd="url(#arrow-muted)" />
        <line x1="351" y1="74" x2="414" y2="74" stroke="#94A3B8" strokeWidth="1.5" markerEnd="url(#arrow-muted)" />

        {/* Qualified -> Frozen / Eliminated */}
        <path
          d="M 536 66 C 568 66, 572 36, 599 36"
          fill="none"
          stroke="#D97706"
          strokeWidth="1.5"
          markerEnd="url(#arrow-amber)"
        />
        <path
          d="M 536 82 C 568 82, 572 114, 599 114"
          fill="none"
          stroke="#DC2626"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          markerEnd="url(#arrow-red)"
        />
        {/* Frozen -> Certified recovery loop */}
        <path
          d="M 605 20 C 510 -4, 340 4, 293 48"
          fill="none"
          stroke="#64748B"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          markerEnd="url(#arrow-muted)"
        />
        <text x="445" y="14" fontSize="10" fill="#64748B" textAnchor="middle">
          CAPA 闭环复审恢复
        </text>

        {/* Transition micro-labels */}
        <text x="202" y="64" fontSize="10" fill="#64748B" textAnchor="middle">
          RFQ初筛
        </text>
        <text x="383" y="64" fontSize="10" fill="#64748B" textAnchor="middle">
          审厂≥80
        </text>

        {nodes.map((node) => {
          const isSelected = activeState === node.state;
          return (
            <g
              key={node.state}
              transform={`translate(${node.x - 42}, ${node.y - 26})`}
              onClick={() => onSelectState(isSelected ? '全部' : node.state)}
              className="cursor-pointer"
            >
              <rect
                x="0"
                y="0"
                width="158"
                height="52"
                rx="8"
                fill={isSelected ? '#1E3A5F' : '#FFFFFF'}
                stroke={isSelected ? '#1E3A5F' : '#E2E8F0'}
                strokeWidth={isSelected ? 1.5 : 1}
              />
              <rect
                x="10"
                y="12"
                width="3"
                height="28"
                rx="1.5"
                fill={isSelected ? '#93C5FD' : node.accent}
              />
              <text
                x="22"
                y="23"
                fontSize="13"
                fontWeight="600"
                fill={isSelected ? '#FFFFFF' : '#0F172A'}
              >
                {node.state}
              </text>
              <text
                x="22"
                y="39"
                fontSize="10.5"
                fill={isSelected ? '#CBD5E1' : '#64748B'}
              >
                {node.desc}
              </text>
              <text
                x="144"
                y="29"
                fontSize="16"
                fontWeight="600"
                textAnchor="end"
                fill={isSelected ? '#FFFFFF' : '#0F172A'}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {counts[node.state]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface QcddRadarProps {
  supplier: Supplier;
  benchmark?: { quality: number; cost: number; delivery: number; service: number };
}

export const QcddRadarSvg: React.FC<QcddRadarProps> = ({
  supplier,
  benchmark = { quality: 85, cost: 85, delivery: 85, service: 85 },
}) => {
  const cx = 130;
  const cy = 115;
  const maxR = 76;

  const axes = [
    { label: '品质 Q', value: supplier.scores.quality, bench: benchmark.quality, angle: -Math.PI / 2 },
    { label: '交期 D', value: supplier.scores.delivery, bench: benchmark.delivery, angle: 0 },
    { label: '成本 C', value: supplier.scores.cost, bench: benchmark.cost, angle: Math.PI / 2 },
    { label: '服务 S', value: supplier.scores.service, bench: benchmark.service, angle: Math.PI },
  ];

  const pointAt = (val: number, angle: number) => {
    const r = (Math.max(0, Math.min(100, val)) / 100) * maxR;
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  };

  const supplierPoly = axes.map((a) => pointAt(a.value, a.angle)).join(' ');
  const benchPoly = axes.map((a) => pointAt(a.bench, a.angle)).join(' ');

  return (
    <svg viewBox="0 0 260 230" className="w-full max-w-[260px] mx-auto h-auto">
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={axes.map((a) => pointAt(ring, a.angle)).join(' ')}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1"
        />
      ))}
      {axes.map((a) => {
        const end = pointAt(100, a.angle).split(',');
        return (
          <line
            key={a.label}
            x1={cx}
            y1={cy}
            x2={end[0]}
            y2={end[1]}
            stroke="#E2E8F0"
            strokeWidth="1"
          />
        );
      })}

      {/* Benchmark 85 ring */}
      <polygon
        points={benchPoly}
        fill="none"
        stroke="#94A3B8"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {/* Supplier score polygon */}
      <polygon
        points={supplierPoly}
        fill="rgba(30, 58, 95, 0.14)"
        stroke="#1E3A5F"
        strokeWidth="2"
      />

      {axes.map((a) => {
        const [px, py] = pointAt(a.value, a.angle).split(',').map(Number);
        const labelR = maxR + 22;
        const lx = cx + labelR * Math.cos(a.angle);
        const ly = cy + labelR * Math.sin(a.angle);
        return (
          <g key={a.label}>
            <circle cx={px} cy={py} r="3.5" fill="#1E3A5F" />
            <text
              x={lx}
              y={ly - 2}
              fontSize="11"
              fontWeight="600"
              fill="#334155"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {a.label}
            </text>
            <text
              x={lx}
              y={ly + 11}
              fontSize="11"
              fill="#1E3A5F"
              fontWeight="600"
              textAnchor="middle"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {a.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface RiskScatterProps {
  suppliers: Supplier[];
  selectedId: string | null;
  onSelectSupplier: (supplier: Supplier) => void;
}

export const RiskScatterMatrixSvg: React.FC<RiskScatterProps> = ({
  suppliers,
  selectedId,
  onSelectSupplier,
}) => {
  const width = 520;
  const height = 240;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toX = (prob: number) => padL + (prob / 100) * plotW;
  const toY = (imp: number) => padT + plotH - (imp / 100) * plotH;

  const riskColor = (level: Supplier['riskLevel']) => {
    if (level === '红警') return '#DC2626';
    if (level === '黄警') return '#D97706';
    if (level === '蓝警') return '#0284C7';
    return '#16A34A';
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
      {/* High-risk quadrant shading */}
      <rect
        x={toX(55)}
        y={padT}
        width={plotW * 0.45}
        height={plotH * 0.45}
        fill="rgba(220, 38, 38, 0.04)"
      />
      <line x1={toX(55)} y1={padT} x2={toX(55)} y2={padT + plotH} stroke="#CBD5E1" strokeDasharray="3 3" />
      <line x1={padL} y1={toY(55)} x2={padL + plotW} y2={toY(55)} stroke="#CBD5E1" strokeDasharray="3 3" />

      {/* Axes */}
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#CBD5E1" />
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#CBD5E1" />

      <text x={toX(78)} y={padT + 14} fontSize="10" fill="#B91C1C" textAnchor="middle">
        熔断高危区
      </text>
      <text x={toX(26)} y={toY(24)} fontSize="10" fill="#64748B" textAnchor="middle">
        稳态低风险区
      </text>

      <text x={padL + plotW / 2} y={height - 6} fontSize="10.5" fill="#64748B" textAnchor="middle">
        风险触发概率（资质 / 环保 / 品质波动）→
      </text>
      <text
        x="14"
        y={padT + plotH / 2}
        fontSize="10.5"
        fill="#64748B"
        textAnchor="middle"
        transform={`rotate(-90 14 ${padT + plotH / 2})`}
      >
        断链业务影响度 →
      </text>

      {suppliers.map((sup) => {
        const cx = toX(sup.riskProbabilityScore);
        const cy = toY(sup.riskImpactScore);
        const r = Math.max(6, Math.min(16, 6 + sup.annualSpendWan / 500));
        const isSel = selectedId === sup.id;
        return (
          <g
            key={sup.id}
            onClick={() => onSelectSupplier(sup)}
            className="cursor-pointer"
          >
            <circle
              cx={cx}
              cy={cy}
              r={isSel ? r + 3 : r}
              fill={riskColor(sup.riskLevel)}
              fillOpacity={0.22}
              stroke={riskColor(sup.riskLevel)}
              strokeWidth={isSel ? 2.2 : 1.5}
            />
            <text
              x={cx}
              y={cy - r - 4}
              fontSize="10"
              fontWeight={isSel ? '600' : '500'}
              fill="#1E293B"
              textAnchor="middle"
            >
              {sup.shortName}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface SparklineProps {
  values: number[];
  color?: string;
}

export const OtifTrendSparklineSvg: React.FC<SparklineProps> = ({
  values,
  color = '#1E3A5F',
}) => {
  const w = 132;
  const h = 34;
  const min = Math.min(...values, 70);
  const max = Math.max(...values, 100);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * (w - 8) + 4;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-[132px] h-[34px]">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(' ')}
      />
      {pts.length > 0 && (
        <circle
          cx={pts[pts.length - 1].split(',')[0]}
          cy={pts[pts.length - 1].split(',')[1]}
          r="2.5"
          fill={color}
        />
      )}
    </svg>
  );
};

interface GradeSliceProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
  activeGrade: GradeTier | '全部';
  onSelectGrade: (grade: GradeTier | '全部') => void;
}

export const GradeSliceDistribution: React.FC<GradeSliceProps> = ({
  suppliers,
  weights,
  thresholds,
  activeGrade,
  onSelectGrade,
}) => {
  const tiers: { grade: GradeTier; label: string; barColor: string }[] = [
    { grade: 'A', label: 'A级 · 战略优先', barColor: 'bg-emerald-600' },
    { grade: 'B', label: 'B级 · 稳态合作', barColor: 'bg-sky-700' },
    { grade: 'C', label: 'C级 · 限采8D', barColor: 'bg-amber-600' },
    { grade: 'D', label: 'D级 · 冻结退出', barColor: 'bg-rose-600' },
  ];

  const counts: Record<GradeTier, number> = { A: 0, B: 0, C: 0, D: 0 };
  suppliers.forEach((s) => {
    const sc = computeQcddScore(s, weights);
    const g = computeGrade(sc, s, thresholds);
    counts[g] += 1;
  });

  const total = suppliers.length || 1;

  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
        {tiers.map((t) => {
          const pct = (counts[t.grade] / total) * 100;
          if (pct === 0) return null;
          return (
            <button
              key={t.grade}
              type="button"
              onClick={() => onSelectGrade(activeGrade === t.grade ? '全部' : t.grade)}
              style={{ width: `${pct}%` }}
              title={`${t.label}: ${counts[t.grade]} 家`}
              className={`${t.barColor} transition-opacity hover:opacity-85 cursor-pointer`}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {tiers.map((t) => {
          const selected = activeGrade === t.grade;
          return (
            <button
              key={t.grade}
              type="button"
              onClick={() => onSelectGrade(selected ? '全部' : t.grade)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors ${
                selected
                  ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 text-[#0F172A]'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span className="text-xs font-medium whitespace-nowrap">{t.label}</span>
              <span className="text-sm font-semibold tabular-nums text-[#0F172A]">
                {counts[t.grade]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
