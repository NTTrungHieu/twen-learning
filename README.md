# Twen-Learning 🚀

Hệ sinh thái học ngôn ngữ Web (Web App & Admin CMS) xây dựng bằng **Fullstack TypeScript** theo kiến trúc **Monorepo** và **Clean Architecture**. Dự án kết hợp thuật toán **Spaced Repetition (FSRS)** để ghi nhớ từ vựng và **AI (OpenAI/Gemini)** hỗ trợ kỹ năng **Writing & Speaking**.

## 🛠️ Stack Công Nghệ

- **Backend:** NestJS, TypeORM, PostgreSQL (Neon DB Cloud), Redis, JWT Auth.
- **Frontend & Admin:** React 18, Vite, Tailwind CSS, TanStack React Query.
- **AI & Algorithms:** OpenAI / Gemini API (Writing & Speaking), `ts-fsrs` (Spaced Repetition), YouTube Transcript API.
- **Monorepo:** NPM Workspaces, Shared DTOs/Interfaces (`@twen-learning/shared`).

## 📂 Cấu Trúc Dự Án

```text
twen-learning/
├── apps/
│   ├── admin/          # Admin CMS (React + Vite)
│   ├── api/            # NestJS Backend API
│   └── web/            # Learner Web App (React + Vite)
└── libs/
    └── shared/         # Shared TypeScript Interfaces & DTOs
```

## ⚡ Hướng Dẫn Khởi Chạy

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy Backend API (http://localhost:3001/api)
npm run dev:api

# 3. Chạy Web App (http://localhost:5173) & Admin CMS (http://localhost:5174)
npm run dev:web
npm run dev:admin
```
