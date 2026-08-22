# FitNutri-AI 健身智能营养膳食分析系统

> 面向减脂、增肌、塑形健身人群的 AI 驱动营养膳食分析全栈 Web 应用。拍照识餐、全维度营养解析、智能下一餐补营养建议、完整健身饮食工作流、用户自主配置 APIKey 免费 AI 问答。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + TailwindCSS + Vite + Zustand + Recharts |
| 后端 | Node.js + Express + TypeScript + Knex.js |
| 数据库 | 开发环境 SQLite / 生产环境 MySQL |
| AI 能力 | VLM 视觉模型（食物图片识别）+ 大语言模型（饮食问答） |
| 部署 | PM2 进程管理 + Nginx 反向代理 + 对象存储 |

## 项目结构

```
fitnutri-ai/
├── backend/              # 后端工程（Express + TypeScript）
│   ├── src/
│   │   ├── config/       # 配置中心（环境变量、数据库）
│   │   ├── controllers/  # 控制器（业务逻辑入口）
│   │   ├── middlewares/  # 中间件（限流、错误处理、日志、验证）
│   │   ├── migrations/   # 数据库迁移文件
│   │   ├── models/       # 数据模型与 DAO 层
│   │   ├── routes/       # 路由定义
│   │   ├── services/     # 业务服务层（AI、营养计算、缓存）
│   │   ├── utils/        # 工具函数（日志、缓存、响应封装）
│   │   ├── app.ts        # Express 应用初始化
│   │   └── server.ts     # 服务启动入口
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/             # 前端工程（React + TypeScript）
│   ├── src/
│   │   ├── components/   # 通用组件与 UI 组件库
│   │   ├── pages/        # 页面组件
│   │   ├── services/     # API 调用与 AI 服务
│   │   ├── store/        # Zustand 状态管理
│   │   ├── types/        # TypeScript 类型定义
│   │   ├── utils/        # 工具函数
│   │   ├── hooks/        # 自定义 Hooks
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── postcss.config.js
├── docs/
│   └── DEPLOYMENT.md     # 完整部署文档
├── .gitignore
└── README.md
```

## 核心功能

1. **图片智能识餐** — 上传餐食图片，AI 视觉模型识别食物种类、估算重量，输出精细化结构化营养数据
2. **用户健身档案** — 录入性别/年龄/身高/体重/活动量/目标，自动计算每日营养配额
3. **完整闭环饮食工作流** — 上传→识别→保存餐次→统计当日累计→对比配额→计算缺口→生成下一餐建议
4. **个性化 AI 饮食问答** — 用户自备 APIKey，本地加密存储，携带当日饮食上下文智能答疑
5. **数据可视化仪表盘** — 营养进度条、宏量营养素完成度、缺口可视化、历史记录、每日对比

## 快速启动

```bash
# 1. 克隆项目
cd fitnutri-ai

# 2. 启动后端
cd backend
cp .env.example .env
npm install
npm run migrate    # 执行数据库迁移
npm run dev        # 开发模式启动

# 3. 启动前端
cd ../frontend
npm install
npm run dev        # 开发模式启动
```

详细部署说明请参阅 [部署文档](docs/DEPLOYMENT.md)。

## 安全说明

- 用户 APIKey 仅存储在浏览器 LocalStorage，绝不上传后端、绝不存入数据库
- 后端 AI 识别接口使用服务端配置的 APIKey（仅用于食物识别）
- 所有接口均有限流保护与异常捕获

## License

MIT
