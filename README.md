# VendorCore 360

供应商全生命周期与风控管理平台。前端为 React + Vite 单页应用，构建后是纯静态资源，可直接部署到 GitHub Pages，并通过浏览器使用。

## 大模型设置（三步）

进入「09 · AI 诊断与切片」，点击右上角齿轮打开「大模型设置」：

1. **输入 API-Key**：手工填写 Gemini API-Key 和/或 DeepSeek API-Key；
2. **选择大模型**：在 `Gemini 3 Flash` 与 `DeepSeek-V4-Pro` 中选择一个（只有已填写对应 Key 的模型才可选择）；
3. **确认大模型**：核对模型与 Key 后点击「确认大模型」。

规则与说明：

- 未输入对应 API-Key 时，所有大模型问答与结构化诊断都会被拦截并提示先完成三步设置；
- API-Key 仅保存在当前浏览器的 `localStorage`，不会上传到本应用服务器，也不会写入 Git 仓库；
- 调用由浏览器直接请求模型服务：Gemini 走 `generativelanguage.googleapis.com`，DeepSeek 走 `api.deepseek.com`；
- 获取 Key：[Gemini API-Key](https://aistudio.google.com/apikey) · [DeepSeek API-Key](https://platform.deepseek.com/api_keys)；
- 请勿在公用电脑保存 Key，使用完毕后可在设置中点击「清除本浏览器已保存的全部 API-Key」。

模型标识映射：

| 界面名称 | 实际请求模型 |
| --- | --- |
| Gemini 3 Flash | `gemini-3-flash-preview`（404 时回退 `gemini-3-flash`） |
| DeepSeek-V4-Pro | `deepseek-v4-pro` |

## 部署到 GitHub Pages

1. 将仓库推送到 GitHub 的 `main` 分支；
2. 打开仓库 `Settings → Pages`，将 `Build and deployment → Source` 设为 **GitHub Actions**；
3. `.github/workflows/deploy.yml` 会自动执行 `npm ci && npm run build` 并发布 `dist/`；
4. 打开 Pages 地址，在页面中完成上面的三步大模型设置即可使用。

Vite 已配置 `base: './'`，因此同时兼容 `https://<user>.github.io/<repo>/` 这类仓库子路径。

> 「08 · Python 仿真引擎」使用随项目发布的 Pyodide（WebAssembly Python 3，位于 `public/pyodide/`）在浏览器内执行代码，因此部署到 GitHub Pages 后无需后端即可直接运行脚本并查看输出。

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。本地模式由 Vite 提供前端热更新；Python 仿真与线上一致，由浏览器内 Pyodide 运行时执行。

本地预览生产构建：

```bash
npm run build
npm start
```

## 安全提示

浏览器直连模型服务意味着 API-Key 会出现在浏览器存储与网络请求中，这是纯静态部署的固有限制。请使用仅授予必要额度的 Key，并在共享设备上及时清空。
