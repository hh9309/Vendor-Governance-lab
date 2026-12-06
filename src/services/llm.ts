export type ModelChoice = 'gemini-3-flash' | 'deepseek-v4-pro';

export type ModelProvider = 'gemini' | 'deepseek';

export interface ModelOption {
  id: ModelChoice;
  label: string;
  provider: ModelProvider;
  desc: string;
  keyLabel: string;
  keyPlaceholder: string;
  keyConsoleUrl: string;
}

// 设置页固定提供的两个大模型
export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'gemini-3-flash',
    label: 'Gemini 3 Flash',
    provider: 'gemini',
    desc: '高响应速度与结构化推理，适合断供预案推演与资质核验',
    keyLabel: 'Gemini API-Key',
    keyPlaceholder: '请输入以 AIza 开头的 Gemini API-Key',
    keyConsoleUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'deepseek-v4-pro',
    label: 'DeepSeek-V4-Pro',
    provider: 'deepseek',
    desc: '深度中文供应链合规与复杂 8D 根因分析模型',
    keyLabel: 'DeepSeek API-Key',
    keyPlaceholder: '请输入以 sk- 开头的 DeepSeek API-Key',
    keyConsoleUrl: 'https://platform.deepseek.com/api_keys',
  },
];

export interface LlmKeys {
  gemini: string;
  deepseek: string;
}

export interface LlmSettings {
  keys: LlmKeys;
  model: ModelChoice;
}

export interface LlmMessage {
  role: 'user' | 'model';
  text: string;
}

const STORAGE_KEY = 'vendorcore360.llm.settings.v1';
const DEFAULT_SETTINGS: LlmSettings = {
  keys: { gemini: '', deepseek: '' },
  model: MODEL_OPTIONS[0].id,
};

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
// 官方文档当前以 gemini-3-flash-preview 标识 Gemini 3 Flash；稳定别名上线后可自动回退命中
const GEMINI_MODEL_IDS = ['gemini-3-flash-preview', 'gemini-3-flash'];
const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_MODEL_ID = 'deepseek-v4-pro';
const MAX_ERROR_DETAIL_LENGTH = 300;

export function getModelOption(model: ModelChoice): ModelOption {
  return MODEL_OPTIONS.find((option) => option.id === model) ?? MODEL_OPTIONS[0];
}

export function getApiKeyForModel(settings: LlmSettings, model: ModelChoice): string {
  const option = getModelOption(model);
  return (settings.keys[option.provider] ?? '').trim();
}

export function maskApiKey(apiKey: string): string {
  const key = apiKey.trim();
  if (!key) return '未填写';
  if (key.length <= 8) return '••••••';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export function loadLlmSettings(): LlmSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<LlmSettings>;
    const model = MODEL_OPTIONS.some((option) => option.id === parsed.model)
      ? (parsed.model as ModelChoice)
      : DEFAULT_SETTINGS.model;
    return {
      keys: {
        gemini: String(parsed.keys?.gemini ?? '').trim(),
        deepseek: String(parsed.keys?.deepseek ?? '').trim(),
      },
      model,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveLlmSettings(settings: LlmSettings): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      keys: {
        gemini: settings.keys.gemini.trim(),
        deepseek: settings.keys.deepseek.trim(),
      },
      model: settings.model,
    })
  );
}

export interface CallLlmParams {
  model: ModelChoice;
  apiKey: string;
  systemInstruction: string;
  messages: LlmMessage[];
  jsonMode?: boolean;
}

/**
 * 浏览器直连模型服务。API-Key 由调用方（设置页手工输入）提供，
 * 未提供 Key 时一律拒绝调用。
 */
export async function callLlm({
  model,
  apiKey,
  systemInstruction,
  messages,
  jsonMode = false,
}: CallLlmParams): Promise<string> {
  const option = getModelOption(model);
  const key = apiKey.trim();
  if (!key) {
    throw new Error(
      `尚未输入 ${option.keyLabel}，请先完成「输入 API-Key → 选择大模型 → 确认大模型」三步设置。`
    );
  }
  if (messages.length === 0) {
    throw new Error('对话消息不能为空。');
  }

  try {
    if (option.provider === 'gemini') {
      return await callGemini(key, systemInstruction, messages, jsonMode);
    }
    return await callDeepSeek(key, systemInstruction, messages, jsonMode);
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(
        `无法连接 ${option.label} 模型服务，请检查网络或浏览器跨域（CORS）限制后重试。`
      );
    }
    throw err;
  }
}

async function callGemini(
  apiKey: string,
  systemInstruction: string,
  messages: LlmMessage[],
  jsonMode: boolean
): Promise<string> {
  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: messages.map((message) => ({
      role: message.role === 'model' ? 'model' : 'user',
      parts: [{ text: message.text }],
    })),
    ...(jsonMode ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
  };

  let lastError: Error | null = null;
  for (const modelId of GEMINI_MODEL_IDS) {
    const resp = await fetch(`${GEMINI_ENDPOINT}/${modelId}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok) {
      const text = extractGeminiText(data);
      if (!text) {
        throw new Error('Gemini 未返回有效文本内容，请稍后重试。');
      }
      return text;
    }
    lastError = new Error(describeProviderError('gemini', resp.status, data));
    // 仅当模型标识不存在时尝试备用标识
    if (resp.status !== 404) {
      throw lastError;
    }
  }
  throw lastError ?? new Error('Gemini 模型调用失败。');
}

async function callDeepSeek(
  apiKey: string,
  systemInstruction: string,
  messages: LlmMessage[],
  jsonMode: boolean
): Promise<string> {
  const resp = await fetch(DEEPSEEK_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL_ID,
      messages: [
        { role: 'system', content: systemInstruction },
        ...messages.map((message) => ({
          role: message.role === 'model' ? 'assistant' : 'user',
          content: message.text,
        })),
      ],
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    throw new Error(describeProviderError('deepseek', resp.status, data));
  }
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new Error('DeepSeek 未返回有效文本内容，请稍后重试。');
  }
  return text;
}

function extractGeminiText(data: unknown): string {
  const parts = (data as { candidates?: { content?: { parts?: { text?: string }[] } }[] })
    ?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();
}

function describeProviderError(provider: ModelProvider, status: number, data: unknown): string {
  const label = provider === 'gemini' ? 'Gemini' : 'DeepSeek';
  const detail = extractErrorMessage(data).slice(0, MAX_ERROR_DETAIL_LENGTH);
  const suffix = detail ? `（${detail}）` : '';
  if (status === 400) {
    return `${label} 请求被拒绝（400），请确认 API-Key 有效且已开通 ${label} 模型权限。${suffix}`;
  }
  if (status === 401 || status === 403) {
    return `${label} API-Key 无效或权限不足（${status}），请在「设置大模型」中重新输入正确的 Key。${suffix}`;
  }
  if (status === 404) {
    return `${label} 模型或接口不存在（404），请检查模型名称是否已下线。${suffix}`;
  }
  if (status === 429) {
    return `${label} 调用配额已用尽或触发限流（429），请稍后重试或更换 API-Key。${suffix}`;
  }
  return `${label} 接口调用失败（HTTP ${status}）。${suffix}`;
}

function extractErrorMessage(data: unknown): string {
  const payload = data as
    | { error?: { message?: string } | string; message?: string }
    | null
    | undefined;
  if (!payload) return '';
  if (typeof payload.error === 'string') return payload.error;
  if (payload.error && typeof payload.error.message === 'string') return payload.error.message;
  return typeof payload.message === 'string' ? payload.message : '';
}

/** 兼容模型返回 Markdown 代码块包裹的 JSON 文本 */
export function parseJsonObject<T>(raw: string): T {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  const candidate = start >= 0 && end > start ? text.slice(start, end + 1) : text;
  return JSON.parse(candidate) as T;
}
