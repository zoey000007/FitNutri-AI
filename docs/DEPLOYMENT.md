# FitNutri-AI 完整部署文档

> 本文档涵盖开发环境搭建、生产环境部署、数据库配置、AI 服务配置、Nginx 反向代理、PM2 进程管理的完整流程。

---

## 目录

1. [环境要求](#1-环境要求)
2. [开发环境快速启动](#2-开发环境快速启动)
3. [数据库配置](#3-数据库配置)
4. [AI 服务配置](#4-ai-服务配置)
5. [生产环境部署](#5-生产环境部署)
6. [Nginx 反向代理配置](#6-nginx-反向代理配置)
7. [PM2 进程管理](#7-pm2-进程管理)
8. [对象存储配置](#8-对象存储配置)
9. [高并发优化方案](#9-高并发优化方案)
10. [常见问题](#10-常见问题)

---

## 1. 环境要求

| 依赖 | 最低版本 | 说明 |
|------|---------|------|
| Node.js | 18.0+ | 推荐 20.x LTS |
| npm | 9.0+ | 或使用 pnpm/yarn |
| MySQL | 8.0+ | 生产环境（开发环境用 SQLite 无需安装） |
| Redis | 6.0+ | 生产环境可选（分布式缓存） |
| Nginx | 1.20+ | 生产环境反向代理 |
| PM2 | 5.0+ | 生产环境进程管理 |

---

## 2. 开发环境快速启动

### 2.1 克隆项目

```bash
git clone <repository-url>
cd fitnutri-ai
```

### 2.2 启动后端

```bash
cd backend

# 安装依赖
npm install

# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，配置 AI VLM API Key（用于食物识别）
# 必须配置的项：
#   AI_VLM_API_URL  —— VLM 接口地址
#   AI_VLM_API_KEY  —— VLM API Key
#   AI_VLM_MODEL    —— VLM 模型名称

# 执行数据库迁移（开发环境自动创建 SQLite 数据库）
npm run migrate

# 启动开发服务器
npm run dev
```

后端启动后访问 `http://localhost:3001/api/health` 确认服务正常。

### 2.3 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端启动后访问 `http://localhost:5173`。

### 2.4 开始使用

1. 打开 `http://localhost:5173`
2. 注册账号
3. 完善健身档案（性别/年龄/身高/体重/活动量/目标）
4. 拍照识餐
5. 在设置页配置 AI API Key（用于饮食问答，用户自备）

---

## 3. 数据库配置

### 3.1 开发环境（SQLite，零配置）

`.env` 文件配置：
```env
DB_CLIENT=sqlite3
DB_FILENAME=./data/fitnutri_dev.sqlite
```

### 3.2 生产环境（MySQL）

`.env` 文件配置：
```env
DB_CLIENT=mysql2
DB_HOST=localhost
DB_PORT=3306
DB_USER=fitnutri
DB_PASSWORD=your_secure_password
DB_NAME=fitnutri_ai
```

创建数据库和用户：
```sql
CREATE DATABASE fitnutri_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'fitnutri'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON fitnutri_ai.* TO 'fitnutri'@'localhost';
FLUSH PRIVILEGES;
```

执行迁移：
```bash
npm run migrate
```

### 3.3 数据表结构

| 表名 | 说明 |
|------|------|
| users | 用户健身档案表（性别/年龄/身高/体重/活动量/目标/每日营养配额） |
| meals | 餐次记录表（每次用餐的汇总营养数据） |
| meal_items | 餐次食物明细表（AI 识别出的每种食物） |
| ai_chat_logs | AI 对话记录表（仅存对话内容，不存 APIKey） |

---

## 4. AI 服务配置

### 4.1 服务端 VLM 配置（食物图片识别）

后端使用 VLM 视觉模型识别食物，支持任何 OpenAI 兼容的 VLM 接口。

`.env` 配置：
```env
# 智谱 GLM-4V-Plus（推荐，国内速度快）
AI_VLM_API_URL=https://open.bigmodel.cn/api/paas/v4/chat/completions
AI_VLM_API_KEY=your_zhipu_api_key
AI_VLM_MODEL=glm-4v-plus

# 或使用通义千问 VL
# AI_VLM_API_URL=https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions
# AI_VLM_API_KEY=your_dashscope_api_key
# AI_VLM_MODEL=qwen-vl-max

# 或使用 OpenAI GPT-4o
# AI_VLM_API_URL=https://api.openai.com/v1/chat/completions
# AI_VLM_API_KEY=your_openai_api_key
# AI_VLM_MODEL=gpt-4o
```

### 4.2 用户端 AI 配置（饮食问答）

用户在前端「设置」页面配置自己的 APIKey，存储在浏览器 LocalStorage（加密存储），绝不上传后端。

支持快速选择的预设模型：
- 智谱 GLM-4 / GLM-4-Flash（免费）
- 通义千问 Qwen-Plus
- 月之暗面 Moonshot-v1-8k
- OpenAI GPT-4o-mini
- 自定义

获取免费 API Key：
1. 智谱 AI：注册 bigmodel.cn，免费赠送大量 Token
2. 通义千问：注册 dashscope.aliyun.com，新用户赠送免费额度
3. 月之暗面：注册 platform.moonshot.cn，新用户赠送免费 Token

---

## 5. 生产环境部署

### 5.1 后端构建与部署

```bash
cd backend

# 安装生产依赖
npm install --production

# 构建 TypeScript
npm run build

# 执行数据库迁移
npm run migrate

# 启动服务（使用 PM2）
npm run pm2:start
# 或直接启动
node dist/server.js
```

### 5.2 前端构建与部署

```bash
cd frontend

# 安装依赖
npm install

# 构建生产版本
npm run build

# 构建产物在 dist/ 目录，部署到 Nginx 或 CDN
```

### 5.3 .env 完整配置（生产环境示例）

```env
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://your-domain.com

# MySQL
DB_CLIENT=mysql2
DB_HOST=localhost
DB_PORT=3306
DB_USER=fitnutri
DB_PASSWORD=your_secure_password
DB_NAME=fitnutri_ai

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this

# AI VLM
AI_VLM_API_URL=https://open.bigmodel.cn/api/paas/v4/chat/completions
AI_VLM_API_KEY=your_vlm_api_key
AI_VLM_MODEL=glm-4v-plus

# 限流
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
AI_RATE_LIMIT_WINDOW_MS=3600000
AI_RATE_LIMIT_MAX=30

# 图片
MAX_FILE_SIZE=10485760
IMAGE_MAX_WIDTH=1920
IMAGE_QUALITY=85
```

---

## 6. Nginx 反向代理配置

```nginx
# FitNutri-AI Nginx 配置
server {
    listen 80;
    server_name your-domain.com;

    # 强制 HTTPS 跳转
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL 证书
    ssl_certificate     /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;

    # 前端静态文件
    root /var/www/fitnutri-ai/frontend/dist;
    index index.html;

    # 前端路由（SPA 单页应用）
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理到后端
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # 超时配置（AI 识别接口可能较慢）
        proxy_connect_timeout 60s;
        proxy_send_timeout 120s;
        proxy_read_timeout 120s;

        # 上传大小限制
        client_max_body_size 15M;
    }

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml;
    gzip_min_length 1000;

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 7. PM2 进程管理

### 7.1 使用 PM2 启动（cluster 模式，高并发）

```bash
# 安装 PM2
npm install -g pm2

# 启动后端（多进程 cluster 模式，利用多核 CPU）
cd backend
npm run build
pm2 start dist/server.js --name fitnutri-api -i max

# 或使用 ecosystem 配置文件
pm2 start ecosystem.config.js
```

### 7.2 PM2 ecosystem 配置

在项目根目录创建 `ecosystem.config.js`：

```javascript
module.exports = {
  apps: [
    {
      name: 'fitnutri-api',
      script: 'backend/dist/server.js',
      instances: 'max',      // 利用所有 CPU 核心
      exec_mode: 'cluster',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

### 7.3 PM2 常用命令

```bash
pm2 start ecosystem.config.js --env production  # 启动
pm2 stop fitnutri-api                            # 停止
pm2 restart fitnutri-api                         # 重启
pm2 logs fitnutri-api                            # 查看日志
pm2 monit                                        # 监控面板
pm2 list                                         # 查看进程列表
pm2 startup                                      # 设置开机自启
pm2 save                                         # 保存进程列表
```

---

## 8. 对象存储配置

图片资源不存本地磁盘，生产环境推荐使用对象存储（阿里云 OSS / 腾讯云 COS / AWS S3）。

### 8.1 阿里云 OSS 配置

`.env` 配置：
```env
STORAGE_TYPE=oss
OSS_REGION=oss-cn-hangzhou
OSS_ACCESS_KEY_ID=your_access_key_id
OSS_ACCESS_KEY_SECRET=your_access_key_secret
OSS_BUCKET=fitnutri-images
OSS_ENDPOINT=oss-cn-hangzhou.aliyuncs.com
```

安装阿里云 SDK：
```bash
npm install ali-oss
```

---

## 9. 高并发优化方案

### 9.1 已内置的优化措施

| 优化项 | 说明 |
|--------|------|
| 前端图片压缩 | 上传前 Canvas 压缩至 1920px / 85% 质量，减少上传流量 |
| 后端图片二次处理 | sharp 库服务端压缩，防止超大图片 |
| 文件大小限制 | 前端 10MB + 后端 10MB 双重限制 |
| 接口限流 | 全局 100 次/分钟 + AI 接口 30 次/小时 |
| AI 识别缓存 | 相同图片 hash 命中缓存（30 分钟），避免重复请求 |
| AI 指数退避重试 | 失败自动重试 3 次，指数退避延迟 |
| 数据库连接池 | MySQL 连接池 5-50 连接，支持万人级并发 |
| 数据库索引 | 关键查询字段建立复合索引 |
| Redis 缓存 | 生产环境启用 Redis 分布式缓存 |
| Gzip 压缩 | 后端 compression + Nginx gzip 双重压缩 |
| PM2 Cluster | 多进程负载均衡，利用多核 CPU |
| 前端代码分割 | Vite 自动分包，按需加载 |

### 9.2 生产环境建议

1. **数据库优化**
   - MySQL 开启 query_cache
   - 定期 ANALYZE TABLE 更新统计信息
   - 大数据量时考虑分表

2. **Redis 缓存**
   - 用户配额缓存（5 分钟 TTL）
   - 热门查询缓存
   - AI 识别结果缓存

3. **CDN 加速**
   - 前端静态资源部署到 CDN
   - 图片资源通过 CDN 分发

4. **负载均衡**
   - 多台服务器 + Nginx upstream 负载均衡
   - 每台服务器 PM2 cluster 模式

---

## 10. 常见问题

### Q: AI 识别返回 "AI 返回内容为空"

A: 检查 VLM API Key 是否正确，API 地址是否可达。查看后端日志 `logs/error-*.log`。

### Q: 图片上传失败

A: 检查文件大小是否超出 10MB 限制，格式是否为 JPG/PNG/WebP。Nginx 的 `client_max_body_size` 是否足够大。

### Q: AI 对话返回 401

A: 用户在设置页配置的 APIKey 可能已过期，请重新获取并更新。

### Q: SQLite 迁移失败

A: 确保数据库目录存在：`mkdir -p backend/data`，然后重新执行 `npm run migrate`。

### Q: 前端 Vite 代理不生效

A: 确认后端运行在 3001 端口，Vite 代理配置在 `vite.config.ts` 中指向 `http://localhost:3001`。

### Q: 生产环境部署后页面空白

A: 检查 Nginx 配置，确保 SPA 路由 `try_files $uri $uri/ /index.html` 正确配置。

### Q: 深色主题不生效

A: 确认 `tailwind.config.js` 中 `darkMode: 'class'` 已设置，浏览器 LocalStorage 中 `fitnutri-theme` 值正确。

---

## 启动命令速查

```bash
# === 开发环境 ===
cd backend && npm install && npm run migrate && npm run dev
cd frontend && npm install && npm run dev

# === 生产环境 ===
# 后端
cd backend && npm install --production && npm run build && npm run migrate
pm2 start dist/server.js --name fitnutri-api -i max

# 前端
cd frontend && npm install && npm run build
# 将 dist/ 部署到 Nginx 静态目录
```
