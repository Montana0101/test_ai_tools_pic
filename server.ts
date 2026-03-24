import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 解析大容量 JSON
  app.use(express.json({ limit: '50mb' }));

  // 允许 Iframe 嵌入 (关键：解决 403/404 和授权跳转问题)
  app.use((req, res, next) => {
    // 允许 SaaS 域名嵌入，确保不触发安全重定向
    res.setHeader("Content-Security-Policy", "frame-ancestors 'self' https://*.google.com https://*.run.app https://*.vercel.app *");
    res.setHeader("X-Frame-Options", "ALLOWALL");
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  });

  // 健康检查接口
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // 1. 工具启动接口
  app.post("/api/tool/launch", async (req, res) => {
    const { userId, toolId } = req.body;
    const saasLaunchUrl = "https://ai-saas-antd.vercel.app/api/tool/launch";

    if (!userId || !toolId) {
      return res.status(400).json({ error: "用户 ID 和工具 ID 不能为空" });
    }

    try {
      const response = await fetch(saasLaunchUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, toolId })
      });

      const result = await response.json();
      res.status(response.status).json(result);
    } catch (error) {
      console.error("SaaS Launch API 错误:", error);
      res.status(500).json({ error: "无法连接到 SaaS 启动接口" });
    }
  });

  // 2. SaaS 积分校验接口
  app.post("/api/tool/verify", async (req, res) => {
    const { userId, toolId } = req.body;
    const saasApiUrl = process.env.SAAS_API_URL || "https://ai-saas-antd.vercel.app/api/tool/verify";

    if (!userId || !toolId) {
      return res.status(400).json({ valid: false, error: "缺少必要的 userId 或 toolId 参数" });
    }

    try {
      const response = await fetch(saasApiUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SAAS_API_KEY || ''}` 
        },
        body: JSON.stringify({ userId, toolId }) 
      });

      const result = await response.json();

      if (response.status === 200 && result.success) {
        return res.json({ 
          valid: true, 
          message: result.message || "验证通过",
          data: result.data
        });
      } 
      
      const errorDetail = result.message || result.error || "访问受限";
      return res.status(response.status).json({ 
        valid: false, 
        error: errorDetail,
        details: result 
      });

    } catch (error) {
      console.error("无法连接到 SaaS 服务器:", error);
      res.status(502).json({ 
        valid: false, 
        error: "无法连接到您的积分校验服务器" 
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // 在开发模式下，让 Vite 中间件处理所有非 API 请求
    // 这样可以确保 index.html 经过正确的转换，避免重定向循环
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
