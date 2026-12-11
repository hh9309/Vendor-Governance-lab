/**
 * 浏览器内 Python 执行引擎（Pyodide / WebAssembly）。
 *
 * 运行时随项目静态资源一起发布（public/pyodide），因此纯静态部署
 * （GitHub Pages 等）也能直接运行 Python 3 代码并拿到 stdout 结果，
 * 不依赖 server.ts 后端接口。
 */

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
}

interface PyodideRuntime {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched?: (message: string) => void }) => void;
  setStderr: (options: { batched?: (message: string) => void }) => void;
  globals: { set: (name: string, value: unknown) => void };
}

const PYODIDE_VERSION = '0.26.4';

// 优先使用项目内随包发布的运行时；若静态资源缺失再回退到公共 CDN。
const INDEX_URL_CANDIDATES = [
  `${import.meta.env.BASE_URL}pyodide/`,
  `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`,
];

let runtimePromise: Promise<PyodideRuntime> | null = null;

async function loadRuntime(): Promise<PyodideRuntime> {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      let lastError: unknown = null;
      for (const indexURL of INDEX_URL_CANDIDATES) {
        try {
          const module = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
          const runtime = (await module.loadPyodide({ indexURL })) as PyodideRuntime;
          return runtime;
        } catch (err) {
          lastError = err;
        }
      }
      runtimePromise = null;
      throw lastError instanceof Error
        ? lastError
        : new Error('浏览器内 Python 运行时加载失败');
    })();
  }
  return runtimePromise;
}

export async function runPythonInBrowser(code: string): Promise<PythonRunResult> {
  const startedAt = performance.now();
  const runtime = await loadRuntime();

  let stdout = '';
  let stderr = '';
  runtime.setStdout({
    batched: (message: string) => {
      if (stdout.length < 100000) stdout += `${message}\n`;
    },
  });
  runtime.setStderr({
    batched: (message: string) => {
      if (stderr.length < 40000) stderr += `${message}\n`;
    },
  });
  // 让脚本中的 `if __name__ == "__main__":` 分支正常执行。
  runtime.globals.set('__name__', '__main__');

  let exitCode = 0;
  try {
    await runtime.runPythonAsync(code);
  } catch (err) {
    exitCode = 1;
    stderr += `${err instanceof Error ? err.message : String(err)}\n`;
  }

  return {
    stdout,
    stderr,
    exitCode,
    durationMs: Math.round(performance.now() - startedAt),
  };
}
