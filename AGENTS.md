# 项目上下文：简记

## 项目概览

每日记录 Web 应用，用户可每天创建一条记录（1-3张照片+50-200字文字），支持时间轴浏览、记录详情和留言功能。

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **Backend**: Supabase (Auth + Database + Storage)
- **Design**: 粉色萌系风格

## 目录结构

```
├── public/                 # 静态资源
├── src/
│   ├── app/                # 页面路由与布局
│   │   ├── api/            # API 路由
│   │   │   ├── comments/   # 留言 API
│   │   │   ├── records/    # 记录 API (含 [id] 子路由)
│   │   │   ├── supabase-config/ # Supabase 配置 API
│   │   │   └── upload/     # 照片上传 API
│   │   ├── login/          # 登录/注册页
│   │   ├── record/         # 记录页面
│   │   │   ├── new/        # 新建记录
│   │   │   └── [id]/       # 记录详情
│   │   ├── globals.css     # 全局样式 (粉色主题)
│   │   ├── layout.tsx      # 根布局 (SupabaseConfig + AuthProvider)
│   │   └── page.tsx        # 首页 (时间轴)
│   ├── components/ui/      # Shadcn UI 组件库
│   ├── lib/                # 工具库
│   │   ├── auth-context.tsx    # 认证上下文
│   │   ├── image-compress.ts   # 图片压缩
│   │   ├── supabase-browser.ts # 浏览器端 Supabase 客户端
│   │   ├── supabase-config-inject.tsx # Supabase 配置注入
│   │   └── utils.ts            # 通用工具函数
│   └── storage/database/   # Supabase 数据库
│       ├── shared/schema.ts    # Drizzle Schema
│       └── supabase-client.ts  # 服务端 Supabase 客户端
├── DESIGN.md               # 设计规范
├── AGENTS.md               # 本文件
├── next.config.ts          # Next.js 配置
├── package.json            # 项目依赖
└── tsconfig.json           # TypeScript 配置
```

## 包管理规范

**仅允许使用 pnpm** 作为包管理器。

## 数据库

### 表结构
- **records**: id(uuid PK), user_id(uuid, default auth.uid()), date, photo_urls(jsonb, URL数组1-3张), text_content, created_at, updated_at
- **comments**: id(uuid PK), record_id(uuid FK→records), user_id(uuid, default auth.uid()), content, created_at

### RLS 策略
- records: 场景 D (用户私有) - 用户只能操作自己的数据
- comments: 场景 C (仅登录用户可读) + 场景 D (更新/删除仅限自己)

### Storage
- Bucket: `photos` (public)
- 路径: `{user_id}/{timestamp}-{filename}`

## API 接口

所有需要认证的接口使用 `x-session` Header 传递 session token。

| 路径 | 方法 | 认证 | 功能 |
|------|------|------|------|
| /api/supabase-config | GET | 否 | 获取 Supabase 配置 |
| /api/records | GET | 是 | 获取记录列表 (支持 ?date= 过滤) |
| /api/records | POST | 是 | 创建记录 |
| /api/records | PUT | 是 | 更新记录 |
| /api/records/[id] | GET | 是 | 获取单条记录 |
| /api/comments | GET | 是 | 获取留言列表 (?record_id=) |
| /api/comments | POST | 是 | 添加留言 |
| /api/upload | POST | 是 | 上传照片 |
| /api/upload | DELETE | 是 | 删除照片 (?path=) |

## 开发规范

- 字段名使用 snake_case
- 所有 API 调用检查 { data, error }
- .delete()/.update() 必须带 filter
- 禁止隐式 any
- 前端照片上传前压缩（长边≤1200px）
