import React, { useState } from 'react';
import { KNOWLEDGE_SLICES } from '../data/srmData';
import { DiagnosisResult, QCDDWeights, Supplier } from '../types/srm';
import { computeQcddScore } from '../utils/qcddEngine';
import {
  LlmKeys,
  ModelChoice,
  MODEL_OPTIONS,
  callLlm,
  getApiKeyForModel,
  getModelOption,
  loadLlmSettings,
  maskApiKey,
  parseJsonObject,
  saveLlmSettings,
} from '../services/llm';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  KeyRound,
  MessageSquare,
  Send,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';

interface AiDiagnosisViewProps {
  suppliers: Supplier[];
  weights: QCDDWeights;
}

type SettingsStep = 1 | 2 | 3;

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelLabel?: string;
}

const SETTINGS_STEPS: { step: SettingsStep; label: string }[] = [
  { step: 1, label: '输入 API-Key' },
  { step: 2, label: '选择大模型' },
  { step: 3, label: '确认大模型' },
];

function modelHasKey(keys: LlmKeys, model: ModelChoice): boolean {
  const option = getModelOption(model);
  return keys[option.provider].trim().length > 0;
}

export const AiDiagnosisView: React.FC<AiDiagnosisViewProps> = ({
  suppliers,
  weights,
}) => {
  const [selectedSliceId, setSelectedSliceId] = useState<string>(KNOWLEDGE_SLICES[0].id);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    suppliers[1]?.id ?? suppliers[0]?.id ?? ''
  );
  const [question, setQuestion] = useState<string>(KNOWLEDGE_SLICES[0].promptTemplate);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  // 大模型设置：API-Key 与模型均保存在浏览器本地
  const [llmSettings, setLlmSettings] = useState(() => loadLlmSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsStep, setSettingsStep] = useState<SettingsStep>(1);
  const [draftKeys, setDraftKeys] = useState<LlmKeys>(llmSettings.keys);
  const [draftModel, setDraftModel] = useState<ModelChoice>(llmSettings.model);

  // Interactive LLM Q&A Dialog state
  const [activeTab, setActiveTab] = useState<'diagnosis' | 'qa'>('qa');
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '您好，我是 VendorCore 360 供应商风控问诊助手。请先通过右上角「设置大模型」手工输入 API-Key、选择大模型并确认，然后在下方输入关于当前绑定供应商的断供排查、资质合规、QCDD 配额调整或 8D 整改问题。',
      modelLabel: 'VendorCore 360 助手',
    },
  ]);

  const activeSlice =
    KNOWLEDGE_SLICES.find((s) => s.id === selectedSliceId) ?? KNOWLEDGE_SLICES[0];
  const activeSupplier =
    suppliers.find((s) => s.id === selectedSupplierId) ?? suppliers[0];

  const activeModelMeta = getModelOption(llmSettings.model);
  const activeApiKey = getApiKeyForModel(llmSettings, llmSettings.model);
  const keyConfigured = activeApiKey.length > 0;

  const buildSupplierContext = () =>
    activeSupplier
      ? {
          code: activeSupplier.code,
          name: activeSupplier.name,
          industry: activeSupplier.industry,
          state: activeSupplier.state,
          qcddScore: computeQcddScore(activeSupplier, weights),
          weights,
          scores: activeSupplier.scores,
          singleSourceSharePct: activeSupplier.singleSourceShare,
          safetyStockDays: activeSupplier.safetyStockDays,
          leadTimeDays: activeSupplier.leadTimeDays,
          riskLevel: activeSupplier.riskLevel,
          certificates: activeSupplier.certificates.map((c) => ({
            name: c.name,
            expiryDate: c.expiryDate,
            daysRemaining: c.daysRemaining,
            mandatory: c.mandatory,
          })),
        }
      : null;

  const handleSelectSlice = (sliceId: string) => {
    setSelectedSliceId(sliceId);
    const found = KNOWLEDGE_SLICES.find((s) => s.id === sliceId);
    if (found) {
      setQuestion(found.promptTemplate);
      setChatInput(found.promptTemplate);
    }
  };

  const openSettings = () => {
    setDraftKeys(llmSettings.keys);
    setDraftModel(llmSettings.model);
    setSettingsStep(1);
    setSettingsOpen(true);
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    setSettingsStep(1);
  };

  const handleDraftKeyChange = (provider: keyof LlmKeys, value: string) => {
    setDraftKeys((prev) => ({ ...prev, [provider]: value }));
  };

  const hasAnyDraftKey =
    draftKeys.gemini.trim().length > 0 || draftKeys.deepseek.trim().length > 0;

  const goToModelStep = () => {
    setDraftModel((prev) => {
      if (modelHasKey(draftKeys, prev)) return prev;
      const fallback = MODEL_OPTIONS.find((opt) => modelHasKey(draftKeys, opt.id));
      return fallback?.id ?? prev;
    });
    setSettingsStep(2);
  };

  const handleConfirmModel = () => {
    if (!modelHasKey(draftKeys, draftModel)) return;
    const next = {
      keys: {
        gemini: draftKeys.gemini.trim(),
        deepseek: draftKeys.deepseek.trim(),
      },
      model: draftModel,
    };
    saveLlmSettings(next);
    setLlmSettings(next);
    closeSettings();
  };

  const handleClearStoredKeys = () => {
    const cleared = {
      keys: { gemini: '', deepseek: '' },
      model: llmSettings.model,
    };
    saveLlmSettings(cleared);
    setLlmSettings(cleared);
    setDraftKeys(cleared.keys);
    closeSettings();
  };

  const ensureApiKey = (reportError: (message: string) => void): string | null => {
    if (!keyConfigured) {
      reportError(
        `尚未输入 ${activeModelMeta.keyLabel}，请先完成「输入 API-Key → 选择大模型 → 确认大模型」三步设置。`
      );
      openSettings();
      return null;
    }
    return activeApiKey;
  };

  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    const apiKey = ensureApiKey(setErrorMsg);
    if (!apiKey) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const systemInstruction = `你是 VendorCore 360 企业级供应链与供应商治理（SRM）首席风控专家。
请使用专业、精炼、结构化的简体中文回答用户的断供风险、资质合规盲区、QCDD 权重失衡、单源依赖或 8D 整改问诊请求。
结合用户提供的当前供应商上下文数据（QCDD 得分、生命周期状态、HHI/单源集中度、资质到期日、风险事件），给出可落地的治理动作、状态机流转建议和量化预案。
禁止输出空洞套话，确保每条建议都与供应链实体指标（如 DPPM、OTIF、备选二供周期、安全库存天数）直接关联。`;

      const promptText = [
        activeSlice ? `【当前关注治理切片】：${activeSlice.title}` : '',
        `【供应商实体上下文】：\n${JSON.stringify(buildSupplierContext(), null, 2)}`,
        `【诊断诉求】：\n${question.trim()}`,
        '请严格返回 JSON 对象，包含字段：riskVerdict (string), rootCauses (string[]), recommendedActions ({priority, action, owner, timeline}[]), stateTransitionAdvice (string), keyIndicatorsToWatch (string[])。不要输出 Markdown 代码块。',
      ]
        .filter(Boolean)
        .join('\n\n');

      const raw = await callLlm({
        model: llmSettings.model,
        apiKey,
        systemInstruction,
        messages: [{ role: 'user', text: promptText }],
        jsonMode: true,
      });

      let parsed: DiagnosisResult;
      try {
        parsed = parseJsonObject<DiagnosisResult>(raw);
      } catch {
        throw new Error('模型返回内容不是有效的诊断 JSON，请重试或更换大模型。');
      }
      setDiagnosis(parsed);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 诊断请求失败。');
      setDiagnosis(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    const apiKey = ensureApiKey(setChatError);
    if (!apiKey) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const systemInstruction = `你是 VendorCore 360 供应商全生命周期与风控问答助手。请使用专业、精炼的简体中文回答用户在寻源、审厂、QCDD 考核、8D 整改及风险熔断方面的问题。
${activeSupplier ? `当前关联供应商上下文：\n${JSON.stringify(buildSupplierContext())}` : ''}`;

      const reply = await callLlm({
        model: llmSettings.model,
        apiKey,
        systemInstruction,
        messages: nextHistory
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, text: m.text })),
      });

      setChatMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: reply.trim() || '模型未返回有效文本内容。',
          modelLabel: activeModelMeta.label,
        },
      ]);
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : '大模型问答请求失败。');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: SRM Knowledge Slices Guide */}
      <div className="xl:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="w-4 h-4 text-[#1E3A5F]" />
            <h2 className="text-base font-semibold text-slate-900">
              SRM 治理要素切片导引
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            点击任意治理盲区切片，自动载入针对性问诊模板并解析制度防线
          </p>
        </div>

        <div className="space-y-3">
          {KNOWLEDGE_SLICES.map((slice) => {
            const selected = slice.id === selectedSliceId;
            return (
              <button
                key={slice.id}
                type="button"
                onClick={() => handleSelectSlice(slice.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  selected
                    ? 'bg-white border-[#1E3A5F] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs text-slate-500">{slice.category}</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {slice.title}
                </div>
                <div className="mt-2 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-rose-700">盲区：</span>
                  {slice.blindSpot}
                </div>
                <div className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-[#1E3A5F]">制度防线：</span>
                  {slice.governanceRule}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: AI Diagnostic & Q&A Workbench */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              AI 断供与合规风险问诊台
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              当前模型：<span className="font-semibold text-[#1E3A5F]">{activeModelMeta.label}</span>
              <span className="mx-1.5">·</span>
              <span className={keyConfigured ? 'text-emerald-700' : 'text-rose-700'}>
                {keyConfigured ? 'API-Key 已配置' : 'API-Key 未配置'}
              </span>
              <span className="mx-1.5">·</span>
              Key 仅保存在本浏览器
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('qa')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'qa'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                大模型问答对话框
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('diagnosis')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'diagnosis'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                结构化风险诊断
              </button>
            </div>

            <button
              type="button"
              onClick={openSettings}
              aria-label="设置大模型"
              title="设置大模型"
              className={`p-2 rounded-lg transition-colors ${
                keyConfigured
                  ? 'text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200'
                  : 'text-amber-800 bg-amber-100 hover:bg-amber-200'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Shared supplier context selector */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            绑定问诊上下文实体（实时注入 QCDD、DPPM、单源占比与证照数据）
          </label>
          <select
            value={activeSupplier?.id ?? ''}
            onChange={(e) => setSelectedSupplierId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.state} / {s.riskLevel}] {s.name}（QCDD {computeQcddScore(s, weights)}分 · 单源{' '}
                {s.singleSourceShare}%）
              </option>
            ))}
          </select>
        </div>

        {!keyConfigured && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-3">
            <span className="flex items-start gap-2">
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                尚未配置 {activeModelMeta.keyLabel}。所有大模型调用必须先手工输入 API-Key
                并确认大模型。
              </span>
            </span>
            <button
              type="button"
              onClick={openSettings}
              className="px-3 py-1.5 text-[11px] font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md whitespace-nowrap"
            >
              去设置
            </button>
          </div>
        )}

        {/* Tab 1: Interactive LLM Q&A Dialog Box */}
        {activeTab === 'qa' && (
          <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                <MessageSquare className="w-3.5 h-3.5 text-[#1E3A5F]" />
                大模型多轮问答对话框
              </span>
              <span>
                已启用：{activeModelMeta.label}
                {!keyConfigured && <span className="text-rose-600">（未配置 Key）</span>}
              </span>
            </div>

            <div className="p-4 space-y-3 max-h-[360px] min-h-[260px] overflow-y-auto bg-[#F8FAFC]">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="text-[11px] text-slate-400 mb-1">
                    {msg.role === 'user' ? '采购治理专员' : msg.modelLabel ?? activeModelMeta.label}
                  </div>
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#1E3A5F] text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="text-xs text-slate-500">
                  {activeModelMeta.label} 正在分析供应商上下文并生成回复...
                </div>
              )}
            </div>

            {chatError && (
              <div className="px-4 py-2.5 bg-rose-50 border-t border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{chatError}</span>
              </div>
            )}

            <form
              onSubmit={handleSendChat}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`向 ${activeModelMeta.label} 提问（例如：分析该供应商单源断供缓冲策略）...`}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-50 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>发送</span>
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Structured Diagnosis Panel */}
        {activeTab === 'diagnosis' && (
          <>
            <form onSubmit={handleDiagnose} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  结构化诊断问题描述
                </label>
                <textarea
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="输入断供排查、资质盲区、QCDD权重失衡或8D整改审查问题..."
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? '正在深度推演诊断中...' : '发起结构化诊断'}</span>
                </button>
              </div>
            </form>

            {errorMsg && (
              <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">诊断服务提示</div>
                  <div className="mt-0.5">{errorMsg}</div>
                </div>
              </div>
            )}

            {loading && (
              <div className="space-y-3 py-4 border-t border-slate-100 animate-pulse">
                <div className="h-5 bg-slate-100 rounded w-1/2" />
                <div className="h-4 bg-slate-100 rounded w-full" />
                <div className="h-4 bg-slate-100 rounded w-5/6" />
                <div className="h-20 bg-slate-100 rounded w-full" />
              </div>
            )}

            {diagnosis && !loading && (
              <div className="pt-4 border-t border-slate-200 space-y-5">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">总体风险定性研判</div>
                  <div className="mt-1 text-sm font-semibold text-[#1E3A5F]">
                    {diagnosis.riskVerdict}
                  </div>
                  <div className="mt-2 text-xs text-slate-700">
                    <span className="font-semibold">状态机与配额建议：</span>
                    {diagnosis.stateTransitionAdvice}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    核心病灶与治理盲区拆解
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {diagnosis.rootCauses.map((rc, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {rc}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    分级治理处置行动清单
                  </div>
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="py-2 px-3">优先级</th>
                          <th className="py-2 px-3">执行动作</th>
                          <th className="py-2 px-3">责任角色</th>
                          <th className="py-2 px-3">时限</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {diagnosis.recommendedActions.map((act, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-mono font-semibold text-[#1E3A5F] whitespace-nowrap">
                              {act.priority}
                            </td>
                            <td className="py-2 px-3 text-slate-800">{act.action}</td>
                            <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                              {act.owner}
                            </td>
                            <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                              {act.timeline}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    重点跟踪量化预警指标
                  </div>
                  <div className="text-xs text-slate-600">
                    {diagnosis.keyIndicatorsToWatch.join(' · ')}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Model settings modal: ① API-Key → ② 选择模型 → ③ 确认 */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                大模型设置
              </h3>
              <button
                type="button"
                onClick={closeSettings}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="关闭设置"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {SETTINGS_STEPS.map((item, idx) => {
                const active = settingsStep === item.step;
                const done = settingsStep > item.step;
                return (
                  <React.Fragment key={item.step}>
                    {idx > 0 && (
                      <div
                        className={`h-px flex-1 ${done ? 'bg-[#1E3A5F]' : 'bg-slate-200'}`}
                      />
                    )}
                    <div
                      className={`flex items-center gap-1.5 whitespace-nowrap text-[11px] ${
                        active
                          ? 'font-semibold text-[#1E3A5F]'
                          : done
                            ? 'text-slate-700'
                            : 'text-slate-400'
                      }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                          active
                            ? 'bg-[#1E3A5F] text-white'
                            : done
                              ? 'bg-[#1E3A5F]/10 text-[#1E3A5F]'
                              : 'bg-slate-100'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" /> : item.step}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {settingsStep === 1 && (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-slate-500">
                  手工输入您的模型 API-Key。Key 仅保存在本浏览器 localStorage 中，调用时由浏览器直接发送给对应模型服务，不会上传到本应用服务器。
                </p>
                {MODEL_OPTIONS.map((opt) => (
                  <div key={opt.provider} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`api-key-${opt.provider}`}
                        className="text-xs font-medium text-slate-700"
                      >
                        {opt.keyLabel}
                      </label>
                      <a
                        href={opt.keyConsoleUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[11px] text-[#1E3A5F] hover:underline"
                      >
                        获取 Key
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <input
                      id={`api-key-${opt.provider}`}
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      value={draftKeys[opt.provider]}
                      onChange={(e) => handleDraftKeyChange(opt.provider, e.target.value)}
                      placeholder={opt.keyPlaceholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
                    />
                    <div className="text-[11px] text-slate-400">
                      {draftKeys[opt.provider].trim()
                        ? `已填写：${maskApiKey(draftKeys[opt.provider])}`
                        : '未填写（使用该模型前必须填写）'}
                    </div>
                  </div>
                ))}
                {llmSettings.keys.gemini.trim() || llmSettings.keys.deepseek.trim() ? (
                  <button
                    type="button"
                    onClick={handleClearStoredKeys}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    清除本浏览器已保存的全部 API-Key
                  </button>
                ) : null}
              </div>
            )}

            {settingsStep === 2 && (
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-slate-700">选择推理大模型</div>
                {MODEL_OPTIONS.map((opt) => {
                  const enabled = modelHasKey(draftKeys, opt.id);
                  const selected = draftModel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!enabled}
                      onClick={() => setDraftModel(opt.id)}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        selected
                          ? 'border-[#1E3A5F] bg-[#1E3A5F]/5'
                          : enabled
                            ? 'border-slate-200 hover:border-slate-300'
                            : 'border-slate-200 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {opt.label}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                          <div
                            className={`text-[11px] mt-1 ${
                              enabled ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {enabled
                              ? `${opt.keyLabel} 已填写`
                              : `请先返回第 1 步填写 ${opt.keyLabel}`}
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {settingsStep === 3 && (
              <div className="space-y-3">
                <div className="text-xs font-medium text-slate-700">
                  请确认即将启用的大模型配置
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">大模型</span>
                    <span className="font-semibold text-slate-900">
                      {getModelOption(draftModel).label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">
                      {getModelOption(draftModel).keyLabel}
                    </span>
                    <span className="font-mono text-slate-800">
                      {maskApiKey(draftKeys[getModelOption(draftModel).provider])}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">调用方式</span>
                    <span className="text-slate-800">浏览器直连模型服务</span>
                  </div>
                </div>
                <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  API-Key 仅存储于当前浏览器，请勿在公用电脑上保存，使用完毕后可在设置中清空。
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={closeSettings}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                取消
              </button>
              <div className="flex items-center gap-2">
                {settingsStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setSettingsStep(settingsStep === 3 ? 2 : 1)}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    上一步
                  </button>
                )}
                {settingsStep === 1 && (
                  <button
                    type="button"
                    onClick={goToModelStep}
                    disabled={!hasAnyDraftKey}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg inline-flex items-center gap-1"
                  >
                    下一步：选择大模型
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {settingsStep === 2 && (
                  <button
                    type="button"
                    onClick={() => setSettingsStep(3)}
                    disabled={!modelHasKey(draftKeys, draftModel)}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg inline-flex items-center gap-1"
                  >
                    下一步：确认大模型
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {settingsStep === 3 && (
                  <button
                    type="button"
                    onClick={handleConfirmModel}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg"
                  >
                    确认大模型
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
