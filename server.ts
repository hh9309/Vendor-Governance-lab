import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT ?? 3000);
// 与 vite.config.ts 的 base 保持一致，本地生产预览同样走仓库子路径
const BASE_PATH = '/Vendor-Governance-lab';

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'VendorCore 360' });
});

app.post('/api/run-python', (req, res) => {
  const { code } = req.body ?? {};
  if (typeof code !== 'string' || code.trim().length === 0) {
    res.status(400).json({ error: 'Python 代码不能为空。' });
    return;
  }
  if (code.length > 20000) {
    res.status(400).json({ error: '单次执行代码长度不可超过 20KB。' });
    return;
  }

  const startedAt = Date.now();
  const proc = spawn('python3', ['-I', '-c', code], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH ?? '/usr/bin:/bin', PYTHONIOENCODING: 'utf-8' },
  });

  let stdout = '';
  let stderr = '';
  let killedByTimeout = false;

  const timer = setTimeout(() => {
    killedByTimeout = true;
    proc.kill('SIGKILL');
  }, 4000);

  proc.stdout.on('data', (chunk: Buffer) => {
    if (stdout.length < 100000) stdout += chunk.toString('utf-8');
  });
  proc.stderr.on('data', (chunk: Buffer) => {
    if (stderr.length < 40000) stderr += chunk.toString('utf-8');
  });

  proc.on('error', (err) => {
    clearTimeout(timer);
    res.status(500).json({ error: `Python 运行环境异常：${err.message}` });
  });

  proc.on('close', (exitCode) => {
    clearTimeout(timer);
    if (killedByTimeout) {
      res.status(408).json({
        error: 'Python 执行超时（已超过 4 秒安全限制）。',
        stdout,
        stderr,
        exitCode: 124,
        durationMs: Date.now() - startedAt,
      });
      return;
    }
    res.json({
      stdout,
      stderr,
      exitCode: exitCode ?? 0,
      durationMs: Date.now() - startedAt,
    });
  });
});

async function startServer() {
  const isDev = process.argv.includes('--dev');

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(BASE_PATH, express.static(distDir));
      app.get(`${BASE_PATH}/*`, (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
      app.get('/', (_req, res) => {
        res.redirect(302, `${BASE_PATH}/`);
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VendorCore 360 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
