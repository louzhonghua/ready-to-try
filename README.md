# Ready to Try

中文 AI 试衣 MVP：用户上传正面全身照后生成可旋转 GLB 数字人，并用自己的 AI 服务生成写实试穿对比图。

## 已实现

- 用户级 AI 设置：引导选择能力、供应商和模型，支持连接测试与无明文回显的 API Key 更新。
- 写实试衣：FASHN Try-On、OpenAI GPT Image、Google Gemini Image，以及兼容 `/images/edits` 的自定义服务。
- 3D 数字人：Meshy Image-to-3D 与 Tripo Image-to-Model，异步轮询后将 GLB 下载到私有存储。
- 私有工作台：人物、服装、任务和结果按登录邮箱隔离；上传素材和生成产物默认 24 小时后清理。
- 完整交互：上传校验、任务进度、失败重试、3D 旋转缩放、试穿前后对比与结果下载。

## 目录

- `apps/web`：Next.js、TypeScript、Tailwind、React Three Fiber；同时包含 Sites 部署使用的同源服务端 API。
- `apps/api`：FastAPI 参考服务，可用于本地开发或替换为独立 Railway/Render 编排服务。
- `packages/contracts`：前后端共享的 TypeScript 类型与任务状态。
- `apps/web/drizzle`：Sites D1 数据库迁移；图片、GLB 和生成结果存入 Sites R2。
- `supabase`：需要独立部署 FastAPI 时可复用的 Supabase 数据模型。

## 本地验证

需要 Node.js 22 或更高版本：

```bash
npm install
npm run test:web
npm run build:sites
```

复制 `.env.example` 为 `.env`，把 `AI_CONFIG_ENCRYPTION_KEY` 改为至少 32 个字符的随机值。生产环境通过 Sites Secret 配置该值，不要把真实密钥提交到仓库。

FastAPI 可选本地运行方式：

```bash
cd apps/api
python -m venv .venv
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## 数据与安全边界

浏览器只提交或更新供应商 API Key，读取配置时只返回末四位提示。密钥由服务端使用 AES-GCM 加密后写入 D1，供应商请求也只从服务端发起。用户素材存入私有 R2，通过校验登录用户命名空间的同源接口读取。

AI 结果只作为视觉参考，不承诺实际尺码、面料垂感或合身度。调用第三方模型会产生相应供应商费用，并受其内容政策与配额限制。
