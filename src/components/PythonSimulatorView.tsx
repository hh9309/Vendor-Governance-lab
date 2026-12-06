import React, { useEffect, useMemo, useState } from 'react';
import { PYTHON_SCRIPTS } from '../data/srmData';
import { CircuitBreakerThresholds, QCDDWeights, Supplier } from '../types/srm';
import { downloadTextFile } from '../utils/qcddEngine';
import { Copy, Download, Play, RotateCcw } from 'lucide-react';

interface PythonSimulatorViewProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
  thresholds: CircuitBreakerThresholds;
}

type OutputTab = 'chart' | 'table' | 'console';

interface ExecutionState {
  running: boolean;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number | null;
  error: string | null;
}

function tryParseJsonArray(stdout: string): Record<string, unknown>[] {
  const trimmed = stdout.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    const start = trimmed.indexOf('[');
    const end = trimmed.lastIndexOf(']');
    if (start !== -1 && end > start) {
      try {
        const sliced = JSON.parse(trimmed.slice(start, end + 1));
        return Array.isArray(sliced) ? sliced : [];
      } catch {
        return [];
      }
    }
    return [];
  }
}

export const PythonSimulatorView: React.FC<PythonSimulatorViewProps> = ({
  weights,
  thresholds,
}) => {
  const [activeScriptId, setActiveScriptId] = useState<string>(PYTHON_SCRIPTS[0].id);
  const activeScript =
    PYTHON_SCRIPTS.find((s) => s.id === activeScriptId) ?? PYTHON_SCRIPTS[0];

  const [codeByScript, setCodeByScript] = useState<Record<string, string>>(() =>
    Object.fromEntries(PYTHON_SCRIPTS.map((s) => [s.id, s.code]))
  );
  const [copied, setCopied] = useState(false);
  const [outputTab, setOutputTab] = useState<OutputTab>('chart');
  const [execState, setExecState] = useState<ExecutionState>({
    running: false,
    stdout: '',
    stderr: '',
    exitCode: null,
    durationMs: null,
    error: null,
  });

  const currentCode = codeByScript[activeScript.id] ?? activeScript.code;

  const runPythonCode = async (sourceCode: string) => {
    setExecState((prev) => ({ ...prev, running: true, error: null }));
    try {
      const resp = await fetch('/api/run-python', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sourceCode }),
      });
      const contentType = resp.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setExecState({
          running: false,
          stdout: '',
          stderr: '',
          exitCode: 1,
          durationMs: null,
          error:
            '未检测到 Python 执行服务。GitHub Pages 为纯静态部署，请在本地运行 npm run dev 后使用 Python 仿真。',
        });
        return;
      }
      const data = await resp.json();
      if (!resp.ok) {
        setExecState({
          running: false,
          stdout: data.stdout ?? '',
          stderr: data.stderr ?? '',
          exitCode: data.exitCode ?? resp.status,
          durationMs: data.durationMs ?? null,
          error: data.error ?? '代码执行失败',
        });
      } else {
        setExecState({
          running: false,
          stdout: data.stdout ?? '',
          stderr: data.stderr ?? '',
          exitCode: data.exitCode ?? 0,
          durationMs: data.durationMs ?? null,
          error: null,
        });
      }
    } catch (err: unknown) {
      setExecState({
        running: false,
        stdout: '',
        stderr: '',
        exitCode: 1,
        durationMs: null,
        error: err instanceof Error ? err.message : '无法连接 Python 执行服务',
      });
    }
  };

  useEffect(() => {
    runPythonCode(codeByScript[activeScript.id] ?? activeScript.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScript.id]);

  const parsedRows = useMemo(
    () => tryParseJsonArray(execState.stdout),
    [execState.stdout]
  );

  const tableColumns = useMemo(() => {
    if (parsedRows.length === 0) return [];
    return Object.keys(parsedRows[0]);
  }, [parsedRows]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSyncPlatformParams = () => {
    const q = (weights.quality / 100).toFixed(2);
    const c = (weights.cost / 100).toFixed(2);
    const d = (weights.delivery / 100).toFixed(2);
    const s = (weights.service / 100).toFixed(2);

    let updated = currentCode;
    if (activeScript.id === 'py-qcdd') {
      updated = updated
        .replace(
          /WEIGHTS\s*=\s*\{[^}]*\}/,
          `WEIGHTS = {"Q": ${q}, "C": ${c}, "D": ${d}, "S": ${s}}`
        )
        .replace(/MIN_PASS\s*=\s*[\d.]+/, `MIN_PASS = ${thresholds.minPassScore}.0`)
        .replace(/FREEZE_DPPM\s*=\s*\d+/, `FREEZE_DPPM = ${thresholds.freezeDppmLimit}`);
    } else if (activeScript.id === 'py-hhi') {
      updated = updated.replace(
        /THRESHOLD_PCT\s*=\s*[\d.]+/,
        `THRESHOLD_PCT = ${thresholds.maxSingleSourceShare}.0`
      );
    }
    setCodeByScript((prev) => ({ ...prev, [activeScript.id]: updated }));
    runPythonCode(updated);
  };

  const renderOutputChart = () => {
    if (parsedRows.length === 0) {
      return (
        <div className="py-12 text-center text-xs text-slate-500">
          暂无可绘图的结构化 JSON 输出，请检查代码是否打印 JSON 数组或切换至“终端输出”查看详情。
        </div>
      );
    }

    const first = parsedRows[0];

    // 1. QCDD grouped bar chart (English Title / Legend / Axes)
    if ('score' in first && 'otif' in first) {
      const w = 640;
      const h = 270;
      const padL = 52;
      const padR = 20;
      const padT = 36;
      const padB = 56;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const bandW = plotW / parsedRows.length;
      const barW = Math.min(20, bandW * 0.3);
      const yScale = (val: number) => padT + plotH - (Math.min(105, Math.max(0, val)) / 105) * plotH;
      const thresholdY = yScale(thresholds.minPassScore);

      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
          <text x={w / 2} y={16} fontSize="12" fontWeight="600" fill="#0F172A" textAnchor="middle">
            Supplier QCDD Score vs OTIF Performance
          </text>

          {/* Legend */}
          <g transform={`translate(${padL}, 24)`}>
            <rect x="0" y="0" width="10" height="8" fill="#1E3A5F" rx="1" />
            <text x="14" y="7" fontSize="10" fill="#334155">QCDD Score</text>
            <rect x="92" y="0" width="10" height="8" fill="#0284C7" rx="1" />
            <text x="106" y="7" fontSize="10" fill="#334155">OTIF Rate (%)</text>
            <line x1="196" y1="4" x2="212" y2="4" stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 2" />
            <text x="216" y="7" fontSize="10" fill="#B45309">
              Pass Threshold ({thresholds.minPassScore})
            </text>
          </g>

          {/* Gridlines & Y ticks */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={padL - 8} y={y + 3} fontSize="10" fill="#64748B" textAnchor="end" className="tabular-nums">
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Threshold line */}
          <line
            x1={padL}
            y1={thresholdY}
            x2={w - padR}
            y2={thresholdY}
            stroke="#D97706"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />

          {/* Bars */}
          {parsedRows.map((row, idx) => {
            const cx = padL + idx * bandW + bandW / 2;
            const sc = Number(row.score ?? 0);
            const otif = Number(row.otif ?? 0);
            const scY = yScale(sc);
            const otifY = yScale(otif);
            return (
              <g key={String(row.code ?? idx)}>
                <rect
                  x={cx - barW - 2}
                  y={scY}
                  width={barW}
                  height={Math.max(1, padT + plotH - scY)}
                  fill="#1E3A5F"
                  rx="2"
                />
                <text x={cx - barW / 2 - 2} y={scY - 4} fontSize="9.5" fill="#1E3A5F" textAnchor="middle" className="tabular-nums">
                  {sc}
                </text>

                <rect
                  x={cx + 2}
                  y={otifY}
                  width={barW}
                  height={Math.max(1, padT + plotH - otifY)}
                  fill="#0284C7"
                  rx="2"
                />
                <text x={cx + barW / 2 + 2} y={otifY - 4} fontSize="9.5" fill="#0369A1" textAnchor="middle" className="tabular-nums">
                  {otif}
                </text>

                <text x={cx} y={padT + plotH + 15} fontSize="9.5" fill="#334155" textAnchor="middle">
                  {String(row.code ?? idx)}
                </text>
              </g>
            );
          })}

          {/* Axis labels */}
          <text x={padL + plotW / 2} y={h - 8} fontSize="10.5" fill="#475569" textAnchor="middle">
            Supplier Code
          </text>
          <text
            x="14"
            y={padT + plotH / 2}
            fontSize="10.5"
            fill="#475569"
            textAnchor="middle"
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
          >
            Score / Percentage (%)
          </text>
        </svg>
      );
    }

    // 2. Disruption Stacked Bar Chart (English Title / Legend / Axes)
    if ('safety_buffer_days' in first && 'net_disruption_days' in first) {
      const w = 640;
      const h = 270;
      const padL = 52;
      const padR = 20;
      const padT = 38;
      const padB = 56;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxDays = Math.max(
        45,
        ...parsedRows.map(
          (r) => Number(r.safety_buffer_days ?? 0) + Number(r.net_disruption_days ?? 0)
        )
      );
      const bandW = plotW / parsedRows.length;
      const barW = Math.min(34, bandW * 0.45);
      const yScale = (val: number) => padT + plotH - (val / maxDays) * plotH;

      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
          <text x={w / 2} y={16} fontSize="12" fontWeight="600" fill="#0F172A" textAnchor="middle">
            Supply Disruption Exposure: Buffer vs Net Gap Days
          </text>

          <g transform={`translate(${padL}, 24)`}>
            <rect x="0" y="0" width="10" height="8" fill="#16A34A" rx="1" />
            <text x="14" y="7" fontSize="10" fill="#334155">Safety Stock Buffer (Days)</text>
            <rect x="168" y="0" width="10" height="8" fill="#DC2626" rx="1" />
            <text x="182" y="7" fontSize="10" fill="#334155">Net Disruption Gap (Days)</text>
          </g>

          {[0, 15, 30, 45].map((tick) => {
            if (tick > maxDays) return null;
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={padL - 8} y={y + 3} fontSize="10" fill="#64748B" textAnchor="end" className="tabular-nums">
                  {tick}
                </text>
              </g>
            );
          })}

          {parsedRows.map((row, idx) => {
            const cx = padL + idx * bandW + bandW / 2;
            const buf = Number(row.safety_buffer_days ?? 0);
            const gap = Number(row.net_disruption_days ?? 0);
            const bufY = yScale(buf);
            const topY = yScale(buf + gap);
            return (
              <g key={String(row.code ?? idx)}>
                <rect
                  x={cx - barW / 2}
                  y={bufY}
                  width={barW}
                  height={Math.max(1, padT + plotH - bufY)}
                  fill="#16A34A"
                  rx="2"
                />
                {gap > 0 && (
                  <rect
                    x={cx - barW / 2}
                    y={topY}
                    width={barW}
                    height={Math.max(1, bufY - topY)}
                    fill="#DC2626"
                    rx="2"
                  />
                )}
                <text x={cx} y={topY - 4} fontSize="9.5" fill="#0F172A" textAnchor="middle" className="tabular-nums">
                  +{gap}d
                </text>
                <text x={cx} y={padT + plotH + 15} fontSize="9.5" fill="#334155" textAnchor="middle">
                  {String(row.code ?? idx)}
                </text>
              </g>
            );
          })}

          <text x={padL + plotW / 2} y={h - 8} fontSize="10.5" fill="#475569" textAnchor="middle">
            Supplier Code
          </text>
          <text
            x="14"
            y={padT + plotH / 2}
            fontSize="10.5"
            fill="#475569"
            textAnchor="middle"
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
          >
            Days
          </text>
        </svg>
      );
    }

    // 3. Single-Source Concentration Horizontal Bar Chart (English Title / Legend / Axes)
    const w = 640;
    const h = 260;
    const padL = 128;
    const padR = 30;
    const padT = 38;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const rowH = plotH / parsedRows.length;
    const xScale = (val: number) => padL + (Math.min(100, Math.max(0, val)) / 100) * plotW;
    const thresholdX = xScale(thresholds.maxSingleSourceShare);

    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
        <text x={w / 2} y={16} fontSize="12" fontWeight="600" fill="#0F172A" textAnchor="middle">
          Single-Source Procurement Concentration by Category
        </text>

        <g transform={`translate(${padL}, 24)`}>
          <rect x="0" y="0" width="10" height="8" fill="#DC2626" rx="1" />
          <text x="14" y="7" fontSize="10" fill="#334155">Over Threshold</text>
          <rect x="104" y="0" width="10" height="8" fill="#1E3A5F" rx="1" />
          <text x="118" y="7" fontSize="10" fill="#334155">Within Limit</text>
          <line x1="196" y1="4" x2="212" y2="4" stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="216" y="7" fontSize="10" fill="#B45309">
            Redline ({thresholds.maxSingleSourceShare}%)
          </text>
        </g>

        {[0, 25, 50, 75, 100].map((tick) => {
          const x = xScale(tick);
          return (
            <g key={tick}>
              <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#E2E8F0" strokeWidth="1" />
              <text x={x} y={padT + plotH + 14} fontSize="10" fill="#64748B" textAnchor="middle" className="tabular-nums">
                {tick}%
              </text>
            </g>
          );
        })}

        <line
          x1={thresholdX}
          y1={padT}
          x2={thresholdX}
          y2={padT + plotH}
          stroke="#D97706"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {parsedRows.map((row, idx) => {
          const y = padT + idx * rowH + rowH * 0.2;
          const bh = Math.max(10, rowH * 0.58);
          const share = Number(row.top_share_pct ?? 0);
          const over = Boolean(row.over_threshold);
          const label = String(row.category ?? row.code ?? idx);
          return (
            <g key={label}>
              <text x={padL - 8} y={y + bh / 2 + 3} fontSize="10" fill="#334155" textAnchor="end">
                {label}
              </text>
              <rect
                x={padL}
                y={y}
                width={Math.max(2, xScale(share) - padL)}
                height={bh}
                fill={over ? '#DC2626' : '#1E3A5F'}
                rx="2"
              />
              <text
                x={xScale(share) + 6}
                y={y + bh / 2 + 3}
                fontSize="10"
                fill={over ? '#B91C1C' : '#0F172A'}
                className="tabular-nums"
              >
                {share}% (HHI {String(row.hhi_index ?? '-')})
              </text>
            </g>
          );
        })}

        <text x={padL + plotW / 2} y={h - 6} fontSize="10.5" fill="#475569" textAnchor="middle">
          Share Percentage (%)
        </text>
        <text
          x="14"
          y={padT + plotH / 2}
          fontSize="10.5"
          fill="#475569"
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
        >
          Material Category
        </text>
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Script Slice Switcher + Copy Code + Download */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {PYTHON_SCRIPTS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setActiveScriptId(sc.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeScriptId === sc.id
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sc.filename}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleSyncPlatformParams}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            同步平台权重/阈值
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? '已复制代码' : '复制代码'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(activeScript.filename, currentCode, 'text/x-python')
            }
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>下载 .py</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Code Editor | Right Output Window */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Editable Standalone Python Code */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                {activeScript.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {activeScript.description}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCodeByScript((prev) => ({
                    ...prev,
                    [activeScript.id]: activeScript.code,
                  }));
                  runPythonCode(activeScript.code);
                }}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100"
                title="恢复默认代码"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={execState.running}
                onClick={() => runPythonCode(currentCode)}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{execState.running ? '运行中...' : '运行代码'}</span>
              </button>
            </div>
          </div>

          <textarea
            value={currentCode}
            onChange={(e) =>
              setCodeByScript((prev) => ({
                ...prev,
                [activeScript.id]: e.target.value,
              }))
            }
            spellCheck={false}
            className="flex-1 min-h-[420px] w-full p-4 bg-slate-900 text-slate-100 text-xs leading-relaxed font-mono resize-none focus:outline-none"
          />
        </div>

        {/* Right: Dedicated Output Window (Chart + Table + Console + Summary) */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-semibold text-slate-900">输出窗口</h3>
              {execState.exitCode !== null && (
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  exit {execState.exitCode} · {execState.durationMs ?? 0}ms · {parsedRows.length} rows
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[
                { key: 'chart', label: '可视化图' },
                { key: 'table', label: '数据表' },
                { key: 'console', label: '终端日志' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setOutputTab(t.key as OutputTab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    outputTab === t.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            {execState.error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-mono">
                {execState.error}
                {execState.stderr && <div className="mt-1 whitespace-pre-wrap">{execState.stderr}</div>}
              </div>
            )}

            {outputTab === 'chart' && (
              <div className="space-y-4">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                  {renderOutputChart()}
                </div>
                {parsedRows.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] text-slate-500">输出样本数</div>
                      <div className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                        {parsedRows.length} 条
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] text-slate-500">最高指标值</div>
                      <div className="text-base font-semibold text-[#1E3A5F] tabular-nums mt-0.5">
                        {Math.max(
                          ...parsedRows.map((r) =>
                            Number(r.score ?? r.net_disruption_days ?? r.top_share_pct ?? 0)
                          )
                        )}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] text-slate-500">执行环境</div>
                      <div className="text-base font-semibold text-emerald-700 mt-0.5">
                        Python 3
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {outputTab === 'table' && (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                {parsedRows.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    暂无结构化表格数据，请查看终端日志。
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        {tableColumns.map((col) => (
                          <th key={col} className="py-2.5 px-3 font-mono whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          {tableColumns.map((col) => {
                            const val = row[col];
                            const text =
                              typeof val === 'boolean'
                                ? val
                                  ? 'true'
                                  : 'false'
                                : String(val ?? '-');
                            return (
                              <td
                                key={col}
                                className={`py-2 px-3 whitespace-nowrap ${
                                  typeof val === 'number' ? 'font-mono tabular-nums' : ''
                                }`}
                              >
                                {text}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {outputTab === 'console' && (
              <div className="space-y-2 flex-1 flex flex-col">
                <div className="text-xs text-slate-500">
                  标准输出 (stdout) — 支持项目内 Python 实时运算与外部独立复制运行
                </div>
                <pre className="flex-1 min-h-[300px] max-h-[380px] p-4 rounded-lg bg-slate-900 text-emerald-300 text-xs overflow-auto font-mono whitespace-pre-wrap">
                  {execState.stdout || execState.stderr || '等待点击「运行代码」...'}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
