# Ready to Try

中文 AI 试衣 MVP：上传正面全身照，生成展示级 3D 数字人，并选择服装生成视觉参考图。

## 本地运行

1. 复制 `.env.example` 为 `.env`，默认配置使用无需密钥的 Mock Provider。
2. Web：`npm install` 后运行 `npm run dev:web`。
3. API：在 `apps/api` 创建虚拟环境，安装 `pip install -r requirements.txt`，再运行 `uvicorn app.main:app --reload`。

浏览器访问 `http://localhost:3000`，API 文档位于 `http://localhost:8000/docs`。

## 生产接入

生产环境把 `AVATAR_PROVIDER`、`TRYON_PROVIDER` 换成实际供应商，并在 API 侧实现相应适配器。当前 Mock Provider 用于端到端演示，不生成真实 GLB 或试穿图。Supabase 的 schema 位于 `supabase/001_init.sql`；上传文件应存入私有 bucket，并由服务端签发短时 URL。

生成结果仅作为视觉参考，不应用于尺码、合身度或购买决策。
